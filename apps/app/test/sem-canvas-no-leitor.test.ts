import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// Um <Canvas> da Skia é uma superfície GL. Por cima da WebView do Readium, montar e desmontar uma
// delas (a barra sai de cena quando o painel de leitura abre) derrubava o emulador inteiro
// (24/11/2026). No leitor e no que ele monta, desenho Skia só como imagem rasterizada na CPU.
const NO_LEITOR = [
  'app/leitor/[id].tsx',
  'src/componentes/BwBarraDeNavegacao.tsx',
  'src/componentes/BwPainelLeitura.tsx',
  'src/componentes/iconeEmImagem.ts',
  'src/componentes/BwDeslizante.tsx',
  'src/componentes/BwEscolha.tsx',
  'src/componentes/BwAncora.tsx',
  'src/componentes/estojo/BwEstojo.tsx',
  'src/componentes/estojo/desenhos.tsx',
  'src/componentes/BwIcone.tsx',
  'src/componentes/BwDobraDaPagina.tsx',
  'src/componentes/BwLugarNoLeitor.tsx',
  'src/componentes/BwIconesDoLeitor.tsx',
  'src/componentes/painel/FichaLuz.tsx',
  'src/componentes/painel/FichaLetra.tsx',
  'src/componentes/painel/FichaPagina.tsx',
  'src/componentes/painel/pecas.tsx',
  'src/componentes/painel/Confirmacao.tsx',
];

describe('Leitor · nenhuma superfície GL por cima da página', () => {
  it.each(NO_LEITOR)('%s não usa <Canvas>', (arquivo) => {
    const fonte = readFileSync(join(__dirname, '..', arquivo), 'utf-8');
    expect(fonte).not.toMatch(/<Canvas[\s>]/);
  });
});

// O degradê nativo da View (`experimental_backgroundImage`) também derrubava o emulador: abrir o
// painel de luz, com o trilho da temperatura em degradê, matava o emulador recém-ligado em toda
// tentativa (12/12/2026); sem o degradê, nenhuma. No leitor, degradê só como imagem (degradeEmImagem).
describe('Leitor · nenhum degradê nativo de View', () => {
  it.each(NO_LEITOR)('%s não usa experimental_backgroundImage', (arquivo) => {
    const fonte = readFileSync(join(__dirname, '..', arquivo), 'utf-8');
    expect(fonte).not.toMatch(/experimental_backgroundImage/);
  });
});
