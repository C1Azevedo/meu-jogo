/** As três camadas do modelo e a recomendação final. */
import { distribuicaoColheita } from './lognormal';
import { normInv } from './normal';

export interface EntradaModelo {
  /** Preço físico atual (R$/saca). */
  P: number;
  /** Oferta de travamento (R$/saca). */
  F: number;
  /** Custo de referência (R$/saca). */
  C: number;
  /** Meses até a venda. */
  h: number;
  /** Volatilidade mensal. */
  sigma: number;
  /** Percentil do preço real atual nos últimos 60 meses (0 a 1). */
  pct: number;
  /** Tolerância ao risco de não cobrir o custo (padrão 0,10). */
  alpha?: number;
  /** Coeficiente de variação da produção (padrão 0,197). */
  cv?: number;
}

export const MENSAGEM_ALERTA_OFERTA =
  'A oferta de travamento não cobre o custo. Travar garante prejuízo; avalie reduzir custos, seguro ou opções de venda.';

export interface Resultado {
  tipo: 'ok' | 'alerta';
  /** Fração recomendada da safra a travar (null quando há alerta). */
  fracao: number | null;
  /** Camada 1 — proteção do custo (null quando há alerta). */
  h_sf: number | null;
  /** Camada 2 — oportunidade de preço. */
  h_op: number;
  /** Camada 3 — limite de quantidade. */
  h_max: number;
  /** Qual camada definiu a recomendação. */
  camadaDecisiva: 'protecao' | 'oportunidade' | 'limite' | null;
  /** Quantil α do preço na colheita. */
  Qalpha: number;
  /** P(S < C) sem nada travado. */
  probAbaixoCusto: number;
  /** P(receita média por saca < C) com a fração recomendada travada a F. */
  probAbaixoCustoComTrava: number | null;
  faixa: { p10: number; p50: number; p90: number };
  alpha: number;
  cv: number;
  mensagem?: string;
}

/** Camada 2: oportunidade de preço a partir do percentil. */
export function camadaOportunidade(pct: number): number {
  if (pct >= 0.8) return 1.0;
  if (pct >= 0.5) return 0.5;
  return 0;
}

/** Camada 3: h_max = 1 − Φ⁻¹(0,90)·cv. */
export function camadaLimite(cv: number): number {
  return 1 - normInv(0.9) * cv;
}

/**
 * Probabilidade de a receita média por saca ficar abaixo de C quando a fração
 * `f` é vendida a F e o restante ao preço S da colheita:
 * f·F + (1−f)·S < C  ⇔  S < (C − f·F)/(1 − f).
 */
export function probAbaixoComTrava(
  probAbaixo: (x: number) => number,
  f: number,
  F: number,
  C: number,
): number {
  if (f <= 0) return probAbaixo(C);
  if (f >= 1) return F < C ? 1 : 0;
  const limiar = (C - f * F) / (1 - f);
  if (limiar <= 0) return 0;
  return probAbaixo(limiar);
}

export function recomendacao(e: EntradaModelo): Resultado {
  const alpha = e.alpha ?? 0.1;
  const cv = e.cv ?? 0.197;
  const { P, F, C, h, sigma, pct } = e;
  const dist = distribuicaoColheita(P, sigma, h);

  const Qalpha = dist.quantil(alpha);
  const probAbaixoCusto = dist.probAbaixo(C);
  const faixa = { p10: dist.quantil(0.1), p50: dist.quantil(0.5), p90: dist.quantil(0.9) };
  const h_op = camadaOportunidade(pct);
  const h_max = camadaLimite(cv);

  // Camada 1 — proteção do custo
  let h_sf: number;
  if (Qalpha >= C) {
    h_sf = 0;
  } else if (F <= C) {
    return {
      tipo: 'alerta',
      fracao: null,
      h_sf: null,
      h_op,
      h_max,
      camadaDecisiva: null,
      Qalpha,
      probAbaixoCusto,
      probAbaixoCustoComTrava: null,
      faixa,
      alpha,
      cv,
      mensagem: MENSAGEM_ALERTA_OFERTA,
    };
  } else {
    h_sf = (C - Qalpha) / (F - Qalpha);
  }

  const base = Math.max(h_sf, h_op);
  const fracao = Math.max(0, Math.min(h_max, base));
  const camadaDecisiva: Resultado['camadaDecisiva'] =
    h_max < base ? 'limite' : h_sf >= h_op ? 'protecao' : 'oportunidade';

  return {
    tipo: 'ok',
    fracao,
    h_sf,
    h_op,
    h_max,
    camadaDecisiva,
    Qalpha,
    probAbaixoCusto,
    probAbaixoCustoComTrava: probAbaixoComTrava(dist.probAbaixo, fracao, F, C),
    faixa,
    alpha,
    cv,
    mensagem: F <= C ? MENSAGEM_ALERTA_OFERTA : undefined,
  };
}
