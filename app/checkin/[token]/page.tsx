import type { Metadata } from "next";
import "../checkin.css";
import { Logo } from "@/components/Logo";
import { agenciaPorToken } from "@/lib/checkin";
import { Form } from "./form";

export const metadata: Metadata = { title: "Check-in do plantão", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function CheckinPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ag = await agenciaPorToken(token);
  return (
    <main className="ck">
      <header className="ck-top"><Logo className="ck-logo" /></header>
      {!ag || !ag.ativo ? (
        <section className="ck-card">
          <h1>QR não reconhecido</h1>
          <p className="ck-nota">Este código não está ativo. Procure o gerente da sua equipe.</p>
        </section>
      ) : ag.pausado ? (
        <section className="ck-card">
          <h1>Check-in indisponível</h1>
          <p className="ck-nota">O check-in está pausado no momento. Procure o gerente da sua equipe.</p>
        </section>
      ) : (
        <Form token={token} agencia={ag.nome} termos={ag.termos_texto} />
      )}
    </main>
  );
}
