import "server-only";

/**
 * Paginação da lista de usuários (25 por página) sobre a tela do esboço já ajustada por aplicarAdmin.
 * Cada ponto de troca precisa ocorrer exatamente uma vez, senão falha fechado.
 */
const TROCAS: [string, string][] = [
  ["[data-asave],[data-areset],[data-agen],[data-asenha],", "[data-asave],[data-areset],[data-agen],[data-asenha],[data-upg],"],
  ["if(t.areset!==void 0)return i.adm.f.ov={},E();", 'if(t.upg!==void 0){i.adm.pg=(i.adm.pg||1)+(t.upg==="p"?-1:1);E();return}if(t.areset!==void 0)return i.adm.f.ov={},E();'],
  [
    "t.forEach(function(o){var d=Xe(o),l=he.filter",
    "(function(){var PP=25,tot=Math.max(1,Math.ceil(t.length/PP)),pg=Math.min(Math.max(1,i.adm.pg||1),tot);i.adm.pg=pg;return t.slice((pg-1)*PP,pg*PP)})().forEach(function(o){var d=Xe(o),l=he.filter",
  ],
  [
    '</tbody></table></div><p class="note" style="margin-top:10px">Clique em qualquer ponto da linha para editar',
    "</tbody></table></div>'+(t.length>25?(function(){var PP=25,tot=Math.ceil(t.length/PP),pg=i.adm.pg||1,a=(pg-1)*PP+1,b=Math.min(t.length,pg*PP);return '<nav class=\"pgr\" aria-label=\"Paginação\" style=\"display:flex;justify-content:space-between;align-items:center;gap:12px;margin-top:10px\"><span class=\"note\">Mostrando '+a+'–'+b+' de '+t.length+'</span><span style=\"display:flex;gap:8px;align-items:center\"><button class=\"btn ghost\" data-upg=\"p\"'+(pg<=1?' disabled':'')+'>← Anterior</button><span class=\"note\">Página '+pg+' de '+tot+'</span><button class=\"btn ghost\" data-upg=\"n\"'+(pg>=tot?' disabled':'')+'>Próxima →</button></span></nav>'})():'')+'<p class=\"note\" style=\"margin-top:10px\">Clique em qualquer ponto da linha para editar",
  ],
  ["i.adm.q=a.value,E()", "i.adm.q=a.value,i.adm.pg=1,E()"],
  ['if(t.a==="uclear")return i.adm.q="",', 'if(t.a==="uclear")return i.adm.pg=1,i.adm.q="",'],
  // Taxa de conversão por corretor: o cálculo por corretor nunca preenchia "conv" (ficava 0,0% mesmo com vendas). Passa a ser vendas ÷ leads recebidos de todos os tipos no período, igual ao total das equipes.
  [
    "o.prop+=q_sum(q_PRP,c.i,k,r,1)});return o};",
    "o.prop+=q_sum(q_PRP,c.i,k,r,1)});o.conv=o.tot?o.vendas/o.tot:0;return o};",
  ],
  // Telas de Administração usam dados reais: sem a etiqueta "Dados de exemplo" no cabeçalho de Usuários e permissões.
  [
    'G("Usuários e permissões","Quem acessa o painel e o que cada pessoa vê e faz",!0)',
    'G("Usuários e permissões","Quem acessa o painel e o que cada pessoa vê e faz",!1)',
  ],
  // Log de acessos dentro da tela do painel (mantém o menu lateral): mostra /log-embed num quadro, em vez de abrir outra página.
  [
    'location.href="/admin/log";return""',
    `return'<div class="page wrap">'+G("Log de acessos","Entradas no painel e telas visualizadas, por usuário. Horário de Brasília.",!1)+'<iframe src="/log-embed" title="Log de acessos" scrolling="no" style="display:block;width:100%;height:700px;border:0" onload="var f=this,m=f.contentDocument.querySelector(&quot;main&quot;),s=function(){f.style.height=(m.getBoundingClientRect().height+16)+&quot;px&quot;};s();new f.contentWindow.ResizeObserver(s).observe(m)"></iframe></div>'`,
  ],
];

export function aplicarPaginacaoUsuarios(html: string): string {
  let s = html;
  for (const [de, para] of TROCAS) {
    if (s.split(de).length - 1 !== 1) throw new Error("ponto de troca da paginação não encontrado: " + de.slice(0, 40));
    s = s.split(de).join(para);
  }
  return s;
}
