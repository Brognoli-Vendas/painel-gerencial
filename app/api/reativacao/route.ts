import { exigirSessao } from "@/lib/sessao";
import { carregarDados } from "@/lib/dados";
import { nektSql } from "@/lib/nekt";
import { rpcSegredo } from "@/lib/rpc-segredo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json", "cache-control": "private, no-store" } });

/** Macrorregião (rótulo do painel) -> id do campo no Bitrix. Mesma regra de nomes da tela. */
const MACRO_ID: Record<string, number> = {
  "Região Central da Ilha": 753,
  "Região Continental": 755,
  "Região Continental de Florianópolis": 683,
  "Região Leste e Sul da Ilha": 687,
  "Região Norte da Ilha": 2203,
  "Região Universitária": 685,
};

/** Regiões liberadas para solicitar reativação (14/12/2026): Campeche, Ingleses e Centro. As demais ficam bloqueadas até nova liberação. */
const LIBERADAS = new Set<string>(["Região Leste e Sul da Ilha", "Região Norte da Ilha", "Região Central da Ilha"]);

/** Nome da equipe -> macrorregião. Borda e nomes sem correspondência ficam de fora. */
function macroDaEquipe(nome: string): string | null {
  const n = nome.toLowerCase();
  if (/borda/.test(n)) return null;
  if (/campeche/.test(n)) return "Região Leste e Sul da Ilha";
  if (/ingleses/.test(n)) return "Região Norte da Ilha";
  if (/trindade/.test(n)) return "Região Universitária";
  if (/centro/.test(n)) return "Região Central da Ilha";
  if (/estreito/.test(n)) return "Região Continental de Florianópolis";
  if (/kobrasol/.test(n)) return "Região Continental";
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

/** Escopo da pessoa: macrorregiões das equipes de Lançamentos que ela enxerga (Borda e nomes sem mapeamento ficam de fora). */
async function escopo() {
  const { perfil, permissoes } = await exigirSessao();
  if (permissoes["equipe-reativacao"] !== true) return null;
  const dados = await carregarDados(perfil);
  const equipes = dados.teams.filter((t) => t.vert === "Lançamentos");
  const macros = new Set<string>();
  const nomes: Record<string, string[]> = {};
  for (const t of equipes) {
    const m = macroDaEquipe(t.nome);
    if (!m || !LIBERADAS.has(m)) continue;
    macros.add(m);
    (nomes[m] ||= []).push(t.nome);
  }
  const todas = perfil.nivel === "diretoria";
  return { perfil, macros: [...macros], nomes, todas, solicitar: permissoes["act-reat"] === true || permissoes["act-apv"] === true };
}

/** Contatos inativos com negócio perdido (Vendas/Lançamentos) na macrorregião, por empreendimento, no período de perda. */
function sqlBase(macroId: number, de: string, ate: string, emps: string[] | null) {
  const filtroEmp = emps ? `AND i.value IN (${emps.map(sqlLit).join(",")})` : "";
  return (
    `SELECT CAST(d.contact_id AS VARCHAR) contato, CAST(d.id AS VARCHAR) deal, coalesce(i.value,'Sem empreendimento') emp, date(d.closedate) dt ` +
    `FROM "nekt_trusted"."bitrix_deals" d ` +
    `JOIN "nekt_trusted"."bitrix_contacts" c ON CAST(c.id AS VARCHAR)=CAST(d.contact_id AS VARCHAR) ` +
    `LEFT JOIN (SELECT it.id AS id, it.value AS value FROM "nekt_trusted"."bitrix_deal_fields" f CROSS JOIN UNNEST(f.items) AS t(it) WHERE upper(f.id)='UF_CRM_657C9B80DE75E') i ` +
    `ON i.id=CAST(d.uf_crm_657c9b80de75e AS VARCHAR) ` +
    `WHERE d.stage_semantic_id='F' AND d.category_id='7' AND c.uf_crm_1723063891=6006 AND d.contact_id IS NOT NULL ` +
    `AND d.uf_crm_1700443736=${macroId} AND date(d.closedate) BETWEEN date '${de}' AND date '${ate}' ${filtroEmp}`
  );
}

/** Um contato por linha (o negócio perdido mais recente dele na busca). */
const UM_POR_CONTATO = (base: string) =>
  `SELECT contato, deal, emp FROM (SELECT b.*, row_number() OVER (PARTITION BY contato ORDER BY dt DESC, deal DESC) rn FROM (${base}) b) WHERE rn=1`;

/** Quantidade real de contatos por empreendimento (a Nekt só devolve 1000 linhas por consulta, por isso a contagem é feita na consulta). */
async function contagem(macro: string, de: string, ate: string, emps: string[] | null): Promise<[string, number][]> {
  const id = MACRO_ID[macro];
  const r = await nektSql(`SELECT emp, count(*) c FROM (${UM_POR_CONTATO(sqlBase(id, de, ate, emps))}) GROUP BY emp ORDER BY c DESC`);
  return r.linhas.map((l) => [l[0], Number(l[1])] as [string, number]);
}

/** Os primeiros `limite` contatos, em páginas de 1000 (limite da Nekt por consulta). */
async function contatos(macro: string, de: string, ate: string, emps: string[] | null, limite: number) {
  const id = MACRO_ID[macro];
  const base = `${UM_POR_CONTATO(sqlBase(id, de, ate, emps))} ORDER BY emp, contato`;
  const out: { contato_id: string; deal_id: string; empreendimento: string }[] = [];
  while (out.length < limite) {
    const n = Math.min(1000, limite - out.length);
    const r = await nektSql(`${base} OFFSET ${out.length} LIMIT ${n}`);
    for (const l of r.linhas) out.push({ contato_id: l[0], deal_id: l[1], empreendimento: l[2] });
    if (r.linhas.length < n) break;
  }
  return out;
}

let cacheBase: { em: number; dado: Record<string, [string, number][]> } | null = null;
async function empreendimentos(): Promise<Record<string, [string, number][]>> {
  if (cacheBase && Date.now() - cacheBase.em < 15 * 60_000) return cacheBase.dado;
  const r = await nektSql(
    `SELECT d.uf_crm_1700443736 m, i.value e, count(DISTINCT d.contact_id) c FROM "nekt_trusted"."bitrix_deals" d ` +
      `JOIN "nekt_trusted"."bitrix_contacts" ct ON CAST(ct.id AS VARCHAR)=CAST(d.contact_id AS VARCHAR) ` +
      `JOIN (SELECT it.id AS id, it.value AS value FROM "nekt_trusted"."bitrix_deal_fields" f CROSS JOIN UNNEST(f.items) AS t(it) WHERE upper(f.id)='UF_CRM_657C9B80DE75E') i ON i.id=CAST(d.uf_crm_657c9b80de75e AS VARCHAR) ` +
      `WHERE d.stage_semantic_id='F' AND d.category_id='7' AND ct.uf_crm_1723063891=6006 AND d.uf_crm_1700443736 IN (${Object.values(MACRO_ID).join(",")}) ` +
      `GROUP BY 1,2 HAVING count(DISTINCT d.contact_id)>=1 ORDER BY 1,3 DESC`,
  );
  const inv = Object.fromEntries(Object.entries(MACRO_ID).map(([k, v]) => [String(v), k]));
  const dado: Record<string, [string, number][]> = {};
  for (const l of r.linhas) (dado[inv[l[0]]] ||= []).push([l[1], Number(l[2])]);
  cacheBase = { em: Date.now(), dado };
  return dado;
}

type Sol = { codigo: string; criada_em: string; equipe: string | null; macro: string; tipo_busca: string; empreendimentos: string[]; inicio_envio: string; fim_previsto: string | null; destino: string; qtd_base: number; qtd_enviada: number; status: string; cancelada_por: string | null; cancelada_em: string | null; motivo_cancelamento: string | null };

export async function GET() {
  const e = await escopo();
  if (!e) return json({ erro: "sem permissão" }, 403);
  const [emps, sols, cfg] = await Promise.all([
    empreendimentos().catch(() => null),
    rpcSegredo<Sol[]>("re_listar", { p_macros: e.macros, p_todas: e.todas }),
    config(),
  ]);
  if (!emps) return json({ erro: "base indisponível" }, 502);
  const macros = e.todas ? [...LIBERADAS] : e.macros;
  return json({
    macros,
    nomes: e.nomes,
    emps: Object.fromEntries(macros.map((m) => [m, emps[m] ?? []])),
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
    const ok = await rpcSegredo<boolean>("re_cancelar", { p_codigo: c.codigo, p_por: e.perfil.nome, p_motivo: motivo.slice(0, 1000), p_macros: e.macros, p_todas: e.todas });
    return ok ? json({ ok: true }) : json({ erro: "não foi possível cancelar (já encerrada ou fora do seu escopo)" }, 409);
  }

  if (c.acao !== "estimar" && c.acao !== "solicitar") return json({ erro: "ação inválida" }, 400);
  const macro = c.macro ?? "";
  const permitidas = e.todas ? [...LIBERADAS] : e.macros;
  if (!permitidas.includes(macro) || !(macro in MACRO_ID)) return json({ erro: "macrorregião fora do seu escopo" }, 403);
  const de = c.de ?? "", ate = c.ate ?? "", ini = c.ini ?? "";
  const hoje = hojeSP();
  if (!DT.test(de) || !DT.test(ate) || de > ate) return json({ erro: "período dos perdidos inválido" }, 400);
  if (ate > somaDias(hoje, -60)) return json({ erro: "Perdidos até aceita no máximo 60 dias antes de hoje" }, 400);
  const tipo = c.tipo === "emp" ? "emp" : "macro";
  let lista: string[] | null = null;
  if (tipo === "emp") {
    const validos = new Set(((await empreendimentos())[macro] ?? []).map((x) => x[0]));
    lista = (c.emps ?? []).filter((n) => validos.has(n));
    if (!lista.length) return json({ erro: "escolha ao menos um empreendimento" }, 400);
  }

  const cfg = await config();
  const dest = c.dest === "Roleta diária" ? "Roleta diária" : "Gerente";
  const tetoG = Number(cfg.teto_gerente_dia ?? 100), tetoC = Number(cfg.teto_por_corretor_roleta ?? 50);
  const corPrev = Number(cfg.corretores_previsao ?? 6);
  const cota = dest === "Gerente" ? tetoG : tetoC * corPrev;
  const maxDias = Number(cfg.max_dias_uteis ?? 10);
  const feriados = (cfg.feriados ?? "").split(",").filter(Boolean);

  let porEmp: [string, number][];
  try { porEmp = await contagem(macro, de, ate, lista); } catch { return json({ erro: "Nekt indisponível" }, 502); }
  const total = porEmp.reduce((x, y) => x + y[1], 0);
  const limite = cota * maxDias; // 10 dias úteis de envio; o que passar disso fica para uma nova solicitação
  const dias = Math.min(maxDias, Math.max(1, Math.ceil(total / cota)));
  const inicio = DT.test(ini) && ini >= hoje ? ini : somaDias(hoje, 1);
  const fim = fimPrevisto(inicio, dias, feriados);

  if (c.acao === "estimar") {
    return json({ total, porEmp, dias, fim, cota, limite });
  }

  // solicitar
  if (!e.solicitar) return json({ erro: "sem permissão para solicitar" }, 403);
  if (cfg.pausado === "sim") return json({ erro: "Reativação pausada pela administração" }, 423);
  if (!total) return json({ erro: "a busca não encontrou contatos" }, 422);
  let fila;
  try { fila = await contatos(macro, de, ate, lista, Math.min(total, limite)); } catch { return json({ erro: "Nekt indisponível" }, 502); }
  if (!fila.length) return json({ erro: "a busca não encontrou contatos" }, 422);
  const equipe = (e.nomes[macro] ?? [])[0] ?? null;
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
