// Jefes parlantes (Criatura.trato; plantilla en docs/JEFES.md): la parte DINÁMICA. Los datos están en tratos_datos.ts y el formato de la ficha
// completa, en bestiario.ts. Aquí: en qué fase (por PV) y peldaño está el jefe, qué semillas de frase le quedan sin usar (para no repetirse),
// el autorrelleno de su PNJ (voz y lo que quiere salen de la ficha) y el aviso, una sola vez, al entrar en una fase nueva (patrón de cabezas.ts).
import { criaturaDelCatalogo, SITUACIONES, textoSemilla, type Criatura, type EstadoJefe, type Semilla, type Situacion, type Trato } from "./bestiario.js";
import type { Partida } from "./estado.js";
import type { Pnj } from "./narrativa.js";

const plano = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
/** Las palabras que cuentan al comparar una frase con una semilla (4 letras o más, sin tildes). */
const palabras = (t: string): string[] => plano(t).split(/[^a-z0-9ñ]+/).filter((w) => w.length >= 4);
const clave = (t: string) => plano(t).replace(/[^a-z0-9ñ]+/g, " ").trim().slice(0, 60);
/** Tope de semillas ya usadas que se recuerdan por PNJ. */
const MAX_USADAS = 40;
/** Cuántas semillas se enseñan por turno (≈ 100 tokens). */
const MAX_SEMILLAS = 3;

/** La criatura del catálogo que corresponde a un nombre y su trato (si lo tiene). */
export function tratoDe(nombre: string): { c: Criatura; t: Trato } | undefined {
  const c = criaturaDelCatalogo(nombre);
  return c?.trato ? { c, t: c.trato } : undefined;
}

/** El jefe en escena que es esa criatura del catálogo (para ver sus PV), si está. */
const jefeDe = (partida: Partida, c: Criatura): EstadoJefe | undefined => Object.values(partida.jefes ?? {}).find((j) => j.pv > 0 && (j.definicion === c || criaturaDelCatalogo(j.definicion.nombre) === c));

const pctPv = (j?: EstadoJefe): number => (j && j.pv_max > 0 ? Math.max(0, Math.min(100, (100 * j.pv) / j.pv_max)) : 100);

/** La fase en que está: la de menor `hasta` que cubre su % de PV. */
export function faseDe(t: Trato, pct: number): Trato["fases"][number] {
  return [...t.fases].filter((f) => pct <= f.hasta).sort((a, b) => a.hasta - b.hasta)[0] ?? t.fases[0];
}

/** El peldaño en que está: el que el DM puso en la actitud del PNJ (si cita su nombre), nunca por debajo del mínimo de la fase. */
export function peldanoDe(t: Trato, fase: Trato["fases"][number], actitud = ""): Trato["peldanos"][number] {
  const suelo = Math.max(0, t.peldanos.findIndex((x) => x.nombre === fase.peldano));
  const a = plano(actitud);
  const dicho = a ? t.peldanos.findIndex((x) => a.includes(plano(x.nombre))) : -1;
  return t.peldanos[dicho >= 0 ? Math.max(dicho, suelo) : suelo];
}

const usada = (p: Pnj | undefined, texto: string): boolean => !!p && ((p.usadas ?? []).includes(clave(texto)) || p.dicho.some((d) => clave(d) === clave(texto)));

/** Anota las semillas que el PNJ acaba de decir (aunque las haya parafraseado): una semilla cuenta como usada si dos de cada tres de sus palabras están en lo dicho. */
export function marcarSemillasUsadas(t: Trato, p: Pnj, dijo: string): void {
  const dichas = new Set(palabras(dijo));
  const todas: Semilla[] = [...SITUACIONES.flatMap((k) => t.dichos[k] ?? [])];
  for (const s of todas) {
    const texto = textoSemilla(s), ws = palabras(texto);
    if (ws.length < 3 || usada(p, texto)) continue;
    if (ws.filter((w) => dichas.has(w)).length / ws.length >= 2 / 3) (p.usadas ??= []).push(clave(texto));
  }
  if (p.usadas && p.usadas.length > MAX_USADAS) p.usadas.splice(0, p.usadas.length - MAX_USADAS);
}

/** Hasta 3 semillas aún no usadas, de las situaciones que tocan (combate, final, conversación) y válidas en esta fase y este peldaño; las marcadas para la fase, primero. */
export function semillasLibres(t: Trato, p: Pnj | undefined, fase: string, peldano: string, orden: Situacion[], max = MAX_SEMILLAS): string[] {
  const valida = (s: Semilla) => typeof s === "string" || ((!s.fase || s.fase === fase) && (!s.peldano || s.peldano === peldano));
  const marcada = (s: Semilla) => typeof s !== "string" && (s.fase === fase || s.peldano === peldano);
  const out: string[] = [];
  for (const k of orden) {
    const s = (t.dichos[k] ?? []).filter((x) => valida(x) && !usada(p, textoSemilla(x))).sort((a, b) => Number(marcada(b)) - Number(marcada(a)))[0];
    if (s) out.push(textoSemilla(s));
    if (out.length >= max) break;
  }
  return out;
}

/** Las situaciones que tocan, por orden: en las últimas, la muerte; en combate, amenaza y sorpresa; si no, apertura y oferta. */
const situacionesQueTocan = (partida: Partida, pct: number): Situacion[] =>
  pct <= 25 ? ["muerte", "amenaza", "rendicion", "oferta"] : partida.combate ? ["amenaza", "sorpresa", "oferta", "rendicion"] : ["apertura", "oferta", "amenaza", "rendicion"];

/**
 * La línea de escena de un jefe parlante (la única parte del trato que viaja por turno): fase y peldaño vigentes, su voz de la fase y hasta tres semillas
 * sin usar. `conVoz`: la voz completa de la ficha, resumida (si el jefe ya está registrado como PNJ, su voz ya va en el bloque de PNJ).
 */
export function lineaTrato(partida: Partida, c: Criatura, p?: Pnj, conVoz = false): string {
  const t = c.trato;
  if (!t) return "";
  const j = jefeDe(partida, c), pct = pctPv(j);
  const fase = faseDe(t, pct), peldano = peldanoDe(t, fase, p?.actitud);
  const semillas = semillasLibres(t, p, fase.nombre, peldano.nombre, situacionesQueTocan(partida, pct));
  const resumen = t.voz.length > 150 ? `${t.voz.slice(0, 149).trimEnd()}…` : t.voz;
  return (
    `Trato — fase «${fase.nombre}»${fase.hasta < 100 ? ` (≤${fase.hasta} % PV)` : ""}, peldaño «${peldano.nombre}»: ${peldano.actitud}. Voz de la fase: ${fase.voz}${fase.aviso && fase.hasta < 100 ? ` ${fase.aviso}` : ""}` +
    (conVoz ? ` Voz: ${resumen}` : "") +
    (semillas.length ? ` Semillas sin usar (parafrasea; no las leas): ${semillas.map((x) => `«${x}»`).join(" ")}` : "")
  );
}

/** El bloque del jefe en el estado: su línea de escena, salvo que ya la lleve su PNJ en el bloque de PNJ (pasa `enBloquePnj`). */
export function lineaTratoEscena(partida: Partida, j: EstadoJefe, enBloquePnj: boolean): string {
  const c = criaturaDelCatalogo(j.definicion.nombre);
  if (!c?.trato || enBloquePnj) return "";
  return lineaTrato(partida, c, undefined, true);
}

/** Lo que se rellena solo al registrar un PNJ que es un jefe parlante del catálogo: su rol, su voz y lo que quiere salen de la ficha. */
export function datosDeFicha(nombre: string): { rol: string; voz: string; quiere: string } | undefined {
  const x = tratoDe(nombre);
  return x ? { rol: x.t.rol, voz: x.t.voz, quiere: x.t.quiere } : undefined;
}

/** La línea de trato que se añade al PNJ si es un jefe parlante del catálogo (vacía si no). */
export function textoTratoPnj(partida: Partida, p: Pnj): string {
  const x = tratoDe(p.nombre);
  return x ? lineaTrato(partida, x.c, p) : "";
}

/**
 * Un golpe acaba de herir a `j` (ya restado de sus PV): si cruza el umbral de una fase nueva de su trato, lo avisa UNA vez (el motor no
 * automatiza lo que cambia: lo lleva el DM, con la ficha de escena delante). Devuelve las líneas de aviso (vacío si no cambia de fase).
 */
export function avisarFases(j: EstadoJefe): string[] {
  const t = j.definicion.trato;
  if (!t || j.pv <= 0) return [];
  const pct = pctPv(j), vistas = (j.fasesAvisadas ??= []);
  const nuevas = t.fases.filter((f) => f.hasta < 100 && pct <= f.hasta && !vistas.includes(f.nombre)).sort((a, b) => b.hasta - a.hasta);
  for (const f of nuevas) vistas.push(f.nombre);
  return nuevas.map((f) => `🎭 ${j.nombre} entra en la fase «${f.nombre}» (≤${f.hasta} % de PV): ${f.voz}${f.aviso ? ` ${f.aviso}` : ""} (peldaño mínimo: ${f.peldano ?? "el actual"})`);
}
