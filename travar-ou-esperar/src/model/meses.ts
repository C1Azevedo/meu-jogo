/** Utilidades para meses no formato "AAAA-MM". */

export const NOMES_MESES = [
  'jan', 'fev', 'mar', 'abr', 'mai', 'jun',
  'jul', 'ago', 'set', 'out', 'nov', 'dez',
];

export const NOMES_MESES_LONGOS = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

const RE_MES = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function mesValido(mes: string): boolean {
  return RE_MES.test(mes);
}

/** Converte "AAAA-MM" em um índice absoluto (ano*12 + mês-1). */
export function mesParaIndice(mes: string): number {
  const m = RE_MES.exec(mes);
  if (!m) throw new Error(`Mês inválido: ${mes}`);
  return Number(m[1]) * 12 + Number(m[2]) - 1;
}

export function indiceParaMes(i: number): string {
  const ano = Math.floor(i / 12);
  const mes = (i % 12) + 1;
  return `${ano}-${String(mes).padStart(2, '0')}`;
}

export function somarMeses(mes: string, n: number): string {
  return indiceParaMes(mesParaIndice(mes) + n);
}

/** Número de meses de `de` até `ate` (positivo se `ate` for depois). */
export function mesesEntre(de: string, ate: string): number {
  return mesParaIndice(ate) - mesParaIndice(de);
}

export function mesAtual(data: Date = new Date()): string {
  return indiceParaMes(data.getFullYear() * 12 + data.getMonth());
}

/** "2027-07" -> "jul/2027" */
export function rotuloMes(mes: string): string {
  const i = mesParaIndice(mes);
  return `${NOMES_MESES[i % 12]}/${Math.floor(i / 12)}`;
}

/** "2027-07" -> "julho de 2027" */
export function rotuloMesLongo(mes: string): string {
  const i = mesParaIndice(mes);
  return `${NOMES_MESES_LONGOS[i % 12]} de ${Math.floor(i / 12)}`;
}
