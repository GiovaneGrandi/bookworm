import { Directory, Paths } from 'expo-file-system';

/** Onde ficam os arquivos dos livros e as capas, dentro do app. */
export function pastaDeObras(): Directory {
  const pasta = new Directory(Paths.document, 'obras');
  if (!pasta.exists) pasta.create({ intermediates: true });
  return pasta;
}
