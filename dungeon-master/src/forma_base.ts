// Forma salvaje del Druida (docs/DRUIDA.md): solo partidas nuevas (`reglas_forma`). Datos y lecturas puras; las acciones, en forma.ts.
import type { Personaje } from "./estado.js";
import { nvl } from "./niveles.js";

export const VERSION_REGLAS_FORMA = 1;
export const R_FORMA = "Forma salvaje", R_FORMA_GRATIS = "Forma de explorar gratis";
export const reglasForma = (p: { reglas_forma?: number } | undefined): boolean => (p?.reglas_forma ?? 0) >= 1;

/** Lo que dura encima del Druida mientras es un animal. */
export interface FormaActiva {
  id: string;
  nombre: string;
  pv: number;
  pv_max: number;
  ca: number;
  vel: number;
  vuela?: boolean;
  /** Formas de combate: bono de ataque total, dado de daño y su tipo. Sin ellos no pelea. */
  ataque?: string;
  bono?: number;
  dano?: string;
  tipoDano?: string;
}

export interface FormaAnimal {
  id: string;
  nombre: string;
  /** Nivel del personaje desde el que se puede tomar. */
  desde: number;
  vel: number;
  vuela?: boolean;
  /** Formas de explorar: PV y CA fijos. */
  explorar?: { pv: number; ca: number };
  /** Formas de combate: ajustes sobre las cifras de una bestia llamada de su nivel (PV ×, CA +, daño +). */
  combate?: { pv: number; ca: number; dano: number; ataque: string; tipoDano: string };
  /** Para qué sirve (ficha y reglas). */
  nota: string;
}

export const NIVEL_FORMA = 3;
export const FORMAS_ANIMALES: readonly FormaAnimal[] = [
  { id: "rata", nombre: "Rata", desde: NIVEL_FORMA, vel: 9, explorar: { pv: 4, ca: 12 }, nota: "cabe por cualquier rendija; ventaja en Sigilo" },
  { id: "gato", nombre: "Gato", desde: NIVEL_FORMA, vel: 12, explorar: { pv: 8, ca: 13 }, nota: "trepa y se cuela; ventaja en Sigilo" },
  { id: "cuervo", nombre: "Cuervo", desde: NIVEL_FORMA, vel: 15, vuela: true, explorar: { pv: 6, ca: 13 }, nota: "vuela y mira desde arriba; ventaja en Percepción" },
  { id: "ciervo", nombre: "Ciervo", desde: NIVEL_FORMA, vel: 18, explorar: { pv: 14, ca: 13 }, nota: "corre y huye: 18 m" },
  { id: "lobo", nombre: "Lobo", desde: nvl(3), vel: 12, combate: { pv: 1, ca: 0, dano: 0, ataque: "Fauces de lobo", tipoDano: "perforante" }, nota: "rápido y equilibrado" },
  { id: "jabali", nombre: "Jabalí", desde: nvl(3), vel: 12, combate: { pv: 1.3, ca: 0, dano: 0, ataque: "Colmillos de jabalí", tipoDano: "perforante" }, nota: "aguanta más" },
  { id: "oso", nombre: "Oso", desde: nvl(7), vel: 12, combate: { pv: 1.5, ca: -1, dano: 1, ataque: "Zarpa de oso", tipoDano: "cortante" }, nota: "grande y duro" },
  { id: "serpiente", nombre: "Serpiente gigante", desde: nvl(7), vel: 9, combate: { pv: 1.2, ca: 1, dano: 0, ataque: "Anillos de serpiente", tipoDano: "contundente" }, nota: "se enrosca; escurridiza" },
  { id: "aguila", nombre: "Águila gigante", desde: nvl(7), vel: 18, vuela: true, combate: { pv: 0.9, ca: 1, dano: 0, ataque: "Garras de águila", tipoDano: "cortante" }, nota: "vuela: desde el suelo no la alcanzan cuerpo a cuerpo" },
  { id: "tierra", nombre: "Bestia de la tierra", desde: nvl(11), vel: 12, combate: { pv: 1.6, ca: 0, dano: 2, ataque: "Embestida de la bestia", tipoDano: "contundente" }, nota: "la fiera grande del lugar donde esté" },
];
/** La bestia del nivel 13 según la región. */
export const BESTIA_DE_REGION: Record<string, string> = {
  "Las Agujas de Vahl": "Íbice de las Agujas", "Karak-Dûm": "Oso de las cavernas", "El Bosque de Velo Rojo": "Uro del Velo", Aldenmar: "Toro de marisma",
  "Las Ciénagas de Hollín": "Caimán de hollín", "La Marca Hueca": "Mastín de la estepa", "Califato zhalsemenida": "Camello de guerra", "Islas del norte (Skandia)": "Oso blanco",
};

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
export function formaAnimal(x: string): FormaAnimal | undefined {
  const n = norm(x).replace(/ gigante$/, "");
  return FORMAS_ANIMALES.find((f) => f.id === n || norm(f.nombre).replace(/ gigante$/, "") === n)
    ?? (Object.values(BESTIA_DE_REGION).some((b) => norm(b) === n) ? FORMAS_ANIMALES.find((f) => f.id === "tierra") : undefined);
}

// ---------------------------------------------------------------- el olvido (muerte de Velia)
/** Segundos acumulados como animal en los que empieza cada escalón. */
export const OLVIDO_1 = 4 * 3600, OLVIDO_2 = 8 * 3600;
export const olvido = (p: { forma_seg?: number }): 0 | 1 | 2 => ((p.forma_seg ?? 0) >= OLVIDO_2 ? 2 : (p.forma_seg ?? 0) >= OLVIDO_1 ? 1 : 0);
export const TEXTO_OLVIDO = ["", "se le van las palabras (desventaja en pruebas de INT)", "casi no recuerda quién es (desventaja en pruebas de INT y CAR)"] as const;

/** Desventaja en una prueba por el olvido. */
export const olvidoEnPrueba = (p: Personaje, attr: string | undefined): boolean => (olvido(p) >= 1 && attr === "int") || (olvido(p) >= 2 && attr === "car");

export function textoForma(p: Personaje): string {
  if (!reglasForma(p)) return "";
  const f = p.forma, o = olvido(p);
  const olv = o ? `  🕯 Olvido: ${TEXTO_OLVIDO[o]}. Lo quita que alguien le diga su nombre.` : "";
  if (!f) return olv;
  const atq = f.ataque ? ` · ${f.ataque} +${f.bono} ${f.dano} ${f.tipoDano}` : " · no pelea";
  return [`  🐾 Forma salvaje: ${f.nombre} — PV de la forma ${f.pv}/${f.pv_max} · CA ${f.ca} · ${f.vel} m${f.vuela ? " volando" : ""}${atq}. No habla ni lanza hechizos. Para volver: «vuelvo a ser yo».`, olv].filter(Boolean).join("\n");
}

export const AYUDA_FORMA = "Te vuelves animal: desde el nivel 3, rata, gato, cuervo o ciervo (no pelean); desde el 5, lobo o jabalí; desde el 9, oso, serpiente o águila gigante; desde el 13, la gran bestia de la tierra. Cuesta un espacio de conjuro (la primera forma de explorar entre descansos es gratis). El animal tiene sus propios PV y lo que sobre te lo llevas tú. No hablas ni lanzas hechizos. Para volver, dilo.";
export const LINEA_CATALOGO_FORMA = '- usar_recurso {recurso: "Forma salvaje", opcion: rata|gato|cuervo|ciervo|lobo|jabali|oso|serpiente|aguila|tierra|volver|recordar}: el Druida se vuelve animal; recordar lleva objetivo: quien le dice su nombre.';

export const GUIA_FORMA = `## Forma salvaje (usar_recurso {quien, recurso: «Forma salvaje», opcion})
- Explorar (nivel 3; gratis una vez por descanso, luego 1 espacio): rata, gato, cuervo (vuela), ciervo. No pelean.
- Combate (1 espacio): lobo y jabalí (nivel 5); oso, serpiente gigante y águila gigante (9, vuela); «tierra» (13): la bestia grande de la región.
- Transformarse gasta la acción; «volver», la adicional no hace falta: es libre. Tiene PV propios; el daño que sobra pasa al Druida. A 0 PV de la forma vuelve (si volaba, cae).
- Transformado no habla ni lanza hechizos ni usa otros rasgos; lo que ya sostenía por concentración sigue. No puede tener invocados a la vez. El equipo se funde con la forma (ni viales propios ni astillas; otro sí puede darle un vial). Las condiciones siguen en él. El combate que acaba no lo devuelve; descansar, sí.
- Olvido: a las 4 h acumuladas como animal, desventaja en INT; a las 8 h, en INT y CAR. No pierde nunca el control. Lo cura que alguien le diga su nombre: opcion «recordar», objetivo: quién. Cada descanso largo quita 4 h.`;
