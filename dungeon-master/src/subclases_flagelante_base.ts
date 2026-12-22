// Subclases del Flagelante (docs/FLAGELANTE_SUBCLASES.md, BALANCE §47; decisión del usuario). Parte sin dependencias de la mecánica (la usan la ficha, el combate y los recursos).
//
// INTERRUPTOR POR PARTIDA `reglas_subclases` (Partida y Personaje), como `reglas_armadura`: solo `nuevaPartida` lo escribe; el personaje lo hereda de SU partida al crearse.
// Sin él nada existe: no se puede elegir subclase y todas las funciones de aquí devuelven «nada» (Flagelantes de partidas empezadas antes: idénticos).
//
// NIVELES. La elección llega en el nivel REAL 3 (NIVEL_SUBCLASE; excepción deliberada al desplazamiento, como NIVEL_PRESA_MARCADA: un valle de rasgos entre el 1 y el 7 sería peor);
// los rasgos siguientes sí van con nvl(): nivel real 3 (rango 1), 6 = nvl(4) (rango 2), 11 = nvl(9) (rango 3) y 17 = nvl(15) (rango 4).
import type { Personaje } from "./estado.js";
import type { TipoDano } from "./danos.js";
import { nvl } from "./niveles.js";

export const VERSION_REGLAS_SUBCLASES = 1;
/** ¿Aplica esta partida o este personaje las subclases del Flagelante? (Sin el campo: no existen.) */
export const reglasSubclasesNuevas = (x?: { reglas_subclases?: number }): boolean => (x?.reglas_subclases ?? 0) >= 1;
/** Nivel real en el que el Flagelante elige subclase y recibe su primer rasgo (no se desplaza: excepción documentada). */
export const NIVEL_SUBCLASE = 3;

export type IdSubclase = "merced" | "astral" | "dragon" | "borracho";
export const NOMBRES_SUBCLASE: Record<IdSubclase, string> = { merced: "Merced", astral: "Yo astral", dragon: "Dragón ascendente", borracho: "Maestro borracho" };
const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/** Busca una subclase por id o por nombre (con o sin tildes, «piedad» = Merced). */
export function buscarSubclase(texto: string | undefined): IdSubclase | undefined {
  const t = sinTildes(texto ?? "");
  if (!t) return undefined;
  if (/merced|piedad/.test(t)) return "merced";
  if (/astral/.test(t)) return "astral";
  if (/dragon/.test(t)) return "dragon";
  if (/borrach/.test(t)) return "borracho";
  return undefined;
}
/** El elemento del Dragón ascendente a partir de un texto («fuego», «frio», «relampago»…); sin él, fuego. */
export function buscarElemento(texto: string | undefined): TipoDano | undefined {
  const t = sinTildes(texto ?? "");
  if (!t) return undefined;
  if (/fuego|llama|ign/.test(t)) return "fuego";
  if (/frio|hielo|gelid/.test(t)) return "frío";
  if (/electr|rayo|relamp|trueno/.test(t)) return "eléctrico";
  if (/acid|corros/.test(t)) return "ácido";
  if (/veneno|toxic|ponzo/.test(t)) return "veneno";
  return undefined;
}

type ConSub = Pick<Personaje, "clase" | "nivel"> & { reglas_subclases?: number; subclase?: string; subclase_elemento?: string };
/** ¿Puede elegir subclase (Flagelante nivel 3+, partida nueva, aún sin ella)? */
export const puedeElegirSubclase = (p: ConSub): boolean => p.clase === "Flagelante" && reglasSubclasesNuevas(p) && p.nivel >= NIVEL_SUBCLASE;
/** Su subclase activa (solo con el interruptor y a partir del nivel 3), o undefined. */
export function subclaseDe(p: ConSub): IdSubclase | undefined {
  if (p.clase !== "Flagelante" || !reglasSubclasesNuevas(p) || p.nivel < NIVEL_SUBCLASE) return undefined;
  return buscarSubclase(p.subclase);
}
/** Rango de la subclase por nivel: 1 (nivel real 3), 2 (6 = nvl(4)), 3 (11 = nvl(9)), 4 (17 = nvl(15)); 0 sin subclase. */
export const rangoSub = (p: ConSub): 0 | 1 | 2 | 3 | 4 => (!subclaseDe(p) ? 0 : p.nivel >= nvl(15) ? 4 : p.nivel >= nvl(9) ? 3 : p.nivel >= nvl(4) ? 2 : 1);
const es = (p: ConSub, id: IdSubclase): boolean => subclaseDe(p) === id;
const porRango = <T>(p: ConSub, t: readonly [T, T, T, T]): T => t[Math.max(1, rangoSub(p)) - 1];

// ------------------------------------------------------------------ cifras (BALANCE §47; propuesta a confirmar)
export const TABLA_SUB = {
  /** Merced: dado de la Mano piadosa (+ mod. SAB desde el rango 2), nº de aliados que cura, Bálsamo de dolor (dado, usos), Intercesión (dado, usos por descanso largo). */
  merced: { mano: ["1d4", "1d6", "1d8", "2d6"], aliados: [1, 1, 1, 2], balsamo: ["", "2d6", "3d6", "4d6"], usosBalsamo: [0, 2, 2, 3], intercesion: ["", "", "3d8", "4d8"], usosIntercesion: [0, 0, 1, 2] },
  /** Yo astral: alcance extra de los golpes (m), Ráfaga astral (dado, usos, blancos), usos extra del Golpe aturdidor. */
  astral: { alcance: [4, 4, 6, 6], rafaga: ["", "2d8", "3d8", "4d8"], usosRafaga: [0, 2, 2, 3], blancos: [0, 2, 2, 3], aturdir: [0, 0, 0, 1] },
  /** Dragón ascendente: dado elemental por golpe, Aliento ascendente (dado, usos). */
  dragon: { golpe: ["1d4", "1d4", "1d6", "1d8"], aliento: ["", "3d6", "4d6", "5d6"], usosAliento: [0, 1, 1, 2] },
  /** Maestro borracho: usos de Finta ebria y de Remolino, metros que desplaza el Remolino, nivel de dolor desde el que Tambaleo da desventaja al primer golpe cuerpo a cuerpo. */
  borracho: { usosFinta: [0, 3, 3, 4], usosRemolino: [0, 0, 2, 3], metros: [0, 0, 3, 4.5], dolorTambaleo: [0, 0, 3, 2] },
} as const;

// ------------------------------------------------------------------ Merced
export const manoPiadosa = (p: ConSub): { dado: string; sab: boolean; aliados: number } | undefined => (es(p, "merced") ? { dado: porRango(p, TABLA_SUB.merced.mano), sab: rangoSub(p) >= 2, aliados: porRango(p, TABLA_SUB.merced.aliados) } : undefined);
export const usosBalsamo = (p: ConSub): number => (es(p, "merced") ? porRango(p, TABLA_SUB.merced.usosBalsamo) : 0);
export const usosIntercesion = (p: ConSub): number => (es(p, "merced") ? porRango(p, TABLA_SUB.merced.usosIntercesion) : 0);
export const dadoBalsamo = (p: ConSub): string => porRango(p, TABLA_SUB.merced.balsamo);
export const dadoIntercesion = (p: ConSub): string => porRango(p, TABLA_SUB.merced.intercesion);

// ------------------------------------------------------------------ Yo astral
/** Alcance cuerpo a cuerpo (m) con los brazos astrales; 0 si no es Yo astral. */
export const alcanceAstral = (p: ConSub): number => (es(p, "astral") ? porRango(p, TABLA_SUB.astral.alcance) : 0);
/** Brazos astrales: sus golpes sin armas se hacen con SAB. */
export const golpeConSab = (p: ConSub): boolean => es(p, "astral");
export const usosRafaga = (p: ConSub): number => (es(p, "astral") ? porRango(p, TABLA_SUB.astral.usosRafaga) : 0);
export const dadoRafaga = (p: ConSub): string => porRango(p, TABLA_SUB.astral.rafaga);
export const blancosRafaga = (p: ConSub): number => porRango(p, TABLA_SUB.astral.blancos);
/** Mente astral (rango 3): ventaja en las salvaciones contra miedo y hechizos, y el Paso elusivo se tira con el mejor de DES y SAB. */
export const menteAstral = (p: ConSub): boolean => es(p, "astral") && rangoSub(p) >= 3;
/** Usos extra del Golpe aturdidor (rango 4 del Yo astral). */
export const usosAturdirExtra = (p: ConSub): number => (es(p, "astral") ? porRango(p, TABLA_SUB.astral.aturdir) : 0);

// ------------------------------------------------------------------ Dragón ascendente
export const elementoDragon = (p: ConSub): TipoDano => buscarElemento(p.subclase_elemento) ?? "fuego";
/** El dado elemental por golpe cuerpo a cuerpo (mágico, un solo dado extra por golpe) o undefined. */
export const golpeDragon = (p: ConSub): { dado: string; tipo: TipoDano } | undefined => (es(p, "dragon") ? { dado: porRango(p, TABLA_SUB.dragon.golpe), tipo: elementoDragon(p) } : undefined);
export const usosAliento = (p: ConSub): number => (es(p, "dragon") ? porRango(p, TABLA_SUB.dragon.usosAliento) : 0);
export const dadoAliento = (p: ConSub): string => porRango(p, TABLA_SUB.dragon.aliento);
/** Sangre dracónica: resistencia a su elemento. */
export const resistenciaDragon = (p: ConSub): TipoDano | undefined => (es(p, "dragon") ? elementoDragon(p) : undefined);

// ------------------------------------------------------------------ Maestro borracho
/** Paso tambaleante: se mueve sin provocar ataques de oportunidad. */
export const sinProvocar = (p: ConSub): boolean => es(p, "borracho");
export const usosFinta = (p: ConSub): number => (es(p, "borracho") ? porRango(p, TABLA_SUB.borracho.usosFinta) : 0);
export const usosRemolino = (p: ConSub): number => (es(p, "borracho") ? porRango(p, TABLA_SUB.borracho.usosRemolino) : 0);
export const metrosRemolino = (p: ConSub): number => porRango(p, TABLA_SUB.borracho.metros);
/** Tambaleo: nivel de dolor (1-4) desde el que el primer ataque cuerpo a cuerpo de cada asalto contra él tiene desventaja; 0 si no lo tiene. */
export const dolorTambaleo = (p: ConSub): number => (es(p, "borracho") ? porRango(p, TABLA_SUB.borracho.dolorTambaleo) : 0);

// ------------------------------------------------------------------ texto
export function textoSubclase(p: ConSub): string {
  const id = subclaseDe(p);
  if (!id) return puedeElegirSubclase(p) ? "  🌀 Subclase: aún sin elegir (Merced, Yo astral, Dragón ascendente o Maestro borracho): el DM la fija con modificar_personaje {subclase}" : "";
  const r = rangoSub(p);
  const rasgos: Record<IdSubclase, string[]> = {
    merced: [`Mano piadosa (cada asalto, el primer golpe que hiere cura ${porRango(p, TABLA_SUB.merced.mano)}${r >= 2 ? "+SAB" : ""} al aliado más herido)`, ...(r >= 2 ? [`Bálsamo de dolor (${usosBalsamo(p)}/descanso corto)`] : []), ...(r >= 3 ? [`Intercesión (${usosIntercesion(p)}/descanso largo)`] : [])],
    astral: [`Brazos astrales (golpes sin armas con SAB, alcance ${alcanceAstral(p)} m)`, ...(r >= 2 ? [`Ráfaga astral (${usosRafaga(p)}/descanso corto, ${dadoRafaga(p)} de fuerza)`] : []), ...(r >= 3 ? ["Mente astral (ventaja contra miedo y hechizos; Paso elusivo con SAB)"] : [])],
    dragon: [`Sangre dracónica (${elementoDragon(p)}: resiste y +${porRango(p, TABLA_SUB.dragon.golpe)} por golpe)`, ...(r >= 2 ? [`Aliento ascendente (${usosAliento(p)}/descanso corto, ${dadoAliento(p)})`] : [])],
    borracho: ["Paso tambaleante (se mueve sin provocar)", ...(r >= 2 ? [`Finta ebria (${usosFinta(p)}/descanso corto)`] : []), ...(r >= 3 ? [`Remolino (${usosRemolino(p)}/descanso corto), Tambaleo (dolor ${dolorTambaleo(p)}+)`] : [])],
  };
  return `  🌀 Subclase ${NOMBRES_SUBCLASE[id]} (rango ${r}/4): ${rasgos[id].join(" · ")}`;
}

/** Reglas para consultar_reglas {tema: "clase", nombre: "Flagelante"} (el prompt fijo solo lleva una línea). */
export const REGLAS_SUBCLASES_FLAGELANTE = `## Subclases del Flagelante (solo partidas nuevas, interruptor reglas_subclases; el DM la fija con modificar_personaje {nombre, subclase, elemento?} a partir del nivel 3, una sola vez; propuesta a confirmar)
- Rangos por nivel: 1 en el nivel 3, 2 en el 6, 3 en el 11, 4 en el 17. Sus rasgos usan SAB (CD 8 + competencia + SAB) y se gastan con usar_recurso; la ficha muestra los usos y el rango. Quien ya jugaba sin interruptor no tiene subclases.
- MERCED (Piedad): Mano piadosa (pasiva): una vez por asalto, el primer golpe cuerpo a cuerpo que hiere cura al aliado más herido (1d4; 1d6+SAB en rango 2; 1d8+SAB; 2d6+SAB y a dos aliados en rango 4). Bálsamo de dolor (rango 2; acción adicional, 2/descanso corto, 3 en rango 4; usar_recurso {objetivo}): toca a un aliado a su alcance: 2d6/3d6/4d6 + SAB, cierra su hemorragia y quita una condición (envenenado, asustado, cegado, aturdido…). Intercesión (rango 3; reacción, 1/descanso largo, 2 en rango 4): un aliado a 9 m, incluso a 0 PV, recupera 3d8/4d8 + SAB y se levanta.
- YO ASTRAL: Brazos astrales (rango 1): sus golpes sin armas (Haemajitsu) usan SAB para atacar y dañar, y todos sus golpes cuerpo a cuerpo alcanzan 4 m (6 m desde el rango 3). Ráfaga astral (rango 2; acción adicional, 2/descanso corto, 3 en rango 4; usar_recurso {objetivos}): hasta 2 blancos (3 en rango 4) a 9 m, salvación de CON, 2d8/3d8/4d8 de fuerza (mitad si salva). Mente astral (rango 3): ventaja en salvaciones contra miedo y hechizos y Paso elusivo con el mejor de DES y SAB. Rango 4: +1 uso de Golpe aturdidor.
- DRAGÓN ASCENDENTE: elige elemento (fuego, frío, eléctrico, ácido o veneno; por defecto fuego). Sangre dracónica (rango 1): resistencia a ese daño y +1d4 (1d6 en rango 3, 1d8 en rango 4) mágico de ese tipo en cada golpe cuerpo a cuerpo (un solo dado extra: no suma a runas, Estigma ni Filo de brasa). Aliento ascendente (rango 2; 1/descanso corto, 2 en rango 4; usar_recurso {objetivos}): hasta 3 blancos a 6 m, salvación de DES, 3d6/4d6/5d6 del elemento (mitad si salva) y su estado si falla.
- MAESTRO BORRACHO: Paso tambaleante (rango 1): se mueve sin provocar ataques de oportunidad. Finta ebria (rango 2; acción adicional, 3/descanso corto, 4 en rango 4; usar_recurso {objetivo}): Acrobacias contra Atletismo o Acrobacias del enemigo a su alcance; si gana, su siguiente ataque contra él tiene ventaja. Remolino (rango 3; acción adicional, 2/descanso corto, 3 en rango 4; usar_recurso {objetivo}): como la finta, y si gana desplaza al enemigo 3 m (4,5 en rango 4) lejos de él. Tambaleo (rango 3): con dolor 3 o más (2 en rango 4), el primer ataque cuerpo a cuerpo de cada asalto contra él tiene desventaja.`;
