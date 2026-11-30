// Equilibrio del Disparo certero del Elfo Marchito (docs/BALANCE.md §25.2): un combate de 4 asaltos contra un Ogro (CA 11, CON +3, Garrote +6 2d8+4) con el motor REAL.
// «Elwen» (Elfo o Humano del Faro, arco largo 1d8+3, DES 16 en los dos: los MISMOS atributos) y Hugo (Humano, espada larga); el Ogro ataca a Hugo. Mide el daño neto por combate
// (daño de los dos aliados al Ogro) del Elfo con Disparo certero frente al Humano arquero. Uso: npx tsx tests/balance/elfo.ts [--n 300] [--semilla 1] [--nivel 3,7,11]
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";

const argv = process.argv.slice(2);
const opt = (n: string, def: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const N = Number(opt("n", "300")), SEMILLA = Number(opt("semilla", "1")), NIVELES = opt("nivel", "3,7,11").split(",").map(Number);
const ASALTOS = 4;
let estado = (SEMILLA * 2654435761) | 0 || 1;
const mulberry = (): number => { estado = (estado + 0x6d2b79f5) | 0; let t = Math.imul(estado ^ (estado >>> 15), 1 | estado); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b: Uint32Array) => { b[0] = mulberry(); return b; };

type E = (n: string, d: object) => any;
const ataca = (E: E, quien: string, ogro: string) => { try { E("atacar", { atacante: quien, objetivo: ogro, ...(quien === "Elwen" ? { arma: "Arco largo", dano: "1d8+3", a_distancia: true } : { arma: "Espada larga", dano: "1d8+3" }) }); } catch { /* sin efecto */ } };
const FILAS: Record<string, { raza: string; nombre: string }> = {
  humano: { raza: "Humano del Faro", nombre: "Humano arquero (referencia)" },
  elfo: { raza: "Elfo Marchito", nombre: "Elfo Marchito (+1 con arco, ventaja en el primer disparo)" },
};
function combate(nivel: number, f: { raza: string }) {
  const p = nuevaPartida(); normalizarPartida(p); const E: E = (n, d) => ejecutar(n, d, p);
  const at = { fue: 12, des: 16, con: 14, int: 10, sab: 12, car: 9 };
  E("guardar_personaje", { don_arcano: false, nombre: "Elwen", jugador: "Ana", raza: f.raza, clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Arco largo"], ...(f.raza === "Humano del Faro" ? { dote: "Terco" } : {}) });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Espada larga"], dote: "Terco" });
  E("aparecer_criatura", { nombre: "Ogro" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 100000;
  E("iniciativa", { participantes: ["Elwen", "Hugo", j.nombre] });
  p.combate!.orden = [{ nombre: "Elwen", total: 20 }, { nombre: "Hugo", total: 15 }, { nombre: j.nombre, total: 10 }];
  for (let a = 1; a <= ASALTOS; a++) {
    ataca(E, "Elwen", j.nombre); ataca(E, "Hugo", j.nombre);
    try { E("atacar", { atacante: j.nombre, objetivo: "Hugo", arma: "Garrote", dano: "2d8+4", tipo_dano: "contundente" }); } catch { /* sin efecto */ }
    if (a < ASALTOS) E("siguiente_asalto", {});
  }
  return { dealt: j.pv_max - j.pv };
}

console.log(`### Disparo certero del Elfo: combate de ${ASALTOS} asaltos contra un Ogro (${N} repeticiones por celda; motor real; mismos atributos)\n`);
console.log("| Fila | Nivel | Daño al Ogro (Elwen + Hugo) | Δ neto vs Humano |\n|---|---|---|---|");
for (const nivel of NIVELES) {
  let ref = 0;
  for (const [clave, f] of Object.entries(FILAS)) {
    let dealt = 0;
    for (let i = 0; i < N; i++) dealt += combate(nivel, f).dealt;
    dealt /= N;
    if (clave === "humano") ref = dealt;
    console.log(`| ${f.nombre} | ${nivel} | ${dealt.toFixed(1)} | ${clave === "humano" ? "—" : (dealt - ref >= 0 ? "+" : "") + (dealt - ref).toFixed(1)} |`);
  }
}
