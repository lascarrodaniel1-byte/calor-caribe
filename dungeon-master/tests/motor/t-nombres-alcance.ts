// Tres errores de la mesa (README 148): nombres parecidos en el plano («Lobo 2» borraba a «Lobo»), ataques de oportunidad con
// el alcance fijo y la retirada que duraba hasta que el combatiente volvía a actuar. Datos sintéticos.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { actualizarPlano, distanciaPlano } from "../../src/espacio.ts";
import { instantanea, provocados } from "../../src/acciones.ts";
import { nvl } from "../../src/niveles.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const lanza = (f: () => unknown): string => { try { const r = f() as any; const s = typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r) ?? ""; return r?.error ? "ERROR: " + s : s; } catch (e) { return "ERROR: " + (e as Error).message; } };
const ATRS = { fue: 14, des: 14, con: 14, int: 10, sab: 14, car: 14 };

function mk() {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  const pj = (nombre: string, jugador: string, clase: string, nivel: number, inventario: string[]) => E("guardar_personaje", { don_arcano: false, nombre, jugador, raza: "Humano del Faro", clase, nivel, pv_max: 60, ca: 14, atributos: ATRS, inventario });
  return { p, E, pj };
}
const claves = (p: Partida) => Object.keys(p.plano!.puntos).sort().join(" | ");
const pon = (p: Partida, nombre: string, direccion: any = "N", metros = 5, ref = "Pozo") => lanza(() => actualizarPlano(p, { poner: [{ nombre, ref, direccion, metros }] }));
const base = () => { const m = mk(); actualizarPlano(m.p, { poner: [{ nombre: "Pozo" }] }); return m; };

// ---- 1. Nombres en el plano
{ const { p } = base();
  pon(p, "Lobo"); pon(p, "Lobo 2", "S");
  t(claves(p) === "Lobo | Lobo 2 | Pozo", "poner «Lobo 2» no borra a «Lobo»", claves(p));
  pon(p, "Lobo 12", "E"); pon(p, "Lobo 1", "O"); pon(p, "Lobo alfa", "NE");
  t(claves(p) === "Lobo | Lobo 1 | Lobo 12 | Lobo 2 | Lobo alfa | Pozo", "Lobo, 1, 2, 12 y alfa conviven", claves(p));
  lanza(() => actualizarPlano(p, { mover: [{ nombre: "Lobo 2", direccion: "S", metros: 1 }] }));
  t(p.plano!.puntos["Lobo 2"].y === 6 && p.plano!.puntos.Lobo.y === -5, "mover «Lobo 2» solo mueve a ese");
  lanza(() => actualizarPlano(p, { quitar: ["Lobo 1"] }));
  t(claves(p) === "Lobo | Lobo 12 | Lobo 2 | Lobo alfa | Pozo", "quitar «Lobo 1» no se lleva al 12", claves(p));
}
{ const { p } = base(); pon(p, "Lobo");
  const r = lanza(() => actualizarPlano(p, { mover: [{ nombre: "Lobo 2", direccion: "S", metros: 1 }] }));
  t(/ERROR/.test(r) && /Presentes: Pozo, Lobo/.test(r) && p.plano!.puntos.Lobo.y === -5, "mover «Lobo 2» ausente es un error, no mueve a «Lobo»", r.slice(0, 90));
  lanza(() => actualizarPlano(p, { quitar: ["Lobo 2"] }));
  t(claves(p) === "Lobo | Pozo" && distanciaPlano(p, "Pozo", "Lobo 2") === null, "quitar y distancia tampoco lo confunden");
}
{ const { p } = base(); pon(p, "Lobo 2"); pon(p, "Lobo 3", "S");
  for (const [que, f] of [
    ["mover", () => actualizarPlano(p, { mover: [{ nombre: "Lobo", direccion: "S", metros: 1 }] })],
    ["ref", () => actualizarPlano(p, { poner: [{ nombre: "Caja", ref: "Lobo", direccion: "N", metros: 1 }] })],
    ["hacia", () => actualizarPlano(p, { mover: [{ nombre: "Pozo", hacia: "Lobo", metros: 1 }] })],
    ["de", () => actualizarPlano(p, { mover: [{ nombre: "Pozo", de: "Lobo", metros: 1 }] })],
    ["quitar", () => actualizarPlano(p, { quitar: ["Lobo"] })],
  ] as const) { const r = lanza(f); t(/ERROR/.test(r) && /varios/.test(r) && /Lobo 2/.test(r) && /Lobo 3/.test(r), `ambiguo en ${que}: error con los presentes`, r.slice(0, 110)); }
  t(claves(p) === "Lobo 2 | Lobo 3 | Pozo", "y nada cambia", claves(p));
}
{ const { p, pj } = base();
  pj("Ser Konrad Von Capom", "Ana", "Mercenario del Cuervo", 3, ["Maza"]);
  pon(p, "Ser Konrad Von Capom");
  pon(p, "Konrad", "S");
  t(claves(p) === "Pozo | Ser Konrad Von Capom" && p.plano!.puntos["Ser Konrad Von Capom"].y === 5, "recolocar con el nombre corto no duplica", claves(p));
  pon(p, "Ana", "E");
  t(claves(p) === "Pozo | Ser Konrad Von Capom" && p.plano!.puntos["Ser Konrad Von Capom"].x === 5, "ni con el nombre del jugador", claves(p));
  lanza(() => actualizarPlano(p, { mover: [{ nombre: "konrad", direccion: "E", metros: 1 }] }));
  t(p.plano!.puntos["Ser Konrad Von Capom"].x === 6 && distanciaPlano(p, "Ana", "Pozo")?.metros === 6, "mover y distancia entienden el nombre corto y el del jugador");
}
{ const { p } = base();
  pon(p, "Carro volcado");
  lanza(() => actualizarPlano(p, { mover: [{ nombre: "carro", direccion: "N", metros: 1 }] }));
  t(p.plano!.puntos["Carro volcado"].y === -6, "tolerancia: «carro» sigue siendo el carro volcado");
}
{ const { p, E } = base();
  E("aparecer_criatura", { nombre: "Lobo de Ceniza" }); E("aparecer_criatura", { nombre: "Lobo de Ceniza 2", plantilla: "Lobo de Ceniza", repetir: true });
  const [a, b] = Object.values(p.jefes).map((j) => j.nombre);
  pon(p, b);
  const r = lanza(() => actualizarPlano(p, { mover: [{ nombre: a, direccion: "S", metros: 1 }] }));
  t(/ERROR/.test(r) && p.plano!.puntos[b].y === -5, `mover «${a}» (conocido, sin colocar) no mueve a «${b}»`, r.slice(0, 80));
}

// ---- 2. Ataque de oportunidad con el alcance real
function duelo(clase: string, inventario: string[], o: { nivel?: number; sub?: string; empunar?: string; criatura?: string } = {}) {
  const m = mk(); m.pj("Vel", "Ana", clase, o.nivel ?? 3, inventario);
  if (o.sub) m.E("modificar_personaje", { nombre: "Vel", subclase: o.sub });
  m.p.personajes.Vel.manos = o.empunar ? { principal: o.empunar } : {};
  m.E("aparecer_criatura", { nombre: o.criatura ?? "Lobo de Ceniza" });
  const j = Object.values(m.p.jefes)[0]; j.pv = j.pv_max = 500;
  m.E("iniciativa", { participantes: ["Vel", j.nombre] });
  return { ...m, j };
}
/** ¿Avisa al alejarse `quien` (b) de `desde` a `hasta` metros del otro (a)? */
function sale(m: ReturnType<typeof duelo>, a: string, b: string, desde: number, hasta: number) {
  m.p.plano = { escena: "x", puntos: { [a]: { x: 0, y: 0, tipo: "pj" }, [b]: { x: desde, y: 0, tipo: "pnj" } } };
  const antes = instantanea(m.p); m.p.plano.puntos[b].x = hasta;
  return provocados(m.p, antes).length > 0;
}
function alcance(nombre: string, m: ReturnType<typeof duelo>, r: number) {
  const L = m.j.nombre;
  t(sale(m, "Vel", L, r - 0.5, r + 1) && sale(m, "Vel", L, r, r + 0.1), `${nombre}: sale desde ${r} m y provoca`);
  t(!sale(m, "Vel", L, 1, r - 0.1), `${nombre}: moverse sin salir de ${r} m no provoca`);
  t(!sale(m, "Vel", L, r + 0.3, r + 3), `${nombre}: si ya estaba más allá de ${r} m no provoca`);
}
alcance("arma normal", duelo("Mercenario del Cuervo", ["Maza"], { empunar: "Maza" }), 2);
alcance("alabarda", duelo("Mercenario del Cuervo", ["Alabarda"], { empunar: "Alabarda" }), 3.5);
alcance("chuzo", duelo("Mercenario del Cuervo", ["Chuzo de abordaje"], { empunar: "Chuzo de abordaje" }), 3.5);
alcance("guadaña del Segador", duelo("Segador", ["Guadaña de Neter"], { empunar: "Guadaña de Neter" }), 3.5);
alcance("Yo astral", duelo("Flagelante", [], { sub: "Yo astral" }), 4.5);
alcance("Yo astral rango 3", duelo("Flagelante", [], { sub: "Yo astral", nivel: nvl(9) }), 6.5);
alcance("solo arco (como antes)", duelo("Mercenario del Cuervo", ["Arco largo"], { empunar: "Arco largo" }), 2);
alcance("lanza corriente (como antes)", duelo("Mercenario del Cuervo", ["Lanza"], { empunar: "Lanza" }), 2);
{ const m = duelo("Mercenario del Cuervo", ["Maza"], { criatura: "Kuru, el Cazador de Leyendas" });
  t(sale(m, m.j.nombre, "Vel", 3.5, 5) && !sale(m, m.j.nombre, "Vel", 1, 3), "criatura con «alcance 3 m» en su ficha (Kuru)"); }
{ const m = duelo("Mercenario del Cuervo", ["Maza"]);
  t(sale(m, m.j.nombre, "Vel", 2, 2.1) && !sale(m, m.j.nombre, "Vel", 2.3, 5), "criatura normal: 2 m, como antes"); }

// ---- 3. Retirada y correr: no pasan al asalto siguiente
{ const m = duelo("Mercenario del Cuervo", ["Maza"], { empunar: "Maza" }); const L = m.j.nombre;
  m.E("accion_combate", { quien: "Vel", accion: "retirarse" });
  t(!sale(m, L, "Vel", 1.5, 5), "retirada: en su turno no provoca");
  m.E("siguiente_asalto", {});
  t(sale(m, L, "Vel", 1.5, 5), "al asalto siguiente, moviendo antes de atacar, vuelve a provocar");
  const r = lanza(() => m.E("reaccion", { quien: L, tipo: "ataque_oportunidad", objetivo: "Vel" }));
  t(!/ERROR/.test(r), "y la reacción se acepta", r.slice(0, 80));
  m.E("accion_combate", { quien: "Vel", accion: "correr" }); m.E("accion_combate", { quien: L, accion: "esquivar" });
  m.E("siguiente_asalto", {});
  const tv = m.p.combate!.turnos!.Vel, tl = Object.entries(m.p.combate!.turnos!).find(([k]) => k === L)![1];
  t(!tv.corrio && tl.esquiva === true, "correr caduca con el asalto; esquivar sigue hasta su próximo turno");
  m.E("accion_combate", { quien: "Vel", accion: "preparar", disparador: "se mueva", detalle: "golpear" });
  m.E("siguiente_asalto", {});
  t(!!m.p.combate!.turnos!.Vel.preparada, "la acción preparada no se toca");
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
