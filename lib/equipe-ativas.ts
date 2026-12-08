import "server-only";

/**
 * Desempenho da Equipe (diretoria): só equipes ativas. As equipes extintas (ids "ANT-") aparecem, com o nome
 * que tinham, nas tabelas do BI (junto dos totais); no Desempenho ficam de fora.
 * Mesma regra das demais telas: se um ponto de troca não for encontrado exatamente uma vez, falha fechado.
 *
 * Corretor que saiu ou mudou de equipe (marca `ina`, vinda do servidor): no Desempenho aparece nos períodos em que teve
 * venda ou negócio (estava ativo na época); nas demais listas de corretor some. No BI (rotas "bi-...") aparece se teve venda.
 * Equipes extintas (ANT-) nunca aparecem no Desempenho; ex-corretores só aparecem nas equipes que existem hoje.
 * Cadastro repetido (mesmo corretor, mesma equipe, outra vertical por venda de SPE/Lançamentos; ou entrada em equipe extinta) some do
 * Desempenho: as vendas dele já entram no cadastro ativo (window.__vcor).
 *
 * Acumulado do ano e "Imóveis em pauta (agora)": não dependem do período. Usam um conjunto fixo de corretores (quem tem venda no
 * ano atual, além dos ativos), calculado por window.__acumM; assim os cartões e as colunas de acumulado não mudam ao filtrar.
 *
 * Nomenclatura no Desempenho do corretor: "VGC Brognoli", "Valor da Venda", "Comissão da Venda" e "Comissão do Agenciamento".
 * O quadro "Comissões de agenciamento" segue as mesmas colunas do "Detalhe das vendas", trocando só a comissão de referência.
 */
const TROCAS: [string, string, number?][] = [
  [
    'var cs=me().filter(function(c){return!c.g}),so=i.sort||(i.sort={c:"nome",d:1});',
    'var bi_=/^bi-/.test(String(i.route||"")),cs=me().filter(function(c){return!c.g}),so=i.sort||(i.sort={c:"nome",d:1});',
  ],
  [
    "var eq=te().map(function(t){var cors=cs.filter(function(c){return c.team===t.id}).map(function(c){return{c:c,m:Y(c,i.per)}});",
    'var eq=te().filter(function(t){return bi_||t.id.indexOf("ANT-")!==0}).map(function(t){var cors=cs.filter(function(c){return c.team===t.id}).map(function(c){return{c:c,m:Y(c,i.per)}});',
  ],
  // Acumulado (ano atual e em pauta agora) com conjunto fixo de corretores: não muda com o período.
  [
    "return{t:t,cors:cors,m:F(cors.map(function(x){return x.c}),i.per)}});",
    "return{t:t,cors:cors,m:window.__acumM(F(cors.map(function(x){return x.c}),i.per),t.id)}});",
  ],
  [
    "var d=F(cs,i.per),l=F(cs,i.per,1);",
    "var d=window.__acumM(F(cs,i.per)),l=F(cs,i.per,1);",
  ],
  [
    'var D=window.__DADOS||{hoje:"2026-01-01",vendas:[],metas:[],teams:[],cors:[]};',
    'var D=window.__DADOS||{hoje:"2026-01-01",vendas:[],metas:[],teams:[],cors:[]};' +
      // Quem saiu ou mudou de equipe (ina): BI mostra se teve venda; Desempenho mostra só nos períodos em que teve venda, lead recebido, proposta ou agenciamento vendido (encerrar ou perder negócio antigo não conta).
      'window.__ativoNoPeriodo=function(ix){var Q=window.__atq;if(!Q||!Q.faixa)return 0;var r=Q.faixa(i.per),k=r[0]+"|"+r[1],C=window.__apc;' +
      'if(!C||C.k!==k){var s={};D.vendas.forEach(function(v){if(v[0]>=r[0]&&v[0]<=r[1])s[v[1]]=1});' +
      '[D.neg,D.avend,D.prop].forEach(function(a){(a||[]).forEach(function(x){String(x[2]).split(";").forEach(function(p){var d=p.split(",")[0];if(d&&d>=r[0]&&d<=r[1])s[x[0]]=1})})});C=window.__apc={k:k,s:s}}return C.s[ix]?1:0};' +
      'window.__comVenda=function(ix){var V=window.__cvs;if(!V){V=window.__cvs={};D.vendas.forEach(function(v){V[v[1]]=1})}return V[ix]?1:0};' +
      // Conjunto fixo do acumulado: corretor que saiu entra se teve venda no ano atual (independe do período escolhido).
      'window.__comVendaAno=function(ix){var V=window.__cva;if(!V){V=window.__cva={};var an=String(new Date().getFullYear());D.vendas.forEach(function(v){if(String(v[0]).slice(0,4)===an)V[v[1]]=1})}return V[ix]?1:0};' +
      'window.__acumM=function(m,tid){window.__acumOn=1;var cs;try{cs=me().filter(function(c){return!c.g&&(tid===undefined||c.team===tid)})}finally{window.__acumOn=0}var a=F(cs,i.per);["tpa","tvd","tfa","tcf"].forEach(function(k){if(a[k]!==undefined)m[k]=a[k]});return m};' +
      // Venda fechada em equipe extinta por corretor que hoje está em equipe ativa: conta para o corretor (com marca "ant"), mas não para o acumulado da equipe.
      // Se o cadastro repetido é da mesma equipe (outra vertical), a venda entra no corretor sem a marca e sem sair do total da equipe.
      'var antDe=null;window.__vcor=function(c){if(!antDe){antDe={};if(D.mapAnt)for(var a0 in D.mapAnt){var b0=D.mapAnt[a0];(antDe[b0]=antDe[b0]||[]).push(+a0)}}var o=(porCor[c.i]||[]).slice();(antDe[c.i]||[]).forEach(function(a){(porCor[a]||[]).forEach(function(v){var w=v.slice();if(D.cors[a].team!==c.team)w.ant=D.cors[a].team;o.push(w)})});return o};' +
      // Comissões por venda (D.cm: negócio → [comissão do corretor, comissão do agenciador, índice do agenciador]).
      'window.__cmDe=function(id){var c=window.__DADOS&&window.__DADOS.cm;return c?c[id]:null};' +
      'window.__agCom=function(ix){var G=window.__agc;if(!G){G=window.__agc={};var c=window.__DADOS&&window.__DADOS.cm;if(c)D.vendas.forEach(function(v){var q=c[v[8]];if(q&&q[2]>-1&&q[1])(G[q[2]]=G[q[2]]||[]).push([v[0],q[1],v])})}return G[ix]||[]};' +
      'window.__semAnt=function(o){if(!o.vant&&!o.tvant)return o;var r={};for(var k in o)r[k]=o[k];r.vendas-=o.vant||0;r.fat-=o.fant||0;r.vgv-=o.gant||0;r.tvd-=o.tvant||0;r.tfa-=o.tfant||0;return r};' +
      // "Agenciador Brognoli" (usuário 16756) é o agenciador padrão das automações do Bitrix, não uma pessoa: fica fora de qualquer lista de corretor.
      'D.cors.forEach(function(c){if(String(c.nome).trim()==="Agenciador Brognoli")c.g=1});' +
      'D.cors.forEach(function(c){if(c.ina){delete c.ina;Object.defineProperty(c,"g",{configurable:!0,enumerable:!0,get:function(){var r0=String(i.route||"");if(/^bi-/.test(r0))return window.__comVenda(c.i)?0:1;if(r0==="equipe-desempenho"){var mm=D.mapAnt&&D.mapAnt[c.i];if(mm!==undefined&&D.cors[mm]&&(D.cors[mm].team===c.team||String(c.team).indexOf("ANT-")===0))return 1;if(window.__acumOn)return window.__comVendaAno(c.i)?0:1;return window.__ativoNoPeriodo(c.i)?0:1}return 1}})}});',
  ],
  // --- coagenciamento e venda de equipe anterior no corretor ---
  [
    "o={lc:0,lp:0,ll:0,tot:0,vendas:0,prop:0,ar:0,av:0,perd:0,fat:0,vgv:0,conv:0};\n  (porCor[c.i]||[]).forEach(function(v){if(v[0]>=r[0]&&v[0]<=r[1]){o.vendas++;o.fat+=v[7];o.vgv+=v[6]}});",
    "o={lc:0,lp:0,ll:0,tot:0,vendas:0,prop:0,ar:0,co:0,av:0,perd:0,fat:0,vgv:0,conv:0,vant:0,fant:0,gant:0,cv:0,ca:0,cf:0};\n  window.__vcor(c).forEach(function(v){if(v[0]>=r[0]&&v[0]<=r[1]){o.vendas++;o.fat+=v[7];o.vgv+=v[6];var q=window.__cmDe(v[8]);if(q)o.cv+=q[0];if(v.ant){o.vant++;o.fant+=v[7];o.gant+=v[6]}}});window.__agCom(c.i).forEach(function(a){if(a[0]>=r[0]&&a[0]<=r[1])o.ca+=a[1]});o.cf=o.cv+o.ca;",
  ],
  [
    "(D.libs||[]).forEach(function(l){if(l[5]===c.i&&l[0]>=r[0]&&l[0]<=r[1])o.ar++});",
    "(D.libs||[]).forEach(function(l){if(l[0]>=r[0]&&l[0]<=r[1]){if(l[5]===c.i)o.ar++;else if(l[6]&&l[6].indexOf(c.i)>-1)o.co++}});",
  ],
  [
    'v=porCor[c.i]||[];o.tpa=w?+w[1]||0:0;o.tvd=0;o.tfa=0;var an=String(new Date().getFullYear());v.forEach(function(x){if(String(x[0]).slice(0,4)===an){o.tvd++;o.tfa+=x[7]}});return o}',
    'v=window.__vcor(c);o.tpa=w?+w[1]||0:0;o.tvd=0;o.tfa=0;o.tvant=0;o.tfant=0;var an=String(new Date().getFullYear());o.tcf=0;v.forEach(function(x){if(String(x[0]).slice(0,4)===an){o.tvd++;o.tfa+=x[7];var q=window.__cmDe(x[8]);if(q)o.tcf+=q[0];if(x.ant){o.tvant++;o.tfant+=x[7]}}});window.__agCom(c.i).forEach(function(a){if(String(a[0]).slice(0,4)===an)o.tcf+=a[1]});return o}',
  ],
  [
    "var s={lc:0,lp:0,ll:0,tot:0,vendas:0,prop:0,ar:0,av:0,perd:0,fat:0,vgv:0,tpa:0,tvd:0,tfa:0};return e.forEach(function(n){var o=Y(n,a,t)",
    "var s={lc:0,lp:0,ll:0,tot:0,vendas:0,prop:0,ar:0,co:0,av:0,perd:0,fat:0,vgv:0,tpa:0,tvd:0,tfa:0,cv:0,ca:0,cf:0};return e.forEach(function(n){var o=window.__semAnt(Y(n,a,t))",
  ],
  [
    '["ar","Agenciamentos realizados"],["av","Agenciamentos vendidos"],["tpa"',
    '["ar","Agenciamentos realizados"],["co","Coagenciamento"],["av","Agenciamentos vendidos"],["tpa"',
  ],
  [
    'return t==="tpa"?s?a.tpa:k(a.tpa):',
    'return t==="co"?n?s?a.co:k(a.co):d:t==="tpa"?s?a.tpa:k(a.tpa):',
  ],
  [
    'return id==="ar"||id==="av"||id==="tpa"?"Agenciamentos"',
    'return id==="ar"||id==="co"||id==="av"||id==="tpa"?"Agenciamentos"',
  ],
  // --- faturamento individual do corretor: comissão de venda + comissão de agenciamento; a equipe segue com o valor geral das vendas ---
  [
    '["vendas","Vendas"],["fat","Faturamento"],["conv","Taxa de conversão"]',
    '["vendas","Vendas"],["fat","VGC Brognoli"],["cv","Comissão da Venda"],["ca","Comissão do Agenciamento"],["cf","Comissão total"],["conv","Taxa de conversão"]',
  ],
  [
    'return t==="co"?n?s?a.co:k(a.co):d:',
    'return t==="cv"||t==="ca"||t==="cf"?e.team?s?a[t]:P(a[t]||0):d:t==="co"?n?s?a.co:k(a.co):d:',
  ],
  [
    'return id==="ar"||id==="co"||',
    'return id==="cv"||id==="ca"||id==="cf"?"Comissão do corretor":id==="ar"||id==="co"||',
  ],
  [
    'b==="fat"||b==="tfa"?P(d[b])',
    'b==="fat"||b==="tfa"||b==="cv"||b==="ca"||b==="cf"?P(d[b]||0)',
    2,
  ],
  // --- Desempenho do corretor: cartões, detalhe de vendas e comissões de agenciamento (comissão individual) ---
  [
    `function perStrip(d,l,t6){`,
    `function perStrip(d,l,t6,cor){`,
  ],
  [
    `<div><div class="k">Faturamento</div><div class="v num">'+P(d.fat)+'</div><div class="d">'+T(d.fat,l.fat)+'</div></div><div><div class="k">Taxa de conversão</div>`,
    `<div><div class="k">'+(typeof cor!=="undefined"&&cor?"VGC Brognoli":"Faturamento")+'</div><div class="v num">'+P(d.fat)+'</div><div class="d">'+T(d.fat,l.fat)+'</div></div>'+(typeof cor!=="undefined"&&cor&&d.cf!==undefined?'<div><div class="k">Comissão total (venda + agenciamento)</div><div class="v num">'+P(d.cf)+'</div><div class="d"><span class="flat">Comissão da Venda '+P(d.cv)+' · Comissão do Agenciamento '+P(d.ca)+'</span></div></div>':"")+'<div><div class="k">Taxa de conversão</div>`,
    2,
  ],
  [
    `+SH("Resultado no período",W[i.per].nome)+perStrip(a,p,ter);`,
    `+SH("Resultado no período",W[i.per].nome)+perStrip(a,p,ter,1);`,
  ],
  [
    `<div><div class="k">Faturamento (ano atual)</div><div class="v num">'+P(d.tfa)+'</div>'+fx+'Acumulado em '+new Date().getFullYear()+'</span></div></div></div>'}`,
    `<div><div class="k">'+(d.tcf!==undefined?"VGC Brognoli (ano atual)":"Faturamento (ano atual)")+'</div><div class="v num">'+P(d.tfa)+'</div>'+fx+'Acumulado em '+new Date().getFullYear()+'</span></div></div>'+(d.tcf!==undefined?'<div><div class="k">Comissão total (ano atual)</div><div class="v num">'+P(d.tcf)+'</div>'+fx+'Comissão da Venda + Comissão do Agenciamento</span></div></div>':"")+'</div>'}`,
  ],
  // Ordenação por coluna na lista inteira (não só na página): detalhe das vendas do corretor.
  [
    `,PG=50,vk=e.id+"|"+i.per+"|"+vs.length;`,
    `;function tt(n){return function(y){return String(y[n]||"").trim()}}vs=window.__ts.sort(vs,"cv",[function(y){return y[0]},function(y){return+y[14]||0},tt(9),tt(11),tt(10),tt(12),function(y){return y[6]},function(y){return y[7]},function(y){var c=window.__cmDe(y[8]);return c?c[0]:null}],0,-1);var PG=50,vk=e.id+"|"+i.per+"|"+vs.length+"|"+window.__ts.sig("cv");`,
  ],
  // Quadro de agenciamento: mesmas colunas do detalhe das vendas; só a comissão de referência muda (agenciamento).
  [
    `  h+='<section class="vpanel"><div class="vh"><h2>Detalhe das vendas</h2>`,
    `  var agl=window.__agCom?window.__agCom(e.i).filter(function(y){return y[0]>=r[0]&&y[0]<=r[1]}).sort(function(y,z){return y[0]<z[0]?1:y[0]>z[0]?-1:0}):[];
  function ta(n){return function(y){return String(y[2][n]||"").trim()}}
  agl=window.__ts.sort(agl,"ag",[function(y){return y[0]},function(y){return+y[2][8]||0},ta(9),ta(11),ta(10),ta(12),function(y){return y[2][6]},function(y){return y[2][7]},function(y){return y[1]}],0,-1);
  if(agl.length){var agt=0,agv=0,agf=0;agl.forEach(function(y){agt+=y[1];agv+=y[2][6];agf+=y[2][7]});
    var agx=function(t){return t&&String(t).trim()?f(t):'<span class="vz">—</span>'};
    h+='<section class="vpanel"><div class="vh"><h2>Comissões de agenciamento</h2><p class="note">'+k(agl.length)+(agl.length===1?" venda":" vendas")+' de imóveis que ele agenciou, no período. A venda pode ter sido feita por outro corretor.</p></div><div class="tw"><table class="vt" data-tsk="ag"><thead><tr><th>Data</th><th>Card</th><th>Código</th><th>Proprietário</th><th>Comprador</th><th>Bairro</th><th class="r">Valor da Venda</th><th class="r">VGC Brognoli</th><th class="r">Comissão do Agenciamento</th></tr></thead><tbody>'+agl.slice(0,50).map(function(y){var v=y[2];return'<tr><td class="num">'+negData(String(y[0]))+'</td><td class="num">'+(v[8]?'<a class="nl" href="https://brognolivendas.bitrix24.com.br/crm/deal/details/'+encodeURIComponent(v[8])+'/" target="_blank" rel="noopener noreferrer">'+f(v[8])+"</a>":'<span class="vz">—</span>')+'</td><td class="num">'+(v[9]?f(v[9]):'<span class="vz">—</span>')+'</td><td>'+agx(v[11])+'</td><td>'+agx(v[10])+'</td><td>'+agx(v[12])+'</td><td class="num r">'+mfm(v[6])+'</td><td class="num r">'+mfm(v[7])+'</td><td class="num r">'+mfm(y[1])+"</td></tr>"}).join("")+'</tbody><tfoot><tr><td colspan="6">Total do período ('+k(agl.length)+')</td><td class="num r">'+mfm(agv)+'</td><td class="num r">'+mfm(agf)+'</td><td class="num r">'+mfm(agt)+"</td></tr></tfoot></table></div></section>"}
  h+='<section class="vpanel"><div class="vh"><h2>Detalhe das vendas</h2>`,
  ],
  [
    `<th>Card</th><th>Código</th><th>Proprietário</th><th>Comprador</th><th>Bairro</th><th class="r">Valor da venda (VGV)</th><th class="r">VGC</th></tr></thead>`,
    `<th>Card</th><th>Código</th><th>Proprietário</th><th>Comprador</th><th>Bairro</th><th class="r">Valor da Venda</th><th class="r">VGC Brognoli</th><th class="r">Comissão da Venda</th></tr></thead>`,
  ],
  [
    `<td class="num r">'+mfm(y[6])+'</td><td class="num r">'+mfm(y[7])+"</td></tr>"});`,
    `<td class="num r">'+mfm(y[6])+'</td><td class="num r">'+mfm(y[7])+'</td><td class="num r">'+(window.__cmDe(y[8])?mfm(window.__cmDe(y[8])[0]):'<span class="vz">—</span>')+"</td></tr>"});`,
  ],
  [
    `var ini=i.cvp*PG,vgv=0,fat=0;vs.forEach(function(y){vgv+=y[6];fat+=y[7]});`,
    `var ini=i.cvp*PG,vgv=0,fat=0,cmv=0;vs.forEach(function(y){vgv+=y[6];fat+=y[7];if(window.__cmDe(y[8]))cmv+=window.__cmDe(y[8])[0]});`,
  ],
  [
    `<td class="num r">'+mfm(vgv)+'</td><td class="num r">'+mfm(fat)+"</td></tr></tfoot></table></div>";`,
    `<td class="num r">'+mfm(vgv)+'</td><td class="num r">'+mfm(fat)+'</td><td class="num r">'+mfm(cmv)+"</td></tr></tfoot></table></div>";`,
  ],
  [
    "por=(Q.por&&Q.por[e.i])||[],an=",
    "por=window.__vcor(e),an=",
  ],
  [
    `h+='<tr><td class="num">'+negData(String(y[0]))+'</td>`,
    `h+='<tr><td class="num">'+negData(String(y[0]))+(y.ant?'<div class="k vs"><span class="tag" style="background:#FFF3CC;color:#6B5200">Venda fechada na equipe anterior</span><br>'+f(ee(y.ant))+"</div>":"")+'</td>`,
  ],
];

export function aplicarEquipeAtivas(html: string): string {
  let s = html;
  for (const [de, para, vezes] of TROCAS) {
    if (s.split(de).length !== (vezes ?? 1) + 1) throw new Error("ponto de troca das equipes ativas não encontrado: " + de.slice(0, 60) + " (" + (s.split(de).length - 1) + ")");
    s = s.split(de).join(para);
  }
  return s;
}
