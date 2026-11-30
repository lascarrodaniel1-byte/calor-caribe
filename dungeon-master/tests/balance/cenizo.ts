// Equilibrio del Chispa divina del Cenizo (docs/BALANCE.md §25.3): un combate de 4 asaltos contra un Ogro (CA 11, CON +3, Garrote +6 2d8+4) con el motor REAL.
// «Cin» (Cenizo con Llama sagrada, SAB 16, o Humano con ballesta ligera 1d8+3: los MISMOS atributos) y Hugo (Humano, espada larga); el Ogro ataca a Hugo. Desde el nivel 4 el martial hace 2 golpes por acción de Atacar (Ataque adicional) y el Cenizo lanza la Llama una vez. Mide el daño de los dos aliados
// al Ogro por combate de 4 asaltos y el % de combates que deja «quemado». Uso: npx tsx tests/balance/cenizo.ts [--n 300] [--semilla 1] [--nivel 3,5,7,11,15]
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";

const argv = process.argv.slice(2);
const opt = (n: string, def: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const N = Number(opt("n", "300")), SEMILLA = Number(opt("semilla", "1")), NIVELES = opt("nivel", "3,5,7,11,15").split(",").map(Number);
const ASALTOS = 4;
let estado = (SEMILLA * 2654435761) | 0 || 1;
const mulberry = (): number => { estado = (estado + 0x6d2b79f5) | 0; let t = Math.imul(estado ^ (estado >>> 15), 1 | estado); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b: Uint32Array) => { b[0] = mulberry(); return b; };

type E = (n: string, d: object) => any;
let CEN = true;
const ataca = (E: E, quien: string, ogro: string) => { try { E("atacar", { atacante: quien, objetivo: ogro, ...(quien === "Cin" ? (CEN ? { arma: "Llama sagrada" } : { arma: "Ballesta ligera", dano: "1d8+3", a_distancia: true }) : { arma: "Espada larga", dano: "1d8+3" }) }); } catch { /* sin efecto */ } };
const FILAS: Record<string, { raza: string; nombre: string }> = {
  humano: { raza: "Humano del Faro", nombre: "Humano, ballesta ligera 1d8+3 (referencia)" },
  cenizo: { raza: "Cenizo", nombre: "Cenizo, Llama sagrada (SAB, radiante, quemado con fallo grave)" },
};
function combate(nivel: number, f: { raza: string }) {
  CEN = f.raza === "Cenizo";
  const p = nuevaPartida(); normalizarPartida(p); const E: E = (n, d) => ejecutar(n, d, p);
  const at = { fue: 12, des: 14, con: 14, int: 10, sab: 16, car: 9 };
  E("guardar_personaje", { don_arcano: false, nombre: "Cin", jugador: "Ana", raza: f.raza, clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Ballesta ligera"], ...(f.raza === "Humano del Faro" ? { dote: "Terco" } : {}) });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Espada larga"], dote: "Terco" });
  E("aparecer_criatura", { nombre: "Ogro" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 100000;
  E("iniciativa", { participantes: ["Cin", "Hugo", j.nombre] });
  p.combate!.orden = [{ nombre: "Cin", total: 20 }, { nombre: "Hugo", total: 15 }, { nombre: j.nombre, total: 10 }];
  let visto = false;
  for (let a = 1; a <= ASALTOS; a++) {
    const adicional = nivel >= 4 ? 2 : 1; // Ataque adicional (nivel real 4): la acción de Atacar da 2 golpes; la Llama sagrada es un solo lanzamiento
    for (let k = 0; k < (CEN ? 1 : adicional); k++) ataca(E, "Cin", j.nombre);
    if ((j.condiciones ?? []).some((x: string) => /quemad/.test(x))) visto = true;
    for (let k = 0; k < adicional; k++) ataca(E, "Hugo", j.nombre);
    try { E("atacar", { atacante: j.nombre, objetivo: "Hugo", arma: "Garrote", dano: "2d8+4", tipo_dano: "contundente" }); } catch { /* sin efecto */ }
    if (a < ASALTOS) E("siguiente_asalto", {});
  }
  return { dealt: j.pv_max - j.pv, quemado: visto };
}

console.log(`### Chispa divina del Cenizo: combate de ${ASALTOS} asaltos contra un Ogro (${N} repeticiones por celda; motor real; mismos atributos)\n`);
console.log("| Fila | Nivel | Daño al Ogro (Cin + Hugo) | Δ neto vs Humano | Ogro quemado alguna vez |\n|---|---|---|---|---|");
for (const nivel of NIVELES) {
  let ref = 0;
  for (const [clave, f] of Object.entries(FILAS)) {
    let dealt = 0;
    let q = 0;
    for (let i = 0; i < N; i++) { const r = combate(nivel, f); dealt += r.dealt; q += r.quemado ? 1 : 0; }
    dealt /= N;
    if (clave === "humano") ref = dealt;
    console.log(`| ${f.nombre} | ${nivel} | ${dealt.toFixed(1)} | ${clave === "humano" ? "—" : (dealt - ref >= 0 ? "+" : "") + (dealt - ref).toFixed(1)} | ${clave === "humano" ? "—" : Math.round((100 * q) / N) + " %"} |`);
  }
}
