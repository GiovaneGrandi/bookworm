import {
  AGUARDANDO,
  diaLocal,
  type EstadoSessao,
  encerrar,
  fimDoDia,
  gerarUlid,
  type Humor,
  iniciar,
  interagir,
  irParaPrimeiroPlano,
  irParaSegundoPlano,
  type MotivoDoFim,
  paginasLidas,
  pedeComentario,
  type SessaoEncerrada,
  tempoAtivoMs,
  tique,
  virarODia,
} from '@bookworm/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { marcarLendo } from '../../dados/obras';
import { abrirSessao, comentarSessao, fecharSessao, gravarAndamento } from '../../dados/sessoes';

/** De quanto em quanto o relógio do leitor olha o idle e a virada do dia. */
const TIQUE_MS = 15_000;
/**
 * RN-03.5d: no início automático, quanto tempo de texto na tela já é evidência de leitura. A
 * regra pede 10 s; zerado por ora (13/12/2026, Q-03.8): a sessão abre assim que o texto aparece.
 */
const EVIDENCIA_MS = 0;

const mono = () => performance.now();
const relogios = () => ({ mono: mono(), parede: Date.now() });

export type CartaoDaSessao = {
  sessao: SessaoEncerrada;
  paginas: number | null;
  /** As páginas canônicas em que a sessão começou e parou (null no PDF sem índice). */
  inicio: number | null;
  fim: number | null;
};

/**
 * A sessão de leitura no leitor (RN-03.5, RN-TEL.1): a máquina do núcleo, os relógios, o sinal
 * de segundo plano e o banco. `checar` não cria sessão nenhuma (RN-03.5c).
 */
export function useSessao({
  obraId,
  checar,
  inicioManual,
  pedirComentario,
  paginaAgora,
}: {
  obraId: string;
  checar: boolean;
  inicioManual: boolean;
  pedirComentario: boolean;
  /** A página canônica em que ela está agora (null no PDF sem índice). */
  paginaAgora: () => number | null;
}) {
  const estado = useRef<EstadoSessao>(AGUARDANDO);
  const [fase, setFase] = useState<EstadoSessao['fase']>('aguardando');
  const inicio = useRef<number | null>(null);
  const [cartao, setCartao] = useState<CartaoDaSessao | null>(null);
  const depoisDoCartao = useRef<(() => void) | null>(null);
  const pagina = useRef(paginaAgora);
  pagina.current = paginaAgora;
  const pedir = useRef(pedirComentario);
  pedir.current = pedirComentario;

  const mudar = useCallback((novo: EstadoSessao) => {
    const antes = estado.current;
    estado.current = novo;
    setFase(novo.fase);
    // RN-TEL.2: toda pausa grava o tempo ativo antes de valer.
    if (novo.fase === 'pausada' && antes.fase === 'ativa') {
      gravarAndamento(novo.id, tempoAtivoMs(novo, mono()), pagina.current());
    }
  }, []);

  const fechar = useCallback(
    (motivo: MotivoDoFim, r = relogios()): SessaoEncerrada | null => {
      const t = encerrar(estado.current, { motivo, ...r });
      if (!t.encerrada) return null;
      fecharSessao(t.encerrada, pagina.current());
      mudar(t.estado);
      return t.encerrada;
    },
    [mudar]
  );

  const comecar = useCallback(() => {
    if (checar || estado.current.fase !== 'aguardando') return;
    const r = relogios();
    const id = gerarUlid(r.parede, Math.random);
    const dia = diaLocal(new Date(r.parede));
    mudar(iniciar(estado.current, { id, obraId, dia, ...r }));
    inicio.current = pagina.current();
    abrirSessao({ id, obraId, dia, iniciadaEm: r.parede, paginaInicio: inicio.current });
    marcarLendo(obraId); // RN-02.6: a sessão põe em "lendo" a obra que ela quer ler ou pausou
  }, [checar, mudar, obraId]);

  /** Toque, grifo, busca: ela está ali (RN-03.10). */
  const tocou = useCallback(() => {
    if (estado.current.fase !== 'aguardando') mudar(interagir(estado.current, mono()));
  }, [mudar]);

  /** A página mudou. No início automático, isso já abre a sessão (RN-03.5d). */
  const virou = useCallback(() => {
    if (estado.current.fase === 'aguardando') {
      if (!inicioManual) comecar();
      return;
    }
    const s = interagir(estado.current, mono());
    mudar(s);
    if (s.fase !== 'aguardando') gravarAndamento(s.id, tempoAtivoMs(s, mono()), pagina.current());
  }, [comecar, inicioManual, mudar]);

  const mostrarCartao = useCallback((s: SessaoEncerrada | null, depois: () => void) => {
    if (!pedeComentario(s, { pedirComentario: pedir.current }) || !s) {
      depois();
      return;
    }
    depoisDoCartao.current = depois;
    const fim = pagina.current();
    setCartao({
      sessao: s,
      paginas: paginasLidas(inicio.current, fim),
      inicio: inicio.current,
      fim,
    });
  }, []);

  /** Encerrar sessão, no menu: o cartão, se couber, e de volta à mesa (RN-03.5b). */
  const encerrarAgora = useCallback(
    (irParaAMesa: () => void) => {
      if (cartao) return;
      mostrarCartao(fechar('encerrar'), irParaAMesa);
    },
    [cartao, fechar, mostrarCartao]
  );

  /** Sair do leitor: encerra e, se couber, pede o comentário antes de seguir (RN-03.33). */
  const sair = useCallback(
    (seguir: () => void) => {
      if (cartao) return; // o cartão já está à vista: ele decide quando seguir
      mostrarCartao(fechar('saida'), seguir);
    },
    [cartao, fechar, mostrarCartao]
  );

  /** Guardar (com humor e texto, um dos dois ou nenhum) ou pular (null). */
  const responder = useCallback(
    (resposta: { humor: Humor | null; texto: string } | null) => {
      if (cartao && resposta) comentarSessao(cartao.sessao.id, resposta.humor, resposta.texto);
      setCartao(null);
      const depois = depoisDoCartao.current;
      depoisDoCartao.current = null;
      depois?.();
    },
    [cartao]
  );

  // O relógio: idle (RN-03.10) e virada do dia (RN-03.6), que emenda sem pedir novo toque.
  useEffect(() => {
    if (checar) return undefined;
    const relogio = setInterval(() => {
      const s = estado.current;
      if (s.fase === 'aguardando') return;
      if (s.dia !== diaLocal(new Date())) {
        // Fecha no fim do dia; emenda só se ela estava lendo, com o app à vista.
        const t = virarODia(s, relogios(), {
          fimDoDia: fimDoDia(s.dia),
          primeiroPlano: AppState.currentState === 'active',
        });
        if (t.encerrada) fecharSessao(t.encerrada, pagina.current());
        mudar(t.estado);
        if (t.reabrir) comecar();
        return;
      }
      mudar(tique(s, mono()));
    }, TIQUE_MS);
    return () => clearInterval(relogio);
  }, [checar, comecar, mudar]);

  // Segundo plano pausa na hora; a volta retoma, ou encerra se passou de 30 min (RN-TEL.5).
  useEffect(() => {
    if (checar) return undefined;
    const assinatura = AppState.addEventListener('change', (agora) => {
      if (agora === 'background') mudar(irParaSegundoPlano(estado.current, relogios()));
      if (agora === 'active') {
        const t = irParaPrimeiroPlano(estado.current, relogios());
        if (t.encerrada) fecharSessao(t.encerrada, pagina.current());
        mudar(t.estado);
      }
    });
    return () => assinatura.remove();
  }, [checar, mudar]);

  // Sair por outro caminho (a barra, o sistema): a sessão fecha sem cartão.
  useEffect(() => () => void fechar('saida'), [fechar]);

  /** No início automático, o texto renderizado conta 10 s e abre a sessão (RN-03.5d). */
  const textoPronto = useCallback(() => {
    if (checar || inicioManual) return undefined;
    const espera = setTimeout(() => {
      if (AppState.currentState === 'active') comecar();
    }, EVIDENCIA_MS);
    return () => clearTimeout(espera);
  }, [checar, comecar, inicioManual]);

  return {
    /** O livro abre travado até o toque em Iniciar sessão (RN-03.5). */
    travado: !checar && inicioManual && fase === 'aguardando',
    emCurso: fase !== 'aguardando',
    minutos: () => Math.floor(tempoAtivoMs(estado.current, mono()) / 60_000),
    comecar,
    tocou,
    virou,
    encerrarAgora,
    sair,
    cartao,
    responder,
    textoPronto,
  };
}
