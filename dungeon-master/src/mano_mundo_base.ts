// La Mano Vacía en el mundo (docs/MANO.md): carteles públicos, golpes y sus secuelas. Datos y lecturas puras del estado.
// INTERRUPTOR POR PARTIDA `reglas_mano` >= 2 (solo partidas nuevas). Los textos de los carteles son PÚBLICOS (solo «la palma de ceniza»);
// `nota` es del DM y nunca llega a la página.
import type { Partida } from "./estado.js";
import type { Buscado, Delito } from "./buscados.js";
import type { Plantilla } from "./encuentros.js";
import { tierraDeRegion, type Tierra } from "./mapa.js";

export const reglasManoMundo = (x?: { reglas_mano?: number }): boolean => (x?.reglas_mano ?? 0) >= 2;
export const reglasManoGrande = (x?: { reglas_mano?: number }): boolean => (x?.reglas_mano ?? 0) >= 3;

export const R_CALIFATO = "Califato zhalsemenida";
export const R_SKANDIA = "Islas del norte (Skandia)";

// ---------------------------------------------------------------- tipos y estado

export const TIPOS_GOLPE = ["pueblo", "caravana", "sacerdotes", "asesinatos", "recurso"] as const;
export type TipoGolpe = (typeof TIPOS_GOLPE)[number];

export interface Golpe {
  tipo: TipoGolpe;
  tierra: Tierra;
  region: string;
  lugar: string;
  quieren: string;
  /** Quién manda allí; `cartel` si es un buscado. */
  manda: string;
  cartel?: string;
  /** Cómo se entera el grupo. */
  forma: string;
  entera: string;
  sucesos: string[];
  paso: number;
  /** Día en que ocurre el siguiente suceso. */
  vence: number;
  dilema?: string;
}
export interface Previsto { tipo: TipoGolpe; tierra: Tierra; lugar: string; region: string }
export interface Rival { id: string; nombre: string; aliado: boolean; dia: number }

/** Ataque mayor con cuenta atrás (mano_grande.ts). */
export interface GranGolpe {
  tierra: Tierra; region: string; lugar: string; blanco: string; plan: string; senales: [string, string]; debil: string; efectos: TipoGolpe[]; siPasa: string;
  dia: number;
  /** Lo que sabe el grupo: 1 el blanco, 2 la fecha, 3 el punto débil. */
  indicios: number;
}

export interface EstadoMundo {
  /** −4 (la han frenado mucho) a +4 (la han dejado crecer). */
  fuerza: number;
  golpe?: Golpe;
  /** Día desde el que puede llegar el siguiente golpe. */
  proximo?: number;
  previsto?: Previsto;
  /** Golpe que nadie frenó: sus efectos duran hasta que llega el siguiente. */
  secuela?: { tipo: TipoGolpe; tierra: Tierra; region: string; lugar: string; hasta: number };
  /** Último día revisado. */
  visto?: number;
  ultimo?: { tipo: TipoGolpe; lugar: string };
  ultimaForma?: string;
  ultimoDato?: string;
  /** Carteles publicados: id → día. */
  carteles: Record<string, number>;
  cartelDia?: number;
  rival?: Rival;
  /** Carteles a los que ya se les puso un cazador detrás. */
  rivales: string[];
  /** Golpes cerrados desde el último grande. */
  cerrados?: number;
  grande?: GranGolpe;
  ultimoGrande?: number;
  grandesVistos?: string[];
  /** Gran golpe que nadie evitó: sus efectos en la región. */
  secuelaGrande?: { efectos: TipoGolpe[]; tierra: Tierra; region: string; lugar: string; hasta: number; texto: string };
  /** Mandan gente a por el grupo hasta este día. */
  represalia?: number;
}

export const FUERZA_MAX = 4;
/** Cambio de PV de la Primera Mano por cada punto de fuerza (±5 % en los extremos; BALANCE §61). */
export const PV_POR_FUERZA = 0.0125;
export const RECARGO = 1.3;

export const sumaFuerza = (m: EstadoMundo, d: number): void => { m.fuerza = Math.max(-FUERZA_MAX, Math.min(FUERZA_MAX, m.fuerza + d)); };
export const nivelGrupo = (p: Partida): number => { const l = Object.values(p.personajes); return l.length ? Math.round(l.reduce((s, x) => s + x.nivel, 0) / l.length) : 1; };
export const mundoVacio = (): EstadoMundo => ({ fuerza: 0, carteles: {}, rivales: [] });
export function normalizarMundo(p: Partida): void {
  const m = p.mano?.mundo;
  if (!m) return;
  m.fuerza = Number.isFinite(m.fuerza) ? Math.max(-FUERZA_MAX, Math.min(FUERZA_MAX, m.fuerza)) : 0;
  m.carteles ??= {};
  m.rivales ??= [];
}

export const diaMundo = (p: Partida): number => Math.floor((p.reloj?.segundos ?? 0) / 86400) + 1;
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
export const lugarActual = (p: Partida) => (p.mapa?.posicion ? p.mapa.lugares[p.mapa.posicion] : undefined);
export const tierraAqui = (p: Partida): Tierra | undefined => { const l = lugarActual(p); return l ? tierraDeRegion(l.region) : undefined; };
export const enElLugar = (p: Partida, nombre: string): boolean => norm(lugarActual(p)?.nombre ?? "") === norm(nombre);

// ---------------------------------------------------------------- efectos (derivados del golpe o de su secuela: al frenarlo desaparecen)

export interface Efecto { tipo: TipoGolpe; region: string; tierra: Tierra; lugar: string }
export function efectos(p: Partida): Efecto[] {
  const m = reglasManoMundo(p) && !p.mano?.vencida ? p.mano?.mundo : undefined;
  if (!m) return [];
  const g = m.secuelaGrande && diaMundo(p) < m.secuelaGrande.hasta ? m.secuelaGrande : undefined;
  return [...(g ? g.efectos.map((tipo) => ({ ...g, tipo })) : []), m.golpe, m.secuela && diaMundo(p) < m.secuela.hasta ? m.secuela : undefined].filter((x): x is NonNullable<typeof x> => !!x);
}
// La región puede venir abreviada («Ciénagas», «Califato»).
const hay = (p: Partida, tipo: TipoGolpe, region: string) => norm(region).length > 3 && efectos(p).some((e) => e.tipo === tipo && norm(e.region).includes(norm(region)));

/** Por cuánto se multiplican los precios en esa región (caravana secuestrada o salina/mina ocupada). */
export const recargoEn = (p: Partida, region: string): number => (hay(p, "caravana", region) || hay(p, "recurso", region) ? RECARGO : 1);
/** Sacerdotes raptados: más muertos en la zona. */
export const masMuertos = (p: Partida, region: string): boolean => hay(p, "sacerdotes", region);

export function textoEfecto(tipo: TipoGolpe): string {
  switch (tipo) {
    case "caravana": case "recurso": return "en la región todo se vende un 30 % más caro";
    case "sacerdotes": return "en la zona salen más muertos sin rito";
    case "asesinatos": return "hay redadas y detenciones en la zona";
    case "pueblo": return "allí un descanso largo no es seguro";
  }
}

// ---------------------------------------------------------------- encuentros

const base = { regiones: [] as string[], cuantos: [2, 3] as [number, number] };
const PLANTILLAS: Record<string, Plantilla> = {
  represalia: { ...base, id: "palma_represalia", nombre: "Gente de la palma de ceniza que os busca", familia: "humanos", tipo: "combate", peligro: 2, peso: 6, quienes: "Gente corriente armada, con ceniza en la palma: saben vuestros nombres y lo que les estropeasteis.", quieren: "Que paguéis por aquello; alguno preferiría convenceros.", salida: "Hablar (perdieron a alguien), enseñarles algo que no sabían, intimidar o huir: no luchan hasta morir.", stats: "ataque +4, CA 13, 18 PV, cuchillos y hoces" },
  refugiados: { ...base, id: "palma_refugiados", nombre: "Gente que huye del golpe", familia: "social", tipo: "social", peligro: 1, cuantos: [4, 9], peso: 5, quienes: "Familias con lo puesto. No coinciden en lo que pasó: unos maldicen a los de la palma y otros dicen que peor era antes.", quieren: "Comida, paso y que alguien haga algo (o que nadie vuelva allí).", salida: "Escuchar: cada uno sabe una cosa distinta del lugar." },
  llama: { ...base, id: "palma_perseguidores", nombre: "Escuadra de la Llama que caza palmas", familia: "inquisicion", tipo: "social", peligro: 2, cuantos: [3, 5], peso: 4, quienes: "Purificadores que detienen a quien tenga ceniza en las manos, sea panadero o fogonero. Llevan presos que no parecen culpables.", quieren: "Nombres hoy, aunque sean falsos. Puede que pidan ayuda.", salida: "Ayudarlos, engañarlos, sacar a un inocente o no meterse.", stats: "ataque +4, CA 15, 20 PV, espadas y antorchas" },
  califa: { ...base, id: "palma_perseguidores", nombre: "Agentes de la sal que buscan palmas", familia: "social", tipo: "social", peligro: 2, peso: 4, quienes: "Gente de aduanas del Califa, amable y con oro: solo les importa que la sal llegue. No comparten nada con la Llama y lo dicen.", quieren: "Saber quién toca las caravanas; pagan el dato y el silencio.", salida: "Vender o negar información, pedirles escolta o enfrentarlos con quien más sabe.", stats: "ataque +4, CA 14, 18 PV, alfanjes" },
  jarl: { ...base, id: "palma_perseguidores", nombre: "Gente del jarl que venga a Æsir", familia: "humanos", tipo: "social", peligro: 2, cuantos: [3, 5], peso: 4, quienes: "Hombres y mujeres jurados que han visto un altar arrasado. Sospechan de la aldea vecina tanto como de la palma.", quieren: "Sangre antes del deshielo, con o sin pruebas.", salida: "Ofrecer una prueba, pelear en holmgang o desviar la venganza.", stats: "ataque +4, CA 14, 22 PV, hachas y escudos" },
  mercader: { ...base, id: "palma_mercader", nombre: "Mercader arruinado y sus escoltas", familia: "social", tipo: "social", peligro: 1, cuantos: [1, 3], peso: 3, quienes: "Perdió su carga a manos de los de la palma, o eso dice. Paga escolta privada y una recompensa de su bolsa.", quieren: "Recuperar lo suyo (no todo era legal).", salida: "Negociar el precio, investigar qué llevaba o dejarlo." },
  rivales: { ...base, id: "palma_rivales", nombre: "Cazarrecompensas tras los mismos carteles", familia: "humanos", tipo: "social", peligro: 2, peso: 4, quienes: "Profesionales con los carteles de la palma doblados en el cinto. Proponen repartir, o miden cuánto sabéis.", quieren: "Cobrar primero.", salida: "Alianza, trueque de pistas, engaño o una carrera.", stats: "ataque +4, CA 14, 18 PV, redes y porras" },
};

/** Plantillas de la palma que entran en el sorteo de esta región (ninguna si no hay nada vivo). */
export function plantillasMundo(p: Partida, region: string): Plantilla[] {
  const m = reglasManoMundo(p) && !p.mano?.vencida ? p.mano?.mundo : undefined;
  if (!m) return [];
  const tierra = tierraDeRegion(region);
  const golpe = m.golpe?.tierra === tierra ? m.golpe : undefined;
  const conocido = !!golpe || Object.keys(m.carteles).length > 0;
  const l: Plantilla[] = [];
  if (m.represalia !== undefined && diaMundo(p) <= m.represalia) l.push(PLANTILLAS.represalia!);
  if (golpe) l.push(PLANTILLAS.refugiados!);
  if (golpe && (golpe.tipo === "caravana" || golpe.tipo === "recurso")) l.push(PLANTILLAS.mercader!);
  if (conocido) l.push(PLANTILLAS[tierra === "Califato" ? "califa" : tierra === "Skandia" ? "jarl" : "llama"]!);
  if (Object.keys(m.carteles).length) l.push(PLANTILLAS.rivales!);
  return l;
}
export function pesoMundo(p: Partida, region: string, t: Plantilla): number {
  if (hay(p, "sacerdotes", region) && t.familia === "no-muertos") return 2.5;
  if (hay(p, "asesinatos", region) && (t.id === "inquisicion" || t.id === "cazadores_brujas_califato" || t.id === "palma_perseguidores")) return 3;
  return 1;
}

// ---------------------------------------------------------------- carteles

export interface CartelMano extends Buscado { cargo: string; tierra: Tierra; nota: string }

const SELLO_LLAMA = "sello de la Llama Gris";
const EMISORES = {
  marn: { oficial: "Teodric Marn", rango: "fiscal inquisidor de la Casa de Registros de Aldenmar", sello: SELLO_LLAMA },
  crane: { oficial: "Ilsabet Crane", rango: "inquisidora de la Llama en la Marca Hueca", sello: SELLO_LLAMA },
  dol: { oficial: "Hesper Dol", rango: "alguacil mayor de la Llama en las Ciénagas", sello: SELLO_LLAMA },
  sal: { oficial: "Yusra al-Hakim", rango: "recaudadora de la sal del Califa", sello: "sello verde de la aduana de la sal" },
  caravanas: { oficial: "Faris ibn Nasr", rango: "capitán de las caravanas del Califa", sello: "sello de plomo de las caravanas" },
  ragnhild: { oficial: "Ragnhild", rango: "jarl del puerto de Skandia", sello: "marca de hacha del jarl" },
  ulf: { oficial: "Ulf Barbacana", rango: "jarl de la Fortaleza del estrecho", sello: "nudo de cuerda del jarl" },
} as const;

const PERFIL = {
  1: { bono_ataque: 3, ca: 12, pv: 10, veterania: "recluta" },
  2: { bono_ataque: 4, ca: 13, pv: 16, veterania: "curtido" },
  3: { bono_ataque: 5, ca: 14, pv: 28, veterania: "veterano" },
  4: { bono_ataque: 6, ca: 15, pv: 45, veterania: "veterano", ataques_por_asalto: 2 },
  5: { bono_ataque: 8, ca: 17, pv: 80, veterania: "leyenda", ataques_por_asalto: 2 },
} as const;

function c(
  id: string, nombre: string, alias: string, cargo: string, delito: Delito, tierra: Tierra, region: string, lugar: string, peligro: 1 | 2 | 3 | 4 | 5,
  viva: number, muerta: number | null, emisor: keyof typeof EMISORES, descripcion: string, pistas: [string, string, string], nota: string,
): CartelMano {
  return { id, nombre, alias, cargo, delito, tierra, region, lugar, peligro, viva, muerta, plazo: 10 + peligro * 6, descripcion, perfil: { pnj: { ...PERFIL[peligro] } },
    pistas: [{ capa: "rumor", texto: pistas[0] }, { capa: "rumor", texto: pistas[1] }, { capa: "erudito", texto: pistas[2] }], emisor: EMISORES[emisor], nota };
}

export const CARTELES_MANO: readonly CartelMano[] = [
  // ---- Velmora (la Llama Gris)
  c("M01", "Nuria Talavén", "la de la Tiza", "marcar templos con la palma de ceniza", "culto_prohibido", "Velmora", "Aldenmar", "los barrios bajos de Aldenmar", 1, 45, 25, "marn",
    "Muchacha flaca de trenza corta y uñas negras de ceniza. Se la busca por pintar la palma de ceniza en la puerta de tres templos.",
    ["En los lavaderos dicen que pinta de noche y vende velas de día.", "Un sacristán jura que la vio llorar antes de pintar la puerta.", "La Casa de Registros anota que su hermano murió esperando una curación que no pudo pagar."],
    "Solo pinta: no ha herido a nadie. La pena del cartel en la práctica es la pira."),
  c("M02", "Elías Corro", "Dos Cirios", "romper una procesión con los de la palma de ceniza", "culto_prohibido", "Velmora", "Las Ciénagas de Hollín", "los embarcaderos de Hollín", 2, 140, 85, "dol",
    "Barquero ancho, calvo, con dos quemaduras redondas en el cuello. Con los de la palma de ceniza volcó los carros de una procesión; hubo heridos.",
    ["En el muelle dicen que desde aquella noche no duerme en tierra.", "Cuentan que pregunta por los heridos y deja monedas en sus puertas.", "El parte de la alguacil anota que cortó las riendas antes de tiempo: algo salió mal."],
    "Quería asustar, no herir. Cargar con la culpa lo tiene al borde de entregarse."),
  c("M03", "Berta Lomas", "la Molinera", "dar pan y techo a los de la palma de ceniza", "culto_prohibido", "Velmora", "La Marca Hueca", "un molino del camino de la Marca", 2, 120, null, "crane",
    "Molinera gruesa de unos cincuenta años, delantal blanco y voz grave. Se la busca viva por esconder en su molino a los de la palma de ceniza.",
    ["Los arrieros dicen que en su molino come cualquiera y no se pregunta.", "Una vecina que le debe dinero fue quien la delató.", "El registro de diezmos muestra que molía gratis para media comarca desde la última quema."],
    "NO lo merece: da de comer a quien llega, palma o no palma. La delató quien le debía dinero."),
  c("M04", "Rodrigo Ferro", "el Descampanado", "incendiar templos en nombre de la palma de ceniza", "brujeria", "Velmora", "Aldenmar", "las fosas extramuros", 3, 320, 190, "marn",
    "Antiguo fundidor, alto, sordo de tanto bronce, con el antebrazo quemado. Prende templos y deja la palma de ceniza en el muro.",
    ["Dicen que avisa antes a voces para que no quede nadie dentro.", "En el último incendio murió un anciano que no lo oyó.", "Los archivos sitúan su antiguo taller junto a las fosas: fundía campanas hasta que la Inquisición se lo cerró."],
    "Cree que no mata a nadie. Enseñarle el nombre del anciano lo desarma."),
  c("M05", "Sabela Quiroga", "la Escribana", "quemar el archivo de condenas y marcarlo con la palma de ceniza", "desercion", "Velmora", "Aldenmar", "el puerto de Aldenmar", 4, 700, 420, "marn",
    "Mujer menuda, anteojos remendados, dedos de tinta. Fue escribana de la Llama Gris; quemó el archivo de condenas y dejó la palma de ceniza en la mesa.",
    ["En el puerto dicen que ardieron cientos de nombres que esperaban pira.", "Un escribano cuenta que se llevó un legajo antes de prender el resto.", "El inventario muestra que faltan justo las sentencias firmadas sin juicio."],
    "Dudoso: quemando el archivo salvó a muchos condenados, y el legajo que guarda hunde a quien firma este cartel."),
  c("M06", "Gaspar Umbría", "Sin Rezo", "asesinato de inquisidores al frente de los de la palma de ceniza", "asesinato_inquisidor", "Velmora", "La Marca Hueca", "un castillo sin techo de la Marca", 5, 1500, 900, "crane",
    "Hombre enorme de barba gris, una cicatriz le parte los labios. Mató a tres inquisidores; deja la palma de ceniza sobre los cuerpos.",
    ["Los labriegos dicen que no toca a quien no lleva el sello.", "Cuentan que antes era verdugo, y de los buenos.", "Las actas anotan que renunció el día que le llevaron a la pira a su propia sobrina."],
    "Es un asesino, y lo seguirá siendo. Fue verdugo de la Llama: sabe cosas que la Inquisición no quiere oídas."),
  // ---- Califato (aduanas y caravanas)
  c("M07", "Yazid al-Mirr", "el Mellado", "estropear sal de rito con la señal de la palma", "contrabando", "Califato", R_CALIFATO, "el Puerto de las Salinas", 1, 55, 30, "sal",
    "Cargador joven al que le falta un diente. Se le busca por mojar fardos de sal marcados después con la palma de ceniza.",
    ["En el puerto dicen que cobra poco y nunca sabe de dónde viene el dinero.", "Un estibador jura que la sal ya venía mojada de la bodega.", "Los albaranes muestran que el armador cobró el seguro de esos mismos fardos."],
    "Acusado de más: parte de la sal la mojó su patrón para cobrar el seguro."),
  c("M08", "Safiya Durrani", "la Encalada", "asaltar caravanas y dejar la palma de ceniza", "contrabando", "Califato", R_CALIFATO, "las Dunas de huesos", 3, 350, 210, "caravanas",
    "Guía alta, con la cara blanqueada de cal contra el sol. Asalta caravanas del Califa con los de la palma de ceniza.",
    ["Los camelleros dicen que deja agua suficiente a quien se rinde.", "Cuentan que solo abre ciertos fardos y quema los demás.", "Los registros de la aduana anotan que fue guía del Califa hasta que una caravana suya quedó sin escolta."],
    "Perdió a los suyos porque la aduana retiró la escolta para ahorrar. Faris firmó la orden."),
  c("M09", "Bashir el-Tawil", "el Largo", "matar guardias del Califa bajo la palma de ceniza", "culto_prohibido", "Califato", R_CALIFATO, "el Mercado negro del Califato", 4, 800, 480, "sal",
    "Hombre altísimo y encorvado que habla muy bajo. Degolló a cuatro guardias de la sal y pintó la palma de ceniza en su puesto.",
    ["En el caravasar dicen que paga sus tragos y los de la mesa de al lado.", "Dicen que esos guardias vendían presos a los esclavistas.", "Un libro de cuentas del mercado negro anota pagos a ese puesto por cada cautivo entregado."],
    "Lo que se cuenta de los guardias es cierto. Él tampoco distinguió: uno de los cuatro llevaba dos días en el puesto."),
  // ---- Skandia (los jarls)
  c("M10", "Asta Korsdottir", "Sin Brindis", "arrasar un altar y dejar la palma de ceniza", "culto_prohibido", "Skandia", R_SKANDIA, "el Puerto de Skandia", 2, 150, 90, "ragnhild",
    "Mujer joven de pelo trasquilado. Volcó el altar de una casa larga y estampó la palma de ceniza en el poste del jarl.",
    ["En la taberna dicen que su padre murió en un holmgang que nadie creyó limpio.", "Cuentan que tiene quien la esconda en cada cala.", "La saga de la casa omite a su padre: alguien mandó borrarlo."],
    "Volcó un altar vacío. El jarl quiere su cabeza porque el holmgang de su padre lo amañó su sobrino."),
  c("M11", "Brandr Hollin", "Lengua Fría", "envenenar el hidromiel de un juramento, por la palma de ceniza", "brujeria", "Skandia", R_SKANDIA, "la Fortaleza del estrecho", 3, 300, 180, "ulf",
    "Escanciador rubio, muy cortés, con los dedos azulados de preparar mezclas. Juró por la palma de ceniza que nadie más juraría en falso.",
    ["Los marineros dicen que el hidromiel no mató a nadie: solo los tuvo tres días sin voz.", "Dicen que el juramento de aquella noche era para saquear una aldea aliada.", "El registro de la fortaleza anota que las naves no salieron y la aldea sigue en pie."],
    "Su «crimen» evitó una matanza. Ulf lo sabe."),
  c("M12", "Hroald Peñasco", "el Rompealtares", "quemar casas de juramento con la palma de ceniza", "culto_prohibido", "Skandia", R_SKANDIA, "la isla oeste", 5, 1400, 850, "ragnhild",
    "Gigantón tuerto con trenzas quemadas. Ha prendido casas de juramento en tres islas; deja la palma de ceniza en el umbral.",
    ["Dicen que fue el primero en saltar de cada barco, antes de cambiar.", "Cuentan que en la última casa que quemó había gente dormida.", "Las muescas de un astillero lo dan por muerto hace años junto a toda su tripulación."],
    "Peligroso de verdad: ya no le importa quién duerma dentro."),
];
export const cartelMano = (id: string): CartelMano | undefined => CARTELES_MANO.find((x) => x.id === id);
/** Nivel real desde el que puede aparecer un cartel de cada peligro. */
export const NIVEL_CARTEL = [1, 3, 5, 9, 13] as const;
