// Equilibrio de las runas de forja del Enano de Karak-Dûm (docs/BALANCE.md §25): un combate de 4 asaltos contra un Ogro (CA 11, CON +3, Garrote +6 2d8+4) con el motor REAL.
// «Durin» (Enano, hacha de guerra 1d12+3, FUE 16, DES 12, CON 14: los MISMOS atributos en todas las filas) y Hugo (Humano, espada larga); el Ogro ataca a Hugo.
// Mide el daño NETO por combate que añade cada runa de arma frente al Enano sin runa (daño total de los dos aliados al Ogro, tras sus resistencias) y el % de combates que deja un estado.
// Criterio del dueño: si pasa de ~+10 de daño neto, atenuar. Uso: npx tsx tests/balance/runas.ts [--n 300] [--semilla 1] [--nivel 7,11,15]
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { competencia } from "../../src/reglas.ts";

const argv = process.argv.slice(2);
const opt = (n: string, def: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const N = Number(opt("n", "300")), SEMILLA = Number(opt("semilla", "1")), NIVELES = opt("nivel", "7,11,15").split(",").map(Number);
const ASALTOS = 4;
let estado = (SEMILLA * 2654435761) | 0 || 1;
const mulberry = (): number => { estado = (estado + 0x6d2b79f5) | 0; let t = Math.imul(estado ^ (estado >>> 15), 1 | estado); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b: Uint32Array) => { b[0] = mulberry(); return b; };

type E = (n: string, d: object) => any;
const ataca = (E: E, quien: string, ogro: string) => { try { E("atacar", { atacante: quien, objetivo: ogro, ...(quien === "Durin" ? { arma: "Hacha de guerra", dano: "1d12+3" } : { arma: "Espada larga", dano: "1d8+3" }) }); } catch { /* sin efecto */ } };
const FILAS: Record<string, { runa?: string; nombre: string }> = {
  sin: { nombre: "Enano, hacha sin runa (referencia)" },
  fuego: { runa: "fuego", nombre: "Runa de fuego (+1d4, quemado)" },
  frio: { runa: "frio", nombre: "Runa de frío (+1d4, ralentizado)" },
  rayo: { runa: "rayo", nombre: "Runa de rayo (+1d4, ralentizado / paralizado)" },
  piedra: { runa: "piedra", nombre: "Runa de piedra (+1d4, derribado)" },
};
const ESTADO = /quemado|ralentizado|paralizado|derribado/;

function combate(nivel: number, f: { runa?: string }) {
  const p = nuevaPartida(); normalizarPartida(p); const E: E = (n, d) => ejecutar(n, d, p);
  const at = { fue: 16, des: 12, con: 14, int: 10, sab: 12, car: 9 };
  E("guardar_personaje", { don_arcano: false, nombre: "Durin", jugador: "Ana", raza: "Enano de Karak-Dûm", clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Hacha de guerra", "Mena de hierro"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Espada larga"], dote: "Terco" });
  p.reloj = { segundos: 8 * 3600 };
  if (f.runa) E("grabar_runa", { quien: "Durin", objeto: "Hacha de guerra", runa: f.runa });
  E("aparecer_criatura", { nombre: "Ogro" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 100000;
  E("iniciativa", { participantes: ["Durin", "Hugo", j.nombre] });
  p.combate!.orden = [{ nombre: "Durin", total: 20 }, { nombre: "Hugo", total: 15 }, { nombre: j.nombre, total: 10 }];
  let conEstado = false;
  for (let a = 1; a <= ASALTOS; a++) {
    ataca(E, "Durin", j.nombre);
    ataca(E, "Hugo", j.nombre);
    if ((j.condiciones ?? []).some((x: string) => ESTADO.test(x))) conEstado = true;
    try { E("atacar", { atacante: j.nombre, objetivo: "Hugo", arma: "Garrote", dano: "2d8+4", tipo_dano: "contundente" }); } catch { /* sin efecto */ }
    if (a < ASALTOS) E("siguiente_asalto", {});
  }
  return { dealt: j.pv_max - j.pv, conEstado, cd: 8 + competencia(p.personajes.Durin) + 2 };
}

console.log(`### Runas de forja del Enano: combate de ${ASALTOS} asaltos contra un Ogro (${N} repeticiones por celda; motor real; mismos atributos en todas las filas)\n`);
console.log("| Fila | Nivel | CD | Daño al Ogro (Durin + Hugo) | Δ neto vs sin runa | Ogro con estado |\n|---|---|---|---|---|---|");
for (const nivel of NIVELES) {
  let ref = 0;
  for (const [clave, f] of Object.entries(FILAS)) {
    let dealt = 0, est = 0, cd = 0;
    for (let i = 0; i < N; i++) { const r = combate(nivel, f); dealt += r.dealt; est += r.conEstado ? 1 : 0; cd = r.cd; }
    dealt /= N;
    if (clave === "sin") ref = dealt;
    const d1 = (x: number) => (x >= 0 ? "+" : "") + x.toFixed(1);
    console.log(`| ${f.nombre} | ${nivel} | ${cd} | ${dealt.toFixed(1)} | ${clave === "sin" ? "—" : d1(dealt - ref)} | ${((100 * est) / N).toFixed(0)} % |`);
  }
}
