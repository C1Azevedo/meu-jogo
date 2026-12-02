import { describe, it, expect } from 'vitest';
import { cronograma, fimDoCronograma } from '../src/model/cronograma';
import { mesesEntre, somarMeses, rotuloMes, mesAtual, mesValido } from '../src/model/meses';
import { reais, pct, num } from '../src/model/formato';

describe('cronograma', () => {
  it('dez/2026 até abr/2027: 5 parcelas iguais', () => {
    const c = cronograma(0.5, 1000, '2026-12');
    expect(c.map((p) => p.mes)).toEqual(['2026-12', '2027-01', '2027-02', '2027-03', '2027-04']);
    expect(c.every((p) => p.sacas === 100)).toBe(true);
    expect(c[4].sacasAcumuladas).toBe(500);
    expect(c[4].pctAcumulado).toBeCloseTo(0.5, 12);
    expect(c[0].pctAcumulado).toBeCloseTo(0.1, 12);
  });
  it('divisão não exata: primeiras parcelas recebem 1 saca a mais', () => {
    const c = cronograma(0.5, 1003, '2026-12'); // 501,5 → 502 sacas
    expect(c.map((p) => p.sacas)).toEqual([101, 101, 100, 100, 100]);
    expect(c[4].sacasAcumuladas).toBe(502);
  });
  it('a partir de maio vai até abril do ano seguinte', () => {
    expect(fimDoCronograma('2026-05')).toBe('2027-04');
    expect(fimDoCronograma('2027-04')).toBe('2027-04');
    expect(cronograma(0.3, 100, '2027-04').length).toBe(1);
    expect(fimDoCronograma('2026-12', 6)).toBe('2027-05');
  });
  it('fração zero', () => {
    expect(cronograma(0, 1000, '2026-12').every((p) => p.sacas === 0)).toBe(true);
  });
});

describe('meses', () => {
  it('aritmética', () => {
    expect(somarMeses('2026-12', 1)).toBe('2027-01');
    expect(somarMeses('2027-01', -1)).toBe('2026-12');
    expect(mesesEntre('2026-12', '2027-07')).toBe(7);
    expect(mesesEntre('2026-10', '2027-07')).toBe(9);
    expect(rotuloMes('2027-07')).toBe('jul/2027');
    expect(mesAtual(new Date(2026, 11, 2))).toBe('2026-12');
    expect(mesValido('2026-13')).toBe(false);
    expect(mesValido('2026-1')).toBe(false);
  });
});

describe('formato pt-BR', () => {
  it('moeda, percentual e número', () => {
    expect(reais(1590.83)).toBe('R$ 1.590,83');
    expect(pct(0.23)).toBe('23,0%');
    expect(pct(0.5, 0)).toBe('50%');
    expect(num(1234.5, 1)).toBe('1.234,5');
    expect(reais(NaN)).toBe('—');
  });
});
