import { paginaCanonica, posicaoEmCaracteres } from '@bookworm/core';
import { useMemo } from 'react';
import { Text, View } from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { useGrifos } from '../../dados/grifos';
import { carregarIndice, lerLocator } from '../../dados/leitura';
import type { NomeSuperficie } from '../../tema/superficies';
import { tipo } from '../../tema/tipografia';
import { BwAbaVazia } from './BwAbaVazia';

/** A aba Grifos da ficha: os trechos marcados no leitor, na ordem do livro, com as notas. */
export function BwGrifosDaFicha({
  obraId,
  superficie,
}: {
  obraId: string;
  superficie: NomeSuperficie;
}) {
  const { theme } = useUnistyles();
  const grifos = useGrifos(obraId);
  const indice = useMemo(() => carregarIndice(obraId), [obraId]);
  const emOrdem = useMemo(
    () =>
      grifos
        .map((g) => {
          const l = lerLocator(g.locator);
          const posicao = l
            ? posicaoEmCaracteres(indice, l.href, l.locations?.progression ?? 0)
            : null;
          return { ...g, posicao };
        })
        .sort((a, b) => (a.posicao ?? 0) - (b.posicao ?? 0)),
    [grifos, indice]
  );

  if (grifos.length === 0) return <BwAbaVazia qual="grifos" superficie={superficie} />;
  return (
    <>
      <Text accessibilityRole="header" style={estilos.titulo(superficie)}>
        {grifos.length === 1 ? 'Um trecho marcado' : `${grifos.length} trechos marcados`}
      </Text>
      {emOrdem.map((g) => (
        <View key={g.id} style={estilos.grifo(superficie)}>
          <View style={[estilos.marca, { backgroundColor: theme.grifo[g.cor] }]} />
          <View style={estilos.texto}>
            <Text style={estilos.trecho(superficie)}>{g.trecho}</Text>
            {g.nota && <Text style={estilos.nota(superficie)}>{g.nota}</Text>}
            {g.posicao !== null && (
              <Text style={estilos.pagina(superficie)}>p. {paginaCanonica(g.posicao)}</Text>
            )}
          </View>
        </View>
      ))}
    </>
  );
}

const estilos = StyleSheet.create((theme) => ({
  titulo: (s: NomeSuperficie) => ({
    ...tipo.tituloCapitulo,
    color: theme.sup[s].tinta,
    paddingBottom: theme.esp[4],
  }),
  grifo: (s: NomeSuperficie) => ({
    flexDirection: 'row',
    gap: theme.esp[4],
    paddingVertical: theme.esp[4],
    borderTopWidth: 1,
    borderTopColor: theme.sup[s].borda,
  }),
  marca: { width: 9 },
  texto: { flex: 1, gap: theme.esp[2] },
  trecho: (s: NomeSuperficie) => ({ ...tipo.corpo, color: theme.sup[s].tinta }),
  nota: (s: NomeSuperficie) => ({ ...tipo.notaALapis, color: theme.sup[s].tinta }),
  pagina: (s: NomeSuperficie) => ({ ...tipo.corpoPequeno, color: theme.sup[s].tintaFraca }),
}));
