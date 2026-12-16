import { exigirSessao } from "@/lib/sessao";
import { rpcSegredo } from "@/lib/rpc-segredo";
import { chamarN8n, registrar, equipesVisiveis, type RespostaN8n } from "@/lib/checkin";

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

  if (acao === "historico") {
    const alvo = u.searchParams.get("equipe") ?? "";
    if (!visiveis.some((e) => e.codigo === alvo)) return json({ erro: "equipe" }, 403);
    const linhas = await rpcSegredo<{ id: number; equipe_codigo: string; nome: string | null; bitrix_user_id: number | null; acao: string; resultado: string | null; modo: string | null; criado_em: string }[]>(
      "checkin_listar", { p_equipe: alvo, p_dias: 1 });
    return json({ linhas: (linhas ?? []).filter((l) => l.acao !== "consultar").slice(0, 100) });
  }

  return json({ erro: "acao" }, 400);
}

/** Check-in e check-out manual por quem tem a permissão de ação "Fazer check-in e check-out manual". */
export async function POST(req: Request) {
  const { perfil, permissoes } = await exigirSessao();
  if (!permissoes["act-manual"]) return json({ erro: "sem_permissao" }, 403);
  let b: { equipe?: string; user?: string; op?: string };
  try { b = await req.json(); } catch { return json({ erro: "dados" }, 400); }
  const eq = String(b.equipe ?? "");
  const user = String(b.user ?? "").replace(/\D/g, "");
  if (!user || user.length > 8 || (b.op !== "entrada" && b.op !== "saida")) return json({ erro: "dados" }, 400);
  if (!equipesVisiveis(perfil).some((e) => e.codigo === eq)) return json({ erro: "equipe" }, 403);
  const r = await chamarN8n({ equipe: eq, acao: b.op, user });
  if (!r) return json({ ok: false, erro: "indisponivel" }, 502);
  await registrar({ equipe: eq, user, nome: r.nome, plantao: r.plantao, acao: "manual_" + b.op, resultado: (r.ok ? r.resultado : r.erro ?? "erro") + " | por " + perfil.nome, posicao: r.posicao ?? null, modo: r.modo, ip_hash: "painel:" + perfil.id });
  return json({ ok: r.ok, erro: r.erro ?? null, nome: r.nome, status: r.status, posicao: r.posicao, total: r.total, modo: r.modo, resultado: r.resultado });
}
