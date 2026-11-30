// Runas de forja del Enano de Karak-Dûm (docs/BALANCE.md §25; TODO PROPUESTA A CONFIRMAR). Datos y funciones puras SIN dependencias del motor (patrón de resistencia_objeto.ts):
// las usan rasgos.ts (protección de la runa de armadura), combate.ts (el dado extra de la runa de arma), estado.ts (ficha) y la acción `grabar_runa` (runas_forja.ts).
//  · El Enano graba una runa en un arma o una armadura (1 hora de trabajo; el motor la cobra en el reloj y gasta 1 «Mena de hierro», 4 po).
//  · Una runa activa a la vez desde el nivel nvl(5) y dos desde el nvl(9).
//  · ARMA: un solo dado extra por golpe (1d4, nunca más) de fuego, frío, eléctrico o contundente, con su estado por daño. Dos runas en el mismo arma NO se acumulan (solo cuenta la primera).
//  · ARMADURA: protección leve a un tipo (−2 por golpe y ventaja en la salvación del estado: la regla de las prendas de material; no suma a una resistencia completa).
import type { TipoDano } from "./danos.js";
import { nvl } from "./niveles.js";

export const NIVEL_RUNA_1 = 5, NIVEL_RUNA_2 = 9;
/** Dado extra de una runa de arma (siempre uno solo por golpe). */
export const DADO_RUNA = "1d4";
/** Material barato del catálogo de tesoro que gasta cada runa (4 po, abunda en Karak-Dûm) y horas de trabajo. */
export const MATERIAL_RUNA = "Mena de hierro";
export const HORAS_RUNA = 1;
/** Atenuación medida (BALANCE §25): el estado de una runa de arma solo lo deja un fallo GRAVE de la salvación (por 5 o más o crítico). Ponerlo en false devuelve el estado con cualquier fallo (+10 a +19 de daño neto frente al Ogro). */
export const SOLO_GRAVE_RUNA = false;
/** Atenuación medida (BALANCE §25): cada runa prueba su estado UNA sola vez por víctima y combate (con la salvación de cualquier fallo). El dado de daño sí se suma en todos los golpes. */
export const UNA_PRUEBA_RUNA = true;
/** Runas activas a la vez según el nivel real (0 / 1 / 2). */
export const runasMax = (nivel: number): number => (nivel >= nvl(NIVEL_RUNA_2) ? 2 : nivel >= nvl(NIVEL_RUNA_1) ? 1 : 0);

export interface RunaDef {
  id: "fuego" | "frio" | "rayo" | "piedra";
  nombre: string;
  /** Tipo canónico del dado extra en un arma. */
  tipo: TipoDano;
  /** Qué deja en el arma (estado por daño) y qué tipo protege en una armadura (la piedra no protege de nada elemental). */
  estado: string;
  protege?: TipoDano;
}
export const RUNAS_FORJA: readonly RunaDef[] = [
  { id: "fuego", nombre: "Runa de fuego", tipo: "fuego", estado: "quemado (salvación de DES)", protege: "fuego" },
  { id: "frio", nombre: "Runa de frío", tipo: "frío", estado: "ralentizado (salvación de CON; paralizado breve si falla por 5 o más)", protege: "frío" },
  { id: "rayo", nombre: "Runa de rayo", tipo: "eléctrico", estado: "ralentizado y, si falla por 5 o más o hay crítico, paralizado breve (salvación de CON)", protege: "eléctrico" },
  { id: "piedra", nombre: "Runa de piedra", tipo: "contundente", estado: "derribado (salvación de FUE)" },
];
const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
export const buscarRuna = (t: string | undefined): RunaDef | undefined => { const k = sinTildes(t ?? "").replace(/^runa( de)?\s*/, ""); return RUNAS_FORJA.find((r) => r.id === k || sinTildes(r.nombre).endsWith(` ${k}`)); };

/** Una runa grabada: el nombre del objeto (sin [O#]), qué runa y si es de arma (si no, de armadura). Vive en `Personaje.runas_forja` (opcional). */
export interface RunaGrabada { objeto: string; runa: RunaDef["id"]; arma: boolean }

export const limpiaNombre = (t: string): string => sinTildes(t.replace(/\[O\d+\]/g, "")).replace(/\s*\(\d+\)\s*$/, "").trim();
const ARMADURA = /cota|coraza|peto|brigantina|gambes|placas|armadura|arnes|malla|cuero|escudo|casco/;
export const esObjetoArmadura = (t: string): boolean => ARMADURA.test(sinTildes(t));

type ConRunas = { raza: string; inventario: readonly string[]; runas_forja?: RunaGrabada[]; nivel: number };
/** Las runas que valen ahora: del Enano, con el objeto aún en el inventario y hasta el máximo de su nivel. */
export function runasActivas(p: ConRunas): RunaGrabada[] {
  if (p.raza !== "Enano de Karak-Dûm" || !p.runas_forja?.length) return [];
  return p.runas_forja.filter((r) => p.inventario.some((x) => limpiaNombre(x).includes(r.objeto))).slice(0, runasMax(p.nivel));
}
/** La runa de arma que lleva el arma con la que se ataca (la primera; dos runas en la misma arma no se suman). */
export function runaDeArma(p: ConRunas, arma: string | undefined): RunaDef | undefined {
  if (!arma) return undefined;
  const a = limpiaNombre(arma);
  const r = runasActivas(p).find((x) => x.arma && (a.includes(x.objeto) || x.objeto.includes(a)));
  return r ? buscarRuna(r.runa) : undefined;
}
/** Protecciones leves de las runas de armadura (tipo protegido y objeto). */
export const proteccionesRunas = (p: ConRunas): { tipo: TipoDano; fuente: string }[] =>
  runasActivas(p).filter((x) => !x.arma).flatMap((x) => { const d = buscarRuna(x.runa); return d?.protege ? [{ tipo: d.protege, fuente: `${d.nombre} (${x.objeto})` }] : []; });
/** Línea de ficha. */
export function textoRunasForja(p: ConRunas): string {
  if (p.raza !== "Enano de Karak-Dûm" || p.nivel < nvl(NIVEL_RUNA_1)) return "";
  const l = runasActivas(p).map((x) => `${buscarRuna(x.runa)?.nombre.toLowerCase()} en ${x.objeto} (${x.arma ? `+${DADO_RUNA}` : "protección leve"})`);
  return `  Runas de forja ${l.length}/${runasMax(p.nivel)}${l.length ? `: ${l.join(", ")}` : ""}`;
}
