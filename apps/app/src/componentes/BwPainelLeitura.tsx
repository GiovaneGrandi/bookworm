import {
  type Aba,
  corpoEfetivo,
  entrelinhaEfetiva,
  FACES,
  type PreferenciasLeitura,
  restaurarAba,
  restaurarTudo,
} from '@bookworm/core';
import { useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { ALVO_MINIMO, espelhar, giro } from '../tema/geometria';
import { tipo } from '../tema/tipografia';
import { BwBotao } from './BwBotao';
import { FichaLetraFrente, FichaLetraVerso } from './painel/FichaLetra';
import { FichaLuzFrente, FichaLuzVerso } from './painel/FichaLuz';
import { FichaPaginaFrente, FichaPaginaVerso } from './painel/FichaPagina';
import { NOME_DA_ABA, NUMERO_DA_ABA, Orelhas } from './painel/pecas';

type Props = {
  /** A ficha que está aberta. */
  aba: Aba;
  /** Tocar numa orelha: a outra ficha vem para a frente; a aberta fecha a gaveta. */
  onTrocarAba: (aba: Aba) => void;
  preferencias: PreferenciasLeitura;
  onMudar: (p: PreferenciasLeitura) => void;
  /** A temperatura que está valendo: a do horário, quando ele manda (RN-02.16c). */
  temperaturaAgora: number;
};

/** A gaveta ocupa no máximo esta fração da altura: o texto continua à vista embaixo. */
const ALTURA_MAXIMA = 0.62;

/**
 * bw-painel-leitura: o fichário de amostras (direcao-visual.md §9). Os 10 controles de RN-02.16d
 * em três fichas — Luz, Letra, Página — trocadas pelas orelhas no alto. Cada escolha é um objeto
 * que se levanta da ficha (uma amostra de luz, um retalho de papel, um espécime de letra, uma
 * folha de prova) e vale na hora (RN-02.16e). O que vai além do inventário mínimo mora no verso
 * da ficha, para a frente não virar cabine (Q-02.8).
 */
export function BwPainelLeitura({
  aba,
  onTrocarAba,
  preferencias: p,
  onMudar,
  temperaturaAgora,
}: Props) {
  const { height } = useWindowDimensions();
  const [verso, setVerso] = useState(false);
  const corpo = corpoEfetivo(p);
  const entrelinha = entrelinhaEfetiva(p);
  const props = { preferencias: p, onMudar, temperaturaAgora };

  return (
    <View style={{ maxHeight: height * ALTURA_MAXIMA }} accessibilityViewIsModal>
      <Orelhas aba={aba} verso={verso} onTocar={onTrocarAba} />
      <View style={estilos.monte}>
        {/* A ficha seguinte espera atrás, um pouco torta. */}
        <View style={estilos.fichaDeTras} />
        <View style={[estilos.ficha, verso && estilos.fichaVerso]}>
          <View style={estilos.cabecalho}>
            <Text style={estilos.titulo}>
              {verso ? 'Verso' : 'Ficha'} · {NUMERO_DA_ABA[aba]} · {NOME_DA_ABA[aba]}
            </Text>
            <Pressable
              onPress={() => setVerso((v) => !v)}
              accessibilityRole="button"
              accessibilityLabel={verso ? 'Voltar à frente da ficha' : 'Mais ajustes, no verso'}
              style={({ pressed }) => [estilos.virar, pressed && estilos.pressionado]}
            >
              <Text style={estilos.virarTexto}>
                {verso ? '↶ voltar à frente' : 'mais ajustes no verso ↷'}
              </Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={estilos.controles}>
            {aba === 'luz' &&
              (verso ? <FichaLuzVerso {...props} /> : <FichaLuzFrente {...props} />)}
            {aba === 'letra' &&
              (verso ? <FichaLetraVerso {...props} /> : <FichaLetraFrente {...props} />)}
            {aba === 'pagina' &&
              (verso ? <FichaPaginaVerso {...props} /> : <FichaPaginaFrente {...props} />)}
          </ScrollView>

          <View style={estilos.rodape}>
            <View style={estilos.botao}>
              <BwBotao
                rotulo="↺ só esta parte"
                superficie={verso ? 'vegetal' : 'papel'}
                onPress={() => onMudar(restaurarAba(p, aba))}
              />
            </View>
            <View style={estilos.botao}>
              <BwBotao
                rotulo="↺ tudo ao padrão"
                superficie={verso ? 'vegetal' : 'papel'}
                onPress={() => onMudar(restaurarTudo())}
              />
            </View>
          </View>
          <Text style={estilos.colofao}>
            Composta em {FACES[p.face].familia}, corpo {corpo.toLocaleString('pt-BR')} sobre{' '}
            {entrelinha}.
          </Text>
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  pressionado: { opacity: 0.75 },
  monte: {
    flexShrink: 1,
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
    flexShrink: 1,
    backgroundColor: theme.sup.papel.fundo,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.papel.sombra.flutuante,
    paddingBottom: theme.esp[2],
  },
  fichaVerso: {
    backgroundColor: theme.sup.vegetal.fundo,
    borderColor: theme.sup.vegetal.borda,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: theme.esp[5],
    paddingRight: theme.esp[3],
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
    borderStyle: 'dashed',
  },
  titulo: {
    ...tipo.kicker,
    color: theme.sup.papel.tinta,
  },
  virar: {
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: theme.esp[3],
  },
  virarTexto: {
    ...tipo.marginalia,
    fontSize: 18,
    color: theme.sup.papel.acento,
  },
  controles: {
    paddingHorizontal: theme.esp[5],
    paddingTop: theme.esp[5],
    paddingBottom: theme.esp[4],
    gap: theme.esp[6],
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
  colofao: {
    fontFamily: 'EBGaramond_400Regular_Italic',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    color: theme.sup.papel.tintaFraca,
    paddingTop: theme.esp[2],
  },
}));
