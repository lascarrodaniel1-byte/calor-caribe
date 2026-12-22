// Parte sin dependencias del motor de los pergaminos de aprendizaje (la usan estado.ts, el botín y el estudio). Reglas en docs/PERGAMINOS.md.
import { nvl } from "./niveles.js";

/** Versión de las reglas de pergaminos que reciben las partidas NUEVAS. */
export const VERSION_REGLAS_PERGAMINOS = 1;
/** ¿Usa esta partida los pergaminos de aprendizaje? (Sin el campo: no sale ninguno y el estudio no existe.) */
export const reglasPergaminosNuevas = (x?: { reglas_pergaminos?: number }): boolean => (x?.reglas_pergaminos ?? 0) >= 1;

/** CD de la prueba de estudio: 10 + 2 × círculo. */
export const cdEstudio = (circulo: number): number => 10 + 2 * circulo;
/** Horas de reloj de estudio: 1 por círculo (mínimo 1). */
export const horasEstudio = (circulo: number): number => Math.max(1, circulo);
/** Hechizos sueltos (de pergamino, fuera de sus tipos) que puede tener un Hechicero sin don: 2, y 3 desde el nivel 11 (archimago). */
export const sueltosMax = (nivel: number): number => (nivel >= nvl(9) ? 3 : 2);

const RE_PERGAMINO = /^(Pergamino|Grimorio) de (?!voto: )(.+?)(?: \[O\d+\])?$/i; // los papeles «de voto:» son de votos.ts, no enseñan hechizos
/** ¿Es esta línea del inventario un pergamino o un grimorio de hechizo? Devuelve el nombre del hechizo y si es un libro (que no se gasta). */
export function leerPergamino(linea: string): { hechizo: string; libro: boolean } | null {
  const m = RE_PERGAMINO.exec(linea.trim());
  return m ? { hechizo: m[2].trim(), libro: /^grimorio$/i.test(m[1]) } : null;
}
