import type { Metadata } from "next";
import "../admin.css";
import { LogView } from "../admin/log/view";

export const metadata: Metadata = { title: "Log de acessos", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Mesmo conteúdo de /admin/log, sem o cabeçalho da administração: é mostrado dentro da tela do painel (iframe), com o menu lateral. */
export default function LogEmbutido({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <main className="adm" style={{ padding: "4px 0 40px" }}>
      <LogView searchParams={searchParams} base="/log-embed" embed />
    </main>
  );
}
