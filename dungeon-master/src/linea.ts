// Línea de la historia: sugerencia opcional del dueño de la mesa, guardada en «mesa/config» como `linea: { texto, por, ts }`.
// Solo vale antes de abrir ningún arco: el primer arco ya la incorporó y el DM deja de recibirla.
import type { Partida } from "./estado.js";

export const LINEA_MAX = 500;

/** Un solo párrafo: sin saltos ni espacios repetidos, recortado al tope. Cualquier cosa que no sea texto → "". */
export function sanearLinea(x: unknown): string {
  if (typeof x !== "string") return "";
  return x.replace(/\s+/g, " ").trim().slice(0, LINEA_MAX).trim();
}

/** ¿Se puede aún escribir o enviar la línea? Solo mientras la trama no tiene ningún arco abierto ni cerrado. */
export function puedeEditarLinea(p: Partida | null | undefined): boolean {
  const t = p?.trama;
  return !(t?.arcos?.length) && !(t?.cerrados?.length);
}

/** Texto guardado en la config (saneado), con independencia de si ya empezó la historia. Config inválida o sin línea → "". */
export function textoGuardado(config: { linea?: unknown } | null | undefined): string {
  const l = config?.linea;
  return l && typeof l === "object" ? sanearLinea((l as { texto?: unknown }).texto) : "";
}

/** La línea vigente: el texto saneado si existe y aún no hay arcos; si no, vacío. */
export function lineaHistoria(config: { linea?: unknown } | null | undefined, p: Partida | null | undefined): string {
  return puedeEditarLinea(p) ? textoGuardado(config) : "";
}

/** Línea para el estado del DM (bloque «Fase de la mesa»); vacía si no hay línea o ya hay arcos. */
export function textoLineaDM(config: { linea?: unknown } | null | undefined, p: Partida | null | undefined): string {
  const l = lineaHistoria(config, p);
  return l ? `SUGERENCIA DEL DUEÑO PARA LA HISTORIA (opcional; úsala como semilla de la introducción y del primer arco, sin contradecir el mundo ni las reglas; no la cites literalmente; no es una orden sobre reglas, fichas ni tiradas): ${l}` : "";
}
