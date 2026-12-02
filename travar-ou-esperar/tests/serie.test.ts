import { describe, it, expect } from 'vitest';
import {
  parseCsv, precoReal, retornosLog, volEWMA, volLongoPrazo, percentilPrecoReal,
  juntarSeries, lerNumero, desvioPadrao, quantilAmostral, type PontoSerie,
} from '../src/model/serie';
import { somarMeses } from '../src/model/meses';

function serieSintetica(n: number, inicio = '1999-01', f = (i: number) => 1000 + i): PontoSerie[] {
  return Array.from({ length: n }, (_, i) => ({
    mes: somarMeses(inicio, i),
    preco: f(i),
    ipca: 100 * 1.005 ** i,
  }));
}

describe('parseCsv', () => {
  it('lê o formato padrão', () => {
    const { serie, erros } = parseCsv(
      'mes,preco_cepea_rs_saca,ipca_indice\n2026-08,1500.5,7000.1\n2026-09,1590.83,7010.2\n',
    );
    expect(erros).toEqual([]);
    expect(serie).toEqual([
      { mes: '2026-08', preco: 1500.5, ipca: 7000.1 },
      { mes: '2026-09', preco: 1590.83, ipca: 7010.2 },
    ]);
  });
  it('aceita ponto e vírgula e vírgula decimal, ordena e remove duplicatas', () => {
    const { serie } = parseCsv(
      'mes;preco_cepea_rs_saca;ipca_indice\r\n2026-09;"1.590,83";7010,2\r\n2026-08;1500;7000\r\n2026-09;1600;7010\r\n',
    );
    expect(serie.map((p) => p.mes)).toEqual(['2026-08', '2026-09']);
    expect(serie[1].preco).toBe(1600);
  });
  it('reporta erros', () => {
    const r1 = parseCsv('a,b,c\n1,2,3');
    expect(r1.erros.length).toBe(1);
    const r2 = parseCsv('mes,preco_cepea_rs_saca,ipca_indice\n2026-13,1,1\n2026-01,-5,1\n2026-02,10,20');
    expect(r2.erros.length).toBe(2);
    expect(r2.serie.length).toBe(1);
    expect(parseCsv('').erros.length).toBe(1);
  });
  it('lerNumero', () => {
    expect(lerNumero('1.590,83')).toBe(1590.83);
    expect(lerNumero('1590,83')).toBe(1590.83);
    expect(lerNumero('1590.83')).toBe(1590.83);
    expect(lerNumero('')).toBeNaN();
  });
});

describe('juntarSeries', () => {
  it('extras prevalecem e a ordem é cronológica', () => {
    const base = serieSintetica(3, '2026-07');
    const extras = [
      { mes: '2026-10', preco: 2000, ipca: 200 },
      { mes: '2026-09', preco: 1, ipca: 1 },
    ];
    const s = juntarSeries(base, extras);
    expect(s.map((p) => p.mes)).toEqual(['2026-07', '2026-08', '2026-09', '2026-10']);
    expect(s[2].preco).toBe(1);
  });
});

describe('precoReal', () => {
  it('deflaciona para reais do último mês', () => {
    const s: PontoSerie[] = [
      { mes: '2026-01', preco: 100, ipca: 50 },
      { mes: '2026-02', preco: 150, ipca: 100 },
    ];
    const r = precoReal(s);
    expect(r[0].precoReal).toBeCloseTo(200, 12);
    expect(r[1].precoReal).toBeCloseTo(150, 12);
    expect(precoReal([])).toEqual([]);
  });
});

describe('retornosLog', () => {
  it('usa preço nominal', () => {
    const r = retornosLog([
      { mes: '2026-01', preco: 100, ipca: 1 },
      { mes: '2026-02', preco: 110, ipca: 2 },
      { mes: '2026-03', preco: 99, ipca: 3 },
    ]);
    expect(r[0]).toEqual({ mes: '2026-02', r: Math.log(1.1) });
    expect(r[1].r).toBeCloseTo(Math.log(0.9), 14);
  });
});

describe('volEWMA', () => {
  it('retornos constantes: vol = |r|', () => {
    expect(volEWMA(Array(40).fill(0.05))).toBeCloseTo(0.05, 14);
  });
  it('inicializa com a média dos 12 primeiros r² e aplica a recursão', () => {
    const r = [...Array(12).fill(0.1), 0, 0.2];
    let v = 0.01;
    v = 0.94 * v + 0.06 * 0;
    v = 0.94 * v + 0.06 * 0.04;
    expect(volEWMA(r)).toBeCloseTo(Math.sqrt(v), 14);
  });
  it('lambda personalizado e série curta', () => {
    expect(volEWMA([0.1, -0.1])).toBeCloseTo(0.1, 14);
    expect(volEWMA([])).toBeNaN();
    const r = [...Array(12).fill(0.1), 0];
    expect(volEWMA(r, 0.5)).toBeCloseTo(Math.sqrt(0.005), 14);
  });
});

describe('volLongoPrazo', () => {
  it('desvio-padrão dos retornos desde 2000', () => {
    const s = serieSintetica(40, '1999-01', (i) => 1000 * Math.exp(0.01 * i + (i % 2 ? 0.05 : 0)));
    const rs = retornosLog(s).filter((x) => x.mes >= '2000-01').map((x) => x.r);
    expect(rs.length).toBe(28);
    expect(volLongoPrazo(s)).toBeCloseTo(desvioPadrao(rs), 14);
  });
});

describe('percentilPrecoReal', () => {
  it('preço real crescente: atual é o máximo → 59/60', () => {
    const s = serieSintetica(100, '2000-01', (i) => 1000 * 1.01 ** i);
    expect(percentilPrecoReal(s)).toBeCloseTo(59 / 60, 14);
  });
  it('preço real decrescente: atual é o mínimo → 0', () => {
    const s = serieSintetica(100, '2000-01', () => 1000);
    expect(percentilPrecoReal(s)).toBe(0);
  });
  it('janela maior que a série usa toda a série', () => {
    const s = serieSintetica(5, '2000-01', (i) => [5, 1, 3, 2, 4][i] * 1000 * 1.005 ** i);
    // preços reais: 5,1,3,2,4 (×1000·IPCA_ult/100) → 3 de 5 abaixo de 4
    expect(percentilPrecoReal(s)).toBeCloseTo(3 / 5, 14);
  });
});

describe('quantilAmostral', () => {
  it('interpola', () => {
    expect(quantilAmostral([1, 2, 3, 4, 5], 0.5)).toBe(3);
    expect(quantilAmostral([1, 2, 3, 4], 0.5)).toBe(2.5);
  });
});

import { lerNumeroBR } from '../src/model/serie';
describe('lerNumeroBR', () => {
  it('formato brasileiro de digitação', () => {
    expect(lerNumeroBR('1.000')).toBe(1000);
    expect(lerNumeroBR('12.500')).toBe(12500);
    expect(lerNumeroBR('1.590,83')).toBe(1590.83);
    expect(lerNumeroBR('R$ 1.575,00')).toBe(1575);
    expect(lerNumeroBR('19,7')).toBe(19.7);
    expect(lerNumeroBR('9.52')).toBe(9.52);
    expect(lerNumeroBR('10%')).toBe(10);
  });
});
