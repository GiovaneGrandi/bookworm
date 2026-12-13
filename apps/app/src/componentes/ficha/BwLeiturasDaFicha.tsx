import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { useLeituras } from '../../dados/sessoes';
import { minutosLidos, quandoNaFicha } from '../../sessao';
import { giro } from '../../tema/geometria';
import type { NomeSuperficie } from '../../tema/superficies';
import { tipo } from '../../tema/tipografia';
import { BwAbaVazia } from './BwAbaVazia';

/**
 * A aba Leituras da ficha (RN-03.33c): cada sessão comentada, da mais nova à mais antiga, com o
 * dia, o tempo, o carimbo de como foi e o que ela escreveu.
 */
export function BwLeiturasDaFicha({
  obraId,
  superficie,
}: {
  obraId: string;
  superficie: NomeSuperficie;
}) {
  const leituras = useLeituras(obraId);
  if (leituras.length === 0) return <BwAbaVazia qual="leituras" superficie={superficie} />;
  return (
    <>
      <Text accessibilityRole="header" style={estilos.titulo(superficie)}>
        {leituras.length === 1 ? 'Uma leitura comentada' : `${leituras.length} leituras comentadas`}
      </Text>
      {leituras.map((l, i) => (
        <View key={l.id} style={estilos.registro(superficie)}>
          <View style={estilos.linha}>
            <Text style={estilos.quando(superficie)}>
              {quandoNaFicha(new Date(l.iniciadaEm))} · {minutosLidos(l.tempoAtivoMs)}
            </Text>
            {l.humor && (
              <Text
                style={[
                  estilos.carimbo(superficie),
                  { transform: [{ rotate: i % 2 ? giro.etiqueta : giro.fita }] },
                ]}
              >
                {l.humor}
              </Text>
            )}
          </View>
          {l.comentario && <Text style={estilos.comentario(superficie)}>{l.comentario}</Text>}
        </View>
      ))}
    </>
  );
}

const estilos = StyleSheet.create((theme) => ({
  titulo: (s: NomeSuperficie) => ({
    ...tipo.tituloCapitulo,
    paddingBottom: theme.esp[4],
    color: theme.sup[s].tinta,
  }),
  registro: (s: NomeSuperficie) => ({
    gap: theme.esp[2],
    paddingVertical: theme.esp[4],
    borderTopWidth: 1,
    borderTopColor: theme.sup[s].borda,
  }),
  linha: { flexDirection: 'row', alignItems: 'center', gap: theme.esp[4] },
  quando: (s: NomeSuperficie) => ({ ...tipo.kicker, flex: 1, color: theme.sup[s].tintaFraca }),
  carimbo: (s: NomeSuperficie) => ({
    ...tipo.etiquetaManuscrita,
    paddingHorizontal: theme.esp[3],
    borderWidth: 2,
    borderRadius: 9999,
    borderColor: theme.sup[s].acento,
    color: theme.sup[s].acento,
  }),
  comentario: (s: NomeSuperficie) => ({ ...tipo.notaALapis, color: theme.sup[s].tinta }),
}));
