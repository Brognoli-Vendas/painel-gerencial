import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { Logo } from "@/components/Logo";
import { MetasView, type Regra } from "./view";
import "./metas.css";

export const metadata: Metadata = { title: "Cadastro de metas 2027" };
export const dynamic = "force-dynamic";

export default async function Metas() {
  const { perfil } = await exigirSessao();
  const supabase = await createClient();
  // A permissão é decidida no banco (admin ou diretoria); quem não pode recebe erro e volta ao início.
  const { data, error } = await supabase.rpc("metas_ler", { p_ano: 2027 });
  if (error || !data) redirect("/?erro=sem-permissao");
  const d = data as { regras: Regra[]; publicado_em: string | null; publicadas: number };
  return (
    <>
      <header className="mt-top">
        <div className="wrap">
          <Logo />
          <a href="/">← Voltar ao painel</a>
          <span className="sp">{perfil.nome}</span>
        </div>
      </header>
      <main className="wrap mt">
        <MetasView regras={d.regras} publicadoEm={d.publicado_em} publicadas={d.publicadas} />
      </main>
    </>
  );
}
