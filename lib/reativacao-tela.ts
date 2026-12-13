import "server-only";

/**
 * Tela Reativação de leads (Minha Equipe), nova versão pedida em 12/12/2026. Só fora da produção por enquanto.
 * Troca o estado, a tela e os cliques da Reativação do esboço. Dados de exemplo (empreendimentos, base, solicitações)
 * até ligar a Nekt/Bitrix. Mesma regra das outras trocas: se um ponto não for achado exatamente uma vez, falha fechado.
 */

const TELA = String.raw`
function reMacro(n){n=String(n).toLowerCase();return /borda/.test(n)?null:/campeche/.test(n)?"Região Leste e Sul da Ilha":/ingleses/.test(n)?"Região Norte da Ilha":/trindade/.test(n)?"Região Universitária":/centro/.test(n)?"Região Central da Ilha":/estreito/.test(n)?"Região Continental de Florianópolis":/kobrasol/.test(n)?"Região Continental":null}
function reEmpData(){return{"Região Norte da Ilha":[["Brezza Jurerê",2914],["Aman",1898],["Makai",1240]],"Região Leste e Sul da Ilha":[["Natura",1620],["Jacarandá",980],["Vista Campeche",1100]],"Região Continental de Florianópolis":[["La Mar Bom Abrigo",1410]],"Região Continental":[["Exemplo São José",1320]],"Região Central da Ilha":[["RTV2",760]],"Região Universitária":[["Exemplo Trindade",640]]}}
function reEq(){var l=ae().filter(function(t){return t.vert==="Lançamentos"});l=l.length?l:Q.filter(function(t){return t.vert==="Lançamentos"&&S().teams.indexOf(t.id)>-1});return l.filter(function(t){return reMacro(t.nome)!==null})}
function reMacros(){var m=[];reEq().forEach(function(t){var x=reMacro(t.nome);m.indexOf(x)<0&&m.push(x)});return m}
function reEmps(){var r=[];reMacros().forEach(function(m){(reEmpData()[m]||[]).forEach(function(x){r.push(x)})});return r}
function reIso(n){var d=new Date;d.setDate(d.getDate()+n);return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function reFim(ini,n){var d=new Date(ini+"T12:00:00"),c=0,r=ini;while(c<n){var w=d.getDay(),t=d.toISOString().slice(0,10);if(w>0&&w<6&&Ha.indexOf(t)<0){c++;r=t}d.setDate(d.getDate()+1)}return r}
function reBr(d){return d.split("-").reverse().join("/")}
function reCurto(d){return d.split("-").reverse().slice(0,2).join("/")}
function reCor(){return 6}
function reCap(a){return a.dest==="Gerente"?100:50*reCor()}
function reEstado(){return{cancel:null,erro:!1,dd:!1,exp:{},f:{tipo:"",macro:"",emps:[],de:"",ate:"",ini:reIso(1),dest:"Gerente"},reqs:[
{cod:"RE-014",dt:"2026-12-10",eq:"Campeche 1",tipo:"Macrorregião: Região Leste e Sul da Ilha",p:"11/12 a 23/12",env:120,base:1180,st:"Em andamento"},
{cod:"RE-013",dt:"2026-10-02",eq:"Ingleses",tipo:"Brezza Jurerê, Aman",p:"05/10 a 16/10",env:250,base:2410,st:"Concluída"},
{cod:"RE-012",dt:"2026-09-11",eq:"Campeche 2",tipo:"Natura",p:"14/09 a 02/10",env:40,base:1100,st:"Cancelada",mot:"Campanha de lançamento da próxima fase começou e os contatos precisam ficar livres para a equipe comercial trabalhar diretamente, sem disparos de reativação, até o fim do mês. Combinado com a diretoria em reunião de segunda-feira.",por:"Gerente de exemplo",em:"22/09 15:40"},
{cod:"RE-010",dt:"2026-08-28",eq:"Ingleses",tipo:"Makai",p:"29/08 a 12/09",env:30,base:900,st:"Cancelada",mot:"Lista errada.",por:"Gerente de exemplo",em:"29/08 09:10"},
{cod:"RE-011",dt:"2026-08-14",eq:"Ingleses",tipo:"Macrorregião: Região Norte da Ilha",p:"17/08 a 28/08",env:200,base:3050,st:"Concluída"}]}}
if(!window.__reDd){window.__reDd=1;document.addEventListener("click",function(ev){var q=i.re;if(q&&q.dd&&!ev.target.closest(".re-dd")){q.dd=!1;E()}})}
window.__reClick=function(x){var e=i.re||(i.re=reEstado()),a=e.f;
if(x.indexOf("tipo:")===0){a.tipo=x.slice(5);e.dd=!1}
else if(x.indexOf("dest:")===0){a.dest=x.slice(5)}
else if(x==="dd"){e.dd=!e.dd}
else if(x.indexOf("emp:")===0){var n=x.slice(4),p=a.emps.indexOf(n);p<0?a.emps.push(n):a.emps.splice(p,1)}
else if(x==="all"){var al=reEmps().map(function(y){return y[0]});a.emps=a.emps.length===al.length?[]:al}
else if(x.indexOf("ex:")===0){var c0=x.slice(3);e.exp[c0]=!e.exp[c0]}
else if(x==="clear"){i.re=reEstado();return E()}
else if(x==="request"){var r=Math.max.apply(null,e.reqs.map(function(c){return Number(c.cod.slice(3))})),mc=a.macro||reMacros()[0],tp=a.tipo==="macro"?"Macrorregião: "+mc:a.emps.join(", "),eqs=reEq(),c1=window.__reCalc(a),d1=Math.min(10,Math.max(1,Math.ceil(c1.est/reCap(a)))),fi=reFim(a.ini,d1);
e.reqs.unshift({cod:"RE-0"+(r+1),dt:reIso(0),eq:eqs[0]?eqs[0].nome:"",tipo:tp,p:reCurto(a.ini)+" a "+reCurto(fi),env:0,base:c1.est,st:a.ini>reIso(0)?"Agendada":"Em andamento",dest:a.dest})}
else if(x.indexOf("cancel:")===0){e.cancel=x.slice(7);e.erro=!1}
else if(x==="cancel-no"){e.cancel=null;e.erro=!1}
else if(x==="cancel-yes"){var t=document.getElementById("rc-motivo"),m=t?t.value.trim():"";if(!m){e.erro=!0;return E()}
var q=e.reqs.filter(function(c){return c.cod===e.cancel})[0],h=new Date,z=function(v){return("0"+v).slice(-2)};
if(q){q.st="Cancelada";q.mot=m;q.por=S().nome;q.em=z(h.getDate())+"/"+z(h.getMonth()+1)+" "+z(h.getHours())+":"+z(h.getMinutes())}e.cancel=null;e.erro=!1}
E()};
window.__reCalc=function(a){var sc=[],mc=a.macro||reMacros()[0];if(a.tipo==="macro")sc=reEmpData()[mc]||[];else if(a.tipo==="emp")sc=reEmps().filter(function(y){return a.emps.indexOf(y[0])>-1});
var base=0;sc.forEach(function(y){base+=y[1]});var sp=a.de&&a.ate?Math.max(1,(new Date(a.ate+"T12:00:00")-new Date(a.de+"T12:00:00"))/864e5):0,br=Math.round(base*Math.min(1,sp/540)),est=Math.max(0,br-Math.round(br*.076)),per=[],acc=0;
sc.forEach(function(y,ix){var v=ix===sc.length-1?est-acc:Math.round(est*y[1]/Math.max(base,1));acc+=v;per.push([y[0],v])});
return{sc:sc,per:per,base:base,est:est}};
function ua(){if(!reMacros().length)return'<div class="page wrap">'+G("Reativação de leads","Lançamentos | busca de leads perdidos para reativação, enviados ao gerente ou à roleta diária.",!0)+'<p class="note" style="margin-top:16px">Sua agência não participa da Reativação de leads.</p></div>';var e=i.re||(i.re=reEstado()),a=e.f,macs=reMacros(),emps=reEmps(),mc=a.macro&&macs.indexOf(a.macro)>-1?a.macro:macs[0];a.macro=mc;
var c=window.__reCalc(a),cap=reCap(a),sel=a.tipo==="macro"||(a.tipo==="emp"&&a.emps.length>0),dias=Math.min(10,Math.max(1,Math.ceil(c.est/cap))),bad=a.ini<reIso(0),okd=!!a.de&&!!a.ate&&a.ate<=reIso(-60)&&a.de<=a.ate,pr=sel&&okd,dmsg=a.ate&&a.ate>reIso(-60)?"O campo Perdidos até aceita no máximo 60 dias antes de hoje ("+reBr(reIso(-60))+").":a.de&&a.ate&&a.de>a.ate?"Perdidos desde não pode ser depois de Perdidos até.":"";a.fim=reFim(a.ini,dias);
var eqm=reEq().filter(function(t){return reMacro(t.nome)===mc}).map(function(t){return t.nome}),env=Math.min(c.est,cap*dias),
box='style="background:#FFF4CC;border-left:3px solid #FDC10C;padding:9px 12px;border-radius:0 6px 6px 0;margin-top:12px;font-size:13px"',
seg=function(k,v,t){return'<button class="btn'+(a[k]===v?"":" ghost")+'" data-re="'+k+":"+f(v)+'" aria-pressed="'+(a[k]===v)+'">'+t+"</button>"},
rule=a.dest==="Gerente"?"com até <b>100 leads por dia</b> para o gerente.":"com até <b>50 leads por corretor</b> em roleta no momento do envio (previsão com "+reCor()+" corretores em roleta agora; o ritmo real muda conforme a roleta).",
nsel=a.emps.length,
css="<style>.re-g{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);gap:24px;align-items:start}.re-pn{background:var(--surf);border:1px solid var(--line);border-radius:10px;padding:20px}.re-stk{position:sticky;top:80px}.re-sep{height:1px;background:var(--line);margin:18px 0}.re-l{font-size:13px;color:var(--g500);margin-bottom:6px}.re-dd{position:relative;max-width:420px}.re-ddp{position:absolute;z-index:30;left:0;right:0;top:42px;background:#fff;border:1px solid var(--line);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:8px}.re-o{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:6px;cursor:pointer;font-weight:400}.re-o:hover{background:var(--paper)}.re-ol{max-height:220px;overflow:auto;border-top:1px solid var(--line);margin-top:6px;padding-top:6px}.re-c{display:inline-flex;gap:6px;align-items:center;background:#efefea;border-radius:999px;padding:3px 6px 3px 10px;font-size:13px}.re-c button{border:0;background:none;cursor:pointer;font-size:15px;line-height:1;color:var(--g500)}.re-r{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--line)}.re-r:last-child{border:0}.re-cl{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.re-lk{border:0;background:none;padding:0;color:var(--g700);text-decoration:underline;cursor:pointer;font:inherit;font-size:13px}td.re-mt{text-align:left;width:180px;min-width:180px;max-width:180px;white-space:normal;overflow-wrap:anywhere}@media(max-width:900px){.re-g{grid-template-columns:1fr}.re-stk{position:static}}</style>",
p=css+'<div class="page wrap">'+G("Reativação de leads","Lançamentos | busca de leads perdidos para reativação, enviados ao gerente ou à roleta diária.",!0);
p+='<div class="re-g"><div class="re-pn"><h3 style="margin-bottom:6px">Nova solicitação</h3><p class="note" style="margin-bottom:14px">A consulta mostra só quantidades. Nomes e telefones não aparecem. Você vê apenas a macrorregião e os empreendimentos da sua agência'+(eqm.length?" ("+f(eqm.join(" e "))+", "+f(mc)+")":"")+".</p>";
p+='<div class="re-l">Tipo de busca</div><div style="display:flex;gap:8px;flex-wrap:wrap">'+seg("tipo","macro","Por macrorregião")+seg("tipo","emp","Por empreendimento")+"</div>";
if(a.tipo==="macro"){p+='<div style="margin-top:14px">'+(macs.length>1?'<div class="form" style="margin:0"><div><label for="re-macro">Macrorregião</label><select id="re-macro">'+Se(macs,mc)+"</select></div></div>":'<div class="re-l">Macrorregião</div><div style="font-weight:600">'+f(mc)+"</div>")+'<p class="note" style="margin-top:6px">Inclui os empreendimentos de todas as equipes da macrorregião: '+f((reEmpData()[mc]||[]).map(function(y){return y[0]}).join(", "))+".</p></div>"}
else if(a.tipo==="emp"){p+='<div style="margin-top:14px"><div class="re-l">Empreendimentos (um ou mais)</div><div class="re-dd"><button class="btn ghost" data-re="dd" aria-haspopup="listbox" aria-expanded="'+(!!e.dd)+'" style="width:100%;display:flex;justify-content:space-between;align-items:center"><span>'+(nsel?nsel+(nsel>1?" empreendimentos selecionados":" empreendimento selecionado"):"Selecione os empreendimentos")+"</span><span>▾</span></button>"+(e.dd?'<div class="re-ddp" role="listbox"><label class="re-o"><input type="checkbox" data-re="all"'+(nsel===emps.length&&nsel>0?" checked":"")+"> <b>Selecionar todos</b></label><div class=\"re-ol\">"+emps.map(function(y){return'<label class="re-o"><input type="checkbox" data-re="emp:'+f(y[0])+'"'+(a.emps.indexOf(y[0])>-1?" checked":"")+"> "+f(y[0])+"</label>"}).join("")+"</div></div>":"")+'</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">'+a.emps.map(function(n){return'<span class="re-c">'+f(n)+'<button data-re="emp:'+f(n)+'" aria-label="Remover '+f(n)+'">×</button></span>'}).join("")+"</div></div>"}
else p+='<p class="note" style="margin-top:10px">Escolha o tipo de busca para continuar.</p>';
p+='<div class="re-sep"></div><div class="form" style="margin:0"><div><label for="re-de">Perdidos desde</label><input id="re-de" type="date" value="'+a.de+'" max="'+reIso(-60)+'"></div><div><label for="re-ate">Perdidos até</label><input id="re-ate" type="date" value="'+a.ate+'" max="'+reIso(-60)+'"></div><div><label for="re-ini">Início do envio</label><input id="re-ini" type="date" value="'+a.ini+'"></div></div>';
p+='<p class="'+(dmsg?"warn":"note")+'" style="margin-top:8px">'+(dmsg||"Perdidos até: no máximo 60 dias antes de hoje ("+reBr(reIso(-60))+").")+"</p>";
p+='<p class="'+(bad?"warn":"note")+'" style="margin-top:4px">'+(bad?"O início do envio não pode ser anterior a hoje.":"Fim previsto em <b>"+reBr(a.fim)+"</b> ("+dias+(dias>1?" dias úteis":" dia útil")+"), calculado a partir do início, "+rule+(c.est>cap*10?" O limite é de 10 dias úteis; o que passar disso fica para uma nova solicitação.":""))+"</p>";
p+='<div class="re-sep"></div><div class="re-l">Enviar para</div><div style="display:flex;gap:8px;flex-wrap:wrap">'+seg("dest","Gerente","Gerente")+seg("dest","Roleta diária","Roleta diária")+"</div>";
if(a.dest==="Roleta diária")p+="<div "+box+'><b>Envio pela roleta diária.</b> O envio será dividido entre os dois plantões do dia, conforme a quantidade de corretores em roleta no momento do envio.</div>';
p+='</div><div class="re-pn re-stk"><div class="re-l">Resultado da consulta (estimado)</div>';
if(pr)p+='<div class="big2 num">'+k(c.est)+'</div><p class="note">contatos estimados</p><div style="margin:14px 0 4px">'+c.per.map(function(y){return'<div class="re-r"><span>'+f(y[0])+'</span><b class="num">'+k(y[1])+"</b></div>"}).join("")+'</div><div class="re-sep" style="margin:12px 0"></div><div class="re-r" style="border:0;padding:0 0 12px"><span class="note">Envio previsto</span><b class="num" style="text-align:right">'+k(env)+" leads, de "+reCurto(a.ini)+" a "+reCurto(a.fim)+", para "+(a.dest==="Gerente"?"o gerente":"a roleta diária")+"</b></div>";
else p+='<p class="note" style="margin-top:6px">Escolha o tipo de busca, os empreendimentos e o período dos perdidos para ver a estimativa.</p>';
p+="<div "+box+"><b>Quantidade estimada.</b> A quantidade da busca é estimada. Antes de cada disparo, será analisado se cada contato ainda está inativo.</div>";
p+='<button class="btn" data-re="request" style="width:100%;margin-top:14px"'+(pr&&!bad?"":" disabled")+'>Solicitar o envio</button><button class="btn ghost" data-re="clear" style="width:100%;margin-top:8px">Limpar filtros</button></div></div>';
p+='<div class="sechead" style="margin-top:40px"><h2 class="sec">Solicitações da equipe</h2><p class="note">Histórico e andamento dos envios de reativação.</p></div><div class="tw"><table style="min-width:900px"><thead><tr><th>Código</th><th>Data da solicitação</th><th style="text-align:left">Tipo de envio</th><th>Período do envio</th><th>Qtd. enviada</th><th>Qtd. da base</th><th style="text-align:left">Status</th><th>Ação</th><th style="text-align:left">Motivo do cancelamento</th></tr></thead><tbody>'
+e.reqs.map(function(r){var ativo=r.st==="Agendada"||r.st==="Em andamento",can=r.st==="Cancelada",lg=can&&r.mot&&r.mot.length>60,ex=!!e.exp[r.cod];return'<tr><td class="name">'+f(r.cod)+(r.eq?'<div class="k" style="font-size:12px;font-weight:400">'+f(r.eq)+"</div>":"")+'</td><td class="num">'+reBr(r.dt)+'</td><td style="text-align:left">'+f(r.tipo)+(r.dest?'<div class="k" style="font-size:12px;font-weight:400">Para: '+f(r.dest)+"</div>":"")+'</td><td class="num">'+f(r.p)+'</td><td class="num">'+k(r.env)+'</td><td class="num">'+k(r.base)+'</td><td style="text-align:left"><span class="tag '+(r.st==="Em andamento"||r.st==="Concluída"?"on":can?"":"y")+'"'+(can?' style="background:#F6E0DA;color:#8C3420"':"")+">"+r.st+'</span></td><td>'+(ativo?'<button class="btn ghost" data-re="cancel:'+f(r.cod)+'">Cancelar</button>':"")+'</td><td class="re-mt">'+(r.mot?'<div class="'+(ex?"":"re-cl")+'">'+f(r.mot)+"</div>"+(lg?'<button class="re-lk" data-re="ex:'+f(r.cod)+'">'+(ex?"Ver menos":"Ver mais")+"</button>":"")+'<div class="k" style="font-size:12px;font-weight:400">'+f(r.por||"")+", "+f(r.em||"")+"</div>":"—")+"</td></tr>"}).join("")+"</tbody></table></div>";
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
