import { useEffect, useState, type FormEvent } from 'react';
import type { Entradas, Erros, EstatisticasSerie } from '../model/entradas';
import { reais, pct } from '../model/formato';
import { NOMES_MESES_LONGOS, rotuloMes } from '../model/meses';
import { Botao, Campo, classeInput } from './ui';

interface Props {
  entradas: Entradas;
  setEntradas: (e: Entradas) => void;
  erros: Erros;
  stats: EstatisticasSerie | null;
  onCalcular: () => void;
  irParaDados: () => void;
}

export function Formulario({ entradas: e, setEntradas, erros, stats, onCalcular, irParaDados }: Props) {
  const temErroAvancado = !!(erros.alpha || erros.cv || erros.volFonte || erros.volManual || erros.pctFonte || erros.pctManual || erros.mesColheita);
  const [avancadoAberto, setAvancadoAberto] = useState(false);
  useEffect(() => {
    if (temErroAvancado) setAvancadoAberto(true);
  }, [temErroAvancado, erros]);
  const set = <K extends keyof Entradas>(k: K, v: Entradas[K]) => setEntradas({ ...e, [k]: v });
  const desc = (id: string, erro?: string, ajuda = true) =>
    erro ? `${id}-erro` : ajuda ? `${id}-ajuda` : undefined;

  function enviar(ev: FormEvent) {
    ev.preventDefault();
    onCalcular();
  }

  const nErros = Object.keys(erros).length;

  return (
    <form onSubmit={enviar} noValidate className="flex flex-col gap-5">
      {nErros > 0 && (
        <div role="alert" className="rounded-xl border-2 border-custo bg-red-50 p-4 text-custo">
          <p className="font-semibold">Confira {nErros === 1 ? 'o campo destacado' : `os ${nErros} campos destacados`}.</p>
        </div>
      )}

      <Campo id="producao" rotulo="Produção esperada (sacas de 60 kg)" erro={erros.producao}
        ajuda="Quanto você espera colher na próxima safra.">
        <input id="producao" inputMode="numeric" autoComplete="off" placeholder="ex.: 1.000"
          className={classeInput(erros.producao)} value={e.producao}
          aria-invalid={!!erros.producao} aria-describedby={desc('producao', erros.producao)}
          onChange={(x) => set('producao', x.target.value)} />
      </Campo>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-base font-semibold text-stone-900">Custo por saca que você quer cobrir</legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {(['total', 'coe'] as const).map((t) => (
            <label key={t}
              className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl border-2 px-3 py-2 text-center font-semibold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-blue-700 ${
                e.tipoCusto === t ? 'border-cafe-800 bg-cafe-800 text-white' : 'border-stone-300 bg-white text-stone-900'
              }`}>
              <input type="radio" name="tipoCusto" value={t} className="sr-only"
                checked={e.tipoCusto === t} onChange={() => set('tipoCusto', t)} />
              {t === 'total' ? 'Custo total' : 'Custo operacional (COE)'}
            </label>
          ))}
        </div>
        {e.tipoCusto === 'total' ? (
          <Campo id="custoTotal" rotulo="Custo total (R$/saca)" erro={erros.custoTotal}
            ajuda="Referência: R$ 1.237/saca, arábica mecanizado (nov/2026). Troque pelo seu custo.">
            <input id="custoTotal" inputMode="decimal" className={classeInput(erros.custoTotal)}
              value={e.custoTotal} aria-invalid={!!erros.custoTotal}
              aria-describedby={desc('custoTotal', erros.custoTotal)}
              onChange={(x) => set('custoTotal', x.target.value)} />
          </Campo>
        ) : (
          <Campo id="custoCoe" rotulo="Custo operacional efetivo (R$/saca)" erro={erros.custoCoe}
            ajuda="Referência: R$ 1.041/saca, CNA Campo Futuro, Varginha (abr/2026). Troque pelo seu custo.">
            <input id="custoCoe" inputMode="decimal" className={classeInput(erros.custoCoe)}
              value={e.custoCoe} aria-invalid={!!erros.custoCoe}
              aria-describedby={desc('custoCoe', erros.custoCoe)}
              onChange={(x) => set('custoCoe', x.target.value)} />
          </Campo>
        )}
      </fieldset>

      <Campo id="oferta" rotulo="Oferta de travamento recebida (R$/saca)" erro={erros.oferta}
        ajuda="Preço que a cooperativa ou trading oferece hoje para entrega na safra.">
        <input id="oferta" inputMode="decimal" autoComplete="off" placeholder="ex.: 1.575,00"
          className={classeInput(erros.oferta)} value={e.oferta}
          aria-invalid={!!erros.oferta} aria-describedby={desc('oferta', erros.oferta)}
          onChange={(x) => set('oferta', x.target.value)} />
      </Campo>

      <Campo id="mesVenda" rotulo="Mês previsto de venda" erro={erros.mesVenda}
        ajuda="Quando você pretende vender o café não travado.">
        <input id="mesVenda" type="month" className={classeInput(erros.mesVenda)} value={e.mesVenda}
          aria-invalid={!!erros.mesVenda} aria-describedby={desc('mesVenda', erros.mesVenda)}
          onChange={(x) => set('mesVenda', x.target.value)} />
      </Campo>

      <Campo id="precoAtual" rotulo="Preço físico atual (R$/saca)" erro={erros.precoAtual}
        ajuda={
          stats ? (
            <>Deixe vazio para usar {reais(stats.precoUltimo)} (média CEPEA de {rotuloMes(stats.ultimoMes)}).{' '}
              Preço de hoje: <a className="font-semibold text-cafe-800 underline" href="https://www.cepea.org.br/br/indicador/cafe.aspx" target="_blank" rel="noopener noreferrer">site do CEPEA</a>.</>
          ) : (
            <>Nenhuma série de preços carregada. Consulte o{' '}
              <a className="font-semibold text-cafe-800 underline" href="https://www.cepea.org.br/br/indicador/cafe.aspx" target="_blank" rel="noopener noreferrer">indicador CEPEA</a>{' '}
              ou <button type="button" className="font-semibold text-cafe-800 underline" onClick={irParaDados}>carregue os dados</button>.</>
          )
        }>
        <input id="precoAtual" inputMode="decimal" autoComplete="off"
          placeholder={stats ? reais(stats.precoUltimo) : 'ex.: 1.590,83'}
          className={classeInput(erros.precoAtual)} value={e.precoAtual}
          aria-invalid={!!erros.precoAtual} aria-describedby={desc('precoAtual', erros.precoAtual)}
          onChange={(x) => set('precoAtual', x.target.value)} />
      </Campo>

      <details className="avancado rounded-xl border-2 border-stone-300 bg-white"
        open={avancadoAberto}
        onToggle={(x) => setAvancadoAberto((x.target as HTMLDetailsElement).open)}>
        <summary className="min-h-12 cursor-pointer px-4 py-3 text-lg font-semibold text-cafe-800">
          Opções avançadas
        </summary>
        <div className="flex flex-col gap-5 border-t border-stone-200 p-4">
          <Campo id="alpha" rotulo="Tolerância ao risco α (%)" erro={erros.alpha}
            ajuda="Chance aceitável de o preço na colheita não cobrir o custo. Padrão: 10%.">
            <input id="alpha" inputMode="decimal" className={classeInput(erros.alpha)} value={e.alpha}
              aria-invalid={!!erros.alpha} aria-describedby={desc('alpha', erros.alpha)}
              onChange={(x) => set('alpha', x.target.value)} />
          </Campo>
          <Campo id="cv" rotulo="Variação da produção — CV (%)" erro={erros.cv}
            ajuda="Quanto a sua colheita costuma variar de um ano para outro. Padrão: 19,7%.">
            <input id="cv" inputMode="decimal" className={classeInput(erros.cv)} value={e.cv}
              aria-invalid={!!erros.cv} aria-describedby={desc('cv', erros.cv)}
              onChange={(x) => set('cv', x.target.value)} />
          </Campo>
          <Campo id="volFonte" rotulo="Volatilidade do preço" erro={erros.volFonte}
            ajuda={stats ? `EWMA atual: ${pct(stats.volEwma, 2)} ao mês · longo prazo (desde 2000): ${pct(stats.volLongo, 2)} ao mês.` : 'Sem série carregada: informe o valor.'}>
            <select id="volFonte" className={classeInput(erros.volFonte)} value={e.volFonte}
              aria-describedby={desc('volFonte', erros.volFonte)}
              onChange={(x) => set('volFonte', x.target.value as Entradas['volFonte'])}>
              <option value="ewma">Atual (EWMA, λ = 0,94){stats ? ` — ${pct(stats.volEwma, 2)}` : ''}</option>
              <option value="longo">Longo prazo{stats ? ` — ${pct(stats.volLongo, 2)}` : ''}</option>
              <option value="manual">Informar manualmente</option>
            </select>
          </Campo>
          {e.volFonte === 'manual' && (
            <Campo id="volManual" rotulo="Volatilidade mensal (%)" erro={erros.volManual} ajuda="Ex.: 9,52">
              <input id="volManual" inputMode="decimal" className={classeInput(erros.volManual)} value={e.volManual}
                aria-invalid={!!erros.volManual} aria-describedby={desc('volManual', erros.volManual)}
                onChange={(x) => set('volManual', x.target.value)} />
            </Campo>
          )}
          <Campo id="pctFonte" rotulo="Percentil do preço real (últimos 60 meses)" erro={erros.pctFonte}
            ajuda={stats ? `Calculado da série: ${pct(stats.pct)}.` : 'Sem série carregada: informe o valor.'}>
            <select id="pctFonte" className={classeInput(erros.pctFonte)} value={e.pctFonte}
              aria-describedby={desc('pctFonte', erros.pctFonte)}
              onChange={(x) => set('pctFonte', x.target.value as Entradas['pctFonte'])}>
              <option value="serie">Calcular da série{stats ? ` — ${pct(stats.pct)}` : ''}</option>
              <option value="manual">Informar manualmente</option>
            </select>
          </Campo>
          {e.pctFonte === 'manual' && (
            <Campo id="pctManual" rotulo="Percentil (%)" erro={erros.pctManual} ajuda="Ex.: 53">
              <input id="pctManual" inputMode="decimal" className={classeInput(erros.pctManual)} value={e.pctManual}
                aria-invalid={!!erros.pctManual} aria-describedby={desc('pctManual', erros.pctManual)}
                onChange={(x) => set('pctManual', x.target.value)} />
            </Campo>
          )}
          <Campo id="mesColheita" rotulo="Início da colheita" erro={erros.mesColheita}
            ajuda="O cronograma de travamento termina no mês anterior.">
            <select id="mesColheita" className={classeInput(erros.mesColheita)} value={e.mesColheita}
              onChange={(x) => set('mesColheita', x.target.value)}>
              {NOMES_MESES_LONGOS.map((n, i) => (
                <option key={n} value={String(i + 1)}>{n}</option>
              ))}
            </select>
          </Campo>
        </div>
      </details>

      <Botao type="submit" className="w-full text-xl">Calcular</Botao>
    </form>
  );
}
