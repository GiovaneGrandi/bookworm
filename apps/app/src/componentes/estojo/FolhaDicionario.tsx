import { nomeDoIdioma, type Verbete } from '@bookworm/core';
import { useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { consultarDicionario } from '../../dados/dicionario';
import { verbeteComoNota } from '../../estojo';
import { tipo } from '../../tema/tipografia';
import { BwBotao } from '../BwBotao';
import { BwFolhaDoEstojo, type SuperficieDoEstojo } from './BwFolhaDoEstojo';

const semPontas = (trecho: string) => trecho.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');

/** A ficha do dicionário (RN-02.20): o verbete do aparelho, sem sair do livro e sem internet. */
export function FolhaDicionario({
  trecho,
  idioma,
  superficie,
  onFechar,
  onGuardar,
  onAnotar,
}: {
  trecho: string;
  idioma: string;
  superficie: SuperficieDoEstojo;
  onFechar: () => void;
  onGuardar: (nota: string) => void;
  onAnotar: () => void;
}) {
  // undefined enquanto procura; null se o dicionário não abriu.
  const [verbetes, setVerbetes] = useState<Verbete[] | null | undefined>(undefined);
  useEffect(() => {
    let viva = true;
    setVerbetes(undefined);
    consultarDicionario(trecho, idioma)
      .then((v) => viva && setVerbetes(v))
      .catch(() => viva && setVerbetes(null));
    return () => {
      viva = false;
    };
  }, [trecho, idioma]);

  const achou = verbetes && verbetes.length > 0;
  return (
    <BwFolhaDoEstojo
      titulo="Dicionário"
      superficie={superficie}
      onFechar={onFechar}
      acoes={
        achou ? (
          <BwBotao
            variante="primario"
            superficie={superficie}
            rotulo="Guardar como nota"
            onPress={() => onGuardar(verbeteComoNota(verbetes))}
          />
        ) : (
          <BwBotao superficie={superficie} rotulo="Anotar por conta própria" onPress={onAnotar} />
        )
      }
    >
      <ScrollView style={estilos.rolagem} accessibilityLiveRegion="polite">
        {verbetes === undefined && <Text style={estilos.aviso(superficie)}>Procurando…</Text>}
        {verbetes === null && (
          <Text style={estilos.aviso(superficie)}>O dicionário não abriu. Tente de novo.</Text>
        )}
        {verbetes?.length === 0 && (
          <Text style={estilos.aviso(superficie)}>
            Não achei “{semPontas(trecho)}” no dicionário.
          </Text>
        )}
        {verbetes?.map((v, i) => {
          const mudou = i === 0 || verbetes[i - 1]?.palavra !== v.palavra;
          return (
            <View key={`${v.palavra}-${v.classe}-${v.sentidos[0]}`} style={estilos.verbete}>
              <View style={mudou && estilos.cabeca(superficie)}>
                {mudou && <Text style={estilos.palavra(superficie)}>{v.palavra}</Text>}
                <Text style={estilos.classe(superficie)}>
                  {v.idioma === idioma ? v.classe : `${v.classe}, em ${nomeDoIdioma(v.idioma)}`}
                </Text>
              </View>
              {v.sentidos.map((s, n) => (
                <View key={s} style={estilos.sentido}>
                  {v.sentidos.length > 1 && <Text style={estilos.numero(superficie)}>{n + 1}</Text>}
                  <Text style={estilos.texto(superficie)}>{s}</Text>
                </View>
              ))}
            </View>
          );
        })}
        {achou && (
          <Text style={estilos.fonte(superficie)}>Fonte: Wikcionário, licença CC BY-SA 4.0</Text>
        )}
      </ScrollView>
    </BwFolhaDoEstojo>
  );
}

const estilos = StyleSheet.create((theme) => ({
  rolagem: { maxHeight: 297 },
  aviso: (s: SuperficieDoEstojo) => ({ ...tipo.microcopy, color: theme.sup[s].tinta }),
  verbete: { paddingBottom: theme.esp[3] },
  cabeca: (s: SuperficieDoEstojo) => ({
    borderBottomWidth: 2,
    borderBottomColor: theme.sup[s].acento,
    paddingBottom: theme.esp[2],
    marginBottom: theme.esp[2],
  }),
  palavra: (s: SuperficieDoEstojo) => ({ ...tipo.verbete, color: theme.sup[s].tinta }),
  classe: (s: SuperficieDoEstojo) => ({ ...tipo.microcopy, color: theme.sup[s].tintaFraca }),
  sentido: { flexDirection: 'row', gap: theme.esp[3] },
  numero: (s: SuperficieDoEstojo) => ({ ...tipo.realce, color: theme.sup[s].tinta }),
  texto: (s: SuperficieDoEstojo) => ({ ...tipo.corpo, flex: 1, color: theme.sup[s].tinta }),
  fonte: (s: SuperficieDoEstojo) => ({ ...tipo.corpoPequeno, color: theme.sup[s].tintaFraca }),
}));
