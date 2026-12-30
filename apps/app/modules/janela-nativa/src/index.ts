import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/** A dobra no meio da janela; `-meio` com o aparelho meio dobrado. */
export type Dobra = 'nenhuma' | 'vertical' | 'vertical-meio' | 'horizontal' | 'horizontal-meio';

type JanelaNativa = {
  dobra(): Dobra;
  addListener(evento: 'onDobra', ouvinte: () => void): { remove(): void };
};

// Opcional: sem o módulo (iOS, ou um app compilado antes dele), não há dobra a informar.
const nativo =
  Platform.OS === 'android' ? requireOptionalNativeModule<JanelaNativa>('JanelaNativa') : null;

/** A dobra que o sistema informa agora. */
export const dobraDaJanela = (): Dobra => nativo?.dobra() ?? 'nenhuma';

/** Avisa quando a dobra muda (abrir, fechar, girar, meio dobrar). Devolve a função que para. */
export function ouvirDobra(aoMudar: () => void): () => void {
  const assinatura = nativo?.addListener('onDobra', aoMudar);
  return () => assinatura?.remove();
}
