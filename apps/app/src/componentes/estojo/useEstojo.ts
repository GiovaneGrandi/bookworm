import type { CorDeGrifo } from '@bookworm/core';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler } from 'react-native';
import type { DecorationGroup, SelectionEvent } from 'react-native-readium';
import {
  grifoNoPonto,
  lugarDaSelecao,
  selecionarPalavraNoPonto,
  soltarSelecao,
} from '../../../modules/leitor-nativo/src';
import {
  apagarGrifo,
  grifar,
  mudarGrifo,
  registrarConsulta,
  useConsultas,
  useGrifos,
} from '../../dados/grifos';
import { lembrarNoEstojo, lerEstojo, lerLocator } from '../../dados/leitura';
import type { Destaque } from '../../dados/schema';
import { aoSelecionar, type EstojoAberto, type FolhaDoEstojo, juntarNota } from '../../estojo';
import { tintaDaConsulta, tintaDoGrifo, tintaDoTrecho } from '../../tema/leitura';

/** Por quanto tempo um grifo conta como recém-feito: o da tinta correndo, com folga. */
const TINTA_FRESCA_MS = 1500;

type Ponto = { x: number; y: number };

/** O estojo aberto sobre um grifo que já existe, tocado em `toque`. */
function menuDoGrifo(g: Destaque, toque: Ponto): EstojoAberto {
  return {
    folha: 'menu',
    trecho: g.trecho,
    locator: lerLocator(g.locator),
    grifoId: g.id,
    fundo: toque.y,
    x: toque.x,
  };
}

/**
 * O estojo do leitor: o que está aberto, os grifos e as consultas desenhados na página, e o que
 * cada ação grava. Quem decide os gestos é a tela do leitor.
 */
export function useEstojo(
  obraId: string,
  {
    escuro,
    corDoLapis,
    animado,
    centro,
  }: {
    escuro: boolean;
    corDoLapis: string;
    animado: boolean;
    /** O meio da tela, um ponto que sempre cai na página. */
    centro: Ponto;
  }
) {
  const grifos = useGrifos(obraId);
  const consultas = useConsultas(obraId);
  const [aberto, setAberto] = useState<EstojoAberto | null>(null);
  const [viuGuia, setViuGuia] = useState(() => lerEstojo().viuGuia);
  const [fresco, setFresco] = useState<string | null>(null);
  // O balão da nota: o grifo anotado que ela tocou, e onde tocou.
  const [balao, setBalao] = useState<{ grifoId: string; toque: Ponto } | null>(null);
  const grifoDoBalao = balao ? grifos.find((g) => g.id === balao.grifoId) : undefined;
  const grifo = aberto?.grifoId ? grifos.find((g) => g.id === aberto.grifoId) : undefined;

  useEffect(() => {
    if (!fresco) return undefined;
    const seca = setTimeout(() => setFresco(null), TINTA_FRESCA_MS);
    return () => clearTimeout(seca);
  }, [fresco]);

  // Uma folha aberta troca a seleção do Android, com as alças por cima de tudo, por um grifo
  // provisório no mesmo trecho. Quando a palavra do toque duplo ganha posição, idem.
  const folhaAberta = aberto !== null && aberto.folha !== 'menu';
  const temLocator = aberto?.locator !== undefined;
  useEffect(() => {
    if (!folhaAberta || !temLocator) return;
    soltarSelecao();
    setAberto((atual) => atual && { ...atual, viva: false });
  }, [folhaAberta, temLocator]);
  const provisorio =
    aberto && !aberto.viva && !aberto.grifoId && aberto.locator ? aberto.locator : null;

  const decoracoes = useMemo<DecorationGroup[]>(
    () => [
      {
        name: 'consultas',
        decorations: consultas.flatMap((c) => {
          const locator = lerLocator(c.locator);
          const style = { type: 'underline', tint: tintaDaConsulta(escuro) };
          return locator ? [{ id: c.id, locator, style }] : [];
        }),
      },
      {
        name: 'trecho',
        decorations: provisorio
          ? [
              {
                id: 'trecho',
                locator: provisorio,
                style: { type: 'highlight', tint: tintaDoTrecho(escuro).cor },
                extras: { mistura: tintaDoTrecho(escuro).mistura },
              },
            ]
          : [],
      },
      {
        name: 'grifos',
        decorations: grifos.flatMap((g) => {
          const locator = lerLocator(g.locator);
          if (!locator) return [];
          const { cor, mistura } = tintaDoGrifo(g.cor, escuro);
          return [
            {
              id: g.id,
              locator,
              style: { type: 'highlight', tint: cor, isActive: animado && g.id === fresco },
              extras: { mistura, ...(g.nota ? { lapis: corDoLapis } : {}) } as Record<
                string,
                string
              >,
            },
          ];
        }),
      },
    ],
    [grifos, consultas, escuro, corDoLapis, animado, fresco, provisorio]
  );

  const fechar = useCallback(() => {
    setAberto(null);
    soltarSelecao();
  }, []);

  // O voltar do sistema guarda o estojo antes de pousar o livro.
  const estaAberto = aberto !== null;
  useFocusEffect(
    useCallback(() => {
      if (!estaAberto && !balao) return undefined;
      const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
        fechar();
        setBalao(null);
        return true;
      });
      return () => assinatura.remove();
    }, [estaAberto, balao, fechar])
  );

  // RN-02.20: a consulta guarda a palavra e o lugar dela, uma vez por abertura do dicionário.
  const consultando = aberto?.folha === 'dicionario' ? aberto : null;
  const palavra = consultando?.trecho;
  const onde = consultando?.locator;
  useEffect(() => {
    if (palavra && onde) registrarConsulta(obraId, palavra, onde);
  }, [obraId, palavra, onde]);

  // O Readium só avisa com o dedo fora da página (ver o patch), então o trecho já está pronto.
  function selecaoMudou(e: SelectionEvent) {
    const trecho = e.selectedText?.trim();
    const selecao = e.locator && trecho ? { trecho, locator: e.locator } : null;
    setAberto((atual) => aoSelecionar(atual, selecao, viuGuia));
    if (!selecao || (aberto && !aberto.viva)) return;
    // Com o estojo já aberto, só o lado acompanha a palavra nova; a página não sobe de novo.
    lugarDaSelecao(centro).then((lugar) => {
      if (!lugar) return;
      setAberto((atual) => atual && { ...atual, ...(aberto ? { x: lugar.x } : lugar) });
    });
  }

  function anotar(nota: string) {
    if (grifo) mudarGrifo(grifo.id, { nota });
    else if (aberto?.locator && nota.trim()) {
      const { trecho, locator } = aberto;
      setFresco(grifar(obraId, { trecho, locator, cor: 'ambar', nota }));
    }
    fechar();
  }

  return {
    aberto,
    grifo,
    decoracoes,
    fechar,
    selecaoMudou,
    /** Abre o grifo sob o dedo, se houver. */
    async tocarGrifo(ponto: Ponto): Promise<boolean> {
      if (grifos.length === 0) return false;
      const id = await grifoNoPonto(ponto);
      const tocado = grifos.find((g) => g.id === id);
      if (!tocado) return false;
      // Grifo com nota: primeiro a nota, num balão; o estojo abre pelo "Editar" dele.
      if (tocado.nota?.trim()) {
        setBalao({ grifoId: tocado.id, toque: ponto });
        return true;
      }
      setAberto(menuDoGrifo(tocado, ponto));
      return true;
    },
    /** O balão da nota aberto, com o grifo e onde ela tocou; null sem balão. */
    balao: balao && grifoDoBalao?.nota ? { grifo: grifoDoBalao, toque: balao.toque } : null,
    fecharBalao: () => setBalao(null),
    /** Do balão para o estojo do mesmo grifo: mudar a cor, a nota, apagar. */
    editarDoBalao() {
      if (!grifoDoBalao || !balao) return;
      setBalao(null);
      setAberto(menuDoGrifo(grifoDoBalao, balao.toque));
    },
    /** O toque duplo: o dicionário direto, na palavra sob o dedo. */
    async procurarPalavra(ponto: Ponto): Promise<void> {
      const tocada = await selecionarPalavraNoPonto(ponto);
      if (!tocada) return;
      setAberto((atual) => ({
        folha: 'dicionario',
        trecho: tocada,
        locator: atual?.trecho === tocada ? atual.locator : undefined,
        fundo: ponto.y,
        x: ponto.x,
      }));
    },
    abrirFolha(folha: FolhaDoEstojo) {
      setAberto((atual) => atual && { ...atual, folha });
    },
    marcar(cor: CorDeGrifo) {
      if (grifo) mudarGrifo(grifo.id, { cor });
      else if (aberto?.locator) {
        const { trecho, locator } = aberto;
        setFresco(grifar(obraId, { trecho, locator, cor }));
      }
      fechar();
    },
    escreverNota: anotar,
    somarNota: (nova: string) => anotar(juntarNota(grifo?.nota ?? null, nova)),
    apagar() {
      if (grifo) apagarGrifo(grifo.id);
      fechar();
    },
    entendiGuia() {
      lembrarNoEstojo({ viuGuia: true });
      setViuGuia(true);
      setAberto((atual) => atual && { ...atual, folha: 'menu' });
    },
  };
}
