import type { Aba } from '@bookworm/core';
import type { ReactNode } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { ALVO_MINIMO, espelhar, giro } from '../../tema/geometria';
import { tipo } from '../../tema/tipografia';
import { TRACOS } from '../BwIconesDoLeitor';
import { iconeEmImagem } from '../iconeEmImagem';

// As peças comuns do painel em fichário: as orelhas que trocam de ficha, os cartões que se
// levantam quando escolhidos, a chave riscada a lápis e os botões de passo. Nada aqui desenha em
// GL: sombra é boxShadow, giro é transform, cor só pelo tema.

/** Vizinhos giram para lados alternados (RN-DS.9); o escolhido se endireita e se levanta. */
export function giroDe(i: number): string {
  return i % 2 === 0 ? giro.rotulo : espelhar(giro.plaqueta);
}

export const NOME_DA_ABA: Record<Aba, string> = { luz: 'Luz', letra: 'Letra', pagina: 'Página' };
export const NUMERO_DA_ABA: Record<Aba, string> = { luz: 'I', letra: 'II', pagina: 'III' };
const ORDEM: readonly Aba[] = ['luz', 'letra', 'pagina'];
const LADO_DO_ICONE = 16;

/** As três orelhas no alto da ficha. Tocar na aberta fecha a gaveta. */
export function Orelhas({
  aba,
  verso,
  onTocar,
}: {
  aba: Aba;
  verso: boolean;
  onTocar: (aba: Aba) => void;
}) {
  const { theme } = useUnistyles();
  return (
    <View style={estilos.orelhas} accessibilityRole="tablist">
      {ORDEM.map((a) => {
        const aberta = a === aba;
        const uri =
          a === 'letra' ? null : iconeEmImagem(TRACOS[a], theme.sup.papel.tinta, LADO_DO_ICONE);
        return (
          <Pressable
            key={a}
            onPress={() => onTocar(a)}
            accessibilityRole="tab"
            accessibilityState={{ selected: aberta }}
            accessibilityLabel={aberta ? `${NOME_DA_ABA[a]}, aberta. Tocar fecha` : NOME_DA_ABA[a]}
            hitSlop={{ top: theme.esp[4], bottom: 0, left: 0, right: 0 }}
            style={({ pressed }) => [
              estilos.orelha,
              aberta ? (verso ? estilos.orelhaVerso : estilos.orelhaAberta) : estilos.orelhaFechada,
              pressed && estilos.pressionado,
            ]}
          >
            {a === 'letra' ? (
              <Text style={estilos.orelhaAa}>Aa</Text>
            ) : (
              uri && <Image source={{ uri }} style={estilos.orelhaIcone} fadeDuration={0} />
            )}
            <Text style={estilos.orelhaTexto}>{NOME_DA_ABA[a]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Kicker({ texto, nota }: { texto: string; nota?: string }) {
  return (
    <View style={estilos.kickerLinha}>
      <Text style={estilos.kicker}>{texto}</Text>
      {nota ? <Text style={estilos.nota}>{nota}</Text> : null}
    </View>
  );
}

/** Nota a lápis, na voz manuscrita. */
export function Nota({ texto }: { texto: string }) {
  return <Text style={estilos.nota}>{texto}</Text>;
}

/** Um cartão pousado na ficha: escolhido, endireita, sobe e ganha a borda verde. */
export function Cartao({
  indice,
  escolhido,
  onPress,
  rotulo,
  alto,
  children,
  estilo,
}: {
  indice: number;
  escolhido: boolean;
  onPress: () => void;
  rotulo: string;
  alto?: number;
  children: ReactNode;
  estilo?: object;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected: escolhido }}
      accessibilityLabel={rotulo}
      style={({ pressed }) => [
        estilos.cartao,
        { minHeight: Math.max(alto ?? 0, ALVO_MINIMO) },
        escolhido ? estilos.cartaoEscolhido : { transform: [{ rotate: giroDe(indice) }] },
        pressed && estilos.pressionado,
        estilo,
      ]}
    >
      {children}
    </Pressable>
  );
}

export type Opcao<T extends string> = { valor: T; rotulo: string; amostra?: ReactNode };

/** Uma fileira de cartões, um só escolhido. */
export function Opcoes<T extends string>({
  rotulo,
  nota,
  opcoes,
  valor,
  onMudar,
  alto,
}: {
  rotulo: string;
  nota?: string;
  opcoes: readonly Opcao<T>[];
  valor: T;
  onMudar: (v: T) => void;
  alto?: number;
}) {
  return (
    <View style={estilos.grupo} accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
      <Kicker nota={nota} texto={rotulo} />
      <View style={estilos.fileira}>
        {opcoes.map((o, i) => (
          <Cartao
            key={o.valor}
            indice={i}
            escolhido={o.valor === valor}
            onPress={() => onMudar(o.valor)}
            rotulo={`${rotulo}: ${o.rotulo}`}
            alto={alto}
            estilo={estilos.cartaoNaFileira}
          >
            {o.amostra}
            <Text style={[estilos.cartaoTexto, o.valor === valor && estilos.cartaoTextoEscolhido]}>
              {o.rotulo}
            </Text>
          </Cartao>
        ))}
      </View>
    </View>
  );
}

/** A chave riscada: um quadrado na ficha que recebe um × a lápis quando ligado. */
export function Chave({
  rotulo,
  nota,
  ligado,
  onMudar,
  rotulos = ['Ligado', 'Desligado'],
}: {
  rotulo: string;
  nota?: string;
  ligado: boolean;
  onMudar: (ligado: boolean) => void;
  rotulos?: readonly [string, string];
}) {
  return (
    <Pressable
      onPress={() => onMudar(!ligado)}
      accessibilityRole="switch"
      accessibilityState={{ checked: ligado }}
      accessibilityLabel={rotulo}
      style={({ pressed }) => [estilos.chave, pressed && estilos.pressionado]}
    >
      <View style={estilos.chaveCaixa}>
        {ligado ? <Text style={estilos.chaveX}>×</Text> : null}
      </View>
      <View style={estilos.chaveTextos}>
        <Text style={estilos.chaveRotulo}>{rotulo}</Text>
        {nota ? <Text style={estilos.nota}>{nota}</Text> : null}
      </View>
      <Text style={[estilos.chaveEstado, ligado && estilos.cartaoTextoEscolhido]}>
        {ligado ? rotulos[0] : rotulos[1]}
      </Text>
    </Pressable>
  );
}

/** Botão de passo (−, +, A−, A+): quadrado de papel com alvo cheio. */
export function Passo({
  simbolo,
  rotulo,
  onPress,
  desabilitado,
}: {
  simbolo: string;
  rotulo: string;
  onPress: () => void;
  desabilitado?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desabilitado}
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled: !!desabilitado }}
      style={({ pressed }) => [
        estilos.passo,
        desabilitado && estilos.passoDesabilitado,
        pressed && estilos.passoPressionado,
      ]}
    >
      <Text style={[estilos.passoTexto, desabilitado && estilos.passoTextoDesabilitado]}>
        {simbolo}
      </Text>
    </Pressable>
  );
}

export const estilos = StyleSheet.create((theme) => ({
  pressionado: { opacity: 0.75 },
  orelhas: {
    flexDirection: 'row',
    gap: theme.esp[2],
    paddingHorizontal: theme.esp[5],
  },
  orelha: {
    width: 104,
    height: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.esp[2],
    borderTopLeftRadius: theme.esp[2],
    borderTopRightRadius: theme.esp[3],
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: theme.sup.papel.borda,
  },
  orelhaAberta: {
    backgroundColor: theme.sup.papel.fundo,
  },
  orelhaVerso: {
    backgroundColor: theme.sup.vegetal.fundo,
  },
  orelhaFechada: {
    backgroundColor: theme.sup.sepia.fundo,
    transform: [{ translateY: 5 }],
  },
  orelhaIcone: { width: LADO_DO_ICONE, height: LADO_DO_ICONE },
  orelhaAa: {
    fontFamily: 'Spectral_500Medium',
    fontSize: 15,
    lineHeight: 18,
    color: theme.sup.papel.tinta,
  },
  orelhaTexto: {
    ...tipo.kicker,
    color: theme.sup.papel.tinta,
  },
  grupo: { gap: theme.esp[3] },
  kickerLinha: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: theme.esp[3],
  },
  kicker: {
    ...tipo.kicker,
    color: theme.sup.papel.tinta,
  },
  nota: {
    ...tipo.marginalia,
    color: theme.sup.papel.acento,
  },
  fileira: {
    flexDirection: 'row',
    gap: theme.esp[3],
  },
  cartao: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.esp[1],
    paddingHorizontal: theme.esp[3],
    paddingVertical: theme.esp[2],
    backgroundColor: theme.sup.papelFundo.fundo,
    borderWidth: 1,
    borderColor: theme.sup.papel.borda,
    boxShadow: theme.sup.papel.sombra.pousado,
  },
  cartaoEscolhido: {
    backgroundColor: theme.sup.papel.fundo,
    borderWidth: 1.5,
    borderColor: theme.semantico.papel.selecionadoBorda,
    boxShadow: theme.sup.papel.sombra.erguido,
    transform: [{ translateY: -6 }],
  },
  cartaoNaFileira: { flex: 1 },
  cartaoTexto: {
    ...tipo.corpoPequeno,
    textAlign: 'center',
    color: theme.sup.papel.tintaFraca,
  },
  cartaoTextoEscolhido: {
    color: theme.sup.papel.acento,
  },
  chave: {
    minHeight: ALVO_MINIMO,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.esp[4],
  },
  chaveCaixa: {
    width: 21,
    height: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: theme.sup.papel.tintaFraca,
    overflow: 'visible',
  },
  chaveX: {
    position: 'absolute',
    top: -9,
    fontFamily: 'Caveat_600SemiBold',
    fontSize: 27,
    lineHeight: 30,
    color: theme.sup.papel.acento,
  },
  chaveTextos: { flex: 1 },
  chaveRotulo: {
    ...tipo.corpoPequeno,
    fontSize: 14,
    color: theme.sup.papel.tinta,
  },
  chaveEstado: {
    ...tipo.kicker,
    color: theme.sup.papel.tintaFraca,
  },
  passo: {
    width: ALVO_MINIMO,
    height: ALVO_MINIMO,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.sup.papel.fundo,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: theme.sup.papel.borda,
  },
  passoPressionado: {
    borderBottomWidth: 1,
    transform: [{ translateY: 2 }],
  },
  passoDesabilitado: {
    backgroundColor: theme.sup.papelFundo.fundo,
    borderBottomWidth: 1,
  },
  passoTexto: {
    fontFamily: 'Spectral_500Medium',
    fontSize: 18,
    lineHeight: 24,
    color: theme.sup.papel.tinta,
  },
  passoTextoDesabilitado: {
    color: theme.sup.papel.tintaFraca,
  },
}));
