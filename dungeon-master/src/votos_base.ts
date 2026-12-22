// Votos vinculantes a la magia (parte sin dependencias del motor: la usan reglas.ts, pruebas.ts, combate.ts, magia.ts, recursos.ts y la ficha). Reglas en docs/VOTOS.md.
//
// Un voto es un pacto con la magia: un BENEFICIO a cambio de una CARGA que el personaje promete cumplir. Difícil de sellar (solo con un pergamino especial, un grimorio
// o ante alguien que sepa de magia; ver votos.ts) y con una MALDICIÓN MECÁNICA si se rompe. INTERRUPTOR POR PARTIDA `reglas_votos` (solo `nuevaPartida` lo escribe): sin él,
// ningún generador de botín saca votos y el sellado no existe. Los efectos de abajo cuelgan de `Personaje.votos`, que solo existe si se selló: sin votos, todo queda idéntico.
import type { Personaje } from "./estado.js";
import type { Atributo } from "./reglas.js";
import { tieneDonMagico } from "./reglas_clases_base.js";

/** Versión de las reglas de votos que reciben las partidas NUEVAS. */
export const VERSION_REGLAS_VOTOS = 1;
/** ¿Usa esta partida los votos vinculantes? (Sin el campo: ni botín de votos ni sellado.) */
export const reglasVotosNuevas = (x?: { reglas_votos?: number }): boolean => (x?.reglas_votos ?? 0) >= 1;

/** Qué suma el voto: ataque (armas), daño (armas), salvaciones, pruebas de habilidad (todas o las de la lista) y ataque y CD de hechizos. */
export type ClaseBono = "ataque" | "dano" | "salv" | "hab" | "hechizo";
export interface EfectoVoto { k: ClaseBono; /** Solo «hab»: las habilidades que mejora (sin lista, todas). */ habs?: string[]; /** Magnitud plena (+1/+2/+3 por nivel) o media (+1/+1/+2). */ pleno: boolean }
/** Qué hace saltar el eco del programa (avisa al DM de una posible violación; el DM decide si lo es). Sin eco: solo lo juzga el DM. */
export type EcoVoto = "armadura" | "engano" | "rendido" | "magia_negra" | "techo" | "oro";

export interface DefVoto {
  id: string;
  nombre: string;
  efectos: EfectoVoto[];
  /** Lo que promete cumplir (texto para la ficha y para el DM). */
  carga: string;
  eco?: EcoVoto;
  /** Atributo que se resiente con la maldición (−2, −3 desde el nivel 13). */
  atributo: Atributo;
  /** Fracción de los PV máximos que cuesta cada descanso largo (tributo de sangre). */
  tributo?: number;
}

/** Catálogo cerrado: 9 votos. El voto libre (oficiante) se arma con una categoría de beneficio y una carga a elección, siempre con magnitud media. */
export const VOTOS_CATALOGO: DefVoto[] = [
  { id: "hierro", nombre: "Hierro", efectos: [{ k: "ataque", pleno: false }], carga: "no huye de un combate ni pide cuartel mientras queden enemigos en pie", atributo: "fue" },
  { id: "temple", nombre: "Temple", efectos: [{ k: "salv", pleno: true }], carga: "no lleva ninguna pieza de armadura ni escudo", eco: "armadura", atributo: "des" },
  { id: "verdad", nombre: "Verdad", efectos: [{ k: "hab", habs: ["persuasion", "perspicacia", "intimidacion"], pleno: true }], carga: "no miente ni engaña, ni por una buena causa", eco: "engano", atributo: "car" },
  { id: "vigilia", nombre: "Vigilia", efectos: [{ k: "hab", habs: ["percepcion", "supervivencia", "investigacion"], pleno: true }], carga: "no duerme bajo techo: sus descansos largos son al raso", eco: "techo", atributo: "sab" },
  { id: "piedad", nombre: "Piedad", efectos: [{ k: "dano", pleno: false }], carga: "no hiere a quien se rinde, huye o está indefenso", eco: "rendido", atributo: "sab" },
  { id: "sangre", nombre: "Sangre", efectos: [{ k: "ataque", pleno: false }, { k: "dano", pleno: false }], carga: "tributo de sangre: cada descanso largo empieza con una quinta parte de sus PV máximos menos", tributo: 0.2, atributo: "con" },
  { id: "pobreza", nombre: "Pobreza", efectos: [{ k: "salv", pleno: false }, { k: "hab", pleno: false }], carga: "no guarda más de 20 po por nivel: reparte o entrega el resto", eco: "oro", atributo: "int" },
  { id: "hilo", nombre: "Hilo", efectos: [{ k: "hechizo", pleno: false }], carga: "no lanza magia negra (sombra ni necromancia)", eco: "magia_negra", atributo: "int" },
  { id: "camino", nombre: "Camino", efectos: [{ k: "hab", habs: ["atletismo", "acrobacias", "supervivencia"], pleno: true }], carga: "no pasa dos noches seguidas en el mismo lugar", atributo: "con" },
];

/** Categorías del voto libre (el DM las propone; el motor fija la magnitud media). */
export const BENEFICIOS_LIBRES: Record<string, EfectoVoto> = {
  ataque: { k: "ataque", pleno: false }, dano: { k: "dano", pleno: false }, salvaciones: { k: "salv", pleno: false }, pruebas: { k: "hab", pleno: false }, hechizos: { k: "hechizo", pleno: false },
};

export interface VotoLibre { beneficio: string; carga: string; atributo: Atributo }
export interface VotoSellado {
  id: string;
  medio: "pergamino" | "grimorio" | "oficiante";
  /** Día de la partida en que se selló. */
  dia?: number;
  libre?: VotoLibre;
  /** Roto y sin expiar: maldición activa (pierde el beneficio, sufre la penalización y no puede sellar otro). */
  rota?: { motivo: string; dia?: number };
}

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
export const buscarVoto = (t: string): DefVoto | undefined => VOTOS_CATALOGO.find((v) => norm(v.id) === norm(t) || norm(v.nombre) === norm(t) || norm(`voto de ${v.nombre}`) === norm(t));

/** La definición de un voto sellado (el libre se arma con lo que el DM propuso). */
export function defDe(v: VotoSellado): DefVoto | undefined {
  if (v.id === "libre" && v.libre) return { id: "libre", nombre: "libre", efectos: BENEFICIOS_LIBRES[v.libre.beneficio] ? [BENEFICIOS_LIBRES[v.libre.beneficio]] : [], carga: v.libre.carga, atributo: v.libre.atributo };
  return VOTOS_CATALOGO.find((d) => d.id === v.id);
}

/** Votos que puede tener a la vez: 1, y 2 con el don arcano mágico. */
export const maxVotos = (p: Pick<Personaje, "don" | "clase" | "magia">): number => (tieneDonMagico(p) ? 2 : 1);
/** Niveles REALES en que el voto sube de magnitud (sin desplazar con nvl(): el voto es un bono directo, no un rasgo que se desbloquee; excepción documentada en BALANCE §48 y en t-regresion). */
export const NIVEL_VOTO_MEDIO = 5, NIVEL_VOTO_ALTO = 13;
/** Magnitud por nivel: plena +1 (1-4), +2 (5-12), +3 (13+); media +1, +1, +2. */
export const magnitud = (nivel: number, pleno: boolean): number => (pleno ? (nivel >= NIVEL_VOTO_ALTO ? 3 : nivel >= NIVEL_VOTO_MEDIO ? 2 : 1) : (nivel >= NIVEL_VOTO_ALTO ? 2 : 1));
/** Maldición: −2 al atributo ligado, −3 desde el nivel 13. */
export const penalizacion = (nivel: number): number => (nivel >= NIVEL_VOTO_ALTO ? 3 : 2);
/** Tope del bono total de una clase aunque haya dos votos: +3. */
const TOPE_BONO = 3;

export const votosDe = (p: Pick<Personaje, "votos">): VotoSellado[] => p.votos ?? [];
export const votosVigentes = (p: Pick<Personaje, "votos">): VotoSellado[] => votosDe(p).filter((v) => !v.rota);
export const hayMaldicion = (p: Pick<Personaje, "votos">): boolean => votosDe(p).some((v) => v.rota);

/** Bono que dan los votos vigentes (no rotos) a una clase de tirada; con «hab», para esa habilidad. */
export function bonoVoto(p: Pick<Personaje, "votos" | "nivel">, k: ClaseBono, hab?: string): number {
  if (!p.votos?.length) return 0;
  let s = 0;
  for (const v of votosVigentes(p)) for (const e of defDe(v)?.efectos ?? []) if (e.k === k && (k !== "hab" || !e.habs || (!!hab && e.habs.includes(hab)))) s += magnitud(p.nivel, e.pleno);
  return Math.min(TOPE_BONO, s);
}

/** Penalización a un atributo por los votos rotos con maldición activa (se resta en `valor`). */
export function penalizacionVoto(p: Pick<Personaje, "votos" | "nivel">, a: Atributo): number {
  if (!p.votos?.length) return 0;
  return Math.min(4, votosDe(p).filter((v) => v.rota && defDe(v)?.atributo === a).length * penalizacion(p.nivel));
}

/** Tributo de PV de un descanso largo (voto de Sangre): la fracción de los PV máximos, mínimo 1. */
export function tributoVoto(p: Pick<Personaje, "votos" | "pv_max">): number {
  const f = votosVigentes(p).reduce((s, v) => s + (defDe(v)?.tributo ?? 0), 0);
  return f ? Math.max(1, Math.round(p.pv_max * f)) : 0;
}

const RE_RENDIDO = /rendid|inconscient|apresad|paralizad|dormid|incapacitad|inmovilizad|aturdid/i;
export type SucesoVoto =
  | { tipo: "prueba"; habilidad?: string }
  | { tipo: "ataque"; condicionesObjetivo?: string[]; objetivo?: string }
  | { tipo: "hechizo"; escuela?: string }
  | { tipo: "descanso"; largo: boolean }
  | { tipo: "oro" };

/** Eco para el DM: un voto vigente podría estar siendo vulnerado por lo que acaba de pasar (el DM decide). Vacío si no hay voto o no hay indicio. */
export function ecoVoto(p: Personaje, s: SucesoVoto): string[] {
  if (!p.votos?.length) return [];
  const out: string[] = [];
  for (const v of votosVigentes(p)) {
    const d = defDe(v);
    if (!d) continue;
    const hit =
      (d.eco === "armadura" && s.tipo === "ataque" && (p.armadura?.length ?? 0) > 0) ||
      (d.eco === "engano" && s.tipo === "prueba" && s.habilidad === "engano") ||
      (d.eco === "rendido" && s.tipo === "ataque" && (s.condicionesObjetivo ?? []).some((c) => RE_RENDIDO.test(c))) ||
      (d.eco === "magia_negra" && s.tipo === "hechizo" && (s.escuela === "sombra" || s.escuela === "necromancia")) ||
      (d.eco === "techo" && s.tipo === "descanso" && s.largo) ||
      (d.eco === "oro" && s.tipo === "oro" && p.oro > 20 * p.nivel);
    if (hit) out.push(`⛓ ${p.nombre} lleva el voto ${d.nombre === "libre" ? "libre" : `de ${d.nombre}`} («${d.carga}»): ¿esto lo vulnera? Si sí, modificar_personaje {nombre: «${p.nombre}», voto: {accion: "romper", motivo}} (maldición mecánica hasta expiar); si no, ignóralo.`);
  }
  return out;
}

const NOMBRE_ATR: Record<Atributo, string> = { fue: "FUE", des: "DES", con: "CON", int: "INT", sab: "SAB", car: "CAR" };
const ETIQUETA: Record<ClaseBono, string> = { ataque: "ataque", dano: "daño", salv: "salvaciones", hab: "pruebas", hechizo: "hechizos (lanzar y CD)" };
const NOMBRE_HAB: Record<string, string> = { persuasion: "Persuasión", perspicacia: "Perspicacia", intimidacion: "Intimidación", percepcion: "Percepción", supervivencia: "Supervivencia", investigacion: "Investigación", atletismo: "Atletismo", acrobacias: "Acrobacias" };

/** «+2 ataque, +2 daño» o «+2 Persuasión/Perspicacia/Intimidación»: lo que suma el voto a ese nivel. */
export function textoBeneficio(d: DefVoto, nivel: number): string {
  return d.efectos.map((e) => `+${magnitud(nivel, e.pleno)} ${e.k === "hab" && e.habs ? `a ${e.habs.map((h) => NOMBRE_HAB[h] ?? h).join("/")}` : e.k === "hab" ? "a las pruebas de habilidad" : `a ${ETIQUETA[e.k]}`}`).join(", ") + (d.tributo ? `; tributo −${Math.round(d.tributo * 100)} % de PV máx. por descanso largo` : "");
}

/** Línea de la ficha: «⛓ Voto de Hierro (+1 a ataque; carga: …)» y, si se rompió, «· maldición activa». */
export function textoVotos(p: Personaje): string {
  if (!p.votos?.length) return "";
  return votosDe(p).map((v) => {
    const d = defDe(v);
    if (!d) return "";
    const nom = nombreVoto(v);
    if (v.rota) return `  ⛓ ${nom}: ROTO (${v.rota.motivo}) · maldición activa: −${penalizacion(p.nivel)} ${NOMBRE_ATR[d.atributo]}, sin beneficio y no puede sellar otro voto hasta un rito de expiación`;
    return `  ⛓ ${nom}: ${textoBeneficio(d, p.nivel)} · carga: ${d.carga}`;
  }).filter(Boolean).join("\n");
}

/** El rótulo del voto en la ficha («Voto de Hierro», «Voto libre»); sirve de clave de la ayuda pulsable. */
export function nombreVoto(v: VotoSellado): string {
  const d = defDe(v);
  return d ? (d.nombre === "libre" ? "Voto libre" : `Voto de ${d.nombre}`) : "";
}

/** Ayuda breve (pop-up de la ficha): beneficio, carga, maldición y cómo se levanta. */
export function ayudaVoto(p: Personaje, v: VotoSellado): string[] {
  const d = defDe(v);
  if (!d) return ["Voto sin descripción."];
  return [
    `Un pacto con la magia: ${textoBeneficio(d, p.nivel)}.${v.rota ? " (Roto: sin beneficio mientras dure la maldición.)" : ""}`,
    `Carga que debe cumplir: ${d.carga}.`,
    `Si la rompe: −${penalizacion(p.nivel)} ${NOMBRE_ATR[d.atributo]}, pierde el beneficio y no puede sellar otro voto hasta un rito de expiación o una misión.`,
    "No se anula a voluntad: solo se rompe o se disuelve ante alguien que sepa de magia, con una ofrenda.",
  ];
}

/** Marca breve para la ficha corta del estado compacto. */
export function marcaVotos(p: Personaje): string {
  if (!p.votos?.length) return "";
  return votosDe(p).map((v) => { const d = defDe(v); return d ? `⛓ ${d.nombre === "libre" ? "voto libre" : d.nombre}${v.rota ? " (maldición)" : ""}` : ""; }).filter(Boolean).join(", ");
}
