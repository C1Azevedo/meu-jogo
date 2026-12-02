import { Cartao } from './ui';

export function ComoFunciona() {
  return (
    <article className="flex flex-col gap-4 text-lg leading-relaxed text-stone-900">
      <Cartao>
        <h2 className="text-2xl font-bold">Como funciona</h2>
        <p className="mt-2">
          Travar é vender hoje, a preço fixo, o café que você só vai colher depois. Trava demais e o preço sobe:
          você perde a alta. Trava de menos e o preço cai: o café pode não pagar o custo. A ferramenta responde
          “quanto travar” olhando três coisas, uma de cada vez.
        </p>
      </Cartao>
      <Cartao>
        <h3 className="text-xl font-bold">1. Proteção do custo — primeiro, não quebrar</h3>
        <p className="mt-2">
          O preço do café varia. Com a volatilidade recente, a ferramenta calcula um “ano ruim”: o preço que só fica
          por baixo em 1 de cada 10 colheitas (a tolerância α). Se até esse preço ruim paga o seu custo, não precisa
          travar para se proteger. Se não paga, ela calcula a menor parte da safra que, vendida pela oferta de hoje,
          garante o custo mesmo no ano ruim.
        </p>
      </Cartao>
      <Cartao>
        <h3 className="text-xl font-bold">2. Oportunidade de preço — o preço está bom?</h3>
        <p className="mt-2">
          Compara o preço de hoje, corrigido pela inflação, com os últimos 5 anos. Se está abaixo da metade desses
          meses, não é hora de travar por oportunidade. Se está no meio, trava metade. Se está entre os 20% mais altos,
          trava o máximo que for seguro.
        </p>
      </Cartao>
      <Cartao>
        <h3 className="text-xl font-bold">3. Limite de quantidade — não vender o que pode não colher</h3>
        <p className="mt-2">
          Seca, geada e bienalidade mudam a colheita. Se você trava mais café do que colhe, precisa comprar no mercado
          para entregar. O limite deixa uma folga para uma quebra de safra que acontece 1 vez a cada 10 anos.
        </p>
      </Cartao>
      <Cartao>
        <h3 className="text-xl font-bold">A recomendação</h3>
        <p className="mt-2">
          Trava-se o <strong>maior</strong> valor entre a proteção do custo e a oportunidade de preço, mas
          <strong> nunca acima</strong> do limite de quantidade. Depois, essa quantidade é dividida em parcelas
          mensais iguais até a colheita, para não apostar tudo num dia só.
        </p>
        <p className="mt-2">
          Se a oferta de travamento é menor que o seu custo, travar garante prejuízo. Nesse caso a ferramenta avisa e
          não recomenda fração: vale conversar sobre redução de custos, seguro ou opções de venda.
        </p>
      </Cartao>
      <Cartao className="text-base text-stone-800">
        <h3 className="text-lg font-bold text-stone-900">De onde vem</h3>
        <p className="mt-2">
          Modelo de três camadas desenvolvido no Trabalho de Conclusão de Curso em Economia que deu origem a esta
          ferramenta. Preços: médias mensais do Indicador CEPEA/ESALQ do café arábica; inflação: IPCA (IBGE).
          Volatilidade por média móvel exponencial (λ = 0,94); preço na colheita modelado como lognormal sem tendência.
          Custos de referência: CNA/Campo Futuro (Varginha, abr/2026) e custo total do arábica mecanizado (nov/2026).
        </p>
      </Cartao>
    </article>
  );
}
