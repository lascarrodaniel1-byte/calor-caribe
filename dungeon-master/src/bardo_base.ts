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

export const NOMBRE_INSPIRACION = "Inspiración";
export const NOMBRE_CANTO = "Canto";
/** Dado de la Inspiración bárdica: d6 (nivel 1), d8 (7), d10 (11) y d12 (15). */
export const caras = (nivel: number): number => (nivel >= nvl(13) ? 12 : nivel >= nvl(9) ? 10 : nivel >= nvl(5) ? 8 : 6);
/** Usos de Inspiración por descanso largo: el mayor de 2 y el mod. de CAR, más uno en los niveles 7, 11 y 15. */
export const usosInspiracion = (nivel: number, modCar: number): number => Math.max(2, modCar) + (nivel >= nvl(5) ? 1 : 0) + (nivel >= nvl(9) ? 1 : 0) + (nivel >= nvl(13) ? 1 : 0);
/** Usos de Canto por descanso corto: 2, 3 desde el nivel 4 y 4 desde el 11. */
export const usosCanto = (nivel: number): number => (nivel >= nvl(9) ? 4 : nivel >= nvl(2) ? 3 : 2);
/** Alcance del Cantor (voz) en metros: 18, y 36 desde el nivel 11. */
export const alcanceVoz = (nivel: number): number => (nivel >= nvl(9) ? 36 : 18);

/** Dado de Inspiración que lleva un aliado, concedido por un Cantor. */
export interface Inspiracion { dado: string; por: string }

/** ¿Está sin voz? (la condición «sin voz» de la magia o la secuela «mudo») */
export const sinVoz = (p: Personaje): boolean => p.condiciones.some((c) => /^sin voz/i.test(c)) || (p.secuelas ?? []).some((c) => /^mudo/i.test(c));

/** Líneas de la ficha del Cantor y del aliado que lleva su Inspiración. */
export function textoCantor(p: Personaje): string {
  const insp = p.inspiracion ? `  🎶 Lleva la Inspiración de ${p.inspiracion.por}: ${p.inspiracion.dado} para una tirada de ataque, salvación o prueba que falle por poco (hasta el próximo descanso)` : "";
  if (!esCantor(p)) return insp;
  const inst = p.inventario.filter((x) => (INSTRUMENTOS as readonly string[]).some((i) => x.toLowerCase().startsWith(i.toLowerCase())));
  return [`  🎵 Cantor de Pira · Inspiración d${caras(p.nivel)} · Pericia: ${periciasDe(p).map((x) => NOMBRE_PERICIA[x]).join(", ")} · Aprendiz de mucho${inst.length ? ` · instrumento: ${inst.join(", ")}` : " · sin instrumento"}`, insp].filter(Boolean).join("\n");
}

export const REGLAS_CANTOR_STUB = `## Cantor de Pira (juglar de las piras; CAR)
- Rasgos y reglas: consultar_reglas {tema: "clase", nombre: "Cantor de Pira"}.`;

const R_PERICIA = `- Pericia (competencia doble): en 2 habilidades al crear, a elegir entre Persuasión, Engaño, Interpretación, Percepción, Sigilo, Perspicacia e Historia (por defecto Persuasión y Engaño), y en 2 más desde el nivel 7 (por defecto Percepción y Sigilo). Solo pruebas de habilidad, no ataques ni salvaciones. Aprendiz de mucho: en las pruebas de habilidad sin competencia suma la mitad de la competencia (redondeando abajo; no se suma a la Pericia; no cuenta para la iniciativa). Ficha: guardar_personaje {pericias}; modificar_personaje {pericias} al llegar al 7.`;
const R_INSPIRACION = `- Inspiración (usar_recurso {recurso: «Inspiración», objetivo}; acción adicional; max(2, mod CAR) usos por descanso largo, +1 en los niveles 7, 11 y 15): da a UN aliado que oye (a 18 m, 36 desde el 11; no a sí mismo) un dado d6 (d8 desde el 7, d10 desde el 11, d12 desde el 15). Uno por aliado: no se reasigna hasta gastarse o caducar (con un descanso). Es un solo dado para una tirada de ataque, salvación o prueba que el aliado FALLE por un margen no mayor que el máximo del dado: se suma y se gasta aunque no baste; si el margen es mayor, se conserva. Nunca a salvaciones de muerte, ni al daño ni a la CA. Mientras el motor no lo aplique solo, suma tú el dado al bono de esa tirada. A un PNJ, suma el dado a su siguiente tirada (no lleva ficha de dado). Una sola acción adicional por asalto: inspirar, cantar o la segunda arma.`;
const R_CANTO = `- Canto (usar_recurso {recurso: «Canto», opcion}; acción adicional; 2 usos por descanso corto, 3 desde el nivel 4, 4 desde el 11). Los cantos no cobran tributo ni dejan Ceniza.`;
const R_BASE = `## Cantor de Pira (juglar de las piras del rito de sal y fuego; CAR y DES)
- Oficio, no magia: sus cantos no cobran tributo ni dejan Ceniza ni cuentan como hechizo. Cuero y armas muy ligeras (daga, espada corta, sable de abordaje, kunai, honda), sin escudo (la mano libre es del instrumento). Sin Ataque adicional. +1 CAR de clase al crear (CAR hasta 22). Draconiano de Hollín: no puede ser Cantor (no aprende magia arcana).
- Instrumento: uno al empezar y hasta 3 (narrativos, en el inventario; el formulario lo pasa). Cantar exige voz: no sirve incapacitado, a 0 PV ni sin voz; quien tiene los oídos tapados o está ensordecido no oye al cantor.`;

export const REGLAS_CANTOR = [R_BASE, R_INSPIRACION, R_CANTO, R_PERICIA].join("\n");
