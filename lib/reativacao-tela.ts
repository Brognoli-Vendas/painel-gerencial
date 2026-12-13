import "server-only";

/**
 * Tela Reativação de leads (Minha Equipe), nova versão pedida em 12/12/2026. Só fora da produção por enquanto.
 * Troca o estado, a tela e os cliques da Reativação do esboço. Dados de exemplo (empreendimentos, base, solicitações)
 * até ligar a Nekt/Bitrix. Mesma regra das outras trocas: se um ponto não for achado exatamente uma vez, falha fechado.
 */

const TELA = String.raw`
function reMacro(n){n=String(n).toLowerCase();return /campeche/.test(n)?"Sul da Ilha":/ingleses|norte/.test(n)?"Norte da Ilha":/centro|trindade/.test(n)?"Região Central da Ilha":"Continente"}
function reEmpData(){return{"Norte da Ilha":[["Brezza Jurerê",2914],["Aman",1898],["Makai",1240]],"Sul da Ilha":[["Natura",1620],["Jacarandá",980]],"Continente":[["La Mar Bom Abrigo",1410]],"Região Central da Ilha":[["RTV2",760]]}}
function reEq(){var l=ae().filter(function(t){return t.vert==="Lançamentos"});return l.length?l:Q.filter(function(t){return t.vert==="Lançamentos"&&S().teams.indexOf(t.id)>-1})}
function reMacros(){var m=[];reEq().forEach(function(t){var x=reMacro(t.nome);m.indexOf(x)<0&&m.push(x)});return m}
function reEmps(){var r=[];reMacros().forEach(function(m){(reEmpData()[m]||[]).forEach(function(x){r.push(x)})});return r}
function reIso(n){var d=new Date;d.setDate(d.getDate()+n);return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function reFim(ini,n){var d=new Date(ini+"T12:00:00"),c=0,r=ini;while(c<n){var w=d.getDay(),t=d.toISOString().slice(0,10);if(w>0&&w<6&&Ha.indexOf(t)<0){c++;r=t}d.setDate(d.getDate()+1)}return r}
function reBr(d){return d.split("-").reverse().join("/")}
function reCurto(d){return d.split("-").reverse().slice(0,2).join("/")}
function reEstado(){return{ok:!1,cancel:null,erro:!1,f:{tipo:"",macro:"",emps:[],de:"2025-01-01",ate:reIso(-60),ini:reIso(1),fim:reIso(11),dest:"Gerente"},reqs:[
{cod:"RE-014",dt:"2026-12-10",eq:"Campeche 1",tipo:"Macrorregião: Sul da Ilha",p:"11/12 a 23/12",env:120,base:1180,st:"Em andamento"},
{cod:"RE-013",dt:"2026-10-02",eq:"Ingleses",tipo:"Brezza Jurerê, Aman",p:"05/10 a 16/10",env:250,base:2410,st:"Concluída"},
{cod:"RE-012",dt:"2026-09-11",eq:"Campeche 2",tipo:"Natura",p:"14/09 a 02/10",env:40,base:1100,st:"Cancelada",mot:"Campanha de lançamento da próxima fase começou e os contatos precisam ficar livres para a equipe.",por:"Gerente de exemplo",em:"22/09 15:40"},
{cod:"RE-011",dt:"2026-08-14",eq:"Ingleses",tipo:"Macrorregião: Norte da Ilha",p:"17/08 a 28/08",env:200,base:3050,st:"Concluída"}]}}
window.__reClick=function(x){var e=i.re||(i.re=reEstado()),a=e.f;
if(x.indexOf("tipo:")===0){a.tipo=x.slice(5);e.ok=!1}
else if(x.indexOf("dest:")===0){a.dest=x.slice(5)}
else if(x.indexOf("emp:")===0){var n=x.slice(4),p=a.emps.indexOf(n);p<0?a.emps.push(n):a.emps.splice(p,1);e.ok=!1}
else if(x==="all"){var al=reEmps().map(function(y){return y[0]});a.emps=a.emps.length===al.length?[]:al;e.ok=!1}
else if(x==="consult"){e.ok=!0}
else if(x==="clear"){i.re=reEstado();return E()}
else if(x==="request"){var r=Math.max.apply(null,e.reqs.map(function(c){return Number(c.cod.slice(3))})),dd=new Date,mc=a.macro||reMacros()[0],tp=a.tipo==="macro"?"Macrorregião: "+mc:a.emps.join(", "),eqs=reEq();
e.reqs.unshift({cod:"RE-0"+(r+1),dt:reIso(0),eq:eqs[0]?eqs[0].nome:"",tipo:tp,p:reCurto(a.ini)+" a "+reCurto(a.fim),env:0,base:window.__reCalc(a).est,st:a.ini>reIso(0)?"Agendada":"Em andamento",dest:a.dest});e.ok=!1}
else if(x.indexOf("cancel:")===0){e.cancel=x.slice(7);e.erro=!1}
else if(x==="cancel-no"){e.cancel=null;e.erro=!1}
else if(x==="cancel-yes"){var t=document.getElementById("rc-motivo"),m=t?t.value.trim():"";if(!m){e.erro=!0;return E()}
var q=e.reqs.filter(function(c){return c.cod===e.cancel})[0],h=new Date,z=function(v){return("0"+v).slice(-2)};
if(q){q.st="Cancelada";q.mot=m;q.por=S().nome;q.em=z(h.getDate())+"/"+z(h.getMonth()+1)+" "+z(h.getHours())+":"+z(h.getMinutes())}e.cancel=null;e.erro=!1}
E()};
window.__reCalc=function(a){var sc=[],mc=a.macro||reMacros()[0];if(a.tipo==="macro")sc=reEmpData()[mc]||[];else if(a.tipo==="emp")sc=reEmps().filter(function(y){return a.emps.indexOf(y[0])>-1});
var base=0;sc.forEach(function(y){base+=y[1]});var sp=Math.max(1,(new Date(a.ate+"T12:00:00")-new Date(a.de+"T12:00:00"))/864e5),br=Math.round(base*Math.min(1,sp/540)),est=Math.max(0,br-Math.round(br*.076)),per=[],acc=0;
sc.forEach(function(y,ix){var v=ix===sc.length-1?est-acc:Math.round(est*y[1]/Math.max(base,1));acc+=v;per.push([y[0],v])});
return{sc:sc,per:per,base:base,est:est}};
function ua(){var e=i.re||(i.re=reEstado()),a=e.f,macs=reMacros(),emps=reEmps(),mc=a.macro&&macs.indexOf(a.macro)>-1?a.macro:macs[0];a.macro=mc;var c=window.__reCalc(a),dias=Math.min(10,Math.max(1,Math.ceil(c.est/50))),bad=a.ini<reIso(0);a.fim=reFim(a.ini,dias);
var eqm=reEq().filter(function(t){return reMacro(t.nome)===mc}).map(function(t){return t.nome}),sel=a.tipo==="macro"||(a.tipo==="emp"&&a.emps.length>0),cap=50*Math.max(dias,0),env=Math.min(c.est,cap),
box='style="background:#FFF4CC;border-left:3px solid #FDC10C;padding:10px 12px;border-radius:6px;margin-top:12px"',
seg=function(k,v,t){return'<button class="btn'+(a[k]===v?"":" ghost")+'" data-re="'+k+":"+f(v)+'" aria-pressed="'+(a[k]===v)+'">'+t+"</button>"},
p='<div class="page wrap">'+G("Reativação de leads","Lançamentos | busca de leads perdidos para reativação, enviados ao gerente ou à roleta diária.",!0);
p+='<div class="steps"><div class="step '+(e.ok?"done":"on")+'"><div class="n">1</div><div><h3>Consultar disponibilidade</h3><p class="note">A consulta mostra só quantidades. Nomes e telefones não aparecem. Você vê apenas a macrorregião e os empreendimentos da sua agência'+(eqm.length?" ("+f(eqm.join(" e "))+", "+f(mc)+")":"")+".</p>";
p+='<div style="margin-top:12px"><div class="k" style="margin-bottom:6px">Tipo de busca</div><div style="display:flex;gap:8px;flex-wrap:wrap">'+seg("tipo","macro","Por macrorregião")+seg("tipo","emp","Por empreendimento")+"</div></div>";
if(a.tipo==="macro"){p+='<div style="margin-top:14px">'+(macs.length>1?'<div class="form"><div><label for="re-macro">Macrorregião</label><select id="re-macro">'+Se(macs,mc)+"</select></div></div>":'<div class="k">Macrorregião</div><div style="font-weight:600">'+f(mc)+"</div>")+'<p class="note" style="margin-top:6px">Inclui os empreendimentos de todas as equipes da macrorregião: '+f((reEmpData()[mc]||[]).map(function(y){return y[0]}).join(", "))+".</p></div>"}
else if(a.tipo==="emp"){p+='<div style="margin-top:14px"><div class="k" style="margin-bottom:6px">Empreendimentos (um ou mais)</div><div style="display:flex;flex-direction:column;gap:8px">'+emps.map(function(y){return'<label style="display:flex;gap:8px;align-items:center;font-weight:400"><input type="checkbox" data-re="emp:'+f(y[0])+'"'+(a.emps.indexOf(y[0])>-1?" checked":"")+"> "+f(y[0])+"</label>"}).join("")+'</div><button class="btn ghost" style="margin-top:8px" data-re="all">'+(a.emps.length===emps.length?"Limpar seleção":"Selecionar todos")+"</button></div>"}
else p+='<p class="note" style="margin-top:10px">Escolha o tipo de busca para continuar.</p>';
p+='<div class="form" style="margin-top:14px"><div><label for="re-de">Perdidos desde</label><input id="re-de" type="date" value="'+a.de+'"></div><div><label for="re-ate">Perdidos até</label><input id="re-ate" type="date" value="'+a.ate+'"></div><div><label for="re-ini">Início do envio</label><input id="re-ini" type="date" value="'+a.ini+'"></div></div>';
p+='<p class="'+(bad?"warn":"note")+'">'+(bad?"O início do envio não pode ser anterior a hoje.":(sel?"Fim previsto em "+reBr(a.fim)+" ("+dias+(dias>1?" dias úteis":" dia útil")+"), calculado a partir do início, com até 50 contatos por dia."+(c.est>500?" O limite é de 10 dias úteis; o que passar disso fica para uma nova solicitação.":""):"O fim do envio é calculado automaticamente a partir do início: até 50 contatos por dia e no máximo 10 dias úteis."))+"</p>";
p+='<div style="margin-top:14px"><div class="k" style="margin-bottom:6px">Enviar para</div><div style="display:flex;gap:8px;flex-wrap:wrap">'+seg("dest","Gerente","Gerente")+seg("dest","Roleta diária","Roleta diária")+"</div></div>";
if(a.dest==="Roleta diária")p+="<div "+box+'><b>Envio pela roleta diária.</b> O envio será dividido entre os dois plantões do dia, conforme a quantidade de corretores em roleta no momento do envio.</div>';
p+="<div "+box+"><b>Quantidade estimada.</b> A quantidade da busca é estimada. Antes de cada disparo, será analisado se cada contato ainda está inativo.</div>";
p+='<div style="margin-top:14px;display:flex;gap:8px"><button class="btn" data-re="consult"'+(bad||!sel?" disabled":"")+'>Consultar disponibilidade</button><button class="btn ghost" data-re="clear">Limpar filtros</button></div>';
if(e.ok&&sel)p+='<div class="res" style="margin-top:26px"><div><div class="k">Resultado da consulta (estimado)</div><div class="big2 num">'+k(c.est)+'</div><p class="note">contatos estimados. Envio previsto: '+k(env)+" contatos, de "+reCurto(a.ini)+" a "+reCurto(a.fim)+", para "+(a.dest==="Gerente"?"o gerente":"a roleta diária")+'.</p></div><div class="sig">'+c.per.map(function(y){return"<div><span>"+f(y[0])+'</span><b class="num">'+k(y[1])+"</b></div>"}).join("")+"</div></div>";
p+='</div></div><div class="step '+(e.ok&&sel?"on":"")+'"><div class="n">2</div><div><h3>Solicitar o envio</h3><p class="note">O envio começa na data de início, respeitando o limite diário. Você pode cancelar a qualquer momento pela lista abaixo.</p><div style="margin-top:12px"><button class="btn" data-re="request"'+(e.ok&&sel&&!bad?"":" disabled")+">Solicitar o envio</button>"+(e.ok&&sel?"":'<span class="note" style="margin-left:12px">Consulte a disponibilidade antes de solicitar.</span>')+"</div></div></div></div>";
p+='<div class="sechead"><h2 class="sec">Solicitações da equipe</h2><p class="note">Histórico e andamento dos envios de reativação.</p></div><div class="tw"><table style="min-width:980px"><thead><tr><th>Código</th><th>Data da solicitação</th><th style="text-align:left">Tipo de envio</th><th>Período do envio</th><th>Qtd. enviada</th><th>Qtd. da base</th><th style="text-align:left">Status</th><th>Ação</th><th style="text-align:left">Motivo do cancelamento</th></tr></thead><tbody>'
+e.reqs.map(function(r){var ativo=r.st==="Agendada"||r.st==="Em andamento";return'<tr><td class="name">'+f(r.cod)+(r.eq?'<div class="k" style="font-size:12px;font-weight:400">'+f(r.eq)+"</div>":"")+'</td><td class="num">'+reBr(r.dt)+'</td><td style="text-align:left">'+f(r.tipo)+(r.dest?'<div class="k" style="font-size:12px;font-weight:400">Para: '+f(r.dest)+"</div>":"")+'</td><td class="num">'+f(r.p)+'</td><td class="num">'+k(r.env)+'</td><td class="num">'+k(r.base)+'</td><td style="text-align:left"><span class="tag '+(r.st==="Em andamento"||r.st==="Concluída"?"on":r.st==="Cancelada"?"":"y")+'"'+(r.st==="Cancelada"?' style="background:#F6E0DA;color:#8C3420"':"")+">"+r.st+'</span></td><td>'+(ativo?'<button class="btn ghost" data-re="cancel:'+f(r.cod)+'">Cancelar</button>':"")+'</td><td style="text-align:left;max-width:260px">'+(r.mot?f(r.mot)+'<div class="k" style="font-size:12px;font-weight:400">'+f(r.por||"")+", "+f(r.em||"")+"</div>":"—")+"</td></tr>"}).join("")+"</tbody></table></div>";
if(e.cancel)p+='<div role="dialog" aria-modal="true" aria-labelledby="rc-t" style="position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:1500;display:flex;align-items:center;justify-content:center;padding:16px"><div style="background:#fff;border-radius:12px;max-width:460px;width:100%;padding:22px"><h3 id="rc-t">Cancelar o envio '+f(e.cancel)+'</h3><p class="note" style="margin:8px 0 12px">O envio será interrompido. Os contatos que ainda não foram enviados voltam à base. Informe o motivo; ele fica registrado na lista.</p><label for="rc-motivo">Motivo do cancelamento</label><textarea id="rc-motivo" rows="4" style="width:100%;border:1px solid var(--line);border-radius:6px;padding:10px;font:inherit;font-size:14px"></textarea>'+(e.erro?'<p class="warn" style="margin-top:6px">Informe o motivo para cancelar.</p>':"")+'<div style="margin-top:14px;display:flex;gap:8px;justify-content:flex-end"><button class="btn ghost" data-re="cancel-no">Voltar</button><button class="btn" data-re="cancel-yes">Cancelar o envio</button></div></div></div>';
return p+"</div>"}
`;

function entre(s: string, ini: string, fim: string, novo: string, incluiFim: boolean): string {
  if (s.split(ini).length !== 2) throw new Error("ponto de troca da Reativação (início) não encontrado exatamente uma vez");
  const a = s.indexOf(ini);
  const b = s.indexOf(fim, a);
  if (b < 0 || s.split(fim).length !== 2) throw new Error("ponto de troca da Reativação (fim) não encontrado exatamente uma vez");
  return s.slice(0, a) + novo + s.slice(b + (incluiFim ? fim.length : 0));
}

export function aplicarReativacao(html: string): string {
  let s = html;
  // estado inicial (criado na primeira abertura da tela)
  s = entre(s, 're:{ok:!1,f:{emp:"Brezza Jurerê e Aman"', 'a:"100% trabalhados"}]}', "re:null", true);
  // tela
  s = entre(s, "function ua(){", "function Ka(){return'<div class=\"login\">", TELA.trim(), false);
  // cliques
  s = entre(s, 'if(t.re){var o=i.re,d=o.f,l=o.reqs', 'l.a="Recusada pelo diretor"));return E()}', "if(t.re)return window.__reClick(t.re);", true);
  return s;
}
