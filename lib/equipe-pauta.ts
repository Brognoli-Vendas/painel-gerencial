import "server-only";

/**
 * Minha Equipe > Gestão de pauta: 3ª aba da equipe (ao lado de Desempenho e Atendimentos) e 3ª aba da tela do corretor.
 * Usa os números que o painel já carrega (pauta por corretor, imóveis liberados) e, na tela do corretor, a lista dos
 * imóveis em pauta dele (/api/pauta). Todas as tabelas ordenam por coluna. Imóveis liberados deixou de ser uma tela
 * separada: virou indicador, coluna e lista dentro desta aba.
 */
const JS_PAUTA = String.raw`
function pautaDados(){
  var D0=window.__DADOS||{},P={};(D0.pauta||[]).forEach(function(x){P[x[0]]=x});
  return{P:P,libs:D0.libs||[]}}
function pautaVazio(ix){return[ix,0,0,0,0,0,"","",0,0,0]}
function pautaM(c,PD,LB){
  var x=PD.P[c.i]||pautaVazio(c.i),lb=LB[c.i]||{r:0,c:0,v:0};
  return{n:x[1],sp:x[2],cad:x[3],p60:x[4],mx:x[5],cod:x[6],ult:x[7],vs:x[8],vn:x[9],e30:x[10],lr:lb.r,lc:lb.c,lv:lb.v}}
function pautaSoma(a,b){["n","sp","cad","p60","vs","vn","e30","lr","lc","lv"].forEach(function(q){a[q]=(a[q]||0)+(b[q]||0)});
  if((b.mx||0)>(a.mx||0)){a.mx=b.mx;a.cod=b.cod}return a}
function pautaLib(r){
  var LB={};
  (window.__DADOS.libs||[]).forEach(function(l){
    if(l[0]<r[0]||l[0]>r[1])return;
    var a=l[5];if(a>=0){var o=LB[a]||(LB[a]={r:0,c:0,v:0});o.r++;o.v+=l[4]}
    (l[6]||[]).forEach(function(x){var o=LB[x]||(LB[x]={r:0,c:0,v:0});o.c++})});
  return LB}
function pPct(a,b){return b>0?Math.round(a/b*100):null}
function pTmv(m){return m.vn>0?Math.round(m.vs/m.vn):null}
var PCOLS=[
 ["n","Imóveis em pauta",function(m){return m.n},function(v){return k(v)}],
 ["sp","Sem proprietário",function(m){return m.sp},function(v){return k(v)}],
 ["cad","Cadastro completo",function(m){return pPct(m.cad,m.n)},function(v){return v==null?"–":v+"%"}],
 ["p60","Sem atualização +60 dias",function(m){return m.p60},function(v){return k(v)}],
 ["tmv","Tempo médio de venda",function(m){return pTmv(m)},function(v){return v==null?"–":k(v)+" dias"}],
 ["eng","Engajamento",function(m){return pPct(m.e30,m.n)},function(v){return v==null?"–":v+"%"}],
 ["lib","Liberados no período",function(m){return m.lr},function(v){return k(v)}]];
function pFun(itens,cor){
  var mx=Math.max.apply(null,itens.map(function(z){return z[1]}).concat([1]));
  return'<div class="fun">'+itens.map(function(z){return'<div><span>'+f(z[0])+'</span><span><i class="'+(z[2]||"")+'" style="width:'+Math.max(2,Math.round(z[1]/mx*100))+'%"></i></span><span class="num" style="text-align:right">'+k(z[1])+"</span></div>"}).join("")+"</div>"}
function pKpis(m,libs,tmvSub){
  var kp=function(t,v,s){return'<div><div class="k">'+t+'</div><div class="v num">'+v+'</div><div class="d"><span class="flat">'+s+"</span></div></div>"},tm=pTmv(m);
  return'<div class="strip">'+kp("Imóveis em pauta",k(m.n),"Situação atual")
   +kp("Tempo médio de venda",tm==null?"—":k(tm)+" dias","Da liberação em pauta ao vendido, últimos 12 meses")
   +kp("Mais tempo em pauta",m.mx?k(m.mx)+" dias":"—",m.cod?"Cód. "+f(m.cod):"")
   +kp("Cadastro completo",m.n?pPct(m.cad,m.n)+"%":"—","Descrição, IPTU, valor, proprietário e condomínio")
   +kp("Sem proprietário vinculado",k(m.sp),j(m.sp/Math.max(m.n,1),0)+" da pauta")
   +kp("Sem atualização há mais de 60 dias",k(m.p60),j(m.p60/Math.max(m.n,1),0)+" da pauta")
   +kp("Engajamento",m.n?pPct(m.e30,m.n)+"%":"—","Imóveis atualizados nos últimos 30 dias")
   +kp("Imóveis liberados",k(libs.n),"No período"+(libs.v?" | "+z(libs.v)+" em valor de venda":""))+"</div>"}
function telaPauta(){
  var Q=window.__atq;if(!Q)return'<div class="page wrap"><p class="empty">Os dados de pauta não estão disponíveis agora.</p></div>';
  var r=Q.faixa(i.per),PD=pautaDados(),LB=pautaLib(r),ts=te().filter(function(t){return t.id.indexOf("ANT-")!==0}),ids={},idsU=[];
  ts.forEach(function(t){ids[t.id]=1;idsU.push(t.id.toUpperCase())});
  var cs=A.filter(function(c){return ids[c.team]&&!c.g}),so=i.psort||(i.psort={c:"nome",d:1}),tot={};
  var eq=ts.map(function(t){var cors=cs.filter(function(c){return c.team===t.id}).map(function(c){return{c:c,m:pautaM(c,PD,LB)}}),m={};cors.forEach(function(x){pautaSoma(m,x.m)});pautaSoma(tot,m);return{t:t,cors:cors,m:m}});
  var lib={n:0,v:0};(PD.libs||[]).forEach(function(l){if(l[0]>=r[0]&&l[0]<=r[1]&&idsU.indexOf(l[7])>-1){lib.n++;lib.v+=l[4]}});
  var col=PCOLS.filter(function(x){return x[0]===so.c})[0];
  function val(m){return col?col[2](m):0}
  function cmpN(a,b,fa,fb){var p=fa(a),q=fb(b);return(p<q?-1:p>q?1:0)*so.d}
  function cmpV(a,b){var p=val(a.m),q=val(b.m);if(p==null||q==null)return p==null&&q==null?0:p==null?1:-1;return(p>q?1:p<q?-1:0)*so.d}
  eq.sort(function(a,b){return so.c==="nome"?cmpN(a,b,function(x){return x.t.nome},function(x){return x.t.nome}):cmpV(a,b)});
  eq.forEach(function(e){e.cors.sort(function(a,b){return so.c==="nome"?cmpN(a,b,function(x){return x.c.nome},function(x){return x.c.nome}):cmpV(a,b)})});
  if(!i.pex)i.pex={};
  var h='<div class="page wrap">'+G("Gestão de Pauta da Equipe","imóveis em pauta por equipe, com detalhe por corretor | "+_(),!1)+U("equipe-pauta");
  h+=pKpis(tot,lib);
  var top=eq.slice().sort(function(a,b){return b.m.n-a.m.n}).slice(0,6).filter(function(e){return e.m.n>0});
  h+='<div class="cgrid"><section class="vpanel"><div class="vh"><h2>Qualidade da pauta</h2><p class="note">Quantos imóveis precisam de ação</p></div>'+pFun([["Cadastro completo",tot.cad||0,""],["Atualizados nos últimos 30 dias",tot.e30||0,""],["Sem atualização há mais de 60 dias",tot.p60||0,"m"],["Sem proprietário vinculado",tot.sp||0,"m"]])+'<p class="note" style="margin-top:8px">Para ver os imóveis de um corretor, abra a equipe e clique no nome dele.</p></section><section class="vpanel"><div class="vh"><h2>Imóveis em pauta por equipe</h2><p class="note">As equipes com mais imóveis</p></div>'+(top.length?pFun(top.map(function(e){return[e.t.nome+" ("+e.t.vert+")",e.m.n,""]})):'<p class="empty">Nenhum imóvel em pauta no filtro atual.</p>')+"</section></div>";
  function th(c,t,cl){var on=so.c===c;return"<th"+(cl?' class="'+cl+'"':"")+(on?' aria-sort="'+(so.d>0?"ascending":"descending")+'"':"")+'><button data-psort="'+c+'">'+t+(on?so.d>0?" ▲":" ▼":"")+"</button></th>"}
  var todas=eq.length&&eq.every(function(e){return i.pall||i.pex[e.t.id]});
  h+='<div class="sechead"><h2 class="sec">Por equipe</h2><div class="tacts"><button class="btn ghost" data-pall="1">'+(todas?"Recolher todas":"Detalhar todas por corretor")+"</button></div></div>";
  h+='<div class="tw"><table class="att"><thead><tr>'+th("nome","Equipe")+PCOLS.map(function(x){return th(x[0],x[1],"r")}).join("")+"</tr></thead><tbody>";
  if(!eq.length)h+='<tr><td colspan="'+(PCOLS.length+1)+'" class="empty">Nenhuma equipe no filtro atual.</td></tr>';
  function cels(m,vz){return PCOLS.map(function(x){return'<td class="num r">'+(vz?"–":x[3](x[2](m)))+"</td>"}).join("")}
  eq.forEach(function(e){
    var ab=!!(i.pall||i.pex[e.t.id]),n=e.cors.length;
    h+='<tr class="atq"><td class="name"><button class="atb" data-peq="'+e.t.id+'" aria-expanded="'+ab+'" aria-label="'+(ab?"Recolher":"Detalhar")+" corretores da equipe "+f(e.t.nome)+'"><span class="car" aria-hidden="true">'+(ab?"▾":"▸")+'</span><span>'+f(e.t.nome)+'<span class="k vs">'+f(e.t.vert)+" · "+n+(n===1?" corretor":" corretores")+"</span></span></button></td>"+cels(e.m,!n)+"</tr>";
    if(ab){if(!n)h+='<tr class="atc"><td colspan="'+(PCOLS.length+1)+'" class="empty">Nenhum corretor nesta equipe.</td></tr>';
      e.cors.forEach(function(x){h+='<tr class="atc"><td class="name"><button class="atl" data-pcor="'+x.c.id+'" aria-label="Abrir os imóveis de '+f(x.c.nome)+'">'+f(x.c.nome)+"</button></td>"+cels(x.m,!x.m.n&&!x.m.lr)+"</tr>"})}});
  h+="</tbody>"+(eq.length?'<tfoot><tr><td>Total</td>'+cels(tot,!1)+"</tr></tfoot>":"")+'</table></div><p class="note" style="margin-top:10px">Imóveis em pauta: etapa Imóveis em pauta, contados para cada agenciador. Liberados no período: imóveis em que o corretor é o primeiro agenciador (responsável).</p></div>';
  if(!window.__ptOn){window.__ptOn=1;document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-psort],[data-peq],[data-pall],[data-pcor]");if(!b)return;
    var d=b.dataset;e.stopPropagation();
    if(d.psort){i.psort=i.psort&&i.psort.c===d.psort?{c:d.psort,d:-i.psort.d}:{c:d.psort,d:d.psort==="nome"?1:-1};return E()}
    if(d.peq){i.pall=!1;i.pex=i.pex||{};i.pex[d.peq]=!i.pex[d.peq];E();var z2=document.querySelector('[data-peq="'+d.peq+'"]');if(z2&&z2.focus)z2.focus();return}
    if(d.pall){if(i.pall){i.pall=!1;i.pex={}}else{i.pall=!0}return E()}
    if(d.pcor)return abrirCor(d.pcor,"pauta","equipe-pauta");
  },!0)}
  return h}
/* Aba Gestão de pauta da tela do corretor */
function pautaCarga(e){
  var C=window.__pau||(window.__pau={}),key=e.nome+"|"+e.team;
  if(C[key])return C[key];
  C[key]={st:"load"};
  fetch("/api/pauta?"+new URLSearchParams({n:e.nome,t:e.team}),{credentials:"same-origin"})
    .then(function(x){if(!x.ok)throw 0;return x.json()})
    .then(function(j2){var seen={};C[key]={st:"ok",rows:(j2.rows||[]).filter(function(x){if(seen[x[0]])return!1;seen[x[0]]=1;return!0}),mais:!!j2.mais}})
    .catch(function(){C[key]={st:"err"}})
    .then(function(){if(i.cid===e.id&&i.ctab==="pauta")E()});
  return C[key]}
function pautaBind(){if(window.__pcOn)return;window.__pcOn=1;document.addEventListener("click",function(ev){
  var b=ev.target.closest&&ev.target.closest("[data-pst],[data-ppg],[data-pretry]");if(!b||b.disabled)return;
  var q=b.dataset;ev.stopPropagation();
  if(q.pst){i.pst=q.pst;i.ppg=0}else if(q.ppg!==void 0){i.ppg=+q.ppg}else if(q.pretry){window.__pau={}}
  E()},!0)}
function pautaCorretor(e){
  pautaBind();
  var Q=window.__atq,r=Q.faixa(i.per),PD=pautaDados(),LB=pautaLib(r),m=pautaM(e,PD,LB),
  mine=PD.libs.filter(function(l){return l[0]>=r[0]&&l[0]<=r[1]&&(l[5]===e.i||(l[6]||[]).indexOf(e.i)>-1)}),lv=0;
  mine.forEach(function(l){if(l[5]===e.i)lv+=l[4]});
  var h=pKpis(m,{n:mine.length,v:lv});
  h+='<div class="cgrid"><section class="vpanel"><div class="vh"><h2>Qualidade da pauta</h2></div>'+pFun([["Cadastro completo",m.cad,""],["Atualizados nos últimos 30 dias",m.e30,""],["Sem atualização há mais de 60 dias",m.p60,"m"],["Sem proprietário vinculado",m.sp,"m"]])+'<p class="note" style="margin-top:8px">De '+k(m.n)+" imóveis em pauta.</p></section>"
   +'<section class="vpanel"><div class="vh"><h2>Liberados no período</h2><p class="note">'+W[i.per].nome+"</p></div>"+pFun([["Como responsável",m.lr,"y"],["Como co-agenciador",m.lc,"m"]])+'<p class="note" style="margin-top:8px">Valor de venda dos liberados como responsável: '+z(lv)+".</p></section></div>";
  h+='<div class="sechead"><h2 class="sec">Imóveis em pauta do corretor</h2></div>';
  var d=pautaCarga(e);
  if(d.st==="load")h+='<p class="empty">Carregando os imóveis…</p>';
  else if(d.st==="err")h+='<p class="empty">Não foi possível carregar os imóveis agora. <button class="btn ghost sm" data-pretry="1">Tentar de novo</button></p>';
  else h+=pautaLista(d);
  h+=pautaLiberados(e,mine);
  return h+"</div>"}
function pautaSit(x){var o=[];if(x[7]==="1")o.push("sp");if(x[8]!=="1"&&x[7]!=="1")o.push("inc");if(+x[6]>60)o.push("old");return o}
function pautaLista(d){
  var st=i.pst||"todos",L=d.rows.map(function(x){return{x:x,s:pautaSit(x)}}),n={todos:L.length,atencao:0,sp:0,inc:0,old:0};
  L.forEach(function(y){if(y.s.length)n.atencao++;["sp","inc","old"].forEach(function(q){if(y.s.indexOf(q)>-1)n[q]++})});
  var V=L.filter(function(y){return st==="todos"||(st==="atencao"?y.s.length>0:y.s.indexOf(st)>-1)});
  V=window.__ts.sort(V,"pt",[function(y){return+y.x[0]||0},function(y){return String(y.x[1]||"").trim()},function(y){return String(y.x[2]||"").trim()},function(y){return+y.x[3]||0},function(y){return y.x[4]},function(y){return+y.x[5]||0},function(y){return y.s.length}],5,-1);
  var sg="pt|"+window.__ts.sig("pt")+"|"+st;if(i.psk!==sg){i.psk=sg;i.ppg=0}
  var PG=50,pgs=Math.max(1,Math.ceil(V.length/PG));if(!(i.ppg>=0))i.ppg=0;if(i.ppg>pgs-1)i.ppg=pgs-1;var ini=i.ppg*PG;
  var h='<div class="tabs" role="group" aria-label="Situação dos imóveis">'+[["todos","Todos"],["atencao","Precisam de atenção"],["sp","Sem proprietário"],["inc","Cadastro incompleto"],["old","+60 dias sem atualização"]].map(function(z2){return'<button data-pst="'+z2[0]+'" aria-pressed="'+(st===z2[0])+'" class="'+(st===z2[0]?"on":"")+'">'+z2[1]+' <span class="k">'+k(n[z2[0]])+"</span></button>"}).join("")+"</div>";
  h+='<div class="tw"><table class="nt" data-tsk="pt"><thead><tr><th>Código</th><th>Imóvel</th><th>Bairro e cidade</th><th class="r">Valor de venda</th><th>Última atualização</th><th class="r">Dias em pauta</th><th>Situação</th></tr></thead><tbody>';
  if(!V.length)h+='<tr><td colspan="7" class="empty">Nenhum imóvel neste filtro.</td></tr>';
  V.slice(ini,ini+PG).forEach(function(y){var x=y.x,t=[];
    if(y.s.indexOf("sp")>-1)t.push('<span class="tag" style="background:#F6E0DA;color:#8C3420">Sem proprietário</span>');
    if(y.s.indexOf("inc")>-1)t.push('<span class="tag" style="background:#FBEFD0;color:#7A5410">Cadastro incompleto</span>');
    if(y.s.indexOf("old")>-1)t.push('<span class="tag" style="background:#FBEFD0;color:#7A5410">+60 dias</span>');
    h+='<tr><td class="num"><a class="nl" href="https://brognolivendas.bitrix24.com.br/crm/type/1046/details/'+encodeURIComponent(x[0])+'/" target="_blank" rel="noopener noreferrer" aria-label="Abrir o imóvel '+f(x[0])+' no Bitrix">'+f(x[0])+"</a></td><td>"+f(x[1]||"(sem título)")+"</td><td>"+(x[2]&&x[2]!==","?f(x[2]):'<span class="vz">—</span>')+'</td><td class="num r">'+(+x[3]?P(+x[3]):'<span class="vz">—</span>')+'</td><td class="num">'+negData(x[4])+'</td><td class="num r">'+k(+x[5])+"</td><td>"+(t.length?t.join(" "):'<span class="tag on">Em dia</span>')+"</td></tr>"});
  h+="</tbody></table></div>";
  if(pgs>1){var a1=ini+1,b1=Math.min(V.length,ini+PG);h+='<nav class="pgn" aria-label="Páginas dos imóveis"><span class="k">'+k(a1)+"–"+k(b1)+" de "+k(V.length)+'</span><div><button class="btn ghost" data-ppg="'+(i.ppg-1)+'"'+(i.ppg?"":" disabled")+'>Anterior</button><span class="vn">Página '+(i.ppg+1)+" de "+pgs+'</span><button class="btn ghost" data-ppg="'+(i.ppg+1)+'"'+(i.ppg<pgs-1?"":" disabled")+">Próxima</button></div></nav>"}
  if(d.mais)h+='<p class="note" style="margin-top:10px">Mostrando os 800 imóveis mais antigos em pauta.</p>';
  return h}
function pautaLiberados(e,mine){
  var h='<div class="sechead" style="margin-top:28px"><h2 class="sec">Imóveis liberados no período</h2><p class="note">'+W[i.per].nome+". Responsável é o primeiro agenciador.</p></div>";
  var L=mine.map(function(l){return{l:l,p:l[5]===e.i?"Responsável":"Co-agenciador"}});
  L=window.__ts.sort(L,"pl",[function(y){return y.l[0]},function(y){return+y.l[1]||0},function(y){return String(y.l[2]||"").trim()},function(y){return String(y.l[3]||"").trim()},function(y){return y.l[4]},function(y){return y.p}],0,-1);
  h+='<div class="tw"><table class="nt" data-tsk="pl"><thead><tr><th>Liberado em</th><th>Código</th><th>Imóvel</th><th>Bairro e cidade</th><th class="r">Valor de venda</th><th>Papel</th></tr></thead><tbody>';
  if(!L.length)h+='<tr><td colspan="6" class="empty">Nenhum imóvel liberado no período.</td></tr>';
  L.slice(0,100).forEach(function(y){var l=y.l;h+='<tr><td class="num">'+negData(l[0])+'</td><td class="num">'+f(l[1])+"</td><td>"+f(l[2])+"</td><td>"+f(l[3])+'</td><td class="num r">'+P(l[4])+"</td><td>"+y.p+"</td></tr>"});
  return h+"</tbody></table></div>"}
`;

type Troca = [string, string];
/** Pontos de troca sobre o HTML já montado por aplicarEquipeExtras. Se algum não for achado exatamente uma vez, falha fechado. */
const TROCAS: Troca[] = [
  // a aba vale para quem vê o Desempenho
  [
    '((e==="equipe-detalhe"||e==="equipe-atendimentos"||e==="equipe-corretor")?P["equipe-desempenho"]===true:P[e]===true)',
    '((e==="equipe-detalhe"||e==="equipe-atendimentos"||e==="equipe-pauta"||e==="equipe-corretor")?P["equipe-desempenho"]===true:P[e]===true)',
  ],
  // registro da tela (3ª aba): sem restrição de vertical e com o filtro de vertical
  [
    'pa["equipe-corretor"]={m:"equipe",l:"Corretor",hidden:!0};D={},[',
    'pa["equipe-corretor"]={m:"equipe",l:"Corretor",hidden:!0};pa["equipe-pauta"]={m:"equipe",l:"Gestão de pauta",f:["per","vert","eq"]};D={},[',
  ],
  ['"equipe-pauta":ca,', '"equipe-pauta":telaPauta,'],
  // aba da tela do corretor
  [
    "Atendimentos do Corretor</button></div>';",
    "Atendimentos do Corretor</button><button data-ctab=\"pauta\" aria-pressed=\"'+(tab===\"pauta\")+'\">Gestão de pauta</button></div>';",
  ],
  ["    return h+atendCorretor(e,Q)}\n", "    return h+atendCorretor(e,Q)}\n  if(tab===\"pauta\")return h+pautaCorretor(e);\n"],
  ["function telaAtend(){", "@@PAUTA@@function telaAtend(){"],
];

export function aplicarEquipePauta(html: string): string {
  let s = html;
  for (const [de, para] of TROCAS) {
    if (s.split(de).length !== 2) throw new Error("ponto de troca da Gestão de pauta não encontrado: " + de.slice(0, 40));
    s = s.replace(de, () => para.replace("@@PAUTA@@", () => JS_PAUTA));
  }
  return s;
}
