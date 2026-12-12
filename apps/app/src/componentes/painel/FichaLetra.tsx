import {
  aplicar,
  CORPO,
  corpoEfetivo,
  type Espaco,
  entrelinhaEfetiva,
  FACES,
  type Face,
  type Peso,
  type PreferenciasLeitura,
} from '@bookworm/core';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { ALVO_MINIMO } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { giroDe, Kicker, Opcoes, Passo } from './pecas';

type Props = {
  preferencias: PreferenciasLeitura;
  onMudar: (p: PreferenciasLeitura) => void;
};

/** A face de cada espécime no próprio painel: a fonte carregada no app com o mesmo desenho. */
const AMOSTRA: Record<Face, string> = {
  spectral: 'Spectral_400Regular',
  eb_garamond: 'EBGaramond_400Regular',
  public_sans: 'PublicSans_400Regular',
  atkinson: 'AtkinsonHyperlegible_400Regular',
  courier_prime: 'CourierPrime_400Regular',
};

const PAPEL_DA_FACE: Record<string, string> = {
  serifada: 'serifada de livro',
  old_style: 'serifada antiga',
  sans: 'sem serifa',
  alta_legibilidade: 'alta legibilidade',
  monoespaco: 'máquina de escrever',
};

const ROMANOS = ['I', 'II', 'III', 'IV', 'V'];
const TRECHO =
  'Uma noite destas, vindo da cidade para o Engenho Novo, encontrei no trem da Central um rapaz aqui do bairro.';

const px = (v: number) => v.toLocaleString('pt-BR');

/** Frente da ficha II: as faces como fichas de espécime, e o tamanho e a entrelinha. */
export function FichaLetraFrente({ preferencias: p, onMudar }: Props) {
  const mudar = (m: Partial<PreferenciasLeitura>) => onMudar(aplicar(p, m));
  const corpo = corpoEfetivo(p);
  const entrelinha = entrelinhaEfetiva(p);
  const faces = Object.keys(FACES) as Face[];

  return (
    <>
      <View style={estilos.grupo} accessibilityRole="radiogroup" accessibilityLabel="Face">
        <Kicker texto="Face · fichas de espécime" />
        <View style={estilos.especimes}>
          {faces.map((f, i) => {
            const escolhida = p.face === f;
            const face = FACES[f];
            return (
              <Pressable
                key={f}
                onPress={() => mudar({ face: f })}
                accessibilityRole="radio"
                accessibilityState={{ selected: escolhida }}
                accessibilityLabel={`Face ${face.familia}, ${PAPEL_DA_FACE[face.papel]}`}
                style={({ pressed }) => [
                  estilos.especime,
                  escolhida ? estilos.especimeEscolhido : { transform: [{ rotate: giroDe(i) }] },
                  pressed && estilos.pressionado,
                ]}
              >
                <View style={estilos.especimeTopo}>
                  <Text style={estilos.especimeNumero}>Nº {ROMANOS[i]}</Text>
                  <Text
                    style={[
                      estilos.especimeNome,
                      { fontFamily: AMOSTRA[f] },
                      escolhida && estilos.acento,
                    ]}
                    numberOfLines={1}
                  >
                    {face.familia}
                  </Text>
                  {escolhida ? (
                    <Text style={estilos.especimeMedida}>
                      {PAPEL_DA_FACE[face.papel]} · {px(corpo)}/{entrelinha}
                    </Text>
                  ) : null}
                </View>
                {escolhida ? (
                  <Text
                    style={[
                      estilos.trecho,
                      { fontFamily: AMOSTRA[f], fontSize: corpo, lineHeight: entrelinha },
                    ]}
                    numberOfLines={2}
                  >
                    {TRECHO}
                  </Text>
                ) : (
                  <Text style={[estilos.trechoCurto, { fontFamily: AMOSTRA[f] }]} numberOfLines={1}>
                    Uma noite destas, vindo da cidade…
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={estilos.medidas}>
        <View style={estilos.medida}>
          <Kicker texto="Tamanho" />
          <View style={estilos.caixa}>
            <Passo
              simbolo="A−"
              rotulo="Letra menor"
              desabilitado={corpo <= CORPO.min}
              onPress={() => mudar({ ajusteCorpo: p.ajusteCorpo - 1 })}
            />
            <Text style={estilos.valor} accessibilityLiveRegion="polite">
              {px(corpo)}
            </Text>
            <Passo
              simbolo="A+"
              rotulo="Letra maior"
              desabilitado={corpo >= CORPO.max}
              onPress={() => mudar({ ajusteCorpo: p.ajusteCorpo + 1 })}
            />
          </View>
        </View>
        <View style={estilos.medida}>
          <Kicker texto="Entrelinha" />
          <View style={estilos.caixa}>
            <Passo
              simbolo="−"
              rotulo="Linhas mais juntas"
              desabilitado={entrelinha <= Math.ceil(corpo * 1.2)}
              onPress={() => mudar({ ajusteEntrelinha: p.ajusteEntrelinha - 1 })}
            />
            <Text style={estilos.valor} accessibilityLiveRegion="polite">
              {entrelinha}
            </Text>
            <Passo
              simbolo="+"
              rotulo="Linhas mais soltas"
              desabilitado={entrelinha >= Math.floor(corpo * 2.2)}
              onPress={() => mudar({ ajusteEntrelinha: p.ajusteEntrelinha + 1 })}
            />
          </View>
        </View>
      </View>
    </>
  );
}

const PESOS: readonly { valor: Peso; rotulo: string; fonte: string }[] = [
  { valor: 'fina', rotulo: 'Fina', fonte: 'Spectral_400Regular' },
  { valor: 'normal', rotulo: 'Normal', fonte: 'Spectral_500Medium' },
  { valor: 'grossa', rotulo: 'Grossa', fonte: 'Spectral_600SemiBold' },
];
const ESPACOS: readonly { valor: Espaco; rotulo: string }[] = [
  { valor: 'normal', rotulo: 'Normal' },
  { valor: 'aberto', rotulo: 'Aberto' },
  { valor: 'largo', rotulo: 'Largo' },
];
const ENTRE_LETRAS: Record<Espaco, number> = { normal: 0, aberto: 1.5, largo: 3 };
const ENTRE_PALAVRAS = { normal: 3, aberto: 6, largo: 12 } as const;

/** Verso da ficha II: peso e espaços, cada opção mostrando o efeito numa amostra. */
export function FichaLetraVerso({ preferencias: p, onMudar }: Props) {
  const mudar = (m: Partial<PreferenciasLeitura>) => onMudar(aplicar(p, m));
  return (
    <>
      <Opcoes
        rotulo="Peso da letra"
        alto={54}
        valor={p.peso}
        onMudar={(peso) => mudar({ peso })}
        opcoes={PESOS.map((o) => ({
          ...o,
          amostra: <Text style={[estilos.amostra, { fontFamily: o.fonte }]}>Aa</Text>,
        }))}
      />
      <Opcoes
        rotulo="Espaço entre letras"
        alto={54}
        valor={p.espacoLetras}
        onMudar={(espacoLetras) => mudar({ espacoLetras })}
        opcoes={ESPACOS.map((o) => ({
          ...o,
          amostra: (
            <Text style={[estilos.amostra, { letterSpacing: ENTRE_LETRAS[o.valor] }]}>lua</Text>
          ),
        }))}
      />
      <Opcoes
        rotulo="Espaço entre palavras"
        alto={54}
        valor={p.espacoPalavras}
        onMudar={(espacoPalavras) => mudar({ espacoPalavras })}
        opcoes={ESPACOS.map((o) => ({
          ...o,
          amostra: (
            <View style={[estilos.palavras, { gap: ENTRE_PALAVRAS[o.valor] }]}>
              <Text style={estilos.amostra}>da</Text>
              <Text style={estilos.amostra}>lua</Text>
            </View>
          ),
        }))}
      />
    </>
  );
}

const estilos = StyleSheet.create((theme) => ({
  grupo: { gap: theme.esp[3] },
  pressionado: { opacity: 0.75 },
  acento: { color: theme.sup.papel.acento },
  especimes: { gap: theme.esp[2] },
  especime: {
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
    gap: theme.esp[1],
    paddingHorizontal: theme.esp[4],
    paddingVertical: theme.esp[2],
    backgroundColor: theme.sup.papelFundo.fundo,
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.papel.sombra.pousado,
  },
  especimeEscolhido: {
    paddingVertical: theme.esp[4],
    backgroundColor: theme.sup.papel.fundo,
    borderWidth: 1.5,
    borderColor: theme.semantico.papel.selecionadoBorda,
    boxShadow: theme.sup.papel.sombra.erguido,
    transform: [{ translateY: -3 }],
  },
  especimeTopo: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: theme.esp[3],
  },
  especimeNumero: {
    ...tipo.kicker,
    color: theme.sup.papel.tintaFraca,
  },
  especimeNome: {
    fontSize: 17,
    lineHeight: 24,
    color: theme.sup.papel.tinta,
  },
  especimeMedida: {
    ...tipo.kickerMicro,
    flex: 1,
    textAlign: 'right',
    color: theme.sup.papel.tintaFraca,
  },
  trecho: {
    color: theme.sup.papel.tinta,
  },
  trechoCurto: {
    fontSize: 13,
    lineHeight: 18,
    color: theme.sup.papel.tintaFraca,
  },
  medidas: {
    flexDirection: 'row',
    gap: theme.esp[5],
  },
  medida: {
    flex: 1,
    gap: theme.esp[3],
  },
  caixa: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  valor: {
    fontFamily: 'Spectral_400Regular',
    fontSize: 22,
    lineHeight: 27,
    fontVariant: ['tabular-nums'],
    color: theme.sup.papel.tinta,
  },
  amostra: {
    fontFamily: 'Spectral_400Regular',
    fontSize: 18,
    lineHeight: 24,
    color: theme.sup.papel.tinta,
  },
  palavras: {
    flexDirection: 'row',
  },
}));
