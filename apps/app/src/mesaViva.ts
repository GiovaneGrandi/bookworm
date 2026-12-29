import { useSyncExternalStore } from 'react';

// O que a mesa lembra enquanto o app está aberto: qual livro em leitura está na mesa e se a
// luminária está acesa. Fica fora do componente porque, em meia tela (RN-DV.13), a mesa é
// desenhada ao lado da folha e precisa ser a mesma de antes.

type MesaViva = {
  /** O livro aberto na mesa; null é o lido mais recentemente. */
  escolhido: string | null;
  acesa: boolean;
};

let estado: MesaViva = { escolhido: null, acesa: true };
const ouvintes = new Set<() => void>();

function ouvir(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  return () => {
    ouvintes.delete(ouvinte);
  };
}

export function mudarMesaViva(mudanca: Partial<MesaViva>): void {
  estado = { ...estado, ...mudanca };
  for (const avisar of ouvintes) avisar();
}

export function alternarLuz(): void {
  mudarMesaViva({ acesa: !estado.acesa });
}

export function useMesaViva(): MesaViva {
  return useSyncExternalStore(ouvir, () => estado);
}
