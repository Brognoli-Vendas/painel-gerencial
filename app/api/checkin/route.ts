import { agenciaPorToken, chamarN8n, hashIp, plantaoDoDia, registrar } from "@/lib/checkin";
import { rpcSegredo } from "@/lib/rpc-segredo";

export const dynamic = "force-dynamic";
export const maxDuration = 40;

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });

/** Check-in e check-out do corretor pelo QR fixo da agência. Rota pública: a proteção é o código do QR, o ID do Bitrix validado no n8n, o horário do plantão e o limite de tentativas. */
export async function POST(req: Request) {
  let b: { token?: string; user?: string; acao?: string; termos?: boolean };
  try {
    b = await req.json();
  } catch {
    return json({ ok: false, erro: "dados_invalidos" }, 400);
  }
  const token = String(b.token ?? "");
  const user = String(b.user ?? "").replace(/\D/g, "");
  const acao = b.acao;
  if (!user || user.length > 8 || (acao !== "consultar" && acao !== "entrada" && acao !== "saida")) return json({ ok: false, erro: "dados_invalidos" }, 400);

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "sem-ip";
  const ipHash = hashIp(ip);
  const n = await rpcSegredo<number>("checkin_tentativas", { p_ip_hash: ipHash });
  if (typeof n === "number" && n >= 40) return json({ ok: false, erro: "muitas_tentativas" }, 429);

  const ag = await agenciaPorToken(token);
  if (!ag || !ag.ativo) return json({ ok: false, erro: "qr_invalido" }, 404);
  if (ag.pausado) return json({ ok: false, erro: "pausado" }, 423);
  if (acao === "entrada" && b.termos !== true) return json({ ok: false, erro: "termos" }, 400);

  const r = await chamarN8n({ agencia: ag.codigo, acao, user, anterior: acao === "entrada" ? await plantaoDoDia(user) : undefined });
  if (!r) {
    await registrar({ equipe: "-", agencia: ag.codigo, user, acao, resultado: "indisponivel", ip_hash: ipHash });
    return json({ ok: false, erro: "indisponivel" }, 502);
  }
  await registrar({
    equipe: r.equipe || "-", agencia: ag.codigo, user, nome: r.nome, plantao: r.plantao, acao,
    resultado: r.ok ? r.resultado : r.erro ?? "erro", posicao: r.posicao ?? null, modo: r.modo,
    termos: acao === "entrada" ? ag.termos_versao : undefined, ip_hash: ipHash,
  });
  return json({ ok: r.ok, erro: r.erro ?? null, nome: r.ok ? r.nome : undefined, equipe: r.ok ? r.equipe : undefined, vertical: r.ok ? r.vertical : undefined, roleta: r.ok ? r.roleta : undefined, plantao: r.plantao, status: r.status, posicao: r.posicao, total: r.total, modo: r.modo, resultado: r.resultado });
}
