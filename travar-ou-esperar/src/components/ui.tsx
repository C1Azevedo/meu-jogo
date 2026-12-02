import type { ReactNode } from 'react';

export function Campo({
  id, rotulo, ajuda, erro, children,
}: { id: string; rotulo: ReactNode; ajuda?: ReactNode; erro?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-base font-semibold text-stone-900">{rotulo}</label>
      {children}
      {ajuda && !erro && <p id={`${id}-ajuda`} className="text-sm text-stone-600">{ajuda}</p>}
      {erro && (
        <p id={`${id}-erro`} className="text-sm font-medium text-custo" role="alert">{erro}</p>
      )}
    </div>
  );
}

export function classeInput(erro?: string) {
  return (
    'w-full rounded-xl border-2 bg-white px-4 py-3 text-lg text-stone-900 placeholder:text-stone-500 ' +
    (erro ? 'border-custo' : 'border-stone-300 focus:border-cafe-700')
  );
}

export function Botao({
  children, onClick, tipo = 'primario', type = 'button', className = '', ...rest
}: {
  children: ReactNode; onClick?: () => void; tipo?: 'primario' | 'secundario';
  type?: 'button' | 'submit'; className?: string; 'aria-label'?: string;
}) {
  const cls =
    tipo === 'primario'
      ? 'bg-cafe-800 text-white hover:bg-cafe-900 active:bg-cafe-950'
      : 'bg-white text-cafe-800 border-2 border-cafe-800 hover:bg-cafe-100';
  return (
    <button
      type={type}
      onClick={onClick}
      className={`min-h-12 rounded-xl px-5 py-3 text-lg font-semibold transition-colors ${cls} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Cartao({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <section className={`print-break rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5 ${className}`}>
      {children}
    </section>
  );
}
