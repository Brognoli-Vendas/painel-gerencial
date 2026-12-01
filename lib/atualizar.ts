import "server-only";

/**
 * Botão "Atualizar dados" e data da última atualização: retirados do topo por ora (a rota /api/atualizar continua no código,
 * sem uso). O ponto de troca é mantido para reativar depois.
 * Mesma regra das demais telas: se um ponto de troca não for encontrado exatamente uma vez, falha fechado.
 */
const CABECA = '<head><meta charset="utf-8">';
const SAIR = "</span><button data-a=\"out\">Sair</button></div></div></header>',n=";

function script(em: number): string {
  return (
    "<style>.atz{display:inline-flex;align-items:center;gap:10px}.atz small{color:#a9a9a4;font-size:12px;white-space:nowrap}" +
    "@media(min-width:901px){.atz{order:5;flex-basis:100%;justify-content:flex-end;margin-top:-4px}}@media(max-width:900px){.atz{order:9;width:100%}}</style>" +
    "<script>window.__atzT=" + (Number.isFinite(em) ? Math.trunc(em) : 0) + ";" +
    'if(location.search.indexOf("atz=")>-1)try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}' +
    'window.__atzHtml=function(){return""};' +
    '</script>'
  );
}

export function aplicarAtualizar(html: string, em: number): string {
  if (html.split(CABECA).length !== 2 || html.split(SAIR).length !== 2) throw new Error("ponto de troca do botão Atualizar dados não encontrado");
  return html
    .replace(CABECA, () => CABECA + script(em))
    .replace(SAIR, () => "</span>'+window.__atzHtml()+'<button data-a=\"out\">Sair</button></div></div></header>',n=");
}
