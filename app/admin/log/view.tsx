import Link from "next/link";
import { exigirAdmin } from "@/lib/sessao";
import { createClient } from "@/lib/supabase/server";
import "../../admin-log.css";
import { EVENTO, POR_PAGINA, LIMITE_RESUMO, aplicar, detalheDe, lerFiltros, nomesEmails, qs, quando, type Linha } from "@/lib/log-acesso";

export async function LogView({ searchParams, base, embed }: { searchParams: Promise<Record<string, string | string[] | undefined>>; base: string; embed?: boolean }) {
  await exigirAdmin();
  const f = lerFiltros(await searchParams);
  const supabase = await createClient();

  const de = (f.pagina - 1) * POR_PAGINA;
  const [pag, resumo, pessoas] = await Promise.all([
    aplicar(supabase.from("registros_acesso").select("id, usuario_id, evento, tela, detalhe, criado_em", { count: "exact" }), f)
      .order("id", { ascending: false }).range(de, de + POR_PAGINA - 1),
    aplicar(supabase.from("registros_acesso").select("usuario_id, evento, tela"), { ...f, usuario: "", evento: "", tela: "" })
      .order("id", { ascending: false }).limit(LIMITE_RESUMO),
    nomesEmails(supabase),
  ]);

  const linhas = (pag.data ?? []) as Linha[];
  const total = pag.count ?? 0;
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const r = (resumo.data ?? []) as { usuario_id: string | null; evento: string; tela: string | null }[];
  const acessos = r.filter((x) => x.evento === "login").length;
  const falhas = r.filter((x) => x.evento === "falha_login").length;
  const vistas = r.filter((x) => x.evento === "visualizacao_tela");
  const quem = new Set(r.filter((x) => x.usuario_id).map((x) => x.usuario_id));
  const conta = (ks: (string | null)[]) => {
    const m = new Map<string, number>();
    ks.forEach((k) => k && m.set(k, (m.get(k) ?? 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  };
  const telas = conta(vistas.map((x) => x.tela));
  const ativos = conta(vistas.map((x) => x.usuario_id)).slice(0, 8);
  const maxT = telas[0]?.[1] ?? 1, maxA = ativos[0]?.[1] ?? 1;
  const truncado = r.length >= LIMITE_RESUMO;
  const temFiltro = !!(f.usuario || f.evento || f.tela);
  const a = total ? de + 1 : 0, b = Math.min(total, de + POR_PAGINA);
  const per = (p: Partial<typeof f>) => `${base}${qs(f, { pagina: 1, ...p })}`;

  return (
    <>
      {!embed && <h1>Log de acessos</h1>}
      {!embed && <p className="nota">Entradas no painel e telas visualizadas, por usuário. Horário de Brasília.</p>}

      <form method="get" className="logf" aria-label="Filtros do log">
        <div className="campo"><span>Período</span>
          <div className="seg" role="group" aria-label="Período">
            {([["hoje", "Hoje"], ["7", "7 dias"], ["30", "30 dias"]] as const).map(([v, t]) => (
              <Link prefetch={false} key={v} href={per({ periodo: v })} aria-current={f.periodo === v ? "true" : undefined}>{t}</Link>
            ))}
          </div>
        </div>
        <input type="hidden" name="periodo" value={f.periodo} />
        <label className="campo"><span>Usuário</span>
          <select name="usuario" defaultValue={f.usuario}>
            <option value="">Todos os usuários</option>
            {[...pessoas.lista].sort((x, y) => x.nome.localeCompare(y.nome, "pt-BR")).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </label>
        <label className="campo"><span>Evento</span>
          <select name="evento" defaultValue={f.evento}>
            <option value="">Todos os eventos</option>
            {Object.entries(EVENTO).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="campo"><span>Tela</span>
          <select name="tela" defaultValue={f.tela}>
            <option value="">Todas as telas</option>
            {[...new Set([...telas.map((t) => t[0]), ...(f.tela ? [f.tela] : [])])].sort((x, y) => x.localeCompare(y, "pt-BR")).map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <div className="linha logacts">
          <button type="submit" className="btn">Filtrar</button>
          {temFiltro && <Link prefetch={false} href={`${base}${qs({ ...f, usuario: "", evento: "", tela: "", pagina: 1 })}`} className="lk">Limpar filtros</Link>}
          <a className="btn sec" href={`/admin/log/csv${qs(f, { pagina: 1 })}`}>Exportar CSV</a>
        </div>
      </form>

      <div className="faixa" role="group" aria-label="Totais do período">
        <div><span>Acessos</span><b>{acessos}</b></div>
        <div><span>Usuários que acessaram</span><b>{quem.size}</b></div>
        <div><span>Telas visualizadas</span><b>{vistas.length}</b></div>
        <div><span>Falhas de login</span><b>{falhas}</b></div>
      </div>
      {truncado && <p className="nota">Totais e painéis consideram os {LIMITE_RESUMO.toLocaleString("pt-BR")} registros mais recentes do período.</p>}

      <div className="logcols">
        <section>
          <div className="tw">
            <table>
              <thead><tr><th>Data e hora</th><th>Usuário</th><th>Evento</th><th>Tela ou detalhe</th></tr></thead>
              <tbody>
                {linhas.map((l) => (
                  <tr key={l.id}>
                    <td className="num" style={{ whiteSpace: "nowrap" }}>{quando(l.criado_em)}</td>
                    <td>{l.usuario_id ? (pessoas.nome.get(l.usuario_id) ?? "—") : "—"}<div className="nota">{l.usuario_id ? pessoas.nivel.get(l.usuario_id) ?? "" : ""}</div></td>
                    <td>{EVENTO[l.evento] ?? l.evento}</td>
                    <td>{detalheDe(l, pessoas.email)}</td>
                  </tr>
                ))}
                {!linhas.length && <tr><td colSpan={4}>Nenhum registro neste filtro.</td></tr>}
              </tbody>
            </table>
          </div>
          <nav className="pager" aria-label="Paginação">
            <span className="nota">{total ? `Mostrando ${a}–${b} de ${total.toLocaleString("pt-BR")}` : "Sem registros"}</span>
            <span className="linha">
              {f.pagina > 1 ? <Link prefetch={false} className="btn sec" href={`${base}${qs(f, { pagina: f.pagina - 1 })}`}>← Anterior</Link> : <span className="btn sec off" aria-disabled="true">← Anterior</span>}
              <span className="nota">Página {Math.min(f.pagina, paginas)} de {paginas}</span>
              {f.pagina < paginas ? <Link prefetch={false} className="btn sec" href={`${base}${qs(f, { pagina: f.pagina + 1 })}`}>Próxima →</Link> : <span className="btn sec off" aria-disabled="true">Próxima →</span>}
            </span>
          </nav>
        </section>
        <aside>
          <div className="card"><h2 style={{ marginTop: 0 }}>Telas mais vistas</h2>
            {telas.slice(0, 8).map(([t, n]) => (
              <Link prefetch={false} key={t} className="barra" href={per({ tela: t, evento: "visualizacao_tela" })}><span>{t}</span><i style={{ width: `${Math.max(6, (n / maxT) * 100)}%` }} /><b>{n}</b></Link>
            ))}
            {!telas.length && <p className="nota">Sem dados no período.</p>}
          </div>
          <div className="card" style={{ marginTop: 12 }}><h2 style={{ marginTop: 0 }}>Usuários mais ativos</h2>
            {ativos.map(([u, n]) => (
              <Link prefetch={false} key={u} className="barra" href={per({ usuario: u })}><span>{pessoas.nome.get(u) ?? "—"}</span><i style={{ width: `${Math.max(6, (n / maxA) * 100)}%` }} /><b>{n}</b></Link>
            ))}
            {!ativos.length && <p className="nota">Sem dados no período.</p>}
          </div>
        </aside>
      </div>
    </>
  );
}
