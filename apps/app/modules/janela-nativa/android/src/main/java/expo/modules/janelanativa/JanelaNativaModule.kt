package expo.modules.janelanativa

import android.app.Activity
import androidx.window.layout.FoldingFeature
import androidx.window.layout.WindowInfoTracker
import androidx.window.layout.WindowLayoutInfo
import androidx.window.layout.WindowMetricsCalculator
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference
import kotlin.math.abs
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch

/**
 * Diz ao JS se há uma dobra no meio da janela, em que sentido, e se o aparelho está meio dobrado
 * (RN-DV.15, RN-DV.21). A medida da janela não basta: aberto, o dobrável alto é quase quadrado,
 * como a janela de um tablet dividido ao meio, e o Flip tem a forma de um celular comum.
 */
class JanelaNativaModule : Module() {
  private val escopo = CoroutineScope(SupervisorJob() + Dispatchers.Main)
  private var escuta: Job? = null
  private var escutada = WeakReference<Activity>(null)

  @Volatile private var dobra = NENHUMA

  override fun definition() = ModuleDefinition {
    Name("JanelaNativa")
    Events("onDobra")

    Function("dobra") { dobra }

    OnCreate { escutar() }
    OnActivityEntersForeground { escutar() }
    OnDestroy { escopo.cancel() }
  }

  /** Uma escuta por atividade; chamar de novo com a mesma é inofensivo. */
  private fun escutar() {
    val atividade = appContext.currentActivity ?: return
    escopo.launch {
      if (escutada.get() === atividade && escuta?.isActive == true) return@launch
      escuta?.cancel()
      escutada = WeakReference(atividade)
      escuta = escopo.launch {
        WindowInfoTracker.getOrCreate(atividade).windowLayoutInfo(atividade).collect { info ->
          val agora = dobraNoMeio(atividade, info)
          if (agora != dobra) {
            dobra = agora
            sendEvent("onDobra", mapOf("dobra" to agora))
          }
        }
      }
    }
  }

  private fun dobraNoMeio(atividade: Activity, info: WindowLayoutInfo): String {
    val janela = WindowMetricsCalculator.getOrCreate().computeCurrentWindowMetrics(atividade).bounds
    for (dobra in info.displayFeatures.filterIsInstance<FoldingFeature>()) {
      val vertical = dobra.orientation == FoldingFeature.Orientation.VERTICAL
      val centro = if (vertical) dobra.bounds.exactCenterX() else dobra.bounds.exactCenterY()
      val medida = if (vertical) janela.width() else janela.height()
      if (abs(centro - medida / 2f) > medida * FOLGA_DO_MEIO) continue
      val sentido = if (vertical) "vertical" else "horizontal"
      return if (dobra.state == FoldingFeature.State.HALF_OPENED) "$sentido-meio" else sentido
    }
    return NENHUMA
  }

  companion object {
    const val NENHUMA = "nenhuma"

    /** Quanto a dobra pode fugir do meio da janela, sobre a medida dela nesse sentido. */
    const val FOLGA_DO_MEIO = 0.05f
  }
}
