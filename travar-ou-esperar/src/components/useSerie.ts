import { useCallback, useMemo, useState } from 'react';
import { SERIE_EMBUTIDA } from '../data';
import { gravarExtras, gravarImportada, lerExtras, lerImportada } from '../data/armazenamento';
import { juntarSeries, type PontoSerie } from '../model/serie';
import { estatisticas } from '../model/entradas';

/** Série em uso = (série importada ou embutida) + meses acrescentados pelo usuário. */
export function useSerie() {
  const [importada, setImportada] = useState<PontoSerie[] | null>(() => lerImportada());
  const [extras, setExtras] = useState<PontoSerie[]>(() => lerExtras());

  const base = importada ?? SERIE_EMBUTIDA;
  const serie = useMemo(() => juntarSeries(base, extras), [base, extras]);
  const stats = useMemo(() => estatisticas(serie), [serie]);

  const adicionarMes = useCallback((p: PontoSerie) => {
    setExtras((atual) => {
      const novo = juntarSeries(atual, [p]);
      gravarExtras(novo);
      return novo;
    });
  }, []);

  const removerMes = useCallback((mes: string) => {
    setExtras((atual) => {
      const novo = atual.filter((p) => p.mes !== mes);
      gravarExtras(novo);
      return novo;
    });
  }, []);

  const importar = useCallback((s: PontoSerie[]) => {
    gravarImportada(s);
    gravarExtras([]);
    setImportada(s);
    setExtras([]);
  }, []);

  const restaurar = useCallback(() => {
    gravarImportada(null);
    gravarExtras([]);
    setImportada(null);
    setExtras([]);
  }, []);

  return {
    serie,
    stats,
    extras,
    origem: importada ? ('importada' as const) : SERIE_EMBUTIDA.length ? ('embutida' as const) : ('vazia' as const),
    temEmbutida: SERIE_EMBUTIDA.length > 0,
    adicionarMes,
    removerMes,
    importar,
    restaurar,
  };
}

export type SerieApi = ReturnType<typeof useSerie>;
