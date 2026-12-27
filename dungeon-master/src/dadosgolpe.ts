// Dados de golpe (PHB 2014): uno por nivel, del dado de golpe de la clase. El descanso LARGO devuelve todos los PV y la mitad de los dados
// (mínimo 1); en un descanso CORTO el personaje gasta los que quiera: cada uno tira su dado + mod. de CON (mínimo 1) sin pasar de pv_max.
// Solo los personajes jugadores: los PNJ y las criaturas no los usan (los lleva el DM). `dg_gastados` ausente = tiene todos (partidas antiguas).
import { conDios, CURA_NETER } from "./huesos_base.js";
import { tirar } from "./dados.js";
import type { Personaje } from "./estado.js";
import { clase } from "./mundo.js";
import { mod, valor } from "./reglas.js";

/** Caras del dado de golpe de la clase del personaje. */
export const caraDeGolpe = (p: Personaje): number => clase(p.clase)?.dadoGolpe ?? 8;
/** Dados gastados (acotados a [0, nivel]). */
export const dgGastados = (p: Personaje): number => Math.min(p.nivel, Math.max(0, Math.floor(p.dg_gastados ?? 0)));
/** Dados que le quedan. */
export const dgRestantes = (p: Personaje): number => p.nivel - dgGastados(p);

/** Devuelve hasta `n` dados gastados; devuelve cuántos recuperó. */
export function recuperarDados(p: Personaje, n: number): number {
  const antes = dgGastados(p);
  const rec = Math.min(antes, Math.max(0, n));
  if (rec) p.dg_gastados = antes - rec;
  if (!p.dg_gastados) delete p.dg_gastados;
  return rec;
}

/** Descanso largo: la mitad de los dados totales (mínimo 1). */
export const dadosDelLargo = (p: Personaje): number => Math.max(1, Math.floor(p.nivel / 2));

/** Gasta `cantidad` dados en un descanso corto: tira cada uno (+ mod. de CON, mín. 1 por dado) y cura con el tope de PV máximos. */
export function gastarDados(p: Personaje, cantidad: number): string {
  if (p.condiciones.includes("muerto") || p.pv <= 0) throw new Error(`${p.nombre} está a 0 PV o muerto: no puede gastar dados de golpe.`);
  const quedan = dgRestantes(p);
  if (cantidad < 1) throw new Error("Hay que gastar al menos un dado de golpe.");
  if (cantidad > quedan) throw new Error(`${p.nombre} solo tiene ${quedan} dado(s) de golpe (d${caraDeGolpe(p)}); pide ${cantidad}.`);
  const c = caraDeGolpe(p), m = mod(valor(p, "con")), antes = p.pv;
  const partes: string[] = [];
  let usados = 0;
  for (let i = 0; i < cantidad; i++) {
    if (p.pv >= p.pv_max) break; // no se gasta un dado que no puede curar
    const t = tirar(`1d${c}`);
    const cura = Math.max(1, t.total + m) + (conDios(p, "neter") ? CURA_NETER : 0);
    p.pv = Math.min(p.pv_max, p.pv + cura);
    partes.push(`${t.total}${m ? (m > 0 ? `+${m}` : `${m}`) : ""}`);
    usados++;
  }
  if (usados) p.dg_gastados = dgGastados(p) + usados;
  return `${p.nombre} gasta ${usados} dado(s) de golpe (d${c}${m ? ` ${m > 0 ? "+" : ""}${m} CON` : ""}): [${partes.join(", ") || "ninguno: ya está al máximo"}] → +${p.pv - antes} PV (${p.pv}/${p.pv_max}).${usados && conDios(p, "neter") ? ` 🌾 Incluye +${CURA_NETER} por dado de la astilla de Neter.` : ""} Dados de golpe: ${dgRestantes(p)}/${p.nivel}.`;
}

export const textoDadosGolpe = (p: Personaje): string => `  Dados de golpe: ${dgRestantes(p)}/${p.nivel} (d${caraDeGolpe(p)}; descanso corto: los gasta; largo: recupera la mitad)`;
