import { describe, it, expect } from 'vitest';
import { normCdf, normInv, normPdf } from '../src/model/normal';

describe('normCdf', () => {
  it('valores de referência', () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 15);
    expect(normCdf(1)).toBeCloseTo(0.8413447460685429, 12);
    expect(normCdf(-1.96)).toBeCloseTo(0.024997895148220435, 12);
    expect(normCdf(1.2815515655446004)).toBeCloseTo(0.9, 12);
    expect(normCdf(-3)).toBeCloseTo(0.0013498980316301, 13);
    expect(normCdf(8)).toBeCloseTo(1, 14);
    expect(normCdf(-8)).toBeCloseTo(6.22096057427178e-16, 20);
  });
  it('simetria e limites', () => {
    for (const x of [-5, -2.3, -0.7, 0.1, 1.5, 4]) {
      expect(normCdf(x) + normCdf(-x)).toBeCloseTo(1, 14);
    }
    expect(normCdf(Infinity)).toBe(1);
    expect(normCdf(-Infinity)).toBe(0);
    expect(normCdf(-40)).toBe(0);
  });
  it('densidade', () => {
    expect(normPdf(0)).toBeCloseTo(0.3989422804014327, 14);
  });
});

describe('normInv (Acklam + Halley)', () => {
  it('valores de referência', () => {
    expect(normInv(0.5)).toBeCloseTo(0, 14);
    expect(normInv(0.9)).toBeCloseTo(1.2815515655446004, 12);
    expect(normInv(0.1)).toBeCloseTo(-1.2815515655446004, 12);
    expect(normInv(0.975)).toBeCloseTo(1.959963984540054, 12);
    expect(normInv(0.001)).toBeCloseTo(-3.090232306167813, 10);
  });
  it('é a inversa de normCdf em toda a faixa', () => {
    for (const p of [1e-10, 1e-5, 0.01, 0.02425, 0.1, 0.3, 0.5, 0.77, 0.97575, 0.999, 1 - 1e-9]) {
      expect(normCdf(normInv(p))).toBeCloseTo(p, 12);
    }
  });
  it('bordas', () => {
    expect(normInv(0)).toBe(-Infinity);
    expect(normInv(1)).toBe(Infinity);
    expect(normInv(-0.1)).toBeNaN();
    expect(normInv(1.1)).toBeNaN();
  });
});
