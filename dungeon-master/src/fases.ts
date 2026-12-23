// Reglas y esquemas «por situación» (docs/OPTIMIZACION.md §10): el bloque de reglas de naves, agua, enfermedades, trampas, montura y guarida, y el esquema completo
// de las acciones poco frecuentes, solo viajan en el prompt fijo cuando la situación aparece en el estado de la partida; el resto, por nombre y con
// `consultar_reglas`. Este módulo no importa herramientas ni el prompt: lo usan los dos.
import type { Partida } from "./estado.js";
import { estaEnAgua, estaSumergido } from "./agua.js";
import { GUARIDAS } from "./guarida.js";
import { artesDe } from "./estilos_base.js";

/** Interruptores de la optimización de uso: poner una a `false` devuelve ese comportamiento al de antes (prompt completo), sin tocar nada más. */
export const OPTIMIZACION_USO = {
  /** P1: las reglas de naves, agua, enfermedades, trampas, montura y guarida solo viajan cuando la situación está en el estado. */
  reglasPorSituacion: true,
  /** P1: una situación que ya se vio en la partida sigue cargada (el prefijo cambia como mucho una vez por situación; si no, cada vez que aparece o desaparece). */
  situacionesPegajosas: true,
  /** P2: con alguien aún sin ficha, el prompt típico (clases de las fichas que ya hay) en vez de todas las clases. */
  creacionTipica: true,
  /** Catálogo por fases: esquema completo solo de las acciones usadas o activas por la situación; el resto, por nombre. */
  catalogoPorFases: true,
  /** R1: las reglas de situación y los esquemas de las acciones activas viajan en el ÚLTIMO mensaje (el que cambia cada turno) mientras la situación está en el estado; el prefijo fijo no cambia con ellas. A `false`: van en el prefijo (versión anterior, con `situacionesPegajosas`). */
  situacionesEnFinal: true,
  /** Modo «ahorro» (docs/OPTIMIZACION.md §11, src/ahorro.ts): dos llamadas pequeñas (decidir y narrar) con reglas, catálogo y memoria elegidos por escena. APAGADO: a `false`, el turno es exactamente el de siempre. */
  ahorro: false,
};

export const SITUACIONES = ["naves", "agua", "enfermedades", "trampas", "montura", "guarida"] as const;
export type Situacion = (typeof SITUACIONES)[number];

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/** ¿Qué situaciones hay AHORA en el estado de la partida? (Sin memoria: ver `situacionesDeMesa` para la pegajosa.) */
export function situacionesActivas(p: Partida): Situacion[] {
  const out: Situacion[] = [];
  const pjs = Object.values(p.personajes ?? {});
  const lugar = p.mapa?.posicion ? p.mapa.lugares?.[p.mapa.posicion] : undefined;
  if (Object.values(p.naves ?? {}).some((n) => n.estado !== "hundida") || pjs.some((x) => x.nave) || lugar?.tipo === "puerto") out.push("naves");
  const mojado = (c: string[] | undefined) => !!c && (estaEnAgua(c) || estaSumergido(c));
  if (pjs.some((x) => x.sumergido || mojado(x.condiciones)) || Object.values(p.jefes ?? {}).some((j) => j.pv > 0 && mojado(j.condiciones)) || Object.values(p.combate?.pnj ?? {}).some((n) => mojado(n.condiciones))) out.push("agua");
  if (pjs.some((x) => x.enfermedades?.length)) out.push("enfermedades");
  if (Object.keys(p.trampas ?? {}).length) out.push("trampas");
  if (pjs.some((x) => x.montura)) out.push("montura");
  const claves = Object.keys(GUARIDAS).map(norm);
  if (p.combate?.guaridas?.length || Object.values(p.jefes ?? {}).some((j) => j.pv > 0 && claves.some((k) => k === norm(j.nombre) || (norm(j.nombre).length >= 4 && k.includes(norm(j.nombre)))))) out.push("guarida");
  return out;
}

/** Las situaciones cuyas reglas deben ir en el prompt: las de ahora y, si las pegajosas están activas, las que ya se vieron en esta partida. */
export function situacionesDeMesa(p: Partida): Situacion[] {
  const ahora = situacionesActivas(p);
  if (!OPTIMIZACION_USO.situacionesPegajosas) return ahora;
  const vistas = new Set<string>([...(p.situacionesVistas ?? []), ...ahora]);
  return SITUACIONES.filter((s) => vistas.has(s));
}

/** Acciones poco frecuentes: su esquema completo solo va en el catálogo si se han usado alguna vez en la partida o la situación las activa. */
export const ACCIONES_POR_FASE = ["trampa", "nave", "agua", "montura", "guarida", "enfermedad", "behelit", "clima", "regente", "arte_marcial", "sal", "concurso_compania", "coronar_leyenda", "grabar_runa"] as const;
const DE_SITUACION: Partial<Record<(typeof ACCIONES_POR_FASE)[number], Situacion>> = { trampa: "trampas", nave: "naves", agua: "agua", montura: "montura", guarida: "guarida", enfermedad: "enfermedades" };

/** ¿Algún personaje o criatura en escena domina un estilo de artes marciales? (misma regla que `hayArtes` de la página). */
function hayEstilos(p: Partida): boolean {
  return Object.values(p.personajes ?? {}).some((x) => artesDe(x).length > 0) || Object.values(p.jefes ?? {}).some((j) => j.pv > 0 && (j.definicion?.artes?.length ?? 0) > 0);
}

/** Acciones de la lista de fases con esquema completo ahora: las ya usadas, las de una situación presente (pegajosa) y las que activa el estado (behelit, clima, regentes, artes, sal). */
export function accionesActivas(p: Partida): string[] {
  const sit = new Set<string>(situacionesDeMesa(p));
  const usadas = new Set(p.accionesUsadas ?? []);
  const b = p.behelit;
  const hayBehelit = !!b && (b.carmesi_creado || !!b.oferta || (b.destinados?.length ?? 0) > 0 || Object.values(p.personajes ?? {}).some((x) => x.inventario?.some((o) => /behelit/i.test(o))));
  const porEstado: Record<string, boolean> = { behelit: hayBehelit, clima: !!p.calendario, regente: !!p.regentes, arte_marcial: hayEstilos(p), sal: !!p.sal };
  return ACCIONES_POR_FASE.filter((a) => usadas.has(a) || porEstado[a] || (DE_SITUACION[a] !== undefined && sit.has(DE_SITUACION[a]!)));
}

/** Con `situacionesEnFinal`, estas acciones de la lista de fases (las que dependen de un estado que dura toda la partida: behelit, calendario, regentes, estilos, sal) conservan su firma en el prefijo: llevarlas en el último mensaje costaría cada turno más de lo que ahorran. */
export const ACCIONES_FIJAS_EN_R1: readonly string[] = ["behelit", "clima", "regente", "arte_marcial", "sal"];

/** Con `situacionesEnFinal`: las acciones de situación (trampa, nave, agua, montura, guarida, enfermedad) que el estado de AHORA activa; su firma viaja en el último mensaje (sin memoria de las usadas ni pegajosas). */
export function accionesAhora(p: Partida): string[] {
  const sit = new Set<string>(situacionesActivas(p));
  return ACCIONES_POR_FASE.filter((a) => DE_SITUACION[a] !== undefined && sit.has(DE_SITUACION[a]!));
}

/** Memoria de la partida: tras cada acción del motor, anota qué situaciones se han visto y qué acciones de la lista de fases se han llamado (para que su esquema siga en el catálogo). */
export function registrarFases(p: Partida, accion?: string): void {
  if (OPTIMIZACION_USO.situacionesPegajosas) {
    const ahora = situacionesActivas(p);
    if (ahora.some((s) => !(p.situacionesVistas ?? []).includes(s))) p.situacionesVistas = SITUACIONES.filter((s) => ahora.includes(s) || (p.situacionesVistas ?? []).includes(s));
  }
  if (accion && (ACCIONES_POR_FASE as readonly string[]).includes(accion) && !(p.accionesUsadas ?? []).includes(accion)) p.accionesUsadas = [...(p.accionesUsadas ?? []), accion].sort();
}
