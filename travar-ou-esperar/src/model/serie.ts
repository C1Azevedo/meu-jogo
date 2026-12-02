/** Série mensal de preços CEPEA e IPCA, e as funções auxiliares do modelo. */
import { mesValido, mesParaIndice } from './meses';

export interface PontoSerie {
  /** "AAAA-MM" */
  mes: string;
  /** Média mensal do Indicador CEPEA/ESALQ do arábica, R$/saca de 60 kg (nominal). */
  preco: number;
  /** Número-índice do IPCA. */
  ipca: number;
}

export interface PontoReal extends PontoSerie {
  /** Preço deflacionado para reais do último mês da série. */
  precoReal: number;
}

/** Lê um número aceitando "1590.83", "1590,83" e "1.590,83". */
export function lerNumero(txt: string): number {
  let t = txt.trim().replace(/^"|"$/g, '').replace(/\s/g, '');
  if (t === '') return NaN;
  if (t.includes(',')) {
    t = t.replace(/\./g, '').replace(',', '.');
  }
  return Number(t);
}

export interface ResultadoCsv {
  serie: PontoSerie[];
  erros: string[];
}

/**
 * Lê CSV com cabeçalho `mes,preco_cepea_rs_saca,ipca_indice`.
 * Aceita separador vírgula ou ponto e vírgula.
 */
export function parseCsv(texto: string): ResultadoCsv {
  const erros: string[] = [];
  const linhas = texto.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  if (linhas.length === 0) return { serie: [], erros: ['Arquivo vazio.'] };
  const sep = linhas[0].includes(';') ? ';' : ',';
  const cab = linhas[0].split(sep).map((c) => c.trim().replace(/^"|"$/g, '').toLowerCase());
  const iMes = cab.indexOf('mes');
  const iPreco = cab.indexOf('preco_cepea_rs_saca');
  const iIpca = cab.indexOf('ipca_indice');
  if (iMes < 0 || iPreco < 0 || iIpca < 0) {
    return {
      serie: [],
      erros: ['Cabeçalho deve ter as colunas mes, preco_cepea_rs_saca e ipca_indice.'],
    };
  }
  const serie: PontoSerie[] = [];
  for (let k = 1; k < linhas.length; k++) {
    const cols = linhas[k].split(sep);
    const mes = (cols[iMes] ?? '').trim().replace(/^"|"$/g, '');
    const preco = lerNumero(cols[iPreco] ?? '');
    const ipca = lerNumero(cols[iIpca] ?? '');
    if (!mesValido(mes)) {
      erros.push(`Linha ${k + 1}: mês "${mes}" inválido (use AAAA-MM).`);
      continue;
    }
    if (!(preco > 0) || !(ipca > 0)) {
      erros.push(`Linha ${k + 1}: preço e IPCA devem ser números positivos.`);
      continue;
    }
    serie.push({ mes, preco, ipca });
  }
  return { serie: ordenarSemDuplicatas(serie), erros };
}

/** Ordena por mês; em duplicatas, fica o último informado. */
export function ordenarSemDuplicatas(serie: PontoSerie[]): PontoSerie[] {
  const mapa = new Map<string, PontoSerie>();
  for (const p of serie) mapa.set(p.mes, p);
  return [...mapa.values()].sort((a, b) => mesParaIndice(a.mes) - mesParaIndice(b.mes));
}

/** Junta a série base com meses extras (os extras prevalecem). */
export function juntarSeries(base: PontoSerie[], extras: PontoSerie[]): PontoSerie[] {
  return ordenarSemDuplicatas([...base, ...extras]);
}

/** Preço deflacionado para reais do último mês: P_t × IPCA_último / IPCA_t. */
export function precoReal(serie: PontoSerie[]): PontoReal[] {
  if (serie.length === 0) return [];
  const ipcaUlt = serie[serie.length - 1].ipca;
  return serie.map((p) => ({ ...p, precoReal: (p.preco * ipcaUlt) / p.ipca }));
}

/** Retornos log mensais ln(P_t / P_{t-1}) com o preço nominal. */
export function retornosLog(serie: PontoSerie[]): { mes: string; r: number }[] {
  const out: { mes: string; r: number }[] = [];
  for (let i = 1; i < serie.length; i++) {
    out.push({ mes: serie[i].mes, r: Math.log(serie[i].preco / serie[i - 1].preco) });
  }
  return out;
}

/**
 * Volatilidade mensal por EWMA: v_t = λ·v_{t-1} + (1−λ)·r_t².
 * v é inicializada com a média de r² dos 12 primeiros meses; a recursão
 * percorre os retornos a partir do 13º. Retorna sqrt(v_último).
 */
export function volEWMA(retornos: number[], lambda = 0.94): number {
  if (retornos.length === 0) return NaN;
  const n0 = Math.min(12, retornos.length);
  let v = 0;
  for (let i = 0; i < n0; i++) v += retornos[i] ** 2;
  v /= n0;
  for (let i = n0; i < retornos.length; i++) {
    v = lambda * v + (1 - lambda) * retornos[i] ** 2;
  }
  return Math.sqrt(v);
}

/** Desvio-padrão amostral (n−1). */
export function desvioPadrao(xs: number[]): number {
  if (xs.length < 2) return NaN;
  const media = xs.reduce((a, b) => a + b, 0) / xs.length;
  const ss = xs.reduce((a, x) => a + (x - media) ** 2, 0);
  return Math.sqrt(ss / (xs.length - 1));
}

/** Volatilidade de longo prazo: desvio-padrão dos retornos desde `desde` (padrão jan/2000). */
export function volLongoPrazo(serie: PontoSerie[], desde = '2000-01'): number {
  const lim = mesParaIndice(desde);
  const rs = retornosLog(serie).filter((x) => mesParaIndice(x.mes) >= lim).map((x) => x.r);
  return desvioPadrao(rs);
}

/**
 * Fração dos últimos `janela` meses (incluindo o atual) em que o preço real
 * foi menor que o preço real atual. Resultado entre 0 e 1.
 */
export function percentilPrecoReal(serie: PontoSerie[], janela = 60): number {
  const reais = precoReal(serie);
  if (reais.length === 0) return NaN;
  const ult = reais.slice(-janela);
  const atual = reais[reais.length - 1].precoReal;
  const abaixo = ult.filter((p) => p.precoReal < atual).length;
  return abaixo / ult.length;
}

/**
 * Lê um número digitado no formato brasileiro: "1.000" = mil, "1.590,83",
 * "1590,83" e também "1590.83" (ponto como decimal quando não parece milhar).
 */
export function lerNumeroBR(txt: string): number {
  const t = txt.trim().replace(/\s/g, '').replace(/^R\$/i, '').replace(/%$/, '');
  if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) return Number(t.replace(/\./g, ''));
  return lerNumero(t);
}

/** Valor do quantil q (0..1) de um vetor, com interpolação linear. */
export function quantilAmostral(xs: number[], q: number): number {
  if (xs.length === 0) return NaN;
  const s = [...xs].sort((a, b) => a - b);
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
}
