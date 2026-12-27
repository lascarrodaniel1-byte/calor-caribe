// Parte sin dependencias del motor del Artificiero (la usan la ficha, el formulario, el prompt, los recursos, la CA, la velocidad y las pruebas).
// Es el INGENIERO DE RELIQUIAS de Velmora: repara y activa huesos de dioses muertos y ceniza como ingenios en la ruina. No es magia de hechicería (su magia es
// un cupo corto de apoyo), ni frascos del Barbero-Cirujano, ni la forja del Berserker. Reglas y propuestas a confirmar en docs/ARTIFICIERO.md y BALANCE §43.
import { nuevoDeLista, NUEVOS_ARTIFICIERO } from "./hechizos_base.js";
import type { Personaje } from "./estado.js";
import type { Escuela } from "./magia.js";
import { nvl } from "./niveles.js";
import { donDeClase, reglasClasesNuevas } from "./reglas_clases_base.js";

export const CLASE_ARTIFICIERO = "Artificiero";
export const esArtificiero = (p: { clase: string }): boolean => p.clase === CLASE_ARTIFICIERO;

const mod = (v: number): number => Math.floor((v - 10) / 2);
const modInt = (p: Pick<Personaje, "atributos">): number => mod(p.atributos.int);
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const competenciaDe = (p: Pick<Personaje, "nivel">): number => 2 + Math.floor((p.nivel - 1) / 4);

/** Valores ajustables a propósito (el simulador de equilibrio los mueve sin editar el fichero: tests/balance/artificiero.ts). PROPUESTA A CONFIRMAR. */
export const AJUSTE = {
  /** Autómata: PV = base + por_nivel × nivel; CA = 13 + nivel / 4; golpe de pistón con INT. */
  autoPvBase: 5, autoPvNivel: 4, autoCaBase: 13,
  /** Fusión: CA 12 + DES (máx. 2) + 1 desde el nivel real 5 + 1 desde el 9. */
  fusionCaBase: 12,
  /** Granada de ceniza: dados d6 de fuego (2 al empezar, +1 en los niveles 7, 11 y 15). */
  granadaBase: 2,
  /** Torreta: dado de daño por asalto (3 asaltos). */
  torretaDado: "1d8", torretaAsaltos: 3,
  /** Reparar: dado que cura. */
  repararDado: "1d8",
};

// ---------------------------------------------------------------- competencias y pericias (campos de su oficio)
/** Competencias fijas de oficio: Arcanos (reliquias), Historia (dioses muertos y Ceniza), Investigación y Juego de manos (mecanismos). Además, herramientas de ingeniero (cerrajería, forja de ceniza y reparación de constructos; narrativas, dan ventaja por el motivo). */
export const COMPETENCIAS_FIJAS = ["arcanos", "historia", "investigacion", "juego_de_manos"] as const;
/** Competencias extra que elige: 2 al crear y una tercera desde el nivel 7. */
export const COMPETENCIAS_ELEGIBLES = ["medicina", "percepcion", "naturaleza", "supervivencia", "perspicacia", "sigilo"] as const;
export const NOMBRE_HABILIDAD_ART: Record<string, string> = { arcanos: "Arcanos", historia: "Historia", investigacion: "Investigación", juego_de_manos: "Juego de manos", medicina: "Medicina", percepcion: "Percepción", naturaleza: "Naturaleza", supervivencia: "Supervivencia", perspicacia: "Perspicacia", sigilo: "Sigilo" };
export const maxCompetenciasExtra = (nivel: number): number => (nivel >= nvl(5) ? 3 : 2);
const POR_DEFECTO_EXTRA = ["medicina", "percepcion", "naturaleza"];
/** Las competencias extra: las que eligió (hasta el máximo de su nivel) y, si faltan, las de serie (Medicina, Percepción, Naturaleza). */
export function competenciasExtra(p: { clase: string; nivel: number; competencias_art?: string[] }): string[] {
  if (!esArtificiero(p)) return [];
  const max = maxCompetenciasExtra(p.nivel);
  const l = (p.competencias_art ?? []).filter((x, i, a) => (COMPETENCIAS_ELEGIBLES as readonly string[]).includes(x) && a.indexOf(x) === i).slice(0, max);
  for (const d of POR_DEFECTO_EXTRA) if (l.length < max && !l.includes(d)) l.push(d);
  return l;
}
/** Todas las habilidades en las que es competente (fijas + extra). */
export const competenciasArtificiero = (p: { clase: string; nivel: number; competencias_art?: string[] }): string[] => (esArtificiero(p) ? [...COMPETENCIAS_FIJAS, ...competenciasExtra(p)] : []);
/** Pericias (competencia doble): una desde el nivel real 5 y otra desde el 9, entre sus competencias fijas (por defecto Arcanos e Investigación). Niveles REALES, sin desplazar. */
export const NIVEL_PERICIA_1 = nvl(3), NIVEL_PERICIA_2 = nvl(7); // = niveles reales 5 y 9
export const maxPericiasArt = (nivel: number): number => (nivel >= nvl(7) ? 2 : nivel >= nvl(3) ? 1 : 0);
export function periciasArtificiero(p: { clase: string; nivel: number; pericias_art?: string[] }): string[] {
  if (!esArtificiero(p)) return [];
  const max = maxPericiasArt(p.nivel);
  const l = (p.pericias_art ?? []).filter((x, i, a) => (COMPETENCIAS_FIJAS as readonly string[]).includes(x) && a.indexOf(x) === i).slice(0, max);
  for (const d of ["arcanos", "investigacion", "historia", "juego_de_manos"]) if (l.length < max && !l.includes(d)) l.push(d);
  return l;
}
/** Comprueba la elección de competencias extra o pericias. Devuelve el motivo del rechazo o null. */
export function errorCompetencias(p: { clase: string; nivel: number }, extra?: string[], pericias?: string[]): string | null {
  if (!esArtificiero(p)) return "Solo el Artificiero elige estas competencias.";
  if (extra) {
    if (extra.some((x) => !(COMPETENCIAS_ELEGIBLES as readonly string[]).includes(x))) return `Competencias extra solo entre ${COMPETENCIAS_ELEGIBLES.join(", ")}.`;
    if (new Set(extra).size !== extra.length) return "No repitas competencias.";
    if (extra.length > maxCompetenciasExtra(p.nivel)) return `A nivel ${p.nivel} elige ${maxCompetenciasExtra(p.nivel)} competencias extra como mucho (3 desde el nivel ${nvl(5)}).`;
  }
  if (pericias) {
    if (pericias.some((x) => !(COMPETENCIAS_FIJAS as readonly string[]).includes(x))) return `Pericia solo entre ${COMPETENCIAS_FIJAS.join(", ")}.`;
    if (new Set(pericias).size !== pericias.length) return "No repitas pericias.";
    if (pericias.length > maxPericiasArt(p.nivel)) return `A nivel ${p.nivel} tiene ${maxPericiasArt(p.nivel)} pericia(s) como mucho (una desde el nivel ${NIVEL_PERICIA_1} y otra desde el ${NIVEL_PERICIA_2}).`;
  }
  return null;
}

/** Ventaja contextual en una prueba por el MOTIVO (patrón de las demás clases): oficio de ingeniero de reliquias. Devuelve el nombre del rasgo o null. */
export function ventajaArtificiero(p: Personaje, hab: string | undefined, motivoNorm: string): string | null {
  if (!esArtificiero(p) || !hab) return null;
  if (["juego_de_manos", "investigacion", "arcanos"].includes(hab) && /repar|desactiv|desarm|mecanism|cerradur|engranaj|resorte|constructo|automata|ingenio|trampa mecanica|manitas/.test(motivoNorm)) return "Manitas de ingeniero (reparar, desactivar y cerrajería)";
  if (["arcanos", "historia", "investigacion"].includes(hab) && /reliquia|descifr|inscripcion|runa|hueso de dios|dios muerto|ceniza|activar|forj/.test(motivoNorm)) return "Ojo de reliquias (descifrar y activar)";
  if (["arcanos", "investigacion", "juego_de_manos"].includes(hab) && /forj|fundir|templar|yunque|soldar/.test(motivoNorm)) return "Forja de ceniza";
  return null;
}

// ---------------------------------------------------------------- infusiones
export interface Infusion { plano: string; objeto: string; por: string; tipo?: string; mas?: number }
export type SobreQue = "arma" | "defensa" | "calzado" | "cabeza";
export interface DefPlano { id: string; nombre: string; sobre: SobreQue; efecto: string }
/** Los 6 planos de infusión (propuesta a confirmar). */
export const PLANOS: readonly DefPlano[] = [
  { id: "arma_ceniza", nombre: "Arma de ceniza", sobre: "arma", efecto: "+1 al ataque y al daño (+2 desde el nivel 11) y el arma cuenta como mágica" },
  { id: "filo_brasa", nombre: "Filo de brasa", sobre: "arma", efecto: "+1d4 de fuego por golpe (mágico; un solo dado extra por golpe)" },
  { id: "escudo_pulsos", nombre: "Escudo de pulsos", sobre: "defensa", efecto: "+1 a la CA de quien lo lleva" },
  { id: "coraza_resonancia", nombre: "Coraza de resonancia", sobre: "defensa", efecto: "resistencia a un tipo de daño elegido: fuego, frío, eléctrico, ácido, veneno o necrótico" },
  { id: "botas_impulso", nombre: "Botas de impulso", sobre: "calzado", efecto: "+3 m de velocidad" },
  { id: "lente_vigia", nombre: "Lente de vigía", sobre: "cabeza", efecto: "ventaja en Percepción para notar emboscadas y trampas" },
];
export const TIPOS_RESONANCIA = ["fuego", "frío", "eléctrico", "ácido", "veneno", "necrótico"] as const;
export const planoDe = (x: string): DefPlano | undefined => PLANOS.find((d) => d.id === norm(x).replace(/\s+/g, "_") || norm(d.nombre) === norm(x));
/** Infusiones activas a la vez: 1, 3 desde el nivel 4, 4 desde el 7 y 5 desde el 11. Planos conocidos: una más (4, 5, 6) y 3 en el nivel 1. */
export const cupoInfusiones = (nivel: number): number => (nivel >= nvl(9) ? 5 : nivel >= nvl(5) ? 4 : nivel >= nvl(2) ? 3 : 1);
export const planosMax = (nivel: number): number => Math.max(3, cupoInfusiones(nivel) + 1);
const PLANOS_DE_SERIE = ["arma_ceniza", "escudo_pulsos", "filo_brasa", "coraza_resonancia", "botas_impulso", "lente_vigia"];
/** Planos que conoce: los que eligió (hasta su máximo) y, si faltan, los de serie por orden. */
export function planosConocidos(p: { clase: string; nivel: number; planos?: string[] }): string[] {
  if (!esArtificiero(p)) return [];
  const max = planosMax(p.nivel);
  const l = (p.planos ?? []).filter((x, i, a) => PLANOS.some((d) => d.id === x) && a.indexOf(x) === i).slice(0, max);
  for (const d of PLANOS_DE_SERIE) if (l.length < max && !l.includes(d)) l.push(d);
  return l;
}
/** El bono de «Arma de ceniza» según el nivel del Artificiero que la infundió. */
export const bonoArmaCeniza = (nivelArt: number): number => (nivelArt >= nvl(9) ? 2 : 1);
export const DADO_FILO_BRASA = "1d4";

const conLaMisma = (inventario: readonly string[], objeto: string): boolean => {
  const o = norm(objeto);
  return inventario.some((x) => { const n = norm(x); return n === o || n.includes(o) || o.includes(n); });
};
/** Infusiones vigentes que lleva este personaje (solo las de objetos que sigue llevando). */
export function infusionesDe(p: Pick<Personaje, "infusiones" | "inventario">): Infusion[] {
  return (p.infusiones ?? []).filter((i) => conLaMisma(p.inventario, i.objeto));
}
const delPlano = (p: Pick<Personaje, "infusiones" | "inventario">, id: string): Infusion[] => infusionesDe(p).filter((i) => i.plano === id);
const mismaArma = (i: Infusion, arma?: string): boolean => { if (!arma) return false; const a = norm(arma), o = norm(i.objeto); return a.includes(o) || o.includes(a); };
/** Arma de ceniza en el arma con la que ataca: bono al ataque y al daño (y mágica). */
export function armaDeCeniza(p: Pick<Personaje, "infusiones" | "inventario">, arma?: string): number {
  const i = delPlano(p, "arma_ceniza").find((x) => mismaArma(x, arma));
  return i ? bonoArmaCeniza(i.mas ?? 1) : 0;
}
/** Filo de brasa en el arma con la que ataca. */
export const filoDeBrasa = (p: Pick<Personaje, "infusiones" | "inventario">, arma?: string): boolean => delPlano(p, "filo_brasa").some((x) => mismaArma(x, arma));
/** ¿Está el arma infundida de algún modo mágico (Arma de ceniza o Filo de brasa)? Para saltar la «resistencia al daño no mágico». */
export const armaInfundidaMagica = (p: Pick<Personaje, "infusiones" | "inventario">, arma?: string): boolean => armaDeCeniza(p, arma) > 0 || filoDeBrasa(p, arma);
/** Escudo de pulsos: +1 CA por cada pieza infundida (como mucho una cuenta). */
export const bonoCaPulsos = (p: Pick<Personaje, "infusiones" | "inventario">): number => (delPlano(p, "escudo_pulsos").length ? 1 : 0);
/** Coraza de resonancia: los tipos a los que resiste. */
export const resistenciasResonancia = (p: Pick<Personaje, "infusiones" | "inventario">): { tipo: string; motivo: string }[] =>
  delPlano(p, "coraza_resonancia").filter((i) => i.tipo).map((i) => ({ tipo: i.tipo!, motivo: `Coraza de resonancia (${i.objeto}): resistencia a ${i.tipo}` }));
/** Botas de impulso: +3 m. */
export const bonoBotas = (p: Pick<Personaje, "infusiones" | "inventario">): number => (delPlano(p, "botas_impulso").length ? 3 : 0);
/** Lente de vigía: ventaja en Percepción por el motivo. */
export const lenteDeVigia = (p: Pick<Personaje, "infusiones" | "inventario">, hab: string | undefined, motivoNorm: string): boolean => hab === "percepcion" && delPlano(p, "lente_vigia").length > 0 && /emboscad|trampa|acech|vigil/.test(motivoNorm);

// ---------------------------------------------------------------- autómata de ceniza
export interface Automata { nombre: string; pv: number; inutil?: boolean; fusionado?: boolean; /** Arma que lleva (nivel alto, partidas nuevas): salió del inventario del Artificiero. */ arma?: string }
export const pvAutomata = (nivel: number): number => AJUSTE.autoPvBase + AJUSTE.autoPvNivel * nivel;
export const caAutomata = (nivel: number): number => AJUSTE.autoCaBase + Math.floor(nivel / 4);
/** Golpe de pistón: 1d6 (1d8 desde el nivel 7, 1d10 desde el 11) + INT contundente; ataca con competencia + INT. */
export const dadoAutomata = (nivel: number): string => (nivel >= nvl(9) ? "1d10" : nivel >= nvl(5) ? "1d8" : "1d6");
/** Nivel real desde el que el autómata puede llevar un arma (partidas nuevas; PROPUESTA A CONFIRMAR, BALANCE §43): nivel real 9. */
export const NIVEL_ARMA_AUTOMATA = nvl(7);
export const puedeArmarAutomata = (p: { clase: string; nivel: number; reglas_clases?: number }): boolean => esArtificiero(p) && reglasClasesNuevas(p) && NIVEL_ARMA_AUTOMATA <= p.nivel;
export const NOMBRE_GOLPE_ADICIONAL = "Golpe adicional";
export const NOMBRE_GOLPE_AUTOMATA = "Golpe de pistón";
export const automataEnPie = (p: Pick<Personaje, "automata">): boolean => !!p.automata && !p.automata.inutil && p.automata.pv > 0;
/** Fusión activa: el autómata en pie y fusionado. */
/** La fusión llega en el nivel REAL 5 (nvl(3)); antes, el autómata solo ataca o espera. */
export const NIVEL_FUSION = nvl(3);
export const puedeFusionar = (p: { nivel: number }): boolean => p.nivel >= nvl(3);
export const fusionActiva = (p: { clase?: string; automata?: Automata }): boolean => p.clase === CLASE_ARTIFICIERO && !!p.automata?.fusionado && !p.automata.inutil && p.automata.pv > 0;
/** CA del Artificiero fusionado: 12 + DES (máx. +2) + 1 desde el nivel real 5 + 1 desde el 9. Sustituye a la armadura de cuerpo. */
export const caFusion = (p: Pick<Personaje, "atributos" | "nivel">): number => AJUSTE.fusionCaBase + Math.min(2, mod(p.atributos.des)) + (p.nivel >= nvl(3) ? 1 : 0) + (p.nivel >= nvl(7) ? 1 : 0);
/** El daño que reciba el Artificiero fusionado se descuenta primero de los PV del autómata; si cae a 0 se desfusiona y queda inutilizado. */
export function absorberFusion(p: Personaje, dano: number): { resto: number; texto: string } {
  if (dano <= 0 || !fusionActiva(p)) return { resto: dano, texto: "" };
  const a = p.automata!;
  const toma = Math.min(dano, a.pv);
  a.pv -= toma;
  let texto = `⚙ ${a.nombre} (fusionado con ${p.nombre}) absorbe ${toma} de daño (${a.pv}/${pvAutomata(p.nivel)} PV)`;
  if (a.pv <= 0) { a.fusionado = false; a.inutil = true; texto += `: cae, se desfusiona y queda inutilizado hasta que lo repares`; }
  return { resto: dano - toma, texto: texto + (dano - toma > 0 ? `; pasan ${dano - toma} a ${p.nombre}.` : ".") };
}

// ---------------------------------------------------------------- recursos y artefactos
export const R_GRANADA = "Granada de ceniza", R_ANCLA = "Ancla magnética", R_PULSO = "Pulso eléctrico", R_TORRETA = "Torreta de campaña", R_REPARAR = "Reparar";
export const usosGranada = (nivel: number): number => (nivel >= nvl(9) ? 3 : 2);
export const usosAncla = (nivel: number): number => (nivel >= nvl(5) ? 2 : 1);
export const usosPulso = (nivel: number): number => (nivel >= nvl(9) ? 2 : 1);
export const usosTorreta = (nivel: number): number => (nivel >= nvl(9) ? 2 : 1);
export const usosReparar = (nivel: number): number => (nivel >= nvl(9) ? 4 : 3);
/** Dados de la Granada. Partidas nuevas (`reglas_clases`): en el nivel 1, 1d6 (el nivel 1 con Duro medía +10,4 sobre el tope ±10; BALANCE §43b); las empezadas antes, como siempre. */
export const dadosGranada = (nivel: number, p?: { reglas_clases?: number }): number => (nivel === 1 && reglasClasesNuevas(p) ? 1 : AJUSTE.granadaBase) + (nivel >= nvl(5) ? 1 : 0) + (nivel >= nvl(9) ? 1 : 0) + (nivel >= nvl(13) ? 1 : 0);
/** Don arcano mágico del Artificiero (partidas nuevas; PROPUESTA A CONFIRMAR, BALANCE §43): «ingenio innato» = +1 infusión activa, +1 uso de Granada, Ancla, Pulso y Torreta y +1 a la CD de sus ingenios. */
export const donArtificiero = (p: { clase: string; don?: string; reglas_clases?: number }): boolean => esArtificiero(p) && donDeClase(p);
/** Infusiones activas a la vez de ESTE Artificiero (con el don, una más). */
export const cupoInfusionesDe = (p: Pick<Personaje, "clase" | "nivel" | "don" | "reglas_clases">): number => cupoInfusiones(p.nivel) + (donArtificiero(p) && NIVEL_INGENIO_DON <= p.nivel ? 1 : 0);
/** Uso extra de sus artefactos con el don arcano mágico (Granada, Ancla, Pulso y Torreta; Reparar no). */
export const usoExtraDon = (p: Pick<Personaje, "clase" | "nivel" | "don" | "reglas_clases">): number => (donArtificiero(p) && NIVEL_INGENIO_DON <= p.nivel ? 1 : 0);
/** El ingenio innato (infusión y usos de más) empieza en el nivel real 4: el nivel 1 del Artificiero ya está al borde del ±10 (BALANCE §43); el +1 a la CD vale desde el 1. */
export const NIVEL_INGENIO_DON = nvl(2);
/** CD de sus artefactos: 8 + competencia + INT (+1 con el don arcano mágico). */
export const cdIngenio = (p: Personaje): number => 8 + competenciaDe(p) + modInt(p) + (donArtificiero(p) ? 1 : 0);
export const objetivosGranada = 4;
/** Reparar: 1d8 + INT (mínimo 1). */
export const curaReparar = (p: Personaje, tirada: number): number => Math.max(1, tirada + modInt(p));
/** Lo que cuenta como «metálico» o «no vivo» para el Ancla y el Pulso (el DM lo afirma con `opcion: metalico` si el texto no lo dice). */
export const ES_METALICO = /metal|hierro|acero|bronce|armadura|cota|placas|constructo|aut[oó]mata|golem|gólem|mec[aá]nic|reloj|ceniza viva|huesos de dios|reliquia/i;

/** Torreta desplegada: asaltos que le quedan y su blanco. */
export interface Torreta { asaltos: number; objetivo: string }

// ---------------------------------------------------------------- magia media (cupo de apoyo)
/** Hechizos de apoyo que puede aprender (nombre, círculo y escuela; t-artificiero comprueba que coinciden con el catálogo de magia.ts). Sin daño directo. */
export const HECHIZOS_ARTIFICIERO: readonly { nombre: string; circulo: number; escuela: Escuela }[] = [
  { nombre: "Resguardo", circulo: 0, escuela: "proteccion" }, { nombre: "Aliento tibio", circulo: 0, escuela: "curacion" }, { nombre: "Luz", circulo: 0, escuela: "elemental" }, { nombre: "Presentir", circulo: 0, escuela: "adivinacion" },
  { nombre: "Piel de hierro", circulo: 1, escuela: "proteccion" }, { nombre: "Vigor de ceniza", circulo: 1, escuela: "proteccion" }, { nombre: "Cerrar la carne", circulo: 1, escuela: "curacion" }, { nombre: "Leer el rastro", circulo: 1, escuela: "adivinacion" },
  { nombre: "Escudo de sal", circulo: 2, escuela: "proteccion" }, { nombre: "Sutura arcana", circulo: 2, escuela: "curacion" },
  { nombre: "Círculo de custodia", circulo: 3, escuela: "proteccion" }, { nombre: "Restaurar", circulo: 3, escuela: "curacion" }, { nombre: "Arma que regresa", circulo: 3, escuela: "proteccion" },
];
/** Conjuros de apoyo que puede saber: 2, 3 desde el nivel 7 y 4 desde el 11. Círculo 2 como mucho; el 3, desde el nivel 11. */
export const hechizosMax = (nivel: number): number => (nivel >= nvl(9) ? 4 : nivel >= nvl(5) ? 3 : 2);
export const circuloMaxArt = (nivel: number): number => (nivel >= nvl(9) ? 3 : 2);
export const hechizoArt = (nombre: string, p?: { reglas_hechizos?: number }) => HECHIZOS_ARTIFICIERO.find((x) => norm(x.nombre) === norm(nombre)) ?? nuevoDeLista(NUEVOS_ARTIFICIERO, nombre, p);
export const hechizosSabidosArt = (p: Personaje): string[] => (p.magia?.hechizos ?? []).filter((h) => !!hechizoArt(h, p));
/** ¿Puede aprender estos? Devuelve el motivo del rechazo o null. */
export function errorHechizosArt(p: Personaje, nuevos: string[]): string | null {
  const fuera = nuevos.filter((n) => !hechizoArt(n, p));
  if (fuera.length) return `${p.nombre} es Artificiero: solo aprende hechizos de apoyo de su lista (${HECHIZOS_ARTIFICIERO.map((x) => x.nombre).join(", ")}); «${fuera.join(", ")}» no está.`;
  const alto = nuevos.filter((n) => hechizoArt(n, p)!.circulo > circuloMaxArt(p.nivel));
  if (alto.length) return `${p.nombre} (nivel ${p.nivel}) aún no llega al círculo de ${alto.join(", ")}: el círculo 3 llega en el nivel ${nvl(9)}.`;
  const suma = new Set([...hechizosSabidosArt(p).map(norm), ...nuevos.map((n) => norm(hechizoArt(n, p)!.nombre))]);
  const max = hechizosMax(p.nivel);
  if (suma.size > max) return `${p.nombre} (nivel ${p.nivel}) sabe ${max} hechizos de apoyo como mucho (3 desde el nivel ${nvl(5)} y 4 desde el ${nvl(9)}); ya sabe ${hechizosSabidosArt(p).length}.`;
  return null;
}
/** Maestría y escuelas de su magia: adepto (círculo 2, +2) y maestro (círculo 3, +4) desde el nivel 11; INT; escuelas de lo que sabe. Idempotente. */
export function ajustarMagiaArtificiero(p: Personaje): void {
  if (!esArtificiero(p) || !p.magia) return;
  const m = p.magia;
  m.maestria = p.nivel >= nvl(9) ? "maestro" : "adepto";
  m.atributo = "int";
  m.escuelas = [...new Set(hechizosSabidosArt(p).map((h) => hechizoArt(h, p)!.escuela))];
}

// ---------------------------------------------------------------- ficha y reglas
/** Líneas de la ficha del Artificiero. */
export function textoArtificiero(p: Personaje): string {
  if (!esArtificiero(p)) return infusionesDe(p).length ? `  ⚙ Infusiones: ${infusionesDe(p).map((i) => `${planoDe(i.plano)?.nombre ?? i.plano} en ${i.objeto}${i.tipo ? ` (${i.tipo})` : ""}`).join(", ")} (hasta el descanso largo)` : "";
  const mias = infusionesDe(p);
  const a = p.automata;
  const nivelDe = (n: number) => p.nivel >= n;
  const rasgos = ["Infusiones", "Autómata de ceniza", nivelDe(NIVEL_FUSION) ? "Fusión" : `Fusión (desde el nivel ${NIVEL_FUSION})`, R_GRANADA, R_ANCLA, R_PULSO, R_TORRETA, R_REPARAR, "Competencias de oficio", periciasArtificiero(p).length ? "Pericia" : "", "Magia de apoyo", donArtificiero(p) ? "Ingenio innato (don)" : "", nivelDe(NIVEL_ARMA_AUTOMATA) && reglasClasesNuevas(p) ? "Arma del autómata" : ""].filter(Boolean);
  const lineas = [
    `  ⚙ Rasgos: ${rasgos.join(" · ")}`,
    `  ⚙ Artificiero · INT · CD de ingenios ${cdIngenio(p)} · cupo de infusiones ${cupoInfusionesDe(p)} (planos: ${planosConocidos(p).map((x) => planoDe(x)!.nombre).join(", ")})${mias.length ? ` · activas: ${mias.map((i) => `${planoDe(i.plano)?.nombre} en ${i.objeto}${i.tipo ? ` (${i.tipo})` : ""}`).join(", ")}` : ""}`,
    `  🔧 Competencias de oficio: ${competenciasArtificiero(p).map((x) => NOMBRE_HABILIDAD_ART[x]).join(", ")}${periciasArtificiero(p).length ? ` · Pericia: ${periciasArtificiero(p).map((x) => NOMBRE_HABILIDAD_ART[x]).join(", ")}` : ""} · herramientas de ingeniero`,
    a ? `  🤖 Autómata ${a.nombre}: ${a.pv}/${pvAutomata(p.nivel)} PV · CA ${caAutomata(p.nivel)} · ${NOMBRE_GOLPE_AUTOMATA} ${dadoAutomata(p.nivel)}${modInt(p) >= 0 ? "+" : ""}${modInt(p)}${a.arma ? ` · arma: ${a.arma} (golpe adicional)` : ""}${a.inutil ? " · INUTILIZADO (Reparar)" : ""}${!puedeFusionar(p) ? ` · fusión desde el nivel ${NIVEL_FUSION}` : ""}${a.fusionado ? ` · FUSIONADO: CA ${caFusion(p)} y absorbe el daño` : ""}` : "  🤖 Aún sin autómata (artificiero {accion: automata_crear})",
    p.torreta ? `  🗼 Torreta desplegada: ${p.torreta.asaltos} asalto(s) más contra ${p.torreta.objetivo}` : "",
  ];
  return lineas.filter(Boolean).join("\n");
}

/** Qué hace cada rasgo del Artificiero (texto breve del pop-up de la ficha: ayuda.ts, tipo «rasgo»). Los artefactos y Reparar se explican como recursos. */
export const AYUDA_ARTIFICIERO: Record<string, string> = {
  "Infusiones": "Marcas un objeto del inventario de quien lo lleva (tuyo o del grupo) con un plano: arma de ceniza, filo de brasa, escudo de pulsos, coraza de resonancia, botas de impulso o lente de vigía. Dura hasta el descanso largo, cuesta 1 h fuera de combate y el cupo de activas crece con el nivel (1, 3 desde el 4, 4 desde el 7, 5 desde el 11). Conoces unos pocos planos y los cambias con artificiero {accion: planos}.",
  "Autómata de ceniza": "Tu compañero de ceniza: PV 5 + 4 por nivel, CA 13 + nivel/4 y un Golpe de pistón (1d6, 1d8 desde el nivel 7, 1d10 desde el 11, + INT). Actúa con tu acción adicional (artificiero {accion: automata_atacar}). Reparar lo cura o lo repone si cae.",
  "Fusión": "Desde el nivel 5, con tu acción adicional te pones el autómata como armadura: CA 12 + DES (máx. +2) + 1 desde el nivel 5 + 1 desde el 9, y el daño que recibes va primero a sus PV. Fusionado no ataca por su cuenta. Si cae a 0, se desfusiona y queda inutilizado.",
  "Competencias de oficio": "Arcanos, Historia, Investigación y Juego de manos, más 2 a tu elección (3 desde el nivel 7) y herramientas de ingeniero. Tienes ventaja por el motivo al reparar, desactivar, abrir mecanismos, descifrar reliquias y forjar.",
  "Pericia": "Competencia doble en una de tus competencias de oficio fijas (una desde el nivel 5 y otra desde el 9).",
  "Magia de apoyo": "Hechizos de protección, curación y adivinación de una lista cerrada, sin daño. Sabes 2 (3 desde el nivel 7, 4 desde el 11) y lanzas con INT. Empiezas con Piel de hierro (+2 CA) y Vigor de ceniza (+2 FUE y ventaja en agarrar y empujar).",
  "Ingenio innato (don)": "Tu don arcano mágico (partidas nuevas): +1 a la CD de tus ingenios y, desde el nivel 4, una infusión activa más y un uso más de Granada, Ancla, Pulso y Torreta por descanso. Además lees los pergaminos de hechizo sin estudiarlos.",
  "Arma del autómata": "Desde el nivel 9 (partidas nuevas) tu autómata puede empuñar un arma de tu inventario (artificiero {accion: automata_arma, objeto}): golpea con el mayor dado entre el arma y su pistón y, con cada orden, hace además un golpe adicional con el dado del arma. La recuperas con automata_desarmar.",
};

export const REGLAS_ARTIFICIERO_STUB = `## Artificiero (ingeniero de reliquias; INT)
- Rasgos y reglas: consultar_reglas {tema: "clase", nombre: "Artificiero"}.`;

export const REGLAS_ARTIFICIERO = `## Artificiero (ingeniero de reliquias; INT; d8; salvaciones CON e INT)
- Armadura ligera y media y escudo; Ataque adicional en el nivel 4. Competencias: Arcanos, Historia, Investigación y Juego de manos, más 2 a elegir (3 desde el 7); Pericia en 1 (nivel 5) y 2 (nivel 9): artificiero {accion: competencias}. Ventaja por el MOTIVO al reparar, desactivar, abrir mecanismos, descifrar reliquias y forjar.
- Infusiones (artificiero {accion: infundir, quien, plano, objeto, portador?, tipo?}; quitar, planos, ver): 1 h fuera de combate, en un objeto del inventario de quien lo lleva, hasta el descanso largo; cupo 1 (3 desde el 4, 4 desde el 7, 5 desde el 11). Planos: arma_ceniza, filo_brasa, escudo_pulsos, coraza_resonancia (tipo), botas_impulso, lente_vigia. El motor aplica sus efectos.
- Autómata: automata_crear, automata_atacar {objetivo} (su acción adicional); desde el nivel 5, fusionar / separar (acción adicional): lo lleva de armadura (CA 12 + DES máx. 2, +1 en 5 y 9); el daño va antes a sus PV.
- usar_recurso: Granada de ceniza {objetivos}, Ancla magnética {objetivo metálico}, Pulso eléctrico {objetivos no vivos o metálicos}, Torreta de campaña {objetivo}, Reparar {objetivo?}; si el texto no dice «metálico», opcion: metalico.
- Magia de apoyo: 2 hechizos (3 desde el 7, 4 desde el 11) con modificar_personaje {agregar_hechizos}. Lista y detalle: consultar_reglas {tema: "clase", nombre: "Artificiero"}.`;

export const REGLAS_ARTIFICIERO_DETALLE = `## Artificiero: detalle (ingeniero de reliquias de Velmora)
- Repara y activa huesos de dioses muertos y ceniza como ingenios en la ruina. Su magia es corta (apoyo); el núcleo son sus ingenios. Armadura ligera y media y escudo (la pesada no cuenta); armas simples y ballesta; herramientas de ingeniero. Ataque adicional en el nivel 4.
- COMPETENCIAS: Arcanos, Historia, Investigación y Juego de manos, más 2 a elegir entre Medicina, Percepción, Naturaleza, Supervivencia, Perspicacia y Sigilo (3 desde el nivel ${nvl(5)}); Pericia (doble) en una desde el nivel 5 y otra desde el 9, entre las fijas. Por el MOTIVO de la prueba tiene ventaja al reparar, desactivar, abrir cerraduras o mecanismos, descifrar reliquias e inscripciones y forjar. Elegirlas: artificiero {accion: competencias, competencias, pericias}.
- INFUSIONES (artificiero {accion: infundir, quien, plano, objeto, portador?, tipo?}; 1 hora de reloj, fuera de combate): marca un objeto del inventario de quien lo lleva (el grupo, no solo el suyo) hasta el próximo descanso largo. Cupo de activas 1 (3 desde el nivel ${nvl(2)}, 4 desde el ${nvl(5)}, 5 desde el ${nvl(9)}); planos conocidos: cupo + 1 (3 en el nivel 1) de estos 6: ${PLANOS.map((x) => `${x.nombre} (${x.sobre}: ${x.efecto})`).join("; ")}. El motor aplica solo el ataque, el daño, la CA, la resistencia, la velocidad y la ventaja. quitar y ver: accion quitar / ver.
- AUTÓMATA DE CENIZA (artificiero {accion: automata_crear, nombre?}; automata_atacar {objetivo}): compañero con PV ${AJUSTE.autoPvBase} + ${AJUSTE.autoPvNivel}/nivel, CA 13 + nivel/4 y Golpe de pistón (competencia + INT; 1d6, 1d8 desde el nivel ${nvl(5)}, 1d10 desde el ${nvl(9)}, + INT). Actúa con la ACCIÓN ADICIONAL del Artificiero (automata_atacar la gasta). A 0 PV queda inutilizado hasta Reparar.
- FUSIÓN (desde el nivel 5; antes da error «la fusión llega en el nivel 5»; artificiero {accion: fusionar | separar}; acción adicional): con el autómata en pie y adyacente, se lo pone como armadura: CA 12 + DES (máx. +2) + 1 desde el nivel 5 + 1 desde el 9 (cuenta como armadura media; no cuenta otra armadura de cuerpo, sí el escudo). El daño que reciba va primero a los PV del autómata (los sobrantes, a él); a 0 PV se desfusiona y queda inutilizado. Fusionado el autómata no actúa por su cuenta. Sin velocidad extra.
- ARTEFACTOS (usar_recurso; CD 8 + competencia + INT): Granada de ceniza (objetivos: hasta 4 en un radio de 3 m, salvación de DES, ${AJUSTE.granadaBase}d6 de fuego (1d6 en el nivel 1 de las partidas nuevas), +1d6 en los niveles ${nvl(5)}, ${nvl(9)} y ${nvl(13)}; mitad si salvan; 2 por descanso corto, 3 desde el ${nvl(9)}); Ancla magnética (objetivo METÁLICO: salvación de FUE o retenido 2 asaltos y jalado hasta 4,5 m; 1 por descanso corto, 2 desde el ${nvl(5)}); Pulso eléctrico (objetivos: hasta 2 no vivos o metálicos a 9 m, salvación de CON o aturdido hasta el final de su siguiente turno; 1 por descanso corto, 2 desde el ${nvl(9)}); Torreta de campaña (objetivo: ${AJUSTE.torretaDado} perforante automático al inicio de cada asalto durante ${AJUSTE.torretaAsaltos} asaltos; 1 por descanso largo, 2 desde el ${nvl(9)}). Si el objetivo no es metálico y el texto no lo dice, el DM lo afirma con opcion: metalico.
- REPARAR (usar_recurso {recurso: Reparar, objetivo?}; ${AJUSTE.repararDado} + INT; 3 usos por descanso corto, 4 desde el nivel ${nvl(9)}): cura al autómata (por defecto, y lo repone si estaba inutilizado), a un constructo aliado de la escena, o quita « (dañado)» del nombre de una pieza de equipo (objetivo: «Pieza (dañado)»).
- MAGIA MEDIA (modificar_personaje {agregar_hechizos}): 2 hechizos de apoyo (3 desde el nivel ${nvl(5)}, 4 desde el ${nvl(9)}) de esta lista cerrada, sin daño: ${HECHIZOS_ARTIFICIERO.map((x) => `${x.nombre} (${x.circulo === 0 ? "truco" : x.circulo})`).join(", ")}; círculo 3 desde el nivel ${nvl(9)}. Lanza con INT y paga el tributo normal. Al crearlo, elige 2 según su trasfondo y guárdalos justo después de la ficha.
- Todo lo marcado como propuesta (números, cupos, costes) se confirma en docs/ARTIFICIERO.md.`;
