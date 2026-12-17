import type { Metadata } from "next";
import { exigirAdmin } from "@/lib/sessao";
import { rpcSegredo } from "@/lib/rpc-segredo";
import { Logo } from "@/components/Logo";
import qrcode from "qrcode-generator";

export const metadata: Metadata = { title: "QR codes do check-in", robots: { index: false } };
export const dynamic = "force-dynamic";

/** Endereço fixo que vai no QR (sempre o da produção, para o adesivo valer depois que o painel for ao ar). */
const BASE = "https://gestao.brognoli.com.br/checkin/";

/** QR nas cores da marca: módulos em cinza escuro (#3B3B3B) sobre branco, com margem de silêncio. */
function svg(url: string): string {
  const q = qrcode(0, "M");
  q.addData(url);
  q.make();
  return q.createSvgTag({ cellSize: 8, margin: 3, scalable: true }).replace("<path ", '<path fill="#3B3B3B" ');
}

type Ag = { codigo: string; nome: string; token: string; ativo: boolean; equipes: string };

const CSS = `
.ck-adm{--g:#3B3B3B;--y:#FDC10C;--line:#E4E4DF;--mut:#6B6B68;font-family:"Albert Sans Variable","Albert Sans",system-ui,sans-serif;color:var(--g);background:#F4F4F1;padding:20px;min-height:100dvh}
.ck-adm h1{font-size:22px;margin:0 0 6px;letter-spacing:-.02em}
.ck-adm .info{font-size:14px;color:var(--mut);margin:0 0 6px;max-width:75ch}
.ck-adm .grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:22px;margin-top:18px}
.ck-adm .cartao{background:#fff;border:1px solid var(--line);border-radius:6px;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.06);break-inside:avoid;page-break-inside:avoid}
.ck-adm .topo{background:var(--y);padding:22px 26px 18px}
.ck-adm .lg-qr{height:34px;width:auto;color:var(--g);display:block}
.ck-adm .cartao h2{margin:22px 26px 0;font-size:30px;line-height:1.1;letter-spacing:-.02em;font-weight:700}
.ck-adm .ag{margin:6px 26px 0;font-size:18px;font-weight:600}
.ck-adm .qr{margin:16px 26px 0;border:2px solid var(--g);border-radius:8px;padding:8px}
.ck-adm .qr svg{display:block;width:100%;height:auto}
.ck-adm .passos{margin:16px 26px 0;padding:0;list-style:none;font-size:14px}
.ck-adm .passos li{display:flex;gap:10px;margin:0 0 7px}
.ck-adm .passos b{flex:none;width:22px;height:22px;border-radius:50%;background:var(--g);color:#fff;font-size:12px;display:grid;place-items:center}
.ck-adm .rodape{margin:14px 0 0;background:var(--g);color:#fff;font-size:12px;padding:10px 26px;display:flex;justify-content:space-between}
.ck-adm table{border-collapse:collapse;background:#fff;border:1px solid var(--line);font-size:14px;margin-top:22px}
.ck-adm th,.ck-adm td{text-align:left;padding:8px 12px;border-bottom:1px solid var(--line)}
.ck-adm th{font-size:12px;color:var(--mut)}
@media print{
  @page{size:A5 portrait;margin:0}
  .ck-adm{background:#fff;padding:0}
  .ck-adm .nao-imp{display:none}
  .ck-adm .grade{display:block;margin:0}
  .ck-adm .cartao{border:0;border-radius:0;box-shadow:none;width:148mm;min-height:210mm;break-after:page;page-break-after:always;display:flex;flex-direction:column;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .ck-adm .topo,.ck-adm .rodape,.ck-adm .passos b{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .ck-adm .rodape{margin-top:auto}
}
`;

export default async function Page() {
  await exigirAdmin();
  const ags = (await rpcSegredo<Ag[]>("checkin_agencias_tokens", {})) ?? [];
  const lista = ags.filter((a) => a.ativo);
  return (
    <main className="ck-adm">
      <style>{CSS}</style>
      <div className="nao-imp">
        <h1>QR codes do check-in</h1>
        <p className="info">Um QR fixo por agência, para imprimir e colar na parede. O corretor lê, informa o ID do Bitrix e o sistema descobre a equipe, a vertical e a roleta pelo cadastro dele no Bitrix. Para imprimir: Ctrl+P (ou Cmd+P), um cartão A5 por página.</p>
      </div>
      <div className="grade">
        {lista.map((a) => (
          <section key={a.codigo} className="cartao">
            <div className="topo"><Logo className="lg-qr" /></div>
            <h2>Check-in do plantão</h2>
            <div className="ag">Agência {a.nome}</div>
            <div className="qr" role="img" aria-label={`QR code do check-in da agência ${a.nome}`} dangerouslySetInnerHTML={{ __html: svg(BASE + a.token) }} />
            <ul className="passos">
              <li><b>1</b>Aponte a câmera do celular para o QR code.</li>
              <li><b>2</b>Digite o seu ID do Bitrix.</li>
              <li><b>3</b>Confirme o check-in ou o check-out.</li>
            </ul>
            <div className="rodape"><span>Vale para Terceiros e Lançamentos</span><span>{a.nome}</span></div>
          </section>
        ))}
      </div>
      <table className="nao-imp">
        <thead><tr><th>Agência</th><th>Equipes ligadas (Terceiros · Lançamentos)</th></tr></thead>
        <tbody>{lista.map((a) => (<tr key={a.codigo}><td>{a.nome}</td><td>{a.equipes}</td></tr>))}</tbody>
      </table>
    </main>
  );
}
