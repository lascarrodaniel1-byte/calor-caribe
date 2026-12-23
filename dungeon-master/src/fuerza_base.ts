// Fuerza mermada (docs/FUERZA.md): pérdida TEMPORAL de puntos de Fuerza, guardada como cifra con su causa. Nunca toca
// `atributos.fue` (la puntuación base): `valor(p, "fue")` la resta al vuelo. Solo personajes jugadores de partidas con
// `reglas_fuerza` (lo escribe solo `nuevaPartida()`); sin él, nada de este módulo cambia nada. Módulo hoja (sin motor).
import type { Personaje } from "./estado.js";

export const VERSION_REGLAS_FUERZA = 1;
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
const afecta = (p: ConMerma): boolean => tieneReglasFuerza(p) && !p.condiciones.includes("muerto");

/** La enfermedad grave o crítica no se acumula ni se guarda: vale mientras dura su condición. */
const porEnfermedad = (conds: string[]): number =>
  conds.some((c) => /^enfermedad cr[ií]tica:/i.test(c)) ? MERMA_ENFERMEDAD.critica : conds.some((c) => /^enfermedad grave:/i.test(c)) ? MERMA_ENFERMEDAD.grave : 0;

/** Puntos perdidos por cada causa (vacío sin el interruptor o si está muerto). */
export function causasMerma(p: ConMerma): [CausaMerma, number][] {
  if (!afecta(p)) return [];
  const out: [CausaMerma, number][] = GUARDADAS.filter((k) => (p.mermada?.[k] ?? 0) > 0).map((k) => [k, p.mermada![k]!]);
  const e = porEnfermedad(p.condiciones);
  if (e) out.push(["enfermedad", e]);
  return out;
}
export const mermaFue = (p: ConMerma): number => causasMerma(p).reduce((n, [, v]) => n + v, 0);
export const textoCausas = (p: ConMerma): string => causasMerma(p).map(([k]) => NOMBRE_CAUSA[k]).join(", ");

/** «FUE 16 → 13 (hemorragia)», o "" sin pérdida. `v` = la FUE efectiva (`valor(p, "fue")`). */
export function rotuloFuerza(p: ConMerma, v: number): string {
  const m = mermaFue(p);
  return m ? `FUE ${v + m} → ${v} (${textoCausas(p)})` : "";
}

/** Resta `n` puntos por esa causa (la efectiva nunca baja de 1). Devuelve lo restado. */
export function mermar(p: ConMerma, causa: CausaGuardada, n: number): number {
  if (!afecta(p) || n <= 0) return 0;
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
export const reiniciarSangrado = (p: Personaje): void => { delete p.sangre_asaltos; };

/** Sufre «debilitado» (también si ya lo tenía): −1 FUE, una sola vez por instante (`marca`: hora y asalto). */
export function sufrirDebilitado(p: Personaje, marca: string): void {
  if (!afecta(p) || p.debil_marca === marca) return;
  p.debil_marca = marca;
  mermar(p, "debilitado", 1);
}

/** ¿Sigue activo lo que causó esa pérdida (hambre o sed)? Entonces el descanso no la devuelve. */
const sigueActiva = (p: ConMerma, k: CausaGuardada): boolean =>
  (k === "hambre" && p.condiciones.some((c) => /^famélic|^famelic/i.test(c))) || (k === "sed" && p.condiciones.some((c) => /^deshidratad/i.test(c)));

/** Descanso corto: +1. Descanso largo: todo, salvo el hambre o la sed que sigan activas (la enfermedad se va al curarse). Sangrando, nada. */
export function recuperarFuerza(p: Personaje, tipo: "corto" | "largo"): void {
  if (!afecta(p) || !p.mermada || p.condiciones.some((c) => /^hemorragia/i.test(c))) return;
  for (const k of GUARDADAS) {
    if (!(p.mermada[k]! > 0) || sigueActiva(p, k)) continue;
    if (tipo === "corto") { if (!--p.mermada[k]!) delete p.mermada[k]; break; }
    delete p.mermada[k];
  }
  if (!Object.keys(p.mermada).length) delete p.mermada;
}
