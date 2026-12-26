// Dureza del mundo (docs/DUREZA.md; docs/BALANCE.md §46). Funciones y datos puros (patrón de los *_base.ts) para endurecer a las criaturas NO JEFE según el nivel medio del grupo.
//
//  · Cuatro palancas por tramo de nivel medio: PV de la criatura (al aparecer), bono de ataque y % de daño (al atacar) y «secuaces» (una indicación al DM en el encuentro sorteado:
//    «añade N criaturas de peligro P−1»). Los `stats` planos de los humanos y PNJ del sorteo («ataque +3, CA 12, 9 PV») no escalaban con el nivel: bajo la dureza sí.
//  · JEFES EXENTOS: ninguna palanca toca a un jefe (categoría «jefe»), a un regente ni a quien tenga acciones legendarias: ya son el encuentro más duro del juego (acciones, fases,
//    legendarias) y con estas palancas el Juez ganaría el 100 % de los combates. Tampoco a los PNJ retirados ni a los espíritus invocados (no son criaturas del bestiario en escena).
//  · INTERRUPTOR POR PARTIDA: todo depende de `reglas_dureza` (Partida). Una partida empezada antes NO lo trae y sigue como era: sin él, nada de aquí cambia ni una cifra.
//    `normalizarPartida` nunca lo activa; solo `nuevaPartida` lo escribe. Versión 1 = Moderado (referencia, medida en el estudio); versión 2 = Duro (la de las partidas nuevas).
import type { Criatura } from "./bestiario.js";

/** Versión de la dureza que reciben las partidas NUEVAS: 2 = Duro (1 = Moderado, solo como referencia). */
export const VERSION_REGLAS_DUREZA = 2;
/** ¿Aplica esta partida la dureza? (Sin el campo: todo como era.) */
export const reglasDurezaNuevas = (x?: { reglas_dureza?: number }): boolean => (x?.reglas_dureza ?? 0) >= 1;

/** Lo que cambia por tramo de nivel medio del grupo (`desde` = primer nivel real del tramo). */
export interface TramoDureza {
  desde: number;
  /** Multiplicador de los PV de la criatura al aparecer. */
  pv: number;
  /** Suma al bono de ataque. */
  atq: number;
  /** Suma al daño de cada golpe: este % del daño medio de su tirada (mínimo +1). */
  danoPct: number;
  /** Criaturas de peligro−1 que el DM añade al encuentro sorteado. */
  secuaces: number;
}
/** Los humanos y PNJ sin ficha del bestiario: sus `stats` (ataque, CA, PV) se reescriben por tramo. */
export interface TramoHumanos {
  desde: number;
  pv: number;
  atq: number;
  danoPct: number;
  /** Suma a la CA (como mucho +1). */
  ca: number;
  /** Enemigos de más en el encuentro sorteado (los humanos no traen secuaces de otra plantilla: se suman al número). */
  mas: number;
}

const T = (desde: number, pv: number, atq: number, danoPct: number, secuaces: number): TramoDureza => ({ desde, pv, atq, danoPct, secuaces });
const H = (desde: number, pv: number, atq: number, danoPct: number, ca: number, mas = 0): TramoHumanos => ({ desde, pv, atq, danoPct, ca, mas });

/** Los paquetes de dureza medidos en docs/BALANCE.md §46 (v1 Moderado, v2 Duro). */
export const TABLAS: Record<number, { criaturas: TramoDureza[]; humanos: TramoHumanos[] }> = {
  1: {
    criaturas: [T(1, 1, 1, 0, 0), T(4, 1.15, 1, 0.1, 1), T(9, 1.35, 2, 0.35, 1), T(13, 1.35, 2, 0.35, 1)],
    humanos: [H(1, 1, 1, 0, 0), H(4, 1.5, 3, 0.4, 0, 1), H(9, 2.2, 5, 0.8, 1, 1), H(13, 2.5, 6, 1, 1, 1)], // sin medir (solo referencia)
  },
  2: {
    // Niveles 1-2: suaves (el nivel 1 con los números del estudio dejaba a 47 % de los PJ a 0 PV). El nivel 4 entra en el tramo 4-8: sin ello se queda al 99,7 % (Ataque adicional y aumento de característica del nivel real 4 con tope de peligro 3); con él, ≈ 88 % (docs/BALANCE.md §46).
    criaturas: [T(1, 1, 1, 0, 0), T(3, 1.1, 2, 0, 0), T(4, 1.25, 2, 0.25, 2), T(9, 1.5, 3, 0.5, 2), T(13, 1.5, 3, 0.5, 2)], // niveles 1-2 más suaves que el estudio (×1,1 y +2 dejaban a 47 % de los PJ a 0 PV en el nivel 1): los de Moderado
    humanos: [H(1, 1.1, 1, 0, 0, 1), H(3, 1.2, 2, 0, 0, 1), H(4, 2, 5, 0.7, 1, 2), H(9, 3.5, 7, 1.2, 1, 2), H(13, 3.5, 8, 1.5, 1, 3)],
  },
};

/** Nivel medio del grupo (el mismo redondeo que el sorteo de encuentros). */
export function nivelMedioGrupo(partida: { personajes: Record<string, { nivel: number }> }): number {
  const l = Object.values(partida.personajes);
  return l.length ? Math.round(l.reduce((s, p) => s + p.nivel, 0) / l.length) : 1;
}

function tramoDe<T extends { desde: number }>(lista: T[], n: number): T {
  let r = lista[0];
  for (const t of lista) if (n >= t.desde) r = t;
  return r;
}

/** Los números de la dureza que rigen ahora, o null si la partida no la tiene. */
export function paramsDureza(partida: { reglas_dureza?: number; personajes: Record<string, { nivel: number }> }): (TramoDureza & { humanos: TramoHumanos }) | null {
  if (!reglasDurezaNuevas(partida)) return null;
  const tabla = TABLAS[partida.reglas_dureza ?? 0] ?? TABLAS[VERSION_REGLAS_DUREZA];
  const n = nivelMedioGrupo(partida);
  return { ...tramoDe(tabla.criaturas, n), humanos: tramoDe(tabla.humanos, n) };
}

/** ¿Está exenta de la dureza? Jefes, regentes y quien tenga acciones legendarias. */
export const exentaDeDureza = (c: Pick<Criatura, "categoria" | "regente" | "rasgos" | "tocada">): boolean =>
  !!c.tocada || c.categoria === "jefe" || !!c.regente || c.rasgos.some((r) => /acciones legendarias/i.test(r));

/** PV de una criatura que aparece (sin dureza o exenta: los de la ficha). */
export function pvConDureza(partida: Parameters<typeof paramsDureza>[0], c: Pick<Criatura, "categoria" | "regente" | "rasgos" | "tocada">, pv: number): number {
  const p = paramsDureza(partida);
  return p && !exentaDeDureza(c) && p.pv !== 1 ? Math.max(1, Math.round(pv * p.pv)) : pv;
}

/** Media de una expresión de dados («2d6+3» → 10). */
export function mediaDados(expr: string): number {
  let t = 0;
  for (const m of expr.matchAll(/(\d*)d(\d+)|([+-]?\s*\d+)(?!d)/gi)) {
    if (m[2]) t += ((Number(m[1]) || 1) * (Number(m[2]) + 1)) / 2;
    else if (m[3]) t += Number(m[3].replace(/\s+/g, ""));
  }
  return t;
}
/** Lo que se suma al daño de un golpe de criatura («+4»), o "" si no suma nada. */
export const extraDano = (expr: string, pct: number): string => (pct > 0 ? `+${Math.max(1, Math.round(mediaDados(expr) * pct))}` : "");

/** Dados de daño de un humano sin ficha por peligro (no estaban en la tabla; los da el texto del encuentro bajo la dureza). */
const DANO_HUMANO: Record<number, string> = { 1: "1d6+1", 2: "1d8+2", 3: "2d6+3", 4: "2d8+4", 5: "3d8+5" };

const SIN_FICHA = /ataque \+(\d+), CA (\d+), (\d+) PV/;
/** Reescribe «ataque +A, CA C, P PV, …» con la dureza del nivel; sin dureza, o si el texto no trae esa línea, devuelve el texto tal cual. */
export function statsConDureza(partida: Parameters<typeof paramsDureza>[0], stats: string, peligro: number): string {
  const p = paramsDureza(partida);
  const m = p ? SIN_FICHA.exec(stats) : null;
  if (!p || !m) return stats;
  const h = p.humanos;
  const base = DANO_HUMANO[peligro] ?? DANO_HUMANO[2];
  const x = Number(extraDano(base, h.danoPct).replace("+", "")) || 0;
  const dano = x ? base.replace(/^(\d+d\d+)(?:\+(\d+))?$/, (_, d, f) => `${d}+${Number(f ?? 0) + x}`) : base; // los planos se funden: 1d6+1 con +5 → 1d6+6
  return stats.replace(SIN_FICHA, `ataque +${Number(m[1]) + h.atq}, CA ${Number(m[2]) + h.ca}, ${Math.round(Number(m[3]) * h.pv)} PV, daño ${dano}`);
}

/** Enemigos de más que suman los humanos y PNJ sin ficha del sorteo (0 sin dureza). */
export const humanosDeMas = (partida: Parameters<typeof paramsDureza>[0]): number => paramsDureza(partida)?.humanos.mas ?? 0;

/** La indicación de secuaces para el DM («añade 2 criaturas de peligro 2»), o "" si no toca. */
export function secuacesTexto(partida: Parameters<typeof paramsDureza>[0], peligro: number): string {
  const p = paramsDureza(partida);
  if (!p || !p.secuaces) return "";
  return `DUREZA: añade ${p.secuaces} criaturas de peligro ${Math.max(1, peligro - 1)} (otra plantilla afín).`;
}

/** Texto para consultar_reglas (el prompt fijo no lo lleva). */
export const REGLAS_DUREZA = `### Dureza (partidas nuevas con reglas_dureza)
- Las criaturas que NO son jefe suben con el nivel medio del grupo: niveles 1-2, ataque +1; nivel 3, PV ×1,1 y ataque +2; niveles 4-8, PV ×1,25, ataque +2 y daño +25 %; desde el 9, PV ×1,5, ataque +3 y daño +50 %. Los PV, el ataque («dureza +N» en el desglose) y el daño extra los aplica el programa solo (aparecer_criatura y atacar).
- SECUACES: el encuentro sorteado trae «DUREZA: añade N criaturas de peligro P−1»: hazlo (aparecer_criatura de otra plantilla afín del bestiario); desde el nivel 4, 2 secuaces.
- Los humanos y PNJ del sorteo (sin plantilla) traen sus stats ya escalados con el nivel (ataque, CA, PV y daño): úsalos tal cual en iniciativa con pnj.
- EXENTOS: jefes, regentes y quien tenga acciones legendarias, y los PNJ retirados. El daño de las habilidades de criatura (aliento…) no sube.`;
