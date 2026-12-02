import { describe, it, expect } from 'vitest';
import { distribuicaoColheita } from '../src/model/lognormal';

describe('distribuicaoColheita', () => {
  const d = distribuicaoColheita(1590.83, 0.0952, 9);
  it('parâmetros m e s', () => {
    expect(d.m).toBeCloseTo(Math.log(1590.83) - 0.5 * 0.0952 ** 2 * 9, 14);
    expect(d.s).toBeCloseTo(0.0952 * 3, 14);
  });
  it('sem tendência: média = P', () => {
    // E[S] = exp(m + s²/2) = P
    expect(Math.exp(d.m + d.s ** 2 / 2)).toBeCloseTo(1590.83, 8);
  });
  it('quantil e probAbaixo são inversas', () => {
    for (const a of [0.01, 0.1, 0.5, 0.9, 0.99]) {
      expect(d.probAbaixo(d.quantil(a))).toBeCloseTo(a, 10);
    }
  });
  it('densidade integra a ~1', () => {
    let soma = 0;
    const dx = 1;
    for (let x = 1; x < 6000; x += dx) soma += d.densidade(x) * dx;
    expect(soma).toBeCloseTo(1, 4);
  });
  it('probAbaixo de valores não positivos é zero', () => {
    expect(d.probAbaixo(0)).toBe(0);
    expect(d.probAbaixo(-5)).toBe(0);
  });
});
