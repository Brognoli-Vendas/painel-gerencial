import { after } from "next/server";
import { createHash } from "node:crypto";
import { exigirSessao } from "@/lib/sessao";
import { carregarDados } from "@/lib/dados";
import { nektSql } from "@/lib/nekt";
import { rpcSegredo } from "@/lib/rpc-segredo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json", "cache-control": "private, no-store" } });

/** Agências (lojas) liberadas para solicitar reativação (14/12/2026): Campeche, Ingleses e Centro. Nomes como estão no cadastro de empreendimentos. */
const AGENCIA: Record<string, string> = {
  campeche: "Filial - Loja Campeche",
  ingleses: "Filial - Loja Ingleses",
  centro: "Filial - Loja Centro",
};

/** Agência da equipe pelo nome (Borda e nomes sem correspondência ficam de fora). */
function agenciaDaEquipe(nome: string): string | null {
  const n = nome.toLowerCase();
  if (/borda/.test(n)) return null;
  for (const [k, v] of Object.entries(AGENCIA)) if (n.includes(k)) return v;
  return null;
}

const DT = /^\d{4}-\d{2}-\d{2}$/;
const hojeSP = () => new Date(Date.now() - 3 * 3600_000).toISOString().slice(0, 10);
const somaDias = (d: string, n: number) => new Date(new Date(d + "T12:00:00Z").getTime() + n * 86400_000).toISOString().slice(0, 10);

type Cfg = Record<string, string>;
async function config(): Promise<Cfg> {
  return (await rpcSegredo<Cfg>("re_config", {})) ?? {};
}

function fimPrevisto(ini: string, dias: number, feriados: string[]): string {
  let d = ini, c = 0, r = ini;
  while (c < dias) {
    const w = new Date(d + "T12:00:00Z").getUTCDay();
    if (w > 0 && w < 6 && !feriados.includes(d)) { c++; r = d; }
    d = somaDias(d, 1);
  }
  return r;
}

const sqlLit = (s: string) => "'" + s.replace(/'/g, "''") + "'";

/** Escopo da pessoa: agências das equipes de Lançamentos que ela enxerga. A macrorregião é só um filtro dentro dos empreendimentos dessas agências. */
async function escopo() {
  const { perfil, permissoes } = await exigirSessao();
  if (permissoes["equipe-reativacao"] !== true) return null;
  const dados = await carregarDados(perfil);
  const equipes = dados.teams.filter((t) => t.vert === "Lançamentos");
  const ags = new Set<string>();
  const nomesAg: Record<string, string[]> = {};
  for (const t of equipes) {
    const ag = agenciaDaEquipe(t.nome);
    if (!ag) continue;
    ags.add(ag);
    (nomesAg[ag] ||= []).push(t.nome);
  }
  const todas = perfil.nivel === "diretoria";
  return { perfil, ags: [...ags].sort(), nomesAg, todas, solicitar: permissoes["act-reat"] === true || permissoes["act-apv"] === true };
}

/** Macrorregiões usadas nas solicitações feitas antes da troca do filtro (14/12/2026); mantêm a lista visível. */
const MACROS_ANTIGAS = ["Região Central da Ilha", "Região Leste e Sul da Ilha", "Região Norte da Ilha"];
/** Macrorregiões que não são opção de busca (pedido de 14/12/2026). */
const MACROS_FORA = ["Região Norte de SC"];
/** Opção coringa do campo Empreendimento no Bitrix (sem produto real): nunca aparece na lista nem entra nas buscas (pedido de 14/12/2026). */
const SEM_PRODUTO = "EMPREENDIMENTO ZERO";

const CHAVE = (x: string) => `lower(regexp_replace(normalize(${x}, NFD),'\\p{M}',''))`;
/** Opções do campo Empreendimento do negócio que têm outro nome no cadastro de empreendimentos. */
const ALIAS =
  "CASE i.value WHEN 'Aman Residence' THEN 'Aman' WHEN 'Natura' THEN 'Natura Home Design' WHEN 'Summer Park' THEN 'Summer Park Residence' WHEN 'Vergê' THEN 'Vergê Campeche' ELSE i.value END";

/** Empreendimentos do cadastro (SPA) das agências, opcionalmente de uma macrorregião. */
const sqlSpa = (ags: string[], macro: string | null) =>
  `SELECT DISTINCT ${CHAVE("nome")} k, macroregiao m` + (macro ? "" : ", agencia_responsavel_empreendimento ag") + ` FROM "nekt_service"."cadastro_de_empreendimento" ` +
  `WHERE agencia_responsavel_empreendimento IN (${ags.map(sqlLit).join(",")}) AND coalesce(macroregiao,'')<>'' ` + (macro ? `AND macroregiao=${sqlLit(macro)}` : "");

const sqlDealEmp = `(SELECT it.id AS id, it.value AS value FROM "nekt_trusted"."bitrix_deal_fields" f CROSS JOIN UNNEST(f.items) AS t(it) WHERE upper(f.id)='UF_CRM_657C9B80DE75E' AND it.value<>'${SEM_PRODUTO}')`;

/** Contatos inativos com negócio perdido (Vendas/Lançamentos) em empreendimentos da agência na macrorregião, no período de perda. */
function sqlBase(ags: string[], macro: string, de: string, ate: string, emps: string[] | null) {
  const filtroEmp = emps ? `AND i.value IN (${emps.map(sqlLit).join(",")})` : "";
  return (
    `SELECT CAST(d.contact_id AS VARCHAR) contato, CAST(d.id AS VARCHAR) deal, i.value emp, date(d.closedate) dt ` +
    `FROM "nekt_trusted"."bitrix_deals" d ` +
    `JOIN "nekt_trusted"."bitrix_contacts" c ON CAST(c.id AS VARCHAR)=CAST(d.contact_id AS VARCHAR) ` +
    `JOIN ${sqlDealEmp} i ON i.id=CAST(d.uf_crm_657c9b80de75e AS VARCHAR) ` +
    `JOIN (${sqlSpa(ags, macro)}) s ON s.k=${CHAVE(ALIAS)} ` +
    `WHERE d.stage_semantic_id='F' AND d.category_id='7' AND c.uf_crm_1723063891=6006 AND d.contact_id IS NOT NULL ` +
    `AND date(d.closedate) BETWEEN date '${de}' AND date '${ate}' ${filtroEmp}`
  );
}

/** Um contato por linha (o negócio perdido mais recente dele na busca). */
const UM_POR_CONTATO = (base: string) =>
  `SELECT contato, deal, emp FROM (SELECT b.*, row_number() OVER (PARTITION BY contato ORDER BY dt DESC, deal DESC) rn FROM (${base}) b) WHERE rn=1`;

/** Cache no banco (vale para todas as instâncias do servidor): a Nekt leva alguns segundos por consulta. */
async function cacheLer<T>(chave: string): Promise<{ valor: T; idade: number } | null> {
  const r = await rpcSegredo<{ valor: T; idade: number } | null>("re_cache_ler", { p_chave: chave }, 5_000);
  return r && r.valor != null ? r : null;
}
const cacheGravar = (chave: string, valor: unknown) => rpcSegredo<boolean>("re_cache_gravar", { p_chave: chave, p_valor: valor }, 8_000);

/** Quantidade real de contatos por empreendimento (a Nekt só devolve 1000 linhas por consulta, por isso a contagem é feita na consulta). */
async function contagem(ags: string[], macro: string, de: string, ate: string, emps: string[] | null): Promise<[string, number][]> {
  const chave = "c2:" + createHash("sha1").update([ags.join(","), macro, de, ate, (emps ?? []).slice().sort().join("|")].join("#")).digest("hex");
  const c = await cacheLer<[string, number][]>(chave);
  if (c && c.idade < 20 * 60) return c.valor;
  const r = await nektSql(`SELECT emp, count(*) c FROM (${UM_POR_CONTATO(sqlBase(ags, macro, de, ate, emps))}) GROUP BY emp ORDER BY c DESC`);
  const out = r.linhas.map((l) => [l[0], Number(l[1])] as [string, number]);
  await cacheGravar(chave, out);
  return out;
}

type Fila = { contato_id: string; deal_id: string; empreendimento: string }[];

/** Os primeiros `limite` contatos e o total da base, numa só consulta por página de 1000 (limite da Nekt); páginas extras em paralelo. */
async function contatos(ags: string[], macro: string, de: string, ate: string, emps: string[] | null, limiteDe: () => Promise<number>): Promise<{ fila: Fila; total: number; limite: number }> {
  const base = `SELECT contato, deal, emp, count(*) OVER () total FROM (${UM_POR_CONTATO(sqlBase(ags, macro, de, ate, emps))}) ORDER BY emp, contato`;
  const [r, limite] = await Promise.all([nektSql(`${base} LIMIT 1000`), limiteDe()]);
  const total = r.linhas.length ? Number(r.linhas[0][3]) : 0;
  const alvo = Math.min(total, limite);
  const linhas = r.linhas.slice(0, alvo);
  const extras: number[] = [];
  for (let o = 1000; o < alvo; o += 1000) extras.push(o);
  const mais = await Promise.all(extras.map((o) => nektSql(`${base} OFFSET ${o} LIMIT ${Math.min(1000, alvo - o)}`)));
  for (const m of mais) linhas.push(...m.linhas);
  return { fila: linhas.map((l) => ({ contato_id: l[0], deal_id: l[1], empreendimento: l[2] })), total, limite };
}

type Emps = Record<string, [string, number][]>;
/** Por agência e macrorregião: empreendimentos do cadastro que têm negócios perdidos com contato inativo, com a quantidade de contatos. */
type Mapa = Record<string, Emps>;
async function calcularMapa(): Promise<Mapa> {
  const r = await nektSql(
    `SELECT s.ag, s.m, i.value e, count(DISTINCT d.contact_id) c FROM "nekt_trusted"."bitrix_deals" d ` +
      `JOIN "nekt_trusted"."bitrix_contacts" ct ON CAST(ct.id AS VARCHAR)=CAST(d.contact_id AS VARCHAR) ` +
      `JOIN ${sqlDealEmp} i ON i.id=CAST(d.uf_crm_657c9b80de75e AS VARCHAR) ` +
      `JOIN (${sqlSpa(Object.values(AGENCIA), null)}) s ON s.k=${CHAVE(ALIAS)} ` +
      `WHERE d.stage_semantic_id='F' AND d.category_id='7' AND ct.uf_crm_1723063891=6006 AND d.contact_id IS NOT NULL ` +
      `GROUP BY 1,2,3 ORDER BY 1,2,4 DESC`,
  );
  const dado: Mapa = {};
  for (const l of r.linhas) ((dado[l[0]] ||= {})[l[1]] ||= []).push([l[2], Number(l[3])]);
  return dado;
}

/** Junta as agências da pessoa: macrorregião -> empreendimentos (sem repetir), macrorregiões com mais contatos primeiro. */
function visao(mapa: Mapa, ags: string[]): Emps {
  const tmp: Record<string, Map<string, number>> = {};
  for (const ag of ags) for (const [m, lista] of Object.entries(mapa[ag] ?? {})) if (!MACROS_FORA.includes(m)) for (const [n, q] of lista) { const mm = (tmp[m] ||= new Map()); mm.set(n, Math.max(mm.get(n) ?? 0, q)); }
  const tot = (m: string) => [...tmp[m].values()].reduce((x, y) => x + y, 0);
  return Object.fromEntries(Object.keys(tmp).sort((a, b) => tot(b) - tot(a)).map((m) => [m, [...tmp[m].entries()].sort((a, b) => b[1] - a[1])]));
}

/** Lista de empreendimentos: sai do cache do banco na hora; se estiver velha (6 h), renova em segundo plano sem a pessoa esperar. */
let memo: { em: number; dado: Mapa } | null = null;
async function empreendimentos(): Promise<Mapa> {
  if (memo && Date.now() - memo.em < 10 * 60_000) return memo.dado;
  const renovar = async () => {
    const d = await calcularMapa();
    memo = { em: Date.now(), dado: d };
    await cacheGravar("mapa2", d);
    return d;
  };
  const c = await cacheLer<Mapa>("mapa2");
  if (c) {
    memo = { em: Date.now(), dado: c.valor };
    if (c.idade > 6 * 3600) after(() => renovar().then(() => undefined, () => undefined));
    return c.valor;
  }
  return renovar();
}

type Sol = { codigo: string; criada_em: string; equipe: string | null; macro: string; tipo_busca: string; empreendimentos: string[]; inicio_envio: string; fim_previsto: string | null; destino: string; qtd_base: number; qtd_enviada: number; status: string; cancelada_por: string | null; cancelada_em: string | null; motivo_cancelamento: string | null };

export async function GET() {
  const e = await escopo();
  if (!e) return json({ erro: "sem permissão" }, 403);
  const mapa = await empreendimentos().catch(() => null);
  if (!mapa) return json({ erro: "base indisponível" }, 502);
  const emps = visao(mapa, e.ags);
  const macros = Object.keys(emps);
  const [sols, cfg] = await Promise.all([
    rpcSegredo<Sol[]>("re_listar", { p_macros: [...new Set([...macros, ...MACROS_ANTIGAS])], p_todas: e.todas }),
    config(),
  ]);
  const nomes: Record<string, string[]> = {};
  for (const m of macros) nomes[m] = e.ags.filter((ag) => (mapa[ag] ?? {})[m]).flatMap((ag) => e.nomesAg[ag] ?? []);
  return json({
    macros,
    nomes,
    emps,
    solicitacoes: sols ?? [],
    pode: e.solicitar,
    pausado: cfg.pausado === "sim",
    modo: cfg.modo ?? "sombra",
  });
}

type Corpo = {
  acao?: string; tipo?: string; macro?: string; emps?: string[]; de?: string; ate?: string; ini?: string; dest?: string; codigo?: string; motivo?: string;
};

export async function POST(req: Request) {
  const e = await escopo();
  if (!e) return json({ erro: "sem permissão" }, 403);
  let c: Corpo;
  try { c = (await req.json()) as Corpo; } catch { return json({ erro: "pedido inválido" }, 400); }

  if (c.acao === "cancelar") {
    if (!e.solicitar) return json({ erro: "sem permissão para cancelar" }, 403);
    const motivo = (c.motivo ?? "").trim();
    if (!c.codigo || !/^RE-\d+$/.test(c.codigo) || !motivo) return json({ erro: "informe o motivo" }, 400);
    const ok = await rpcSegredo<boolean>("re_cancelar", { p_codigo: c.codigo, p_por: e.perfil.nome, p_motivo: motivo.slice(0, 1000), p_macros: [...new Set([...Object.keys(visao((await empreendimentos().catch(() => ({}))) as Mapa, e.ags)), ...MACROS_ANTIGAS])], p_todas: e.todas });
    return ok ? json({ ok: true }) : json({ erro: "não foi possível cancelar (já encerrada ou fora do seu escopo)" }, 409);
  }

  if (c.acao !== "estimar" && c.acao !== "solicitar") return json({ erro: "ação inválida" }, 400);
  const macro = c.macro ?? "";
  let mapa: Mapa;
  try { mapa = await empreendimentos(); } catch { return json({ erro: "base indisponível" }, 502); }
  const vis = visao(mapa, e.ags);
  if (!(macro in vis)) return json({ erro: "macrorregião fora do seu escopo" }, 403);
  const de = c.de ?? "", ate = c.ate ?? "", ini = c.ini ?? "";
  const hoje = hojeSP();
  if (!DT.test(de) || !DT.test(ate) || de > ate) return json({ erro: "período dos perdidos inválido" }, 400);
  if (ate > somaDias(hoje, -60)) return json({ erro: "Perdidos até aceita no máximo 60 dias antes de hoje" }, 400);
  const tipo = c.tipo === "emp" ? "emp" : "macro";
  let lista: string[] | null = null;
  if (tipo === "emp") {
    const validos = new Set((vis[macro] ?? []).map((x) => x[0]));
    lista = (c.emps ?? []).filter((n) => validos.has(n));
    if (!lista.length) return json({ erro: "escolha ao menos um empreendimento" }, 400);
  }

  const dest = c.dest === "Roleta diária" ? "Roleta diária" : "Gerente";
  const calc = (cfg: Cfg) => {
    const tetoG = Number(cfg.teto_gerente_dia ?? 100), tetoC = Number(cfg.teto_por_corretor_roleta ?? 50);
    const corPrev = Number(cfg.corretores_previsao ?? 6);
    const cota = dest === "Gerente" ? tetoG : tetoC * corPrev;
    const maxDias = Number(cfg.max_dias_uteis ?? 10);
    return { cota, maxDias, limite: cota * maxDias, feriados: (cfg.feriados ?? "").split(",").filter(Boolean) };
  };
  const inicio = DT.test(ini) && ini >= hoje ? ini : somaDias(hoje, 1);
  const prazo = (total: number, k: ReturnType<typeof calc>) => {
    const dias = Math.min(k.maxDias, Math.max(1, Math.ceil(total / k.cota)));
    return { dias, fim: fimPrevisto(inicio, dias, k.feriados) };
  };

  if (c.acao === "estimar") {
    let porEmp: [string, number][], cfg: Cfg;
    try { [porEmp, cfg] = await Promise.all([contagem(e.ags, macro, de, ate, lista), config()]); } catch { return json({ erro: "Nekt indisponível" }, 502); }
    const k = calc(cfg);
    const total = porEmp.reduce((x, y) => x + y[1], 0);
    return json({ total, porEmp, ...prazo(total, k), cota: k.cota, limite: k.limite });
  }

  // solicitar
  if (!e.solicitar) return json({ erro: "sem permissão para solicitar" }, 403);
  const cfg = await config();
  if (cfg.pausado === "sim") return json({ erro: "Reativação pausada pela administração" }, 423);
  const k = calc(cfg);
  let res;
  try { res = await contatos(e.ags, macro, de, ate, lista, async () => k.limite); } catch { return json({ erro: "Nekt indisponível" }, 502); }
  const { fila, total } = res;
  if (!fila.length) return json({ erro: "a busca não encontrou contatos" }, 422);
  const { fim } = prazo(total, k);
  const equipe = e.ags.filter((ag) => (mapa[ag] ?? {})[macro]).flatMap((ag) => e.nomesAg[ag] ?? [])[0] ?? null;
  const r = await rpcSegredo<{ id: number; codigo: string }[]>("re_criar", {
    p_sol: {
      usuario_id: e.perfil.id, usuario_nome: e.perfil.nome, equipe, macro, tipo_busca: tipo, empreendimentos: lista ?? [],
      perdidos_de: de, perdidos_ate: ate, inicio_envio: inicio, fim_previsto: fim, destino: dest,
    },
    p_contatos: fila,
  }, 45_000);
  const novo = Array.isArray(r) ? r[0] : null;
  if (!novo) return json({ erro: "não foi possível registrar a solicitação" }, 500);
  return json({ ok: true, codigo: novo.codigo, qtd: fila.length, truncada: fila.length < total, fim });
}
