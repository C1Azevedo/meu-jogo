import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ReferenceLine,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { distribuicaoColheita } from '../model/lognormal';
import { quantilAmostral, type PontoReal } from '../model/serie';
import { reais, num, pct } from '../model/formato';
import { rotuloMes } from '../model/meses';

const COR_CUSTO = '#b42318';
const COR_OFERTA = '#1f5fbf';
const COR_SERIE = '#6b3a1f';
const COR_EIXO = '#57534e';
const COR_GRADE = '#e7e5e4';

/** "R$ 1.500" com espaço rígido (o Recharts quebra linha em espaços comuns). */
function rsCurto(v: number) {
  return `R$\u00a0${num(v)}`;
}

function ticksRedondos(min: number, max: number, alvo = 5) {
  const passos = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000, 20000];
  const passo = passos.find((p) => (max - min) / p <= alvo) ?? 50000;
  const ini = Math.floor(min / passo) * passo;
  const fim = Math.ceil(max / passo) * passo;
  const t: number[] = [];
  for (let x = ini; x <= fim + 1e-9; x += passo) t.push(x);
  return t;
}

interface DistProps { P: number; sigma: number; h: number; C: number; F: number }

export function GraficoDistribuicao({ P, sigma, h, C, F }: DistProps) {
  const d = distribuicaoColheita(P, sigma, h);
  if (!(d.s > 0)) {
    return <p className="text-stone-700">Sem incerteza para mostrar: a venda é no mês atual.</p>;
  }
  const bruto0 = Math.min(d.quantil(0.005), C, F) * 0.97;
  const bruto1 = Math.max(d.quantil(0.995), C, F) * 1.02;
  const passo = [50, 100, 200, 250, 500, 1000, 2000].find((p) => (bruto1 - bruto0) / p <= 5) ?? 5000;
  const xMin = Math.floor(bruto0 / passo) * passo;
  const xMax = Math.ceil(bruto1 / passo) * passo;
  const ticks: number[] = [];
  for (let t = xMin; t <= xMax + 1e-9; t += passo) ticks.push(t);
  const n = 140;
  const dados = Array.from({ length: n + 1 }, (_, i) => {
    const x = xMin + ((xMax - xMin) * i) / n;
    return { x, y: d.densidade(x) * 1000, abaixo: d.probAbaixo(x) };
  });
  return (
    <div>
      <div className="h-64 w-full sm:h-72" role="img"
        aria-label={`Distribuição do preço na colheita. Custo em ${reais(C)}, oferta em ${reais(F)}. Mediana ${reais(d.quantil(0.5))}.`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={dados} margin={{ top: 24, right: 16, bottom: 4, left: 0 }}>
            <CartesianGrid stroke={COR_GRADE} vertical={false} />
            <XAxis dataKey="x" type="number" domain={[xMin, xMax]} tickFormatter={rsCurto}
              tick={{ fill: COR_EIXO, fontSize: 12 }} stroke={COR_GRADE} ticks={ticks} />
            <YAxis hide domain={[0, 'auto']} />
            <Tooltip
              formatter={(_v, _n, item) => [pct((item.payload as { abaixo: number }).abaixo), 'Chance de ficar abaixo']}
              labelFormatter={(x) => `Preço ${reais(Number(x))}`}
              contentStyle={{ borderRadius: 8, borderColor: '#d6d3d1' }}
            />
            <Area type="monotone" dataKey="y" stroke={COR_SERIE} strokeWidth={2}
              fill={COR_SERIE} fillOpacity={0.15} isAnimationActive={false} />
            <ReferenceLine x={C} stroke={COR_CUSTO} strokeWidth={2}
              label={{ value: `Custo ${rsCurto(C)}`, position: 'top', fill: '#1c1917', fontSize: 12, fontWeight: 600, offset: 14 }} />
            <ReferenceLine x={F} stroke={COR_OFERTA} strokeWidth={2} strokeDasharray="6 4"
              label={{ value: `Oferta ${rsCurto(F)}`, position: F < C ? 'insideTopRight' : 'insideTopLeft', fill: '#1c1917', fontSize: 12, fontWeight: 600, offset: 6 }} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <Legenda itens={[
        { cor: COR_CUSTO, rotulo: 'Custo (linha cheia)' },
        { cor: COR_OFERTA, rotulo: 'Oferta de travamento (tracejada)', tracejada: true },
      ]} />
    </div>
  );
}

export function GraficoSerie({ reais60, Patual }: { reais60: PontoReal[]; Patual?: number }) {
  if (reais60.length < 2) return <p className="text-stone-700">Série de preços indisponível.</p>;
  const valores = reais60.map((p) => p.precoReal);
  const p50 = quantilAmostral(valores, 0.5);
  const p80 = quantilAmostral(valores, 0.8);
  const ult = reais60[reais60.length - 1];
  const atual = Patual ?? ult.precoReal;
  const yTicks = ticksRedondos(Math.min(...valores, atual) * 0.95, Math.max(...valores, atual) * 1.03);
  const yMin = yTicks[0];
  const yMax = yTicks[yTicks.length - 1];
  const dados = reais60.map((p) => ({ mes: p.mes, v: p.precoReal }));
  // Uma marca por ano, em janeiro
  const xTicks = dados.map((d) => d.mes).filter((m) => m.endsWith('-01'));
  return (
    <div>
      <div className="h-64 w-full sm:h-72" role="img"
        aria-label={`Preço real do café nos últimos ${reais60.length} meses. Atual ${reais(atual)}. Percentil 50: ${reais(p50)}; percentil 80: ${reais(p80)}.`}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={dados} margin={{ top: 12, right: 20, bottom: 4, left: 0 }}>
            <CartesianGrid stroke={COR_GRADE} vertical={false} />
            <ReferenceArea y1={p50} y2={p80} fill="#f59e0b" fillOpacity={0.12} />
            <ReferenceArea y1={p80} y2={yMax} fill="#1f5fbf" fillOpacity={0.08} />
            <XAxis dataKey="mes" ticks={xTicks} tickFormatter={(m: string) => m.slice(0, 4)}
              tick={{ fill: COR_EIXO, fontSize: 12 }} stroke={COR_GRADE} interval={0} />
            <YAxis domain={[yMin, yMax]} ticks={yTicks} tickFormatter={rsCurto} tick={{ fill: COR_EIXO, fontSize: 12 }}
              stroke={COR_GRADE} width={78} />
            <Tooltip formatter={(v) => [reais(Number(v)), 'Preço real']} labelFormatter={(m) => rotuloMes(String(m))}
              contentStyle={{ borderRadius: 8, borderColor: '#d6d3d1' }} />
            <ReferenceLine y={p50} stroke="#b45309" strokeDasharray="4 4"
              label={{ value: 'Percentil 50', position: 'insideBottomLeft', fill: '#1c1917', fontSize: 12 }} />
            <ReferenceLine y={p80} stroke="#1f5fbf" strokeDasharray="4 4"
              label={{ value: 'Percentil 80', position: 'insideTopLeft', fill: '#1c1917', fontSize: 12 }} />
            <Line type="monotone" dataKey="v" stroke={COR_SERIE} strokeWidth={2} dot={false} isAnimationActive={false} />
            <ReferenceDot x={ult.mes} y={atual} r={6} fill={COR_SERIE} stroke="#fff" strokeWidth={2}
              label={{ value: 'Hoje', position: 'left', fill: '#1c1917', fontSize: 12, fontWeight: 600 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <Legenda itens={[
        { cor: '#f59e0b', rotulo: `Entre os percentis 50 e 80 (${reais(p50, 0)} a ${reais(p80, 0)}): travar 50%`, faixa: true },
        { cor: '#1f5fbf', rotulo: `Acima do percentil 80: travar até o limite`, faixa: true },
      ]} />
    </div>
  );
}

function Legenda({ itens }: { itens: { cor: string; rotulo: string; tracejada?: boolean; faixa?: boolean }[] }) {
  return (
    <ul className="mt-2 flex flex-col gap-1 text-sm text-stone-700">
      {itens.map((i) => (
        <li key={i.rotulo} className="flex items-center gap-2">
          {i.faixa ? (
            <span className="inline-block h-3 w-5 rounded-sm" style={{ background: i.cor, opacity: 0.35 }} aria-hidden />
          ) : (
            <svg width="22" height="6" aria-hidden><line x1="0" y1="3" x2="22" y2="3" stroke={i.cor} strokeWidth="2" strokeDasharray={i.tracejada ? '5 3' : undefined} /></svg>
          )}
          {i.rotulo}
        </li>
      ))}
    </ul>
  );
}
