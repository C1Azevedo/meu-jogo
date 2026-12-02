/**
 * Série embutida no build. O arquivo `cepea_ipca_mensal.csv` desta pasta é
 * carregado como texto pelo Vite. Se ele não existir, a série embutida fica
 * vazia e o usuário pode importar um CSV na tela "Dados".
 */
import { parseCsv, type PontoSerie } from '../model/serie';

const arquivos = import.meta.glob('./cepea_ipca_mensal.csv', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const texto = Object.values(arquivos)[0] ?? '';

export const SERIE_EMBUTIDA: PontoSerie[] = texto ? parseCsv(texto).serie : [];
