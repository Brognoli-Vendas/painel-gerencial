/**
 * Histórico com equipes que já não existem.
 * O BI atual soma todas as vendas e metas, inclusive de equipes extintas e vendas sem equipe.
 * Cada equipe extinta aparece com o nome que tinha na época (uma entrada por equipe e vertical),
 * para os totais baterem e as listas mostrarem a equipe registrada na data da venda.
 * Só vendas sem nenhuma equipe registrada ficam em "Sem equipe registrada" (uma por vertical).
 * Só a diretoria enxerga essas equipes: o gerente só vê as próprias (filtro em carregarDados).
 * Os ids começam com "ANT-" (roletas, alertas e filtros de equipe ignoram esse prefixo).
 */
type Vert = "Terceiros" | "Lançamentos";
type Base = {
  teams: Map<string, { nome: string; vert: Vert }>;
  vendas: string[][];
  metas: string[][];
  metasPainel: string[][] | null;
  dim?: string[][];
};

/** Entrada das vendas/metas sem nenhuma equipe registrada. */
export const ANTERIORES: Record<Vert, string> = { Terceiros: "ANT-T", "Lançamentos": "ANT-L" };
const SUFIXO: Record<Vert, string> = { Terceiros: "T", "Lançamentos": "L" };

function vertDaNatureza(n: string): Vert | null {
  if (/terceiros/i.test(n)) return "Terceiros";
  if (/lan[çc]amentos/i.test(n)) return "Lançamentos";
  return null;
}

/** Código de equipe: a 3ª letra marca a vertical (CRT1 = Terceiros, CML1 = Lançamentos). */
function vertDoCodigo(c: string): Vert | null {
  const x = (c || "").toUpperCase()[2];
  return x === "T" ? "Terceiros" : x === "L" ? "Lançamentos" : null;
}

/**
 * Agência no lugar da sigla da equipe (decisão de 02/12/2026): códigos de equipes que já não existem passam para a equipe
 * atual da mesma agência e vertical (ex.: CMT1 e CMT2 viram CMT3, INT1 vira INT2). Só fica separado onde hoje há mais de uma
 * equipe na mesma agência e vertical: Centro 1 e Centro 2 (Terceiros), Campeche 1 e Campeche 2 (Lançamentos).
 * Carvoeira (CRT1, CRT2) é uma agência que não existe mais e vira uma só entrada.
 */
const AGENCIA_DE: Record<string, string> = { CMT1: "CMT3", CMT2: "CMT3", COT2: "COT1", INT1: "INT2", INL2: "INL1", CRT1: "CRT", CRT2: "CRT" };
export function codigoAgencia(c: string): string {
  const x = (c || "").trim().toUpperCase();
  return AGENCIA_DE[x] ?? c;
}

function nomeCurto(nome: string): string {
  return nome.replace(/\s*\[.*\]\s*$/, "").replace(" - Corretores ", " - ").trim();
}

/** Nome da equipe extinta como aparece no painel: sem o código na frente e com ele entre parênteses (ex.: "Campeche (CMT1)"). */
function nomeExtinta(nome: string, codigo: string): string {
  if ((codigo || "").trim().toUpperCase() === "CRT") return "Carvoeira";
  const base = nomeCurto(nome).replace(/^[A-Za-z0-9]{3,5}\s*-\s*/, "").replace(/^corretores?\s+/i, "").trim();
  const c = (codigo || "").trim().toUpperCase();
  return base && c && base.toUpperCase() !== c ? `${base} (${c})` : nomeCurto(nome);
}

function idAnterior(codigo: string, v: Vert): string {
  const c = (codigo || "").trim().toUpperCase();
  return c ? `ANT-${c}-${SUFIXO[v]}` : ANTERIORES[v];
}

/** No BI atual a unidade do Continente aparece como Kobrasol. */
function unidadeDoPainel(u: string): string {
  return /^\s*continente\s*$/i.test(u ?? "") ? "Kobrasol" : u;
}

export function agruparHistorico<T extends Base>(b: T): T {
  const vivas = new Set(b.teams.keys());
  const teams = new Map(b.teams);
  const poe = (id: string, nome: string, vert: Vert) => teams.set(id, { nome, vert });

  // Vendas vêm em ordem de data: a última passagem de cada equipe extinta define o nome mostrado.
  const vendas = b.vendas.map((l) => {
    let c = l;
    // SPE conta como Lançamentos (decisão de 30/11/2026): a natureza é normalizada antes de qualquer regra de vertical.
    if (/\bspe\b/i.test(l[11] ?? "")) {
      c = l.slice();
      c[11] = "Imóvel de Lançamentos";
    }
    if (/^\s*continente\s*$/i.test(l[3] ?? "")) {
      if (c === l) c = l.slice();
      c[3] = unidadeDoPainel(l[3]);
    }
    const cod = codigoAgencia(l[8]);
    if (cod !== l[8]) {
      if (c === l) c = l.slice();
      c[8] = cod;
    }
    if (vivas.has(cod)) return c;
    const v = vertDaNatureza(c[11] ?? "");
    if (!v) return c;
    const id = idAnterior(cod, v);
    if (c === l) c = l.slice();
    c[8] = id;
    if (cod) poe(id, nomeExtinta(l[10] || cod, cod), v);
    else if (!teams.has(id)) poe(id, "Sem equipe registrada", v);
    return c;
  });

  const regrupar = (rows: string[][], iVert: number | null, iNome: number | null) =>
    rows.map((l0) => {
      const cod = codigoAgencia(l0[2]);
      const l = cod === l0[2] ? l0 : l0.map((x, i) => (i === 2 ? cod : x));
      if (vivas.has(l[2])) return l;
      const v =
        (iVert !== null
          ? /lan[çc]amentos/i.test(l[iVert] ?? "")
            ? "Lançamentos"
            : /terceiros/i.test(l[iVert] ?? "")
              ? "Terceiros"
              : null
          : null) ?? vertDoCodigo(l[2]);
      if (!v) return l;
      const id = idAnterior(l[2], v);
      if (!teams.has(id)) {
        poe(id, l[2] ? nomeExtinta((iNome !== null ? l[iNome] : "") || l[2], l[2]) : "Sem equipe registrada", v);
      }
      const c = l.slice();
      c[2] = id;
      return c;
    });

  return {
    ...b,
    teams,
    vendas,
    metas: regrupar(b.metas, 4, 3),
    metasPainel: b.metasPainel ? regrupar(b.metasPainel, null, null) : null,
    ...(b.dim ? { dim: b.dim.map((l) => (codigoAgencia(l[1]) === l[1] ? l : l.map((x, i) => (i === 1 ? codigoAgencia(l[1]) : x)))) } : {}),
  };
}
