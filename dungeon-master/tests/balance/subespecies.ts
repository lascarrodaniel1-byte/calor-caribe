// Equilibrio de las subespecies del Tritón (docs/BALANCE.md §23): un combate de 4 asaltos contra un Ogro (CA 11, CON +3, Garrote +6 2d8+4) con el motor REAL.
// Nerea (Tritón, FUE 16, CON 14, espada larga) y Hugo (Humano, espada larga); el Ogro ataca a Hugo. Cada subespecie usa su rasgo como mejor le conviene (el mejor caso).
// Mide, por combate: daño total de los DOS aliados al Ogro, daño que recibe el grupo y qué % de combates deja al Ogro con un estado. Sin subespecie = referencia.
// Uso: npx tsx tests/balance/subespecies.ts [--n 300] [--semilla 1] [--nivel 1,5,9]
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { competencia } from "../../src/reglas.ts";
import { SUBESPECIES } from "../../src/subespecies.ts";

const argv = process.argv.slice(2);
const opt = (n: string, def: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const N = Number(opt("n", "300")), SEMILLA = Number(opt("semilla", "1")), NIVELES = opt("nivel", "1,5,9").split(",").map(Number);
const ASALTOS = 4;
let estado = (SEMILLA * 2654435761) | 0 || 1;
const mulberry = (): number => { estado = (estado + 0x6d2b79f5) | 0; let t = Math.imul(estado ^ (estado >>> 15), 1 | estado); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b: Uint32Array) => { b[0] = mulberry(); return b; };

type Estrategia = (E: (n: string, d: object) => any, o: { ogro: string; asalto: number }) => void;
const ESPADA = { arma: "Espada larga", dano: "1d8+3" };
const atacaNerea = (E: any, ogro: string, extra: object = {}) => { try { E("atacar", { atacante: "Nerea", objetivo: ogro, ...ESPADA, ...extra }); } catch { /* sin efecto */ } };
const ESTRATEGIAS: Record<string, Estrategia> = {
  ninguna: (E, { ogro }) => atacaNerea(E, ogro),
  tiburon: (E, { ogro }) => atacaNerea(E, ogro), // la espada rinde más que el Mordisco (1d6): el Mordisco solo vale sin arma
  raya: (E, { ogro, asalto }) => (asalto === 1 ? E("atacar", { atacante: "Nerea", objetivo: ogro, arma: "Aguijón de cola" }) : atacaNerea(E, ogro)),
  pez_espada: (E, { ogro }) => atacaNerea(E, ogro, { rasgo: "embestida" }), // mejor caso: carrera de 6 m CADA asalto
  pez_espada_1: (E, { ogro, asalto }) => atacaNerea(E, ogro, asalto === 1 ? { rasgo: "embestida" } : {}), // lo típico: carga solo en el primer asalto
  anguila: (E, { ogro, asalto }) => atacaNerea(E, ogro, asalto === 1 ? { rasgo: "descarga" } : {}),
  orca: (E, { ogro }) => { try { E("accion_combate", { quien: "Nerea", accion: "ayudar", objetivo: "Hugo", contra: ogro }); } catch { /* ya ayudó */ } atacaNerea(E, ogro, { rasgo: "manada" }); },
  pez_linterna: (E, { ogro, asalto }) => { if (asalto === 1) try { E("usar_recurso", { quien: "Nerea", recurso: "Destello", objetivo: ogro }); } catch { /* sin efecto */ } atacaNerea(E, ogro); },
};
const SUB_DE: Record<string, string | undefined> = { ninguna: undefined, tiburon: "tiburon", raya: "raya", pez_espada: "pez_espada", pez_espada_1: "pez_espada", anguila: "anguila", orca: "orca", pez_linterna: "pez_linterna" };

function combate(nivel: number, clave: string) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  const at = { fue: 16, des: 12, con: 14, int: 10, sab: 12, car: 9 };
  E("guardar_personaje", { don_arcano: false, nombre: "Nerea", jugador: "Ana", raza: "Tritón de las Mareas", ...(SUB_DE[clave] ? { subespecie: SUB_DE[clave] } : {}), clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Espada larga"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Espada larga"], dote: "Terco" });
  E("aparecer_criatura", { nombre: "Ogro" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 100000;
  E("iniciativa", { participantes: ["Nerea", "Hugo", j.nombre] });
  p.combate!.orden = [{ nombre: "Nerea", total: 20 }, { nombre: "Hugo", total: 15 }, { nombre: j.nombre, total: 10 }]; // los aliados van antes del Ogro
  let conEstado = false;
  const pvAntes = () => p.personajes.Hugo.pv + p.personajes.Nerea.pv;
  const inicio = pvAntes();
  for (let a = 1; a <= ASALTOS; a++) {
    ESTRATEGIAS[clave](E, { ogro: j.nombre, asalto: a });
    try { E("atacar", { atacante: "Hugo", objetivo: j.nombre, ...ESPADA }); } catch { /* sin efecto */ }
    if ((j.condiciones ?? []).some((x: string) => /^(paralizado|ralentizado|cegado|envenenado)/.test(x))) conEstado = true;
    try { E("atacar", { atacante: j.nombre, objetivo: "Hugo", arma: "Garrote", dano: "2d8+4", tipo_dano: "contundente" }); } catch { /* paralizado o ciego: no ataca */ }
    if (a < ASALTOS) E("siguiente_asalto", {});
  }
  return { dealt: j.pv_max - j.pv, taken: inicio - pvAntes(), conEstado, cd: 8 + competencia(p.personajes.Nerea) + 2 };
}

console.log(`### Subespecies del Tritón: combate de ${ASALTOS} asaltos contra un Ogro (${N} repeticiones por celda; motor real; mejor uso del rasgo)\n`);
console.log("| Subespecie | Nivel | CD | Daño al Ogro (Nerea + Hugo) | Δ vs sin subespecie | Daño que recibe el grupo | Δ | Ogro con estado | Usos |\n|---|---|---|---|---|---|---|---|---|");
const USOS: Record<string, string> = { ninguna: "—", tiburon: "ilimitado (Mordisco)", raya: "1 / descanso corto", pez_espada: "cada asalto (si corre 6 m)", pez_espada_1: "1.º asalto (carga)", anguila: "1 / descanso corto", orca: "cada asalto", pez_linterna: "1 / descanso corto" };
for (const nivel of NIVELES) {
  const ref = { dealt: 0, taken: 0 };
  for (const clave of Object.keys(ESTRATEGIAS)) {
    let dealt = 0, taken = 0, est = 0, cd = 0;
    for (let i = 0; i < N; i++) { const r = combate(nivel, clave); dealt += r.dealt; taken += r.taken; est += r.conEstado ? 1 : 0; cd = r.cd; }
    dealt /= N; taken /= N;
    if (clave === "ninguna") { ref.dealt = dealt; ref.taken = taken; }
    const nombre = clave === "ninguna" ? "Sin subespecie (referencia)" : clave === "pez_espada" ? "Pez espada (carga cada asalto)" : clave === "pez_espada_1" ? "Pez espada (solo 1.º asalto)" : SUBESPECIES.find((s) => s.id === clave)!.nombre;
    const d1 = (x: number) => (x >= 0 ? "+" : "") + x.toFixed(1);
    console.log(`| ${nombre} | ${nivel} | ${cd} | ${dealt.toFixed(1)} | ${clave === "ninguna" ? "—" : d1(dealt - ref.dealt)} | ${taken.toFixed(1)} | ${clave === "ninguna" ? "—" : d1(taken - ref.taken)} | ${((100 * est) / N).toFixed(0)} % | ${USOS[clave]} |`);
  }
}
