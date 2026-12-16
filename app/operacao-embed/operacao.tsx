"use client";
import { useCallback, useEffect, useState } from "react";

type Eq = { codigo: string; nome: string; vert: string };
type Fila = { nome: string; pos: number; corretores: { id: string; nome: string }[] };
type Item = { codigo: string; nome: string; vert: string; r: { ok: boolean; erro?: string | null; modo?: string; filas?: Fila[] } | null };
type Linha = { id: number; nome: string | null; bitrix_user_id: number | null; acao: string; resultado: string | null; modo: string | null; criado_em: string };

const ROT: Record<string, string> = { entrada: "Check-in", saida: "Check-out", manual_entrada: "Check-in manual", manual_saida: "Check-out manual", consultar: "Consulta" };
const hora = (d: string) => new Date(d).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

function Filas({ f }: { f: Fila }) {
  const n = f.corretores.length;
  const ini = f.pos > n ? 0 : f.pos - 1;
  const ordem = n ? f.corretores.map((_, i) => f.corretores[(ini + i) % n]) : [];
  return (
    <div className="op-card">
      <h3>{f.nome.replace(/^Plant[ãa]o\s*/i, "Plantão ")}</h3>
      {n === 0 ? <p className="op-vazio">Ninguém na fila.</p> : (
        <ol>{ordem.map((c, i) => (<li key={c.id} className={i === 0 ? "op-prox" : ""}><span className="op-pos">{i + 1}</span><span>{c.nome}</span>{i === 0 && <span className="op-tag">Próximo</span>}</li>))}</ol>
      )}
    </div>
  );
}

export function Operacao({ tela }: { tela: "roletas" | "checkin" }) {
  const [eqs, setEqs] = useState<Eq[]>([]);
  const [manual, setManual] = useState(false);
  const [admin, setAdmin] = useState(false);
  const [eq, setEq] = useState("");
  const [itens, setItens] = useState<Item[]>([]);
  const [hist, setHist] = useState<Linha[]>([]);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const [uid, setUid] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/operacao?acao=equipes").then((r) => r.json()).then((j) => {
      setEqs(j.equipes ?? []); setManual(!!j.podeManual); setAdmin(!!j.admin);
      if (j.equipes?.length) setEq(j.equipes[0].codigo);
    }).catch(() => setErro("Não foi possível carregar as equipes."));
  }, []);

  const carregar = useCallback(async () => {
    if (tela === "checkin" && !eq) return;
    setBusy(true); setErro("");
    try {
      const q = tela === "checkin" ? "&equipe=" + eq : "";
      const j = await (await fetch("/api/operacao?acao=filas" + q)).json();
      setItens(j.filas ?? []);
      if (tela === "checkin") { const h = await (await fetch("/api/operacao?acao=historico&equipe=" + eq)).json(); setHist(h.linhas ?? []); }
    } catch { setErro("Não foi possível carregar as filas agora."); }
    setBusy(false);
  }, [tela, eq]);

  useEffect(() => { carregar(); const t = setInterval(carregar, 30000); return () => clearInterval(t); }, [carregar]);

  async function agir(op: "entrada" | "saida") {
    setMsg(""); setBusy(true);
    try {
      const resp = await fetch("/api/operacao", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ equipe: eq, user: uid, op }) });
      const j = await resp.json();
      const MOTIVO: Record<string, string> = { usuario_nao_encontrado: "ID não encontrado no Bitrix", nao_pertence_equipe: "o ID não pertence a esta equipe", fora_do_horario: "fora do horário de plantão", usuario_inativo: "usuário inativo" };
      setMsg(j.ok ? (op === "entrada" ? "Check-in feito: " : "Check-out feito: ") + (j.nome ?? "") + (j.modo === "sombra" ? " (fase de testes: a roleta real não foi alterada)" : "") : "Não foi possível: " + (MOTIVO[j.erro] ?? j.erro ?? "erro"));
      if (j.ok) setUid("");
    } catch { setMsg("Não foi possível concluir agora."); }
    setBusy(false); carregar();
  }

  const sombra = itens.some((i) => i.r?.modo === "sombra");
  return (
    <div>
      {sombra && <p className="op-aviso">Fase de testes: o painel lê as roletas reais do Bitrix, mas check-in e check-out ainda não gravam nelas.</p>}
      <div className="op-bar">
        {tela === "checkin" && (<div><label htmlFor="op-eq">Equipe</label><select id="op-eq" value={eq} onChange={(e) => setEq(e.target.value)}>{eqs.map((e) => <option key={e.codigo} value={e.codigo}>{e.nome} · {e.vert}</option>)}</select></div>)}
        <button className="op-btn g" onClick={carregar} disabled={busy}>{busy ? "Atualizando…" : "Atualizar"}</button>
        {admin && <a className="op-btn g" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }} href="/operacao-embed/qr" target="_blank" rel="noreferrer">QR codes para imprimir</a>}
      </div>
      {erro && <p className="op-erro">{erro}</p>}
      {tela === "roletas" && ["Terceiros", "Lançamentos"].map((v) => {
        const l = itens.filter((i) => i.vert === v);
        return l.length ? (<section key={v}><h2>{v}</h2>{l.map((i) => (<div key={i.codigo} style={{ marginBottom: 16 }}><h3>{i.nome}</h3>{i.r?.ok === false || !i.r ? <p className="op-erro">Não foi possível ler esta roleta.</p> : <div className="op-grid">{(i.r.filas ?? []).map((f) => <Filas key={f.nome} f={f} />)}</div>}</div>))}</section>) : null;
      })}
      {tela === "checkin" && (
        <>
          <h2>Quem está na fila</h2>
          {itens[0]?.r?.filas?.length ? <div className="op-grid">{itens[0].r.filas.map((f) => <Filas key={f.nome} f={f} />)}</div> : <p className="op-vazio">{busy ? "Carregando…" : "Nenhuma roleta encontrada para hoje."}</p>}
          {manual && (
            <div className="op-man">
              <div><label className="op-nota" htmlFor="op-id">Check-in ou check-out manual: ID do Bitrix</label><input id="op-id" inputMode="numeric" value={uid} onChange={(e) => setUid(e.target.value.replace(/\D/g, ""))} placeholder="Ex.: 17772" /></div>
              <button className="op-btn" disabled={busy || !uid} onClick={() => agir("entrada")}>Fazer check-in</button>
              <button className="op-btn k" disabled={busy || !uid} onClick={() => agir("saida")}>Fazer check-out</button>
              {msg && <p className="op-nota" style={{ width: "100%" }}>{msg}</p>}
            </div>
          )}
          <h2>Histórico de hoje</h2>
          {hist.length ? (<table><thead><tr><th>Horário</th><th>Corretor</th><th>Ação</th><th>Resultado</th></tr></thead><tbody>{hist.map((h) => (<tr key={h.id}><td>{hora(h.criado_em)}</td><td>{h.nome ?? "ID " + h.bitrix_user_id}</td><td>{ROT[h.acao] ?? h.acao}</td><td>{(h.resultado ?? "").replace(/_/g, " ")}{h.modo === "sombra" ? " (teste)" : ""}</td></tr>))}</tbody></table>) : <p className="op-vazio">Nenhum registro hoje.</p>}
        </>
      )}
    </div>
  );
}
