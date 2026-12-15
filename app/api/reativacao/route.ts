import { after } from "next/server";
import { exigirSessao } from "@/lib/sessao";
import { carregarDados } from "@/lib/dados";
import { nektSql } from "@/lib/nekt";
import { rpcSegredo } from "@/lib/rpc-segredo";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json", "cache-control": "private, no-store" } });

/** Agências (lojas) liberadas para solicitar reativação (14/12/2026) e a macrorregião de cada uma. A macrorregião é da agência, não do cadastro do empreendimento (alguns cadastros estão errados). */
const AGENCIA: Record<string, { ag: string; macro: string }> = {
  campeche: { ag: "Filial - Loja Campeche", macro: "Região Leste e Sul da Ilha" },
  ingleses: { ag: "Filial - Loja Ingleses", macro: "Região Norte da Ilha" },
  centro: { ag: "Filial - Loja Centro", macro: "Região Central da Ilha" },
};
const MACRO_AG: Record<string, string> = Object.fromEntries(Object.values(AGENCIA).map((x) => [x.ag, x.macro]));

/** Agência da equipe pelo nome (Borda e nomes sem correspondência ficam de fora). */
function agenciaDaEquipe(nome: string): string | null {
  const n = nome.toLowerCase();
  if (/borda/.test(n)) return null;
  for (const [k, v] of Object.entries(AGENCIA)) if (n.includes(k)) return v.ag;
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

/** Opção coringa do campo Empreendimento no Bitrix (sem produto real): nunca aparece na lista nem entra nas buscas (pedido de 14/12/2026). */
const SEM_PRODUTO = "EMPREENDIMENTO ZERO";

const CHAVE = (x: string) => `lower(regexp_replace(normalize(${x}, NFD),'\\p{M}',''))`;
/** Opções do campo Empreendimento do negócio que têm outro nome no cadastro de empreendimentos. */
const ALIAS =
  "CASE i.value WHEN 'Aman Residence' THEN 'Aman' WHEN 'Natura' THEN 'Natura Home Design' WHEN 'Summer Park' THEN 'Summer Park Residence' WHEN 'Vergê' THEN 'Vergê Campeche' ELSE i.value END";

/** Empreendimentos do cadastro (SPA) cuja agência responsável é a agência. */
const sqlSpa = (ag: string) =>
  `SELECT DISTINCT ${CHAVE("nome")} k, agencia_responsavel_empreendimento ag FROM "nekt_service"."cadastro_de_empreendimento" WHERE agencia_responsavel_empreendimento=${sqlLit(ag)}`;

const sqlDealEmp = `(SELECT it.id AS id, it.value AS value FROM "nekt_trusted"."bitrix_deal_fields" f CROSS JOIN UNNEST(f.items) AS t(it) WHERE upper(f.id)='UF_CRM_657C9B80DE75E' AND it.value<>'${SEM_PRODUTO}')`;

type Mapa = Record<string, [string, number][]>;
type Emps = Record<string, [string, number][]>;

/**
 * Base local de perdidos: todos os negócios perdidos (Vendas/Lançamentos) de contatos inativos nos empreendimentos das 3 agências,
 * copiados da Nekt para o banco. Busca, contagem e envio passam a ser consultas no banco (milissegundos), sem esperar a Nekt.
 * A cópia renova sozinha em segundo plano quando passa de 3 horas.
 */
async function lerNekt(): Promise<unknown[][]> {
  // 6 consultas em paralelo (3 agências x 2 fatias): a Nekt devolve respostas menores e o tempo total é o de uma consulta.
  const partes = Object.values(AGENCIA).flatMap((x) => [0, 1].map((f) => ({ ag: x.ag, f })));
  const rs = await Promise.all(
    partes.map(({ ag, f }) =>
      nektSql(
        `SELECT s.ag, i.value emp, count(*) n, array_join(array_agg(concat(CAST(d.contact_id AS VARCHAR),':',CAST(d.id AS VARCHAR),':',coalesce(CAST(date(d.closedate) AS VARCHAR),''))),',') x ` +
          `FROM "nekt_trusted"."bitrix_deals" d ` +
          `JOIN "nekt_trusted"."bitrix_contacts" c ON CAST(c.id AS VARCHAR)=CAST(d.contact_id AS VARCHAR) ` +
          `JOIN ${sqlDealEmp} i ON i.id=CAST(d.uf_crm_657c9b80de75e AS VARCHAR) ` +
          `JOIN (${sqlSpa(ag)}) s ON s.k=${CHAVE(ALIAS)} ` +
          `WHERE d.stage_semantic_id='F' AND d.category_id='7' AND c.uf_crm_1723063891=6006 AND d.contact_id IS NOT NULL AND mod(CAST(d.id AS BIGINT),2)=${f} GROUP BY 1,2`,
        55_000,
      ),
    ),
  );
  const linhas: unknown[][] = [];
  for (const r of rs) {
    if (r.truncado) throw new Error("base truncada");
    for (const l of r.linhas) {
      const itens = l[3] ? l[3].split(",") : [];
      if (itens.length !== Number(l[2])) throw new Error("base incompleta");
      for (const it of itens) {
        const [c, d, dt] = it.split(":");
        linhas.push([l[0], c, d, l[1], dt || ""]);
      }
    }
  }
  if (!linhas.length) throw new Error("base vazia");
  return linhas;
}

let renovando: Promise<void> | null = null;
function renovarBase(): Promise<void> {
  if (!renovando) {
    renovando = (async () => {
      const n = await rpcSegredo<number>("re_base_gravar", { p_linhas: await lerNekt() }, 45_000);
      if (!n) throw new Error("não gravou");
    })().catch((e) => { console.error("reativacao: falha ao renovar a base", e instanceof Error ? e.message : e); throw e; }).finally(() => { renovando = null; });
  }
  return renovando;
}

/** Empreendimentos por agência (contatos distintos de cada um), lidos da base local. */
let memo: { em: number; dado: Mapa } | null = null;
async function empreendimentos(): Promise<Mapa> {
  if (memo && Date.now() - memo.em < 60_000) return memo.dado;
  const ler = () => rpcSegredo<{ mapa: Mapa; idade: number | null }>("re_base_mapa", {}, 10_000);
  const r = await ler();
  if (!r || r.idade == null || !Object.keys(r.mapa).length) {
    // Base ainda vazia: monta em segundo plano e avisa a tela (ela tenta de novo em instantes).
    after(() => renovarBase().then(() => undefined, () => undefined));
    throw new Error("base em preparação");
  } else if (r.idade > 3 * 3600) {
    after(() => renovarBase().then(() => undefined, () => undefined));
  }
  memo = { em: Date.now(), dado: r.mapa };
  return r.mapa;
}

/** Macrorregião da pessoa = a da agência; cada agência traz seus empreendimentos. */
function visao(mapa: Mapa, ags: string[]): Emps {
  return Object.fromEntries(ags.filter((ag) => MACRO_AG[ag]).map((ag) => [MACRO_AG[ag], mapa[ag] ?? []]));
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
    rpcSegredo<Sol[]>("re_listar", { p_macros: macros, p_todas: e.todas }),
    config(),
  ]);
  const nomes: Record<string, string[]> = {};
  for (const ag of e.ags) if (MACRO_AG[ag]) nomes[MACRO_AG[ag]] = e.nomesAg[ag] ?? [];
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
    const ok = await rpcSegredo<boolean>("re_cancelar", { p_codigo: c.codigo, p_por: e.perfil.nome, p_motivo: motivo.slice(0, 1000), p_macros: Object.keys(visao({}, e.ags)), p_todas: e.todas });
    return ok ? json({ ok: true }) : json({ erro: "não foi possível cancelar (já encerrada ou fora do seu escopo)" }, 409);
  }

  if (c.acao !== "estimar" && c.acao !== "solicitar") return json({ erro: "ação inválida" }, 400);
  const macro = c.macro ?? "";
  let mapa: Mapa;
  try { mapa = await empreendimentos(); } catch { return json({ erro: "base indisponível" }, 502); }
  const vis = visao(mapa, e.ags);
  const ag = e.ags.find((x) => MACRO_AG[x] === macro) ?? "";
  if (!ag || !(macro in vis)) return json({ erro: "macrorregião fora do seu escopo" }, 403);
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
    const [pe, cfg] = await Promise.all([rpcSegredo<[string, number][]>("re_base_estimar", { p_ag: ag, p_de: de, p_ate: ate, p_emps: lista }), config()]);
    if (!pe) return json({ erro: "base indisponível" }, 502);
    const porEmp = pe.map((x) => [x[0], Number(x[1])] as [string, number]);
    const k = calc(cfg);
    const total = porEmp.reduce((x, y) => x + y[1], 0);
    return json({ total, porEmp, ...prazo(total, k), cota: k.cota, limite: k.limite });
  }

  // solicitar
  if (!e.solicitar) return json({ erro: "sem permissão para solicitar" }, 403);
  const cfg = await config();
  if (cfg.pausado === "sim") return json({ erro: "Reativação pausada pela administração" }, 423);
  const k = calc(cfg);
  const res = await rpcSegredo<{ total: number; fila: { contato_id: string; deal_id: string; empreendimento: string }[] }>("re_base_fila", { p_ag: ag, p_de: de, p_ate: ate, p_emps: lista, p_limite: k.limite });
  if (!res) return json({ erro: "base indisponível" }, 502);
  const fila = res.fila, total = Number(res.total);
  if (!fila.length) return json({ erro: "a busca não encontrou contatos" }, 422);
  const { fim } = prazo(total, k);
  const equipe = (e.nomesAg[ag] ?? [])[0] ?? null;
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
