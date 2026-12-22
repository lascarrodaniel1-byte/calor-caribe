// Esquiva asombrosa del Degollador (nivel real nvl(5) = 7; README 138): reacción automática que reduce a la mitad (hacia abajo) el daño de un ataque que impacta y que ve.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const fijos = (v: number) => iniciarRegistroDados(Array.from({ length: 60 }, () => ({ caras: 20, valor: v })));
function mk(nivel: number, clase = "Degollador") {
  const p = nuevaPartida(); normalizarPartida(p); delete p.reglas_dureza; /* la dureza (docs/DUREZA.md) no es el tema de esta prueba: cifras de la ficha tal cual */ const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Sil", jugador: "Sil", raza: "Humano del Faro", clase, nivel, pv_max: 80, ca: 12, atributos: { fue: 10, des: 16, con: 12, int: 12, sab: 10, car: 10 }, inventario: ["Armadura de cuero"] });
  E("aparecer_criatura", { nombre: "Hambriento", repetir: true }); E("iniciativa", { participantes: ["Sil", "Hambriento"] });
  E("plano", { escena: "sala", poner: [{ nombre: "Sil" }, { nombre: "Hambriento", ref: "Sil", direccion: "N", metros: 1.5 }] });
  return { p, E };
}
const golpe = (E: any, dano: string, extra: object = {}) => { fijos(18); try { return txt(E("atacar", { atacante: "Hambriento", objetivo: "Sil", arma: "garras", dano, ...extra })); } finally { liberarDados(); } };
const pv = (p: any) => p.personajes.Sil.pv;
const LINEA = /🗡 Esquiva asombrosa: Sil ve el golpe y gira con él: el daño pasa de 9 a 4\. Gasta su reacción\./;

{ const { p, E } = mk(7); const r = golpe(E, "9");
  t(LINEA.test(r), "nivel 7: reduce 9 a 4 (mitad hacia abajo) con la línea clara", r.replace(/\n/g, " | ").slice(0, 300));
  t(pv(p) === 76 && p.combate.turnos?.Sil?.reaccion === true, "aplica 4 de daño y gasta la reacción", String(pv(p)));
  const r2 = golpe(E, "9", { reaccion: true });
  t(!/Esquiva asombrosa/.test(r2) && pv(p) === 67, "segundo impacto en el mismo asalto: sin reacción, daño completo", String(pv(p)));
  E("siguiente_asalto", {});
  const r3 = golpe(E, "9");
  t(LINEA.test(r3), "la reacción se recupera con el asalto siguiente");
}
{ const { p, E } = mk(6); const r = golpe(E, "9"); t(!/Esquiva asombrosa/.test(r) && pv(p) === 71, "nivel 6: no la tiene", String(pv(p))); }
{ const { p, E } = mk(7, "Cazador de Brujas"); const r = golpe(E, "9"); t(!/Esquiva asombrosa/.test(r) && pv(p) === 71, "otra clase de nivel 7: no la tiene"); }
{ const { p, E } = mk(7); (p.combate.turnos ??= {}).Sil = { reaccion: true }; const r = golpe(E, "9"); t(!/Esquiva asombrosa/.test(r) && pv(p) === 71, "sin reacción libre: no"); }
{ const { p, E } = mk(7); E("condicion", { objetivo: "Sil", accion: "aplicar", condicion: "cegado" }); const r = golpe(E, "9"); t(!/Esquiva asombrosa/.test(r) && pv(p) === 71, "cegado: no ve el golpe"); }
{ const { p, E } = mk(7); E("condicion", { objetivo: "Hambriento", accion: "aplicar", condicion: "invisible" }); const r = golpe(E, "9"); t(!/Esquiva asombrosa/.test(r) && pv(p) === 71, "atacante invisible: no lo ve"); }
{ const { p, E } = mk(7); E("condicion", { objetivo: "Sil", accion: "aplicar", condicion: "aturdido" }); const r = golpe(E, "9"); t(!/Esquiva asombrosa/.test(r), "incapacitado (aturdido): no"); }
{ const { p, E } = mk(7); const r = golpe(E, "1"); t(/Esquiva asombrosa/.test(r) && pv(p) === 80, "daño 1: pasa a 0 (mínimo 0)", String(pv(p))); }
{ const { p, E } = mk(7); const r = golpe(E, "0"); t(!/Esquiva asombrosa/.test(r) && !p.combate.turnos?.Sil?.reaccion, "daño 0: no gasta la reacción"); }
{ const { p, E } = mk(7); fijos(1); const r = txt(E("atacar", { atacante: "Hambriento", objetivo: "Sil", arma: "garras", dano: "9" })); liberarDados(); t(!/Esquiva asombrosa/.test(r) && !p.combate.turnos?.Sil?.reaccion, "ataque fallado: no gasta la reacción"); }
{ const { p } = mk(7); p.combate = undefined as any; const E = (n: string, d: object): any => ejecutar(n, d, p); fijos(18); let r = ""; try { r = txt(E("atacar", { atacante: "Hambriento", objetivo: "Sil", arma: "garras", dano: "9" })); } catch (e: any) { r = String(e?.message ?? e); } liberarDados(); t(!/Esquiva asombrosa/.test(r), "fuera de combate: no aplica"); }
t(sistemaWeb().length === 59454, "el prompt fijo sigue en 59.454 caracteres", String(sistemaWeb().length));
console.log(`\n${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
