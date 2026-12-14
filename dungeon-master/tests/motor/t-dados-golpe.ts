// Descansos que curan (PHB 2014): largo = todos los PV y la mitad de los dados de golpe (mín. 1); corto = gastar dados de golpe (dado de clase + CON, mín. 1, tope pv_max).
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { dgRestantes, dgGastados, caraDeGolpe } from "../../src/dadosgolpe.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, c ? "" : x); c ? ok++ : mal++; };
const txt = (r: any): string => (typeof r === "string" ? r : (r?.contenido ?? r?.texto ?? JSON.stringify(r)));
const CAN = "Cantor de Pira";
const ATRS = { fue: 10, des: 12, con: 14, int: 10, sab: 12, car: 17 }; // CON +2

const nuevo = (nivel = 5) => {
  const p = nuevaPartida(); normalizarPartida(p);
  const E = (n: string, d: object): string => { try { return txt(ejecutar(n, d, p)); } catch (e) { return "ERROR: " + (e as Error).message; } };
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"] });
  return { p, E, h: () => p.personajes.Hugo as any };
};
const fijos = (g: { E: any }, dados: { caras: number; valor: number }[], f: () => string): string => { iniciarRegistroDados(dados); const r = f(); liberarDados(); return r; };

// --- largo
{
  const g = nuevo(5); g.h().pv = 5; g.h().dg_gastados = 5;
  const r = g.E("descanso", { tipo: "largo" });
  t(g.h().pv === 40 && /\+35 PV/.test(r), "largo: todos los PV", r);
  t(dgRestantes(g.h()) === 2 && g.h().dg_gastados === 3, "largo: recupera la mitad de los dados totales (5 → 2)", String(g.h().dg_gastados));
  g.E("descanso", { tipo: "largo" });
  t(dgRestantes(g.h()) === 4, "otro largo: otros 2 (4/5)");
  const g1 = nuevo(1); g1.h().dg_gastados = 1; g1.h().pv = 3; g1.E("descanso", { tipo: "largo" });
  t(dgRestantes(g1.h()) === 1 && g1.h().pv === 40, "nivel 1: mínimo 1 dado");
  const gs = nuevo(5); gs.h().pv = 10; gs.h().condiciones.push("hemorragia");
  const rs = gs.E("descanso", { tipo: "largo" });
  t(gs.h().pv === 10 && /sangra/.test(rs), "largo con hemorragia: no cura (detener_hemorragia primero)", rs);
  const g0 = nuevo(5); g0.h().pv = 0; g0.E("descanso", { tipo: "largo" });
  t(g0.h().pv === 0, "a 0 PV sigue sin descansar (necesita estabilización)");
  const ge = nuevo(5); ge.h().pv = 20; ge.h().condiciones.push("agotamiento 2"); ge.E("descanso", { tipo: "largo" });
  t(ge.h().pv === 40, "agotamiento: el largo sigue curando los PV; el agotamiento sigue su regla (sin comer/beber no baja)");
}

// --- corto
{
  const g = nuevo(5); g.h().pv = 10;
  const ficha0 = fichaTexto(g.h());
  t(/Dados de golpe: 5\/5 \(d10/.test(ficha0), "la ficha muestra los dados de golpe (d10 del Mercenario)", ficha0.split("\n").filter((l) => /golpe/.test(l)).join("|"));
  const r = fijos(g, [{ caras: 10, valor: 6 }, { caras: 10, valor: 1 }], () => g.E("descanso", { tipo: "corto", dados: [{ quien: "Hugo", cantidad: 2 }] }));
  t(g.h().pv === 10 + (6 + 2) + (1 + 2) && dgRestantes(g.h()) === 3, "corto: 2 dados d10 + CON +2 cada uno", `${g.h().pv} ${r}`);
  const g2 = nuevo(5); g2.h().pv = 38;
  const r2 = fijos(g2, [{ caras: 10, valor: 10 }, { caras: 10, valor: 10 }], () => g2.E("descanso", { tipo: "corto", dados: [{ quien: "Hugo", cantidad: 3 }] }));
  t(g2.h().pv === 40 && dgRestantes(g2.h()) === 4, "corto: no pasa de pv_max y no gasta dados que no pueden curar", `${g2.h().pv} ${dgRestantes(g2.h())} ${r2}`);
  const g3 = nuevo(5); g3.h().pv = 1; g3.h().dg_gastados = 4;
  t(/solo tiene 1 dado/.test(g3.E("descanso", { tipo: "corto", dados: [{ quien: "Hugo", cantidad: 2 }] })), "corto: no gasta más dados de los que tiene");
  const g4 = nuevo(5); g4.h().pv = 1; g4.h().atributos.con = 3; // CON −4: mínimo 1 por dado
  fijos(g4, [{ caras: 10, valor: 1 }], () => g4.E("descanso", { tipo: "corto", dados: [{ quien: "Hugo", cantidad: 1 }] }));
  t(g4.h().pv === 2, "corto: cada dado cura al menos 1 PV", String(g4.h().pv));
  const g5 = nuevo(5);
  t(/descanso CORTO/.test(g5.E("descanso", { tipo: "largo", dados: [{ quien: "Hugo", cantidad: 1 }] })), "los dados no se gastan en un largo");
  const g6 = nuevo(5); g6.h().pv = 5; g6.h().condiciones.push("hemorragia");
  g6.E("descanso", { tipo: "corto", dados: [{ quien: "Hugo", cantidad: 1 }] });
  t(g6.h().pv === 5 && dgRestantes(g6.h()) === 5, "corto con hemorragia: no gasta dados");
  const gv = nuevo(5); delete gv.h().dg_gastados;
  t(dgRestantes(gv.h()) === 5 && caraDeGolpe(gv.h()) === 10, "partida antigua (sin campo): tiene todos los dados");
}

// --- convivencia: Canción de descanso (corto), pasar_tiempo (días)
{
  const p = nuevaPartida(); normalizarPartida(p);
  const E = (n: string, d: object): string => { try { return txt(ejecutar(n, d, p)); } catch (e) { return "ERROR: " + (e as Error).message; } };
  E("guardar_personaje", { don_arcano: false, nombre: "Lira", jugador: "Ana", raza: "Humano del Faro", clase: CAN, nivel: 4, pv_max: 30, ca: 13, atributos: ATRS, inventario: ["Zanfona"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 4, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"] });
  const h = p.personajes.Hugo as any; h.pv = 10;
  const r = fijos({ E }, [{ caras: 6, valor: 6 }, { caras: 8, valor: 6 }, { caras: 10, valor: 9 }], () => E("descanso", { tipo: "corto", dados: [{ quien: "Hugo", cantidad: 1 }] }));
  t(/Canción de descanso/.test(r) && /gasta 1 dado/.test(r) && h.pv > 10 && h.pv <= 40, "corto: la Canción y los dados se suman", r);
  h.pv = 19; h.dg_gastados = 0;
  fijos({ E }, [{ caras: 6, valor: 1 }, { caras: 8, valor: 1 }, { caras: 10, valor: 10 }, { caras: 10, valor: 10 }], () => E("descanso", { tipo: "corto", dados: [{ quien: "Hugo", cantidad: 2 }] }));
  t(h.pv <= 40, "convivencia: nunca pasa de pv_max", String(h.pv));
  // largo y luego pasar_tiempo el mismo día: no cura dos veces (ya está al tope; se baja y se comprueba que no hay curación ese día)
  h.pv = 40; h.dg_gastados = 4; E("descanso", { tipo: "largo" });
  const dgTrasLargo = dgGastados(h);
  h.pv = 20; // se hiere después del descanso, el mismo día
  const rt = E("pasar_tiempo", { dias: 1, calidad: "reposo", cita: "dormimos hasta tarde" });
  t(h.pv === 20 && /no cura otra vez/.test(rt), "pasar_tiempo el mismo día del largo: el reposo no cura de nuevo", `${h.pv} ${rt.slice(0, 200)}`);
  const rt2 = E("pasar_tiempo", { dias: 1, calidad: "reposo", cita: "descansamos otro día entero" });
  t(h.pv === 20 + 4 + 2 && dgGastados(h) < dgTrasLargo, "pasar_tiempo otro día: cura nivel + CON (6) y recupera dados", `${h.pv} ${rt2.slice(0, 200)}`);
  h.pv = 20; h.dg_gastados = 4; E("pasar_tiempo", { dias: 2, calidad: "esfuerzo", cita: "seguimos el camino" });
  t(h.pv === 20 && h.dg_gastados === 4, "esfuerzo: ni cura ni devuelve dados");
}

// --- prompt: el prompt fijo no crece más de ~150 caracteres y no queda la línea antigua
t(!/Un descanso no devuelve PV/.test(sistemaWeb()), "el texto antiguo «un descanso no devuelve PV» ya no está en el prompt");
t(sistemaWeb().length <= 67600, "prompt ≤ 67.600", String(sistemaWeb().length));
console.log(`${ok} ok, ${mal} fallas`);
