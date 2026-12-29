// Reforma de armaduras por clase (docs/ARMADURAS.md; docs/BALANCE.md §36). Funciones y datos puros (patrón de los *_base.ts) para decidir QUÉ armadura CUENTA para cada clase.
//
//  · «La armadura no cuenta»: quien no puede llevar una armadura SIGUE pudiendo apuntarla en el inventario (nunca se rechaza: guardar, vender y recibir botín funcionan),
//    pero esa pieza no da CA, ni protección por regiones, ni la resistencia de su encantamiento; la ficha y el estado del DM lo avisan.
//  · Quién lleva qué: pesada (CA base > 14: cota de mallas, placas, loriga, brazales, grebas, gorjal) solo el Caballero Juramentado; media (escamas, coraza, brigantina) todos
//    menos el Flagelante y el Berserker; ligera (cuero, tachonado, gambesón, pieles) todos menos el Flagelante; yelmo y almófar, igual que la ligera; escudo, todos menos el Flagelante.
//    El Flagelante solo cuenta con SU armadura especial (hábito, vendajes, cilicio) y sus cicatrices; el Berserker, con sus pieles especiales además de cuero y pieles.
//  · INTERRUPTOR POR PARTIDA: todo esto depende de `reglas_armadura` (Partida y Personaje). Una partida empezada antes NO lo trae y sigue con las reglas antiguas: sin él,
//    armaduraPuesta devuelve lo mismo que armaduraDe y ninguna función de aquí cambia nada. `normalizarPartida` nunca lo activa; solo `nuevaPartida` lo pone.
import { claseReal } from "./negador_base.js";
import { mermaFue } from "./fuerza_base.js";
import { PIEZAS, armaduraDe, deducirPiezas, proteccion } from "./armadura.js";
import { ARMADURAS_CATALOGO } from "./armaduras_catalogo.js";
import type { Personaje } from "./estado.js";
import { nvl } from "./niveles.js";
import { fusionActiva } from "./artificiero_base.js";
import { CLASE_DRUIDA } from "./druida_base.js";
import { bonoDesTiburon } from "./subespecies.js";

// Atributo efectivo y su modificador, sin importar reglas.ts (que arrastra media docena de módulos y cierra un ciclo): robado y Tiburón, sin la furia (el Berserker no lleva pesada).
const valor = (p: Personaje, a: "fue" | "des" | "con" | "sab"): number => p.atributos[a] - (p.robado?.[a] ?? 0) - (a === "fue" ? mermaFue(p) : 0) + (a === "des" ? bonoDesTiburon(p) : 0);
const mod = (v: number): number => Math.floor((v - 10) / 2);

/** Versión de las reglas de armadura que reciben las partidas NUEVAS. */
export const VERSION_REGLAS_ARMADURA = 1;
/** ¿Aplica esta partida o este personaje la reforma de armaduras? (Sin el campo: reglas antiguas.) */
export const reglasArmaduraNuevas = (x?: { reglas_armadura?: number }): boolean => (x?.reglas_armadura ?? 0) >= 1;

export const CLASE_CABALLERO = "Caballero Juramentado";
export const CLASE_BERSERKER = "Berserker de Ceniza";
export const CLASE_FLAGELANTE = "Flagelante";

export type CategoriaPieza = "ligera" | "media" | "pesada" | "complemento" | "natural" | "especial";
const CATEGORIA: Record<string, CategoriaPieza> = {
  gambeson: "ligera", cuero: "ligera", cuero_endurecido: "ligera", pieles: "ligera",
  escamas: "media", coraza: "media", brigantina: "media",
  cota_malla: "pesada", loriga: "pesada", placas_completas: "pesada", brazales: "pesada", grebas: "pesada", gorjal: "pesada",
  yelmo: "complemento", almofar: "complemento",
};
/** Armaduras especiales de clase (y las cicatrices del Flagelante): pieza → clase a la que pertenece. Para las demás clases son ropa sin efecto. */
export const ESPECIAL_DE: Record<string, string> = {
  pieles_ceniza: CLASE_BERSERKER, capucha_trofeo: CLASE_BERSERKER, calzas_ceniza: CLASE_BERSERKER,
  habito_penitente: CLASE_FLAGELANTE, vendajes_sangre: CLASE_FLAGELANTE, cilicio_haema: CLASE_FLAGELANTE,
  cicatrices: CLASE_FLAGELANTE, cicatrices_2: CLASE_FLAGELANTE, cicatrices_3: CLASE_FLAGELANTE,
};
export const categoriaDePieza = (k: string): CategoriaPieza => (k in ESPECIAL_DE ? "especial" : CATEGORIA[k] ?? "natural");
const esCicatriz = (k: string) => k.startsWith("cicatrices");
/** La pieza de cicatrices que le toca por nivel: protección 2 (niveles 1-8), 3 (9-12) y 4 (13+), como el grado de las runas de Haema. */
export const cicatricesDe = (nivel: number): string => (nivel >= nvl(11) ? "cicatrices_3" : nivel >= nvl(7) ? "cicatrices_2" : "cicatrices");

const esEscudo = (t: string) => /escudo|rodela|adarga/i.test(t);
/** ¿Puede esta clase llevar escudo? (El Flagelante, no.) */
export const puedeLlevarEscudo = (clase: string): boolean => clase !== CLASE_FLAGELANTE;

/** ¿Cuenta esta pieza para esa clase? Con `cuenta: false`, el motivo corto para el aviso. */
export function puedeLlevar(clase: string, pieza: string): { cuenta: boolean; motivo?: string } {
  const cat = categoriaDePieza(pieza);
  if (cat === "natural") return { cuenta: true };
  if (cat === "especial") {
    const de = ESPECIAL_DE[pieza];
    return de === clase ? { cuenta: true } : { cuenta: false, motivo: `es ropa propia del ${de}: en otra clase no protege` };
  }
  if (clase === CLASE_FLAGELANTE) return { cuenta: false, motivo: "el Flagelante no lleva armadura: solo su hábito, vendajes, cilicio y cicatrices" };
  if (cat === "pesada" && clase !== CLASE_CABALLERO) return { cuenta: false, motivo: "la armadura pesada solo la lleva el Caballero Juramentado" };
  if (cat === "media" && clase === CLASE_BERSERKER) return { cuenta: false, motivo: "el Berserker no lleva armadura media: solo pieles y cuero" };
  if (cat === "media" && clase === CLASE_DRUIDA) return { cuenta: false, motivo: "el Druida no lleva metal: solo cuero y pieles (armadura ligera) y rodela" };
  return { cuenta: true };
}

export interface DescartePieza { pieza: string; nombre: string; motivo: string }
export interface ArmaduraPuesta {
  /** Piezas que CUENTAN (con las cicatrices del Flagelante). Sin las reglas nuevas, las de siempre (armaduraDe). */
  piezas: string[];
  /** Las que lleva pero no cuentan, con el motivo. */
  descartadas: DescartePieza[];
  /** Lleva un escudo que su clase no puede llevar. */
  escudoDescartado: boolean;
  deducida: boolean;
}
type ParaArmadura = Pick<Personaje, "clase" | "inventario" | "armadura"> & { nivel?: number; reglas_armadura?: number };

/** Lo que lleva puesto y CUENTA para su clase (CA, regiones, resistencias). Sin `reglas_armadura` devuelve exactamente lo de `armaduraDe`. */
export function armaduraPuesta(p: ParaArmadura): ArmaduraPuesta {
  const a = armaduraDe(p as Personaje);
  if (fusionActiva(p as Personaje)) { // Artificiero fusionado con su autómata: su cuerpo hace de armadura MEDIA (escamas: costes y protección) y ninguna otra armadura de cuerpo cuenta; el escudo, sí
    const otras = a.piezas.filter((k) => ["ligera", "media", "pesada"].includes(categoriaDePieza(k)));
    return { piezas: ["escamas", ...a.piezas.filter((k) => !otras.includes(k))], descartadas: otras.map((k) => ({ pieza: k, nombre: PIEZAS[k]?.nombre ?? k, motivo: "está fusionado con su autómata: su cuerpo hace de armadura" })), escudoDescartado: false, deducida: a.deducida };
  }
  if (!reglasArmaduraNuevas(p)) return { piezas: a.piezas, descartadas: [], escudoDescartado: false, deducida: a.deducida };
  const piezas: string[] = [], descartadas: DescartePieza[] = [];
  for (const k of a.piezas) {
    if (esCicatriz(k)) continue; // las pone el motor, por nivel
    const r = puedeLlevar(claseReal(p), k);
    if (r.cuenta) piezas.push(k);
    else descartadas.push({ pieza: k, nombre: PIEZAS[k]?.nombre ?? k, motivo: r.motivo ?? "" });
  }
  if (claseReal(p) === CLASE_FLAGELANTE) piezas.push(cicatricesDe(p.nivel ?? 1));
  return { piezas, descartadas, escudoDescartado: !puedeLlevarEscudo(claseReal(p)) && p.inventario.some(esEscudo), deducida: a.deducida };
}

/** ¿Lleva una armadura de verdad que cuente (ligera, media, pesada o complemento; no las especiales ni las cicatrices)? Para el estilo Defensa. */
export function llevaArmaduraQueCuenta(p: ParaArmadura): boolean {
  if (!reglasArmaduraNuevas(p)) return armaduraDe(p as Personaje).piezas.length > 0;
  return armaduraPuesta(p).piezas.some((k) => { const c = categoriaDePieza(k); return c === "ligera" || c === "media" || c === "pesada" || c === "complemento"; });
}

/** Objetos del inventario cuya armadura o escudo no cuenta (para no darles resistencia de encantamiento). */
function objetoDescartado(p: ParaArmadura, item: string): boolean {
  if (esEscudo(item)) return !puedeLlevarEscudo(claseReal(p));
  return deducirPiezas(item, true).some((k) => !puedeLlevar(claseReal(p), k).cuenta);
}
/** El inventario sin las armaduras y escudos que no cuentan para su clase (con las reglas antiguas, entero). */
export function inventarioQueCuenta(p: ParaArmadura): string[] {
  return reglasArmaduraNuevas(p) ? p.inventario.filter((x) => !objetoDescartado(p, x)) : p.inventario;
}

// ---------------------------------------------------------------- CA y catálogo
/** Pieza → armadura del catálogo (equipo.ts) de la que toma su CA base. Con las reglas nuevas, también la loriga (= cota de mallas) y la brigantina (= escamas). */
const BASE_DE_PIEZA: Record<string, string> = { cuero: "Armadura de cuero", cuero_endurecido: "Cuero tachonado", escamas: "Armadura de escamas", coraza: "Coraza", cota_malla: "Cota de mallas", placas_completas: "Armadura de placas" };
const BASE_DE_PIEZA_NUEVA: Record<string, string> = { ...BASE_DE_PIEZA, loriga: "Cota de mallas", brigantina: "Armadura de escamas" };
export const baseDePieza = (pieza: string, nuevas: boolean): string | undefined => (nuevas ? BASE_DE_PIEZA_NUEVA : BASE_DE_PIEZA)[pieza];
const detalleDe = (base: string): string => ARMADURAS_CATALOGO.find((b) => b.nombre === base)?.detalle ?? "";
/** CA que da una armadura del catálogo con ese modificador de DES: «CA 11 + DES», «CA 14 + DES (máx. 2)», «CA 16» (pesada: sin DES). */
export function caDeBase(base: string, modDes: number): number {
  const m = /^CA (\d+)( \+ DES(?: \(máx\. (\d+)\))?)?/.exec(detalleDe(base));
  if (!m) return 0;
  return Number(m[1]) + (m[2] ? Math.min(modDes, m[3] ? Number(m[3]) : 99) : 0);
}

/** La CA «sin armadura» de la clase: 10 + DES (+ CON del Berserker; + SAB + 1 del Flagelante). */
export function caSinArmadura(p: Pick<Personaje, "clase" | "atributos" | "robado" | "don" | "subespecie" | "raza" | "nivel">): number {
  const d = mod(valor(p as Personaje, "des"));
  return 10 + d + (claseReal(p) === CLASE_BERSERKER ? mod(valor(p as Personaje, "con")) : claseReal(p) === CLASE_FLAGELANTE ? mod(valor(p as Personaje, "sab")) + 1 : 0);
}
const tieneDefensaSinArmadura = (clase: string) => clase === CLASE_BERSERKER || clase === CLASE_FLAGELANTE;

/**
 * Ajusta la CA de la ficha (la que escribe el DM, ya sin el −2 del escudo que no está en mano) a lo que de verdad cuenta con las reglas nuevas:
 *  1. el escudo que su clase no puede llevar (Flagelante) resta 2;
 *  2. la armadura de cuerpo descartada resta lo que EXCEDE de la mejor alternativa permitida (otra armadura que sí cuenta, o la CA sin armadura);
 *  3. Defensa sin armadura de verdad (Berserker 10 + DES + CON, con escudo; Flagelante 10 + DES + SAB + 1): si no lleva armadura de cuerpo que cuente, la CA no baja de ahí.
 * Es una aproximación honesta: p.ca es un número que escribió el DM; por eso el aviso de la ficha enseña el cálculo para que se corrija la ficha.
 */
export function ajusteCaPorArmadura(p: Personaje, ca: number, escudoYaRestado: boolean): number {
  if (!reglasArmaduraNuevas(p)) return ca;
  const ap = armaduraPuesta(p);
  const d = mod(valor(p, "des"));
  const sinArm = caSinArmadura(p);
  const escudoEnUso = p.inventario.some(esEscudo) && puedeLlevarEscudo(claseReal(p)) && (!p.manos || (!p.manos.dosManos && esEscudo(p.manos.secundaria ?? "")));
  let r = ca;
  if (ap.escudoDescartado && !escudoYaRestado) r -= 2;
  const cuerpo = (ks: string[]) => Math.max(0, ...ks.map((k) => { const b = baseDePieza(k, true); return b ? caDeBase(b, d) : 0; }));
  const permitida = Math.max(cuerpo(ap.piezas), sinArm);
  const descartada = cuerpo(ap.descartadas.map((x) => x.pieza));
  if (descartada > 0) r -= Math.max(0, descartada - permitida);
  if (tieneDefensaSinArmadura(claseReal(p)) && cuerpo(ap.piezas) === 0) r = Math.max(r, sinArm + (escudoEnUso ? 2 : 0));
  return r;
}

// ---------------------------------------------------------------- costes de la armadura pesada (solo Caballero; se aplican a lo que CUENTA)
export interface ArmaduraDeCuerpo { pieza: string; base: string; ca: number; item?: string; silenciosa: boolean }
/** Armaduras de cuerpo del catálogo que cuentan: su base, su CA y, si se encuentra, el objeto del inventario (para «silenciosa»). */
export function armadurasDeCuerpo(p: ParaArmadura): ArmaduraDeCuerpo[] {
  const nuevas = reglasArmaduraNuevas(p);
  const d = mod(valor(p as Personaje, "des"));
  return armaduraPuesta(p).piezas.flatMap((k) => {
    const base = baseDePieza(k, nuevas);
    if (!base) return [];
    const item = p.inventario.find((x) => deducirPiezas(x, nuevas).includes(k));
    return [{ pieza: k, base, ca: caDeBase(base, d), item, silenciosa: !!item && /silenciosa/i.test(item) }];
  });
}
const aplica = (p: ParaArmadura) => reglasArmaduraNuevas(p);
const conPiezas = (p: ParaArmadura, ks: Set<string>) => armadurasDeCuerpo(p).filter((a) => ks.has(a.pieza));

/** Desventaja en una prueba por la armadura que lleva, o null. `hab`: clave de la habilidad (sigilo, acrobacias, juego_de_manos…); `atributo`: el de la prueba. */
export function desventajaPorArmadura(p: ParaArmadura, hab: string | undefined, atributo: string | undefined): string | null {
  if (!aplica(p)) return null;
  const cuerpos = armadurasDeCuerpo(p);
  if (hab === "sigilo") { const a = cuerpos.find((x) => /desventaja en Sigilo/i.test(detalleDe(x.base)) && !x.silenciosa); if (a) return `${a.base}: desventaja en Sigilo`; }
  const placas = cuerpos.find((x) => x.pieza === "placas_completas");
  if (placas && atributo === "des") return "Armadura de placas: desventaja en las pruebas de DES";
  const mallas = cuerpos.find((x) => x.pieza === "cota_malla" || x.pieza === "loriga");
  if (mallas && (hab === "acrobacias" || hab === "juego_de_manos")) return `${mallas.base}: desventaja en Acrobacias y Juego de manos`;
  return null;
}
/** Desventaja en las salvaciones de DES (solo la armadura de placas). */
export const desventajaSalvacionDes = (p: ParaArmadura): string | null => (aplica(p) && conPiezas(p, new Set(["placas_completas"])).length ? "Armadura de placas: desventaja en las salvaciones de DES" : null);
/** Multiplicador de sed por la armadura (mallas y loriga ×1,25; placas ×1,5). */
export const FACTOR_SED_MALLAS = 1.25, FACTOR_SED_PLACAS = 1.5;
export function factorSedArmadura(p: ParaArmadura): number {
  if (!aplica(p)) return 1;
  const c = armadurasDeCuerpo(p);
  return c.some((x) => x.pieza === "placas_completas") ? FACTOR_SED_PLACAS : c.some((x) => x.pieza === "cota_malla" || x.pieza === "loriga") ? FACTOR_SED_MALLAS : 1;
}
/** Vulnerabilidades por el metal: mallas y loriga, al daño eléctrico; placas, al eléctrico y al de trueno. */
export function vulnerabilidadesPorArmadura(p: ParaArmadura): { tipo: "eléctrico" | "trueno"; motivo: string }[] {
  if (!aplica(p)) return [];
  const c = armadurasDeCuerpo(p);
  const out: { tipo: "eléctrico" | "trueno"; motivo: string }[] = [];
  const placas = c.some((x) => x.pieza === "placas_completas"), mallas = c.some((x) => x.pieza === "cota_malla" || x.pieza === "loriga");
  if (placas || mallas) out.push({ tipo: "eléctrico", motivo: `${placas ? "Armadura de placas" : "Cota de mallas"}: el metal conduce el rayo` });
  if (placas) out.push({ tipo: "trueno", motivo: "Armadura de placas: suena como una campana ante el trueno" });
  return out;
}
/** FUE mínima de la armadura de cuerpo pesada que lleva y no alcanza (la del catálogo: 13 mallas y loriga, 15 placas); null si cumple o no aplica. */
export function faltaFuerzaArmadura(p: Personaje): { base: string; minima: number } | null {
  if (!aplica(p)) return null;
  const fue = valor(p, "fue");
  for (const a of armadurasDeCuerpo(p)) {
    const m = /FUE (\d+)/.exec(detalleDe(a.base));
    if (m && fue < Number(m[1])) return { base: a.base, minima: Number(m[1]) };
  }
  return null;
}


// ---------------------------------------------------------------- avisos y reglas
/** Nombres de lo que lleva pero no cuenta (armaduras y escudo); vacío con las reglas antiguas o si todo cuenta. */
export function nombresQueNoCuentan(p: ParaArmadura): string[] {
  if (!reglasArmaduraNuevas(p)) return [];
  const ap = armaduraPuesta(p);
  return [...new Set([...ap.descartadas.map((x) => x.nombre), ...(ap.escudoDescartado ? ["escudo"] : [])])];
}
/** Aviso para la ficha y el estado del DM: qué armadura no cuenta y cuánto baja la CA; "" si todo cuenta. */
export function avisoArmaduraNoCuenta(p: Personaje, caFicha: number, caEfectiva: number): string {
  if (!reglasArmaduraNuevas(p)) return "";
  const ap = armaduraPuesta(p);
  const nombres = nombresQueNoCuentan(p);
  if (!nombres.length) return "";
  const motivo = ap.descartadas[0]?.motivo ?? "el Flagelante no lleva escudo";
  return `🚫 Armadura que no cuenta: ${nombres.join(", ")} (${motivo}): ni CA, ni protección por regiones, ni resistencia del encantamiento${caFicha !== caEfectiva ? `; CA de la ficha ${caFicha} → ${caEfectiva}` : ""}`;
}
/** Aviso corto del formulario: el equipo inicial más el extra, ¿lleva algo que su clase no puede llevar? "" si no. (Solo con las reglas nuevas.) */
export function avisoFormularioArmaduraClase(clase: string, equipoInicial: string, extra: string): string {
  const ap = armaduraPuesta({ clase, inventario: [equipoInicial, extra], armadura: undefined, nivel: 1, reglas_armadura: VERSION_REGLAS_ARMADURA });
  const nombres = nombresQueNoCuentan({ clase, inventario: [equipoInicial, extra], armadura: undefined, nivel: 1, reglas_armadura: VERSION_REGLAS_ARMADURA });
  return nombres.length ? `⚠ ${nombres.join(", ")}: ${ap.descartadas[0]?.motivo ?? "el Flagelante no lleva escudo"}. Puedes apuntarlo, pero no te dará CA ni protección.` : "";
}

/** Reglas de armadura por clase, para consultar_reglas (el prompt fijo no las lleva). */
export const REGLAS_ARMADURA_CLASE = `## Armadura por clase (reforma de armaduras; solo en partidas nuevas)
- LA ARMADURA NO CUENTA: nunca se rechaza llevarla ni venderla, pero la que tu clase no puede llevar no da CA, ni protección por regiones, ni la resistencia de su encantamiento. La ficha y el estado lo avisan («🚫 Armadura que no cuenta»). Si la ficha ya descontaba esa armadura, corrige ca con modificar_personaje.
- Pesada (CA base > 14: Cota de mallas, Armadura de placas, loriga, brazales, grebas, gorjal): SOLO el Caballero Juramentado. Media (Armadura de escamas, Coraza, brigantina): todos menos el Flagelante y el Berserker. Ligera (cuero, Cuero tachonado, gambesón, pieles), yelmo, almófar y escudo: todos menos el Flagelante. Loriga = Cota de mallas (CA 16); brigantina = Armadura de escamas (CA 14).
- Mercenario del Cuervo: armadura media y escudo (su kit: Armadura de escamas y escudo); la pesada no cuenta. Degollador: sigue sin furtivo con media o pesada, y la pesada no cuenta. Berserker: solo pieles y cuero (y sus pieles especiales); media y pesada no cuentan; conserva Defensa sin armadura (CA 10 + DES + CON, con escudo) y no pierde la furia por llevarlas. Flagelante: ninguna armadura ni escudo del catálogo; CA 10 + DES + SAB + 1 (sin tirada) y Cicatrices de la penitencia (protección física natural en todo el cuerpo: 2 hasta el nivel 8, 3 del 9 al 12, 4 desde el 13; no protegen de fuego, rayo ni magia; un golpe «al hueco» no las anula); +3 m de velocidad desde el nivel 4.
- ARMADURAS ESPECIALES (solo cuentan en su clase; para las demás son ropa sin efecto; sin desventaja de Sigilo; no anulan la Defensa sin armadura y no suman CA, solo protección por región): Berserker: Pieles de ceniza (torso, abdomen y brazos 3/2/3), Capucha de trofeo de caza (cabeza y cuello 3/3/2), Calzas de cuero ceniciento (piernas 3/2/3). Flagelante: Hábito de penitente (cuerpo salvo cabeza 2/2/2), Vendajes de sangre (torso, abdomen y brazos 3/3/3), Cilicio de Haema (torso y abdomen 5/4/2). Cifras: corte/punta/contundente; se suman a las cicatrices (la mejor capa más la mitad de la segunda).
- COSTES DE LA PESADA (Caballero): Cota de mallas y loriga: desventaja en Sigilo (salvo «silenciosa») y en Acrobacias y Juego de manos, +25 % de sed, vulnerable al daño eléctrico. Armadura de placas: desventaja en Sigilo y en TODAS las pruebas de DES y en las salvaciones de DES, +50 % de sed (con sed a las 8 h sin beber en vez de 12), vulnerable a eléctrico y trueno. FUE mínima 13 (mallas, loriga) o 15 (placas): con menos FUE, −3 m de velocidad. Armadura de escamas: desventaja en Sigilo (catálogo). Una resistencia en el mismo tipo (pararrayos, campanario, Anguila) anula la vulnerabilidad: daño normal. Se libera quitándose la armadura (quitar_objetos o armadura: []).`;


// ---------------------------------------------------------------- «¿me sirve esta pieza?»
const REGIONES = ["cabeza", "cuello", "torso", "abdomen", "brazos", "piernas"] as const;
const cifras = (piezas: string[], r: (typeof REGIONES)[number]) => (["corte", "punta", "contundente"] as const).map((t) => proteccion(piezas, r, t).valor).join("/");
/** Qué le pasa a este personaje si se pone esa pieza de armadura, calculado con las mismas funciones que usa el motor. "" si el objeto no es armadura ni escudo. */
export function juicioDeArmadura(p: ParaArmadura & Pick<Personaje, "nombre">, item: string): string {
  const quien = `${p.nombre} (${p.clase})`;
  if (esEscudo(item)) return reglasArmaduraNuevas(p) && !puedeLlevarEscudo(claseReal(p)) ? `${quien}: NO le cuenta (su clase no lleva escudo)` : p.inventario.some(esEscudo) ? `${quien}: ya lleva escudo; no se suman dos` : `${quien}: le sirve, +2 a la CA con el escudo en la mano`;
  const nuevas = reglasArmaduraNuevas(p), piezas = deducirPiezas(item, nuevas);
  if (!piezas.length) return "";
  const no = nuevas ? piezas.map((k) => puedeLlevar(claseReal(p), k)).find((x) => !x.cuenta) : undefined;
  if (no) return `${quien}: NO le cuenta, ni CA ni protección (${no.motivo})`;
  const lleva = armaduraDe(p as Personaje).piezas;
  if (piezas.every((k) => lleva.includes(k))) return `${quien}: ya la lleva o tiene una igual; no se suma dos veces`;
  // Una armadura de cuerpo sustituye a la que lleva; el resto (yelmo, capucha, calzas, gambesón…) se pone además.
  const base = (ks: string[]) => Math.max(0, ...ks.map((k) => { const b = baseDePieza(k, nuevas); return b ? caDeBase(b, mod(valor(p as Personaje, "des"))) : 0; }));
  const deCuerpo = piezas.some((k) => baseDePieza(k, nuevas));
  const luego = [...new Set([...(deCuerpo ? lleva.filter((k) => !baseDePieza(k, nuevas)) : lleva), ...piezas])];
  const antes = armaduraPuesta(p).piezas, despues = armaduraPuesta({ ...p, armadura: luego }).piezas;
  const cambia = REGIONES.filter((r) => cifras(antes, r) !== cifras(despues, r)).map((r) => `${r} ${cifras(antes, r)} → ${cifras(despues, r)}`);
  const ca = deCuerpo ? `CA de la armadura ${base(antes) || "ninguna"} → ${base(despues)} (sin contar escudo ni mejoras del objeto; sustituye a la que lleva)` : "no cambia la CA";
  return `${quien}: le sirve; ${ca}; protección ${cambia.join(", ") || "igual"}`;
}
