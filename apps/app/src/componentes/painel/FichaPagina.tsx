import {
  type Alinhamento,
  AVISO_DA_ROLAGEM,
  type Margem,
  type PreferenciasLeitura,
} from '@bookworm/core';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { tipo } from '../../tema/tipografia';
import { useMetades } from '../useMetades';
import { Chave, mudancaDe, Opcoes } from './pecas';

type Props = {
  preferencias: PreferenciasLeitura;
  onMudar: (p: PreferenciasLeitura) => void;
};

const MARGENS: readonly { valor: Margem; rotulo: string }[] = [
  { valor: 'estreita', rotulo: 'Estreitas' },
  { valor: 'media', rotulo: 'Médias' },
  { valor: 'larga', rotulo: 'Largas' },
];
/** A margem de cada folha de prova, já na escala tônica. */
const RECUO_DA_PROVA: Record<Margem, 3 | 9 | 18> = { estreita: 3, media: 9, larga: 18 };
const LINHAS_DA_PROVA = [100, 100, 100, 62];
const LINHAS_A_ESQUERDA = [100, 84, 94, 58];

/** Uma folha de prova em miniatura: linhas de texto assentadas com a margem e o alinhamento. */
function Prova({ recuo, larguras }: { recuo: number; larguras: readonly number[] }) {
  return (
    <View style={[estilos.prova, { paddingHorizontal: recuo }]}>
      {larguras.map((l, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: as linhas da prova são fixas
        <View key={i} style={[estilos.linhaDaProva, { width: `${l}%` }]} />
      ))}
    </View>
  );
}

/** O aparelho aberto em miniatura: uma folha de prova em cada metade, ou uma no meio. */
function ProvaAberta({ paginas }: { paginas: 1 | 2 }) {
  return (
    <View style={estilos.provaAberta}>
      <View style={estilos.folhaDaProva}>
        <Prova recuo={3} larguras={LINHAS_DA_PROVA} />
      </View>
      {paginas === 2 && (
        <View style={estilos.folhaDaProva}>
          <Prova recuo={3} larguras={LINHAS_DA_PROVA} />
        </View>
      )}
    </View>
  );
}

/** Ficha III, em cima: margens, alinhamento, o que aparece no pé e a vibração. */
export function FichaPagina({ preferencias: p, onMudar }: Props) {
  const mudar = mudancaDe(p, onMudar);
  const { metades } = useMetades();
  return (
    <>
      {/* RN-DV.25: só com o aparelho aberto, e rolando não há páginas a pôr lado a lado. */}
      {metades && !p.rolagem && (
        <Opcoes
          rotulo="Com o aparelho aberto"
          alto={54}
          valor={p.paginasAbertas}
          onMudar={(paginasAbertas) => mudar({ paginasAbertas })}
          opcoes={[
            { valor: 'duas', rotulo: 'Duas páginas', amostra: <ProvaAberta paginas={2} /> },
            { valor: 'uma', rotulo: 'Uma página', amostra: <ProvaAberta paginas={1} /> },
          ]}
        />
      )}
      <Opcoes
        rotulo="Margens"
        alto={72}
        valor={p.margem}
        onMudar={(margem) => mudar({ margem })}
        opcoes={MARGENS.map((o) => ({
          ...o,
          amostra: <Prova recuo={RECUO_DA_PROVA[o.valor]} larguras={LINHAS_DA_PROVA} />,
        }))}
      />
      <Opcoes<Alinhamento>
        rotulo="Alinhamento"
        alto={54}
        valor={p.alinhamento}
        onMudar={(alinhamento) => mudar({ alinhamento })}
        opcoes={[
          {
            valor: 'justificado',
            rotulo: 'Justificado',
            amostra: <Prova recuo={9} larguras={LINHAS_DA_PROVA} />,
          },
          {
            valor: 'esquerda',
            rotulo: 'À esquerda',
            amostra: <Prova recuo={9} larguras={LINHAS_A_ESQUERDA} />,
          },
        ]}
      />
      <Opcoes
        rotulo="Posição no pé da página"
        valor={p.ancora}
        onMudar={(ancora) => mudar({ ancora })}
        opcoes={[
          { valor: 'nenhuma', rotulo: 'Nada' },
          { valor: 'posicao', rotulo: 'Só o fio' },
          { valor: 'posicao_numero', rotulo: 'Fio e página' },
        ]}
      />
      <Chave
        rotulo="Vibração"
        ligado={p.retornoSensorial}
        onMudar={(retornoSensorial) => mudar({ retornoSensorial })}
      />
    </>
  );
}

/** Ficha III, embaixo: parágrafos, como a folha passa, e o que o aparelho faz. */
export function FichaPaginaMais({ preferencias: p, onMudar }: Props) {
  const mudar = mudancaDe(p, onMudar);
  return (
    <>
      <Opcoes
        rotulo="Entre parágrafos"
        valor={p.espacoParagrafos}
        onMudar={(espacoParagrafos) => mudar({ espacoParagrafos })}
        opcoes={[
          { valor: 'colados', rotulo: 'Colados' },
          { valor: 'meia', rotulo: 'Meia linha' },
          { valor: 'linha', rotulo: 'Uma linha' },
        ]}
      />
      <Opcoes
        rotulo="Recuo do parágrafo"
        valor={p.recuo}
        onMudar={(recuo) => mudar({ recuo })}
        opcoes={[
          { valor: 'nenhum', rotulo: 'Sem recuo' },
          { valor: 'curto', rotulo: 'Curto' },
          { valor: 'longo', rotulo: 'Longo' },
        ]}
      />
      <Opcoes
        rotulo="Passar o texto"
        valor={p.rolagem ? 'rolar' : 'paginas'}
        onMudar={(v) => mudar({ rolagem: v === 'rolar' })}
        opcoes={[
          { valor: 'paginas', rotulo: 'Virar páginas' },
          { valor: 'rolar', rotulo: 'Rolar' },
        ]}
      />
      {/* RN-02.16h: rolando, as páginas viradas (RN-03.37) não contam; o aviso informa, não pede. */}
      {p.rolagem && (
        <Text style={estilos.aviso} accessibilityLiveRegion="polite">
          {AVISO_DA_ROLAGEM}
        </Text>
      )}
      {/* Rolando não há página a virar: o jeito e as bordas somem até voltar às páginas. */}
      {p.rolagem ? null : (
        <>
          <Opcoes
            rotulo="Jeito de virar"
            valor={p.virada}
            onMudar={(virada) => mudar({ virada })}
            opcoes={[
              { valor: 'deslizar', rotulo: 'Deslizando' },
              { valor: 'instantanea', rotulo: 'De uma vez' },
            ]}
          />
          <Opcoes
            rotulo="Toque nas bordas"
            valor={p.zonasDeToque}
            onMudar={(zonasDeToque) => mudar({ zonasDeToque })}
            opcoes={[
              { valor: 'bordas', rotulo: 'Volta e avança' },
              { valor: 'dois_lados', rotulo: 'Só avança' },
              { valor: 'nenhuma', rotulo: 'Só arrasta' },
            ]}
          />
        </>
      )}
      <View>
        <Chave
          rotulo="Botões de volume viram a página"
          ligado={p.viraComVolume}
          onMudar={(viraComVolume) => mudar({ viraComVolume })}
        />
        <Chave
          rotulo="Som do papel"
          ligado={p.somDoPapel}
          onMudar={(somDoPapel) => mudar({ somDoPapel })}
        />
        <Chave
          rotulo="Manter a tela acesa"
          ligado={p.telaAcesa}
          onMudar={(telaAcesa) => mudar({ telaAcesa })}
        />
      </View>
    </>
  );
}

const estilos = StyleSheet.create((theme) => ({
  provaAberta: { flexDirection: 'row', justifyContent: 'center', gap: theme.esp[1] },
  folhaDaProva: { width: 36 },
  prova: {
    alignSelf: 'stretch',
    gap: theme.esp[1],
    paddingVertical: theme.esp[2],
    backgroundColor: theme.sup.papel.fundo,
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
  },
  aviso: {
    ...tipo.corpoPequeno,
    color: theme.sup.papel.tintaFraca,
  },
  linhaDaProva: {
    height: 2,
    backgroundColor: theme.sup.papel.tintaFraca,
  },
}));
