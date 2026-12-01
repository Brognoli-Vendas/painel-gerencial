import "server-only";

/**
 * Momento da última atualização dos dados (a cópia do banco, horário de Brasília), no topo. O botão "Atualizar dados" foi
 * retirado por ora (a rota /api/atualizar continua no código, sem uso).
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
    'window.__atzHtml=function(){var t="";try{if(window.__atzT)t=new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(window.__atzT)).replace(",","")}catch(e){}' +
    'return\'<span class="atz"><small>Dados atualizados em \'+(t||"—")+\'</small></span>\'};' +
    '</script>'
  );
}

export function aplicarAtualizar(html: string, em: number): string {
  if (html.split(CABECA).length !== 2 || html.split(SAIR).length !== 2) throw new Error("ponto de troca do botão Atualizar dados não encontrado");
  return html
    .replace(CABECA, () => CABECA + script(em))
    .replace(SAIR, () => "</span>'+window.__atzHtml()+'<button data-a=\"out\">Sair</button></div></div></header>',n=");
}
