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
 * Diz ao JS se há uma dobra vertical no meio da janela (RN-DV.15). A medida da janela não basta:
 * aberto, o dobrável alto é quase quadrado, como a janela de um tablet dividido ao meio.
 */
class JanelaNativaModule : Module() {
  private val escopo = CoroutineScope(SupervisorJob() + Dispatchers.Main)
  private var escuta: Job? = null
  private var escutada = WeakReference<Activity>(null)

  @Volatile private var dobraVertical = false

  override fun definition() = ModuleDefinition {
    Name("JanelaNativa")
    Events("onDobra")

    Function("dobraVertical") { dobraVertical }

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
          val agora = temDobraVerticalNoMeio(atividade, info)
          if (agora != dobraVertical) {
            dobraVertical = agora
            sendEvent("onDobra", mapOf("vertical" to agora))
          }
        }
      }
    }
  }

  private fun temDobraVerticalNoMeio(atividade: Activity, info: WindowLayoutInfo): Boolean {
    val janela = WindowMetricsCalculator.getOrCreate().computeCurrentWindowMetrics(atividade).bounds
    return info.displayFeatures.filterIsInstance<FoldingFeature>().any { dobra ->
      dobra.orientation == FoldingFeature.Orientation.VERTICAL &&
        abs(dobra.bounds.exactCenterX() - janela.width() / 2f) <= janela.width() * FOLGA_DO_MEIO
    }
  }

  companion object {
    /** Quanto a dobra pode fugir do meio da janela, sobre a largura dela. */
    const val FOLGA_DO_MEIO = 0.05f
  }
}
