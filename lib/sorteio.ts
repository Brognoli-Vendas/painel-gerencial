import "server-only";
import { rpcSegredo } from "@/lib/rpc-segredo";
import { equipesVisiveis } from "@/lib/checkin";
import type { Perfil } from "@/lib/permissions";

/**
 * Sorteio da fila do plantão do Centro Terceiros (CET1 e CET2 dividem a mesma roleta).
 * O fluxo do n8n embaralha quem já fez check-in, grava a ordem no Bitrix e avisa esses corretores e os gerentes.
 */
export const EQUIPE_SORTEIO = "CET1";
const URL_SORTEIO = process.env.SORTEIO_N8N_URL || "https://n8n.brognoli.com.br/webhook/sorteio-centro";

export type RespostaSorteio = {
  ok: boolean;
  erro?: string | null;
  modo?: string;
  plantao?: string;
  data?: string;
  ordem?: { id: string; nome: string }[];
  gerentes?: string[];
  sem_whatsapp?: string[];
  sem_email?: string[];
};

/** Gerente e assistente (e administração) que enxergam a roleta do Centro Terceiros. */
export function podeSortear(p: Perfil, permissoes: Record<string, boolean | undefined>) {
  if (!p.admin && p.nivel !== "gerente" && p.nivel !== "assistente") return false;
  if (!permissoes["operacao-checkin"]) return false;
  return equipesVisiveis(p).some((e) => e.codigo === "CET1" || e.codigo === "CET2");
}

export type Sorteio = { quando: string; por: string; modo: string; ordem: { id: string; nome: string }[] };

/** Texto guardado no registro: "id=Nome;id=Nome | por Fulano". */
export function textoDoSorteio(ordem: { id: string; nome: string }[], por: string) {
  return ordem.map((c) => c.id + "=" + c.nome.replace(/[;=|]/g, " ")).join(";") + " | por " + por;
}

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

/** Plantão em andamento, com os mesmos horários do fluxo do n8n. */
export function plantaoAgora(): string | null {
  // Fora da produção dá para testar fora do horário; o fluxo do n8n só aceita isso no modo de teste.
  return plantaoPeloHorario() ?? (process.env.VERCEL_ENV === "production" ? null : "Teste");
}

function plantaoPeloHorario(): string | null {
  const d = new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
  const dia = d.getDay();
  const min = d.getHours() * 60 + d.getMinutes();
  if (dia >= 1 && dia <= 5) return min >= 450 && min < 750 ? "Manhã" : min >= 750 && min <= 1080 ? "Tarde" : null;
  return dia === 6 && min >= 510 && min <= 780 ? "Sábado" : null;
}

export async function chamarSorteio(por: string): Promise<RespostaSorteio | null> {
  const segredo = process.env.CHECKIN_SEGREDO || (await rpcSegredo<string>("checkin_gateway", {}));
  if (typeof segredo !== "string" || !segredo) return null;
  try {
    const r = await fetch(URL_SORTEIO, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ segredo, por, ambiente: process.env.VERCEL_ENV === "production" ? "producao" : "dev" }),
      cache: "no-store",
      signal: AbortSignal.timeout(40_000),
    });
    if (!r.ok) return null;
    const t = await r.text();
    return t ? (JSON.parse(t) as RespostaSorteio) : null;
  } catch {
    return null;
  }
}
