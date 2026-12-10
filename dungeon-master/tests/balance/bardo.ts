// Equilibrio del Cantor de Pira (docs/BALANCE.md §30), con el motor REAL. Complementa a `simular.ts --bardo` (victorias del grupo contra el sorteo real) con tres medidas:
//  C. Inspiración y Himno en un combate fijo de 4 asaltos contra un Ogro (CA 15 + 1 cada 4 niveles; Garrote +6 2d8+4), como `barbero.ts`: filas «referencia», «Inspiración» (una por asalto al aliado sin dado; el motor aplica solo
//     los topes: 2 por combate y solo si el dado cambia la tirada), «Himno» (asalto 1; los ataques de los PJ llevan presion_extra 1: hay una presión de miedo) y «Himno + Inspiración». Daño al Ogro, daño recibido.
//  E. Economía de PV: tres combates seguidos contra un Ogro con un descanso corto entre cada uno, con y sin Cantor (Canción de descanso): PV recuperados, % de los PV perdidos y grupos que llegan en pie al último combate.
//  F. Pruebas de habilidad: probabilidad exacta de éxito (d20, 20 natural siempre pasa, 1 natural siempre falla) con y sin Pericia / Aprendiz de mucho, contra CD 10-25 en los niveles 1, 7 y 15.
// Uso: npx tsx tests/balance/bardo.ts [--n 400] [--semilla 1] [--nivel 1,4,7,11,15] [--solo c,e,f]
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";

const argv = process.argv.slice(2);
const opt = (n: string, def: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const N = Number(opt("n", "400")), SEMILLA = Number(opt("semilla", "1")), NIVELES = opt("nivel", "1,4,7,11,15").split(",").map(Number);
const SOLO = opt("solo", "c,e,f").split(",");
let estado = (SEMILLA * 2654435761) | 0 || 1;
const mulberry = (): number => { estado = (estado + 0x6d2b79f5) | 0; let t = Math.imul(estado ^ (estado >>> 15), 1 | estado); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b: Uint32Array) => { b[0] = mulberry(); return b; };
type E = (n: string, d: object) => any;
const ign = (f: () => void) => { try { f(); } catch { /* sin efecto */ } };
const sembrar = (id: string) => { let h = 2166136261; for (const c of `${SEMILLA}|${id}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } estado = h | 0 || 1; };
const ATR = { fue: 10, des: 14, con: 14, int: 10, sab: 12, car: 16 };
const MERC = (nombre: string, nivel: number, pv: number) => ({ don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: pv, ca: 14, atributos: { ...ATR, fue: 16, car: 10 }, inventario: ["Espada larga"], dote: "Terco" });
const CANT = (nivel: number, pv: number) => ({ don_arcano: false, nombre: "Lira", jugador: "Ana", raza: "Humano del Faro", clase: "Cantor de Pira", nivel, pv_max: pv, ca: 13, atributos: ATR, inventario: ["Armadura de cuero", "Espada corta", "Zanfona"], dote: "Terco" });
const pvDe = (nivel: number) => 12 + (nivel - 1) * 8; // d10 + CON +2 por nivel

// ------------------------------------------------------------------ C. Inspiración y Himno
const FILAS: Record<string, { nombre: string; inspira?: boolean; himno?: boolean; miedo?: boolean }> = {
  ref: { nombre: "referencia (el Cantor solo ataca, sin miedo)" },
  miedo: { nombre: "con una presión de miedo y sin Himno (lo que quita el Himno)", miedo: true },
  insp: { nombre: "Inspiración al aliado sin dado, cada asalto", inspira: true },
  himno: { nombre: "con una presión de miedo y el Himno de pira en el asalto 1", himno: true },
  ambos: { nombre: "Himno + Inspiración", himno: true, inspira: true },
};
function combateC(nivel: number, f: (typeof FILAS)[string]) {
  const p = nuevaPartida(); normalizarPartida(p); const E: E = (n, d) => ejecutar(n, d, p);
  E("guardar_personaje", CANT(nivel, 100000)); E("guardar_personaje", { ...MERC("Hugo", nivel, 100000), veterania: "recluta" }); E("guardar_personaje", { ...MERC("Nea", nivel, 100000), veterania: "recluta" });
  E("aparecer_criatura", { nombre: "Ogro" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 100000;
  E("iniciativa", { participantes: ["Lira", "Hugo", "Nea", j.nombre] });
  p.combate!.orden = [{ nombre: "Lira", total: 20 }, { nombre: "Hugo", total: 15 }, { nombre: "Nea", total: 14 }, { nombre: j.nombre, total: 10 }];
  const inicio = ["Lira", "Hugo", "Nea"].reduce((s, n) => s + p.personajes[n].pv, 0);
  const extra = { ca: 15 + Math.floor((nivel - 1) / 4), ...(f.himno || f.miedo ? { presion_extra: 1 } : {}) }; // CA de combate: el Ogro de siempre (11) se acierta con casi cualquier tirada y el dado de Inspiración nunca importaría
  for (let a = 1; a <= 4; a++) {
    if (f.himno && a === 1) ign(() => E("usar_recurso", { quien: "Lira", recurso: "Canto", opcion: "himno" }));
    else if (f.inspira) { const al = ["Hugo", "Nea"].find((x) => !p.personajes[x].inspiracion); if (al) ign(() => E("usar_recurso", { quien: "Lira", recurso: "Inspiración", objetivo: al })); }
    ign(() => E("atacar", { atacante: "Lira", objetivo: j.nombre, arma: "Espada corta", dano: "1d6+2", ...extra }));
    ign(() => E("atacar", { atacante: "Hugo", objetivo: j.nombre, arma: "Espada larga", dano: "1d8+3", ...extra }));
    ign(() => E("atacar", { atacante: "Nea", objetivo: j.nombre, arma: "Espada larga", dano: "1d8+3", ...extra }));
    const blanco = ["Hugo", "Nea", "Lira"][Math.floor((mulberry() / 0x100000000) * 3)];
    ign(() => E("atacar", { atacante: j.nombre, objetivo: blanco, arma: "Garrote", dano: "2d8+4", tipo_dano: "contundente" }));
    if (a < 4) E("siguiente_asalto", {});
  }
  const fin = ["Lira", "Hugo", "Nea"].reduce((s, n) => s + p.personajes[n].pv, 0);
  return { dealt: j.pv_max - j.pv, taken: inicio - fin };
}
function tablaC() {
  console.log(`### C. Inspiración y Himno: combate de 4 asaltos contra un Ogro (${N} repeticiones por celda, mismos dados en cada fila; motor real)\n`);
  console.log("| Fila | Nivel | Daño al Ogro | Δ | Daño que recibe el grupo | Δ |\n|---|---|---|---|---|---|");
  for (const nivel of NIVELES) {
    let base = { d: 0, t: 0 };
    for (const [id, f] of Object.entries(FILAS)) {
      let d = 0, t = 0;
      for (let i = 0; i < N; i++) { sembrar(`C|${nivel}|${i}`); const r = combateC(nivel, f); d += r.dealt; t += r.taken; }
      d /= N; t /= N;
      if (id === "ref") base = { d, t };
      const pd = (100 * (d - base.d)) / base.d, pt = (100 * (t - base.t)) / base.t;
      console.log(`| ${f.nombre} | ${nivel} | ${d.toFixed(1)} | ${id === "ref" ? "—" : `${pd >= 0 ? "+" : ""}${pd.toFixed(1)} %`} | ${t.toFixed(1)} | ${id === "ref" ? "—" : `${pt >= 0 ? "+" : ""}${pt.toFixed(1)} %`} |`);
    }
  }
}

// ------------------------------------------------------------------ E. Economía de PV: tres combates con descansos cortos
function diaE(nivel: number, conCantor: boolean) {
  const p = nuevaPartida(); normalizarPartida(p); const E: E = (n, d) => ejecutar(n, d, p);
  const pv = pvDe(nivel);
  if (conCantor) E("guardar_personaje", CANT(nivel, pv)); else E("guardar_personaje", MERC("Lira", nivel, pv));
  E("guardar_personaje", MERC("Hugo", nivel, pv)); E("guardar_personaje", MERC("Nea", nivel, pv));
  const nombres = ["Lira", "Hugo", "Nea"], aliados = ["Hugo", "Nea"];
  let perdidos = 0, recuperados = 0, llegaAlTercero = true;
  for (let c = 1; c <= 3; c++) {
    if (nombres.some((n) => p.personajes[n].pv <= 0)) { if (c === 3) llegaAlTercero = false; }
    const nombre = `Ogro ${c}`;
    E("aparecer_criatura", { nombre, plantilla: "Ogro" });
    const j = p.jefes[nombre] as any; j.pv = j.pv_max = 20 + nivel * 6;
    E("iniciativa", { participantes: [...nombres.filter((n) => p.personajes[n].pv > 0), nombre] });
    const antes = nombres.reduce((s, n) => s + p.personajes[n].pv, 0);
    for (let a = 1; a <= 8 && j.pv > 0; a++) {
      for (const n of nombres) if (p.personajes[n].pv > 0 && j.pv > 0) ign(() => E("atacar", { atacante: n, objetivo: nombre, arma: n === "Lira" && conCantor ? "Espada corta" : "Espada larga", dano: n === "Lira" && conCantor ? "1d6+2" : "1d8+3" }));
      const vivos = nombres.filter((n) => p.personajes[n].pv > 0);
      if (j.pv > 0 && vivos.length) ign(() => E("atacar", { atacante: nombre, objetivo: vivos[Math.floor((mulberry() / 0x100000000) * vivos.length)], arma: "Garrote", dano: "2d8+4", tipo_dano: "contundente" }));
      if (j.pv > 0) E("siguiente_asalto", {});
    }
    ign(() => E("terminar_combate", {}));
    const despues = nombres.reduce((s, n) => s + p.personajes[n].pv, 0);
    perdidos += antes - despues;
    if (c < 3) { ign(() => E("descanso", { tipo: "corto" })); recuperados += nombres.reduce((s, n) => s + p.personajes[n].pv, 0) - despues; }
  }
  void aliados;
  return { perdidos, recuperados, llegaAlTercero };
}
function tablaE() {
  console.log(`\n### E. Economía de PV: tres combates contra un Ogro con descanso corto entre cada uno (${N} días por celda, mismos dados; motor real)\n`);
  console.log("| Nivel | Grupo | PV perdidos por día | PV recuperados en descansos | % de lo perdido | Llega en pie al 3.er combate |\n|---|---|---|---|---|---|");
  for (const nivel of NIVELES.filter((n) => n >= 4)) for (const conCantor of [false, true]) {
    let pe = 0, re = 0, ll = 0;
    for (let i = 0; i < N; i++) { sembrar(`E|${nivel}|${i}`); const r = diaE(nivel, conCantor); pe += r.perdidos; re += r.recuperados; ll += r.llegaAlTercero ? 1 : 0; }
    console.log(`| ${nivel} | ${conCantor ? "con Cantor (Canción de descanso)" : "sin Cantor (3 Mercenarios)"} | ${(pe / N).toFixed(1)} | ${(re / N).toFixed(1)} | ${pe ? ((100 * re) / pe).toFixed(1) : "0"} % | ${Math.round((100 * ll) / N)} % |`);
  }
}

// ------------------------------------------------------------------ F. Pruebas de habilidad (cálculo exacto)
function pExito(bono: number, cd: number): number {
  let ok = 0;
  for (let d = 1; d <= 20; d++) if (d === 20 || (d !== 1 && d + bono >= cd)) ok++;
  return ok / 20;
}
function tablaF() {
  console.log("\n### F. Pruebas de habilidad: probabilidad de éxito (CAR 18, +4; sin ventaja)\n");
  const cds = [10, 13, 15, 18, 20, 25];
  console.log("| Nivel | Caso | " + cds.map((c) => `CD ${c}`).join(" | ") + " |\n|---|---|" + cds.map(() => "---").join("|") + "|");
  for (const nivel of [1, 7, 15]) {
    const comp = 2 + Math.floor((nivel - 1) / 4);
    const casos: [string, number][] = [["sin competencia", 4], ["Aprendiz de mucho (½ competencia)", 4 + Math.floor(comp / 2)], ["competente", 4 + comp], ["Pericia (competencia doble)", 4 + 2 * comp]];
    for (const [nombre, bono] of casos) console.log(`| ${nivel} | ${nombre} (${bono >= 0 ? "+" : ""}${bono}) | ${cds.map((cd) => `${Math.round(100 * pExito(bono, cd))} %`).join(" | ")} |`);
  }
}

if (SOLO.includes("c")) tablaC();
if (SOLO.includes("e")) tablaE();
if (SOLO.includes("f")) tablaF();
