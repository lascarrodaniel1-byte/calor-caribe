// El gran golpe de la palma de ceniza (reglas_mano 3): quién lo lanza, cuenta atrás, indicios, evitarlo, que ocurra, y partidas anteriores intactas.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { consultaDeEstado, estadoParaDM } from "../../src/navegador.ts";
import { CELULAS, LOS_CINCO } from "../../src/mano_base.ts";
import { BLANCOS, DIAS_ENTRE_GRANDES } from "../../src/mano_grande.ts";
import { R_CALIFATO, R_SKANDIA, diaMundo, efectos, recargoEn } from "../../src/mano_mundo_base.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const como = { como: "interrogan al cantero y revisan los planos" };
function mk(nivel = 9, version = 3) {
  const p: Partida = nuevaPartida(); normalizarPartida(p); p.reglas_mano = version;
  const E = (n: string, d: object) => { const r = ejecutar(n, d as never, p); return { ...r, t: String(r.contenido) }; };
  E("guardar_personaje", { don_arcano: false, nombre: "Durin", jugador: "jD", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 90, ca: 14, atributos: { fue: 16, des: 12, con: 14, int: 12, sab: 12, car: 12 }, inventario: ["Espada larga"], dote: "Alerta" });
  E("ubicacion", { lugar: "Puerto de Aldenmar", region: "Aldenmar", tipo: "puerto" });
  E("tiempo", { avanzar: { dias: 1 } });
  const M = (opcion: string, objetivo?: string, mano?: object) => E("usar_recurso", { quien: "Durin", recurso: "Mano Vacía", opcion, objetivo, mano });
  return { p, E, M, dias: (n: number) => { for (let i = 0; i < n; i++) E("tiempo", { avanzar: { dias: 1 } }); }, mundo: () => p.mano!.mundo! };
}

{ // el DM lo organiza donde quiera
  for (const [donde, tierra] of [["Aldenmar", "Velmora"], ["el Califato", "Califato"], ["Skandia", "Skandia"], ["catedral", "Velmora"], ["flota", "Califato"]] as const) {
    const m = mk(); const r = m.M("gran_golpe", donde); const g = m.mundo().grande!;
    t(!r.error && g.tierra === tierra && r.aviso === null, `gran golpe en ${donde}, solo para el DM`, r.t);
    const n = g.dia - diaMundo(m.p); t(n >= 12 && n <= 18, "cuenta atrás de 12 a 18 días", n);
    t(!!m.M("gran_golpe", donde).error, "uno a la vez");
  }
  const m = mk(); const plan = "volar el puente de los peregrinos el día de la coronación";
  const r = m.M("gran golpe", "Aldenmar", { como: plan });
  t(!r.error && m.mundo().grande!.blanco === plan && m.mundo().grande!.region === "Aldenmar", "plan propio del DM", r.t);
  t(!!mk(3).M("gran_golpe", "Aldenmar").error, "a nivel bajo no");
}
{ // descubrirlo y evitarlo
  const m = mk(); m.M("gran_golpe", "catedral");
  const g = m.mundo().grande!;
  const e = estadoParaDM(m.p);
  t(e.includes("GRAN GOLPE") && e.includes(g.blanco) && /NO saben nada/.test(e) && /faltan \d+ días/.test(e), "el DM lo ve en el estado, y que aún es secreto");
  t(!!m.M("frenar", "fuerza", como).error, "a ciegas no se evita");
  t(!!m.M("indicio").error, "un indicio pide decir cómo");
  const a = m.M("indicio", undefined, como);
  t(!a.error && a.aviso!.includes(g.blanco) && !a.aviso!.includes(`día ${g.dia}`) && !a.aviso!.includes(g.debil), "primer indicio: solo el blanco", a.aviso);
  t(m.M("indicio", undefined, como).aviso!.includes(`día ${g.dia}`), "segundo: la fecha");
  t(m.M("indicio", undefined, como).aviso!.includes(g.debil) && !!m.M("indicio", undefined, como).error, "tercero: el punto débil, y no hay más");
  const f = m.mundo().fuerza;
  const r = m.M("frenar", "infiltrar", como);
  t(!r.error && !m.mundo().grande && m.mundo().fuerza === f - 2 && /900 po/.test(r.t) && /limpio/.test(r.t) && !/po /.test(r.aviso!), "evitado: baja la fuerza y pagan", r.t);
  t(efectos(m.p).length === 0 && m.mundo().represalia! > diaMundo(m.p), "sin secuela y con represalia");
  t(!!m.M("gran_golpe", "Aldenmar").error, "no hay otro enseguida");
  m.dias(DIAS_ENTRE_GRANDES); delete m.mundo().golpe;
  t(!m.M("gran_golpe", "Aldenmar").error && m.mundo().grande!.blanco !== g.blanco, "el siguiente es otro blanco");
}
{ // nadie lo evita
  const m = mk(); m.M("gran_golpe", "sal"); const g = { ...m.mundo().grande! };
  m.dias(g.dia - diaMundo(m.p));
  t(!!m.mundo().grande && /es HOY/.test(estadoParaDM(m.p)) && /el grupo está aquí/.test(estadoParaDM(m.p)), "el día señalado se juega");
  t(!m.M("frenar", "fuerza", como).error, "estando allí ese día, aún se evita sin indicios");
  const n = mk(); n.M("gran_golpe", "sal"); const h = { ...n.mundo().grande! };
  n.dias(h.dia - diaMundo(n.p));
  const r = n.E("tiempo", { avanzar: { dias: 1 } });
  t(!n.mundo().grande && String(r.aviso).includes("nadie lo evitó"), "si pasa el día, ocurre y se cuenta", r.aviso);
  t(n.mundo().fuerza === 2 && recargoEn(n.p, "Aldenmar") > 1 && /Tras el gran golpe/.test(estadoParaDM(n.p)), "deja efectos en la región y la Mano crece");
  delete n.mundo().golpe; n.mundo().proximo = 9999; n.dias(41);
  t(recargoEn(n.p, "Aldenmar") === 1 && !/Tras el gran golpe/.test(estadoParaDM(n.p)), "los efectos se acaban");
}
{ // un viaje largo: ocurre una vez, sin encadenar; y llega solo tras varios golpes
  const m = mk(); m.M("gran_golpe", "Aldenmar"); m.E("tiempo", { avanzar: { dias: 200 } });
  t(!m.mundo().grande && !m.mundo().golpe && !!m.mundo().secuelaGrande, "un salto grande no encadena");
  const s = mk(); let dia = 0;
  for (let i = 0; i < 200 && !s.mundo()?.grande; i++) { s.dias(1); dia = i; if (s.mundo().golpe) s.M("frenar", "negociar", como); }
  t(!!s.mundo().grande && dia > 30, "sin que el DM lo pida, llega tras tres golpes", dia);
  t(!s.mundo().golpe, "nunca a la vez que uno pequeño");
}
{ // guardar y recargar, secretos, y partidas anteriores
  const m = mk(); m.M("gran_golpe", "oasis"); const c = JSON.parse(JSON.stringify(m.p)) as Partida; normalizarPartida(c);
  t(estadoParaDM(c) === estadoParaDM(m.p), "guardar y recargar");
  t(/gran_golpe/.test(consultaDeEstado(mk().p, "mano")!), "la guía lo explica");
  const publico = JSON.stringify(BLANCOS);
  t([...CELULAS.map((x) => x.nombre), ...LOS_CINCO.map((x) => x.nombre), "Mano Vacía", "Primera Mano"].every((x) => !publico.includes(x)), "ningún secreto en los blancos");
  t(new Set(BLANCOS.map((b) => b.id)).size === BLANCOS.length && BLANCOS.every((b) => [R_CALIFATO, R_SKANDIA, "Aldenmar"].includes(b.region)), "catálogo coherente");
  const v = mk(9, 2);
  t(!!v.M("gran_golpe", "Aldenmar").error && !/gran_golpe|GRAN GOLPE/.test(estadoParaDM(v.p) + consultaDeEstado(v.p, "mano")), "versión 2: no existe");
  let hubo = false; for (let i = 0; i < 120; i++) { v.dias(1); if (v.mundo().grande || v.mundo().cerrados) hubo = true; }
  t(!hubo, "versión 2: tampoco llega solo");
}
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
