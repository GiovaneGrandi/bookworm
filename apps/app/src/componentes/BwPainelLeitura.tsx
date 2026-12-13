import { type Aba, type PreferenciasLeitura, restaurarAba, restaurarTudo } from '@bookworm/core';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native-unistyles';
import { type AlvoDeRestaurar, restaurar } from '../leitor';
import { ALVO_MINIMO, espelhar, giro } from '../tema/geometria';
import { tipo } from '../tema/tipografia';
import { BwBotao } from './BwBotao';
import type { ModoEstudo } from './estudo/useModoEstudo';
import { Confirmacao } from './painel/Confirmacao';
import { FichaEstudo } from './painel/FichaEstudo';
import { FichaLetra, FichaLetraMais } from './painel/FichaLetra';
import { FichaLuz, FichaLuzMais } from './painel/FichaLuz';
import { FichaPagina, FichaPaginaMais } from './painel/FichaPagina';
import { Orelhas } from './painel/pecas';

type Props = {
  /** A ficha que está aberta. */
  aba: Aba;
  /** Tocar numa orelha traz a ficha dela para a frente. */
  onTrocarAba: (aba: Aba) => void;
  /** Voltar ao texto. */
  onFechar: () => void;
  preferencias: PreferenciasLeitura;
  onMudar: (p: PreferenciasLeitura) => void;
  /** A temperatura que está valendo: a do horário, quando ele manda (RN-02.16c). */
  temperaturaAgora: number;
  /** O modo estudo deste livro (RN-02.29), no alto da ficha Página. */
  estudo?: { modo: ModoEstudo; idiomaDoLivro: string };
};

/**
 * bw-painel-leitura: o fichário de amostras (direcao-visual.md §9), em tela cheia sobre a mesa,
 * aberto pelo único ícone de ajustes do leitor. Três fichas — Luz, Letra, Página — trocadas
 * pelas orelhas no alto. Cada escolha é um objeto que se levanta da ficha (uma amostra de luz, um
 * retalho de papel, um espécime de letra, uma folha de prova) e já é a prévia do que muda no
 * texto; a escolha vale na hora (RN-02.16e). Em cima, os 10 controles de RN-02.16d; depois de um
 * fio tracejado, o que vai além do inventário mínimo (Q-02.8).
 */
export function BwPainelLeitura({
  aba,
  onTrocarAba,
  onFechar,
  preferencias: p,
  onMudar,
  temperaturaAgora,
  estudo,
}: Props) {
  const { top, bottom } = useSafeAreaInsets();
  const props = { preferencias: p, onMudar, temperaturaAgora };
  // A restauração pedida, esperando confirmação; null sem pop-up.
  const [confirmando, setConfirmando] = useState<AlvoDeRestaurar | null>(null);
  const cancelar = useCallback(() => setConfirmando(null), []);

  return (
    <View
      style={[estilos.tela, { paddingTop: top, paddingBottom: bottom }]}
      accessibilityViewIsModal
    >
      <View style={estilos.topo}>
        <Text style={estilos.topoTitulo}>Ajustes de leitura</Text>
        <Pressable
          onPress={onFechar}
          accessibilityRole="button"
          accessibilityLabel="Voltar ao texto"
          style={({ pressed }) => [estilos.fechar, pressed && estilos.pressionado]}
        >
          <Text style={estilos.fecharTexto}>×</Text>
        </Pressable>
      </View>
      <Orelhas aba={aba} onTocar={onTrocarAba} />
      <View style={estilos.monte}>
        {/* A ficha seguinte espera atrás, um pouco torta. */}
        <View style={estilos.fichaDeTras} />
        <View style={estilos.ficha}>
          <ScrollView contentContainerStyle={estilos.controles} bounces={false}>
            {aba === 'luz' && <FichaLuz {...props} />}
            {aba === 'letra' && <FichaLetra {...props} />}
            {aba === 'pagina' && estudo && (
              <>
                <FichaEstudo modo={estudo.modo} idiomaDoLivro={estudo.idiomaDoLivro} />
                <View style={estilos.fio} />
              </>
            )}
            {aba === 'pagina' && <FichaPagina {...props} />}
            <View style={estilos.fio} />
            {aba === 'luz' && <FichaLuzMais {...props} />}
            {aba === 'letra' && <FichaLetraMais {...props} />}
            {aba === 'pagina' && <FichaPaginaMais {...props} />}
          </ScrollView>

          <View style={estilos.rodape}>
            <View style={estilos.botao}>
              <BwBotao rotulo={restaurar(aba).botao} onPress={() => setConfirmando(aba)} />
            </View>
            <View style={estilos.botao}>
              <BwBotao rotulo={restaurar('tudo').botao} onPress={() => setConfirmando('tudo')} />
            </View>
          </View>
        </View>
      </View>
      {confirmando && (
        <Confirmacao
          pergunta={restaurar(confirmando).pergunta}
          explicacao={restaurar(confirmando).explicacao}
          confirmar="Restaurar"
          onCancelar={cancelar}
          onConfirmar={() => {
            onMudar(confirmando === 'tudo' ? restaurarTudo() : restaurarAba(p, confirmando));
            setConfirmando(null);
          }}
        />
      )}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  pressionado: { opacity: 0.75 },
  tela: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: theme.sup.mesa.fundo,
  },
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: theme.esp[5],
    paddingRight: theme.esp[3],
    paddingVertical: theme.esp[2],
  },
  topoTitulo: {
    ...tipo.kickerAbertura,
    color: theme.sup.mesa.tinta,
  },
  fechar: {
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: theme.esp[3],
  },
  fecharTexto: {
    ...tipo.marginalia,
    fontSize: 36,
    lineHeight: 36,
    color: theme.sup.mesa.acento,
  },
  monte: {
    flex: 1,
  },
  fichaDeTras: {
    position: 'absolute',
    left: theme.esp[3],
    right: theme.esp[3],
    top: theme.esp[2],
    bottom: -theme.esp[2],
    backgroundColor: theme.sup.sepia.fundo,
    borderWidth: 1,
    borderColor: theme.sup.sepia.borda,
    boxShadow: theme.sup.papel.sombra.pousado,
    transform: [{ rotate: espelhar(giro.plaqueta) }],
  },
  ficha: {
    flex: 1,
    backgroundColor: theme.sup.papel.fundo,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.papel.sombra.flutuante,
    paddingBottom: theme.esp[2],
  },
  controles: {
    paddingHorizontal: theme.esp[5],
    paddingTop: theme.esp[4],
    paddingBottom: theme.esp[4],
    gap: theme.esp[5],
  },
  fio: {
    borderTopWidth: 1,
    borderTopColor: theme.sup.papel.borda,
    borderStyle: 'dashed',
  },
  rodape: {
    flexDirection: 'row',
    gap: theme.esp[3],
    paddingHorizontal: theme.esp[5],
    paddingTop: theme.esp[3],
    borderTopWidth: 1,
    borderTopColor: theme.sup.papel.borda,
  },
  botao: {
    flex: 1,
  },
}));
