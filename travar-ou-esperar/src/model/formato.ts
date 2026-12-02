/** Formatação numérica no padrão brasileiro. */

const brl = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 1590.83 -> "R$ 1.590,83" (com espaço comum, não o espaço rígido do Intl). */
export function reais(v: number, casas = 2): string {
  if (!Number.isFinite(v)) return '—';
  const f =
    casas === 2
      ? brl.format(v)
      : new Intl.NumberFormat('pt-BR', {
          style: 'currency',
          currency: 'BRL',
          minimumFractionDigits: casas,
          maximumFractionDigits: casas,
        }).format(v);
  return f.replace(/ /g, ' ');
}

/** 0.23 -> "23,0%" */
export function pct(v: number, casas = 1): string {
  if (!Number.isFinite(v)) return '—';
  return (
    new Intl.NumberFormat('pt-BR', {
      minimumFractionDigits: casas,
      maximumFractionDigits: casas,
    }).format(v * 100) + '%'
  );
}

/** 1234.5 -> "1.234,5" */
export function num(v: number, casas = 0): string {
  if (!Number.isFinite(v)) return '—';
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(v);
}
