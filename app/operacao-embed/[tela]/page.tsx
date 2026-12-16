import { notFound } from "next/navigation";
import type { Metadata } from "next";
import "../operacao.css";
import { exigirSessao } from "@/lib/sessao";
import { Operacao } from "../operacao";

export const metadata: Metadata = { title: "Operação", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Roletas e Check-in dentro da tela do painel (quadro com o menu lateral), com dados reais do Bitrix via n8n. */
export default async function Page({ params }: { params: Promise<{ tela: string }> }) {
  const { tela } = await params;
  if (tela !== "operacao-roletas" && tela !== "operacao-checkin") notFound();
  const { permissoes } = await exigirSessao();
  if (!permissoes[tela]) notFound();
  return (
    <main className="op">
      <Operacao tela={tela === "operacao-roletas" ? "roletas" : "checkin"} />
    </main>
  );
}
