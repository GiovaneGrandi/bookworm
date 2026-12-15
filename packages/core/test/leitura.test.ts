import { describe, expect, it } from 'vitest';
import {
  ABAS_DO_PAINEL,
  AVISO_DA_ROLAGEM,
  acaoDoToque,
  aplicar,
  assinaturaDoTexto,
  CARTELA_DE_TEMPERATURA,
  cabeMaisUmaPredefinicao,
  contaPaginasViradas,
  corDaTemperatura,
  corpoEfetivo,
  entrelinhaEfetiva,
  FACES,
  MAIS_DO_PAINEL,
  MARCAS_DE_BRILHO,
  normalizarPredefinicoes,
  normalizarPreferencias,
  notaDaTemperatura,
  PADRAO_LEITURA,
  PAGINA_CANONICA_CARACTERES,
  PREDEFINICOES_DE_FABRICA,
  paginaCanonica,
  paraReadium,
  passagemNaBorda,
  predefinicaoAtiva,
  restaurarAba,
  restaurarTudo,
  TEMPERATURA_LUZ,
  temaEfetivo,
  temperaturaDoHorario,
  tocaSomDoPapel,
  viradaAnimada,
} from '../src/index';

describe('RN-02.16d · inventário mínimo do painel', () => {
  it('são 10 controles em três instrumentos, no máximo 4 por vez', () => {
    const todos = Object.values(ABAS_DO_PAINEL).flat();
    expect(todos).toHaveLength(10);
    expect(new Set(todos).size).toBe(10);
    expect(ABAS_DO_PAINEL).toEqual({
      luz: ['temperatura', 'brilho', 'tema'],
      letra: ['face', 'ajusteCorpo', 'ajusteEntrelinha'],
      pagina: ['margem', 'alinhamento', 'ancora', 'retornoSensorial'],
    });
  });

  it('cada controle é um campo das preferências', () => {
    for (const campo of Object.values(ABAS_DO_PAINEL).flat()) {
      expect(PADRAO_LEITURA).toHaveProperty(campo);
    }
  });
});

describe('RN-02.16a · temperatura de luz é um eixo próprio', () => {
  it('vai de 2.700 K a 6.500 K, com padrão de 4.200 K', () => {
    expect(TEMPERATURA_LUZ).toEqual({ min: 2700, max: 6500, padrao: 4200 });
    expect(PADRAO_LEITURA.temperatura).toBe(4200);
    expect(aplicar(PADRAO_LEITURA, { temperatura: 1000 }).temperatura).toBe(2700);
    expect(aplicar(PADRAO_LEITURA, { temperatura: 9000 }).temperatura).toBe(6500);
  });

  it('é independente do tema: mudar um não mexe no outro', () => {
    const p = aplicar(PADRAO_LEITURA, { tema: 'preto' });
    expect(p.temperatura).toBe(4200);
    expect(aplicar(p, { temperatura: 3000 }).tema).toBe('preto');
  });

  it('4.200 K é neutro; abaixo esquenta (menos azul), acima esfria (menos vermelho)', () => {
    expect(corDaTemperatura(4200)).toEqual({ r: 255, g: 255, b: 255 });
    const quente = corDaTemperatura(2700);
    const fria = corDaTemperatura(6500);
    expect(quente.r).toBe(255);
    expect(quente.b).toBeLessThan(quente.g);
    expect(quente.g).toBeLessThan(255);
    expect(fria.b).toBe(255);
    expect(fria.r).toBeLessThan(255);
  });

  it('a cor varia de forma contínua e monótona no azul, do quente ao neutro', () => {
    const azuis = [2700, 3200, 3700, 4200].map((k) => corDaTemperatura(k).b);
    expect([...azuis].sort((a, b) => a - b)).toEqual(azuis);
  });
});

describe('RN-02.16b · brilho in-app só escurece', () => {
  it('nunca passa de 1 (o brilho do sistema) e tem um piso legível', () => {
    expect(PADRAO_LEITURA.brilho).toBe(1);
    expect(aplicar(PADRAO_LEITURA, { brilho: 1.5 }).brilho).toBe(1);
    expect(aplicar(PADRAO_LEITURA, { brilho: 0 }).brilho).toBe(0.2);
  });
});

describe('RN-02.16f · reversibilidade', () => {
  const mexido = aplicar(PADRAO_LEITURA, {
    temperatura: 3000,
    tema: 'sepia',
    face: 'atkinson',
    ajusteCorpo: 2,
    margem: 'larga',
    ancora: 'nenhuma',
  });

  it('↺ esta aba restaura só os controles daquela aba', () => {
    const p = restaurarAba(mexido, 'luz');
    expect(p.temperatura).toBe(4200);
    expect(p.tema).toBe('claro');
    expect(p.face).toBe('atkinson');
    expect(p.margem).toBe('larga');
  });

  it('↺ esta aba também restaura a segunda camada ("Mais") daquela aba', () => {
    const p = restaurarAba(aplicar(mexido, { peso: 'grossa', grao: true }), 'letra');
    expect(p.peso).toBe('normal');
    expect(p.grao).toBe(true);
  });

  it('↺ tudo ao padrão restaura os 10', () => {
    expect(restaurarTudo()).toEqual(PADRAO_LEITURA);
  });
});

describe('RN-02.16g · catálogo de cinco faces', () => {
  it('cinco faces com o corpo e a entrelinha iniciais da tabela', () => {
    expect(Object.entries(FACES).map(([id, f]) => [id, f.familia, f.corpo, f.entrelinha])).toEqual([
      ['spectral', 'Spectral', 16, 27],
      ['eb_garamond', 'EB Garamond', 17, 27],
      ['public_sans', 'Public Sans', 15.5, 26],
      ['atkinson', 'Atkinson Hyperlegible', 17, 28],
      ['courier_prime', 'Courier Prime', 13.5, 24],
    ]);
  });

  it('o catálogo tem serifada, sans e alta legibilidade', () => {
    const papeis = Object.values(FACES).map((f) => f.papel);
    expect(papeis).toEqual(expect.arrayContaining(['serifada', 'sans', 'alta_legibilidade']));
  });

  it('Spectral é o padrão', () => {
    expect(PADRAO_LEITURA.face).toBe('spectral');
    expect(corpoEfetivo(PADRAO_LEITURA)).toBe(16);
    expect(entrelinhaEfetiva(PADRAO_LEITURA)).toBe(27);
  });

  it('trocar de face mantém o ajuste da leitora e não mexe em tema nem luz', () => {
    const p = aplicar(PADRAO_LEITURA, { ajusteCorpo: 1, ajusteEntrelinha: 2, tema: 'escuro' });
    const atk = aplicar(p, { face: 'atkinson' });
    expect(atk.ajusteCorpo).toBe(1);
    expect(corpoEfetivo(atk)).toBe(18);
    expect(entrelinhaEfetiva(atk)).toBe(30);
    expect(atk.tema).toBe('escuro');
  });
});

describe('corpo e entrelinha', () => {
  it('corpo vai de 12 a 20 px, em meios pixels', () => {
    expect(corpoEfetivo(aplicar(PADRAO_LEITURA, { ajusteCorpo: 10 }))).toBe(20);
    expect(corpoEfetivo(aplicar(PADRAO_LEITURA, { ajusteCorpo: -10 }))).toBe(12);
    expect(aplicar(PADRAO_LEITURA, { ajusteCorpo: 0.7 }).ajusteCorpo).toBe(0.5);
  });

  it('entrelinha é sempre pixel inteiro, e nunca menor que 1,2 × o corpo', () => {
    const p = aplicar(PADRAO_LEITURA, { ajusteEntrelinha: -20 });
    expect(Number.isInteger(entrelinhaEfetiva(p))).toBe(true);
    expect(entrelinhaEfetiva(p)).toBeGreaterThanOrEqual(Math.ceil(16 * 1.2));
    expect(
      Number.isInteger(entrelinhaEfetiva(aplicar(PADRAO_LEITURA, { face: 'public_sans' })))
    ).toBe(true);
  });
});

describe('RN-02.13a · âncora de posição em três níveis', () => {
  it('padrão posicao_numero; aceita só os três níveis', () => {
    expect(PADRAO_LEITURA.ancora).toBe('posicao_numero');
    expect(normalizarPreferencias({ ancora: 'qualquer' }).ancora).toBe('posicao_numero');
    expect(normalizarPreferencias({ ancora: 'posicao' }).ancora).toBe('posicao');
  });
});

describe('RN-02.17 e RN-02.17f · tema e retorno sensorial', () => {
  it('quatro temas de leitura; retorno sensorial é uma chave só, ligada por padrão', () => {
    for (const tema of ['claro', 'sepia', 'escuro', 'preto'] as const) {
      expect(aplicar(PADRAO_LEITURA, { tema }).tema).toBe(tema);
    }
    expect(PADRAO_LEITURA.retornoSensorial).toBe(true);
    expect(aplicar(PADRAO_LEITURA, { retornoSensorial: false }).retornoSensorial).toBe(false);
  });
});

describe('normalizarPreferencias · o que vem do banco nunca quebra o leitor', () => {
  it('campos ausentes ou inválidos voltam ao padrão', () => {
    expect(normalizarPreferencias(null)).toEqual(PADRAO_LEITURA);
    expect(
      normalizarPreferencias({ face: 'comic_sans', temperatura: 'x', margem: 'media' })
    ).toEqual(PADRAO_LEITURA);
  });
});

describe('paraReadium · tradução para as preferências do navegador EPUB', () => {
  it('corpo em fração de 16 px, entrelinha como razão, alinhamento e hifenização', () => {
    expect(paraReadium(PADRAO_LEITURA)).toEqual({
      fontFamily: 'Spectral',
      fontSize: 1,
      lineHeight: 27 / 16,
      pageMargins: 1.25,
      textAlign: 'start',
      hyphens: false,
      publisherStyles: false,
      fontWeight: 1,
      letterSpacing: 0,
      wordSpacing: 0,
      paragraphSpacing: 0,
      paragraphIndent: 1,
      scroll: false,
      columnCount: 'one',
    });
    const justificado = paraReadium(
      aplicar(PADRAO_LEITURA, { alinhamento: 'justificado', margem: 'estreita' })
    );
    expect(justificado).toMatchObject({ textAlign: 'justify', hyphens: true, pageMargins: 0.75 });
  });

  it('o padrão é à esquerda, sem hífen: a palavra partida faz a alça da seleção saltar de linha', () => {
    expect(PADRAO_LEITURA.alinhamento).toBe('esquerda');
  });
});

describe('assinaturaDoTexto · o que obriga o navegador EPUB a repaginar', () => {
  const base = assinaturaDoTexto(PADRAO_LEITURA, 'claro');

  it('não muda com o que é só camada sobre a página: luz, brilho e grão', () => {
    const soCamadas = aplicar(PADRAO_LEITURA, {
      temperatura: 2700,
      brilho: 0.4,
      temperaturaPeloHorario: true,
      grao: true,
    });
    expect(assinaturaDoTexto(soCamadas, 'claro')).toBe(base);
  });

  it('não muda com o que não toca o texto: âncora, retorno sensorial e virada', () => {
    const fora = aplicar(PADRAO_LEITURA, {
      ancora: 'nenhuma',
      retornoSensorial: false,
      somDoPapel: true,
      zonasDeToque: 'nenhuma',
    });
    expect(assinaturaDoTexto(fora, 'claro')).toBe(base);
  });

  it('muda com o que redesenha o texto', () => {
    expect(assinaturaDoTexto(aplicar(PADRAO_LEITURA, { face: 'atkinson' }), 'claro')).not.toBe(
      base
    );
    expect(assinaturaDoTexto(aplicar(PADRAO_LEITURA, { ajusteCorpo: 2 }), 'claro')).not.toBe(base);
    expect(assinaturaDoTexto(aplicar(PADRAO_LEITURA, { margem: 'larga' }), 'claro')).not.toBe(base);
  });

  it('muda com o tema que vale agora', () => {
    expect(assinaturaDoTexto(PADRAO_LEITURA, 'escuro')).not.toBe(base);
  });
});

describe('RN-02.12 · página canônica', () => {
  it('1 página = 1.500 caracteres; a primeira é a 1', () => {
    expect(PAGINA_CANONICA_CARACTERES).toBe(1500);
    expect(paginaCanonica(0)).toBe(1);
    expect(paginaCanonica(1499)).toBe(1);
    expect(paginaCanonica(1500)).toBe(2);
  });
});

describe('Segunda camada do painel ("Mais")', () => {
  it('os ajustes novos ficam fora do inventário mínimo, cada um num instrumento', () => {
    expect(MAIS_DO_PAINEL).toEqual({
      luz: ['temperaturaPeloHorario', 'temaSegueCelular', 'imagensSuaves', 'grao'],
      letra: ['peso', 'espacoLetras', 'espacoPalavras'],
      pagina: [
        'espacoParagrafos',
        'recuo',
        'rolagem',
        'virada',
        'zonasDeToque',
        'viraComVolume',
        'somDoPapel',
        'telaAcesa',
        'paginasAbertas',
      ],
    });
    const todos = [
      ...Object.values(ABAS_DO_PAINEL).flat(),
      ...Object.values(MAIS_DO_PAINEL).flat(),
    ];
    expect(new Set(todos).size).toBe(todos.length);
    for (const campo of todos) expect(PADRAO_LEITURA).toHaveProperty(campo);
  });

  it('os padrões não mudam a leitura de quem nunca mexeu', () => {
    expect(PADRAO_LEITURA).toMatchObject({
      peso: 'normal',
      espacoLetras: 'normal',
      espacoPalavras: 'normal',
      espacoParagrafos: 'colados',
      recuo: 'curto',
      rolagem: false,
      grao: false,
      temperaturaPeloHorario: false,
      temaSegueCelular: false,
      imagensSuaves: true,
      virada: 'deslizar',
      zonasDeToque: 'bordas',
      viraComVolume: false,
      somDoPapel: false,
      telaAcesa: false,
    });
  });

  it('valores desconhecidos vindos do banco voltam ao padrão', () => {
    const p = normalizarPreferencias({ peso: 'ultra', rolagem: 'sim', recuo: 'longo' });
    expect(p.peso).toBe('normal');
    expect(p.rolagem).toBe(false);
    expect(p.recuo).toBe('longo');
  });

  it('cada ajuste chega ao Readium', () => {
    const r = paraReadium(
      aplicar(PADRAO_LEITURA, {
        peso: 'grossa',
        espacoLetras: 'largo',
        espacoPalavras: 'aberto',
        espacoParagrafos: 'linha',
        recuo: 'nenhum',
        rolagem: true,
      })
    );
    expect(r).toMatchObject({
      fontWeight: 1.5,
      letterSpacing: 0.1,
      wordSpacing: 0.15,
      paragraphSpacing: 27 / 16,
      paragraphIndent: 0,
      scroll: true,
    });
  });

  it('o espaço entre parágrafos anda na pauta: meia linha ou uma linha da entrelinha', () => {
    const meia = paraReadium(aplicar(PADRAO_LEITURA, { espacoParagrafos: 'meia' }));
    expect(meia.paragraphSpacing).toBeCloseTo(27 / 2 / 16, 5);
  });
});

describe('RN-02.16c · temperatura acompanha o horário', () => {
  it('fria de dia, quente à noite', () => {
    expect(temperaturaDoHorario(12)).toBe(5000);
    expect(temperaturaDoHorario(23)).toBe(2900);
    expect(temperaturaDoHorario(3)).toBe(2900);
  });

  it('muda aos poucos no fim da tarde e no começo da manhã', () => {
    const tarde = [17, 18, 19, 20, 21].map(temperaturaDoHorario);
    for (let i = 1; i < tarde.length; i++) expect(tarde[i]).toBeLessThan(tarde[i - 1] as number);
    const manha = [5, 6, 7].map(temperaturaDoHorario);
    expect(manha[0]).toBeLessThan(manha[1] as number);
    expect(manha[1]).toBeLessThan(manha[2] as number);
  });

  it('fica dentro da faixa e em passos de 50 K', () => {
    for (let h = 0; h < 24; h += 0.25) {
      const k = temperaturaDoHorario(h);
      expect(k % 50).toBe(0);
      expect(k).toBeGreaterThanOrEqual(TEMPERATURA_LUZ.min);
      expect(k).toBeLessThanOrEqual(TEMPERATURA_LUZ.max);
    }
  });

  it('é opt-in: desligada por padrão', () => {
    expect(PADRAO_LEITURA.temperaturaPeloHorario).toBe(false);
  });
});

describe('Tema segue o celular', () => {
  const com = (tema: 'claro' | 'sepia' | 'escuro' | 'preto') =>
    aplicar(PADRAO_LEITURA, { tema, temaSegueCelular: true });

  it('desligado, vale o tema escolhido', () => {
    expect(temaEfetivo(aplicar(PADRAO_LEITURA, { tema: 'sepia' }), true)).toBe('sepia');
  });

  it('celular escuro: escuro, ou preto para quem escolheu preto', () => {
    expect(temaEfetivo(com('claro'), true)).toBe('escuro');
    expect(temaEfetivo(com('sepia'), true)).toBe('escuro');
    expect(temaEfetivo(com('preto'), true)).toBe('preto');
  });

  it('celular claro: claro, ou sépia para quem escolheu sépia', () => {
    expect(temaEfetivo(com('escuro'), false)).toBe('claro');
    expect(temaEfetivo(com('sepia'), false)).toBe('sepia');
  });

  it('imagens suavizadas só no tema escuro ou preto', () => {
    expect(paraReadium(PADRAO_LEITURA, 'escuro').imageFilter).toBe('darken');
    expect(paraReadium(PADRAO_LEITURA, 'claro').imageFilter).toBeUndefined();
    const sem = aplicar(PADRAO_LEITURA, { imagensSuaves: false });
    expect(paraReadium(sem, 'preto').imageFilter).toBeUndefined();
  });
});

describe('Predefinições', () => {
  it('de fábrica: Dia e Noite, que mexem só na luz', () => {
    expect(PREDEFINICOES_DE_FABRICA.map((p) => p.nome)).toEqual(['Dia', 'Noite']);
    for (const p of PREDEFINICOES_DE_FABRICA) {
      expect(Object.keys(p.ajustes).every((c) => ABAS_DO_PAINEL.luz.includes(c as never))).toBe(
        true
      );
    }
  });

  it('as da leitora vêm do banco limpas: nome curto, ajustes válidos, sem lixo', () => {
    const lista = normalizarPredefinicoes([
      { id: 'a', nome: '  Noite   na cama ', ajustes: { temperatura: 2900, face: 'comic' } },
      { id: 'b', nome: '', ajustes: {} },
      'lixo',
    ]);
    expect(lista).toHaveLength(1);
    expect(lista[0]?.nome).toBe('Noite na cama');
    expect(lista[0]?.ajustes.temperatura).toBe(2900);
    expect(lista[0]?.ajustes.face).toBe('spectral');
  });

  it('o que não é lista vira lista vazia', () => {
    expect(normalizarPredefinicoes(null)).toEqual([]);
  });
});

describe('Virar a página: zonas de toque, jeito de virar e som', () => {
  it('nas bordas: a esquerda volta, a direita avança e o meio abre os controles', () => {
    expect(acaoDoToque(0.1, 'bordas')).toBe('voltar');
    expect(acaoDoToque(0.9, 'bordas')).toBe('avancar');
    expect(acaoDoToque(0.5, 'bordas')).toBe('controles');
  });

  it('para ler com uma mão, os dois lados avançam', () => {
    expect(acaoDoToque(0.1, 'dois_lados')).toBe('avancar');
    expect(acaoDoToque(0.9, 'dois_lados')).toBe('avancar');
    expect(acaoDoToque(0.5, 'dois_lados')).toBe('controles');
  });

  it('só arrastando, as bordas não fazem nada e o meio continua abrindo os controles', () => {
    expect(acaoDoToque(0.1, 'nenhuma')).toBeNull();
    expect(acaoDoToque(0.9, 'nenhuma')).toBeNull();
    expect(acaoDoToque(0.5, 'nenhuma')).toBe('controles');
  });

  it('rolando, nenhum toque vira página', () => {
    expect(acaoDoToque(0.9, 'bordas', true)).toBeNull();
    expect(acaoDoToque(0.5, 'bordas', true)).toBe('controles');
  });

  it('a virada só desliza com o retorno sensorial ligado (RN-02.17f)', () => {
    expect(viradaAnimada(PADRAO_LEITURA)).toBe(true);
    expect(viradaAnimada(aplicar(PADRAO_LEITURA, { virada: 'instantanea' }))).toBe(false);
    expect(viradaAnimada(aplicar(PADRAO_LEITURA, { retornoSensorial: false }))).toBe(false);
  });

  it('o som do papel vem desligado e se cala junto da chave única (RN-02.17b, RN-02.17f)', () => {
    expect(tocaSomDoPapel(PADRAO_LEITURA)).toBe(false);
    expect(tocaSomDoPapel(aplicar(PADRAO_LEITURA, { somDoPapel: true }))).toBe(true);
    expect(
      tocaSomDoPapel(aplicar(PADRAO_LEITURA, { somDoPapel: true, retornoSensorial: false }))
    ).toBe(false);
  });

  it('valores desconhecidos voltam ao padrão', () => {
    const p = normalizarPreferencias({
      virada: 'dobrar',
      zonasDeToque: 'dois_lados',
      telaAcesa: 1,
    });
    expect(p.virada).toBe('deslizar');
    expect(p.zonasDeToque).toBe('dois_lados');
    expect(p.telaAcesa).toBe(false);
  });
});

describe('Painel em fichário: a cartela de luz, a régua de brilho e as etiquetas', () => {
  it('a cartela tem nove amostras crescentes, das pontas da faixa, passando pelo neutro', () => {
    expect(CARTELA_DE_TEMPERATURA).toHaveLength(9);
    expect(CARTELA_DE_TEMPERATURA[0]).toBe(TEMPERATURA_LUZ.min);
    expect(CARTELA_DE_TEMPERATURA[8]).toBe(TEMPERATURA_LUZ.max);
    expect(CARTELA_DE_TEMPERATURA).toContain(TEMPERATURA_LUZ.padrao);
    expect([...CARTELA_DE_TEMPERATURA].sort((a, b) => a - b)).toEqual([...CARTELA_DE_TEMPERATURA]);
    // Toda amostra é um valor que o controle aceita (passo de 50 K).
    for (const k of CARTELA_DE_TEMPERATURA)
      expect(aplicar(PADRAO_LEITURA, { temperatura: k }).temperatura).toBe(k);
  });

  it('a nota a lápis diz a luz pelo nome, do quente ao frio', () => {
    expect(notaDaTemperatura(2700)).toBe('luz de vela');
    expect(notaDaTemperatura(3500)).toBe('abajur morno');
    expect(notaDaTemperatura(4200)).toBe('neutra, sem tingir');
    expect(notaDaTemperatura(5000)).toBe('manhã nublada');
    expect(notaDaTemperatura(6500)).toBe('céu aberto');
  });

  it('a régua de brilho marca de 20% a 100%, de dez em dez', () => {
    expect(MARCAS_DE_BRILHO).toEqual([0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
  });

  it('uma predefinição está ativa quando os ajustes de agora batem com os dela', () => {
    const [dia, noite] = PREDEFINICOES_DE_FABRICA;
    if (!dia || !noite) throw new Error('faltam as predefinições de fábrica');
    expect(predefinicaoAtiva(PADRAO_LEITURA, dia)).toBe(true);
    expect(predefinicaoAtiva(PADRAO_LEITURA, noite)).toBe(false);
    expect(predefinicaoAtiva(aplicar(PADRAO_LEITURA, noite.ajustes), noite)).toBe(true);
  });

  it('com a temperatura pelo horário, nenhuma predefinição com temperatura fica ativa', () => {
    const [dia] = PREDEFINICOES_DE_FABRICA;
    if (!dia) throw new Error('falta a predefinição Dia');
    const pelaHora = aplicar(PADRAO_LEITURA, { temperaturaPeloHorario: true });
    expect(predefinicaoAtiva(pelaHora, dia)).toBe(false);
  });

  it('a leitora guarda até três predefinições: a quarta não cabe na ficha', () => {
    expect(cabeMaisUmaPredefinicao(0)).toBe(true);
    expect(cabeMaisUmaPredefinicao(2)).toBe(true);
    expect(cabeMaisUmaPredefinicao(3)).toBe(false);
  });
});

describe('passar o texto rolando (RN-02.16h, RN-03.37)', () => {
  it('páginas viradas só contam virando páginas', () => {
    expect(contaPaginasViradas(PADRAO_LEITURA)).toBe(true);
    expect(contaPaginasViradas({ ...PADRAO_LEITURA, rolagem: true })).toBe(false);
  });

  it('o aviso diz o que deixa de contar e o que continua valendo', () => {
    expect(AVISO_DA_ROLAGEM).toMatch(/páginas lidas não são contadas/);
    expect(AVISO_DA_ROLAGEM).toMatch(/tempo de leitura e o progresso do livro/);
  });
});

describe('rolando, a borda do capítulo passa ao vizinho (RN-02.16h)', () => {
  const meio = { noFim: false, noComeco: false };
  it('puxar para cima no fim do capítulo avança', () => {
    expect(passagemNaBorda({ noFim: true, noComeco: false }, -120)).toBe('avancar');
  });
  it('puxar para baixo no começo do capítulo volta', () => {
    expect(passagemNaBorda({ noFim: false, noComeco: true }, 120)).toBe('voltar');
  });
  it('no meio do capítulo o arrasto é só rolagem', () => {
    expect(passagemNaBorda(meio, -400)).toBeNull();
    expect(passagemNaBorda(meio, 400)).toBeNull();
  });
  it('um arrasto curto na borda não passa de capítulo', () => {
    expect(passagemNaBorda({ noFim: true, noComeco: false }, -30)).toBeNull();
  });
  it('no fim, puxar para baixo é voltar a ler o que passou, não trocar de capítulo', () => {
    expect(passagemNaBorda({ noFim: true, noComeco: false }, 200)).toBeNull();
  });
  it('se a folha rolou durante o toque, era leitura, não puxão além da borda', () => {
    expect(passagemNaBorda({ noFim: true, noComeco: false }, -300, true)).toBeNull();
    expect(passagemNaBorda({ noFim: false, noComeco: true }, 300, true)).toBeNull();
  });
  it('capítulo que cabe numa tela: a direção decide', () => {
    const curto = { noFim: true, noComeco: true };
    expect(passagemNaBorda(curto, -120)).toBe('avancar');
    expect(passagemNaBorda(curto, 120)).toBe('voltar');
  });
});

describe('RN-DV.25 · uma ou duas páginas com a tela aberta', () => {
  it('o padrão é duas, para a lombada ficar na dobra', () => {
    expect(PADRAO_LEITURA.paginasAbertas).toBe('duas');
    expect(normalizarPreferencias({ paginasAbertas: 'tres' }).paginasAbertas).toBe('duas');
    expect(normalizarPreferencias({ paginasAbertas: 'uma' }).paginasAbertas).toBe('uma');
  });

  it('o navegador recebe duas colunas só quando o leitor está em duas páginas', () => {
    expect(paraReadium(PADRAO_LEITURA).columnCount).toBe('one');
    expect(paraReadium(PADRAO_LEITURA, 'claro', true).columnCount).toBe('two');
  });

  it('abrir o aparelho repagina: a assinatura do texto muda', () => {
    expect(assinaturaDoTexto(PADRAO_LEITURA, 'claro', true)).not.toBe(
      assinaturaDoTexto(PADRAO_LEITURA, 'claro', false)
    );
  });
});
