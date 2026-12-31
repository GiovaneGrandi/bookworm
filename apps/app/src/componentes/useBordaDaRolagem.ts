import { passagemNaBorda } from '@bookworm/core';
import { type RefObject, useEffect, useRef } from 'react';
import { Gesture } from 'react-native-gesture-handler';
import type { ReadiumViewRef } from 'react-native-readium';
import {
  ajustarArrasto,
  irAoFimDaFolha,
  toqueNovo,
  toquesAnotados,
  vigiarToques,
} from '../../modules/leitor-nativo/src';

/** Por quanto tempo, depois do pouso do dedo, o app espera a folha anotar o toque. */
const ESPERAS = 30;
const ESPERA_MS = 120;

/**
 * Rolando, cada capítulo é uma folha e a rolagem para na borda dela (RN-02.16h). O gesto que
 * devolve só observa o pouso do dedo (nunca ativa, para não cancelar a rolagem). A folha tocada
 * mede, no próprio toque, se estava na borda, quanto o dedo andou e se ela rolou; o app lê essa
 * anotação e, se foi um puxão parado além da borda, passa ao capítulo vizinho. `podeVirar` é
 * perguntado antes de passar: com o livro travado (RN-03.5), não passa.
 */
export function useBordaDaRolagem({
  rolagem,
  href,
  habilitado,
  readium,
  podeVirar,
}: {
  rolagem: boolean;
  href: string | undefined;
  habilitado: boolean;
  readium: RefObject<ReadiumViewRef | null>;
  podeVirar: () => boolean;
}) {
  const voltouSubindo = useRef(false);
  const toqueTratado = useRef('');
  const pode = useRef(podeVirar);
  pode.current = podeVirar;

  useEffect(() => {
    ajustarArrasto(rolagem ? 'travar' : 'virar');
    return () => {
      ajustarArrasto('soltar');
    };
  }, [rolagem]);

  useEffect(() => {
    if (!rolagem || !href) return;
    vigiarToques();
    if (voltouSubindo.current) {
      voltouSubindo.current = false;
      irAoFimDaFolha(href);
    }
  }, [rolagem, href]);

  async function esperarPuxao(antes: Record<string, number>) {
    for (let i = 0; i < ESPERAS; i++) {
      await new Promise((r) => setTimeout(r, ESPERA_MS));
      const toque = await toqueNovo(antes);
      if (!toque) continue;
      if (toque.id === toqueTratado.current) return; // outro toque já agiu sobre esta anotação
      toqueTratado.current = toque.id;
      const acao = passagemNaBorda(toque, toque.caminho, toque.rolou);
      if (acao && !pode.current()) return;
      if (acao === 'avancar') readium.current?.goForward();
      else if (acao === 'voltar') {
        voltouSubindo.current = true;
        readium.current?.goBackward();
      }
      return;
    }
  }

  return Gesture.Manual()
    .enabled(rolagem && habilitado)
    .runOnJS(true)
    .onTouchesDown((e) => {
      if (e.numberOfTouches !== 1) return; // dois dedos é pinça
      toquesAnotados().then(esperarPuxao);
    });
}
