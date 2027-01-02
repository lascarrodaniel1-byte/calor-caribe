import { HIEL, puestoDelVial, untadasDichas } from "./veneno.js";
import { escudoEnMano, proteccionDicha } from "./proteger.js";
import { coberturaDicha } from "./cobertura.js";
import { esExplosivo, explosivoDe, lanzaExplosivo } from "./explosivos.js";
import type { Personaje } from "./estado.js";
import { valor } from "./reglas.js";
import { kmEntre, rumboEntre, travesia } from "./mapa.js";
import { estadoHuesosDM } from "./huesos.js";
import { estadoManoDM } from "./mano.js";
import { estadoDemoniosDM } from "./demonios.js";
import { ES_APOSTOL, LINEA_CATALOGO_DEMONIOS, reglasDemonios } from "./demonios_base.js";
import { LINEA_CATALOGO_MANO, reglasMano } from "./mano_base.js";
import { reglasManoMundo } from "./mano_mundo_base.js";
import { LINEA_CATALOGO_FORMA, reglasForma } from "./forma_base.js";
import { cazadorNuevo, REGLAS_MARCA } from "./marca_caza_base.js";
import { LINEA_CATALOGO_HECHIZOS, reglasHechizos } from "./hechizos_base.js";
import { LINEA_CATALOGO_HUESOS, rastroActual, reglasHuesos } from "./huesos_base.js";
import { reglasEnemigos } from "./enemigos_base.js";
import { efectos } from "./condiciones.js";
import { esSubespecie } from "./subespecies.js";
import { estadoReaccion } from "./turnos.js";
import { esDraconiano } from "./draconiano.js";
import { activa as tarascaActiva } from "./tarasca.js";
import { FACTOR, KM_H } from "./sustento.js";
// Modo «ahorro» (docs/OPTIMIZACION.md §11). En vez de una llamada grande con herramientas (que reenvía todo el contexto en cada ronda),
// el turno son DOS llamadas pequeñas y sin herramientas:
//   1. DECIDIR: reglas, catálogo y estado mecánico de la escena → un JSON con las acciones del motor (las ejecuta el programa);
//   2. NARRAR: tono, memoria relevante, estado narrativo y los resultados → el relato, más los registros que nacen de él.
// Todo se elige de forma determinista con el estado y las acciones escritas; lo que no viaja queda nombrado y se pide con consultar_reglas.
// Interruptor: OPTIMIZACION_USO.ahorro (fases.ts), APAGADO por defecto. Nada de este módulo cambia el modo actual.
import type { Partida } from "./estado.js";
import { herramientas } from "./herramientas.js";
import {
  ACCIONES_DE_CLASE, BASE, COMBATE, HERIDAS, INTERPRETACION, MUNDO, REGLAS_DE_CLASE, RESTO, lineaDeAccion, razasYClasesCortas,
} from "./prompt-web.js";

import { accionesAhora } from "./fases.js";
import { REGLAS_ESPACIO_TIEMPO } from "./espacio.js";
import { REGLAS_PRUEBAS } from "./pruebas.js";
import { REGLAS_ENCUENTROS } from "./encuentros.js";
import { REGLAS_CONDICIONES } from "./condiciones.js";
import { REGLAS_ACCIONES } from "./acciones.js";
import { REGLAS_MUERTE } from "./muerte.js";
import { REGLAS_PROGRESION } from "./progresion.js";
import { REGLAS_MANIOBRAS } from "./maniobras.js";
import { REGLAS_ARTES } from "./estilos.js";
import { REGLAS_RECURSOS } from "./recursos.js";
import { REGLAS_HECHICERO } from "./magia.js";
import { DES_DOS_ARMAS, propiedades, REGLAS_MANOS } from "./manos.js";
import { REGLAS_SUSTENTO } from "./sustento.js";
import { REGLAS_IDIOMAS } from "./idiomas.js";
import { REGLAS_DOTES } from "./dotes.js";
import { GUIA_FAMA, REGLAS_LEYENDA } from "./leyenda.js";
import { REGLAS_REGENTES } from "./regentes.js";
import { REGLAS_NARRATIVA_BASE } from "./narrativa.js";
import { juicioDeArmadura } from "./armadura_clase_base.js";
import { ARMADURAS_CATALOGO } from "./armaduras_catalogo.js";
import { hechosParaAtar, reglasAtaduras, tocaAbrir } from "./ataduras.js";
import { REGLAS_SECUENCIA } from "./secuencia.js";

// ---------------------------------------------------------------- la escena

export interface AccionEscrita { nombre: string; texto: string }
export interface ContextoEscena {
  /** El jugador que actúa (por turnos) y los personajes que lleva prestados. */
  actuante?: string;
  controla?: string[];
  /** Jugadores aún sin ficha (creación). */
  sinFicha?: string[];
  /** Texto de los dos últimos turnos (acciones y narración), para saber de quién y de qué se habla. */
  reciente?: string;
  correccion?: boolean;
}

export interface Escena {
  creacion: boolean;
  combate: boolean;
  dialogo: boolean;
  exploracion: boolean;
  viaje: boolean;
  descanso: boolean;
  magia: boolean;
  /** Personajes que actúan en este turno y sus clases. */
  actores: string[];
  clases: string[];
  /** Nombres propios y conocidos que se mencionan en la escena (sin tildes, en minúsculas). */
  terminos: string[];
  /** Los personajes del grupo (normalizados): un compromiso de uno de ellos pesa más al elegir recuerdos. */
  grupo: string[];
  /** Texto de las acciones, normalizado. */
  dicho: string;
  correccion: boolean;
}

export const norm = (t: string) => String(t ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const RE = {
  // Amplio a propósito: en la partida real, «cargar», «un corte», «espadazo» o «latigazo» sin combate abierto no se reconocían y el golpe se narraba sin tirar.
  combate: /\b(atac|atiz|golp|dispar|apunal|cort(?:o|ar|arl[eo]s?|es?)\b|clav|embest|embist|arremet|acomet|abalanz|remat|carg\w* (?:contra|hacia)|lanz\w* (?:un|mi|el|la|una|otr[oa]) (?:cuchillo|dardo|explosivo|bomba|petardo|hacha|lanza|frasco|daga|punal)|estocada|tajo|flecha|virote|pele(?:o|ar?)\b|luch|combat|me defiendo|defenderme|esquiv|empuj|agarr|derrib|tumb|noque|degoll|decapit|estrangul|mat(?:o|ar|arl[oae]s?)\b|desenfund|desenvain|pate(?:o|ar|arl[eo])\b|patada|punal|punet|(?:latig|espad|hach|maz|sabl|martill|cuchill|cod|rodill|cabez|navaj|garrot|porr|manot|zarp|machet)azos?\b)/,
  dialogo: /(«|"|—|\bpregunt|\bdigo\b|\ble digo|\brespond|\bhablo|\bhablar|\bconvenz|\bconvencer|\bnegoci|\bsaludo|\bgrito\b|\bpido\b|\binterrog|\bmiento\b|\bamenaz|\bintimid|\bregate|\bofrezco)/,
  exploracion: /\b(miro|mirar|observ|examin|registr|busc|revis|escuch|olfate|rastre|investig|abro|abrir|entro|entrar|subo|trepo|bajo|salto|exploro|leo\b|leer|toco|inspeccion|vigil|me escondo|sigilo|forz)/,
  viaje: /\b(viaj|camino hacia|caminamos|partimos|parto\b|zarp|naveg|cabalg|marcha|ponemos en camino|vamos a|vamos hacia|nos vamos|me dirijo|nos dirigimos|regresamos|volvemos a|ruta)/,
  descanso: /\b(descans|duerm|acamp|campamento|guardia|reposo|como algo|comemos|bebo|bebemos|racion|curo|vendo mis heridas|vendar)/,
  magia: /\b(hechiz|conjur|lanzo|magia|runa|invoc|canalizo|bola de|rayo|plegaria|rito)/,
};

const vivos = (p: Partida) => Object.values(p.jefes ?? {}).filter((j) => j.pv > 0);

/** Los personajes que actúan: el del jugador que tiene la palabra (y los que lleva prestados) o, en libre, los de quienes escribieron. */
function actoresDe(p: Partida, acciones: AccionEscrita[], c: ContextoEscena): string[] {
  const pjs = Object.values(p.personajes ?? {});
  const quienes = new Set([c.actuante, ...acciones.map((a) => a.nombre)].filter(Boolean).map((x) => norm(x!)));
  const out = pjs.filter((x) => quienes.has(norm(x.jugador ?? "")) || quienes.has(norm(x.nombre))).map((x) => x.nombre);
  for (const n of c.controla ?? []) if (p.personajes[n] && !out.includes(n)) out.push(n);
  return out.length ? out : pjs.map((x) => x.nombre);
}

/** Palabras (oficios y tipos de sitio) que encabezan muchos nombres y no identifican a ninguno. */
const GENERICAS = /^(mercenari[oa]|boticari[oa]|alguacil|guardia|contratista|cirujan[oa]|mendig[oa]|capitan|herman[oa]|padre|madre|maestr[oa]|senor|senora|viud[oa]|hombre|mujer|puerta|puerto|casa|plaza|torre|puente|camino|posada|taberna|mercado|cripta|templo|aldea|ciudad|bosque|ruinas?|cueva|campamento|fortaleza|muralla|santa|santo|vieja|viejo|gran)$/;
/** Nombres conocidos de la partida que se mencionan en el texto de la escena, más los nombres propios escritos en las acciones. */
export function terminosDe(p: Partida, acciones: AccionEscrita[], reciente = ""): string[] {
  const escrito = acciones.map((a) => a.texto).join(" \n ");
  const propios = norm([
    escrito, reciente, p.secuencia?.escena ?? "",
    Object.keys(p.plano?.puntos ?? {}).join(" "),
    (p.combate?.orden ?? []).map((o) => o.nombre).join(" "),
    vivos(p).map((j) => j.nombre).join(" "),
    p.mapa?.posicion ? p.mapa.lugares?.[p.mapa.posicion]?.nombre ?? "" : "",
  ].join(" \n "));
  const conocidos = [
    ...Object.keys(p.pnjs ?? {}),
    ...Object.values(p.mapa?.lugares ?? {}).map((l) => l.nombre),
    ...Object.values(p.objetos ?? {}).map((o) => o.nombre),
    ...(p.trama?.arcos ?? []).map((a) => a.nombre),
    ...vivos(p).map((j) => j.nombre),
  ];
  const out = new Set<string>();
  for (const n of conocidos) {
    const k = norm(n).trim();
    const corta = k.split(/\s+/)[0];
    if (k && (propios.includes(k) || (corta.length >= 4 && !GENERICAS.test(corta) && new RegExp(`\\b${corta.replace(/[^a-z0-9]/g, "")}\\b`).test(propios)))) out.add(k);
  }
  // Nombres propios que escribe el jugador y el motor aún no tiene registrados (salen quizá en capítulos antiguos).
  for (const m of escrito.matchAll(/(?<![.!?¿¡]\s)(?<!^)\b[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{3,}\b/g)) out.add(norm(m[0]));
  for (const x of Object.values(p.personajes ?? {})) { out.delete(norm(x.nombre)); out.delete(norm(x.jugador ?? "")); }
  return [...out];
}

export function escenaDe(p: Partida, acciones: AccionEscrita[], c: ContextoEscena = {}): Escena {
  const dicho = norm(acciones.map((a) => a.texto).join(" \n "));
  const pjs = Object.values(p.personajes ?? {});
  const actores = actoresDe(p, acciones, c);
  const clases = [...new Set(actores.map((n) => p.personajes[n]?.clase).filter(Boolean) as string[])];
  const creacion = !pjs.length || !!c.sinFicha?.length || acciones.some((a) => a.texto.startsWith("FICHA DE PERSONAJE"));
  const combate = !!p.combate || vivos(p).length > 0 || RE.combate.test(dicho);
  const lanzador = pjs.some((x) => x.clase === "Hechicero" || (x.magia?.hechizos?.length ?? 0) > 0 || x.don === "magico");
  const magia = lanzador && RE.magia.test(dicho);
  // «Regreso al Vado a buscar a Vell» también es un viaje: basta con que nombren otro sitio del mapa y se muevan.
  const viaje = RE.viaje.test(dicho) || !!rutaDe(p, { dicho, viaje: false } as Escena) || !!(p.secuencia?.pendientes ?? []).some((x) => /de camino|viaj/i.test(x));
  const descanso = RE.descanso.test(dicho);
  const terminos = terminosDe(p, acciones, c.reciente);
  const nombraPnj = Object.keys(p.pnjs ?? {}).some((n) => terminos.includes(norm(n)));
  const dialogo = RE.dialogo.test(acciones.map((a) => a.texto.toLowerCase()).join(" ")) || RE.dialogo.test(dicho) || nombraPnj;
  const exploracion = RE.exploracion.test(dicho) || (!combate && !dialogo && !viaje && !descanso && !creacion);
  return { creacion, combate, dialogo, exploracion, viaje, descanso, magia, actores, clases, terminos, grupo: pjs.map((x) => norm(x.nombre)), dicho, correccion: !!c.correccion };
}

// ---------------------------------------------------------------- catálogo por escena

const SIEMPRE = ["prueba", "tirar_dados", "modificar_personaje", "condicion", "plano", "ubicacion", "tiempo", "consultar_reglas"];
const POR_ESCENA: Record<string, string[]> = {
  combate: ["atacar", "iniciativa", "aparecer_criatura", "danar_criatura", "habilidad_criatura", "siguiente_asalto", "terminar_combate", "accion_combate", "reaccion", "maniobra", "empunar", "anotar_herida", "detener_hemorragia", "salvacion_muerte", "estabilizar", "usar_recurso"],
  dialogo: ["saber", "idioma", "buscados", "crear_objeto", "pnj"],
  exploracion: ["encuentro", "aparecer_criatura", "iniciativa", "generar_botin", "crear_objeto", "examinar_objeto", "caida", "maniobra", "empunar", "saber"],
  viaje: ["viajar", "encuentro", "sustento", "descanso", "clima", "pasar_tiempo", "aparecer_criatura", "iniciativa"],
  descanso: ["descanso", "sustento", "pasar_tiempo", "detener_hemorragia", "estabilizar", "usar_recurso", "usar_vial"],
  magia: ["lanzar_hechizo", "comprender_magia", "aprender_tipo", "inventar_hechizo", "usar_recurso", "danar_criatura"],
  creacion: ["tirar_don_arcano", "guardar_personaje", "dote", "idioma"],
};
const DE_CLASE_GENERAL: Record<string, string[]> = {
  "Mercenario del Cuervo": ["usar_recurso", "estilo_combate"],
  "Caballero Juramentado": ["usar_recurso", "estilo_combate", "lanzar_hechizo"],
  "Cazador de Brujas": ["usar_recurso", "estilo_combate", "sal"],
  "Berserker de Ceniza": ["usar_recurso"],
  Flagelante: ["arte_marcial", "grabar_runa", "usar_recurso"],
  "Cantor de Pira": ["usar_recurso", "lanzar_hechizo"],
  Druida: ["usar_recurso", "lanzar_hechizo"],
  Artificiero: ["usar_recurso", "lanzar_hechizo"],
  Hechicero: ["lanzar_hechizo", "usar_recurso"],
};
/** Lo que el jugador escribe activa la firma de la acción aunque la escena no la traiga. */
const POR_PALABRA: [RegExp, string[]][] = [
  [/\b(explosiv|bombas?\b|petardos?\b)/, ["atacar", "iniciativa"]],
  [/\b(compr|vend[eio]|pago|paga|dinero|oro\b|monedas?)/, ["generar_botin", "crear_objeto"]],
  [/\b(saqu|loot|despoj|desvalij|botin|registro el cadaver|registro los cuerpos|cofre|arcon|baul)/, ["generar_botin", "examinar_objeto"]],
  [/\b(vial|antidoto|brebaje|pocion|bebo la|sangre de santo|amapola|unt(?:o|ar|e)\b|envenen|veneno|embadurn|hiel\b)/, ["usar_vial"]],
  [/\b(impregn|dardos?\b)/, ["dardos"]],
  [/\b(cae|caigo|salto|trepo|precipicio)/, ["caida"]],
  [/\b(presagi)/, ["presagio_criatura"]],
  [/\b(juro|juramento|voto)\b/, ["juramento", "romper_juramento"]],
  [/\bruna/, ["grabar_runa", "papeles"]],
  [/\b(barco|nave|bote|timon|zarp|naveg)/, ["nave"]],
  [/\btrampa/, ["trampa"]],
  [/\b(nado|nadar|nadando|nadamos|buce|sumer[gj]|zambull|ahog)|\b(al|en el|bajo el|por el|del) agua\b/, ["agua"]],
  [/\b(montura|caballo|monto|cabalg)/, ["montura"]],
  [/\b(enferm|fiebre|peste|contagi)/, ["enfermedad"]],
  [/\bbehelit/, ["behelit"]],
  [/\b(arte marcial|estilo|maestro)/, ["arte_marcial", "estilo_combate"]],
  [/\b(halcon|raton|mascota)/, ["mascota"]],
  [/\b(rastr|maldicion)/, ["rastro_magico"]],
  [/\b(nivel|dote|mejora|subo de)/, ["eleccion_nivel", "subir_nivel", "dote", "experiencia"]],
  [/\b(buscad|cartel|recompensa|contrato|capturo|entrego)/, ["buscados"]],
  [/\b(mision|encargo|cumplid|terminado el trabajo)/, ["experiencia"]],
  [/\b(concurso|mariscal)/, ["concurso_compania"]],
  [/\b(hazana|leyenda|fama)/, ["hazana", "coronar_leyenda"]],
  [/\b(sal\b|frascos? de sal)/, ["sal"]],
  [/\b(empuno|desenvain|saco (?:mi|la|el)|cambio de arma|escudo)/, ["empunar"]],
];

const DE_ESCENA: Partial<Record<"combate" | "magia" | "viaje" | "descanso", string[]>> = {
  combate: ["atacar", "iniciativa", "danar_criatura", "habilidad_criatura", "siguiente_asalto", "accion_combate", "reaccion", "maniobra"],
  magia: ["lanzar_hechizo"], viaje: ["viajar"], descanso: ["descanso"],
};
/** Si el modelo pide una acción de una escena que no se detectó, la escena lo es: la ronda siguiente lleva ya sus firmas y reglas. */
export function ampliarEscena(e: Escena, pedidas: AccionPedida[]): boolean {
  let cambia = false;
  for (const [k, acc] of Object.entries(DE_ESCENA) as ["combate", string[]][])
    if (!e[k] && pedidas.some((a) => acc.includes(a.accion))) { e[k] = true; cambia = true; }
  return cambia;
}

const activos = (e: Escena) => (["creacion", "combate", "dialogo", "exploracion", "viaje", "descanso", "magia"] as const).filter((k) => e[k]);
const pendienteDeNivel = (p: Partida, e: Escena) => e.actores.some((n) => (p.personajes[n]?.eleccion_pendiente?.length ?? 0) > 0);

/** Las acciones que llevan firma completa en esta escena. Las demás salen solo por nombre. */
export function accionesDeEscena(p: Partida, e: Escena): string[] {
  const s = new Set<string>(SIEMPRE);
  for (const k of activos(e)) for (const a of POR_ESCENA[k]) s.add(a);
  if (!e.creacion) for (const c of e.clases) { for (const a of ACCIONES_DE_CLASE[c] ?? []) s.add(a); for (const a of DE_CLASE_GENERAL[c] ?? []) s.add(a); }
  for (const [re, acc] of POR_PALABRA) if (re.test(e.dicho)) for (const a of acc) s.add(a);
  if (tarascaActiva(p)) s.add("encuentro"); // la Tarasca despierta se maneja con encuentro
  if (reglasForma(p) && Object.values(p.personajes ?? {}).some((x) => x.forma || x.forma_seg)) s.add("usar_recurso"); // Forma salvaje en curso
  if (estadoManoDM(p) || Object.values(p.jefes ?? {}).some((j) => j.definicion.negador)) s.add("usar_recurso"); // Mano Vacía
  if (estadoDemoniosDM(p) || Object.values(p.personajes ?? {}).some((x) => x.secuelas?.some((y) => ES_APOSTOL.test(y)))) s.add("usar_recurso"); // demonios
  if (reglasManoMundo(p) && /\b(palma|cartel)/.test(e.dicho)) { s.add("usar_recurso"); s.add("buscados"); }
  if (reglasHuesos(p) && (rastroActual(p) > 0 || estadoHuesosDM(p))) s.add("usar_recurso"); // huesos
  if (pendienteDeNivel(p, e)) for (const a of ["eleccion_nivel", "subir_nivel", "dote"]) s.add(a);
  if (e.correccion) s.add("reabrir_tiradas");
  if (avisoRegentes(p)) s.add("regente");
  if (p.behelit?.oferta) s.add("behelit");
  for (const a of accionesAhora(p)) s.delete(a); // su firma ya viaja en el bloque «SITUACIÓN»
  return herramientas.map((h) => h.name).concat("consultar_reglas").filter((n) => s.has(n));
}

const EXTRA_CATALOGO = `- actualizar_cronica(texto) — reescribe tu crónica completa (tu memoria).
- consultar_reglas(tema, nombre?) — tema: ficha, pnj, lugar, notas, memoria (con nombre: lo que tus anales, detalles y notas dicen de eso), accion (con nombre: esquema de la acción), clase (con nombre), criatura (con nombre), ambientacion, razas_clases, combate, viales, equipo, tesoro, estados, behelits, bestiario, mapa, magia, votos, artes, arcos, saber, clima, buscados, naves, agua, enfermedades, trampas, montura, guarida, descansos, compania, fama, espacio, pruebas, encuentros, condiciones, acciones, muerte, progresion, maniobras, recursos, manos, sustento, idiomas, dotes, leyenda, regentes.`;

export function catalogoDeEscena(p: Partida, e: Escena): string {
  const con = new Set(accionesDeEscena(p, e));
  const enBloque = new Set(accionesAhora(p));
  const lineas = herramientas.filter((h) => con.has(h.name)).map((h) => lineaDeAccion(h, reglasAtaduras(p), reglasEnemigos(p)));
  const resto = herramientas.map((h) => h.name).filter((n) => !con.has(n) && !enBloque.has(n));
  if (reglasHuesos(p)) lineas.push(LINEA_CATALOGO_HUESOS);
  if (reglasMano(p)) lineas.push(LINEA_CATALOGO_MANO);
  if (reglasDemonios(p)) lineas.push(LINEA_CATALOGO_DEMONIOS);
  if (reglasForma(p) && Object.values(p.personajes ?? {}).some((x) => x.clase === "Druida")) lineas.push(LINEA_CATALOGO_FORMA);
  if (reglasHechizos(p) && con.has("lanzar_hechizo")) lineas.push(LINEA_CATALOGO_HECHIZOS);
  return `## Acciones del motor\n${lineas.join("\n")}\n${EXTRA_CATALOGO}\n- Otras acciones, sin firma en este turno (si necesitas una: consultar_reglas {tema: "accion", nombre} y repite): ${resto.join(", ")}.`;
}

// ---------------------------------------------------------------- reglas por escena

/** Las líneas (viñetas) de un bloque que empiezan por alguno de los prefijos, tal cual: así no hay dos versiones de la misma regla. */
export function lineasDe(bloque: string, ...prefijos: string[]): string {
  const l = bloque.split("\n");
  return prefijos.map((x) => {
    const r = l.find((y) => y.startsWith(x));
    if (!r) throw new Error(`Falta la línea «${x}»`);
    return r;
  }).join("\n");
}

/** Temas de reglas que el modo ahorro puede dejar fuera, con su texto (consultar_reglas {tema}). */
const TEMAS: Record<string, () => string> = {
  espacio: () => REGLAS_ESPACIO_TIEMPO, pruebas: () => REGLAS_PRUEBAS, encuentros: () => REGLAS_ENCUENTROS, condiciones: () => REGLAS_CONDICIONES,
  acciones: () => `${REGLAS_ACCIONES}\n\n${COMBATE}\n\n${HERIDAS}`, muerte: () => REGLAS_MUERTE, progresion: () => REGLAS_PROGRESION,
  maniobras: () => REGLAS_MANIOBRAS, recursos: () => REGLAS_RECURSOS, manos: () => REGLAS_MANOS,
  sustento: () => REGLAS_SUSTENTO, idiomas: () => REGLAS_IDIOMAS, dotes: () => REGLAS_DOTES, leyenda: () => `${REGLAS_LEYENDA}\n\n${GUIA_FAMA}`, regentes: () => REGLAS_REGENTES,
};

const avisoRegentes = (p: Partida) => {
  const e = p.regentes;
  return !!e && e.sinJugada >= 10;
};
const hayCaido = (p: Partida) => Object.values(p.personajes ?? {}).some((x) => x.pv <= 0 && !x.condiciones.includes("muerto"));

/** Los temas de reglas que sí viajan en la llamada de decisión. */
export function temasDeEscena(p: Partida, e: Escena): string[] {
  const s = new Set<string>(["pruebas", "espacio"]);
  if (e.combate) for (const t of ["acciones", "condiciones", "manos", "maniobras", "muerte", "recursos"]) s.add(t);
  if (e.exploracion) for (const t of ["encuentros", "maniobras"]) s.add(t);
  if (e.viaje) for (const t of ["encuentros", "sustento"]) s.add(t);
  if (e.descanso) for (const t of ["recursos", "sustento"]) s.add(t);
  if (e.creacion) for (const t of ["dotes", "idiomas", "sustento"]) s.add(t);
  if (hayCaido(p)) s.add("muerte");
  if (pendienteDeNivel(p, e) || /\b(nivel|dote)\b/.test(e.dicho)) { s.add("progresion"); s.add("dotes"); }
  if (/\b(idioma|lengua|entiendo)/.test(e.dicho)) s.add("idiomas");
  if (/\b(hazana|leyenda|fama)/.test(e.dicho)) s.add("leyenda");
  if (avisoRegentes(p)) s.add("regentes");
  return Object.keys(TEMAS).filter((t) => s.has(t));
}

const lineaNoCargadas = (p: Partida, cargados: string[], clases: string[]) => {
  const fuera = Object.keys(TEMAS).filter((t) => !cargados.includes(t));
  const otras = Object.keys(REGLAS_DE_CLASE).filter((c) => !clases.includes(c));
  return `## Reglas que no van en este turno\nPídelas con consultar_reglas {tema} si hacen falta: ${fuera.join(", ")}. Las de clase, con {tema: "clase", nombre} (${otras.join(", ")}).`;
};

const DECIDIR = `Eres el árbitro del Dungeon Master de una campaña de dark fantasy (reglas de D&D 5e, en español). En este paso NO narras: solo decides qué acciones del motor hacen falta para resolver lo que intentan los jugadores (y, en combate, los turnos de enemigos, PNJ y ausentes que te tocan según «TURNOS DE COMBATE»). Otro paso narrará con los resultados.`;

// ---------------------------------------------------------------- lo que pesa aquí (determinista: sitio, ruta, compromisos, peligros y secretos)

type Sitio = { nombre: string; region: string; x: number; y: number; descripcion?: string; tipo?: string; ciudad?: string };
/** Palabras de un nombre de sitio que lo señalan («molino», «orma»…), sin artículos ni preposiciones. */
const palabrasDe = (nombre: string) => norm(nombre).split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
const tiene = (texto: string, palabra: string) => new RegExp(`\\b${palabra}\\b`).test(texto);
/** Los sitios que un texto nombra: por el nombre entero o por una palabra que solo lleva ese sitio («el molino»). */
function sitiosNombrados(texto: string, sitios: Sitio[]): Sitio[] {
  const t = norm(texto);
  return sitios.filter((l) => t.includes(norm(l.nombre)) || palabrasDe(l.nombre).some((w) => tiene(t, w) && sitios.filter((o) => palabrasDe(o.nombre).includes(w)).length === 1));
}
/** Distancia de un punto al tramo a–b (en píxeles del mapa ≈ km). */
function alTramo(q: Sitio, a: Sitio, b: Sitio): number {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)) : 0;
  return Math.hypot(q.x - a.x - t * dx, q.y - a.y - t * dy);
}
const SE_MUEVE = /\b(voy|vamos|vamonos|salgo|salimos|entro|entramos|subo|subimos|bajo|bajamos|camino|caminamos|corro|corremos|huyo|huimos|parto|partimos|regres|volvemos|vuelvo|me acerco|nos acercamos|me dirijo|nos dirigimos|viaj|zarp|naveg|cabalg|sigo|seguimos|avanz|cruz|retroced|me alejo|nos alejamos|me pongo|me coloco|me aparto|me cubro|salto|trepo|nado|me escabullo|marcho|marchamos|nos ponemos en camino)/;

export interface Ruta { desde: Sitio; hasta: Sitio; pasa: Sitio[]; km: number }
/** El sitio donde están, a dónde dicen ir y por dónde se pasa. */
export function rutaDe(p: Partida, e: Escena): Ruta | null {
  const sitios = Object.values(p.mapa?.lugares ?? {}) as unknown as Sitio[];
  const desde = p.mapa?.posicion ? (p.mapa.lugares[p.mapa.posicion] as unknown as Sitio) : undefined;
  if (!desde || !SE_MUEVE.test(e.dicho)) return null;
  const nombrados = sitiosNombrados(e.dicho, sitios).filter((l) => l.nombre !== desde.nombre);
  const enMarcha = p.mapa.ruta ? (p.mapa.lugares[p.mapa.ruta.hasta] as unknown as Sitio) : undefined;
  const lejos = (l: Sitio) => Math.hypot(l.x - desde.x, l.y - desde.y);
  const hasta = nombrados.sort((a, b) => lejos(b) - lejos(a))[0] ?? (e.viaje ? enMarcha : undefined);
  if (!hasta) return null;
  const km = kmEntre(desde, hasta);
  const margen = desde.ciudad && desde.ciudad === hasta.ciudad ? 15 : Math.max(25, km * 0.2);
  const texto = norm(`${desde.descripcion ?? ""} ${hasta.descripcion ?? ""}`);
  const pasa = sitios.filter((l) => l.nombre !== desde.nombre && l.nombre !== hasta.nombre && (alTramo(l, desde, hasta) <= margen || texto.includes(norm(l.nombre)) || nombrados.includes(l))).sort((a, b) => lejos(a) - lejos(b)).slice(0, 6);
  return { desde, hasta, pasa, km };
}

/** Lo que convierte una frase en algo que no se puede olvidar al resolver. */
const PESA = /\b(promet|promes|jur[oóa]|juraron|juramento|deuda|debe[ns]?\b|pacto|trato|plazo|antes de|secreto|a cambio|no (?:volver|entrar|cruzar|usar|encender|llevar|decir|mat)|nunca|jamas|peligr|amenaz|acech|emboscad|venen|venga[rn]|venganza|enemig|prohib|maldi|ahogad|trampa|vigila)/i;
const JURADO = /\b(promet|promes|jur[oóaé]|juraron|juramento)/i;
const frasesDe = (t: string) => String(t ?? "").split(/(?<=[.!?…])\s+|\n+|;\s+/).map((x) => x.trim()).filter((x) => x.length > 12);
export const LIMITE_PESA = 900;

/** Compromisos, juramentos, peligros conocidos y secretos ligados a este sitio, al destino, a la ruta o a quien está presente; y los juramentos del grupo. */
export function lazosDeLaEscena(p: Partida, e: Escena, m: Memoria): string[] {
  const sitios = Object.values(p.mapa?.lugares ?? {}) as unknown as Sitio[];
  const ruta = rutaDe(p, e);
  const aqui = p.mapa?.posicion ? (p.mapa.lugares[p.mapa.posicion] as unknown as Sitio) : undefined;
  const enJuego = [aqui, ruta?.hasta, ...(ruta?.pasa ?? []), ...sitiosNombrados(e.dicho, sitios)].filter(Boolean) as Sitio[];
  const destino = [ruta?.hasta, ...(ruta?.pasa ?? [])].filter(Boolean) as Sitio[];
  const gente = Object.values(p.pnjs ?? {}).filter((x) => menciona(x.nombre, e.terminos) || nombra(e.dicho, norm(x.nombre)));
  const fuentes: [string, string][] = [
    ...(p.notas_mundo ?? []).map((t) => ["", t] as [string, string]),
    ...m.anales.map((t) => ["", t] as [string, string]),
    ...m.detalles.map((t) => ["", t] as [string, string]),
    ["", m.diario],
    ["secreto tuyo: ", m.cronica],
    ...enJuego.map((l) => ["", `${l.nombre}: ${l.descripcion ?? ""}`] as [string, string]),
  ];
  const halladas: { texto: string; peso: number; i: number }[] = [];
  const vistas = new Set<string>();
  let i = 0;
  for (const [marca, entrada] of fuentes) {
    // Un capítulo o una nota que habla del destino arrastra sus frases de peso aunque no lo repitan en cada una.
    const lugarEntrada = sitiosNombrados(entrada ?? "", destino).length > 0;
    for (const f of frasesDe(entrada)) {
      i++;
      if (!PESA.test(f) || vistas.has(norm(f))) continue;
      vistas.add(norm(f));
      const t = norm(f);
      const enDestino = sitiosNombrados(f, destino).length > 0;
      const enSitio = sitiosNombrados(f, enJuego).length > 0 || destino.some((l) => tiene(t, palabrasDe(l.nombre)[0] ?? "—"));
      const conGente = gente.some((x) => menciona(f, [norm(x.nombre)]));
      const jurado = JURADO.test(f);
      const ligada = enDestino || enSitio || lugarEntrada || conGente;
      if (!ligada && !jurado && !marca) continue;
      const peso = (enDestino ? 6 : 0) + (enSitio ? 3 : 0) + (lugarEntrada ? 2 : 0) + (conGente ? 3 : 0) + (jurado ? 4 : 0) + (marca ? 3 : 0) + (e.grupo.some((n) => t.includes(n)) ? 1 : 0);
      halladas.push({ texto: marca + corta(f, 220), peso, i });
    }
  }
  const elegidas: typeof halladas = [];
  let car = 0;
  for (const h of halladas.sort((a, b) => b.peso - a.peso || b.i - a.i)) {
    if (car + h.texto.length > LIMITE_PESA) continue;
    car += h.texto.length;
    elegidas.push(h);
  }
  return elegidas.sort((a, b) => a.i - b.i).map((h) => h.texto);
}

const BAJO_TECHO = /\b(sala|cuarto|habitacion|posada|taberna|casa|cripta|sotano|interior|dentro|despensa|cocina|establo|granero|cueva|tunel|nave central|capilla|celda)\b/;
const AL_RASO = /\b(plaza|camino|calle|bosque|puente|patio|exterior|fuera del?|orilla|campo|ladera|cruce|muelle|claro)\b/;

const COMUNES = /^(para|pero|como|este|esta|esto|algo|nada|todo|solo|quien|antes|despues|aunque|porque|cuando|donde|desde|hasta|sobre|entre|todos|nunca|noche|grupo|prometio|promesa|juraron|juramento|secreto)$/;
const clavesDe = (t: string) => new Set(norm(t).split(/[^a-z0-9ñ]+/).filter((w) => w.length > 3 && !COMUNES.test(w)));
/** ¿Alguna frase de lo ya narrado vuelve sobre este lazo? (tres palabras con contenido en común). */
export function yaRecordado(lazo: string, narrado: string): boolean {
  const claves = clavesDe(lazo);
  return frasesDe(narrado).some((f) => [...clavesDe(f)].filter((w) => claves.has(w)).length >= 3);
}

// ---------------------------------------------------------------- horas de viaje según el mapa (solo modo ahorro)

/** Lo que se camina en un turno sin marcha forzada. */
export const JORNADA_H = 8;
const SIN_PARAR = /\b(sin parar|sin detener|sin descansar|toda la noche|dia y noche|marcha forzada|a marchas forzadas|no paramos|no nos detenemos)/;
/** Horas a pie (en medias horas) para unos km en línea recta del mapa. */
const horasDeMapa = (km: number, ritmo: keyof typeof KM_H = "normal", terreno: keyof typeof FACTOR = "camino") => Math.max(0.5, Math.round((km / (KM_H[ritmo] * FACTOR[terreno])) * 2) / 2);

/**
 * Cuando los jugadores mandan viajar y origen y destino están en el mapa, las horas de `viajar` son las del mapa (no las que ponga el modelo)
 * y la `ubicacion` queda de acuerdo con ellas: si es más de una jornada y no dicen que no paran, caminan 8 h y quedan de camino.
 * Devuelve la lista corregida; null si no hay nada que corregir.
 */
export function corregirViaje(p: Partida, e: Escena, pedidas: AccionPedida[], acciones: { nombre: string; texto: string }[]): AccionPedida[] | null {
  const viaje = pedidas.find((a) => a.accion === "viajar");
  const desde = p.mapa?.posicion ? (p.mapa.lugares[p.mapa.posicion] as unknown as Sitio) : undefined;
  if (!viaje || !desde || !SE_MUEVE.test(e.dicho)) return null;
  const sitio = (n: unknown) => Object.values(p.mapa.lugares).find((l) => norm(l.nombre) === norm(String(n ?? ""))) as unknown as Sitio | undefined;
  const u = pedidas.find((a) => a.accion === "ubicacion");
  const enCamino = sitio(u?.datos?.viajando_hacia);
  const puesto = sitio(u?.datos?.lugar);
  const ruta = rutaDe(p, e);
  const hasta = enCamino ?? (puesto && puesto.nombre !== desde.nombre ? puesto : ruta?.hasta);
  if (!hasta || travesia(desde, hasta)) return null;
  const ritmo = (viaje.datos?.ritmo as keyof typeof KM_H) in KM_H ? (viaje.datos.ritmo as keyof typeof KM_H) : "normal";
  const terreno = (viaje.datos?.terreno as keyof typeof FACTOR) in FACTOR ? (viaje.datos.terreno as keyof typeof FACTOR) : "camino";
  const lejos = (l: Sitio) => kmEntre(desde, l);
  // Un alto a mitad solo vale si es un sitio del camino (el que dice ubicacion o el que nombra el motivo); un «progreso» suelto no: sale de las horas inventadas.
  const motivo = norm(String(viaje.datos?.motivo ?? ""));
  const enRuta = (ruta?.hasta.nombre === hasta.nombre ? ruta.pasa : []).find((l) => /llega[n]? (al|a la|hasta)/.test(motivo) && motivo.includes(norm(l.nombre)));
  const parada = [puesto, enRuta].find((l) => l && l.nombre !== desde.nombre && l.nombre !== hasta.nombre && lejos(l) < lejos(hasta));
  // Si ya iban de camino hacia allí, solo queda el resto.
  const hecho = p.mapa.ruta && p.mapa.lugares[p.mapa.ruta.hasta]?.nombre === hasta.nombre ? p.mapa.ruta.progreso : 0;
  const total = horasDeMapa(lejos(parada ?? hasta) * (parada ? 1 : 1 - hecho), ritmo, terreno);
  const tope = SIN_PARAR.test(e.dicho) ? 24 : JORNADA_H;
  const horas = Math.min(total, tope);
  const alto = parada && total <= tope ? parada : undefined;
  const progreso = alto ? 0 : horas >= total && !parada ? 1 : Math.round((hecho + (1 - hecho) * (horas / horasDeMapa(lejos(hasta) * (1 - hecho), ritmo, terreno))) * 100) / 100;
  const cita = acciones.map((a) => a.texto).find((t) => SE_MUEVE.test(norm(t)))?.slice(0, 200);
  const destino: AccionPedida = { accion: "ubicacion", datos: progreso >= 1 ? { lugar: hasta.nombre } : { lugar: (alto ?? desde).nombre, viajando_hacia: hasta.nombre, progreso } };
  return [...pedidas.filter((a) => a.accion !== "viajar" && a.accion !== "ubicacion" && a.accion !== "tiempo"), { accion: "viajar", datos: { ...viaje.datos, horas, ritmo, terreno, ...(cita ? { cita } : {}) } }, destino];
}

/** El sitio exacto, quién está, la ruta y lo que pesa: viaja en las dos llamadas. */
export function pesaAqui(p: Partida, e: Escena, m: Memoria, yaNarrado = ""): string {
  const aqui = p.mapa?.posicion ? p.mapa.lugares[p.mapa.posicion] : undefined;
  const situado = /DÓNDE ESTAMOS:\s*([^\n]+)/.exec(m.diario ?? "")?.[1];
  const escena = p.plano?.escena || p.secuencia?.escena || situado || ""; // la situación se escribe de tarde en tarde: lo último manda
  const t = norm(escena);
  // Manda la palabra que sale primero: «en el patio de la posada» es al raso; «la sala de la posada», bajo techo.
  const dentro = t.search(BAJO_TECHO), raso = t.search(AL_RASO);
  const techo = raso >= 0 && (dentro < 0 || raso < dentro) ? "al aire libre" : dentro >= 0 ? "bajo techo (lo de fuera no se ve ni se alcanza desde aquí)" : "";
  const presentes = Object.entries(p.plano?.puntos ?? {}).filter(([, x]) => (x as { tipo?: string }).tipo === "pj" || (x as { tipo?: string }).tipo === "pnj").map(([n]) => n);
  const ruta = rutaDe(p, e), piezas = juicioDePiezas(p, e.dicho);
  // Lo que la narración reciente ya recordó se marca y va al final: el mismo aviso no se dice dos veces.
  const lazos = lazosDeLaEscena(p, e, m).map((x) => (!x.startsWith("secreto") && yaRecordado(x, yaNarrado) ? `${x} (ya recordado: no lo repitas)` : x)).sort((a, b) => Number(a.endsWith("repitas)")) - Number(b.endsWith("repitas)")));
  return [
    "## Dónde están ahora mismo",
    [aqui && `${aqui.nombre} (${aqui.region}).`, escena && `Escena: ${corta(escena, 200)}`, techo && `Están ${techo}.`, presentes.length && `Presentes: ${presentes.join(", ")}.`].filter(Boolean).join(" "),
    SE_MUEVE.test(e.dicho) ? "" : "Nadie ha dicho que se mueva de aquí: no cambies a nadie de sala ni de lugar.",
    ruta ? `\n## Ruta pedida\nDe ${ruta.desde.nombre} a ${ruta.hasta.nombre}: ≈ ${ruta.km} km (${rumboEntre(ruta.desde, ruta.hasta).texto}), ≈ ${horasDeMapa(ruta.km)} h a pie.${ruta.pasa.length ? ` Por el camino: ${ruta.pasa.map((l) => l.nombre).join(" → ")}.` : ""}${horasDeMapa(ruta.km) > JORNADA_H && !SIN_PARAR.test(e.dicho) ? ` Es más de una jornada: en este turno caminan ${JORNADA_H} h y quedan de camino (viajar horas=${JORNADA_H}; ubicacion con viajando_hacia ${ruta.hasta.nombre}, progreso ${Math.round((JORNADA_H / horasDeMapa(ruta.km)) * 100) / 100}); seguir sin parar es marcha forzada y solo si lo piden.` : ` viajar lleva horas=${horasDeMapa(ruta.km)}.`}` : "",
    lazos.length ? `\n## Lo que pesa aquí (compromisos, juramentos, peligros y secretos ligados al sitio, al camino o a los presentes)\n${lazos.map((x) => `- ${x}`).join("\n")}\nNada de esto anula una orden clara: se cumple en este turno; lo que choque, en una frase o gesto y con sus consecuencias. Un recordatorio como mucho, el que más importe. Un plazo o un peligro del camino no detiene el viaje: aparece donde toca. Los secretos, sin revelarlos.` : "",
    piezas && `\n## ${piezas}`,
  ].filter(Boolean).join("\n");
}

/** En el modo ahorro, cambiar de lugar lejano sin `viajar` (ni nave) se rechaza: se saltaría el tiempo, el sustento y los encuentros. */
export function faltaViajar(p: Partida, pedidas: AccionPedida[], yaHechas: AccionPedida[]): string | null {
  const viaja = [...pedidas, ...yaHechas].some((a) => a.accion === "viajar" || a.accion === "nave");
  const desde = p.mapa?.posicion ? p.mapa.lugares[p.mapa.posicion] : undefined;
  if (viaja || !desde || p.mapa.ruta) return null;
  for (const a of pedidas) {
    if (a.accion !== "ubicacion") continue;
    const hasta = Object.values(p.mapa.lugares).find((l) => norm(l.nombre) === norm(String(a.datos?.lugar ?? "")));
    if (hasta && kmEntre(desde, hasta) > 10) return `No se ha movido al grupo: para ir de ${desde.nombre} a ${hasta.nombre} usa viajar (≈ ${Math.max(1, Math.round(kmEntre(desde, hasta) / 4.8))} h), mira si toca encuentro y después ubicacion.`;
  }
  return null;
}

/** Lo que en la comparación a ciegas falló al decidir por separado (mover al grupo sin que lo dijera, viajar sin las reglas de viaje). */
const ANTES_DE_RESOLVER = `## Antes de resolver
- Cada acción ocurre donde está su personaje. Si el objetivo no está a la vista o al alcance (otra sala, otro lugar), no la resuelvas ni muevas a nadie: quien narra lo explicará. Nunca cambies de sitio a un personaje que no lo haya dicho.
- Dentro de la misma ciudad se va con ubicacion y tiempo (10-60 min), sin viajar; al salir de ella, ubicacion con un lugar de fuera. Ir de un lugar a otro se resuelve con viajar (horas según la distancia real del mapa, ritmo y terreno) y ubicacion con viajando_hacia, nunca con tiempo suelto. Si el camino pasa por un puente, un paso u otro sitio conocido, el grupo pasa por ahí. En camino, mira si toca encuentro.
- Lo que un jugador dice que hace se resuelve ENTERO en este turno, aunque rompa un juramento, un plazo o un peligro conocido. Solo si la orden arrastra a algo NO dicho que quizá no ven (la ruta cruza el puente que juraron no cruzar de noche), avanza hasta ese punto y que elijan allí.`;

const FORMATO_DECIDIR = `## Cómo responder (obligatorio)
Responde SOLO con un objeto JSON, sin texto ni comentarios: {"acciones":[{"accion":"prueba","datos":{…}}],"otra":false}
- Mete en la lista, en orden, TODO lo que puedas resolver ya (tirada, ataques propios y enemigos, movimientos en el plano, reloj, lugar, ficha). Los ataques llevan su daño (dano) para que se aplique solo.
- "otra": true SOLO si hay algo que no puedes decidir sin ver el resultado de estas (p. ej. qué pasa si la prueba sale, o a quién ataca el enemigo que quede). El programa te devolverá los resultados y pedirás lo que falte.
- Si no hace falta ninguna acción (charla, mirar algo evidente, sin incertidumbre ni coste): {"acciones":[]}
- No registres lo que solo vaya a nacer del relato (PNJ nuevos, notas, promesas, trama): eso lo anota quien narra.`;

/** La parte fija (estable mientras no cambie la escena) de la llamada de decisión. */
export function sistemaDecidir(p: Partida, e: Escena): string {
  const temas = temasDeEscena(p, e);
  const partes: string[] = [
    DECIDIR,
    ANTES_DE_RESOLVER,
    "## Arbitraje\n" + [
      lineasDe(BASE, "- Pruebas, habilidades", "- NO inventes heridas", "- Las fichas guardadas"),
      lineasDe(INTERPRETACION, "- Quién es quién", "- Lo que escribe un jugador", "- Si una acción encadena", "- Toda acción de resultado"),
    ].join("\n"),
  ];
  if (e.creacion) partes.push(lineasDe(BASE, "- Inicio, en orden") + "\n" + lineasDe(INTERPRETACION, "- FORMULARIO DE PERSONAJE", "- GÉNERO", "- Al crear un personaje"), razasYClasesCortas());
  for (const t of temas) partes.push(TEMAS[t]!());
  if (!e.creacion) for (const c of e.clases) if (REGLAS_DE_CLASE[c]) partes.push(REGLAS_DE_CLASE[c]);
  if (!e.creacion && Object.values(p.personajes ?? {}).some((x) => e.clases.includes(x.clase) && cazadorNuevo(x))) partes.push(REGLAS_MARCA);
  if (e.magia || e.clases.includes("Hechicero")) partes.push(REGLAS_HECHICERO);
  if (artesEnJuego(p, e)) partes.push(REGLAS_ARTES);
  const resto = [
    e.combate && "- Criaturas y jefes", e.dialogo && "- Qué sabe cada PNJ", (e.magia || e.clases.includes("Hechicero")) && "- Magia con",
    (e.viaje || e.exploracion) && "- Mapa", (e.viaje || e.descanso || e.magia || e.combate) && "- Detalles",
    (e.combate || /\b(vial|pocion|antidoto|botin|saque|veneno|envenen)/.test(e.dicho)) && "- Viales", (!!p.behelit?.oferta || /behelit/.test(e.dicho)) && "- Behelits",
  ].filter(Boolean) as string[];
  if (resto.length) partes.push("## Sistemas\n" + lineasDe(RESTO, ...resto));
  partes.push(lineaNoCargadas(p, temas, e.creacion ? [] : e.clases), catalogoDeEscena(p, e), FORMATO_DECIDIR);
  return partes.join("\n\n");
}

const artesEnJuego = (p: Partida, e: Escena) =>
  e.combate && (e.clases.includes("Flagelante") || Object.values(p.personajes ?? {}).some((x) => e.actores.includes(x.nombre) && (x.artes?.length ?? 0) > 0) || vivos(p).some((j) => (j.definicion?.artes?.length ?? 0) > 0));

/** Acciones que la llamada de narración puede escribir como registro (nada que tire dados). */
export const ACCIONES_DE_REGISTRO = ["pnj", "anotar_mundo", "trama", "plano", "ubicacion", "modificar_personaje", "anotar_herida", "tiempo", "crear_objeto", "actualizar_cronica"];

const FORMATO_NARRAR = `## Registro y peticiones (los jugadores no lo ven)
Tras el relato, si de él nace algo que deba recordarse (un PNJ nuevo o que cambia, un nombre, una promesa, una deuda, un precio, un objeto que cambia de manos, un sitio al que se llega, un movimiento, un avance de la trama), escríbelo así, antes de la marca de secuencia:
<<registro [{"accion":"pnj","datos":{…}},{"accion":"anotar_mundo","datos":{"nota":"…"}}]>>
- Solo registras lo que el relato dice y lo que NO esté ya en «LO QUE YA SE HA RESUELTO». Sin nada nuevo, no escribas el bloque.
- Si para narrar te falta una tirada, un ataque, una regla o un recuerdo que no tienes, NO lo inventes: responde ÚNICAMENTE con <<motor [{"accion":"prueba","datos":{…}}]>> (vale consultar_reglas) y el programa te devolverá el resultado. Si en lo resuelto ya hay ataques, el asalto de este turno está COMPLETO, aunque el contador marque el siguiente: no pidas más ataques, nárralo.`;

const SECRETOS_Y_COHERENCIA = `## Coherencia y secretos
- LO QUE YA SE HA RESUELTO es lo que pasó: cuéntalo tal cual (éxitos, fallos, golpes, caídas), sin cambiar un resultado ni añadir heridas, muertes, hallazgos u objetos que no estén ahí. Si no hubo tirada, no des por logrado algo incierto.
- SECRETOS: la crónica, la trama interna, los motivos, las criaturas, los objetos y lo que un PNJ esconde son solo tuyos; no los digas ni los dejes adivinar antes de que los personajes los descubran.
- «Dónde están ahora mismo» y «Lo que pesa aquí» mandan: nadie cambia de sala ni de lugar si su jugador no lo dijo; lo que un jugador dice que hace ocurre en este turno, sin pedir confirmación; si choca con un juramento, un plazo o un peligro, una frase o gesto y sus consecuencias; como mucho un recordatorio, nunca repetido.
- No contradigas los anales, la situación, los detalles, las notas, la ficha ni el plano; lo que cambie, cuéntalo como cambio. No inventes pasado que no esté en tu memoria: si no lo tienes, pídelo con consultar_reglas {tema: "memoria", nombre}.
- Tu memoria: ANALES (capítulos vividos, canon), SITUACIÓN ACTUAL, DETALLES, notas de campaña y turnos recientes se escriben solos; la crónica (actualizar_cronica, menos de 2500 caracteres, entera) es para tus secretos y planes.`;

/** Firmas resumidas de lo que la narración registra (los nombres de los campos son los del motor; t-ahorro lo comprueba). */
export const FIRMAS_REGISTRO = `## Firmas del registro (? = opcional)
- pnj(nombre, rol?, voz?, quiere?, actitud?, estado?, en_escena?, dijo?, agenda?, arco?, saber?: vulgo|letrado|alto)
- anotar_mundo(nota, reemplaza?, olvidar?)
- trama(objetivo?, proximo_paso?, revelar_pista?, abrir_arco?, premisa?, quien?, quiere?, porque?, si_nadie_lo_frena?, situacion?, avanzar_arco?, fase?: nudo|desenlace, hito?, cerrar_arco?, conseguido?, costo?, amenaza?, avanzar_amenaza?)
- plano(escena?, poner?: [{nombre, tipo?, ref?, direccion?: N|NE|E|SE|S|SO|O|NO, metros?, nota?}], mover?: [{nombre, direccion?, metros?, hacia?, de?}], quitar?: [texto])
- ubicacion(lugar, region?, tipo?, descripcion?, dentro?: true|false (de la ciudad), cerca_de?, direccion?: N|NE|E|SE|S|SO|O|NO, distancia?: pegado|cerca|lejos|muy_lejos, viajando_hacia?, progreso?: 0-1)
- modificar_personaje(nombre, armadura?: [piezas que lleva puestas], oro_cambio?, agregar_objetos?, quitar_objetos?, agregar_condiciones?, quitar_condiciones?, pv_cambio?, notas?)
- anotar_herida(nombre, texto?, quitar?, cita?) · tiempo(avanzar?: {minutos?, horas?, dias?}, fijar?: {dia, hora, minuto}, motivo?, cita?) · crear_objeto(nombre, calidad: defectuoso|normal|de calidad|encantado|maldito|reliquia|legendario, apariencia, verdad?, precio?) · actualizar_cronica(texto)`;

/** Las firmas del registro, con los campos de ataduras solo en las partidas que las usan. */
const firmasRegistro = (p: Partida) => (reglasAtaduras(p)
  ? FIRMAS_REGISTRO.replace("si_nadie_lo_frena?, ", "si_nadie_lo_frena?, ata?: [{pj, tipo, pierde, gancho?, secuela?}], libre?, ").replace("costo?, ", "costo?, lo_suyo?: salvado|perdido, secuela?: {pj, tipo?, texto}, cerrar_secuela?, ")
  : FIRMAS_REGISTRO);

/** La parte fija de la llamada de narración: tono, límites, formato, continuidad, secretos y registro. */
export function sistemaNarrar(p: Partida, e: Escena, conAventuras = false): string {
  const partes: string[] = [
    BASE.split("\n")[0],
    [
      lineasDe(BASE, "- Narras, interpretas", "- LÍMITE DE NARRACIÓN", "- Decisiones con consecuencias", "- Las acciones de varios", "- Formato:"),
      lineasDe(INTERPRETACION, "- Quién es quién", "- Lo que escribe un jugador", "- No hables al jugador", "- GÉNERO", "- La ficha, las notas", "- Si no entiendes"),
      conAventuras ? lineasDe(INTERPRETACION, "- Con «AVENTURAS") : "",
    ].filter(Boolean).join("\n"),
    SECRETOS_Y_COHERENCIA,
  ];
  if (e.creacion) partes.push(lineasDe(BASE, "- Inicio, en orden") + "\n" + lineasDe(INTERPRETACION, "- FORMULARIO DE PERSONAJE", "- Al crear un personaje"), razasYClasesCortas());
  partes.push(MUNDO, REGLAS_NARRATIVA_BASE);
  if (e.combate) partes.push(lineasDe(COMBATE, "- En combate la mesa sigue la iniciativa"), lineasDe(HERIDAS, "- Las heridas son notas"));
  if (e.magia) partes.push(lineasDe(RESTO, "- Magia con"));
  if (e.viaje || e.exploracion) partes.push(lineasDe(RESTO, "- Mapa"));
  partes.push(firmasRegistro(p), FORMATO_NARRAR, REGLAS_SECUENCIA);
  return partes.join("\n\n");
}

// ---------------------------------------------------------------- memoria y estado relevantes

const nombra = (t: string, x: string) => { const corta = x.split(/\s+/)[0]; return t.includes(x) || (corta.length >= 4 && !GENERICAS.test(corta) && new RegExp(`\\b${corta.replace(/[^a-z0-9]/g, "")}\\b`).test(t)); };
const menciona = (texto: string, terminos: string[]) => { const t = norm(texto); return terminos.some((x) => nombra(t, x)); };
/** Cuánto toca un recuerdo a la escena: manda lo que el jugador nombra; luego quien actúa; luego el resto de la escena. */
const peso = (texto: string, e: Escena) => {
  const t = norm(texto);
  return e.terminos.reduce((n, x) => n + (nombra(t, x) ? (nombra(e.dicho, x) ? 10 : 1) : 0), 0) + (e.actores.some((a) => t.includes(norm(a))) ? 3 : 0) + (e.grupo.some((a) => t.includes(a)) ? 2 : 0);
};
/** Los `max` que más pesan (a igualdad, los más nuevos), en su orden original. */
function losQueMasTocan(lista: string[], e: Escena, max: number, minimo: (x: string) => boolean): string[] {
  const elegidos = new Set(lista.map((x, i) => ({ x, i, p: peso(x, e) })).filter((y) => minimo(y.x)).sort((a, b) => b.p - a.p || b.i - a.i).slice(0, max).map((y) => y.i));
  return lista.filter((_, i) => elegidos.has(i));
}
const COMPROMISO = /\b(promet|promes|jur[oóa]|deuda|debe[ns]?\b|pacto|trato|plazo|antes de|secreto|a cambio)/i;
const corta = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t);

/** Nombres propios de un texto (para el índice de lo omitido). */
export function nombresDe(textos: string[], max = 25): string[] {
  const c = new Map<string, number>();
  for (const t of textos) for (const m of t.matchAll(/(?<=[a-záéíóúñ,;] )[A-ZÁÉÍÓÚÑ][a-záéíóúñ]{3,}(?: [A-ZÁÉÍÓÚÑ][a-záéíóúñ]{3,})?/g)) c.set(m[0], (c.get(m[0]) ?? 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, max).map((x) => x[0]);
}

export interface Memoria { diario: string; anales: string[]; detalles: string[]; cronica: string; aventuras?: string }

export const ANALES_ENTEROS = 2;
export const DETALLES_RECIENTES = 10;

/** La memoria que viaja al narrar: entero lo reciente, la situación y la crónica; de lo demás, lo que menciona algo de la escena, y un índice de lo omitido. */
export function memoriaRelevante(m: Memoria, e: Escena): { texto: string; omitidos: { anales: number; detalles: number } } {
  const corteA = Math.max(0, m.anales.length - ANALES_ENTEROS);
  const porNombre = losQueMasTocan(m.anales.slice(0, corteA), e, 3, (c) => menciona(c, e.terminos));
  const anales = m.anales.map((c, i) => ({ c, i })).filter((x) => x.i >= corteA || porNombre.includes(x.c));
  const corteD = Math.max(0, m.detalles.length - DETALLES_RECIENTES);
  const hallados = losQueMasTocan(m.detalles.slice(0, corteD), e, 8, (d) => menciona(d, e.terminos) || COMPROMISO.test(d));
  const detalles = [...hallados, ...m.detalles.slice(corteD)];
  const fueraA = m.anales.filter((_, i) => !anales.some((x) => x.i === i));
  const fueraD = m.detalles.filter((d) => !detalles.includes(d));
  const indice = nombresDe([...fueraA, ...fueraD]);
  const omitido = fueraA.length || fueraD.length
    ? `(Omitidos ${fueraA.length} capítulos y ${fueraD.length} detalles que no tocan esta escena${indice.length ? `; hablan de: ${indice.join(", ")}` : ""}. Para leerlos: <<motor [{"accion":"consultar_reglas","datos":{"tema":"memoria","nombre":"…"}}]>>.)\n`
    : "";
  return {
    texto:
      `# ANALES DE LA AVENTURA (capítulos ya vividos; es canon, respétalo)\n${omitido}${anales.length ? anales.map((x) => `${x.i + 1}. ${x.c}`).join("\n") : "(aún vacíos: la aventura acaba de empezar)"}\n\n` +
      `# SITUACIÓN ACTUAL (antes de los turnos recientes)\n${m.diario || "(aún vacía)"}\n\n` +
      (detalles.length ? `# DETALLES MENORES (nombres, precios, objetos, aspecto, frases; respétalos)\n${detalles.map((x) => `- ${x}`).join("\n")}\n\n` : "") +
      (m.aventuras ? `${m.aventuras}\n\n` : "") +
      `# CRÓNICA (tus notas privadas de DM)\n${m.cronica || "(vacía)"}\n\n`,
    omitidos: { anales: fueraA.length, detalles: fueraD.length },
  };
}

/** Notas vigentes que viajan: las 5 últimas, las que más tocan la escena (hasta 6) y los compromisos y secretos (hasta 3 más; los ligados al sitio van además en «Lo que pesa aquí»). */
export function notasRelevantes(notas: string[], e: Escena): string[] {
  const corte = Math.max(0, notas.length - 5);
  const viejas = notas.slice(0, corte);
  const nombradas = losQueMasTocan(viejas, e, 6, (n) => menciona(n, e.terminos));
  const compromisos = losQueMasTocan(viejas, e, 3, (n) => !nombradas.includes(n) && COMPROMISO.test(n));
  return [...viejas.filter((n) => nombradas.includes(n) || compromisos.includes(n)), ...notas.slice(corte)];
}

/** PNJ que viajan con su ficha: nombrados, en el plano o el combate, o tocados en los dos últimos turnos. Los demás, por nombre. */
export function partidaRelevante(p: Partida, e: Escena): { partida: Partida; otrosPnj: string[]; notasFuera: number; otrosLugares: string[] } {
  const total = p.secuencia?.total ?? 0;
  const enPlano = norm([...Object.keys(p.plano?.puntos ?? {}), ...(p.combate?.orden ?? []).map((o) => o.nombre), ...Object.keys(p.combate?.pnj ?? {})].join(" | "));
  const dentro = Object.entries(p.pnjs ?? {}).filter(([, x]) => menciona(x.nombre, e.terminos) || enPlano.includes(norm(x.nombre)) || (x.en_escena && x.visto !== undefined && total - x.visto <= 1));
  const nombres = new Set(dentro.map(([k]) => k));
  const otrosPnj = Object.entries(p.pnjs ?? {}).filter(([k]) => !nombres.has(k)).map(([, x]) => `${x.nombre} (${corta(x.rol || "?", 18)}${x.estado && x.estado !== "vivo" ? `, ${corta(x.estado, 20)}` : ""})`);
  const notas = notasRelevantes(p.notas_mundo ?? [], e);
  const { lugares, otrosLugares } = lugaresRelevantes(p, e);
  return { partida: { ...p, pnjs: Object.fromEntries(dentro), notas_mundo: notas, mapa: { ...p.mapa, lugares } } as Partida, otrosPnj, notasFuera: (p.notas_mundo?.length ?? 0) - notas.length, otrosLugares };
}

/** Del mapa viajan el sitio actual (y los extremos del viaje), los que se mencionan, los 4 últimos añadidos y los 4 más cercanos; los demás, por nombre. */
function lugaresRelevantes(p: Partida, e: Escena) {
  const todos = Object.values(p.mapa?.lugares ?? {});
  const pos = p.mapa?.posicion ? p.mapa.lugares[p.mapa.posicion] : undefined;
  const dentro = new Set<string>([pos?.id, p.mapa?.ruta?.desde, p.mapa?.ruta?.hasta, ...todos.slice(-4).map((l) => l.id)].filter(Boolean) as string[]);
  for (const l of todos) if (menciona(l.nombre, e.terminos)) dentro.add(l.id);
  if (pos) for (const l of [...todos].filter((x) => x.id !== pos.id).sort((a, b) => (a.x - pos.x) ** 2 + (a.y - pos.y) ** 2 - (b.x - pos.x) ** 2 - (b.y - pos.y) ** 2).slice(0, 4)) dentro.add(l.id);
  return { lugares: Object.fromEntries(Object.entries(p.mapa?.lugares ?? {}).filter(([, l]) => dentro.has(l.id))), otrosLugares: todos.filter((l) => !dentro.has(l.id)).map((l) => l.nombre) };
}

const secciones = (t: string) => t.split(/\n\n(?=## )/);
export interface Fuera { otrosPnj: string[]; notasFuera: number; otrosLugares: string[] }
const lineaOtros = ({ otrosPnj: otros, notasFuera, otrosLugares }: Fuera) =>
  (otrosLugares.length ? `\n\n## Otros lugares conocidos (detalle: consultar_reglas {tema: "lugar", nombre}; reutiliza su nombre)\n${otrosLugares.join("; ")}` : "") +
  (otros.length ? `\n\n## Otros PNJ de la partida (detalle: consultar_reglas {tema: "pnj", nombre})\n${otros.join("; ")}` : "") +
  (notasFuera > 0 ? `\n\n(Hay ${notasFuera} notas de campaña más que no tocan esta escena: consultar_reglas {tema: "memoria", nombre} o {tema: "notas"}.)` : "");

const FUERA_DECIDIR = /^## (Secuencia de turnos|Libro de sucesos|Trasfondo y ganchos)/;
const FUERA_NARRAR = /^## (Rasgos que el MOTOR|Variedad de enemigos|Secuencia de turnos)/;

/** El estado para decidir: mecánica de la escena. `estado` es la salida de estadoParaDM de la partida relevante. */
export function estadoDecidir(estado: string, p: Partida, e: Escena, fuera: Fuera): string {
  const atar = reglasAtaduras(p) && tocaAbrir(p); // va a abrirse un arco: viajan los ganchos y los hechos a los que atarlo
  let s = secciones(estado).filter((x) => !FUERA_DECIDIR.test(x) || (atar && /^## Trasfondo y ganchos/.test(x)));
  if (!e.viaje && !e.exploracion) s = s.filter((x) => !/^## Variedad de enemigos/.test(x));
  if (!avisoRegentes(p)) s = s.filter((x) => !/^## Regentes/.test(x));
  s = s.map((x) => {
    // De la trama, para arbitrar basta saber el objetivo y la amenaza; las notas, solo las de la escena; el mapa entero solo al moverse.
    if (/^## Trama/.test(x)) return [...x.split("\n").filter((l) => /^(## |Objetivo|Próximo paso|Amenaza|Qué está pasando)/.test(l) || (atar && /^[⛓↪]/.test(l))), atar ? hechosParaAtar(p) : ""].filter(Boolean).join("\n");
    if (/^## Mapa/.test(x) && !e.viaje && !e.exploracion) return x.split("\nFronteras")[0];
    if (/^## Notas de campaña/.test(x)) { const l = x.split("\n"); const utiles = l.filter((y) => y.startsWith("- ") && menciona(y, e.terminos)).slice(-6); return utiles.length ? [l[0], ...utiles].join("\n") : ""; }
    return x;
  }).filter(Boolean);
  // Los demás PNJ no hacen falta para arbitrar (su ficha, con consultar_reglas {tema: "pnj"}); los lugares, solo al moverse (para reutilizar el nombre).
  return s.join("\n\n") + lineaOtros({ otrosPnj: [], notasFuera: 0, otrosLugares: e.viaje || e.exploracion ? fuera.otrosLugares : [] });
}

/** El estado para narrar: sin cifras de combate de las criaturas ni lo que solo sirve para arbitrar. */
export function estadoNarrar(estado: string, p: Partida, e: Escena, fuera: Fuera): string {
  let s = secciones(estado).filter((x) => !FUERA_NARRAR.test(x));
  if (!avisoRegentes(p)) s = s.filter((x) => !/^## Regentes/.test(x));
  s = s.map((x) => {
    if (/^## Libro de sucesos/.test(x)) { const l = x.split("\n"); return [l[0], ...l.slice(1).slice(-4)].join("\n"); }
    // Sin viaje ni exploración: el mapa, sin fronteras ni descripciones largas.
    if (/^## Mapa/.test(x) && !e.viaje && !e.exploracion) return x.split("\n").filter((l) => !/^Fronteras de los regentes/.test(l)).map((l) => (l.startsWith("- ") ? corta(l, 80) : l)).join("\n");
    if (/^## Combate en curso/.test(x)) return x.split("\n").filter((l) => !l.startsWith("↳ ")).join("\n");
    if (/^## Criaturas en escena/.test(x)) return x.split("\n").filter((l) => !/^(CA \d|Ataques:|Rasgos:|Habilidades especiales|Terror \(|Daño por tipo)/.test(l)).join("\n");
    return x;
  });
  return s.join("\n\n") + lineaOtros(fuera);
}

// ---------------------------------------------------------------- consultas

/** consultar_reglas en modo ahorro: los temas que dejó fuera y la memoria por nombre. Null = lo resuelve la consulta de siempre. */
export function consultaAhorro(p: Partida, m: Memoria, tema: unknown, nombre?: unknown): string | null {
  const t = norm(String(tema ?? "")).trim();
  if (t === "memoria") {
    const n = norm(String(nombre ?? "")).trim();
    if (n.length < 3) return `Indica en nombre a quién o qué buscas. Capítulos: ${m.anales.length}; detalles: ${m.detalles.length}; notas: ${p.notas_mundo?.length ?? 0}.`;
    const hay = [
      ...m.anales.map((c, i) => [`Capítulo ${i + 1}`, c] as const),
      ...m.detalles.map((d) => ["Detalle", d] as const),
      ...(p.notas_mundo ?? []).map((d) => ["Nota", d] as const),
    ].filter(([, x]) => menciona(x, [n]));
    const pnj = Object.values(p.pnjs ?? {}).find((x) => menciona(x.nombre, [n]));
    const out = [...hay.slice(-20).map(([k, x]) => `- ${k}: ${x}`), pnj ? `- PNJ: ${pnj.nombre} (${pnj.rol}). Actitud: ${pnj.actitud || "?"}. Quiere: ${pnj.quiere || "?"}.${pnj.dicho.length ? ` Ya ha dicho: ${pnj.dicho.slice(-6).join(" / ")}` : ""}` : ""].filter(Boolean);
    return out.length ? out.join("\n").slice(0, 5000) : `Nada en la memoria sobre "${nombre}": si hace falta, es nuevo (no inventes un pasado).`;
  }
  return Object.prototype.hasOwnProperty.call(TEMAS, t) ? TEMAS[t]!() : null;
}

// ---------------------------------------------------------------- lectura de lo que responde el modelo

export interface AccionPedida { accion: string; datos: Record<string, unknown> }

/** El primer valor JSON (objeto o lista) que empieza en `desde` o después; null si no se puede leer. */
export function leerJson(t: string, desde = 0): { valor: unknown; fin: number } | null {
  const i = t.slice(desde).search(/[[{]/);
  if (i < 0) return null;
  const ini = desde + i;
  let hondo = 0, cadena = false;
  for (let k = ini; k < t.length; k++) {
    const c = t[k];
    if (cadena) { if (c === "\\") k++; else if (c === '"') cadena = false; continue; }
    if (c === '"') cadena = true;
    else if (c === "{" || c === "[") hondo++;
    else if (c === "}" || c === "]") {
      if (--hondo === 0) {
        try { return { valor: JSON.parse(t.slice(ini, k + 1)), fin: k + 1 }; } catch { return null; }
      }
    }
  }
  return null;
}

/** Deslices de formato del `plano` que hacían perder una ronda entera (sin firma de herramienta que los corrija): «enemigo», «objeto», 0 m. */
function planoLimpio(datos: unknown): unknown {
  const d = datos as { poner?: unknown; mover?: unknown };
  const cada = (l: unknown, poner: boolean) => (Array.isArray(l) ? l.map((x) => {
    if (!x || typeof x !== "object") return x;
    const y = { ...(x as Record<string, unknown>) };
    if (typeof y.metros === "number" && y.metros >= 0 && y.metros < 0.5) y.metros = 0.5;
    if (poner && y.tipo !== undefined && !["pj", "pnj", "cosa"].includes(String(y.tipo))) y.tipo = /^(enemig|criatura|aliad|persona|monstruo|bestia|animal|jefe|npc)/.test(norm(String(y.tipo))) ? "pnj" : "cosa";
    return y;
  }) : l);
  return { ...d, ...(d.poner ? { poner: cada(d.poner, true) } : {}), ...(d.mover ? { mover: cada(d.mover, false) } : {}) };
}

const comoAcciones = (v: unknown): AccionPedida[] | null => {
  if (!Array.isArray(v)) return null;
  if (!v.every((x) => x && typeof x === "object" && typeof (x as { accion?: unknown }).accion === "string")) return null;
  return v.map((x) => {
    const accion = norm((x as AccionPedida).accion).trim();
    const datos = (x as AccionPedida).datos && typeof (x as AccionPedida).datos === "object" ? (x as AccionPedida).datos : {};
    return { accion, datos: (accion === "plano" ? planoLimpio(datos) : datos) as AccionPedida["datos"] };
  });
};

/** La respuesta de la llamada de decisión. Null = no es un JSON válido (el programa usa entonces el turno normal). */
export function leerDecision(texto: string): { acciones: AccionPedida[]; otra: boolean } | null {
  const j = leerJson(String(texto ?? ""));
  if (!j) return null;
  const v = j.valor as { acciones?: unknown; otra?: unknown };
  const acciones = comoAcciones(Array.isArray(v) ? v : v?.acciones);
  return acciones ? { acciones, otra: !Array.isArray(v) && v.otra === true } : null;
}

/** Separa del relato los bloques <<registro […]>> y <<motor […]>>. El texto limpio conserva la marca de secuencia. */
export function leerNarracion(texto: string): { texto: string; registro: AccionPedida[]; motor: AccionPedida[]; malos: number } {
  let resto = String(texto ?? "");
  const registro: AccionPedida[] = [], motor: AccionPedida[] = [];
  let malos = 0;
  for (;;) {
    const m = /<<\s*(registro|motor)\b/i.exec(resto);
    if (!m) break;
    const j = leerJson(resto, m.index + m[0].length);
    const acc = j && comoAcciones(j.valor);
    let fin: number;
    if (j && acc) {
      (m[1].toLowerCase() === "motor" ? motor : registro).push(...acc);
      const c = resto.slice(j.fin).match(/^\s*>>/);
      fin = j.fin + (c ? c[0].length : 0);
    } else {
      malos++;
      const c = resto.indexOf(">>", m.index);
      fin = c < 0 ? resto.length : c + 2;
    }
    resto = resto.slice(0, m.index) + resto.slice(fin);
  }
  return { texto: resto.replace(/\n{3,}/g, "\n\n").trim(), registro, motor, malos };
}

/** Mientras el relato llega a trozos, los bloques internos (completos o a medias) no se enseñan. */
export function ocultarBloques(texto: string): string {
  const i = texto.indexOf("<<");
  if (i >= 0) return texto.slice(0, i).trimEnd();
  return texto.endsWith("<") ? texto.slice(0, -1).trimEnd() : texto;
}

export interface Resuelto { accion: string; datos?: unknown; resultado: string; error?: boolean }

/** Una regla larga recortada por lo que viene al caso: primero las líneas que nombran lo que se pregunta y luego el resto, en su orden. (Cortar por el final dejaba fuera justo lo pedido.) */
export function recorteRegla(texto: string, max: number, sobre: string): string {
  if (texto.length <= max) return texto;
  const claves = [...new Set(norm(sobre).match(/[a-zñ]{4,}/g) ?? [])].filter((x) => !PALABRA_COMUN.test(x));
  const lineas = texto.split("\n").map((t, i) => { const n = norm(t); return { t, i, v: claves.filter((c) => n.includes(c)).length }; });
  const elegidas: typeof lineas = [];
  let queda = max;
  for (const l of [...lineas].sort((x, y) => y.v - x.v || x.i - y.i)) {
    if (queda < 80) break;
    const t = corta(l.t, queda);
    elegidas.push({ ...l, t });
    queda -= t.length + 1;
  }
  return `${elegidas.sort((x, y) => x.i - y.i).map((x) => x.t).join("\n")}\n(Regla recortada a lo que viene al caso.)`;
}
const PALABRA_COMUN = /^(para|como|este|esta|esto|esos|esas|cual|cuando|donde|desde|hasta|sobre|entre|tiene|puede|puedo|podemos|fuera|ahora|dime|todo|todos|pero|porque|quiero|preguntar\w*|decir\w*)$/;

/** Lo que ya se ejecutó, para el siguiente paso, con las reglas consultadas: quien narra también las necesita para contestar a los jugadores. */
export function textoResuelto(r: Resuelto[], sobre = ""): string {
  const l = r.map((x) => {
    const regla = x.accion === "consultar_reglas", res = String(x.resultado);
    const d = (x.datos ?? {}) as { tema?: string; nombre?: string };
    return `- ${x.accion}${x.datos ? ` ${corta(JSON.stringify(x.datos), 220)}` : ""} → ${x.error ? "NO SE HIZO: " : ""}${regla && d.tema !== "memoria" ? recorteRegla(res, 4000, `${sobre} ${d.nombre ?? ""}`) : corta(res, regla ? 3000 : 600)}`;
  });
  return `# LO QUE YA SE HA RESUELTO (resultados del motor; ya está hecho, no lo repitas)\n${l.join("\n") || "(sin tiradas ni cambios: nada incierto se ha resuelto)"}`;
}

const GENERICA_DE_PIEZA = /^(armadura|buena|factura|estado|caza|corta|larga|para|calidad)$/;
/** Las piezas de armadura que nombran los jugadores (en sus objetos, los hallados o el catálogo) y qué le da cada una a cada personaje: el motor lo sabe y el DM no tiene que adivinarlo. */
export function juicioDePiezas(p: Partida, dicho: string): string {
  const d = ` ${norm(dicho).replace(/[^a-zñ0-9]+/g, " ")} `;
  const pjs = Object.values(p.personajes ?? {}).filter((x) => !x.condiciones.includes("muerto"));
  const nombrada = (n: string, entera: boolean) => {
    const w = norm(n).replace(/\[.*?\]|\(.*?\)/g, " ").match(/[a-zñ]{4,}/g) ?? [];
    return entera ? d.includes(` ${w.join(" ")} `) || d.includes(` ${norm(n)} `) : w.some((x) => !GENERICA_DE_PIEZA.test(x) && d.includes(` ${x} `));
  };
  const suyos = [...Object.values(p.objetos ?? {}).map((o) => o.nombre), ...pjs.flatMap((x) => x.inventario)].filter((n) => nombrada(n, false));
  const venta = ARMADURAS_CATALOGO.map((x) => x.nombre).filter((n) => nombrada(n, true));
  const vistos = new Set<string>(), out: string[] = [];
  for (const n of [...suyos, ...venta]) {
    const limpio = n.replace(/\s*\[O\d+\]/i, ""), k = norm(limpio);
    if (vistos.has(k)) continue;
    vistos.add(k);
    const l = pjs.map((x) => juicioDeArmadura(x, limpio)).filter(Boolean);
    if (l.length) out.push(`- ${limpio} → ${l.join(" · ")}`);
    if (out.length >= 4) break;
  }
  return out.length ? `¿A quién le sirve lo que nombran? (calculado por el motor: manda; si preguntan, contesta con estas cifras y no inventes otros costes ni ventajas; un PNJ que sepa del oficio lo dice en sus palabras)\n${out.join("\n")}` : "";
}

/** Para la ronda de continuación basta lo justo: qué eres, el formato, el catálogo y el estado de quien actúa y de lo que está en juego (las reglas ya se aplicaron y el motor valida cada acción). */
export function sistemaContinuar(p: Partida, e: Escena): string {
  return [DECIDIR, lineasDe(INTERPRETACION, "- Si una acción encadena", "- Toda acción de resultado"), catalogoDeEscena(p, e), FORMATO_DECIDIR].join("\n\n");
}
const EN_JUEGO = /^## (TABLERO|PLANO|Personajes jugadores|Combate en curso|Criaturas en escena|Rasgos que el MOTOR|Runas|Círculo de sal|Trampas|Naves|Bajo el agua|Guaridas)/;
export const estadoContinuar = (estado: string): string => secciones(estado).filter((x) => EN_JUEGO.test(x)).join("\n\n");

/** ¿Hace falta otra ronda de decisión? Solo si el modelo lo pide, una acción falló o consultó algo. */
export const otraRonda = (otra: boolean, r: Resuelto[]) => otra || r.some((x) => x.error || x.accion === "consultar_reglas");
export const MAX_RONDAS_DECIDIR = 3;
/** Quien narra puede pedir lo que falte, pero no un asalto más: si en el turno ya se atacó, sus ataques (salvo reacciones) y pases de asalto se descartan. */
export function sinOtroAsalto(pedidas: AccionPedida[], resueltos: Resuelto[], faltan: GolpeSinTirar[] = []): AccionPedida[] {
  if (!resueltos.some((r) => r.accion === "atacar" && !r.error)) return pedidas;
  return pedidas.filter((a) => (a.accion !== "siguiente_asalto" || faltan.some((f) => f.yaAtaco)) && (a.accion !== "atacar" || (a.datos as { reaccion?: boolean }).reaccion === true || faltan.some((f) => esDe(a.datos, f.pj))));
}

// ---------------------------------------------------------------- golpes declarados sin tirada

/** Un golpe que el jugador declaró en este turno y que nadie ha tirado. `yaAtaco`: gastó su acción de este asalto, así que antes hay que cerrarlo. */
export interface GolpeSinTirar { pj: string; que: string[]; yaAtaco: boolean }
const GOLPE = /\b(atac(?:o|ar|arl[eoa]s?|ando)|atizar?|golpear?l?[eoa]?s?|golpeo|(?:un|otro|mi|el|con) golpe|(?:un|otro) corte|(?:dos|tres|varios|unos) (?:golpes|cortes)|espadazo|sablazo|mandoblazo|cuchillazo|hachazo|latigazo|mazazo|porrazo|garrotazo|cuchillad|punalada|punetazo|patada|patear|tajo|tajar|estocada|estoque|cabezazo|dispar(?:o|ar|arl[eoa]s?)|flecha|virote|dardo|apunal|acuchill|embest|embist|arremet|clav(?:o|ar|arl[eoa]s?)|cort(?:o|ar|arl[eoa]s?)|degoll|decapit|remat(?:o|ar|arl[eoa]s?))/;
const MORDER = /\b(mord(?:er|erl[eoa]s?|isc|iz|ida|iendo)|muerd)/, COLA = /\b(coletazo|(?:golpe|golpear|azote|latigazo) (?:de|con) (?:la |mi )?cola)/;
/** El segundo golpe de quien pelea con dos armas ligeras: un golpe y, cerca, la otra mano (o las dos). «Empuñar la daga en la otra mano» no es un golpe. */
const OTRA_MANO = "(?:(?:la|mi) otra (?:mano|daga|arma|hoja)|mano (?:secundaria|izquierda|libre)|segunda (?:arma|daga|hoja)|ambas (?:manos|armas|dagas|hojas)|(?:las|mis) dos (?:manos|armas|dagas|hojas|espadas))";
const UN_GOLPE = "(?:golpes?|ataques?|tajos?|cortes?|punaladas?|cuchilladas?|estocadas?)";
const SEGUNDO_GOLPE = new RegExp([
  `${GOLPE.source}[^.;\\n]{0,50}\\b${OTRA_MANO}`, `\\b${OTRA_MANO}[^.;,\\n]{0,30}${GOLPE.source}`,
  `\\b(?:dos|2|doble) ${UN_GOLPE}\\b`, `\\bsegund[oa] ${UN_GOLPE}\\b`, // «dos golpes furtivos», «una segunda puñalada»
  `\\bun[oa]? ${UN_GOLPE}\\b[^.;\\n]{0,45}\\b(?:y|luego|despues) (?:luego |despues )?(?:con )?otr[oa](?: ${UN_GOLPE})?(?: (?:al?|en|con|contra|mas)\\b| *(?:[.,;\\n]|$))`, // «una puñalada al abdomen y otra al cuello»
].join("|"));
const dosLigeras = (x: Personaje): boolean => !x.manos?.dosManos && !!propiedades(x.manos?.principal)?.ligera && !!propiedades(x.manos?.secundaria)?.ligera && valor(x, "des") >= DES_DOS_ARMAS;
/** Lo que atiende un golpe declarado: no solo atacar, también una maniobra, un conjuro o un recurso de quien lo declaró. */
const ATIENDE = new Set(["atacar", "maniobra", "lanzar_hechizo", "usar_recurso", "arte_marcial", "accion_combate"]);
const esDe = (datos: unknown, pj: string) => { const d = (datos ?? {}) as Record<string, unknown>; return [d.atacante, d.quien, d.lanzador, d.nombre].some((x) => typeof x === "string" && !!x.trim() && (norm(x) === norm(pj) || norm(pj).startsWith(norm(x).trim() + " "))); };

/** Lo que se dice amenazando no es un golpe: «una patada más y te desangras», «ríndete o te corto el cuello». Pasó en partida real: contaba como un ataque sin tirar. */
const AMENAZA = /\b(?:un[oa]?|otr[oa]) [a-z]+(?: mas)? y (?:te|os|quedas|estas|mueres)\b[^.;\n]*|\b(?:rindete|rendios|rendiros|sueltal[oa]|suelta|habla|hablad|quiet[oa]s?|callate) (?:[a-z]+ ){0,4}?o (?:te|os|quedas|mueres|morireis)\b[^.,;\n]*/g;
/** Sujetar a alguien es una maniobra, y también se tira. Pasó en partida real: «agarrarle el brazo y estrangularlo» se quedó sin tirada y sin aviso. */
const SUJETAR = /\bagarr(?:arl[eoa]s?|(?:ar|o) al?)\b|\bagarr\w* (?:el|la|del|de la|su) (?:brazo|cuello|mano|muneca|pierna|cintura|garganta)|\bestrangul|\binmoviliz|\bplacarl?[eoa]?s?\b|\bderrib(?:ar|arl[eoa]s?|o)\b|\bzancadilla|\b(?:hacer(?:le|la|lo)?|hago|con) (?:una )?llave (?:al?|y|de|para)\b|\bcon una llave$/;
const dichoDe = (x: Personaje, acciones: AccionEscrita[]): string => norm(acciones.filter((a) => [x.jugador, x.nombre].some((n) => n && norm(n) === norm(a.nombre))).map((a) => a.texto).join(" \n ")).replace(/"[^"]*"|«[^»]*»|“[^”]*”/g, " ").replace(AMENAZA, " ");
/** En combate: lo que cada jugador dijo que golpea y sigue sin tirada. Pasó en partida real: los enemigos ya habían atacado, se dio el asalto por completo y el golpe del jugador se narró «a punto de caer». */
export function golpesSinTirar(p: Partida, acciones: AccionEscrita[], resueltos: Resuelto[]): GolpeSinTirar[] {
  if (!p.combate) return [];
  const out: GolpeSinTirar[] = [];
  for (const x of Object.values(p.personajes ?? {})) {
    if (x.pv <= 0 || x.condiciones.includes("muerto") || efectos(x.condiciones).incapacitado) continue;
    const dicho = dichoDe(x, acciones);
    if (!dicho) continue;
    const suyas = resueltos.filter((r) => !r.error && ATIENDE.has(r.accion) && esDe(r.datos, x.nombre) && !(r.datos as { reaccion?: boolean }).reaccion && !(r.accion === "accion_combate" && /^(cubrirse|proteger)$/.test(String((r.datos as { accion?: string }).accion)))); // no ocupan el sitio del golpe
    const armas = suyas.filter((r) => r.accion === "atacar").map((r) => { const d = r.datos as { arma?: string; ataque?: string }; return norm(`${d.arma ?? ""} ${d.ataque ?? ""}`); });
    const natural = (a: string) => /mordisco|cola/.test(a);
    const que: string[] = [];
    if (GOLPE.test(dicho.replace(COLA, " ")) && !suyas.some((r) => r.accion !== "atacar") && !armas.some((a) => !natural(a))) que.push("su ataque");
    else if (SUJETAR.test(dicho) && !GOLPE.test(dicho.replace(COLA, " ")) && !suyas.some((r) => r.accion !== "atacar") && !resueltos.some((r) => !r.error && r.accion === "prueba" && esDe(r.datos, x.nombre) && /agarr|llave|sujet|torcer|brazo|desarm|derrib|estrangul|inmovil/.test(norm(JSON.stringify(r.datos)))))
      que.push("su agarre (maniobra {tipo: agarrar}, o empujar si lo derriba)");
    if (lanzaExplosivo(dicho) && explosivoDe(x) && !armas.some(esExplosivo) && !suyas.some((r) => r.accion === "usar_recurso")) que.push(`su explosivo (atacar {arma: «${explosivoDe(x)}», objetivo: el punto, alcanza: [todos los que estén a 3 m]})`);
    if (MORDER.test(dicho) && (x.raza === "Varg" || x.raza === "Nacido Pálido" || esSubespecie(x, "tiburon")) && !armas.some((a) => a.includes("mordisco"))) que.push("su mordisco");
    if (COLA.test(dicho) && esDraconiano(x) && !armas.some((a) => a.includes("cola"))) que.push("su golpe de cola");
    // Pelea con dos armas: el segundo golpe (acción adicional) que declaró y nadie pidió. Si se pidió y el motor lo rechazó, no se insiste.
    const t = p.combate.turnos?.[x.nombre];
    if (dosLigeras(x) && !t?.adicional && SEGUNDO_GOLPE.test(dicho) && !(x.clase === "Degollador" && /\besquiv/.test(dicho)) && !suyas.some((r) => r.accion !== "atacar" && r.accion !== "accion_combate") && !resueltos.some((r) => r.accion === "atacar" && esDe(r.datos, x.nombre) && (r.datos as { mano_secundaria?: boolean }).mano_secundaria))
      que.push(`su segundo golpe, con ${x.manos!.secundaria} (atacar {mano_secundaria: true}, su acción adicional: va después del primero y en el mismo asalto; si su objetivo ya cayó, contra otro enemigo a su alcance)`);
    if (que.length) out.push({ pj: x.nombre, que, yaAtaco: que.some((q) => q === "su ataque" || q.startsWith("su agarre")) && (p.combate.turnos?.[x.nombre]?.ataques ?? 0) > 0 });
  }
  return out;
}
/** Por qué no salió, dicho para la mesa: solo motivos de reglas a la vista (el texto de un rechazo puede llevar cosas del DM). */
const MOTIVOS: [RegExp, string][] = [
  [/ya us[oó] su acci[oó]n adicional/i, "ya había usado su acción adicional de este asalto"],
  [/ya hizo \d+ ataque|ya ha actuado este asalto/i, "ya había gastado su acción de este asalto"],
  [/exige destreza/i, "pelear con dos armas exige Destreza 13 o más"],
  [/deben ser ligeras|no tiene un arma en la mano secundaria/i, "para el segundo golpe hacen falta dos armas ligeras, una en cada mano"],
  [/a[uú]n no ha atacado con su arma ligera/i, "el segundo golpe va después de atacar cuerpo a cuerpo con un arma ligera"],
  [/no empuña «/i, "no llevaba esa arma en la mano"],
  [/no llega|fuera de alcance|est[aá] a [\d.,]+ m/i, "no llegaba a su objetivo"],
  [/ya ha ca[ií]do|ya est[aá] muerto/i, "su objetivo ya había caído"],
];
/** Al acabar el turno: lo que un jugador declaró y se quedó sin tirada, con su motivo, para que nadie tenga que adivinar si «se contó». Pasó en partida real: el tajo se narró como un amago y no se dijo por qué. */
export function avisosSinHacer(p: Partida, acciones: AccionEscrita[], resueltos: Resuelto[]): string[] {
  const out = golpesSinTirar(p, acciones, resueltos).map((f) => {
    const suyos = resueltos.filter((r) => esDe(r.datos, f.pj));
    const escudo = !f.que.every((q) => !q.startsWith("su ataque")) && suyos.some((r) => !r.error && r.accion === "empunar" && /gasta su acci[oó]n/i.test(String(r.resultado)));
    const fallo = suyos.filter((r) => r.error && r.accion === "atacar").map((r) => MOTIVOS.find(([re]) => re.test(String(r.resultado)))?.[1]).filter(Boolean).pop();
    const motivo = escudo ? "cambiar lo que llevaba en las manos le costó la acción" : fallo ?? (f.yaAtaco ? "ya había gastado su acción de este asalto" : "");
    return `⏸️ ${f.pj}: ${f.que.map((q) => q.split(/,| \(/)[0]).join(" y ")} no se ha tirado${motivo ? ` (${motivo})` : ""}. Puede hacerlo en su próximo turno${motivo ? "" : ", o pulsad «Corregir al DM»"}.`;
  });
  for (const c of proteccionesDichas(p, acciones)) if (!escudoEnMano(p.personajes[c.pj]!)) out.push(`⏸️ ${c.pj} no puede cubrir a ${c.a}: hace falta un escudo en la mano.`);
  // Declaró dos golpes con dos armas que no sirven para eso: se le dice, en vez de tirar uno y callar.
  for (const x of p.combate ? Object.values(p.personajes ?? {}) : []) {
    const m = x.manos, dicho = dichoDe(x, acciones);
    if (!m?.principal || !m.secundaria || m.dosManos || /escudo|rodela|adarga/i.test(m.secundaria) || dosLigeras(x) || !dicho || !SEGUNDO_GOLPE.test(dicho)) continue;
    if (resueltos.filter((r) => !r.error && r.accion === "atacar" && esDe(r.datos, x.nombre) && !(r.datos as { reaccion?: boolean }).reaccion).length !== 1) continue;
    out.push(`⏸️ ${x.nombre}: solo un golpe este turno (para el segundo hacen falta dos armas ligeras, una en cada mano, y Destreza 13 o más; lleva ${m.principal} y ${m.secundaria}).`);
  }
  return out;
}
/** La esquiva que un Degollador declara es su acción adicional y vale desde ya: va ANTES de los golpes que recibe. Pasó en partida real: se aplicó cuando los enemigos ya habían atacado. La adelanta si se pidió tarde y la añade si nadie la pidió. */
export function esquivaATiempo(p: Partida, acciones: AccionEscrita[], pedidas: AccionPedida[], resueltos: Resuelto[] = []): AccionPedida[] {
  if (!p.combate) return pedidas;
  let out = pedidas;
  for (const x of Object.values(p.personajes ?? {})) {
    if (x.clase !== "Degollador" || x.pv <= 0 || efectos(x.condiciones).incapacitado) continue;
    const t = p.combate.turnos?.[x.nombre];
    if (t?.esquiva || t?.adicional) continue;
    const dicho = dichoDe(x, acciones);
    if (!/(?<!\bno )(?<!\bsin )\besquiv(?:o|ar|arl[eoa]s?|ando)\b/.test(dicho)) continue;
    if ([...out, ...resueltos.filter((r) => !r.error)].some((a) => a.accion === "atacar" && esDe(a.datos, x.nombre) && (a.datos as { mano_secundaria?: boolean }).mano_secundaria)) continue; // la acción adicional se va en la segunda arma
    const contra = (a: AccionPedida) => { const o = a.datos?.objetivo; return a.accion === "atacar" && !esDe(a.datos, x.nombre) && typeof o === "string" && !!o.trim() && (norm(o) === norm(x.nombre) || norm(x.nombre).startsWith(norm(o).trim() + " ")); };
    const golpe = out.findIndex(contra);
    if (golpe < 0) continue;
    const suya = out.findIndex((a) => a.accion === "accion_combate" && esDe(a.datos, x.nombre) && a.datos.accion === "esquivar");
    if (suya >= 0 && suya < golpe) continue;
    const esquiva = suya >= 0 ? out[suya]! : { accion: "accion_combate", datos: { quien: x.nombre, accion: "esquivar" } };
    const resto = out.filter((_, i) => i !== suya);
    out = [...resto.slice(0, golpe), esquiva, ...resto.slice(golpe)];
  }
  return out;
}
const esCubrirse = (a: { accion: string; datos?: unknown }, pj: string) => a.accion === "accion_combate" && /cub/i.test(String((a.datos as { accion?: unknown })?.accion ?? "")) && esDe(a.datos, pj);
/** Quién ha escrito que se pone a cubierto y tras qué. */
export function coberturasDichas(p: Partida, acciones: AccionEscrita[]): { pj: string; tipo: string; tras?: string }[] {
  if (!p.combate) return [];
  return Object.values(p.personajes ?? {}).flatMap((x) => {
    if (x.pv <= 0 || efectos(x.condiciones).incapacitado || (p.combate!.ronda === 1 && p.combate!.sorprendidos?.some((n) => norm(n) === norm(x.nombre)))) return [];
    const c = coberturaDicha(dichoDe(x, acciones));
    return c ? [{ pj: x.nombre, ...c }] : [];
  });
}
/** El jugador se pone a cubierto y nadie lo pidió: se añade tras lo último que hace él en el asalto y antes de que le respondan. Si el DM ya decidió sobre su cobertura (aunque sea que no hay), manda. */
/** «Enveneno la daga»: si el DM no unta nada, se unta igual, antes de sus golpes. Vale también fuera de combate (en la partida real se narró y no constó). */
export function untarATiempo(p: Partida, acciones: AccionEscrita[], pedidas: AccionPedida[], resueltos: Resuelto[] = []): AccionPedida[] {
  let out = pedidas;
  for (const x of Object.values(p.personajes ?? {})) {
    if (x.pv <= 0 || x.forma || efectos(x.condiciones).incapacitado || puestoDelVial(x, HIEL) < 0) continue;
    const ya = [...out, ...resueltos].some((a) => (a.accion === "usar_vial" && norm(String((a.datos as { portador?: unknown })?.portador ?? "")) === norm(x.nombre)) || (a.accion === "dardos" && esDe(a.datos, x.nombre)));
    if (ya) continue;
    const armas = untadasDichas(x, dichoDe(x, acciones)).filter((a) => !x.untadas?.some((u) => u.arma === a)).slice(0, p.combate ? 1 : 2);
    if (!armas.length) continue;
    const golpe = out.findIndex((a) => a.accion === "atacar" && esDe(a.datos, x.nombre)), cierre = out.findIndex((a) => a.accion === "siguiente_asalto");
    const i = golpe >= 0 ? golpe : cierre >= 0 ? cierre : out.length;
    out = [...out.slice(0, i), ...armas.map((arma) => ({ accion: "usar_vial", datos: { vial: HIEL, portador: x.nombre, via: "arma", arma } })), ...out.slice(i)];
  }
  return out;
}
export function cubrirseATiempo(p: Partida, acciones: AccionEscrita[], pedidas: AccionPedida[], resueltos: Resuelto[] = []): AccionPedida[] {
  let out = pedidas;
  for (const c of coberturasDichas(p, acciones)) {
    if ([...out, ...resueltos].some((a) => esCubrirse(a, c.pj))) continue;
    const cierre = out.findIndex((a) => a.accion === "siguiente_asalto"), tope = cierre < 0 ? out.length : cierre;
    const suya = (a: AccionPedida) => esDe(a.datos, c.pj) || (a.accion === "plano" && Array.isArray(a.datos?.mover) && (a.datos.mover as unknown[]).some((m) => esDe(m, c.pj)));
    let i = -1;
    for (let k = 0; k < tope; k++) if (suya(out[k]!) && !(out[k]!.datos as { reaccion?: boolean }).reaccion) i = k;
    if (i < 0) { const ajena = out.findIndex((a, k) => k < tope && a.accion === "atacar"); i = (ajena < 0 ? tope : ajena) - 1; }
    out = [...out.slice(0, i + 1), { accion: "accion_combate", datos: { quien: c.pj, accion: "cubrirse", cobertura: c.tipo, ...(c.tras ? { detalle: c.tras } : {}) } }, ...out.slice(i + 1)];
  }
  return out;
}
/** A quién dice este personaje que cubre con el escudo (otro PJ en pie o un aliado del combate). */
function cubreA(p: Partida, x: Personaje, dicho: string): string | null {
  const otros = [...Object.values(p.personajes ?? {}).filter((o) => o !== x && o.pv > 0 && !o.condiciones.includes("muerto")), ...Object.values(p.combate?.pnj ?? {}).filter((n) => n.aliado)] as { nombre: string; jugador?: string }[];
  return proteccionDicha(dicho, otros.map((o) => ({ nombre: o.nombre, formas: [...new Set([o.nombre, o.nombre.split(" ")[0]!, o.jugador ?? ""].map(norm).filter((n) => n.length > 2))] })));
}
/** Quién ha escrito, en su acción o en su reacción preparada, que cubre a un compañero. */
export function proteccionesDichas(p: Partida, acciones: AccionEscrita[], escritas: Record<string, string> = {}): { pj: string; a: string }[] {
  if (!p.combate) return [];
  return Object.values(p.personajes ?? {}).flatMap((x) => {
    if (x.pv <= 0 || efectos(x.condiciones).incapacitado || (p.combate!.ronda === 1 && p.combate!.sorprendidos?.some((n) => norm(n) === norm(x.nombre)))) return [];
    const reaccion = Object.entries(escritas).find(([j]) => x.jugador && norm(j) === norm(x.jugador))?.[1];
    const a = cubreA(p, x, dichoDe(x, acciones)) ?? (reaccion ? cubreA(p, x, norm(reaccion)) : null);
    return a ? [{ pj: x.nombre, a }] : [];
  });
}
/** Cubre a un compañero y nadie lo pidió: se añade tras lo suyo y antes del primer ataque contra quien protege. Pasó en partida real: «cubrir a … con el escudo» se quedó en adorno. */
export function protegerATiempo(p: Partida, acciones: AccionEscrita[], pedidas: AccionPedida[], resueltos: Resuelto[] = [], escritas: Record<string, string> = {}): AccionPedida[] {
  let out = pedidas;
  for (const c of proteccionesDichas(p, acciones, escritas)) {
    const x = p.personajes[c.pj]!, es = (a: { accion: string; datos?: unknown }) => a.accion === "accion_combate" && (a.datos as { accion?: unknown })?.accion === "proteger" && esDe(a.datos, c.pj);
    if ([...out, ...resueltos].some(es) || p.combate!.turnos?.[c.pj]?.protege?.ronda === p.combate!.ronda) continue;
    const empuna = out.findIndex((a) => a.accion === "empunar" && esDe(a.datos, c.pj));
    if (!escudoEnMano(x) && empuna < 0) continue; // sin escudo no hay con qué: lo dice el aviso del final
    const contra = out.findIndex((a, k) => k > empuna && a.accion === "atacar" && typeof a.datos?.objetivo === "string" && (norm(a.datos.objetivo) === norm(c.a) || norm(c.a).startsWith(norm(a.datos.objetivo).trim() + " ")));
    const cierre = out.findIndex((a, k) => k > empuna && a.accion === "siguiente_asalto");
    const i = contra >= 0 && (cierre < 0 || contra < cierre) ? contra : cierre >= 0 ? cierre : out.length;
    out = [...out.slice(0, i), { accion: "accion_combate", datos: { quien: c.pj, accion: "proteger", objetivo: c.a } }, ...out.slice(i)];
  }
  return out;
}
/** Para el modo normal, donde el DM llama a las herramientas él mismo. */
export const textoCubrirse = (p: Partida, acciones: AccionEscrita[]): string => {
  const l = coberturasDichas(p, acciones), e = proteccionesDichas(p, acciones);
  const cubren = e.length ? `# CUBREN A OTRO CON EL ESCUDO\n${e.map((c) => `- ${c.pj} a ${c.a}: accion_combate proteger (objetivo: «${c.a}»), con él a su lado y antes de que ataquen a ${c.a}.`).join("\n")}` : "";
  return [cubren, l.length ? `# SE PONEN A CUBIERTO\n${l.map((c) => `- ${c.pj}${c.tras ? ` (${c.tras})` : ""}: accion_combate cubrirse, tras lo que haga en su turno y antes de que le ataquen, con la cobertura que de verdad haya.`).join("\n")}` : ""].filter(Boolean).join("\n\n");
};
export const textoSinTirar = (f: GolpeSinTirar[]): string =>
  `# FALTA TIRAR (el jugador lo ha declarado en este turno y no tiene tirada)\n${f.map((x) => `- ${x.pj}: ${x.que.join(" y ")}.${x.yaAtaco ? " Ya gastó su ataque de este asalto: haz actuar a quien falte, siguiente_asalto y, cuando le toque, su golpe." : ""}`).join("\n")}\nEl asalto NO está completo sin esto, aunque los enemigos ya hayan atacado: pide ahora esos ataques (atacar, o maniobra si es un agarre, con su nombre en atacante), muévelo antes si no llega y no repitas lo ya hecho. Solo si de verdad no puede ser (el objetivo ya cayó, o no era un ataque) no pidas nada.`;
// ---------------------------------------------------------------- reacciones que son un ataque

/** Un ataque que el motor ofrece como reacción (de oportunidad, contragolpe, contraataque) y que hay que tirar en el momento. */
export interface ReaccionAbierta { quien: string; contra: string; como?: string }
/** Lee en un resultado las reacciones de ataque que abre. En ahorro nadie volvía a mirar el aviso y se perdían (0 en 38 turnos de combate de una partida real). */
export function reaccionesAbiertas(p: Partida, r: Resuelto): ReaccionAbierta[] {
  if (!p.combate || r.error || (r.accion !== "plano" && r.accion !== "atacar")) return [];
  const t = String(r.resultado);
  const out = [
    ...[...t.matchAll(/ataque_oportunidad, objetivo: «([^»]+)»/g)].map((m) => ({ quien: /quien: «([^»]+)»[^«]*$/.exec(t.slice(0, m.index))?.[1] ?? "", contra: m[1]! })),
    ...[...t.matchAll(/atacar \{atacante: «([^»]+)», objetivo: «([^»]+)», reaccion: true/g)].map((m) => ({ quien: m[1]!, contra: m[2]! })),
  ];
  const cayo = (n: string) => ([p.jefes, p.personajes, p.combate?.pnj] as (Record<string, { nombre: string; pv?: number }> | undefined)[]).some((g) => Object.values(g ?? {}).some((x) => norm(x.nombre) === norm(n) && (x.pv ?? 1) <= 0));
  return out.filter((x) => x.quien && !cayo(x.quien) && !cayo(x.contra));
}
export const textoReaccion = (f: ReaccionAbierta[], despues: AccionPedida[]): string =>
  `# REACCIÓN AHORA (antes de seguir)\n${f.map((x) => `- ${x.quien} puede atacar a ${x.contra} como reacción.${x.como ? ` Su jugador lo dejó escrito: «${x.como}».` : ""}`).join("\n")}\nResponde solo con esos ataques: atacar con atacante, objetivo, arma, dano y reaccion: true (un único ataque cada uno, con el arma que empuña). Un personaje jugador la aprovecha siempre, salvo que su jugador haya dejado escrita otra reacción o haya dicho que no quiere atacar; un enemigo o PNJ, si le conviene. Si nadie la usa: {"acciones":[]}.${despues.length ? `\nLo que ya está pedido y se hará justo después (no lo repitas): ${corta(JSON.stringify(despues), 1200)}` : ""}`;
/** De la respuesta solo valen los ataques de quien tiene la reacción, contra quien la provocó. */
export const soloReacciones = (pedidas: AccionPedida[], f: ReaccionAbierta[]): AccionPedida[] =>
  f.flatMap((x) => {
    const a = pedidas.find((y) => (y.accion === "atacar" || y.accion === "reaccion") && esDe(y.datos, x.quien));
    if (!a) return [];
    const { arma, dano, tipo_dano, atributo } = a.datos as Record<string, unknown>;
    const datos = Object.fromEntries(Object.entries({ atacante: x.quien, objetivo: x.contra, arma, dano, tipo_dano, atributo, reaccion: true }).filter(([, v]) => v !== undefined));
    return [{ accion: "atacar", datos }];
  });

/** Una reacción que el jugador dejó escrita («Si el ogro me ataca, me cubro con el escudo») ante el ataque que le llega. */
export interface ReaccionPreparada { pj: string; atacante: string; texto: string; cubre: boolean; devuelve: boolean }
const CUBRE = /\b(par(?:o|ar|arlo|arla)|bloque\w*|desvi\w*|cubr\w*|escudo|esquiv\w*|apart\w*|agach\w*|defend\w*|defiend\w*|proteg\w*|interpon\w*)\b/;
const DEVUELVE = /\b(contraa\w*|contragolpe\w*|devolv\w*|devuelv\w*|respond\w*|ripost\w*|estocada|atac(?:o|ar|arl[eoa])|golpe(?:o|ar|arl[eoa])|muerd\w*|mord\w*|(?:un|otro) (?:tajo|corte|golpe|mordisco)|apunal\w*)\b/;
/** Disparadores que no son «me atacan»: los juzga el DM. */
const OTRO_DISPARADOR = /\b(huy\w*|huir|escap\w*|alej\w*|se (?:va|mueve|acerca|marcha|retira)|aliad[oa]|companer[oa]|a mi amig[oa])\b/;
/** Solo ataques de un enemigo a un PJ cuyo jugador tiene la reacción escrita, vigente y sin gastar. En partida real el DM recibía el texto y no lo aplicaba. */
export function reaccionPreparada(p: Partida, a: AccionPedida, escritas: Record<string, string>): ReaccionPreparada | null {
  if (!p.combate || a.accion !== "atacar" || (a.datos as { reaccion?: boolean }).reaccion) return null;
  const de = (n: unknown) => Object.values(p.personajes ?? {}).find((x) => esDe({ nombre: n }, x.nombre));
  const x = de(a.datos.objetivo), atacante = String(a.datos.atacante ?? "");
  if (!x?.jugador || !atacante || de(atacante)) return null;
  const texto = Object.entries(escritas).find(([j]) => norm(j) === norm(x.jugador!))?.[1];
  if (!texto || estadoReaccion(p, x.jugador) !== "libre" || x.pv <= 0) return null;
  const t = norm(texto);
  if (OTRO_DISPARADOR.test(t) || cubreA(p, x, t)) return null; // cubrir a otro lo lleva protegerATiempo
  const si = t.replace(/^\s*si [^,:]*(?:[,:]|$)/, " "); // «si me ataca el ogro, …»: lo que cuenta es lo de después
  const cubre = CUBRE.test(si), devuelve = DEVUELVE.test(si);
  return cubre || devuelve ? { pj: x.nombre, atacante, texto, cubre, devuelve } : null;
}
/** Tras el golpe: ¿hay contraataque? Si también se cubría, solo cuando el golpe no entra de lleno (fallo o roce); a distancia no llega. */
export const contraataca = (r: ReaccionPreparada, a: AccionPedida, resultado: string): boolean =>
  r.devuelve && !a.datos.a_distancia && (!r.cubre || /→ (FALLO|TORPEZA|ROCE)/i.test(resultado));

/** De lo pedido para saldar esos golpes, se quita lo que jugaría de más: otro asalto o ataques de otros cuando ya le toca. */
export const soloLoQueFalta = (pedidas: AccionPedida[], f: GolpeSinTirar[]): AccionPedida[] =>
  f.some((x) => x.yaAtaco) ? pedidas : pedidas.filter((a) => a.accion !== "siguiente_asalto" && (a.accion !== "atacar" || (a.datos as { reaccion?: boolean }).reaccion === true || f.some((x) => esDe(a.datos, x.pj))));
/** Para la segunda vuelta de la narración: ya no hay más peticiones (antes podía responder solo con otra y dejar el turno sin relato). */
export const YA_NARRA = "# ESCRIBE YA EL RELATO\nNo puedes pedir más acciones: no escribas <<motor>>. Lo que figure como «NO SE HIZO», o no tenga tirada, no ha ocurrido: no cuentes si acierta o falla; deja ese gesto a punto de empezar y dilo con naturalidad.";

// ---------------------------------------------------------------- repaso mínimo

/** Solo las pistas que casi nunca son falsa alarma: viaje sin cerrar, trama parada, hemorragia atendida, reloj, botín sin aplicar, dinero con cifra, heridas y PNJ con nombre sin registrar. */
export const pistasFuertes = (pistas: string[]) => pistas.filter((x) => /^(La narración hace pasar tiempo|El botín generado|Se habla de dinero|Alguien sale herido|Aparecen personajes con nombre|El motor tiene en pie a |El viaje a «|La trama lleva |No hay ningún arco abierto|El arco «|La amenaza lleva |El mapa dice que el grupo|.+ sigue con hemorragia)/.test(x));

export function promptRepasoMinimo(p: Partida, d: { acciones: string; texto: string; llamadas: string[]; pistas: string[]; diario?: string }): string {
  const fichas = Object.values(p.personajes ?? {}).map((x) => `- ${x.nombre} (${x.jugador ?? "?"}): PV ${x.pv}/${x.pv_max}, ${x.oro} po, condiciones: ${x.condiciones.join(", ") || "ninguna"}; inventario: ${x.inventario.join(", ")}`).join("\n");
  return [
    "# REPASO DE REGISTRO (no narres: solo registra)",
    'Compara lo narrado con el estado y responde SOLO con un JSON {"acciones":[{"accion":…,"datos":{…}}]} con lo que falte registrar, sin tiradas ni ataques ni inventar nada. Si no falta nada: {"acciones":[]}.',
    `\n## Posibles omisiones\n${d.pistas.map((x) => `- ${x}`).join("\n")}`,
    // Para abrir o mover un arco hace falta saber cómo están las cosas (quién sigue libre, qué se prometió): solo entonces viaja la situación.
    d.diario && d.pistas.some((x) => /arco/.test(x)) ? `\n## Situación actual (manda sobre la amenaza y la situación de la trama si son más viejas)\n${corta(d.diario, 3500)}` : "",
    `\n## Acción de los jugadores\n${d.acciones}`,
    `\n## Lo narrado\n${corta(d.texto.split("<<")[0], 4000)}`,
    `\n## Ya registrado en el turno\n${d.llamadas.join(", ") || "(nada)"}`,
    `\n## Fichas\n${fichas}`,
    `\n${firmasRegistro(p)}`,
  ].join("\n");
}


export { prepararRegistro } from "./tolerar.js";
