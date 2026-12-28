// Equipamiento y botín: armas, armaduras, accesorios y viales, con calidades
// desde lo defectuoso hasta las reliquias. Lo maldito se oculta a los jugadores.
import { tirar } from "./dados.js";
import type { Partida } from "./estado.js";
import { APARIENCIA } from "./behelit.js";
import { CATALIZADORES } from "./magia.js";
import { VIALES, type NombreVial } from "./viales.js";
import { precioEquipo } from "./tesoro.js";
import { CLASES } from "./mundo.js";
import { ENCANTAMIENTOS_RESISTENTES, MATERIALES_RESISTENTES, PUNTOS_LEVE } from "./resistencia_objeto.js";
import { ARMADURAS_CATALOGO } from "./armaduras_catalogo.js";

export const CALIDADES_OBJETO = ["defectuoso", "normal", "de calidad", "encantado", "maldito", "reliquia", "legendario"] as const;
export type CalidadObjeto = (typeof CALIDADES_OBJETO)[number];
export const ORIGENES = ["compra", "saqueo", "hallazgo", "jefe"] as const;
export type Origen = (typeof ORIGENES)[number];

export interface Objeto {
  id: string;
  /** Lo que ven los jugadores. */
  nombre: string;
  calidad: CalidadObjeto;
  /** Descripción de lo que parece. */
  apariencia: string;
  /** La verdad completa (con la maldición, si la hay). Solo para el DM. */
  verdad: string;
  precio: number;
  identificado: boolean;
}

type Clase = "arma" | "armadura" | "accesorio";
export interface Base {
  nombre: string;
  clase: Clase;
  detalle: string;
  precio: number;
}

export const BASES: Base[] = [
  { nombre: "Daga", clase: "arma", detalle: "1d4 perforante, sutil, arrojadiza", precio: 2 },
  { nombre: "Espada corta", clase: "arma", detalle: "1d6 perforante, sutil", precio: 10 },
  { nombre: "Sable de abordaje", clase: "arma", detalle: "1d8 cortante, sutil, ligera (hoja corta y curva hecha para cubiertas atestadas: ventaja en una nave)", precio: 20 },
  { nombre: "Honda", clase: "arma", detalle: "1d4 contundente, ligera, munición, 9/36 m (el arma del juglar y del pastor)", precio: 1 },
  { nombre: "Hacha de abordaje", clase: "arma", detalle: "1d8 cortante, ligera (corta cabos y huesos; ventaja en una nave)", precio: 12 },
  { nombre: "Chuzo de abordaje", clase: "arma", detalle: "1d8 perforante, alcance, dos manos (lanza corta para rechazar abordajes; ventaja en una nave)", precio: 8 },
  { nombre: "Espada larga", clase: "arma", detalle: "1d8 cortante (1d10 a dos manos)", precio: 15 },
  { nombre: "Estoque", clase: "arma", detalle: "1d8 perforante, sutil", precio: 25 },
  { nombre: "Shotel", clase: "arma", detalle: "1d6 cortante, sutil (hoja doblemente curva que rodea escudos); se lleva en pareja", precio: 30 },
  { nombre: "Látigo de metal", clase: "arma", detalle: "1d6 cortante, sutil, alcance 3 m (eslabones de acero que desgarran)", precio: 20 },
  { nombre: "Urumi", clase: "arma", detalle: "1d8 cortante, sutil, alcance 3 m (espada-látigo de láminas de acero flexibles; arma de los veteranos de la orden)", precio: 90 },
  { nombre: "Hacha de mano", clase: "arma", detalle: "1d6 cortante, arrojadiza", precio: 5 },
  { nombre: "Hacha a dos manos", clase: "arma", detalle: "1d12 cortante, pesada", precio: 30 },
  { nombre: "Martillo de guerra", clase: "arma", detalle: "1d8 contundente (1d10 a dos manos)", precio: 15 },
  { nombre: "Mangual", clase: "arma", detalle: "1d8 contundente", precio: 10 },
  { nombre: "Lanza", clase: "arma", detalle: "1d6 perforante, arrojadiza", precio: 1 },
  { nombre: "Alabarda", clase: "arma", detalle: "1d10 cortante, pesada, alcance", precio: 20 },
  { nombre: "Guadaña de guerra", clase: "arma", detalle: "1d10 cortante, pesada, alcance", precio: 20 },
  { nombre: "Ballesta ligera", clase: "arma", detalle: "1d8 perforante, 24/96 m", precio: 25 },
  { nombre: "Ballesta pesada", clase: "arma", detalle: "1d10 perforante, 30/120 m, pesada", precio: 50 },
  { nombre: "Arco largo", clase: "arma", detalle: "1d8 perforante, 45/180 m", precio: 50 },
  ...ARMADURAS_CATALOGO,
  { nombre: "Anillo", clase: "accesorio", detalle: "anillo de hierro ennegrecido", precio: 5 },
  { nombre: "Amuleto", clase: "accesorio", detalle: "amuleto con un hueso tallado", precio: 5 },
  { nombre: "Capa", clase: "accesorio", detalle: "capa de lana gris", precio: 2 },
  { nombre: "Yelmo", clase: "accesorio", detalle: "yelmo abollado", precio: 10 },
  { nombre: "Guanteletes", clase: "accesorio", detalle: "guanteletes de cuero y acero", precio: 8 },
];

/** Armadura especial de clase (reforma de armaduras, docs/ARMADURAS.md): solo cuenta para su clase; para las demás es ropa sin efecto. No lleva desventaja de Sigilo ni suma CA: protege por región (PIEZAS de armadura.ts). */
export interface BaseEspecial extends Base { para: string; pieza: string; rareza: "común" | "poco común" | "rara" }
export const ARMADURAS_ESPECIALES: BaseEspecial[] = [
  { nombre: "Pieles de ceniza", clase: "armadura", para: "Berserker de Ceniza", pieza: "pieles_ceniza", rareza: "común", precio: 45, detalle: "pieles curtidas con ceniza (torso, abdomen y brazos 3/2/3); armadura especial del Berserker: no anula su Defensa sin armadura, sin desventaja de Sigilo" },
  { nombre: "Capucha de trofeo de caza", clase: "armadura", para: "Berserker de Ceniza", pieza: "capucha_trofeo", rareza: "poco común", precio: 70, detalle: "cráneo y piel de una pieza grande (cabeza y cuello 3/3/2); armadura especial del Berserker, sin desventaja de Sigilo" },
  { nombre: "Calzas de cuero ceniciento", clase: "armadura", para: "Berserker de Ceniza", pieza: "calzas_ceniza", rareza: "común", precio: 35, detalle: "cuero curtido con ceniza (piernas 3/2/3); armadura especial del Berserker, sin desventaja de Sigilo" },
  { nombre: "Hábito de penitente", clase: "armadura", para: "Flagelante", pieza: "habito_penitente", rareza: "común", precio: 20, detalle: "hábito ritual de lana basta (cuerpo salvo la cabeza 2/2/2); armadura especial del Flagelante, sin desventaja de Sigilo" },
  { nombre: "Vendajes de sangre", clase: "armadura", para: "Flagelante", pieza: "vendajes_sangre", rareza: "poco común", precio: 60, detalle: "vendas y sudario de penitente empapados de sangre ritual (torso, abdomen y brazos 3/3/3); armadura especial del Flagelante, sin desventaja de Sigilo" },
  { nombre: "Cilicio de Haema", clase: "armadura", para: "Flagelante", pieza: "cilicio_haema", rareza: "rara", precio: 150, detalle: "cilicio de cuerda y púas que se lleva sobre la piel (torso y abdomen 5/4/2); armadura especial del Flagelante, sin desventaja de Sigilo" },
];

const ENCANTAMIENTOS: Record<Clase, [string, string][]> = {
  arma: [
    ["+1", "+1 a ataque y daño"],
    ["+2", "+2 a ataque y daño"],
    ["de llama gris", "+1d6 de fuego al impactar"],
    ["de plata y sal", "+1d8 contra no-muertos e ignora su resistencia"],
    ["sedienta", "al matar a una criatura recuperas 1d8 PV"],
    ["de escarcha", "+1d4 de frío y el objetivo pierde 3 m de velocidad"],
    ["hiriente", "sus críticos infligen herida con causa golpe_masivo"],
    ["retornante", "vuelve a tu mano tras lanzarla"],
    ["degolladora", "con 20 natural contra una criatura que no sea jefe: CON CD 15 o muere"],
  ],
  armadura: [
    ["+1", "+1 a la CA"],
    ["+2", "+2 a la CA"],
    ...ENCANTAMIENTOS_RESISTENTES.filter((x) => x.clase === "armadura").map((x): [string, string] => [x.nombre, `${x.texto} (la mitad del daño de ese tipo; no se suma a otra resistencia al mismo tipo)`]),
    ["silenciosa", "sin desventaja en Sigilo"],
    ["del vigía", "no puedes ser sorprendido"],
    ["de sutura", "las hemorragias que sufre se detienen solas a los 3 asaltos"],
  ],
  accesorio: [
    ["del latido", "ventaja en salvaciones contra muerte"],
    ["de sangre firme", "ventaja en las salvaciones contra muerte mientras sangra"],
    ["de niebla", "ventaja en Sigilo en penumbra"],
    ["del juez", "ventaja contra quedar hechizado o asustado"],
    ["del herrero", "+1 FUE (máx. 20)"],
    ["de sal", "+2 en las salvaciones contra enfermedades"],
    ["del ojo muerto", "ves en oscuridad mágica a 18 m"],
    ...ENCANTAMIENTOS_RESISTENTES.filter((x) => x.clase === "accesorio").map((x): [string, string] => [x.nombre, `${x.texto} (la mitad del daño de ese tipo; no se suma a otra resistencia al mismo tipo)`]),
  ],
};

const MALDICIONES: string[] = [
  "Hambre de sangre: cada amanecer, salvación de SAB CD 13 o debe herir a alguien antes del anochecer; si no, 1 nivel de agotamiento",
  "Atadura: no puede soltarlo ni deshacerse de él sin un rito de las Hermanas o de la Inquisición",
  "Susurros: cuando cae a 0 PV, el objeto le ofrece levantarse… a cambio de algo (el DM decide qué)",
  "Herida que no cierra: la Medicina no basta para detener sus hemorragias (solo el vendaje o la magia)",
  "Traición: con un 1 natural en un ataque, golpea a un aliado adyacente",
  "Ceniza: gana 1 de Ceniza por cada semana que lo lleve",
  "Vínculo de la Corte: los vampiros de la Corte Pálida siempre saben dónde está",
  "Sangre abierta: tras cada combate, salvación de CON CD 12 o vuelve a sangrar (hemorragia)",
  "Mal agüero: desventaja en las salvaciones contra muerte",
  "Rostro robado: poco a poco su cara se parece a la del anterior dueño, que murió de forma horrible",
];

const PODERES_RELIQUIA: string[] = [
  "Lágrima del dios: una vez al día, baja una herida dos niveles de gravedad (+1 de Ceniza)",
  "Grito del dios: una vez al día, todas las criaturas a 9 m hacen SAB CD 15 o quedan asustadas 1 minuto",
  "Hueso del Juez: los ataques del portador ignoran resistencias e inmunidades al daño",
  "Corazón de ceniza: si el portador muere, se levanta en el siguiente asalto con 1 PV (una vez; +3 de Ceniza)",
  "Mirada del dios: una vez al día, conoce la debilidad principal de una criatura que vea",
];

/** Armas legendarias: únicas en toda la campaña. Todas protegen frente al Eclipse (+5 y ventaja). */
export const LEGENDARIAS: { nombre: string; descripcion: string }[] = [
  {
    nombre: "Colmillo de Hierro",
    descripcion:
      "Un espadón descomunal, más losa de hierro que espada (2d8 cortante, pesada, a dos manos, FUE 17 o desventaja). +2 a ataque y daño; +2d8 contra demonios, apóstoles y no-muertos. Forjado con el hierro de las cadenas que ataron a un dios: los apóstoles lo temen. Su filo corta el alma: el daño que hace a no-muertos y a criaturas de la Podre no lo recupera ninguna regeneración, y lo que cae bajo él no se levanta ni se rehace. Es el arma capaz de destruir de verdad a la Madre de los Hambrientos",
  },
  {
    nombre: "Lanza de la Primera Llama",
    descripcion:
      "Lanza de asta negra cuya punta arde sin consumirse (1d10 perforante + 2d6 fuego, alcance). +3 a ataque y daño. Una vez al día, su llama hiere también a lo incorpóreo y a lo que no puede ser herido",
  },
  {
    nombre: "Escudo de Aldren el Fiel",
    descripcion:
      "Escudo de roble y hierro con mil muescas. +3 a la CA; los aliados adyacentes ganan +2 a sus salvaciones. Una vez al día, su portador puede recibir en lugar de un aliado un ataque o una habilidad que lo habría matado",
  },
  {
    nombre: "Daga del Último Rito",
    descripcion:
      "Daga de hueso blanco que usaban los sacerdotes para cerrar los ojos de los dioses (1d4 perforante, sutil). +3 a ataque y daño. Una vez al día, corta un hilo del destino: anula una profecía, un presagio o una condición mágica",
  },
  {
    nombre: "Martillo del Herrero Ciego",
    descripcion:
      "Martillo de guerra cuyo golpe resuena como una campana (1d10 contundente + 1d10 trueno). +2 a ataque y daño. Su sonido rompe las ilusiones y obliga a los cambiaformas a mostrar su forma verdadera (CAR CD 17)",
  },
];

const TABLAS: Record<Origen, [number, CalidadObjeto][]> = {
  compra: [[15, "defectuoso"], [80, "normal"], [95, "de calidad"], [99, "encantado"], [100, "maldito"]],
  saqueo: [[35, "defectuoso"], [80, "normal"], [90, "de calidad"], [96, "encantado"], [100, "maldito"]],
  hallazgo: [[15, "defectuoso"], [50, "normal"], [65, "de calidad"], [85, "encantado"], [97, "maldito"], [100, "reliquia"]],
  jefe: [[10, "de calidad"], [60, "encantado"], [80, "maldito"], [98, "reliquia"], [100, "legendario"]],
};

/** Calidad del equipo de un SAQUEO común según el peligro (propuesta): lo mágico (encantado + maldito) es ≈0 % en P1-2, 5 % en P3, 12 % en P4 y 25 % en P5. */
const SAQUEO_PELIGRO: Record<1 | 2 | 3 | 4 | 5, [number, CalidadObjeto][]> = {
  1: [[35, "defectuoso"], [90, "normal"], [100, "de calidad"]],
  2: [[30, "defectuoso"], [85, "normal"], [100, "de calidad"]],
  3: [[25, "defectuoso"], [75, "normal"], [95, "de calidad"], [98, "encantado"], [100, "maldito"]],
  4: [[20, "defectuoso"], [62, "normal"], [88, "de calidad"], [96, "encantado"], [100, "maldito"]],
  5: [[10, "defectuoso"], [40, "normal"], [75, "de calidad"], [92, "encantado"], [100, "maldito"]],
};

/** Calidad de un objeto de equipo. Con peligro, el saqueo usa su tabla por peligro; hallazgo y jefe conservan su tabla pero sin reliquias por debajo de P3 ni legendarias por debajo de P5 (bajan un escalón). */
export function tirarCalidad(origen: Origen, peligro?: number): CalidadObjeto {
  const d = tirar("1d100").total;
  const p = peligro === undefined ? undefined : (Math.min(5, Math.max(1, Math.round(peligro))) as 1 | 2 | 3 | 4 | 5);
  if (p && origen === "saqueo") return deTabla(SAQUEO_PELIGRO[p], d);
  let c = deTabla(TABLAS[origen], d);
  if (p && c === "legendario" && p < 5) c = p === 4 ? "reliquia" : "encantado";
  if (p && c === "reliquia" && p < 3) c = "encantado";
  return c;
}

/** Probabilidad (%) de que el botín incluya un vial, y qué vial (d100). */
export const VIALES_ORIGEN: Record<Origen, { prob: number; tabla: [number, NombreVial][] }> = {
  compra: { prob: 60, tabla: [[40, "Sangre de Santo"], [65, "Leche de Amapola Negra"], [83, "Hiel de Víbora Gris"], [100, "Esencia Clara"]] },
  saqueo: { prob: 25, tabla: [[38, "Sangre de Santo"], [66, "Leche de Amapola Negra"], [93, "Hiel de Víbora Gris"], [99, "Esencia Clara"], [100, "Ceniza Viva"]] },
  hallazgo: { prob: 35, tabla: [[38, "Sangre de Santo"], [60, "Leche de Amapola Negra"], [82, "Hiel de Víbora Gris"], [97, "Esencia Clara"], [100, "Ceniza Viva"]] },
  jefe: { prob: 70, tabla: [[45, "Sangre de Santo"], [57, "Leche de Amapola Negra"], [77, "Hiel de Víbora Gris"], [87, "Esencia Clara"], [100, "Ceniza Viva"]] },
};

const deTabla = <T>(t: [number, T][], d: number) => t.find(([max]) => d <= max)![1];
/** Elige al azar un elemento. Con uno solo no se tira dado (un `1d1` no existe); con la lista vacía es un error de datos. */
export const elegir = <T>(lista: readonly T[]): T => {
  if (!lista.length) throw new Error("elegir: lista vacía (error de datos del equipo)");
  return lista.length === 1 ? lista[0] : lista[tirar(`1d${lista.length}`).total - 1];
};

function nuevoId(partida: Partida) {
  return `O${Object.keys(partida.objetos).length + 1}`;
}

export function generarUno(partida: Partida, origen: Origen, clase?: Clase, calidadFija?: CalidadObjeto): Objeto {
  let calidad = calidadFija ?? deTabla(TABLAS[origen], tirar("1d100").total);
  if (calidad === "legendario") {
    const libres = LEGENDARIAS.filter((l) => !Object.values(partida.objetos).some((o) => o.nombre.startsWith(l.nombre)));
    if (libres.length) {
      const l = elegir(libres);
      const id = nuevoId(partida);
      const o: Objeto = { id, nombre: `${l.nombre} [${id}]`, calidad, apariencia: l.descripcion, verdad: `${l.descripcion}. LEGENDARIA: protege frente al Eclipse (+5 y ventaja).`, precio: 20000, identificado: true };
      partida.objetos[id] = o;
      return o;
    }
    calidad = "reliquia"; // ya se encontraron todas
  }
  // Reforma de armaduras: solo las partidas nuevas ven las armaduras especiales de clase en el botín y las tiendas (las antiguas, el mismo reparto de siempre); la rara, solo en hallazgos y jefes.
  const especiales: Base[] = partida.reglas_armadura ? ARMADURAS_ESPECIALES.filter((b) => b.rareza !== "rara" || origen === "hallazgo" || origen === "jefe") : [];
  const candidatos = [...BASES, ...especiales].filter((b) => (clase ? b.clase === clase : calidad !== "normal" && calidad !== "defectuoso" && calidad !== "de calidad" ? true : b.clase !== "accesorio"));
  const base = elegir(candidatos);
  const id = nuevoId(partida);
  let nombre = base.nombre;
  let apariencia = base.detalle;
  let verdad = base.detalle;
  let precio = base.precio;

  switch (calidad) {
    case "defectuoso":
      nombre += " en mal estado";
      apariencia = verdad = `${base.detalle}; ${base.clase === "arma" ? "−1 a atacar y se rompe con un 1 natural" : "−1 a la CA"}`;
      precio = Math.max(1, Math.floor(precio / 2));
      break;
    case "de calidad":
      nombre += " de buena factura";
      apariencia = verdad = `${base.detalle}; ${base.clase === "arma" ? "+1 a atacar (no mágica)" : "+1 a la CA si es armadura"}`;
      precio *= 3;
      break;
    case "encantado": {
      const [n, e] = elegir(ENCANTAMIENTOS[base.clase]);
      nombre += ` ${n}`;
      apariencia = verdad = `${base.detalle}; encantado: ${e}`;
      precio = precioEquipo(base.precio, "encantado");
      break;
    }
    case "maldito": {
      const [n, e] = elegir(ENCANTAMIENTOS[base.clase]);
      const m = elegir(MALDICIONES);
      nombre += ` ${n}`;
      apariencia = `${base.detalle}; encantado: ${e}`;
      verdad = `${apariencia}. MALDITO (oculto hasta que se descubra): ${m}`;
      precio = precioEquipo(base.precio, "maldito");
      break;
    }
    case "reliquia": {
      let [n1, e1] = elegir(ENCANTAMIENTOS[base.clase]);
      const r1 = ENCANTAMIENTOS_RESISTENTES.find((x) => x.clase === base.clase && x.nombre === n1);
      const otros = r1 ? ENCANTAMIENTOS_RESISTENTES.filter((x) => x.clase === base.clase && x.tipo !== r1.tipo) : [];
      if (otros.length) { const r2 = elegir(otros); n1 = `${n1} y ${r2.nombre}`; e1 = `${e1}; además ${r2.texto} (las reliquias de resistencia dan dos tipos)`; } // la reliquia es «mayor»: dos tipos
      const poder = elegir(PODERES_RELIQUIA);
      nombre = `${base.nombre} ${n1}, reliquia de un dios muerto`;
      apariencia = verdad = `${base.detalle}; encantado: ${e1}; ${poder}. Usar su poder hace que el portador oiga al dios muerto en sueños.`;
      precio = precioEquipo(base.precio, "reliquia");
      break;
    }
  }
  const o: Objeto = { id, nombre: `${nombre} [${id}]`, calidad, apariencia, verdad, precio, identificado: calidad !== "maldito" };
  partida.objetos[id] = o;
  return o;
}

export interface PeticionBotin {
  origen: Origen;
  cantidad: number;
  clase?: Clase;
  calidad?: CalidadObjeto;
  incluir_viales?: boolean;
}

/** Lo que se añade a cualquier botín: Behelit (rarísimo), catalizador de magia y viales. */
export function extrasBotin(partida: Partida, b: { origen: Origen; cantidad: number; incluir_viales?: boolean }, dm: string[], jug: string[]): void {
  // Behelit: probabilidad por cada mil, por objeto. Nunca en tiendas.
  const BEHELIT: Record<Origen, number> = { compra: 0, saqueo: 1, hallazgo: 3, jefe: 20 };
  for (let i = 0; i < b.cantidad; i++) {
    if (tirar("1d1000").total > BEHELIT[b.origen]) continue;
    const o = crearObjeto(partida, {
      nombre: "Huevo de piedra con rostro",
      calidad: "reliquia",
      apariencia: APARIENCIA,
      verdad: "BEHELIT común. Despierta solo en la desesperación (herramienta behelit). Si se pierde, tiende a volver a su dueño.",
    });
    dm.push(`- ${o.nombre}: ${o.verdad} (¡rarísimo! Que su hallazgo pese en la historia.)`);
    jug.push(`- ${o.nombre}: ${o.apariencia}`);
  }
  // Catalizadores de magia: escasos; los de hueso de dios, solo en hallazgos y jefes.
  const PROB_CATALIZADOR: Record<Origen, number> = { compra: 30, saqueo: 5, hallazgo: 15, jefe: 35 };
  if (tirar("1d100").total <= PROB_CATALIZADOR[b.origen]) {
    const posibles = CATALIZADORES.filter((c) => (b.origen === "compra" || b.origen === "saqueo" ? c.precio !== null : true));
    const c = elegir(posibles);
    const raro = c.precio === null && tirar("1d100").total > 25;
    const elegido = raro ? elegir(posibles.filter((x) => x.precio !== null)) : c; // el raro se cambia por uno con precio, al azar
    const linea = `- Catalizador: ${elegido.nombre}${b.origen === "compra" && elegido.precio ? ` — ${elegido.precio} po` : ""} (${elegido.descripcion})`;
    dm.push(linea);
    jug.push(linea);
  }
  if (b.incluir_viales !== false) {
    const v = VIALES_ORIGEN[b.origen];
    const veces = Math.max(1, Math.ceil(b.cantidad / 2));
    for (let i = 0; i < veces; i++) {
      if (tirar("1d100").total > v.prob) continue;
      const nombre = deTabla(v.tabla, tirar("1d100").total);
      const precio = VIALES[nombre].precio;
      const linea = `- Vial: ${nombre}${b.origen === "compra" && precio ? ` — ${precio} po` : ""}`;
      dm.push(linea);
      jug.push(linea);
    }
  }
}

export function generarBotin(partida: Partida, b: PeticionBotin): { dm: string; jugadores: string } {
  const dm: string[] = [];
  const jug: string[] = [];
  for (let i = 0; i < b.cantidad; i++) {
    const o = generarUno(partida, b.origen, b.clase, b.calidad);
    dm.push(`- ${o.nombre} (${o.calidad}, ${o.precio} po): ${o.verdad}`);
    jug.push(`- ${o.nombre}${b.origen === "compra" ? ` — ${o.precio} po` : ""}: ${o.apariencia}`);
  }
  extrasBotin(partida, b, dm, jug);
  return {
    dm: `Botín (${b.origen}). Añade al inventario con modificar_personaje solo lo que se queden, usando el nombre exacto con su [id].\n${dm.join("\n")}`,
    jugadores: jug.join("\n"),
  };
}

const sinEtiqueta = (x: string) => x.replace(/\s*\[O\d+\]\s*$/i, "").trim().toLowerCase();
/** El nombre con que se guarda un objeto: si hay uno registrado con ese nombre y nadie lo lleva, con su [O#] (sin él, el motor no sabría cuál es). */
export function conSuEtiqueta(partida: Partida, nombre: string): string {
  if (/\[O\d+\]/i.test(nombre)) return nombre;
  const llevados = new Set(Object.values(partida.personajes).flatMap((p) => p.inventario.map((x) => x.toLowerCase())));
  const libres = Object.values(partida.objetos).filter((o) => sinEtiqueta(o.nombre) === nombre.trim().toLowerCase() && !llevados.has(o.nombre.toLowerCase()));
  return libres.length === 1 ? libres[0]!.nombre : nombre;
}

/** El DM añadió un objeto y lo registró después: es el mismo, así que quien lo lleva toma su [O#]. Lo que cualquiera compra o trae de su clase no (sería otro ejemplar). */
export function etiquetarLlevado(partida: Partida, nombre: string, o: Objeto): string {
  const n = nombre.trim().toLowerCase();
  if (CLASES.some((c) => c.equipo.toLowerCase().includes(n)) || !n.includes(" ")) return "";
  const duenos = Object.values(partida.personajes).filter((p) => p.inventario.some((x) => x.toLowerCase() === n));
  if (duenos.length !== 1) return "";
  const p = duenos[0]!;
  p.inventario[p.inventario.findIndex((x) => x.toLowerCase() === n)] = o.nombre;
  for (const k of ["principal", "secundaria"] as const) if (p.manos?.[k]?.toLowerCase() === n) p.manos[k] = o.nombre;
  return ` Ya lo llevaba ${p.nombre}: en su inventario queda como ${o.nombre}; no lo añadas otra vez.`;
}

export function crearObjeto(
  partida: Partida,
  d: { nombre: string; calidad: CalidadObjeto; apariencia: string; verdad?: string; precio?: number },
): Objeto {
  const id = nuevoId(partida);
  const o: Objeto = {
    id,
    nombre: `${d.nombre} [${id}]`,
    calidad: d.calidad,
    apariencia: d.apariencia,
    verdad: d.verdad ?? d.apariencia,
    precio: d.precio ?? 0,
    identificado: d.calidad !== "maldito",
  };
  partida.objetos[id] = o;
  return o;
}

export const REGLAS_EQUIPO = `## Equipamiento y botín (usa generar_botin, crear_objeto y examinar_objeto)
- Calidades: defectuoso (oxidado, −1), normal, de calidad (+1 no mágico), encantado, maldito, reliquia (de un dios muerto: muy poderosa y rarísima) y legendario (armas únicas con nombre: ${LEGENDARIAS.map((l) => l.nombre).join(", ")}; solo una de cada, y protegen frente al Eclipse). Puedes inventar más armas legendarias con crear_objeto (calidad legendario). Reliquias únicas con nombre de la campaña, que solo se dan por la historia (créalas con crear_objeto, calidad reliquia): el Rayo de luz solar primigenia (un rayo del sol de Ka'i, guardado por el Juez Sin Ojos; ver su trasfondo) y la Falange de Kashi (la única reliquia de Kashi; ver el trasfondo de Vaskar): la falange del dedo anular de Kashi, el dios de la luna; solo la usa un humano y solo bajo la luna llena; bonus contra los Varg y, en noches de luna llena, teletransporte a cualquier lugar al que llegue la luz de la luna.
- generar_botin tira con tablas según el origen: compra (tiendas: casi todo normal, algún vial a la venta), saqueo (cadáveres comunes: mucha chatarra), hallazgo (ruinas, tumbas, cámaras ocultas: aquí aparece lo encantado y lo maldito) y jefe (lo mejor, y lo más peligroso).
- Lo maldito parece encantado: muestra a los jugadores solo la apariencia. Revela la maldición en la ficción cuando se manifieste por primera vez o cuando la descubran (Arcanos CD 15, un rito, un experto) y entonces llama a examinar_objeto con revelar=true.
- No dependas solo de las tablas: crea con crear_objeto armas con nombre e historia, objetos únicos de la aventura, armas de jefes caídos, recompensas de misiones. Las tiendas de Aldenmar tienen casi de todo lo normal; lo encantado se encuentra, se gana o se compra en el mercado negro a precios abusivos.
- Respeta los efectos de los objetos en tus arbitrajes (bonificadores, resistencias, maldiciones).
- RESISTENCIA ELEMENTAL DEL EQUIPO, en dos niveles (la aplica el programa por el inventario; en modificar_personaje y habilidades pasa tipo_dano): (1) ENCANTAMIENTO (armadura, escudo o accesorio con su [O#]: ${ENCANTAMIENTOS_RESISTENTES.map((x) => `${x.nombre} → ${x.tipo}`).join(", ")}): mitad del daño de ese tipo, como una racial; las reliquias de armadura con resistencia dan dos tipos. (2) MATERIAL rudimentario (prendas baratas, categoría material del tesoro: ${MATERIALES_RESISTENTES.map((x) => `${x.nombre} → ${x.tipo}`).join(", ")}): resta ${PUNTOS_LEVE} puntos por golpe de ese tipo (tras la mitad por salvación, sin bajar de 0) y da ventaja en la salvación de su estado. Varias fuentes del MISMO tipo no se acumulan (racial, Furia, Voto de Luz, sumergido, encantamiento: una sola mitad) y la leve no suma a la completa. Un objeto vendido o perdido deja de dar la resistencia. La ficha del DM muestra «Resiste por equipo». La armadura por regiones no cambia.`;

/** ¿El arma que usa el personaje es mágica? Sí si es un objeto del inventario (con su [O#]) de calidad encantado, maldito, reliquia o legendario cuyo nombre coincide
 *  con el del arma. Sin objeto registrado se supone NO mágica: si el DM sabe otra cosa, pasa `magico: true` en atacar. */
export function armaEsMagica(partida: Partida, inventario: readonly string[], arma?: string): boolean {
  const q = (arma ?? "").toLowerCase().trim();
  if (!q) return false;
  for (const item of inventario) {
    const o = /\[(O\d+)\]/.exec(item) ? partida.objetos[/\[(O\d+)\]/.exec(item)![1]] : undefined;
    if (!o || !["encantado", "maldito", "reliquia", "legendario"].includes(o.calidad)) continue;
    const n = `${item} ${o.nombre}`.toLowerCase();
    if (n.includes(q) || q.includes(o.nombre.toLowerCase())) return true;
  }
  return false;
}
