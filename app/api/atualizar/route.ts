import { exigirSessao } from "@/lib/sessao";
import { atualizarDadosAgora } from "@/lib/dados";

export const dynamic = "force-dynamic";
export const maxDuration = 120; // a busca completa na Nekt pode levar alguns segundos

/** Dados com menos de 2 minutos não são buscados de novo (evita sobrecarregar a Nekt com cliques seguidos). */
const IDADE_MAX_MS = 120_000;

/** Botão "Atualizar dados": busca na Nekt se a cópia estiver velha e devolve o momento da cópia. Só para quem está logado. */
export async function POST() {
  await exigirSessao();
  try {
    const r = await atualizarDadosAgora(IDADE_MAX_MS);
    return Response.json(r, { headers: { "cache-control": "private, no-store" } });
  } catch {
    return Response.json({ erro: "não foi possível atualizar agora" }, { status: 502, headers: { "cache-control": "private, no-store" } });
  }
}
