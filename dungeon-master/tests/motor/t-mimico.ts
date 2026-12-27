// El mímico: ficha, cofres que lo son en secreto (con trampa o al generar botín), despertar, vaciarlo al matarlo y partidas anteriores intactas.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { bestiarioGrupo } from "../../src/codice.ts";
import { sortearEncuentro } from "../../src/encuentros.ts";
import { accionesAhora } from "../../src/fases.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const original = crypto.getRandomValues.bind(crypto);
/** Todos los dados sacan v (o de verdad con null). */
const dados = (v: number | null) => { crypto.getRandomValues = (v === null ? original : ((b: Uint32Array) => { b[0] = v - 1; return b; })) as typeof crypto.getRandomValues; };
function mk(version = 2, sab = 8) {
  const p: Partida = nuevaPartida(); normalizarPartida(p); p.reglas_criaturas = version;
  const E = (n: string, d: object) => { const r = ejecutar(n, d as never, p); return { ...r, t: String(r.contenido), a: String(r.aviso ?? "") }; };
  E("guardar_personaje", { don_arcano: false, nombre: "Durin", jugador: "jD", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 50, ca: 14, atributos: { fue: 16, des: 12, con: 14, int: 12, sab, car: 12 }, inventario: ["Espada larga"], dote: "Alerta" });
  E("ubicacion", { lugar: "Cripta vieja", region: "La Marca Hueca", tipo: "ruina" });
  return { p, E };
}
const cofre = { origen: "hallazgo", cofre: true, peligro: 3, cantidad: 3 };
const conTrampa = (nombre: string) => ({ accion: "colocar", nombre, cd_detectar: 15, cd_desarmar: 13, efecto: { nombre: "Aguja", descripcion: "Una aguja salta.", salvacion: "des", cd: 13, dano: "1d4" }, contiene: { peligro: 3 } });

{ // botín de un cofre
  const m = mk(); dados(1); const r = m.E("generar_botin", cofre); dados(null);
  t(!r.error && /ES UN MÍMICO/.test(r.t) && /SORPRESA/.test(r.t) && /mímico/.test(r.a) && !/💰/.test(r.a), "el cofre era un mímico y no reparte nada", r.t.slice(0, 200));
  t(!!m.p.jefes["Mímico"] && /lo lleva dentro Mímico/.test(estadoParaDM(m.p)), "está en escena y el DM recuerda lo que guarda");
  t(accionesAhora(m.p).includes("trampa"), "el modo ahorro lleva la acción para vaciarlo");
  t(!!m.E("trampa", { accion: "abrir", nombre: "Cofre del mímico" }).error, "vivo no se vacía");
  const ini = m.E("iniciativa", { participantes: ["Durin", "Mímico"], pnj: [] });
  t(!ini.error, "entra en combate", ini.t);
  const at = m.E("atacar", { atacante: "Mímico", objetivo: "Durin", ataque: "Seudópodo", dano: "1d8+3", ventaja: true });
  t(!at.error, "ataca", at.t);
  m.E("danar_criatura", { nombre: "Mímico", cantidad: 500, tipo: "cortante" });
  const v = m.E("trampa", { accion: "abrir", nombre: "Cofre del mímico" });
  t(!v.error && /💰/.test(v.a), "muerto, sale lo que guardaba", v.t);
  t(!!m.E("trampa", { accion: "abrir", nombre: "Cofre del mímico" }).error, "una sola vez");
  dados(1); const otro = m.E("generar_botin", cofre); dados(null);
  t(!/MÍMICO/.test(otro.t), "no sale otro enseguida");
  dados(3); t(!/MÍMICO/.test(mk().E("generar_botin", cofre).t), "la mayoría de cofres son cofres"); dados(null);
  dados(1); t(!/MÍMICO/.test(mk().E("generar_botin", { origen: "saqueo", cantidad: 2, peligro: 2 }).t), "un cadáver no es un mímico"); dados(null);
  dados(1); const vista = mk(2, 20).E("generar_botin", cofre); dados(null);
  t(/lo nota a tiempo/.test(vista.t) === !/SORPRESA/.test(vista.t), "si lo notan, no hay sorpresa", vista.t.slice(0, 160));
}
{ // cofre con trampa: el DM lo pide por su nombre
  const m = mk(); const c = m.E("trampa", conTrampa("Arcón mímico"));
  t(!c.error && /MÍMICO/.test(c.t) && c.a === "", "colocado en secreto", c.t);
  t(/ES UN MÍMICO \(secreto\)/.test(estadoParaDM(m.p)), "el DM lo ve en el estado");
  const g = m.E("trampa", { accion: "disparar", nombre: "Arcón mímico", quienes: ["Durin"] });
  t(!g.error && /contra Durin/.test(g.t) && !!m.p.jefes["Mímico"], "al tocarlo, muerde a quien lo tocó", g.t.slice(0, 200));
  const n = mk(); dados(3); n.E("trampa", conTrampa("Arcón")); dados(null);
  t(!n.p.trampas!["Arcón"]!.mimico, "un cofre normal sigue siendo normal");
  const copia = JSON.parse(JSON.stringify(m.p)) as Partida; normalizarPartida(copia);
  t(estadoParaDM(copia) === estadoParaDM(m.p), "guardar y recargar");
}
{ // frecuencia, encuentros y partidas anteriores
  let n = 0; for (let i = 0; i < 400; i++) { const m = mk(); if (/MÍMICO/.test(m.E("generar_botin", cofre).t)) n++; }
  t(n > 25 && n < 80, "uno de cada ocho cofres", n);
  let sale = 0, viejo = 0; const a = mk(), b = mk(1);
  for (let i = 0; i < 600; i++) { a.p.encuentros = []; b.p.encuentros = []; if (/Mímico/.test(sortearEncuentro(a.p, { tipo: "combate" }))) sale++; if (/Mímico/.test(sortearEncuentro(b.p, { tipo: "combate" }))) viejo++; }
  t(sale > 0 && viejo === 0, "sale en encuentros solo en partidas nuevas", [sale, viejo]);
  dados(1); const r = b.E("generar_botin", cofre); const c = b.E("trampa", conTrampa("Arcón mímico")); dados(null);
  t(!/MÍMICO/.test(r.t + c.t), "partida anterior: los cofres siguen siendo cofres");
  const ga = bestiarioGrupo(a.p), gb = bestiarioGrupo(b.p);
  t(ga.entradas.length + ga.ocultos === gb.entradas.length + gb.ocultos + 1, "partida anterior: el bestiario no lo cuenta");
}
dados(null);
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
