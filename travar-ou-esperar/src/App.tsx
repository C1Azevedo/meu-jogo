import { useEffect, useMemo, useState } from 'react';
import { useSerie } from './components/useSerie';
import { Formulario } from './components/Formulario';
import { Resultado } from './components/Resultado';
import { Dados } from './components/Dados';
import { ComoFunciona } from './components/ComoFunciona';
import { entradasPadrao, validar, type Entradas, type Erros, type Parametros } from './model/entradas';
import { recomendacao } from './model/recomendacao';
import { mesAtual } from './model/meses';
import { gravarEntradas, lerEntradas } from './data/armazenamento';

type Tela = 'entrada' | 'resultado' | 'dados' | 'como';

const HASH: Record<Tela, string> = {
  entrada: '#/',
  resultado: '#/resultado',
  dados: '#/dados',
  como: '#/como-funciona',
};

function telaDoHash(): Tela {
  const h = window.location.hash;
  return (Object.keys(HASH) as Tela[]).find((t) => HASH[t] === h) ?? 'entrada';
}

export default function App() {
  const hoje = mesAtual();
  const api = useSerie();
  const [tela, setTela] = useState<Tela>(telaDoHash);
  const [entradas, setEntradasState] = useState<Entradas>(() => {
    const padrao = entradasPadrao(hoje);
    const salvas = lerEntradas<Partial<Entradas>>();
    return salvas ? { ...padrao, ...salvas } : padrao;
  });
  const [erros, setErros] = useState<Erros>({});
  const [params, setParams] = useState<Parametros | null>(null);

  useEffect(() => {
    const ouvir = () => setTela(telaDoHash());
    window.addEventListener('hashchange', ouvir);
    return () => window.removeEventListener('hashchange', ouvir);
  }, []);

  useEffect(() => {
    if (tela === 'resultado' && !params) {
      const { params: p } = validar(entradas, api.stats, hoje);
      if (p) setParams(p);
      else ir('entrada');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tela]);

  function ir(t: Tela) {
    if (window.location.hash !== HASH[t]) window.location.hash = HASH[t];
    setTela(t);
    window.scrollTo(0, 0);
  }

  function setEntradas(e: Entradas) {
    // Apaga o erro dos campos que o usuário acabou de mudar.
    const mudou = (Object.keys(e) as (keyof Entradas)[]).filter((k) => e[k] !== entradas[k]);
    if (mudou.some((k) => erros[k])) {
      const novo = { ...erros };
      for (const k of mudou) delete novo[k];
      if (mudou.includes('volFonte')) delete novo.volManual;
      if (mudou.includes('pctFonte')) delete novo.pctManual;
      setErros(novo);
    }
    setEntradasState(e);
    gravarEntradas(e);
  }

  function calcular() {
    const { erros: er, params: p } = validar(entradas, api.stats, hoje);
    setErros(er);
    if (!p) {
      window.setTimeout(() => {
        const primeiro = document.querySelector<HTMLElement>('[aria-invalid="true"]');
        primeiro?.focus();
      }, 0);
      return;
    }
    setParams(p);
    ir('resultado');
  }

  const res = useMemo(() => (params ? recomendacao(params) : null), [params]);

  const abas: { t: Tela; rotulo: string }[] = [
    { t: 'entrada', rotulo: 'Calcular' },
    { t: 'dados', rotulo: 'Dados' },
    { t: 'como', rotulo: 'Como funciona' },
  ];

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col">
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:m-2 focus:rounded focus:bg-white focus:p-2">
        Pular para o conteúdo
      </a>
      <header className="bg-cafe-800 px-4 pb-2 pt-4 text-white sm:rounded-b-2xl">
        <h1 className="text-2xl font-extrabold">Travar ou esperar?</h1>
        <p className="text-cafe-100">Café arábica · Minas Gerais</p>
        <nav aria-label="Principal" className="no-print mt-3 flex gap-1 overflow-x-auto">
          {abas.map((a) => {
            const ativa = tela === a.t || (a.t === 'entrada' && tela === 'resultado');
            return (
              <a key={a.t} href={HASH[a.t]} aria-current={ativa ? 'page' : undefined}
                onClick={(e) => { e.preventDefault(); ir(a.t); }}
                className={`min-h-11 whitespace-nowrap rounded-t-lg px-4 py-2.5 font-semibold ${
                  ativa ? 'bg-creme text-cafe-900' : 'text-white hover:bg-white/10'
                }`}>
                {a.rotulo}
              </a>
            );
          })}
        </nav>
      </header>

      <main id="conteudo" className="flex-1 px-4 py-5">
        {tela === 'entrada' && (
          <Formulario entradas={entradas} setEntradas={setEntradas} erros={erros} stats={api.stats}
            onCalcular={calcular} irParaDados={() => ir('dados')} />
        )}
        {tela === 'resultado' && params && res && (
          <Resultado params={params} res={res} stats={api.stats} hoje={hoje}
            tipoCusto={entradas.tipoCusto} onVoltar={() => ir('entrada')} />
        )}
        {tela === 'dados' && <Dados api={api} />}
        {tela === 'como' && <ComoFunciona />}
      </main>

      <footer className="border-t border-stone-300 px-4 py-4 text-center text-sm text-stone-700">
        Ferramenta de apoio à decisão. Não é recomendação de investimento. Confira as ofertas com sua cooperativa ou trading.
      </footer>
    </div>
  );
}
