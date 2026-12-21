import "server-only";
import { CSS_MENU_LATERAL, ICONES } from "@/lib/menu-lateral-dados";

/**
 * Menu novo do painel: barra lateral fixa no computador (A) e gaveta com ícones no celular (B).
 * Só menus, sem busca. A lógica de quais menus aparecem continua sendo a do painel (window.__menus);
 * aqui só mudamos o desenho, colocamos ícones, e acrescentamos o grupo Planejamento (Cadastro de metas e Financeiro),
 * que só aparece para quem tem a permissão "metas-cadastro".
 * As trocas no código do esboço são exatas: se o alvo não aparecer uma vez, a página não monta (falha fechada).
 */
const TROCAS: [string, string][] = [
  // /#m:<menu> (vem da tela de Metas) abre a primeira tela liberada daquele menu
  [
    'if(!be(i.route))i.route=window.__soBI?Te("bi"):"inicio"',
    'var _hm=(location.hash||"").match(/^#m:([a-z-]+)$/);if(_hm&&pe[_hm[1]]){var _rm=Te(_hm[1]);if(_rm&&be(_rm))i.route=_rm}' +
      'if(!be(i.route))i.route=window.__soBI?Te("bi"):"inicio"',
  ],
  // lista de telas na gaveta de permissões da tela de usuários
  [
    '["admin-usuarios","Usuários e permissões","Administração"]',
    '["metas-cadastro","Cadastro de metas","Planejamento"],["admin-usuarios","Usuários e permissões","Administração"]',
  ],
  // padrão por nível, calculado no navegador na tela de usuários: a diretoria e a administração já vêm com o Cadastro de metas
  [
    'a==="Diretoria"&&(n(["bi-fechamentos","bi-metas","equipe-desempenho","operacao-roletas","operacao-checkin","act-fila","act-csv"])',
    'a==="Diretoria"&&(n(["bi-fechamentos","bi-metas","equipe-desempenho","operacao-roletas","operacao-checkin","act-fila","act-csv","metas-cadastro"])',
  ],
  ['e.admin&&n(["admin-usuarios","admin-log"])', 'e.admin&&n(["admin-usuarios","admin-log","metas-cadastro"])'],
];

const JS = `
(function(){
var IC=${JSON.stringify(ICONES)};
function ico(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+IC[k]+'"/></svg>'}
function passo(){
  var nav=document.querySelector(".top nav.menu");
  if(nav&&!nav.getAttribute("data-lat")){
    nav.setAttribute("data-lat","1");
    Array.prototype.forEach.call(nav.querySelectorAll(":scope > button[data-menu]"),function(b){
      var k=b.getAttribute("data-menu"),nv=b.querySelector(".novo"),t=b.textContent.replace(nv?nv.textContent:"","").trim();
      b.innerHTML='<span class="mi">'+(IC[k]?ico(k):"")+'</span><span class="ml"></span>';
      b.lastChild.textContent=t;if(nv)b.appendChild(nv)
    });
    var P=window.__PERM||{};
    if(P["metas-cadastro"]){
      var g=document.createElement("div");g.className="pl"+(window.__plFechado?" fechado":"");
      g.innerHTML='<button type="button" class="plb" data-plt aria-expanded="'+(window.__plFechado?"false":"true")+'"><span class="mi">'+ico("planejamento")+'</span><span class="ml">Planejamento</span><span class="chev">'+ico("chevron")+'</span></button>'+
        '<div class="pls"><a class="pli" href="/metas">Cadastro de metas<span class="novo">novo</span></a><span class="pli off" aria-disabled="true">Financeiro<span class="soon">em breve</span></span></div>';
      var ad=nav.querySelector('[data-menu="admin"]');
      if(ad)nav.insertBefore(g,ad);else nav.appendChild(g)
    }
  }
  var u=document.querySelector(".top .user");
  if(u&&!u.getAttribute("data-lat")){
    u.setAttribute("data-lat","1");
    var sp=u.querySelector(":scope > span"),nb=sp&&sp.querySelector("b");
    if(sp&&nb){
      var w=document.createElement("div");w.className="uwho";
      var av=document.createElement("i");av.className="av";av.textContent=(nb.textContent.trim().charAt(0)||"?").toUpperCase();
      u.insertBefore(w,sp);w.appendChild(av);w.appendChild(sp)
    }
  }
  var mt=document.querySelector(".top .mdh b");if(mt&&mt.textContent!=="Menu")mt.textContent="Menu"
}
var busy=false;
function agenda(){if(busy)return;busy=true;requestAnimationFrame(function(){try{passo()}finally{busy=false}})}
document.addEventListener("click",function(e){
  var t=e.target;if(!t||!t.closest)return;var b=t.closest("[data-plt]");if(!b)return;
  var g=b.closest(".pl");if(!g)return;
  var f=g.classList.toggle("fechado");window.__plFechado=f;b.setAttribute("aria-expanded",f?"false":"true")
});
new MutationObserver(agenda).observe(document.body,{childList:true,subtree:true});
passo();
})();
`;

export function aplicarMenuLateral(html: string): string {
  let h = html;
  for (const [de, para] of TROCAS) {
    const n = h.split(de).length - 1;
    if (n !== 1) throw new Error(`troca do menu lateral: alvo encontrado ${n}x (esperado 1): ${de.slice(0, 70)}`);
    h = h.split(de).join(para);
  }
  const fim = "</body></html>";
  if (!h.endsWith(fim)) throw new Error("fim da página não encontrado");
  return h.slice(0, -fim.length) + "<style>" + CSS_MENU_LATERAL + "</style><script>" + JS + "</script>" + fim;
}
