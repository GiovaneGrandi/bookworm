import { ancorasDoEpub } from '@bookworm/core';
import { File } from 'expo-file-system';

// As âncoras do sumário medidas no arquivo do EPUB (Q-02.11), para o sumário ter página e a
// busca dizer o capítulo. Não vão para o banco: medem-se ao abrir o livro, uma vez por arquivo
// enquanto o app está aberto.
const medidas = new Map<string, Promise<Record<string, number>>>();

export function medirAncoras(
  caminho: string,
  hrefs: readonly string[]
): Promise<Record<string, number>> {
  if (hrefs.length === 0) return Promise.resolve({});
  const chave = `${caminho}|${hrefs.join(' ')}`;
  const pronta = medidas.get(chave);
  if (pronta) return pronta;
  const medida = new File(caminho)
    .bytes()
    .then((bytes) => ancorasDoEpub(bytes, hrefs))
    .catch(() => ({}));
  medidas.set(chave, medida);
  return medida;
}
