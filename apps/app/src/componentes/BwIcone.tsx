import { Image } from 'react-native';
import { iconeEmImagem } from './iconeEmImagem';

/** Os traços da ficha, em caminhos SVG numa grade de 24. */
export const TRACO = {
  voltar: 'M14 5 7 12l7 7',
  lapis: 'M4 20l1.3-5.3L16.6 3.4l4 4L9.3 18.7z M14.2 5.8l4 4',
  tirar: 'M6 6l12 12 M18 6 6 18',
  virar: 'M4 9.3a9.3 6.6 0 0 1 17.3 4c0 4-5.3 6.7-10.6 6.7 M14.7 16l-4 4 4 4 M4 4v5.3h5.3',
  broto:
    'M12 21.3V9.8 M12 11.6C5.3 11.6 4.4 7.1 4.4 3.6 8.9 3.6 12 6.2 12 11.6z M12 15.1c5.3 0 7.1-3.6 7.1-7.1-4.4 0-7.1 2.7-7.1 7.1z',
  clipe: 'M9 7v10.5a3 3 0 0 0 6 0V5.5a2.5 2.5 0 0 0-5 0V16',
  caneta: 'M3 21l2.4-7.2L9 17.4z M5.4 13.8 16.2 3l3.6 3.6L9 17.4',
  abrir: 'M6 9.5l6 6 6-6',
  borracha: 'M4 15.5 13 5l6.5 5.5-8 9H8z M8.5 10.3l6.4 5.6 M5 21.5h15',
} as const;

/** Um ícone de traço, decorativo: quem o carrega é que se anuncia (RN-DS.12). */
export function BwIcone({
  traco,
  cor,
  lado = 18,
  espessura,
}: {
  traco: keyof typeof TRACO;
  cor: string;
  lado?: number;
  espessura?: number;
}) {
  const uri = iconeEmImagem(TRACO[traco], cor, lado, espessura);
  return uri ? (
    <Image
      source={{ uri }}
      fadeDuration={0}
      importantForAccessibility="no"
      style={{ width: lado, height: lado }}
    />
  ) : null;
}
