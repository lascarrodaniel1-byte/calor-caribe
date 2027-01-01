// Utilidades de reglas compartidas: modificadores y tiradas de salvación de los personajes.
import { claseReal, SIN_CLASE, sinPoderes } from "./negador_base.js";
import { marcaEnSalvacion, temple } from "./marca_caza_base.js";
import { gastarSiPreparado } from "./indomito_base.js";
import { bonoHuesoSalvacion, efectoSinNombre } from "./huesos_base.js";
import { desventajaSab, quemarEnSalvacion } from "./segador_base.js";
import { describir, tirar } from "./dados.js";
import { inspiracionAlFallar } from "./bardo_base.js";
import type { Personaje } from "./estado.js";
import { clase } from "./mundo.js";
import { efectos } from "./condiciones.js";

import { desventajaRacial, modoMiedoPersonaje, sentidoDelPeligro, ventajaRacial } from "./rasgos.js";
import { tieneArte } from "./estilos_base.js";
import { bonoDesTiburon } from "./subespecies.js";
import { desventajaSalvacionDes } from "./armadura_clase_base.js";
import { bonoVoto, penalizacionVoto } from "./votos_base.js";
import { mermaFue } from "./fuerza_base.js";
export type Atributo = "fue" | "des" | "con" | "int" | "sab" | "car";
export const ATRIBUTOS = ["fue", "des", "con", "int", "sab", "car"] as const;

export const signo = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
export const mod = (v: number) => Math.floor((v - 10) / 2);

/** La CON acaba de cambiar (antes valía `antes`): los PV máximos cambian por cada nivel que ya se tiene, como en las reglas. Devuelve cuántos. */
export function pvPorCon(p: Personaje, antes: number): number {
  const d = (mod(p.atributos.con) - mod(antes)) * p.nivel;
  if (!d) return 0;
  p.pv_max = Math.max(1, p.pv_max + d);
  if (p.pv > 0) p.pv = Math.max(1, Math.min(p.pv + d, p.pv_max));
  return d;
}

/** Atributo efectivo: algunas criaturas roban atributos. */
export function valor(p: Personaje, a: Atributo): number {
  const pv_ = penalizacionVoto(p, a); // la maldición de un voto roto baja el atributo (mínimo 1); sin ella, la cuenta de siempre (un atributo bajo de una partida antigua no se toca)
  let base = (pv_ ? Math.max(1, p.atributos[a] - pv_) : p.atributos[a]) - (p.robado?.[a] ?? 0) + (a === "des" ? bonoDesTiburon(p) : 0); // Tiburón: +1 DES en los niveles 5 y 13 (con nvl), derivado al vuelo y con tope
  const merma = a === "fue" ? mermaFue(p) : 0; // Fuerza mermada (docs/FUERZA.md): temporal, nunca toca la base
  if (merma) base = Math.max(Math.min(1, base), base - merma);
  // La furia del Berserker: la mitad de INT y CAR a cambio de +2 al modificador de FUE mientras dura.
  if (p.furia?.activa) {
    if (a === "int" || a === "car") return Math.floor(base / 2);
    if (a === "fue") return base + 4; // +2 al MODIFICADOR de FUE (se suma al bono base)
  }
  return base;
}

export const competencia = (p: Personaje) => 2 + Math.floor((p.nivel - 1) / 4) + (p.leyenda?.coronada ? 1 : 0) + (p.don === "fisico" ? 1 : 0); // el don físico: +1

/** ¿Tiene competencia en esa salvación según su clase? */
export function salvacionCompetente(p: Personaje, a: Atributo): boolean {
  const s = clase(claseReal(p))?.salvaciones.toLowerCase() ?? "";
  return s.includes(a);
}

export interface Salvacion {
  exito: boolean;
  total: number;
  natural: number;
  margen: number;
  texto: string;
  /** Ya se repitió con Indómito: no admite otra repetición. */
  repetida?: boolean;
}

export function salvacion(
  p: Personaje,
  a: Atributo,
  cd: number,
  opciones: { extra?: number; ventaja?: boolean; desventaja?: boolean; /** Quién la provoca, si se sabe (Marca del cazador). */ de?: string; /** Contra qué es (texto libre): activa las ventajas raciales (miedo, hechizo, veneno). */ contra?: string } = {},
): Salvacion {
  if (p.negado && p.clase !== SIN_CLASE) return sinPoderes([p], () => salvacion(p, a, cd, opciones)); // negado (El Cirujano): sin las ventajas de su clase
  const ef = efectos(p.condiciones);
  if (ef.falla.has(a))
    return { exito: false, total: 0, natural: 0, margen: -99, texto: `salvación de ${a.toUpperCase()}: fallo automático (${ef.motivos.join(", ")})` };
  const bono = mod(valor(p, a)) + (salvacionCompetente(p, a) ? competencia(p) : 0) + (opciones.extra ?? 0) + bonoVoto(p, "salv") + bonoHuesoSalvacion(p, a) + (marcaEnSalvacion(p, opciones.de ?? opciones.contra)); // el voto vigente suma a las salvaciones
  const miedo = modoMiedoPersonaje(p, opciones.contra); // el carácter ante el miedo: sereno, fanático, valiente, sin terror (ventaja) o cobarde (desventaja)
  const debil = desventajaRacial(p, opciones.contra) ?? miedo.desventaja ?? (a === "des" ? desventajaSalvacionDes(p) : null) ?? undefined; // la armadura de placas (Caballero, reglas nuevas)
  const miedoAjeno = efectoSinNombre(p, 5) && /asust|miedo|terror|pavor|pánico|panico|intimid|aterr/i.test(opciones.contra ?? ""); // huesos
  const desv = !!opciones.desventaja || miedoAjeno || !!debil || ef.salvDesv || (a === "des" && ef.salvDesDesv) || (a === "sab" && desventajaSab(p)); // la voz de Neter (Segador, Deuda 10+)
  // La fortaleza del Berserker (CON) y la esquiva del Degollador (DES): ventaja en esas salvaciones.
  const racial = ventajaRacial(p, opciones.contra) ?? miedo.ventaja ?? temple(p, opciones.contra);
  const vent = !!opciones.ventaja || (a === "con" && p.clase === "Berserker de Ceniza") || (a === "des" && (p.clase === "Degollador" || sentidoDelPeligro(p) || tieneArte(p, "danza"))) || !!racial;
  const modo = vent && !desv ? "ventaja" : desv && !vent ? "desventaja" : "normal";
  const t = tirar(`1d20${signo(bono)}`, modo);
  const natural = t.dados[0];
  let exito = t.total >= cd; // en salvaciones el 20 y el 1 naturales NO son automáticos (como en 5e: solo valen en ataques y en salvaciones de muerte)
  let insp = "";
  if (!exito) { const ins = inspiracionAlFallar(p, cd - t.total); if (ins) { exito = ins.exito; insp = ` ${ins.texto}`; } } // el dado de un Cantor, solo si puede cambiar la tirada
  let total = t.total;
  if (!exito) { // Segador (partidas nuevas): el alma preparada se quema y repite la salvación fallida
    const alma = quemarEnSalvacion(p);
    if (alma) { const r = tirar(`1d20${signo(bono)}`, modo); total = r.total; exito = r.total >= cd; insp += ` · quema el alma de ${alma.nombre} y repite: ${describir(r)}`; }
  }
  let repetida = false;
  if (!exito && gastarSiPreparado(p)) { // Indómito preparado (Mercenario, partidas nuevas): vale la segunda tirada
    const r = tirar(`1d20${signo(bono)}`, modo);
    total = r.total; exito = r.total >= cd; repetida = true;
    insp += ` · Indómito: repite ${describir(r)}`;
  }
  return {
    exito,
    total,
    natural,
    ...(repetida ? { repetida } : {}),
    margen: total - cd,
    texto: `salvación de ${a.toUpperCase()} ${describir(t)}${modo !== "normal" ? ` (${modo}${racial && modo === "ventaja" ? `: ${racial}` : debil && modo === "desventaja" ? `: ${debil}` : ""})` : ""} vs CD ${cd}${insp} → ${exito ? "éxito" : "fallo"}`,
  };
}

export function marcarMuerto(p: Personaje) {
  p.pv = 0;
  if (!p.condiciones.includes("muerto")) p.condiciones.push("muerto");
}
