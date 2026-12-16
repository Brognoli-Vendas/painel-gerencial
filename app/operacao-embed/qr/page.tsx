import type { Metadata } from "next";
import { exigirAdmin } from "@/lib/sessao";
import { rpcSegredo } from "@/lib/rpc-segredo";
import { Logo } from "@/components/Logo";
import qrcode from "qrcode-generator";

export const metadata: Metadata = { title: "QR codes do check-in", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Endereço fixo que vai no QR (sempre o da produção, para o adesivo valer depois que o painel for ao ar). */
const BASE = "https://gestao.brognoli.com.br/checkin/";

function svg(url: string): string {
  const q = qrcode(0, "M");
  q.addData(url);
  q.make();
  return q.createSvgTag({ cellSize: 8, margin: 2, scalable: true });
}

export default async function Page() {
  await exigirAdmin();
  const eqs = (await rpcSegredo<{ codigo: string; nome: string; vert: string; token: string; ativo: boolean }[]>("checkin_equipes_tokens", {})) ?? [];
  const lista = eqs.filter((e) => e.ativo && !["TRL", "BLB1"].includes(e.codigo));
  return (
    <main style={{ fontFamily: "'Albert Sans Variable','Albert Sans',system-ui,sans-serif", color: "#262626", padding: 16 }}>
      <style>{`@media print{.nao-imp{display:none}.cartao{break-inside:avoid;page-break-inside:avoid}}.cartao{border:2px solid #262626;border-radius:14px;padding:18px;text-align:center;background:#fff}.cartao .qr svg{width:100%;max-width:260px;height:auto;display:block;margin:10px auto}.lg-qr{height:30px;width:auto;color:#262626}.grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:18px}`}</style>
      <div className="nao-imp" style={{ marginBottom: 16 }}>
        <h1 style={{ fontSize: 22, margin: "0 0 6px" }}>QR codes do check-in</h1>
        <p style={{ fontSize: 14, color: "#6B6B68", margin: "0 0 10px" }}>Um QR fixo por equipe, para imprimir e colar na agência. Cada cartão leva o corretor direto ao check-in da equipe. Para imprimir: Ctrl+P (ou Cmd+P).</p>
      </div>
      <div className="grade">
        {lista.map((e) => (
          <section key={e.codigo} className="cartao">
            <Logo className="lg-qr" />
            <h2 style={{ fontSize: 22, margin: "8px 0 0" }}>Check-in do plantão</h2>
            <p style={{ fontSize: 18, fontWeight: 600, margin: "4px 0 0" }}>{e.nome} · {e.vert}</p>
            <div className="qr" dangerouslySetInnerHTML={{ __html: svg(BASE + e.token) }} />
            <p style={{ fontSize: 14, margin: 0 }}>Aponte a câmera do celular, informe seu ID do Bitrix e confirme.</p>
            <p style={{ fontSize: 12, color: "#6B6B68", margin: "6px 0 0" }}>Equipe {e.codigo}</p>
          </section>
        ))}
      </div>
    </main>
  );
}
