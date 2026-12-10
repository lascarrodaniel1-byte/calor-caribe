// Medición de la optimización de uso del DM (docs/OPTIMIZACION.md §10), con partidas SINTÉTICAS (nada de datos reales):
//  1. prompt fijo con y sin Cantor en la mesa, antes (interruptores apagados) y después;
//  2. entrada por turno típica (exploración, combate, creación): prompt + instrucciones de la mesa + catálogo + estado del DM;
//  3. cuántos turnos cambia el prefijo en una partida típica de 100 turnos (con y sin situaciones pegajosas) y el coste relativo del prefijo con caché.
// Informativo: `npx tsx tests/auditoria/optimizacion-uso.ts`. Tokens ≈ caracteres / 4.
import { readFileSync } from "node:fs";
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { estadoParaDM, mesaParaPrompt } from "../../src/navegador.ts";
import { sistemaWeb, catalogoCompacto } from "../../src/prompt-web.ts";
import { OPTIMIZACION_USO } from "../../src/fases.ts";
import { REGLAS_SECUENCIA, armarHistorial } from "../../src/secuencia.ts";
import { partidaLarga } from "../fixtures/generadores/mk-larga.ts";

const web = readFileSync(new URL("../../web/artifact.template.html", import.meta.url), "utf8");
const INSTRUCCIONES_WEB = /const INSTRUCCIONES_WEB = `([\s\S]*?)`;/.exec(web)![1];
const nt = (n: number) => `${n.toLocaleString("es-ES")} car. ≈ ${Math.round(n / 4).toLocaleString("es-ES")} tok`;
const interruptores = (v: boolean) => { OPTIMIZACION_USO.reglasPorSituacion = v; OPTIMIZACION_USO.catalogoPorFases = v; OPTIMIZACION_USO.creacionTipica = v; };
/** El primer mensaje del DM tal como lo arma la página (prompt fijo + instrucciones de la mesa + secuencia + catálogo). */
const prefijo = (p: Partida, sinFicha = false) => { const m = mesaParaPrompt(p, sinFicha); const cat = catalogoCompacto(m.clases, m.mesa); const sis = sistemaWeb(m.clases, m.mesa); return { sis, cat, total: sis + INSTRUCCIONES_WEB + REGLAS_SECUENCIA + "\n\n" + cat }; };
const crear = (p: Partida, i: number, c: string, r: string) => ejecutar("guardar_personaje", { don_arcano: false, nombre: `Z${i}`, jugador: `Y${i}`, raza: r, clase: c, nivel: 4, pv_max: 38, ca: 14, atributos: { fue: 12, des: 14, con: 14, int: 10, sab: 12, car: 14 }, inventario: ["Espada larga"], ...(r === "Humano del Faro" ? { dote: "Terco" } : {}), ...(c === "Cantor de Pira" ? { instrumento: "Zanfona", pericias: ["persuasion", "engano"] } : {}) }, p);
const grupo = (p: Partida, quienes: [string, string][]) => quienes.forEach(([c, r], i) => crear(p, i, c, r));

// ---------------------------------------------------------------- 1. Prompt fijo con y sin Cantor
console.log("## 1. Prompt fijo (sistemaWeb + catálogo) con y sin Cantor en la mesa");
for (const nuevo of [false, true]) {
  interruptores(nuevo);
  const sin = nuevaPartida(); normalizarPartida(sin); grupo(sin, [["Barbero-Cirujano", "Humano del Faro"], ["Mercenario del Cuervo", "Humano del Faro"], ["Cazador de Brujas", "Humano del Faro"]]);
  const con = nuevaPartida(); normalizarPartida(con); grupo(con, [["Barbero-Cirujano", "Humano del Faro"], ["Mercenario del Cuervo", "Humano del Faro"], ["Cantor de Pira", "Humano del Faro"]]);
  const a = prefijo(sin), b = prefijo(con);
  console.log(`- ${nuevo ? "DESPUÉS" : "ANTES  "}: sin Cantor ${nt(a.sis.length)} + catálogo ${nt(a.cat.length)} = ${nt(a.sis.length + a.cat.length)} · con Cantor ${nt(b.sis.length)} + catálogo ${nt(b.cat.length)} = ${nt(b.sis.length + b.cat.length)}`);
}
interruptores(true);
const TODAS = ["Berserker de Ceniza", "Caballero Juramentado", "Cazador de Brujas", "Degollador", "Flagelante", "Segador", "Barbero-Cirujano", "Cantor de Pira", "Mercenario del Cuervo", "Hechicero"];
console.log(`- Márgenes bajo el tope de 67.600: sistemaWeb() de referencia ${nt(sistemaWeb().length)} (margen ${67600 - sistemaWeb().length}); todas las clases con el Cantor completo y sin situaciones ${sistemaWeb(TODAS).length} (margen ${67600 - sistemaWeb(TODAS).length}); antes: 67.465 (margen 135; con un Cantor completo 14).`);

// ---------------------------------------------------------------- 2. Entrada por turno típica
console.log("\n## 2. Entrada por turno típica (prompt + instrucciones + catálogo + estado del DM + bloque de turnos de ≈ 600 car.; sin historial ni memoria)");
const escenarios = (): [string, Partida, boolean, string][] => {
  const expl = partidaLarga(12); const larga = partidaLarga(100);
  const comb = partidaLarga(12); for (const c of ["Ogro", "Hambriento", "Hambriento"]) ejecutar("aparecer_criatura", { nombre: c, repetir: true }, comb);
  ejecutar("iniciativa", { participantes: [...Object.keys(comb.personajes), ...Object.values(comb.jefes).map((j) => j.nombre)] }, comb);
  const crea = nuevaPartida(); normalizarPartida(crea);
  const crea2 = nuevaPartida(); normalizarPartida(crea2); grupo(crea2, [["Mercenario del Cuervo", "Humano del Faro"]]);
  return [["exploración (turno 12)", expl, false, "Aldo"], ["exploración (turno 100)", larga, false, "Aldo"], ["combate: Ogro + 2 Hambrientos", comb, false, "Aldo"], ["creación: nadie tiene ficha todavía", crea, true, ""], ["creación: 1 ficha hecha y otro jugador por crear", crea2, true, "Z0"]];
};
const filas: Record<string, number[]> = {};
for (const nuevo of [false, true]) {
  interruptores(nuevo);
  for (const [nombre, p, sinFicha, foco] of escenarios()) {
    const pre = prefijo(p, sinFicha);
    const estado = foco ? estadoParaDM(p, foco) : "## FASE DE LA MESA\nCreación de personajes.";
    const turnoTxt = "x".repeat(600);
    (filas[nombre] ??= []).push(pre.total.length + estado.length + turnoTxt.length);
    (filas[nombre + "|prefijo"] ??= []).push(pre.total.length);
  }
}
for (const n of Object.keys(filas).filter((k) => !k.endsWith("|prefijo"))) {
  const [a, d] = filas[n], [pa, pd] = filas[n + "|prefijo"];
  console.log(`- ${n}: antes ${nt(a)} → después ${nt(d)} (${d - a >= 0 ? "+" : "−"}${Math.abs(d - a).toLocaleString("es-ES")} car., ${(100 * (d - a) / a).toFixed(1)} %); prefijo fijo ${nt(pa)} → ${nt(pd)}`);
}
interruptores(true);

// ---------------------------------------------------------------- 3. Cambios de prefijo en una partida típica de 100 turnos
console.log("\n## 3. Cuántos turnos cambia el prefijo (primer mensaje: prompt fijo + instrucciones + catálogo) en una partida típica de 100 turnos");
console.log("Guion: turnos 1-3 se crean tres personajes (uno por turno); 20 una nave (puerto), hundida en el 28; 35 un salto al agua en combate (sale en el 37); 45 una trampa; 60 un jugador cae enfermo (se cura en el 70); 80 una guarida; algunas acciones poco frecuentes (clima, behelit, sal) por el camino.");
function jugar(pegajosas: boolean, nuevo: boolean) {
  interruptores(nuevo); OPTIMIZACION_USO.situacionesPegajosas = pegajosas;
  const p = nuevaPartida(); normalizarPartida(p);
  const E = (n: string, d: object) => ejecutar(n, d, p);
  const creados: [string, string][] = [["Mercenario del Cuervo", "Humano del Faro"], ["Barbero-Cirujano", "Humano del Faro"], ["Cazador de Brujas", "Humano del Faro"]];
  let ant = "", cambios = 0, coste = 0, costeLeido = 0; const turnos: number[] = []; let largo = 0;
  for (let t = 1; t <= 100; t++) {
    if (t <= 3) crear(p, t - 1, creados[t - 1][0], creados[t - 1][1]); // un jugador crea su personaje por turno
    if (t === 20) E("ubicacion", { lugar: "Puerto de Aldenmar", region: "Aldenmar", tipo: "puerto" });
    if (t === 21) E("nave", { accion: "crear", nave: "La Gaviota", tipo: "bote" });
    if (t === 28) { const n = (p.naves ?? {})["La Gaviota"]; if (n) n.estado = "hundida"; E("ubicacion", { lugar: "Pozonegro", region: "Aldenmar", tipo: "aldea" }); }
    if (t === 35) { const pj = p.personajes.Z0; pj.condiciones.push("sumergido (aire 5)"); E("tirar_dados", { dados: "1d20", motivo: "paso" }); }
    if (t === 37) { const pj = p.personajes.Z0; pj.condiciones = pj.condiciones.filter((c) => !/sumergido/.test(c)); delete (pj as any).sumergido; E("tirar_dados", { dados: "1d20", motivo: "paso" }); }
    if (t === 45) E("trampa", { accion: "colocar", nombre: "Foso", cd_detectar: 12, cd_desarmar: 12, efecto: { nombre: "Foso", descripcion: "Un foso", salvacion: "des", cd: 12, dano: "2d6", tipo_dano: "perforante" } });
    if (t === 52)     if (t === 55) delete p.trampas;
    if (t === 60) { const pj = p.personajes.Z0; (pj as any).enfermedades = [{ id: "fiebre_de_los_pantanos", etapa: "incubando", t: 99999, exitos: 0, fallos: 0 }]; E("tirar_dados", { dados: "1d20", motivo: "paso" }); }
    if (t === 70) { const pj = p.personajes.Z0; delete (pj as any).enfermedades; }
    if (t === 80) E("aparecer_criatura", { nombre: "Vaskar, el Lobo del Eclipse" });
    if (t === 90) { for (const j of Object.values(p.jefes)) j.pv = 0; }
    if (t === 40) E("sal", { accion: "ver" });
    if (t === 65) E("behelit", { accion: "ver" });
    const pre = prefijo(p, t < 3).total; largo = pre.length; // hasta el turno 2 queda algún jugador sin ficha
    const cambia = pre !== ant; if (cambia && t > 1) { cambios++; turnos.push(t); }
    coste += cambia ? pre.length * 1.25 : pre.length * 0.1; // escritura de caché = 1,25 × la entrada; lectura = 0,1 ×
    costeLeido += pre.length * 0.1; ant = pre;
  }
  OPTIMIZACION_USO.situacionesPegajosas = true; interruptores(true);
  return { cambios, turnos, coste, largo, costeLeido };
}
const ant = jugar(true, false), des = jugar(false, true), pegaj = jugar(true, true);
const fila = (n: string, r: ReturnType<typeof jugar>) => `- ${n}: ${r.cambios} cambios de prefijo tras el turno 1 (turnos ${r.turnos.join(", ") || "—"}); prefijo final ${nt(r.largo)}; coste de entrada del prefijo en 100 turnos ≈ ${Math.round(r.coste / 4000).toLocaleString("es-ES")} k tok-equivalentes`;
console.log(fila("ANTES (todo apagado)", ant));
console.log(fila("DESPUÉS sin pegajosas (cada situación entra y sale)", des));
console.log(fila("DESPUÉS con pegajosas (por defecto)", pegaj));
console.log("(coste: escritura de caché ×1,25, lectura ×0,1; solo el primer mensaje; sin historial ni estado; el cambio de prefijo invalida también el historial posterior)");

// ---------------------------------------------------------------- 4. Historial: avisos recortados a 220 también en los 4 últimos turnos
{
  const turnos = Array.from({ length: 12 }, (_, i) => ({ ts: i + 1, acciones: [{ nombre: "Ana", texto: "x" }], texto: "narración", avisos: [{ texto: "y".repeat(400) }] }));
  const h = armarHistorial(turnos, { compactadoHasta: 0, instrucciones: "I", textoAcciones: () => "A", final: "F" });
  console.log(`\n## 4. Historial con 12 turnos de un aviso de 400 car.: ${nt(h.map((m) => m.content).join("").length)} (los 4 últimos y los 8 siguientes a 220; antes los 4 últimos a 350: +520 car.)`);
}
