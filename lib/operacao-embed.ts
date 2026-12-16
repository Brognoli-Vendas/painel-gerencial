import "server-only";

/**
 * Roletas e Check-in com dados reais: troca o corpo das duas telas de exemplo do esboço por um quadro
 * que mostra /operacao-embed/<tela> (mantém o menu lateral). Cada ponto de troca precisa ocorrer
 * exatamente uma vez, senão falha fechado.
 */
const QUADRO = (id: string, titulo: string, sub: string) =>
  `return'<div class="page wrap">'+G(${JSON.stringify(titulo)},${JSON.stringify(sub)},!1)+'<iframe src="/operacao-embed/${id}" title="${titulo}" scrolling="no" style="display:block;width:100%;height:700px;border:0" onload="var f=this,m=f.contentDocument.querySelector(&quot;main&quot;),s=function(){f.style.height=(m.getBoundingClientRect().height+16)+&quot;px&quot;};s();new f.contentWindow.ResizeObserver(s).observe(m)"></iframe></div>'`;

const TROCAS: [string, string][] = [
  ["function He(){var e=i.rpl===\"auto\"?H():i.rpl,a=ne.filter(", `function He(){${QUADRO("operacao-roletas", "Roletas", "Quem está na fila de cada roleta e quem recebe o próximo lead")};var e=i.rpl===\"auto\"?H():i.rpl,a=ne.filter(`],
  ["function Ue(){i.pl=H();var e=se(),a=i.pl,t=A.filter(", `function Ue(){${QUADRO("operacao-checkin", "Check-in", "Quem entrou no plantão, check-in e check-out por QR fixo da agência")};i.pl=H();var e=se(),a=i.pl,t=A.filter(`],
];

export function aplicarOperacao(html: string): string {
  let s = html;
  for (const [de, para] of TROCAS) {
    if (s.split(de).length - 1 !== 1) throw new Error("ponto de troca de Operação não encontrado: " + de.slice(0, 40));
    s = s.split(de).join(para);
  }
  return s;
}
