import "server-only";
import { createHash } from "node:crypto";
import { rpcSegredo } from "@/lib/rpc-segredo";
import { EQUIPES_CADASTRO } from "@/lib/equipes-codigos";
import type { Perfil } from "@/lib/permissions";

export type AgenciaCheckin = {
  codigo: string;
  nome: string;
  ativo: boolean;
  modo: string;
  pausado: boolean;
  termos_versao: string;
  termos_texto: string;
};

export type RespostaN8n = {
  ok: boolean;
  erro?: string | null;
  modo?: string;
  equipe?: string;
  vertical?: string | null;
  roleta?: string | null;
  agencia?: string | null;
  nome?: string;
  acao?: string;
  plantao?: string;
  status?: string;
  posicao?: number | null;
  total?: number | null;
  elemento?: string | null;
  resultado?: string;
  filas?: { nome: string; pos: number; corretores: { id: string; nome: string }[] }[];
};

const URL_N8N = process.env.CHECKIN_N8N_URL || "https://n8n.brognoli.com.br/webhook/checkin-roleta";

/** Equipes que têm roleta ligada ao check-in (as demais ficam de fora até serem mapeadas). */
export const EQUIPES_COM_ROLETA = ["CET1", "CET2", "COT1", "INT2", "COT3", "CMT3", "TRT1", "INL1", "CML1", "CEL1", "ESL1", "KOL1"];

/** Cada QR é de uma agência; a equipe, a vertical e a roleta do corretor vêm do Bitrix, no n8n. */
export async function agenciaPorToken(token: string): Promise<AgenciaCheckin | null> {
  if (!/^[a-f0-9]{24}$/.test(token)) return null;
  const r = await rpcSegredo<AgenciaCheckin[]>("checkin_agencia_por_token", { p_token: token });
  return r && r[0] ? r[0] : null;
}

let cacheSegredo: { v: string; t: number } | null = null;
/** O segredo do gateway fica no banco (tabela de configuração do check-in), lido só pelo servidor; assim não depende de variável de ambiente. */
async function segredoGateway(): Promise<string | null> {
  if (process.env.CHECKIN_SEGREDO) return process.env.CHECKIN_SEGREDO;
  if (cacheSegredo && Date.now() - cacheSegredo.t < 300_000) return cacheSegredo.v;
  const v = await rpcSegredo<string>("checkin_gateway", {});
  if (typeof v !== "string" || !v) return null;
  cacheSegredo = { v, t: Date.now() };
  return v;
}

/** Fala com o fluxo do n8n, que lê e grava as listas de roleta no Bitrix. Devolve null se o fluxo não responder. */
export async function chamarN8n(corpo: { equipe?: string; agencia?: string; acao: "consultar" | "entrada" | "saida" | "fila"; user?: string; anterior?: string }): Promise<RespostaN8n | null> {
  const segredo = await segredoGateway();
  if (!segredo) return null;
  try {
    const r = await fetch(URL_N8N, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...corpo, segredo }),
      cache: "no-store",
      signal: AbortSignal.timeout(25_000),
    });
    if (!r.ok) return null;
    const t = await r.text();
    return t ? (JSON.parse(t) as RespostaN8n) : null;
  } catch {
    return null;
  }
}

/** Plantão da última entrada do corretor hoje. O fluxo usa para devolver à manhã quem sai e volta antes das 13h. */
export async function plantaoDoDia(user: string): Promise<string | undefined> {
  const h = await rpcSegredo<{ bitrix_user_id: number | null; plantao: string | null; resultado: string | null; modo: string | null; criado_em: string }[]>("checkin_listar", { p_dias: 1 });
  const dia = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const hoje = dia(new Date());
  const ultima = (h ?? []).find((l) => String(l.bitrix_user_id) === user && /^(entrada|ja_estava)/.test(l.resultado ?? "") && l.modo !== "sombra" && dia(new Date(l.criado_em)) === hoje);
  return ultima?.plantao ?? undefined;
}

export function hashIp(ip: string): string {
  return createHash("sha256").update(ip + (process.env.SNAPSHOT_SEGREDO ?? "")).digest("hex").slice(0, 24);
}

export async function registrar(d: { equipe: string; agencia?: string; user?: string; nome?: string; plantao?: string; acao: string; resultado?: string; posicao?: number | null; modo?: string; termos?: string; ip_hash?: string }) {
  await rpcSegredo("checkin_registrar", { p_dado: d });
}

/** Equipes que a pessoa enxerga: gerente só as suas; diretoria, assistente comercial e administração, todas. */
export function equipesVisiveis(p: Perfil) {
  const todas = EQUIPES_CADASTRO.filter((e) => EQUIPES_COM_ROLETA.includes(e.codigo));
  return p.admin || p.nivel !== "gerente" ? todas : todas.filter((e) => p.equipes.includes(e.codigo));
}
