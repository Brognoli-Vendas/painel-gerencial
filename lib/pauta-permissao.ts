import "server-only";
import { aplicarReativacao } from "@/lib/reativacao-tela";

/**
 * Permissão própria da Gestão de pauta (chave "pauta-gestao"). Antes, as telas do menu Gestão de pauta valiam para
 * quem tinha o Desempenho por corretor. Agora aparecem na lista de telas da tela de usuários, vêm DESLIGADAS para todos (só quem recebe a permissão na tela de usuários vê o menu), e o menu e as três telas dependem só dela. Aplicado depois de aplicarEquipePauta.
 * Se um ponto de troca não for achado exatamente uma vez, falha fechado.
 */
const TROCAS: [string, string][] = [
  // quem pode abrir cada tela
  [
    '((e==="equipe-detalhe"||e==="equipe-atendimentos"||e==="equipe-corretor"||String(e).indexOf("pauta-")===0)?P["equipe-desempenho"]===true:P[e]===true)',
    '((e==="equipe-detalhe"||e==="equipe-atendimentos"||e==="equipe-corretor")?P["equipe-desempenho"]===true:(String(e).indexOf("pauta-")===0?P["pauta-gestao"]===true:P[e]===true))',
  ],
  // menu Gestão de pauta
  [
    'if(P["equipe-desempenho"]){m.push("equipe");m.push("pauta")}',
    'if(P["equipe-desempenho"])m.push("equipe");if(P["pauta-gestao"])m.push("pauta");',
  ],
  // etiqueta "novo" no menu Gestão de pauta, até 18/12/2026 (data de Brasília; a conta é feita no navegador)
  [
    '">"+pe[o].l+"</button>"}).join("")',
    '">"+pe[o].l+(o==="pauta"&&new Date().toLocaleDateString("en-CA",{timeZone:"America/Sao_Paulo"})<="2026-12-18"?\'<span class="novo">novo</span>\':"")+"</button>"}).join("")',
  ],
  // texto da tela Imóveis liberados: são imóveis que entraram na pauta no período
  [
    'imóveis que saíram da pauta no período | ',
    'imóveis que entraram na pauta no período | ',
  ],
  // padrão por nível na tela de usuários (navegador): a Reativação não vem ligada para ninguém; quem libera é a própria tela de permissões
  [
    ']),e.vert!=="Prontos"&&(s["equipe-reativacao"]=!0),t&&(s["act-apv"]=!0))',
    ']))',
  ],
  [
    ']),t&&n(["equipe-reativacao","act-reat"]))',
    ']))',
  ],
  // lista de telas na gaveta de permissões (sem padrão por nível: ninguém recebe sozinho)
  [
    '["equipe-reativacao","Reativação de leads","Minha Equipe"]',
    '["pauta-gestao","Gestão de pauta","Minha Equipe"],["equipe-reativacao","Reativação de leads","Minha Equipe"]',
  ],
];

export function aplicarPermissaoPauta(html: string): string {
  let s = html;
  for (const [de, para] of TROCAS) {
    if (s.split(de).length !== 2) throw new Error("ponto de troca da permissão da Gestão de pauta não encontrado exatamente uma vez");
    s = s.replace(de, () => para);
  }
  // Reativação de leads: tela no menu Operação, visível só para quem tiver a permissão (ninguém recebe por padrão).
  {
    const fora = '["equipe-reativacao"].forEach(function(e){D[e].out=!0})';
    if (s.split(fora).length !== 2) throw new Error("ponto de troca da Reativação não encontrado exatamente uma vez");
    s = s.replace(fora, () => '(D["equipe-reativacao"].m="operacao")');
    const grupo = '["equipe-reativacao","Reativação de leads","Minha Equipe"]';
    if (s.split(grupo).length !== 2) throw new Error("ponto de troca do grupo da Reativação não encontrado exatamente uma vez");
    s = s.replace(grupo, () => '["equipe-reativacao","Reativação de leads","Operação"]');
    // O menu Operação aparece também para quem só tem a Reativação (sem precisar de Roletas ou Check-in).
    const menuOp = 'if(P["operacao-roletas"]||P["operacao-checkin"])m.push("operacao");';
    if (s.split(menuOp).length === 2) s = s.replace(menuOp, () => 'if(P["operacao-roletas"]||P["operacao-checkin"]||P["equipe-reativacao"])m.push("operacao");');
    // Etiqueta "novo" no menu Operação, junto com a da Gestão de pauta (mesma data de fim).
    const novoOp = '(o==="pauta"&&new Date()';
    if (s.split(novoOp).length === 2) s = s.replace(novoOp, () => '((o==="pauta"||o==="operacao")&&new Date()');
    s = aplicarReativacao(s);
  }
  return s;
}
