import "server-only";

/**
 * Desempenho da Equipe (diretoria): só equipes ativas. As equipes extintas (ids "ANT-") aparecem, com o nome
 * que tinham, nas tabelas do BI (junto dos totais); no Desempenho ficam de fora.
 * Mesma regra das demais telas: se um ponto de troca não for encontrado exatamente uma vez, falha fechado.
 *
 * Corretor que saiu ou mudou de equipe (marca `ina`, vinda do servidor): no Desempenho aparece nos períodos em que teve
 * venda ou negócio (estava ativo na época); nas demais listas de corretor some. No BI (rotas "bi-...") aparece se teve venda.
 * Equipes extintas (ANT-) seguem a mesma regra no Desempenho: só entram se tiverem corretores com atividade no período.
 */
const TROCAS: [string, string][] = [
  [
    'var cs=me().filter(function(c){return!c.g}),so=i.sort||(i.sort={c:"nome",d:1});',
    'var bi_=/^bi-/.test(String(i.route||"")),cs=me().filter(function(c){return!c.g}),so=i.sort||(i.sort={c:"nome",d:1});',
  ],
  [
    "var eq=te().map(function(t){var cors=cs.filter(function(c){return c.team===t.id}).map(function(c){return{c:c,m:Y(c,i.per)}});",
    'var eq=te().filter(function(t){return bi_||t.id.indexOf("ANT-")!==0||cs.some(function(c){return c.team===t.id})}).map(function(t){var cors=cs.filter(function(c){return c.team===t.id}).map(function(c){return{c:c,m:Y(c,i.per)}});',
  ],
  [
    'var D=window.__DADOS||{hoje:"2026-01-01",vendas:[],metas:[],teams:[],cors:[]};',
    'var D=window.__DADOS||{hoje:"2026-01-01",vendas:[],metas:[],teams:[],cors:[]};' +
      // Quem saiu ou mudou de equipe (ina): BI mostra se teve venda; Desempenho mostra só nos períodos em que teve venda ou negócio.
      'window.__ativoNoPeriodo=function(ix){var Q=window.__atq;if(!Q||!Q.faixa)return 0;var r=Q.faixa(i.per),k=r[0]+"|"+r[1],C=window.__apc;' +
      'if(!C||C.k!==k){var s={};D.vendas.forEach(function(v){if(v[0]>=r[0]&&v[0]<=r[1])s[v[1]]=1});' +
      '[D.neg,D.fch,D.avend,D.prop].forEach(function(a){(a||[]).forEach(function(x){String(x[2]).split(";").forEach(function(p){var d=p.split(",")[0];if(d&&d>=r[0]&&d<=r[1])s[x[0]]=1})})});C=window.__apc={k:k,s:s}}return C.s[ix]?1:0};' +
      'window.__comVenda=function(ix){var V=window.__cvs;if(!V){V=window.__cvs={};D.vendas.forEach(function(v){V[v[1]]=1})}return V[ix]?1:0};' +
      'D.cors.forEach(function(c){if(c.ina){delete c.ina;Object.defineProperty(c,"g",{configurable:!0,enumerable:!0,get:function(){var r0=String(i.route||"");if(/^bi-/.test(r0))return window.__comVenda(c.i)?0:1;if(r0==="equipe-desempenho")return window.__ativoNoPeriodo(c.i)?0:1;return 1}})}});',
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
