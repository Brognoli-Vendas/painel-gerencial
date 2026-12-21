/**
 * Menu lateral (computador) e gaveta (celular) do painel. Este arquivo é usado em dois lugares:
 * no painel (lib/menu-lateral.ts decora o menu do esboço) e na tela de Metas (components/MenuLateral.tsx).
 * Por isso não depende de "server-only": só tem os ícones, o CSS e a regra de quais menus aparecem.
 */
import type { Permissoes } from "@/lib/permissions";

/** Traçados dos ícones (24×24, traço). */
export const ICONES: Record<string, string> = {
  inicio: "M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z",
  bi: "M5 20V11M12 20V4M19 20v-6M3 20h18",
  equipe: "M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.3M15.5 4.2a3.5 3.5 0 0 1 0 6.6",
  pauta: "M9 4h6v3H9zM7 5.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V6.5a1 1 0 0 0-1-1h-1M9 12h6M9 16h4",
  operacao: "M21 12a9 9 0 1 1-3-6.7M21 4v5h-5",
  planejamento: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  admin: "M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z",
  chevron: "M6 9l6 6 6-6",
  menu: "M4 7h16M4 12h16M4 17h16",
  fechar: "M6 6l12 12M18 6L6 18",
};

export const ROTULOS_MENU: Record<string, string> = {
  inicio: "Início",
  bi: "BI Comercial",
  equipe: "Minha Equipe",
  pauta: "Gestão de pauta",
  operacao: "Operação",
  admin: "Administração",
};

export type ItemMenu = { chave: string; rotulo: string; href: string };

/**
 * Menus que a pessoa vê (mesma regra do painel: window.__menus). O destino é o painel, que abre a primeira tela
 * liberada do menu quando recebe "#m:<menu>".
 */
export function menusDe(p: Permissoes): ItemMenu[] {
  const m: string[] = ["inicio"];
  if (p["bi-fechamentos"] || p["bi-metas"]) m.push("bi");
  if (p["equipe-desempenho"]) m.push("equipe");
  if (p["pauta-gestao"]) m.push("pauta");
  if (p["operacao-roletas"] || p["operacao-checkin"] || p["equipe-reativacao"]) m.push("operacao");
  if (p["admin-usuarios"] || p["admin-log"]) m.push("admin");
  return m.map((k) => ({ chave: k, rotulo: ROTULOS_MENU[k], href: k === "inicio" ? "/" : `/#m:${k}` }));
}

export function svgIcone(chave: string, largura = 20): string {
  return `<svg width="${largura}" height="${largura}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONES[chave]}"/></svg>`;
}

export const CSS_MENU_LATERAL = `
.top .mburger,.top .mscr,.top .mdh{display:none}
.top .mi{display:inline-flex;flex:none;width:20px;height:20px;align-items:center;justify-content:center}
.top .mi svg{width:100%;height:100%;display:block}
.top .menu>:is(button,a),.top .plb{display:flex;align-items:center;gap:12px;width:100%;margin:0;border:0;border-radius:8px;background:transparent;font:inherit;text-align:left;text-decoration:none;cursor:pointer;white-space:nowrap;color:#fff}
.top .menu>:is(button,a) .ml,.top .plb .ml{min-width:0;overflow:hidden;text-overflow:ellipsis}
.top .menu .novo{display:inline-block;background:var(--y);color:#262626;font-size:10px;font-weight:600;line-height:1;padding:3px 7px;border-radius:999px;margin:0 0 0 auto;letter-spacing:.01em;align-self:center}
.top .soon{display:inline-block;font-size:10px;font-weight:600;line-height:1;padding:3px 7px;border-radius:999px;margin-left:auto;background:#4a4a4a;color:#cfcfca}
.top .pl{display:block;width:100%}
.top .pl .chev{margin-left:auto;display:inline-flex;width:18px;height:18px;transition:transform .15s}
.top .pl .chev svg{width:100%;height:100%}
.top .pl.fechado .chev{transform:rotate(-90deg)}
.top .pl.fechado .pls{display:none}
.top .pls{display:flex;flex-direction:column;gap:2px;padding:2px 0 4px}
.top .pli{display:flex;align-items:center;gap:8px;text-decoration:none;color:#e8e8e4;font-size:14px;border-radius:8px;white-space:nowrap}
.top .pli.off{color:#9a9a95;cursor:default}
.top .pli[aria-current=true]{background:var(--y);color:#262626;font-weight:600}
.top .pli[aria-current=true] .novo{background:#fff}
.top .uwho{display:flex;align-items:center;gap:10px;min-width:0}
.top .av{flex:none;width:36px;height:36px;border-radius:50%;background:var(--y);color:#262626;font-style:normal;font-weight:700;font-size:15px;display:inline-flex;align-items:center;justify-content:center}
.top .uwho>span{display:block;min-width:0;font-size:12px;line-height:1.35;color:#cfcfca}
.top .uwho>span b{display:block;font-size:14px;font-weight:600;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.top .user .sair,.top .user button[data-a=out]{cursor:pointer}
@media(min-width:901px){
body{padding-left:264px}
body .top{position:fixed;top:0;left:0;bottom:0;width:264px;z-index:30;background:#262626;color:#fff;overflow:hidden}
body .top .wrap{max-width:none;width:100%;margin:0;padding:0;height:100%;min-height:0;display:flex;flex-direction:column;flex-wrap:nowrap;align-items:stretch;justify-content:flex-start;gap:0}
body .top .logo{flex:none;align-self:flex-start;height:28px;width:80px;margin:22px 20px 14px}
body .top .mdrawer{display:flex;flex-direction:column;flex:1;min-height:0;min-width:0}
body .top .menu{order:0;flex:1;min-height:0;min-width:0;width:auto;display:flex;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:2px;padding:6px 12px 12px;overflow-x:hidden;overflow-y:auto}
body .top .menu>:is(button,a),body .top .plb{height:40px;min-height:40px;padding:0 12px;font-size:15px;font-weight:500;color:#fff}
body .top .menu>:is(button,a):hover,body .top .plb:hover,body .top .pli:not(.off):hover{background:#333}
body .top .menu>:is(button,a)[aria-current=true]{background:var(--y);color:#262626;font-weight:600;border:0;box-shadow:none}
body .top .menu>:is(button,a)[aria-current=true] .novo{background:#fff}
body .top .pli{height:38px;padding:0 12px 0 44px}
body .top .pli[aria-current=true]:hover{background:var(--y)}
body .top .user{order:0;flex:none;width:100%;margin:0;padding:14px 16px 16px;border-top:1px solid #4a4a4a;display:flex;flex-direction:column;flex-wrap:nowrap;align-items:stretch;justify-content:flex-start;gap:12px}
body .top .vc{display:flex;flex-direction:column;align-items:stretch;gap:4px;width:100%;font-size:12px;color:#b4b4af}
body .top .vc select{width:100%;max-width:none;height:34px}
body .top .user button[data-a=out],body .top .user .sair{height:36px;padding:0 14px;border:1px solid #4a4a4a;border-radius:8px;background:transparent;color:#e8e8e4;font-size:14px;font-weight:500}
body .top .user button[data-a=out]:hover,body .top .user .sair:hover{background:#333}
.wrap.fit{height:100vh}
}
@media(max-width:900px){
body .top{position:sticky;top:env(safe-area-inset-top,0px);z-index:20;background:#262626;color:#fff}
body .top .wrap{height:56px;min-height:56px;display:flex;flex-wrap:nowrap;justify-content:space-between;align-items:center;gap:0;padding-block:0}
body .top .logo{flex:none;width:63px;height:22px}
body .top .mburger{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin-right:-6px;background:transparent;border:0;color:#fff;border-radius:8px;cursor:pointer}
body .top .mdrawer{display:flex;flex-direction:column;position:fixed;top:0;right:0;bottom:0;width:min(316px,88vw);background:#fff;color:#262626;z-index:1100;overflow:auto;transform:translateX(105%);visibility:hidden;transition:transform .2s ease,visibility 0s linear .2s;box-shadow:-8px 0 24px rgba(0,0,0,.25)}
body.mopen .top .mdrawer{transform:none;visibility:visible;transition:transform .2s ease}
body .top .mscr{position:fixed;inset:0;background:rgba(20,20,20,.5);z-index:1099}
body.mopen .top .mscr{display:block}
body.mopen{overflow:hidden}
body .top .mdh{display:flex;align-items:center;justify-content:space-between;height:56px;min-height:56px;padding:0 8px 0 18px;border-bottom:1px solid #E4E4DF;font-size:16px;flex:none}
body .top .mx{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;background:transparent;border:0;color:inherit;border-radius:8px;cursor:pointer}
body .top .menu{order:0;display:flex;flex-direction:column;flex-wrap:nowrap;width:100%;gap:0;padding:8px 0 6px;overflow:visible}
body .top .menu>:is(button,a),body .top .plb{min-height:52px;padding:0 18px;gap:14px;border-radius:0;font-size:16px;font-weight:600;color:#262626}
body .top .mi{width:22px;height:22px}
body .top .menu>:is(button,a)[aria-current=true]{background:var(--y-soft);color:#262626;box-shadow:inset 4px 0 0 var(--y);border:0}
body .top .pl:not(.fechado)>.plb{background:#F4F4F1}
body .top .pls{padding:0;background:#F4F4F1;gap:0}
body .top .pli{min-height:48px;padding:0 18px 0 54px;font-size:15px;color:#262626}
body .top .pli.off{color:#6B6B68}
body .top .pli[aria-current=true]{background:var(--y-soft);box-shadow:inset 4px 0 0 var(--y);color:#262626}
body .top .soon{background:#E4E4DF;color:#6B6B68}
body .top .user{order:0;width:100%;margin:8px 0 0;flex-direction:column;flex-wrap:nowrap;align-items:stretch;justify-content:flex-start;gap:12px;padding:14px 18px 18px;border-top:1px solid #E4E4DF;color:#262626;display:flex}
body .top .uwho>span{display:block;color:#6B6B68}
body .top .uwho>span b{color:#262626}
body .top .vc{display:flex;flex-direction:column;align-items:stretch;gap:4px;font-size:13px;color:#6B6B68}
body .top .vc select{width:100%;max-width:none;min-height:44px;padding:0 10px;font-size:15px;color:#262626;background:#fff;border:1px solid #BDBDB8;border-radius:8px}
body .top .user button[data-a=out],body .top .user .sair{min-height:44px;padding:0 14px;border:1px solid #BDBDB8;border-radius:8px;background:#fff;color:#262626;font-size:15px;font-weight:500}
}
`;
