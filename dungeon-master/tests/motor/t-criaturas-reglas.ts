// Interruptor `reglas_criaturas`: el Trol de escarcha se regenera solo, el material del arma cuenta por su nombre y la nave saqueadora solo sale en la costa. Y la esquiva ante conjuros de PNJ.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { materialDelArma } from "../../src/regeneracion.ts";
import { sortearEncuentro } from "../../src/encuentros.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, c ? "" : x); c ? ok++ : mal++; };
function mk(on = true, criatura = "Trol de escarcha", inventario = ["Espada larga"]) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (!on) delete p.reglas_criaturas;
  const E = (n: string, d: object) => { try { const r: any = ejecutar(n, d as any, p); return String(r.contenido); } catch (e) { return "ERROR " + (e as Error).message; } };
  E("guardar_personaje", { don_arcano: true, nombre: "Ayla", jugador: "J", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 400, ca: 14, atributos: { fue: 16, des: 12, con: 14, int: 10, sab: 12, car: 10 }, inventario, dote: "Alerta" });
  if (criatura) E("aparecer_criatura", { nombre: criatura, plantilla: criatura });
  const j = p.jefes[Object.keys(p.jefes)[0]];
  const ini = E("iniciativa", { participantes: ["Ayla", ...(criatura ? [criatura] : [])], pnj: criatura ? [] : [{ nombre: "Mago", clase: "Hechicero", rango: "profesional" }] });
  return { p, E, j, ini };
}

// ---- regeneración
{
  const m = mk(); m.j.pv = 30;
  t(/costra de escarcha \(\+10 PV\)/.test(m.E("siguiente_asalto", {})) && m.j.pv === 40, "recupera 10 sin que el DM haga nada", String(m.j.pv));
  m.E("danar_criatura", { nombre: m.j.nombre, cantidad: 5, tipo_dano: "fuego", sin_estado: true });
  t(/quemadura/.test(m.E("siguiente_asalto", {})) && m.j.pv === 35, "con fuego en el asalto, no", String(m.j.pv));
  m.E("siguiente_asalto", {}); t(m.j.pv === 45, "al siguiente sin fuego, vuelve", String(m.j.pv));
  m.j.condiciones = ["quemado"]; const a = m.j.pv; m.E("siguiente_asalto", {}); t(m.j.pv <= a, "mientras arde, no");
  m.j.condiciones = ["quemado por la sal"]; const b = m.j.pv; m.E("siguiente_asalto", {}); t(m.j.pv === b, "la sal también lo corta");
  m.j.condiciones = []; m.p.runas = { creador: "Ayla", hojas: 9, potencia: 5, cerrado: true } as any; m.E("siguiente_asalto", {}); t(m.j.pv === b, "las runas también");
  delete m.p.runas; m.j.pv = m.j.pv_max - 3; m.E("siguiente_asalto", {}); t(m.j.pv === m.j.pv_max, "no pasa del máximo");
  m.j.pv = 0; m.E("siguiente_asalto", {}); t(m.j.pv === 0, "muerto no se levanta");
  const v = mk(false); v.j.pv = 30; v.E("siguiente_asalto", {}); t(v.j.pv === 30, "partida empezada: sigue a mano");
  const o = mk(true, "Troll de ciénaga"); o.j.pv = 30; o.E("siguiente_asalto", {}); t(o.j.pv === 30, "el Troll de ciénaga no cambia");
}
// ---- material por el nombre
{
  const m = mk(true, "Draugr", ["Espada larga de hierro frío", "Daga de plata", "Daga"]), ay = m.p.personajes.Ayla;
  const mat = (x?: string) => materialDelArma(m.p, x, ay);
  t(mat("Daga de plata") === "plata" && mat("daga plateada") === "plata" && mat("Hacha de hierro frio") === "hierro frío", "se lee del nombre, con o sin tilde");
  t(mat("Espada larga") === "hierro frío", "nombre abreviado: el de su inventario");
  ay.manos = {} as any; t(mat("Daga") === undefined, "dos dagas distintas y ninguna en la mano: no se adivina", String(mat("Daga")));
  ay.manos = { principal: "Daga de plata" } as any; t(mat("Daga") === "plata", "manda la que empuña");
  t(mat("Espada") === "hierro frío" && mat("Hacha") === undefined && mat(undefined) === undefined, "sin material, nada");
  delete ay.manos;
  const golpe = (g: ReturnType<typeof mk>, arma: string, extra = {}) => { for (let i = 0; i < 60; i++) { g.p.combate!.turnos = {}; g.j.pv = g.j.pv_max; const r = g.E("atacar", { atacante: "Ayla", objetivo: g.j.nombre, arma, dano: "20", bono: 30, ...extra }); if (/IMPACTO/.test(r)) return r; } return "sin impacto " + g.E("atacar", { atacante: "Ayla", objetivo: g.j.nombre, arma, dano: "20" }); };
  const a = golpe(m, "Espada larga de hierro frío"), b = golpe(mk(true, "Draugr", ["Espada larga"]), "Espada larga"), c = golpe(mk(false, "Draugr", ["Espada larga de hierro frío"]), "Espada larga de hierro frío");
  t(/vulnerable/.test(a) && !/resiste/.test(a), "hierro frío contra el Draugr: vulnerable y sin resistencia", a);
  t(/resiste/.test(b), "acero corriente: resiste", b);
  t(/resiste/.test(c), "partida empezada: el DM pasa el material, como siempre", c);
}
// ---- la nave, solo en la costa
{
  const cuenta = (on: boolean, region: string) => { const p = nuevaPartida(); normalizarPartida(p); if (!on) delete p.reglas_criaturas; let k = 0; for (let i = 0; i < 4000; i++) { p.encuentros = undefined as any; if (/Nave saqueadora/.test(JSON.stringify(sortearEncuentro(p, { region } as any)))) k++; } return k; };
  t(cuenta(true, "Aldenmar") === 0, "tierra adentro, nunca");
  t(cuenta(true, "costa de Aldenmar") > 0, "en la costa, sí");
  t(cuenta(false, "Aldenmar") > 0, "partida empezada: como antes");
}
// ---- esquivar da ventaja en DES contra los conjuros de los enemigos con oficio
{
  const m = mk(true, ""); m.E("accion_combate", { quien: "Ayla", accion: "esquivar" });
  if (!Object.values(m.p.combate!.turnos ?? {}).some((x) => x.esquiva)) m.p.combate!.turnos = { Ayla: { esquiva: true } };
  const r = m.E("usar_recurso", { quien: "Mago", recurso: "Rayo", objetivo: "Ayla" });
  t(/descartado/.test(r), "Rayo contra quien esquiva: tira con ventaja", r);
}
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
