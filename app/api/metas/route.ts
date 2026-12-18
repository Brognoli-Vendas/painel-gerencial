import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ANO = 2027;

function msg(e: { message?: string } | null): string {
  const m = e?.message ?? "";
  return m && m.length < 200 && !/^(new row|duplicate|violates|permission)/i.test(m) ? m : "Não foi possível concluir. Confira os dados e tente de novo.";
}

/** Salva o rascunho ou publica as metas. As regras de permissão e de validação ficam no banco (metas_salvar / metas_publicar). */
export async function POST(req: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ erro: "Sessão expirada. Entre de novo." }, { status: 401 });

  let c: { op?: string; regras?: unknown };
  try { c = await req.json(); } catch { return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 }); }

  if (c.op === "salvar" || c.op === "publicar") {
    if (!Array.isArray(c.regras)) return NextResponse.json({ erro: "Pedido inválido." }, { status: 400 });
    const { error } = await supabase.rpc("metas_salvar", { p_ano: ANO, p_regras: c.regras });
    if (error) return NextResponse.json({ erro: msg(error) });
    if (c.op === "salvar") return NextResponse.json({ ok: "Rascunho salvo." });
    const { data, error: e2 } = await supabase.rpc("metas_publicar", { p_ano: ANO });
    if (e2) return NextResponse.json({ erro: msg(e2) });
    return NextResponse.json({ ok: `Metas publicadas: ${data} linhas (uma por equipe e mês).`, linhas: data });
  }
  return NextResponse.json({ erro: "Operação desconhecida." }, { status: 400 });
}
