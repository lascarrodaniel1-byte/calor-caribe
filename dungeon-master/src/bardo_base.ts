// Parte sin dependencias del Cantor de Pira (la usan la ficha, el formulario, el prompt y los recursos).
// Es la clase base Bardo de la campaña: juglar de las piras del rito de sal y fuego. Apoyo y oficio, no magia: sus cantos
// no cobran tributo (los hechizos prestados, de la fase de magia, sí). Detalle de cada rasgo en docs/BARDO.md.
import type { Personaje } from "./estado.js";

export const CLASE_CANTOR = "Cantor de Pira";
export const esCantor = (p: { clase: string }): boolean => p.clase === CLASE_CANTOR;

/** Carisma: el Cantor llega a 22 (el resto de clases, a 20). */
export const TOPE_CAR_CANTOR = 22;
/** Instrumentos de oficio (entradas `herramienta` de tesoro.ts): solo narrativos. Empieza con uno y puede llevar hasta MAX_INSTRUMENTOS. */
export const INSTRUMENTOS = ["Flauta de hueso", "Zanfona", "Arpa de tripa", "Tambor de pellejo", "Cuerno de latón", "Laúd de oficio"] as const;
export const MAX_INSTRUMENTOS = 3;
/** Habilidades en las que el Cantor tiene Pericia (competencia doble): 2 al crear (a elegir entre sus competentes) y 2 más en el nivel 7 (base 5). */
export const PERICIAS_POSIBLES = ["persuasion", "engano", "interpretacion", "percepcion", "sigilo", "perspicacia", "historia"] as const;

/** Línea de la ficha del Cantor. */
export function textoCantor(p: Personaje): string {
  if (!esCantor(p)) return "";
  const inst = p.inventario.filter((x) => (INSTRUMENTOS as readonly string[]).some((i) => x.toLowerCase().startsWith(i.toLowerCase())));
  return `  🎵 Cantor de Pira${inst.length ? ` · instrumento: ${inst.join(", ")}` : " · sin instrumento"}`;
}

export const REGLAS_CANTOR_STUB = `## Cantor de Pira (juglar de las piras; CAR)
- Rasgos y reglas: consultar_reglas {tema: "clase", nombre: "Cantor de Pira"}.`;

const R_BASE = `## Cantor de Pira (juglar de las piras del rito de sal y fuego; CAR y DES)
- Oficio, no magia: sus cantos no cobran tributo ni dejan Ceniza ni cuentan como hechizo. Cuero y armas muy ligeras (daga, espada corta, sable de abordaje, kunai, honda), sin escudo (la mano libre es del instrumento). Sin Ataque adicional. +1 CAR de clase al crear (CAR hasta 22). Draconiano de Hollín: no puede ser Cantor (no aprende magia arcana).
- Instrumento: uno al empezar y hasta 3 (narrativos, en el inventario; el formulario lo pasa). Cantar exige voz: no sirve incapacitado, a 0 PV ni sin voz; quien tiene los oídos tapados o está ensordecido no oye al cantor.`;

export const REGLAS_CANTOR = [R_BASE].join("\n");
