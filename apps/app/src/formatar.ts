/** Dois dígitos, com zero à esquerda: "07". */
export const dois = (n: number) => String(n).padStart(2, '0');

/** Os meses como a copy os abrevia: "jan", "fev"… */
export const MESES = 'jan fev mar abr mai jun jul ago set out nov dez'.split(' ');

/** "18:42", no fuso do aparelho. */
export function horaCurta(d: Date): string {
  return `${dois(d.getHours())}:${dois(d.getMinutes())}`;
}

/** A primeira letra em maiúscula: "Português". */
export function capitalizar(texto: string): string {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Tamanho de arquivo em PT-BR: "412 KB", "2,3 MB". */
export function formatarTamanho(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`;
}

const EXTENSO = [
  'nenhum',
  'um',
  'dois',
  'três',
  'quatro',
  'cinco',
  'seis',
  'sete',
  'oito',
  'nove',
  'dez',
];

/** "Três livros", "Um livro", "12 livros" — número por extenso até dez, como no mockup. */
export function contarLivros(n: number): string {
  const numero = n <= 10 ? (EXTENSO[n] ?? String(n)) : String(n);
  return capitalizar(`${numero} ${n <= 1 ? 'livro' : 'livros'}`);
}
