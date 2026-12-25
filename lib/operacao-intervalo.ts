import "server-only";

/**
 * Reduz o consumo de CPU na Vercel: as roletas e o check-in só se atualizam sozinhos com a aba visível, nessas duas
 * telas e a cada 5 minutos (antes: a cada 30 s, também no Início e com a aba escondida). Ao abrir a tela ou voltar
 * para a aba, os dados são buscados de novo. Aplicar logo depois de aplicarOperacao. Falha fechado.
 * O terceiro item diz se o ponto pode não existir (a consulta do sorteio ainda não está em todas as versões).
 */
const TROCAS: [string, string, boolean?][] = [
  [
    'setInterval(function(){if(!i.login&&["operacao-roletas","operacao-checkin","inicio"].indexOf(i.route)>-1)__opGarantir()},30000);',
    'function __opNaTela(){return !document.hidden&&!i.login&&["operacao-roletas","operacao-checkin"].indexOf(i.route)>-1}\nsetInterval(function(){if(__opNaTela()&&Date.now()-__op.t>=300000)__opCarregar()},60000);\ndocument.addEventListener("visibilitychange",function(){if(__opNaTela())__opGarantir()});',
  ],
  // a fila sorteada é consultada no máximo a cada 5 minutos (o botão de abrir o placar consulta na hora)
  ["if(Date.now()-__opS.t<30000)return;__opS.t=Date.now();", "if(Date.now()-__opS.t<300000)return;__opS.t=Date.now();", true],
  // depois de uma falha de rede, também espera antes de tentar de novo
  ["}).catch(function(){__op.busy=0;__op.erro=1});", "}).catch(function(){__op.busy=0;__op.erro=1;__op.t=Date.now()});"],
];

export function aplicarIntervalo(html: string): string {
  let s = html;
  for (const [de, para, opcional] of TROCAS) {
    const vezes = s.split(de).length - 1;
    if (vezes === 0 && opcional) continue;
    if (vezes !== 1) throw new Error("ponto de troca de intervalo não encontrado: " + de.slice(0, 40));
    s = s.split(de).join(para);
  }
  return s;
}
