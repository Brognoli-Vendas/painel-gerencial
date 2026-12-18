/**
 * A roleta é da agência e da vertical, não da equipe. Quando duas equipes dividem a mesma roleta,
 * a segunda aponta para a primeira (a "representante"): há uma única fila e os gerentes das duas equipes enxergam a mesma roleta.
 * Hoje só o Centro Terceiros divide: CET2 usa a roleta do CET1.
 */
export const GRUPO_ROLETA: Record<string, string> = { CET2: "CET1" };

export const representante = (codigo: string): string => GRUPO_ROLETA[codigo] ?? codigo;

/** A equipe representante e todas as que dividem a roleta com ela. */
export const equipesDaRoleta = (rep: string): string[] => [rep, ...Object.keys(GRUPO_ROLETA).filter((k) => GRUPO_ROLETA[k] === rep)];
