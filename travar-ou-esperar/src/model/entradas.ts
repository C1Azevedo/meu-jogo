/** Validação das entradas do formulário e montagem dos parâmetros do modelo. */
import { lerNumeroBR, precoReal, percentilPrecoReal, retornosLog, volEWMA, volLongoPrazo, type PontoSerie, type PontoReal } from './serie';
import { mesesEntre, mesValido, somarMeses } from './meses';

export interface Entradas {
  producao: string;
  tipoCusto: 'coe' | 'total';
  custoCoe: string;
  custoTotal: string;
  oferta: string;
  mesVenda: string;
  /** Vazio = usar o último mês da série. */
  precoAtual: string;
  /** Em %. */
  alpha: string;
  /** Em %. */
  cv: string;
  volFonte: 'ewma' | 'longo' | 'manual';
  /** Em % ao mês. */
  volManual: string;
  pctFonte: 'serie' | 'manual';
  /** Em %. */
  pctManual: string;
  /** Mês (1–12) de início da colheita. */
  mesColheita: string;
}

export const CUSTO_COE_REF = 1041;
export const CUSTO_TOTAL_REF = 1237;

export function entradasPadrao(hoje: string): Entradas {
  const ano = Number(hoje.slice(0, 4));
  return {
    producao: '',
    tipoCusto: 'total',
    custoCoe: '1.041,00',
    custoTotal: '1.237,00',
    oferta: '',
    mesVenda: `${ano + 1}-07`,
    precoAtual: '',
    alpha: '10',
    cv: '19,7',
    volFonte: 'ewma',
    volManual: '',
    pctFonte: 'serie',
    pctManual: '',
    mesColheita: '5',
  };
}

export interface EstatisticasSerie {
  ultimoMes: string;
  precoUltimo: number;
  volEwma: number;
  volLongo: number;
  pct: number;
  /** Últimos 60 meses, com preço real. */
  reais60: PontoReal[];
}

export function estatisticas(serie: PontoSerie[]): EstatisticasSerie | null {
  if (serie.length < 14) return null;
  const reais = precoReal(serie);
  const ult = serie[serie.length - 1];
  return {
    ultimoMes: ult.mes,
    precoUltimo: ult.preco,
    volEwma: volEWMA(retornosLog(serie).map((x) => x.r)),
    volLongo: volLongoPrazo(serie),
    pct: percentilPrecoReal(serie),
    reais60: reais.slice(-60),
  };
}

export interface Parametros {
  producao: number;
  C: number;
  F: number;
  P: number;
  h: number;
  sigma: number;
  pct: number;
  alpha: number;
  cv: number;
  mesVenda: string;
  mesColheita: number;
  fontePreco: 'serie' | 'usuario';
}

export type Erros = Partial<Record<keyof Entradas, string>>;

function positivo(txt: string, nome: string, erros: Erros, campo: keyof Entradas): number {
  const v = lerNumeroBR(txt);
  if (txt.trim() === '') erros[campo] = `Informe ${nome}.`;
  else if (!Number.isFinite(v)) erros[campo] = `${cap(nome)} deve ser um número (ex.: 1.575,00).`;
  else if (v <= 0) erros[campo] = `${cap(nome)} deve ser maior que zero.`;
  return v;
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function percentual(txt: string, nome: string, erros: Erros, campo: keyof Entradas, max = 100, permiteZero = false): number {
  const v = lerNumeroBR(txt);
  if (txt.trim() === '') erros[campo] = `Informe ${nome}.`;
  else if (!Number.isFinite(v)) erros[campo] = `${cap(nome)} deve ser um número.`;
  else if (v < 0 || (!permiteZero && v === 0) || v > max)
    erros[campo] = `${cap(nome)} deve ficar entre ${permiteZero ? 0 : 'mais de 0'} e ${max}%.`;
  return v / 100;
}

/** Converte "1/2027" ou "2027-01" em "2027-01". */
export function normalizarMes(txt: string): string {
  const t = txt.trim();
  const m = /^(\d{1,2})\/(\d{4})$/.exec(t);
  if (m) return `${m[2]}-${m[1].padStart(2, '0')}`;
  return t;
}

export function validar(
  e: Entradas,
  stats: EstatisticasSerie | null,
  hoje: string,
): { erros: Erros; params: Parametros | null } {
  const erros: Erros = {};
  const producao = positivo(e.producao, 'a produção esperada', erros, 'producao');
  const C =
    e.tipoCusto === 'coe'
      ? positivo(e.custoCoe, 'o custo operacional efetivo', erros, 'custoCoe')
      : positivo(e.custoTotal, 'o custo total', erros, 'custoTotal');
  const F = positivo(e.oferta, 'a oferta de travamento', erros, 'oferta');

  const mesVenda = normalizarMes(e.mesVenda);
  if (!mesValido(mesVenda)) erros.mesVenda = 'Informe o mês de venda (mês e ano).';
  else if (mesesEntre(hoje, mesVenda) <= 0) erros.mesVenda = 'O mês de venda precisa estar no futuro.';
  else if (mesesEntre(hoje, mesVenda) > 36) erros.mesVenda = 'Use um mês de venda em até 3 anos.';

  let P: number;
  let fontePreco: Parametros['fontePreco'] = 'usuario';
  if (e.precoAtual.trim() === '') {
    if (stats) {
      P = stats.precoUltimo;
      fontePreco = 'serie';
    } else {
      P = NaN;
      erros.precoAtual = 'Sem série de preços carregada: informe o preço físico atual.';
    }
  } else {
    P = positivo(e.precoAtual, 'o preço físico atual', erros, 'precoAtual');
  }

  const alpha = percentual(e.alpha, 'a tolerância α', erros, 'alpha', 50);
  const cv = percentual(e.cv, 'o CV da produção', erros, 'cv', 78, true);

  let sigma = NaN;
  if (e.volFonte === 'manual') {
    sigma = percentual(e.volManual, 'a volatilidade mensal', erros, 'volManual', 100);
  } else if (!stats) {
    erros.volFonte = 'Sem série de preços: escolha "informar" e digite a volatilidade.';
  } else {
    sigma = e.volFonte === 'ewma' ? stats.volEwma : stats.volLongo;
  }

  let pct = NaN;
  if (e.pctFonte === 'manual') {
    pct = percentual(e.pctManual, 'o percentil do preço', erros, 'pctManual', 100, true);
  } else if (!stats) {
    erros.pctFonte = 'Sem série de preços: escolha "informar" e digite o percentil.';
  } else if (fontePreco === 'usuario' && Number.isFinite(P)) {
    // Preço digitado: compara com os preços reais dos últimos 60 meses.
    const abaixo = stats.reais60.filter((p) => p.precoReal < P).length;
    pct = abaixo / stats.reais60.length;
  } else {
    pct = stats.pct;
  }

  const mesColheita = Number(e.mesColheita);
  if (!(mesColheita >= 1 && mesColheita <= 12)) erros.mesColheita = 'Escolha o mês de início da colheita.';

  if (Object.keys(erros).length > 0) return { erros, params: null };
  return {
    erros,
    params: {
      producao, C, F, P, sigma, pct, alpha, cv, mesVenda, mesColheita, fontePreco,
      h: mesesEntre(hoje, mesVenda),
    },
  };
}

export { somarMeses };
