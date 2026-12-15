import { useWindowDimensions } from 'react-native';
import { duasMetades } from '../janela';

/** A janela de agora e se ela pede as duas metades (RN-DV.15). Abrir o aparelho redesenha. */
export function useMetades() {
  const { width: largura, height: altura } = useWindowDimensions();
  return { largura, altura, metades: duasMetades({ largura, altura }) };
}
