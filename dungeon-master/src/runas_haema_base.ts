// Runas de Haema y Cestos de sangre del Flagelante (docs/FLAGELANTE.md; docs/BALANCE.md §31). Datos y funciones puras SIN dependencias del motor
// (patrón de runas_forja_base.ts): las usan la ficha, rasgos.ts (protección), combate.ts (Estigmas, ataque de los cestos), velocidad.ts, flagelante.ts y grabar_runa.
//
//  · RUNAS DE HAEMA: tatuajes que el Flagelante se hace con aguja y su propia sangre. Sin coste de material, PV ni herida y sin debilidad: solo gasta 1 hora de reloj
//    y no se tatúa en combate. Casillas 1 / 2 / 3 / 4 a los niveles nvl(1) / nvl(3) / nvl(7) / nvl(11) (reales 1 / 5 / 9 / 13). Una runa por región del cuerpo
//    y cada runa una vez. 8 runas: Mano del penitente (+daño), tres Estigmas (un dado mágico extra: dolor psíquico, hierro fuego, Haema necrótico y cura),
//    Corazón de Haema (+PV máximos), Costra del cauterio (protección leve al fuego), Paso del penitente (+velocidad) y Cadena de Haema (cadenas a 9 m, +2 Atletismo).
//  · CESTOS DE SANGRE (INTERPRETACIÓN propuesta, a confirmar): habilidad activa (usar_recurso, acción adicional) con usos por descanso corto; durante unos asaltos
//    suma ataque y daño, cada golpe que hiere deja HEMORRAGIA (−1 PV por asalto) y cura al portador una parte del daño, con tope por asalto.
import type { Personaje } from "./estado.js";
import type { TipoDano } from "./danos.js";
import type { Combatiente } from "./combate.js";
import { nvl } from "./niveles.js";

/** Grado (1-4) por nivel real: 1 desde el nivel 1; 2 desde nvl(3) (5); 3 desde nvl(7) (9); 4 desde nvl(11) (13). */
export const gradoHaema = (nivel: number): 1 | 2 | 3 | 4 => (nivel >= nvl(11) ? 4 : nivel >= nvl(7) ? 3 : nivel >= nvl(3) ? 2 : 1);
/** Casillas de tatuaje = el grado. */
export const casillasHaema = (nivel: number): number => gradoHaema(nivel);
export const HORAS_TATUAJE = 1;

/** Valores por grado (1/2/3/4). Son datos mutables a propósito: el simulador de equilibrio los ajusta sin editar el fichero (tests/balance/simular.ts --flagelante). */
export const TABLA_HAEMA = {
  /** Mano del penitente: daño físico plano por golpe cuerpo a cuerpo. */
  mano: [1, 1, 1, 2],
  /** Estigmas: un solo dado mágico extra por golpe. */
  estigma: ["1d4", "1d4", "1d6", "1d6"],
  /** Corazón de Haema: PV máximos. */
  corazon: [2, 5, 7, 9],
  /** Costra del cauterio: puntos que resta a cada golpe de fuego (protección leve, con ventaja en «quemado»). */
  costra: [2, 2, 3, 4],
  /** Paso del penitente: metros extra de velocidad. */
  paso: [1.5, 1.5, 3, 3],
  /** Cadena de Haema: alcance de las cadenas y bono al Atletismo. */
  cadena: { alcance: 9, atletismo: 2 },
};
export const ALCANCE_CADENAS_BASE = 6;

export type RunaHaemaId = "mano" | "dolor" | "hierro" | "haema" | "corazon" | "costra" | "paso" | "cadena";
export type Region = "cabeza" | "cuello" | "torso" | "abdomen" | "brazo izquierdo" | "brazo derecho" | "pierna izquierda" | "pierna derecha";
const BRAZOS: Region[] = ["brazo izquierdo", "brazo derecho"], PIERNAS: Region[] = ["pierna izquierda", "pierna derecha"];

export interface RunaHaemaDef {
  id: RunaHaemaId;
  nombre: string;
  /** Regiones del cuerpo donde se puede tatuar (la primera libre es la que se usa si no se dice). */
  regiones: Region[];
  /** Estigma: tipo del dado mágico y si cura la mitad del daño que hace. */
  estigma?: { tipo: TipoDano; cura?: boolean };
  /** Una línea con el efecto por grado. */
  texto: (grado: number) => string;
}
const dM = (n: number) => String(n).replace(".", ",");
export const RUNAS_HAEMA: readonly RunaHaemaDef[] = [
  { id: "mano", nombre: "Mano del penitente", regiones: BRAZOS, texto: (g) => `+${TABLA_HAEMA.mano[g - 1]} al daño físico de cada golpe cuerpo a cuerpo` },
  { id: "dolor", nombre: "Estigma del dolor", regiones: ["cabeza"], estigma: { tipo: "psíquico" }, texto: (g) => `+${TABLA_HAEMA.estigma[g - 1]} psíquico mágico por golpe cuerpo a cuerpo` },
  { id: "hierro", nombre: "Estigma del hierro", regiones: [...BRAZOS, "torso"], estigma: { tipo: "fuego" }, texto: (g) => `+${TABLA_HAEMA.estigma[g - 1]} de fuego mágico por golpe cuerpo a cuerpo` },
  { id: "haema", nombre: "Estigma de Haema", regiones: ["torso", "abdomen"], estigma: { tipo: "necrótico", cura: true }, texto: (g) => `+${TABLA_HAEMA.estigma[g - 1]} necrótico mágico por golpe cuerpo a cuerpo y se cura la mitad` },
  { id: "corazon", nombre: "Corazón de Haema", regiones: ["torso", "abdomen"], texto: (g) => `+${TABLA_HAEMA.corazon[g - 1]} PV máximos` },
  { id: "costra", nombre: "Costra del cauterio", regiones: ["abdomen", ...PIERNAS], texto: (g) => `protección leve al fuego (−${TABLA_HAEMA.costra[g - 1]} por golpe y ventaja en «quemado»)` },
  { id: "paso", nombre: "Paso del penitente", regiones: PIERNAS, texto: (g) => `+${dM(TABLA_HAEMA.paso[g - 1])} m de velocidad` },
  { id: "cadena", nombre: "Cadena de Haema", regiones: ["cuello", ...BRAZOS], texto: () => `cadenas a ${TABLA_HAEMA.cadena.alcance} m y +${TABLA_HAEMA.cadena.atletismo} al Atletismo` },
];
const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
/** Busca una runa por id o por nombre («estigma del dolor», «dolor», «corazón»…). */
export function buscarRunaHaema(t: string | undefined): RunaHaemaDef | undefined {
  const k = sinTildes(t ?? "").replace(/^(runa|tatuaje)( de| del)?\s+/, "").replace(/^estigma( de| del)?\s+/, "").replace(/^(la|el)\s+/, "");
  if (!k) return undefined;
  return RUNAS_HAEMA.find((r) => r.id === k) ?? RUNAS_HAEMA.find((r) => sinTildes(r.nombre).replace(/^estigma (de|del) /, "").startsWith(k) || sinTildes(r.nombre).startsWith(k) || k.startsWith(r.id));
}
/** Resuelve una región escrita («brazo derecho», «brazo», «cabeza»…) entre las válidas de la runa; la primera libre si hay varias o no se dice. */
export function resolverRegion(def: RunaHaemaDef, dicha: string | undefined, ocupadas: string[]): Region | string {
  const libres = def.regiones.filter((r) => !ocupadas.includes(r));
  if (!dicha?.trim()) return libres[0] ?? `ninguna libre (${def.regiones.join(", ")})`;
  const k = sinTildes(dicha);
  const coinciden = def.regiones.filter((r) => r === k || r.startsWith(k));
  if (!coinciden.length) return `«${dicha}» no vale para «${def.nombre}»: elige ${def.regiones.join(", ")}`;
  return coinciden.find((r) => !ocupadas.includes(r)) ?? `${coinciden[0]} ya lleva otra runa`;
}

/** Un tatuaje grabado: qué runa y en qué región. Vive en `Personaje.tatuajes` (opcional). */
export interface Tatuaje { runa: RunaHaemaId; region: string }
type ConHaema = Pick<Personaje, "clase" | "nivel"> & { tatuajes?: Tatuaje[]; pv_runa?: number };
const esFlag = (p: Pick<Personaje, "clase">) => p.clase === "Flagelante";

/** Los tatuajes que valen ahora: del Flagelante y hasta las casillas de su nivel. */
export function tatuajesActivos(p: ConHaema): Tatuaje[] {
  return esFlag(p) && p.tatuajes?.length ? p.tatuajes.slice(0, casillasHaema(p.nivel)) : [];
}
const tiene = (p: ConHaema, id: RunaHaemaId): boolean => tatuajesActivos(p).some((t) => t.runa === id);
const grado = (p: ConHaema) => gradoHaema(p.nivel);

/** Mano del penitente: daño plano por golpe cuerpo a cuerpo (0 si no la lleva). */
export const manoHaema = (p: ConHaema): number => (tiene(p, "mano") ? TABLA_HAEMA.mano[grado(p) - 1] : 0);
/** El Estigma activo (solo uno por Flagelante): su dado, tipo y si cura. */
export function estigmaDe(p: ConHaema): { id: RunaHaemaId; nombre: string; tipo: TipoDano; dado: string; cura: boolean } | undefined {
  for (const t of tatuajesActivos(p)) {
    const d = RUNAS_HAEMA.find((r) => r.id === t.runa);
    if (d?.estigma) return { id: d.id, nombre: d.nombre, tipo: d.estigma.tipo, dado: TABLA_HAEMA.estigma[grado(p) - 1], cura: !!d.estigma.cura };
  }
  return undefined;
}
/** Corazón de Haema: PV máximos que da ahora. */
export const pvRuna = (p: ConHaema): number => (tiene(p, "corazon") ? TABLA_HAEMA.corazon[grado(p) - 1] : 0);
/** Costra del cauterio: puntos que resta a cada golpe de fuego (0 si no la lleva). */
export const costraHaema = (p: ConHaema): number => (tiene(p, "costra") ? TABLA_HAEMA.costra[grado(p) - 1] : 0);
/** Paso del penitente: metros extra de velocidad. */
export const pasoHaema = (p: ConHaema): number => (tiene(p, "paso") ? TABLA_HAEMA.paso[grado(p) - 1] : 0);
/** Cadena de Haema: alcance de las cadenas y bono al Atletismo de las cadenas. */
export const alcanceCadenas = (p: ConHaema): number => (tiene(p, "cadena") ? TABLA_HAEMA.cadena.alcance : ALCANCE_CADENAS_BASE);
export const bonoCadenas = (p: ConHaema): number => (tiene(p, "cadena") ? TABLA_HAEMA.cadena.atletismo : 0);

/** Pone `pv_max` (y los PV) de acuerdo con el Corazón de Haema que vale ahora; recuerda lo ya aplicado en `pv_runa`. Devuelve el cambio (+/−) en PV máximos. */
export function ajustarPvRuna(p: Personaje): number {
  const meta = pvRuna(p), ya = p.pv_runa ?? 0, d = meta - ya;
  if (!d) return 0;
  p.pv_max = Math.max(1, p.pv_max + d);
  if (d > 0 && p.pv > 0) p.pv += d; // el tatuaje da los PV al grabarse
  p.pv = Math.min(p.pv, p.pv_max);
  if (meta) p.pv_runa = meta; else delete p.pv_runa;
  return d;
}

/** Línea de ficha de las runas. */
export function textoRunasHaema(p: ConHaema): string {
  if (!esFlag(p)) return "";
  const act = tatuajesActivos(p), max = casillasHaema(p.nivel);
  const l = act.map((t) => { const d = RUNAS_HAEMA.find((r) => r.id === t.runa)!; return `${d.nombre.toLowerCase()} (${t.region}, ${d.texto(grado(p))})`; });
  return `  Runas de Haema ${act.length}/${max}${l.length ? `: ${l.join(" · ")}` : " (sin tatuajes: grabar_runa)"}`;
}

// ------------------------------------------------------------------ cestos de sangre

export const NOMBRE_CESTOS = "Cestos de sangre";
/** Valores por grado (1/2/3/4). Mutables para el simulador. */
export const TABLA_CESTOS = {
  /** Usos por descanso corto. */
  usos: [1, 2, 2, 3],
  /** Asaltos que duran (el de la activación cuenta). */
  asaltos: [3, 4, 4, 5],
  /** Bono a la tirada de ataque cuerpo a cuerpo. */
  ataque: [1, 1, 1, 1],
  /** Bono al daño de cada golpe cuerpo a cuerpo. */
  dano: [1, 2, 2, 2],
  /** Fracción del daño que hiere (mín. 1) que cura al portador. */
  cura: 0.5,
  /** Tope de PV curados por asalto. */
  topeCura: [3, 6, 7, 7],
};
export interface EstadoCestos { asaltos: number; curado: number }
type ConCestos = ConHaema & { cestos?: EstadoCestos; pv: number; condiciones: string[] };
/** ¿Tiene los cestos conjurados ahora? (se disipan al caer a 0 PV). */
export const cestosActivos = (p: ConCestos): boolean => esFlag(p) && !!p.cestos && p.cestos.asaltos > 0 && p.pv > 0 && !p.condiciones.includes("muerto");
export const usosCestos = (p: ConHaema): number => TABLA_CESTOS.usos[grado(p) - 1];
export const asaltosCestos = (p: ConHaema): number => TABLA_CESTOS.asaltos[grado(p) - 1];
export const bonoAtaqueCestos = (p: ConCestos): number => (cestosActivos(p) ? TABLA_CESTOS.ataque[grado(p) - 1] : 0);
export const bonoDanoCestos = (p: ConCestos): number => (cestosActivos(p) ? TABLA_CESTOS.dano[grado(p) - 1] : 0);
export const topeCuraCestos = (p: ConHaema): number => TABLA_CESTOS.topeCura[grado(p) - 1];
/** Resumen de los Cestos de sangre de un grado (para la progresión y la descripción de la clase). */
export const resumenCestos = (g: 1 | 2 | 3 | 4): string => `${TABLA_CESTOS.usos[g - 1]} uso(s) por descanso corto, ${TABLA_CESTOS.asaltos[g - 1]} asaltos, +${TABLA_CESTOS.ataque[g - 1]} al ataque y +${TABLA_CESTOS.dano[g - 1]} al daño, cura hasta ${TABLA_CESTOS.topeCura[g - 1]} PV por asalto`;
export function textoCestos(p: ConCestos): string {
  if (!cestosActivos(p)) return "";
  return `  🩸 ${NOMBRE_CESTOS}: ${p.cestos!.asaltos} asalto(s) · +${TABLA_CESTOS.ataque[grado(p) - 1]} al ataque y +${TABLA_CESTOS.dano[grado(p) - 1]} al daño cuerpo a cuerpo · cada golpe que hiere deja hemorragia y cura (≤ ${topeCuraCestos(p)} PV/asalto; ya ${p.cestos!.curado})`;
}

// ------------------------------------------------------------------ sangre

/** Sin sangre: no-muertos, constructos, autómatas, elementales y lo que no es carne (la regla de la Sangre ajena). Sobre ellos no hay hemorragia ni cura. */
export const SIN_SANGRE = /no-muerto|no muerto|ghul|espectro|vampiro|esqueleto|aut[oó]mata|constructo|hambriento|ceniza viva|elemental|objeto|estatua|golem|gólem/i;
/** ¿Es de carne con sangre (no no-muertos, objetos, construcciones ni criaturas sin sangre)? No mira si sigue en pie. */
export function conSangre(c: Combatiente): boolean {
  const naturaleza = c.tipo === "criatura" ? `${c.j.definicion.temple ?? ""} ${c.j.definicion.nombre} ${c.j.definicion.descripcion}` : c.tipo === "pnj" ? c.n.temple ?? "" : c.p.condiciones.join(" ");
  return !SIN_SANGRE.test(naturaleza);
}
/** ¿Es sangre viva que sirve: con sangre y aún en pie? */
export function sangreViva(c: Combatiente): boolean {
  if (c.tipo === "pj" && (c.p.condiciones.includes("muerto") || c.p.pv <= 0)) return false;
  if (c.tipo === "criatura" && c.j.pv <= 0) return false;
  if (c.tipo === "pnj" && c.n.pv !== undefined && c.n.pv <= 0) return false;
  return conSangre(c);
}

// ------------------------------------------------------------------ reglas (consultar_reglas clase Flagelante)

export const REGLAS_RUNAS_HAEMA = `## Runas de Haema (tatuajes del Flagelante; grabar_runa {quien, runa, region, accion?: grabar|quitar|ver})
- Se tatúan con aguja de hueso y la propia sangre del penitente. NO son conjuros: sin Ceniza, sin don arcano. NO cuestan material, PV ni herida y no dejan debilidad: solo ${HORAS_TATUAJE} hora de reloj, nunca en pleno combate. Quitar un tatuaje es libre e inmediato (accion quitar) y deja el hueco.
- Casillas: 1 (niveles 1-4), 2 (5-8), 3 (9-12), 4 (13+). Una runa por región del cuerpo y cada runa una sola vez; un solo Estigma a la vez. Regiones: cabeza, cuello, torso, abdomen, brazo izquierdo/derecho, pierna izquierda/derecha (sin región, se pone en la primera libre válida). Con más tatuajes que casillas (bajó de nivel), valen los primeros.
- Valores por grado (casilla 1/2/3/4):
${RUNAS_HAEMA.map((r) => `  · ${r.nombre} (${r.regiones.join(", ")}): ${[1, 2, 3, 4].map((g) => r.texto(g)).filter((t, i, a) => a.indexOf(t) === i).join(" → ")}`).join("\n")}
- Los golpes los aplica el motor solo (pasivo): la Mano suma al daño como la Comunión del dolor (no se dobla en crítico); el Estigma es UN solo dado extra por golpe cuerpo a cuerpo (los kunais arrojados no), doblado en crítico y a la mitad en roce, y pasa por aplicarDano como daño MÁGICO: lo frenan las resistencias, las inmunidades y la vulnerabilidad del tipo (una sola mitad por tipo), pero salta la «resistencia al daño no mágico» y la armadura por regiones no lo frena. No se suma a la Descarga del Tritón ni a la runa de forja del Enano (prioridad: Descarga, forja, Estigma). No deja estado por daño.
- Estigma de Haema (necrótico): el Flagelante recupera la mitad del daño que hace (mín. 1) si el objetivo tiene sangre viva (no no-muertos, objetos ni construcciones). No cierra hemorragias.
- Corazón de Haema: sube los PV máximos al grabarlo (y los PV actuales) y los baja al quitarlo; al subir de nivel el motor reajusta su bono. Si repites guardar_personaje con otro pv_max, cuenta como el nuevo máximo base.
- Costra del cauterio: protección leve al fuego (resta puntos a cada golpe de fuego y da ventaja en la salvación de «quemado»; no suma a una resistencia completa). Paso del penitente: suma a la velocidad en metros. Cadena de Haema: las Cadenas llegan a 9 m (en vez de 6) y suman +2 a la prueba de Atletismo.
- Las heridas ya no existen como mecánica (solo PV y hemorragia): los tatuajes no se apagan ni duermen por heridas. Si el DM quiere un tatuaje dañado o robado, lo narra y usa grabar_runa quitar.`;

export const REGLAS_CESTOS = `## Cestos de sangre (habilidad del Flagelante; INTERPRETACIÓN propuesta, a confirmar)
- Guanteletes de sangre de Haema: la sangre del devoto se endurece en puños y se afila en garras. usar_recurso {quien, recurso: «${NOMBRE_CESTOS}»}: acción adicional, solo en combate, no cuesta tatuaje. Usos por descanso corto: ${TABLA_CESTOS.usos.join("/")} (grado 1/2/3/4: niveles 1, 5, 9, 13). Un solo conjuro activo a la vez: no se renueva ni se acumula (el uso no se gasta).
- Duración: ${TABLA_CESTOS.asaltos.join("/")} asaltos según el grado (el de la activación cuenta; el motor los descuenta en siguiente_asalto). Se disipan al acabar el tiempo, al caer a 0 PV, al acabar el combate y con el descanso.
- Mientras duran: +${TABLA_CESTOS.ataque.join("/")} a la tirada de ataque y +${TABLA_CESTOS.dano.join("/")} al daño de cada golpe cuerpo a cuerpo (el motor lo suma solo, no lo repitas).
- Cada golpe que hiere (daño > 0): el objetivo queda con HEMORRAGIA (−1 PV por asalto hasta detenerla; criaturas y PNJ también la sufren al cambiar de asalto en combate; la de una criatura acaba con el combate) y el Flagelante se cura la mitad del daño que hizo (mín. 1), hasta ${TABLA_CESTOS.topeCura.join("/")} PV por asalto y sin pasar de sus PV máximos.
- Sin sangre: sobre no-muertos, objetos, construcciones, autómatas y elementales no hay hemorragia ni cura (los mismos que la Sangre ajena no sirve). Un golpe que no hiere (la armadura lo frena del todo) tampoco.
- Variante no implementada: que la hemorragia fuera también autoinfligida como coste. La Sangre fría del Flagelante (su hemorragia no le quita PV) ya la anularía.`;
