import "server-only";

/**
 * Celular e tablet (até 900 px): menu em gaveta (barra compacta de 56 px com o botão ☰) e filtros recolhidos
 * (resumo de uma linha + botão "Filtros" que abre uma folha por baixo). No desktop nada muda:
 * a gaveta vira `display:contents` e os elementos novos ficam escondidos.
 * As trocas no código do esboço são exatas: se o alvo não aparecer uma vez, a página não monta (falha fechada).
 */
const ICO_MENU = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
const ICO_X = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const ICO_FILTRO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16l-6 8v6l-4-2v-4z"/></svg>';

const TROCAS: [string, string][] = [
  [
    "'+Ie()+'<nav class=\"menu\" aria-label=\"Menu principal\">",
    "'+Ie()+'<button type=\"button\" class=\"mburger\" data-mnav aria-label=\"Abrir menu\" aria-expanded=\"false\" aria-controls=\"mdrawer\">" + ICO_MENU + "</button><div class=\"mscr\" data-mnavx></div><div class=\"mdrawer\" id=\"mdrawer\"><div class=\"mdh\"><b>'+f(e.nome)+\" · \"+f(e.nivel)+'</b><button type=\"button\" class=\"mx\" data-mnavx aria-label=\"Fechar menu\">" + ICO_X + "</button></div><nav class=\"menu\" aria-label=\"Menu principal\">",
  ],
  ["Sair</button></div></div></header>", "Sair</button></div></div></div></header>"],
];

const CSS = `
.mdrawer{display:contents}.mburger,.mscr,.mdh,.fsum,.fhd,.fft,.fscr{display:none}
@media(max-width:900px){
.top .wrap{height:56px;min-height:56px;flex-wrap:nowrap;justify-content:space-between;align-items:center;gap:0;padding-block:0}
.mburger{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;margin-right:-6px;background:transparent;border:0;color:#fff;border-radius:8px}
.mdrawer{display:flex;flex-direction:column;position:fixed;top:0;right:0;bottom:0;width:min(300px,86vw);background:#fff;color:#262626;z-index:1100;overflow:auto;transform:translateX(105%);visibility:hidden;transition:transform .2s ease,visibility 0s linear .2s;box-shadow:-8px 0 24px rgba(0,0,0,.25)}
body.mopen .mdrawer{transform:none;visibility:visible;transition:transform .2s ease}
.mscr{position:fixed;inset:0;background:rgba(20,20,20,.55);z-index:1099}
body.mopen .mscr{display:block}
body.mopen,body.fopen{overflow:hidden}
.mdh{display:flex;align-items:center;justify-content:space-between;height:56px;min-height:56px;padding:0 8px 0 18px;border-bottom:1px solid #E4E4DF;font-size:16px;flex:none}
.mx,.fx{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;background:transparent;border:0;color:inherit;border-radius:8px}
.mdrawer .menu{order:0;display:flex;flex-direction:column;flex-wrap:nowrap;width:100%;gap:0;padding:12px 0 6px;overflow:visible}
.mdrawer .menu button{width:100%;min-height:52px;padding:0 18px;font-size:16px;font-weight:500;color:#262626;text-align:left;justify-content:flex-start;border:0;border-bottom:0;margin:0}
.mdrawer .menu button[aria-current=true]{background:var(--y-soft);font-weight:600;color:#262626;box-shadow:inset 4px 0 0 var(--y)}
.mdrawer .user{order:0;width:100%;margin:8px 0 0;flex-direction:column;flex-wrap:nowrap;align-items:stretch;justify-content:flex-start;gap:12px;padding:14px 18px 18px;border-top:1px solid #E4E4DF;color:#262626}
.mdrawer .user>span{display:none}
.mdrawer .vc{flex-direction:column;align-items:stretch;gap:4px;font-size:13px;color:#6B6B68}
.mdrawer .vc select{width:100%;max-width:none;min-height:44px;padding:0 10px;font-size:15px;color:#262626;background:#fff;border:1px solid #BDBDB8;border-radius:8px}
.mdrawer .user button[data-a=out]{min-height:44px;padding:0 14px;border:1px solid #BDBDB8;border-radius:8px;background:#fff;color:#262626;font-size:15px;font-weight:500}
.fsum{display:flex;align-items:center;gap:8px;margin:12px 0 0;padding:6px 6px 6px 12px;min-height:52px;box-sizing:border-box;background:#fff;border:1px solid var(--line);border-radius:12px}
.fsum .ft{flex:1;min-width:0;font-size:14px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.fsum .fb{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px;border:1px solid #BDBDB8;border-radius:8px;background:#fff;font:inherit;font-size:15px;font-weight:500;color:#262626}
.filters.fcol{display:none!important}
body.fopen .filters.fcol{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;position:fixed;left:0;right:0;bottom:0;max-height:88vh;overflow:auto;z-index:1200;margin:0;padding:8px 16px 16px;box-sizing:border-box;background:#fff;border:0;border-radius:16px 16px 0 0;box-shadow:0 -8px 24px rgba(0,0,0,.2)}
.fscr{position:fixed;inset:0;background:rgba(20,20,20,.55);z-index:1150}
body.fopen .fscr{display:block}
.filters.fcol .fhd{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;font-size:18px}
.filters.fcol .fft{grid-column:1/-1;display:flex;margin-top:6px}
.hl,.hl>*{min-width:0;max-width:100%}
.stabs{max-width:100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}
.stabs::-webkit-scrollbar{display:none}
.stabs button{min-height:44px;flex:none}
.sechead{flex-wrap:wrap;gap:8px 12px}
.tacts{flex-wrap:wrap;gap:8px}
.tacts .btn{min-height:44px;white-space:nowrap}
.filters.fcol .fft button{flex:1;min-height:44px;border:0;border-radius:8px;background:#262626;color:#fff;font:inherit;font-size:15px;font-weight:500}
}
`;

const JS = `
(function(){
var IF='${ICO_FILTRO}',IX='${ICO_X}';
function resumo(fl){
  var p=[];
  Array.prototype.forEach.call(fl.children,function(c){
    var b=c.querySelector&&c.querySelector('.segc button[aria-pressed="true"]');
    if(b){p.push(b.textContent.replace(/\\s*sua vertical\\s*$/i,"").trim());return}
    var s=c.querySelector&&c.querySelector("select");
    if(s&&!s.disabled&&s.selectedIndex>-1){var o=s.options[s.selectedIndex];if(o&&o.textContent.trim())p.push(o.textContent.trim())}
  });
  return p.join(" · ")
}
function passo(){
  var b=document.body;if(!b)return;
  Array.prototype.forEach.call(document.querySelectorAll(".filters:not([data-fe])"),function(fl){
    fl.setAttribute("data-fe","1");
    if(fl.querySelector('input[type="search"]'))return;
    if(fl.querySelectorAll(":scope > .f, :scope > .dpf").length<3)return;
    fl.classList.add("fcol");
    var h=document.createElement("div");h.className="fhd";h.innerHTML='<b>Filtros</b><button type="button" class="fx" data-fclose aria-label="Fechar filtros">'+IX+'</button>';
    fl.insertBefore(h,fl.firstChild);
    var t=document.createElement("div");t.className="fft";t.innerHTML='<button type="button" data-fclose>Ver resultados</button>';fl.appendChild(t);
    var s=document.createElement("div");s.className="fsum";s.innerHTML='<div class="ft" aria-live="polite"></div><button type="button" class="fb" data-fopen aria-haspopup="dialog">'+IF+'Filtros</button>';
    s.firstChild.textContent=resumo(fl);fl.parentNode.insertBefore(s,fl)
  });
  if(!document.querySelector(".fscr")){var x=document.createElement("div");x.className="fscr";x.setAttribute("data-fclose","");b.appendChild(x)}
  var st=document.querySelector(".head .stabs");
  if(st&&!st.getAttribute("data-vis")){st.setAttribute("data-vis","1");var on=st.querySelector('[aria-current]');if(on&&on.offsetLeft+on.offsetWidth>st.scrollLeft+st.clientWidth)st.scrollLeft=on.offsetLeft+on.offsetWidth-st.clientWidth}
  var mb=document.querySelector(".mburger");if(mb)mb.setAttribute("aria-expanded",b.classList.contains("mopen")?"true":"false")
}
var busy=false;
function agenda(){if(busy)return;busy=true;requestAnimationFrame(function(){try{passo()}finally{busy=false}})}
function foco(sel){setTimeout(function(){var e=document.querySelector(sel);if(e&&e.focus)e.focus()},30)}
document.addEventListener("click",function(e){
  var t=e.target;if(!t||!t.closest)return;var b=document.body;
  if(t.closest("[data-mnav]")){b.classList.toggle("mopen");b.classList.remove("fopen");if(b.classList.contains("mopen"))foco(".mdrawer .mx");agenda();return}
  if(t.closest("[data-mnavx]")){b.classList.remove("mopen");agenda();return}
  if(t.closest("[data-fopen]")){b.classList.add("fopen");b.classList.remove("mopen");foco("body.fopen .filters.fcol .fx");return}
  if(t.closest("[data-fclose]")){b.classList.remove("fopen");return}
  if(t.closest("[data-menu],[data-go]")){b.classList.remove("mopen");b.classList.remove("fopen")}
},true);
document.addEventListener("keydown",function(e){if(e.key==="Escape"){document.body.classList.remove("mopen");document.body.classList.remove("fopen")}});
new MutationObserver(agenda).observe(document.body,{childList:true,subtree:true});
passo();
})();
`;

export function aplicarMenuCelular(html: string): string {
  let h = html;
  for (const [de, para] of TROCAS) {
    const n = h.split(de).length - 1;
    if (n !== 1) throw new Error(`troca do menu de celular: alvo encontrado ${n}x (esperado 1): ${de.slice(0, 60)}`);
    h = h.split(de).join(para);
  }
  const fim = "</body></html>";
  if (!h.endsWith(fim)) throw new Error("fim da página não encontrado");
  return h.slice(0, -fim.length) + "<style>" + CSS + "</style><script>" + JS + "</script>" + fim;
}
