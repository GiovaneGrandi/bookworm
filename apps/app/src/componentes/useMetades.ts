import { useSyncExternalStore } from 'react';
import { useWindowDimensions } from 'react-native';
import { ouvirDobra, temDobraVertical } from '../../modules/janela-nativa/src';
import { duasMetades } from '../janela';

/** A janela de agora e se ela pede as duas metades (RN-DV.15). Abrir o aparelho redesenha. */
export function useMetades() {
  const { width: largura, height: altura } = useWindowDimensions();
  const dobraVertical = useSyncExternalStore(ouvirDobra, temDobraVertical);
  const janela = { largura, altura, dobraVertical };
  return { ...janela, metades: duasMetades(janela) };
}
