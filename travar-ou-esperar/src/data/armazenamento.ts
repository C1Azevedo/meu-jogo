/** Persistência no localStorage, sempre protegida por try/catch. */
import type { PontoSerie } from '../model/serie';

const CHAVE_EXTRAS = 'travar:meses-extras';
const CHAVE_IMPORTADA = 'travar:serie-importada';
const CHAVE_ENTRADAS = 'travar:entradas';

function ler<T>(chave: string): T | null {
  try {
    const txt = window.localStorage.getItem(chave);
    return txt ? (JSON.parse(txt) as T) : null;
  } catch {
    return null;
  }
}

function gravar(chave: string, valor: unknown): boolean {
  try {
    if (valor === null) window.localStorage.removeItem(chave);
    else window.localStorage.setItem(chave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}

function valido(p: unknown): p is PontoSerie {
  const q = p as PontoSerie;
  return (
    !!q && typeof q.mes === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(q.mes) &&
    typeof q.preco === 'number' && q.preco > 0 &&
    typeof q.ipca === 'number' && q.ipca > 0
  );
}

export function lerExtras(): PontoSerie[] {
  const v = ler<unknown[]>(CHAVE_EXTRAS);
  return Array.isArray(v) ? v.filter(valido) : [];
}
export const gravarExtras = (s: PontoSerie[]) => gravar(CHAVE_EXTRAS, s);

export function lerImportada(): PontoSerie[] | null {
  const v = ler<unknown[]>(CHAVE_IMPORTADA);
  return Array.isArray(v) ? v.filter(valido) : null;
}
export const gravarImportada = (s: PontoSerie[] | null) => gravar(CHAVE_IMPORTADA, s);

export const lerEntradas = <T,>() => ler<T>(CHAVE_ENTRADAS);
export const gravarEntradas = (e: unknown) => gravar(CHAVE_ENTRADAS, e);
