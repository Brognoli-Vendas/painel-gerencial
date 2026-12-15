import "server-only";

/**
 * Tela Reativação de leads (Minha Equipe), nova versão pedida em 12/12/2026. Só fora da produção por enquanto.
 * Troca o estado, a tela e os cliques da Reativação do esboço. Dados de exemplo (empreendimentos, base, solicitações)
 * até ligar a Nekt/Bitrix. Mesma regra das outras trocas: se um ponto não for achado exatamente uma vez, falha fechado.
 */

const TELA = String.raw`
function reDados(){var e=i.re;return e&&e.api?e.api:null}
function reMacros(){var d=reDados();return d?d.macros:[]}
function reEmpData(){var d=reDados();return d?d.emps:{}}
function reEmps(){var e=i.re,m=e&&e.f&&e.f.macro&&reMacros().indexOf(e.f.macro)>-1?e.f.macro:reMacros()[0];return(reEmpData()[m]||[]).slice()}
function reIso(n){var d=new Date;d.setDate(d.getDate()+n);return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function reFim(ini,n){var d=new Date(ini+"T12:00:00"),c=0,r=ini;while(c<n){var w=d.getDay(),t=d.toISOString().slice(0,10);if(w>0&&w<6&&Ha.indexOf(t)<0){c++;r=t}d.setDate(d.getDate()+1)}return r}
function reBr(d){return d?String(d).slice(0,10).split("-").reverse().join("/"):""}
function reCurto(d){return d?String(d).slice(0,10).split("-").reverse().slice(0,2).join("/"):""}
function reCor(){return 6}
function reCap(a){return a.dest==="Gerente"?100:50*reCor()}
function reEstado(){return{cancel:null,erro:!1,dd:!1,exp:{},api:null,carr:!1,falha:"",est:null,estBusy:!1,busy:!1,msg:"",reqs:[],f:{tipo:"",macro:"",emps:[],de:"",ate:"",ini:reIso(1),dest:"Gerente"}}}
function reKey(a){return[a.tipo,a.macro,a.tipo==="emp"?a.emps.slice().sort().join("|"):"",a.de,a.ate,a.ini,a.dest].join("#")}
function reNorm(l){var z=function(d){return d?(function(x){return("0"+x.getDate()).slice(-2)+"/"+("0"+(x.getMonth()+1)).slice(-2)+" "+("0"+x.getHours()).slice(-2)+":"+("0"+x.getMinutes()).slice(-2)})(new Date(d)):""};return(l||[]).map(function(r){return{cod:r.codigo,dt:String(r.criada_em).slice(0,10),eq:r.equipe||"",tipo:r.tipo_busca==="macro"?"Macrorregião: "+r.macro:(r.empreendimentos||[]).join(", "),p:reCurto(r.inicio_envio)+" a "+reCurto(r.fim_previsto||r.inicio_envio),env:r.qtd_enviada,base:r.qtd_base,st:r.status,mot:r.motivo_cancelamento||"",por:r.cancelada_por||"",em:z(r.cancelada_em),dest:r.destino}})}
function reApi(corpo){return fetch("/api/reativacao",corpo?{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(corpo)}:{}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j&&j.erro?j.erro:"falha");return j})})}
function reCarrega(){var e=i.re||(i.re=reEstado());if(e.carr)return;e.carr=!0;e.falha="";return reApi().then(function(j){e.api=j;e.reqs=reNorm(j.solicitacoes);e.carr=!1;E()}).catch(function(x){e.carr=!1;e.falha=String(x&&x.message||"indisponível");E()})}
function reEstima(){var e=i.re,a=e.f,k=reKey(a);if(e.estBusy||(e.est&&e.est.key===k&&!e.est.erro))return;e.estBusy=!0;var body={acao:"estimar",tipo:a.tipo,macro:a.macro,emps:a.emps,de:a.de,ate:a.ate,ini:a.ini,dest:a.dest};reApi(body).then(function(j){e.est={key:k,total:j.total,per:j.porEmp,dias:j.dias,fim:j.fim,cota:j.cota,erro:""};e.estBusy=!1;E()}).catch(function(x){e.est={key:k,total:0,per:[],dias:1,fim:a.ini,cota:reCap(a),erro:String(x&&x.message||"falha")};e.estBusy=!1;E()})}
function reOk(a){var sel=a.tipo==="macro"||(a.tipo==="emp"&&a.emps.length>0);return sel&&!!a.de&&!!a.ate&&a.de>="2000-01-01"&&a.ate<=reIso(-60)&&a.de<=a.ate&&!!a.ini&&a.ini>=reIso(0)}
if(!window.__reIn){window.__reIn=1;var reMap={"re-de":"de","re-ate":"ate","re-ini":"ini","re-macro":"macro"};
["input","change"].forEach(function(t){document.addEventListener(t,function(ev){var id=ev.target&&ev.target.id,k=reMap[id];if(!k)return;ev.stopImmediatePropagation();var q=i.re;if(!q||!q.f)return;q.f[k]=ev.target.value;if(k==="macro"){q.f.emps=[];q.est=null;return E()}q.est=null;q.dirty=1;var b=document.querySelector('[data-re="search"]');if(b)b.disabled=!reOk(q.f)||!!q.estBusy;var r=document.querySelector('[data-re="request"]');if(r)r.disabled=!0},!0)});
document.addEventListener("focusout",function(ev){var id=ev.target&&ev.target.id;if(!reMap[id]||reMap[id]==="macro")return;var q=i.re;if(!q||!q.dirty)return;var n=ev.relatedTarget;if(n&&n.closest&&n.closest("[data-re]"))return;q.dirty=0;E()},!0)}
if(!window.__reDd){window.__reDd=1;document.addEventListener("click",function(ev){var q=i.re;if(q&&q.dd&&!ev.target.closest(".re-dd")){q.dd=!1;E()}})}
window.__reClick=function(x){var e=i.re||(i.re=reEstado()),a=e.f;
if(x.indexOf("tipo:")===0){a.tipo=x.slice(5);e.dd=!1}
else if(x.indexOf("dest:")===0){a.dest=x.slice(5)}
else if(x==="dd"){e.dd=!e.dd}
else if(x==="reload"){e.falha="";e.carr=!1;e.api=null;return reCarrega()}
else if(x.indexOf("emp:")===0){var n=x.slice(4),p=a.emps.indexOf(n);p<0?a.emps.push(n):a.emps.splice(p,1)}
else if(x==="all"){var al=reEmps().map(function(y){return y[0]});a.emps=a.emps.length===al.length?[]:al}
else if(x.indexOf("ex:")===0){var c0=x.slice(3);e.exp[c0]=!e.exp[c0]}
else if(x==="search"){e.dirty=0;if(!reOk(a))return E();reEstima()}
else if(x==="clear"){var ap=e.api,rq=e.reqs;i.re=reEstado();i.re.api=ap;i.re.reqs=rq;return E()}
else if(x==="request"){if(e.busy||!(e.est&&e.est.key===reKey(a)&&!e.est.erro))return;e.busy=!0;e.msg="";E();reApi({acao:"solicitar",tipo:a.tipo,macro:a.macro,emps:a.emps,de:a.de,ate:a.ate,ini:a.ini,dest:a.dest}).then(function(j){e.msg="Solicitação "+j.codigo+" registrada"+(j.truncada?" (parte da base ficou para uma nova solicitação, pelo limite de dias úteis)":"")+".";e.busy=!1;e.est=null;e.carr=!1;e.api=null;reCarrega()}).catch(function(z){e.msg="Não foi possível solicitar: "+String(z&&z.message||"falha");e.busy=!1;E()});return}
else if(x.indexOf("cancel:")===0){e.cancel=x.slice(7);e.erro=!1}
else if(x==="cancel-no"){e.cancel=null;e.erro=!1}
else if(x==="cancel-yes"){var t=document.getElementById("rc-motivo"),m=t?t.value.trim():"";if(!m){e.erro=!0;return E()}
var cod=e.cancel;e.busy=!0;reApi({acao:"cancelar",codigo:cod,motivo:m}).then(function(){e.cancel=null;e.erro=!1;e.busy=!1;e.api=null;e.carr=!1;reCarrega()}).catch(function(z){e.msg="Não foi possível cancelar: "+String(z&&z.message||"falha");e.cancel=null;e.busy=!1;E()});return}
E()};
window.__reCalc=function(a){var e=i.re,st=e&&e.est&&e.est.key===reKey(a)?e.est:null;if(!st)return{per:[],est:0,dias:1,fim:a.ini,cota:reCap(a),pronto:!1,erro:""};return{per:st.per,est:st.total,dias:st.dias,fim:st.fim,cota:st.cota,pronto:!st.erro,erro:st.erro}};
function ua(){var e0=i.re||(i.re=reEstado()),cab='<div class="page wrap">'+G("Reativação de leads","Lançamentos | busca de leads perdidos para reativação, enviados ao gerente ou à roleta diária.",!1);if(!e0.api){if(!e0.carr&&!e0.falha)reCarrega();return cab+(e0.falha?'<p class="warn" style="margin-top:16px">Não foi possível carregar a base: '+f(e0.falha)+'.</p><button class="btn ghost" data-re="reload">Tentar de novo</button>':'<p class="note" style="margin-top:16px">Carregando a base real de leads…</p>')+"</div>"}if(!reMacros().length)return'<div class="page wrap">'+G("Reativação de leads","Lançamentos | busca de leads perdidos para reativação, enviados ao gerente ou à roleta diária.",!1)+'<p class="note" style="margin-top:16px">Sua agência não participa da Reativação de leads.</p></div>';var e=i.re||(i.re=reEstado()),a=e.f,macs=reMacros(),emps=reEmps(),mc=a.macro&&macs.indexOf(a.macro)>-1?a.macro:macs[0];a.macro=mc;if(e.lm&&e.lm!==mc){a.emps=[];e.est=null}e.lm=mc;emps=reEmps();
var c=window.__reCalc(a),cap=c.cota||reCap(a),sel=a.tipo==="macro"||(a.tipo==="emp"&&a.emps.length>0),dias=c.dias||1,bad=a.ini<reIso(0),okd=!!a.de&&!!a.ate&&a.ate<=reIso(-60)&&a.de<=a.ate,pr=sel&&okd,dmsg=a.ate&&a.ate>reIso(-60)?"O campo Perdidos até aceita no máximo 60 dias antes de hoje ("+reBr(reIso(-60))+").":a.de&&a.ate&&a.de>a.ate?"Perdidos desde não pode ser depois de Perdidos até.":"";a.fim=c.fim||reFim(a.ini,dias);
var eqm=(reDados().nomes[mc]||[]),env=Math.min(c.est,cap*dias),pode=reDados().pode&&!reDados().pausado,
seg=function(k,v,t){return'<button class="btn'+(a[k]===v?"":" ghost")+'" data-re="'+k+":"+f(v)+'" aria-pressed="'+(a[k]===v)+'">'+t+"</button>"},
nsel=a.emps.length,
css="<style>.re-g{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(300px,1fr);gap:24px;align-items:start}.re-pn{background:var(--surf);border:1px solid var(--line);border-radius:10px;padding:20px}.re-stk{position:sticky;top:80px}.re-sep{height:1px;background:var(--line);margin:18px 0}.re-l{font-size:13px;color:var(--g500);margin-bottom:6px}.re-dd{position:relative;max-width:420px}.re-ddp{position:absolute;z-index:30;left:0;right:0;top:42px;background:#fff;border:1px solid var(--line);border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:8px}.re-o{display:flex;gap:10px;align-items:center;padding:8px 10px;border-radius:6px;cursor:pointer;font-weight:400}.re-o:hover{background:var(--paper)}.re-ol{max-height:220px;overflow:auto;border-top:1px solid var(--line);margin-top:6px;padding-top:6px}.re-c{display:inline-flex;gap:6px;align-items:center;background:#efefea;border-radius:999px;padding:3px 6px 3px 10px;font-size:13px}.re-c button{border:0;background:none;cursor:pointer;font-size:15px;line-height:1;color:var(--g500)}.re-r{display:flex;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--line)}.re-r:last-child{border:0}.re-cl{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.re-lk{border:0;background:none;padding:0;color:var(--g700);text-decoration:underline;cursor:pointer;font:inherit;font-size:13px}td.re-mt{text-align:left;width:180px;min-width:180px;max-width:180px;white-space:normal;overflow-wrap:anywhere}.re-seg{display:inline-flex}.re-seg .btn{border-radius:0;margin-left:-1px}.re-seg .btn:first-child{border-radius:8px 0 0 8px;margin-left:0}.re-seg .btn:last-child{border-radius:0 8px 8px 0}.re-rg{margin:0;padding-left:18px;font-size:13px;color:var(--g700)}.re-rg li{margin:5px 0}@media(max-width:900px){.re-g{grid-template-columns:1fr}.re-stk{position:static}}</style>",
p=css+'<div class="page wrap">'+G("Reativação de leads","Lançamentos | busca de leads perdidos para reativação, enviados ao gerente ou à roleta diária.",!1);
p+='<div class="re-g"><div><div class="re-pn"><h3 style="margin-bottom:12px">Nova solicitação</h3>';
p+='<div class="re-l">Tipo de busca</div><div class="re-seg">'+seg("tipo","macro","Por macrorregião")+seg("tipo","emp","Por empreendimento")+"</div>";
if(a.tipo==="macro"){p+='<div style="margin-top:14px">'+(macs.length>1?'<div class="form" style="margin:0"><div><label for="re-macro">Macrorregião</label><select id="re-macro">'+Se(macs,mc)+"</select></div></div>":'<div class="re-l">Macrorregião</div><div style="font-weight:600">'+f(mc)+"</div>")+"</div>"}
else if(a.tipo==="emp"){p+='<div style="margin-top:14px"><div class="re-l">Empreendimentos (um ou mais)</div><div class="re-dd"><button class="btn ghost" data-re="dd" aria-haspopup="listbox" aria-expanded="'+(!!e.dd)+'" style="width:100%;display:flex;justify-content:space-between;align-items:center"><span>'+(nsel?nsel+(nsel>1?" empreendimentos selecionados":" empreendimento selecionado"):"Selecione os empreendimentos")+"</span><span>▾</span></button>"+(e.dd?'<div class="re-ddp" role="listbox"><label class="re-o"><input type="checkbox" data-re="all"'+(nsel===emps.length&&nsel>0?" checked":"")+"> <b>Selecionar todos</b></label><div class=\"re-ol\">"+emps.map(function(y){return'<label class="re-o"><input type="checkbox" data-re="emp:'+f(y[0])+'"'+(a.emps.indexOf(y[0])>-1?" checked":"")+"> "+f(y[0])+"</label>"}).join("")+"</div></div>":"")+'</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px">'+a.emps.map(function(n){return'<span class="re-c">'+f(n)+'<button data-re="emp:'+f(n)+'" aria-label="Remover '+f(n)+'">×</button></span>'}).join("")+"</div></div>"}
p+='<div class="re-sep"></div><div class="form" style="margin:0"><div><label for="re-de">Perdidos desde</label><input id="re-de" type="date" value="'+a.de+'" max="'+reIso(-60)+'"></div><div><label for="re-ate">Perdidos até</label><input id="re-ate" type="date" value="'+a.ate+'" max="'+reIso(-60)+'"></div><div><label for="re-ini">Início do envio</label><input id="re-ini" type="date" value="'+a.ini+'"></div></div>';
if(dmsg)p+='<p class="warn" style="margin-top:8px">'+dmsg+"</p>";
if(bad)p+='<p class="warn" style="margin-top:8px">O início do envio não pode ser anterior a hoje.</p>';
p+='<div class="re-sep"></div><div class="re-l">Enviar para</div><div class="re-seg">'+seg("dest","Gerente","Gerente")+seg("dest","Roleta diária","Roleta diária")+"</div>";
p+='<div class="re-sep"></div><div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap"><button class="btn" data-re="search"'+(pr&&!bad&&!e.estBusy?"":" disabled")+' style="min-width:140px">'+(e.estBusy?"Buscando…":"Buscar")+'</button><button class="re-lk" data-re="clear">Limpar filtros</button></div></div>';
var rg=["A consulta mostra só quantidades; nomes e telefones não aparecem.","Você vê a macrorregião e os empreendimentos da sua agência"+(eqm.length?" ("+f(eqm.join(" e "))+", "+f(mc)+")":"")+".","Perdidos até: no máximo 60 dias antes de hoje ("+reBr(reIso(-60))+").","Gerente: até 100 leads por dia.","Roleta diária: até 50 leads por corretor em cada plantão (9h e 14h), conforme os corretores em roleta na hora.","Cada solicitação tem no máximo 10 dias úteis de envio; o que passar disso fica para uma nova solicitação.","Antes de cada envio, o contato é conferido e só segue se ainda estiver inativo."];if(reDados().modo!=="real")rg.push("Modo de teste: os envios são simulados e nenhum lead é criado no Bitrix.");
p+='<div class="re-pn" style="margin-top:16px"><h3 style="margin-bottom:8px">Regras do envio</h3><ul class="re-rg">'+rg.map(function(t){return"<li>"+t+"</li>"}).join("")+"</ul></div>";
p+='</div><div class="re-pn re-stk"><div class="re-l">Resultado da busca</div>';
if(pr&&e.estBusy)p+='<p class="note" style="margin-top:6px">Consultando a base real…</p>';
else if(pr&&c.erro)p+='<p class="warn">Não foi possível buscar: '+f(c.erro)+'</p>';
else if(pr&&c.pronto)p+='<div class="big2 num">'+k(c.est)+'</div><p class="note">contatos na base</p><div style="margin:14px 0 4px">'+c.per.map(function(y){return'<div class="re-r"><span>'+f(y[0])+'</span><b class="num">'+k(y[1])+"</b></div>"}).join("")+'</div>'+(c.est>env?'<p class="note" style="margin:6px 0 4px">Entram '+k(env)+" de "+k(c.est)+" contatos (limite de 10 dias úteis). O restante fica para uma nova solicitação.</p>":"");
else p+='<p class="note" style="margin-top:6px">Escolha o tipo de busca, o período dos perdidos e clique em Buscar.</p>';
p+='<button class="btn" data-re="request" style="width:100%;margin-top:14px"'+(pr&&!bad&&c.pronto&&c.est>0&&pode&&!e.busy&&!e.estBusy?"":" disabled")+'>'+(e.busy?"Enviando…":"Solicitar o envio")+'</button>'+(e.msg?'<p class="note" style="margin-top:8px">'+f(e.msg)+"</p>":"")+(reDados().pausado?'<p class="warn" style="margin-top:8px">Reativação pausada pela administração.</p>':"")+(reDados().pode?"":'<p class="note" style="margin-top:8px">Seu perfil só consulta; solicitar e cancelar exigem permissão.</p>')+'</div></div>';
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
