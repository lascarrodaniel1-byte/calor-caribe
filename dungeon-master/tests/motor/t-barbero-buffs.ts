// Barbero-Cirujano (docs/BALANCE.md §25.4; propuesta a confirmar): Cuidados de estado (limpia UN estado temporal de un aliado, 1 por descanso corto), Ungüentos (protección leve a un tipo
// para un aliado durante el combate siguiente; 1 por descanso corto, 2 desde nvl(7)), Cauterio y quemaduras (ventaja y +2 contra quemado y envenenado; la Brasa apaga el fuego) y Frío de quirófano
// que ralentiza (salvación de CON, CD 8 + competencia + su mejor atributo; 1 por descanso corto).
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { aplicarDanoAPersonaje, perfilDePersonaje, rasgosAutomaticos } from "../../src/rasgos.ts";
import { recursosDe } from "../../src/recursos.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { ayuda } from "../../src/ayuda.ts";
import { consultarReglas } from "../../src/prompt-web.ts";
import { normalizarTipo } from "../../src/danos.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
import { RAZAS, CLASES } from "../../src/mundo.ts";
import { ESTADOS_TEMPORALES } from "../../src/condiciones.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const dado = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));
const fijar = (...grupos: { caras: number; valor: number }[][]) => iniciarRegistroDados(grupos.flat());
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const BAR = "Barbero-Cirujano";
const ATRS = { fue: 10, des: 14, con: 12, int: 10, sab: 16, car: 10 }; // mejor atributo SAB +3; competencia +2 (nivel 3) → CD 13
function mk(o: { nivel?: number; combate?: boolean } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); delete p.reglas_armadura; /* reglas de armadura ANTIGUAS: partida empezada antes de la reforma (la reforma: t-armadura-*.ts) */ const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Vesa", jugador: "Ana", raza: "Humano del Faro", clase: BAR, nivel: o.nivel ?? nvl(2), pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Herramientas de cirujano"], dote: "Terco" });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"], dote: "Terco" });
  E("aparecer_criatura", { nombre: "Lobo de Ceniza" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
  if (o.combate) E("iniciativa", { participantes: ["Vesa", "Hugo", j.nombre] });
  return { p, E, j, v: () => p.personajes.Vesa as any, h: () => p.personajes.Hugo as any };
}
const usa = (m: any, recurso: string, extra: object = {}) => lanza(() => m.E("usar_recurso", { quien: "Vesa", recurso, ...extra }));

// ---- 0. Niveles y datos
{
  const m = mk({ nivel: nvl(2) - 1 });
  t(!recursosDe(m.v()).some((x) => /Cuidados|Ungüento|Frío/.test(x.def.nombre)), "por debajo del nivel nvl(2) no los tiene");
  const n = mk(); const rec = recursosDe(n.v()).map((x) => x.def.nombre);
  t(["Cuidados de estado", "Ungüento", "Frío de quirófano"].every((x) => rec.includes(x)), "desde nvl(2) tiene los tres usos", rec.join("|"));
  t(/Ungüento 1\/1/.test(fichaTexto(n.v())) && /Cuidados de estado 1\/1/.test(fichaTexto(n.v())), "la ficha los enseña");
  t(recursosDe(mk({ nivel: nvl(7) }).v()).find((x) => x.def.nombre === "Ungüento")!.max === 2 && recursosDe(mk({ nivel: nvl(7) - 1 }).v()).find((x) => x.def.nombre === "Ungüento")!.max === 1, "Ungüento: 2 usos desde nvl(7), 1 antes");
}

// ---- 1. Cuidados de estado
{
  const m = mk();
  m.E("condicion", { objetivo: "Hugo", accion: "aplicar", condicion: "quemado" }); m.E("condicion", { objetivo: "Hugo", accion: "aplicar", condicion: "ralentizado" }); m.E("condicion", { objetivo: "Hugo", accion: "aplicar", condicion: "maldito" });
  const r = usa(m, "Cuidados de estado", { objetivo: "Hugo", opcion: "ralentizado" });
  t(!/ERROR/.test(r) && !m.h().condiciones.some((x: string) => /ralentizado/.test(x)) && m.h().condiciones.some((x: string) => /quemado/.test(x)), "limpia UN estado (el elegido) y deja el otro", r.slice(0, 110));
  t(m.h().condiciones.some((x: string) => /maldito/.test(x)), "no toca la maldición");
  t(m.v().gastados?.["Cuidados de estado"] === 1, "gasta el uso");
  t(/ERROR/.test(usa(m, "Cuidados de estado", { objetivo: "Hugo" })), "no se repite hasta el descanso corto");
  m.E("descanso", { tipo: "corto" }); m.E("condicion", { objetivo: "Hugo", accion: "aplicar", condicion: "quemado" });
  const r2 = usa(m, "Cuidados de estado", { objetivo: "Hugo" });
  t(!r2.startsWith("ERROR") && !m.h().condiciones.some((x: string) => /quemado/.test(x)), "tras el descanso corto vuelve; sin elegir, limpia el primero", r2.slice(0, 80));
  const q = mk(); const lim = usa(q, "Cuidados de estado", { objetivo: "Hugo" });
  t(/ERROR/.test(lim) && !q.v().gastados?.["Cuidados de estado"], "sin ningún estado temporal no se gasta el uso", lim.slice(0, 80));
  t(/ERROR/.test(usa(q, "Cuidados de estado", {})), "pide objetivo");
  q.E("condicion", { objetivo: "Hugo", accion: "aplicar", condicion: "paralizado" });
  t(!q.p.estadosDano?.some((e: any) => e.inmuneHasta !== undefined), "no deja marcador de inmunidad");
  t(ESTADOS_TEMPORALES.length >= 9 && /ERROR/.test(usa(q, "Cuidados de estado", { objetivo: "Hugo", opcion: "dormido" })), "solo estados de la lista temporal");
}

// ---- 2. Ungüentos
{
  const m = mk();
  const r = usa(m, "Ungüento", { objetivo: "Hugo", opcion: "fuego" });
  t(!/ERROR/.test(r) && m.h().unguento?.tipo === "fuego", "prepara el ungüento para un aliado", r.slice(0, 100));
  t(perfilDePersonaje(m.h()).reduce?.some((x) => x.tipo === "fuego" && x.puntos === 2) && perfilDePersonaje(m.h()).ventajaEstado?.some((x) => x.tipo === "fuego"), "perfil: −2 por golpe y ventaja en el estado");
  t(aplicarDanoAPersonaje(m.h(), 8, normalizarTipo("fuego")).final === 6 && aplicarDanoAPersonaje(m.h(), 8, normalizarTipo("frío")).final === 8, "8 de fuego → 6; otros tipos, igual");
  t(aplicarDanoAPersonaje(m.p.personajes.Vesa, 8, normalizarTipo("fuego")).final === 8, "solo el aliado elegido");
  m.h().inventario.push("Cota de mallas ignífuga [O1]");
  t(aplicarDanoAPersonaje(m.h(), 8, normalizarTipo("fuego")).final === 4, "con resistencia completa no se acumula (8 → 4)");
  m.h().inventario.pop();
  t(/ERROR/.test(usa(m, "Ungüento", { objetivo: "Hugo", opcion: "fuego" })), "1 por descanso corto a su nivel");
  t(/ERROR/.test(usa(mk(), "Ungüento", { objetivo: "Hugo", opcion: "radiante" })), "solo fuego, frío, eléctrico, ácido, veneno y necrótico");
  // dura el combate siguiente y se apaga al terminarlo
  m.E("iniciativa", { participantes: ["Vesa", "Hugo", m.j.nombre] });
  t(m.h().unguento?.tipo === "fuego", "sigue durante el combate");
  m.E("terminar_combate", {});
  t(m.h().unguento === undefined, "terminar_combate lo apaga");
  const l = mk(); usa(l, "Ungüento", { objetivo: "Hugo", opcion: "frío" }); l.E("descanso", { tipo: "largo" });
  t(l.h().unguento === undefined, "un descanso largo sin usarlo también");
  const e = mk({ combate: true });
  t(/ERROR/.test(usa(e, "Ungüento", { objetivo: "Hugo", opcion: "fuego" })), "no se prepara en pleno combate");
  const dos = mk({ nivel: nvl(7) }); usa(dos, "Ungüento", { objetivo: "Hugo", opcion: "fuego" });
  t(!/ERROR/.test(usa(dos, "Ungüento", { objetivo: "Vesa", opcion: "frío" })) && dos.v().unguento?.tipo === "frío", "con 2 usos (nvl(7)) prepara otro para otro aliado");
}

// ---- 3. Cauterio y quemaduras
{
  // salvación del estado quemado del propio Barbero: ventaja y +2 (CD fija 13, tira DES)
  const m = mk({ combate: true });
  fijar(dado(20, 8, 8, 8, 8, 8, 8));
  const r = lanza(() => m.E("modificar_personaje", { nombre: "Vesa", pv_cambio: -5, tipo_dano: "fuego" })); liberarDados();
    t(/ventaja: Cauterio y quemaduras, \+2/.test(r), "su salvación contra el estado de fuego lleva «ventaja: Cauterio y quemaduras, +2»", r.slice(0, 200));
  const h = mk({ combate: true });
  fijar(dado(20, 8, 8, 8, 8)); const rh = lanza(() => h.E("modificar_personaje", { nombre: "Hugo", pv_cambio: -5, tipo_dano: "fuego" })); liberarDados();
  t(!/Cauterio/.test(rh), "otro personaje no lo tiene");
  // la Brasa cauterizadora apaga el fuego del objetivo
  const b = mk({ nivel: nvl(2) });
  b.v().magia = { maestria: "iniciado", escuelas: ["mente", "elemental"], hechizos: ["Adormecer el dolor", "Brasa cauterizadora", "Anestesia profunda", "Frío de quirófano"], atributo: "sab", calor: 0, aliento: 0, cordura: 0, anios_perdidos: 0, tramos_vejez: 0 };
  b.E("condicion", { objetivo: "Hugo", accion: "aplicar", condicion: "quemado (fuego: 3 asaltos)" });
  const hz = lanza(() => b.E("lanzar_hechizo", { lanzador: "Vesa", hechizo: "Brasa cauterizadora", objetivo: "Hugo" }));
  t(!b.h().condiciones.some((x: string) => /quemad/.test(x)) && /apaga el fuego/.test(hz), "la Brasa cauterizadora apaga el fuego del objetivo", hz.slice(0, 160));
}

// ---- 4. Frío de quirófano ralentiza
{
  const m = mk({ combate: true });
  fijar(dado(20, 4)); const r = usa(m, "Frío de quirófano", { objetivo: m.j.nombre }); liberarDados();
  t(!/ERROR/.test(r) && /CD 13/.test(r) && m.j.condiciones.some((x: string) => /ralentizado/.test(x)), "salvación fallada: ralentizado (CD 8 + competencia 2 + SAB 3 = 13)", r.slice(0, 160));
  t(m.v().gastados?.["Frío de quirófano"] === 1 && /ERROR/.test(usa(m, "Frío de quirófano", { objetivo: m.j.nombre })), "1 uso por descanso corto");
  m.E("descanso", { tipo: "corto" });
  const n = mk({ combate: true }); fijar(dado(20, 19)); const rs = usa(n, "Frío de quirófano", { objetivo: n.j.nombre }); liberarDados();
  t(!n.j.condiciones.some((x: string) => /ralentizado/.test(x)) && !/ERROR/.test(rs), "con la salvación superada no hay estado (pero se gasta el uso)", rs.slice(0, 80));
  t(/ERROR/.test(usa(mk({ combate: true }), "Frío de quirófano", { objetivo: "Hugo" })), "no se usa contra un aliado");
  t(/ERROR/.test(usa(mk({ combate: true }), "Frío de quirófano", {})), "pide objetivo");
  const sin = mk({ combate: true }); const ya = sin.j; ya.condiciones = ["ralentizado (frío: 2 asaltos)"];
  fijar(dado(20, 4)); const rr = usa(sin, "Frío de quirófano", { objetivo: ya.nombre }); liberarDados();
  t(/ya está ralentizado/.test(rr), "quien ya está ralentizado solo se renueva (no se acumula)", rr.slice(0, 120));
}

// ---- 5. Ficha, ayuda, reglas, partida antigua
{
  const m = mk();
  const auto = rasgosAutomaticos(m.v()).join(" | ");
  t(/Cuidados de estado/.test(auto) && /Cauterio y quemaduras/.test(auto), "rasgos automáticos del DM");
  t(/Cuidados de estado/.test(estadoParaDM(m.p)), "el estado del DM los trae");
  const cl = CLASES.find((c) => c.nombre === BAR)!.rasgos.join("|");
  t(/Cuidados de estado/.test(cl) && /Ungüentos/.test(cl) && /Cauterio y quemaduras/.test(cl) && /Frío ralentizador/.test(cl), "descripción de la clase (una línea)");
  const rg = consultarReglas("clase", "Barbero-Cirujano");
  t(/Cuidados de estado/.test(rg) && /Ungüentos/.test(rg) && /Cauterio y quemaduras/.test(rg), "consultar_reglas de la clase");
  const vieja = JSON.parse(JSON.stringify(m.p)); normalizarPartida(vieja);
  t(vieja.personajes.Vesa.unguento === undefined && recursosDe(vieja.personajes.Vesa).length >= 4, "partida antigua: sin el campo nuevo y con los usos libres");
  t(RAZAS.length > 0 && !!ayuda(m.p, "Vesa", "recurso", "Ungüento").cuerpo.join(" "), "ayuda pulsable del recurso");
}
console.log(`${ok} ok, ${mal} fallas`);
