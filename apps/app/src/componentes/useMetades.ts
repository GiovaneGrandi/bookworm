import { useSyncExternalStore } from 'react';
import { useWindowDimensions } from 'react-native';
import { dobraDaJanela, ouvirDobra } from '../../modules/janela-nativa/src';
import { duasMetades, ehConcha } from '../janela';

/**
 * A janela de agora e o que ela pede (RN-DV.15): `metades`, lado a lado; `concha`, em cima e
 * embaixo (o Flip). `meiaTela`: num dos dois, a ficha do livro e o fim da sessão usam duas folhas. Abrir
 * ou dobrar o aparelho redesenha.
 */
export function useMetades() {
  const { width: largura, height: altura } = useWindowDimensions();
  const dobra = useSyncExternalStore(ouvirDobra, dobraDaJanela);
  const janela = {
    largura,
    altura,
    dobraVertical: dobra.startsWith('vertical'),
    dobraHorizontal: dobra.startsWith('horizontal'),
    meioDobrada: dobra.endsWith('-meio'),
  };
  const metades = duasMetades(janela);
  const concha = ehConcha(janela);
  return { ...janela, metades, concha, meiaTela: metades || concha };
}
