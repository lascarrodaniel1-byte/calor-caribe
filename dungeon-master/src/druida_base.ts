// Parte sin dependencias del motor del Druida (la usan la ficha, el formulario, el prompt, los recursos, el combate, la armadura y las pruebas).
// Es el INVOCADOR de Velmora: llama a los espíritus de los elementos y a las bestias del páramo para que luchen a su lado. Su magia es MEDIA y solo ELEMENTAL
// (fuego, rayo, hielo, viento, agua y tierra): un cupo corto de hechizos de una lista cerrada que paga con ESPACIOS DE CONJURO por círculo (sin tributo de magia); el núcleo son las invocaciones, que también gastan espacios. No es el Hechicero (único mago de escuelas
// completas) ni ata restos de dioses (eso lo hace el Artificiero con sus reliquias). Reglas y propuestas a confirmar en docs/DRUIDA.md y BALANCE §44.
import { NIVEL_FORMA, R_FORMA, reglasForma } from "./forma_base.js";
import { nuevoDeLista, NUEVOS_DRUIDA, reglasHechizos } from "./hechizos_base.js";
import type { Personaje } from "./estado.js";
import type { Escuela } from "./magia.js";
import { nvl } from "./niveles.js";
import { donDeClase } from "./reglas_clases_base.js";

export const CLASE_DRUIDA = "Druida";
export const esDruida = (p: { clase: string }): boolean => p.clase === CLASE_DRUIDA;

const mod = (v: number): number => Math.floor((v - 10) / 2);
const modSab = (p: Pick<Personaje, "atributos">): number => mod(p.atributos.sab);
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const competenciaDe = (p: Pick<Personaje, "nivel">): number => 2 + Math.floor((p.nivel - 1) / 4);

/** Valores ajustables a propósito (el simulador de equilibrio los mueve sin editar el fichero: --ajuste-dru). PROPUESTA A CONFIRMAR. */
export const AJUSTE = {
  /** Multiplicador de PV del invocado (1 = tabla) y del segundo invocado (desde el nivel 7). */
  pvMult: 0.75, segundoPvMult: 0.5,
  /** Bonificador fijo que se suma al ataque y al daño de todos los invocados (para probar en el simulador). */
  bonoAtaque: 0, bonoDano: -1,
  /** Tejer savia: dado que cura al invocado. */
  savia: "1d8",
};

/** Tramos de potencia del invocado según el nivel REAL del Druida: PV base, CA, ataque total (la veteranía «veterano» ya suma +2 y se resta), dado de daño y daño fijo. */
const TRAMOS: readonly { desde: number; pv: number; ca: number; bono: number; dado: string; fijo: number }[] = [
  { desde: 1, pv: 7, ca: 12, bono: 3, dado: "1d6", fijo: 1 },
  { desde: 4, pv: 14, ca: 13, bono: 4, dado: "1d6", fijo: 2 },
  { desde: 7, pv: 24, ca: 14, bono: 6, dado: "1d8", fijo: 3 },
  { desde: 11, pv: 36, ca: 15, bono: 7, dado: "1d10", fijo: 4 },
  { desde: 15, pv: 50, ca: 16, bono: 9, dado: "2d6", fijo: 5 },
];
export const tramoDe = (nivel: number) => [...TRAMOS].reverse().find((t) => nivel >= t.desde) ?? TRAMOS[0];

export type TipoInvocacion = "espiritu" | "bestia";
export interface Forma {
  id: string; nombre: string; tipo: TipoInvocacion; tamano: "pequeña" | "mediana" | "grande";
  /** Nivel REAL desde el que se puede llamar (las grandes llegan en el nivel 7). */
  desde: number;
  /** Multiplicadores y ajustes sobre el tramo: PV (×), CA (+) y daño fijo (+). */
  pv: number; ca: number; dano: number;
  ataque: string; tipoDano: string;
  resiste: string[]; inmune: string[];
  /** Ataca a distancia (hasta 9 m). */
  distancia?: boolean;
  /** Su golpe no deja el estado por tipo de daño (quemado, ralentizado, paralizado…). */
  sinEstado?: boolean;
  /** Ficha del bestiario de la que toma el molde de criatura (resistencias propias de la bestia). */
  molde?: string;
  /** Rasgo menor: lo aplica el motor si lo dice la línea, si no lo narra el DM. */
  menor: string;
}
/** Seis espíritus elementales y cuatro bestias de la tierra (propuesta a confirmar). */
export const FORMAS: readonly Forma[] = [
  { id: "fuego", nombre: "Espíritu de fuego", tipo: "espiritu", tamano: "mediana", desde: 1, pv: 0.8, ca: 0, dano: 0, ataque: "Zarcillo de brasa", tipoDano: "fuego", resiste: [], inmune: ["fuego"], menor: "Prende: su golpe puede dejar «quemado» (salvación de DES con la CD del Druida)" },
  { id: "hielo", nombre: "Espíritu de hielo", tipo: "espiritu", tamano: "mediana", desde: 1, pv: 0.9, ca: 1, dano: 0, ataque: "Garra de escarcha", tipoDano: "frío", resiste: [], inmune: ["frío"], menor: "Ralentiza: su golpe puede dejar «ralentizado» (salvación de CON)" },
  { id: "rayo", nombre: "Espíritu de rayo", tipo: "espiritu", tamano: "pequeña", desde: 1, pv: 0.7, ca: 1, dano: 0, ataque: "Chispa viva", tipoDano: "eléctrico", resiste: [], inmune: ["eléctrico"], distancia: true, sinEstado: true, menor: "A distancia: ataca hasta a 9 m y no deja parálisis" },
  { id: "viento", nombre: "Espíritu de viento", tipo: "espiritu", tamano: "pequeña", desde: 1, pv: 0.7, ca: 2, dano: 0, ataque: "Ráfaga cortante", tipoDano: "cortante", resiste: ["perforante"], inmune: [], sinEstado: true, menor: "Escurridizo: vuela (18 m), CA alta, resiste los proyectiles; el DM lo narra empujando 1,5 m" },
  { id: "agua", nombre: "Espíritu de agua", tipo: "espiritu", tamano: "mediana", desde: 1, pv: 1, ca: 0, dano: 0, ataque: "Latigazo de ola", tipoDano: "contundente", resiste: ["fuego"], inmune: [], sinEstado: true, menor: "Apaga: puede quitar «quemado» a un aliado adyacente (el DM lo aplica con condicion quitar)" },
  { id: "tierra", nombre: "Espíritu de tierra", tipo: "espiritu", tamano: "mediana", desde: 1, pv: 1.3, ca: 1, dano: -1, ataque: "Puñetazo de roca", tipoDano: "contundente", resiste: ["cortante", "perforante"], inmune: [], sinEstado: true, menor: "Anclado: no se le derriba ni se le empuja" },
  { id: "lobo", nombre: "Lobo", tipo: "bestia", tamano: "mediana", desde: 1, pv: 1, ca: 0, dano: 0, ataque: "Mordisco", tipoDano: "perforante", resiste: [], inmune: [], molde: "Lobo de Ceniza", menor: "Táctica de jauría: ventaja si otro aliado está junto al blanco (la pone el DM con ventaja: true)" },
  { id: "halcon", nombre: "Halcón", tipo: "bestia", tamano: "pequeña", desde: 1, pv: 0.5, ca: 2, dano: -1, ataque: "Garras", tipoDano: "cortante", resiste: [], inmune: [], menor: "Ojo de ave: vuela y explora (ventaja en Percepción de vista)" },
  { id: "jabali", nombre: "Jabalí", tipo: "bestia", tamano: "mediana", desde: 1, pv: 1.3, ca: 0, dano: 0, ataque: "Colmillos", tipoDano: "perforante", resiste: [], inmune: [], menor: "Tenaz: sigue peleando con sangre fría (sin nervios)" },
  { id: "oso", nombre: "Oso", tipo: "bestia", tamano: "grande", desde: nvl(5), pv: 1.6, ca: -1, dano: 1, ataque: "Zarpazo", tipoDano: "cortante", resiste: [], inmune: [], menor: "Abrazo de oso: agarra al blanco si el DM lo decide (FUE)" },
];
export const formaDe = (x: string): Forma | undefined => FORMAS.find((f) => f.id === norm(x) || norm(f.nombre) === norm(x) || norm(f.nombre).replace(/^espiritu de /, "") === norm(x) || norm(f.id) === norm(x).replace(/^espiritu de /, ""));

/** Datos que lleva un PNJ invocado (PnjCombate.invocado). */
export interface Invocado { dueno: string; forma: string; ataque: string; dano: string; tipoDano: string; distancia?: boolean; sinEstado?: boolean; segundo?: boolean; /** La sombra del Pastor de sombras (Segador): no cuenta para el tope de invocados de la mesa. */ sombra?: boolean; cd: number }
/** Marca de la acción adicional del dueño al dar órdenes: una sola por asalto da la orden a todos sus invocados. */
export const ORDEN_ADICIONAL = "Ordenar a sus invocados";

/** Cuántos invocados activos a la vez: 1 hasta el nivel real 6 y 2 desde el 7 (el segundo, reducido). Nunca más. */
export const maxActivos = (nivel: number): number => (nivel >= nvl(5) ? 2 : 1);
/** Tope de la mesa entera (varios Druidas). */
export const MAX_MESA = 4;
export const NIVEL_SEGUNDO = nvl(5);

export function estadisticas(nivel: number, f: Forma, segundo: boolean): { pv: number; ca: number; bono: number; dano: string } {
  const t = tramoDe(nivel);
  const pv = Math.max(1, Math.round(t.pv * f.pv * AJUSTE.pvMult * (segundo ? AJUSTE.segundoPvMult : 1)));
  const fijo = Math.max(0, t.fijo + f.dano + AJUSTE.bonoDano - (segundo ? 2 : 0));
  return { pv, ca: t.ca + f.ca, bono: Math.max(0, t.bono + AJUSTE.bonoAtaque - 2), dano: `${t.dado}${fijo ? `+${fijo}` : ""}` };
}

/** Espacios de conjuro por círculo (índice 0 = círculo 1), recuperados con el descanso largo (PROPUESTA A CONFIRMAR; BALANCE §44): 2 al empezar, y el círculo 2 llega en el nivel 4, el 3 en el 11 y el 4 en el 15.
 *  Gastan espacios los hechizos (un espacio del círculo o superior; los trucos, gratis) y las invocaciones (la bestia 1; el espíritu elemental, el DOBLE: 2 del mismo círculo). */
export const espaciosDru = (nivel: number, extra1 = 0): number[] => {
  const t = nivel >= nvl(13) ? [3, 3, 2, 1] : nivel >= nvl(9) ? [3, 2, 1] : nivel >= nvl(5) ? [3, 2] : nivel >= nvl(2) ? [3, 1] : [2];
  t[0] += extra1;
  return t;
};
/** Don arcano mágico (partidas nuevas): dos espacios de conjuro de círculo 1 más que la tabla. PROPUESTA A CONFIRMAR (BALANCE §44b). */
export const ESPACIOS_DON_DRUIDA = 2;
/** Desde el nivel real 4: a nivel 1 el Druida «completo» ya rinde +7,5 en el simulador y con los dos espacios extra pasaba de +8 (BALANCE §44b). */
export const NIVEL_ESPACIOS_DON = nvl(2);
export const espaciosExtraDru = (p: { don?: string; nivel: number; reglas_clases?: number }): number => (donDeClase(p) && NIVEL_ESPACIOS_DON <= p.nivel ? ESPACIOS_DON_DRUIDA : 0);
export const nombreEspacio = (circulo: number): string => `Espacio de conjuro (círculo ${circulo})`;
/** Coste en espacios de cada llamada: la bestia 1 y el espíritu elemental 2 (el doble de lanzar un hechizo solo; interpretación a confirmar). */
export const COSTE_BESTIA = 1, COSTE_ESPIRITU = 2;
/** Espacios que le quedan por círculo (índice 0 = círculo 1). */
export const espaciosLibresDru = (p: Pick<Personaje, "nivel" | "gastados" | "don" | "reglas_clases">): number[] => espaciosDru(p.nivel, espaciosExtraDru(p)).map((m, i) => Math.max(0, m - (p.gastados?.[nombreEspacio(i + 1)] ?? 0)));
/** Gasta `cantidad` espacios del MISMO círculo, el más bajo que llegue al `desde` pedido y tenga bastantes. Lanza un Error (sin gastar nada) si no hay. Devuelve el círculo usado y cuántos quedan de él. */
export function gastarEspaciosDru(p: Pick<Personaje, "nombre" | "nivel" | "gastados" | "don" | "reglas_clases">, desde: number, cantidad: number, para: string): { circulo: number; quedan: number } {
  const libres = espaciosLibresDru(p);
  const i = libres.findIndex((l, k) => k + 1 >= desde && l >= cantidad);
  if (i < 0) {
    const resumen = libres.map((l, k) => `c${k + 1}: ${l}`).join(", ");
    throw new Error(`${p.nombre} no tiene ${cantidad === 1 ? "un espacio de conjuro" : `${cantidad} espacios de conjuro del mismo círculo`} de círculo ${desde} o superior para ${para} (le quedan ${resumen}); los recupera con un descanso largo.`);
  }
  (p.gastados ??= {})[nombreEspacio(i + 1)] = (p.gastados[nombreEspacio(i + 1)] ?? 0) + cantidad;
  return { circulo: i + 1, quedan: libres[i] - cantidad };
}
/** Rasgos de nivel alto: Marea (círculo 4, 10d8) y Diluvio (círculo 5, 10d6 por asalto), 1 vez cada uno por descanso largo, sin espacio ni tirada de lanzamiento. Niveles base 13 y 17 (reales 15 y 19). */
export const R_MAREA = "Marea", R_DILUVIO = "Diluvio";
export const NIVEL_MAREA = 13, NIVEL_DILUVIO = 17;
/** Tejer savia (acción adicional, 1d8 + SAB al invocado): 3 por descanso corto, 4 desde el nivel 7. */
export const usosSavia = (nivel: number): number => (nivel >= nvl(5) ? 4 : 3);
export const curaSavia = (p: Personaje, tirada: number): number => Math.max(1, tirada + modSab(p));
/** CD de los estados que dejan sus invocados: 8 + competencia + SAB. */
export const cdDruida = (p: Personaje): number => 8 + competenciaDe(p) + modSab(p);

export const R_ESPIRITU = "Llamar espíritu elemental", R_BESTIA = "Llamar bestia", R_SAVIA = "Tejer savia";

// ---------------------------------------------------------------- competencias y ventajas
/** Competencias de oficio: Naturaleza, Supervivencia, Trato con animales, Medicina y Percepción (la tabla fija; no elige). */
export const COMPETENCIAS_DRUIDA = ["naturaleza", "supervivencia", "trato_con_animales", "medicina", "percepcion"] as const;
/** Ventaja por el MOTIVO de la prueba (oficio de quien vive en el páramo): rastrear, orientarse, hierbas y animales. */
export function ventajaDruida(p: { clase: string }, hab: string | undefined, motivoNorm: string): string | null {
  if (!esDruida(p) || !hab) return null;
  if (["supervivencia", "percepcion"].includes(hab) && /rastro|rastrear|huella|sigue|seguir|pista fresca|orient|camino perdido/.test(motivoNorm)) return "Rastreo (seguir un rastro)";
  if (["naturaleza", "medicina", "supervivencia"].includes(hab) && /hierba|planta|raiz|seta|baya|veneno natural|clima|tiempo|tormenta|forrajear|cataplasma/.test(motivoNorm)) return "Saber del páramo (plantas, clima y venenos naturales)";
  if (["trato_con_animales", "naturaleza"].includes(hab) && /bestia|animal|fiera|lobo|oso|jabali|ave|calmar|domar|rebano/.test(motivoNorm)) return "Oficio de bestias (calmar y entender animales)";
  return null;
}
/** «Rastro fresco»: pista concreta para quien lo sigue si pasó hace menos de un día. */
export const NOTA_RASTRO = "Rastro fresco (menos de un día): con el éxito, di hace cuánto pasaron, cuántos eran y si alguno sangraba.";

// ---------------------------------------------------------------- magia media (elemental)
/** Hechizos que puede aprender (nombre, círculo y tema; t-druida comprueba que coinciden con el catálogo de magia.ts). Solo tema elemental de fuego, rayo, hielo, viento, agua y tierra. */
export const HECHIZOS_DRUIDA: readonly { nombre: string; circulo: number; tema: string; escuela: Escuela }[] = [
  { nombre: "Chispa", circulo: 0, tema: "fuego", escuela: "elemental" }, { nombre: "Escarcha", circulo: 0, tema: "hielo", escuela: "elemental" }, { nombre: "Gota de rocío", circulo: 0, tema: "agua", escuela: "elemental" }, { nombre: "Esquirla", circulo: 0, tema: "tierra", escuela: "elemental" },
  { nombre: "Rayo", circulo: 1, tema: "rayo", escuela: "elemental" }, { nombre: "Lanza de piedra", circulo: 1, tema: "tierra", escuela: "elemental" }, { nombre: "Látigo de agua", circulo: 1, tema: "agua", escuela: "elemental" }, { nombre: "Ráfaga", circulo: 1, tema: "viento", escuela: "elemental" },
  { nombre: "Aguas curativas", circulo: 2, tema: "agua", escuela: "elemental" }, { nombre: "Chorro a presión", circulo: 2, tema: "agua", escuela: "elemental" }, { nombre: "Piel de roca", circulo: 2, tema: "tierra", escuela: "elemental" }, { nombre: "Cuchilla de viento", circulo: 2, tema: "viento", escuela: "elemental" }, { nombre: "Raíces", circulo: 2, tema: "tierra", escuela: "elemental" },
  { nombre: "Ola", circulo: 3, tema: "agua", escuela: "elemental" }, { nombre: "Llamarada", circulo: 3, tema: "fuego", escuela: "elemental" }, { nombre: "Temblor", circulo: 3, tema: "tierra", escuela: "elemental" },
  { nombre: "Cárcel de agua", circulo: 4, tema: "agua", escuela: "elemental" },
];
/** Hechizos que puede saber: 2, 3 desde el nivel 7 y 4 desde el 11 (los trucos cuentan). Círculo máximo = el de sus espacios: 1, el 2 desde el nivel 4, el 3 desde el 11 y el 4 desde el 15. */
export const hechizosMaxDru = (nivel: number): number => (nivel >= nvl(9) ? 4 : nivel >= nvl(5) ? 3 : 2);
export const circuloMaxDru = (nivel: number): number => espaciosDru(nivel).length;
export const hechizoDru = (nombre: string, p?: { reglas_hechizos?: number }) => HECHIZOS_DRUIDA.find((x) => norm(x.nombre) === norm(nombre)) ?? nuevoDeLista(NUEVOS_DRUIDA, nombre, p);
export const hechizosSabidosDru = (p: Personaje): string[] => (p.magia?.hechizos ?? []).filter((h) => !!hechizoDru(h, p));
/** ¿Puede aprender estos? Devuelve el motivo del rechazo o null. */
export function errorHechizosDru(p: Personaje, nuevos: string[]): string | null {
  const fuera = nuevos.filter((n) => !hechizoDru(n, p));
  if (fuera.length) return `${p.nombre} es Druida: solo aprende hechizos elementales de su lista (${[...HECHIZOS_DRUIDA.map((x) => x.nombre), ...(reglasHechizos(p) ? NUEVOS_DRUIDA : [])].join(", ")}); «${fuera.join(", ")}» no está.`;
  const alto = nuevos.filter((n) => hechizoDru(n, p)!.circulo > circuloMaxDru(p.nivel));
  if (alto.length) return `${p.nombre} (nivel ${p.nivel}) aún no llega al círculo de ${alto.join(", ")}: el círculo 2 llega en el nivel ${nvl(2)}, el 3 en el ${nvl(9)} y el 4 en el ${nvl(13)}.`;
  const suma = new Set([...hechizosSabidosDru(p).map(norm), ...nuevos.map((n) => norm(hechizoDru(n, p)!.nombre))]);
  const max = hechizosMaxDru(p.nivel);
  if (suma.size > max) return `${p.nombre} (nivel ${p.nivel}) sabe ${max} hechizos elementales como mucho (3 desde el nivel ${nvl(5)} y 4 desde el ${nvl(9)}); ya sabe ${hechizosSabidosDru(p).length}.`;
  return null;
}
/** Maestría y escuela de su magia: adepto (círculo 2), maestro (círculo 3, nivel 11) y archimago (círculo 4, nivel 15); SAB; solo la escuela elemental. Idempotente. */
export function ajustarMagiaDruida(p: Personaje): void {
  if (!esDruida(p) || !p.magia) return;
  const m = p.magia;
  m.maestria = p.nivel >= nvl(13) ? "archimago" : p.nivel >= nvl(9) ? "maestro" : "adepto";
  m.atributo = "sab";
  m.escuelas = ["elemental"];
}

// ---------------------------------------------------------------- ficha y reglas
/** Qué hace cada rasgo del Druida (texto breve del pop-up de la ficha: ayuda.ts, tipo «rasgo»). Las llamadas, Tejer savia, Marea y Diluvio se explican como recursos. */
export const AYUDA_DRUIDA: Record<string, string> = {
  "Mando de invocados": "Con la acción adicional ordenas atacar a todos tus invocados (una orden por asalto para todos). No entran en la iniciativa: actúan una vez por asalto, con el ataque, el daño y el tipo de su forma. Nunca más de 1 activo (2 desde el nivel 7).",
  "Espacios de conjuro": "Tu reserva de magia por círculo (c1, c2…; se ve «gastados/total»). Cada hechizo gasta un espacio de su círculo o superior (los trucos, gratis) y cada llamada también: la bestia, 1; el espíritu elemental, 2 del mismo círculo. Vuelven con el descanso largo.",
  "Magia elemental": "Hechizos de una lista cerrada de fuego, rayo, hielo, viento, agua y tierra. Sabes 2 (3 desde el nivel 7, 4 desde el 11; los trucos cuentan). Lanzas con SAB y el círculo máximo es el de tus espacios. Aprendes más con pergaminos o grimorios (comprender_magia).",
  "Don arcano (+2 espacios)": "Tu don arcano mágico te da, desde el nivel 4, 2 espacios de conjuro de círculo 1 más que la tabla (partidas nuevas): más llamadas y más hechizos por descanso. Además lees los pergaminos de hechizo sin estudiarlos.",
};
export function textoDruida(p: Personaje): string {
  if (!esDruida(p)) return "";
  const nv = (n: number) => p.nivel >= n;
  const rasgos = [`${R_ESPIRITU} (${COSTE_ESPIRITU} espacios)`, `${R_BESTIA} (${COSTE_BESTIA})`, reglasForma(p) && nv(NIVEL_FORMA) ? R_FORMA : "", "Mando de invocados", R_SAVIA, "Espacios de conjuro", "Magia elemental", nv(nvl(NIVEL_MAREA)) ? R_MAREA : "", nv(nvl(NIVEL_DILUVIO)) ? R_DILUVIO : "", espaciosExtraDru(p) ? "Don arcano (+2 espacios)" : ""].filter(Boolean);
  const conocidos = hechizosSabidosDru(p).map((h) => `${h} (${hechizoDru(h, p)!.circulo === 0 ? "truco" : `c${hechizoDru(h, p)!.circulo}`})`);
  return `  🌿 Druida · SAB · CD ${cdDruida(p)} · invoca hasta ${maxActivos(p.nivel)} a la vez · espacios ${espaciosLibresDru(p).map((l, i) => `c${i + 1} ${l}/${espaciosDru(p.nivel, espaciosExtraDru(p))[i]}`).join(" ")} · hechizos elementales ${hechizosSabidosDru(p).length}/${hechizosMaxDru(p.nivel)}
  🌿 Rasgos: ${rasgos.join(" · ")}
  🌿 Hechizos elementales conocidos: ${conocidos.join(", ") || "ninguno aún (elige hasta " + hechizosMaxDru(p.nivel) + " de su lista)"}`;
}

export const REGLAS_DRUIDA_STUB = `## Druida (invocador; SAB): consultar_reglas {tema: "clase", nombre: "Druida"}.`;

export const REGLAS_DRUIDA = `## Druida (invocador; SAB; d8; salvaciones INT y SAB)
- Armadura ligera de cuero y pieles y rodela (sin metal pesado; la media no cuenta); armas simples, bastón y honda. Competencias: Naturaleza, Supervivencia, Trato con animales, Medicina y Percepción; ventaja por el MOTIVO al rastrear, con hierbas y clima y con animales.
- Invocar (usar_recurso {quien, recurso: «${R_ESPIRITU}» | «${R_BESTIA}», opcion: elemento o bestia}; gasta la acción y solo en combate; cuesta espacios de conjuro: la bestia 1 y el espíritu el DOBLE, 2 del mismo círculo): espíritus (fuego, hielo, rayo, viento, agua, tierra) o bestias (lobo, halcón, jabalí; oso desde el nivel ${nvl(5)}). Aliado con PV, CA y ataque según el nivel del Druida; hasta el final del combate (terminar_combate lo borra).
- Topes: 1 invocado activo hasta el nivel 6 y 2 desde el 7 (el segundo, con la mitad de PV y menos daño); nunca 3.
- Mando (acción adicional, una por asalto para todos): atacar {atacante: «<invocado>», objetivo} (el programa pone su bono, daño y tipo; no entra en la iniciativa y actúa una vez por asalto). Tejer savia (usar_recurso, acción adicional; objetivo: el invocado): 1d8 + SAB.
- Magia elemental media: 2 hechizos de su lista (3 desde el 7, 4 desde el 11) con modificar_personaje {agregar_hechizos}; lanza con SAB y gasta un espacio de conjuro del círculo o superior (trucos gratis; sin tributo de magia). Marea y Diluvio, rasgos de nivel alto (usar_recurso). Detalle: consultar_reglas {tema: "clase", nombre: "Druida"}.`;

export const REGLAS_DRUIDA_DETALLE = `## Druida: detalle (invocador de Velmora)
- Llama a los espíritus de los elementos y a las bestias del páramo; no ata restos de dioses (eso es del Artificiero) ni es hechicero de escuelas. d8, SAB, salvaciones INT y SAB. Armadura ligera y rodela; la media y la pesada no cuentan. Sin Ataque adicional (clase de apoyo). Aumentos de característica en los niveles 4, 8, 12, 16 y 19.
- COMPETENCIAS: Naturaleza, Supervivencia, Trato con animales, Medicina y Percepción. Ventaja por el MOTIVO: Rastreo (seguir un rastro con Supervivencia o Percepción: ${NOTA_RASTRO}), Saber del páramo (hierbas, clima, venenos naturales) y Oficio de bestias (calmar y entender animales).
- INVOCACIONES (usar_recurso; acción; solo en combate; gastan ESPACIOS DE CONJURO de la misma reserva que los hechizos: «${R_BESTIA}» 1 y «${R_ESPIRITU}» el DOBLE, 2 del mismo círculo, el más bajo que tenga; si no quedan, no se llama): ${FORMAS.map((f) => `${f.nombre} (${f.tamano}${f.desde > 1 ? `, desde el nivel ${f.desde}` : ""}; ${f.ataque}, ${f.tipoDano}${f.inmune.length ? `, inmune a ${f.inmune.join(", ")}` : ""}${f.resiste.length ? `, resiste ${f.resiste.join(", ")}` : ""}; ${f.menor})`).join("; ")}.
- POTENCIA (nivel del Druida → PV base, CA, ataque, daño del invocado; cada forma lo ajusta): ${TRAMOS.map((t) => `${t.desde}+: ${t.pv} PV, CA ${t.ca}, +${t.bono}, ${t.dado}+${t.fijo}`).join(" · ")}. TOPES: 1 invocado activo hasta el nivel 6; 2 desde el ${NIVEL_SEGUNDO} (el segundo, con la mitad de PV y 2 menos de daño); nunca 3; ${MAX_MESA} entre todos los Druidas de la mesa. Una bestia grande pide el nivel ${nvl(5)}.
- MANDO: el invocado es un PNJ aliado que NO entra en la iniciativa. Para que actúe, atacar {atacante: «<invocado>», objetivo}: gasta la acción adicional del Druida (una por asalto; vale para todos sus invocados), el invocado ataca una vez por asalto y el programa pone bono, daño y tipo (no pases dano). Sus estados por tipo de daño (quemado, ralentizado) usan la CD ${"8 + competencia + SAB"} del Druida. Si cae a 0 PV se desvanece; el Druida puede volver a llamar.
- TEJER SAVIA (usar_recurso {recurso: «${R_SAVIA}», objetivo: el invocado}; acción adicional; ${usosSavia(1)} usos por descanso corto, ${usosSavia(nvl(5))} desde el nivel ${nvl(5)}): ${AJUSTE.savia} + SAB PV al invocado.
- ESPACIOS DE CONJURO (ficha: «Espacio de conjuro (círculo N) a/b»; se recuperan con el descanso largo): ${[1, nvl(2), nvl(5), nvl(9), nvl(13)].map((n) => `nivel ${n}: ${espaciosDru(n).map((e, i) => `${e} de c${i + 1}`).join(" + ")}`).join(" · ")}. Cada hechizo de círculo 1+ gasta un espacio del círculo o de uno superior (se lanza a ese círculo); los trucos son gratis; no hay tributo de magia (ni aliento, ni calor, ni años). Lo gasta lanzar_hechizo solo; si no queda espacio, no se lanza.
- MAGIA ELEMENTAL MEDIA (modificar_personaje {agregar_hechizos}): 2 hechizos (3 desde el nivel ${nvl(5)}, 4 desde el ${nvl(9)}; los trucos cuentan) de esta lista cerrada, solo escuela elemental: ${HECHIZOS_DRUIDA.map((x) => `${x.nombre} (${x.circulo === 0 ? "truco" : x.circulo})`).join(", ")}; círculo 1 al principio, 2 desde el nivel ${nvl(2)}, 3 desde el ${nvl(9)} y 4 desde el ${nvl(13)} (el de sus espacios). Lanza con SAB. Al crearlo, elige sus hechizos según su trasfondo.
- MAREA Y DILUVIO (rasgos de nivel alto, usar_recurso; no son de la lista ni gastan espacios; 1 vez cada uno por descanso largo, sin tirada de lanzamiento; el programa tira el daño y da la CD): «${R_MAREA}» desde el nivel ${nvl(NIVEL_MAREA)} (círculo 4: marea de 18 m, 10d8 contundente, salvación de FUE, los deja en el suelo) y «${R_DILUVIO}» desde el ${nvl(NIVEL_DILUVIO)} (círculo 5: 30 m, 10d6 por asalto durante 1 minuto, salvación de FUE; apaga el fuego y vuelve el suelo un lodazal).
- PERGAMINOS (solo partidas nuevas): comprender_magia {quien, pergamino, sustituir?} aprende un hechizo de su lista de un «Pergamino de …» o «Grimorio de …» del inventario: estudio de 1 h por círculo con Naturaleza CD 10 + 2 × círculo (con el don arcano mágico, solo leerlo); círculo hasta el de sus espacios; con el cupo lleno, «sustituir» el que olvida.
- Todo lo marcado como propuesta (números, cupos, formas) se confirma en docs/DRUIDA.md.`;
