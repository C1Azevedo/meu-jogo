import { useRef, useState, type FormEvent } from 'react';
import type { SerieApi } from './useSerie';
import { parseCsv } from '../model/serie';
import { lerNumeroBR } from '../model/serie';
import { mesValido } from '../model/meses';
import { normalizarMes } from '../model/entradas';
import { num, pct, reais } from '../model/formato';
import { rotuloMes } from '../model/meses';
import { Botao, Campo, Cartao, classeInput } from './ui';

export function Dados({ api }: { api: SerieApi }) {
  const { serie, stats, extras, origem } = api;
  const [mes, setMes] = useState('');
  const [preco, setPreco] = useState('');
  const [ipca, setIpca] = useState('');
  const [erros, setErros] = useState<Record<string, string>>({});
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  const arquivo = useRef<HTMLInputElement>(null);

  function adicionar(ev: FormEvent) {
    ev.preventDefault();
    const e: Record<string, string> = {};
    const m = normalizarMes(mes);
    const p = lerNumeroBR(preco);
    const i = lerNumeroBR(ipca);
    if (!mesValido(m)) e.mes = 'Informe o mês (mês e ano).';
    if (!(p > 0)) e.preco = 'O preço deve ser um número positivo (ex.: 1.590,83).';
    if (!(i > 0)) e.ipca = 'O índice IPCA deve ser um número positivo (ex.: 7.412,35).';
    setErros(e);
    if (Object.keys(e).length) return;
    api.adicionarMes({ mes: m, preco: p, ipca: i });
    setAviso({ tipo: 'ok', texto: `Mês ${rotuloMes(m)} salvo neste aparelho.` });
    setMes(''); setPreco(''); setIpca('');
  }

  async function importar(f: File | undefined) {
    if (!f) return;
    try {
      const { serie: s, erros: er } = parseCsv(await f.text());
      if (s.length < 14) {
        setAviso({ tipo: 'erro', texto: `Arquivo não importado. ${er[0] ?? 'São necessários pelo menos 14 meses.'}` });
      } else {
        api.importar(s);
        setAviso({
          tipo: 'ok',
          texto: `Série importada: ${num(s.length)} meses (${rotuloMes(s[0].mes)} a ${rotuloMes(s[s.length - 1].mes)}).` +
            (er.length ? ` ${er.length} linha(s) ignorada(s).` : ''),
        });
      }
    } catch {
      setAviso({ tipo: 'erro', texto: 'Não foi possível ler o arquivo.' });
    }
    if (arquivo.current) arquivo.current.value = '';
  }

  return (
    <div className="flex flex-col gap-4">
      <Cartao>
        <h2 className="text-xl font-bold">Série de preços em uso</h2>
        {serie.length ? (
          <ul className="mt-2 text-base text-stone-800">
            <li>{num(serie.length)} meses, de {rotuloMes(serie[0].mes)} a {rotuloMes(serie[serie.length - 1].mes)}</li>
            <li>Origem: {origem === 'importada' ? 'arquivo importado' : 'série que vem com o site'}{extras.length ? ` + ${extras.length} mês(es) acrescentado(s)` : ''}</li>
            {stats && (
              <>
                <li>Último preço: {reais(stats.precoUltimo)} ({rotuloMes(stats.ultimoMes)})</li>
                <li>Volatilidade mensal: {pct(stats.volEwma, 2)} (EWMA) · {pct(stats.volLongo, 2)} (longo prazo)</li>
                <li>Percentil do preço real (60 meses): {pct(stats.pct)}</li>
              </>
            )}
          </ul>
        ) : (
          <p className="mt-2 text-base text-stone-800">
            Nenhuma série carregada. Importe um CSV abaixo ou informe preço, volatilidade e percentil nas opções avançadas.
          </p>
        )}
        <p className="mt-3 text-base">
          Preço do dia:{' '}
          <a className="font-semibold text-cafe-800 underline" href="https://www.cepea.org.br/br/indicador/cafe.aspx" target="_blank" rel="noopener noreferrer">
            Indicador CEPEA/ESALQ do café arábica
          </a>
        </p>
      </Cartao>

      <p aria-live="polite" className={`min-h-6 font-semibold ${aviso?.tipo === 'erro' ? 'text-custo' : 'text-stone-900'}`}>
        {aviso?.texto}
      </p>

      <Cartao>
        <h2 className="text-xl font-bold">Acrescentar um mês</h2>
        <p className="text-sm text-stone-700">Use a média mensal do indicador CEPEA e o número-índice do IPCA (IBGE). Fica salvo só neste aparelho.</p>
        <form onSubmit={adicionar} noValidate className="mt-3 flex flex-col gap-4">
          <Campo id="novoMes" rotulo="Mês" erro={erros.mes}>
            <input id="novoMes" type="month" className={classeInput(erros.mes)} value={mes}
              aria-invalid={!!erros.mes} onChange={(e) => setMes(e.target.value)} />
          </Campo>
          <Campo id="novoPreco" rotulo="Preço CEPEA (R$/saca)" erro={erros.preco}>
            <input id="novoPreco" inputMode="decimal" className={classeInput(erros.preco)} value={preco}
              aria-invalid={!!erros.preco} onChange={(e) => setPreco(e.target.value)} />
          </Campo>
          <Campo id="novoIpca" rotulo="Número-índice do IPCA" erro={erros.ipca}>
            <input id="novoIpca" inputMode="decimal" className={classeInput(erros.ipca)} value={ipca}
              aria-invalid={!!erros.ipca} onChange={(e) => setIpca(e.target.value)} />
          </Campo>
          <Botao type="submit">Salvar mês</Botao>
        </form>
        {extras.length > 0 && (
          <>
            <h3 className="mt-5 font-semibold">Meses acrescentados</h3>
            <ul className="mt-2 divide-y divide-stone-200">
              {extras.map((p) => (
                <li key={p.mes} className="flex items-center justify-between gap-2 py-2">
                  <span>{rotuloMes(p.mes)}: {reais(p.preco)} · IPCA {num(p.ipca, 2)}</span>
                  <button type="button" onClick={() => api.removerMes(p.mes)}
                    className="min-h-11 rounded-lg px-3 font-semibold text-custo underline"
                    aria-label={`Remover ${rotuloMes(p.mes)}`}>
                    Remover
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Cartao>

      <Cartao>
        <h2 className="text-xl font-bold">Substituir a série inteira</h2>
        <p className="text-sm text-stone-700">
          CSV com as colunas <code>mes</code> (AAAA-MM), <code>preco_cepea_rs_saca</code> e <code>ipca_indice</code>.
          Os meses acrescentados à mão serão apagados.
        </p>
        <label htmlFor="arquivoCsv" className="mt-3 block font-semibold">Arquivo CSV</label>
        <input id="arquivoCsv" ref={arquivo} type="file" accept=".csv,text/csv"
          className="mt-1 block w-full text-base file:mr-3 file:min-h-12 file:rounded-xl file:border-0 file:bg-cafe-800 file:px-4 file:font-semibold file:text-white"
          onChange={(e) => importar(e.target.files?.[0])} />
        {(origem === 'importada' || extras.length > 0) && api.temEmbutida && (
          <Botao tipo="secundario" className="mt-4 w-full" onClick={() => { api.restaurar(); setAviso({ tipo: 'ok', texto: 'Série original restaurada.' }); }}>
            Voltar à série original
          </Botao>
        )}
      </Cartao>
    </div>
  );
}
