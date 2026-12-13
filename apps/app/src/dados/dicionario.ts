import { abrirDicionario, type Dicionario, procurarVerbetes, type Verbete } from '@bookworm/core';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';

/** O dicionário embarcado (RN-02.20): o arquivo fica aberto e cada consulta lê só um pedaço. */
let aberto: Promise<Dicionario> | null = null;

function abrir(): Promise<Dicionario> {
  aberto ??= (async () => {
    const arquivo = await Asset.fromModule(
      require('../../assets/dicionario/wikcionario.dic')
    ).downloadAsync();
    const leitura = new File(arquivo.localUri ?? arquivo.uri).open();
    return abrirDicionario((inicio, tamanho) => {
      leitura.offset = inicio;
      return leitura.readBytes(tamanho);
    });
  })().catch((erro) => {
    aberto = null; // a próxima consulta tenta de novo
    throw erro;
  });
  return aberto;
}

export async function consultarDicionario(palavra: string, idioma: string): Promise<Verbete[]> {
  return procurarVerbetes(await abrir(), palavra, idioma);
}
