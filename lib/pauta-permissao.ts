import "server-only";

/**
 * Permissão própria da Gestão de pauta (chave "pauta-gestao"). Antes, as telas do menu Gestão de pauta valiam para
 * quem tinha o Desempenho por corretor. Agora aparecem na lista de telas da tela de usuários, vêm ligadas por padrão
 * para Diretoria e Gerente, e o menu e as três telas dependem só dela. Aplicado depois de aplicarEquipePauta.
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
  // lista de telas na gaveta de permissões e padrão por nível
  [
    '["equipe-reativacao","Reativação de leads","Minha Equipe"]',
    '["pauta-gestao","Gestão de pauta","Minha Equipe"],["equipe-reativacao","Reativação de leads","Minha Equipe"]',
  ],
  [
    'a==="Diretoria"&&(n(["bi-fechamentos","bi-metas","equipe-desempenho",',
    'a==="Diretoria"&&(n(["bi-fechamentos","bi-metas","equipe-desempenho","pauta-gestao",',
  ],
  ['a==="Gerente"&&(n(["equipe-desempenho",', 'a==="Gerente"&&(n(["equipe-desempenho","pauta-gestao",'],
];

export function aplicarPermissaoPauta(html: string): string {
  let s = html;
  for (const [de, para] of TROCAS) {
    if (s.split(de).length !== 2) throw new Error("ponto de troca da permissão da Gestão de pauta não encontrado exatamente uma vez");
    s = s.replace(de, () => para);
  }
  return s;
}
