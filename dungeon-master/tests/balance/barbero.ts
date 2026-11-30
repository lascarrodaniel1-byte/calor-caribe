// Equilibrio de los rasgos nuevos del Barbero-Cirujano (docs/BALANCE.md §25.4): un combate de 4 asaltos contra un Ogro (CA 11, CON +3, Garrote +6 2d8+4; para el ungüento ataca con fuego 2d8+4)
// con el motor REAL. «Vesa» (Barbero, nivel 4, SAB 16) y Hugo (Humano, espada larga). Filas: referencia (sin rasgos), Frío de quirófano (asalto 1, ralentiza al Ogro), Ungüento contra fuego
// para Hugo (Ogro con ataque de fuego) y Cuidados de estado (asalto 2, limpia el «quemado» de Hugo). Mide daño del grupo al Ogro, daño que recibe el grupo y % de combates con Hugo quemado.
// Uso: npx tsx tests/balance/barbero.ts [--n 300] [--semilla 1] [--nivel 4,9]
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";

const argv = process.argv.slice(2);
const opt = (n: string, def: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const N = Number(opt("n", "300")), SEMILLA = Number(opt("semilla", "1")), NIVELES = opt("nivel", "4,9").split(",").map(Number);
const ASALTOS = 4;
let estado = (SEMILLA * 2654435761) | 0 || 1;
const mulberry = (): number => { estado = (estado + 0x6d2b79f5) | 0; let t = Math.imul(estado ^ (estado >>> 15), 1 | estado); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b: Uint32Array) => { b[0] = mulberry(); return b; };
type E = (n: string, d: object) => any;
const ign = (f: () => void) => { try { f(); } catch { /* sin efecto */ } };
const FILAS: Record<string, { nombre: string; fuego?: boolean; unguento?: boolean; frio?: boolean; cuidados?: boolean }> = {
  ref: { nombre: "Barbero sin rasgos nuevos (referencia; Ogro con garrote)" },
  frio: { nombre: "Frío de quirófano en el asalto 1 (ralentiza al Ogro, 2 asaltos)", frio: true },
  fuego: { nombre: "Ogro con ataque de fuego 2d8+4 (referencia del ungüento)", fuego: true },
  unguento: { nombre: "…con ungüento contra fuego para Hugo", fuego: true, unguento: true },
  cuidados: { nombre: "…con Cuidados de estado en el asalto 2 (limpia el «quemado» de Hugo)", fuego: true, cuidados: true },
};
function combate(nivel: number, f: (typeof FILAS)[string]) {
  const p = nuevaPartida(); normalizarPartida(p); const E: E = (n, d) => ejecutar(n, d, p);
  const at = { fue: 10, des: 14, con: 12, int: 10, sab: 16, car: 10 };
  E("guardar_personaje", { don_arcano: false, nombre: "Vesa", jugador: "Ana", raza: "Humano del Faro", clase: "Barbero-Cirujano", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Herramientas de cirujano", "Espada larga"], dote: "Terco" });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: { ...at, fue: 16, sab: 10 }, inventario: ["Espada larga"], dote: "Terco" });
  E("aparecer_criatura", { nombre: "Ogro" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 100000;
  if (f.unguento) ign(() => E("usar_recurso", { quien: "Vesa", recurso: "Ungüento", objetivo: "Hugo", opcion: "fuego" }));
  E("iniciativa", { participantes: ["Vesa", "Hugo", j.nombre] });
  p.combate!.orden = [{ nombre: "Vesa", total: 20 }, { nombre: "Hugo", total: 15 }, { nombre: j.nombre, total: 10 }];
  const inicio = p.personajes.Hugo.pv + p.personajes.Vesa.pv;
  let quemado = false;
  for (let a = 1; a <= ASALTOS; a++) {
    if (f.frio && a === 1) ign(() => E("usar_recurso", { quien: "Vesa", recurso: "Frío de quirófano", objetivo: j.nombre }));
    if (f.cuidados && a === 2) ign(() => E("usar_recurso", { quien: "Vesa", recurso: "Cuidados de estado", objetivo: "Hugo", opcion: "quemado" }));
    ign(() => E("atacar", { atacante: "Vesa", objetivo: j.nombre, arma: "Espada larga", dano: "1d8+1" }));
    ign(() => E("atacar", { atacante: "Hugo", objetivo: j.nombre, arma: "Espada larga", dano: "1d8+3" }));
    ign(() => E("atacar", { atacante: j.nombre, objetivo: "Hugo", ...(f.fuego ? { arma: "Garrote ardiente", dano: "2d8+4", tipo_dano: "fuego" } : { arma: "Garrote", dano: "2d8+4", tipo_dano: "contundente" }) }));
    if (p.personajes.Hugo.condiciones.some((x: string) => /quemad/.test(x))) quemado = true;
    if (a < ASALTOS) E("siguiente_asalto", {});
  }
  return { dealt: j.pv_max - j.pv, taken: inicio - (p.personajes.Hugo.pv + p.personajes.Vesa.pv), quemado };
}

console.log(`### Barbero-Cirujano: combate de ${ASALTOS} asaltos contra un Ogro (${N} repeticiones por celda; motor real)\n`);
console.log("| Fila | Nivel | Daño al Ogro | Daño que recibe el grupo | Hugo quemado alguna vez |\n|---|---|---|---|---|");
for (const nivel of NIVELES) for (const f of Object.values(FILAS)) {
  let d = 0, tk = 0, q = 0;
  for (let i = 0; i < N; i++) { const r = combate(nivel, f); d += r.dealt; tk += r.taken; q += r.quemado ? 1 : 0; }
  console.log(`| ${f.nombre} | ${nivel} | ${(d / N).toFixed(1)} | ${(tk / N).toFixed(1)} | ${f.fuego ? Math.round((100 * q) / N) + " %" : "—"} |`);
}
