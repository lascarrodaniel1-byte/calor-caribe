// Veneno en las armas (veneno.ts): «Veneno (x2)» de la ficha es Hiel de Víbora Gris; untar gasta un vial y cuenta 3 golpes que hieran.
import { ahorro, ejecutar, estadoParaDM } from "../../src/navegador.js";
import { nuevaPartida, normalizarPartida } from "../../src/estado.js";
import { untadasDichas } from "../../src/veneno.js";
let ok = 0, mal = 0;
const t = (c: unknown, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const BUENA = "Daga corta de buena factura [O10]", MISER = "Daga de misericordia [O7]";
const mesa = (combate = true, inv = ["Daga", BUENA, MISER, "Cerbatana", "Maza", "Veneno (x2)"]) => {
  const p = nuevaPartida(); p.reglas_clases = 2;
  const pj = (nombre: string, clase: string, inventario: string[]) => ({ nombre, jugador: nombre, clase, raza: "Humano del Faro", nivel: 3, atributos: { fue: 12, des: 18, con: 14, int: 10, sab: 12, car: 10 }, inventario, pv: 90, pv_max: 90, ca: 14, condiciones: [], personalidad: ["valiente"] });
  p.personajes.Dora = pj("Dora", "Degollador", inv) as never; p.personajes.Rosa = pj("Rosa", "Caballero Juramentado", ["Espada larga"]) as never;
  normalizarPartida(p); p.personajes.Dora!.manos = { principal: BUENA, secundaria: MISER };
  const ej = (n: string, d: unknown) => (n === "atacar" && p.combate?.turnos?.Dora && (p.combate.turnos.Dora.ataques = 0), ejecutar(n, d as never, p));
  if (combate) ej("iniciativa", { participantes: ["Dora", "Rosa"], pnj: [{ nombre: "Matón", bono_ataque: 4, ca: 1, pv: 900 }] });
  const hiere = (arma?: string) => { for (let i = 0; i < 60; i++) { const r = ej("atacar", { atacante: "Dora", objetivo: "Matón", dano: "1d4+4", ...(arma ? { arma } : {}) }); if (r.error) throw new Error(r.contenido); if (/🧪/.test(r.aviso ?? "")) return r.aviso!; if (!D().untadas) return r.aviso ?? ""; } return "nunca hirió"; };
  const D = () => p.personajes.Dora!;
  return { p, ej, D, hiere };
};
const untar = { vial: "Veneno", portador: "Dora", via: "arma" };
{ const m = mesa(), r = m.ej("usar_vial", { ...untar, arma: "daga de buena factura" });
  t(!r.error && m.D().inventario.includes("Veneno (x1)") && m.D().untadas?.[0]?.golpes === 3 && /unta Daga corta/.test(r.aviso ?? ""), "«Veneno (x2)» vale por Hiel y gasta uno", r.contenido);
  t(/Con veneno: Daga corta[^(]*\(3 golpes\)/.test(estadoParaDM(m.p)), "consta en la ficha del DM");
  t(m.ej("usar_vial", { ...untar, arma: "misericordia" }).error && m.D().inventario.includes("Veneno (x1)"), "en combate, una por asalto, y el vial no se pierde");
  m.ej("modificar_personaje", { nombre: "Dora", quitar_objetos: ["Veneno"] }); t(m.D().inventario.includes("Veneno (x1)"), "el DM no lo descuenta dos veces", m.D().inventario);
  for (let i = 0; i < 6; i++) m.ej("atacar", { atacante: "Dora", objetivo: "Matón", arma: MISER, dano: "1d4+4" });
  t(m.D().untadas?.[0]?.golpes === 3, "la otra daga no lleva veneno");
  const g = [m.hiere(), m.hiere(BUENA), m.hiere("daga")];
  t(/recibe el filo con Hiel.*CD 13/.test(g[0]!) && /para 2 golpes/.test(g[0]!) && /para 1 golpe\./.test(g[1]!) && /ya no le queda/.test(g[2]!), "tres golpes, con salvación y cuenta", g);
  t(!m.D().untadas && !/🧪/.test(m.hiere()), "el cuarto ya no envenena"); }
{ const m = mesa(); m.ej("usar_vial", untar); m.p.combate!.pnj["Matón"]!.ca = 99; let fallos = 0, dan = 0;
  for (let i = 0; i < 15; i++) { const x = m.ej("atacar", { atacante: "Dora", objetivo: "Matón", dano: "1d4" }).contenido; if (/Daño:/.test(x)) dan++; else if (/fall/i.test(x)) fallos++; }
  t(fallos > 5 && (m.D().untadas?.[0]?.golpes ?? 0) === Math.max(0, 3 - dan), "fallar no gasta veneno (un 20 natural acierta aun contra CA 99)", [dan, m.D().untadas]); }
for (let i = 0; i < 8; i++) { const m = mesa(); m.ej("usar_vial", untar); m.p.combate!.pnj["Matón"]!.pv = 1; const r = m.ej("atacar", { atacante: "Dora", objetivo: "Matón", dano: "50" }); t(!r.error && !/salvación de CON/.test(r.contenido), "a quien muere del golpe no se le tira la salvación", r.contenido); }
{ let sano = "", muerto = ""; // criatura viva y no-muerto
  for (const [n, k] of [["Lobo", 0], ["Ghul", 1]] as const) { const m = mesa(); const a = m.ej("aparecer_criatura", { nombre: n }); if (a.error) throw new Error(a.contenido); const j = Object.values(m.p.jefes)[0]!; j.pv = j.pv_max = 900; m.ej("usar_vial", untar);
    for (let i = 0; i < 60 && (m.D().untadas?.[0]?.golpes ?? 0) === 3; i++) { const r = m.ej("atacar", { atacante: "Dora", objetivo: j.nombre, dano: "1d4+30" }); if (r.error) throw new Error(r.contenido); if (/🧪/.test(r.contenido)) { if (k) muerto = r.contenido; else sano = r.contenido; } } }
  t(/salvación de CON/.test(sano) && /de daño de veneno/.test(sano), "a una criatura le entra", sano); t(/no siente venenos/.test(muerto), "a un no-muerto, no", muerto); }
{ const m = mesa(false); t(!m.ej("usar_vial", untar).error && !m.ej("usar_vial", { ...untar, arma: MISER }).error && !m.D().inventario.some((x) => /veneno/i.test(x)) && m.D().untadas?.length === 2, "fuera de combate, las dos dagas con dos viales");
  t(m.ej("usar_vial", untar).error, "sin veneno no se unta"); }
{ const m = mesa(false); t(m.ej("usar_vial", untar) && m.ej("usar_vial", untar).error && m.D().inventario.includes("Veneno (x1)"), "no se malgasta en un arma ya untada");
  t(m.ej("usar_vial", { ...untar, arma: "maza" }).error, "una maza no se unta"); }
{ const m = mesa(false); m.D().dardos = { sanos: 17, impregnados: [] }; const r = m.ej("dardos", { quien: "Dora", accion: "impregnar", sustancia: "veneno" }); t(!r.error && m.D().dardos!.impregnados[0]?.sustancia === "Hiel de Víbora Gris" && m.D().inventario.includes("Veneno (x1)"), "los dardos también aceptan «Veneno»", r.contenido); }
for (const x of ["Antídoto para veneno", "Colmillo con veneno", "Veneno de araña"]) t(mesa(false, ["Daga", x]).ej("usar_vial", untar).error, `«${x}» no es Hiel`);
{ const m = mesa(false), u = (s: string) => untadasDichas(m.D(), s).join("|");
  t(u("envenenar la daga de buena factura y la de misericordia. mientras tanto seguir observando") === `${BUENA}|${MISER}`, "las dos por su nombre", u("envenenar la daga de buena factura y la de misericordia. mientras tanto seguir observando"));
  t(u("unto la daga y ataco") === BUENA && u("enveneno mis dagas") === `${BUENA}|${MISER}` && u("enveneno la hoja") === BUENA, "a secas, la de la mano", [u("unto la daga y ataco"), u("enveneno mis dagas")]);
  for (const s of ["le clavo la daga envenenada", "envenenar al guardia con la daga", "enveneno la copa y saco la daga", "impregno los dardos con veneno", "no enveneno la daga", "unto pan con manteca"]) t(!u(s), `no es untar un arma: «${s}»`, u(s)); }
{ const m = mesa(), dice = (texto: string) => [{ nombre: "Dora", texto }], atk = { accion: "atacar", datos: { atacante: "Dora", objetivo: "Matón" } };
  const l = ahorro.untarATiempo(m.p, dice("Unto la daga y ataco al matón"), [atk]); t(l.length === 2 && l[0]!.accion === "usar_vial" && !m.ej("usar_vial", l[0]!.datos).error, "si el DM lo olvida, se unta antes del golpe", l);
  t(ahorro.untarATiempo(m.p, dice("Unto la daga y ataco"), [atk]).length === 1, "y no dos veces");
  t(ahorro.untarATiempo(m.p, dice("Unto la de misericordia"), [{ accion: "usar_vial", datos: untar }]).length === 1, "si lo pidió el DM, no se añade"); }
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
