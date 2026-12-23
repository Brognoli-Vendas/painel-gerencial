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
    var porU={},porN={};A.forEach(function(c){if(c.u&&!porU[String(c.u)])porU[String(c.u)]=c;var nk=__opNorm(c.nome),k2=c.team+"|"+nk;if(!porN[k2])porN[k2]=c;if(!porN["|"+nk])porN["|"+nk]=c});
    function acha(uid,nome,tm){return porU[String(uid)]||(nome?(porN[tm+"|"+__opNorm(nome)]||porN["|"+__opNorm(nome)]):0)}
    function cid(c,tm){var x=acha(c.id,c.nome,tm);return x?x.id:c.nome}
    __opLimpar();
    j.roletas.forEach(function(r){
      var rid=r.team+"-"+(r.pl==="m"?1:2);if(!i.fila[rid])return;
      var ent={};j.log.forEach(function(l){if(l.team===r.team&&l.t===r.pl&&/entrada/.test(l.acao))ent[String(l.user)]=__opHora(l.ts)});
      var cors=r.cors.map(function(c){var id=cid(c,r.team);i.recv[id]=r.recv[c.id]||0;return{id:id,bid:String(c.id),hora:ent[String(c.id)]||"",pl:r.pl}});
      i.fila[rid]=cors;i.ptr[rid]=(r.pos>cors.length||r.pos<1)?0:r.pos-1;
      if(r.ult){var uc=r.cors.filter(function(c){return String(c.id)===String(r.ult.id)})[0];i.last[rid]={cor:uc?cid(uc,r.team):r.ult.id,txt:"hoje, "+__opHora(r.ult.ts)+" (negócio #"+r.ult.deal+")"}}
      ne.filter(function(x){return x.id===rid})[0].teams.forEach(function(tm){var pk=tm+"|"+r.pl;i.pres[pk]=i.pres[pk]||{};
        cors.forEach(function(c){i.pres[pk][c.id]={in:c.hora||"--:--",out:null}})});
    });
    j.log.slice().reverse().forEach(function(l){
      var rid=l.team+"-"+(l.t==="m"?1:2);if(!i.logs[rid])return;
      var c=acha(l.user,l.nome,l.eq||l.team),nm=l.nome||("ID "+l.user),man=/^manual/.test(l.acao),ent=/entrada/.test(l.acao);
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
var __opS={info:null,t:0,busy:0,conf:0,res:null};
function __opSorteioInfo(){
  if(__opS.busy||Date.now()-__opS.t<30000)return;__opS.t=Date.now();
  fetch("/api/sorteio",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){if(j){__opS.info=j;if(i.route==="operacao-checkin")E();__opPop()}}).catch(function(){});
}
function __opSorteioCard(team){
  __opSorteioInfo();
  var inf=__opS.info;if((__opG[team]||team)!=="CET1"||!inf||!inf.pode)return "";
  var r=__opS.res,h='<div class="sechead"><h2 class="sec">Sorteio da fila do Centro</h2><p class="note">'+(inf.plantao?"Plantão: "+f(inf.plantao):"Fora do horário de plantão")+"</p></div>";
  h+='<p class="note">Sorteia a ordem de quem já fez check-in e envia a fila por WhatsApp e e-mail a esses corretores e aos gerentes.</p>';
  if(inf.feito)h+='<p class="note">Já sorteado às '+f(inf.feito.quando)+(inf.feito.por?" por "+f(inf.feito.por):"")+".</p>";
  h+='<div style="margin:10px 0 18px"><button class="btn sm" data-sorteio="abrir">'+(inf.ultimo||r?"Abrir o placar do plantão":"Abrir o sorteio")+"</button></div>";
  var u=r?{ordem:r.ordem||[],modo:r.modo,quando:"",por:""}:inf.ultimo;
  if(u&&u.ordem.length){
    h+='<div class="sechead"><h2 class="sec">Fila sorteada</h2><p class="note">'+(u.quando?"Às "+f(u.quando)+(u.por?" por "+f(u.por):""):"Agora")+"</p></div>";
    if(u.modo!=="real")h+='<p class="note">'+(u.modo==="teste"?"Teste: a fila real não foi alterada e o aviso foi só para o Uriel.":"Simulação: a fila real não foi alterada e nenhum corretor foi avisado.")+"</p>";
    h+='<ul class="list" style="margin-bottom:18px">'+u.ordem.map(function(c,k){return '<li><span class="pos num">'+(k+1)+'</span><span class="grow">'+f(c.nome)+"</span></li>"}).join("")+"</ul>";
  }
  if(r){
    if(r.gerentes&&r.gerentes.length)h+='<p class="note">Gerentes no comunicado: '+f(r.gerentes.join(", "))+"</p>";
    if(r.sem_whatsapp&&r.sem_whatsapp.length)h+='<p class="note">Sem celular cadastrado no Bitrix: '+f(r.sem_whatsapp.join(", "))+"</p>";
    if(r.sem_email&&r.sem_email.length)h+='<p class="note">Sem e-mail no Bitrix: '+f(r.sem_email.join(", "))+"</p>";
  }
  return h;
}
var __opLogo='<svg width="34" height="34" viewBox="365.586 241.973 110.61 110.61" aria-hidden="true"><path fill="#FDC10C" d="M426.66 258.43H456.74C458.39 258.43 459.74 259.77 459.74 261.43V291.51H476.2V247.41C476.2 244.4 473.77 241.97 470.76 241.97H426.66Z M415.12 336.12H385.04C383.39 336.12 382.04 334.78 382.04 333.13V303.05H365.59V347.15C365.59 350.15 368.02 352.58 371.02 352.58H415.12Z M365.59 291.51H382.04V268.42C382.04 262.91 386.51 258.43 392.03 258.43H415.12V241.97H385.57C374.53 241.97 365.59 250.92 365.59 261.96Z M476.2 303.05H459.74V326.13C459.74 331.65 455.27 336.12 449.75 336.12H426.66V352.58H456.21C467.25 352.58 476.2 343.63 476.2 332.6Z"/></svg>';
function __opBotao(acao,texto,estilo,off){return '<button type="button" data-sorteio="'+acao+'"'+(off?" disabled":"")+' style="font:700 15px Albert Sans,sans-serif;border-radius:12px;cursor:'+(off?"default":"pointer")+';opacity:'+(off?".55":"1")+';'+estilo+'">'+texto+"</button>"}
function __opFechar(){var d=document.getElementById("op-sorteio");if(!d)return;d.remove();document.body.style.overflow="";__opS.conf=0;var b=document.querySelector('[data-sorteio="abrir"]');if(b)b.focus()}
function __opPop(abrir){
  var d=document.getElementById("op-sorteio");
  if(!d){if(!abrir)return;d=document.createElement("div");d.id="op-sorteio";d.style.cssText="position:fixed;inset:0;z-index:2500;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:2vmin";document.body.appendChild(d);document.body.style.overflow="hidden"}
  var inf=__opS.info;if(!inf||!inf.pode||i.login){__opFechar();return}
  var r=__opS.res,u=r?{ordem:r.ordem||[],modo:r.modo,quando:"",por:""}:inf.ultimo,tem=!!(u&&u.ordem.length);
  var hoje=new Date().toLocaleDateString("pt-BR",{timeZone:"America/Sao_Paulo",weekday:"long",day:"2-digit",month:"2-digit"});
  hoje=hoje.charAt(0).toUpperCase()+hoje.slice(1);
  var fila=inf.plantao==="Manhã"?i.fila["CET1-1"]:inf.plantao==="Tarde"?i.fila["CET1-2"]:null,n=fila?fila.length:0;
  var claro="min-height:44px;padding:0 18px;background:transparent;color:#fff;border:1px solid #777";
  var forte="min-height:64px;padding:0 40px;background:#FDC10C;color:#262626;border:0;font-size:20px";
  var confirmar='<div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">'+__opBotao("ok",inf.feito?"Confirmar novo sorteio e reenviar":"Confirmar sorteio e enviar",forte)+__opBotao("nao","Cancelar",claro+";min-height:64px")+"</div>";
  var h='<div role="dialog" aria-modal="true" aria-labelledby="op-sorteio-t" style="width:min(1120px,100%);max-height:96vh;overflow:auto;background:#262626;color:#fff;border-radius:20px;font-family:Albert Sans,sans-serif;box-shadow:0 20px 60px #0008">';
  h+='<div style="display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:20px 28px;border-bottom:1px solid #444">'+__opLogo+'<div style="flex:1 1 220px"><div id="op-sorteio-t" style="font-size:24px;font-weight:700">Plantão do Centro</div><div style="font-size:14px;color:#c9c9c9">'+f(hoje)+" · "+(inf.plantao?f(inf.plantao):"fora do horário de plantão")+(n?" · "+n+(n===1?" presente":" presentes"):"")+"</div></div>";
  if(tem&&!__opS.conf&&!__opS.busy)h+=__opBotao("pedir","Sortear de novo",claro,!inf.plantao);
  h+=__opBotao("fechar","Fechar",claro)+"</div>";
  if(__opS.busy){h+='<div role="status" style="padding:100px 28px;text-align:center;font-size:24px;font-weight:700">Sorteando...</div>'}
  else if(!tem||__opS.conf){
    h+='<div style="display:flex;flex-direction:column;align-items:center;gap:22px;padding:56px 28px;text-align:center">';
    if(n)h+='<div style="font-size:104px;line-height:1;font-weight:300;color:#FDC10C">'+n+"</div>";
    h+='<p style="margin:0;max-width:540px;font-size:20px;line-height:1.5">'+(n?(n===1?"corretor fez check-in. ":"corretores fizeram check-in. "):"Entra no sorteio quem já fez check-in neste plantão. ")+"A ordem é sorteada agora e a fila vai por WhatsApp e e-mail.</p>";
    h+=__opS.conf?confirmar:__opBotao("pedir","Sortear e avisar a equipe",forte,!inf.plantao);
    h+="</div>";
  }else{
    var o=u.ordem;
    h+='<div style="display:flex;flex-wrap:wrap;gap:24px;padding:24px 28px;align-items:flex-start">';
    h+='<div style="flex:1 1 380px;display:flex;flex-direction:column;gap:14px"><div style="background:#FDC10C;color:#262626;border-radius:18px;padding:28px 32px"><div style="font-size:15px;font-weight:700">Primeiro da fila</div><div style="font-size:96px;line-height:1.05;font-weight:800">1º</div><div style="font-size:36px;line-height:1.2;font-weight:700;overflow-wrap:anywhere">'+f(o[0].nome)+"</div></div>";
    if(o.length>1)h+='<div style="display:flex;flex-wrap:wrap;gap:14px">'+o.slice(1,3).map(function(c,k){return '<div style="flex:1 1 130px;background:#353535;border-radius:14px;padding:16px 20px"><div style="font-size:34px;font-weight:800;color:#FDC10C">'+(k+2)+'º</div><div style="font-size:19px;font-weight:600;overflow-wrap:anywhere">'+f(c.nome)+"</div></div>"}).join("")+"</div>";
    h+="</div>";
    if(o.length>3)h+='<ol start="4" style="flex:1 1 320px;list-style:none;margin:0;padding:0">'+o.slice(3).map(function(c,k){return '<li style="display:flex;align-items:center;gap:18px;min-height:58px;border-bottom:1px solid #444"><span style="width:52px;font-size:26px;font-weight:300;color:#FDC10C">'+(k+4)+'º</span><span style="font-size:21px;font-weight:600">'+f(c.nome)+"</span></li>"}).join("")+"</ol>";
    h+="</div>";
    var pe=[u.quando?"Sorteado às "+u.quando+(u.por?" por "+u.por:""):"Sorteado agora"];
    if(u.modo==="teste")pe.push("teste: a fila real não foi alterada e o aviso foi só para o Uriel");
    else if(u.modo!=="real")pe.push("simulação: a fila real não foi alterada e nenhum corretor foi avisado");
    else pe.push("quem chegar depois entra no fim da rodada");
    if(r&&r.gerentes&&r.gerentes.length)pe.push("gerentes no comunicado: "+r.gerentes.join(", "));
    if(r&&r.sem_whatsapp&&r.sem_whatsapp.length)pe.push("sem celular no Bitrix: "+r.sem_whatsapp.join(", "));
    if(r&&r.sem_email&&r.sem_email.length)pe.push("sem e-mail no Bitrix: "+r.sem_email.join(", "));
    h+='<div style="padding:16px 28px 22px;border-top:1px solid #444;font-size:14px;color:#c9c9c9">'+f(pe.join(" · "))+"</div>";
  }
  d.innerHTML=h+"</div>";
  var foco=d.querySelector('[data-sorteio="ok"]')||d.querySelector('[data-sorteio="fechar"]');if(foco)foco.focus();
}
document.addEventListener("keydown",function(e){
  var d=document.getElementById("op-sorteio");if(!d)return;
  if(e.key==="Escape"){e.preventDefault();__opFechar();return}
  if(e.key!=="Tab")return;
  var b=d.querySelectorAll("button:not([disabled])");if(!b.length)return;
  var p=b[0],u=b[b.length-1],a=document.activeElement;
  if(e.shiftKey&&(a===p||!d.contains(a))){e.preventDefault();u.focus()}else if(!e.shiftKey&&(a===u||!d.contains(a))){e.preventDefault();p.focus()}
});
function __opSortear(){
  var refazer=!!(__opS.info&&__opS.info.feito);__opS.busy=1;__opS.conf=0;__opS.res=null;E();__opPop();
  fetch("/api/sorteio",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({refazer:refazer})}).then(function(r){return r.json()}).then(function(j){
    __opS.busy=0;__opS.t=0;
    if(j&&j.ok){__opS.res=j;__opAviso(j.modo==="real"?"Fila sorteada. Os avisos estão sendo enviados.":j.modo==="teste"?"Sorteio de teste: enviando o WhatsApp e o e-mail ao Uriel.":"Sorteio simulado: nada foi gravado na fila real.",0)}
    else{var m={sem_permissao:"Você não tem permissão para sortear a fila.",fora_do_horario:"Fora do horário do plantão.",fila_vazia:"Ninguém fez check-in neste plantão ainda.",ja_sorteado:"Este plantão já foi sorteado.",indisponivel:"O serviço de sorteio não respondeu. Confira a fila antes de tentar de novo.",falha_bitrix:"O Bitrix não gravou a ordem. Nada foi enviado."};__opAviso((j&&m[j.erro])||"Não foi possível sortear.",1)}
    __op.t=0;__opCarregar();E();__opPop();
  }).catch(function(){__opS.busy=0;__opS.t=0;__opAviso("Sem resposta do servidor. Confira a fila antes de tentar de novo.",1);E();__opPop()});
}
document.addEventListener("click",function(e){var b=e.target.closest("[data-sorteio]");if(!b)return;var a=b.getAttribute("data-sorteio");if(a==="abrir"){__opS.conf=0;__opS.t=0;__opSorteioInfo();__opPop(1)}else if(a==="fechar")__opFechar();else if(a==="pedir"){__opS.conf=1;__opPop()}else if(a==="nao"){__opS.conf=0;__opPop()}else if(a==="ok")__opSortear()});
setInterval(function(){if(!i.login&&["operacao-roletas","operacao-checkin","inicio"].indexOf(i.route)>-1)__opGarantir()},30000);
__opLimpar();__opCarregar();
`;

const TROCAS: [string, string][] = [
  // 1) o bloco entra depois do estado simulado e antes de De(); ne já existe e é refeito só com as equipes que têm roleta
  ["function De(e){var a=i.fila[e],t=a.length,s=t?i.ptr[e]%t:0;", BLOCO + "function De(e){var a=i.fila[e],t=a.length,s=t?i.ptr[e]%t:0;"],
  // 2) as duas telas deixam de ser exemplo e pedem os dados reais ao abrir
  ['function He(){var e=i.rpl==="auto"?H():i.rpl,', 'function He(){__opGarantir();var e=i.rpl==="auto"?H():i.rpl,'],
  ['function Ue(){i.pl=H();', 'function Ue(){__opGarantir();i.pl=H();'],
  ['G("Roletas","Cada roleta de cada plantão tem fila e registro próprios",!0)', 'G("Roletas","Cada roleta de cada plantão tem fila e registro próprios",!1)'],
  ['+"). O plantão muda sozinho: manhã até 13h, tarde a partir das 13h.",!0)+U("operacao-checkin")', '+"). O plantão muda sozinho: manhã até 13h, tarde a partir das 13h.",!1)+U("operacao-checkin")'],
  // 2b) sorteio da fila do Centro, acima da lista de corretores da tela de Check-in
  [`return p+='<div class="split"><div><div class="sechead"><h2 class="sec">Corretores da equipe</h2>`, `return p+=__opSorteioCard(e)+'<div class="split"><div><div class="sechead"><h2 class="sec">Corretores da equipe</h2>`],
  // 3) horário de check-in quando o registro do dia não o traz
  ['> check-in às \'+c.hora+\'</span>', '> \'+(c.hora?"check-in às "+c.hora:"na fila")+\'</span>'],
  // 4) check-in e check-out manuais vão para o n8n (sem simulação)
  ["function Ge(e,a,t,s,n){", "function Ge(e,a,t,s,n){return __opManual(\"entrada\",e,t,s);"],
  ["function ha(e,a,t,s,n){", "function ha(e,a,t,s,n){return __opManual(\"saida\",e,t,s);"],
  // 5) ações da roleta: incluir e remover são reais; reordenar e simular lead saem
  ['g=Number(t.i);if(t.ra==="lead"){', 'g=Number(t.i);if(__opRA(t))return E();if(t.ra==="lead"){'],
  // 5b) a roleta é da agência e da vertical: equipes que dividem a roleta enxergam a mesma fila
  ["function ye(e,a){return e+\"-\"", "function ye(e,a){return ((__opG&&__opG[e])||e)+\"-\""],
  ['function Qa(e){return ne.filter(function(a){return a.team===e})}', 'function Qa(e){return ne.filter(function(a){return a.teams.indexOf(e)>-1})}'],
  ['a=ne.filter(function(d){return S().teams.indexOf(d.team)>-1&&(i.vert==="todas"||d.vert===i.vert)&&(i.eq==="todas"||d.team===i.eq)&&', 'a=ne.filter(function(d){return d.teams.some(function(x){return S().teams.indexOf(x)>-1})&&(i.vert==="todas"||d.vert===i.vert)&&(i.eq==="todas"||d.teams.indexOf(i.eq)>-1)&&'],
  ['l=ne.filter(function(c){return c.team===e}).map(function(c){return c.id})', 'l=ne.filter(function(c){return c.teams.indexOf(e)>-1}).map(function(c){return c.id})'],
  ['return a.some(function(L){return L.id===y.team})&&y.pl===H()', 'return a.some(function(L){return y.teams.indexOf(L.id)>-1})&&y.pl===H()'],
  // 6) no lugar do QR simulado, o link da agência para o corretor
  [
    '<div class="sechead"><h2 class="sec">QR code da equipe</h2><p class="note" id="qrt">Renova em 60 s</p></div><div class="qr">\'+Le(i.qr+e.length+(a==="t"?7:0))+\'<div><p>O corretor aponta a câmera, aceita os termos de uso na primeira vez e entra na fila pela ordem de chegada. Para sair, lê o código de novo e faz o check-out.</p><div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-qscan="in">Simular check-in</button><button class="btn ghost sm" data-qscan="out">Simular check-out</button><button class="btn ghost sm" data-qr>Gerar novo código</button></div></div></div>',
    '<div class="sechead"><h2 class="sec">Link de check-in da agência</h2><p class="note">ID do Bitrix e aceite dos termos</p></div>\'+__opLink(e)+\'',
  ],
];

/** Depois de aplicarSessao: o Início também conta a roleta compartilhada para o gerente de qualquer das equipes. */
const TROCAS_DEPOIS: [string, string][] = [
  ["_p.teams.indexOf(r.team)>-1&&r.pl===H()", "r.teams.some(function(x){return _p.teams.indexOf(x)>-1})&&r.pl===H()"],
];

export function aplicarOperacaoDepois(html: string): string {
  let s = html;
  for (const [de, para] of TROCAS_DEPOIS) {
    if (s.split(de).length - 1 !== 1) throw new Error("ponto de troca de Operação (início) não encontrado");
    s = s.split(de).join(para);
  }
  return s;
}

const CSS = '<style>[data-ra="up"],[data-ra="dn"],[data-ra="lead"]{display:none!important}</style>';

export function aplicarOperacao(html: string): string {
  let s = html;
  for (const [de, para] of TROCAS) {
    if (s.split(de).length - 1 !== 1) throw new Error("ponto de troca de Operação não encontrado: " + de.slice(0, 40));
    s = s.split(de).join(para);
  }
  return s + CSS;
}
