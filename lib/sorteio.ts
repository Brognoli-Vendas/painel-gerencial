import "server-only";
import { rpcSegredo } from "@/lib/rpc-segredo";
import { equipesVisiveis } from "@/lib/checkin";
import type { Perfil } from "@/lib/permissions";

/**
 * Sorteio da fila do plantão do Centro Terceiros (CET1 e CET2 dividem a mesma roleta).
 * O fluxo do n8n roda sozinho (seg a sex, 8h05 e 13h05): embaralha quem já fez check-in, grava a ordem no Bitrix,
 * avisa esses corretores e os gerentes e registra a fila. O painel só mostra o resultado.
 */
export const EQUIPE_SORTEIO = "CET1";

/** Quem vê o placar: gerente, assistente e administração com acesso à roleta do Centro Terceiros. */
export function podeVerSorteio(p: Perfil, permissoes: Record<string, boolean | undefined>) {
  if (!p.admin && p.nivel !== "gerente" && p.nivel !== "assistente") return false;
  if (!permissoes["operacao-checkin"]) return false;
  return equipesVisiveis(p).some((e) => e.codigo === "CET1" || e.codigo === "CET2");
}

export type Sorteio = { quando: string; por: string; modo: string; ordem: { id: string; nome: string }[] };

/** Sorteios de hoje neste plantão, do mais novo para o mais antigo. Na produção, só os de verdade. */
export async function sorteiosDoPlantao(plantao: string): Promise<Sorteio[]> {
  const linhas = await rpcSegredo<{ acao: string; plantao: string | null; modo: string | null; resultado: string | null; criado_em: string }[]>(
    "checkin_listar", { p_equipe: EQUIPE_SORTEIO, p_dias: 1 });
  const dia = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const hoje = dia(new Date());
  const soReal = process.env.VERCEL_ENV === "production";
  return (linhas ?? [])
    .filter((x) => x.acao === "sorteio" && x.plantao === plantao && dia(new Date(x.criado_em)) === hoje && (!soReal || x.modo === "real"))
    .map((x) => {
      const [fila = "", por = ""] = (x.resultado ?? "").split(" | por ");
      const ordem = fila.split(";").map((t) => t.split("=")).filter((t) => t.length === 2).map(([id, nome]) => ({ id, nome }));
      return {
        quando: new Date(x.criado_em).toLocaleTimeString("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }),
        por,
        modo: x.modo ?? "",
        ordem,
      };
    });
}

/** Plantão em andamento. */
export function plantaoAgora(): string | null {
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  const dia = d.getDay();
  const min = d.getHours() * 60 + d.getMinutes();
  if (dia >= 1 && dia <= 5) return min >= 450 && min < 750 ? "Manhã" : min >= 750 && min <= 1080 ? "Tarde" : null;
  return dia === 6 && min >= 510 && min <= 780 ? "Sábado" : null;
}
