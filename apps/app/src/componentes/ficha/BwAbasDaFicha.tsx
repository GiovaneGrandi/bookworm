import { Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { ABAS_DA_FICHA, type AbaDaFicha } from '../../ficha';
import type { NomeSuperficie } from '../../tema/superficies';
import { tipo } from '../../tema/tipografia';

/** O papel de cada aba: o cartão dela é do mesmo, e a aba aberta se emenda nele. */
export const PAPEL_DA_ABA: Record<AbaDaFicha, NomeSuperficie> = {
  ficha: 'papel',
  leituras: 'papelFundo',
  grifos: 'papel',
  impressoes: 'papelFundo',
};

/** Os rótulos têm tamanhos diferentes: a aba maior leva mais espaço. */
const LARGURA: Record<AbaDaFicha, number> = { ficha: 1, leituras: 1.2, grifos: 1, impressoes: 1.5 };

/** As abas da ficha de Info: as recortadas, com as quatro abas do livro. */
export function BwAbasDaFicha({
  abas,
  aba,
  papelDaAberta,
  onAba,
}: {
  /** Quais das quatro esta folha mostra: com o aparelho aberto, são duas em cada (RN-DV.14). */
  abas?: readonly AbaDaFicha[];
  aba: AbaDaFicha;
  /** O papel do cartão à mostra: o verso da ficha é de outro tom que a frente. */
  papelDaAberta: NomeSuperficie;
  onAba: (aba: AbaDaFicha) => void;
}) {
  return (
    <BwAbasRecortadas
      abas={ABAS_DA_FICHA.filter(({ id }) => !abas || abas.includes(id)).map((a) => ({
        ...a,
        largura: LARGURA[a.id],
      }))}
      aba={aba}
      papelDaAberta={papelDaAberta}
      onAba={onAba}
    />
  );
}

/** As abas recortadas de uma ficha de gaveta: a aberta sobe e tem a cor do papel. */
export function BwAbasRecortadas<T extends string>({
  abas,
  aba,
  papelDaAberta,
  onAba,
}: {
  abas: readonly { id: T; rotulo: string; largura?: number }[];
  aba: T;
  papelDaAberta: NomeSuperficie;
  onAba: (aba: T) => void;
}) {
  return (
    <View accessibilityRole="tablist" style={estilos.fileira}>
      {abas.map(({ id, rotulo, largura }) => {
        const aberta = id === aba;
        return (
          <Pressable
            key={id}
            onPress={() => onAba(id)}
            accessibilityRole="tab"
            accessibilityState={{ selected: aberta }}
            style={[estilos.aba(aberta), { flex: largura ?? 1 }]}
          >
            <View style={estilos.recorte(aberta, papelDaAberta)} />
            <Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={estilos.rotulo(aberta)}>
              {rotulo}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create((theme) => ({
  fileira: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: theme.esp[5],
  },
  aba: (aberta: boolean) => ({
    minHeight: aberta ? 54 : 48,
    alignItems: 'center',
    justifyContent: 'center',
  }),
  // O trapézio: uma borda de baixo alta entre duas laterais transparentes.
  recorte: (aberta: boolean, papel: NomeSuperficie) => ({
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 0,
    borderBottomWidth: aberta ? 54 : 48,
    borderLeftWidth: 6,
    borderRightWidth: 6,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: aberta ? theme.sup[papel].fundo : theme.arte.ficha.abaApagada,
  }),
  rotulo: (aberta: boolean) => ({
    ...tipo.kicker,
    letterSpacing: 0.6,
    color: aberta ? theme.sup.papel.acento : theme.sup.papel.tinta,
  }),
}));
