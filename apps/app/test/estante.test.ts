import { describe, expect, it } from 'vitest';
import {
  CAPAS,
  CORES_DE_CAPA,
  capaParaMostrar,
  corDaCapa,
  fichaDaFrente,
  marcaDaCapa,
  outrasCapas,
  podeMudarACor,
  ROTULO_DA_ORDEM,
  ROTULO_DO_ESTADO,
  rodapeDaEstante,
  rotuloDaCapa,
} from '../src/estante';

describe('Estante · a marca no pé de cada capa', () => {
  it('o estado da obra, com o percentual de quem já começou', () => {
    expect(marcaDaCapa({ estado: 'lendo', progresso: 0.123 })).toBe('lendo · 12%');
    expect(marcaDaCapa({ estado: 'em_pausa', progresso: 0.4 })).toBe('pausa · 40%');
    expect(marcaDaCapa({ estado: 'quero_ler', progresso: 0 })).toBe('quero ler');
    expect(marcaDaCapa({ estado: 'concluido', progresso: 1 })).toBe('lido');
  });
});

describe('Estante · a cor da capa', () => {
  it('sai da paleta do mockup e é sempre a mesma para a mesma obra', () => {
    const cor = corDaCapa({ id: '01JD3K8Z', corCapa: null });
    expect(CAPAS).toContainEqual(cor);
    expect(corDaCapa({ id: '01JD3K8Z', corCapa: null })).toEqual(cor);
  });

  it('obras diferentes se espalham pela paleta', () => {
    const ids = Array.from({ length: 40 }, (_, i) => `obra-${i}`);
    expect(new Set(ids.map((id) => corDaCapa({ id, corCapa: null }).fundo)).size).toBeGreaterThan(
      6
    );
  });
});

describe('Estante · rodapé e leitor de tela', () => {
  it('a contagem do rodapé, em algarismos como no mockup', () => {
    expect(rodapeDaEstante(1)).toBe('1 livro na estante');
    expect(rodapeDaEstante(24)).toBe('24 livros na estante');
    expect(rodapeDaEstante(0)).toBe('Nenhum livro na estante');
  });

  it('a capa anuncia título, autor e estado, e o que o toque faz', () => {
    expect(
      rotuloDaCapa({
        titulo: 'O cortiço',
        autor: 'Aluísio Azevedo',
        estado: 'lendo',
        progresso: 0.3,
      })
    ).toBe('O cortiço, de Aluísio Azevedo. Lendo, 30% lido. Abrir no leitor');
    expect(rotuloDaCapa({ titulo: 'Tese', autor: null, estado: 'quero_ler', progresso: 0 })).toBe(
      'Tese. Quero ler. Abrir no leitor'
    );
  });
});

describe('Fichário · a ficha da frente diz o que está na parede', () => {
  it('estado e ordem, datilografados', () => {
    expect(fichaDaFrente({ estado: 'todos', ordem: 'az', parede: null })).toBe('Todos · A–Z');
    expect(fichaDaFrente({ estado: 'concluido', ordem: 'recentes', parede: null })).toBe(
      'Lidos · Recentes'
    );
  });

  it('numa parede própria, o nome dela vem primeiro; "todos" não precisa ser dito', () => {
    expect(fichaDaFrente({ estado: 'todos', ordem: 'autor', parede: 'Machado' })).toBe(
      'Machado · Autor'
    );
    expect(fichaDaFrente({ estado: 'lendo', ordem: 'az', parede: 'Machado' })).toBe(
      'Machado · Lendo · A–Z'
    );
  });

  it('cada ficha de estado e de ordem tem rótulo', () => {
    expect(Object.values(ROTULO_DO_ESTADO)).toEqual([
      'Todos',
      'Lendo',
      'Quero ler',
      'Lidos',
      'Em pausa',
    ]);
    expect(Object.values(ROTULO_DA_ORDEM)).toEqual(['A–Z', 'Recentes', 'Autor']);
  });
});

describe('Estante · rodapé de um recorte', () => {
  it('numa parede própria, a contagem fala da parede', () => {
    expect(rodapeDaEstante(1, true)).toBe('1 livro nesta parede');
    expect(rodapeDaEstante(3, true)).toBe('3 livros nesta parede');
    expect(rodapeDaEstante(3)).toBe('3 livros na estante');
  });
});

describe('Capa · a leitora escolhe entre a do arquivo e a desenhada pelo app', () => {
  it('escolhida a do arquivo, e ela existe, mostra a imagem do arquivo', () => {
    expect(
      capaParaMostrar({
        capa: 'file:///obras/x-capa.jpg',
        capaPropria: null,
        capaEscolhida: 'arquivo',
      })
    ).toBe('file:///obras/x-capa.jpg');
  });

  it('escolhida a desenhada, mostra a desenhada mesmo com a do arquivo guardada', () => {
    expect(
      capaParaMostrar({
        capa: 'file:///obras/x-capa.jpg',
        capaPropria: null,
        capaEscolhida: 'gerada',
      })
    ).toBeNull();
  });

  it('sem capa no arquivo, fica sempre a desenhada', () => {
    expect(capaParaMostrar({ capa: null, capaPropria: null, capaEscolhida: 'arquivo' })).toBeNull();
  });
});

describe('Capa · segurar o livro na estante oferece as outras capas', () => {
  const capa = 'file:///obras/x-capa.jpg';
  const capaPropria = 'file:///obras/x-capa-propria-1.jpg';
  const rotulos = (o: Parameters<typeof outrasCapas>[0]) => outrasCapas(o).map((c) => c.rotulo);

  it('só as que existem e não estão à mostra', () => {
    expect(rotulos({ capa, capaPropria, capaEscolhida: 'arquivo' })).toEqual([
      'Usar a capa do BookWorm',
      'Usar a sua imagem',
    ]);
    expect(rotulos({ capa, capaPropria, capaEscolhida: 'gerada' })).toEqual([
      'Usar a capa do arquivo',
      'Usar a sua imagem',
    ]);
    expect(outrasCapas({ capa, capaPropria, capaEscolhida: 'propria' })).toEqual([
      { para: 'arquivo', rotulo: 'Usar a capa do arquivo' },
      { para: 'gerada', rotulo: 'Usar a capa do BookWorm' },
    ]);
  });

  it('sem capa no arquivo nem imagem própria, não há outra para usar', () => {
    expect(rotulos({ capa: null, capaPropria: null, capaEscolhida: 'gerada' })).toEqual([]);
  });

  it('a imagem própria aparece quando escolhida; se faltar, fica a do BookWorm', () => {
    expect(capaParaMostrar({ capa, capaPropria, capaEscolhida: 'propria' })).toBe(capaPropria);
    expect(capaParaMostrar({ capa, capaPropria: null, capaEscolhida: 'propria' })).toBeNull();
    expect(podeMudarACor({ capa, capaPropria, capaEscolhida: 'propria' })).toBe(false);
  });
});

describe('Capa · a leitora escolhe a cor da capa do BookWorm', () => {
  it('a cor escolhida vale no lugar da sorteada', () => {
    for (const { nome, cor } of CORES_DE_CAPA) {
      expect(corDaCapa({ id: '01JD3K8Z', corCapa: nome })).toEqual(cor);
    }
  });

  it('uma cor que não existe mais na paleta cai na sorteada, sem quebrar a estante', () => {
    expect(corDaCapa({ id: '01JD3K8Z', corCapa: 'sumida' as never })).toEqual(
      corDaCapa({ id: '01JD3K8Z', corCapa: null })
    );
  });

  it('as cores oferecidas são todas diferentes e têm nome para o leitor de tela', () => {
    expect(CORES_DE_CAPA).toHaveLength(12);
    expect(new Set(CORES_DE_CAPA.map((c) => c.cor.fundo)).size).toBe(12);
    expect(new Set(CORES_DE_CAPA.map((c) => c.rotulo)).size).toBe(12);
  });

  it('só há cor para mudar quando a capa à mostra é a do BookWorm', () => {
    const capa = 'file:///obras/x-capa.jpg';
    expect(podeMudarACor({ capa, capaPropria: null, capaEscolhida: 'arquivo' })).toBe(false);
    expect(podeMudarACor({ capa, capaPropria: null, capaEscolhida: 'gerada' })).toBe(true);
    expect(podeMudarACor({ capa: null, capaPropria: null, capaEscolhida: 'gerada' })).toBe(true);
  });
});
