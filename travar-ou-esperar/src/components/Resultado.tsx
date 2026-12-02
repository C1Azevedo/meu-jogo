import { lazy, Suspense, useState } from 'react';
import type { Parametros, EstatisticasSerie } from '../model/entradas';
import type { Resultado as Res } from '../model/recomendacao';
import { cronograma, type Parcela } from '../model/cronograma';
import { num, pct, reais } from '../model/formato';
import { NOMES_MESES_LONGOS, rotuloMes, rotuloMesLongo } from '../model/meses';
import { Botao, Cartao } from './ui';
const GraficoDistribuicao = lazy(() => import('./Graficos').then((m) => ({ default: m.GraficoDistribuicao })));
const GraficoSerie = lazy(() => import('./Graficos').then((m) => ({ default: m.GraficoSerie })));
const Carregando = () => <div className="flex h-64 items-center justify-center text-stone-600">Carregando gráfico…</div>;

interface Props {
  params: Parametros;
  res: Res;
  stats: EstatisticasSerie | null;
  hoje: string;
  tipoCusto: 'coe' | 'total';
  onVoltar: () => void;
}

function pctInteiro(v: number) {
  return pct(v, 0);
}

export function Resultado({ params, res, stats, hoje, tipoCusto, onVoltar }: Props) {
  const [copiado, setCopiado] = useState<'ok' | 'erro' | null>(null);
  const nomeCusto = tipoCusto === 'total' ? 'custo total' : 'custo operacional';
  const alphaTxt = pctInteiro(res.alpha);
  const parcelas = res.fracao !== null ? cronograma(res.fracao, params.producao, hoje, params.mesColheita) : [];
  const sacas = res.fracao !== null ? Math.round(res.fracao * params.producao) : 0;
  const quebra = 1 - res.h_max;

  async function copiar() {
    const texto = resumoTexto(params, res, parcelas, nomeCusto);
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado('ok');
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = texto;
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand('copy');
        ta.remove();
        setCopiado(ok ? 'ok' : 'erro');
      } catch {
        setCopiado('erro');
      }
    }
    window.setTimeout(() => setCopiado(null), 3000);
  }

  const camadas = [
    {
      chave: 'protecao' as const,
      titulo: '1. Proteção do custo',
      valor: res.h_sf,
      frase:
        res.h_sf === null
          ? `A oferta (${reais(params.F)}) não cobre o ${nomeCusto} (${reais(params.C)}).`
          : res.h_sf > 0
            ? `Com ${alphaTxt} de risco tolerado, você precisaria travar ao menos ${pctInteiro(res.h_sf)} para cobrir o ${nomeCusto}.`
            : `Mesmo num ano ruim (${alphaTxt} de chance), o preço na colheita (${reais(res.Qalpha)}) cobre o ${nomeCusto}. Não é preciso travar só para se proteger.`,
    },
    {
      chave: 'oportunidade' as const,
      titulo: '2. Oportunidade de preço',
      valor: res.h_op,
      frase:
        res.h_op === 0
          ? `O preço real de hoje está acima de só ${pctInteiro(params.pct)} dos últimos 5 anos. Preço baixo: não é hora de travar por oportunidade.`
          : res.h_op === 0.5
            ? `O preço real de hoje está acima de ${pctInteiro(params.pct)} dos últimos 5 anos. Preço razoável: vale travar metade.`
            : `O preço real de hoje está acima de ${pctInteiro(params.pct)} dos últimos 5 anos. Preço alto: vale travar o máximo possível.`,
    },
    {
      chave: 'limite' as const,
      titulo: '3. Limite de quantidade',
      valor: res.h_max,
      frase: `Em 1 ano a cada 10, a colheita pode vir ${pctInteiro(quebra)} menor que o esperado. Não trave mais que ${pctInteiro(res.h_max)} para não ficar devendo café.`,
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      {res.tipo === 'alerta' ? (
        <section role="alert" className="print-break rounded-2xl border-2 border-custo bg-red-50 p-5">
          <p className="text-sm font-semibold uppercase tracking-wide text-custo">Atenção</p>
          <p className="mt-1 text-2xl font-bold text-stone-900">Não trave com esta oferta</p>
          <p className="mt-2 text-lg text-stone-800">{res.mensagem}</p>
        </section>
      ) : (
        <section className="print-break rounded-2xl bg-cafe-800 p-5 text-white shadow">
          <p className="text-sm font-semibold uppercase tracking-wide text-cafe-100">Recomendação</p>
          <p className="mt-1 text-4xl font-extrabold leading-tight sm:text-5xl">
            Trave {pctInteiro(res.fracao!)} da safra esperada
          </p>
          <p className="mt-2 text-xl text-cafe-100">
            ≈ {num(sacas)} sacas de {num(params.producao)}, a {reais(params.F)}/saca
          </p>
          {res.mensagem && <p className="mt-3 rounded-lg bg-white/10 p-3 text-base">{res.mensagem}</p>}
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {camadas.map((c) => {
          const decisiva = res.camadaDecisiva === c.chave;
          return (
            <Cartao key={c.chave} className={decisiva ? 'border-2 border-cafe-800' : ''}>
              <h3 className="text-base font-semibold text-stone-700">{c.titulo}</h3>
              <p className="mt-1 text-3xl font-bold text-stone-900">{c.valor === null ? '—' : pctInteiro(c.valor)}</p>
              <p className="mt-2 text-base text-stone-800">{c.frase}</p>
              {decisiva && (
                <p className="mt-3 inline-block rounded-full bg-cafe-100 px-3 py-1 text-sm font-semibold text-cafe-900">
                  Esta camada definiu a recomendação
                </p>
              )}
            </Cartao>
          );
        })}
      </div>
      {res.tipo === 'ok' && (
        <p className="text-sm text-stone-700">Regra: trave o maior entre (1) e (2), sem passar de (3).</p>
      )}

      <Cartao>
        <h3 className="text-lg font-semibold">Chance de o preço na colheita não cobrir o {nomeCusto}</h3>
        <dl className={`mt-3 grid gap-3 ${res.probAbaixoCustoComTrava !== null ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <div className="rounded-xl bg-stone-100 p-3">
            <dt className="text-sm text-stone-700">Sem travar nada</dt>
            <dd className="text-3xl font-bold text-stone-900">{pct(res.probAbaixoCusto)}</dd>
          </div>
          {res.probAbaixoCustoComTrava !== null && res.fracao !== null && (
            <div className="rounded-xl bg-stone-100 p-3">
              <dt className="text-sm text-stone-700">Travando {pctInteiro(res.fracao)}</dt>
              <dd className="text-3xl font-bold text-stone-900">{pct(res.probAbaixoCustoComTrava)}</dd>
            </div>
          )}
        </dl>
        {res.probAbaixoCustoComTrava !== null && (
          <p className="mt-2 text-sm text-stone-700">
            Com trava, conta a receita média por saca (parte travada a {reais(params.F)} e o resto ao preço da colheita).
          </p>
        )}
      </Cartao>

      <Cartao>
        <h3 className="text-lg font-semibold">Preço provável em {rotuloMesLongo(params.mesVenda)}</h3>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            ['Ruim (10%)', res.faixa.p10],
            ['Mediano', res.faixa.p50],
            ['Bom (90%)', res.faixa.p90],
          ].map(([r, v]) => (
            <div key={r as string} className="rounded-xl bg-stone-100 p-2">
              <dt className="text-sm text-stone-700">{r}</dt>
              <dd className="text-lg font-bold text-stone-900 sm:text-xl">{reais(v as number, 0)}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-sm text-stone-700">
          8 em cada 10 vezes o preço deve ficar entre {reais(res.faixa.p10, 0)} e {reais(res.faixa.p90, 0)}.
        </p>
        <div className="mt-4">
          <Suspense fallback={<Carregando />}><GraficoDistribuicao P={params.P} sigma={params.sigma} h={params.h} C={params.C} F={params.F} /></Suspense>
        </div>
      </Cartao>

      {stats && (
        <Cartao>
          <h3 className="text-lg font-semibold">Preço real do café, últimos 5 anos</h3>
          <p className="text-sm text-stone-700">Em reais de {rotuloMes(stats.ultimoMes)} (corrigido pelo IPCA), média mensal CEPEA/ESALQ.</p>
          <div className="mt-3">
            <Suspense fallback={<Carregando />}><GraficoSerie reais60={stats.reais60} Patual={params.fontePreco === 'usuario' ? params.P : undefined} /></Suspense>
          </div>
        </Cartao>
      )}

      {parcelas.length > 0 && (
        <Cartao>
          <h3 className="text-lg font-semibold">Cronograma de travamento</h3>
          <p className="text-sm text-stone-700">
            Parcelas iguais até o mês anterior à colheita ({NOMES_MESES_LONGOS[params.mesColheita - 1]}).
          </p>
          <table className="mt-3 w-full text-left text-base">
            <thead>
              <tr className="border-b-2 border-stone-300 text-sm text-stone-700">
                <th scope="col" className="py-2">Mês</th>
                <th scope="col" className="py-2 text-right">Sacas a travar</th>
                <th scope="col" className="py-2 text-right">% acumulado</th>
              </tr>
            </thead>
            <tbody>
              {parcelas.map((p) => (
                <tr key={p.mes} className="border-b border-stone-200">
                  <td className="py-2">{rotuloMes(p.mes)}</td>
                  <td className="py-2 text-right font-semibold tabular-nums">{num(p.sacas)}</td>
                  <td className="py-2 text-right tabular-nums">{pct(p.pctAcumulado)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="font-bold">
                <td className="py-2">Total</td>
                <td className="py-2 text-right tabular-nums">{num(sacas)}</td>
                <td className="py-2 text-right tabular-nums">{pct(parcelas[parcelas.length - 1].pctAcumulado)}</td>
              </tr>
            </tfoot>
          </table>
        </Cartao>
      )}

      <Cartao className="text-sm text-stone-700">
        <h3 className="text-base font-semibold text-stone-900">Dados usados</h3>
        <ul className="mt-1 grid gap-x-4 gap-y-1 sm:grid-cols-2">
          <li>Preço físico atual: {reais(params.P)} {params.fontePreco === 'serie' && stats ? `(CEPEA, ${rotuloMes(stats.ultimoMes)})` : '(informado)'}</li>
          <li>Oferta: {reais(params.F)} · Custo: {reais(params.C)}</li>
          <li>Meses até a venda: {params.h} ({rotuloMes(params.mesVenda)})</li>
          <li>Volatilidade mensal: {pct(params.sigma, 2)}</li>
          <li>Percentil do preço real: {pct(params.pct)}</li>
          <li>α = {pct(res.alpha, 0)} · CV da produção = {pct(res.cv)}</li>
        </ul>
      </Cartao>

      <div className="no-print grid gap-3 sm:grid-cols-3">
        <Botao onClick={copiar}>Copiar resumo</Botao>
        <Botao tipo="secundario" onClick={() => window.print()}>Imprimir / Salvar PDF</Botao>
        <Botao tipo="secundario" onClick={onVoltar}>Alterar dados</Botao>
      </div>
      <p className="no-print min-h-6 text-center font-semibold text-stone-800" aria-live="polite">
        {copiado === 'ok' && 'Resumo copiado. Cole no WhatsApp.'}
        {copiado === 'erro' && 'Não foi possível copiar. Selecione o texto e copie manualmente.'}
      </p>
    </div>
  );
}

export function resumoTexto(params: Parametros, res: Res, parcelas: Parcela[], nomeCusto: string): string {
  const l: string[] = ['*Travar ou esperar? — café arábica*', ''];
  if (res.tipo === 'alerta') {
    l.push(`⚠️ ${res.mensagem}`);
  } else {
    l.push(`*Trave ${pct(res.fracao!, 0)} da safra* (≈ ${num(Math.round(res.fracao! * params.producao))} sacas de ${num(params.producao)}) a ${reais(params.F)}/saca.`);
  }
  l.push('');
  l.push(`• Proteção do custo: ${res.h_sf === null ? '—' : pct(res.h_sf, 0)}`);
  l.push(`• Oportunidade de preço: ${pct(res.h_op, 0)}`);
  l.push(`• Limite de quantidade: ${pct(res.h_max, 0)}`);
  l.push('');
  l.push(`Chance de o preço na colheita ficar abaixo do ${nomeCusto} (${reais(params.C)}): ${pct(res.probAbaixoCusto)} sem travar` +
    (res.probAbaixoCustoComTrava !== null ? `; ${pct(res.probAbaixoCustoComTrava)} travando ${pct(res.fracao!, 0)}.` : '.'));
  l.push(`Preço provável em ${rotuloMes(params.mesVenda)}: ${reais(res.faixa.p10, 0)} a ${reais(res.faixa.p90, 0)} (mediana ${reais(res.faixa.p50, 0)}).`);
  if (parcelas.length) {
    l.push('');
    l.push('*Cronograma*');
    for (const p of parcelas) l.push(`${rotuloMes(p.mes)}: ${num(p.sacas)} sacas (${pct(p.pctAcumulado)} acumulado)`);
  }
  l.push('');
  l.push('_Ferramenta de apoio à decisão. Não é recomendação de investimento._');
  return l.join('\n');
}
