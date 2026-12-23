"use client";

import { useMemo, useState } from "react";

export type Regra = {
  ano: number; chave: string; equipe_codigo: string; segmento: Seg; nome: string;
  anual: number; sup_pct: number; modo: Modo; ini: number; fim: number; pct: number[];
};
type Seg = "terceiros" | "lancamentos" | "spe" | "terrenos";
type Modo = "igual" | "trim" | "manual";

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const MESES_L = MESES.map((m) => `${m.toLowerCase()}/2027`);
const SEGS: { id: Seg; tab: string; titulo: string; descr: string }[] = [
  { id: "terceiros", tab: "Terceiros", titulo: "Terceiros", descr: "Meta por equipe de Terceiros (comprador e proprietário)." },
  { id: "lancamentos", tab: "Lançamentos · equipes", titulo: "Lançamentos · equipes", descr: "Equipes de Lançamentos. A SPE tem aba própria e soma na vertical." },
  { id: "spe", tab: "Lançamentos SPE", titulo: "Lançamentos SPE", descr: "Segmento dentro de Lançamentos. A meta soma na vertical e é acompanhada à parte." },
  { id: "terrenos", tab: "Terrenos", titulo: "Terrenos de Incorporação", descr: "Terrenos de incorporação, agência Borda." },
];
const MODOS: { id: Modo; label: string; desc: string }[] = [
  { id: "igual", label: "Igual por mês", desc: "Mesma parcela em cada mês do período" },
  { id: "trim", label: "Em blocos trimestrais", desc: "Uma parcela a cada 3 meses (fev, mai, ago, dez)" },
  { id: "manual", label: "Manual", desc: "Você digita o % ou o valor de cada mês" },
];
const MODO_ROT: Record<Modo, string> = { igual: "Igual", trim: "Trimestral", manual: "Manual" };

function distribui(modo: Modo, ini: number, fim: number): number[] {
  const p = Array<number>(12).fill(0);
  if (modo === "trim") {
    let b = [1, 4, 7, 11].filter((m) => m >= ini && m <= fim);
    if (!b.length) b = [fim];
    b.forEach((m) => (p[m] = 100 / b.length));
  } else {
    const n = fim - ini + 1;
    for (let m = ini; m <= fim; m++) p[m] = 100 / n;
  }
  return p;
}
const f2 = (n: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fDec = (n: number, max: number) => n.toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: max });
const fBRL = (n: number) => "R$ " + f2(n);
const fMi = (n: number) => "R$ " + (n / 1e6).toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + " mi";
const fMil = (v: number, d = 1) => (v > 0.5 ? fDec(v / 1000, d) : "—");

function parseNum(s: string): number {
  s = s.replace(/[^0-9,.\-]/g, "");
  if (!s) return NaN;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : NaN;
}
function calc(t: Regra) {
  const vals = t.pct.map((p) => (t.anual * p) / 100);
  const sups = vals.map((v) => (v * t.sup_pct) / 100);
  const sumPct = t.pct.reduce((a, b) => a + b, 0);
  const sumVal = vals.reduce((a, b) => a + b, 0);
  return { vals, sups, sumPct, sumVal, sumSup: (sumVal * t.sup_pct) / 100, anualSup: (t.anual * t.sup_pct) / 100 };
}
const chaveJson = (r: Regra[]) => JSON.stringify(r.map((x) => [x.chave, x.anual, x.sup_pct, x.modo, x.ini, x.fim, x.pct.map((p) => Math.round(p * 1e6))]));

export function MetasView({ regras, publicadoEm, publicadas }: { regras: Regra[]; publicadoEm: string | null; publicadas: number }) {
  const [teams, setTeams] = useState<Record<string, Regra>>(() => Object.fromEntries(regras.map((r) => [r.chave, { ...r, pct: [...r.pct] }])));
  const [aba, setAba] = useState<"todas" | Seg>("terceiros");
  const [sel, setSel] = useState<Partial<Record<Seg, string>>>({});
  const [edit, setEdit] = useState<{ key: string; text: string } | null>(null);
  const [salvo, setSalvo] = useState(() => chaveJson(regras));
  const [pub, setPub] = useState<{ em: string | null; n: number }>({ em: publicadoEm, n: publicadas });
  const [aviso, setAviso] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirma, setConfirma] = useState(false);

  const ids = useMemo(() => Object.keys(teams), [teams]);
  const lista = useMemo(() => ids.map((id) => teams[id]), [ids, teams]);
  const C = useMemo(() => Object.fromEntries(ids.map((id) => [id, calc(teams[id])])), [ids, teams]);
  const sujo = chaveJson(lista) !== salvo;

  const upd = (id: string, fn: (t: Regra) => Regra) => { setTeams((s) => ({ ...s, [id]: fn(s[id]) })); setAviso(null); setConfirma(false); };
  const campo = (key: string, texto: string, aplica: (n: number) => void) => ({
    value: edit?.key === key ? edit.text : texto,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setEdit({ key, text: e.target.value });
      const n = parseNum(e.target.value);
      if (Number.isFinite(n) && n >= 0) aplica(n);
    },
    onBlur: () => setEdit(null),
  });

  const porSeg = (s: Seg) => lista.filter((t) => t.segmento === s);
  const soma = (s: Seg) => porSeg(s).reduce((a, t) => ({ anual: a.anual + t.anual, sup: a.sup + C[t.chave].anualSup }), { anual: 0, sup: 0 });
  const totAnual = lista.reduce((a, t) => a + t.anual, 0);
  const totSup = lista.reduce((a, t) => a + C[t.chave].anualSup, 0);
  const totMes = (m: number) => lista.reduce((a, t) => a + C[t.chave].vals[m], 0);
  const totMesS = (m: number) => lista.reduce((a, t) => a + C[t.chave].sups[m], 0);
  const semMeta = lista.filter((t) => t.anual <= 0);
  const naoFecham = lista.filter((t) => t.anual > 0 && Math.abs(C[t.chave].sumPct - 100) > 0.005);

  async function enviar(op: "salvar" | "publicar") {
    setOcupado(true); setAviso(null); setConfirma(false);
    try {
      const r = await fetch("/api/metas", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ op, regras: lista.map((t) => ({ chave: t.chave, anual: t.anual, sup_pct: t.sup_pct, modo: t.modo, ini: t.ini, fim: t.fim, pct: t.pct })) }),
      });
      const d = await r.json();
      if (!r.ok || d.erro) { setAviso({ tipo: "erro", texto: d.erro ?? "Não foi possível concluir." }); return; }
      setSalvo(chaveJson(lista));
      if (op === "publicar") setPub({ em: new Date().toISOString(), n: d.linhas ?? 0 });
      setAviso({ tipo: "ok", texto: d.ok });
    } catch { setAviso({ tipo: "erro", texto: "Sem conexão. Tente de novo." }); }
    finally { setOcupado(false); }
  }

  const kpis = [
    { dark: true, label: "Brognoli 2027", valor: fMi(totAnual), sub: "4 segmentos", sub2: "SuperMeta " + fMi(totSup) },
    { label: "Terceiros", valor: fMi(soma("terceiros").anual), sub: `${porSeg("terceiros").length} equipes`, sub2: "SuperMeta " + fMi(soma("terceiros").sup) },
    { label: "Lançamentos", valor: fMi(soma("lancamentos").anual + soma("spe").anual), sub: `equipes ${fMi(soma("lancamentos").anual)} + SPE ${fMi(soma("spe").anual)}`, sub2: "SuperMeta " + fMi(soma("lancamentos").sup + soma("spe").sup) },
    { label: "Terrenos de Incorporação", valor: fMi(soma("terrenos").anual), sub: "agência Borda", sub2: "SuperMeta " + fMi(soma("terrenos").sup) },
  ];

  const abrir = (s: "todas" | Seg, id?: string) => { setAba(s); if (id && s !== "todas") setSel((o) => ({ ...o, [s]: id })); setEdit(null); };

  let editor: React.ReactNode = null;
  if (aba !== "todas") {
    const sg = SEGS.find((s) => s.id === aba)!;
    const grupo = porSeg(aba);
    const selId = sel[aba] && teams[sel[aba]!]?.segmento === aba ? sel[aba]! : grupo[0].chave;
    const t = teams[selId], c = C[selId];
    const maxV = Math.max(...c.vals, 1);
    const diverge = Math.abs(c.sumPct - 100) > 0.005;
    const prox = SEGS[(SEGS.indexOf(sg) + 1) % SEGS.length];
    const setFaixa = (ini: number, fim: number) => upd(selId, (x) => ({ ...x, ini, fim, pct: x.modo === "manual" ? x.pct.map((p, m) => (m >= ini && m <= fim ? p : 0)) : distribui(x.modo, ini, fim) }));
    editor = (
      <div>
        <div className="mt-row">
          <div style={{ maxWidth: 520 }}><div className="mt-h2">{sg.titulo}</div><div className="mt-sub">{sg.descr}</div></div>
          <div className="mt-chips">
            {grupo.map((g) => (
              <button key={g.chave} type="button" aria-pressed={g.chave === selId} className="mt-chip" onClick={() => abrir(aba, g.chave)}>{g.nome}</button>
            ))}
          </div>
        </div>

        <div className="mt-fields">
          <div className="mt-f" style={{ flex: "1 1 170px" }}><span>Equipe vinculada</span><div className="mt-ro">{t.nome} <small>({t.equipe_codigo})</small></div></div>
          <label className="mt-f" style={{ flex: "1 1 130px" }}><span>Início</span>
            <select value={t.ini} onChange={(e) => { const n = +e.target.value; setFaixa(n, Math.max(n, t.fim)); }}>{MESES_L.map((l, i) => <option key={l} value={i}>{l}</option>)}</select></label>
          <label className="mt-f" style={{ flex: "1 1 130px" }}><span>Fim</span>
            <select value={t.fim} onChange={(e) => { const n = +e.target.value; setFaixa(Math.min(n, t.ini), n); }}>{MESES_L.map((l, i) => <option key={l} value={i}>{l}</option>)}</select></label>
          <label className="mt-f" style={{ flex: "1 1 170px" }}><span>Meta anual (R$, VGC)</span>
            <input type="text" inputMode="decimal" {...campo(selId + ":a", fBRL(t.anual), (n) => upd(selId, (x) => ({ ...x, anual: n })))} /></label>
          <label className="mt-f" style={{ flex: "1 1 150px" }}><span>% geral da SuperMeta</span>
            <input type="text" inputMode="decimal" {...campo(selId + ":s", fDec(t.sup_pct, 2), (n) => upd(selId, (x) => ({ ...x, sup_pct: n })))} />
            <small>Sobre a meta, vale para o ano todo</small></label>
          <label className="mt-f" style={{ flex: "1 1 170px" }}><span>SuperMeta anual (R$)</span>
            <input type="text" inputMode="decimal" {...campo(selId + ":sa", fBRL(c.anualSup), (n) => upd(selId, (x) => ({ ...x, sup_pct: x.anual > 0 ? (n / x.anual) * 100 : x.sup_pct })))} />
            <small>Ao editar, o % geral se ajusta</small></label>
        </div>

        <div className="mt-lab">Como distribuir no ano</div>
        <div className="mt-modos">
          {MODOS.map((md) => (
            <button key={md.id} type="button" aria-pressed={t.modo === md.id} className="mt-modo" onClick={() => upd(selId, (x) => ({ ...x, modo: md.id, pct: md.id === "manual" ? x.pct : distribui(md.id, x.ini, x.fim) }))}>
              <b>{md.label}</b><span>{md.desc}</span>
            </button>
          ))}
        </div>

        <div className="mt-scroll"><div className="mt-grid12">
          <div className="mt-bars" aria-hidden="true">
            <div className="mt-cap">Meta por mês</div>
            {MESES.map((_, m) => <div key={m} className="mt-barcol"><div style={{ height: m >= t.ini && m <= t.fim ? Math.round((c.vals[m] / maxV) * 100) : 0 }} /></div>)}
          </div>
          <div className="mt-line"><span />{MESES.map((m) => <div key={m} className="mt-mes">{m}</div>)}</div>
          <div className="mt-line"><span className="mt-rot">% da meta</span>
            {MESES.map((_, m) => {
              const on = m >= t.ini && m <= t.fim;
              return on ? <input key={m} type="text" inputMode="decimal" aria-label={`Percentual da meta em ${MESES_L[m]}`} className={"mt-cel" + (t.modo === "manual" ? " man" : "")}
                {...campo(`${selId}:p${m}`, t.modo !== "manual" && t.pct[m] < 0.005 ? "—" : fDec(t.pct[m], 2), (n) => upd(selId, (x) => { const p = [...x.pct]; p[m] = n; return { ...x, pct: p, modo: "manual" }; }))} />
                : <input key={m} disabled className="mt-cel off" value="—" aria-label={`Percentual em ${MESES_L[m]} (fora do período)`} readOnly />;
            })}</div>
          <div className="mt-line"><span className="mt-rot">Meta (R$)</span>
            {MESES.map((_, m) => {
              const on = m >= t.ini && m <= t.fim;
              return on ? <input key={m} type="text" inputMode="decimal" aria-label={`Meta em reais em ${MESES_L[m]}`} className={"mt-cel" + (t.modo === "manual" ? " man" : "")}
                {...campo(`${selId}:v${m}`, t.modo !== "manual" && t.pct[m] < 0.005 ? "—" : f2(c.vals[m]), (n) => upd(selId, (x) => { const p = [...x.pct]; p[m] = x.anual > 0 ? (n / x.anual) * 100 : 0; return { ...x, pct: p, modo: "manual" }; }))} />
                : <input key={m} disabled className="mt-cel off" value="—" aria-label={`Meta em ${MESES_L[m]} (fora do período)`} readOnly />;
            })}</div>
          <div className="mt-line"><span className="mt-rot">SuperMeta (R$)<small>Meta × {fDec(t.sup_pct, 2)}%</small></span>
            {MESES.map((_, m) => <div key={m} className={"mt-cel sup" + (m >= t.ini && m <= t.fim ? "" : " off")}>{m >= t.ini && m <= t.fim ? f2(c.sups[m]) : "—"}</div>)}</div>
        </div></div>

        {t.anual > 0 && (diverge ? (
          <div className="mt-box warn"><div><b>Os meses não fecham com o total do topo.</b> Os meses somam {fDec(c.sumPct, 2)}% ({fBRL(c.sumVal)}), e a meta anual do topo é {fBRL(t.anual)}.</div>
            <div className="mt-btns">
              <button type="button" className="mt-btn" onClick={() => upd(selId, (x) => { const k = calc(x); return k.sumPct > 0 ? { ...x, pct: x.pct.map((p) => (p / k.sumPct) * 100) } : x; })}>Ajustar os % para fechar o total do topo</button>
              <button type="button" className="mt-btn y" onClick={() => upd(selId, (x) => { const k = calc(x); return k.sumVal > 0 ? { ...x, anual: k.sumVal, pct: k.vals.map((v) => (v / k.sumVal) * 100) } : x; })}>Recalcular valores gerais</button></div></div>
        ) : (
          <div className="mt-box ok"><div><b>Fecha com o total anual.</b> Meses: 100% · Meta {fBRL(c.sumVal)} · SuperMeta {fBRL(c.sumSup)}.</div></div>
        ))}
        <p className="mt-hint">Ao editar um % ou um valor de mês, a distribuição passa para Manual. Recalcular valores gerais refaz a meta e a SuperMeta anuais a partir da soma dos meses.</p>
        <div className="mt-next"><button type="button" className="mt-btn" onClick={() => abrir(prox.id)}>Ir para {prox.tab}</button></div>
      </div>
    );
  }

  return (
    <>
      <div className="mt-head">
        <div><h1>Metas 2027</h1><p>Meta anual, % de SuperMeta e distribuição mensal por equipe.</p></div>
        <div className="mt-btns">
          <button type="button" className="mt-btn" disabled={ocupado || !sujo} onClick={() => enviar("salvar")}>Salvar rascunho</button>
          <button type="button" className="mt-btn y" disabled={ocupado} onClick={() => setConfirma(true)}>Publicar</button>
        </div>
      </div>
      <p className="mt-hint mt-intro">Estrutura igual à planilha atual (Data, Vertical, Equipe, Meta, SuperMeta). Valores em R$ (VGC). Só administradores e a diretoria veem esta tela.</p>

      {aviso && <div className={"mt-box " + (aviso.tipo === "ok" ? "ok" : "erro")} role="status"><div>{aviso.texto}</div></div>}
      {confirma && (
        <div className="mt-box warn" role="alertdialog" aria-label="Confirmar publicação">
          <div><b>Publicar as metas de 2027?</b> Salva o rascunho e gera uma linha por equipe e mês, no formato da planilha.
            {semMeta.length > 0 && <> Sem meta (ficam de fora): {semMeta.map((t) => `${t.nome} ${t.segmento === "spe" ? "SPE" : t.segmento === "terrenos" ? "Terrenos" : t.segmento === "lancamentos" ? "Lanç." : "Terc."}`).join(", ")}.</>}
            {naoFecham.length > 0 && <> Atenção: meses não fecham com o total em {naoFecham.map((t) => t.nome).join(", ")}.</>}</div>
          <div className="mt-btns"><button type="button" className="mt-btn" onClick={() => setConfirma(false)}>Cancelar</button>
            <button type="button" className="mt-btn y" disabled={ocupado} onClick={() => enviar("publicar")}>Confirmar e publicar</button></div>
        </div>
      )}

      <div className="mt-kpis">
        {kpis.map((k) => (
          <div key={k.label} className={"mt-kpi" + (k.dark ? " dark" : "")}><div className="l">{k.label}</div><div className="v">{k.valor}</div><div className="s">{k.sub}</div><div className="s2">{k.sub2}</div></div>
        ))}
      </div>

      <div className="mt-tabs" role="tablist">
        {[{ id: "todas" as const, tab: "Todas as verticais" }, ...SEGS].map((s) => (
          <button key={s.id} type="button" role="tab" aria-selected={aba === s.id} onClick={() => abrir(s.id)}>{s.tab}</button>
        ))}
      </div>

      <div className="mt-panel">
        {aba === "todas" ? (
          <div>
            <div className="mt-row"><div><div className="mt-h2">Todas as verticais</div><div className="mt-sub">Visão geral de 2027, só para consulta. Clique numa equipe para abrir e editar a meta dela.</div></div>
              <div className="mt-sub right">Meses em R$ mil<br />Linha de cima: Meta · linha de baixo: SuperMeta</div></div>
            <div className="mt-scroll"><div className="mt-todas">
              <div className="mt-tr head"><span>Equipe</span><span>Distribuição</span><span className="r">Meta anual (R$)</span><span className="r">SuperMeta anual (R$)</span>{MESES.map((m) => <span key={m} className="r">{m}</span>)}</div>
              {SEGS.map((sg) => {
                const g = soma(sg.id), rows = porSeg(sg.id);
                return (
                  <div key={sg.id}>
                    <div className="mt-tr grp"><b>{sg.titulo}</b><span>{rows.length} {rows.length === 1 ? "equipe" : "equipes"}</span><b className="r">{f2(g.anual)}</b><b className="r">{f2(g.sup)}</b>
                      {MESES.map((_, m) => <b key={m} className="r s">{fMil(rows.reduce((a, t) => a + C[t.chave].vals[m], 0), 0)}</b>)}</div>
                    {rows.map((t) => (
                      <button key={t.chave} type="button" className="mt-tr lin" aria-label={`Abrir e editar a meta de ${t.nome}`} onClick={() => abrir(sg.id, t.chave)}>
                        <span className="n">{t.nome}</span><span>{MODO_ROT[t.modo]}</span><span className="r b">{f2(t.anual)}</span>
                        <span className="r"><span className="b">{f2(C[t.chave].anualSup)}</span><small>{fDec(t.sup_pct, 2)}%</small></span>
                        {C[t.chave].vals.map((v, m) => <span key={m} className="r"><span className="b s">{fMil(v)}</span><small>{fMil(C[t.chave].sups[m])}</small></span>)}
                      </button>
                    ))}
                  </div>
                );
              })}
              <div className="mt-tr tot"><b>Brognoli 2027</b><span /><span className="r"><b>{f2(totAnual)}</b><small>Meta</small></span><span className="r"><b>{f2(totSup)}</b><small>SuperMeta</small></span>
                {MESES.map((_, m) => <span key={m} className="r"><b className="s">{fMil(totMes(m), 0)}</b><small>{fMil(totMesS(m), 0)}</small></span>)}</div>
            </div></div>
          </div>
        ) : editor}
        <div className="mt-foot">
          <span>{sujo ? "Alterações ainda não salvas." : "Rascunho salvo."} {pub.em ? `Última publicação: ${new Date(pub.em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })} (${pub.n} linhas).` : "Ainda não publicado."}</span>
        </div>
      </div>
    </>
  );
}
