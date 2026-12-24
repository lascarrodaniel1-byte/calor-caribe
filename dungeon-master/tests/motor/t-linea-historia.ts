// Línea de la historia: sugerencia opcional del dueño (mesa/config.linea), solo antes del primer arco.
import { LINEA_MAX, lineaHistoria, puedeEditarLinea, sanearLinea, textoGuardado, textoLineaDM } from "../../src/linea.ts";
import { estadoParaDM, linea as deNavegador } from "../../src/navegador.ts";
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string) => { console.log(c ? "ok   " : "FALLA", m); c ? ok++ : mal++; };

const cfg = (texto: unknown) => ({ nivel: "default", por: "Ana", ts: 1, linea: { texto, por: "Ana", ts: 2 } });
const nueva = () => { const p = nuevaPartida(); normalizarPartida(p); return p; };
const conPj = (p: any) => { ejecutar("guardar_personaje", { don_arcano: false, nombre: "Kai", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 30, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: [], dote: "Terco" }, p); return p; };
const conArco = () => { const p = nueva(); ejecutar("trama", { amenaza: "Orlo quiere el astillero y ya compra las deudas del puerto", abrir_arco: "Arco uno", premisa: "Algo ocurre", quien: "El prestamista Orlo", quiere: "quedarse con el astillero", porque: "venganza: lo arruinaron", si_nadie_lo_frena: "40 familias pierden el trabajo" }, p); return p; };
const conCerrado = () => { const p = conArco(); ejecutar("trama", { cerrar_arco: "Arco uno", conseguido: "Se resolvió el asunto", costo: "Un aliado perdido", importancia: "menor" }, p); return p; };

t(deNavegador.lineaHistoria === lineaHistoria, "V.linea expone las funciones puras");
// saneado
t(sanearLinea("  Un   regreso\n\na casa\t ") === "Un regreso a casa", "sanea saltos, tabuladores y espacios");
t(sanearLinea("a".repeat(900)).length === LINEA_MAX && LINEA_MAX === 500, "tope de 500 caracteres");
t(sanearLinea(null) === "" && sanearLinea(42) === "" && sanearLinea({}) === "" && sanearLinea(undefined) === "", "no texto → vacío");
// solo sin arcos
t(puedeEditarLinea(nueva()) === true, "partida nueva: se puede editar");
t(puedeEditarLinea(conArco()) === false, "con un arco abierto: ya no");
t(puedeEditarLinea(conCerrado()) === false, "con arcos cerrados: ya no");
t(puedeEditarLinea(null) === true && puedeEditarLinea(undefined) === true, "sin partida: no rompe");
t(lineaHistoria(cfg("Un regreso"), nueva()) === "Un regreso", "sin arcos: la línea vigente");
t(lineaHistoria(cfg("Un regreso"), conArco()) === "", "con arco abierto: vacía");
t(lineaHistoria(cfg("Un regreso"), conCerrado()) === "", "con arco cerrado: vacía");
t(textoGuardado(cfg("Un regreso")) === "Un regreso", "textoGuardado la devuelve aunque haya arcos (el dueño la lee)");
// config inválida / antigua
for (const [n, c] of [["null", null], ["undefined", undefined], ["sin linea", { nivel: "quick" }], ["linea nula", { linea: null }], ["linea texto", { linea: "hola" }], ["linea sin texto", { linea: { por: "x" } }], ["texto numérico", { linea: { texto: 7 } }], ["texto vacío", cfg("   \n ")], ["array", { linea: [] }]] as const)
  t(lineaHistoria(c as never, nueva()) === "" && textoLineaDM(c as never, nueva()) === "", `config ${n}: vacío y sin excepción`);
t(lineaHistoria(cfg("a".repeat(2000)), nueva()).length === LINEA_MAX, "config con texto enorme: tope al leer");
// para el DM
const sug = textoLineaDM(cfg("Un regreso a casa"), nueva());
t(/^SUGERENCIA DEL DUEÑO PARA LA HISTORIA/.test(sug) && sug.includes("Un regreso a casa") && /no la cites literalmente/.test(sug) && /no es una orden/.test(sug) && !sug.includes("\n"), "línea del DM: una sola línea con la advertencia");
t(sug.length < 1000, `línea del DM breve (${sug.length} car.)`);
// dentro de «Fase de la mesa»
const p0 = nueva();
const e0 = estadoParaDM(p0, undefined, ["Ana"], cfg("Un regreso a casa"));
const iFase = e0.indexOf("## FASE DE LA MESA"), iSug = e0.indexOf("SUGERENCIA DEL DUEÑO");
t(iFase >= 0 && iSug > iFase && iSug < e0.indexOf("## ", iFase + 5), "creación de personajes: la sugerencia va dentro de «Fase de la mesa»");
conPj(p0);
const e1 = estadoParaDM(p0, undefined, [], cfg("Un regreso a casa"));
t(/INTRODUCCIÓN AL MUNDO/.test(e1) && e1.includes("SUGERENCIA DEL DUEÑO"), "introducción al mundo: la recibe");
const sinCfg = estadoParaDM(p0, undefined, []), conNull = estadoParaDM(p0, undefined, [], null), sinLin = estadoParaDM(p0, undefined, [], { nivel: "quick" } as never);
t(sinCfg === conNull && sinCfg === sinLin && !sinCfg.includes("SUGERENCIA"), "sin línea el estado es idéntico al de siempre");
const pa = conPj(conArco());
const e2 = estadoParaDM(pa, undefined, [], cfg("Un regreso a casa"));
t(!e2.includes("SUGERENCIA") && e2 === estadoParaDM(pa, undefined, []), "con arco abierto: el DM ya no la recibe y el estado es el de siempre");
// el DM abre el arco con la herramienta real y la línea deja de enviarse
const pj = conPj(nueva());
t(estadoParaDM(pj, undefined, [], cfg("Semilla")).includes("SUGERENCIA"), "antes de abrir_arco: se envía");
ejecutar("trama", { amenaza: "Orlo quiere el astillero y ya compra las deudas del puerto", abrir_arco: "Arco uno", premisa: "Premisa del primer arco", ata: [{ pj: "Kai", tipo: "busca", pierde: "el registro que Orlo guarda de su familia" }], quien: "El prestamista Orlo", quiere: "quedarse con el astillero", porque: "venganza: lo arruinaron", si_nadie_lo_frena: "40 familias pierden el trabajo" }, pj);
t(!puedeEditarLinea(pj) && !estadoParaDM(pj, undefined, [], cfg("Semilla")).includes("SUGERENCIA"), "tras abrir_arco con el motor: ya no se envía");
// partida antigua sin trama
const vieja = normalizarPartida({ ...nuevaPartida(), trama: undefined } as never);
t(typeof puedeEditarLinea(vieja) === "boolean", "partida antigua normalizada: no rompe");
console.log(`${ok} ok, ${mal} fallas`);
