// Armaduras y armas: lo que llevas puesto decide si un golpe atraviesa y cuánto
// daño frena. Cada pieza protege unas regiones y frena distinto el
// corte, la punta y el golpe contundente; cada arma penetra distinto. Un cuchillo
// lanzado al azar no pasa una coraza; una maza hace más daño a través de ella.
import type { Personaje } from "./estado.js";
import { tirar } from "./dados.js";

export const UBICACIONES = ["cabeza", "cuello", "torso", "abdomen", "brazo izquierdo", "brazo derecho", "pierna izquierda", "pierna derecha"] as const;
export type Ubicacion = (typeof UBICACIONES)[number];
const TABLA_UBICACION: [number, Ubicacion][] = [
  [1, "cabeza"], [2, "cuello"], [6, "torso"], [9, "abdomen"], [11, "brazo izquierdo"], [13, "brazo derecho"], [16, "pierna izquierda"], [20, "pierna derecha"],
];
/** Tira en qué parte del cuerpo cae un golpe (decide qué pieza de armadura lo frena). */
export function tirarUbicacion(): Ubicacion {
  const d = tirar("1d20").total;
  return TABLA_UBICACION.find(([max]) => d <= max)![1];
}

export const TIPOS_DANO_ARMADURA = ["corte", "punta", "contundente"] as const;
export type TipoDanoArmadura = (typeof TIPOS_DANO_ARMADURA)[number];
type Prot = Record<TipoDanoArmadura, number>;

type Region = "cabeza" | "cuello" | "torso" | "abdomen" | "brazos" | "piernas";
const TODO: Region[] = ["cabeza", "cuello", "torso", "abdomen", "brazos", "piernas"];

interface Pieza {
  nombre: string;
  regiones: Region[];
  metal: boolean;
  prot: Prot;
}

/** Piezas de armadura (y pieles naturales de criaturas). */
export const PIEZAS: Record<string, Pieza> = {
  gambeson: { nombre: "gambesón", regiones: ["torso", "abdomen", "brazos"], metal: false, prot: { corte: 4, punta: 2, contundente: 2 } },
  cuero: { nombre: "armadura de cuero", regiones: ["torso", "abdomen", "brazos"], metal: false, prot: { corte: 1, punta: 1, contundente: 1 } },
  cuero_endurecido: { nombre: "cuero endurecido o tachonado", regiones: ["torso", "abdomen"], metal: false, prot: { corte: 2, punta: 2, contundente: 1 } },
  pieles: { nombre: "pieles", regiones: ["torso", "abdomen", "brazos"], metal: false, prot: { corte: 1, punta: 0, contundente: 1 } },
  cota_malla: { nombre: "cota de malla", regiones: ["torso", "abdomen", "brazos"], metal: true, prot: { corte: 5, punta: 3, contundente: 0 } },
  loriga: { nombre: "loriga larga de malla", regiones: ["torso", "abdomen", "brazos", "piernas"], metal: true, prot: { corte: 5, punta: 3, contundente: 0 } },
  almofar: { nombre: "almófar de malla", regiones: ["cabeza", "cuello"], metal: true, prot: { corte: 5, punta: 3, contundente: 0 } },
  escamas: { nombre: "armadura de escamas", regiones: ["torso", "abdomen", "brazos"], metal: true, prot: { corte: 4, punta: 3, contundente: 1 } },
  brigantina: { nombre: "brigantina", regiones: ["torso", "abdomen"], metal: true, prot: { corte: 5, punta: 4, contundente: 2 } },
  coraza: { nombre: "coraza (peto y espaldar)", regiones: ["torso", "abdomen"], metal: true, prot: { corte: 8, punta: 6, contundente: 3 } },
  brazales: { nombre: "brazales de placas", regiones: ["brazos"], metal: true, prot: { corte: 8, punta: 6, contundente: 2 } },
  grebas: { nombre: "grebas y quijotes", regiones: ["piernas"], metal: true, prot: { corte: 8, punta: 6, contundente: 2 } },
  yelmo: { nombre: "yelmo", regiones: ["cabeza"], metal: true, prot: { corte: 8, punta: 6, contundente: 2 } },
  gorjal: { nombre: "gorjal", regiones: ["cuello"], metal: true, prot: { corte: 8, punta: 6, contundente: 2 } },
  placas_completas: { nombre: "armadura de placas completa", regiones: TODO, metal: true, prot: { corte: 8, punta: 6, contundente: 3 } },
  // Naturales
  pellejo: { nombre: "pellejo grueso", regiones: TODO, metal: false, prot: { corte: 1, punta: 1, contundente: 1 } },
  escamas_naturales: { nombre: "escamas", regiones: TODO, metal: true, prot: { corte: 4, punta: 3, contundente: 1 } },
  piedra: { nombre: "cuerpo de piedra", regiones: TODO, metal: false, prot: { corte: 5, punta: 4, contundente: 1 } },
  hueso: { nombre: "cuerpo de hueso", regiones: TODO, metal: false, prot: { corte: 2, punta: 4, contundente: -2 } },
  // Armaduras especiales de clase (reforma de armaduras, docs/ARMADURAS.md): pieles y ropa de penitente. Sin metal, sin desventaja de Sigilo; solo cuentan para su clase
  // (para las demás son ropa) y solo en partidas con `reglas_armadura`. Protección modesta (ninguna se acerca a la coraza 8/6/3).
  pieles_ceniza: { nombre: "pieles curtidas con ceniza", regiones: ["torso", "abdomen", "brazos"], metal: false, prot: { corte: 3, punta: 2, contundente: 3 } },
  capucha_trofeo: { nombre: "capucha de trofeo de caza", regiones: ["cabeza", "cuello"], metal: false, prot: { corte: 3, punta: 3, contundente: 2 } },
  calzas_ceniza: { nombre: "calzas de cuero ceniciento", regiones: ["piernas"], metal: false, prot: { corte: 3, punta: 2, contundente: 3 } },
  habito_penitente: { nombre: "hábito de penitente", regiones: ["torso", "abdomen", "brazos", "piernas"], metal: false, prot: { corte: 2, punta: 2, contundente: 2 } },
  vendajes_sangre: { nombre: "vendajes de sangre", regiones: ["torso", "abdomen", "brazos"], metal: false, prot: { corte: 3, punta: 3, contundente: 3 } },
  cilicio_haema: { nombre: "cilicio de Haema", regiones: ["torso", "abdomen"], metal: false, prot: { corte: 5, punta: 4, contundente: 2 } },
  // Cicatrices de la penitencia (Flagelante): protección física natural por región, 2 / 3 / 4 según el nivel; las añade armaduraPuesta, no se llevan.
  cicatrices: { nombre: "cicatrices de la penitencia", regiones: TODO, metal: false, prot: { corte: 2, punta: 2, contundente: 2 } },
  cicatrices_2: { nombre: "cicatrices de la penitencia", regiones: TODO, metal: false, prot: { corte: 3, punta: 3, contundente: 3 } },
  cicatrices_3: { nombre: "cicatrices de la penitencia", regiones: TODO, metal: false, prot: { corte: 4, punta: 4, contundente: 4 } },
};
export const NOMBRES_PIEZAS = Object.keys(PIEZAS) as [string, ...string[]];

interface Arma {
  nombre: string;
  patron: RegExp;
  tipo: TipoDanoArmadura;
  /** Resta a la protección (negativa si el arma es ligera contra el metal). */
  penetracion: number;
  /** Las armas pensadas para romper (mazas, martillos) agravan la herida. */
  brutal?: number;
}

/** Armas conocidas, de más específica a más genérica. */
export const ARMAS: Arma[] = [
  { nombre: "pico de guerra", patron: /pico de (guerra|cuervo)|martillo de pico/i, tipo: "punta", penetracion: 4 },
  { nombre: "misericordia o estoque", patron: /misericordia|estoque|rapier|punzón/i, tipo: "punta", penetracion: 2 },
  { nombre: "virote de ballesta", patron: /virote|ballesta/i, tipo: "punta", penetracion: 2 },
  { nombre: "martillo de guerra", patron: /martillo/i, tipo: "contundente", penetracion: 2, brutal: 2 },
  { nombre: "maza", patron: /maza|lucero|mangual|mayal|clava/i, tipo: "contundente", penetracion: 1, brutal: 2 },
  { nombre: "garrote", patron: /garrote|porra|bast[oó]n|cayado|pu[ñn]o|patada|cabezazo|culatazo/i, tipo: "contundente", penetracion: 0, brutal: 1 },
  { nombre: "golpe de cola", patron: /^golpe de cola$/i, tipo: "contundente", penetracion: 0, brutal: 1 }, // la cola del Draconiano (las criaturas con «Cola» siguen siendo golpe de gigante)
  { nombre: "golpe de gigante", patron: /roca|pisot|cola|aplast|embest|coletazo|pu[ñn]o de hueso/i, tipo: "contundente", penetracion: 2, brutal: 2 },
  { nombre: "sierra de huesos", patron: /sierra de huesos/i, tipo: "corte", penetracion: 0 },
  { nombre: "daga o cuchillo", patron: /daga|cuchill|pu[ñn]al|navaja|cuchilla|estilete|kunai/i, tipo: "punta", penetracion: -1 },
  { nombre: "cadenas", patron: /cadenas?\b/i, tipo: "contundente", penetracion: 0, brutal: 1 },
  { nombre: "shotel", patron: /shotel|espada curva|hoz de combate/i, tipo: "corte", penetracion: 1 },
  { nombre: "estaca", patron: /estaca/i, tipo: "punta", penetracion: 0 },
  { nombre: "urumi", patron: /urumi|espada.l[aá]tigo/i, tipo: "corte", penetracion: 1 },
  { nombre: "látigo de metal", patron: /l[aá]tigo de (metal|eslabones|acero|cadena)|cadena de cazador/i, tipo: "corte", penetracion: 0 },
  { nombre: "chuzo de abordaje", patron: /chuzo/i, tipo: "punta", penetracion: 1 },
  { nombre: "hacha de abordaje", patron: /hacha de abordaje/i, tipo: "corte", penetracion: 1 },
  { nombre: "sable de abordaje", patron: /(sable|alfanje) de abordaje/i, tipo: "corte", penetracion: 0 },
  { nombre: "hacha pesada", patron: /hacha (a dos manos|de guerra|grande)|gran hacha|guada[ñn]a|alabarda|bisarma/i, tipo: "corte", penetracion: 2 },
  { nombre: "hacha", patron: /hacha|hachuela/i, tipo: "corte", penetracion: 1 },
  { nombre: "espadón", patron: /espad[oó]n|mandoble|espada a dos manos|montante/i, tipo: "corte", penetracion: 1 },
  { nombre: "espada", patron: /espada|sable|alfanje|falcata|cimitarra|filo/i, tipo: "corte", penetracion: 0 },
  { nombre: "lanza", patron: /lanza|pica|jabalina|venablo|tridente|horca/i, tipo: "punta", penetracion: 1 },
  { nombre: "flecha", patron: /flecha|arco|dardo|cerbatana/i, tipo: "punta", penetracion: 0 },
  { nombre: "colmillos", patron: /mordisco|colmillo|picotazo|aguij/i, tipo: "punta", penetracion: 0 },
  { nombre: "garras", patron: /garra|zarpa|u[ñn]as|flagelo|l[aá]tigo/i, tipo: "corte", penetracion: 0 },
];

export function reconocerArma(texto?: string): Arma | undefined {
  return texto ? ARMAS.find((a) => a.patron.test(texto)) : undefined;
}

/** Armaduras especiales de clase por su nombre en el inventario (solo partidas con las reglas nuevas): pieza → patrón. */
export const PATRON_ESPECIAL: Record<string, RegExp> = {
  pieles_ceniza: /pieles (curtidas )?(con|de) ceniza/i,
  capucha_trofeo: /capucha de trofeo/i,
  calzas_ceniza: /calzas de cuero ceniciento/i,
  habito_penitente: /h[aá]bito de penitente/i,
  vendajes_sangre: /vendajes de sangre/i,
  cilicio_haema: /cilicio de haema/i,
};

/** Piezas que se deducen de un texto de inventario (en minúsculas por dentro; con `nuevas`, también las armaduras especiales de clase). */
export function deducirPiezas(texto: string, nuevas = false): string[] {
  let inv = texto.toLowerCase();
  const piezas: string[] = [];
  if (nuevas) for (const [k, re] of Object.entries(PATRON_ESPECIAL)) if (re.test(inv)) { piezas.push(k); inv = inv.replace(new RegExp(re.source, "gi"), " "); } // el nombre de la pieza especial no dispara las genéricas («pieles»)
  if (/placas completas|armadura de placas|arnés/.test(inv)) piezas.push("placas_completas", "gambeson");
  else {
    if (/coraza(?! de escamas)|peto/.test(inv)) piezas.push("coraza");
    if (/brigantina/.test(inv)) piezas.push("brigantina");
    if (/loriga/.test(inv)) piezas.push("loriga");
    else if (/cota de malla|camisote/.test(inv)) piezas.push("cota_malla");
    if (/escamas/.test(inv)) piezas.push("escamas");
    if (/gambes|acolchad|perpunte/.test(inv) || piezas.some((x) => ["cota_malla", "loriga", "coraza", "escamas"].includes(x))) piezas.push("gambeson");
    if (/cuero (tachonado|endurecido|hervido)/.test(inv)) piezas.push("cuero_endurecido");
    else if (/armadura de cuero|jub[oó]n de cuero/.test(inv)) piezas.push("cuero");
    if (/pieles/.test(inv)) piezas.push("pieles");
    if (/yelmo|casco|bacinete|celada/.test(inv)) piezas.push("yelmo");
    if (/alm[oó]far/.test(inv)) piezas.push("almofar");
    if (/gorjal/.test(inv)) piezas.push("gorjal");
    if (/brazales/.test(inv)) piezas.push("brazales");
    if (/grebas/.test(inv)) piezas.push("grebas");
  }
  return [...new Set(piezas)];
}

/** Piezas que lleva un PJ: las de su ficha o, si no tiene, las deducidas de su inventario. (Lo que CUENTA para su clase lo decide `armaduraPuesta`, armadura_clase_base.ts.) */
export function armaduraDe(p: Personaje): { piezas: string[]; deducida: boolean } {
  if (p.armadura) return { piezas: p.armadura, deducida: false };
  return { piezas: deducirPiezas(p.inventario.join(" | "), (p.reglas_armadura ?? 0) >= 1), deducida: true };
}

export function regionDe(u: Ubicacion): Region {
  if (u.startsWith("brazo")) return "brazos";
  if (u.startsWith("pierna")) return "piernas";
  return u as Region;
}

export interface Proteccion {
  valor: number;
  piezas: string[];
}

/** Protección en una región contra un tipo de daño: la mejor capa más la mitad de la segunda. */
export function proteccion(piezas: string[], region: Region, tipo: TipoDanoArmadura, soloBlandas = false): Proteccion {
  const capas = piezas
    .map((k) => PIEZAS[k])
    .filter((x): x is Pieza => !!x && x.regiones.includes(region) && (!soloBlandas || !x.metal))
    .sort((a, b) => b.prot[tipo] - a.prot[tipo]);
  if (!capas.length) return { valor: 0, piezas: [] };
  const primera = capas[0].prot[tipo];
  const segunda = capas[1] ? Math.max(0, Math.floor(capas[1].prot[tipo] / 2)) : 0;
  return { valor: primera + segunda, piezas: capas.slice(0, 2).map((c) => c.nombre) };
}

export const textoArmadura = (piezas: string[]) => piezas.map((k) => PIEZAS[k]?.nombre ?? k).join(", ");

export const REGLAS_ARMADURA = `## Armaduras y armas (las aplica atacar)
- La CA decide si te tocan; la armadura decide si el golpe ATRAVIESA. Cada golpe cae en una región (se tira, o la eliges con apuntar) y la protección de esa región se resta al daño según el tipo: corte, punta o contundente.
- Protección por pieza (corte/punta/contundente; regiones): ${Object.entries(PIEZAS).map(([k, p]) => `${k} ${p.prot.corte}/${p.prot.punta}/${p.prot.contundente} (${p.regiones.length === 6 ? "todo" : p.regiones.join(", ")})`).join("; ")}. Varias capas: la mejor más la mitad de la segunda. La malla se lleva siempre sobre gambesón.
- Armas (se reconocen por el nombre del arma o del ataque, o pasa tipo_dano): ${ARMAS.map((a) => `${a.nombre} ${a.tipo}${a.penetracion ? ` pen ${a.penetracion > 0 ? "+" : ""}${a.penetracion}` : ""}${a.brutal ? ` brutal +${a.brutal}` : ""}`).join("; ")}. La penetración resta protección (las dagas, ligeras, la suman contra el metal).
- Si el golpe no atraviesa, no hay daño ni herida. Si atraviesa, la protección que quede rebaja la gravedad de la herida; las armas brutales (mazas, martillos) la agravan aunque haya placas.
- apuntar: una región concreta (−2; cabeza o cuello −4) o "hueco" (buscar las juntas de la armadura con una daga o un estoque: −6 recluta, −5 curtido, −4 veterano, −3 leyenda): en un hueco el metal no cuenta y la herida es más grave.
- Los PJ llevan su armadura en la ficha (armadura en guardar_personaje y modificar_personaje); si falta, se deduce del inventario. Los PNJ, en pnj.armadura; las criaturas, en blindaje (escamas, pellejo, hueso: las mazas destrozan a los esqueletos).`;
