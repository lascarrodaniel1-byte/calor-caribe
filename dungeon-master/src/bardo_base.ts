// Parte sin dependencias del Cantor de Pira (la usan la ficha, el formulario, el prompt y los recursos).
// Es la clase base Bardo de la campaña: juglar de las piras del rito de sal y fuego. Apoyo y oficio, no magia: sus cantos
// no cobran tributo (los hechizos prestados, de la fase de magia, sí). Detalle de cada rasgo en docs/BARDO.md.
import type { Personaje } from "./estado.js";
import { nvl } from "./niveles.js";

export const CLASE_CANTOR = "Cantor de Pira";
export const esCantor = (p: { clase: string }): boolean => p.clase === CLASE_CANTOR;

/** Carisma: el Cantor llega a 22 (el resto de clases, a 20). */
export const TOPE_CAR_CANTOR = 22;
/** Instrumentos de oficio (entradas `herramienta` de tesoro.ts): solo narrativos. Empieza con uno y puede llevar hasta MAX_INSTRUMENTOS. */
export const INSTRUMENTOS = ["Flauta de hueso", "Zanfona", "Arpa de tripa", "Tambor de pellejo", "Cuerno de latón", "Laúd de oficio"] as const;
export const MAX_INSTRUMENTOS = 3;
/** Habilidades en las que el Cantor tiene Pericia (competencia doble): 2 al crear (a elegir entre sus competentes) y 2 más en el nivel 7 (base 5). */
export const PERICIAS_POSIBLES = ["persuasion", "engano", "interpretacion", "percepcion", "sigilo", "perspicacia", "historia"] as const;
export const NOMBRE_PERICIA: Record<string, string> = { persuasion: "Persuasión", engano: "Engaño", interpretacion: "Interpretación", percepcion: "Percepción", sigilo: "Sigilo", perspicacia: "Perspicacia", historia: "Historia" };
/** Pericias que cuenta: 2 al crear y 4 desde el nivel 7. */
export const maxPericias = (nivel: number): number => (nivel >= nvl(5) ? 4 : 2);
/** Las pericias del Cantor: las que eligió (hasta el máximo de su nivel) y, si faltan, las de serie: Persuasión y Engaño; con las 2 primeras ya elegidas, Percepción y Sigilo. */
export function periciasDe(p: { clase: string; nivel: number; pericias?: string[] }): string[] {
  if (!esCantor(p)) return [];
  const max = maxPericias(p.nivel);
  const lista = (p.pericias ?? []).filter((x, i, a) => (PERICIAS_POSIBLES as readonly string[]).includes(x) && a.indexOf(x) === i).slice(0, max);
  for (const d of lista.length >= 2 ? ["percepcion", "sigilo", "persuasion", "engano"] : ["persuasion", "engano", "percepcion", "sigilo"]) if (lista.length < max && !lista.includes(d)) lista.push(d);
  return lista;
}
/** Comprueba la lista de pericias que se quiere guardar (hasta el máximo del nivel, sin repetir, solo habilidades de oficio). Devuelve el motivo del rechazo o null. */
export function errorPericias(p: { clase: string; nivel: number }, pericias: string[]): string | null {
  if (!esCantor(p)) return "Solo el Cantor de Pira elige pericias (el Barbero-Cirujano ya lo es en Medicina).";
  if (pericias.some((x) => !(PERICIAS_POSIBLES as readonly string[]).includes(x))) return `Pericia solo en ${PERICIAS_POSIBLES.join(", ")}.`;
  if (new Set(pericias).size !== pericias.length) return "No repitas pericias.";
  if (pericias.length > maxPericias(p.nivel)) return `A nivel ${p.nivel} el Cantor tiene Pericia en ${maxPericias(p.nivel)} habilidades como mucho (4 desde el nivel ${nvl(5)}).`;
  return null;
}

/** Línea de la ficha del Cantor. */
export function textoCantor(p: Personaje): string {
  if (!esCantor(p)) return "";
  const inst = p.inventario.filter((x) => (INSTRUMENTOS as readonly string[]).some((i) => x.toLowerCase().startsWith(i.toLowerCase())));
  return `  🎵 Cantor de Pira · Pericia: ${periciasDe(p).map((x) => NOMBRE_PERICIA[x]).join(", ")} · Aprendiz de mucho${inst.length ? ` · instrumento: ${inst.join(", ")}` : " · sin instrumento"}`;
}

export const REGLAS_CANTOR_STUB = `## Cantor de Pira (juglar de las piras; CAR)
- Rasgos y reglas: consultar_reglas {tema: "clase", nombre: "Cantor de Pira"}.`;

const R_PERICIA = `- Pericia (competencia doble): en 2 habilidades al crear, a elegir entre Persuasión, Engaño, Interpretación, Percepción, Sigilo, Perspicacia e Historia (por defecto Persuasión y Engaño), y en 2 más desde el nivel 7 (por defecto Percepción y Sigilo). Solo pruebas de habilidad, no ataques ni salvaciones. Aprendiz de mucho: en las pruebas de habilidad sin competencia suma la mitad de la competencia (redondeando abajo; no se suma a la Pericia; no cuenta para la iniciativa). Ficha: guardar_personaje {pericias}; modificar_personaje {pericias} al llegar al 7.`;
const R_BASE = `## Cantor de Pira (juglar de las piras del rito de sal y fuego; CAR y DES)
- Oficio, no magia: sus cantos no cobran tributo ni dejan Ceniza ni cuentan como hechizo. Cuero y armas muy ligeras (daga, espada corta, sable de abordaje, kunai, honda), sin escudo (la mano libre es del instrumento). Sin Ataque adicional. +1 CAR de clase al crear (CAR hasta 22). Draconiano de Hollín: no puede ser Cantor (no aprende magia arcana).
- Instrumento: uno al empezar y hasta 3 (narrativos, en el inventario; el formulario lo pasa). Cantar exige voz: no sirve incapacitado, a 0 PV ni sin voz; quien tiene los oídos tapados o está ensordecido no oye al cantor.`;

export const REGLAS_CANTOR = [R_BASE, R_PERICIA].join("\n");
