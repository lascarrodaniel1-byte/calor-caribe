// Miedo y nervios (BALANCE §28): la Obstinación del Humano ante cualquier condición de miedo, la personalidad ante «asustado»,
// la marca `aterrador` generalizada, las fuentes de presión de nivel bajo y el rebalanceo de personalidades. Dados fijos.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { BESTIARIO, buscarCriatura, nivelAterrador, fichaCriatura } from "../../src/bestiario.ts";
import { cdDeEstado } from "../../src/estados.ts";
import { localizar } from "../../src/combate.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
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

// ---- 3. la marca `aterrador` (BALANCE §28.3): 1 = rival terrible, 2 = rival terrible y horror; true (Falsa hidra) = 1
const MARCADAS: Record<string, number> = { "Falsa hidra": 1, "Gusano de arena": 1, "Gorgon": 1, "Basilisco": 1, "Mantícora": 1, "Banshee del Velo": 2, "Wendigo": 2, "Dragón joven de ceniza": 2, "Bakunawa": 2, "Kharoth, Dragón Antiguo del Sol Herido": 2 };
{ const lista = BESTIARIO.filter((c) => c.aterrador).map((c) => c.nombre).sort().join("|");
  t(lista === Object.keys(MARCADAS).sort().join("|"), "marcadas «aterrador»: Gusano de arena, Gorgon, Basilisco, Mantícora, Banshee, Wendigo, Dragón joven, Bakunawa, Kharoth y la Falsa hidra", lista);
  t(Object.entries(MARCADAS).every(([n, v]) => nivelAterrador(buscarCriatura(n)!) === v) && buscarCriatura("Falsa hidra")!.aterrador === true && nivelAterrador(buscarCriatura("Ogro")!) === 0, "niveles de terror: 1 (y `true` de la Falsa hidra) o 2; el Ogro, ninguno");
  const atacando = (criatura: string, personalidad?: string[]) => { const m = mk("Humano del Faro", { veterania: "recluta", nivel: 5, ...(personalidad ? { personalidad } : {}) }); m.E("aparecer_criatura", { nombre: criatura }); const j = Object.values(m.p.jefes)[0] as any; j.pv = j.pv_max = 900; m.E("iniciativa", { participantes: ["Aldo", j.nombre] });
    d20(14); const r = txt(m.E("atacar", { atacante: "Aldo", objetivo: j.nombre, dano: "1d4" })); liberarDados(); return r.split("\n").find((l) => /nervios/.test(l)) ?? ""; };
  t(/rival terrible/.test(atacando("Basilisco")) && !/horror/.test(atacando("Basilisco")) && /rival terrible/.test(atacando("Gorgon")) && /rival terrible/.test(atacando("Mantícora")), "peligro 3 con marca 1 (Basilisco, Gorgon, Mantícora): rival terrible, sin horror");
  const w = atacando("Wendigo"), b = atacando("Bakunawa");
  t(/rival terrible, horror/.test(w) && /rival terrible, horror/.test(b), "marca 2 (Wendigo, Bakunawa): rival terrible y horror (una presión más)", w.slice(-120));
  t(!/horror/.test(atacando("Gusano de arena")) && /rival terrible/.test(atacando("Gusano de arena")), "Gusano de arena (peligro 4, marca 1): terrible por el peligro, sin horror (la marca 1 en un peligro 4+ no suma)");
  for (const pers of ["arrogante", "temerario", "fanatico"]) t(!/rival terrible|horror/.test(atacando("Wendigo", [pers])), `${pers} (sinTerror) no sufre ni el rival terrible ni el horror`);
  t(!/rival terrible|horror/.test(atacando("Ogro")), "una criatura sin marca ni peligro 4+ no pesa (Ogro)");
  const f = fichaCriatura(buscarCriatura("Wendigo")!), g = fichaCriatura(buscarCriatura("Ogro")!);
  t(/Terror \(lo aplica el programa/.test(f) && /horror/.test(f) && !/Terror \(lo aplica/.test(g), "la ficha de la criatura dice su terror al DM; la del Ogro no"); }

// ---- 4. el miedo ya codificado, ahora como datos: Dragón joven, Kharoth y Bakunawa
{ const pres = (n: string) => buscarCriatura(n)!.habilidades.filter((h) => h.presencia);
  const d = pres("Dragón joven de ceniza"), k = pres("Kharoth, Dragón Antiguo del Sol Herido"), b = pres("Bakunawa");
  t(d.length === 1 && d[0].nombre === "Presencia terrible" && d[0].salvacion === "sab" && d[0].cd === 16 && /^asustado/.test(d[0].condicion!), "Dragón joven: Presencia terrible como habilidad (SAB CD 16, asustado 1 minuto)");
  t(k.length === 1 && k[0].cd === 21 && /^asustado/.test(k[0].condicion!), "Kharoth: Presencia terrible (SAB CD 21)");
  t(b.length === 1 && b[0].nombre === "Rugido de la luna" && b[0].cd === 19 && /^asustado hasta el final de su siguiente turno/.test(b[0].condicion!), "Bakunawa: Rugido de la luna (SAB CD 19, asustado hasta el final de su siguiente turno)");
  const m = mk("Enano de Karak-Dûm"); m.E("aparecer_criatura", { nombre: "Dragón joven de ceniza" }); d20(2);
  const r = txt(m.E("habilidad_criatura", { criatura: "Dragón joven de ceniza", habilidad: "Presencia terrible", objetivos: ["Aldo"] })); liberarDados();
  t(m.cond().some((c) => /asustad/.test(c)) && /CD 16/.test(r), "se usa con habilidad_criatura y deja asustado a quien falla", r.slice(-150));
  const dr = mk(); dr.E("aparecer_criatura", { nombre: "Dragón joven de ceniza" }); const j = Object.values(dr.p.jefes)[0] as any;
  t(cdDeEstado(localizar(dr.p, j.nombre)) === 17, "la presencia no cambia la CD de los estados por daño de la criatura (sigue en 17)");
  t(sistemaWeb().length <= 67600, "el prompt fijo no pasa de 67.600", String(sistemaWeb().length)); }

console.log(`${ok} ok, ${mal} fallas`);
