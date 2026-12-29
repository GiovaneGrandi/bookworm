import { type PreferenciasLeitura, temaEfetivo, temperaturaDoHorario } from '@bookworm/core';
import { useEffect, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import { salvarPreferencias, usePreferencias } from '../dados/leitura';

/** De quanto em quanto tempo a temperatura pelo horário (RN-02.16c) se atualiza. */
const HORARIO_A_CADA_MS = 5 * 60 * 1000;
/** As preferências são aplicadas na hora e gravadas um instante depois (RN-02.16e). */
const GRAVAR_EM_MS = 250;

const horaDeAgora = () => {
  const d = new Date();
  return d.getHours() + d.getMinutes() / 60;
};

/**
 * As preferências de leitura no leitor: as salvas, até a leitora mexer no painel; depois, as
 * dela, gravadas um instante após cada ajuste. Também o tema e a temperatura que valem agora.
 */
export function usePreferenciasDoLeitor() {
  const salvas = usePreferencias();
  const [p, setP] = useState<PreferenciasLeitura>(salvas);
  // As salvas chegam do banco um instante depois de o leitor montar. Até a leitora mexer, o
  // leitor acompanha o que está salvo; sem isso ficava com o padrão e, no primeiro ajuste,
  // gravava o padrão por cima do que ela tinha escolhido.
  const mexeu = useRef(false);
  useEffect(() => {
    if (!mexeu.current) setP(salvas);
  }, [salvas]);

  // O tema que vale agora: o escolhido, ou o do celular quando a leitora pediu para seguir.
  const temaAgora = temaEfetivo(p, useColorScheme() === 'dark');

  // RN-02.16c: com o horário ligado, a temperatura acompanha a hora; mexer no controle vale
  // até o fim desta sessão de leitura.
  const [temperaturaManual, setTemperaturaManual] = useState(false);
  const [hora, setHora] = useState(horaDeAgora);
  useEffect(() => {
    if (!p.temperaturaPeloHorario) return undefined;
    const relogio = setInterval(() => setHora(horaDeAgora()), HORARIO_A_CADA_MS);
    return () => clearInterval(relogio);
  }, [p.temperaturaPeloHorario]);
  const temperaturaAgora =
    p.temperaturaPeloHorario && !temperaturaManual ? temperaturaDoHorario(hora) : p.temperatura;

  const gravar = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (gravar.current) clearTimeout(gravar.current);
    },
    []
  );
  function mudarPreferencias(novas: PreferenciasLeitura) {
    mexeu.current = true;
    if (novas.temperaturaPeloHorario && !p.temperaturaPeloHorario) {
      setTemperaturaManual(false);
      setHora(horaDeAgora());
    } else if (novas.temperatura !== p.temperatura) {
      setTemperaturaManual(true);
    }
    setP(novas);
    if (gravar.current) clearTimeout(gravar.current);
    gravar.current = setTimeout(() => salvarPreferencias(novas), GRAVAR_EM_MS);
  }

  return { p, mudarPreferencias, temaAgora, temperaturaAgora };
}
