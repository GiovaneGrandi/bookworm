import { useFocusEffect, usePathname, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { BackHandler } from 'react-native';
import { useTransicaoDaMesa } from './BwTransicaoDaMesa';

/**
 * Devolve a folha à mesa (RN-DV.1, RN-DV.2). Toda tela volta para a mesa, não para a tela
 * anterior, e o gesto de voltar do sistema faz o mesmo que o item Mesa da barra. A folha encolhe
 * até o objeto que abre esta tela, que a mesa registra pela mesma rota.
 *
 * @param cor o papel desta tela, para a folha que encolhe ter a cor dela.
 * @param sair uma saída própria no lugar da folha que encolhe (v2: a estante sai girando); ela
 *   chama `fim` quando terminar, e só então a mesa volta.
 * @param antes o que precisa acontecer antes de sair (o leitor: o cartão ao fim da sessão,
 *   RN-03.33); ele chama `seguir` quando a saída pode continuar.
 */
export function usePousarNaMesa(
  cor: string,
  sair?: (fim: () => void) => void,
  antes?: (seguir: () => void) => void
): () => void {
  const router = useRouter();
  const caminho = usePathname();
  const { pousar: pousarComArte } = useTransicaoDaMesa();

  const pousar = useCallback(() => {
    const voltar = () => {
      if (router.canDismiss()) router.dismissAll();
      else router.replace('/');
    };
    const ir = () => {
      if (sair) sair(voltar);
      else pousarComArte(caminho, cor, voltar);
    };
    if (antes) antes(ir);
    else ir();
  }, [router, caminho, cor, sair, antes, pousarComArte]);

  useFocusEffect(
    useCallback(() => {
      const assinatura = BackHandler.addEventListener('hardwareBackPress', () => {
        pousar();
        return true;
      });
      return () => assinatura.remove();
    }, [pousar])
  );

  return pousar;
}
