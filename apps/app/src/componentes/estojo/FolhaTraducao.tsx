import { destinoDaTraducao, faltaBaixar, IDIOMAS_DE_TRADUCAO, nomeDoIdioma } from '@bookworm/core';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { baixarIdioma, idiomasBaixados, traduzir } from '../../../modules/leitor-nativo/src';
import { lembrarNoEstojo, lerEstojo } from '../../dados/leitura';
import { emLista } from '../../estojo';
import { ALVO_MINIMO } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';
import { BwIcone } from '../ficha/BwIcone';
import { BwFolhaDoEstojo, type SuperficieDoEstojo } from './BwFolhaDoEstojo';

type Estado =
  | { fase: 'traduzindo' }
  | { fase: 'falta'; idiomas: string[] }
  | { fase: 'baixando'; idiomas: string[] }
  | { fase: 'semInternet'; idiomas: string[] }
  | { fase: 'falhou' }
  | { fase: 'pronta'; texto: string };

/**
 * A ficha da tradução: do idioma do livro para o que a leitora escolher, no próprio aparelho.
 * Cada idioma é baixado uma vez, e só quando ela pede.
 */
export function FolhaTraducao({
  trecho,
  origem,
  superficie,
  onFechar,
  onGuardar,
}: {
  trecho: string;
  origem: string;
  superficie: SuperficieDoEstojo;
  onFechar: () => void;
  onGuardar: (nota: string) => void;
}) {
  const { theme } = useUnistyles();
  const [destino, setDestino] = useState(() => destinoDaTraducao(origem, lerEstojo().destino));
  const [lista, setLista] = useState(false);
  const [baixados, setBaixados] = useState<string[]>([]);
  const [estado, setEstado] = useState<Estado>({ fase: 'traduzindo' });
  const [tentativa, setTentativa] = useState(0);

  // biome-ignore lint/correctness/useExhaustiveDependencies: `tentativa` é o gatilho de tentar de novo.
  useEffect(() => {
    let viva = true;
    setEstado({ fase: 'traduzindo' });
    (async () => {
      const tem = await idiomasBaixados();
      if (!viva) return;
      setBaixados(tem);
      const idiomas = faltaBaixar(origem, destino, tem);
      if (idiomas.length > 0) {
        setEstado({ fase: 'falta', idiomas });
        return;
      }
      const texto = await traduzir(trecho, origem, destino);
      if (viva) setEstado({ fase: 'pronta', texto });
    })().catch(() => viva && setEstado({ fase: 'falhou' }));
    return () => {
      viva = false;
    };
  }, [trecho, origem, destino, tentativa]);

  const baixar = useCallback(async (idiomas: string[]) => {
    setEstado({ fase: 'baixando', idiomas });
    try {
      for (const idioma of idiomas) await baixarIdioma(idioma);
      setTentativa((n) => n + 1);
    } catch {
      setEstado({ fase: 'semInternet', idiomas });
    }
  }, []);

  function escolher(codigo: string) {
    lembrarNoEstojo({ destino: codigo });
    setDestino(codigo);
    setLista(false);
  }

  // Os que já estão no celular vêm primeiro; o resto, em ordem alfabética.
  const noCelular = (codigo: string) => codigo === 'en' || baixados.includes(codigo);
  const opcoes = IDIOMAS_DE_TRADUCAO.filter((i) => i.codigo !== origem).sort(
    (a, b) => Number(noCelular(b.codigo)) - Number(noCelular(a.codigo))
  );
  const nomes = 'idiomas' in estado ? emLista(estado.idiomas.map(nomeDoIdioma)) : '';
  const plural = 'idiomas' in estado && estado.idiomas.length > 1;

  return (
    <BwFolhaDoEstojo
      titulo="Tradução"
      superficie={superficie}
      onFechar={onFechar}
      cabeca={
        <View style={estilos.idiomas}>
          <Text style={estilos.texto(superficie)}>Do {nomeDoIdioma(origem)} para o</Text>
          <Pressable
            onPress={() => setLista((aberta) => !aberta)}
            accessibilityRole="button"
            accessibilityState={{ expanded: lista }}
            accessibilityLabel={`Traduzir para o ${nomeDoIdioma(destino)}. Mudar idioma`}
            style={estilos.destino}
          >
            <Text style={estilos.destinoTexto(superficie)}>{nomeDoIdioma(destino)}</Text>
            <BwIcone traco="abrir" cor={theme.sup[superficie].acento} lado={18} />
          </Pressable>
        </View>
      }
      acoes={
        lista ? null : estado.fase === 'pronta' ? (
          <BwBotao
            variante="primario"
            superficie={superficie}
            rotulo="Guardar como nota"
            onPress={() => onGuardar(estado.texto)}
          />
        ) : estado.fase === 'falhou' ? (
          <BwBotao
            superficie={superficie}
            rotulo="Tentar de novo"
            onPress={() => setTentativa((n) => n + 1)}
          />
        ) : 'idiomas' in estado ? (
          <BwBotao
            variante="primario"
            superficie={superficie}
            estado={estado.fase === 'baixando' ? 'carregando' : 'repouso'}
            rotulo="Baixar e traduzir"
            onPress={() => baixar(estado.idiomas)}
          />
        ) : null
      }
    >
      {lista ? (
        <ScrollView style={estilos.lista}>
          {opcoes.map(({ codigo, nome }) => (
            <Pressable
              key={codigo}
              onPress={() => escolher(codigo)}
              accessibilityRole="button"
              accessibilityState={{ selected: codigo === destino }}
              style={estilos.opcao(superficie)}
            >
              <Text style={[estilos.texto(superficie), codigo === destino && estilos.escolhida]}>
                {nome}
              </Text>
              {noCelular(codigo) && <Text style={estilos.fonte(superficie)}>já no celular</Text>}
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <ScrollView style={estilos.rolagem}>
          <Text style={estilos.original(superficie)}>{trecho}</Text>
          <View style={estilos.dobra(superficie)} />
          <View accessibilityLiveRegion="polite">
            {estado.fase === 'pronta' && (
              <>
                <Text style={estilos.traducao(superficie)}>{estado.texto}</Text>
                {/* O crédito que o Google pede ao lado de toda tradução. */}
                <Text style={estilos.fonte(superficie)}>Powered by Google Translate</Text>
              </>
            )}
            {estado.fase === 'traduzindo' && (
              <Text style={estilos.texto(superficie)}>Traduzindo…</Text>
            )}
            {estado.fase === 'falta' && (
              <Text style={estilos.texto(superficie)}>
                Falta baixar {nomes} para o celular: cerca de 30 MB{plural ? ' cada' : ''}, uma vez
                só. Depois, a tradução funciona sem internet.
              </Text>
            )}
            {estado.fase === 'baixando' && (
              <Text style={estilos.texto(superficie)}>Baixando {nomes}…</Text>
            )}
            {estado.fase === 'semInternet' && (
              <Text style={estilos.texto(superficie)}>
                Não deu para baixar {nomes}. Confira a internet e tente de novo.
              </Text>
            )}
            {estado.fase === 'falhou' && (
              <Text style={estilos.texto(superficie)}>Não deu para traduzir este trecho.</Text>
            )}
          </View>
        </ScrollView>
      )}
    </BwFolhaDoEstojo>
  );
}

const estilos = StyleSheet.create((theme) => ({
  idiomas: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: theme.esp[2],
  },
  destino: {
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[1],
  },
  destinoTexto: (s: SuperficieDoEstojo) => ({
    ...tipo.realce,
    color: theme.sup[s].acento,
    textDecorationLine: 'underline',
  }),
  texto: (s: SuperficieDoEstojo) => ({ ...tipo.corpo, color: theme.sup[s].tinta }),
  lista: { maxHeight: 297 },
  opcao: (s: SuperficieDoEstojo) => ({
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: theme.sup[s].borda,
  }),
  escolhida: tipo.realce,
  rolagem: { maxHeight: 297 },
  original: (s: SuperficieDoEstojo) => ({ ...tipo.microcopy, color: theme.sup[s].tintaFraca }),
  dobra: (s: SuperficieDoEstojo) => ({
    height: 9,
    marginVertical: theme.esp[3],
    marginHorizontal: -theme.esp[5],
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.sup[s].borda,
    experimental_backgroundImage: theme.arte.estojo.dobra,
  }),
  traducao: (s: SuperficieDoEstojo) => ({ ...tipo.traducao, color: theme.sup[s].tinta }),
  fonte: (s: SuperficieDoEstojo) => ({ ...tipo.corpoPequeno, color: theme.sup[s].tintaFraca }),
}));
