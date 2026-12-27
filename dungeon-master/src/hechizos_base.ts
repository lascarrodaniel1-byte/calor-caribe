// Treinta hechizos más (solo partidas nuevas: `reglas_hechizos`) y el estado de los que duran. Datos y lecturas puras: el efecto está en hechizos.ts.
import type { Partida, Personaje } from "./estado.js";
import type { Hechizo } from "./magia.js";

export const VERSION_REGLAS_HECHIZOS = 1;
export const reglasHechizos = (p: { reglas_hechizos?: number } | undefined): boolean => (p?.reglas_hechizos ?? 0) >= 1;

const h = (nombre: string, escuela: Hechizo["escuela"], circulo: number, efecto: string, tema?: Hechizo["tema"]): Hechizo => ({ nombre, escuela, circulo, efecto, ...(tema ? { tema } : {}) });

/** `objetivo` admite varios nombres separados por comas. Las duraciones las lleva el motor. */
export const HECHIZOS_NUEVOS: readonly Hechizo[] = [
  // Mente
  h("Confundir", "mente", 1, "SAB o ataca al más cercano durante 3 asaltos (+1 objetivo por círculo de más)"),
  h("Sueño pesado", "mente", 2, "SAB o duerme hasta 10 min o hasta que lo golpeen (+1 objetivo por círculo de más; jefes, solo un asalto)"),
  h("Borrar el rostro", "mente", 3, "SAB o quien lo sufre olvida haber visto a quien lanza"),
  h("Pesadilla compartida", "mente", 4, "hasta 4 enemigos: SAB, 4d8 psíquico (la mitad si la superan) y asustados 3 asaltos si fallan"),
  // Protección
  h("Umbral cerrado", "proteccion", 0, "8 h de guarda en una puerta o paso (objetivo: cuál): sabe si alguien la cruza, y ahí al grupo no lo sorprenden"),
  h("Cadena de guardia", "proteccion", 2, "1 min: los ataques contra el aliado elegido van a quien lanza (uno por asalto, gasta su reacción)"),
  h("Romper el hechizo", "proteccion", 3, "deshace los conjuros activos sobre los objetivos (de círculo mayor: tirada contra 10 + círculo)"),
  h("Silencio sagrado", "proteccion", 4, "concentración, 1 min: en 6 m alrededor de un punto (objetivo) nadie lanza magia, ni quien lo lanza"),
  // Necromancia
  h("Voz de tumba", "necromancia", 0, "asusta 2 asaltos a un enemigo débil (20 PV máx. o menos) si falla SAB"),
  h("Manos bajo la tierra", "necromancia", 2, "concentración, 1 min: hasta 3 enemigos, FUE o retenidos (repiten cada asalto)"),
  h("Cambio de deuda", "necromancia", 3, "CON: pasa hasta 4d8 de sus heridas a otro (la mitad si la supera); quien lanza se cura lo mismo"),
  h("Ancla de alma", "necromancia", 5, "un aliado muerto hace menos de una hora: da un último golpe (objetivo «Aliado, Enemigo») o solo se despide"),
  // Clásicos
  h("Mano de mago", "elemental", 0, "una mano de aire mueve o coge algo de hasta 4 kg a 9 m", "viento"),
  h("Prestidigitación", "mente", 0, "trucos menores: chispa, limpiar, templar, un sonido o un olor"),
  h("Reparar", "elemental", 0, "arregla un objeto roto o la corrosión del equipo del objetivo", "tierra"),
  h("Conjurar agua", "elemental", 1, "crea 40 litros de agua limpia (+40 por círculo de más) para lo que haga falta: beber y llenar odres (sin objetivo), apagar un fuego, llenar un pozo o una cuba, lavar, empapar o inundar un hueco (objetivo: qué); siempre cuesta", "agua"),
  h("Caída de pluma", "elemental", 1, "10 min: el grupo (o los objetivos) no sufre daño por caídas", "viento"),
  h("Disfrazarse", "mente", 1, "1 h con otro aspecto: ventaja para hacerse pasar por otro"),
  h("Armadura de mago", "proteccion", 1, "8 h: sin armadura, CA 13 + DES"),
  h("Abrir cerraduras", "elemental", 2, "salta una cerradura o un candado; el chasquido se oye lejos", "tierra"),
  h("Trepar como araña", "elemental", 2, "concentración, 1 h: trepa paredes y techos; ventaja al trepar", "tierra"),
  h("Telaraña", "elemental", 2, "concentración, 1 min: hasta 3 enemigos, DES o retenidos (se sueltan con FUE; el fuego la quema)", "tierra"),
  h("Conjurar comida", "curacion", 2, "raciones de un día para el grupo; cuesta tributo siempre"),
  h("Agrandar o reducir", "curacion", 2, "concentración, 1 min: «Agrandar» (+1d4 de daño y ventaja de FUE) o «Reducir» (ventaja de sigilo, −1d4; CON si no quiere)"),
  h("Volar", "elemental", 3, "concentración, 10 min: vuela a 18 m; el cuerpo a cuerpo sin alcance no le llega; el daño puede hacerle caer", "viento"),
  h("Respirar bajo el agua", "elemental", 3, "1 h: el grupo (o los objetivos) respira bajo el agua", "agua"),
  h("Acelerar", "curacion", 3, "concentración, 1 min: doble movimiento y un ataque más; al acabar pierde un asalto"),
  h("Hablar lenguas", "adivinacion", 3, "1 h: entiende y habla todos los idiomas"),
  h("Puerta dimensional", "elemental", 4, "salta hasta 150 m con un acompañante y se libra de agarres", "viento"),
  h("Convertir en bestia", "mente", 4, "concentración, 10 min: SAB o un enemigo pasa a animal inofensivo hasta que lo hieran (jefes y regentes no)"),
];

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const ALIAS: Record<string, string> = { agrandar: "Agrandar o reducir", reducir: "Agrandar o reducir" };
/** Solo por nombre exacto (o «Agrandar»/«Reducir»): no interfiere con la búsqueda del catálogo de siempre. */
export function hechizoNuevo(nombre: string): Hechizo | undefined {
  const n = norm(nombre), m = norm(ALIAS[n] ?? nombre);
  return HECHIZOS_NUEVOS.find((x) => norm(x.nombre) === m);
}

/** Los que se ofrecen a las clases de lista cerrada (solo en sus partidas nuevas). */
export const NUEVOS_DRUIDA = ["Mano de mago", "Reparar", "Conjurar agua", "Caída de pluma", "Trepar como araña", "Telaraña", "Volar", "Respirar bajo el agua"];
export const NUEVOS_CANTOR = ["Prestidigitación", "Disfrazarse", "Confundir", "Sueño pesado"];
export const NUEVOS_ARTIFICIERO = ["Reparar", "Caída de pluma", "Armadura de mago", "Abrir cerraduras", "Respirar bajo el agua"];
/** Un hechizo nuevo de una lista cerrada de clase, si el personaje es de una partida con `reglas_hechizos`. */
export function nuevoDeLista(lista: readonly string[], nombre: string, p: { reglas_hechizos?: number } | undefined) {
  const x = reglasHechizos(p) ? hechizoNuevo(nombre) : undefined;
  return x && lista.includes(x.nombre) ? { nombre: x.nombre, circulo: x.circulo, tema: x.tema ?? "", escuela: x.escuela } : undefined;
}
/** Los que se pagan siempre: ni el dominio del Hechicero los abarata. */
export const SIEMPRE_CUESTAN = ["Conjurar agua", "Conjurar comida"];

export const LINEA_CATALOGO_HECHIZOS = '- lanzar_hechizo, además: 30 hechizos nuevos que el motor resuelve solo (vuelo, sueño, agua, comida, silencio…); objetivo admite varios nombres con comas, y hechizo "Soltar" acaba la concentración. Lista: consultar_reglas {tema: "magia"}.';

/** La lista para el DM (consultar_reglas {tema: "magia"}). */
export const guiaHechizos = (): string => `## Hechizos nuevos (el motor aplica su efecto)
${HECHIZOS_NUEVOS.map((x) => `- ${x.nombre} (${x.escuela}${x.tema ? `/${x.tema}` : ""}, c${x.circulo}): ${x.efecto}.`).join("\n")}
- objetivo: un nombre o varios separados por comas. Uno de concentración a la vez; hechizo "Soltar" la acaba sin caídas. Quien vuela: solo lo alcanzan la distancia, las armas con alcance y quien vuele.`;

/** Un conjuro en marcha. */
export interface ConjuroActivo {
  h: string;
  de: string;
  a: string[];
  c: number;
  /** Segundos de juego que le quedan. */
  quedan: number;
  conc?: boolean;
  /** Se lanzó en combate y acaba con él. */
  combate?: boolean;
  /** PV vistos por última vez (para saber si alguien recibió daño). */
  pv?: Record<string, number>;
  /** Condición que puso en los objetivos. */
  cond?: string;
  /** Punto del plano (Silencio), puerta (Umbral), modo, idiomas añadidos… */
  dato?: string;
  x?: number;
  y?: number;
  cd?: number;
  /** Lugar del mapa (Umbral cerrado). */
  lugar?: string;
  /** Asalto en que ya actuó (Cadena de guardia). */
  usado?: number;
}

const igual = (a: string, b: string) => norm(a) === norm(b);
const activos = (p: Partida, hz: string, quien: string): ConjuroActivo | undefined => p.conjuros?.find((k) => k.h === hz && k.a.some((x) => igual(x, quien)));

/** Vuelo (también lo usará la Forma salvaje): quién está en el aire. */
export const volando = (p: Partida, quien: string): boolean => !!activos(p, "Volar", quien) || Object.values(p.personajes ?? {}).some((x) => igual(x.nombre, quien) && !!x.forma?.vuela && x.forma.pv > 0);
export const conPluma = (p: Partida, quien: string): boolean => !!activos(p, "Caída de pluma", quien);
export const confundido = (p: Partida, quien: string): boolean => !!activos(p, "Confundir", quien);
export const acelerado = (p: Partida, quien: string): number => (activos(p, "Acelerar", quien) ? 1 : 0);
export const tamanio = (p: Partida, quien: string): "agrandar" | "reducir" | undefined => activos(p, "Agrandar o reducir", quien)?.dato as "agrandar" | "reducir" | undefined;
export const guardianDe = (p: Partida, quien: string): ConjuroActivo | undefined => activos(p, "Cadena de guardia", quien);

/** ¿Está dentro de un Silencio sagrado? Con plano, a 6 m del punto; sin plano, la lista de nombres. */
export function silenciado(p: Partida, quien: string): boolean {
  return (p.conjuros ?? []).some((k) => {
    if (k.h !== "Silencio sagrado") return false;
    const q = Object.entries(p.plano?.puntos ?? {}).find(([n]) => igual(n, quien))?.[1];
    if (k.x !== undefined && k.y !== undefined && q) return Math.hypot(q.x - k.x, q.y - k.y) <= 6.05;
    return k.a.some((x) => igual(x, quien));
  });
}

/** Ventaja en una prueba por un conjuro activo. */
export function ventajaConjuro(p: Partida, pj: Personaje, hab: string | undefined, fue: boolean, motivo: string): string | null {
  if (!p.conjuros) return null;
  const t = tamanio(p, pj.nombre);
  if (t === "agrandar" && fue) return "Agrandado";
  if (t === "reducir" && hab === "sigilo") return "Reducido";
  if (activos(p, "Disfrazarse", pj.nombre) && (hab === "engano" || hab === "interpretacion") && /disfra|hac\w* pasar|identidad|pasar por/.test(motivo)) return "Disfrazarse";
  if (activos(p, "Trepar como araña", pj.nombre) && /trep|escal|pared|muro|techo/.test(motivo)) return "Trepar como araña";
  return null;
}

/** Lo que el DM ve cada turno: solo si hay algo en marcha. */
export function textoConjuros(p: Partida): string {
  return (p.conjuros ?? []).map((k) => `${k.h} de ${k.de}${k.a.length ? ` sobre ${k.a.join(", ")}` : ""}${k.dato && k.h === "Umbral cerrado" ? ` en ${k.dato}` : ""}${k.conc ? " (concentración)" : ""}`).join("; ");
}
