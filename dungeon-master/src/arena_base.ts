// Tormentas de arena del Califato: lecturas puras (las usan clima, combate y sustento). INTERRUPTOR POR PARTIDA `reglas_arena` (solo `nuevaPartida()` lo escribe).
import type { Partida } from "./estado.js";
import { alAireLibre, climaDe, diaDePartida, regionActual } from "./clima.js";
import type { Combatiente } from "./combate.js";

export const VERSION_REGLAS_ARENA = 1;
export const reglasArena = (x?: { reglas_arena?: number }): boolean => (x?.reglas_arena ?? 0) >= 1;
/** Metros a los que se ve algo, CD de Constitución contra la arena en los ojos y CD de Supervivencia para no perder el rumbo. */
export const VISION_ARENA = 9, CD_ARENA = 12, CD_RUMBO = 13;
export const CEGADO_ARENA = "cegado (arena en los ojos)";

/** ¿Hay tormenta hoy en la región del grupo, aunque estén a cubierto? */
export const hayTormenta = (p: Partida): boolean => reglasArena(p) && climaDe(p, regionActual(p), diaDePartida(p))?.clima === "tormenta_arena";
/** El refugio vale mientras no se muevan de allí. */
export const enRefugio = (p: Partida): boolean => !!p.arena?.refugio && !p.mapa?.ruta && p.arena.refugio.dia === diaDePartida(p) && p.arena.refugio.lugar === (p.mapa?.posicion ?? "");
/** ¿Les está dando la tormenta? */
export const bajoLaArena = (p: Partida): boolean => hayTormenta(p) && alAireLibre(p) && !enRefugio(p);
/** Criaturas del desierto: ni la arena ni la ceguera les estorban. */
export const esDelDesierto = (c: Combatiente): boolean => c.tipo === "criatura" && /gusano de arena|djinn|mant[ií]cora|arena|dunas|arenisca/i.test(`${c.nombre} ${c.j.definicion.nombre}`);
/** Por qué no puede apuntar a alguien lejano, o null. */
export const fueraDeVista = (p: Partida, quien: string, a: string, metros: number | undefined): string | null =>
  metros !== undefined && metros > VISION_ARENA ? `${quien} no ve a ${a}: la tormenta de arena lo tapa todo a más de ${VISION_ARENA} m (está a ${metros} m). No se gasta nada; hay que acercarse.` : null;
