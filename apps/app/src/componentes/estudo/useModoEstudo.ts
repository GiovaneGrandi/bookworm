import {
  aTraduzir,
  type EstudoDaObra,
  estudoDaObra,
  faltaBaixar,
  mudarEstudo,
  type ParDoEstudo,
  parDoEstudo,
  passoDoTutor,
} from '@bookworm/core';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  alternarTutorNoPonto,
  baixarIdioma,
  type CoresDoTutor,
  dobrarTutor,
  frasesSemTutor,
  idiomasBaixados,
  podeEstudar,
  pousarTutor,
  tirarTutor,
  traduzir,
} from '../../../modules/leitor-nativo/src';
import { salvarEstudos, useEstudos } from '../../dados/leitura';

/** Quantas frases vão juntas ao tradutor antes de as tiras serem pousadas na página. */
const LOTE = 8;
/** O leitor para de mexer (virar, repaginar) e só então o tutor olha a página de novo. */
const ESPERA_MS = 400;

/** O pacote de idioma do aparelho, que a tradução precisa (RN-02.36). */
export type Pacote = 'verificando' | 'pronto' | 'baixando' | 'semInternet';

export type ModoEstudo = {
  estudo: EstudoDaObra;
  par: ParDoEstudo;
  /** O módulo nativo existe nesta versão do app. */
  disponivelNoAparelho: boolean;
  /** Ligado, com par válido e no aparelho: o tutor está (ou vai estar) na página. */
  ativo: boolean;
  pacote: Pacote;
  /** Os idiomas que ainda faltam baixar. */
  faltam: string[];
  mudar: (mudanca: Partial<EstudoDaObra>) => void;
  baixar: () => void;
  /** Com o tutor dobrado, o toque numa tira a abre ou fecha. Diz se havia uma ali. */
  tocar: (ponto: { x: number; y: number }) => Promise<boolean>;
};

/**
 * O modo estudo de uma obra (RN-02.29–RN-02.38): guarda a escolha por obra, cuida do pacote de
 * idioma e, a cada pausa do leitor, traduz no aparelho as frases das páginas montadas e pousa as
 * tiras do tutor. A tradução fica só na memória desta leitura (RN-02.37).
 */
export function useModoEstudo({
  obraId,
  formato,
  idiomaDoLivro,
  cores,
  gatilho,
}: {
  obraId: string;
  formato: 'epub' | 'pdf';
  idiomaDoLivro: string | null;
  cores: CoresDoTutor;
  /** Muda sempre que a página pode ter mudado: posição, ajustes do texto, tema. */
  gatilho: string;
}): ModoEstudo {
  const estudos = useEstudos();
  const estudo = estudoDaObra(estudos, obraId);
  const par = parDoEstudo({
    formato,
    idiomaDoLivro: idiomaDoLivro ?? '',
    origemCorrigida: estudo.origem,
  });
  const de = par.disponivel ? par.de : '';
  const para = par.disponivel ? par.para : '';
  const ativo = estudo.ligado && par.disponivel && podeEstudar && idiomaDoLivro !== null;
  const dobrado = estudo.tutor === 'dobrado';
  const passo = passoDoTutor(estudo.frequencia);

  const [pacote, setPacote] = useState<Pacote>('verificando');
  const [faltam, setFaltam] = useState<string[]>([]);
  const traducoes = useRef(new Map<string, string>());
  const geracao = useRef(0);
  const pousado = useRef(false);

  const mudar = useCallback(
    (mudanca: Partial<EstudoDaObra>) => salvarEstudos(mudarEstudo(estudos, obraId, mudanca)),
    [estudos, obraId]
  );

  const baixar = useCallback(async () => {
    if (!de || !para) return;
    setPacote('baixando');
    try {
      const tem = await idiomasBaixados();
      for (const idioma of faltaBaixar(de, para, tem)) await baixarIdioma(idioma);
      setFaltam([]);
      setPacote('pronto');
    } catch {
      setPacote('semInternet');
    }
  }, [de, para]);

  // Ligar (ou trocar o par) confere o pacote; o que falta já começa a baixar: quem ligou o modo
  // foi avisada, no menu, de que a primeira vez baixa o idioma.
  useEffect(() => {
    if (!ativo) return undefined;
    let vivo = true;
    setPacote('verificando');
    idiomasBaixados()
      .then((tem) => {
        if (!vivo) return;
        const falta = faltaBaixar(de, para, tem);
        setFaltam(falta);
        if (falta.length === 0) setPacote('pronto');
        else baixar();
      })
      .catch(() => vivo && setPacote('semInternet'));
    return () => {
      vivo = false;
    };
  }, [ativo, de, para, baixar]);

  // Sem internet, cada nova pausa do leitor tenta baixar de novo.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `gatilho` é só o relógio da nova tentativa.
  useEffect(() => {
    if (ativo && pacote === 'semInternet') baixar();
  }, [gatilho]);

  // Desligar, trocar o par de idiomas ou a frequência tira as tiras que estão na página. As
  // traduções já feitas só se perdem com outro par: a frequência reaproveita as que servirem.
  const parDasTraducoes = useRef('');
  // biome-ignore lint/correctness/useExhaustiveDependencies: `de`, `para` e `passo` são o gatilho de recomeçar.
  useEffect(() => {
    if (parDasTraducoes.current !== `${de}>${para}`) {
      parDasTraducoes.current = `${de}>${para}`;
      traducoes.current = new Map();
    }
    return () => {
      geracao.current += 1;
      if (pousado.current) {
        pousado.current = false;
        tirarTutor();
      }
    };
  }, [ativo, de, para, passo]);

  // Dobrar ou desdobrar vale na hora, sem traduzir de novo.
  useEffect(() => {
    if (ativo && pousado.current) dobrarTutor(dobrado);
  }, [ativo, dobrado]);

  // A cada pausa do leitor: as frases sem tira, as que já têm tradução vão direto, as outras vão
  // ao tradutor em lotes, e cada lote pousa assim que chega.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `gatilho` é o relógio; `cores` e `dobrado` entram pela própria página.
  useEffect(() => {
    if (!ativo || pacote !== 'pronto') return undefined;
    const minha = ++geracao.current;
    const vale = () => minha === geracao.current;
    const espera = setTimeout(async () => {
      pousado.current = true;
      const pendentes = await frasesSemTutor(de, dobrado, cores, passo);
      if (!vale()) return;
      const conhecidas: Record<string, string> = {};
      for (const f of pendentes) {
        const t = traducoes.current.get(f.trim());
        if (t) conhecidas[f] = t;
      }
      await pousarTutor(conhecidas, para);
      const novas = aTraduzir(pendentes, traducoes.current);
      for (let i = 0; i < novas.length && vale(); i += LOTE) {
        const lote = novas.slice(i, i + LOTE);
        const feitas = await Promise.all(lote.map((f) => traduzir(f, de, para).catch(() => '')));
        if (!vale()) return;
        const mapa: Record<string, string> = {};
        lote.forEach((f, j) => {
          const t = feitas[j];
          if (t) {
            traducoes.current.set(f, t);
            mapa[f] = t;
          }
        });
        // As frases vêm da página com espaço em volta; a tira procura pela frase exata.
        for (const f of pendentes) {
          const t = mapa[f.trim()];
          if (t) mapa[f] = t;
        }
        await pousarTutor(mapa, para);
      }
    }, ESPERA_MS);
    return () => clearTimeout(espera);
  }, [ativo, pacote, de, para, passo, gatilho]);

  const tocar = useCallback(
    async (ponto: { x: number; y: number }) =>
      ativo && dobrado ? alternarTutorNoPonto(ponto) : false,
    [ativo, dobrado]
  );

  return {
    estudo,
    par,
    disponivelNoAparelho: podeEstudar,
    ativo,
    pacote,
    faltam,
    mudar,
    baixar,
    tocar,
  };
}
