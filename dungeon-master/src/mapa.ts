// Mapa de Velmora: regiones fijas, lugares que el DM va descubriendo y la
// posición del grupo (también a mitad de un viaje). Coordenadas en píxeles de la
// ilustración del mapa (web/mapa-velmora.jpg, 1439 × 1536), sobre la que la página
// dibuja los lugares y el sello del grupo. El NORTE es siempre ARRIBA del mapa: un
// lugar «al norte» de otro tiene una y menor. La ilustración incluye tres masas de tierra:
// el continente de Velmora (centro-este), el Califato zhalsemenida (suroeste) y las islas de Skandia (noroeste);
// entre masas solo se va por mar (ver `travesia`).
import { tirar } from "./dados.js";
import { alMar, aOrilla, aTierra, esAgua, porAgua } from "./mapa_agua.js";

export const ANCHO = 1439;
export const ALTO = 1536;
/** Versión de las coordenadas guardadas: la 1 era un lienzo de 1000 × 700, la 2, la ilustración apaisada de 1260 × 832 la 3, la de Velmora sola (821 × 953; la actual la contiene desplazada 618 px a la derecha). No subirla por cambios que no sean de escala: una página antigua abierta tomaría la versión nueva por la 1 y desordenaría el mapa (para eso está `sitios`). */
export const VERSION_MAPA = 4;
/** Cuánto se desplazó a la derecha la ilustración de Velmora (v3) al ampliarse el mapa con el Califato y Skandia (v4). */
const DESPLAZO_V3 = 618;
/** Zona útil de la ilustración (el mar rodea la tierra). */
const MARGEN = { izq: 60, der: 30, arr: 40, aba: 50 };

/** Masas de tierra del mapa: entre ellas solo se viaja por mar. */
export type Tierra = "Velmora" | "Califato" | "Skandia";

export interface Region {
  nombre: string;
  x: number;
  y: number;
  /** Masa de tierra donde está (por defecto, el continente de Velmora). */
  tierra?: Tierra;
  /** Otros nombres con los que se la busca. */
  alias?: string[];
}

export const REGIONES: Region[] = [
  { nombre: "Las Agujas de Vahl", x: 843, y: 215 },
  { nombre: "Karak-Dûm", x: 1166, y: 135 },
  { nombre: "El Bosque de Velo Rojo", x: 1318, y: 325 },
  { nombre: "Aldenmar", x: 1133, y: 430 },
  { nombre: "Las Ciénagas de Hollín", x: 988, y: 770 },
  { nombre: "La Marca Hueca", x: 1308, y: 790 },
  // Zonas nuevas (nombres de la ilustración; el centro de cada una es una PROPUESTA a confirmar). «Zhal» es el nombre corto del Califato zhalsemenida (alias).
  { nombre: "Califato zhalsemenida", x: 500, y: 800, tierra: "Califato", alias: ["califato", "zhalsemenida", "zhal", "salah ad-din"] },
  { nombre: "Islas del norte (Skandia)", x: 530, y: 150, tierra: "Skandia", alias: ["skandia", "islas del norte"] },
];
/** Masa de tierra de una región (por nombre). */
export const tierraDeRegion = (nombre: string): Tierra => REGIONES.find((r) => r.nombre === nombre)?.tierra ?? "Velmora";

/** Centros de las regiones en la ilustración apaisada de 1260 × 832, para migrar partidas guardadas de la versión 2. */
const CENTROS_V2: Record<string, [number, number]> = {
  "Las Agujas de Vahl": [255, 150],
  "Karak-Dûm": [640, 150],
  "El Bosque de Velo Rojo": [1010, 290],
  Aldenmar: [610, 420],
  "Las Ciénagas de Hollín": [295, 575],
  "La Marca Hueca": [870, 620],
};

/** Centros de las regiones en el lienzo antiguo de 1000 × 700, para migrar partidas guardadas. */
const CENTROS_V1: Record<string, [number, number]> = {
  "Las Agujas de Vahl": [190, 140],
  "Karak-Dûm": [520, 115],
  "El Bosque de Velo Rojo": [820, 230],
  Aldenmar: [470, 370],
  "Las Ciénagas de Hollín": [230, 510],
  "La Marca Hueca": [770, 530],
};
export const NOMBRES_REGIONES = REGIONES.map((r) => r.nombre) as [string, ...string[]];

/** El dominio de un regente sobre el mapa: sus fronteras (en píxeles de la ilustración). */
export interface Territorio {
  id: string;
  /** Regente que lo manda (como en regentes.ts). */
  regente: string;
  /** Qué es: «la Inquisición de la Llama Gris»… */
  nombre: string;
  /** Región del mapa que ocupa (su centro del dominio). */
  region: string;
  color: string;
  /** Capital o sede. */
  sede: string;
  /** Contorno de la frontera, en orden. */
  puntos: [number, number][];
  /** Cómo se nota al cruzar su frontera. */
  frontera: string;
  /** ¿Es público quién manda aquí? Solo entonces se nombra al regente a los jugadores. */
  regentePublico: boolean;
}

export const TERRITORIOS: Territorio[] = [
  {
    id: "llama_gris", regente: "Juez Sin Ojos", regentePublico: true, nombre: "Dominio de la Llama Gris", region: "Aldenmar", color: "#c0652a", sede: "la catedral de Aldenmar",
    puntos: [[958, 340], [1038, 305], [1138, 300], [1218, 300], [1233, 380], [1308, 440], [1318, 510], [1228, 555], [1098, 560], [1018, 525], [953, 440]],
    frontera: "hogueras que nunca se apagan, hitos con el sello de la Llama Gris y patrullas de inquisidores que piden licencias",
  },
  {
    id: "corte_palida", regente: "Ysolde", regentePublico: false, nombre: "Dominio de la Corte Pálida", region: "La Marca Hueca", color: "#5b3f9a", sede: "Vel Morhal",
    puntos: [[1158, 610], [1258, 590], [1408, 570], [1423, 700], [1418, 820], [1378, 900], [1298, 930], [1228, 900], [1188, 830], [1163, 740]],
    frontera: "postes con cuervos clavados, caminos que se vacían al caer la tarde y aldeas con las contraventanas cerradas: aquí se entra por invitación",
  },
  {
    id: "hambrientos", regente: "Madre de los Hambrientos", regentePublico: false, nombre: "Dominio de los Hambrientos", region: "Las Ciénagas de Hollín", color: "#7c1d2e", sede: "las fosas de la Madre",
    puntos: [[818, 640], [918, 620], [1038, 630], [1123, 640], [1133, 740], [1118, 830], [1068, 900], [958, 925], [878, 900], [808, 820], [798, 720]],
    frontera: "la niebla se espesa, los árboles aparecen marcados con huesos y no se oye nada hasta que se oye todo",
  },
];

/** El dominio cuya sede se nombra («Vel Morhal», «el castillo de Vel Morhal», «la catedral de Aldenmar»); las sedes no son lugares guardados en el mapa. */
export function sedeDe(nombre: string): Territorio | undefined {
  const pelado = (x: string) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().replace(/^(el|la|las|los) /, "");
  const n = pelado(nombre);
  return TERRITORIOS.find((t) => n.includes(pelado(t.sede)));
}

/** ¿Está el punto dentro del polígono? (trazado de rayos) */
const dentro = (x: number, y: number, p: [number, number][]): boolean => {
  let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
};
/** Territorio de un regente en el que está un punto del mapa, si lo hay. */
export const territorioEn = (x: number, y: number): Territorio | undefined => TERRITORIOS.find((t) => dentro(x, y, t.puntos));
/** Fronteras que cruza un camino recto entre dos puntos (en el orden en que se cruzan). */
export function fronterasEnCamino(a: { x: number; y: number }, b: { x: number; y: number }): string[] {
  const pasos = 40, out: string[] = [];
  let actual = territorioEn(a.x, a.y)?.id;
  for (let i = 1; i <= pasos; i++) {
    const t = territorioEn(a.x + ((b.x - a.x) * i) / pasos, a.y + ((b.y - a.y) * i) / pasos)?.id;
    if (t !== actual) {
      if (actual) out.push(`sale de ${TERRITORIOS.find((x) => x.id === actual)!.nombre}`);
      if (t) out.push(`entra en ${TERRITORIOS.find((x) => x.id === t)!.nombre}`);
      actual = t;
    }
  }
  return out;
}

export const TIPOS_LUGAR = ["ciudad", "aldea", "posada", "fortaleza", "ruina", "mazmorra", "cueva", "templo", "bosque", "campamento", "camino", "puerto", "otro"] as const;
export type TipoLugar = (typeof TIPOS_LUGAR)[number];

export interface Lugar {
  id: string;
  nombre: string;
  region: string;
  tipo: TipoLugar;
  x: number;
  y: number;
  descripcion: string;
  /** Ciudad en la que está (un barrio, una casa, un muelle…, o la ciudad misma); sin ella, queda fuera de toda población. */
  ciudad?: string;
}

export interface EstadoMapa {
  lugares: Record<string, Lugar>;
  /** Lugar donde está el grupo (o desde donde partió si viaja). */
  posicion?: string;
  /** Viaje en curso: de dónde a dónde y cuánto llevan (0 a 1). */
  ruta?: { desde: string; hasta: string; progreso: number };
  /** Lugares por los que ha pasado el grupo, en orden. */
  rastro: string[];
  /** Versión de las coordenadas (ver VERSION_MAPA). */
  v?: number;
  /** Los sitios ya distinguen ciudad y afueras, agua y tierra (las partidas anteriores se recolocan una vez al cargar). */
  sitios?: 1;
}

export const mapaVacio = (): EstadoMapa => ({ lugares: {}, rastro: [], v: VERSION_MAPA, sitios: 1 });

/** Pasa los lugares de una partida guardada con el lienzo antiguo al de la ilustración. */
export function migrarMapa(m: EstadoMapa): EstadoMapa {
  if (m.v === VERSION_MAPA && m.sitios) return m;
  if (m.v === 3) {
    // De la ilustración de Velmora sola (821 × 953) a la ampliada con el Califato y Skandia: el mismo mapa, 618 px más a la derecha.
    for (const l of Object.values(m.lugares)) l.x = Math.min(ANCHO - MARGEN.der, l.x + DESPLAZO_V3);
  } else if (m.v !== VERSION_MAPA) {
    for (const l of Object.values(m.lugares)) {
      const nueva = REGIONES.find((r) => r.nombre === l.region);
      const v2 = m.v === 2;
      const vieja = v2 ? CENTROS_V2[l.region] : CENTROS_V1[l.region];
      if (nueva && vieja) {
        // Conserva su posición (y su rumbo) respecto al centro de su región, en la nueva escala.
        const k = v2 ? 0.65 : 0.72;
        l.x = Math.round(nueva.x + (l.x - vieja[0]) * k);
        l.y = Math.round(nueva.y + (l.y - vieja[1]) * k);
      } else {
        const w = v2 ? 1260 : 1000, h = v2 ? 832 : 700;
        l.x = Math.round((l.x * ANCHO) / w);
        l.y = Math.round((l.y * ALTO) / h);
      }
      l.x = Math.min(ANCHO - MARGEN.der, Math.max(MARGEN.izq, l.x));
      l.y = Math.min(ALTO - MARGEN.aba, Math.max(MARGEN.arr, l.y));
    }
  }
  m.v = VERSION_MAPA;
  if (!m.sitios) recolocar(m);
  m.sitios = 1;
  return m;
}

/** Los sitios guardados antes de distinguir ciudad y afueras: lo de dentro vuelve a la ciudad, lo de fuera sale de ella (con su mismo rumbo), nada de tierra queda en el agua y los puertos van a la orilla. */
function recolocar(m: EstadoMapa) {
  for (const l of Object.values(m.lugares)) {
    const fijo = fijoDe(l.nombre);
    if (fijo) { l.x = fijo.x; l.y = fijo.y; l.ciudad = ciudadDeFijo(fijo); continue; }
    const c = CIUDADES.find((x) => x.region === l.region);
    if (c) {
      const seguro = situacion(l), en = enCiudad(c, l);
      if (esLaCiudad(c, l.nombre) || seguro === "dentro" || (seguro === "no se sabe" && en)) {
        l.ciudad = c.nombre;
        if (!en) Object.assign(l, enElBorde(c, l, 0.8));
      } else if (en) Object.assign(l, enElBorde(c, l, 1, 30));
    }
    Object.assign(l, asentar(m, l, l.ciudad));
  }
}

const normal = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/** «Afueras de Aldenmar» o «Granja al norte de Aldenmar» no son Aldenmar, ni «Aldenmar» es la «Lonja de Aldenmar»: el nombre corto solo sitúa al largo. */
const soloLoSitua = (largo: string, corto: string) => new RegExp(`(^|\\s)(de|del|a|al|hacia|desde|junto|tras|ante|sobre|bajo|frente|en|por|entre)( a| de)?( el| la| los| las)?\\s+(el |la |los |las )?${corto.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/^(el|la|los|las) /, "")}`).test(largo);
const POBLACION = new Set<string>(["ciudad", "aldea", "puerto"]);

export function buscarLugar(m: EstadoMapa, nombre: string): Lugar | undefined {
  const n = normal(nombre);
  const todos = Object.values(m.lugares);
  const poblacion = (l: Lugar) => POBLACION.has(l.tipo) || CIUDADES.some((c) => esLaCiudad(c, l.nombre)) || REGIONES.some((r) => normal(r.nombre) === normal(l.nombre));
  const esCiudad = CIUDADES.some((c) => esLaCiudad(c, nombre)) || REGIONES.some((r) => normal(r.nombre) === n);
  return todos.find((l) => normal(l.nombre) === n) ?? todos.find((l) => {
    const k = normal(l.nombre);
    if (k.includes(n)) return !(esCiudad && soloLoSitua(k, n));
    return n.includes(k) && !(soloLoSitua(n, k) && (poblacion(l) || AFUERAS.test(n)));
  });
}

export function buscarRegion(nombre: string): Region | undefined {
  const n = normal(nombre);
  return REGIONES.find((r) => normal(r.nombre) === n) ?? REGIONES.find((r) => r.alias?.some((a) => n.includes(a))) ?? REGIONES.find((r) => normal(r.nombre).includes(n) || n.includes(normal(r.nombre).replace(/^(las?|el) /, "")));
}

/** Un lugar con nombre y sitio fijos en la ilustración (datos de código, no se guardan hasta que el DM los menciona con `ubicacion`). Todos son PROPUESTAS a confirmar: nombres sobrios y coordenadas leídas de la ilustración. */
export interface LugarFijo {
  nombre: string;
  region: string;
  tipo: TipoLugar;
  x: number;
  y: number;
  /** Solo lore público. */
  descripcion: string;
}
/** Las ciudades que se ven en la ilustración, con lo que ocupa su dibujo (una elipse): lo de dentro queda en ella y lo de fuera, más allá de sus casas. */
interface Ciudad { nombre: string; region: string; x: number; y: number; rx: number; ry: number; alias: string[] }
const CIUDADES: Ciudad[] = [
  { nombre: "Aldenmar", region: "Aldenmar", x: 1155, y: 425, rx: 142, ry: 106, alias: ["aldenmar", "ciudad de aldenmar", "ciudad-faro", "la ciudad-faro"] },
  { nombre: "Ciudad amurallada del Califato", region: "Califato zhalsemenida", x: 511, y: 860, rx: 78, ry: 66, alias: ["ciudad amurallada del califato", "la ciudad amurallada", "ciudad amurallada"] },
  { nombre: "Puerto de Skandia", region: "Islas del norte (Skandia)", x: 592, y: 216, rx: 32, ry: 32, alias: ["puerto de skandia"] },
  { nombre: "Karak-Dûm", region: "Karak-Dûm", x: 1205, y: 98, rx: 62, ry: 44, alias: ["karak-dum", "ciudad de karak-dum"] },
];
const esLaCiudad = (c: Ciudad, nombre: string) => c.alias.includes(normal(nombre));
const enCiudad = (c: Ciudad, p: { x: number; y: number }) => ((p.x - c.x) / c.rx) ** 2 + ((p.y - c.y) / c.ry) ** 2 <= 1;
const ciudadDeFijo = (f: { x: number; y: number; region: string }) => CIUDADES.find((c) => c.region === f.region && enCiudad(c, f))?.nombre;
/** Punto de la elipse de la ciudad (× `k`, más `px`) en el rumbo de `p` desde su centro. */
function enElBorde(c: Ciudad, p: { x: number; y: number }, k = 1, px = 0) {
  const dx = p.x - c.x || 0.01, dy = p.y - c.y, d = Math.hypot(dx, dy), r = 1 / Math.hypot(dx / d / c.rx, dy / d / c.ry);
  return limitar(c.x + (dx / d) * (r * k + px), c.y + (dy / d) * (r * k + px));
}

const AFUERAS = /\b(afueras|extramuros|fuera de|a las puertas de|al (norte|sur|este|oeste|noreste|noroeste|sureste|suroeste) de|(camino|calzada|sendero|carretera|ruta|senda) (a|al|de|del|hacia)|cruce de caminos|encrucijada|a \d+ (km|leguas|millas|horas))\b/;
/** Sitios que solo hay en una población. */
const URBANO = /\b(calle|calleja|callejuela|callejon|barrio|plaza|plazuela|lonja|mercado|muelle|muelles|darsena|salazon|cuartel|mansion|palacio|catedral|taberna|botica|taller|herreria|tienda|alcantarilla|alcantarillas|cloaca|cloacas|carcel|tribunal|universidad|biblioteca|gremio|burdel|teatro|azotea|tejado|tejados|patio|sede)\b/;
/** Sitios de campo. */
const CAMPO = /\b(bosque|cueva|gruta|granja|molino|ermita|aldea|campamento|mina|cantera|colina|monte|valle|paso|vado|pantano|cienaga|playa|cala|acantilado|cabo|arrecife|isla|islote|pecio|mar|bahia|estrecho)\b/;
const PORTUARIO = /\b(muelle|muelles|puerto|embarcadero|darsena|lonja|salazon|astillero|atarazanas|atracadero|varadero|playa|cala)\b/;
const MARINO = /\b(mar|alta mar|isla|islote|arrecife|pecio|bahia|estrecho|canal|naufragio|barco|nave|galera|carraca)\b/;
const TIPOS_FUERA = new Set<string>(["aldea", "bosque", "cueva", "ruina", "mazmorra", "campamento"]);
/** En el mar, aunque nombre la ciudad que deja atrás: «Aguas abiertas frente a Aldenmar» no está dentro de Aldenmar (pasó en partida real, y el puerto siguiente se quedó también dentro). */
const ALTA_MAR = /\b(aguas abiertas|mar abierto|alta mar|mar adentro|en el mar|altura del mar|fondead[oa]s? (frente|fuera|lejos))\b/;
const PUERTO_AJENO = /\bpuerto (desconocido|sin nombre|extranjero|lejano)\b/;
const deFuera = (n: string) => ALTA_MAR.test(n) || PUERTO_AJENO.test(n);
/** Lo que dice el nombre y el tipo de un sitio: dentro de una ciudad, fuera de ella o no se sabe. */
function situacion(l: { nombre: string; tipo?: string }): "dentro" | "fuera" | "no se sabe" {
  const n = normal(l.nombre), urbano = URBANO.exec(n), fuera = AFUERAS.exec(n);
  if (deFuera(n)) return "fuera";
  // «Camino al cuartel» es de la ciudad; «Afueras de Aldenmar, junto al mercado de ganado» no: manda la palabra de fuera, salvo un camino que lleva a un sitio urbano.
  if (fuera && !(urbano && /^(camino|sendero|ruta|senda)/.test(fuera[0]))) return "fuera";
  if (urbano) return "dentro";
  if (CAMPO.test(n) || TIPOS_FUERA.has(l.tipo ?? "") || l.tipo === "camino") return "fuera";
  return "no se sabe";
}
/** Lleva un punto a suelo firme de su misma masa de tierra (los puertos y muelles, a la orilla), sin sacarlo de su ciudad ni meterlo en ella. Lo que está en el mar se queda en el mar. */
function asentar(m: EstadoMapa, l: { id?: string; nombre: string; tipo?: string; region: string; x: number; y: number }, ciudad?: string): { x: number; y: number } {
  const n = normal(l.nombre), costero = l.tipo === "puerto" || PORTUARIO.test(n), c = CIUDADES.find((x) => x.region === l.region);
  if (ALTA_MAR.test(n)) return alMar(l, (q) => !CIUDADES.some((x) => enCiudad(x, q)));
  if (!costero && MARINO.test(n)) return { x: l.x, y: l.y };
  const tierra = tierraDeRegion(l.region), urbano = c && ciudad === c.nombre;
  const vale = (q: { x: number; y: number }) => tierraDePunto(q.x, q.y) === tierra && (!c || !ciudad === !enCiudad(c, q) || (!!ciudad && !urbano));
  const libre = (q: { x: number; y: number }) => vale(q) && !Object.values(m.lugares).some((o) => o.id !== l.id && Math.hypot(o.x - q.x, o.y - q.y) < 14);
  if (!costero) return aTierra(l, libre);
  const p = aOrilla(l, libre);
  return esAgua(p.x, p.y) || !vale(p) ? aTierra(l, vale) : p;
}
/** Masa de tierra de un punto de la ilustración (Skandia arriba a la izquierda, el Califato abajo a la izquierda). */
const tierraDePunto = (x: number, y: number): Tierra => (x < 700 && y < 330 ? "Skandia" : x < 804 && y > 480 && !(x > 776 && y > 700) ? "Califato" : "Velmora");

/** Kilómetros entre dos sitios. El dibujo de una ciudad es mucho mayor que la ciudad: dentro de ella se cruza en un par de horas, y al salir se cuenta desde sus últimas casas. */
export function kmEntre(a: { x: number; y: number; ciudad?: string }, b: { x: number; y: number; ciudad?: string }): number {
  if (a.ciudad && a.ciudad === b.ciudad) return Math.round(Math.hypot(a.x - b.x, a.y - b.y) * KM_DENTRO * 10) / 10;
  const [p, q] = tramoFuera(a, b);
  return Math.round(Math.hypot(p.x - q.x, p.y - q.y) * KM_POR_PIXEL) + (a.ciudad || b.ciudad ? 1 : 0);
}
/** Dentro de una ciudad, 1 píxel del dibujo ≈ 15 m (Aldenmar mide unos 4 km de punta a punta). */
const KM_DENTRO = 0.015;
type Extremo = { x: number; y: number; ciudad?: string };
/** El tramo de un camino que queda fuera de las ciudades de sus extremos. */
function tramoFuera(a: Extremo, b: Extremo): [{ x: number; y: number }, { x: number; y: number }] {
  const recorta = (p: Extremo, hacia: Extremo) => {
    const c = p.ciudad && p.ciudad !== hacia.ciudad ? CIUDADES.find((x) => x.nombre === p.ciudad) : undefined;
    if (!c) return { x: p.x, y: p.y };
    let t = 0;
    while (t < 1 && enCiudad(c, { x: p.x + (hacia.x - p.x) * t, y: p.y + (hacia.y - p.y) * t })) t += 0.01;
    return { x: Math.round(p.x + (hacia.x - p.x) * t), y: Math.round(p.y + (hacia.y - p.y) * t) };
  };
  return [recorta(a, b), recorta(b, a)];
}

/** Por dónde va el viaje en curso, en puntos del mapa: por el agua si es una travesía; por tierra, desde la salida de la ciudad. */
export function trazoRuta(m: EstadoMapa): { x: number; y: number }[] {
  const a = m.ruta && m.lugares[m.ruta.desde], b = m.ruta && m.lugares[m.ruta.hasta];
  if (!a || !b) return [];
  const mar = (travesia(a, b) || travesiaCostera(a, b) || (a.tipo === "puerto" && b.tipo === "puerto" && a.ciudad !== b.ciudad)) && porAgua(a, b);
  return mar || tramoFuera(a, b);
}
/** Dónde está el grupo en el mapa: en su lugar o, de viaje, en el punto del camino (nada más salir de una ciudad, ya fuera de ella). */
export function puntoDelGrupo(m: EstadoMapa): { x: number; y: number } | null {
  const pos = m.posicion ? m.lugares[m.posicion] : undefined, k = m.ruta?.progreso ?? 0, hasta = m.ruta && m.lugares[m.ruta.hasta], pts = trazoRuta(m);
  if (!pts.length || k <= 0) return pos ? { x: pos.x, y: pos.y } : null;
  if (k >= 1 && hasta) return { x: hasta.x, y: hasta.y };
  const largos = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  let queda = largos.reduce((s, x) => s + x, 0) * k;
  for (let i = 0; i < largos.length; i++) {
    if (queda <= largos[i] && largos[i] > 0) return { x: Math.round(pts[i].x + ((pts[i + 1].x - pts[i].x) * queda) / largos[i]), y: Math.round(pts[i].y + ((pts[i + 1].y - pts[i].y) * queda) / largos[i]) };
    queda -= largos[i];
  }
  return pts[pts.length - 1];
}

/** Rutas de las Agujas de Vahl (propuesta a confirmar): no hay puerto ni desembarco seguro en ellas. Desde el mar se desembarca en la desembocadura del río, se remonta hasta la entrada de Karak-Dûm y desde allí se entra a pie. */
export const REGION_AGUJAS = "Las Agujas de Vahl";
export const DESEMBOCADURA = "Desembocadura del río de Karak";
export const ENTRADA_KARAK = "Entrada de Karak-Dûm";
export const LUGARES_FIJOS: LugarFijo[] = [
  // Puertos de Velmora desde donde se zarpa (propuesta)
  { nombre: "Puerto de Aldenmar", region: "Aldenmar", tipo: "puerto", x: 1036, y: 424, descripcion: "Muelles en la entrada oeste de la Ciudad-Faro, sobre el brazo de mar que cruza Aldenmar de lado a lado; de aquí zarpan las naves hacia el Califato y Skandia." },
  { nombre: "Embarcadero de Hollín", region: "Las Ciénagas de Hollín", tipo: "puerto", x: 798, y: 738, descripcion: "Pilotes y barcazas en la costa oeste de las Ciénagas: contrabandistas y la travesía más corta hacia el Califato." },
  // Ruta fluvial a las Agujas de Vahl (propuesta): no hay puerto ni desembarco en las Agujas; se entra por el río que une el mar con la entrada de Karak-Dûm
  { nombre: DESEMBOCADURA, region: "Karak-Dûm", tipo: "otro", x: 987, y: 263, descripcion: "Donde el río que baja de Karak-Dûm se une al mar, al pie de la cordillera: el único sitio donde se desembarca para entrar en las Agujas de Vahl (no hay puerto; de aquí se remonta el río)." },
  { nombre: ENTRADA_KARAK, region: "Karak-Dûm", tipo: "fortaleza", x: 1177, y: 120, descripcion: "La puerta de Karak-Dûm, donde acaba el río navegable; de aquí parten los senderos de la cordillera hacia las Agujas de Vahl." },
  // Califato zhalsemenida (propuesta)
  { nombre: "Ciudad amurallada del Califato", region: "Califato zhalsemenida", tipo: "ciudad", x: 508, y: 870, descripcion: "La capital del Califato: murallas y torres de piedra clara entre las dunas, junto al oasis." },
  { nombre: "Dunas de huesos", region: "Califato zhalsemenida", tipo: "otro", x: 600, y: 752, descripcion: "El mar de dunas del interior, sembrado de huesos de caravanas y de bestias que el viento destapa y vuelve a enterrar." },
  { nombre: "El oasis del Califato", region: "Califato zhalsemenida", tipo: "otro", x: 548, y: 950, descripcion: "Agua dulce y palmerales a los pies de la capital: de él vive la ciudad." },
  { nombre: "Las Salinas del Califato", region: "Califato zhalsemenida", tipo: "otro", x: 690, y: 590, descripcion: "Las salinas de la costa norte, de donde sale la sal que el Califato vende en todo el mundo." },
  { nombre: "Puerto de las Salinas", region: "Califato zhalsemenida", tipo: "puerto", x: 792, y: 640, descripcion: "El puerto de la costa este: caravanas de sal, aduanas del Califato y naves que parten hacia Velmora." },
  { nombre: "Mercado negro del Califato", region: "Califato zhalsemenida", tipo: "otro", x: 655, y: 835, descripcion: "Un caravasar sin licencia entre las dunas y la costa: contrabando de sal, papeles y sellos falsos, mercancía robada y un mercado de esclavos que todos fingen no ver. Lo tolera quien cobra por ello." },
  // Islas del norte (Skandia) (propuesta)
  { nombre: "Puerto de Skandia", region: "Islas del norte (Skandia)", tipo: "puerto", x: 583, y: 225, descripcion: "El mayor poblado de las islas: casas de tejado rojo al abrigo de un fiordo, con embarcadero para las naves de Velmora." },
  { nombre: "Fortaleza de la isla oeste", region: "Islas del norte (Skandia)", tipo: "fortaleza", x: 397, y: 141, descripcion: "Una fortaleza de piedra oscura sobre un islote, contra el hielo y lo que baja del cielo." },
  { nombre: "Fortaleza del estrecho", region: "Islas del norte (Skandia)", tipo: "fortaleza", x: 466, y: 201, descripcion: "Una fortaleza que vigila el paso entre las islas." },
  { nombre: "Cumbre de la isla mayor", region: "Islas del norte (Skandia)", tipo: "otro", x: 525, y: 108, descripcion: "La montaña nevada del centro de la isla mayor." },
];
const fijoDe = (nombre: string): LugarFijo | undefined => LUGARES_FIJOS.find((f) => normal(f.nombre) === normal(nombre));

/** Escala del mapa: 1 píxel de la ilustración ≈ 1 km (PROPUESTA a confirmar; solo calcula las travesías por mar). */
export const KM_POR_PIXEL = 1;
/** Velocidad de una carraca con viento normal (km/h): la de `TIPOS_NAVE` en naves.ts; una prueba vigila que coincidan. */
export const VEL_CARRACA_KMH = 11;
/** Travesía en línea recta entre dos puntos del mapa de masas de tierra distintas (null si es la misma masa). */
export function travesia(a: { x: number; y: number; region: string }, b: { x: number; y: number; region: string }): { km: number; horas: number; desde: Tierra; hasta: Tierra } | null {
  const desde = tierraDeRegion(a.region), hasta = tierraDeRegion(b.region);
  if (desde === hasta) return null;
  const km = Math.round((Math.hypot(a.x - b.x, a.y - b.y) * KM_POR_PIXEL) / 10) * 10;
  return { km, horas: Math.round(km / VEL_CARRACA_KMH), desde, hasta };
}

/** Curso del río que une el mar con la entrada de Karak-Dûm (píxeles de la ilustración, de la desembocadura a la entrada; propuesta a confirmar). */
const CURSO_RIO: [number, number][] = [[987, 263], [997, 230], [1037, 240], [1070, 210], [1097, 217], [1150, 210], [1163, 193], [1140, 180], [1140, 155], [1177, 120]];
/** Remonte del río a remo o sirga (km/h): más lento que el mar. A pie por la orilla va a la marcha normal de `viajar` (4,8 km/h). */
export const VEL_REMONTE_KMH = 4;
const VEL_PIE_KMH = 4.8;
const redondear10 = (px: number) => Math.round((px * KM_POR_PIXEL) / 10) * 10;
/** Longitud del tramo fluvial entre la desembocadura y la entrada de Karak-Dûm (km, según el curso del río). */
export const KM_RIO = redondear10(CURSO_RIO.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - CURSO_RIO[i][0], p[1] - CURSO_RIO[i][1]), 0));
/** Los lugares de Karak-Dûm y las Agujas de Vahl solo se alcanzan por el río (no hay puerto ni desembarco seguro en las Agujas). */
const soloPorRio = (l: { nombre: string; region: string }) => (l.region === REGION_AGUJAS || l.region === "Karak-Dûm") && l.nombre !== DESEMBOCADURA;

/** Navegación costera dentro de Velmora entre un puerto y la desembocadura del río de Karak (en línea recta; null si no es ese caso). */
export function travesiaCostera(a: { x: number; y: number; nombre: string; tipo?: string }, b: { x: number; y: number; nombre: string; tipo?: string }): { km: number; horas: number } | null {
  const par = (a.nombre === DESEMBOCADURA && b.tipo === "puerto") || (b.nombre === DESEMBOCADURA && a.tipo === "puerto");
  if (!par) return null;
  const km = redondear10(Math.hypot(a.x - b.x, a.y - b.y));
  return { km, horas: Math.round(km / VEL_CARRACA_KMH) };
}

/** Las líneas de un tramo por río o a pie (🛶 / ⛰️) y el itinerario completo de una ruta que pasa por el río. */
const lineaRemonte = () => `🛶 Remonte del río de Karak: ${KM_RIO} km desde la ${DESEMBOCADURA} hasta la ${ENTRADA_KARAK} (≈ ${Math.round(KM_RIO / VEL_REMONTE_KMH)} h a remo o sirga, ${VEL_REMONTE_KMH} km/h; con un bote o una barca, o a pie por la orilla a 4,8 km/h). Una carraca o una galera no pasan por el río.`;
const lineaDescenso = () => `🛶 Descenso del río de Karak: ${KM_RIO} km desde la ${ENTRADA_KARAK} hasta la ${DESEMBOCADURA}, a favor de la corriente (más rápido que el remonte; el DM fija las horas).`;
const lineaPie = (a: { nombre: string; x: number; y: number }, b: { nombre: string; x: number; y: number }) => {
  const km = redondear10(Math.hypot(a.x - b.x, a.y - b.y)), h = Math.round(km / VEL_PIE_KMH);
  return `⛰️ A pie por la cordillera de ${a.nombre} a ${b.nombre}: unos ${km} km en línea recta (≈ ${h} h a 4,8 km/h; la montaña es terreno difícil: el doble, ≈ ${h * 2} h).`;
};

/** Puntos cardinales: el norte es arriba (y menor). */
export const DIRECCIONES = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"] as const;
export type Direccion = (typeof DIRECCIONES)[number];
export const VECTOR: Record<Direccion, [number, number]> = {
  N: [0, -1], NE: [Math.SQRT1_2, -Math.SQRT1_2], E: [1, 0], SE: [Math.SQRT1_2, Math.SQRT1_2],
  S: [0, 1], SO: [-Math.SQRT1_2, Math.SQRT1_2], O: [-1, 0], NO: [-Math.SQRT1_2, -Math.SQRT1_2],
};
export const NOMBRE_DIRECCION: Record<Direccion, string> = { N: "norte", NE: "noreste", E: "este", SE: "sureste", S: "sur", SO: "suroeste", O: "oeste", NO: "noroeste" };
/** Distancias en píxeles del mapa. */
export const DISTANCIAS = { pegado: 30, cerca: 60, lejos: 120, muy_lejos: 220 } as const;
export type Distancia = keyof typeof DISTANCIAS;

/** Rumbo y distancia aproximada de a hacia b, en palabras («al norte, cerca»). */
export function rumboEntre(a: { x: number; y: number; ciudad?: string }, b: { x: number; y: number; ciudad?: string }): { dir: Direccion; texto: string } {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const ang = (Math.atan2(dx, -dy) * 180) / Math.PI; // 0 = norte, 90 = este
  const dir = DIRECCIONES[Math.round(((ang + 360) % 360) / 45) % 8];
  const dentro = !!a.ciudad && a.ciudad === b.ciudad;
  const dist = d <= 12 ? "en el mismo sitio" : dentro ? `en la misma ciudad (≈ ${kmEntre(a, b)} km)` : d <= 45 ? "pegado" : d <= 90 ? "cerca" : d <= 170 ? "lejos" : "muy lejos";
  return { dir, texto: d <= 12 ? dist : `al ${NOMBRE_DIRECCION[dir]}, ${dist}` };
}

const limitar = (x: number, y: number) => ({
  x: Math.round(Math.min(ANCHO - MARGEN.der, Math.max(MARGEN.izq, x))),
  y: Math.round(Math.min(ALTO - MARGEN.aba, Math.max(MARGEN.arr, y))),
});

/** Punto a esa distancia y rumbo de otro (el norte es arriba). */
export function desde(o: { x: number; y: number }, dir: Direccion, dist: Distancia | number): { x: number; y: number } {
  const px = typeof dist === "number" ? dist : DISTANCIAS[dist];
  const [vx, vy] = VECTOR[dir];
  return limitar(o.x + vx * px, o.y + vy * px);
}

/** Busca un hueco libre cerca de un punto para no pisar otros lugares. */
function huecoCerca(m: EstadoMapa, x: number, y: number, radioMin: number, radioMax: number, ignorar?: string) {
  let mejor = { x, y, dist: -1 };
  const otros = Object.values(m.lugares).filter((l) => l.id !== ignorar);
  const k = ANCHO / 1000 / 0.82; // los radios están pensados para el lienzo antiguo
  for (let i = 0; i < 12; i++) {
    const ang = (tirar("1d360").total * Math.PI) / 180;
    const r = (radioMin + Math.random() * (radioMax - radioMin)) * k;
    const px = Math.round(Math.min(ANCHO - MARGEN.der, Math.max(MARGEN.izq, x + Math.cos(ang) * r)));
    const py = Math.round(Math.min(ALTO - MARGEN.aba, Math.max(MARGEN.arr, y + Math.sin(ang) * r)));
    const dist = otros.length ? Math.min(...otros.map((o) => Math.hypot(o.x - px, o.y - py))) : 999;
    if (dist > mejor.dist) mejor = { x: px, y: py, dist };
    if (dist > 70 * k) break;
  }
  return { x: mejor.x, y: mejor.y };
}

export interface DatosLugar {
  nombre: string;
  region?: string;
  cerca_de?: string;
  /** Hacia dónde queda respecto a cerca_de (o al centro de su región): el norte es arriba del mapa. */
  direccion?: Direccion;
  distancia?: Distancia;
  tipo?: TipoLugar;
  descripcion?: string;
  /** ¿Dentro de la ciudad (barrio, casa, muelle) o fuera de ella? Si no se dice, lo deduce el programa. */
  dentro?: boolean;
}

/** Devuelve el lugar con ese nombre, creándolo en el mapa si es nuevo. */
/** Si hay otro lugar casi encima, se desplaza un poco en perpendicular para que no se tapen. */
function sinSolapar(m: EstadoMapa, p: { x: number; y: number }, dir: Direccion, ignorar?: string, hueco = 26) {
  let { x, y } = p;
  const otros = Object.values(m.lugares).filter((l) => l.id !== ignorar);
  const [vx, vy] = VECTOR[dir];
  for (let i = 1; i <= 4 && otros.some((o) => Math.hypot(o.x - x, o.y - y) < hueco); i++) {
    const lado = i % 2 ? 1 : -1;
    ({ x, y } = limitar(p.x + -vy * (hueco + 4) * lado * Math.ceil(i / 2), p.y + vx * (hueco + 4) * lado * Math.ceil(i / 2)));
  }
  return { x, y };
}

/** «Barca sin farol en el canal, saliendo de la bajada de…»: el nombre es lo de antes de la coma; el resto, descripción. */
const NOMBRE_LARGO = 60;
function acortarNombre(nombre: string): string {
  if (/^dentro del?\s/i.test(nombre)) { const s = nombre.replace(/^dentro del?\s+(?:(?:el|la|los|las|un|una)\s+)?/i, ""); if (s.length >= 4) nombre = s.charAt(0).toUpperCase() + s.slice(1); }
  if (nombre.length <= NOMBRE_LARGO) return nombre;
  // «En su tonel, dentro del bote atracado junto al muelle…»: el tonel es donde va metido alguien, no el sitio; vale el trozo siguiente.
  const trozos = nombre.split(/\s*[,;(]\s*/).map((x) => x.replace(/\)$/, "").trim()), sitio = trozos.find((x) => x.length >= 8 && !METIDO_EN.test(x));
  if (!sitio) return nombre;
  const limpio = sitio.replace(/^(?:en|dentro de|a bordo de)(?:l| el| la| los| las| un| una)?\s+/i, "");
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}
const METIDO_EN = /^(?:en|dentro de|metid[oa]s? en|escondid[oa]s? en)\s*(?:l|su|sus|el|los|la|las|un|una|unos|unas)?\s+(?:tonel|barril|saco|caja|caj[oó]n|cofre|ba[uú]l|manta|cama|catre)(?:e?s)?\b/i;

export function asegurarLugar(m: EstadoMapa, d: DatosLugar): { lugar: Lugar; nuevo: boolean; movido?: string } {
  // Un lugar fijo se busca solo por su nombre exacto: «Entrada de Karak-Dûm» no es «Karak-Dûm» ni «Puerto de Aldenmar» es «Aldenmar».
  const existente = fijoDe(d.nombre) ? Object.values(m.lugares).find((l) => normal(l.nombre) === normal(d.nombre)) : buscarLugar(m, d.nombre);
  if (existente) {
    if (d.descripcion) existente.descripcion = d.descripcion;
    if (d.tipo && !(d.tipo === "camino" && existente.tipo !== "camino")) existente.tipo = d.tipo; // salir de un sitio no lo convierte en camino
    if (fijoDe(d.nombre)) return { lugar: existente, nuevo: false }; // su sitio es el de la ilustración
    // Con rumbo indicado (o si se dice que está dentro o fuera de la ciudad y no lo estaba), se recoloca: así se corrige un lugar mal puesto. El norte es arriba.
    const ref = d.cerca_de ? buscarLugar(m, d.cerca_de) : undefined;
    const cambia = d.dentro !== undefined && d.dentro !== !!existente.ciudad;
    if ((d.direccion || cambia) && ref?.id !== existente.id) {
      const region = (d.region && buscarRegion(d.region)) || buscarRegion(existente.region) || REGIONES[3];
      const dentro = d.dentro ?? (situacion(existente) === "no se sabe" && existente.ciudad && !/lejos/.test(d.distancia ?? "") ? true : undefined);
      const { x, y, ciudad } = colocar(m, { ...d, dentro, nombre: existente.nombre, tipo: existente.tipo }, region, ref, existente);
      Object.assign(existente, { x, y, ciudad });
      const donde = d.direccion ? `al ${NOMBRE_DIRECCION[d.direccion]} de ${ref?.nombre ?? region.nombre} (${d.distancia ?? "cerca"})` : "";
      return { lugar: existente, nuevo: false, movido: `${existente.nombre} queda ${[donde, ciudad ? `dentro de ${ciudad}` : cambia ? "fuera de la ciudad" : ""].filter(Boolean).join(", ")}.` };
    }
    return { lugar: existente, nuevo: false };
  }
  const corto = acortarNombre(d.nombre);
  if (corto !== d.nombre && Object.values(m.lugares).some((l) => normal(l.nombre) === normal(corto))) return asegurarLugar(m, { ...d, nombre: corto });
  // Un lugar fijo de la ilustración (puertos, Dunas de huesos, la ciudad del Califato…) va siempre en su sitio.
  const fijo = fijoDe(d.nombre);
  if (fijo) {
    const id = `L${Object.keys(m.lugares).length + 1}`;
    const lugar: Lugar = { id, nombre: fijo.nombre, region: fijo.region, tipo: d.tipo ?? fijo.tipo, x: fijo.x, y: fijo.y, descripcion: d.descripcion ?? fijo.descripcion, ciudad: ciudadDeFijo(fijo) };
    m.lugares[id] = lugar;
    return { lugar, nuevo: true };
  }
  // «Taberna de Vado Gris»: si no se dice cerca de qué, la población que nombra.
  const n = normal(d.nombre);
  let ancla = d.cerca_de ? buscarLugar(m, d.cerca_de) : Object.values(m.lugares).find((l) => POBLACION.has(l.tipo) && soloLoSitua(n, normal(l.nombre)));
  const region = (d.region && buscarRegion(d.region)) || (ancla && buscarRegion(ancla.region)) || buscarRegion(d.nombre) || REGIONES[3];
  // Si la región indicada no es la del lugar de referencia, manda la región.
  if (ancla && ancla.region !== region.nombre) ancla = undefined;
  const id = `L${Object.keys(m.lugares).length + 1}`;
  const { x, y, ciudad } = colocar(m, d, region, ancla);
  const lugar: Lugar = { id, nombre: corto, region: region.nombre, tipo: d.tipo ?? "otro", x, y, descripcion: d.descripcion ?? (corto !== d.nombre ? d.nombre : ""), ...(ciudad ? { ciudad } : {}) };
  m.lugares[id] = lugar;
  return { lugar, nuevo: true };
}

/** El sitio de un lugar en el mapa: dentro de su ciudad (apretado en su dibujo) o fuera de ella (más allá de las casas), en tierra firme; los puertos y muelles, en la orilla. */
function colocar(m: EstadoMapa, d: DatosLugar, region: Region, ancla?: Lugar, propio?: Lugar): { x: number; y: number; ciudad?: string } {
  const c = CIUDADES.find((k) => k.region === region.nombre), n = normal(d.nombre);
  const fin = (p: { x: number; y: number }, ciudad?: string) => ({ ...asentar(m, { id: propio?.id, nombre: d.nombre, tipo: d.tipo, region: region.nombre, ...p }, ciudad), ciudad });
  // Un lugar con el nombre de la región va en su centro; el resto, alrededor.
  const nr = normal(region.nombre).replace(/^(las?|el) /, "");
  const esLaRegion = (normal(region.nombre).includes(n) || (n.includes(nr) && !(c && soloLoSitua(n, nr)))) && !AFUERAS.test(n);
  const ocupado = (x: number, y: number) => Object.values(m.lugares).some((l) => l !== propio && l.x === x && l.y === y);
  if (esLaRegion && !ocupado(region.x, region.y)) return { x: region.x, y: region.y, ciudad: c && esLaCiudad(c, d.nombre) ? c.nombre : undefined };
  const que = situacion(d), lejos = d.distancia === "lejos" || d.distancia === "muy_lejos";
  const grupo = m.posicion ? m.lugares[m.posicion] : undefined;
  const deLaCiudad = !!c && (region.nombre === c.nombre || ancla?.ciudad === c.nombre || c.alias.some((a) => n.includes(a)));
  // Lo que se dice expreso manda; después, el nombre; y si nada lo aclara, sigue donde está el grupo (o el sitio de referencia), salvo que quede lejos.
  // «Patio tras el almacén de Puerto Sarna»: con el grupo ya lejos de la ciudad, un sitio urbano que no la nombra es de otra población (pasó en partida real).
  const lejosDeAqui = !!c && !!grupo && !grupo.ciudad && !ancla?.ciudad && !(d.region && !ancla && d.dentro) && !c.alias.some((a) => n.includes(a)) && Math.hypot((grupo.x - c.x) / (c.rx + 15), (grupo.y - c.y) / (c.ry + 15)) > 1;
  const dentro = deFuera(n) || (lejosDeAqui && que === "dentro") ? false : d.dentro ?? (que === "dentro" ? deLaCiudad || !!ancla?.ciudad : que === "fuera" || lejos ? false : ancla ? !!ancla.ciudad : deLaCiudad && (d.direccion || d.distancia ? grupo?.ciudad === c!.nombre || d.distancia === "pegado" : grupo?.ciudad === c!.nombre || !grupo));
  if (dentro && c && (!ancla?.ciudad || ancla.ciudad === c.nombre)) {
    const base = ancla?.ciudad === c.nombre && !esLaCiudad(c, ancla.nombre) ? ancla : undefined;
    const k = { pegado: 0.25, cerca: 0.5, lejos: 0.7, muy_lejos: 0.85 }[d.distancia ?? "cerca"];
    let p: { x: number; y: number };
    if (d.direccion) {
      const [vx, vy] = VECTOR[d.direccion], o = base ?? c, f = base ? 0.6 : 1;
      p = sinSolapar(m, { x: Math.round(o.x + vx * c.rx * k * f), y: Math.round(o.y + vy * c.ry * k * f) }, d.direccion, propio?.id, 20);
    } else p = base ? huecoCerca(m, base.x, base.y, 12, 24, propio?.id) : huecoCerca(m, c.x, c.y, 15, Math.min(c.rx, c.ry) * 0.5, propio?.id);
    if (!enCiudad(c, p)) p = enElBorde(c, p, 0.85);
    return fin(p, c.nombre);
  }
  if (dentro && ancla) return fin(d.direccion ? desde(ancla, d.direccion, 18) : huecoCerca(m, ancla.x, ancla.y, 8, 14, propio?.id), ancla.ciudad ?? ancla.nombre);
  // Un sitio urbano de una población sin dibujo propio (una aldea, un puerto inventado): a su lado, dentro de ella.
  if (que === "dentro" && ancla && POBLACION.has(ancla.tipo)) { ancla.ciudad ??= ancla.nombre; return fin(d.direccion ? desde(ancla, d.direccion, 18) : huecoCerca(m, ancla.x, ancla.y, 8, 14, propio?.id), ancla.ciudad); }
  // Fuera: desde una ciudad se mide a partir de sus últimas casas.
  const o = ancla ?? region, saliendo = !!c && enCiudad(c, o);
  let p: { x: number; y: number };
  if (d.direccion) {
    const [vx, vy] = VECTOR[d.direccion], px = DISTANCIAS[d.distancia ?? "cerca"];
    p = sinSolapar(m, saliendo ? enElBorde(c, { x: c.x + vx, y: c.y + vy }, 1, px * 0.75) : desde(o, d.direccion, px), d.direccion, propio?.id);
  } else p = ancla ? huecoCerca(m, ancla.x, ancla.y, 45, 80, propio?.id) : huecoCerca(m, region.x, region.y, 40, 110, propio?.id);
  if (c && enCiudad(c, p)) {
    // Desde un sitio de fuera, «al sur» puede caer sobre la ciudad: antes de ella si cabe; si no, al otro lado, pero siempre en ese rumbo.
    const px = DISTANCIAS[d.distancia ?? "cerca"], q = d.direccion && !saliendo ? [0.8, 0.6, 1.5, 2, 3, 4, 5, 6].map((k) => desde(o, d.direccion!, px * k)).find((z) => !enCiudad(c, z)) : undefined;
    p = q ? sinSolapar(m, q, d.direccion!, propio?.id) : enElBorde(c, p, 1, 30);
  }
  return fin(p);
}

export interface DatosUbicacion extends DatosLugar {
  viajando_hacia?: string;
  destino_region?: string;
  destino_cerca_de?: string;
  destino_tipo?: TipoLugar;
  destino_direccion?: Direccion;
  destino_distancia?: Distancia;
  progreso?: number;
}

/** `aBordo`: ¿alguien va a bordo de una nave a flote? (solo para avisar al DM al cruzar el mar sin nave). */
const MISMO = (l: Lugar) => l.ciudad && normal(l.ciudad) === normal(l.region);
/** Región de un lugar y, si la región tiene ciudad, si queda dentro o fuera de ella. */
export const dondeQueda = (l: Lugar): string => (l.nombre === l.ciudad ? l.region : l.ciudad ? (MISMO(l) ? `dentro de ${l.ciudad}` : `${l.region}, dentro de ${l.ciudad}`) : CIUDADES.some((c) => c.nombre === l.region) ? `región de ${l.region}, fuera de la ciudad` : l.region);

export function moverGrupo(m: EstadoMapa, d: DatosUbicacion, aBordo?: boolean): string {
  const previo = m.posicion ? m.lugares[m.posicion] : undefined;
  const { lugar, nuevo, movido } = asegurarLugar(m, d);
  const partes: string[] = [];
  if (nuevo) partes.push(`Nuevo lugar en el mapa: ${lugar.nombre} (${dondeQueda(lugar)}${d.direccion ? `, al ${NOMBRE_DIRECCION[d.direccion]}` : ""}).`);
  if (movido) partes.push(`Corregido en el mapa: ${movido}`);
  const terr = territorioEn(lugar.x, lugar.y);
  if (terr) partes.push(`${terr.regentePublico ? `Territorio de ${terr.regente} (${terr.nombre})` : terr.nombre}: ${terr.frontera}.`); // los regentes secretos no se nombran a los jugadores
  if (nuevo && !d.direccion && (d.cerca_de || d.region)) partes.push("Aviso: no indicaste direccion (N, NE, E…): el sitio se ha puesto sin un rumbo concreto. Si queda «al norte/sur/…» de algo, vuelve a llamar con direccion para que el mapa sea fiel.");
  if (d.viajando_hacia) {
    const r = asegurarLugar(m, {
      nombre: d.viajando_hacia,
      region: d.destino_region,
      cerca_de: d.destino_cerca_de ?? (d.destino_region ? undefined : lugar.nombre),
      tipo: d.destino_tipo,
      direccion: d.destino_direccion,
      distancia: d.destino_distancia,
    });
    if (r.nuevo) partes.push(`Nuevo lugar en el mapa: ${r.lugar.nombre} (${r.lugar.region}).`);
    let destino = r.lugar;
    const aviso: string[] = [], tramos: string[] = [];
    const fijoEn = (nombre: string): Lugar => { const x = asegurarLugar(m, { nombre }); if (x.nuevo) partes.push(`Nuevo lugar en el mapa: ${x.lugar.nombre} (${x.lugar.region}).`); return x.lugar; };
    const mar0 = travesia(lugar, destino);
    if (lugar.region === REGION_AGUJAS && mar0) {
      // Desde las Agujas no se zarpa: se baja a pie a la entrada de Karak-Dûm, se desciende el río y se embarca en la desembocadura.
      const ent = fijoEn(ENTRADA_KARAK), des = fijoEn(DESEMBOCADURA);
      aviso.push(`Aviso: no hay puerto en las Agujas de Vahl: desde ${lugar.nombre} no se zarpa hacia ${destino.nombre}. La ruta es: a pie hasta la ${ENTRADA_KARAK}, el río de Karak hasta la ${DESEMBOCADURA} y allí embarcar. El viaje queda en el primer tramo (a la ${ENTRADA_KARAK}); al llegar, llama a ubicacion con viajando_hacia la ${DESEMBOCADURA} y luego con el destino.`);
      tramos.push(lineaPie(lugar, ent), lineaDescenso());
      const t = travesia(des, destino);
      if (t) tramos.push(`🌊 Después, por mar de la ${DESEMBOCADURA} a ${destino.nombre}: unos ${t.km} km (≈ ${t.horas} h en carraca con viento normal, ${VEL_CARRACA_KMH} km/h).`);
      destino = ent;
    } else if (soloPorRio(destino) && (mar0 || (aBordo === true && destino.region === REGION_AGUJAS && lugar.region !== "Karak-Dûm"))) {
      // Por mar (o a bordo de una nave) solo se llega a la desembocadura: no hay puerto ni desembarco seguro en las Agujas.
      const des = fijoEn(DESEMBOCADURA), ent = fijoEn(ENTRADA_KARAK);
      aviso.push(`Aviso: no hay puerto ni desembarco seguro en las Agujas: la ruta es por el río hasta la entrada de Karak-Dûm. Desembarca en la ${DESEMBOCADURA}, remonta el río hasta la ${ENTRADA_KARAK}${destino.nombre === ENTRADA_KARAK ? "" : ` y de ahí entra a pie a ${destino.nombre}`}. El viaje queda en el tramo de mar hasta la ${DESEMBOCADURA}; al llegar, vuelve a llamar a ubicacion con viajando_hacia la ${ENTRADA_KARAK}.`);
      tramos.push(lineaRemonte());
      if (destino.id !== ent.id) tramos.push(lineaPie(ent, destino));
      destino = des;
    } else if (lugar.nombre === DESEMBOCADURA && destino.region === REGION_AGUJAS) {
      // Desembarcado en la desembocadura: las Agujas se entran desde la entrada de Karak-Dûm, no directamente.
      const ent = fijoEn(ENTRADA_KARAK);
      aviso.push(`Aviso: las Agujas de Vahl se entran por tierra desde la ${ENTRADA_KARAK}: primero se remonta el río hasta ella y de ahí se va a ${destino.nombre}. El viaje queda en el tramo del río; al llegar, vuelve a llamar a ubicacion con viajando_hacia ${destino.nombre}.`);
      tramos.push(lineaPie(ent, destino));
      destino = ent;
    }
    if (lugar.nombre === DESEMBOCADURA && destino.nombre === ENTRADA_KARAK) tramos.unshift(lineaRemonte());
    if (lugar.nombre === ENTRADA_KARAK && destino.nombre === DESEMBOCADURA) tramos.unshift(lineaDescenso());
    const mar = travesia(lugar, destino);
    const costa = travesiaCostera(lugar, destino);
    if (mar) {
      partes.push(`🌊 Travesía por mar de ${mar.desde} a ${mar.hasta}: unos ${mar.km} km en línea recta (≈ ${mar.horas} h en carraca con viento normal, ${VEL_CARRACA_KMH} km/h).`);
      if (aBordo === false) partes.push(`Aviso: ${lugar.nombre} y ${destino.nombre} están en masas de tierra distintas y solo se cruza por mar, pero nadie va a bordo de una nave: crea o aborda una (nave {crear/abordar}) y avanza el viaje con nave {navegar} (horas y viento), no con viajar.`);
    } else if (costa) {
      partes.push(`🌊 Navegación costera de ${lugar.nombre} a ${destino.nombre}: unos ${costa.km} km (≈ ${costa.horas} h en carraca con viento normal, ${VEL_CARRACA_KMH} km/h).`);
    }
    partes.push(...tramos, ...aviso);
    const progreso = Math.max(0, Math.min(1, d.progreso ?? 0));
    m.posicion = lugar.id;
    m.ruta = { desde: lugar.id, hasta: destino.id, progreso };
    if (m.rastro[m.rastro.length - 1] !== lugar.id) m.rastro.push(lugar.id);
    partes.unshift(`🧭 De camino: ${lugar.nombre} → ${destino.nombre} (${Math.round(progreso * 100)} % del viaje).`);
  } else {
    // Llegada sin viaje: tampoco se salta de las Agujas al mar ni del mar a las Agujas (no hay puerto ni desembarco seguro en ellas).
    const cruzaMar = !!previo && previo.id !== lugar.id && tierraDeRegion(previo.region) !== tierraDeRegion(lugar.region);
    let fin = lugar;
    if (cruzaMar && previo!.region === REGION_AGUJAS) {
      fin = asegurarLugar(m, { nombre: ENTRADA_KARAK }).lugar;
      partes.push(`Aviso: no hay puerto en las Agujas de Vahl: desde ${previo!.nombre} no se zarpa hacia ${lugar.nombre}. El grupo queda en la ${ENTRADA_KARAK}: de allí, el río de Karak hasta la ${DESEMBOCADURA} y allí se embarca.`);
    } else if (cruzaMar && soloPorRio(lugar)) {
      fin = asegurarLugar(m, { nombre: DESEMBOCADURA }).lugar;
      partes.push(`Aviso: no hay puerto ni desembarco seguro en las Agujas: la ruta es por el río hasta la entrada de Karak-Dûm. El grupo desembarca en la ${DESEMBOCADURA}; de allí, remonta el río hasta la ${ENTRADA_KARAK} y entra a pie a ${lugar.nombre}.`);
    }
    m.posicion = fin.id;
    m.ruta = undefined;
    if (m.rastro[m.rastro.length - 1] !== fin.id) m.rastro.push(fin.id);
    partes.unshift(`📍 El grupo está en ${fin.nombre} (${dondeQueda(fin)}).`);
    if (cruzaMar && tierraDeRegion(previo!.region) !== tierraDeRegion(fin.region)) partes.push(`🌊 Han llegado por mar a ${tierraDeRegion(fin.region)}.`);
    if (fin !== lugar && fin.nombre === DESEMBOCADURA) partes.push(lineaRemonte());
  }
  return partes.join("\n");
}

export function textoMapa(m: EstadoMapa): string {
  const pos = m.posicion ? m.lugares[m.posicion] : undefined;
  const donde = m.ruta
    ? `De camino de ${m.lugares[m.ruta.desde]?.nombre} a ${m.lugares[m.ruta.hasta]?.nombre} (${Math.round(m.ruta.progreso * 100)} %).`
    : pos
      ? `En ${pos.nombre} (${dondeQueda(pos)}).`
      : "Sin ubicación todavía: fíjala con la acción ubicacion en cuanto empiece la escena.";
  const todos = Object.values(m.lugares);
  // La descripción entera, solo del lugar actual y de los 5 últimos que se añadieron; las demás, recortadas (el detalle: consultar_reglas {tema: "lugar", nombre}).
  const recientes = new Set(todos.slice(-5).map((l) => l.id));
  const desc = (l: Lugar) => (!l.descripcion ? "" : l.id === m.posicion || recientes.has(l.id) || l.descripcion.length <= 60 ? l.descripcion : l.descripcion.slice(0, 59).trimEnd() + "…");
  const lugares = todos
    .map((l) => {
      // Rumbo desde el grupo (si hay posición): así «ve al norte» se dice con la dirección real.
      const dom = territorioEn(l.x, l.y);
      const rumbo0 = dom ? ` [${dom.nombre}]` : "";
      const rumbo = rumbo0 + (pos && pos.id !== l.id ? ` → desde el grupo: ${rumboEntre(pos, l).texto}` : "");
      return `- ${l.nombre} (${l.tipo}, ${dondeQueda(l)})${rumbo}${desc(l) ? `: ${desc(l)}` : ""}`;
    })
    .join("\n");
  const terrAqui = pos ? territorioEn(pos.x, pos.y) : undefined;
  const cruce = m.ruta && m.lugares[m.ruta.desde] && m.lugares[m.ruta.hasta] ? fronterasEnCamino(m.lugares[m.ruta.desde], m.lugares[m.ruta.hasta]) : [];
  const tierra = pos ? tierraDeRegion(pos.region) : "Velmora";
  const otra = tierra !== "Velmora" ? ` El grupo está en ${tierra}, otra masa de tierra: de ella solo se vuelve por mar (consultar_reglas {tema: "mapa"}).${tierra === "Califato" ? " En Zhal (el Califato) el suelo es tan rico en sal que los muertos no se alzan: NO hay Hambrientos ni otros muertos alzados, y no se hace el rito de sal y fuego; no los pongas sin un motivo narrativo explícito." : ""}` : "";
  const fronteras = `\nFronteras de los regentes: ${TERRITORIOS.map((t) => `${t.nombre} (${t.regente}${t.regentePublico ? "" : ", regente SECRETO: no lo nombres a los jugadores"}, en ${t.region})`).join("; ")}. Fuera de ellas, tierra sin regente. ${terrAqui ? `El grupo está DENTRO del ${terrAqui.nombre}.` : "El grupo no está en el dominio de ningún regente."}${otra}${cruce.length ? ` El viaje en curso ${cruce.join(" y ")}.` : ""}`;
  return `El NORTE es ARRIBA del mapa (N arriba, S abajo, E derecha, O izquierda). Posición del grupo: ${donde}${fronteras}${lugares ? `\nLugares conocidos en el mapa (con su rumbo real desde el grupo; no mandes al norte a quien está al sur de su destino):\n${lugares}` : ""}`;
}

export const REGLAS_MAPA = `## Mapa (usa la acción ubicacion)
Los jugadores ven en todo momento un mapa de Velmora con la posición del grupo. Mantenlo al día:
- Al empezar la aventura, fija dónde están.
- Cada vez que el grupo llegue a otro lugar (otra ciudad, una ruina, una cueva, un campamento), llama a ubicacion con ese lugar.
- Cuando emprendan un viaje, llama a ubicacion con el lugar de partida y viajando_hacia el destino, y actualiza progreso (0 a 1) en las paradas del camino; al llegar, llama con el destino y sin viajando_hacia.
- Reutiliza siempre el mismo nombre para el mismo sitio. Para un sitio nuevo, indica su región o cerca_de qué lugar conocido está, su tipo y SIEMPRE su direccion (N, NE, E, SE, S, SO, O, NO) y distancia (pegado, cerca, lejos, muy_lejos) respecto a ese lugar o al centro de su región. El NORTE es ARRIBA del mapa: «la garita norte» va al norte de la ciudad, no al sur. Si un sitio quedó mal colocado, vuelve a llamar con su nombre y la direccion correcta: se recoloca.
- DENTRO O FUERA: lo de dentro de una ciudad (barrios, casas, muelles, cuarteles) queda en su dibujo; lo de fuera, más allá de sus casas. El programa lo deduce del nombre y del tipo; si no es claro o se equivocó, pasa dentro: true o false. Cuando el grupo SALE de la ciudad, llama con un lugar de fuera («Afueras de Aldenmar», la granja, el camino del norte) o con viajando_hacia; al volver, con el sitio de la ciudad.
- A Aldenmar la cruza de oeste a este un brazo de mar: no tiene costa abierta, y sus muelles, lonjas y puertos dan a ese canal. Los puertos van siempre a la orilla del dibujo.
- FRONTERAS: los dominios de los tres regentes (Aldenmar: la Llama Gris; La Marca Hueca: la Corte Pálida; las Ciénagas: los Hambrientos) tienen frontera en el mapa. Al cruzarla narra el cambio (hogueras e inquisidores, postes con cuervos, niebla y huesos) y que sus agentes se enteran de que el grupo ha entrado. Fuera de ellas, nadie manda.
- OTRAS TIERRAS (solo por mar): el Califato zhalsemenida (desierto, al suroeste) y las Islas del norte, Skandia (archipiélago helado, al noroeste) son masas de tierra aparte. Para ir y volver hay que embarcar (nave {crear/abordar} y nave {navegar} con horas y viento; viajar es solo a pie): al partir pasa viajando_hacia con el puerto de destino y el programa calcula la travesía (≈ 1 km por píxel del mapa, PROPUESTA). Puertos fijos: Puerto de Aldenmar y Embarcadero de Hollín (Velmora), Puerto de las Salinas (Califato) y Puerto de Skandia. Sus lugares y su lore público: abajo.
- LAS AGUJAS DE VAHL: no hay puerto ni desembarco seguro en ellas y desde ellas no se zarpa. Por mar se llega a la ${DESEMBOCADURA}; de ahí se remonta el río (${VEL_REMONTE_KMH} km/h) hasta la ${ENTRADA_KARAK} y por tierra, a las Agujas. El programa reencamina cualquier viaje directo y te avisa.
- En el estado ves el rumbo real de cada lugar desde el grupo: úsalo cuando mandes a alguien («al norte», «al suroeste»); si dices que algo queda al norte, comprueba que lo esté.
No hace falta llamarla por moverse dentro del mismo edificio o la misma escena (eso es del plano de la escena).`;
