// Trasfondo y ganchos de los personajes (docs/TRAMAS.md «Trasfondo y ganchos»; PROPUESTA A CONFIRMAR): el DM arma las tramas también con el pasado de cada jugador.
// INTERRUPTOR POR PARTIDA `reglas_trasfondo` (solo `nuevaPartida()` lo escribe): sin él, nada de esto existe (ni campos, ni notas, ni líneas en el estado).
// Todo es INTERNO del DM: nunca sale en la ficha pública, en los avisos de la mesa ni en la narración. Módulo puro: solo importa TIPOS del motor.
import type { Partida, Personaje } from "./estado.js";
import type { Arco } from "./narrativa.js";

export const VERSION_REGLAS_TRASFONDO = 1;
export const reglasTrasfondo = (x?: { reglas_trasfondo?: number }): boolean => (x?.reglas_trasfondo ?? 0) >= 1;

export const TIPOS_GANCHO = ["persona", "deuda", "enemigo", "secreto", "meta", "lugar"] as const;
export type TipoGancho = (typeof TIPOS_GANCHO)[number];
/** Un punto de la historia del personaje que el DM puede tocar con una trama (una persona, una deuda, un enemigo, un secreto, una meta o un lugar). */
export interface Gancho {
  id: string;
  tipo: TipoGancho;
  texto: string;
  /** Cuántas veces se ha tocado con un arco o una escena. */
  usado?: number;
  /** Último paso de la secuencia (`secuencia.total`) en que se tocó. */
  ultimo?: number;
  /** Cómo acabó el último arco que lo tocó (cerrar_arco), para no contradecirlo ni repetirlo. */
  resuelto?: string;
}
export type EntradaGancho = string | { tipo?: TipoGancho; texto: string };
export interface DatosGancho {
  accion: "añadir" | "anadir" | "usar" | "ver" | "trasfondo";
  quien?: string;
  texto?: string;
  tipo?: TipoGancho;
  gancho?: string;
  nota?: string;
}

export const MAX_GANCHOS = 6;
const MAX_TRASFONDO = 600;
const MIN_GANCHO = 12;
const recorta = (x: string, n: number) => { const v = x.replace(/\s+/g, " ").trim(); return v.length > n ? v.slice(0, n - 1).trimEnd() + "…" : v; };
const plano = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const vivos = (partida: Partida): Personaje[] => Object.values(partida.personajes).filter((p) => !p.condiciones.includes("muerto"));
const paso = (partida: Partida): number => partida.secuencia?.total ?? 0;

/** El personaje por nombre o jugador (sin distinguir mayúsculas ni acentos; admite un trozo). */
export function buscarPj(partida: Partida, quien: string): Personaje {
  const q = plano(quien), todos = Object.values(partida.personajes);
  const p = todos.find((x) => plano(x.nombre) === q || plano(x.jugador ?? "") === q) ?? (q.length >= 3 ? todos.find((x) => plano(x.nombre).includes(q) || plano(x.jugador ?? "").includes(q)) : undefined);
  if (!p) throw new Error(`No hay ningún personaje "${quien}". Personajes: ${todos.map((x) => x.nombre).join(", ") || "ninguno"}.`);
  return p;
}

/** Guarda el trasfondo (recortado). */
export function guardarTrasfondo(p: Personaje, texto: string): void {
  const v = texto.replace(/\s+/g, " ").trim();
  if (v) p.trasfondo = recorta(v, MAX_TRASFONDO);
}

/** Añade ganchos (sin repetir el mismo texto; como mucho MAX_GANCHOS). Devuelve las líneas del retorno. */
export function anadirGanchos(p: Personaje, entradas: EntradaGancho[], tipoPorDefecto: TipoGancho = "meta"): string[] {
  const log: string[] = [];
  p.ganchos ??= [];
  for (const en of entradas) {
    const texto = recorta(typeof en === "string" ? en : en.texto, 200);
    const tipo = typeof en === "string" ? tipoPorDefecto : en.tipo ?? tipoPorDefecto;
    if (texto.length < MIN_GANCHO) { log.push(`⚠ Gancho demasiado vago («${texto}»): una frase concreta (quién, qué, dónde), mínimo ${MIN_GANCHO} caracteres.`); continue; }
    if (p.ganchos.some((g) => plano(g.texto) === plano(texto))) { log.push(`Gancho repetido en ${p.nombre}: «${recorta(texto, 50)}».`); continue; }
    if (p.ganchos.length >= MAX_GANCHOS) { log.push(`⚠ ${p.nombre} ya tiene ${MAX_GANCHOS} ganchos: no se añade «${recorta(texto, 50)}» (usa o resuelve los que hay).`); continue; }
    const n = Math.max(0, ...p.ganchos.map((g) => Number(g.id.replace(/\D/g, "")) || 0)) + 1;
    p.ganchos.push({ id: `g${n}`, tipo, texto });
    log.push(`🧵 Gancho g${n} de ${p.nombre} (${tipo}): ${texto}`);
  }
  if (!p.ganchos.length) delete p.ganchos;
  return log;
}

/** El gancho por id («g2») o por un trozo de su texto. */
export function buscarGancho(p: Personaje, ref: string): Gancho {
  const gs = p.ganchos ?? [];
  const r = plano(ref);
  const g = gs.find((x) => x.id === r) ?? (r.length >= 4 ? gs.find((x) => plano(x.texto).includes(r)) : undefined);
  if (!g) throw new Error(`${p.nombre} no tiene ningún gancho «${ref}». Ganchos: ${gs.map((x) => `${x.id} ${recorta(x.texto, 40)}`).join(" | ") || "ninguno"}.`);
  return g;
}

/** Marca un gancho como tocado (contador y paso). */
export function marcarUsado(partida: Partida, g: Gancho): void {
  g.usado = (g.usado ?? 0) + 1;
  g.ultimo = paso(partida);
}

const estadoGancho = (g: Gancho) => (g.usado ? `usado ${g.usado}${g.resuelto ? `, resuelto: ${recorta(g.resuelto, 60)}` : ""}` : "sin usar");
const lineaGancho = (g: Gancho, n: number) => `${g.id} ${g.tipo} «${recorta(g.texto, n)}» (${estadoGancho(g)})`;

/** Ganchos sin usar de los personajes vivos (los que no están en `excepto`, por nombre), como NOTA interna para el DM. "" si no hay. */
export function notaGanchosSinUsar(partida: Partida, excepto: Set<string> = new Set()): string {
  const lineas = vivos(partida).filter((p) => !excepto.has(p.nombre)).map((p) => ({ p, g: (p.ganchos ?? []).filter((x) => !x.usado) })).filter((x) => x.g.length);
  if (!lineas.length) return "";
  return `🧵 NOTA interna (solo tuya, no la cites): las tramas deben tocar a TODOS los jugadores por turnos. Ganchos sin usar → ${lineas.map(({ p, g }) => `${p.nombre}: ${g.slice(0, 3).map((x) => `${x.id} «${recorta(x.texto, 60)}»`).join("; ")}`).join(" | ")}. Si el arco encaja con alguno, vincúlalo (trama abrir_arco con vincula: [{pj, gancho}]); si no, que el próximo arco toque a otro jugador.`;
}

/** Vincula un arco recién abierto con ganchos de personajes. No bloquea: lo que no se encuentra sale como aviso. */
export function vincularArco(partida: Partida, arco: Arco, vincula: { pj: string; gancho: string }[]): string[] {
  const log: string[] = [];
  for (const v of vincula) {
    try {
      const p = buscarPj(partida, v.pj);
      const g = buscarGancho(p, v.gancho);
      marcarUsado(partida, g);
      (arco.vinculos ??= []).push({ pj: p.nombre, gancho: g.id });
      log.push(`🧵 «${arco.nombre}» toca el gancho ${g.id} de ${p.nombre} (${g.tipo}): usado ${g.usado}.`);
    } catch (err) {
      log.push(`⚠ vincula ignorado (${(err as Error).message})`);
    }
  }
  return log;
}

/** Al cerrar un arco vinculado: anota el desenlace en el gancho de cada personaje (interno, no en las notas públicas de la ficha). */
export function cerrarVinculos(partida: Partida, arco: Arco, fin: string): string[] {
  const log: string[] = [];
  for (const v of arco.vinculos ?? []) {
    const p = partida.personajes[v.pj];
    const g = p?.ganchos?.find((x) => x.id === v.gancho);
    if (!p || !g) continue;
    g.resuelto = recorta(fin, 160);
    g.ultimo = paso(partida);
    log.push(`🧵 El desenlace de «${arco.nombre}» queda en el gancho ${g.id} de ${p.nombre}: no lo contradigas; si queda más historia suya, añade otro gancho.`);
  }
  return log;
}

/** Acción `trama {ganchos: {...}}`: añadir (con tipo), usar (a mano, sin arco), ver, o fijar el trasfondo. Devuelve el texto del retorno (interno). */
export function accionGancho(partida: Partida, d: DatosGancho): string {
  if (!reglasTrasfondo(partida)) throw new Error("Esta partida no usa trasfondo ni ganchos (solo las partidas nuevas).");
  if (d.accion === "ver") {
    const lista = d.quien ? [buscarPj(partida, d.quien)] : Object.values(partida.personajes);
    return lista.map((p) => textoPj(p, 200, true)).join("\n") || "Aún no hay personajes.";
  }
  if (!d.quien) throw new Error("Falta «quien»: el personaje (nombre o jugador).");
  const p = buscarPj(partida, d.quien);
  if (d.accion === "trasfondo") {
    if (!d.texto || d.texto.trim().length < 20) throw new Error("El trasfondo es un texto de al menos 20 caracteres (texto).");
    guardarTrasfondo(p, d.texto);
    return `Trasfondo de ${p.nombre} guardado. Extrae 2-3 ganchos concretos (trama {ganchos: {accion: añadir, quien, texto, tipo}}).`;
  }
  if (d.accion === "usar") {
    if (!d.gancho) throw new Error("Falta «gancho»: su id (g1…) o un trozo de su texto.");
    const g = buscarGancho(p, d.gancho);
    marcarUsado(partida, g);
    if (d.nota) g.resuelto = recorta(d.nota, 160);
    return `🧵 Gancho ${g.id} de ${p.nombre} tocado: ${estadoGancho(g)}.`;
  }
  if (!d.texto) throw new Error("Falta «texto»: el gancho en una frase concreta.");
  const log = anadirGanchos(p, [{ tipo: d.tipo, texto: d.texto }]);
  if (!log.length || log.every((l) => l.startsWith("⚠") || l.startsWith("Gancho repetido"))) throw new Error(log.join(" ") || "No se añadió el gancho.");
  return log.join("\n");
}

/** Una línea del personaje: trasfondo recortado y ganchos. */
function textoPj(p: Personaje, nTexto: number, conTrasfondo: boolean): string {
  const gs = p.ganchos ?? [];
  return `${p.nombre}: ${conTrasfondo ? `Trasfondo: ${p.trasfondo ? recorta(p.trasfondo, 160) : "(sin guardar)"} · ` : ""}Ganchos: ${gs.length ? gs.map((g) => lineaGancho(g, nTexto)).join("; ") : "(ninguno: extrae 2-3 con trama {ganchos: {accion: añadir, quien, texto, tipo}})"}`;
}

/**
 * Bloque «Trasfondo» del estado del DM (solo con `reglas_trasfondo` y si algún personaje tiene trasfondo o ganchos): una línea por personaje,
 * completa para el que actúa (o todos si no hay foco) y reducida a los ganchos, con textos cortos, para los demás. "" si no hay nada.
 */
export function textoTrasfondo(partida: Partida, esFoco?: (p: Personaje) => boolean): string {
  if (!reglasTrasfondo(partida)) return "";
  const pjs = vivos(partida).filter((p) => p.trasfondo || p.ganchos?.length);
  if (!pjs.length) return "";
  const lineas = pjs.map((p) => `- ${!esFoco || esFoco(p) ? textoPj(p, 70, true) : textoPj(p, 40, false)}`);
  const sinTocar = pjs.filter((p) => p.ganchos?.length && p.ganchos.every((g) => !g.usado)).map((p) => p.nombre);
  return `## Trasfondo y ganchos (interno: no lo muestres ni lo cites; tramas que toquen a todos)\n${lineas.join("\n")}${sinTocar.length ? `\nA ${sinTocar.join(", ")} aún no le${sinTocar.length > 1 ? "s" : ""} hemos tocado su historia.` : ""}`;
}

/** Instrucciones bajo demanda (consultar_reglas {tema: "arcos"}, solo con `reglas_trasfondo`). */
export const REGLAS_TRASFONDO = `## Trasfondo y ganchos de los personajes (solo partidas nuevas; propuesta a confirmar)
- Cada personaje trae su trasfondo (guardar_personaje {trasfondo}) y de él sacas 2-3 GANCHOS: puntos concretos de su historia que una trama puede tocar (persona, deuda, enemigo, secreto, meta, lugar). Añádelos al guardar la ficha (ganchos: [«texto»] o [{tipo, texto}]) o después con trama {ganchos: {accion: añadir, quien, texto, tipo}}; trama {ganchos: {accion: ver}} los lista; hasta 6 por personaje.
- Usa el trasfondo para armar tramas, PNJ y escenas: el prestamista al que debe dinero, la hermana que buscaba, el lugar que dejó atrás. Ofrece ganchos DISTINTOS a cada jugador por turnos: al abrir un arco, vincúlalo (trama abrir_arco {vincula: [{pj, gancho}]}); el motor cuenta los usos y te recuerda en una NOTA los que siguen sin tocar. No es obligatorio ni bloquea.
- Al cerrar un arco vinculado, su desenlace queda anotado en el gancho: no lo contradigas. Si el personaje cambia por la historia, añade un gancho nuevo.
- Nunca reveles la mecánica (ganchos, contadores, notas): que el pasado del personaje reaparezca como mundo vivo, no como lista. No contradigas lo que el jugador escribió. Si su trasfondo es vago, pídele UN gancho (una persona, un lugar o una deuda; no un secreto vital) y guárdalo. Respeta el lore público de Velmora: el trasfondo se encaja en él, no lo reescribe.`;
