import "server-only";
import { agruparHistorico, codigoAgencia } from "@/lib/historico";
import { after } from "next/server";
import { nektSql } from "@/lib/nekt";
import type { Perfil } from "@/lib/permissions";

/**
 * Camada de dados reais do painel (BI Comercial e Desempenho).
 * Fonte: Nekt (somente leitura). Regra do BI: vendas brutas (venda_flag = 1),
 * data de referência = data de criação (created_at) no horário de Brasília; meta e supermeta em VGC (R$).
 * Cache curto em memória para não consultar a Nekt a cada clique.
 */

export type Dados = {
  hoje: string; // AAAA-MM-DD (America/Sao_Paulo)
  atualizado: string | null;
  erro: string | null;
  teams: { id: string; nome: string; vert: "Terceiros" | "Lançamentos" }[];
  /** g = gerente/diretor (fora de qualquer lista). ina = corretor que não está no cadastro de hoje (saíu ou mudou de equipe): some só das telas de Desempenho, nunca do BI. */
  cors: { id: string; i: number; nome: string; team: string; vert: string; g?: 1; ina?: 1 }[];
  /** [data, indiceCorretor, fonte, unidade, categoria, empreendimento, vgv, vgc] */
  vendas: [string, number, string, string, string, string, number, number, string?, string?, string?, string?, string?, string?][];
  /** Extras (detalhe da venda): [..., negócio, código do imóvel ou empreendimento, comprador, proprietário(s), bairro, nome do empreendimento] */
  /** [AAAA-MM, equipe, meta, supermeta] */
  metas: [string, string, number, number][];
  /** Minha Equipe (negócios do Bitrix). [corretor, funil(0 comprador, 1 proprietário, 2 lançamentos), "AAAA-MM-DD,n;..."] */
  neg: [number, number, string][];
  /** [corretor, funil, "AAAA-MM-DD,ganhos,perdidos,diasDeCicloDosGanhos;..."] */
  fch: [number, number, string][];
  /** Negócios abertos agora: [corretor, funil, "etapa|n|paradosHá5dias;..."] */
  est: [number, number, string][];
  /** Casos críticos: [card, título, corretor, funil, dias sem atualização] */
  crit: [number, string, number, number, number][];
  /** Gestão de pauta por corretor: [corretor, imóveis, semProprietário, cadastroCompleto, semAtualização60d, diasMaisAntigo, códigoMaisAntigo, últimaAtualização, somaDiasDeVenda, vendidos12m, atualizadosEm30d] */
  pauta: [number, number, number, number, number, number, string, string, number, number, number][];
  /** Imóveis que precisam de atenção: [código, título, corretor, motivo, dias em pauta] */
  pat: [string, string, number, string, number][];
  /** Imóveis liberados em pauta: [data, código, título, bairro e cidade, valor, responsável, coagenciadores, equipe] */
  libs: [string, string, string, string, number, number, number[], string][];
  /** Todos os imóveis em pauta (etapa Imóveis em pauta), um por linha: [código, título, bairro e cidade, valor, última atualização, dias em pauta, dias sem atualização, sem proprietário 1/0, cadastro completo 1/0, agenciadores (índices de corretor)]. Nulo se a cópia ainda não tem a lista. */
  ptl: [string, string, string, string, string, string, string, string, string, number[], string][] | null;
  /** Imóveis por etapa da Gestão de pauta, por corretor (agenciador): [corretor, "etapa|n;etapa|n"]. Nulo se a cópia ainda não tem. */
  etp: [number, string][] | null;
  /** Agenciamentos vendidos: [corretor, 0, "AAAA-MM-DD,n;..."] */
  avend: [number, number, string][];
  /** Aguardando atendimento: [card, título, corretor, funil, minutos na etapa, N=iniciar atendimento / S=sem atuação] */
  aguard: [string, string, number, number, number, string][];
  /** Propostas geradas: [corretor, funil, "AAAA-MM-DD,n;..."]. Nulo se a Nekt não entrega o histórico. */
  prop: [number, number, string][] | null;
  /** 1º atendimento em minutos úteis: [corretor, funil, "AAAA-MM-DD,atendidos,somaMinutos,atéMeta;..."]. Nulo se a Nekt não entrega o histórico. */
  pri: [number, number, string][] | null;
  /** Registro próprio de atendimento (Bitrix a cada 5 min): [corretor, funil, "AAAA-MM-DD,atendidosQuentes,somaMin,atendidosFrios,somaMinFrios,noPrazo,estouros;..."]. */
  at: [number, number, string][] | null;
  /** Primeiro dia coberto pelo registro próprio; antes dele vale o cálculo aproximado da Nekt. */
  atDesde: string | null;
  /** Índice do corretor numa equipe extinta → índice dele na equipe atual (só para o Desempenho). */
  mapAnt?: Record<number, number>;
  /** Comissão por venda (só para o Desempenho do corretor): negócio → [comissão do corretor da venda, comissão do agenciador, índice do agenciador (-1 se não houver)]. */
  cm?: Record<string, [number, number, number]>;
};

type Bruto = {
  teams: Map<string, { nome: string; vert: "Terceiros" | "Lançamentos" }>;
  vendas: string[][];
  metas: string[][];
  /** Metas do BI atual (fact_metas_painel): todas as equipes ativas, com meta e supermeta em VGC (R$). */
  metasPainel: string[][] | null;
  dim: string[][];
  atualizado: string | null;
  /** Minha Equipe: linhas cruas (corretor = id de usuário do Bitrix). Nulo se a consulta falhar. */
  eq?: Equipe | null;
  /** Comissões por negócio: [negócio, comissão do corretor, comissão do agenciador, id do agenciador no Bitrix]. Opcional. */
  com?: string[][] | null;
};

type Equipe = {
  neg: string[][];
  fch: string[][];
  est: string[][];
  crit: string[][];
  pauta: string[][];
  venda: string[][];
  pat: string[][];
  libs: string[][];
  /** Lista completa dos imóveis em pauta (ver Dados.ptl); a última coluna traz os agenciadores separados por vírgula. */
  ptl?: string[][] | null;
  /** Imóveis por etapa e agenciador: [usuário, "etapa|n;etapa|n"]. */
  etp?: string[][] | null;
  /** Agenciamentos vendidos por corretor (SPA Imóvel, etapa vendido). */
  avend: string[][];
  /** Negócios parados em "Iniciar Atendimento" ou "Sem atuação do corretor" (SLA vencido). */
  aguard: string[][];
  /** Propostas geradas (histórico de etapas). Nulo se o token da Nekt não enxerga a tabela. */
  prop: string[][] | null;
  /** 1º atendimento em minutos úteis (histórico de etapas). */
  pri: string[][] | null;
  /** Registro próprio de atendimento (Supabase). */
  at: string[][] | null;
  atDesde: string | null;
};

function vertical(v: string): "Terceiros" | "Lançamentos" | null {
  if (/^lan/i.test(v)) return "Lançamentos";
  if (/^ter/i.test(v)) return "Terceiros";
  return null; // ex.: SEM_VERTICAL, fica fora do painel
}

/** Equipes oficiais e o nome que aparece no painel (definido pela Brognoli em 16/11/2026). */
const EQUIPES: Record<string, { nome: string; vert: "Terceiros" | "Lançamentos" }> = {
  CET1: { nome: "Centro 1", vert: "Terceiros" },
  CET2: { nome: "Centro 2", vert: "Terceiros" },
  COT1: { nome: "Kobrasol", vert: "Terceiros" },
  INT2: { nome: "Ingleses", vert: "Terceiros" },
  COT3: { nome: "Estreito", vert: "Terceiros" },
  CMT3: { nome: "Campeche", vert: "Terceiros" },
  TRT1: { nome: "Trindade", vert: "Terceiros" },
  INL1: { nome: "Ingleses", vert: "Lançamentos" },
  CML2: { nome: "Campeche 2", vert: "Lançamentos" },
  CML1: { nome: "Campeche 1", vert: "Lançamentos" },
  CEL1: { nome: "Centro", vert: "Lançamentos" },
  ESL1: { nome: "Estreito", vert: "Lançamentos" },
  KOL1: { nome: "Kobrasol", vert: "Lançamentos" },
  TRL: { nome: "Trindade", vert: "Lançamentos" },
  BLB1: { nome: "Borda", vert: "Lançamentos" },
};

/**
 * Regra do BI atual: a vertical da venda vem da natureza do imóvel, não da equipe que vendeu.
 * Imóvel de Terceiros → Terceiros; Imóvel de Lançamentos → Lançamentos; SPE e Terreno ficam fora destas telas.
 */
function verticalDaNatureza(n: string): "Terceiros" | "Lançamentos" | null {
  if (/terceiros/i.test(n)) return "Terceiros";
  if (/lan[çc]amentos/i.test(n)) return "Lançamentos";
  return null;
}

function nomeCurto(nome: string): string {
  return nome.replace(/\s*\[.*\]\s*$/, "").replace(" - Corretores ", " - ").trim();
}


const TIPOS = "('Comprador Terceiros','Proprietário','Comprador Lançamentos','Comprador Preço de Custo')";
const FUNIL = "CASE tipo_lead WHEN 'Comprador Terceiros' THEN 0 WHEN 'Proprietário' THEN 1 ELSE 2 END";
const DIA = (c: string) => `date(${c} AT TIME ZONE 'America/Sao_Paulo')`;
/**
 * Dia da venda no horário de Brasília. O created_date da Nekt é a data em UTC (venda criada depois das 21h
 * de Brasília cairia no dia seguinte), por isso a data sai de created_at convertido.
 */
const DIA_VENDA = DIA("created_at");
const PAUTA = "nekt_trusted.bitrix_spa_1046";
/**
 * Data do agenciamento (regra validada em 22/12/2026): imóvel com "colocado para venda" em 2026 no histórico do Vista conta
 * nessa data (a primeira de 2026, mesmo que já tivesse histórico antes ou que hoje esteja perdido); os demais contam no
 * "Liberado em pauta" do Bitrix. Cards repetidos do mesmo código do Vista contam uma vez só.
 */
const COD_VISTA = "regexp_extract(t.xmlid, '(\\d+)$', 1)";
const CHAVE_IMOVEL = `CASE WHEN t.xmlid LIKE 'VISTA_%' THEN ${COD_VISTA} ELSE concat('B', CAST(t.id AS varchar)) END`;
const PAUTA_AGENCIAMENTOS =
  "(SELECT p.*, coalesce(CAST(v.dv AS timestamp), p.lib_2026, p.ufcrm10liberadoempauta) AS data_agenciamento FROM (" +
  `SELECT t.*, CASE WHEN t.xmlid LIKE 'VISTA_%' THEN ${COD_VISTA} END AS cod_vista, ` +
  `min(CASE WHEN year(t.ufcrm10liberadoempauta) = 2026 THEN t.ufcrm10liberadoempauta END) OVER (PARTITION BY ${CHAVE_IMOVEL}) AS lib_2026, ` +
  `row_number() OVER (PARTITION BY ${CHAVE_IMOVEL} ORDER BY CASE WHEN coalesce(cardinality(t.ufcrm10agenciador),0) > 0 THEN 0 ELSE 1 END, ` +
  "CASE t.stageid WHEN 'DT1046_20:NEW' THEN 0 WHEN 'DT1046_20:SUCCESS' THEN 1 ELSE 2 END, t.id) AS ordem " +
  `FROM ${PAUTA} t) p ` +
  "LEFT JOIN (SELECT regexp_extract(CAST(referencia AS varchar), '(\\d+)$', 1) AS cod, min(data_assunto_colocado_para_venda) AS dv " +
  "FROM nekt_service.vistacrm_imoveis_agenciados_historico WHERE data_assunto_colocado_para_venda >= date '2026-01-01' GROUP BY 1) v " +
  "ON v.cod = p.cod_vista WHERE p.ordem = 1) AS pa";
/**
 * Agenciamentos de 2026 do histórico do Vista que não têm card no Bitrix, de corretores ativos em 22/12/2026 (o corretor vem
 * do cadastro do Vista e foi ligado pelo nome ao usuário do Bitrix). Lista fechada: o histórico vai até julho/2026.
 * Mesmo formato dos liberados: data, identificação, título, bairro, valor, agenciadores, código da equipe.
 */
const SEM_CARD: string[][] = [
  ["2026-01-08", "Vista C158-09958", "Casa Comercial (sem card no Bitrix)", "Centro", "2650000", "16752", ""],
  ["2026-02-06", "Vista A142-57659", "Casa em Condomínio (sem card no Bitrix)", "Cacupé", "4600000", "16430", ""],
  ["2026-02-15", "Vista A10-58421", "Apartamentos (sem card no Bitrix)", "Monte Verde", "909000", "161", ""],
  ["2026-03-10", "Vista C6-58610", "Casa Residencial (sem card no Bitrix)", "Cachoeira Do Bom Jesus", "6500000", "203", ""],
  ["2026-03-17", "Vista C109-880654", "Casa Residencial (sem card no Bitrix)", "Campeche", "1450000", "14182", ""],
  ["2026-03-23", "Vista A10-59011", "Studio Residencial (sem card no Bitrix)", "Monte Verde", "709000", "161", ""],
  ["2026-03-23", "Vista A10-59014", "Studio Residencial (sem card no Bitrix)", "Monte Verde", "710000", "161", ""],
  ["2026-03-23", "Vista A10-59003", "Loft (sem card no Bitrix)", "Monte Verde", "869000", "161", ""],
  ["2026-03-23", "Vista A10-59004", "Loft (sem card no Bitrix)", "Monte Verde", "699000", "161", ""],
  ["2026-03-23", "Vista A10-59009", "Studio Residencial (sem card no Bitrix)", "Monte Verde", "759000", "161", ""],
  ["2026-03-23", "Vista A10-59006", "Loft (sem card no Bitrix)", "Monte Verde", "709000", "161", ""],
  ["2026-03-23", "Vista A10-59007", "Studio Residencial (sem card no Bitrix)", "Monte Verde", "680000", "161", ""],
  ["2026-05-13", "Vista C159-59607", "Casa Residencial (sem card no Bitrix)", "Nossa Senhora Do Rosário", "1060000", "16754", ""],
  ["2026-05-25", "Vista A5-34895", "Apartamentos (sem card no Bitrix)", "Campinas", "650000", "211", ""],
  ["2026-05-27", "Vista C54-59747", "Casa em Condomínio (sem card no Bitrix)", "Cacupe", "6580000", "17626", ""],
  ["2026-06-02", "Vista A34-59833", "Apartamentos (sem card no Bitrix)", "Ingleses do Rio Vermelho", "298000", "16800", ""],
  ["2026-06-02", "Vista C132-59837", "Casa Residencial (sem card no Bitrix)", "Córrego Grande", "1500000", "17324", ""],
];
/**
 * Carga em lote do Vista para o Bitrix (usuário 5, imóveis criados em 11 a 22/05/2026, movidos em massa para "vendido"
 * em 10 e 12/06/2026 pelo time do Nia). Esses cards não são vendas do período e não contam como agenciamento vendido,
 * salvo os que aparecem como venda efetivada em junho/2026 na tabela de fechamentos (código do imóvel = id do card).
 */
const LOTE_VISTA =
  "(xmlid LIKE 'VISTA_%' AND previousstageid = 'DT1046_20:UC_ATUQQS' AND coalesce(closedate, movedtime) < timestamp '2026-06-16 00:00:00 UTC' " +
  "AND id NOT IN (SELECT TRY_CAST(regexp_extract(codigo_imovel, '(\\d+)$', 1) AS bigint) FROM nekt_service.fact_fechamentos_final " +
  "WHERE venda_flag = 1 AND created_year = 2026 AND CAST(created_month AS integer) = 6 AND TRY_CAST(regexp_extract(codigo_imovel, '(\\d+)$', 1) AS bigint) IS NOT NULL))";
/** Imóvel com cadastro completo: descrição, IPTU, valor de venda, proprietário vinculado e, se apartamento, condomínio. */
const CADASTRO_OK =
  "(coalesce(length(ufcrm10descricao),0) > 0 AND coalesce(ufcrm10iptu,'') <> '' AND coalesce(ufcrm10valorvenda_2,0) > 0 " +
  "AND coalesce(cardinality(ufcrm10proprietarios),0) > 0 AND (coalesce(ufcrm10tipo,'') <> '23690' OR coalesce(ufcrm10condominio,'') <> ''))";
const DIAS_PAUTA = "date_diff('day', coalesce(ufcrm10liberadoempauta, createdtime), now())";

/**
 * Minha Equipe: negócios do Bitrix (fact_deals) e imóveis da Gestão de Pauta (SPA 1046).
 * Os dados vão agrupados em texto compacto por corretor para caber nas páginas da Nekt (até 1.000 linhas).
 * Últimos ~100 dias por dia; antes disso, por mês (os filtros de período só precisam de mês fechado).
 */
/** Condições de data da liberação em pauta, um mês cada (de out/2025 até o mês atual): cada consulta traz no máximo 1.000 linhas e nenhum mês chega perto disso. */
function mesesLib(): string[] {
  const r: string[] = [];
  const fim = new Date();
  for (let d = new Date(Date.UTC(2025, 9, 1)); d <= fim; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1))) {
    const n = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1));
    const f = (x: Date) => x.toISOString().slice(0, 10);
    r.push(`data_agenciamento >= timestamp '${f(d)} 00:00:00 UTC' AND data_agenciamento < timestamp '${f(n)} 00:00:00 UTC'`);
  }
  return r;
}

async function buscarEquipe(): Promise<Equipe> {
  const corte = new Date(Date.now() - 100 * 864e5).toISOString().slice(0, 10);
  const balde = (col: string) => `CASE WHEN ${DIA(col)} >= date '${corte}' THEN ${DIA(col)} ELSE date_trunc('month', ${DIA(col)}) END`;
  // Propostas geradas = negócios que entraram em etapa de proposta (1ª vez). Precisa da tabela de histórico liberada no token.
  const propP = nektSql(
    `WITH h AS (SELECT owner_id, min(created_time) t FROM nekt_trusted.bitrix_deal_stage_history ` +
      `WHERE stage_id IN ('C4:2','C4:4','C7:UC_GQAJQH','C3:PREPAYMENT_INVOICE') AND created_time >= timestamp '2025-01-01 00:00:00 UTC' GROUP BY 1), ` +
      `b AS (SELECT CAST(d.assigned_by_id AS varchar) u, ${FUNIL} k, ${balde("h.t")} dd, count(*) c FROM h JOIN nekt_service.fact_deals d ON CAST(d.deal_id AS varchar) = h.owner_id ` +
      `WHERE d.tipo_lead IN ${TIPOS} GROUP BY 1,2,3) ` +
      `SELECT u, k, array_join(array_agg(concat(CAST(dd AS varchar), ',', CAST(c AS varchar))), ';') FROM b GROUP BY 1,2`,
  ).catch(() => null);
  // 1º atendimento = do card entrar em "Iniciar Atendimento" até sair dele para uma etapa de atendimento (não conta o robô que manda para "Sem atuação").
  // Minutos úteis: seg a sex 08h às 18h, sábado 08h às 13h (horário de Brasília), sem feriados. Fontes frias (prazo de 1 dia) ficam de fora.
  const priP = nektSql(
    `WITH h AS (SELECT owner_id, stage_id, created_time ct, CAST(created_time AS timestamp) - interval '3' hour t, lead(stage_id) OVER (PARTITION BY owner_id ORDER BY created_time, id) ns, ` +
      `CAST(lead(created_time) OVER (PARTITION BY owner_id ORDER BY created_time, id) AS timestamp) - interval '3' hour nt FROM nekt_trusted.bitrix_deal_stage_history WHERE CAST(category_id AS varchar) IN ('4','7','3')), ` +
      `c AS (SELECT owner_id, ct, t, nt FROM h WHERE stage_id IN ('C4:NEW','C7:NEW','C3:NEW') AND ns IS NOT NULL AND ns NOT IN ('C4:NEW','C7:NEW','C3:NEW','C4:PREPARATION','C7:PREPARATION','C3:5') AND ct >= timestamp '2025-01-01 00:00:00 UTC'), ` +
      `m AS (SELECT c.owner_id, c.ct, sum(greatest(0, date_diff('second', greatest(c.t, CAST(u.d AS timestamp) + interval '8' hour), least(c.nt, CAST(u.d AS timestamp) + CASE WHEN day_of_week(u.d) = 6 THEN interval '13' hour ELSE interval '18' hour END)))) / 60.0 mins ` +
      `FROM c CROSS JOIN UNNEST(sequence(date(c.t), date(c.nt), interval '1' day)) AS u(d) WHERE day_of_week(u.d) < 7 GROUP BY 1,2), ` +
      `b AS (SELECT CAST(d.assigned_by_id AS varchar) u, ${FUNIL} k, ${balde("m.ct")} dd, count(*) n, sum(m.mins) s, count_if(m.mins <= 20) ok FROM m JOIN nekt_service.fact_deals d ON CAST(d.deal_id AS varchar) = m.owner_id ` +
      `WHERE d.tipo_lead IN ${TIPOS} AND NOT (d.source_id IN ('63','UC_J4FSTS','UC_AIFPIT') OR (d.tipo_lead = 'Proprietário' AND d.source_id = '1')) GROUP BY 1,2,3) ` +
      `SELECT u, k, array_join(array_agg(concat(CAST(dd AS varchar), ',', CAST(n AS varchar), ',', CAST(round(s) AS varchar), ',', CAST(ok AS varchar))), ';') FROM b GROUP BY 1,2`,
  ).catch(() => null);
  // Lista completa dos imóveis em pauta, de todas as etapas: a Nekt corta cada resposta em 1.000 linhas, então a lista vem em partes pelo resto do código ÷ 24.
  const ptlP = Promise.all(Array.from({ length: 24 }, (_, k) =>
    nektSql(
      `SELECT CAST(id AS varchar), substr(coalesce(ufcrm10titulo, title, ''), 1, 70), trim(concat(coalesce(ufcrm10bairro,''), ', ', coalesce(ufcrm10cidade,''))), ` +
        `CAST(coalesce(ufcrm10valorvenda_2,0) AS varchar), CAST(date(updatedtime) AS varchar), CAST(${DIAS_PAUTA} AS varchar), CAST(date_diff('day', updatedtime, now()) AS varchar), ` +
        `CASE WHEN coalesce(cardinality(ufcrm10proprietarios),0) = 0 THEN '1' ELSE '0' END, CASE WHEN ${CADASTRO_OK} THEN '1' ELSE '0' END, ` +
        `array_join(transform(ufcrm10agenciador, x -> CAST(x AS varchar)), ','), replace(stageid, 'DT1046_20:', '') FROM ${PAUTA} ` +
        `WHERE stageid IN ('DT1046_20:UC_ATUQQS','DT1046_20:NEW','DT1046_20:UC_D1I944','DT1046_20:PREPARATION','DT1046_20:CLIENT','DT1046_20:UC_26G54N','DT1046_20:UC_X9U5J0') AND coalesce(cardinality(ufcrm10agenciador),0) > 0 AND mod(id, 24) = ${k}`,
    ),
  )).catch(() => null);
  const etpP = nektSql(
    `SELECT u, array_join(array_agg(concat(stageid, '|', CAST(n AS varchar))), ';') FROM (` +
      `SELECT CAST(uag AS varchar) u, stageid, count(*) n FROM ${PAUTA} CROSS JOIN UNNEST(ufcrm10agenciador) AS ag(uag) ` +
      `WHERE stageid IN ('DT1046_20:UC_ATUQQS','DT1046_20:NEW','DT1046_20:UC_D1I944','DT1046_20:PREPARATION','DT1046_20:CLIENT','DT1046_20:UC_26G54N','DT1046_20:UC_X9U5J0') ` +
      `AND coalesce(cardinality(ufcrm10agenciador),0) > 0 GROUP BY 1,2) GROUP BY 1`,
  ).catch(() => null);
  // Só usa a data do Vista se o token da Nekt enxergar o histórico; sem acesso, vale apenas o "Liberado em pauta".
  const fonteAgenciamentos = await nektSql("SELECT referencia FROM nekt_service.vistacrm_imoveis_agenciados_historico LIMIT 1")
    .then(() => PAUTA_AGENCIAMENTOS)
    .catch((e) => {
      if (!String(e).includes("vistacrm_imoveis_agenciados_historico")) throw e;
      console.warn("Agenciamentos sem a data do Vista: o token da Nekt não enxerga o histórico.");
      return `(SELECT p.*, p.ufcrm10liberadoempauta AS data_agenciamento FROM ${PAUTA} p) AS pa`;
    });
  const [neg, fch, est, crit, pauta, venda, pat, libsMes, avend, aguard] = await Promise.all([
    nektSql(
      `WITH b AS (SELECT CAST(assigned_by_id AS varchar) u, ${FUNIL} k, ${balde("date_create")} d, count(*) c FROM nekt_service.fact_deals ` +
        `WHERE date_create >= timestamp '2025-01-01 00:00:00 UTC' AND tipo_lead IN ${TIPOS} GROUP BY 1,2,3) ` +
        `SELECT u, k, array_join(array_agg(concat(CAST(d AS varchar), ',', CAST(c AS varchar))), ';') FROM b GROUP BY 1,2`,
    ),
    nektSql(
      `WITH b AS (SELECT CAST(assigned_by_id AS varchar) u, ${FUNIL} k, ${balde("closedate")} d, count_if(stage_semantic_id = 'S') g, count_if(stage_semantic_id = 'F') l, ` +
        `coalesce(sum(CASE WHEN stage_semantic_id = 'S' THEN date_diff('day', date_create, closedate) END), 0) dias FROM nekt_service.fact_deals ` +
        `WHERE closedate >= timestamp '2025-01-01 00:00:00 UTC' AND stage_semantic_id IN ('S','F') AND tipo_lead IN ${TIPOS} GROUP BY 1,2,3) ` +
        `SELECT u, k, array_join(array_agg(concat(CAST(d AS varchar), ',', CAST(g AS varchar), ',', CAST(l AS varchar), ',', CAST(dias AS varchar))), ';') FROM b GROUP BY 1,2`,
    ),
    nektSql(
      `WITH b AS (SELECT CAST(assigned_by_id AS varchar) u, ${FUNIL} k, stage_description e, count(*) n, ` +
        `count_if(stage_description <> 'Retorno posterior 45-90 dias' AND date_diff('day', date_modify, now()) >= 15) p ` +
        `FROM nekt_service.fact_deals WHERE stage_semantic_id = 'P' AND tipo_lead IN ${TIPOS} GROUP BY 1,2,3) ` +
        `SELECT u, k, array_join(array_agg(concat(e, '|', CAST(n AS varchar), '|', CAST(p AS varchar))), ';') FROM b GROUP BY 1,2`,
    ),
    nektSql(
      `SELECT CAST(deal_id AS varchar), substr(title, 1, 60), u, CAST(k AS varchar), CAST(dias AS varchar) FROM (` +
        `SELECT deal_id, title, CAST(assigned_by_id AS varchar) u, ${FUNIL} k, date_diff('day', date_modify, now()) dias, ` +
        `row_number() OVER (PARTITION BY assigned_by_id, ${FUNIL} ORDER BY date_modify ASC) rn ` +
        `FROM nekt_service.fact_deals WHERE stage_semantic_id = 'P' AND stage_description <> 'Retorno posterior 45-90 dias' AND tipo_lead IN ${TIPOS}) ` +
        `WHERE dias >= 15 AND rn <= 2 ORDER BY dias DESC LIMIT 990`,
    ),
    nektSql(
      `SELECT CAST(uag AS varchar) u, CAST(count(*) AS varchar) n, ` +
        `CAST(count_if(coalesce(cardinality(ufcrm10proprietarios),0) = 0) AS varchar) semprop, CAST(count_if(${CADASTRO_OK}) AS varchar) cad, ` +
        `CAST(count_if(date_diff('day', updatedtime, now()) > 60) AS varchar) p60, CAST(max(${DIAS_PAUTA}) AS varchar) maxd, ` +
        `CAST(max_by(id, ${DIAS_PAUTA}) AS varchar) cod, CAST(max(date(updatedtime)) AS varchar) ult, ` +
        `CAST(count_if(date_diff('day', updatedtime, now()) <= 30) AS varchar) p30 ` +
        `FROM ${PAUTA} CROSS JOIN UNNEST(ufcrm10agenciador) AS ag(uag) WHERE stageid = 'DT1046_20:NEW' AND coalesce(cardinality(ufcrm10agenciador),0) > 0 GROUP BY 1`,
    ),
    nektSql(
      `SELECT CAST(element_at(ufcrm10agenciador, 1) AS varchar) u, CAST(count(*) AS varchar) n, ` +
        `CAST(sum(date_diff('day', ufcrm10liberadoempauta, coalesce(closedate, movedtime))) AS varchar) dias FROM ${PAUTA} ` +
        `WHERE stageid = 'DT1046_20:SUCCESS' AND NOT ${LOTE_VISTA} AND ufcrm10liberadoempauta IS NOT NULL AND coalesce(closedate, movedtime) >= now() - interval '365' day ` +
        `AND coalesce(cardinality(ufcrm10agenciador),0) > 0 GROUP BY 1`,
    ),
    nektSql(
      `SELECT CAST(id AS varchar), substr(coalesce(ufcrm10titulo, title), 1, 70), CAST(element_at(ufcrm10agenciador, 1) AS varchar), ` +
        `CASE WHEN coalesce(cardinality(ufcrm10proprietarios),0) = 0 THEN 'Sem proprietário vinculado' ELSE 'Campos obrigatórios faltando' END, CAST(${DIAS_PAUTA} AS varchar) ` +
        `FROM ${PAUTA} WHERE stageid = 'DT1046_20:NEW' AND coalesce(cardinality(ufcrm10agenciador),0) > 0 AND NOT ${CADASTRO_OK} ` +
        `ORDER BY ${DIAS_PAUTA} DESC LIMIT 600`,
    ),
    Promise.all(mesesLib().map((cond) =>
      nektSql(
        `SELECT CAST(date(data_agenciamento) AS varchar), CAST(id AS varchar), substr(coalesce(ufcrm10titulo, title), 1, 70), ` +
          `trim(concat(coalesce(ufcrm10bairro,''), ', ', coalesce(ufcrm10cidade,''))), CAST(coalesce(ufcrm10valorvenda_2,0) AS varchar), ` +
          `array_join(transform(coalesce(ufcrm10agenciador, ARRAY[]), x -> CAST(x AS varchar)), ','), ` +
          `coalesce(regexp_extract(trim(ufcrm10equipe), '^[A-Za-z0-9]+'), '') FROM ${fonteAgenciamentos} ` +
          `WHERE data_agenciamento >= timestamp '2025-10-01 00:00:00 UTC' AND ${cond} AND coalesce(cardinality(ufcrm10agenciador),0) > 0 ORDER BY 1 DESC LIMIT 1000`,
      ),
    )),
    nektSql(
      `WITH b AS (SELECT CAST(element_at(ufcrm10agenciador, 1) AS varchar) u, ${balde("coalesce(closedate, movedtime)")} d, count(*) c FROM ${PAUTA} ` +
        `WHERE stageid = 'DT1046_20:SUCCESS' AND NOT ${LOTE_VISTA} AND coalesce(closedate, movedtime) >= timestamp '2025-01-01 00:00:00 UTC' AND coalesce(cardinality(ufcrm10agenciador),0) > 0 GROUP BY 1,2) ` +
        `SELECT u, '0', array_join(array_agg(concat(CAST(d AS varchar), ',', CAST(c AS varchar))), ';') FROM b GROUP BY 1`,
    ),
    nektSql(
      `SELECT CAST(deal_id AS varchar), substr(title, 1, 60), CAST(assigned_by_id AS varchar), CAST(${FUNIL} AS varchar), ` +
        `CAST(date_diff('minute', coalesce(moved_time, date_modify), now()) AS varchar), CASE WHEN stage_id LIKE '%:NEW' THEN 'N' ELSE 'S' END ` +
        `FROM nekt_service.fact_deals WHERE stage_semantic_id = 'P' AND stage_id IN ('C4:NEW','C7:NEW','C3:NEW','C4:PREPARATION','C7:PREPARATION','C3:5') ` +
        `AND tipo_lead IN ${TIPOS} ORDER BY date_diff('minute', coalesce(moved_time, date_modify), now()) DESC LIMIT 500`,
    ),
  ]);
  // Se o imóvel ganhar card no Bitrix depois, ele passa a contar pelo card e sai da lista fixa.
  const codigo = (l: string[]) => /(\d+)$/.exec(l[1])?.[1] ?? "";
  const comCard = await nektSql(
    `SELECT regexp_extract(xmlid, '(\\d+)$', 1) FROM ${PAUTA} WHERE xmlid LIKE 'VISTA_%' AND regexp_extract(xmlid, '(\\d+)$', 1) IN (${SEM_CARD.map((l) => `'${codigo(l)}'`).join(",")})`,
  );
  const jaTemCard = new Set(comCard.linhas.map((l) => l[0]));
  const semCard = SEM_CARD.filter((l) => !jaTemCard.has(codigo(l)));
  const prop = await propP;
  const pri = await priP;
  const ptlR = await ptlP;
  const etpR = await etpP;
  const atR = await rpc<{ u: string; k: number; dados: string; desde: string }[]>("atend_resumo", {}, true);
  for (const r of [neg, fch, est, crit, pauta, venda, pat, avend, aguard, ...libsMes]) if (r.truncado) throw new Error("Nekt devolveu resultado parcial (equipe).");
  if (libsMes.some((r) => r.linhas.length >= 1000)) throw new Error("Um mês de imóveis liberados chegou ao limite de 1.000 linhas.");
  if (prop?.truncado || pri?.truncado) throw new Error("Nekt devolveu resultado parcial (equipe).");
  return {
    neg: neg.linhas, fch: fch.linhas, est: est.linhas, crit: crit.linhas, pauta: pauta.linhas, venda: venda.linhas, pat: pat.linhas,
    libs: [...libsMes.flatMap((x) => x.linhas), ...semCard], avend: avend.linhas, aguard: aguard.linhas, prop: prop ? prop.linhas : null, pri: pri ? pri.linhas : null,
    at: atR ? atR.map((r) => [r.u, String(r.k), r.dados]) : null, atDesde: atR?.[0]?.desde ?? null,
    // Parcial (cortado pela Nekt) vale como ausente: a tela usa a busca direta no lugar de mostrar lista incompleta.
    ptl: ptlR && !ptlR.some((r) => r.truncado || r.linhas.length >= 1000) ? ptlR.flatMap((r) => r.linhas) : null,
    etp: etpR && !etpR.truncado ? etpR.linhas : null,
  };
}

async function buscar(): Promise<Bruto> {
  const [vendas, metas, dim, ult, mp, eq] = await Promise.all([
    nektSql(
      `SELECT CAST(${DIA_VENDA} AS varchar), corretor, fonte, unidade, categoria, empreendimento, vgv, vgc, equipe_codigo, equipe_vertical, nome_equipe_final, natureza_imovel, CAST(deal_id AS varchar) ` +
        `FROM nekt_service.fact_fechamentos_final WHERE venda_flag = 1 AND ${DIA_VENDA} >= date '2025-01-01' ORDER BY 1`,
    ),
    nektSql(
      "SELECT created_year, created_month, equipe_codigo, nome_equipe_final, equipe_vertical, meta, supermeta FROM nekt_service.fact_metas_equipes WHERE CAST(created_year AS integer) >= 2025",
    ),
    nektSql(
      "SELECT corretor_nome, equipe_nome, CAST(user_id AS varchar), work_position, CAST(active AS varchar) FROM nekt_service.dim_corretores_equipe",
    ),
    nektSql("SELECT CAST(max(modificado) AS varchar) FROM nekt_service.fact_fechamentos_final"),
    nektSql(
      "SELECT created_year, created_month, equipe_codigo, meta, supermeta FROM nekt_service.fact_metas_painel WHERE CAST(created_year AS integer) >= 2025 AND CAST(considerar_no_painel AS varchar) = 'true'",
    ).catch(() => null), // se o token não enxerga a tabela, cai para fact_metas_equipes
    buscarEquipe().catch(() => null), // Minha Equipe: se falhar, só essas telas ficam sem números
  ]);
  if (vendas.truncado || metas.truncado || dim.truncado || mp?.truncado) throw new Error("Nekt devolveu resultado parcial.");

  // Detalhe da venda (lista do BI Fechamentos): comprador (contato do negócio), proprietário(s) e bairro do imóvel (SPA 1046) ou do empreendimento.
  // Consulta à parte e opcional: se falhar, o painel segue com os números e só essas colunas ficam vazias.
  const ext = await nektSql(
    "WITH f AS (SELECT * FROM nekt_service.fact_fechamentos_final WHERE venda_flag = 1 AND " + DIA_VENDA + " >= date '2025-01-01'), " +
      "own AS (SELECT CAST(s.id AS varchar) sid, array_join(array_agg(DISTINCT trim(concat(coalesce(c.name,''),' ',coalesce(c.last_name,'')))), ' / ') nomes " +
      "FROM nekt_trusted.bitrix_spa_1046 s CROSS JOIN UNNEST(s.ufcrm10proprietarios) AS u(p) " +
      "LEFT JOIN nekt_trusted.bitrix_contacts c ON CAST(c.id AS varchar) = regexp_replace(CAST(u.p AS varchar), '^C_', '') " +
      "WHERE CAST(s.id AS varchar) IN (SELECT codigo_imovel FROM f) GROUP BY 1) " +
      "SELECT CAST(f.deal_id AS varchar), coalesce(f.codigo_imovel, ''), trim(concat(coalesce(cb.name,''),' ',coalesce(cb.last_name,''))), " +
      "CASE WHEN f.natureza_imovel LIKE '%Terceiros%' THEN coalesce(own.nomes, '') ELSE '' END, " +
      "trim(CASE WHEN f.natureza_imovel LIKE '%Terceiros%' THEN coalesce(s.ufcrm10bairro, '') ELSE coalesce(e.bairro, '') END), coalesce(e.nome, '') " +
      "FROM f LEFT JOIN nekt_trusted.bitrix_contacts cb ON CAST(cb.id AS varchar) = CAST(f.contact_id AS varchar) " +
      "LEFT JOIN own ON own.sid = f.codigo_imovel " +
      "LEFT JOIN nekt_trusted.bitrix_spa_1046 s ON CAST(s.id AS varchar) = f.codigo_imovel AND f.natureza_imovel LIKE '%Terceiros%' " +
      "LEFT JOIN nekt_service.cadastro_de_empreendimento e ON CAST(e.id AS varchar) = f.codigo_imovel AND f.natureza_imovel LIKE '%Lan%'",
  ).catch(() => null);
  // Comissões da venda (corretor e agenciador) e o agenciador principal (campo de usuário múltiplo UF_CRM_1709308466 do negócio: o primeiro é o agenciador; os demais são coagenciadores e não recebem).
  // Consulta opcional: se falhar, o Desempenho do corretor segue só com o VGC.
  const com = await nektSql(
    "SELECT CAST(f.deal_id AS varchar), CAST(coalesce(f.comissao_corretor, 0) AS varchar), CAST(coalesce(f.comissao_agenciador, 0) AS varchar), " +
      "coalesce(CAST(element_at(d.uf_crm_1709308466, 1) AS varchar), '') " +
      "FROM nekt_service.fact_fechamentos_final f LEFT JOIN nekt_trusted.bitrix_deals d ON CAST(d.id AS varchar) = CAST(f.deal_id AS varchar) " +
      "WHERE f.venda_flag = 1 AND " + DIA("f.created_at") + " >= date '2025-01-01'",
  ).catch(() => null);
  const porNegocio = new Map<string, string[]>();
  if (ext && !ext.truncado) for (const l of ext.linhas) porNegocio.set(l[0], l.slice(1, 6));
  for (const l of vendas.linhas) l.push(...(porNegocio.get(l[12]) ?? ["", "", "", "", ""]));

  const teams = new Map<string, { nome: string; vert: "Terceiros" | "Lançamentos" }>();
  for (const l of metas.linhas) {
    const v = vertical(l[4]);
    if (l[2] && v) teams.set(l[2], { nome: nomeCurto(l[3] || l[2]), vert: v });
  }
  for (const l of vendas.linhas) {
    const v = vertical(l[9]);
    if (l[8] && v && !teams.has(l[8])) teams.set(l[8], { nome: nomeCurto(l[10] || l[8]), vert: v });
  }

  // Só entram equipes que existem hoje: meta cadastrada no mês atual ou no anterior,
  // ou venda nos últimos 30 dias, fora as oficiais. Equipes encerradas (ex.: CMT1, CRT1, COT2) ficam de fora.
  const hoje = hojeSP();
  const mesAtual = hoje.slice(0, 7);
  const dAnt = new Date(Date.UTC(Number(hoje.slice(0, 4)), Number(hoje.slice(5, 7)) - 2, 1));
  const mesAnterior = dAnt.toISOString().slice(0, 7);
  const corte = new Date(Date.now() - 30 * 864e5).toISOString().slice(0, 10);
  const vivas = new Set<string>();
  for (const l of metas.linhas) {
    const k = `${l[0]}-${l[1].padStart(2, "0")}`;
    if (k === mesAtual || k === mesAnterior) vivas.add(l[2]);
  }
  for (const l of vendas.linhas) if (l[0] >= corte) vivas.add(l[8]);
  for (const id of [...teams.keys()]) if (!vivas.has(id)) teams.delete(id);
  // As equipes oficiais sempre entram, com o nome definido acima (mesmo sem meta ou venda recente).
  for (const [id, t] of Object.entries(EQUIPES)) teams.set(id, t);

  return { teams, vendas: vendas.linhas, metas: metas.linhas, metasPainel: mp ? mp.linhas : null, dim: dim.linhas, atualizado: ult.linhas[0]?.[0] ?? null, eq, com: com && !com.truncado ? com.linhas : null };
}

const TTL_MS = 5 * 60_000; // dados com mais de 5 minutos são renovados em segundo plano
const RETENTA_MS = 60_000; // depois de uma falha, não insiste na Nekt por 1 minuto
// Chave da cópia no banco. v3: a data da venda passou a ser a de Brasília (antes UTC); a cópia v2 tinha datas em UTC.
// v4: agenciamentos vendidos sem a carga em lote do Vista. A versão antiga do código segue gravando em v3, sem sobrescrever esta.
// v5: o cadastro de corretores passou a trazer também os inativos (coluna `active`), para o Desempenho mostrar quem estava ativo em meses anteriores.
// v9: agenciamentos de 2026 pela data do Vista ("colocado para venda"), validada em 22/12/2026 (produção segue em v7 até a publicação).
const CHAVE = "bruto-v10";
let cache: { em: number; dado: Bruto } | null = null;
let voo: Promise<Bruto> | null = null;
let lendo: Promise<{ em: number; dado: Bruto } | null> | null = null;
let proximaTentativa = 0;

/** Chamada às funções do banco que guardam a cópia dos dados (segredo só no servidor). */
async function rpc<T>(fn: string, corpo: Record<string, unknown>, semChave = false): Promise<T | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  const segredo = process.env.SNAPSHOT_SEGREDO;
  if (!url || !chave || !segredo) return null;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { "content-type": "application/json", apikey: chave, authorization: `Bearer ${chave}` },
      body: JSON.stringify({ p_segredo: segredo, ...(semChave ? {} : { p_chave: CHAVE }), ...corpo }),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    if (!r.ok) return null;
    const t = await r.text();
    return t ? (JSON.parse(t) as T) : (null as T | null);
  } catch {
    return null;
  }
}

type Guardado = Omit<Bruto, "teams"> & { teams: [string, { nome: string; vert: "Terceiros" | "Lançamentos" }][] };

async function gravarCopia(d: Bruto) {
  const g: Guardado = { ...d, teams: [...d.teams.entries()] };
  await rpc("snapshot_gravar", { p_dados: g });
}

async function lerCopia(): Promise<{ em: number; dado: Bruto } | null> {
  const r = await rpc<{ dados: Guardado; atualizado_em: string }[]>("snapshot_ler", {});
  const g = r?.[0]?.dados;
  if (!g || !Array.isArray(g.teams) || !Array.isArray(g.vendas)) return null;
  const em = Date.parse(r?.[0]?.atualizado_em ?? "");
  return { em: Number.isFinite(em) ? em : 0, dado: { ...g, teams: new Map(g.teams) } };
}

/**
 * Proteção contra cadastro vazio: se a Nekt devolver a tabela de corretores sem nenhuma linha (falha na carga dos usuários do Bitrix),
 * todas as vendas chegam como "Sem corretor" e as listas ficam vazias. Nesse caso usa, em ordem:
 * 1) o cadastro lido direto do Bitrix por um fluxo do n8n (a cada 1 hora): corretores e dono dos negócios recentes;
 *    se o negócio não estiver entre os recentes, tenta o dono pelo campo UF_CRM_655F5A5382A93 na Nekt;
 * 2) o último cadastro bom e o nome do corretor que já conhecíamos (por número do negócio).
 * Assim a cópia degradada nunca sobrescreve a boa.
 */
async function protegerCadastro(d: Bruto): Promise<Bruto> {
  if (d.dim.length > 0) return d;
  const sem = (l: string[]) => l[1] === "Sem corretor" || !l[1];
  const troca = (vendas: Bruto["vendas"], nomes: Map<string, string>) =>
    vendas.map((l) => {
      const n = sem(l) ? nomes.get(l[12]) : undefined;
      if (!n) return l;
      const c = l.slice();
      c[1] = n;
      return c;
    });
  let dim = d.dim;
  let vendas = d.vendas;
  // 1) Cadastro lido direto do Bitrix (fluxo n8n): cadastro dos corretores + dono de cada negócio.
  const cad = await rpc<{ dim: string[][]; nomes: Record<string, string>; negocios?: Record<string, string> }>("cadastro_ler", {}, true);
  if (cad && Array.isArray(cad.dim) && cad.dim.length > 0 && cad.nomes) {
    dim = cad.dim;
    vendas = troca(vendas, new Map(Object.entries(cad.negocios ?? {})));
    const ids = [...new Set(vendas.filter(sem).map((l) => l[12]).filter((x) => /^\d+$/.test(x)))];
    if (ids.length) {
      const r = await nektSql(
        `SELECT CAST(id AS varchar), CAST(uf_crm_655f5a5382a93 AS varchar) FROM nekt_trusted.bitrix_deals WHERE CAST(id AS varchar) IN (${ids.map((i) => `'${i}'`).join(",")})`,
      ).catch(() => null);
      if (r && !r.truncado) {
        const nomes = new Map<string, string>();
        for (const [id, uid] of r.linhas) {
          const n = cad.nomes[uid];
          if (n && n !== "Nakyta Lucca" && n !== "Franklin Espindola Neto") nomes.set(id, n);
        }
        vendas = troca(vendas, nomes);
      }
    }
  }
  // 2) O que ainda faltar: nome conhecido na última cópia boa (por número do negócio).
  const bom = (x?: Bruto | null) => !!x && x.dim.length > 0;
  const ant = bom(cache?.dado) ? cache!.dado : ((await lerCopia())?.dado ?? null);
  if (ant && bom(ant)) {
    if (dim.length === 0) dim = ant.dim;
    const nomes = new Map<string, string>();
    for (const l of ant.vendas) if (l[12] && l[1] && l[1] !== "Sem corretor") nomes.set(l[12], l[1]);
    vendas = troca(vendas, nomes);
  }
  return dim.length ? { ...d, dim, vendas } : d;
}

/** Busca na Nekt e grava a cópia no banco. Uma só busca por vez em cada instância. */
function renovar(): Promise<Bruto> {
  if (!voo) {
    voo = buscar()
      .then(protegerCadastro)
      .then(async (d) => {
        cache = { em: Date.now(), dado: d };
        await gravarCopia(d);
        return d;
      })
      .catch((e) => {
        proximaTentativa = Date.now() + RETENTA_MS;
        throw e;
      })
      .finally(() => {
        voo = null;
      });
  }
  return voo;
}

/** Renova em segundo plano, depois de responder à pessoa (ela nunca espera a Nekt). */
function renovarDepois() {
  if (voo || Date.now() < proximaTentativa) return;
  const t = renovar().catch(() => null);
  try {
    after(() => t);
  } catch {
    // fora de uma requisição: a busca segue sozinha
  }
}

/**
 * Dados do painel sem esperar a Nekt: usa a última leitura em memória ou, se a instância
 * acabou de subir, a cópia guardada no banco, e renova em segundo plano quando estiver velha.
 * Só espera a Nekt se nunca houve nenhuma cópia.
 */
async function bruto(): Promise<Bruto> {
  if (cache) {
    if (Date.now() - cache.em > TTL_MS) renovarDepois();
    return cache.dado;
  }
  if (!lendo) lendo = lerCopia().finally(() => { lendo = null; });
  const c = await lendo;
  if (c) {
    if (!cache) cache = c;
    if (Date.now() - c.em > TTL_MS) renovarDepois();
    return cache.dado;
  }
  return renovar();
}

/** Chamado na tela de login: deixa a cópia atualizada enquanto a pessoa digita a senha. */
export async function aquecerDados(): Promise<void> {
  try {
    if (cache && Date.now() - cache.em <= TTL_MS) return;
    if (!cache) {
      const c = await lerCopia();
      if (c) cache = c;
    }
    if (!cache || Date.now() - cache.em > TTL_MS) {
      if (Date.now() >= proximaTentativa) await renovar();
    }
  } catch {
    // aquecer é só uma ajuda
  }
}

/** Momento (ms) em que os dados que o painel mostra foram buscados na Nekt e gravados na cópia do banco. */
export async function momentoDados(): Promise<number> {
  await bruto();
  return cache?.em ?? 0;
}

/**
 * Botão "Atualizar dados": se a cópia tem mais de `idadeMax` ms, busca na Nekt agora e grava a cópia (uma busca por vez);
 * se é mais nova, só confirma o momento dela. Sempre deixa esta instância com a cópia mais recente do banco,
 * porque a próxima página pode ser servida por outra instância com memória mais antiga.
 */
export async function atualizarDadosAgora(idadeMax: number): Promise<{ em: number; buscou: boolean }> {
  await sincronizarDados();
  if (cache && Date.now() - cache.em < idadeMax) return { em: cache.em, buscou: false };
  await renovar();
  return { em: cache?.em ?? 0, buscou: true };
}

/** Traz para esta instância a cópia do banco, se for mais nova que a da memória. */
export async function sincronizarDados(): Promise<void> {
  const c = await lerCopia();
  if (c && (!cache || c.em > cache.em)) cache = c;
  if (!cache) await bruto();
}

function hojeSP(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date());
}

const num = (s: string) => {
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
};

/** Monta os dados que este usuário pode ver (nada além do escopo dele sai do servidor). */
export async function carregarDados(perfil: Perfil): Promise<Dados> {
  const vazio: Dados = { hoje: hojeSP(), atualizado: null, erro: null, teams: [], cors: [], vendas: [], metas: [], neg: [], fch: [], est: [], crit: [], pauta: [], pat: [], libs: [], ptl: null, etp: null, avend: [], aguard: [], prop: null, pri: null, at: null, atDesde: null };
  let b: Bruto;
  try {
    b = agruparHistorico(await bruto());
  } catch {
    return { ...vazio, erro: "indisponível" };
  }

  const ehDir = perfil.nivel === "diretoria";
  const ehGer = perfil.nivel === "gerente";
  const vertOk = (v: string) => perfil.vertical === "todas" || (perfil.vertical === "terceiros" ? v === "Terceiros" : v === "Lançamentos");
  const equipesUsuario = new Set(perfil.equipes.map((x) => String(x).toUpperCase()));

  // Equipes visíveis. Assistente vê todas (só para roletas), mas sem números de vendas.
  const visiveis = [...b.teams.entries()].filter(([id, t]) => (ehDir ? vertOk(t.vert) : ehGer ? equipesUsuario.has(id.toUpperCase()) : true));
  const teams = visiveis.map(([id, t]) => ({ id, nome: t.nome, vert: t.vert }));
  const idsVisiveis = new Set(teams.map((t) => t.id));
  const vertDe = new Map(teams.map((t) => [t.id, t.vert]));
  const mostraNumeros = ehDir || ehGer;

  // Corretores: pares (nome, equipe) vindos das vendas e do cadastro ativo.
  const cors: Dados["cors"] = [];
  const indice = new Map<string, number>();
  // Gerentes e diretores nunca entram em lista de corretor: quem aparece nas vendas fica marcado (g) para sumir das listas.
  const chefes = new Set(b.dim.filter((l) => /gerente|diretor/i.test(l[3] ?? "")).map((l) => l[0]));
  const garantir = (nome: string, team: string, vert?: string) => {
    if (!nome || !idsVisiveis.has(team)) return -1;
    const v = vert ?? (vertDe.get(team) as string);
    const k = nome + "|" + team + "|" + v;
    let ix = indice.get(k);
    if (ix === undefined) {
      ix = cors.length;
      indice.set(k, ix);
      cors.push(chefes.has(nome) ? { id: "c" + ix, i: ix, nome, team, vert: v, g: 1 } : { id: "c" + ix, i: ix, nome, team, vert: v });
    }
    return ix;
  };
  const porUsuario = new Map<string, number>();
  // Corretor ativo no cadastro de hoje: o resto (saiu ou mudou de equipe) recebe `ina`. A marca vale só para as telas de
  // Desempenho e listas de corretor; no BI e no Início a venda continua na equipe e no corretor onde aconteceu.
  const doCadastro = new Set<number>();
  for (const l of b.dim) {
    if (chefes.has(l[0]) || (l[4] !== undefined && l[4] !== "true")) continue;
    const ix = garantir(l[0], l[1]);
    if (ix >= 0) doCadastro.add(ix);
    if (ix >= 0 && l[2]) porUsuario.set(l[2], ix);
  }
  // Corretores inativos hoje que têm negócios/agenciamentos nos dados: entram marcados (ina) para que os leads, propostas e
  // agenciamentos deles contem no mês em que estavam ativos. Só aparecem no Desempenho nos períodos em que tiveram atividade.
  const comDados = new Set<string>();
  if (b.eq) for (const rs of [b.eq.neg, b.eq.fch, b.eq.avend ?? [], b.eq.prop ?? [], b.eq.pri ?? []]) for (const r of rs) comDados.add(r[0]);
  for (const l of b.dim) {
    if (chefes.has(l[0]) || l[4] === undefined || l[4] === "true" || !comDados.has(l[2])) continue;
    // Equipe extinta: no painel ela é "ANT-CÓDIGO-T/L" (ver historico.ts).
    const eqId = [l[1], `ANT-${(l[1] ?? "").toUpperCase()}-T`, `ANT-${(l[1] ?? "").toUpperCase()}-L`].find((x) => idsVisiveis.has(x)) ?? l[1];
    const ix = garantir(l[0], eqId);
    if (ix < 0) continue;
    if (!doCadastro.has(ix) && !cors[ix].g) cors[ix].ina = 1;
    if (l[2] && !porUsuario.has(l[2])) porUsuario.set(l[2], ix);
  }

  const vendas: Dados["vendas"] = [];
  if (mostraNumeros) {
    // Gerente vê todas as vendas dos corretores que estão hoje na equipe dele, mesmo que a venda tenha sido registrada em outra
    // equipe (corretor que mudou de agência) ou em imóvel de SPE/terreno (fora do BI). Nesses casos a venda entra na equipe atual
    // do corretor e, sem natureza de Terceiros/Lançamentos, na vertical dessa equipe.
    const doGerente = new Map<string, string>();
    if (ehGer) {
      for (const l of b.dim) {
        if (chefes.has(l[0]) || (l[4] !== undefined && l[4] !== "true")) continue;
        const eq = (l[1] ?? "").toUpperCase();
        if (equipesUsuario.has(eq) && idsVisiveis.has(l[1])) doGerente.set(l[0], l[1]);
      }
    }
    for (const l of b.vendas) {
      const meu = ehGer ? doGerente.get(l[1] ?? "") : undefined;
      const vn = verticalDaNatureza(l[11] ?? "") ?? (meu ? (vertDe.get(meu) ?? null) : null);
      if (!vn || (ehDir && !vertOk(vn))) continue;
      const ix = garantir(l[1] || "Sem corretor", idsVisiveis.has(l[8]) ? l[8] : (meu ?? l[8]), vn);
      if (ix < 0) continue;
      if (!doCadastro.has(ix) && !cors[ix].g) cors[ix].ina = 1;
      vendas.push([l[0], ix, l[2], l[3], l[4], l[5], num(l[6]), num(l[7]), l[12] ?? "", l[13] ?? "", l[14] ?? "", l[15] ?? "", l[16] ?? "", l[17] ?? ""]);
    }
  }
  const metas: Dados["metas"] = [];
  if (mostraNumeros) {
    const soma = new Map<string, [string, string, number, number]>();
    // fact_metas_painel: [ano, mês, equipe, meta, supermeta]; reserva fact_metas_equipes: [ano, mês, equipe, nome, vert, meta, supermeta]
    const fonte = b.metasPainel ?? b.metas;
    const [ia, ib] = b.metasPainel ? [3, 4] : [5, 6];
    for (const l of fonte) {
      if (!idsVisiveis.has(l[2])) continue;
      const mes = `${l[0]}-${l[1].padStart(2, "0")}`;
      const k = mes + "|" + l[2];
      const x = soma.get(k) ?? [mes, l[2], 0, 0];
      x[2] += num(l[ia]);
      x[3] += num(l[ib]);
      soma.set(k, x);
    }
    metas.push(...soma.values());
  }
  // Venda feita em equipe que hoje não existe (ANT-) por corretor que está ativo numa equipe atual: no Desempenho conta para a
  // equipe atual dele (a tela esconde as equipes extintas); no BI continua na equipe da época.
  const porNome = new Map<string, number>();
  for (const ix of doCadastro) if (!cors[ix].g && !cors[ix].team.startsWith("ANT-")) porNome.set(cors[ix].nome, ix);
  // Vale para qualquer equipe anterior (extinta ou não): na análise do corretor entram as vendas feitas em agências onde ele já esteve.
  const mapAnt: Record<number, number> = {};
  cors.forEach((c, ix) => {
    if (!doCadastro.has(ix) && !c.g) {
      const atual = porNome.get(c.nome);
      if (atual !== undefined) mapAnt[ix] = atual;
    }
  });
  // Comissões por venda: só para negócios que aparecem em `vendas`; o agenciador vira o índice do corretor (cadastro de hoje).
  let cm: Dados["cm"];
  if (mostraNumeros && b.com) {
    const naLista = new Set(vendas.map((v) => v[8]));
    cm = {};
    for (const l of b.com) {
      if (!naLista.has(l[0])) continue;
      const cv = num(l[1]);
      const ca = num(l[2]);
      const ag = l[3] ? (porUsuario.get(l[3]) ?? -1) : -1;
      if (cv || ca) cm[l[0]] = [cv, ca, ag];
    }
  }
  const out: Dados = { hoje: hojeSP(), atualizado: b.atualizado, erro: null, teams, cors, vendas, metas, neg: [], fch: [], est: [], crit: [], pauta: [], pat: [], libs: [], ptl: null, etp: null, avend: [], aguard: [], prop: null, pri: null, at: null, atDesde: null, mapAnt, cm };
  if (mostraNumeros && b.eq) montarEquipe(out, b.eq, porUsuario, idsVisiveis, (i) => cors[i]?.team ?? "");
  return out;
}

function montarEquipe(out: Dados, e: Equipe, porUsuario: Map<string, number>, equipesVisiveis: Set<string>, equipeDe: (i: number) => string) {
  const ix = (u: string) => porUsuario.get(u) ?? -1;
  const empacotar = (linhas: string[][]) => {
    const r: [number, number, string][] = [];
    for (const l of linhas) {
      const c = ix(l[0]);
      if (c >= 0) r.push([c, num(l[1]), l[2]]);
    }
    return r;
  };
  out.neg = empacotar(e.neg);
  out.fch = empacotar(e.fch);
  out.est = empacotar(e.est);
  out.avend = empacotar(e.avend ?? []);
  for (const l of e.aguard ?? []) {
    const c = ix(l[2]);
    if (c >= 0) out.aguard.push([l[0], l[1], c, num(l[3]), num(l[4]), l[5]]);
  }
  out.prop = e.prop ? empacotar(e.prop) : null;
  out.pri = e.pri ? empacotar(e.pri) : null;
  out.at = e.at ? empacotar(e.at) : null;
  out.atDesde = e.atDesde ?? null;
  for (const l of e.crit) {
    const c = ix(l[2]);
    if (c >= 0) out.crit.push([num(l[0]), l[1], c, num(l[3]), num(l[4])]);
  }
  const venda = new Map(e.venda.map((l) => [l[0], [num(l[1]), num(l[2])] as [number, number]]));
  for (const l of e.pauta) {
    const c = ix(l[0]);
    if (c < 0) continue;
    const v = venda.get(l[0]) ?? [0, 0];
    out.pauta.push([c, num(l[1]), num(l[2]), num(l[3]), num(l[4]), num(l[5]), l[6], l[7], v[1], v[0], num(l[8])]);
  }
  for (const l of e.pat) {
    const c = ix(l[2]);
    if (c >= 0) out.pat.push([l[0], l[1], c, l[3], num(l[4]), ]);
  }
  if (e.ptl) {
    out.ptl = [];
    for (const l of e.ptl) {
      const ags = (l[9] ?? "").split(",").filter(Boolean).map(ix).filter((c) => c >= 0);
      if (ags.length) out.ptl.push([l[0], l[1], l[2], l[3], l[4], l[5], l[6], l[7], l[8], ags, l[10] ?? "NEW"]);
    }
  }
  if (e.etp) {
    out.etp = [];
    for (const l of e.etp) {
      const c = ix(l[0]);
      if (c >= 0) out.etp.push([c, l[1]]);
    }
  }
  const visiveis = new Set([...equipesVisiveis].map((x) => x.toUpperCase()));
  for (const l of e.libs) {
    const ags = (l[5] ?? "").split(",").filter(Boolean).map(ix);
    // O agenciamento conta para a equipe do agenciador principal (o primeiro); co-agenciador não conta para a equipe dele.
    const eqP = ags[0] !== undefined && ags[0] >= 0 ? equipeDe(ags[0]) : "";
    const eq = (eqP && !eqP.startsWith("ANT-") ? eqP : codigoAgencia(l[6] ?? "")).toUpperCase();
    if (!visiveis.has(eq)) continue;
    out.libs.push([l[0], l[1], l[2], l[3], num(l[4]), ags[0] ?? -1, ags.slice(1).filter((x) => x >= 0), eq]);
  }
}
