// Equilibrio del Draconiano de Hollín (docs/BALANCE.md §24): un combate de 4 asaltos contra un Ogro (CA 11, CON +3, Garrote +6 2d8+4) con el motor REAL.
// «Drako» (FUE 16, DES 12, CON 14: los MISMOS atributos en todas las filas para aislar los rasgos; el bono racial de atributos se discute aparte) y Hugo (Humano, espada larga);
// el Ogro ataca a Hugo. Mide, por combate: daño total de los DOS aliados al Ogro, daño que recibe el grupo y qué % de combates deja al Ogro «corroído».
// Referencias: Humano del Faro (sin rasgos de combate), Nacido Pálido (mismo +3 en atributos: Mordisco vampírico una vez) y el propio Draconiano usando solo la espada.
// Uso: npx tsx tests/balance/draconiano.ts [--n 300] [--semilla 1] [--nivel 1,5,9]
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { competencia } from "../../src/reglas.ts";

const argv = process.argv.slice(2);
const opt = (n: string, def: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const N = Number(opt("n", "300")), SEMILLA = Number(opt("semilla", "1")), NIVELES = opt("nivel", "1,5,9").split(",").map(Number);
const ASALTOS = 4;
let estado = (SEMILLA * 2654435761) | 0 || 1;
const mulberry = (): number => { estado = (estado + 0x6d2b79f5) | 0; let t = Math.imul(estado ^ (estado >>> 15), 1 | estado); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b: Uint32Array) => { b[0] = mulberry(); return b; };

type E = (n: string, d: object) => any;
const ESPADA = { arma: "Espada larga", dano: "1d8+3" };
const ataca = (E: E, quien: string, ogro: string, extra: object = {}) => { try { E("atacar", { atacante: quien, objetivo: ogro, ...ESPADA, ...extra }); } catch { /* sin efecto */ } };
interface Fila { raza: string; nombre: string; turno: (E: E, ogro: string, asalto: number) => void; usos: string }
const FILAS: Record<string, Fila> = {
  humano: { raza: "Humano del Faro", nombre: "Humano del Faro (referencia)", usos: "—", turno: (E, o) => ataca(E, "Drako", o) },
  palido: { raza: "Nacido Pálido", nombre: "Nacido Pálido (mismo +3 en atributos)", usos: "Mordisco vampírico 1 / descanso corto", turno: (E, o, a) => (a === 1 ? (() => { try { E("atacar", { atacante: "Drako", objetivo: o, arma: "Mordisco vampírico" }); } catch { /* sin efecto */ } })() : ataca(E, "Drako", o)) },
  solo_espada: { raza: "Draconiano de Hollín", nombre: "Draconiano, solo espada (sin rasgos)", usos: "—", turno: (E, o) => ataca(E, "Drako", o) },
  cola: { raza: "Draconiano de Hollín", nombre: "Draconiano + Golpe de cola cada asalto (ELEGIDA: 1d4 sin FUE)", usos: "acción adicional, cada asalto", turno: (E, o) => { ataca(E, "Drako", o); ataca(E, "Drako", o, { arma: "Golpe de cola", dano: undefined }); } },
  cola_con_fue: { raza: "Draconiano de Hollín", nombre: "Draconiano + Golpe de cola CON FUE (variante descartada: 1d4 + FUE)", usos: "acción adicional, cada asalto", turno: (E, o) => { ataca(E, "Drako", o); ataca(E, "Drako", o, { arma: "Golpe de cola", dano: "1d4+3" }); } },
  aliento: { raza: "Draconiano de Hollín", nombre: "Draconiano + Aliento de ácido (1.er asalto, 1 objetivo)", usos: "1 / descanso corto", turno: (E, o, a) => { if (a === 1) { try { E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: [o] }); } catch { /* sin efecto */ } } else ataca(E, "Drako", o); } },
  todo: { raza: "Draconiano de Hollín", nombre: "Draconiano, todo (aliento, espada y cola)", usos: "aliento 1 / descanso corto + cola cada asalto", turno: (E, o, a) => { if (a === 1) { try { E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: [o] }); } catch { /* sin efecto */ } } else ataca(E, "Drako", o); ataca(E, "Drako", o, { arma: "Golpe de cola", dano: undefined }); } },
};

function combate(nivel: number, f: Fila) {
  const p = nuevaPartida(); normalizarPartida(p); const E: E = (n, d) => ejecutar(n, d, p);
  const at = { fue: 16, des: 12, con: 14, int: 10, sab: 12, car: 9 };
  E("guardar_personaje", { don_arcano: false, nombre: "Drako", jugador: "Ana", raza: f.raza, clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Espada larga"], ...(f.raza === "Humano del Faro" ? { dote: "Terco" } : {}) });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Espada larga"], dote: "Terco" });
  E("aparecer_criatura", { nombre: "Ogro" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 100000;
  E("iniciativa", { participantes: ["Drako", "Hugo", j.nombre] });
  p.combate!.orden = [{ nombre: "Drako", total: 20 }, { nombre: "Hugo", total: 15 }, { nombre: j.nombre, total: 10 }];
  let conEstado = false;
  const pvAntes = () => p.personajes.Hugo.pv + p.personajes.Drako.pv;
  const inicio = pvAntes();
  for (let a = 1; a <= ASALTOS; a++) {
    f.turno(E, j.nombre, a);
    ataca(E, "Hugo", j.nombre);
    if ((j.condiciones ?? []).some((x: string) => /^corro/.test(x))) conEstado = true;
    try { E("atacar", { atacante: j.nombre, objetivo: "Hugo", arma: "Garrote", dano: "2d8+4", tipo_dano: "contundente" }); } catch { /* sin efecto */ }
    if (a < ASALTOS) E("siguiente_asalto", {});
  }
  return { dealt: j.pv_max - j.pv, taken: inicio - pvAntes(), conEstado, cd: 8 + competencia(p.personajes.Drako) + 2 };
}

console.log(`### Draconiano de Hollín: combate de ${ASALTOS} asaltos contra un Ogro (${N} repeticiones por celda; motor real; mismos atributos en todas las filas)\n`);
console.log("| Fila | Nivel | CD | Daño al Ogro (Drako + Hugo) | Δ vs Humano | Daño que recibe el grupo | Ogro corroído | Usos |\n|---|---|---|---|---|---|---|---|");
for (const nivel of NIVELES) {
  const ref = { dealt: 0, taken: 0 };
  for (const [clave, f] of Object.entries(FILAS)) {
    let dealt = 0, taken = 0, est = 0, cd = 0;
    for (let i = 0; i < N; i++) { const r = combate(nivel, f); dealt += r.dealt; taken += r.taken; est += r.conEstado ? 1 : 0; cd = r.cd; }
    dealt /= N; taken /= N;
    if (clave === "humano") { ref.dealt = dealt; ref.taken = taken; }
    const d1 = (x: number) => (x >= 0 ? "+" : "") + x.toFixed(1);
    console.log(`| ${f.nombre} | ${nivel} | ${cd} | ${dealt.toFixed(1)} | ${clave === "humano" ? "—" : d1(dealt - ref.dealt)} | ${taken.toFixed(1)} | ${((100 * est) / N).toFixed(0)} % | ${f.usos} |`);
  }
}
