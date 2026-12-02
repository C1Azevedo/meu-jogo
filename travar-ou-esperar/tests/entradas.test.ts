import { describe, it, expect } from 'vitest';
import { entradasPadrao, validar, normalizarMes, estatisticas } from '../src/model/entradas';
import { somarMeses } from '../src/model/meses';

const hoje = '2026-10';

function base() {
  return {
    ...entradasPadrao(hoje),
    producao: '1.000',
    oferta: '1.575,00',
    precoAtual: '1.590,83',
    volFonte: 'manual' as const,
    volManual: '9,52',
    pctFonte: 'manual' as const,
    pctManual: '53',
  };
}

describe('validar', () => {
  it('caso da Seção 3.5 vira os parâmetros do modelo', () => {
    const { erros, params } = validar(base(), null, hoje);
    expect(erros).toEqual({});
    expect(params).toMatchObject({ P: 1590.83, F: 1575, C: 1237, h: 9, producao: 1000, alpha: 0.1 });
    expect(params!.sigma).toBeCloseTo(0.0952, 12);
    expect(params!.pct).toBeCloseTo(0.53, 12);
    expect(params!.cv).toBeCloseTo(0.197, 12);
  });
  it('mensagens em português para entradas ruins', () => {
    const { erros, params } = validar(
      { ...base(), producao: '', oferta: '-3', mesVenda: '2026-09', precoAtual: 'abc' },
      null,
      hoje,
    );
    expect(params).toBeNull();
    expect(erros.producao).toMatch(/Informe/);
    expect(erros.oferta).toMatch(/maior que zero/);
    expect(erros.mesVenda).toMatch(/futuro/);
    expect(erros.precoAtual).toMatch(/número/);
  });
  it('mês atual não conta como futuro', () => {
    expect(validar({ ...base(), mesVenda: hoje }, null, hoje).erros.mesVenda).toBeDefined();
  });
  it('sem série exige preço, σ e percentil', () => {
    const { erros } = validar({ ...base(), precoAtual: '', volFonte: 'ewma', pctFonte: 'serie' }, null, hoje);
    expect(erros.precoAtual).toBeDefined();
    expect(erros.volFonte).toBeDefined();
    expect(erros.pctFonte).toBeDefined();
  });
  it('com série usa último preço, EWMA e percentil', () => {
    const serie = Array.from({ length: 80 }, (_, i) => ({
      mes: somarMeses('2020-01', i),
      preco: 1000 * Math.exp(0.05 * Math.sin(i)),
      ipca: 100 + i,
    }));
    const st = estatisticas(serie)!;
    const { params } = validar(
      { ...base(), precoAtual: '', volFonte: 'ewma', pctFonte: 'serie' },
      st,
      hoje,
    );
    expect(params!.P).toBe(serie[79].preco);
    expect(params!.sigma).toBe(st.volEwma);
    expect(params!.pct).toBe(st.pct);
    expect(params!.fontePreco).toBe('serie');
  });
  it('custo COE', () => {
    const { params } = validar({ ...base(), tipoCusto: 'coe' }, null, hoje);
    expect(params!.C).toBe(1041);
  });
  it('normalizarMes', () => {
    expect(normalizarMes('7/2027')).toBe('2027-07');
    expect(normalizarMes('2027-07')).toBe('2027-07');
  });
});
