// Equilibrio de las reglas de raza nuevas (docs/BALANCE.md §42; propuesta a confirmar): un combate de 4 asaltos contra un Ogro (CA 11, CON +3, Garrote +6 2d8+4) con el motor REAL.
// «Lobo» (Varg, FUE 16, CON 14, CA 14, PV por nivel) y «Hugo» (Humano, espada larga). El Ogro pega al Lobo (así se mide Lamer heridas). Antes = sin `reglas_razas`; ahora = con él.
// Variantes del Varg: «espada» (espada larga 1d8+3 + Furia de la luna en el asalto 1) y «mordisco» (Mordisco 1d6+3 + Furia). Desde el nivel real 4 hay Ataque adicional (2 golpes por acción de Atacar).
// Lamer heridas (solo ahora): acción adicional cuando el Lobo ha perdido más de la mitad de los PV (una vez). Tritón: Nerea (FUE 14 o 13 de base, +2/+1 FUE) contra el mismo Ogro, con la FUE de antes y la de ahora.
// Uso: npx tsx tests/balance/razas.ts [--n 300] [--semilla 1] [--nivel 1,5,9,13]
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { mod } from "../../src/reglas.ts";

const argv = process.argv.slice(2);
const opt = (n: string, def: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const N = Number(opt("n", "300")), SEMILLA = Number(opt("semilla", "1")), NIVELES = opt("nivel", "1,5,9,13").split(",").map(Number);
const ASALTOS = 4;
let estado = (SEMILLA * 2654435761) | 0 || 1;
const mulberry = (): number => { estado = (estado + 0x6d2b79f5) | 0; let t = Math.imul(estado ^ (estado >>> 15), 1 | estado); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return (t ^ (t >>> 14)) >>> 0; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b: Uint32Array) => { b[0] = mulberry(); return b; };

type E = (n: string, d: object) => any;
const pvDe = (nivel: number) => 12 + 7 * (nivel - 1); // d10 máximo + CON +2 al nivel 1 y 7 de media por nivel

function combateVarg(nivel: number, variante: "espada" | "mordisco", nuevas: boolean) {
  const p = nuevaPartida(); normalizarPartida(p); if (!nuevas) delete p.reglas_razas;
  const E: E = (n, d) => ejecutar(n, d, p);
  const at = { fue: 16, des: 12, con: 14, int: 10, sab: 12, car: 8 };
  E("guardar_personaje", { don_arcano: false, nombre: "Lobo", jugador: "Ana", raza: "Varg", clase: "Mercenario del Cuervo", nivel, pv_max: pvDe(nivel), ca: 14, atributos: at, inventario: ["Espada larga"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 12, atributos: at, inventario: ["Espada larga"], dote: "Terco" });
  E("aparecer_criatura", { nombre: "Ogro" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 100000;
  E("iniciativa", { participantes: ["Lobo", "Hugo", j.nombre] });
  p.combate!.orden = [{ nombre: "Lobo", total: 20 }, { nombre: "Hugo", total: 15 }, { nombre: j.nombre, total: 10 }];
  const lobo = p.personajes.Lobo, pv0 = lobo.pv_max;
  let dealtLobo = 0, lamer = 0, sangro = false;
  const adicional = nivel >= 4 ? 2 : 1; // Ataque adicional (nivel real 4)
  for (let a = 1; a <= ASALTOS && lobo.pv > 0; a++) {
    if (a === 1) { try { E("usar_recurso", { quien: "Lobo", recurso: "Furia de la luna" }); } catch { /* sin efecto */ } }
    if (nuevas && lobo.pv < pv0 / 2 && !lamer) { try { const antes = lobo.pv; E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" }); lamer = lobo.pv - antes; } catch { /* ya usado */ } }
    for (let k = 0; k < adicional; k++) {
      const antes = j.pv;
      try { E("atacar", { atacante: "Lobo", objetivo: j.nombre, ...(variante === "espada" ? { arma: "Espada larga", dano: "1d8+3" } : { arma: "Mordisco" }) }); } catch { /* sin efecto */ }
      dealtLobo += antes - j.pv;
    }
    if ((j.condiciones ?? []).some((x: string) => /^hemorragia/i.test(x))) sangro = true;
    for (let k = 0; k < adicional; k++) { try { E("atacar", { atacante: "Hugo", objetivo: j.nombre, arma: "Espada larga", dano: "1d8+3" }); } catch { /* sin efecto */ } }
    try { E("atacar", { atacante: j.nombre, objetivo: "Lobo", arma: "Garrote", dano: "2d8+4", tipo_dano: "contundente" }); } catch { /* sin efecto */ }
    if (a < ASALTOS) E("siguiente_asalto", {});
  }
  return { dealt: j.pv_max - j.pv, dealtLobo, pvFin: Math.max(0, lobo.pv), pv0, vivo: lobo.pv > 0, lamer, sangro };
}

function combateTriton(nivel: number, fue: number) {
  const p = nuevaPartida(); normalizarPartida(p);
  const E: E = (n, d) => ejecutar(n, d, p);
  const at = { fue, des: 12, con: 15, int: 10, sab: 12, car: 7 };
  E("guardar_personaje", { don_arcano: false, nombre: "Nerea", jugador: "Ana", raza: "Tritón de las Mareas", subespecie: "orca", clase: "Mercenario del Cuervo", nivel, pv_max: 100000, ca: 14, atributos: at, inventario: ["Espada larga"] });
  E("aparecer_criatura", { nombre: "Ogro" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 100000;
  E("iniciativa", { participantes: ["Nerea", j.nombre] });
  p.combate!.orden = [{ nombre: "Nerea", total: 20 }, { nombre: j.nombre, total: 10 }];
  const adicional = nivel >= 4 ? 2 : 1;
  const dano = `1d8${mod(fue) >= 0 ? "+" : ""}${mod(fue)}`;
  for (let a = 1; a <= ASALTOS; a++) {
    for (let k = 0; k < adicional; k++) { try { E("atacar", { atacante: "Nerea", objetivo: j.nombre, arma: "Espada larga", dano }); } catch { /* sin efecto */ } }
    if (a < ASALTOS) E("siguiente_asalto", {});
  }
  return j.pv_max - j.pv;
}

const d1 = (x: number) => (x >= 0 ? "+" : "") + x.toFixed(1);
console.log(`### Varg con las reglas nuevas: combate de ${ASALTOS} asaltos contra un Ogro (${N} repeticiones por celda; motor real; el Ogro pega al Varg; Hugo ayuda)\n`);
console.log("| Variante | Nivel | Daño del Varg al Ogro (antes → ahora) | Δ | Daño total del grupo al Ogro (antes → ahora) | PV finales del Varg (antes → ahora) | Varg en pie (antes → ahora) | Ogro sangrando | Lamer heridas (PV medios) |\n|---|---|---|---|---|---|---|---|---|");
for (const nivel of NIVELES) {
  for (const variante of ["espada", "mordisco"] as const) {
    const acc = { antes: { v: 0, t: 0, pv: 0, vivo: 0 }, ahora: { v: 0, t: 0, pv: 0, vivo: 0, sang: 0, lamer: 0 } };
    for (let i = 0; i < N; i++) {
      const estadoIni = estado;
      const a = combateVarg(nivel, variante, false); estado = estadoIni; // mismos dados para los dos
      const b = combateVarg(nivel, variante, true);
      acc.antes.v += a.dealtLobo; acc.antes.t += a.dealt; acc.antes.pv += a.pvFin; acc.antes.vivo += a.vivo ? 1 : 0;
      acc.ahora.v += b.dealtLobo; acc.ahora.t += b.dealt; acc.ahora.pv += b.pvFin; acc.ahora.vivo += b.vivo ? 1 : 0; acc.ahora.sang += b.sangro ? 1 : 0; acc.ahora.lamer += b.lamer;
    }
    const m = (x: number) => x / N;
    console.log(`| ${variante === "espada" ? "Espada + Furia" : "Mordisco + Furia"} | ${nivel} | ${m(acc.antes.v).toFixed(1)} → ${m(acc.ahora.v).toFixed(1)} | ${d1(m(acc.ahora.v) - m(acc.antes.v))} | ${m(acc.antes.t).toFixed(1)} → ${m(acc.ahora.t).toFixed(1)} | ${m(acc.antes.pv).toFixed(1)} → ${m(acc.ahora.pv).toFixed(1)} | ${Math.round((100 * acc.antes.vivo) / N)} % → ${Math.round((100 * acc.ahora.vivo) / N)} % | ${Math.round((100 * acc.ahora.sang) / N)} % | ${m(acc.ahora.lamer).toFixed(1)} |`);
  }
}

console.log(`\n### Tritón con +2 CON, +1 FUE, −1 CAR frente a +2 CON, +2 FUE, −1 CAR: ${ASALTOS} asaltos contra un Ogro (${N} repeticiones; espada larga; FUE final de la base 14 → 16/15 y de la base 13 → 15/14)\n`);
console.log("| Nivel | FUE antes → ahora | Daño al Ogro antes | Daño ahora | Δ |\n|---|---|---|---|---|");
for (const nivel of NIVELES) {
  for (const [antes, ahora] of [[16, 15], [15, 14]]) {
    let a = 0, b = 0;
    for (let i = 0; i < N; i++) { const s = estado; a += combateTriton(nivel, antes); estado = s; b += combateTriton(nivel, ahora); }
    console.log(`| ${nivel} | ${antes} → ${ahora} (${mod(antes) >= 0 ? "+" : ""}${mod(antes)} → ${mod(ahora) >= 0 ? "+" : ""}${mod(ahora)}) | ${(a / N).toFixed(1)} | ${(b / N).toFixed(1)} | ${d1(b / N - a / N)} |`);
  }
}
