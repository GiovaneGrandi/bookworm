import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { cabecaDaBandeja } from '../src/bandeja';
import { BwBotao } from '../src/componentes/BwBotao';
import { BwEnvelope } from '../src/componentes/BwEnvelope';
import { BwFolha } from '../src/componentes/BwFolha';
import { BwCoresDaCapa } from '../src/componentes/estante/BwCoresDaCapa';
import { BwMiniaturaDeCapa } from '../src/componentes/estante/BwPrateleiras';
import { BwBandejaDeArame } from '../src/componentes/mesa/BwBandejaDeArame';
import { useMetades } from '../src/componentes/useMetades';
import { escolherCapa, marcarAberta, pintarCapa, useObra } from '../src/dados/obras';
import { type EscolhaDeCapa, podeMudarACor } from '../src/estante';
import { formatarTamanho } from '../src/formatar';
import { IMAGEM_RECUSADA, subirCapa } from '../src/importacao/capaPropria';
import { importarDoAparelho, type Resultado } from '../src/importacao/importar';
import { ALVO_MINIMO, espelhar, giro, raio } from '../src/tema/geometria';
import { tipo } from '../src/tema/tipografia';

const RECUSA = {
  drm: 'Este arquivo tem DRM, uma trava do vendedor. O BookWorm só abre livros sem DRM.',
  formato: 'Não parece um EPUB nem um PDF. Confira a extensão ou tente outro arquivo.',
  ilegivel: 'O EPUB está corrompido ou incompleto, e não deu para ler o texto dele.',
} as const;

const ROTULO_DE_CHECAR = 'Checar: abrir só para conferir a importação, sem contar como leitura';
/** O desenho da bandeja no convite do aparelho aberto, sobre o tamanho dele na mesa. */
const BANDEJA_NO_CONVITE = 1.7;
/** No Flip, a folha é metade da tela de um celular. */
const BANDEJA_NO_FLIP = 1.1;

/** A bandeja de entrada: pôr na mesa um arquivo da leitora, EPUB ou PDF (RN-02.1a, Q5). */
export default function Bandeja() {
  const router = useRouter();
  const { escolher } = useLocalSearchParams<{ escolher?: string }>();
  const { concha, meiaTela } = useMetades();
  const [carregando, setCarregando] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  // RN-02.1h: Cancelar importação, no Checar, apaga o livro; a bandeja volta a esperar outro.
  const recemChegada = resultado?.tipo === 'importada' ? resultado.obraId : '';
  const chegada = useObra(recemChegada);
  const [cancelada, setCancelada] = useState<string | null>(null);
  const viuAChegada = useRef(false);
  if (chegada) viuAChegada.current = true;
  useEffect(() => {
    if (resultado?.tipo === 'importada' && viuAChegada.current && !chegada) {
      setCancelada(resultado.titulo);
      setResultado(null);
      viuAChegada.current = false;
    }
  }, [chegada, resultado]);

  async function receber(chave: string, importar: () => Promise<Resultado | null>) {
    setCarregando(chave);
    setFalha(null);
    setCancelada(null);
    viuAChegada.current = false;
    try {
      const r = await importar();
      if (r) setResultado(r);
    } catch (e) {
      setFalha(String(e instanceof Error ? e.message : e));
    } finally {
      setCarregando(null);
    }
  }

  // O atalho "Escolher arquivo" do menu rápido da mesa (v2) já chega abrindo o seletor.
  // biome-ignore lint/correctness/useExhaustiveDependencies: só na chegada
  useEffect(() => {
    if (escolher === '1') receber('aparelho', importarDoAparelho);
  }, []);

  function abrirAgora(obraId: string) {
    marcarAberta(obraId);
    router.replace(`/leitor/${obraId}`);
  }

  /** RN-02.1h: abrir só para conferir, sem sessão; volta-se para cá ao decidir. */
  function checar(obraId: string) {
    router.push({ pathname: '/leitor/[id]', params: { id: obraId, checar: '1' } });
  }

  /** O livro fica na estante, em Quero ler, para abrir quando a leitora quiser. */
  function adicionarABiblioteca() {
    router.replace({ pathname: '/gaveta', params: { via: 'bandeja' } });
  }

  return (
    <BwFolha {...cabecaDaBandeja(resultado, meiaTela)} navegacao="importar" meiaTela>
      {/* Com o aparelho aberto, o convite dá lugar ao que chegou (RN-DV.13). */}
      {!(meiaTela && resultado) && (
        <View style={meiaTela ? estilos.convite : estilos.soltar}>
          {meiaTela && (
            <View
              style={[estilos.bandeja, concha && estilos.bandejaNoFlip]}
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
            >
              <BwBandejaDeArame escala={concha ? BANDEJA_NO_FLIP : BANDEJA_NO_CONVITE} />
            </View>
          )}
          <Text style={[estilos.micro, meiaTela && estilos.microNoConvite]}>
            Um arquivo seu, EPUB ou PDF, sem DRM.
          </Text>
          <BwBotao
            variante="primario"
            estado={
              carregando === 'aparelho' ? 'carregando' : carregando ? 'desabilitado' : 'repouso'
            }
            onPress={() => receber('aparelho', importarDoAparelho)}
            rotulo="Escolher arquivo"
          />
        </View>
      )}

      {falha && <Text style={estilos.lapis}>Algo deu errado ao receber o arquivo: {falha}</Text>}
      {cancelada && (
        <Text style={estilos.lapis}>
          Importação de {cancelada} cancelada. O arquivo saiu do app.
        </Text>
      )}
      {resultado?.tipo === 'importada' && meiaTela && (
        <Chegada
          resultado={resultado}
          autor={chegada?.autor ?? null}
          onAbrir={abrirAgora}
          onChecar={checar}
          onAdicionar={adicionarABiblioteca}
        />
      )}
      {resultado && !(resultado.tipo === 'importada' && meiaTela) && (
        <Envelope
          sozinho={meiaTela}
          resultado={resultado}
          onAbrir={abrirAgora}
          onChecar={checar}
          onAdicionar={adicionarABiblioteca}
          onOutro={() => setResultado(null)}
        />
      )}
    </BwFolha>
  );
}

type Importada = Extract<Resultado, { tipo: 'importada' }>;

type Decisoes = {
  onAbrir: (id: string) => void;
  onChecar: (id: string) => void;
  onAdicionar: () => void;
};

/** O livro que chegou, na folha inteira do aparelho aberto; o título dele é o da folha. */
function Chegada({
  resultado,
  autor,
  onAbrir,
  onChecar,
  onAdicionar,
}: Decisoes & { resultado: Importada; autor: string | null }) {
  return (
    <>
      <Text style={estilos.quem}>
        {[autor, formatarTamanho(resultado.tamanho)].filter(Boolean).join(' · ')}
      </Text>
      <ComoChega pdf={resultado.formato === 'pdf'} />
      <EscolhaDaCapa obraId={resultado.obraId} />
      <View style={estilos.decisoes}>
        <BwBotao
          variante="primario"
          onPress={() => onAbrir(resultado.obraId)}
          rotulo="Abrir agora"
        />
        <BwBotao onPress={onAdicionar} rotulo="Adicionar à biblioteca" />
        <BwBotao
          onPress={() => onChecar(resultado.obraId)}
          rotulo="Checar"
          rotuloAcessivel={ROTULO_DE_CHECAR}
        />
      </View>
    </>
  );
}

/** O que muda na leitura conforme o arquivo: o EPUB se reorganiza; o PDF é fotocópia. */
function ComoChega({ pdf }: { pdf: boolean }) {
  return pdf ? (
    <>
      <Text style={estilos.texto}>
        <Text style={estilos.negrito}>Chega como fotocópia.</Text> Cada página é uma imagem fixa.
      </Text>
      <View style={estilos.honesto}>
        <Text style={estilos.texto}>Dá para ler e marcar onde parou.</Text>
        <Text style={estilos.texto}>
          Não dá para trocar a letra, a entrelinha nem a margem, porque o PDF não se reorganiza.
        </Text>
        <Text style={estilos.texto}>
          Grifo, lápis e dicionário dependem de extrair o texto do arquivo, e essa parte ainda não
          está decidida.
        </Text>
      </View>
    </>
  ) : (
    <Text style={estilos.texto}>
      <Text style={estilos.negrito}>Chega como livro.</Text> O texto se reorganiza na sua letra e
      conta páginas canônicas.
    </Text>
  );
}

function Envelope({
  sozinho,
  resultado,
  onAbrir,
  onChecar,
  onAdicionar,
  onOutro,
}: Decisoes & {
  /** Sem o convite acima, o envelope precisa levar de volta a ele. */
  sozinho: boolean;
  resultado: Resultado;
  onOutro: () => void;
}) {
  if (resultado.tipo === 'recusada') {
    return (
      <BwEnvelope
        selo="?"
        nomeArquivo={resultado.nomeArquivo}
        meta="não entrou"
        superficie="papelFundo"
      >
        <Text style={estilos.texto}>{RECUSA[resultado.motivo]}</Text>
        <BwBotao onPress={onOutro} superficie="papelFundo" rotulo="Tentar outro" />
      </BwEnvelope>
    );
  }
  if (resultado.tipo === 'ja_na_gaveta') {
    return (
      <BwEnvelope
        selo={resultado.formato === 'pdf' ? 'PDF' : 'EPUB'}
        nomeArquivo={resultado.nomeArquivo}
        meta="não entrou de novo"
      >
        <Text style={estilos.lapis}>
          {resultado.titulo} já está na sua gaveta. Um arquivo com o mesmo nome não entra duas
          vezes.
        </Text>
        <BwBotao
          variante="primario"
          onPress={() => onAbrir(resultado.obraId)}
          rotulo="Abrir agora"
        />
        {sozinho && <BwBotao onPress={onOutro} rotulo="Tentar outro" />}
      </BwEnvelope>
    );
  }

  const pdf = resultado.formato === 'pdf';
  return (
    <BwEnvelope
      selo={pdf ? 'PDF' : 'EPUB'}
      nomeArquivo={resultado.nomeArquivo}
      meta={`${formatarTamanho(resultado.tamanho)} · chegou agora`}
      superficie={pdf ? 'papelFundo' : 'papel'}
      espelhado={pdf}
    >
      <ComoChega pdf={pdf} />
      <EscolhaDaCapa obraId={resultado.obraId} />
      <BwBotao
        variante="primario"
        superficie={pdf ? 'papelFundo' : 'papel'}
        onPress={() => onAbrir(resultado.obraId)}
        rotulo="Abrir agora"
      />
      <BwBotao
        superficie={pdf ? 'papelFundo' : 'papel'}
        onPress={() => onChecar(resultado.obraId)}
        rotulo="Checar"
        rotuloAcessivel={ROTULO_DE_CHECAR}
      />
      <BwBotao
        superficie={pdf ? 'papelFundo' : 'papel'}
        onPress={onAdicionar}
        rotulo="Adicionar à biblioteca"
      />
    </BwEnvelope>
  );
}

/**
 * A capa do livro que chegou: a do arquivo, se ele trouxe uma, que vem marcada; a desenhada pelo
 * app, em que se escolhe também a cor; ou uma imagem que a leitora sobe. Tudo vale na hora e
 * aparece na estante.
 */
function EscolhaDaCapa({ obraId }: { obraId: string }) {
  const obra = useObra(obraId);
  const [recusada, setRecusada] = useState(false);
  if (!obra) return null;
  const opcoes: { valor: EscolhaDeCapa; rotulo: string; imagem: string | null }[] = [
    ...(obra.capa ? [{ valor: 'arquivo' as const, rotulo: 'Do arquivo', imagem: obra.capa }] : []),
    { valor: 'gerada', rotulo: 'Do BookWorm', imagem: null },
    { valor: 'propria', rotulo: 'Sua imagem', imagem: obra.capaPropria },
  ];

  /** Sem imagem ainda, ou tocando de novo na que está marcada, abre o seletor. */
  async function escolher(valor: EscolhaDeCapa) {
    setRecusada(false);
    if (valor === 'propria' && (!obra?.capaPropria || obra.capaEscolhida === 'propria')) {
      setRecusada((await subirCapa(obraId)) === 'recusada');
    } else {
      escolherCapa(obraId, valor);
    }
  }

  return (
    <View style={estilos.capas}>
      <Text style={estilos.capasTitulo}>Capa</Text>
      <View style={estilos.capasFileira} accessibilityRole="radiogroup" accessibilityLabel="Capa">
        {opcoes.map((o, i) => {
          const escolhida = obra.capaEscolhida === o.valor;
          const porSubir = o.valor === 'propria' && !o.imagem;
          return (
            <Pressable
              key={o.valor}
              onPress={() => escolher(o.valor)}
              accessibilityRole="radio"
              accessibilityState={{ selected: escolhida }}
              accessibilityLabel={
                o.valor === 'propria' ? o.rotulo : `Capa ${o.rotulo.toLowerCase()}`
              }
              accessibilityHint={
                porSubir
                  ? 'Abre as imagens do aparelho'
                  : o.valor === 'propria' && escolhida
                    ? 'Toque para trocar a imagem'
                    : undefined
              }
              style={[
                estilos.capaOpcao,
                escolhida
                  ? estilos.capaEscolhida
                  : { transform: [{ rotate: i % 2 ? espelhar(giro.plaqueta) : giro.rotulo }] },
              ]}
            >
              {porSubir ? (
                <View style={estilos.capaPorSubir}>
                  <Text style={estilos.mais}>+</Text>
                </View>
              ) : (
                <BwMiniaturaDeCapa obra={obra} imagem={o.imagem} />
              )}
              <Text style={[estilos.capaRotulo, escolhida && estilos.capaRotuloEscolhido]}>
                {o.rotulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {recusada ? (
        <Text style={estilos.lapis}>{IMAGEM_RECUSADA}</Text>
      ) : (
        obra.capaEscolhida === 'propria' && (
          <Text style={estilos.lapis}>toque nela de novo para trocar a imagem</Text>
        )
      )}
      {podeMudarACor(obra) && (
        <BwCoresDaCapa escolhida={obra.corCapa} onEscolher={(nome) => pintarCapa(obraId, nome)} />
      )}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  capas: {
    gap: theme.esp[3],
  },
  capasTitulo: {
    fontFamily: 'Spectral_600SemiBold',
    fontSize: 17,
    lineHeight: 24,
    color: theme.sup.papel.tinta,
  },
  capasFileira: {
    flexDirection: 'row',
    gap: theme.esp[3],
  },
  capaPorSubir: {
    aspectRatio: 2 / 3,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: theme.sup.papelFundo.tintaFraca,
  },
  mais: {
    ...tipo.tituloCapitulo,
    color: theme.sup.papelFundo.tintaFraca,
  },
  capaOpcao: {
    flex: 1,
    minHeight: ALVO_MINIMO,
    gap: theme.esp[2],
    padding: theme.esp[3],
    backgroundColor: theme.sup.papelFundo.fundo,
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.papel.sombra.pousado,
  },
  capaEscolhida: {
    backgroundColor: theme.sup.papel.fundo,
    borderWidth: 1.5,
    borderColor: theme.semantico.papel.selecionadoBorda,
    boxShadow: theme.sup.papel.sombra.erguido,
    transform: [{ translateY: -6 }],
  },
  capaRotulo: {
    ...tipo.corpoPequeno,
    textAlign: 'center',
    color: theme.sup.papel.tintaFraca,
  },
  capaRotuloEscolhido: {
    color: theme.sup.papel.acento,
  },
  convite: { gap: theme.esp[5] },
  bandeja: { alignItems: 'center', marginTop: theme.esp[8], marginBottom: theme.esp[7] },
  bandejaNoFlip: { marginTop: theme.esp[5], marginBottom: theme.esp[2] },
  microNoConvite: { textAlign: 'left', color: theme.sup.papel.tinta },
  quem: { ...tipo.corpo, color: theme.sup.papel.tintaFraca },
  decisoes: { gap: theme.esp[3], marginTop: 'auto', paddingTop: theme.esp[5] },
  soltar: {
    marginTop: theme.esp[4],
    padding: theme.esp[5],
    gap: theme.esp[4],
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: theme.sup.papelFundo.borda,
    backgroundColor: theme.sup.papelFundo.fundo,
    ...raio.irregularM,
  },
  micro: {
    ...tipo.microcopy,
    color: theme.sup.papelFundo.tinta,
    textAlign: 'center',
  },
  texto: {
    ...tipo.corpo,
    color: theme.sup.papel.tinta,
  },
  negrito: {
    fontFamily: 'Spectral_600SemiBold',
  },
  honesto: {
    borderLeftWidth: 3,
    borderLeftColor: theme.sup.papel.tintaFraca,
    paddingLeft: theme.esp[4],
    gap: theme.esp[2],
  },
  lapis: {
    ...tipo.marginalia,
    color: theme.sup.papel.tintaFraca,
    transform: [{ rotate: '-1deg' }],
  },
}));
