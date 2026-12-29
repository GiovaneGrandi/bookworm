import { useEffect, useState } from 'react';
import { Keyboard } from 'react-native';

/**
 * A altura do teclado, zero com ele fechado. Feito à mão porque o KeyboardAvoidingView, com a tela
 * de ponta a ponta, deixa uma sobra embaixo depois que o teclado fecha.
 */
export function useAlturaDoTeclado(): number {
  const [altura, setAltura] = useState(0);
  useEffect(() => {
    const abre = Keyboard.addListener('keyboardDidShow', (e) => setAltura(e.endCoordinates.height));
    const fecha = Keyboard.addListener('keyboardDidHide', () => setAltura(0));
    return () => {
      abre.remove();
      fecha.remove();
    };
  }, []);
  return altura;
}
