import type { Metadata } from "next";
import "../checkin.css";
import { Logo } from "@/components/Logo";
import { equipePorToken } from "@/lib/checkin";
import { Form } from "./form";

export const metadata: Metadata = { title: "Check-in do plantão", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const eq = await equipePorToken(token);
  return (
    <main className="ck">
      <header className="ck-top"><Logo className="ck-logo" /></header>
      {!eq || !eq.ativo ? (
        <section className="ck-card">
          <h1>QR não reconhecido</h1>
          <p className="ck-nota">Este código não está ativo. Procure o gerente da sua equipe.</p>
        </section>
      ) : eq.pausado ? (
        <section className="ck-card">
          <h1>Check-in indisponível</h1>
          <p className="ck-nota">O check-in está pausado no momento. Procure o gerente da sua equipe.</p>
        </section>
      ) : (
        <Form token={token} equipe={`${eq.nome} · ${eq.vert}`} termos={eq.termos_texto} />
      )}
    </main>
  );
}
