import { detectarImagem } from '@bookworm/core';
import { getDocumentAsync } from 'expo-document-picker';
import { File } from 'expo-file-system';
import { usarCapaPropria } from '../dados/obras';
import { pastaDeObras } from './pasta';

export const IMAGEM_RECUSADA = 'Essa imagem não serviu. Use uma em JPG, PNG ou WebP.';

/**
 * A leitora sobe uma imagem dela para capa. A imagem é copiada para o app, então a original pode
 * sair do aparelho; a que estava no lugar é apagada.
 */
export async function subirCapa(obraId: string): Promise<'trocada' | 'desistiu' | 'recusada'> {
  let temporario: File | null = null;
  try {
    const escolha = await getDocumentAsync({
      type: ['image/jpeg', 'image/png', 'image/webp'],
      copyToCacheDirectory: true,
      multiple: false,
    });
    const arquivo = escolha.canceled ? undefined : escolha.assets[0];
    if (!arquivo) return 'desistiu';
    temporario = new File(arquivo.uri);
    const bytes = await temporario.bytes();
    const extensao = detectarImagem(bytes);
    if (!extensao) return 'recusada';
    // Nome novo a cada troca: com o mesmo, o Android mostraria a imagem antiga, do cache.
    const destino = new File(pastaDeObras(), `${obraId}-capa-propria-${Date.now()}.${extensao}`);
    destino.write(bytes);
    usarCapaPropria(obraId, destino.uri);
    return 'trocada';
  } catch {
    return 'recusada';
  } finally {
    if (temporario?.exists) temporario.delete();
  }
}
