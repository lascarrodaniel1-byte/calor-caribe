// Tormentas de arena del Califato (reglas_arena): visión, disparos, arena en los ojos, refugio, sed, rumbo, encuentro y partidas empezadas.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { consultaDeEstado, estadoParaDM } from "../../src/navegador.ts";
import { condicionesDe } from "../../src/clima.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
import { sortearEncuentro } from "../../src/encuentros.ts";
import { CEGADO_ARENA } from "../../src/arena_base.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
type D = Record<string, unknown>;
const original = crypto.getRandomValues.bind(crypto);
const dado = (v: number | null) => { crypto.getRandomValues = (v === null ? original : ((b: Uint32Array) => { b.fill(v - 1); return b; })) as typeof crypto.getRandomValues; };
function mk(o: { vieja?: boolean; region?: string; tipo?: string; dia?: number } = {}) {
  dado(null);
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_demonios; delete p.demonios; delete p.reglas_fuerza;
  if (o.vieja) delete p.reglas_arena;
  const E = (n: string, d: D) => { const r = ejecutar(n, d as never, p); return { e: !!r.error, t: String(r.contenido), a: r.aviso ?? "" }; };
  for (const [nombre, clase] of [["Ana", "Mercenario del Cuervo"], ["Bruno", "Cazador de Brujas"]]) { const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: `j${nombre}`, raza: "Humano del Faro", clase, nivel: 5, pv_max: 80, ca: 15, atributos: { fue: 14, des: 14, con: 12, int: 10, sab: 14, car: 10 }, inventario: ["Espada larga", "Arco largo", "Flechas (x40)"], trasfondo: "x" }); if (r.e) throw new Error(r.t); }
  E("ubicacion", { lugar: "Las Dunas", region: o.region ?? "Califato zhalsemenida", tipo: o.tipo ?? "ruina" });
  p.reloj = { segundos: 9 * 3600 }; p.calendario = { inicio: 100, anomalias: [] };
  // un día sin tormenta (o con ella)
  const busca = (f: (c: string) => boolean) => { for (let d = 1; d < 300; d++) if (f(condicionesDe(p, undefined, d)!.clima)) { p.reloj!.segundos = (d - 1) * 86400 + 9 * 3600; return d; } throw new Error("sin día"); };
  busca((c) => c === "despejado");
  const A = (opcion?: string, objetivo?: string, quien = "Ana") => E("usar_recurso", { quien, recurso: "Tormenta de arena", opcion, objetivo });
  const pelea = (metros: number, nombre = "Hambriento", plantilla?: string) => { E("aparecer_criatura", { nombre, plantilla, repetir: true }); const r = E("iniciativa", { participantes: ["Ana", "Bruno", nombre], pnj: [{ nombre: "Salteador", bono_ataque: 3, ca: 10, pv: 200 }] }); if (r.e) throw new Error(r.t); E("plano", { escena: "dunas", poner: [{ nombre: "Ana" }] }); E("plano", { poner: [{ nombre, ref: "Ana", direccion: "N", metros }, { nombre: "Salteador", ref: "Ana", direccion: "S", metros: 3 }, { nombre: "Bruno", ref: "Ana", direccion: "E", metros: 1.5 }] }); return r; };
  const tiro = (objetivo: string, atacante = "Ana") => E("atacar", { atacante, objetivo, arma: "Arco largo", dano: "1d8+2", a_distancia: true });
  return { p, E, A, busca, pelea, tiro, pj: (n: string) => p.personajes[n]! };
}
{ // interruptor
  t(sistemaWeb().length === 59454, "el prompt fijo no cambia", sistemaWeb().length);
  const v = mk({ vieja: true }); v.busca((c) => c === "tormenta_arena"); const c = condicionesDe(v.p)!; v.pelea(20); const r = v.tiro("Hambriento"); t(!r.e && !/tormenta de arena/.test(r.t), "una partida empezada dispara igual", r.t);
  for (let i = 0; i < 4; i++) v.E("siguiente_asalto", {}); t(!v.pj("Ana").condiciones.length && !v.p.arena && !/TORMENTA DE ARENA/.test(estadoParaDM(v.p)) && !/Tormenta de arena"/.test(consultaDeEstado(v.p, "clima") ?? ""), "ni la ciega ni lo ve el DM");
  const n = mk(); n.p.reloj = { ...v.p.reloj! }; t(condicionesDe(n.p)!.factorSed > c.factorSed, "la sed corre más solo en las nuevas", [condicionesDe(n.p)!.factorSed, c.factorSed]);
  t(mk({ region: "Aldenmar" }).A("empieza").e && mk().A("cubrirse").e, "solo en el Califato y con tormenta");
}
{ // combate
  const m = mk(); m.busca((c) => c === "tormenta_arena"); const r = m.pelea(20); t(/no se ve a más de 9 m/.test(r.a), "avisa al empezar", r.a); t(/TORMENTA DE ARENA sobre el grupo/.test(estadoParaDM(m.p)) && /cubrirse/.test(consultaDeEstado(m.p, "clima")!), "el DM lo sabe");
  const inv = JSON.stringify(m.pj("Ana").inventario); let x = m.tiro("Hambriento"); t(x.e && /no ve a/.test(x.t) && JSON.stringify(m.pj("Ana").inventario) === inv, "a 20 m no se ve ni gasta", x.t);
  x = m.tiro("Salteador"); t(!x.e && /tormenta de arena/.test(x.t), "a 3 m, con desventaja", x.t); x = m.E("atacar", { atacante: "Bruno", objetivo: "Salteador", arma: "Espada larga", dano: "1d8+2" }); t(!/tormenta de arena/.test(x.t), "cuerpo a cuerpo, igual que siempre", x.t);
  t(!m.A("cubrirse").e && m.A("cubrirse").e && m.A("cubrirse", "Bruno").a.includes("Bruno"), "taparse: una vez cada uno"); m.A("descubrirse", "Bruno");
  dado(1); x = m.E("siguiente_asalto", {}); t(m.pj("Bruno").condiciones.includes(CEGADO_ARENA) && !m.pj("Ana").condiciones.length && /arena le entra/.test(x.t), "ciega a quien no va tapado", x.t); t(m.p.combate!.pnj!.Salteador ? m.p.arena!.cara!.includes("Salteador") : true, "el salteador aprende");
  dado(20); m.E("siguiente_asalto", {}); t(!m.pj("Bruno").condiciones.length, "se le pasa al asalto siguiente"); dado(1); m.E("siguiente_asalto", {}); t(m.pj("Bruno").condiciones.includes(CEGADO_ARENA), "y puede repetirse"); dado(null);
  m.A("acaba"); t(!m.pj("Bruno").condiciones.length && !m.p.arena?.cara && condicionesDe(m.p)!.clima === "calima", "al acabar, todo limpio", m.p.arena); t(!m.tiro("Hambriento").e, "y se vuelve a ver");
  const g = mk(); g.A("empieza"); g.pelea(4, "Gusano", "Gusano de arena"); dado(1); g.E("siguiente_asalto", {}); t(!(g.p.jefes.Gusano!.condiciones ?? []).includes(CEGADO_ARENA) && g.pj("Ana").condiciones.includes(CEGADO_ARENA), "al gusano no le molesta"); g.E("terminar_combate", {}); t(!g.pj("Ana").condiciones.includes(CEGADO_ARENA), "nada queda tras la pelea", [g.p.combate?.ronda, g.pj("Ana").condiciones]); dado(null);
}
{ // refugio, interior y duración
  const m = mk(); t(!m.A("empieza").e && condicionesDe(m.p)!.clima === "tormenta_arena", "el DM la levanta"); m.pelea(4); t(m.A("refugio").e, "sin refugio en pleno combate"); m.E("terminar_combate", {});
  t(!m.A("refugio").e && /a cubierto/.test(estadoParaDM(m.p)), "a resguardo"); m.A("salir"); t(/sobre el grupo/.test(estadoParaDM(m.p)), "y fuera"); m.p.reloj!.segundos += 5 * 3600; m.E("condicion", { objetivo: "Ana", accion: "ver" }); t(!m.p.arena && condicionesDe(m.p)!.clima !== "tormenta_arena", "se va sola", m.p.arena);
  const c = mk({ tipo: "cueva" }); c.A("empieza"); t(/a cubierto/.test(estadoParaDM(c.p)), "bajo techo no cuenta"); c.pelea(20); t(!/tormenta de arena/.test(c.tiro("Hambriento").t), "ni al disparar");
}
{ // viaje y encuentro
  const km = (v: number) => { const m = mk(); m.A("empieza"); m.A("refugio"); dado(v); const r = m.E("viajar", { horas: 4, ritmo: "normal", terreno: "abierto" }); dado(null); return { n: Number(/unos ([\d.]+) km/.exec(r.t)?.[1]), t: r.t }; };
  const bien = km(20), malo = km(1); t(/Mantienen el rumbo/.test(bien.t) && /Pierden el rumbo/.test(malo.t) && Math.abs(malo.n * 2 - bien.n) < 0.2, "perder el rumbo cuesta la mitad", [bien, malo]);
  const s = mk(); t(!/rumbo/.test(s.E("viajar", { horas: 2, ritmo: "normal", terreno: "abierto" }).t), "sin tormenta no se tira");
  for (const vieja of [false, true]) { let salio = false; for (let i = 0; i < 1500 && !salio; i++) { const m = mk({ vieja }); m.p.reloj!.segundos = 9 * 3600; m.busca((c) => c === "despejado"); for (let k = 0; k < 6 && !salio; k++) { m.p.encuentros = []; if (/Qué es: Tormenta de arena/.test(sortearEncuentro(m.p, { tipo: "peligro", sin_jefe: true }))) { salio = true; t((condicionesDe(m.p)!.clima === "tormenta_arena") === !vieja, `el encuentro la trae (${vieja ? "no en las viejas" : "sí"})`); } } } t(salio, "el encuentro sale"); }
}
console.log(`${ok} ok, ${mal} fallas`); if (mal) process.exit(1);
