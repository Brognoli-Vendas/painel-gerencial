import { exigirSessao } from "@/lib/sessao";
import { carregarDados } from "@/lib/dados";
import { nektSql } from "@/lib/nekt";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const LIMITE = 800;
const LIMITE_EQ = 6000; // lista da equipe: todas as equipes do filtro
// Mesmas definições de lib/dados.ts (contagem "Imóveis em pauta"): se mudarem lá, mudam aqui.
const PAUTA = "nekt_trusted.bitrix_spa_1046";
const CADASTRO_OK =
  "(coalesce(length(ufcrm10descricao),0) > 0 AND coalesce(ufcrm10iptu,'') <> '' AND coalesce(ufcrm10valorvenda_2,0) > 0 " +
  "AND coalesce(cardinality(ufcrm10proprietarios),0) > 0 AND (coalesce(ufcrm10tipo,'') <> '23690' OR coalesce(ufcrm10condominio,'') <> ''))";
const DIAS_PAUTA = "date_diff('day', coalesce(ufcrm10liberadoempauta, createdtime), now())";
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json", "cache-control": "private, no-store" } });

type Resultado = { rows: string[][]; mais: boolean; lim: number };
const GUARDADO = new Map<string, { em: number; dado?: Resultado; voo?: Promise<Resultado> }>();
const VALIDADE_MS = 3 * 60_000;

/**
 * Imóveis em pauta de um corretor (aba Gestão de pauta da tela do corretor): os mesmos imóveis que entram na contagem
 * "Imóveis em pauta" (etapa Imóveis em pauta, corretor entre os agenciadores), um por linha, com o que falta no cadastro.
 * O servidor só atende corretores que a pessoa já enxerga no painel.
 */
export async function GET(req: Request) {
  const { perfil, permissoes } = await exigirSessao();
  if (permissoes["equipe-desempenho"] !== true && permissoes["pauta-gestao"] !== true) return json({ erro: "sem permissão" }, 403);
  const u = new URL(req.url).searchParams;
  const nome = (u.get("n") ?? "").slice(0, 120);
  const equipe = (u.get("t") ?? "").slice(0, 40);
  const equipes = (u.get("ts") ?? "").split(",").map((x) => x.trim().slice(0, 40)).filter(Boolean).slice(0, 60);
  if (!equipes.length && (!nome || !equipe)) return json({ erro: "pedido inválido" }, 400);
  const dadosEscopo = await carregarDados(perfil);
  try {
    if (equipes.length) {
      // lista da equipe: só equipes que a pessoa já enxerga no painel
      const vistas = new Set(dadosEscopo.cors.filter((c) => !c.g).map((c) => c.team));
      if (!equipes.every((t) => vistas.has(t))) return json({ erro: "equipe fora do seu escopo" }, 403);
      return json(await buscarEquipes([...new Set(equipes)].sort()));
    }
    if (!dadosEscopo.cors.some((c) => c.nome === nome && c.team === equipe && !c.g)) return json({ erro: "corretor fora do seu escopo" }, 403);
    return json(await buscar([nome, equipe].join("|"), nome, equipe));
  } catch {
    return json({ erro: "indisponível" }, 502);
  }
}

const q = (x: string) => x.replace(/'/g, "''");
const COLUNAS =
  `CAST(id AS varchar), substr(coalesce(ufcrm10titulo, title, ''), 1, 80), trim(concat(coalesce(ufcrm10bairro,''), ', ', coalesce(ufcrm10cidade,''))), ` +
  `CAST(coalesce(ufcrm10valorvenda_2,0) AS varchar), CAST(date(updatedtime) AS varchar), CAST(${DIAS_PAUTA} AS varchar), ` +
  `CAST(date_diff('day', updatedtime, now()) AS varchar), CASE WHEN coalesce(cardinality(ufcrm10proprietarios),0) = 0 THEN '1' ELSE '0' END, ` +
  `CASE WHEN ${CADASTRO_OK} THEN '1' ELSE '0' END`;

/** Todos os imóveis em pauta das equipes pedidas, uma linha por imóvel e corretor: [..., corretor, equipe]. */
function buscarEquipes(equipes: string[]): Promise<Resultado> {
  const chave = "EQ|" + equipes.join(",");
  const g = GUARDADO.get(chave);
  if (g?.dado && Date.now() - g.em < VALIDADE_MS) return Promise.resolve(g.dado);
  if (g?.voo) return g.voo;
  if (GUARDADO.size > 300) GUARDADO.clear();
  const lista = equipes.map((e) => `'${q(e)}'`).join(",");
  const voo = nektSql(
    `SELECT ${COLUNAS}, d.corretor_nome, d.equipe_nome ` +
      `FROM ${PAUTA} CROSS JOIN UNNEST(ufcrm10agenciador) AS ag(uag) ` +
      `JOIN (SELECT DISTINCT CAST(user_id AS varchar) AS uid, corretor_nome, equipe_nome FROM nekt_service.dim_corretores_equipe WHERE equipe_nome IN (${lista}) AND CAST(active AS varchar) = 'true') d ON CAST(uag AS varchar) = d.uid ` +
      `WHERE stageid = 'DT1046_20:NEW' AND coalesce(cardinality(ufcrm10agenciador),0) > 0 ` +
      `ORDER BY ${DIAS_PAUTA} DESC LIMIT ${LIMITE_EQ}`,
  ).then(
    (r) => {
      const dado = { rows: r.linhas, mais: r.truncado || r.linhas.length >= LIMITE_EQ, lim: r.truncado ? r.linhas.length : LIMITE_EQ };
      GUARDADO.set(chave, { em: Date.now(), dado });
      return dado;
    },
    (e) => {
      GUARDADO.delete(chave);
      throw e;
    },
  );
  GUARDADO.set(chave, { em: Date.now(), voo });
  return voo;
}

/** [código, título, bairro e cidade, valor de venda, última atualização (dia), dias em pauta, dias sem atualização, sem proprietário (1/0), cadastro completo (1/0)] */
function buscar(chave: string, nome: string, equipe: string): Promise<Resultado> {
  const g = GUARDADO.get(chave);
  if (g?.dado && Date.now() - g.em < VALIDADE_MS) return Promise.resolve(g.dado);
  if (g?.voo) return g.voo;
  if (GUARDADO.size > 300) GUARDADO.clear();
  const voo = nektSql(
    `SELECT ${COLUNAS} ` +
      `FROM ${PAUTA} CROSS JOIN UNNEST(ufcrm10agenciador) AS ag(uag) WHERE stageid = 'DT1046_20:NEW' AND coalesce(cardinality(ufcrm10agenciador),0) > 0 ` +
      `AND CAST(uag AS varchar) IN (SELECT DISTINCT CAST(user_id AS varchar) FROM nekt_service.dim_corretores_equipe WHERE corretor_nome = '${q(nome)}' AND equipe_nome = '${q(equipe)}' AND CAST(active AS varchar) = 'true') ` +
      `ORDER BY ${DIAS_PAUTA} DESC LIMIT ${LIMITE}`,
  ).then(
    (r) => {
      const dado = { rows: r.linhas, mais: r.truncado || r.linhas.length >= LIMITE, lim: r.truncado ? r.linhas.length : LIMITE };
      GUARDADO.set(chave, { em: Date.now(), dado });
      return dado;
    },
    (e) => {
      GUARDADO.delete(chave);
      throw e;
    },
  );
  GUARDADO.set(chave, { em: Date.now(), voo });
  return voo;
}
