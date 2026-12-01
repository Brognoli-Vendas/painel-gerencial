import "server-only";

/**
 * Desempenho da Equipe (diretoria): só equipes ativas. As equipes extintas (ids "ANT-") aparecem, com o nome
 * que tinham, nas tabelas do BI (junto dos totais); no Desempenho ficam de fora.
 * Mesma regra das demais telas: se um ponto de troca não for encontrado exatamente uma vez, falha fechado.
 *
 * Corretor que saiu ou mudou de equipe (marca `ina`, vinda do servidor): no Desempenho aparece nos períodos em que teve
 * venda ou negócio (estava ativo na época); nas demais listas de corretor some. No BI (rotas "bi-...") aparece se teve venda.
 * Equipes extintas (ANT-) nunca aparecem no Desempenho; ex-corretores só aparecem nas equipes que existem hoje.
 */
const TROCAS: [string, string][] = [
  [
    'var cs=me().filter(function(c){return!c.g}),so=i.sort||(i.sort={c:"nome",d:1});',
    'var bi_=/^bi-/.test(String(i.route||"")),cs=me().filter(function(c){return!c.g}),so=i.sort||(i.sort={c:"nome",d:1});',
  ],
  [
    "var eq=te().map(function(t){var cors=cs.filter(function(c){return c.team===t.id}).map(function(c){return{c:c,m:Y(c,i.per)}});",
    'var eq=te().filter(function(t){return bi_||t.id.indexOf("ANT-")!==0}).map(function(t){var cors=cs.filter(function(c){return c.team===t.id}).map(function(c){return{c:c,m:Y(c,i.per)}});',
  ],
  [
    'var D=window.__DADOS||{hoje:"2026-01-01",vendas:[],metas:[],teams:[],cors:[]};',
    'var D=window.__DADOS||{hoje:"2026-01-01",vendas:[],metas:[],teams:[],cors:[]};' +
      // Quem saiu ou mudou de equipe (ina): BI mostra se teve venda; Desempenho mostra só nos períodos em que teve venda ou negócio.
      'window.__ativoNoPeriodo=function(ix){var Q=window.__atq;if(!Q||!Q.faixa)return 0;var r=Q.faixa(i.per),k=r[0]+"|"+r[1],C=window.__apc;' +
      'if(!C||C.k!==k){var s={};D.vendas.forEach(function(v){if(v[0]>=r[0]&&v[0]<=r[1])s[v[1]]=1});' +
      '[D.neg,D.fch,D.avend,D.prop].forEach(function(a){(a||[]).forEach(function(x){String(x[2]).split(";").forEach(function(p){var d=p.split(",")[0];if(d&&d>=r[0]&&d<=r[1])s[x[0]]=1})})});C=window.__apc={k:k,s:s}}return C.s[ix]?1:0};' +
      'window.__comVenda=function(ix){var V=window.__cvs;if(!V){V=window.__cvs={};D.vendas.forEach(function(v){V[v[1]]=1})}return V[ix]?1:0};' +
      // Venda fechada em equipe extinta por corretor que hoje está em equipe ativa: conta para o corretor (com marca "ant"), mas não para o acumulado da equipe.
      'var antDe=null;window.__vcor=function(c){if(!antDe){antDe={};if(D.mapAnt)for(var a0 in D.mapAnt){var b0=D.mapAnt[a0];(antDe[b0]=antDe[b0]||[]).push(+a0)}}var o=(porCor[c.i]||[]).slice();(antDe[c.i]||[]).forEach(function(a){(porCor[a]||[]).forEach(function(v){var w=v.slice();w.ant=D.cors[a].team;o.push(w)})});return o};' +
      'window.__semAnt=function(o){if(!o.vant&&!o.tvant)return o;var r={};for(var k in o)r[k]=o[k];r.vendas-=o.vant||0;r.fat-=o.fant||0;r.vgv-=o.gant||0;r.tvd-=o.tvant||0;r.tfa-=o.tfant||0;return r};' +
      'D.cors.forEach(function(c){if(c.ina){delete c.ina;Object.defineProperty(c,"g",{configurable:!0,enumerable:!0,get:function(){var r0=String(i.route||"");if(/^bi-/.test(r0))return window.__comVenda(c.i)?0:1;if(r0==="equipe-desempenho")return window.__ativoNoPeriodo(c.i)?0:1;return 1}})}});',
  ],
  // --- coagenciamento e venda de equipe anterior no corretor ---
  [
    "o={lc:0,lp:0,ll:0,tot:0,vendas:0,prop:0,ar:0,av:0,perd:0,fat:0,vgv:0,conv:0};\n  (porCor[c.i]||[]).forEach(function(v){if(v[0]>=r[0]&&v[0]<=r[1]){o.vendas++;o.fat+=v[7];o.vgv+=v[6]}});",
    "o={lc:0,lp:0,ll:0,tot:0,vendas:0,prop:0,ar:0,co:0,av:0,perd:0,fat:0,vgv:0,conv:0,vant:0,fant:0,gant:0};\n  window.__vcor(c).forEach(function(v){if(v[0]>=r[0]&&v[0]<=r[1]){o.vendas++;o.fat+=v[7];o.vgv+=v[6];if(v.ant){o.vant++;o.fant+=v[7];o.gant+=v[6]}}});",
  ],
  [
    "(D.libs||[]).forEach(function(l){if(l[5]===c.i&&l[0]>=r[0]&&l[0]<=r[1])o.ar++});",
    "(D.libs||[]).forEach(function(l){if(l[0]>=r[0]&&l[0]<=r[1]){if(l[5]===c.i)o.ar++;else if(l[6]&&l[6].indexOf(c.i)>-1){o.ar++;o.co++}}});",
  ],
  [
    'v=porCor[c.i]||[];o.tpa=w?+w[1]||0:0;o.tvd=0;o.tfa=0;var an=String(new Date().getFullYear());v.forEach(function(x){if(String(x[0]).slice(0,4)===an){o.tvd++;o.tfa+=x[7]}});return o}',
    'v=window.__vcor(c);o.tpa=w?+w[1]||0:0;o.tvd=0;o.tfa=0;o.tvant=0;o.tfant=0;var an=String(new Date().getFullYear());v.forEach(function(x){if(String(x[0]).slice(0,4)===an){o.tvd++;o.tfa+=x[7];if(x.ant){o.tvant++;o.tfant+=x[7]}}});return o}',
  ],
  [
    "var s={lc:0,lp:0,ll:0,tot:0,vendas:0,prop:0,ar:0,av:0,perd:0,fat:0,vgv:0,tpa:0,tvd:0,tfa:0};return e.forEach(function(n){var o=Y(n,a,t)",
    "var s={lc:0,lp:0,ll:0,tot:0,vendas:0,prop:0,ar:0,co:0,av:0,perd:0,fat:0,vgv:0,tpa:0,tvd:0,tfa:0};return e.forEach(function(n){var o=window.__semAnt(Y(n,a,t))",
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
  for (const [de, para] of TROCAS) {
    if (s.split(de).length !== 2) throw new Error("ponto de troca das equipes ativas não encontrado");
    s = s.split(de).join(para);
  }
  return s;
}
