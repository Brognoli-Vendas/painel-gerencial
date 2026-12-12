import "server-only";

/**
 * Botão "Atualizar dados": fica só na tela de administração (Usuários e permissões), junto da hora da última cópia dos dados.
 * Fora do topo para ninguém clicar sem necessidade; a rota /api/atualizar exige sessão e só busca na Nekt se a cópia tiver mais de 2 minutos.
 * Mesma regra das demais telas: se um ponto de troca não for encontrado exatamente uma vez, falha fechado.
 */
const CABECA = '<head><meta charset="utf-8">';
const NOVO = '<button class="btn" data-unew>Novo usuário</button></div>';

function script(em: number): string {
  return (
    "<style>.atz{display:inline-flex;align-items:center;gap:10px;margin-right:12px}.atz small{color:#6b6b66;font-size:12px}.atz .lnk2{white-space:nowrap}@media(max-width:900px){.atz{flex-basis:100%;margin:0 0 4px}}</style>" +
    "<script>window.__atzT=" + (Number.isFinite(em) ? Math.trunc(em) : 0) + ";" +
    'if(location.search.indexOf("atz=")>-1)try{history.replaceState(null,"",location.pathname+location.hash)}catch(e){}' +
    'window.__atzHtml=function(){var t=window.__atzT,s="Dados ainda sem data";if(t){try{s="Dados de "+new Date(t).toLocaleString("pt-BR",{timeZone:"America/Sao_Paulo",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})}catch(e){}}' +
    'return \'<span class="atz"><button class="lnk2" data-atz type="button">Atualizar dados</button><small data-atzs role="status">\'+s+"</small></span>"};' +
    'document.addEventListener("click",function(ev){var b=ev.target&&ev.target.closest?ev.target.closest("[data-atz]"):null;if(!b||b.disabled)return;ev.preventDefault();ev.stopPropagation();' +
    'var st=document.querySelector("[data-atzs]");b.disabled=!0;if(st)st.textContent="Atualizando…";' +
    'fetch("/api/atualizar",{method:"POST",credentials:"same-origin"}).then(function(r){return r.json().catch(function(){return{}})}).then(function(r){if(r&&r.erro)throw 0;location.href="/?atz="+Date.now()}).catch(function(){b.disabled=!1;if(st)st.textContent="Não foi possível atualizar agora. Tente de novo em instantes."})},!0);' +
    "</script>"
  );
}

export function aplicarAtualizar(html: string, em: number): string {
  if (html.split(CABECA).length !== 2 || html.split(NOVO).length !== 2) throw new Error("ponto de troca do botão Atualizar dados não encontrado");
  return html
    .replace(CABECA, () => CABECA + script(em))
    .replace(NOVO, () => "'+window.__atzHtml()+'" + NOVO);
}
