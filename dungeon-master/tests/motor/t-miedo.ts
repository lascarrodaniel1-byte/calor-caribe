// Miedo y nervios (BALANCE §28): la Obstinación del Humano ante cualquier condición de miedo, la personalidad ante «asustado»,
// la marca `aterrador` generalizada, las fuentes de presión de nivel bajo y el rebalanceo de personalidades. Dados fijos.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const d20 = (...v: number[]) => iniciarRegistroDados([...v, ...Array.from({ length: 12 }, () => v[v.length - 1])].map((valor) => ({ caras: 20, valor })));

function mk(raza = "Humano del Faro", extra: object = {}) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, x: object): any => ejecutar(n, x, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Aldo", raza, clase: "Mercenario del Cuervo", nivel: 5, pv_max: 40, ca: 12, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], ...(raza === "Humano del Faro" ? { dote: "Terco" } : {}), ...extra });
  const cond = () => (p.personajes["Aldo"].condiciones as string[]);
  return { p, E, cond };
}
const aullar = (m: ReturnType<typeof mk>, ...dados: number[]) => { m.E("aparecer_criatura", { nombre: "Wendigo" }); d20(...dados); const r = m.E("habilidad_criatura", { criatura: "Wendigo", habilidad: "Aullido de hambruna", objetivos: ["Aldo"] }); liberarDados(); return txt(r); };

// ---- 1. Obstinación ante cualquier condición de miedo (el texto del Aullido no dice «miedo» ni «asustado»: lo dice la condición)
{ const h = mk(); const r = aullar(h, 2, 3);
  t(/ventaja: Obstinación/.test(r), "el Humano del Faro tiene ventaja (Obstinación) contra el Aullido de hambruna, cuyo texto no nombra el miedo", r.slice(0, 220));
  const e = mk("Enano de Karak-Dûm"); const r2 = aullar(e, 2, 3);
  t(!/ventaja/.test(r2.split("\n").find((l) => /salvación/.test(l)) ?? ""), "un Enano no recibe esa ventaja", r2.slice(0, 160)); }

// ---- 2. el carácter ante «asustado»: ventaja (sin terror, sereno, fanático), desventaja (cobarde), nada (el resto) y anulación
{ const linea = (pers: string[] | undefined) => { const m = mk("Enano de Karak-Dûm", pers ? { personalidad: pers } : {}); return aullar(m, 2, 3).split("\n").find((l) => /salvación de SAB/.test(l)) ?? ""; };
  for (const [pers, quiere] of [[["arrogante"], "ventaja"], [["temerario"], "ventaja"], [["fanatico"], "ventaja"], [["sereno"], "ventaja"], [["cobarde"], "desventaja"], [["cobarde", "sereno"], "normal"], [["prudente"], "normal"], [undefined, "normal"]] as [string[] | undefined, string][]) {
    const l = linea(pers); const modo = /\(ventaja/.test(l) ? "ventaja" : /\(desventaja/.test(l) ? "desventaja" : "normal";
    t(modo === quiere, `${pers?.join("+") ?? "sin carácter"}: ${quiere} en la salvación contra «asustado»`, l.slice(0, 110)); }
  const m = mk("Enano de Karak-Dûm", { personalidad: ["cobarde"] }); m.E("aparecer_criatura", { nombre: "Gigante de hueso" });
  d20(2, 3); const r = txt(m.E("prueba", { quien: "Aldo", tipo: "salvacion", atributo: "sab", cd: 12, motivo: "una voz que paraliza de terror" })); liberarDados();
  t(/desventaja: carácter cobarde/.test(r), "la herramienta salvacion también aplica el carácter ante un motivo de miedo", r.slice(0, 160));
  d20(2, 3); const r2 = txt(m.E("prueba", { quien: "Aldo", tipo: "salvacion", atributo: "sab", cd: 12, motivo: "un hechizo de sueño" })); liberarDados();
  t(!/carácter/.test(r2), "…y no ante otros motivos (sueño)", r2.slice(0, 120)); }

console.log(`${ok} ok, ${mal} fallas`);
