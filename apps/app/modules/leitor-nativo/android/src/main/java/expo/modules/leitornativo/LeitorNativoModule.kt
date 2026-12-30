package expo.modules.leitornativo

import android.graphics.Rect
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.ViewGroup
import android.view.ViewTreeObserver
import android.view.Window
import android.webkit.WebView
import com.google.mlkit.common.model.DownloadConditions
import com.google.mlkit.common.model.RemoteModelManager
import com.google.mlkit.nl.translate.TranslateRemoteModel
import com.google.mlkit.nl.translate.Translation
import com.google.mlkit.nl.translate.Translator
import com.google.mlkit.nl.translate.TranslatorOptions
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import org.json.JSONTokener

/**
 * O que o leitor do BookWorm precisa do Android e o react-native-readium não oferece:
 *
 * - Os botões de volume viram a página. Enquanto ligado, o módulo embrulha o `Window.Callback`
 *   da atividade, consome as teclas de volume (o volume não muda) e avisa o JS a cada aperto.
 * - O jeito de virar. A virada do Readium é animada fixo; o patch dele em `patches/` lê esta
 *   propriedade de sistema antes de cada `goForward`/`goBackward`.
 * - Perguntar à página o que há sob o dedo (um grifo, uma palavra) e soltar a seleção: o pacote
 *   não dá acesso à WebView, então ela é procurada na árvore de visões da atividade.
 * - Traduzir no próprio aparelho, com o ML Kit; o texto do livro não sai dele.
 * - Rodar um trecho de JS em todas as páginas montadas: é como o modo estudo pousa o tutor.
 * - Rolando, travar o deslize lateral: o Readium troca de capítulo quando o dedo anda de lado
 *   (menos de 200 px na vertical), e rolando só se passa o texto de cima para baixo (RN-02.16h).
 * - Virando páginas, decidir se o arrasto vira ou não (ver `ViradaNoArrasto`).
 */
class LeitorNativoModule : Module() {
  private var embrulho: Embrulho? = null
  private val travaLateral = TravaLateral()
  private val viradaNoArrasto = ViradaNoArrasto()
  private var arrastoNoLayout: ViewTreeObserver.OnGlobalLayoutListener? = null
  // Um tradutor por par de idiomas, aberto uma vez: criar um por frase recarregava o modelo a
  // cada chamada, e o modo estudo traduz uma página inteira de frases em paralelo.
  private val tradutores = mutableMapOf<String, Translator>()

  private fun tradutor(de: String, para: String): Translator = synchronized(tradutores) {
    tradutores.getOrPut("$de>$para") {
      Translation.getClient(
        TranslatorOptions.Builder().setSourceLanguage(de).setTargetLanguage(para).build()
      )
    }
  }

  override fun definition() = ModuleDefinition {
    Name("LeitorNativo")
    Events("onVolume")

    Function("definirViradaAnimada") { animada: Boolean ->
      System.setProperty(PROPRIEDADE_VIRADA, animada.toString())
    }

    Function("ouvirVolume") { ligado: Boolean ->
      val atividade = appContext.currentActivity ?: return@Function
      atividade.runOnUiThread {
        val janela = atividade.window
        if (ligado) {
          if (embrulho == null || janela.callback !== embrulho) {
            embrulho = Embrulho(janela.callback) { direcao ->
              sendEvent("onVolume", mapOf("direcao" to direcao))
            }
            janela.callback = embrulho
          }
        } else {
          soltar(janela)
        }
      }
    }

    // Roda um trecho de JS na página sob o ponto (em dp, na janela), com `x` e `y` já nas
    // coordenadas dela, e devolve a resposta como texto ("" se não há página ali).
    AsyncFunction("perguntarNoPonto") { x: Double, y: Double, js: String, promessa: Promise ->
      val raiz = appContext.currentActivity?.window?.decorView
      if (raiz == null) {
        promessa.resolve("")
        return@AsyncFunction
      }
      val densidade = raiz.resources.displayMetrics.density
      val px = x * densidade
      val py = y * densidade
      val pagina = paginasVisiveis(raiz).firstOrNull { (_, area) ->
        area.contains(px.toInt(), py.toInt())
      }?.first
      if (pagina == null) {
        promessa.resolve("")
        return@AsyncFunction
      }
      val canto = IntArray(2).also { pagina.getLocationInWindow(it) }
      val cssX = (px - canto[0]) / densidade
      val cssY = (py - canto[1]) / densidade
      pagina.evaluateJavascript("(function(x,y){$js})($cssX,$cssY)") { resposta ->
        val valor = runCatching { JSONTokener(resposta ?: "null").nextValue() }.getOrNull()
        promessa.resolve(valor as? String ?: "")
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("soltarSelecao") {
      appContext.currentActivity?.window?.decorView?.let { raiz ->
        paginasVisiveis(raiz).forEach { (pagina, _) ->
          pagina.evaluateJavascript("getSelection().removeAllRanges()", null)
        }
      }
    }.runOnQueue(Queues.MAIN)

    // Roda o mesmo trecho de JS em todas as páginas que o leitor tem montadas (a visível e as
    // vizinhas que o Readium já carregou) e devolve a resposta de cada uma, como texto. É assim
    // que o modo estudo (RN-02.29) marca as frases e pousa as tiras do tutor.
    AsyncFunction("rodarNasPaginas") { js: String, promessa: Promise ->
      val raiz = appContext.currentActivity?.window?.decorView
      val paginas = if (raiz == null) emptyList() else todasAsPaginas(raiz)
      if (paginas.isEmpty()) {
        promessa.resolve(emptyList<String>())
        return@AsyncFunction
      }
      val respostas = arrayOfNulls<String>(paginas.size)
      var faltam = paginas.size
      paginas.forEachIndexed { i, pagina ->
        pagina.evaluateJavascript("(function(){$js})()") { resposta ->
          val valor = runCatching { JSONTokener(resposta ?: "null").nextValue() }.getOrNull()
          respostas[i] = valor as? String ?: ""
          faltam -= 1
          if (faltam == 0) promessa.resolve(respostas.map { it ?: "" })
        }
      }
    }.runOnQueue(Queues.MAIN)

    // O que o dedo andando de lado faz na página: "travar" (rolando), "virar" (virando páginas) ou
    // "soltar", que devolve tudo ao Readium. Repetir é inofensivo. Ligado, vale também para as páginas que
    // o Readium montar depois (vizinhas, ou todas de novo ao trocar o jeito de passar o texto).
    AsyncFunction("ajustarArrasto") { modo: String ->
      val raiz = appContext.currentActivity?.window?.decorView ?: return@AsyncFunction
      soltarArrasto(raiz)
      val ouvinte = when (modo) {
        "travar" -> travaLateral
        "virar" -> viradaNoArrasto
        else -> null
      }
      if (ouvinte != null) {
        val aplicar = ViewTreeObserver.OnGlobalLayoutListener {
          todasAsPaginas(raiz).forEach { it.setOnTouchListener(ouvinte) }
        }
        aplicar.onGlobalLayout()
        raiz.viewTreeObserver.addOnGlobalLayoutListener(aplicar)
        arrastoNoLayout = aplicar
      }
    }.runOnQueue(Queues.MAIN)

    AsyncFunction("idiomasBaixados") { promessa: Promise ->
      RemoteModelManager.getInstance().getDownloadedModels(TranslateRemoteModel::class.java)
        .addOnSuccessListener { modelos -> promessa.resolve(modelos.map { it.language }) }
        .addOnFailureListener { promessa.reject("ERR_TRADUCAO", it.message, it) }
    }

    AsyncFunction("baixarIdioma") { idioma: String, promessa: Promise ->
      RemoteModelManager.getInstance()
        .download(
          TranslateRemoteModel.Builder(idioma).build(),
          DownloadConditions.Builder().build()
        )
        .addOnSuccessListener { promessa.resolve(null) }
        .addOnFailureListener { promessa.reject("ERR_TRADUCAO", it.message, it) }
    }

    AsyncFunction("traduzir") { texto: String, de: String, para: String, promessa: Promise ->
      tradutor(de, para).translate(texto)
        .addOnSuccessListener { promessa.resolve(it) }
        .addOnFailureListener { promessa.reject("ERR_TRADUCAO", it.message, it) }
    }

    OnDestroy {
      synchronized(tradutores) {
        tradutores.values.forEach { it.close() }
        tradutores.clear()
      }
      val janela = appContext.currentActivity?.window ?: return@OnDestroy
      janela.decorView.post {
        soltar(janela)
        soltarArrasto(janela.decorView)
      }
    }
  }

  private fun soltarArrasto(raiz: View) {
    arrastoNoLayout?.let { raiz.viewTreeObserver.removeOnGlobalLayoutListener(it) }
    arrastoNoLayout = null
    todasAsPaginas(raiz).forEach { it.setOnTouchListener(null) }
  }

  private fun soltar(janela: Window) {
    val atual = embrulho ?: return
    if (janela.callback === atual) janela.callback = atual.original
    embrulho = null
  }

  // Todas as WebViews da árvore de visões, em ordem.
  private fun webViews(raiz: View): List<WebView> = buildList {
    fun procurar(visao: View) {
      if (visao is WebView) add(visao)
      else if (visao is ViewGroup) for (i in 0 until visao.childCount) procurar(visao.getChildAt(i))
    }
    procurar(raiz)
  }

  private fun paginasVisiveis(raiz: View): List<Pair<WebView, Rect>> =
    webViews(raiz).mapNotNull { pagina ->
      val area = Rect()
      if (pagina.isShown && pagina.getGlobalVisibleRect(area)) pagina to area else null
    }

  // Todas as WebViews presas à janela, à vista ou não: as páginas vizinhas também recebem o tutor.
  private fun todasAsPaginas(raiz: View): List<WebView> =
    webViews(raiz).filter { it.isAttachedToWindow }

  private class Embrulho(
    val original: Window.Callback,
    private val avisar: (String) -> Unit,
  ) : Window.Callback by original {
    override fun dispatchKeyEvent(evento: KeyEvent): Boolean {
      val direcao = when (evento.keyCode) {
        KeyEvent.KEYCODE_VOLUME_DOWN -> "avancar"
        KeyEvent.KEYCODE_VOLUME_UP -> "voltar"
        else -> return original.dispatchKeyEvent(evento)
      }
      // Um aviso por aperto; segurar o botão não folheia o livro inteiro.
      if (evento.action == KeyEvent.ACTION_DOWN && evento.repeatCount == 0) avisar(direcao)
      return true
    }
  }

  companion object {
    const val PROPRIEDADE_VIRADA = "bookworm.virada.animada"
  }
}

/**
 * Ao soltar o dedo, devolve-o ao X onde pousou. O Readium (`R2WebView.onTouchEvent`) compara o X
 * do pouso com o da soltura para trocar de capítulo; com os dois iguais, não há deslize lateral.
 * O resto do toque segue intacto: a rolagem vertical e os toques que a página lê.
 */
private class TravaLateral : View.OnTouchListener {
  private var xDoPouso = Float.NaN

  override fun onTouch(v: View, e: MotionEvent): Boolean {
    when (e.actionMasked) {
      MotionEvent.ACTION_DOWN -> xDoPouso = e.x
      MotionEvent.ACTION_UP -> {
        if (!xDoPouso.isNaN()) e.offsetLocation(xDoPouso - e.x, 0f)
        xDoPouso = Float.NaN
      }
      MotionEvent.ACTION_CANCEL -> xDoPouso = Float.NaN
    }
    return false
  }
}
