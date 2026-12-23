import { exigirSessao } from "@/lib/sessao";
import { podeVerSorteio, sorteiosDoPlantao, plantaoAgora } from "@/lib/sorteio";

export const dynamic = "force-dynamic";

const json = (corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status: 200, headers: { "content-type": "application/json", "cache-control": "private, no-store" } });

/** A tela pergunta se esta pessoa vê o sorteio e qual é a fila do plantão atual. O sorteio em si é agendado no n8n. */
export async function GET() {
  const { perfil, permissoes } = await exigirSessao();
  if (!podeVerSorteio(perfil, permissoes)) return json({ pode: false });
  const plantao = plantaoAgora();
  const lista = plantao ? await sorteiosDoPlantao(plantao) : [];
  return json({ pode: true, plantao, ultimo: lista.find((s) => s.ordem.length) ?? null });
}
