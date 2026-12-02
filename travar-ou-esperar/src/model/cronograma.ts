/** Cronograma de travamento em parcelas mensais iguais. */
import { mesParaIndice, indiceParaMes } from './meses';

export interface Parcela {
  mes: string;
  sacas: number;
  sacasAcumuladas: number;
  /** % da safra esperada travada até este mês (0 a 1). */
  pctAcumulado: number;
}

/**
 * Último mês do cronograma: o mês anterior ao próximo início de colheita
 * estritamente depois de `mesInicio`.
 * @param mesColheita mês (1–12) de início da colheita; padrão maio (5).
 */
export function fimDoCronograma(mesInicio: string, mesColheita = 5): string {
  let i = mesParaIndice(mesInicio) + 1;
  while ((i % 12) + 1 !== mesColheita) i++;
  return indiceParaMes(i - 1);
}

/**
 * Divide fracao × produção (arredondada para sacas inteiras) em parcelas
 * mensais iguais, do mês atual até o mês anterior ao início da colheita.
 * Quando a divisão não é exata, as primeiras parcelas recebem 1 saca a mais.
 */
export function cronograma(
  fracao: number,
  producao: number,
  mesInicio: string,
  mesColheita = 5,
): Parcela[] {
  const fim = fimDoCronograma(mesInicio, mesColheita);
  const n = mesParaIndice(fim) - mesParaIndice(mesInicio) + 1;
  const total = Math.round(Math.max(0, fracao) * Math.max(0, producao));
  const baseParc = Math.floor(total / n);
  const resto = total - baseParc * n;
  const out: Parcela[] = [];
  let acum = 0;
  for (let k = 0; k < n; k++) {
    const sacas = baseParc + (k < resto ? 1 : 0);
    acum += sacas;
    out.push({
      mes: indiceParaMes(mesParaIndice(mesInicio) + k),
      sacas,
      sacasAcumuladas: acum,
      pctAcumulado: producao > 0 ? acum / producao : 0,
    });
  }
  return out;
}
