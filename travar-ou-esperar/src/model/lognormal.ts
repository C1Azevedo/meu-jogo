/** Distribuição lognormal do preço na colheita (sem tendência). */
import { normCdf, normInv, normPdf } from './normal';

export interface DistColheita {
  m: number;
  s: number;
  /** Preço S tal que P(S ≤ preço) = alpha. */
  quantil: (alpha: number) => number;
  /** P(S < x). */
  probAbaixo: (x: number) => number;
  /** Densidade de S em x. */
  densidade: (x: number) => number;
}

/**
 * m = ln(P) − 0,5·σ²·h ;  s = σ·√h
 * @param P preço físico atual (R$/saca)
 * @param sigma volatilidade mensal
 * @param h meses até a venda
 */
export function distribuicaoColheita(P: number, sigma: number, h: number): DistColheita {
  const m = Math.log(P) - 0.5 * sigma * sigma * h;
  const s = sigma * Math.sqrt(Math.max(h, 0));
  const degenerada = !(s > 0);
  return {
    m,
    s,
    quantil(alpha: number) {
      if (degenerada) return Math.exp(m);
      return Math.exp(m + normInv(alpha) * s);
    },
    probAbaixo(x: number) {
      if (!(x > 0)) return 0;
      if (degenerada) return x > Math.exp(m) ? 1 : 0;
      return normCdf((Math.log(x) - m) / s);
    },
    densidade(x: number) {
      if (!(x > 0) || degenerada) return 0;
      return normPdf((Math.log(x) - m) / s) / (x * s);
    },
  };
}
