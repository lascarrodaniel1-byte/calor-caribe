// Fuerza mermada (docs/FUERZA.md): pérdida TEMPORAL de puntos de Fuerza, guardada como cifra con su causa. Nunca toca
// `atributos.fue` (la puntuación base): `valor(p, "fue")` la resta al vuelo. Solo personajes jugadores de partidas con
// `reglas_fuerza` (lo escribe solo `nuevaPartida()`); sin él, nada de este módulo cambia nada. Módulo hoja (sin motor).
// Versión 2: cada pérdida va LIGADA a un estado visible y se va por completo en cuanto ese estado se quita (por la vía que sea):
// la cifra solo CUENTA mientras el estado está (`causasMerma`) y `purgarMerma` borra la que se quedó sin él. La versión 1 no cambia.
import type { Personaje } from "./estado.js";

export const VERSION_REGLAS_FUERZA = 2;
/** Estado que deja el drenaje de Fuerza de una criatura (versión 2). */
export const FUERZA_DRENADA = "fuerza drenada";
export const ASALTOS_POR_PUNTO = 3; // sangrando
export const TOPE_HEMORRAGIA = 6; // puntos como mucho por sangrado (el sangrado largo ya mata por PV)
export const FUE_DESMAYO = 3; // con FUE efectiva 3 o menos, cae
export const MERMA_ENFERMEDAD = { grave: 2, critica: 4 };
export const SIN_FUERZAS = "inconsciente (sin fuerzas)";

export type CausaGuardada = "hemorragia" | "debilitado" | "drenaje" | "hambre" | "sed";
export type CausaMerma = CausaGuardada | "enfermedad";
export type Mermada = Partial<Record<CausaGuardada, number>>;
const GUARDADAS: CausaGuardada[] = ["hemorragia", "debilitado", "drenaje", "hambre", "sed"];
export const NOMBRE_CAUSA: Record<CausaMerma, string> = { hemorragia: "hemorragia", debilitado: "debilitado", drenaje: "drenaje", hambre: "hambre", sed: "sed", enfermedad: "enfermedad" };

type ConMerma = Pick<Personaje, "condiciones" | "atributos" | "robado" | "mermada" | "reglas_fuerza">;
export const tieneReglasFuerza = (p: { reglas_fuerza?: number }): boolean => (p.reglas_fuerza ?? 0) >= 1;
/** Versión 2 o posterior: la merma va ligada a su estado. */
export const ligaEstado = (p: { reglas_fuerza?: number }): boolean => (p.reglas_fuerza ?? 0) >= 2;
const ESTADO_CAUSA: Record<CausaGuardada, RegExp> = { hemorragia: /^hemorragia/i, debilitado: /^debilitad[oa]/i, drenaje: /^fuerza drenada/i, hambre: /^fam[eé]lic/i, sed: /^deshidratad/i };
const conEstado = (p: { condiciones: string[] }, k: CausaGuardada): boolean => p.condiciones.some((c) => ESTADO_CAUSA[k].test(c));
const afecta = (p: ConMerma): boolean => tieneReglasFuerza(p) && !p.condiciones.includes("muerto");

/** La enfermedad grave o crítica no se acumula ni se guarda: vale mientras dura su condición. */
const porEnfermedad = (conds: string[]): number =>
  conds.some((c) => /^enfermedad cr[ií]tica:/i.test(c)) ? MERMA_ENFERMEDAD.critica : conds.some((c) => /^enfermedad grave:/i.test(c)) ? MERMA_ENFERMEDAD.grave : 0;

/** Puntos perdidos por cada causa (vacío sin el interruptor o si está muerto). */
export function causasMerma(p: ConMerma): [CausaMerma, number][] {
  if (!afecta(p)) return [];
  const liga = ligaEstado(p);
  // Versión 2: «debilitado» se deriva de su estado (1 mientras dure) y lo guardado solo cuenta si su estado sigue puesto.
  const out: [CausaMerma, number][] = GUARDADAS.filter((k) => (liga && k === "debilitado" ? conEstado(p, k) : (p.mermada?.[k] ?? 0) > 0 && (!liga || conEstado(p, k))))
    .map((k) => [k, liga && k === "debilitado" ? 1 : p.mermada![k]!]);
  const e = porEnfermedad(p.condiciones);
  if (e) out.push(["enfermedad", e]);
  return out;
}
export function mermaFue(p: ConMerma): number {
  const n = causasMerma(p).reduce((s, [, v]) => s + v, 0);
  return n && ligaEstado(p) ? Math.min(n, Math.max(0, p.atributos.fue - (p.robado?.fue ?? 0) - 1)) : n; // versión 2: la efectiva nunca baja de 1
}
export const textoCausas = (p: ConMerma): string => causasMerma(p).map(([k]) => NOMBRE_CAUSA[k]).join(", ");

/** «FUE 16 → 13 (hemorragia)», o "" sin pérdida. `v` = la FUE efectiva (`valor(p, "fue")`). */
export function rotuloFuerza(p: ConMerma, v: number): string {
  const m = mermaFue(p);
  return m ? `FUE ${v + m} → ${v} (${textoCausas(p)})` : "";
}

/** Resta `n` puntos por esa causa (la efectiva nunca baja de 1). Devuelve lo restado. */
export function mermar(p: ConMerma, causa: CausaGuardada, n: number): number {
  purgarMerma(p);
  if (!afecta(p) || n <= 0 || (ligaEstado(p) && !conEstado(p, causa))) return 0; // versión 2: sin estado no hay merma
  const hueco = p.atributos.fue - (p.robado?.fue ?? 0) - mermaFue(p) - 1;
  const x = Math.max(0, Math.min(n, hueco));
  if (x) (p.mermada ??= {})[causa] = (p.mermada[causa] ?? 0) + x;
  return x;
}

/** Un asalto sangrando: cada 3, −1 FUE (tope 6). El contador se conserva entre avances; `reiniciarSangrado` al detenerla. */
export function contarSangrado(p: Personaje): void {
  if (!afecta(p)) return;
  p.sangre_asaltos = (p.sangre_asaltos ?? 0) + 1;
  if (p.sangre_asaltos < ASALTOS_POR_PUNTO) return;
  p.sangre_asaltos = 0;
  if ((p.mermada?.hemorragia ?? 0) < TOPE_HEMORRAGIA) mermar(p, "hemorragia", 1);
}
export function reiniciarSangrado(p: Personaje): void {
  delete p.sangre_asaltos;
  if (ligaEstado(p)) borrar(p, "hemorragia"); // versión 2: detenida la hemorragia, vuelve toda
}

function borrar(p: ConMerma, k: CausaGuardada): void {
  if (!p.mermada) return;
  delete p.mermada[k];
  if (!Object.keys(p.mermada).length) delete p.mermada;
}

/** Versión 2: borra lo guardado cuyo estado ya no está, para que al volver a sufrirlo se empiece de cero. */
export function purgarMerma(p: ConMerma): void {
  if (!ligaEstado(p) || !p.mermada) return;
  for (const k of GUARDADAS) if (k === "debilitado" || !conEstado(p, k)) borrar(p, k);
}

const quitarDrenaje = (p: ConMerma): void => {
  p.condiciones = p.condiciones.filter((c) => !ESTADO_CAUSA.drenaje.test(c));
  borrar(p, "drenaje");
};

/** Versión 2: drena `n` puntos y deja el estado «fuerza drenada». Con la Fuerza ya en 1 (y sin drenaje previo) no deja nada. */
export function drenarFuerza(p: ConMerma, n: number): number {
  if (!afecta(p) || !ligaEstado(p)) return 0;
  const tenia = conEstado(p, "drenaje");
  if (!tenia) p.condiciones.push(FUERZA_DRENADA);
  const x = mermar(p, "drenaje", n);
  if (!x && !tenia) quitarDrenaje(p);
  return x;
}

/** Sufre «debilitado» (también si ya lo tenía): −1 FUE, una sola vez por instante (`marca`: hora y asalto). */
export function sufrirDebilitado(p: Personaje, marca: string): void {
  if (!afecta(p) || ligaEstado(p) || p.debil_marca === marca) return;
  p.debil_marca = marca;
  mermar(p, "debilitado", 1);
}

/** ¿Sigue activo lo que causó esa pérdida (hambre o sed)? Entonces el descanso no la devuelve. */
const sigueActiva = (p: ConMerma, k: CausaGuardada): boolean =>
  (k === "hambre" && p.condiciones.some((c) => /^famélic|^famelic/i.test(c))) || (k === "sed" && p.condiciones.some((c) => /^deshidratad/i.test(c)));

/** Descanso corto: +1. Descanso largo: todo, salvo el hambre o la sed que sigan activas (la enfermedad se va al curarse). Sangrando, nada. */
export function recuperarFuerza(p: Personaje, tipo: "corto" | "largo"): void {
  if (!afecta(p) || p.condiciones.some((c) => /^hemorragia/i.test(c))) return;
  if (ligaEstado(p)) {
    // Versión 2: lo demás se va al quitarse su estado. El descanso largo cierra el drenaje; el corto devuelve 1 punto del que siga.
    if (tipo === "largo") quitarDrenaje(p);
    else if (conEstado(p, "drenaje") && (p.mermada?.drenaje ?? 0) > 0 && !--p.mermada!.drenaje!) quitarDrenaje(p);
    purgarMerma(p);
    return;
  }
  if (!p.mermada) return;
  for (const k of GUARDADAS) {
    if (!(p.mermada[k]! > 0) || sigueActiva(p, k)) continue;
    if (tipo === "corto") { if (!--p.mermada[k]!) delete p.mermada[k]; break; }
    delete p.mermada[k];
  }
  if (!Object.keys(p.mermada).length) delete p.mermada;
}
