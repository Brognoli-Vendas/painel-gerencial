import "server-only";

/**
 * "Atualizar dados": botão no topo, ao lado do momento da última atualização dos dados (a cópia do banco, horário de Brasília).
 * O clique pede ao servidor que busque na Nekt se os dados estiverem velhos (/api/atualizar) e então recarrega a página, que traz
 * a versão mais nova do painel e os números atuais (a tela em que a pessoa está é mantida pelo # do endereço).
 * Mesma regra das demais telas: se um ponto de troca não for encontrado exatamente uma vez, falha fechado.
 */
const CABECA = '<head><meta charset="utf-8">';
const SAIR = "</span><button data-a=\"out\">Sair</button></div></div></header>',n=";

function script(em: number): string {
  return (
    "<style>.atz{display:inline-flex;align-items:center;gap:10px}.atz small{color:#a9a9a4;font-size:12px;white-space:nowrap}" +
    ".atz button{border:1px solid #4a4a4a!important;border-radius:6px;padding:5px 10px!important;color:#fff!important}" +
    ".atz button:disabled{opacity:.6}@media(max-width:760px){.atz small{display:none}}</style>" +
    "<script>window.__atzT=" + (Number.isFinite(em) ? Math.trunc(em) : 0) + ";" +
    'if(location.search.indexOf("atz=")>-1)try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}' +
    'window.__atzHtml=function(){var t="";try{if(window.__atzT)t=new Intl.DateTimeFormat("pt-BR",{timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}).format(new Date(window.__atzT)).replace(",","")}catch(e){}' +
    'return\'<span class="atz"><small>Dados atualizados em \'+(t||"—")+\'</small><button type="button" data-atz>Atualizar dados</button></span>\'};' +
    'document.addEventListener("click",function(e){var b=e.target&&e.target.closest&&e.target.closest("[data-atz]");if(!b||b.disabled)return;b.disabled=true;b.textContent="Buscando dados…";' +
    'fetch("/api/atualizar",{method:"POST",cache:"no-store"}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(){location.replace("/?atz="+Date.now()+location.hash)})' +
    '.catch(function(){b.disabled=false;b.textContent="Não deu certo. Tentar de novo"})});</script>'
  );
}

export function aplicarAtualizar(html: string, em: number): string {
  if (html.split(CABECA).length !== 2 || html.split(SAIR).length !== 2) throw new Error("ponto de troca do botão Atualizar dados não encontrado");
  return html
    .replace(CABECA, () => CABECA + script(em))
    .replace(SAIR, () => "</span>'+window.__atzHtml()+'<button data-a=\"out\">Sair</button></div></div></header>',n=");
}
