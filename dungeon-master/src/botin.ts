// Generador de botín con peligro, región y criatura (propuesta de loot): reparte sobre el catálogo de tesoro (tesoro.ts) además del equipo
// de equipo.ts. Sin peligro, región, criatura ni categorías se comporta exactamente como el generador antiguo (`generarBotin`).
// Nunca modifica la partida salvo registrar objetos [O#]: el oro es una SUGERENCIA (oro_cambio) que aplica el DM con modificar_personaje.
import { recargoEn } from "./mano_mundo_base.js";
import { ASTILLA, PROB_ASTILLA, reglasHuesos } from "./huesos_base.js";
import { tirar } from "./dados.js";
import { buscarCriatura } from "./bestiario.js";
import { bonusDe, enMar, familiaDe } from "./encuentros.js";
import { tesoroGuarida } from "./guarida.js";
import { extrasPergamino } from "./pergaminos.js";
import { extrasVoto } from "./votos.js";
import { avisoAlzadoEnZhal, enZhal, esAlzado } from "./zonas.js";
import { buscarTema, TEMAS } from "./saber.js";
import type { Partida } from "./estado.js";
import { crearObjeto, elegir, extrasBotin, generarBotin, generarUno, tirarCalidad, type CalidadObjeto, type Origen, type PeticionBotin } from "./equipo.js";
import { CATEGORIAS_TESORO, oroSugerido, tesoroDe, tesoroPorId, TESORO, type CategoriaTesoro, type EntradaTesoro } from "./tesoro.js";

export interface PeticionBotinTesoro extends PeticionBotin {
  /** 1-5: cuánto vale el lugar o la criatura (por defecto, el de la criatura o 2). */
  peligro?: number;
  /** Región o lugar (Aldenmar, Ciénagas, Karak, Velo Rojo, Marca Hueca, Agujas, mar…). */
  region?: string;
  /** Criatura saqueada (del bestiario o inventada). */
  criatura?: string;
  /** Limita el reparto a estas categorías del catálogo (y «equipo» para armas y armaduras). */
  categorias?: (CategoriaTesoro | "equipo")[];
  /** Es un cofre (trampa con cofre, pecio, tesoro de guarida): el oro se multiplica (MULT_COFRE). Se deduce solo en hallazgos de guarida o de un lugar «cofre/pecio/naufragio». */
  cofre?: boolean;
}

type Cat = CategoriaTesoro | "equipo";
/** Peso de cada categoría por origen (la moneda va aparte, por fórmula). */
const PESOS: Record<Origen, Partial<Record<Cat, number>>> = {
  saqueo: { equipo: 22, material: 12, ingrediente: 10, comida_bebida: 10, herramienta: 8, documento: 6, gema_arte: 6, curiosidad: 8, trofeo: 8, llave_sello: 2, nautico: 10, moneda: 3 },
  hallazgo: { equipo: 30, gema_arte: 12, documento: 12, curiosidad: 10, material: 8, ingrediente: 6, herramienta: 6, llave_sello: 6, comida_bebida: 2, trofeo: 2, objeto_trama: 6, nautico: 8, moneda: 4 },
  jefe: { equipo: 40, gema_arte: 12, documento: 8, trofeo: 12, llave_sello: 6, objeto_trama: 12, curiosidad: 6, material: 4, moneda: 4 },
  compra: { equipo: 35, herramienta: 20, comida_bebida: 15, ingrediente: 10, material: 10, documento: 5, curiosidad: 5 },
};
/** Qué pesa más según la familia de la criatura (familiaDe de encuentros.ts). */
const FAMILIA: Record<string, Partial<Record<Cat, number>>> = {
  "no-muertos": { curiosidad: 1.5, material: 1.5, gema_arte: 1.2, comida_bebida: 0.3 },
  fauna: { trofeo: 2.5, ingrediente: 1.5, comida_bebida: 0.5, documento: 0.2, llave_sello: 0.2 },
  monstruos: { trofeo: 2, material: 1.5, ingrediente: 1.5, documento: 0.3 },
  humanos: { documento: 2, herramienta: 1.5, comida_bebida: 1.5, llave_sello: 1.5, gema_arte: 1.3, trofeo: 0.2 },
  inquisicion: { documento: 2, llave_sello: 2, herramienta: 1.3, trofeo: 0.2 },
  culto: { documento: 2, curiosidad: 1.5, ingrediente: 1.3, trofeo: 0.2 },
  corte_palida: { gema_arte: 2, documento: 1.5, llave_sello: 1.5, trofeo: 0.2 },
};

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const elegirPeso = <T>(l: { x: T; w: number }[]): T | undefined => {
  const total = l.reduce((s, y) => s + y.w, 0);
  if (!(total > 0)) return undefined;
  let r = (tirar("1d1000").total - 0.5) / 1000 * total;
  for (const y of l) { r -= y.w; if (r <= 0) return y.x; }
  return l[l.length - 1].x;
};
const yaHay = (partida: Partida, nombre: string) => Object.values(partida.objetos).some((o) => o.nombre.startsWith(nombre));

/** ¿Es una petición con datos nuevos? Si no, vale el generador antiguo. */
export const esBotinNuevo = (b: PeticionBotinTesoro) => b.peligro !== undefined || !!b.region || !!b.criatura || !!b.categorias?.length || !!b.cofre;

/** Peligro por defecto de una petición sin peligro ni criatura: 2. */
export const PELIGRO_POR_DEFECTO = 2;

/** El botín sugerido sin aplicar de esta partida (para que el repaso avise hasta que se registre). */
const pendiente = (partida: Partida) => (partida.botinPendiente ??= { oro: 0, objetos: [], avisos: 0 });
/** Apunta como pendientes los objetos registrados ([O#]) de un botín que no es de tienda. */
function objetosPendientes(partida: Partida, b: PeticionBotinTesoro, dm: string[]): void {
  if (b.origen === "compra") return;
  const p = pendiente(partida);
  for (const l of dm) { const m = /^- (.+? \[O\d+\])/.exec(l); if (m && !p.objetos.includes(m[1])) p.objetos.push(m[1]); }
  p.avisos = 0;
}

/** Línea de oro (sugerencia; nunca se aplica solo). Siempre da en saqueo, hallazgo y jefe; la compra no. */
function lineaOro(partida: Partida, b: PeticionBotinTesoro, peligro: number, cofre: boolean, dm: string[], jug: string[]): void {
  const oro = b.origen === "compra" ? 0 : oroSugerido(peligro, b.origen, cofre);
  if (oro) pendiente(partida).oro += oro;
  if (oro) { dm.push(`- Oro: ${oro} po${cofre ? " (cofre)" : ""} (sugerido: súmalo con modificar_personaje {oro_cambio: ${oro}} a quien lo recoja)`); jug.push(`- ${oro} po`); }
}

/** Registra una entrada del catálogo: devuelve la línea para el DM y la de los jugadores. */
function entrada(partida: Partida, x: EntradaTesoro, compra: boolean, recargo = 1): { dm: string; jug: string } {
  const n = !x.cant ? 1 : x.cant[0] === x.cant[1] ? x.cant[0] : tirar(`1d${x.cant[1] - x.cant[0] + 1}`).total + x.cant[0] - 1;
  const nombre = x.cant ? `${x.nombre} (${n})` : x.nombre;
  const valor = Math.ceil(x.valor_po * n * recargo);
  if (x.unico) {
    const o = crearObjeto(partida, { nombre: x.nombre, calidad: "normal", apariencia: x.sabor ?? x.nombre, verdad: x.uso ?? x.sabor ?? x.nombre, precio: valor });
    return { dm: `- ${o.nombre} — ${valor} po: ${x.uso ?? x.sabor ?? ""}`, jug: `- ${o.nombre}${compra ? ` — ${valor} po` : ""}${x.sabor ? `: ${x.sabor}` : ""}` };
  }
  return { dm: `- ${nombre} — ${valor} po${x.material && x.uso ? `: ${x.uso}` : ""}`, jug: `- ${nombre}${compra ? ` — ${valor} po` : ""}${x.sabor ? `: ${x.sabor}` : ""}` };
}

/** Temas del saber por región (sin Æsir: es secreto del DM). */
const TEMAS_REGION: Record<string, string[]> = { aldenmar: ["juez", "inquisicion", "cuervo"], cienagas: ["madre", "podre"], "marca hueca": ["ysolde", "podre"], "velo rojo": ["lobo", "caidos"], agujas: ["dioses", "caidos"], karak: ["dioses"], califato: ["califato"], skandia: ["skandia", "caidos"] };
function rumorHallado(criatura: string | undefined, lugar: string): { nombre: string; texto: string } | undefined {
  const propio = criatura ? buscarTema(criatura) : undefined;
  const clave = Object.keys(TEMAS_REGION).find((k) => lugar.includes(k));
  const pool = propio ? [propio] : TEMAS.filter((x) => x.id !== "aesir" && (!clave || TEMAS_REGION[clave].includes(x.id)));
  const x = pool.length ? elegir(pool) : undefined;
  const texto = x?.rumor ?? x?.publico;
  return x && texto && x.id !== "aesir" ? { nombre: x.nombre, texto } : undefined;
}

/** Huesos (`reglas_huesos`): sin esto casi no habría astillas. Una tirada por botín peleado o hallado; una bestia tocada por el hueso la lleva siempre. */
function extraAstilla(partida: Partida, origen: Origen, peligro: number, dm: string[], jug: string[], criatura?: string): void {
  if (!reglasHuesos(partida) || origen === "compra") return;
  const tocada = !!criatura && Object.values(partida.jefes).some((j) => j.definicion.tocada === "suelta" && j.definicion.nombre === criatura);
  if (!tocada && tirar("1d100").total > PROB_ASTILLA + 4 * (peligro - 1)) return;
  dm.push(`- ${ASTILLA} (40 po): fría al tacto. Añádela con ese nombre exacto a quien se la quede.`);
  jug.push("- Una astilla de hueso, fría, con vetas azuladas");
}

/** Botín con peligro, región, criatura y categorías (retrocompatible: sin ellos, el antiguo). */
export function generarBotinDe(partida: Partida, b: PeticionBotinTesoro): { dm: string; jugadores: string } {
  // Lo de un botín anterior que ya se avisó dos veces y nadie recogió se queda atrás: si no, el siguiente botín lo volvía a reclamar.
  if (b.origen !== "compra" && (partida.botinPendiente?.avisos ?? 0) >= 2) delete partida.botinPendiente;
  if (!esBotinNuevo(b)) {
    // Petición antigua: el mismo equipo y viales de siempre, pero con oro (peligro 2)
    const r = generarBotin(partida, b);
    const dm = [r.dm], jug = r.jugadores ? [r.jugadores] : [];
    if (b.origen === "compra" && recargoEn(partida, partida.mapa.lugares[partida.mapa.posicion ?? ""]?.region ?? "") > 1) dm.push("En esta región todo se vende un 30 % más caro (golpe de la palma de ceniza): cóbralo así.");
    extrasPergamino(partida, b, PELIGRO_POR_DEFECTO, dm, jug); // solo en partidas con reglas_pergaminos
    extrasVoto(partida, b, PELIGRO_POR_DEFECTO, dm, jug); // solo en partidas con reglas_votos (jefes y hallazgos de peligro 2 o más)
    extraAstilla(partida, b.origen, PELIGRO_POR_DEFECTO, dm, jug); // solo en partidas con reglas_huesos
    lineaOro(partida, b, PELIGRO_POR_DEFECTO, false, dm, jug);
    objetosPendientes(partida, b, dm);
    if (!partida.botinPendiente?.oro && !partida.botinPendiente?.objetos.length) delete partida.botinPendiente;
    return { dm: dm.join("\n"), jugadores: jug.join("\n") };
  }
  const c = b.criatura ? buscarCriatura(b.criatura) : undefined;
  const peligro = Math.min(5, Math.max(1, Math.round(b.peligro ?? c?.peligro ?? 2)));
  const region = b.region ?? c?.region ?? "";
  const lugar = norm(`${region} ${bonusDe(region)?.clave ?? ""}`);
  const familia = c ? familiaDe(c.nombre) : "";
  const mar = enMar(partida, region || undefined);
  const dm: string[] = [], jug: string[] = [];
  if (c && esAlzado(c) && enZhal(b.region ?? partida.mapa.lugares[partida.mapa.posicion ?? ""]?.region)) dm.push(avisoAlzadoEnZhal(c.nombre)); // un muerto alzado no existe en Zhal (el botín se genera igual por si el DM lo forzó)
  const compra = b.origen === "compra";
  const recargo = compra ? recargoEn(partida, b.region ?? partida.mapa.lugares[partida.mapa.posicion ?? ""]?.region ?? "") : 1; // golpe de la palma de ceniza
  if (recargo > 1) dm.push("Precios un 30 % más altos en esta región (ya aplicado): falta mercancía por el golpe de la palma de ceniza.");
  const cofre = !compra && (b.cofre ?? (b.origen === "hallazgo" && ((!!c && !!tesoroGuarida(c.nombre)) || /cofre|pecio|naufrag/.test(lugar))));
  const vistos = new Set<string>();

  // (1) Lo que lleva la criatura: su botín estructurado (L3) o, si no lo tiene, lo que el catálogo le asigna; cada pieza con su probabilidad.
  // En un hallazgo en la guarida de un jefe, lo que guarda su guarida (guarida.ts) en lugar de lo que lleva encima.
  if (b.criatura) {
    const guar = b.origen === "hallazgo" && c ? tesoroGuarida(c.nombre) : undefined;
    const items = guar?.piezas ?? c?.botinItems ?? tesoroDe(c?.nombre ?? b.criatura).filter((x) => !x.unico).map((x) => ({ id: x.id, probabilidad: 40 }));
    for (const it of items) {
      const x = tesoroPorId(it.id);
      if (!x || vistos.has(x.id) || (x.unico && yaHay(partida, x.nombre)) || tirar("1d100").total > it.probabilidad) continue;
      vistos.add(x.id);
      const l = entrada(partida, x, compra, recargo);
      dm.push(l.dm); jug.push(l.jug);
    }
  }

  // (2) La tabla por origen × peligro × región × familia sobre el catálogo (y el equipo)
  const permitidas = b.categorias?.length ? new Set<Cat>(b.categorias) : undefined;
  const forzarEquipo = !!(b.clase || b.calidad); // pedir clase o calidad es pedir equipo
  for (let i = 0; i < b.cantidad; i++) {
    let hecho = false;
    for (let intento = 0; intento < 8 && !hecho; intento++) {
      const pesos: { x: Cat; w: number }[] = Object.entries(PESOS[b.origen]).map(([k, w]) => {
        const cat = k as Cat;
        let peso = w as number * (FAMILIA[familia]?.[cat] ?? 1);
        if (cat === "trofeo" && !c) peso = 0; // sin criatura no hay trofeos que sacar
        if (cat === "nautico") peso = mar ? peso * 3 : 0; // en el mar, buena parte del botín es de nave
        if (permitidas && !permitidas.has(cat)) peso = 0;
        if (forzarEquipo) peso = cat === "equipo" ? 1 : 0;
        return { x: cat, w: peso };
      });
      const cat = elegirPeso(pesos);
      if (!cat) break;
      if (cat === "equipo") {
        const o = generarUno(partida, b.origen, b.clase, b.calidad ?? (tirarCalidad(b.origen, peligro) as CalidadObjeto));
        dm.push(`- ${o.nombre} (${o.calidad}, ${Math.ceil(o.precio * recargo)} po): ${o.verdad}`);
        jug.push(`- ${o.nombre}${compra ? ` — ${Math.ceil(o.precio * recargo)} po` : ""}: ${o.apariencia}`);
        hecho = true;
        continue;
      }
      const cand = TESORO.filter((x) => x.categoria === cat && x.peligroMin <= peligro && !vistos.has(x.id) && (!x.reforma || !!partida.reglas_armadura) && (!x.unico || !yaHay(partida, x.nombre))
        && (!x.criaturas || (c && x.criaturas.includes(c.nombre)))
        && (!x.exclusiva || x.regiones?.some((r) => lugar.includes(norm(r)))))
        .map((x) => {
          let w = 1;
          if (x.regiones?.length) w = x.regiones.some((r) => (r === "mar" ? mar : lugar.includes(norm(r)))) ? 4 : 0.3;
          if (x.criaturas) w *= 6;
          if (peligro >= 3 && x.valor_po >= 20) w *= 1.5;
          if (peligro <= 2 && x.valor_po > 40) w *= 0.3;
          return { x, w };
        });
      const x = elegirPeso(cand);
      if (!x) continue;
      vistos.add(x.id);
      const l = entrada(partida, x, compra, recargo);
      dm.push(l.dm); jug.push(l.jug);
      hecho = true;
    }
  }

  // (2 bis) Un hallazgo a veces trae una pista escrita: un rumor del saber del mundo (solo la capa de rumor o la pública; nunca lo erudito, lo restringido ni lo secreto)
  if (b.origen === "hallazgo" && tirar("1d100").total <= 20) {
    const r = rumorHallado(c?.nombre, lugar);
    if (r) { dm.push(`- Pista escrita (rumor sobre «${r.nombre}», puede estar deformado; cuéntalo tú): ${r.texto}`); jug.push("- Un papel con un rumor anotado"); }
  }

  // (2 ter) Un pergamino o grimorio de hechizo (solo en partidas con reglas_pergaminos; nunca con equipo o clase pedidos)
  if (!forzarEquipo && (!permitidas || permitidas.has("material"))) extraAstilla(partida, b.origen, peligro, dm, jug, b.criatura);
  if (!forzarEquipo) { extrasPergamino(partida, b, peligro, dm, jug, b.categorias); extrasVoto(partida, b, peligro, dm, jug, b.categorias); } // votos: solo con reglas_votos

  // (3) Oro sugerido (nunca se aplica solo) y (4) extras de siempre: Behelit, catalizador y viales
  lineaOro(partida, b, peligro, cofre, dm, jug);
  objetosPendientes(partida, b, dm);
  if (!partida.botinPendiente?.oro && !partida.botinPendiente?.objetos.length) delete partida.botinPendiente;
  extrasBotin(partida, b, dm, jug);
  return {
    dm: `Botín (${b.origen}${cofre ? " cofre" : ""}, P${peligro}${b.criatura ? `, ${b.criatura}` : ""}${region && !b.criatura ? `, ${region}` : ""}). Nombra en el relato TODO lo de esta lista (es lo que llevaban; no digas que no había nada más). Añade con modificar_personaje lo que se queden (nombre exacto, con su [O#]); el oro, con oro_cambio.\n${dm.join("\n")}`,
    jugadores: jug.join("\n"),
  };
}

export const CATEGORIAS_BOTIN: readonly Cat[] = ["equipo", ...CATEGORIAS_TESORO];

/** Saquea sin elegir: «lootear los cuerpos», «registrar a los muertos y llevarme todo». Si nombra piezas o dice que no, decide el DM. */
const SAQUEA = /\b(?:loot\w*|saque\w+|saquo|despoj\w+|desvalij\w+|expoli\w+)\b|\b(?:registr|revis|recog|recoj|cog|coj|quit|tom|rob)\w*\b[^.;\n]{0,40}\b(?:cuerpos?|cadaver(?:es)?|muertos?|caidos?|botin)\b/;
const ELIGE = /\b(?:solo|solamente|unicamente|nada mas|no (?:me )?(?:llev|toc|cog|coj|saque|loot|registr))/;
/**
 * El botín que acaba de salir pasa a quien lo saquea. Antes solo lo veía la mesa en el aviso: el DM sumaba el oro, no nombraba las piezas y nadie las llevaba
 * (pasó en partida real). `oroDado`: el DM ya tocó una ficha en este turno, así que el oro no se suma aquí.
 */
export function recogerBotin(partida: Partida, acciones: { nombre: string; texto: string }[], oroDado: boolean): string {
  const pend = partida.botinPendiente;
  if (!pend?.objetos.length) return "";
  const sin = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const a = acciones.find((x) => SAQUEA.test(sin(x.texto)) && !ELIGE.test(sin(x.texto)));
  const p = a && Object.values(partida.personajes).find((x) => [x.jugador, x.nombre].some((n) => n && sin(n) === sin(a.nombre)) && x.pv > 0);
  if (!p) return "";
  const nuevos = pend.objetos.filter((o) => !Object.values(partida.personajes).some((x) => x.inventario.includes(o))), oro = oroDado ? 0 : pend.oro;
  p.inventario.push(...nuevos); p.oro += oro;
  delete partida.botinPendiente;
  return nuevos.length || oro ? `🎒 ${p.nombre} se lleva: ${[...nuevos, ...(oro ? [`${oro} po`] : [])].join(", ")}.` : "";
}
