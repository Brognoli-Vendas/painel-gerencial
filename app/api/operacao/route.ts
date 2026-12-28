import { exigirSessao } from "@/lib/sessao";
import { rpcSegredo } from "@/lib/rpc-segredo";
import { chamarN8n, registrar, equipesVisiveis, type RespostaN8n, plantaoDoDia } from "@/lib/checkin";
import { EQUIPES_CADASTRO } from "@/lib/equipes-codigos";
import { representante, equipesDaRoleta } from "@/lib/roleta-grupos";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json", "cache-control": "private, no-store" } });

export async function GET(req: Request) {
  const { perfil, permissoes } = await exigirSessao();
  if (!permissoes["operacao-roletas"] && !permissoes["operacao-checkin"]) return json({ erro: "sem_permissao" }, 403);
  const u = new URL(req.url);
  const acao = u.searchParams.get("acao");
  const visiveis = equipesVisiveis(perfil);

  if (acao === "equipes") return json({ equipes: visiveis, podeManual: !!permissoes["act-manual"], admin: perfil.admin });

  if (acao === "filas") {
    const alvo = u.searchParams.get("equipe");
    const lista = alvo ? visiveis.filter((e) => e.codigo === alvo) : visiveis;
    const rs = await Promise.all(lista.map((e) => chamarN8n({ equipe: e.codigo, acao: "fila" })));
    return json({ filas: lista.map((e, i) => ({ codigo: e.codigo, nome: e.nome, vert: e.vert, r: rs[i] as RespostaN8n | null })) });
  }

  if (acao === "painel") return json(await montarPainel(visiveis));

  if (acao === "historico") {
    const alvo = u.searchParams.get("equipe") ?? "";
    if (!visiveis.some((e) => e.codigo === alvo)) return json({ erro: "equipe" }, 403);
    const linhas = await rpcSegredo<{ id: number; equipe_codigo: string; nome: string | null; bitrix_user_id: number | null; acao: string; resultado: string | null; modo: string | null; criado_em: string }[]>(
      "checkin_listar", { p_equipe: alvo, p_dias: 1 });
    return json({ linhas: (linhas ?? []).filter((l) => l.acao !== "consultar").slice(0, 100) });
  }

  return json({ erro: "acao" }, 400);
}

/** Check-in e check-out manual (e incluir/remover da fila) por quem tem a permissão de ação correspondente. */
export async function POST(req: Request) {
  const { perfil, permissoes } = await exigirSessao();
  if (!permissoes["act-manual"] && !permissoes["act-fila"]) return json({ erro: "sem_permissao" }, 403);
  let b: { equipe?: string; user?: string; op?: string };
  try { b = await req.json(); } catch { return json({ erro: "dados" }, 400); }
  const eq = String(b.equipe ?? "");
  const user = String(b.user ?? "").replace(/\D/g, "");
  if (!user || user.length > 8 || (b.op !== "entrada" && b.op !== "saida")) return json({ erro: "dados" }, 400);
  if (!equipesVisiveis(perfil).some((e) => representante(e.codigo) === representante(eq))) return json({ erro: "equipe" }, 403);
  const r = await chamarN8n({ equipe: eq, acao: b.op, user, anterior: b.op === "entrada" ? await plantaoDoDia(user) : undefined });
  if (!r) return json({ ok: false, erro: "indisponivel" }, 502);
  await registrar({ equipe: eq, user, nome: r.nome, plantao: r.plantao, acao: "manual_" + b.op, resultado: (r.ok ? r.resultado : r.erro ?? "erro") + " | por " + perfil.nome, posicao: r.posicao ?? null, modo: r.modo, ip_hash: "painel:" + perfil.id });
  return json({ ok: r.ok, erro: r.erro ?? null, nome: r.nome, status: r.status, posicao: r.posicao, total: r.total, modo: r.modo, resultado: r.resultado });
}

type Linha = { equipe_codigo: string; nome: string | null; bitrix_user_id: number | null; acao: string; resultado: string | null; modo: string | null; criado_em: string; plantao: string | null };
type Leads = { assigned: number; cat: string; n: number; ult: string; deal: number };

const CATS: Record<string, string[]> = { Terceiros: ["3", "4"], "Lançamentos": ["7"] };
const diaSP = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

/** Plantão do registro: vale o que foi gravado; sem ele, a tarde começa às 12h30, como no fluxo do check-in. */
function turnoDe(l: Linha): "m" | "t" {
  if (l.plantao) return l.plantao === "Tarde" ? "t" : "m";
  const [h, m] = new Date(l.criado_em).toLocaleTimeString("en-GB", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).split(":").map(Number);
  return h * 60 + m >= 750 || h < 1 ? "t" : "m";
}

/** Plantão de uma fila pelo nome do elemento no Bitrix; sem pista no nome, vale a ordem (manhã, tarde). */
function plantaoDe(nome: string, i: number): "m" | "t" {
  if (/manh/i.test(nome)) return "m";
  if (/tarde/i.test(nome)) return "t";
  if (/s[áa]b/i.test(nome)) return "m";
  return i === 0 ? "m" : "t";
}

async function montarPainel(visiveisPorEquipe: ReturnType<typeof equipesVisiveis>) {
  // A roleta é da agência e da vertical: equipes que dividem a mesma roleta viram uma só (a representante), vista por todos os gerentes delas.
  const visiveis: ReturnType<typeof equipesVisiveis> = [];
  for (const e of visiveisPorEquipe) {
    const rep = representante(e.codigo);
    if (visiveis.some((v) => v.codigo === rep)) continue;
    const eq = rep === e.codigo ? e : EQUIPES_CADASTRO.find((x) => x.codigo === rep);
    if (eq) visiveis.push(eq);
  }
  const rs = await Promise.all(visiveis.map((e) => chamarN8n({ equipe: e.codigo, acao: "fila" })));
  const ids = new Set<number>();
  rs.forEach((r) => r?.filas?.forEach((f) => f.corretores.forEach((c) => ids.add(Number(c.id)))));
  const [leads, hist, tokens] = await Promise.all([
    ids.size ? rpcSegredo<Leads[]>("checkin_leads_hoje", { p_ids: [...ids] }) : Promise.resolve([] as Leads[]),
    rpcSegredo<Linha[]>("checkin_listar", { p_dias: 1 }),
    rpcSegredo<{ codigo: string; token: string; ativo: boolean; equipes: string | null }[]>("checkin_agencias_tokens", {}),
  ]);
  const roletas: unknown[] = [];
  visiveis.forEach((e, k) => {
    const r = rs[k];
    if (!r?.ok || !r.filas) return;
    const usados = new Set<string>();
    r.filas.forEach((f, i) => {
      let pl = plantaoDe(f.nome, i);
      if (usados.has(pl)) pl = pl === "m" ? "t" : "m";
      usados.add(pl);
      const cats = CATS[e.vert] ?? [];
      const recv: Record<string, number> = {};
      let ult: { id: string; ts: string; deal: number } | null = null;
      for (const c of f.corretores) {
        for (const l of leads ?? []) {
          if (String(l.assigned) !== String(c.id) || !cats.includes(l.cat)) continue;
          recv[c.id] = (recv[c.id] ?? 0) + l.n;
          if (!ult || l.ult > ult.ts) ult = { id: c.id, ts: l.ult, deal: l.deal };
        }
      }
      roletas.push({ team: e.codigo, teams: equipesDaRoleta(e.codigo), pl, nome: f.nome, pos: f.pos, cors: f.corretores, recv, ult, modo: r.modo ?? null });
    });
  });
  const hoje = diaSP(new Date());
  const cods = new Set(visiveis.flatMap((e) => equipesDaRoleta(e.codigo)));
  const log = (hist ?? [])
    .filter((l) => cods.has(l.equipe_codigo) && l.acao !== "consultar" && diaSP(new Date(l.criado_em)) === hoje && /^(entrada|saida)/.test(l.resultado ?? ""))
    .map((l) => ({ team: representante(l.equipe_codigo), eq: l.equipe_codigo, ts: l.criado_em, user: l.bitrix_user_id, nome: l.nome, acao: l.acao, teste: l.modo === "sombra", t: turnoDe(l) }));
  // O sorteio da fila (feito pelo n8n) entra no mesmo registro. Na produção, só os de verdade.
  const sorteios = (hist ?? [])
    .filter((l) => cods.has(l.equipe_codigo) && l.acao === "sorteio" && diaSP(new Date(l.criado_em)) === hoje && (process.env.VERCEL_ENV !== "production" || l.modo === "real"))
    .map((l) => ({ team: representante(l.equipe_codigo), eq: l.equipe_codigo, ts: l.criado_em, user: null, nome: null, acao: "sorteio", teste: l.modo !== "real",
      ordem: (l.resultado ?? "").split(" | por ")[0].split(";").map((x) => x.split("=")[1]).filter(Boolean),
      t: turnoDe(l) }));
  const links: Record<string, string> = {};
  for (const a of tokens ?? []) {
    if (!a.ativo) continue;
    for (const cod of String(a.equipes ?? "").split(/[^A-Z0-9]+/i)) if (cods.has(cod)) links[cod] = `https://gestao.brognoli.com.br/checkin/${a.token}`;
  }
  return { roletas, log: [...log, ...sorteios].sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts)), links };
}
