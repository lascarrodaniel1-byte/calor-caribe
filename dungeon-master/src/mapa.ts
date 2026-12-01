// Mapa de Velmora: regiones fijas, lugares que el DM va descubriendo y la
// posición del grupo (también a mitad de un viaje). Coordenadas en píxeles de la
// ilustración del mapa (web/mapa-velmora.jpg, 1439 × 1536), sobre la que la página
// dibuja los lugares y el sello del grupo. El NORTE es siempre ARRIBA del mapa: un
// lugar «al norte» de otro tiene una y menor. La ilustración incluye tres masas de tierra:
// el continente de Velmora (centro-este), el Califato zhalsemenida (suroeste) y las islas de Skandia (noroeste);
// entre masas solo se va por mar (ver `travesia`).
import { tirar } from "./dados.js";

export const ANCHO = 1439;
export const ALTO = 1536;
/** Versión de las coordenadas guardadas: la 1 era un lienzo de 1000 × 700, la 2, la ilustración apaisada de 1260 × 832 y la 3, la de Velmora sola (821 × 953; la actual la contiene desplazada 618 px a la derecha). */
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
  // Zonas nuevas (nombres de la ilustración; el centro de cada una es una PROPUESTA a confirmar)
  { nombre: "Califato zhalsemenida", x: 500, y: 800, tierra: "Califato", alias: ["califato", "zhalsemenida"] },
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
}

export const mapaVacio = (): EstadoMapa => ({ lugares: {}, rastro: [], v: VERSION_MAPA });

/** Pasa los lugares de una partida guardada con el lienzo antiguo al de la ilustración. */
export function migrarMapa(m: EstadoMapa): EstadoMapa {
  if (m.v === VERSION_MAPA) return m;
  if (m.v === 3) {
    // De la ilustración de Velmora sola (821 × 953) a la ampliada con el Califato y Skandia: el mismo mapa, 618 px más a la derecha.
    for (const l of Object.values(m.lugares)) l.x = Math.min(ANCHO - MARGEN.der, l.x + DESPLAZO_V3);
    m.v = VERSION_MAPA;
    return m;
  }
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
  m.v = VERSION_MAPA;
  return m;
}

const normal = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

export function buscarLugar(m: EstadoMapa, nombre: string): Lugar | undefined {
  const n = normal(nombre);
  const todos = Object.values(m.lugares);
  return todos.find((l) => normal(l.nombre) === n) ?? todos.find((l) => normal(l.nombre).includes(n) || n.includes(normal(l.nombre)));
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
export const LUGARES_FIJOS: LugarFijo[] = [
  // Puertos de Velmora desde donde se zarpa (propuesta)
  { nombre: "Puerto de Aldenmar", region: "Aldenmar", tipo: "puerto", x: 975, y: 410, descripcion: "Muelles en la desembocadura del río de la Ciudad-Faro, en la costa oeste; de aquí zarpan las naves hacia el Califato y Skandia." },
  { nombre: "Embarcadero de Hollín", region: "Las Ciénagas de Hollín", tipo: "puerto", x: 832, y: 735, descripcion: "Pilotes y barcazas en la costa oeste de las Ciénagas: contrabandistas y la travesía más corta hacia el Califato." },
  // Califato zhalsemenida (propuesta)
  { nombre: "Ciudad amurallada del Califato", region: "Califato zhalsemenida", tipo: "ciudad", x: 508, y: 870, descripcion: "La capital del Califato: murallas y torres de piedra clara entre las dunas, junto al oasis." },
  { nombre: "Dunas de huesos", region: "Califato zhalsemenida", tipo: "otro", x: 600, y: 752, descripcion: "El mar de dunas del interior, sembrado de huesos de caravanas y de bestias que el viento destapa y vuelve a enterrar." },
  { nombre: "El oasis del Califato", region: "Califato zhalsemenida", tipo: "otro", x: 548, y: 950, descripcion: "Agua dulce y palmerales a los pies de la capital: de él vive la ciudad." },
  { nombre: "Las Salinas del Califato", region: "Califato zhalsemenida", tipo: "otro", x: 690, y: 590, descripcion: "Las salinas de la costa norte, de donde sale la sal que el Califato vende en todo el mundo." },
  { nombre: "Puerto de las Salinas", region: "Califato zhalsemenida", tipo: "puerto", x: 770, y: 640, descripcion: "El puerto de la costa este: caravanas de sal, aduanas del Califato y naves que parten hacia Velmora." },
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
export function rumboEntre(a: { x: number; y: number }, b: { x: number; y: number }): { dir: Direccion; texto: string } {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const ang = (Math.atan2(dx, -dy) * 180) / Math.PI; // 0 = norte, 90 = este
  const dir = DIRECCIONES[Math.round(((ang + 360) % 360) / 45) % 8];
  const dist = d <= 12 ? "en el mismo sitio" : d <= 45 ? "pegado" : d <= 90 ? "cerca" : d <= 170 ? "lejos" : "muy lejos";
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
function huecoCerca(m: EstadoMapa, x: number, y: number, radioMin: number, radioMax: number) {
  let mejor = { x, y, dist: -1 };
  const otros = Object.values(m.lugares);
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
}

/** Devuelve el lugar con ese nombre, creándolo en el mapa si es nuevo. */
/** Si hay otro lugar casi encima, se desplaza un poco en perpendicular para que no se tapen. */
function sinSolapar(m: EstadoMapa, p: { x: number; y: number }, dir: Direccion, ignorar?: string) {
  let { x, y } = p;
  const otros = Object.values(m.lugares).filter((l) => l.id !== ignorar);
  const [vx, vy] = VECTOR[dir];
  for (let i = 1; i <= 4 && otros.some((o) => Math.hypot(o.x - x, o.y - y) < 26); i++) {
    const lado = i % 2 ? 1 : -1;
    ({ x, y } = limitar(p.x + -vy * 30 * lado * Math.ceil(i / 2), p.y + vx * 30 * lado * Math.ceil(i / 2)));
  }
  return { x, y };
}

export function asegurarLugar(m: EstadoMapa, d: DatosLugar): { lugar: Lugar; nuevo: boolean; movido?: string } {
  const existente = buscarLugar(m, d.nombre);
  if (existente) {
    if (d.descripcion) existente.descripcion = d.descripcion;
    if (d.tipo) existente.tipo = d.tipo;
    // Con rumbo indicado, se recoloca (así se corrige un lugar mal puesto): el norte es arriba.
    const ref = d.cerca_de ? buscarLugar(m, d.cerca_de) : undefined;
    if (d.direccion && (ref || d.region || existente.region) && ref?.id !== existente.id) {
      const base = ref ?? buscarRegion(d.region ?? existente.region) ?? REGIONES[3];
      const pos = sinSolapar(m, desde(base, d.direccion, d.distancia ?? "cerca"), d.direccion, existente.id);
      existente.x = pos.x;
      existente.y = pos.y;
      const nombreBase = ref?.nombre ?? (base as Region).nombre;
      return { lugar: existente, nuevo: false, movido: `${existente.nombre} queda al ${NOMBRE_DIRECCION[d.direccion]} de ${nombreBase} (${d.distancia ?? "cerca"}).` };
    }
    return { lugar: existente, nuevo: false };
  }
  // Un lugar fijo de la ilustración (puertos, Dunas de huesos, la ciudad del Califato…) va siempre en su sitio.
  const fijo = fijoDe(d.nombre);
  if (fijo) {
    const id = `L${Object.keys(m.lugares).length + 1}`;
    const lugar: Lugar = { id, nombre: fijo.nombre, region: fijo.region, tipo: d.tipo ?? fijo.tipo, x: fijo.x, y: fijo.y, descripcion: d.descripcion ?? fijo.descripcion };
    m.lugares[id] = lugar;
    return { lugar, nuevo: true };
  }
  let ancla = d.cerca_de ? buscarLugar(m, d.cerca_de) : undefined;
  const region = (d.region && buscarRegion(d.region)) || (ancla && buscarRegion(ancla.region)) || buscarRegion(d.nombre) || REGIONES[3];
  // Si la región indicada no es la del lugar de referencia, manda la región.
  if (ancla && ancla.region !== region.nombre) ancla = undefined;
  // Un lugar con el nombre de la región va en su centro; el resto, alrededor.
  const esLaRegion = normal(region.nombre).includes(normal(d.nombre)) || normal(d.nombre).includes(normal(region.nombre).replace(/^(las?|el) /, ""));
  const pos = d.direccion && !esLaRegion
    ? sinSolapar(m, desde(ancla ?? region, d.direccion, d.distancia ?? "cerca"), d.direccion)
    : ancla
    ? huecoCerca(m, ancla.x, ancla.y, 45, 80)
    : esLaRegion && !Object.values(m.lugares).some((l) => l.x === region.x && l.y === region.y)
      ? { x: region.x, y: region.y }
      : huecoCerca(m, region.x, region.y, 40, 110);
  const id = `L${Object.keys(m.lugares).length + 1}`;
  const lugar: Lugar = { id, nombre: d.nombre, region: region.nombre, tipo: d.tipo ?? "otro", x: pos.x, y: pos.y, descripcion: d.descripcion ?? "" };
  m.lugares[id] = lugar;
  return { lugar, nuevo: true };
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
export function moverGrupo(m: EstadoMapa, d: DatosUbicacion, aBordo?: boolean): string {
  const previo = m.posicion ? m.lugares[m.posicion] : undefined;
  const { lugar, nuevo, movido } = asegurarLugar(m, d);
  const partes: string[] = [];
  if (nuevo) partes.push(`Nuevo lugar en el mapa: ${lugar.nombre} (${lugar.region}${d.direccion ? `, al ${NOMBRE_DIRECCION[d.direccion]}` : ""}).`);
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
    const mar = travesia(lugar, r.lugar);
    if (mar) {
      partes.push(`🌊 Travesía por mar de ${mar.desde} a ${mar.hasta}: unos ${mar.km} km en línea recta (≈ ${mar.horas} h en carraca con viento normal, ${VEL_CARRACA_KMH} km/h).`);
      if (aBordo === false) partes.push(`Aviso: ${lugar.nombre} y ${r.lugar.nombre} están en masas de tierra distintas y solo se cruza por mar, pero nadie va a bordo de una nave: crea o aborda una (nave {crear/abordar}) y avanza el viaje con nave {navegar} (horas y viento), no con viajar.`);
    }
    const progreso = Math.max(0, Math.min(1, d.progreso ?? 0));
    m.posicion = lugar.id;
    m.ruta = { desde: lugar.id, hasta: r.lugar.id, progreso };
    if (m.rastro[m.rastro.length - 1] !== lugar.id) m.rastro.push(lugar.id);
    partes.unshift(`🧭 De camino: ${lugar.nombre} → ${r.lugar.nombre} (${Math.round(progreso * 100)} % del viaje).`);
  } else {
    m.posicion = lugar.id;
    m.ruta = undefined;
    if (m.rastro[m.rastro.length - 1] !== lugar.id) m.rastro.push(lugar.id);
    partes.unshift(`📍 El grupo está en ${lugar.nombre} (${lugar.region}).`);
    if (previo && previo.id !== lugar.id && tierraDeRegion(previo.region) !== tierraDeRegion(lugar.region)) partes.push(`🌊 Han llegado por mar a ${tierraDeRegion(lugar.region)}.`);
  }
  return partes.join("\n");
}

export function textoMapa(m: EstadoMapa): string {
  const pos = m.posicion ? m.lugares[m.posicion] : undefined;
  const donde = m.ruta
    ? `De camino de ${m.lugares[m.ruta.desde]?.nombre} a ${m.lugares[m.ruta.hasta]?.nombre} (${Math.round(m.ruta.progreso * 100)} %).`
    : pos
      ? `En ${pos.nombre} (${pos.region}).`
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
      return `- ${l.nombre} (${l.tipo}, ${l.region})${rumbo}${desc(l) ? `: ${desc(l)}` : ""}`;
    })
    .join("\n");
  const terrAqui = pos ? territorioEn(pos.x, pos.y) : undefined;
  const cruce = m.ruta && m.lugares[m.ruta.desde] && m.lugares[m.ruta.hasta] ? fronterasEnCamino(m.lugares[m.ruta.desde], m.lugares[m.ruta.hasta]) : [];
  const tierra = pos ? tierraDeRegion(pos.region) : "Velmora";
  const otra = tierra !== "Velmora" ? ` El grupo está en ${tierra}, otra masa de tierra: de ella solo se vuelve por mar (consultar_reglas {tema: "mapa"}).` : "";
  const fronteras = `\nFronteras de los regentes: ${TERRITORIOS.map((t) => `${t.nombre} (${t.regente}${t.regentePublico ? "" : ", regente SECRETO: no lo nombres a los jugadores"}, en ${t.region})`).join("; ")}. Fuera de ellas, tierra sin regente. ${terrAqui ? `El grupo está DENTRO del ${terrAqui.nombre}.` : "El grupo no está en el dominio de ningún regente."}${otra}${cruce.length ? ` El viaje en curso ${cruce.join(" y ")}.` : ""}`;
  return `El NORTE es ARRIBA del mapa (N arriba, S abajo, E derecha, O izquierda). Posición del grupo: ${donde}${fronteras}${lugares ? `\nLugares conocidos en el mapa (con su rumbo real desde el grupo; no mandes al norte a quien está al sur de su destino):\n${lugares}` : ""}`;
}

export const REGLAS_MAPA = `## Mapa (usa la acción ubicacion)
Los jugadores ven en todo momento un mapa de Velmora con la posición del grupo. Mantenlo al día:
- Al empezar la aventura, fija dónde están.
- Cada vez que el grupo llegue a otro lugar (otra ciudad, una ruina, una cueva, un campamento), llama a ubicacion con ese lugar.
- Cuando emprendan un viaje, llama a ubicacion con el lugar de partida y viajando_hacia el destino, y actualiza progreso (0 a 1) en las paradas del camino; al llegar, llama con el destino y sin viajando_hacia.
- Reutiliza siempre el mismo nombre para el mismo sitio. Para un sitio nuevo, indica su región o cerca_de qué lugar conocido está, su tipo y SIEMPRE su direccion (N, NE, E, SE, S, SO, O, NO) y distancia (pegado, cerca, lejos, muy_lejos) respecto a ese lugar o al centro de su región. El NORTE es ARRIBA del mapa: «la garita norte» va al norte de la ciudad, no al sur. Si un sitio quedó mal colocado, vuelve a llamar con su nombre y la direccion correcta: se recoloca.
- FRONTERAS: los dominios de los tres regentes (Aldenmar: la Llama Gris; La Marca Hueca: la Corte Pálida; las Ciénagas: los Hambrientos) tienen frontera en el mapa. Al cruzarla narra el cambio (hogueras e inquisidores, postes con cuervos, niebla y huesos) y que sus agentes se enteran de que el grupo ha entrado. Fuera de ellas, nadie manda.
- OTRAS TIERRAS (solo por mar): el Califato zhalsemenida (desierto, al suroeste) y las Islas del norte, Skandia (archipiélago helado, al noroeste) son masas de tierra aparte. Para ir y volver hay que embarcar (nave {crear/abordar} y nave {navegar} con horas y viento; viajar es solo a pie): al partir pasa viajando_hacia con el puerto de destino y el programa calcula la travesía (≈ 1 km por píxel del mapa, PROPUESTA). Puertos fijos: Puerto de Aldenmar y Embarcadero de Hollín (Velmora), Puerto de las Salinas (Califato) y Puerto de Skandia. Sus lugares y su lore público: abajo.
- En el estado ves el rumbo real de cada lugar desde el grupo: úsalo cuando mandes a alguien («al norte», «al suroeste»); si dices que algo queda al norte, comprueba que lo esté.
No hace falta llamarla por moverse dentro del mismo edificio o la misma escena (eso es del plano de la escena).`;
