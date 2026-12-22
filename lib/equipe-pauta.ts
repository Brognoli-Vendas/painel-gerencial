import "server-only";

/**
 * Menu Gestão de pauta (análise da pauta das equipes): Visão geral, Imóveis em pauta e Imóveis liberados.
 * A tela do corretor mantém a aba Gestão de pauta. Usa os números já carregados (pauta por corretor, liberados) e as
 * listas de /api/pauta. Tabelas ordenam por coluna; listas paginam de 50 em 50. Vale para quem vê o Desempenho.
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
function pautaCod(c){if(!/^\d+$/.test(c))return f(c);return'<a class="nl" href="https://brognolivendas.bitrix24.com.br/crm/type/1046/details/'+encodeURIComponent(c)+'/" target="_blank" rel="noopener noreferrer" aria-label="Abrir o imóvel '+f(c)+' no Bitrix">'+f(c)+"</a>"}
function pautaCsvReg(k,fn){(window.__pcsv||(window.__pcsv={}))[k]=fn}
function pautaCsvBtn(k){return window.__okAcao&&window.__okAcao("act-csv")?'<div style="display:flex;justify-content:flex-end;margin:8px 0"><button class="btn ghost" data-pcsv="'+k+'">Exportar CSV</button></div>':""}
function pautaCsvLinhas(h){var tb=document.createElement("tbody");tb.innerHTML=h;return[].map.call(tb.rows,function(tr){return[].map.call(tr.cells,function(td){return(td.textContent||"").replace(/\s+/g," ").trim().replace(/^R\$\s*/,"")})})}
function pautaCsvBaixar(k){
  var fn=(window.__pcsv||{})[k];if(!fn)return;var g=fn(),L=pautaCsvLinhas("<tr>"+g.cab+"</tr>").concat(pautaCsvLinhas(g.rows.join("")));
  var csv=L.map(function(l){return l.map(function(v){v=String(v==null?"":v);return/[;"\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}).join(";")}).join("\r\n");
  var d=new Date(),dia=d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  var u=URL.createObjectURL(new Blob([String.fromCharCode(65279)+csv],{type:"text/csv;charset=utf-8"})),an=document.createElement("a");
  an.href=u;an.download="gestao-pauta-"+k+"-"+dia+".csv";document.body.appendChild(an);an.click();
  setTimeout(function(){an.remove();URL.revokeObjectURL(u)},1500)}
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
  return'<div class="fun">'+itens.map(function(z){var at=z[3]?' role="button" tabindex="0" data-pf="'+f(z[3])+'" aria-pressed="'+!!z[4]+'" title="Clique para filtrar" style="cursor:pointer'+(z[4]?";background:#F3EEE0;border-radius:6px;box-shadow:0 0 0 2px #FDC10C":"")+'"':"";return'<div'+at+'><span>'+f(z[0])+'</span><span><i class="'+(z[2]||"")+'" style="width:'+Math.max(2,Math.round(z[1]/mx*100))+'%"></i></span><span class="num" style="text-align:right">'+k(z[1])+"</span></div>"}).join("")+"</div>"}
var PQ_ST=[["todos","Todos"],["atencao","Precisam de atenção"],["cad","Cadastro completo"],["e30","Atualizados em 30 dias"],["sp","Sem proprietário"],["inc","Cadastro incompleto"],["old","+60 dias sem atualização"]];
function pChips(eq,modo){
  var c=[],st=i.pst||"todos";
  if(modo!=="lib")PQ_ST.forEach(function(q){if(q[0]===st&&st!=="todos")c.push("Situação: "+q[1])});
  if(eq&&i.pteam){var tt=te().filter(function(t){return t.id===i.pteam})[0];if(tt)c.push("Equipe: "+tt.nome)}
  if(modo==="imv"){if(i.pcor)c.push("Corretor: "+i.pcor);if(i.pqt)c.push("Busca: "+i.pqt)}
  if(modo!=="imv"&&i.lrole)c.push("Liberados: "+(i.lrole==="resp"?"como responsável":"como co-agenciador"));
  return c.length?'<p class="note" style="margin:12px 0 0">Filtros nas listas: <b>'+c.map(f).join("</b> · <b>")+'</b> <button class="btn ghost sm" data-pclr="1">Limpar filtros</button></p>':""}
function pautaFiltro(tk){
  var p=tk.indexOf(":"),a=tk.slice(0,p),v=tk.slice(p+1);
  if(a==="s")i.pst=i.pst===v?"todos":v;
  else if(a==="t")i.pteam=i.pteam===v?"":v;
  else if(a==="r")i.lrole=i.lrole===v?"":v;
  i.ppg=0;i.lpg=0}
function pautaPg(total,cur,at,PG){
  var pgs=Math.max(1,Math.ceil(total/PG)),nav="";if(!(cur>=0))cur=0;if(cur>pgs-1)cur=pgs-1;var ini=cur*PG;
  if(pgs>1){var a1=ini+1,b1=Math.min(total,ini+PG);nav='<nav class="pgn" aria-label="Páginas"><span class="k">'+k(a1)+"–"+k(b1)+" de "+k(total)+'</span><div><button class="btn ghost" data-'+at+'="'+(cur-1)+'"'+(cur?"":" disabled")+'>Anterior</button><span class="vn">Página '+(cur+1)+" de "+pgs+'</span><button class="btn ghost" data-'+at+'="'+(cur+1)+'"'+(cur<pgs-1?"":" disabled")+">Próxima</button></div></nav>"}
  return{cur:cur,ini:ini,nav:nav}}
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
function pautaCtx(){
  var Q=window.__atq;if(!Q)return null;
  var r=Q.faixa(i.per),PD=pautaDados(),LB=pautaLib(r),ts=te().filter(function(t){return t.id.indexOf("ANT-")!==0}),ids={},idsU=[];
  ts.forEach(function(t){ids[t.id]=1;idsU.push(t.id.toUpperCase())});
  var cs=A.filter(function(c){return ids[c.team]&&!c.g}),tot={};
  var eq=ts.map(function(t){var cors=cs.filter(function(c){return c.team===t.id}).map(function(c){return{c:c,m:pautaM(c,PD,LB)}}),m={};cors.forEach(function(x){pautaSoma(m,x.m)});pautaSoma(tot,m);return{t:t,cors:cors,m:m}});
  var lib={n:0,v:0},libEq={};(PD.libs||[]).forEach(function(l){if(l[0]>=r[0]&&l[0]<=r[1]&&idsU.indexOf(l[7])>-1){lib.n++;lib.v+=l[4];libEq[l[7]]=(libEq[l[7]]||0)+1}});
  var st0=i.pst||"todos",tsF=i.pteam&&ts.some(function(t){return t.id===i.pteam})?ts.filter(function(t){return t.id===i.pteam}):ts,setF={},idsUF=[],NM={},TNu={};
  tsF.forEach(function(t){idsUF.push(t.id.toUpperCase())});
  ts.forEach(function(t){TNu[t.id.toUpperCase()]=t.nome});
  A.forEach(function(c){NM[c.i]=c.nome});
  cs.forEach(function(c){if(tsF.some(function(t){return t.id===c.team}))setF[c.i]=1});
  return{r:r,PD:PD,ts:ts,cs:cs,eq:eq,tot:tot,lib:lib,libEq:libEq,st0:st0,tsF:tsF,setF:setF,idsUF:idsUF,NM:NM,TNu:TNu}}
function pautaSemDados(){return'<div class="page wrap"><p class="empty">Os dados de pauta não estão disponíveis agora.</p></div>'}
function pautaCab(rota,titulo,sub){var u=U(rota);if(!/class="f[ "]/.test(u))u="";return'<div class="page wrap">'+G(titulo,sub,!1)+u}
function telaPautaVisao(){
  var X=pautaCtx();if(!X)return pautaSemDados();
  var r=X.r,PD=X.PD,ts=X.ts,eq=X.eq,tot=X.tot,lib=X.lib,st0=X.st0,so=i.psort||(i.psort={c:"nome",d:1});
  var col=PCOLS.filter(function(x){return x[0]===so.c})[0];
  function val(m){return col?col[2](m):0}
  function cmpN(a,b,fa,fb){var p=fa(a),q=fb(b);return(p<q?-1:p>q?1:0)*so.d}
  function cmpV(a,b){var p=val(a.m),q=val(b.m);if(p==null||q==null)return p==null&&q==null?0:p==null?1:-1;return(p>q?1:p<q?-1:0)*so.d}
  eq.sort(function(a,b){return so.c==="nome"?cmpN(a,b,function(x){return x.t.nome},function(x){return x.t.nome}):cmpV(a,b)});
  eq.forEach(function(e){e.cors.sort(function(a,b){return so.c==="nome"?cmpN(a,b,function(x){return x.c.nome},function(x){return x.c.nome}):cmpV(a,b)})});
  if(!i.pex)i.pex={};
  var h=pautaCab("pauta-visao","Gestão de pauta","visão geral da pauta das equipes | "+_());
  h+=pKpis(tot,lib);
  pautaBind();
var setV={};X.cs.forEach(function(c){setV[c.i]=1});
  h+='<div class="cgrid"><section class="vpanel"><div class="vh"><h2>Qualidade da pauta</h2><p class="note">Clique numa barra para ver os imóveis</p></div>'+pFun([["Cadastro completo",tot.cad||0,"","s:cad",st0==="cad"],["Atualizados nos últimos 30 dias",tot.e30||0,"","s:e30",st0==="e30"],["Sem atualização há mais de 60 dias",tot.p60||0,"m","s:old",st0==="old"],["Sem proprietário vinculado",tot.sp||0,"m","s:sp",st0==="sp"]])+'</section>'+pautaEtapas(setV,"Situação atual da pauta das equipes")+'</div>'+pChips(!0,"");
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
  h+="</tbody>"+(eq.length?'<tfoot><tr><td>Total</td>'+cels(tot,!1)+"</tr></tfoot>":"")+'</table></div><p class="note" style="margin-top:10px">Imóveis em pauta: etapa Imóveis em pauta, contados para cada agenciador. Liberados no período: imóveis em que o corretor é o primeiro agenciador (responsável).</p>';
  h+="</div>";
  pautaBindTabela();
  return h}
function pautaBindTabela(){
  if(window.__ptOn)return;window.__ptOn=1;document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-psort],[data-peq],[data-pall],[data-pcor]");if(!b)return;
    var d=b.dataset;e.stopPropagation();
    if(d.psort){i.psort=i.psort&&i.psort.c===d.psort?{c:d.psort,d:-i.psort.d}:{c:d.psort,d:d.psort==="nome"?1:-1};return E()}
    if(d.peq){i.pall=!1;i.pex=i.pex||{};i.pex[d.peq]=!i.pex[d.peq];E();var z2=document.querySelector('[data-peq="'+d.peq+'"]');if(z2&&z2.focus)z2.focus();return}
    if(d.pall){if(i.pall){i.pall=!1;i.pex={}}else{i.pall=!0}return E()}
    if(d.pcor)return abrirCor(d.pcor,"pauta","pauta-visao");
  },!0)}
function telaPautaImoveis(){
  var X=pautaCtx();if(!X)return pautaSemDados();
  pautaBind();
  var h=pautaCab("pauta-imoveis","Imóveis em pauta","situação atual dos imóveis em pauta | não depende do período");
  h+='<span data-pq="1"></span>';
  if(!X.ts.length)return h+'<p class="empty">Nenhuma equipe no filtro atual.</p></div>';
  var dq=pautaCargaEq(X.ts.map(function(t){return t.id}));
  if(dq.st==="load")return h+'<p class="empty">Carregando os imóveis…</p></div>';
  if(dq.st==="err")return h+'<p class="empty">Não foi possível carregar os imóveis agora. <button class="btn ghost sm" data-pretry="1">Tentar de novo</button></p></div>';
  var nomes={},tm=i.pteam||"";
  dq.rows.forEach(function(x){if(tm&&(x.eqs||[]).indexOf(tm)<0)return;(x.cors||[]).forEach(function(n){nomes[n]=1})});
  var lista=Object.keys(nomes).sort(function(a,b){return a.localeCompare(b,"pt-BR")}),sel=i.pcor&&nomes[i.pcor]?i.pcor:"";
  h+='<div class="filters" role="group" aria-label="Filtros da lista"><div class="f"><label class="fl" for="p-cor">Corretor</label><select id="p-cor"><option value="">Todos os corretores</option>'+lista.map(function(n){return'<option value="'+f(n)+'"'+(n===sel?" selected":"")+">"+f(n)+"</option>"}).join("")+'</select></div><div class="f"><label class="fl" for="p-q">Buscar imóvel</label><input id="p-q" type="search" placeholder="Código, título ou bairro" value="'+f(i.pqt||"")+'" style="min-height:40px;padding:0 10px;border:1px solid #cfc9bb;border-radius:6px;font:inherit"></div></div>'+pChips(!0,"imv");
  h+='<div id="pauta-lista" class="sechead"><h2 class="sec">Imóveis em pauta</h2><p class="note">'+(i.pteam?"Equipe filtrada.":"Todas as equipes do filtro atual.")+" Ordene clicando nos títulos das colunas.</p></div>";
  h+=pautaLista(dq,!0);
  return h+"</div>"}
function telaPautaLiberados(){
  var X=pautaCtx();if(!X)return pautaSemDados();
  pautaBind();
  var tot=X.tot,lib=X.lib,h=pautaCab("pauta-liberados","Imóveis liberados","imóveis que saíram da pauta no período | "+_());
  h+='<div class="strip">'+'<div><div class="k">Imóveis liberados</div><div class="v num">'+k(lib.n)+'</div><div class="d"><span class="flat">'+W[i.per].nome+"</span></div></div>"
   +'<div><div class="k">Valor de venda (responsável)</div><div class="v num">'+z(tot.lv||0)+'</div><div class="d"><span class="flat">Soma dos liberados</span></div></div></div>';
  h+=pChips(!0,"lib");
  h+=pautaLiberadosEq(X.r,X.PD,X.setF,X.idsUF,X.NM,X.TNu);
  return h+"</div>"}
/* Listas de imóveis em pauta: tela do corretor (um corretor) e tela da equipe (todas as equipes do filtro) */
function pautaLer(C,key,url,juntar){
  if(C[key])return C[key];
  C[key]={st:"load"};
  fetch(url,{credentials:"same-origin"})
    .then(function(x){if(!x.ok)throw 0;return x.json()})
    .then(function(j2){C[key]={st:"ok",rows:juntar(j2.rows||[]),mais:!!j2.mais,lim:j2.lim||800}})
    .catch(function(){C[key]={st:"err"}})
    .then(function(){if(document.querySelector('[data-pq="1"]')||(window.__pcId&&i.cid===window.__pcId&&i.ctab==="pauta"))E()});
  return C[key]}
function pautaCarga(e){
  var C=window.__pau||(window.__pau={});window.__pcId=e.id;
  var PT=pautaPtl();
  if(PT){var kc="PC|"+e.i;if(C[kc])return C[kc];
    var rw=PT.filter(function(r){return r[9].indexOf(e.i)>-1}).map(function(r){var x=r.slice(0,9);x[11]=r[10];return x});
    return C[kc]={st:"ok",rows:rw,mais:!1,lim:rw.length}}
  return pautaLer(C,e.nome+"|"+e.team,"/api/pauta?"+new URLSearchParams({n:e.nome,t:e.team}),function(rows){var seen={};return rows.filter(function(x){if(seen[x[0]])return!1;seen[x[0]]=1;return!0})})}
function pautaPtl(){var D0=window.__DADOS||{};return Array.isArray(D0.ptl)?D0.ptl:null}
function pautaCargaEq(ids){
  var C=window.__pau||(window.__pau={}),TN={};te().forEach(function(t){TN[t.id]=t.nome});
  var PT=pautaPtl();
  if(PT){var kp="PT|"+ids.join(",");if(C[kp])return C[kp];
    var ok={},CI={};ids.forEach(function(t){ok[t]=1});A.forEach(function(c){if(!c.g&&ok[c.team])CI[c.i]=c});
    var out2=[];PT.forEach(function(r){if(r[10]&&r[10]!=="NEW")return;var cs=[],es=[];r[9].forEach(function(ix){var c=CI[ix];if(c){if(cs.indexOf(c.nome)<0)cs.push(c.nome);if(es.indexOf(c.team)<0)es.push(c.team)}});
      if(!cs.length)return;var x=r.slice(0,9);x.cors=cs;x.eqs=es;x[9]=cs.join(", ");x[10]=es.map(function(q){return TN[q]||q}).join(", ");out2.push(x)});
    return C[kp]={st:"ok",rows:out2,mais:!1,lim:out2.length}}
  return pautaLer(C,"EQ|"+ids.join(","),"/api/pauta?"+new URLSearchParams({ts:ids.join(",")}),function(rows){
    var M={},out=[];
    rows.forEach(function(x){var o=M[x[0]];if(!o){x.cors=[];x.eqs=[];M[x[0]]=x;out.push(x);o=x}
      if(x[9]&&o.cors.indexOf(x[9])<0)o.cors.push(x[9]);if(x[10]&&o.eqs.indexOf(x[10])<0)o.eqs.push(x[10])});
    out.forEach(function(x){x[9]=x.cors.join(", ");x[10]=x.eqs.map(function(q){return TN[q]||q}).join(", ")});
    return out})}
function pautaBind(){if(window.__pcOn)return;window.__pcOn=1;
  document.addEventListener("change",function(ev){var t=ev.target;if(!t||!t.id)return;if(t.id==="p-cor"){i.pcor=t.value;i.ppg=0;E()}else if(t.id==="p-etp"){i.petp=t.value;i.ppg=0;E()}},!0);
  document.addEventListener("input",function(ev){var t=ev.target;if(!t||t.id!=="p-q")return;var pos=t.selectionStart;clearTimeout(window.__pqT);
    window.__pqT=setTimeout(function(){i.pqt=String(t.value||"");i.ppg=0;E();var n=document.getElementById("p-q");if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}},120)},!0);
  document.addEventListener("keydown",function(ev){if((ev.key==="Enter"||ev.key===" ")&&ev.target&&ev.target.getAttribute&&ev.target.getAttribute("data-pf")){ev.preventDefault();ev.target.click()}},!0);
  document.addEventListener("click",function(ev){
  var b=ev.target.closest&&ev.target.closest("[data-pst],[data-ppg],[data-lpg],[data-pretry],[data-pf],[data-pclr],[data-pcsv]");if(!b||b.disabled)return;
  var q=b.dataset,rolar=!1;ev.stopPropagation();
  if(q.pcsv){if(window.__okAcao&&window.__okAcao("act-csv"))pautaCsvBaixar(q.pcsv);return}
  if(q.pf){pautaFiltro(q.pf);if(i.route==="pauta-visao")return le(q.pf.charAt(0)==="r"?"pauta-liberados":"pauta-imoveis");rolar=!0}
  else if(q.pclr){i.pst="todos";i.pteam="";i.lrole="";i.pcor="";i.pqt="";i.ppg=0;i.lpg=0}
  else if(q.pst){i.pst=q.pst;i.ppg=0}
  else if(q.ppg!==void 0){i.ppg=+q.ppg}
  else if(q.lpg!==void 0){i.lpg=+q.lpg}
  else if(q.pretry){window.__pau={}}
  E();
  if(rolar){var el=document.getElementById("pauta-lista")||document.getElementById("pauta-lib");if(el&&el.scrollIntoView)el.scrollIntoView({block:"start"})}},!0)}
function pautaCorretor(e){
  pautaBind();
  var Q=window.__atq,r=Q.faixa(i.per),PD=pautaDados(),LB=pautaLib(r),m=pautaM(e,PD,LB),st0=i.pst||"todos",
  mine=PD.libs.filter(function(l){return l[0]>=r[0]&&l[0]<=r[1]&&(l[5]===e.i||(l[6]||[]).indexOf(e.i)>-1)}),lv=0;
  mine.forEach(function(l){if(l[5]===e.i)lv+=l[4]});
  var h=pKpis(m,{n:mine.length,v:lv});
  h+='<div class="cgrid"><section class="vpanel"><div class="vh"><h2>Qualidade da pauta</h2><p class="note">Clique numa barra para filtrar a lista</p></div>'+pFun([["Cadastro completo",m.cad,"","s:cad",st0==="cad"],["Atualizados nos últimos 30 dias",m.e30,"","s:e30",st0==="e30"],["Sem atualização há mais de 60 dias",m.p60,"m","s:old",st0==="old"],["Sem proprietário vinculado",m.sp,"m","s:sp",st0==="sp"]])+'<p class="note" style="margin-top:8px">De '+k(m.n)+" imóveis em pauta.</p></section>"
   +'<section class="vpanel"><div class="vh"><h2>Liberados no período</h2><p class="note">'+W[i.per].nome+" | clique para filtrar</p></div>"+pFun([["Como responsável",m.lr,"y","r:resp",i.lrole==="resp"],["Como co-agenciador",m.lc,"m","r:co",i.lrole==="co"]])+'<p class="note" style="margin-top:8px">Valor de venda dos liberados como responsável: '+z(lv)+".</p></section></div>"+pChips();
  h+='<div id="pauta-lista" class="sechead"><h2 class="sec">Imóveis em pauta do corretor</h2></div>';
  var d=pautaCarga(e);
  if(d.st==="load")h+='<p class="empty">Carregando os imóveis…</p>';
  else if(d.st==="err")h+='<p class="empty">Não foi possível carregar os imóveis agora. <button class="btn ghost sm" data-pretry="1">Tentar de novo</button></p>';
  else h+=pautaLista(d,!1);
  h+=pautaLiberados(e,mine);
  return h+"</div>"}
var PET=[["UC_ATUQQS","Em cadastro"],["NEW","Imóveis em pauta"],["UC_D1I944","Disponível - Sem publicação"],["PREPARATION","Corretor: atualizar cadastro"],["CLIENT","Gestor: atualização cadastral"],["UC_26G54N","Imóveis em negociação"],["UC_X9U5J0","Imóveis suspensos"]];
function pautaEtNome(c){var q=PET.filter(function(z){return z[0]===(c||"NEW")})[0];return q?q[1]:String(c||"")}
function pautaEtapas(set,sub){
  var D0=window.__DADOS||{};if(!Array.isArray(D0.etp))return'<section class="vpanel"><div class="vh"><h2>Imóveis por etapa</h2><p class="note">'+sub+'</p></div><p class="empty">Etapas ainda sendo atualizadas. Recarregue a página em alguns minutos.</p></section>';
  var M={};D0.etp.forEach(function(r){if(set[r[0]])String(r[1]).split(";").forEach(function(q){var p=q.split("|"),c=p[0].replace("DT1046_20:","");M[c]=(M[c]||0)+(+p[1]||0)})});
  return'<section class="vpanel"><div class="vh"><h2>Imóveis por etapa</h2><p class="note">'+sub+'</p></div>'+pFun(PET.map(function(z){return[z[1],M[z[0]]||0,""]}))+"</section>"}
function pautaSit(x){var o=[];if(x[7]==="1")o.push("sp");if(x[8]!=="1"&&x[7]!=="1")o.push("inc");if(+x[6]>60)o.push("old");return o}
function pautaOk(y,st){return st==="todos"||(st==="atencao"?y.s.length>0:st==="cad"?y.x[8]==="1":st==="e30"?+y.x[6]<=30:y.s.indexOf(st)>-1)}
function pautaLista(d,eq){
  var st=i.pst||"todos",tm=eq?i.pteam||"":"",
  qt=eq?String(i.pqt||"").trim().toLowerCase():"",pc=eq?i.pcor||"":"",et=eq?"NEW":(i.petp||"NEW"),
  L=d.rows.filter(function(x){return(!tm||(x.eqs||[]).indexOf(tm)>-1)&&(!pc||(x.cors||[]).indexOf(pc)>-1)&&(et==="all"||(x[11]||"NEW")===et)&&(!qt||(String(x[0])+" "+String(x[1]||"")+" "+String(x[2]||"")).toLowerCase().indexOf(qt)>-1)}).map(function(x){return{x:x,s:pautaSit(x)}}),n={todos:L.length,atencao:0,cad:0,e30:0,sp:0,inc:0,old:0};
  L.forEach(function(y){if(y.s.length)n.atencao++;if(y.x[8]==="1")n.cad++;if(+y.x[6]<=30)n.e30++;["sp","inc","old"].forEach(function(q){if(y.s.indexOf(q)>-1)n[q]++})});
  var V=L.filter(function(y){return pautaOk(y,st)}),key=eq?"ptq":"pt",
  gs=[function(y){return+y.x[0]||0},function(y){return String(y.x[1]||"").trim()},function(y){return String(y.x[2]||"").trim()},function(y){return+y.x[3]||0},function(y){return y.x[4]},function(y){return y.s.length}];
  if(eq)gs.splice(5,0,function(y){return String(y.x[9]||"")},function(y){return String(y.x[10]||"")});else gs.splice(5,0,function(y){return pautaEtNome(y.x[11])});
  V=window.__ts.sort(V,key,gs,4,1);
  var sg=key+"|"+window.__ts.sig(key)+"|"+st+"|"+tm+"|"+pc+"|"+qt+"|"+et;if(i.psk!==sg){i.psk=sg;i.ppg=0}
  var PG=pautaPg(V.length,i.ppg,"ppg",50);i.ppg=PG.cur;var ini=PG.ini,nc=eq?8:7;
  var h='<div class="tabs" role="group" aria-label="Situação dos imóveis">'+PQ_ST.map(function(z2){return'<button data-pst="'+z2[0]+'" aria-pressed="'+(st===z2[0])+'" class="'+(st===z2[0]?"on":"")+'">'+z2[1]+' <span class="k">'+k(n[z2[0]])+"</span></button>"}).join("")+"</div>";
  var cab='<th>Código</th><th>Imóvel</th><th>Bairro e cidade</th><th class="r">Valor de venda</th><th>Última atualização</th>'+(eq?"<th>Corretor</th><th>Equipe</th>":"<th>Etapa</th>")+"<th>Situação</th>";
  function lin(y){var x=y.x,t=[];
    if(y.s.indexOf("sp")>-1)t.push('<span class="tag" style="background:#F6E0DA;color:#8C3420">Sem proprietário</span>');
    if(y.s.indexOf("inc")>-1)t.push('<span class="tag" style="background:#FBEFD0;color:#7A5410">Cadastro incompleto</span>');
    if(y.s.indexOf("old")>-1)t.push('<span class="tag" style="background:#FBEFD0;color:#7A5410">+60 dias</span>');
    return'<tr><td class="num"><a class="nl" href="https://brognolivendas.bitrix24.com.br/crm/type/1046/details/'+encodeURIComponent(x[0])+'/" target="_blank" rel="noopener noreferrer" aria-label="Abrir o imóvel '+f(x[0])+' no Bitrix">'+f(x[0])+"</a></td><td>"+f(x[1]||"(sem título)")+"</td><td>"+(x[2]&&x[2]!==","?f(x[2]):'<span class="vz">—</span>')+'</td><td class="num r">'+(+x[3]?P(+x[3]):'<span class="vz">—</span>')+'</td><td class="num">'+negData(x[4])+'</td>'+(eq?"<td>"+f(x[9]||"—")+"</td><td>"+f(x[10]||"—")+"</td>":"<td>"+f(pautaEtNome(x[11]))+"</td>")+"<td>"+(t.length?t.join(" "):'<span class="tag on">Em dia</span>')+"</td></tr>"}
  pautaCsvReg(key,function(){return{cab:cab,rows:V.map(lin)}});
  h+=(eq?"":'<div class="filters" role="group" aria-label="Filtro de etapa"><div class="f"><label class="fl" for="p-etp">Etapa do imóvel</label><select id="p-etp"><option value="all"'+(et==="all"?" selected":"")+'>Todas as etapas</option>'+PET.map(function(z2){return'<option value="'+z2[0]+'"'+(et===z2[0]?" selected":"")+">"+f(z2[1])+"</option>"}).join("")+"</select></div></div>")+pautaCsvBtn(key);
  h+='<div class="tw"><table class="nt" data-tsk="'+key+'"><thead><tr>'+cab+"</tr></thead><tbody>";
  if(!V.length)h+='<tr><td colspan="'+nc+'" class="empty">Nenhum imóvel neste filtro.</td></tr>';
  V.slice(ini,ini+50).forEach(function(y){h+=lin(y)});
  h+="</tbody></table></div>"+PG.nav;
  if(d.mais)h+='<p class="note" style="margin-top:10px">Mostrando os '+k(d.lim||800)+" imóveis mais antigos em pauta.</p>";
  return h}
function pautaLibTabela(L,cab,key,gs,defC,linha,vazio,antes){
  var role=i.lrole||"",sg=key+"|"+window.__ts.sig(key)+"|"+role+"|"+(i.pteam||"");if(i.lsk!==sg){i.lsk=sg;i.lpg=0}
  L=window.__ts.sort(L,key,gs,defC,-1);
  var PG=pautaPg(L.length,i.lpg,"lpg",50);i.lpg=PG.cur;
  pautaCsvReg(key,function(){return{cab:cab,rows:L.map(linha)}});
  var h=pautaCsvBtn(key)+'<div class="tw"><table class="nt" data-tsk="'+key+'"><thead><tr>'+cab+"</tr></thead><tbody>";
  if(!L.length)h+='<tr><td colspan="'+antes+'" class="empty">'+vazio+"</td></tr>";
  L.slice(PG.ini,PG.ini+50).forEach(function(y){h+=linha(y)});
  return h+"</tbody></table></div>"+PG.nav}
function pautaLiberados(e,mine){
  var role=i.lrole||"",h='<div id="pauta-lib" class="sechead" style="margin-top:28px"><h2 class="sec">Imóveis liberados no período</h2><p class="note">'+W[i.per].nome+". Responsável é o primeiro agenciador.</p></div>";
  var L=mine.map(function(l){return{l:l,p:l[5]===e.i?"Responsável":"Co-agenciador"}}).filter(function(y){return!role||(role==="resp"?y.p==="Responsável":y.p==="Co-agenciador")});
  return h+pautaLibTabela(L,'<th>Agenciado em</th><th>Código</th><th>Imóvel</th><th>Bairro e cidade</th><th class="r">Valor de venda</th><th>Papel</th>',"pl",[function(y){return y.l[0]},function(y){return+y.l[1]||0},function(y){return String(y.l[2]||"").trim()},function(y){return String(y.l[3]||"").trim()},function(y){return y.l[4]},function(y){return y.p}],0,function(y){var l=y.l;return'<tr><td class="num">'+negData(l[0])+'</td><td class="num">'+pautaCod(l[1])+"</td><td>"+f(l[2])+"</td><td>"+f(l[3])+'</td><td class="num r">'+P(l[4])+"</td><td>"+y.p+"</td></tr>"},"Nenhum imóvel liberado no período.",6)}
function pautaLiberadosEq(r,PD,setF,idsUF,NM,TNu){
  var role=i.lrole||"",h='<div id="pauta-lib" class="sechead" style="margin-top:28px"><h2 class="sec">Imóveis liberados no período</h2><p class="note">'+W[i.per].nome+". Responsável é o primeiro agenciador.</p></div>",L=[];
  PD.libs.forEach(function(l){
    if(l[0]<r[0]||l[0]>r[1]||idsUF.indexOf(l[7])<0)return;
    var co=(l[6]||[]).filter(function(x){return setF[x]});
    if(role==="resp"&&!setF[l[5]])return;
    if(role==="co"&&!co.length)return;
    L.push({l:l,rs:NM[l[5]]||"—",co:(l[6]||[]).map(function(x){return NM[x]}).filter(Boolean).join(", ")||"—",eq:TNu[l[7]]||l[7]||"—"})});
  return h+pautaLibTabela(L,'<th>Agenciado em</th><th>Código</th><th>Imóvel</th><th>Bairro e cidade</th><th class="r">Valor de venda</th><th>Responsável</th><th>Co-agenciadores</th><th>Equipe</th>',"plq",[function(y){return y.l[0]},function(y){return+y.l[1]||0},function(y){return String(y.l[2]||"").trim()},function(y){return String(y.l[3]||"").trim()},function(y){return y.l[4]},function(y){return y.rs},function(y){return y.co},function(y){return y.eq}],0,function(y){var l=y.l;return'<tr><td class="num">'+negData(l[0])+'</td><td class="num">'+pautaCod(l[1])+"</td><td>"+f(l[2])+"</td><td>"+f(l[3])+'</td><td class="num r">'+P(l[4])+"</td><td>"+f(y.rs)+"</td><td>"+f(y.co)+"</td><td>"+f(y.eq)+"</td></tr>"},"Nenhum imóvel liberado no período.",8)}
`;

type Troca = [string, string];
/** Pontos de troca sobre o HTML já montado por aplicarEquipeExtras. Se algum não for achado exatamente uma vez, falha fechado. */
const TROCAS: Troca[] = [
  // as telas do menu Gestão de pauta valem para quem vê o Desempenho (permissão própria pode vir depois)
  [
    '((e==="equipe-detalhe"||e==="equipe-atendimentos"||e==="equipe-corretor")?P["equipe-desempenho"]===true:P[e]===true)',
    '((e==="equipe-detalhe"||e==="equipe-atendimentos"||e==="equipe-corretor"||String(e).indexOf("pauta-")===0)?P["equipe-desempenho"]===true:P[e]===true)',
  ],
  // menu novo: aparece depois de Minha Equipe, para quem tem o Desempenho
  ['if(P["equipe-desempenho"])m.push("equipe");', 'if(P["equipe-desempenho"]){m.push("equipe");m.push("pauta")}'],
  ['operacao:{l:"Operação",def:"operacao"}},D={inicio:', 'operacao:{l:"Operação",def:"operacao"},pauta:{l:"Gestão de pauta",def:"pauta-visao"}},D={inicio:'],
  // as três telas do menu
  [
    'pa["equipe-corretor"]={m:"equipe",l:"Corretor",hidden:!0};D={},[',
    'pa["equipe-corretor"]={m:"equipe",l:"Corretor",hidden:!0};pa["pauta-visao"]={m:"pauta",l:"Visão geral",f:["per","vert","eq"]};pa["pauta-imoveis"]={m:"pauta",l:"Imóveis em pauta",f:["vert","eq"]};pa["pauta-liberados"]={m:"pauta",l:"Imóveis liberados",f:["per","vert","eq"]};D={},[',
  ],
  ['"equipe-corretor","equipe-reativacao"', '"equipe-corretor","pauta-visao","pauta-imoveis","pauta-liberados","equipe-reativacao"'],
  ['"equipe-pauta":ca,', '"equipe-pauta":ca,"pauta-visao":telaPautaVisao,"pauta-imoveis":telaPautaImoveis,"pauta-liberados":telaPautaLiberados,'],
  // o corretor aberto a partir da pauta mantém o menu Gestão de pauta aceso e volta para ele
  ['function qa(){var e=S(),a=D[i.route],t=a.m,s=', 'function qa(){var e=S(),a=D[i.route],t=(i.route==="equipe-corretor"&&String(i.volta||"").indexOf("pauta-")===0)?"pauta":a.m,s='],
  ['vl=(D[i.volta]&&D[i.volta].l)||"Desempenho da Equipe"', 'vl=i.volta==="pauta-visao"?"Gestão de pauta":(D[i.volta]&&D[i.volta].l)||"Desempenho da Equipe"'],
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
