import "server-only";

/**
 * Ordenação por coluna em todas as listas do painel, igual à da tela Desempenho da Equipe:
 * clique no título da coluna para ordenar, clique de novo para inverter (▲ crescente, ▼ decrescente).
 *
 * Dois modos:
 * 1) Tabelas simples (sem paginação): o script reordena as linhas na própria tela, lendo o texto das células
 *    (datas dd/mm/aaaa, valores em R$, números, percentuais e texto). Linhas vazias ("—") ficam sempre no fim.
 * 2) Tabelas paginadas ou limitadas (marcadas com data-tsk="chave"): a ordem vale para a lista inteira, não só para
 *    a página visível. O código da tela chama window.__ts.sort(linhas, chave, leitores, colunaPadrão, direçãoPadrão)
 *    antes de fatiar a página; o clique redesenha a tela pelo window.__rr (a função E do painel).
 *
 * Tabelas que já têm ordenação própria (botões no cabeçalho) e tabelas com linhas agrupadas não são tocadas.
 */

const CSS = `
.tsb{all:unset;box-sizing:border-box;cursor:pointer;display:inline-flex;align-items:center;gap:4px;font:inherit;color:inherit;letter-spacing:inherit;text-transform:inherit;min-height:28px}
.tsb:hover{text-decoration:underline;text-decoration-color:var(--line,#ddd);text-underline-offset:3px}
.tsb:focus-visible{outline:2px solid var(--y,#FDC10C);outline-offset:2px;border-radius:3px}
th.r .tsb{justify-content:flex-end}
.tsa{font-size:10px;line-height:1;min-width:10px}
`;


/** Parte que as telas usam ao desenhar (window.__ts.sort/sig). Precisa existir ANTES do esboço, que desenha a tela inicial ao carregar
 *  (abrir direto em #bi-fechamentos, por exemplo, quebrava com a tela em branco). */
const NUCLEO = String.raw`
(function(){
var S=window.__ts=window.__ts||{st:{},df:{}};
function vazio(v){return v==null||v===""||(typeof v==="number"&&isNaN(v))}
function cmp(a,b){return typeof a==="number"&&typeof b==="number"?a-b:String(a).localeCompare(String(b),"pt-BR",{numeric:true,sensitivity:"base"})}
S.cur=function(k){return S.st[k]||S.df[k]||null};
S.sig=function(k){var c=S.cur(k);return c?c.c+"/"+c.d:"-"};
S.sort=function(rows,k,gets,dc,dd){
  if(dc!=null)S.df[k]={c:dc,d:dd};
  var c=S.cur(k);if(!c||!gets[c.c])return rows;
  var g=gets[c.c],d=c.d;
  return rows.map(function(r,ix){return{r:r,v:g(r),ix:ix}}).sort(function(x,y){
    var ea=vazio(x.v),eb=vazio(y.v);if(ea||eb)return ea&&eb?x.ix-y.ix:ea?1:-1;
    return cmp(x.v,y.v)*d||x.ix-y.ix}).map(function(o){return o.r})};
})();
`;

const JS = String.raw`
(function(){
var S=window.__ts||(window.__ts={st:{},df:{}});
function vazio(v){return v==null||v===""||(typeof v==="number"&&isNaN(v))}
function cmp(a,b){return typeof a==="number"&&typeof b==="number"?a-b:String(a).localeCompare(String(b),"pt-BR",{numeric:true,sensitivity:"base"})}
S.cur=function(k){return S.st[k]||S.df[k]||null};
S.sig=function(k){var c=S.cur(k);return c?c.c+"/"+c.d:"-"};
S.sort=function(rows,k,gets,dc,dd){
  if(dc!=null)S.df[k]={c:dc,d:dd};
  var c=S.cur(k);if(!c||!gets[c.c])return rows;
  var g=gets[c.c],d=c.d;
  return rows.map(function(r,ix){return{r:r,v:g(r),ix:ix}}).sort(function(x,y){
    var ea=vazio(x.v),eb=vazio(y.v);if(ea||eb)return ea&&eb?x.ix-y.ix:ea?1:-1;
    return cmp(x.v,y.v)*d||x.ix-y.ix}).map(function(o){return o.r})};
/* Valor de uma célula: data, número (R$, %, mil/mi/bi) ou texto. */
function lido(t){
  t=String(t||"").replace(/\s+/g," ").trim();
  if(!t||t==="—"||t==="-")return null;
  var m=t.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:[ ,]+(\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if(m)return+(m[3]+m[2]+m[1]+(m[4]||"00")+(m[5]||"00")+(m[6]||"00"));
  var c=t.replace(/^R\$\s?/,"").replace(/\s?%$/,""),mu=1,mm=c.match(/\s(mil|mi|bi)$/i);
  if(mm){mu={mil:1e3,mi:1e6,bi:1e9}[mm[1].toLowerCase()];c=c.slice(0,-mm[0].length)}
  if(/^-?\d{1,3}(\.\d{3})*(,\d+)?$|^-?\d+(,\d+)?$/.test(c))return parseFloat(c.replace(/\./g,"").replace(",","."))*mu;
  return t}
function tipo(rows,ix){var n=0,num=0;rows.forEach(function(r){var v=lido(r.cells[ix].textContent);if(v!==null){n++;if(typeof v==="number")num++}});return n>0&&num>=n*0.8}
function seta(b,on,d){var a=b.querySelector(".tsa");if(a)a.textContent=on?(d>0?"▲":"▼"):"";var th=b.parentNode;if(on)th.setAttribute("aria-sort",d>0?"ascending":"descending");else th.removeAttribute("aria-sort")}
function limpar(t){[].forEach.call(t.querySelectorAll("thead .tsb"),function(b){var th=b.parentNode;th.removeAttribute("aria-sort");var a=b.querySelector(".tsa");if(a)a.remove();while(b.firstChild)th.insertBefore(b.firstChild,b);b.remove()});t.removeAttribute("data-tsok")}
function elegivel(t){
  if(t.getAttribute("data-tsok")&&!t.__tsk)limpar(t);
  if(t.getAttribute("data-ts")==="0"||t.getAttribute("data-tsok"))return false;
  var h=t.tHead;if(!h||h.rows.length!==1)return false;
  var hs=h.rows[0].cells;if(hs.length<2||t.querySelector("thead button,thead input,thead select"))return false;
  if(t.querySelector("tr.atq,tr.atc"))return false;
  var b=t.tBodies[0];if(!b)return false;
  if(!t.getAttribute("data-tsk")){
    if(b.rows.length<2)return false;
    for(var r=0;r<b.rows.length;r++)if(b.rows[r].cells.length!==hs.length)return false}
  return true}
var ordem=0;
function melhorar(t,ix){
  var hs=t.tHead.rows[0].cells,k=t.getAttribute("data-tsk")||(location.hash+"|"+ix+"|"+[].map.call(hs,function(x){return x.textContent.trim()}).join(","));
  t.setAttribute("data-tsok","1");t.__tsk=k;t.__tsd=!!t.getAttribute("data-tsk");
  var rows=t.tBodies[0]?[].slice.call(t.tBodies[0].rows):[];
  rows.forEach(function(r,n){r.__o=n});
  [].forEach.call(hs,function(th,c){
    var num=t.__tsd?(th.className.indexOf("r")>-1):tipo(rows,c);
    var b=document.createElement("button");b.type="button";b.className="tsb";b.setAttribute("data-tsc",c);b.__num=num;
    while(th.firstChild)b.appendChild(th.firstChild);
    var a=document.createElement("span");a.className="tsa";a.setAttribute("aria-hidden","true");b.appendChild(a);th.appendChild(b);
    b.setAttribute("aria-label","Ordenar por "+th.textContent.trim().replace(/[▲▼]/g,"").trim())});
  pintar(t);if(!t.__tsd){var s=S.st[k];if(s)ordenarLinhas(t,s)}}
function pintar(t){var s=t.__tsd?S.cur(t.__tsk):S.st[t.__tsk];[].forEach.call(t.tHead.rows[0].querySelectorAll(".tsb"),function(b){seta(b,!!s&&+b.getAttribute("data-tsc")===s.c,s&&s.d)})}
function ordenarLinhas(t,s){
  var b=t.tBodies[0],rows=[].slice.call(b.rows),num=t.tHead.rows[0].querySelectorAll(".tsb")[s.c].__num;
  var ve=rows.map(function(r){var v=lido(r.cells[s.c].textContent);return{r:r,v:v,e:v===null}});
  ve.sort(function(x,y){if(x.e||y.e)return x.e&&y.e?x.r.__o-y.r.__o:x.e?1:-1;
    var a=x.v,c=y.v;if(num&&(typeof a!=="number"||typeof c!=="number"))num=false;
    return cmp(a,c)*s.d||x.r.__o-y.r.__o});
  ve.forEach(function(o){b.appendChild(o.r)})}
var ocup=false;
function passo(){
  if(ocup)return;ocup=true;
  try{[].forEach.call(document.querySelectorAll("table"),function(t,ix){if(elegivel(t))melhorar(t,ix)})}finally{ocup=false}}
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest(".tsb");if(!b)return;
  var t=b.closest("table");if(!t||!t.__tsk)return;
  e.preventDefault();e.stopPropagation();
  var c=+b.getAttribute("data-tsc"),k=t.__tsk,s=t.__tsd?S.cur(k):S.st[k],d=s&&s.c===c?-s.d:(b.__num?-1:1);
  S.st[k]={c:c,d:d};
  if(t.__tsd){if(window.__rr)window.__rr();return}
  ordenarLinhas(t,S.st[k]);pintar(t)},true);
var busy=false;
new MutationObserver(function(){if(busy||ocup)return;busy=true;requestAnimationFrame(function(){busy=false;passo()})}).observe(document.body,{childList:true,subtree:true});
passo();
})();
`;

export function aplicarOrdenarTabelas(entrada: string): string {
  let html = entrada;
  const fim = "</body></html>";
  if (!html.endsWith(fim)) throw new Error("fim da página não encontrado (ordenação de tabelas)");
  const alvo = "function E(){var e=document.activeElement&&document.activeElement.id;";
  if (html.split(alvo).length !== 2) throw new Error("função de redesenho (E) não encontrada exatamente uma vez");
  html = html.replace(alvo, () => "window.__rr=function(){E()};" + alvo);
  // Lista "Negócios do corretor": mostra só o que foi recebido no período, ou ganho/perdido no período (o servidor também devolve todos os abertos).
  const neg =
    'return seg==="todos"||(seg==="comprador"?x[4]==="0":x[4]==="1")}).map(function(x){return{x:x,s:negSit(x)}})';
  if (html.split(neg).length !== 2) throw new Error("lista de negócios do corretor não encontrada exatamente uma vez");
  html = html.replace(
    neg,
    () =>
      'return(x[5]>=r[0]&&x[5]<=r[1]||((x[3]==="S"||x[3]==="F")&&x[6]>=r[0]&&x[6]<=r[1]))&&(seg==="todos"||(seg==="comprador"?x[4]==="0":x[4]==="1"))}).map(function(x){return{x:x,s:negSit(x)}})',
  );
  const cab = "</head>";
  if (html.split(cab).length !== 2) throw new Error("fim do cabeçalho não encontrado (ordenação de tabelas)");
  html = html.replace(cab, () => "<script>" + NUCLEO + "</script>" + cab);
  return html.slice(0, -fim.length) + "<style>" + CSS + "</style><script>" + JS + "</script>" + fim;
}
