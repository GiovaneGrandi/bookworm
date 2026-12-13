import { explicarSemEstudo, nomeDoIdioma, outraOrigem } from '@bookworm/core';
import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { ALVO_MINIMO } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';
import type { ModoEstudo } from '../estudo/useModoEstudo';
import { Chave, Kicker, Opcoes } from './pecas';

type Props = {
  modo: ModoEstudo;
  /** O idioma que o EPUB declara; a correção manual vale mais (RN-02.31). */
  idiomaDoLivro: string;
};

const nome = (idioma: string) => {
  const n = nomeDoIdioma(idioma);
  return n.charAt(0).toUpperCase() + n.slice(1);
};

/**
 * O modo estudo no alto da ficha Página (RN-02.29): vale só para este livro. A chave, o idioma
 * lido do EPUB com a correção à mão, o tutor visível ou dobrado e o pacote de idioma.
 */
export function FichaEstudo({ modo, idiomaDoLivro }: Props) {
  const { estudo, par, disponivelNoAparelho, pacote, faltam } = modo;
  const motivo = par.disponivel ? null : par.motivo;
  const desabilitado = !disponivelNoAparelho || motivo !== null;
  const origem = estudo.origem ?? idiomaDoLivro;
  const corrigir = () => {
    const nova = outraOrigem(origem);
    modo.mudar({ origem: nova === idiomaDoLivro ? null : nova });
  };
  const pacotes = (faltam.length ? faltam : par.disponivel ? [par.para] : [])
    .map(nomeDoIdioma)
    .join(' e ');

  return (
    <View style={estilos.bloco}>
      <Kicker texto="Modo estudo · só neste livro" />
      <Chave
        rotulo="Ler com a tradução de cada frase"
        ligado={estudo.ligado}
        desabilitado={desabilitado}
        onMudar={(ligado) => modo.mudar({ ligado })}
      />
      {!disponivelNoAparelho ? (
        <Text style={estilos.nota}>Esta versão do app não traz a tradução no aparelho.</Text>
      ) : motivo ? (
        <Text style={estilos.nota}>{explicarSemEstudo(motivo)}</Text>
      ) : null}

      {motivo !== 'pdf' && disponivelNoAparelho && (
        <View style={estilos.idioma}>
          <View style={estilos.idiomaTexto}>
            <Text style={estilos.rotulo}>Idioma do livro</Text>
            <Text style={estilos.valor}>
              {par.disponivel ? `${nome(par.de)} → ${nome(par.para)}` : nome(origem)}
            </Text>
            <Text style={estilos.nota}>
              {estudo.origem ? 'corrigido à mão' : 'lido do próprio EPUB'}
            </Text>
          </View>
          <Pressable
            onPress={corrigir}
            accessibilityRole="button"
            accessibilityLabel={`Corrigir o idioma do livro para ${nomeDoIdioma(outraOrigem(origem))}`}
            style={({ pressed }) => [estilos.corrigir, pressed && estilos.pressionado]}
          >
            <Text style={estilos.corrigirTexto}>corrigir</Text>
          </Pressable>
        </View>
      )}

      {estudo.ligado && par.disponivel && disponivelNoAparelho && (
        <>
          <Opcoes
            rotulo="Tutor"
            valor={estudo.tutor}
            onMudar={(tutor) => modo.mudar({ tutor })}
            opcoes={[
              { valor: 'visivel', rotulo: 'Visível' },
              { valor: 'dobrado', rotulo: 'Dobrado' },
            ]}
          />
          <Opcoes
            rotulo="Uma tira a cada"
            valor={estudo.frequencia}
            onMudar={(frequencia) => modo.mudar({ frequencia })}
            opcoes={[
              { valor: 'frase', rotulo: 'Frase' },
              { valor: 'duasFrases', rotulo: '2 frases' },
              { valor: 'tresFrases', rotulo: '3 frases' },
              { valor: 'paragrafo', rotulo: 'Parágrafo' },
            ]}
          />
          {pacote === 'baixando' || pacote === 'verificando' ? (
            <Text style={estilos.nota}>
              Baixando o pacote de {pacotes} (cerca de 30 MB, só na primeira vez)…
            </Text>
          ) : pacote === 'semInternet' ? (
            <View style={estilos.idioma}>
              <Text style={[estilos.nota, estilos.idiomaTexto]}>
                Sem internet: o pacote de {pacotes} baixa quando a conexão voltar.
              </Text>
              <BwBotao rotulo="Tentar de novo" onPress={modo.baixar} />
            </View>
          ) : null}
        </>
      )}

      {disponivelNoAparelho && motivo !== 'pdf' && (
        <Text style={estilos.nota}>
          Tradução automática, feita no aparelho: o texto traduzido não sai do celular.
        </Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  pressionado: { opacity: 0.75 },
  bloco: {
    gap: theme.esp[2],
  },
  idioma: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[3],
  },
  idiomaTexto: {
    flex: 1,
  },
  rotulo: {
    ...tipo.kicker,
    color: theme.sup.papel.tinta,
  },
  valor: {
    ...tipo.corpo,
    color: theme.sup.papel.tinta,
  },
  nota: {
    ...tipo.corpoPequeno,
    color: theme.sup.papel.tintaFraca,
  },
  corrigir: {
    minHeight: ALVO_MINIMO,
    minWidth: ALVO_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: theme.esp[3],
  },
  corrigirTexto: {
    ...tipo.kickerAbertura,
    color: theme.sup.papel.acento,
    textDecorationLine: 'underline',
  },
}));
