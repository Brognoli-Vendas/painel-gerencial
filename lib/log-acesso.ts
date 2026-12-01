import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export const EVENTO: Record<string, string> = {
  login: "Entrou", falha_login: "Falha de login", saida: "Saiu", visualizacao_tela: "Abriu tela", alteracao_permissao: "Alterou permissão",
  usuario_criado: "Criou usuário", usuario_alterado: "Alterou usuário", senha_redefinida: "Redefiniu senha", acesso_desativado: "Desativou acesso",
  acesso_ativado: "Reativou acesso", senha_trocada: "Trocou a própria senha",
};

export const POR_PAGINA = 25;
export const LIMITE_RESUMO = 5000;

export type Filtros = { periodo: "hoje" | "7" | "30"; usuario: string; evento: string; tela: string; pagina: number };
export type Linha = { id: number; usuario_id: string | null; evento: string; tela: string | null; detalhe: Record<string, unknown> | null; criado_em: string };

type Params = Record<string, string | string[] | undefined>;
const um = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function lerFiltros(p: Params): Filtros {
  const periodo = um(p.periodo) === "hoje" ? "hoje" : um(p.periodo) === "30" ? "30" : "7";
  const pagina = Math.max(1, parseInt(um(p.pagina), 10) || 1);
  const usuario = /^[0-9a-f-]{36}$/i.test(um(p.usuario)) ? um(p.usuario) : "";
  const evento = um(p.evento) in EVENTO ? um(p.evento) : "";
  return { periodo, usuario, evento, tela: um(p.tela).slice(0, 80), pagina };
}

/** Início do período em horário de Brasília (UTC-3, sem horário de verão). */
export function inicioPeriodo(periodo: Filtros["periodo"]): string {
  const agora = new Date(Date.now() - 3 * 3600_000);
  const dia = Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth(), agora.getUTCDate());
  const dias = periodo === "hoje" ? 0 : periodo === "7" ? 6 : 29;
  return new Date(dia - dias * 86400_000 + 3 * 3600_000).toISOString();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function aplicar(q: any, f: Filtros) {
  q = q.gte("criado_em", inicioPeriodo(f.periodo));
  if (f.usuario) q = q.eq("usuario_id", f.usuario);
  if (f.evento) q = q.eq("evento", f.evento);
  if (f.tela) q = q.eq("tela", f.tela);
  return q;
}

export function qs(f: Filtros, extra: Partial<Filtros> = {}): string {
  const g = { ...f, ...extra };
  const u = new URLSearchParams();
  if (g.periodo !== "7") u.set("periodo", g.periodo);
  if (g.usuario) u.set("usuario", g.usuario);
  if (g.evento) u.set("evento", g.evento);
  if (g.tela) u.set("tela", g.tela);
  if (g.pagina > 1) u.set("pagina", String(g.pagina));
  const s = u.toString();
  return s ? `?${s}` : "";
}

export async function nomesEmails(supabase: SupabaseClient) {
  const { data } = await supabase.from("perfis").select("id, nome, email, nivel");
  const lista = (data ?? []) as { id: string; nome: string; email: string; nivel: string }[];
  return { lista, nome: new Map(lista.map((p) => [p.id, p.nome])), email: new Map(lista.map((p) => [p.id, p.email])), nivel: new Map(lista.map((p) => [p.id, p.nivel])) };
}

export function detalheDe(l: Linha, email: Map<string, string>): string {
  if (l.tela) return l.tela;
  const d = l.detalhe ?? {};
  const a = typeof d.alvo === "string" ? d.alvo : null;
  return a ? (email.get(a) ?? (typeof d.email === "string" ? d.email : a)) : typeof d.email === "string" ? d.email : "";
}

export const quando = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "medium" });
