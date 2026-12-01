import { NextResponse } from "next/server";
import { exigirAdmin } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { EVENTO, LIMITE_RESUMO, aplicar, detalheDe, lerFiltros, nomesEmails, quando, type Linha } from "@/lib/log-acesso";

export const dynamic = "force-dynamic";

const cel = (v: string) => `"${v.replace(/"/g, '""').replace(/^[=+\-@]/, "'$&")}"`;

export async function GET(req: Request) {
  await exigirAdmin();
  const f = lerFiltros(Object.fromEntries(new URL(req.url).searchParams));
  const supabase = await createClient();
  const [{ data }, p] = await Promise.all([
    aplicar(supabase.from("registros_acesso").select("id, usuario_id, evento, tela, detalhe, criado_em"), f).order("id", { ascending: false }).limit(LIMITE_RESUMO),
    nomesEmails(supabase),
  ]);
  const linhas = ((data ?? []) as Linha[]).map((l) =>
    [quando(l.criado_em), l.usuario_id ? p.nome.get(l.usuario_id) ?? "" : "", EVENTO[l.evento] ?? l.evento, detalheDe(l, p.email)].map(cel).join(";"),
  );
  const corpo = "﻿" + ["Data e hora;Usuário;Evento;Tela ou detalhe", ...linhas].join("\r\n");
  return new NextResponse(corpo, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="log-de-acessos.csv"', "cache-control": "no-store" } });
}
