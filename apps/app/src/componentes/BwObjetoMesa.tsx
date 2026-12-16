import { type ReactNode, useCallback } from 'react';
import { type GestureResponderEvent, Pressable, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import type { Lugar } from '../mesa';
import { ALVO_MINIMO, type Giro } from '../tema/geometria';
import { BwEtiqueta } from './BwEtiqueta';
import { useTransicaoDaMesa } from './BwTransicaoDaMesa';

type Props = {
  /**
   * A rota que o objeto abre. É por ela que a folha, ao pousar, acha o lugar de volta. Sem ela, o
   * objeto não entra no registro: a mesa ao lado de uma folha (meia tela) não é para onde se volta.
   */
  chave?: string;
  /** Etiqueta datilografada: parte do objeto (RN-DV.10). */
  etiqueta: string;
  /** Etiqueta na cor de ação, para o objeto que convida (o livro em leitura, a bandeja vazia). */
  etiquetaEmDestaque?: boolean;
  /** O que o leitor de tela anuncia: a etiqueta e o estado da função (RN-DS.12, RN-DV.3). */
  rotuloAcessivel: string;
  onAbrir: () => void;
  /** Toque longo (v2): o menu rápido do objeto. */
  onSegurar?: (e: GestureResponderEvent) => void;
  /** Os atalhos do menu rápido, também oferecidos como ações ao leitor de tela. */
  acoes?: { nome: string; rotulo: string }[];
  onAcao?: (nome: string) => void;
  /** Posição e tamanho sobre o feltro: composição livre, fora da escala tônica (RN-DV.8). */
  lugar: Lugar;
  /** Ordem de empilhamento do mockup B: quem fica por cima de quem. */
  camada: number;
  rotacaoEtiqueta?: Giro | string;
  children: ReactNode;
};

/** A etiqueta pode ser mais larga que o objeto, e fica numa linha só. */
const LARGURA_DA_ETIQUETA = 240;

/** Um objeto pousado na mesa, que é porta para uma função (RN-DV.3). */
export function BwObjetoMesa({
  chave,
  etiqueta,
  etiquetaEmDestaque = false,
  rotuloAcessivel,
  onAbrir,
  onSegurar,
  acoes,
  onAcao,
  lugar,
  camada,
  rotacaoEtiqueta,
  children,
}: Props) {
  const { registrar } = useTransicaoDaMesa();
  const registro = useCallback(
    (v: View | null) => {
      if (chave) registrar(chave, v);
    },
    [registrar, chave]
  );

  return (
    <Pressable
      ref={registro}
      onPress={onAbrir}
      onLongPress={onSegurar}
      delayLongPress={420}
      accessibilityRole="button"
      accessibilityLabel={rotuloAcessivel}
      accessibilityActions={acoes?.map((a) => ({ name: a.nome, label: a.rotulo }))}
      onAccessibilityAction={(e) => onAcao?.(e.nativeEvent.actionName)}
      style={[
        estilos.objeto,
        {
          left: lugar.left,
          top: lugar.top,
          width: lugar.largura,
          height: lugar.altura,
          zIndex: camada,
        },
      ]}
    >
      {({ pressed }) => (
        <View style={[estilos.giro, { transform: [{ rotate: lugar.rotacao }] }]}>
          {/* `collapsable`: sem ele, afundar e soltar criava e desfazia esta camada no Android; em meia
              tela (RN-DV.13) isso caía junto com a saída da tela e derrubava a interface. */}
          <View collapsable={false} style={pressed ? estilos.pressionado : undefined}>
            {children}
          </View>
          <View
            style={[
              estilos.etiqueta,
              { width: Math.max(lugar.largura, LARGURA_DA_ETIQUETA) },
              lugar.etiquetaEm,
            ]}
          >
            <BwEtiqueta rotacao={rotacaoEtiqueta} destaque={etiquetaEmDestaque}>
              {etiqueta}
            </BwEtiqueta>
          </View>
        </View>
      )}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  objeto: {
    position: 'absolute',
    minHeight: ALVO_MINIMO,
    minWidth: ALVO_MINIMO,
  },
  giro: { flex: 1 },
  pressionado: { transform: [{ translateY: 2 }, { scale: 0.99 }] },
  etiqueta: { position: 'absolute' },
});
