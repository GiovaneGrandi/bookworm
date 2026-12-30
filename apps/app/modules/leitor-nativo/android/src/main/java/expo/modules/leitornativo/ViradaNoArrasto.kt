package expo.modules.leitornativo

import android.util.Log
import android.view.MotionEvent
import android.view.VelocityTracker
import android.view.View
import kotlin.math.abs

/**
 * Virando páginas, decide o fim do arrasto no lugar do Readium. Ele (`R2WebView.onTouchEvent`,
 * 3.3.0) só vira se a velocidade no começo e na soltura for alta e no mesmo sentido: quem puxa a
 * folha quase inteira e para antes de soltar a vê voltar, e com o mouse isso é quase sempre.
 *
 * Aqui a distância também vale. Ao soltar, o toque chega ao Readium como cancelado (ele encerra o
 * arrasto e começa a devolver a folha) e, se era para virar, a virada é pedida em seguida às
 * mesmas funções que ele usaria. Elas não são públicas, daí a reflexão; se uma versão nova mudar
 * os nomes, nada é tocado e vale o comportamento do Readium.
 */
internal class ViradaNoArrasto : View.OnTouchListener {
  private var xDoPouso = 0f
  private var velocidade: VelocityTracker? = null

  override fun onTouch(v: View, e: MotionEvent): Boolean {
    if (e.actionMasked == MotionEvent.ACTION_DOWN) {
      xDoPouso = e.x
      velocidade?.recycle()
      velocidade = VelocityTracker.obtain()
    }
    velocidade?.addMovement(e)
    when (e.actionMasked) {
      // Dois dedos é pinça: o Readium segue sozinho até o fim deste toque.
      MotionEvent.ACTION_POINTER_DOWN, MotionEvent.ACTION_CANCEL -> largar()
      MotionEvent.ACTION_UP -> soltar(v, e)
    }
    return false
  }

  private fun soltar(v: View, e: MotionEvent) {
    val medidor = velocidade ?: return
    medidor.computeCurrentVelocity(1000)
    val passo = passoDoArrasto(
      andou = e.x - xDoPouso,
      velocidade = medidor.xVelocity,
      largura = v.width,
      densidade = v.resources.displayMetrics.density,
    )
    largar()
    val folha = Folha.de(v) ?: return
    // Falso num toque simples e enquanto se estica uma seleção.
    if (!folha.arrastando()) return
    e.action = MotionEvent.ACTION_CANCEL
    if (passo != 0) v.post { folha.passar(passo) }
  }

  private fun largar() {
    velocidade?.recycle()
    velocidade = null
  }

  /** O que se usa da `R2WebView`, que é interna ao Readium. */
  private class Folha(private val v: View) {
    private val classe = v.javaClass
    private val atual = classe.getDeclaredField("mCurItem").apply { isAccessible = true }
    private val arrasto = classe.getDeclaredField("mIsBeingDragged").apply { isAccessible = true }
    private val total = classe.declaredMethods.first { it.name.startsWith("getNumPages") }
      .apply { isAccessible = true }
    private val irPara = classe.getDeclaredMethod(
      "setCurrentItemInternal",
      Int::class.javaPrimitiveType,
      Boolean::class.javaPrimitiveType,
      Int::class.javaPrimitiveType,
    ).apply { isAccessible = true }
    private val direita = classe.getMethod("scrollRight", Boolean::class.javaPrimitiveType)
    private val esquerda = classe.getMethod("scrollLeft", Boolean::class.javaPrimitiveType)

    fun arrastando() = arrasto.getBoolean(v)

    fun passar(passo: Int) {
      if (!v.isAttachedToWindow) return
      val alvo = atual.getInt(v) + passo
      when {
        alvo < 0 -> esquerda.invoke(v, true) // capítulo anterior
        alvo >= total.invoke(v) as Int -> direita.invoke(v, true) // capítulo seguinte
        else -> irPara.invoke(v, alvo, true, 0)
      }
    }

    companion object {
      fun de(v: View): Folha? = try {
        if (v.javaClass.name == "org.readium.r2.navigator.R2WebView") Folha(v) else null
      } catch (erro: Exception) {
        Log.w("LeitorNativo", "O Readium mudou: o arrasto volta à regra dele.", erro)
        null
      }
    }
  }
}

/** Quanto da largura o dedo precisa andar para virar mesmo parando antes de soltar. */
private const val FRACAO_QUE_VIRA = 0.25f

/** Um puxão rápido vira com menos (os números do próprio Readium). */
private const val PUXAO_DP = 25f
private const val PUXAO_DP_POR_S = 400f

/** 1 avança, -1 volta, 0 deixa a folha onde estava. Voltar o dedo depressa é desistir. */
internal fun passoDoArrasto(andou: Float, velocidade: Float, largura: Int, densidade: Float): Int {
  val passo = if (andou < 0) 1 else -1
  if (abs(velocidade) >= PUXAO_DP_POR_S * densidade) {
    val mesmoSentido = (velocidade < 0) == (andou < 0)
    return if (mesmoSentido && abs(andou) > PUXAO_DP * densidade) passo else 0
  }
  return if (largura > 0 && abs(andou) >= largura * FRACAO_QUE_VIRA) passo else 0
}
