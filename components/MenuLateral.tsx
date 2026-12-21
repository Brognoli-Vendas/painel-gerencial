"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import { CSS_MENU_LATERAL, ICONES, type ItemMenu } from "@/lib/menu-lateral-dados";

/**
 * Mesmo menu do painel (barra lateral no computador, gaveta no celular), para as telas fora do painel.
 * O desenho vem do CSS compartilhado em lib/menu-lateral-dados.ts.
 */
function Ico({ k }: { k: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONES[k]} />
    </svg>
  );
}

export function MenuLateral({
  menus, nome, nivel, planejamento, ativa,
}: { menus: ItemMenu[]; nome: string; nivel: string; planejamento: boolean; ativa: "metas" }) {
  const [aberto, setAberto] = useState(false);
  const [grupoAberto, setGrupoAberto] = useState(true);

  useEffect(() => {
    document.body.classList.toggle("mopen", aberto);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("keydown", esc); document.body.classList.remove("mopen"); };
  }, [aberto]);

  const sair = () => { fetch("/auth/signout", { method: "POST" }).finally(() => { location.href = "/login"; }); };
  const antes = menus.filter((m) => m.chave !== "admin");
  const admin = menus.find((m) => m.chave === "admin");
  const item = (m: ItemMenu) => (
    <a key={m.chave} href={m.href}>
      <span className="mi"><Ico k={m.chave} /></span>
      <span className="ml">{m.rotulo}</span>
    </a>
  );

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CSS_MENU_LATERAL }} />
      <header className="top">
        <div className="wrap">
          <Logo />
          <button type="button" className="mburger" aria-label="Abrir menu" aria-expanded={aberto} aria-controls="mdrawer" onClick={() => setAberto(true)}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true"><path d={ICONES.menu} /></svg>
          </button>
          <div className="mscr" onClick={() => setAberto(false)} />
          <div className="mdrawer" id="mdrawer">
            <div className="mdh">
              <b>Menu</b>
              <button type="button" className="mx" aria-label="Fechar menu" onClick={() => setAberto(false)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden="true"><path d={ICONES.fechar} /></svg>
              </button>
            </div>
            <nav className="menu" aria-label="Menu principal">
              {antes.map(item)}
              {planejamento && (
                <div className={"pl" + (grupoAberto ? "" : " fechado")}>
                  <button type="button" className="plb" aria-expanded={grupoAberto} onClick={() => setGrupoAberto((v) => !v)}>
                    <span className="mi"><Ico k="planejamento" /></span>
                    <span className="ml">Planejamento</span>
                    <span className="chev"><Ico k="chevron" /></span>
                  </button>
                  <div className="pls">
                    <a className="pli" href="/metas" aria-current={ativa === "metas" ? "true" : undefined}>
                      Cadastro de metas<span className="novo">novo</span>
                    </a>
                    <span className="pli off" aria-disabled="true">Financeiro<span className="soon">em breve</span></span>
                  </div>
                </div>
              )}
              {admin && item(admin)}
            </nav>
            <div className="user">
              <div className="uwho">
                <i className="av">{(nome.trim().charAt(0) || "?").toUpperCase()}</i>
                <span><b>{nome}</b>{nivel}</span>
              </div>
              <button type="button" className="sair" onClick={sair}>Sair</button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
