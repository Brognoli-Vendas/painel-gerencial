import { exigirSessao } from "@/lib/sessao";
import { registrar } from "@/lib/checkin";
import { EQUIPE_SORTEIO, podeSortear, sorteiosDoPlantao, textoDoSorteio, plantaoAgora, chamarSorteio } from "@/lib/sorteio";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json", "cache-control": "private, no-store" } });

/** A tela pergunta se esta pessoa pode sortear e se o plantão atual já foi sorteado. */
export async function GET() {
  const { perfil, permissoes } = await exigirSessao();
  if (!podeSortear(perfil, permissoes)) return json({ pode: false });
  const plantao = plantaoAgora();
  const lista = plantao ? await sorteiosDoPlantao(plantao) : [];
  // "feito" trava um segundo sorteio de verdade; "ultimo" é a fila que fica na tela.
  return json({ pode: true, plantao, feito: lista.find((s) => s.modo === "real") ?? null, ultimo: lista.find((s) => s.ordem.length) ?? null });
}

export async function POST(req: Request) {
  const { perfil, permissoes } = await exigirSessao();
  if (!podeSortear(perfil, permissoes)) return json({ ok: false, erro: "sem_permissao" }, 403);
  // Só aceita pedido em JSON, o que impede o disparo por formulário de outro site.
  if (!(req.headers.get("content-type") ?? "").startsWith("application/json")) return json({ ok: false, erro: "dados" }, 400);
  let b: { refazer?: boolean };
  try { b = await req.json(); } catch { return json({ ok: false, erro: "dados" }, 400); }
  const plantao = plantaoAgora();
  if (!plantao) return json({ ok: false, erro: "fora_do_horario" });
  if (!b.refazer) {
    const feito = (await sorteiosDoPlantao(plantao)).find((s) => s.modo === "real");
    if (feito) return json({ ok: false, erro: "ja_sorteado", feito });
  }
  const r = await chamarSorteio(perfil.nome);
  if (!r) return json({ ok: false, erro: "indisponivel" }, 502);
  if (r.ok) {
    await registrar({ equipe: EQUIPE_SORTEIO, plantao: r.plantao, acao: "sorteio", resultado: textoDoSorteio(r.ordem ?? [], perfil.nome), modo: r.modo, ip_hash: "painel:" + perfil.id });
  }
  return json(r);
}
