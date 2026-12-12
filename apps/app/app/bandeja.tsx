import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { BwBotao } from '../src/componentes/BwBotao';
import { BwEnvelope } from '../src/componentes/BwEnvelope';
import { BwFolha } from '../src/componentes/BwFolha';
import { BwCoresDaCapa } from '../src/componentes/estante/BwCoresDaCapa';
import { BwMiniaturaDeCapa } from '../src/componentes/estante/BwPrateleiras';
import { escolherCapa, marcarAberta, pintarCapa, useObra } from '../src/dados/obras';
import { type EscolhaDeCapa, podeMudarACor } from '../src/estante';
import { formatarTamanho } from '../src/formatar';
import { importarDoAparelho, type Resultado } from '../src/importacao/importar';
import { ALVO_MINIMO, espelhar, giro, raio } from '../src/tema/geometria';
import { tipo } from '../src/tema/tipografia';

const RECUSA = {
  drm: 'Este arquivo tem DRM, uma trava do vendedor. O BookWorm só abre livros sem DRM.',
  formato: 'Não parece um EPUB nem um PDF. Confira a extensão ou tente outro arquivo.',
  ilegivel: 'O EPUB está corrompido ou incompleto, e não deu para ler o texto dele.',
} as const;

/** A bandeja de entrada: pôr na mesa um arquivo da leitora, EPUB ou PDF (RN-02.1a, Q5). */
export default function Bandeja() {
  const router = useRouter();
  const { escolher } = useLocalSearchParams<{ escolher?: string }>();
  const [carregando, setCarregando] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [falha, setFalha] = useState<string | null>(null);

  async function receber(chave: string, importar: () => Promise<Resultado | null>) {
    setCarregando(chave);
    setFalha(null);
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

  /** O livro fica na estante, em Quero ler, para abrir quando a leitora quiser. */
  function adicionarABiblioteca() {
    router.replace({ pathname: '/gaveta', params: { via: 'bandeja' } });
  }

  return (
    <BwFolha kicker="Bandeja de entrada" titulo="Pôr um livro na mesa" navegacao="importar">
      <View style={estilos.soltar}>
        <Text style={estilos.micro}>Um arquivo seu, EPUB ou PDF, sem DRM.</Text>
        <BwBotao
          variante="primario"
          estado={
            carregando === 'aparelho' ? 'carregando' : carregando ? 'desabilitado' : 'repouso'
          }
          onPress={() => receber('aparelho', importarDoAparelho)}
          rotulo="Escolher arquivo"
        />
      </View>

      {falha && <Text style={estilos.lapis}>Algo deu errado ao receber o arquivo: {falha}</Text>}
      {resultado && (
        <Envelope
          resultado={resultado}
          onAbrir={abrirAgora}
          onAdicionar={adicionarABiblioteca}
          onOutro={() => setResultado(null)}
        />
      )}
    </BwFolha>
  );
}

function Envelope({
  resultado,
  onAbrir,
  onAdicionar,
  onOutro,
}: {
  resultado: Resultado;
  onAbrir: (id: string) => void;
  onAdicionar: () => void;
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
      {pdf ? (
        <>
          <Text style={estilos.texto}>
            <Text style={estilos.negrito}>Chega como fotocópia.</Text> Cada página é uma imagem
            fixa.
          </Text>
          <View style={estilos.honesto}>
            <Text style={estilos.texto}>Dá para ler e marcar onde parou.</Text>
            <Text style={estilos.texto}>
              Não dá para trocar a letra, a entrelinha nem a margem, porque o PDF não se reorganiza.
            </Text>
            <Text style={estilos.texto}>
              Grifo, lápis e dicionário dependem de extrair o texto do arquivo, e essa parte ainda
              não está decidida.
            </Text>
          </View>
        </>
      ) : (
        <>
          <Text style={estilos.texto}>
            <Text style={estilos.negrito}>Chega como livro.</Text> O texto se reorganiza na sua
            letra e conta páginas canônicas.
          </Text>
        </>
      )}
      <EscolhaDaCapa obraId={resultado.obraId} capa={resultado.capa} />
      <BwBotao
        variante="primario"
        superficie={pdf ? 'papelFundo' : 'papel'}
        onPress={() => onAbrir(resultado.obraId)}
        rotulo="Abrir agora"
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
 * A capa do livro que chegou. Se o arquivo trouxe uma, a leitora escolhe entre ela, que vem
 * marcada, e a desenhada pelo app; se não trouxe, fica a do app. Na do app, escolhe também a
 * cor. Tudo vale na hora e aparece na estante.
 */
function EscolhaDaCapa({ obraId, capa }: { obraId: string; capa: string | null }) {
  const obra = useObra(obraId);
  const [escolha, setEscolha] = useState<EscolhaDeCapa>(capa ? 'arquivo' : 'gerada');
  if (!obra) return null;
  const opcoes: { valor: EscolhaDeCapa; rotulo: string; imagem: string | null }[] = [
    { valor: 'arquivo', rotulo: 'Do arquivo', imagem: capa },
    { valor: 'gerada', rotulo: 'Do BookWorm', imagem: null },
  ];
  return (
    <View style={estilos.capas}>
      <Text style={estilos.capasTitulo}>Capa</Text>
      {capa ? (
        <View style={estilos.capasFileira} accessibilityRole="radiogroup" accessibilityLabel="Capa">
          {opcoes.map((o, i) => {
            const escolhida = escolha === o.valor;
            return (
              <Pressable
                key={o.valor}
                onPress={() => {
                  setEscolha(o.valor);
                  escolherCapa(obraId, o.valor);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: escolhida }}
                accessibilityLabel={`Capa ${o.rotulo.toLowerCase()}`}
                style={[
                  estilos.capaOpcao,
                  escolhida
                    ? estilos.capaEscolhida
                    : { transform: [{ rotate: i % 2 ? espelhar(giro.plaqueta) : giro.rotulo }] },
                ]}
              >
                <BwMiniaturaDeCapa obra={obra} imagem={o.imagem} />
                <Text style={[estilos.capaRotulo, escolhida && estilos.capaRotuloEscolhido]}>
                  {o.rotulo}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : (
        <View style={estilos.capaSozinha}>
          <BwMiniaturaDeCapa obra={obra} imagem={null} />
        </View>
      )}
      {podeMudarACor({ capa, capaEscolhida: escolha }) && (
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
    gap: theme.esp[5],
  },
  capaSozinha: {
    width: '50%',
    alignSelf: 'center',
    padding: theme.esp[3],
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
