import "server-only";
import { nektSql } from "@/lib/nekt";

/**
 * ID de usuário do Bitrix de cada corretor ativo (chave "nome|equipe"), do cadastro da Nekt. As telas de Operação usam o ID
 * para fazer check-in e check-out manual e para casar a fila do Bitrix (que traz IDs) com o corretor do painel.
 * Cópia em memória por 10 minutos; se a consulta falhar, segue com a última boa (ou vazia).
 */
let cache: { em: number; m: Map<string, string> } | null = null;

export async function idsBitrix(): Promise<Map<string, string>> {
  if (cache && Date.now() - cache.em < 600_000) return cache.m;
  try {
    const r = await nektSql("SELECT corretor_nome, equipe_nome, CAST(user_id AS varchar), CAST(active AS varchar) FROM nekt_service.dim_corretores_equipe");
    if (r.truncado) throw new Error("parcial");
    const m = new Map<string, string>();
    for (const l of r.linhas) if (l[2] && (l[3] === undefined || l[3] === "true")) m.set(`${l[0]}|${l[1]}`, l[2]);
    cache = { em: Date.now(), m };
    return m;
  } catch {
    return cache?.m ?? new Map();
  }
}
