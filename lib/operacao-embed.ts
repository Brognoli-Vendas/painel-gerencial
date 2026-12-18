import "server-only";
import { EQUIPES_COM_ROLETA } from "@/lib/checkin";
import { GRUPO_ROLETA } from "@/lib/roleta-grupos";

/**
 * Roletas e Check-in com dados reais, no desenho original do esboço: ordem da fila, próximo a receber,
 * último lead recebido e responsável, leads de hoje e registro do dia. O estado simulado do esboço é zerado e
 * preenchido por /api/operacao?acao=painel (fila do Bitrix via n8n + negócios de hoje). Cada ponto de troca
 * precisa ocorrer exatamente uma vez, senão falha fechado.
 */
const BLOCO = `
var __op={t:0,busy:0,erro:0,links:{},msg:null};
function __opNorm(s){return String(s||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/\\s+/g," ").trim()}
function __opHora(ts){return new Date(ts).toLocaleTimeString("pt-BR",{timeZone:"America/Sao_Paulo",hour:"2-digit",minute:"2-digit"})}
var __opG=${JSON.stringify(GRUPO_ROLETA)};
var __opV={};
ne=ne.filter(function(r){
  if(${JSON.stringify(EQUIPES_COM_ROLETA)}.indexOf(r.team)<0)return false;
  var rp=__opG[r.team]||r.team;r.teams=[rp];Object.keys(__opG).forEach(function(k){if(__opG[k]===rp)r.teams.push(k)});
  if(rp!==r.team){r.team=rp;r.id=rp+"-"+(r.pl==="m"?1:2)}
  if(r.teams.length>1)r.nome=r.nome.replace(/\\s*\\d+$/,"");
  var dup=__opV[r.id];__opV[r.id]=1;return !dup});
function __opLimpar(){ne.forEach(function(r){i.fila[r.id]=[];i.ptr[r.id]=0;i.logs[r.id]=[];i.last[r.id]=null});A.forEach(function(c){i.recv[c.id]=0});Object.keys(i.pres).forEach(function(k){i.pres[k]={}})}
function __opAviso(t,ruim){var d=document.getElementById("op-msg");if(!d){d=document.createElement("div");d.id="op-msg";d.setAttribute("role","status");d.style.cssText="position:fixed;left:50%;bottom:44px;transform:translateX(-50%);z-index:3000;max-width:min(560px,92vw);padding:12px 18px;border-radius:10px;font:600 14px Albert Sans,sans-serif;box-shadow:0 6px 24px #0003";document.body.appendChild(d)}d.style.background=ruim?"#3B3B3B":"#FDC10C";d.style.color=ruim?"#fff":"#3B3B3B";d.textContent=t;d.style.display="block";clearTimeout(__op.tm);__op.tm=setTimeout(function(){d.style.display="none"},7000)}
function __opCarregar(){
  if(__op.busy)return;__op.busy=1;
  fetch("/api/operacao?acao=painel",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){
    __op.busy=0;__op.t=Date.now();
    if(!j||!j.roletas){__op.erro=1;if(["operacao-roletas","operacao-checkin"].indexOf(i.route)>-1)E();return}
    __op.erro=0;__op.links=j.links||{};
    var porU={};A.forEach(function(c){if(c.u)porU[String(c.u)]=c});
    function cid(c){var x=porU[String(c.id)];return x?x.id:c.nome}
    __opLimpar();
    j.roletas.forEach(function(r){
      var rid=r.team+"-"+(r.pl==="m"?1:2);if(!i.fila[rid])return;
      var ent={};j.log.forEach(function(l){if(l.team===r.team&&l.t===r.pl&&/entrada/.test(l.acao))ent[String(l.user)]=__opHora(l.ts)});
      var cors=r.cors.map(function(c){var id=cid(c);i.recv[id]=r.recv[c.id]||0;return{id:id,bid:String(c.id),hora:ent[String(c.id)]||"",pl:r.pl}});
      i.fila[rid]=cors;i.ptr[rid]=(r.pos>cors.length||r.pos<1)?0:r.pos-1;
      if(r.ult){var uc=r.cors.filter(function(c){return String(c.id)===String(r.ult.id)})[0];i.last[rid]={cor:uc?cid(uc):r.ult.id,txt:"hoje, "+__opHora(r.ult.ts)+" (negócio #"+r.ult.deal+")"}}
      ne.filter(function(x){return x.id===rid})[0].teams.forEach(function(tm){var pk=tm+"|"+r.pl;i.pres[pk]=i.pres[pk]||{};
        cors.forEach(function(c){i.pres[pk][c.id]={in:c.hora||"--:--",out:null}})});
    });
    j.log.slice().reverse().forEach(function(l){
      var rid=l.team+"-"+(l.t==="m"?1:2);if(!i.logs[rid])return;
      var c=porU[String(l.user)],nm=l.nome||("ID "+l.user),man=/^manual/.test(l.acao),ent=/entrada/.test(l.acao);
      i.logs[rid].unshift(__opHora(l.ts)+"|"+(ent?"Check-in":"Check-out")+(man?" manual":"")+" de "+nm+" ("+(l.t==="m"?"Manhã":"Tarde")+")"+(l.teste?" - teste, roleta real não alterada":""));
      var pk=(l.eq||l.team)+"|"+l.t;i.pres[pk]=i.pres[pk]||{};
      if(c){var k=c.id;if(ent)i.pres[pk][k]={in:__opHora(l.ts),out:null};else{var p=i.pres[pk][k]||(i.pres[pk][k]={in:"--:--",out:null});p.out=__opHora(l.ts)}}
    });
    E();
  }).catch(function(){__op.busy=0;__op.erro=1});
}
function __opGarantir(){if(!__op.busy&&Date.now()-__op.t>20000)__opCarregar()}
function __opManual(op,team,cid,por){
  var c=A.filter(function(x){return x.id===cid})[0];
  if(!c||!c.u){__opAviso("Não foi possível identificar o ID do Bitrix deste corretor.",1);return false}
  if(c.team&&(__opG[c.team]||c.team)===(__opG[team]||team))team=c.team;
  fetch("/api/operacao",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({equipe:team,user:c.u,op:op})}).then(function(r){return r.json()}).then(function(j){
    if(j&&j.ok){__opAviso((op==="entrada"?"Check-in feito: ":"Check-out feito: ")+(j.nome||c.nome)+(j.modo==="sombra"?" (fase de testes: a roleta real não foi alterada)":""),0)}
    else{var m={sem_permissao:"Você não tem permissão para check-in e check-out manual.",fora_do_horario:"Fora do horário do plantão.",nao_pertence_equipe:"Este corretor não pertence a esta equipe no Bitrix.",indisponivel:"O serviço de check-in não respondeu agora."};__opAviso("Não foi possível: "+((j&&m[j.erro])||(j&&j.erro)||"erro"),1)}
    __op.t=0;__opCarregar();
  }).catch(function(){__opAviso("Não foi possível falar com o servidor.",1)});
  return true;
}
function __opRA(t){
  var rid=t.rid,r=ne.filter(function(x){return x.id===rid})[0];if(!r)return true;
  if(t.ra==="add"){var el=document.getElementById("ra-c-"+rid),v=el&&el.value;if(v)__opManual("entrada",r.team,v);return true}
  if(t.ra==="rm"){var c=i.fila[rid][Number(t.i)];if(c){var x=A.filter(function(a){return a.id===c.id})[0];if(x)__opManual("saida",r.team,x.id);else __opAviso("Corretor sem cadastro no painel; faça o check-out pelo link.",1)}return true}
  return true;
}
function __opCopiar(u){try{navigator.clipboard.writeText(u).then(function(){__opAviso("Link copiado.",0)},function(){__opAviso(u,0)})}catch(e){__opAviso(u,0)}}
function __opLink(team){var u=__op.links[team];return u?'<div class="qr"><div style="min-width:0"><p>O corretor abre este link no celular, digita o ID do Bitrix, aceita os termos de uso e faz o check-in. Para sair, abre o mesmo link e faz o check-out. O mesmo link serve para as roletas de Terceiros e de Lançamentos da agência.</p><p class="k" style="margin-top:10px;word-break:break-all;font-size:12px">'+f(u)+'</p><div style="margin-top:14px"><button class="btn sm" data-oplink="'+f(u)+'">Copiar link</button></div></div></div>':'<p class="note">'+(__op.erro?"Não foi possível carregar o link agora.":"Sem link de check-in para esta equipe.")+"</p>"}
document.addEventListener("click",function(e){var b=e.target.closest("[data-oplink]");if(b)__opCopiar(b.getAttribute("data-oplink"))});
setInterval(function(){if(!i.login&&["operacao-roletas","operacao-checkin","inicio"].indexOf(i.route)>-1)__opGarantir()},30000);
__opLimpar();__opCarregar();
`;
