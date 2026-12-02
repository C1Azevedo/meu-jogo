# Travar ou esperar?

Ferramenta web para o produtor de café arábica de Minas Gerais decidir **quanto da próxima safra travar** (vender a termo) e **quando**. Implementa o modelo de três camadas do TCC de Economia:

1. **Proteção do custo**: menor fração que garante o custo mesmo num "ano ruim" (quantil α da lognormal do preço na colheita).
2. **Oportunidade de preço**: 0%, 50% ou 100% conforme o percentil do preço real atual nos últimos 60 meses.
3. **Limite de quantidade**: `h_max = 1 − Φ⁻¹(0,90)·cv`, para não travar café que pode não ser colhido.

Recomendação: `min(h_max, max(h_sf, h_op))`, dividida em parcelas mensais iguais até o mês anterior à colheita.

Tudo roda no navegador (sem backend). Stack: Vite, React, TypeScript, Tailwind CSS, Recharts e Vitest.

## Como rodar

Requer Node.js 18 ou mais recente.

```bash
cd travar-ou-esperar
npm install
npm run dev        # abre em http://localhost:5173
npm test           # testes do modelo (Vitest)
npm run build      # checagem de tipos + build estático em dist/
npm run preview    # serve o build localmente
```

## Estrutura

```
src/
  model/        lógica pura, sem React (testada)
    normal.ts         Φ (Hart/West) e Φ⁻¹ (Acklam + 1 passo de Halley)
    serie.ts          CSV, precoReal, retornosLog, volEWMA, volLongoPrazo, percentilPrecoReal
    lognormal.ts      distribuição do preço na colheita: quantil, probAbaixo, densidade
    recomendacao.ts   as três camadas e a recomendação
    cronograma.ts     parcelas mensais
    entradas.ts       validação do formulário (mensagens em português)
    meses.ts, formato.ts
  components/   telas (formulário, resultado, dados, como funciona) e gráficos
  data/         cepea_ipca_mensal.csv (embutido no build) e localStorage
tests/          testes Vitest de todo o src/model
```

## Dados

### Série embutida

O site embute no build o arquivo **`src/data/cepea_ipca_mensal.csv`**, com as colunas:

| coluna | conteúdo |
|---|---|
| `mes` | `AAAA-MM` |
| `preco_cepea_rs_saca` | média mensal do Indicador CEPEA/ESALQ do arábica (R$/saca de 60 kg) |
| `ipca_indice` | número-índice do IPCA |

Para atualizar a série de todos os usuários, substitua esse arquivo e publique de novo (`npm run build`). Se o arquivo não existir, o site funciona assim mesmo: o usuário importa um CSV ou digita preço, volatilidade e percentil nas opções avançadas.

### Atualizar pelo próprio site (tela "Dados")

- **Acrescentar um mês**: mês, preço CEPEA e índice IPCA. Fica salvo no `localStorage` do aparelho e é juntado à série. Um mês repetido substitui o anterior.
- **Substituir a série inteira**: importa um CSV no mesmo formato (aceita `,` ou `;` como separador). Também fica salvo no aparelho; o botão "Voltar à série original" desfaz.

O site não busca dados no CEPEA automaticamente: o site do CEPEA bloqueia robôs e não permite requisições do navegador (CORS). O preço do dia pode ser consultado em <https://www.cepea.org.br/br/indicador/cafe.aspx> e digitado no campo "Preço físico atual".

### Como os números saem da série

- **Preço real**: `P_t × IPCA_último / IPCA_t`.
- **Volatilidade EWMA** (λ = 0,94): `v_t = λ·v_{t−1} + (1−λ)·r_t²`, com `r_t = ln(P_t/P_{t−1})` nominal; `v` começa na média de `r²` dos 12 primeiros meses.
- **Volatilidade de longo prazo**: desvio-padrão dos retornos desde jan/2000.
- **Percentil**: fração dos últimos 60 meses (incluindo o atual) com preço real menor que o atual. Se o usuário digitar o preço atual, ele é comparado com os preços reais desses 60 meses.
- **Meses até a venda (`h`)**: do mês corrente (data do aparelho) até o mês de venda escolhido.

## Publicar

O app fica na subpasta `travar-ou-esperar/` do repositório; configure essa pasta como raiz do projeto.

**Vercel**: *Add New → Project*, importe o repositório e, em *Root Directory*, escolha `travar-ou-esperar`. O `vercel.json` já define `npm run build` e a saída `dist`.

**Netlify**: *Add new site → Import an existing project*, escolha o repositório, defina *Base directory* = `travar-ou-esperar`. O `netlify.toml` já define o comando de build e a pasta `dist`.

**Qualquer hospedagem estática**: rode `npm run build` e envie o conteúdo de `dist/`. A navegação usa `#/` na URL, então não há configuração de rotas no servidor.

## Aviso

Ferramenta de apoio à decisão. Não é recomendação de investimento. Confira as ofertas com sua cooperativa ou trading.
