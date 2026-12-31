export type Origem = {
  id: 'amazon' | 'google' | 'direta' | 'acsm';
  nome: string;
  passos: string[];
  /** O que não dá para trazer dali, dito sem rodeio. */
  limite: string;
};

/**
 * De onde vem o livro e como trazê-lo (RN-02.1i). Os nomes de menu são os das páginas de ajuda da
 * Amazon e do Google, conferidos em 31/12/2026. O guia nunca ensina a tirar a trava de um arquivo.
 */
export const ORIGENS: Origem[] = [
  {
    id: 'amazon',
    nome: 'Amazon Kindle',
    passos: [
      'No site da Amazon, abra Gerencie seu conteúdo e dispositivos.',
      'Procure o livro. Se ele for vendido sem DRM, dá para baixar em EPUB ou PDF.',
      'Baixe neste aparelho e toque em Escolher arquivo.',
    ],
    limite:
      'A maioria dos livros da Amazon tem DRM e só abre no Kindle. Livro emprestado, como os do Kindle Unlimited, também não sai de lá.',
  },
  {
    id: 'google',
    nome: 'Google Play Livros',
    passos: [
      'No navegador, entre em play.google.com e toque no seu perfil.',
      'Abra Biblioteca e dispositivos e depois Livros.',
      'Ao lado do livro, toque em Mais, em Exportar e escolha ePub ou PDF.',
      'Baixe neste aparelho e toque em Escolher arquivo.',
    ],
    limite:
      'Algumas editoras não deixam exportar, e livro alugado não sai. Se o arquivo vier como .acsm, o livro tem DRM.',
  },
  {
    id: 'direta',
    nome: 'Editora, autor ou outra loja',
    passos: [
      'Procure o download em EPUB ou PDF na sua conta da loja ou no e-mail da compra.',
      'Se puder escolher, prefira o EPUB: a letra e a margem se ajustam a você.',
      'Baixe neste aparelho e toque em Escolher arquivo.',
    ],
    limite: 'Se a loja só deixa ler no aplicativo dela, o livro não tem como vir para cá.',
  },
  {
    id: 'acsm',
    nome: 'Recebi um arquivo .acsm',
    passos: [
      'Ele não é o livro. É uma licença, que o Adobe Digital Editions usa para baixar uma cópia com DRM.',
      'Veja se a loja também oferece o livro em EPUB ou PDF sem DRM.',
    ],
    limite: 'O BookWorm não abre o .acsm nem a cópia que ele baixa.',
  },
];

/** O guia acompanha o convite e a recusa; com o livro já no app, não tem o que explicar. */
export function mostraOGuia(
  recebido: { tipo: 'importada' | 'ja_na_gaveta' | 'recusada' } | null
): boolean {
  return !recebido || recebido.tipo === 'recusada';
}
