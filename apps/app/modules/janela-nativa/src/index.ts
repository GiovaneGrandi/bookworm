import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

type JanelaNativa = {
  dobraVertical(): boolean;
  addListener(evento: 'onDobra', ouvinte: () => void): { remove(): void };
};

// Opcional: sem o módulo (iOS, ou um app compilado antes dele), não há dobra a informar.
const nativo =
  Platform.OS === 'android' ? requireOptionalNativeModule<JanelaNativa>('JanelaNativa') : null;

/** Há uma dobra vertical no meio da janela? */
export const temDobraVertical = (): boolean => nativo?.dobraVertical() ?? false;

/** Avisa quando a dobra aparece ou some (abrir, fechar, girar). Devolve a função que para. */
export function ouvirDobra(aoMudar: () => void): () => void {
  const assinatura = nativo?.addListener('onDobra', aoMudar);
  return () => assinatura?.remove();
}
