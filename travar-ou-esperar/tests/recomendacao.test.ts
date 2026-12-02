import { describe, it, expect } from 'vitest';
import {
  recomendacao,
  camadaOportunidade,
  camadaLimite,
  probAbaixoComTrava,
  MENSAGEM_ALERTA_OFERTA,
} from '../src/model/recomendacao';
import { distribuicaoColheita } from '../src/model/lognormal';

describe('Seção 3.5 — casos obrigatórios', () => {
  it('caso base: trava 50%', () => {
    const r = recomendacao({ P: 1590.83, F: 1575, C: 1237, h: 9, sigma: 0.0952, pct: 0.53 });
    expect(r.tipo).toBe('ok');
    expect(r.fracao).toBeCloseTo(0.5, 10);
    expect(r.h_sf!).toBeCloseTo(0.3448, 3);
    expect(Math.abs(r.h_sf! - 0.3448)).toBeLessThan(1e-3);
    expect(r.h_op).toBe(0.5);
    expect(Math.abs(r.h_max - 0.7475)).toBeLessThan(1e-4);
    expect(Math.abs(r.probAbaixoCusto - 0.2302)).toBeLessThan(1e-3);
    expect(r.camadaDecisiva).toBe('oportunidade');
  });

  it('oferta abaixo do custo: alerta', () => {
    const r = recomendacao({ P: 1590.83, F: 1300, C: 1400, h: 9, sigma: 0.0952, pct: 0.53 });
    expect(r.tipo).toBe('alerta');
    expect(r.fracao).toBeNull();
    expect(r.h_sf).toBeNull();
    expect(r.mensagem).toBe(MENSAGEM_ALERTA_OFERTA);
    expect(Math.abs(r.probAbaixoCusto - 0.3803)).toBeLessThan(1e-3);
  });
});

describe('casos de borda', () => {
  it('h = 0: sem incerteza, Qα = P', () => {
    const r = recomendacao({ P: 1590.83, F: 1575, C: 1237, h: 0, sigma: 0.0952, pct: 0.3 });
    expect(r.Qalpha).toBeCloseTo(1590.83, 8);
    expect(r.h_sf).toBe(0);
    expect(r.probAbaixoCusto).toBe(0);
    expect(r.fracao).toBe(0);
    expect(r.faixa.p10).toBeCloseTo(1590.83, 8);
    expect(r.faixa.p90).toBeCloseTo(1590.83, 8);
  });

  it('h = 0 com preço atual abaixo do custo e oferta acima', () => {
    const r = recomendacao({ P: 1100, F: 1300, C: 1237, h: 0, sigma: 0.0952, pct: 0.3 });
    expect(r.probAbaixoCusto).toBe(1);
    // Qα = 1100 → h_sf = (1237 − 1100)/(1300 − 1100)
    expect(r.h_sf).toBeCloseTo(137 / 200, 10);
    expect(r.fracao).toBeCloseTo(Math.min(r.h_max, 137 / 200), 10);
  });

  it('σ muito baixo: distribuição concentrada no preço atual', () => {
    const r = recomendacao({ P: 1590.83, F: 1575, C: 1237, h: 9, sigma: 1e-6, pct: 0.3 });
    expect(r.Qalpha).toBeCloseTo(1590.83, 1);
    expect(r.h_sf).toBe(0);
    expect(r.probAbaixoCusto).toBeLessThan(1e-12);
    expect(r.fracao).toBe(0);
  });

  it('C menor que Qα: proteção do custo é zero e manda a oportunidade', () => {
    const r = recomendacao({ P: 1590.83, F: 1575, C: 900, h: 9, sigma: 0.0952, pct: 0.85 });
    expect(r.Qalpha).toBeGreaterThan(900);
    expect(r.h_sf).toBe(0);
    expect(r.h_op).toBe(1);
    expect(r.fracao).toBeCloseTo(r.h_max, 12);
    expect(r.camadaDecisiva).toBe('limite');
  });

  it('C menor que Qα mesmo com F ≤ C: sem alerta, h_sf = 0 (ordem da regra)', () => {
    const r = recomendacao({ P: 1590.83, F: 850, C: 900, h: 9, sigma: 0.0952, pct: 0.2 });
    expect(r.tipo).toBe('ok');
    expect(r.h_sf).toBe(0);
    expect(r.fracao).toBe(0);
  });

  it('pct exatamente 0,5 e 0,8', () => {
    expect(camadaOportunidade(0.4999999)).toBe(0);
    expect(camadaOportunidade(0.5)).toBe(0.5);
    expect(camadaOportunidade(0.7999999)).toBe(0.5);
    expect(camadaOportunidade(0.8)).toBe(1);
    expect(camadaOportunidade(1)).toBe(1);
    const base = { P: 1590.83, F: 1575, C: 1237, h: 9, sigma: 0.0952 };
    expect(recomendacao({ ...base, pct: 0.5 }).fracao).toBeCloseTo(0.5, 12);
    expect(recomendacao({ ...base, pct: 0.8 }).fracao).toBeCloseTo(0.74752, 4);
  });

  it('pct baixo: manda a proteção do custo', () => {
    const r = recomendacao({ P: 1590.83, F: 1575, C: 1237, h: 9, sigma: 0.0952, pct: 0.2 });
    expect(r.fracao).toBeCloseTo(r.h_sf!, 12);
    expect(r.camadaDecisiva).toBe('protecao');
  });

  it('α e cv personalizados', () => {
    expect(camadaLimite(0)).toBe(1);
    expect(camadaLimite(0.197)).toBeCloseTo(1 - 1.2815515655446004 * 0.197, 12);
    const r = recomendacao({
      P: 1590.83, F: 1575, C: 1237, h: 9, sigma: 0.0952, pct: 0.2, alpha: 0.05, cv: 0.3,
    });
    expect(r.alpha).toBe(0.05);
    expect(r.h_max).toBeCloseTo(1 - 1.2815515655446004 * 0.3, 12);
    // α menor exige mais proteção
    const r10 = recomendacao({ P: 1590.83, F: 1575, C: 1237, h: 9, sigma: 0.0952, pct: 0.2 });
    expect(r.h_sf!).toBeGreaterThan(r10.h_sf!);
  });

  it('travar a fração reduz a probabilidade de ficar abaixo do custo', () => {
    const r = recomendacao({ P: 1590.83, F: 1575, C: 1237, h: 9, sigma: 0.0952, pct: 0.53 });
    expect(r.probAbaixoCustoComTrava!).toBeLessThan(r.probAbaixoCusto);
    // com 50% a 1575: S < 2·1237 − 1575 = 899
    const d = distribuicaoColheita(1590.83, 0.0952, 9);
    expect(r.probAbaixoCustoComTrava!).toBeCloseTo(d.probAbaixo(899), 12);
  });

  it('com h_sf travado, P(abaixo do custo) = α', () => {
    const r = recomendacao({ P: 1590.83, F: 1575, C: 1237, h: 9, sigma: 0.0952, pct: 0.2 });
    expect(r.probAbaixoCustoComTrava!).toBeCloseTo(0.1, 10);
  });
});

describe('probAbaixoComTrava', () => {
  const pa = (x: number) => (x > 1000 ? 1 : 0);
  it('extremos', () => {
    expect(probAbaixoComTrava(pa, 0, 1500, 1200)).toBe(1);
    expect(probAbaixoComTrava(pa, 1, 1500, 1200)).toBe(0);
    expect(probAbaixoComTrava(pa, 1, 1100, 1200)).toBe(1);
    expect(probAbaixoComTrava(pa, 0.9, 1500, 1200)).toBe(0);
  });
});
