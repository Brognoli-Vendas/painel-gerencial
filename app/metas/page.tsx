import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { exigirSessao } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import { MenuLateral } from "@/components/MenuLateral";
import { menusDe } from "@/lib/menu-lateral-dados";
import { MetasView, type Regra } from "./view";
import "./metas.css";

export const metadata: Metadata = { title: "Cadastro de metas 2027" };
export const dynamic = "force-dynamic";

export default async function Metas() {
  const { perfil, permissoes } = await exigirSessao();
  const supabase = await createClient();
  // A permissão é decidida no banco (administração, diretoria ou quem recebeu "metas-cadastro"); quem não pode recebe erro e volta ao início.
  const { data, error } = await supabase.rpc("metas_ler", { p_ano: 2027 });
  if (error || !data) redirect("/?erro=sem-permissao");
  const d = data as { regras: Regra[]; publicado_em: string | null; publicadas: number };
  return (
    <>
      <MenuLateral
        menus={menusDe(permissoes)}
        nome={perfil.nome}
        nivel={perfil.nivel === "diretoria" ? "Diretoria" : perfil.nivel === "gerente" ? "Gerente" : "Assistente comercial"}
        planejamento
        ativa="metas"
      />
      <main className="wrap mt">
        <MetasView regras={d.regras} publicadoEm={d.publicado_em} publicadas={d.publicadas} />
      </main>
    </>
  );
}
