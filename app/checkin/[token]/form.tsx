"use client";
import { useEffect, useState } from "react";

type R = { ok: boolean; erro?: string | null; nome?: string; equipe?: string; vertical?: string | null; roleta?: string | null; plantao?: string; status?: string; posicao?: number | null; total?: number | null; modo?: string; resultado?: string };

const ERROS: Record<string, string> = {
  usuario_nao_encontrado: "Não encontramos esse ID no Bitrix. Confira o número e tente de novo.",
  usuario_inativo: "Esse usuário está inativo no Bitrix. Procure o gerente.",
  nao_pertence_equipe: "A equipe desse ID no Bitrix não é desta agência. Use o QR da agência da sua equipe.",
  equipe_nao_configurada: "A roleta da sua equipe ainda não está ligada ao check-in. Avise o gerente.",
  fora_do_horario: "O check-in ainda não abriu. Ele abre no início do plantão: 8h e 13h (segunda a sexta) e 9h (sábado).",
  prazo_encerrado: "O prazo de check-in terminou (15 minutos após o início do plantão). Procure o gerente ou assistente para entrar na roleta.",
  roleta_nao_encontrada: "Não encontramos a roleta deste plantão. Avise o gerente.",
  falha_bitrix: "Não foi possível gravar no Bitrix agora. Tente de novo em instantes.",
  muitas_tentativas: "Muitas tentativas seguidas. Aguarde alguns minutos.",
  indisponivel: "O sistema não respondeu. Tente de novo em instantes.",
  qr_invalido: "Este QR não está ativo. Procure o gerente.",
  pausado: "O check-in está pausado no momento. Procure o gerente.",
  termos: "É preciso aceitar os termos para fazer o check-in.",
};

export function Form({ token, agencia, termos }: { token: string; agencia: string; termos: string }) {
  const [id, setId] = useState("");
  const [passo, setPasso] = useState<"id" | "conf" | "fim">("id");
  const [r, setR] = useState<R | null>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [aceite, setAceite] = useState(false);
  const [ver, setVer] = useState(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem("ck_id");
      if (v) setId(v);
    } catch {}
  }, []);

  async function chamar(acao: "consultar" | "entrada" | "saida"): Promise<R | null> {
    setBusy(true);
    setMsg("");
    try {
      const resp = await fetch("/api/checkin", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token, user: id, acao, termos: aceite }) });
      const j = (await resp.json()) as R;
      setBusy(false);
      if (!j.ok) {
        setMsg(ERROS[j.erro ?? ""] ?? "Não foi possível concluir. Tente de novo.");
        return null;
      }
      return j;
    } catch {
      setBusy(false);
      setMsg(ERROS.indisponivel);
      return null;
    }
  }

  async function continuar(e: React.FormEvent) {
    e.preventDefault();
    if (!id.trim()) return;
    const j = await chamar("consultar");
    if (j) {
      try { localStorage.setItem("ck_id", id.trim()); } catch {}
      setR(j);
      setAceite(false);
      setPasso("conf");
    }
  }

  async function agir(acao: "entrada" | "saida") {
    const j = await chamar(acao);
    if (j) { setR(j); setPasso("fim"); }
  }

  const naFila = r?.status === "na_fila";
  return (
    <section className="ck-card">
      <p className="ck-eq">Agência {agencia}</p>
      {passo === "id" && (
        <form onSubmit={continuar}>
          <h1>Check-in do plantão</h1>
          <label htmlFor="ck-id">Seu ID do Bitrix</label>
          <input id="ck-id" inputMode="numeric" autoComplete="off" pattern="[0-9]*" maxLength={8} value={id} onChange={(e) => setId(e.target.value.replace(/\D/g, ""))} placeholder="Ex.: 17772" />
          <button className="ck-btn" disabled={busy || !id.trim()}>{busy ? "Verificando…" : "Continuar"}</button>
        </form>
      )}
      {passo === "conf" && r && (
        <div>
          <h1>{r.nome}</h1>
          <div className="ck-det">
            {r.equipe && <div><span>Equipe</span><b>{r.equipe}</b></div>}
            {r.vertical && <div><span>Vertical</span><b>{r.vertical}</b></div>}
            {r.roleta && <div><span>Roleta</span><b>{r.roleta}</b></div>}
          </div>
          <p className="ck-nota">ID {id}. Não é você? <button className="ck-lk" onClick={() => { setPasso("id"); setMsg(""); }}>Trocar o ID</button></p>
          {naFila ? (
            <>
              <p className="ck-status on">Você está na fila{r.posicao ? ` · ${r.posicao}º a receber` : ""}{r.total ? ` de ${r.total}` : ""}</p>
              <button className="ck-btn out" disabled={busy} onClick={() => agir("saida")}>{busy ? "Enviando…" : "Fazer check-out"}</button>
            </>
          ) : (
            <>
              <p className="ck-status">Você ainda não fez check-in{r.plantao ? ` no plantão da ${r.plantao.toLowerCase()}` : ""}.</p>
              <label className="ck-aceite"><input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} /> <span>Li e aceito os <button type="button" className="ck-lk" onClick={() => setVer(!ver)}>termos de uso</button></span></label>
              {ver && <p className="ck-termos">{termos}</p>}
              <button className="ck-btn" disabled={busy || !aceite} onClick={() => agir("entrada")}>{busy ? "Enviando…" : "Fazer check-in"}</button>
            </>
          )}
        </div>
      )}
      {passo === "fim" && r && (
        <div>
          <h1>{r.resultado?.startsWith("saida") ? "Check-out feito" : r.resultado?.startsWith("ja_estava") ? "Você já estava na fila" : "Check-in feito"}</h1>
          <p className="ck-nota">{r.nome}{r.roleta ? ` · ${r.roleta}` : ""}</p>
          {r.status === "na_fila" && <p className="ck-status on">Posição na fila: {r.posicao}º de {r.total}</p>}
          {r.modo === "sombra" && <p className="ck-aviso">Fase de testes: o registro ficou só no painel e a roleta real não foi alterada.</p>}
          <button className="ck-btn ghost" onClick={() => { setPasso("id"); setR(null); }}>Voltar</button>
        </div>
      )}
      {msg && <p className="ck-erro" role="alert">{msg}</p>}
    </section>
  );
}
