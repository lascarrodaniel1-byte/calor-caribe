// Los demonios (docs/DEMONIOS.md): datos, sorteo y lecturas puras. INTERRUPTOR POR PARTIDA `reglas_demonios` (solo `nuevaPartida()` lo escribe).
// SECRETO DEL DM: quién es la Máscara, los nombres verdaderos y a quién sirve cada uno. Nada de esto va en textos para jugadores.
import type { Partida } from "./estado.js";
import { tierraDeRegion, type Tierra } from "./mapa.js";

export const VERSION_REGLAS_DEMONIOS = 1;
export const reglasDemonios = (x?: { reglas_demonios?: number }): boolean => (x?.reglas_demonios ?? 0) >= 1;
/** Línea del catálogo; viaja solo en partidas con demonios. */
export const LINEA_CATALOGO_DEMONIOS = '- usar_recurso, demonios: recurso "Demonios" (opcion larva|favor|huesped|mascara|pista|oler|exorcizar|poseer|desenmascarar|mostrar|nombrar|segar|coro). Antes, consultar_reglas {tema: "demonios"}.';

export type IdCoro = "nhazar" | "velith" | "orgoth" | "tharn";
export interface SenorCoro { id: IdCoro; nombre: string; quien: string; toca: string; verdadero: string; descripcion: string }
/** Cuatro asientos ocupados: el quinto está vacío y es el del Behelit Carmesí. */
export const CORO: readonly SenorCoro[] = [
  { id: "nhazar", nombre: "Nhazar, la Boca que Reza", quien: "se crió dentro de la última plegaria que ya no oyó nadie", toca: "púlpitos, santuarios y milagros falsos", verdadero: "Nhazar-Ulm-Oreth", descripcion: "Una figura arrodillada, alta como una torre, cubierta de bocas que murmuran oraciones distintas. Todas piden lo mismo." },
  { id: "velith", nombre: "Velith, la Piel Prestada", quien: "nació del rostro que a los dioses se les cayó al morir", toca: "posesiones, suplantaciones y cargos robados", verdadero: "Velith-Sa-Imura", descripcion: "Tiene la cara de alguien a quien echas de menos. Cada vez que parpadeas es otra persona, y siempre la conoces." },
  { id: "orgoth", nombre: "Orgoth, el Hambre sin Fondo", quien: "es lo que quedó cuando los dioses dejaron de comer", toca: "matanzas, hambrunas y pueblos vacíos", verdadero: "Orgoth-Ban-Khur", descripcion: "Un vientre con astas y demasiados brazos. Donde debería haber ojos hay dientes, y dentro se oye a gente llamando a otra gente." },
  { id: "tharn", nombre: "Tharn, el que Cobra", quien: "anotó lo que los dioses debían y nadie pagó", toca: "pactos, condenas y deudas", verdadero: "Tharn-Ek-Solvun", descripcion: "Un anciano impecable hecho de cera y plomo, con un libro encadenado a las costillas. Los nombres del libro se mueven." },
];

export interface Cargo { id: string; cargo: string; /** 1 a 3: cuanto más alto, más almas y más fuerte. */ rango: 1 | 2 | 3; metodo: string; excusa: string; ante: string; nombres: string[] }
export const CARGOS: Record<Tierra, readonly Cargo[]> = {
  Velmora: [
    { id: "baron", cargo: "barón de la comarca", rango: 3, metodo: "manda presos a una cantera de la que nadie vuelve", excusa: "«cumplen condena»", ante: "su heredera, el inquisidor de la zona o el consejo de la villa", nombres: ["Aldric Vossen", "Reinhard Mauer"] },
    { id: "magistrado", cargo: "magistrado de la villa", rango: 2, metodo: "dicta condenas pequeñas y los condenados desaparecen de la celda", excusa: "«los trasladaron de noche»", ante: "el capitán de la guardia o un juez de Aldenmar", nombres: ["Oswin Feldt", "Gerda Halloway"] },
    { id: "inquisidor", cargo: "inquisidor de paso que se quedó", rango: 3, metodo: "interroga a solas en una capilla cerrada", excusa: "«confesaron y partieron a hacer penitencia»", ante: "otro inquisidor con rango o el pueblo reunido", nombres: ["Hermano Calder Roth", "Hermana Ivette Sorn"] },
    { id: "predicador", cargo: "líder religioso que hace milagros", rango: 2, metodo: "elige a los más devotos para un retiro", excusa: "«partieron en peregrinación»", ante: "las familias de los que faltan o un Juramentado", nombres: ["Padre Ansel", "Madre Edelgard"] },
  ],
  Califato: [
    { id: "visir", cargo: "visir del distrito", rango: 3, metodo: "destina gente a unas salinas que no están en ningún registro", excusa: "«sirven al Califa lejos»", ante: "el recaudador de la sal o un enviado del Califa", nombres: ["Rashid al-Mansur", "Zahra bint Yusuf"] },
    { id: "emir", cargo: "emir de la guarnición", rango: 3, metodo: "manda patrullas al desierto con un solo odre", excusa: "«se los llevó la arena»", ante: "sus propios soldados o el visir", nombres: ["Tariq ibn Salim", "Hakim al-Dari"] },
    { id: "cadi", cargo: "cadí del mercado", rango: 2, metodo: "embarga deudores y los enrola en caravanas que no llegan", excusa: "«pagan trabajando»", ante: "el gremio de caravanas o los sabios de la mezquita", nombres: ["Idris ben Harun", "Samira al-Qadir"] },
    { id: "santon", cargo: "santón de un oasis", rango: 1, metodo: "vela a los enfermos a solas, y por la mañana no están", excusa: "«el agua se los llevó en paz»", ante: "las familias del oasis", nombres: ["Abu Nasir", "Umm Layla"] },
  ],
  Skandia: [
    { id: "jarl", cargo: "jarl de un fiordo", rango: 3, metodo: "manda naves a saquear una costa que no existe", excusa: "«el mar cobra lo suyo»", ante: "la asamblea de los jarls o sus hirdmen", nombres: ["Hrolf Dientenegro", "Asgerd Salvia"] },
    { id: "consejero", cargo: "consejero del jarl", rango: 2, metodo: "elige a quién destierran en pleno invierno", excusa: "«los echó la ley»", ante: "el propio jarl ante su mesa", nombres: ["Ivar Lenguaquieta", "Sigrun la Parda"] },
    { id: "godi", cargo: "godi de la casa larga", rango: 2, metodo: "toma juramentos de noche junto al hielo", excusa: "«se fueron con los suyos»", ante: "el escalda y los ancianos", nombres: ["Torvald Ramaseca", "Yrsa Ojosclaros"] },
  ],
};

export type ClaseMascara = "suplanta" | "posee" | "apostol";
export const PISTAS: Record<"demonio" | "apostol", readonly { dm: string; publico: string }[]> = {
  demonio: [
    { dm: "no recuerda algo que debería saber: una canción de su madre, el nombre de un perro, una promesa. Lo tapa bien y cambia de tema", publico: "Alguien que lo conoce de siempre le preguntó por algo que no se olvida. No supo contestar." },
    { dm: "a su mesa no hay sal y nunca cruza la línea de sal de un umbral; los perros callan cuando pasa", publico: "Ni una pizca de sal en su mesa. Y los perros callan cuando pasa." },
    { dm: "los que duermen cerca no sueñan, y los que murieron a su lado no se alzan aunque nadie les hiciera el rito: no les queda alma. Entre sus cosas aparece su nombre verdadero", publico: "Aquí nadie sueña desde hace semanas. Y los muertos sin rito no se levantan." },
  ],
  apostol: [
    { dm: "todos los suyos murieron la misma noche en que empezó su buena suerte, y no le gusta que lo recuerden", publico: "Su suerte cambió en una sola noche. La misma en que murieron todos los suyos." },
    { dm: "guarda bajo llave un huevo de piedra partido por la mitad, vacío, con un rostro desordenado", publico: "Un cofre, y dentro la cáscara de un huevo de piedra con cara." },
    { dm: "de noche, algo enorme deja huellas que empiezan y acaban en su puerta; a quien lleva la marca del sacrificio le sangra al estar cerca. Alguien oyó el nombre con el que lo llama el Coro", publico: "Huellas enormes en el barro. Empiezan y acaban en su puerta." },
  ],
};

/** Alguien con un demonio dentro (un huésped o una Máscara que posee). */
export interface Exorcismo { verdadero: string; pruebas: string[]; fallos: number; /** Última ronda en que lo intentó cada uno. */ rondas?: Record<string, number> }
export interface Mascara extends Exorcismo {
  tierra: Tierra; cargo: string; nombre: string; clase: ClaseMascara; sirve: IdCoro;
  /** Pistas que ya tiene el grupo (0 a 3). */
  pistas: number;
  almas: number;
  /** Día en que devora al siguiente. */
  vence?: number;
  sospecha: number;
  /** Ya enseñó su forma (está o estuvo en escena). */
  vista?: boolean;
  /** Llegó a siete almas: ya no se esconde. */
  saciada?: boolean;
  olida?: boolean;
}
export interface Larva { id: string; objeto: string; nombre: string; favores: number; vista?: boolean; robos: { personaje: string; atributo: "sab"; cantidad: number; raza: string; clase: string }[] }
export interface Huesped extends Exorcismo { nombre: string; vista?: boolean; olida?: boolean }
export interface Posesion { pj: string; paso: 1 | 2; cd: number; /** Ronda en que pasó a mandar. */ ronda?: number; /** Segundos del reloj al pasar a mandar. */ seg?: number }
export interface EstadoDemonios {
  mascara?: Mascara;
  /** Día en que se sortea la siguiente Máscara. */
  proxima?: number;
  larvas: Larva[];
  huespedes: Huesped[];
  posesion?: Posesion;
  /** Día en que cada personaje resistió o sufrió la última posesión: ese día no se le vuelve a tocar. */
  tocados?: Record<string, number>;
  /** A quién le han comido el alma y qué demonio la tiene. */
  almas: { nombre: string; de: string }[];
  coro: IdCoro[];
  /** Proscritos por acusar sin pruebas: dónde y hasta qué día. */
  proscrito?: { tierra: Tierra; hasta: number };
  /** Demonios que acaban de caer, por atender al cerrar la acción. */
  cola?: string[];
  /** Día de la última larva y del último huésped. */
  ultima?: { larva?: number; huesped?: number };
  usados?: string[];
}
export const demoniosVacio = (): EstadoDemonios => ({ larvas: [], huespedes: [], almas: [], coro: [] });

const SILABAS = [["Az", "Be", "Kor", "Mal", "Sha", "Ur", "Vez", "Zor", "Ne", "Thu"], ["gar", "lith", "mok", "ruun", "sek", "thal", "vash", "zur"], ["Ath", "Im", "Oth", "Ulk", "Esh", "Orn"]] as const;
export const nombreVerdadero = (azar: (n: number) => number): string => `${SILABAS[0][azar(SILABAS[0].length)]}${SILABAS[1][azar(SILABAS[1].length)]}-${SILABAS[2][azar(SILABAS[2].length)]}`;

export const diaDe = (p: Partida): number => Math.floor((p.reloj?.segundos ?? 0) / 86400) + 1;
export const tierraDelGrupo = (p: Partida): Tierra | undefined => { const r = p.mapa.posicion ? p.mapa.lugares[p.mapa.posicion]?.region : undefined; return r ? tierraDeRegion(r) : undefined; };
export const cargoDe = (m: Mascara): Cargo => CARGOS[m.tierra].find((c) => c.id === m.cargo)!;
export const senor = (id: string): SenorCoro | undefined => CORO.find((c) => c.id === id);
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
export const mismo = (a: string, b: string): boolean => norm(a) === norm(b);

/** El demonio que tiene el alma de este muerto, si se la comieron: ni vuelve a la vida ni responde hasta que caiga. */
export const almaDevorada = (p: Partida, nombre: string | undefined): string | undefined =>
  nombre ? p.demonios?.almas.find((a) => mismo(a.nombre, nombre) || norm(nombre).includes(norm(a.nombre)))?.de : undefined;
export function exigirAlma(p: Partida, nombre: string | undefined, que: string): void {
  if (reglasDemonios(p) && almaDevorada(p, nombre)) throw new Error(`No hay alma que ${que}: un demonio se la comió. Volverá a ser posible cuando ese demonio caiga.`);
}
/** Acusar a un poderoso sin pruebas convierte al grupo en criminal: la ley pesa el triple en esa tierra. */
const LEY = ["inquisicion", "cazadores_brujas_califato", "palma_perseguidores"];
export const pesoProscrito = (p: Partida, region: string, id: string): number => {
  const x = p.demonios?.proscrito;
  return x && LEY.includes(id) && diaDe(p) <= x.hasta && tierraDeRegion(region) === x.tierra ? 3 : 1;
};
/** Cae una criatura: si era un demonio, se atiende al cerrar la acción (demonios.ts). */
export function anotarCaida(p: Partida, d: { demonio?: string }): void { if (d.demonio && p.demonios) (p.demonios.cola ??= []).push(d.demonio); }
/** Cada señor del Coro caído deja más fríos los behelits comunes (−15 puntos); con los cuatro, callan. */
export const frioDelCoro = (p: Partida): number => { const n = p.demonios?.coro.length ?? 0; return n >= CORO.length ? 1000 : n * 15; };

export const ES_APOSTOL = /^Ap[oó]stol:/;
export const REGENERA_APOSTOL = 10, DANO_APOSTOL = "2d8";
export const enFormaDemoniaca = (p: { forma_demoniaca?: boolean; pv: number }): boolean => !!p.forma_demoniaca && p.pv > 0;
