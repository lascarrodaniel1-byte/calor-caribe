// Lo que dice cuánto dura, dura eso. Un «asustado (1 asalto)», un «paralizado 1 minuto» de la ficha de una criatura o la arena en los ojos de un golpe
// sucio se quedaban puestos hasta que el DM se acordaba de quitarlos, y con ellos la desventaja (o el turno perdido). Aquí se lee el plazo del propio
// texto y el programa los quita. Los estados por tipo de daño llevan su cuenta aparte (estados.ts). Vale en todas las partidas: es una corrección.
import { reconocer } from "./condiciones.js";
import type { Partida } from "./estado.js";

export interface Plazo {
  nombre: string;
  /** El texto con el que está en la lista de condiciones. */
  texto: string;
  /** Último asalto en que vale (en combate). */
  hasta?: number;
  /** Segundos de reloj que le quedan (minutos, horas y días; y los asaltos puestos fuera de combate). */
  seg?: number;
}

/** Lo que lleva su propia cuenta o solo acaba si alguien lo suelta, lo cura o lo saca. */
const CON_SU_CUENTA = /^(?:tragad|agarrad|apresad|sometid|enterrad|enfermedad|agotamiento|hemorragia|muert|fuerza drenada|en el agua|sumergid|bajo el canto|negad|marcad|apagad|estable|con hambre|famélic|con sed|deshidratad|piel reseca)/i;
const SU_TURNO = /\bhasta (?:el )?(?:(?:final|fin) de )?su (?:pr[oó]ximo|siguiente) turno\b|\bpierde su (?:pr[oó]ximo|siguiente) turno\b|\(1 turno\)/i;
const TURNO_AJENO = /\bhasta (?:el )?(?:final|fin) del (?:pr[oó]ximo|siguiente) turno del?\b/i;
const CUANTO = /(?<![\w.])(\d{1,3}) (asalto|minuto|hora|d[ií]a)s?\b/i;
const SEGUNDOS: Record<string, number> = { minuto: 60, hora: 3600, dia: 86400 };

/** Lo que dice el texto: asaltos (`propio`: cuenta por el turno de quien lo sufre) o segundos. Sin plazo claro, undefined. */
export function plazoDe(texto: string): { asaltos: number; propio: boolean } | { seg: number } | undefined {
  if (CON_SU_CUENTA.test(texto)) return undefined;
  if (TURNO_AJENO.test(texto)) return { asaltos: 1, propio: false };
  if (SU_TURNO.test(texto)) return { asaltos: 1, propio: true };
  const m = CUANTO.exec(texto);
  if (!m) return undefined;
  const n = Number(m[1]), u = m[2].toLowerCase().replace("í", "i");
  return u === "asalto" ? { asaltos: n, propio: true } : { seg: n * SEGUNDOS[u] };
}

const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Las listas de condiciones de todos, con la forma de cambiarlas. */
function listas(partida: Partida): { nombre: string; lista: string[] }[] {
  return [...Object.values(partida.personajes).filter((p) => !p.condiciones.includes("muerto")).map((p) => ({ nombre: p.nombre, lista: p.condiciones })),
    ...Object.values(partida.jefes).map((j) => ({ nombre: j.nombre, lista: j.condiciones ?? [] })),
    ...Object.values(partida.combate?.pnj ?? {}).map((n) => ({ nombre: n.nombre, lista: n.condiciones ?? [] }))];
}

/** Último asalto en que vale: si quien lo sufre aún tiene que actuar en este asalto, este ya cuenta. */
function ultimoAsalto(partida: Partida, d: { asaltos: number; propio: boolean }, nombre: string, autor: string | undefined): number {
  const c = partida.combate!;
  if (!d.propio) return c.ronda + d.asaltos;
  const puesto = (n: string) => c.orden.findIndex((o) => igual(o.nombre, n));
  const ia = autor ? puesto(autor) : -1, ib = puesto(nombre);
  const t = Object.entries(c.turnos ?? {}).find(([k]) => igual(k, nombre))?.[1];
  const pendiente = ia >= 0 && ib >= 0 && ia !== ib ? ia < ib : !(t && (t.ataques || t.habilidad || t.adicional));
  return c.ronda + d.asaltos - (pendiente ? 1 : 0);
}

/** Apunta el plazo de lo recién puesto (y de lo que ya estaba en partidas de antes) y olvida el de lo que ya no está. `renueva`: lo que acaba de volver a ponerse. */
function apuntar(partida: Partida, autor: string | undefined, renueva: string): void {
  const reg = partida.plazos ?? [], todas = listas(partida);
  const queda = reg.filter((x) => todas.some((l) => igual(l.nombre, x.nombre) && l.lista.includes(x.texto)));
  for (const { nombre, lista } of todas) for (const texto of lista) {
    const ya = queda.find((x) => igual(x.nombre, nombre) && x.texto === texto);
    if (ya && !(renueva.includes(nombre) && renueva.includes(texto))) continue;
    if (partida.estadosDano?.some((e) => igual(e.nombre, nombre) && e.texto === texto)) continue;
    const d = plazoDe(texto);
    if (!d) continue;
    const nuevo: Plazo = { nombre, texto, ...("seg" in d ? { seg: d.seg } : partida.combate ? { hasta: ultimoAsalto(partida, d, nombre, autor) } : { seg: d.asaltos * 6 }) };
    if (ya) { ya.hasta = nuevo.hasta; ya.seg = nuevo.seg; } else queda.push(nuevo);
  }
  if (queda.length) partida.plazos = queda; else delete partida.plazos;
}

function vencer(partida: Partida, vencido: (x: Plazo) => boolean): string[] {
  const out: string[] = [];
  for (const x of (partida.plazos ?? []).filter(vencido)) {
    for (const { nombre, lista } of listas(partida)) {
      if (!igual(nombre, x.nombre) || !lista.includes(x.texto)) continue;
      lista.splice(0, lista.length, ...lista.filter((c) => c !== x.texto));
      const corto = x.texto.replace(/\s*\([^()]*\)/g, "").replace(CUANTO, "").replace(SU_TURNO, "").replace(TURNO_AJENO, "").split(/[:;]/)[0].trim();
      out.push(`⏱ ${nombre} ya no está ${reconocer(x.texto)?.nombre ?? (corto || x.texto)}: se cumple su plazo.`);
    }
  }
  if (out.length) { partida.plazos = partida.plazos!.filter((x) => !vencido(x)); if (!partida.plazos.length) delete partida.plazos; }
  return out;
}

/** Al abrir un asalto: se va lo que solo duraba hasta el anterior. */
export function vencerAsalto(partida: Partida): string[] {
  const r = partida.combate?.ronda;
  return r === undefined ? [] : vencer(partida, (x) => x.hasta !== undefined && x.hasta < r);
}

const QUE_PONEN = new Set(["condicion", "habilidad_criatura", "accion_guarida", "guarida", "maniobra", "modificar_personaje", "usar_recurso", "lanzar_hechizo"]);

/** Tras cada acción: corre el reloj de los plazos largos y se apuntan los nuevos. `segundos`: lo que ha avanzado el reloj. */
export function revisarPlazos(partida: Partida, nombre: string, entrada: unknown, segundos: number, texto: string): string[] {
  const d = entrada as Record<string, unknown> | null;
  const quien = [d?.atacante, d?.criatura, d?.quien].find((x): x is string => typeof x === "string");
  if (segundos > 0) for (const x of partida.plazos ?? []) if (x.seg !== undefined) x.seg -= segundos;
  const out = vencer(partida, (x) => (x.seg !== undefined ? x.seg <= 0 : !partida.combate));
  apuntar(partida, quien, QUE_PONEN.has(nombre) ? texto : "");
  return out;
}
