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
  fetch("/api/sorteio",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){if(j){__opS.info=j;if(i.route==="operacao-checkin")E()}}).catch(function(){});
}
function __opSorteioCard(team){
  __opSorteioInfo();
  var inf=__opS.info;if((__opG[team]||team)!=="CET1"||!inf||!inf.pode)return "";
  var r=__opS.res,h='<div class="sechead"><h2 class="sec">Sorteio da fila do Centro</h2><p class="note">'+(inf.plantao?"Plantão: "+f(inf.plantao):"Fora do horário de plantão")+"</p></div>";
  h+='<p class="note">Sorteia a ordem de quem já fez check-in e envia a fila por WhatsApp e e-mail a esses corretores e aos gerentes.</p>';
  if(inf.feito)h+='<p class="note">Já sorteado às '+f(inf.feito.quando)+(inf.feito.por?" por "+f(inf.feito.por):"")+".</p>";
  h+='<div style="margin:10px 0 18px;display:flex;gap:8px;flex-wrap:wrap">';
  if(__opS.busy)h+='<button class="btn sm" disabled>Sorteando...</button>';
  else if(__opS.conf)h+='<button class="btn sm" data-sorteio="ok">'+(inf.feito?"Confirmar novo sorteio e reenviar":"Confirmar sorteio e enviar")+'</button><button class="btn ghost sm" data-sorteio="nao">Cancelar</button>';
  else h+='<button class="btn sm" data-sorteio="pedir"'+(inf.plantao?"":" disabled")+">"+(inf.feito?"Sortear de novo":"Sortear fila")+"</button>";
  h+="</div>";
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
function __opSortear(){
  var refazer=!!(__opS.info&&__opS.info.feito);__opS.busy=1;__opS.conf=0;__opS.res=null;E();
  fetch("/api/sorteio",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({refazer:refazer})}).then(function(r){return r.json()}).then(function(j){
    __opS.busy=0;__opS.t=0;
    if(j&&j.ok){__opS.res=j;__opAviso(j.modo==="real"?"Fila sorteada. Os avisos estão sendo enviados.":j.modo==="teste"?"Sorteio de teste: enviando o WhatsApp e o e-mail ao Uriel.":"Sorteio simulado: nada foi gravado na fila real.",0)}
    else{var m={sem_permissao:"Você não tem permissão para sortear a fila.",fora_do_horario:"Fora do horário do plantão.",fila_vazia:"Ninguém fez check-in neste plantão ainda.",ja_sorteado:"Este plantão já foi sorteado.",indisponivel:"O serviço de sorteio não respondeu. Confira a fila antes de tentar de novo.",falha_bitrix:"O Bitrix não gravou a ordem. Nada foi enviado."};__opAviso((j&&m[j.erro])||"Não foi possível sortear.",1)}
    __op.t=0;__opCarregar();E();
  }).catch(function(){__opS.busy=0;__opS.t=0;__opAviso("Sem resposta do servidor. Confira a fila antes de tentar de novo.",1);E()});
}
document.addEventListener("click",function(e){var b=e.target.closest("[data-sorteio]");if(!b)return;var a=b.getAttribute("data-sorteio");if(a==="pedir"){__opS.conf=1;__opS.res=null;E()}else if(a==="nao"){__opS.conf=0;E()}else if(a==="ok")__opSortear()});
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
