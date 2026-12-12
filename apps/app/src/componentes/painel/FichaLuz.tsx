import {
  aplicar,
  CARTELA_DE_TEMPERATURA,
  cabeMaisUmaPredefinicao,
  limparNomeDePredefinicao,
  MARCAS_DE_BRILHO,
  NOME_DE_PREDEFINICAO_MAX,
  notaDaTemperatura,
  PREDEFINICOES_DE_FABRICA,
  type Predefinicao,
  type PreferenciasLeitura,
  predefinicaoAtiva,
  TEMPERATURA_LUZ,
  type TemaLeitura,
} from '@bookworm/core';
import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { guardarPredefinicao, tirarPredefinicao, usePredefinicoes } from '../../dados/leitura';
import { ALVO_MINIMO, espelhar, giro } from '../../tema/geometria';
import { amostraDeLuzSobrePapel } from '../../tema/leitura';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';
import { Chave, giroDe, Kicker, Nota, Passo } from './pecas';

type Props = {
  preferencias: PreferenciasLeitura;
  onMudar: (p: PreferenciasLeitura) => void;
  temperaturaAgora: number;
};

const kelvin = (k: number) => `${k.toLocaleString('pt-BR')} K`;
const maisPerto = (lista: readonly number[], v: number) =>
  lista.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));

const TEMAS: readonly { valor: TemaLeitura; rotulo: string }[] = [
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'sepia', rotulo: 'Sépia' },
  { valor: 'escuro', rotulo: 'Escuro' },
  { valor: 'preto', rotulo: 'Preto' },
];

/** Frente da ficha I: predefinições, temperatura, brilho e tema. */
export function FichaLuzFrente({ preferencias: p, onMudar, temperaturaAgora }: Props) {
  const { theme } = useUnistyles();
  const mudar = (m: Partial<PreferenciasLeitura>) => onMudar(aplicar(p, m));
  // Escolher uma temperatura à mão vence o horário: ela passa a valer na hora.
  const temperatura = (k: number) => mudar({ temperatura: k, temperaturaPeloHorario: false });
  const amostraPerto = maisPerto(CARTELA_DE_TEMPERATURA, temperaturaAgora);
  const marcaPerto = maisPerto(MARCAS_DE_BRILHO, p.brilho);
  const nota = p.temperaturaPeloHorario
    ? 'acompanhando o horário'
    : notaDaTemperatura(temperaturaAgora);

  return (
    <>
      <Etiquetas preferencias={p} onMudar={onMudar} />

      <View style={estilos.grupo}>
        <Kicker nota={nota} texto="Temperatura da luz" />
        <View style={estilos.linhaDoNumero}>
          <Passo
            simbolo="−"
            rotulo="Luz mais quente"
            desabilitado={temperaturaAgora <= TEMPERATURA_LUZ.min}
            onPress={() => temperatura(temperaturaAgora - 100)}
          />
          <Text
            style={estilos.numero}
            accessibilityLiveRegion="polite"
            accessibilityLabel={`Temperatura ${kelvin(temperaturaAgora)}, ${nota}`}
          >
            {kelvin(temperaturaAgora)}
          </Text>
          <Passo
            simbolo="+"
            rotulo="Luz mais fria"
            desabilitado={temperaturaAgora >= TEMPERATURA_LUZ.max}
            onPress={() => temperatura(temperaturaAgora + 100)}
          />
        </View>
        <View style={estilos.cartela}>
          {CARTELA_DE_TEMPERATURA.map((k) => {
            const escolhida = k === amostraPerto;
            return (
              <Pressable
                key={k}
                onPress={() => temperatura(k)}
                accessibilityRole="radio"
                accessibilityState={{ selected: escolhida }}
                accessibilityLabel={`${kelvin(k)}, ${notaDaTemperatura(k)}`}
                style={estilos.amostraAlvo}
              >
                <View
                  style={[
                    estilos.amostra,
                    { backgroundColor: amostraDeLuzSobrePapel(k) },
                    escolhida && estilos.amostraEscolhida,
                  ]}
                />
              </Pressable>
            );
          })}
        </View>
        <View style={estilos.escala}>
          <Text style={estilos.escalaTexto}>2.700 K · vela</Text>
          <Text style={estilos.escalaTexto}>neutra</Text>
          <Text style={estilos.escalaTexto}>céu · 6.500 K</Text>
        </View>
      </View>

      <View style={estilos.grupo} accessibilityRole="adjustable" accessibilityLabel="Brilho">
        <Kicker nota={`${Math.round(p.brilho * 100)}%`} texto="Brilho · só escurece" />
        <View style={estilos.regua}>
          {MARCAS_DE_BRILHO.map((b, i) => {
            const escolhida = b === marcaPerto;
            return (
              <Pressable
                key={b}
                onPress={() => mudar({ brilho: b })}
                accessibilityRole="radio"
                accessibilityState={{ selected: escolhida }}
                accessibilityLabel={`Brilho ${Math.round(b * 100)}%`}
                style={estilos.marcaAlvo}
              >
                <View
                  style={[
                    estilos.marca,
                    b <= p.brilho && estilos.marcaAcesa,
                    escolhida && estilos.marcaEscolhida,
                  ]}
                />
                <Text style={estilos.marcaTexto}>
                  {i % 4 === 0 ? `${Math.round(b * 100)}%` : ' '}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={estilos.grupo} accessibilityRole="radiogroup" accessibilityLabel="Tema">
        <Kicker texto="Tema · retalhos de papel" />
        <View style={estilos.retalhos}>
          {TEMAS.map(({ valor, rotulo }, i) => {
            const escolhido = p.tema === valor;
            const papel = theme.leitura[valor];
            return (
              <Pressable
                key={valor}
                onPress={() => mudar({ tema: valor })}
                accessibilityRole="radio"
                accessibilityState={{ selected: escolhido }}
                accessibilityLabel={`Tema ${rotulo}`}
                style={estilos.retalhoAlvo}
              >
                <View
                  style={[
                    estilos.retalho,
                    { backgroundColor: papel.fundo },
                    escolhido
                      ? estilos.retalhoEscolhido
                      : { transform: [{ rotate: giroDe(i + 1) }] },
                  ]}
                >
                  <Text style={[estilos.retalhoAa, { color: papel.tinta }]}>Aa</Text>
                  {escolhido ? <View style={estilos.clipe} /> : null}
                </View>
                <Text style={[estilos.retalhoRotulo, escolhido && estilos.acento]}>{rotulo}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </>
  );
}

/** Verso da ficha I: o que a luz faz sozinha. */
export function FichaLuzVerso({ preferencias: p, onMudar }: Props) {
  const mudar = (m: Partial<PreferenciasLeitura>) => onMudar(aplicar(p, m));
  return (
    <>
      <Text style={estilos.lema}>O que a luz faz sozinha, sem você pedir.</Text>
      <View>
        <Chave
          rotulo="Temperatura acompanha o horário"
          nota="de dia 5.000 K, à noite 2.900 K"
          ligado={p.temperaturaPeloHorario}
          onMudar={(v) => mudar({ temperaturaPeloHorario: v })}
        />
        <Chave
          rotulo="Tema segue o celular"
          ligado={p.temaSegueCelular}
          onMudar={(v) => mudar({ temaSegueCelular: v })}
        />
        <Chave
          rotulo="Imagens suavizadas no escuro"
          ligado={p.imagensSuaves}
          onMudar={(v) => mudar({ imagensSuaves: v })}
        />
        <Chave rotulo="Grão do papel" ligado={p.grao} onMudar={(v) => mudar({ grao: v })} />
      </View>
    </>
  );
}

/**
 * As predefinições como etiquetas carimbadas: a que vale agora se levanta com a borda verde.
 * As da leitora levam um × para tirar (o segundo toque confirma); "+ guardar estes" pede um nome.
 */
function Etiquetas({
  preferencias: p,
  onMudar,
}: {
  preferencias: PreferenciasLeitura;
  onMudar: (p: PreferenciasLeitura) => void;
}) {
  const { theme } = useUnistyles();
  const guardadas = usePredefinicoes();
  const [nomeando, setNomeando] = useState(false);
  const [nome, setNome] = useState('');
  const [tirando, setTirando] = useState<string | null>(null);

  function guardar() {
    if (guardarPredefinicao(guardadas, nome, p)) {
      setNome('');
      setNomeando(false);
    }
  }

  const todas: { pre: Predefinicao; daLeitora: boolean }[] = [
    ...PREDEFINICOES_DE_FABRICA.map((pre) => ({ pre, daLeitora: false })),
    ...guardadas.map((pre) => ({ pre, daLeitora: true })),
  ];

  return (
    <View style={estilos.grupo}>
      <Kicker texto="Predefinições" />
      <View style={estilos.etiquetas}>
        {todas.map(({ pre, daLeitora }, i) => {
          const ativa = predefinicaoAtiva(p, pre);
          const confirmando = tirando === pre.id;
          return (
            <View
              key={pre.id}
              style={[
                estilos.etiqueta,
                ativa ? estilos.etiquetaAtiva : { transform: [{ rotate: giroDe(i) }] },
              ]}
            >
              <Pressable
                onPress={() => {
                  setTirando(null);
                  onMudar(aplicar(p, pre.ajustes));
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: ativa }}
                accessibilityLabel={`Aplicar ${pre.nome}`}
                style={estilos.etiquetaToque}
              >
                <Text style={[estilos.etiquetaTexto, ativa && estilos.acento]}>{pre.nome}</Text>
              </Pressable>
              {daLeitora ? (
                <Pressable
                  onPress={() => {
                    if (confirmando) {
                      tirarPredefinicao(guardadas, pre.id);
                      setTirando(null);
                    } else setTirando(pre.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={
                    confirmando
                      ? `Confirmar: tirar ${pre.nome}`
                      : `Tirar a predefinição ${pre.nome}`
                  }
                  style={estilos.tirar}
                >
                  <Text style={[estilos.tirarTexto, confirmando && estilos.acento]}>
                    {confirmando ? 'tirar?' : '×'}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}
        {!nomeando && cabeMaisUmaPredefinicao(guardadas.length) ? (
          <Pressable
            onPress={() => setNomeando(true)}
            accessibilityRole="button"
            accessibilityLabel="Guardar os ajustes de agora como predefinição"
            style={({ pressed }) => [
              estilos.etiquetaNova,
              { transform: [{ rotate: espelhar(giro.rotulo) }] },
              pressed && estilos.pressionado,
            ]}
          >
            <Text style={estilos.etiquetaNovaTexto}>+ guardar estes</Text>
          </Pressable>
        ) : null}
      </View>
      {nomeando && (
        <View style={estilos.nomear}>
          <TextInput
            value={nome}
            onChangeText={setNome}
            placeholder="ex.: Noite na cama"
            placeholderTextColor={theme.sup.papel.tintaFraca}
            accessibilityLabel="Nome da predefinição"
            maxLength={NOME_DE_PREDEFINICAO_MAX}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={guardar}
            style={estilos.campo}
          />
          <View style={estilos.botaoGuardar}>
            <BwBotao
              rotulo="Guardar"
              variante="primario"
              estado={limparNomeDePredefinicao(nome) ? 'repouso' : 'desabilitado'}
              onPress={guardar}
            />
          </View>
        </View>
      )}
      {!nomeando && !cabeMaisUmaPredefinicao(guardadas.length) ? (
        <Nota texto="a ficha cabe três suas: tire uma para guardar outra" />
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  grupo: { gap: theme.esp[3] },
  pressionado: { opacity: 0.75 },
  acento: { color: theme.sup.papel.acento },
  linhaDoNumero: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  numero: {
    fontFamily: 'Spectral_400Regular',
    fontSize: 27,
    lineHeight: 36,
    fontVariant: ['tabular-nums'],
    color: theme.sup.papel.tinta,
  },
  cartela: {
    flexDirection: 'row',
    gap: theme.esp[1],
  },
  amostraAlvo: {
    flex: 1,
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
  },
  amostra: {
    height: 44,
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.papel.sombra.pousado,
  },
  amostraEscolhida: {
    borderWidth: 2,
    borderColor: theme.semantico.papel.selecionadoBorda,
    boxShadow: theme.sup.papel.sombra.erguido,
    transform: [{ translateY: -6 }],
  },
  escala: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  escalaTexto: {
    ...tipo.kickerMicro,
    color: theme.sup.papel.tintaFraca,
  },
  regua: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
  },
  marcaAlvo: {
    flex: 1,
    minHeight: ALVO_MINIMO,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: theme.esp[1],
  },
  marca: {
    width: 1.5,
    height: 12,
    backgroundColor: theme.sup.papel.borda,
  },
  marcaAcesa: {
    backgroundColor: theme.sup.papel.tintaFraca,
  },
  marcaEscolhida: {
    width: 3,
    height: 21,
    backgroundColor: theme.sup.papel.acento,
  },
  marcaTexto: {
    ...tipo.kickerMicro,
    color: theme.sup.papel.tintaFraca,
  },
  retalhos: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  retalhoAlvo: {
    minHeight: ALVO_MINIMO,
    alignItems: 'center',
    gap: theme.esp[2],
  },
  retalho: {
    width: 54,
    height: 54,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.papel.sombra.pousado,
  },
  retalhoEscolhido: {
    borderWidth: 2,
    borderColor: theme.semantico.papel.selecionadoBorda,
    boxShadow: theme.sup.papel.sombra.erguido,
    transform: [{ translateY: -6 }],
  },
  retalhoAa: {
    fontFamily: 'Spectral_400Regular',
    fontSize: 18,
    lineHeight: 24,
  },
  clipe: {
    position: 'absolute',
    top: -6,
    right: 9,
    width: 6,
    height: 18,
    borderWidth: 1.5,
    borderColor: theme.sup.papel.tintaFraca,
    borderRadius: 3,
  },
  retalhoRotulo: {
    ...tipo.kicker,
    color: theme.sup.papel.tinta,
  },
  lema: {
    ...tipo.cartaEditorial,
    color: theme.sup.vegetal.tinta,
  },
  etiquetas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.esp[3],
  },
  etiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.sup.papelFundo.fundo,
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.papel.sombra.pousado,
  },
  etiquetaAtiva: {
    backgroundColor: theme.sup.papel.fundo,
    borderWidth: 1.5,
    borderColor: theme.semantico.papel.selecionadoBorda,
    boxShadow: theme.sup.papel.sombra.erguido,
    transform: [{ translateY: -3 }],
  },
  etiquetaToque: {
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: theme.esp[4],
  },
  etiquetaTexto: {
    ...tipo.kickerAbertura,
    color: theme.sup.papel.tinta,
  },
  tirar: {
    minHeight: ALVO_MINIMO,
    minWidth: 36,
    alignItems: 'center',
    justifyContent: 'center',
    paddingRight: theme.esp[3],
    borderLeftWidth: 1,
    borderLeftColor: theme.sup.papel.borda,
  },
  tirarTexto: {
    ...tipo.marginalia,
    color: theme.sup.papel.tintaFraca,
  },
  etiquetaNova: {
    minHeight: ALVO_MINIMO,
    justifyContent: 'center',
    paddingHorizontal: theme.esp[4],
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: theme.sup.papel.tintaFraca,
  },
  etiquetaNovaTexto: {
    ...tipo.marginalia,
    fontSize: 18,
    color: theme.sup.papel.acento,
  },
  nomear: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[3],
  },
  campo: {
    ...tipo.corpoPequeno,
    flex: 1,
    minHeight: ALVO_MINIMO,
    paddingVertical: 0,
    paddingHorizontal: theme.esp[3],
    borderBottomWidth: 1,
    borderBottomColor: theme.sup.papel.borda,
    color: theme.sup.papel.tinta,
  },
  botaoGuardar: {
    width: 117,
  },
}));
