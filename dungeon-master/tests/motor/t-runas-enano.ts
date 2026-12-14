// Enano de Karak-Dûm (docs/BALANCE.md §25; propuesta a confirmar): ventaja en Percepción y Sigilo y RUNAS DE FORJA (grabar_runa): 1 hora de reloj y 1 mena de hierro; 1 runa activa
// desde el nivel nvl(5) y 2 desde el nvl(9); en arma, un solo dado extra de 1d4 por golpe (fuego, frío, rayo, piedra) con su estado; en armadura, protección leve sin sumar a la completa.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { aplicarDanoAPersonaje, perfilDePersonaje, rasgosAutomaticos } from "../../src/rasgos.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { ayuda } from "../../src/ayuda.ts";
import { normalizarTipo } from "../../src/danos.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
import { runasMax, DADO_RUNA } from "../../src/runas_forja_base.ts";
import { RAZAS } from "../../src/mundo.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const dado = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));
const fijar = (...grupos: { caras: number; valor: number }[][]) => iniciarRegistroDados(grupos.flat());
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const ENA = "Enano de Karak-Dûm";
const ATRS = { fue: 16, des: 12, con: 14, int: 10, sab: 12, car: 9 }; // competencia +2 (nivel 7: +3) → CD de la runa 8 + comp + CON(+2)
function mk(o: { nivel?: number; inv?: string[]; combate?: boolean } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); delete p.reglas_armadura; /* reglas de armadura ANTIGUAS: partida empezada antes de la reforma (la reforma: t-armadura-*.ts) */ const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Durin", jugador: "Ana", raza: ENA, clase: "Mercenario del Cuervo", nivel: o.nivel ?? nvl(5), pv_max: 60, ca: 14, atributos: ATRS, inventario: o.inv ?? ["Hacha de guerra", "Espada larga", "Cota de mallas", "Mena de hierro (3)"] });
  E("aparecer_criatura", { nombre: "Lobo de Ceniza" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
  if (o.combate) E("iniciativa", { participantes: ["Durin", j.nombre] });
  p.reloj = { segundos: 8 * 3600 };
  return { p, E, j, d: () => p.personajes.Durin as any };
}

// ---- 1. Datos y niveles
t(runasMax(1) === 0 && runasMax(nvl(5) - 1) === 0 && runasMax(nvl(5)) === 1 && runasMax(nvl(9) - 1) === 1 && runasMax(nvl(9)) === 2 && DADO_RUNA === "1d4", "una runa desde nvl(5), dos desde nvl(9), dado 1d4", `${nvl(5)}/${nvl(9)}`);
t(/Ojo de minero/.test(RAZAS.find((r) => r.nombre === ENA)!.rasgos.join("|")) && /Runas de forja/.test(RAZAS.find((r) => r.nombre === ENA)!.rasgos.join("|")), "descripción de la raza: Ojo de minero y Runas de forja");

// ---- 2. Ventaja en Percepción y Sigilo
{
  const m = mk({ nivel: 1 });
  m.E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: ATRS, inventario: [], dote: "Terco" });
  const pr = (q: string, h: string, motivo: string) => { fijar(dado(20, 10, 10)); const r = lanza(() => m.E("prueba", { quien: q, habilidad: h, cd: 12, motivo })); liberarDados(); return r; };
  t(/ventaja: Ojo de minero/.test(pr("Durin", "percepcion", "oír un paso en el túnel")), "ventaja en Percepción (siempre)");
  t(/ventaja: Ojo de minero/.test(pr("Durin", "sigilo", "pasar entre los guardias")), "ventaja en Sigilo (siempre)");
  t(!/ventaja/.test(pr("Durin", "atletismo", "trepar")) && !/ventaja/.test(pr("Hugo", "percepcion", "oír un paso")), "no en otras habilidades ni en otras razas");
  t(rasgosAutomaticos(m.d()).some((x) => /Ojo de minero/.test(x)) && /Ojo de minero/.test(estadoParaDM(m.p)), "el DM lo ve entre los rasgos automáticos");
}

// ---- 3. Grabar: tiempo, material, niveles, límites
{
  const m = mk({ nivel: nvl(5) - 1 });
  t(/ERROR/.test(lanza(() => m.E("grabar_runa", { quien: "Durin", objeto: "Hacha de guerra", runa: "fuego" }))), "por debajo del nivel no sabe grabar");
}
{
  const m = mk(); const t0 = m.p.reloj.segundos;
  const r = lanza(() => m.E("grabar_runa", { quien: "Durin", objeto: "Hacha de guerra", runa: "fuego" }));
  t(!/ERROR/.test(r) && m.d().runas_forja?.length === 1 && m.p.reloj.segundos - t0 === 3600, "grabar: 1 hora de reloj y queda guardada la runa", r.slice(0, 100));
  t(m.d().inventario.includes("Mena de hierro (2)"), "gasta 1 mena de hierro (3 → 2)", m.d().inventario.join("|"));
  t(/Runas de forja 1\/1: runa de fuego en hacha de guerra/.test(fichaTexto(m.d())), "la ficha la muestra", (/Runas de forja[^\n]*/.exec(fichaTexto(m.d())) || [""])[0]);
  const r2 = lanza(() => m.E("grabar_runa", { quien: "Durin", objeto: "Espada larga", runa: "frio" }));
  t(/ERROR/.test(r2) && /1\/1/.test(r2), "con 1 runa activa no graba una segunda (hasta el nivel nvl(9))", r2.slice(0, 100));
  t(/ERROR/.test(lanza(() => m.E("grabar_runa", { quien: "Durin", objeto: "Hacha de guerra", runa: "frio" }))), "un objeto no lleva dos runas");
  m.E("grabar_runa", { quien: "Durin", objeto: "Hacha", accion: "quitar" });
  t(!m.d().runas_forja, "quitar la runa deja el hueco");
  const r3 = lanza(() => m.E("grabar_runa", { quien: "Durin", objeto: "Cota de mallas", runa: "piedra" }));
  t(/ERROR/.test(r3) && /no protege/.test(r3), "la piedra no se graba en armadura", r3.slice(0, 80));
  const r4 = lanza(() => m.E("grabar_runa", { quien: "Durin", objeto: "Cuchillo", runa: "fuego" }));
  t(/ERROR/.test(r4) && /no lleva/.test(r4), "el objeto debe estar en el inventario");
  const mm = mk({ inv: ["Hacha de guerra"] });
  t(/ERROR/.test(lanza(() => mm.E("grabar_runa", { quien: "Durin", objeto: "Hacha de guerra", runa: "fuego" }))) && /Falta material/.test(lanza(() => mm.E("grabar_runa", { quien: "Durin", objeto: "Hacha de guerra", runa: "fuego" }))), "sin mena de hierro no se graba");
  const mc = mk({ combate: true });
  t(/ERROR/.test(lanza(() => mc.E("grabar_runa", { quien: "Durin", objeto: "Hacha de guerra", runa: "fuego" }))), "no se graba en combate");
  const h = mk({ nivel: nvl(5) }); h.E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 9, pv_max: 20, ca: 12, atributos: ATRS, inventario: ["Espada larga", "Mena de hierro"], dote: "Terco" });
  t(/ERROR/.test(lanza(() => h.E("grabar_runa", { quien: "Hugo", objeto: "Espada larga", runa: "fuego" }))), "solo el Enano graba");
}
{
  const m = mk({ nivel: nvl(9) });
  m.E("grabar_runa", { quien: "Durin", objeto: "Hacha de guerra", runa: "fuego" });
  const r = lanza(() => m.E("grabar_runa", { quien: "Durin", objeto: "Cota de mallas", runa: "frio" }));
  t(!/ERROR/.test(r) && m.d().runas_forja.length === 2, "desde nvl(9) dos runas activas a la vez", r.slice(0, 80));
  t(/ERROR/.test(lanza(() => m.E("grabar_runa", { quien: "Durin", objeto: "Espada larga", runa: "rayo" }))), "pero no tres");
}

// ---- 4. La runa de ARMA en el golpe: +1d4, estado, un solo dado, sin runa no hay extra
{
  const golpe = (runa: string | undefined, o: { d20?: number[] } = {}) => {
    const m = mk({ combate: true }); if (runa) m.d().runas_forja = [{ objeto: "hacha de guerra", runa, arma: true }];
    fijar(dado(20, ...(o.d20 ?? [15, 10, 5])), dado(12, 6), dado(8, 6), dado(4, 3));
    const r = lanza(() => m.E("atacar", { atacante: "Durin", objeto: m.j.nombre, objetivo: m.j.nombre, arma: "Hacha de guerra", dano: "1d12+3", ca: 10 })); liberarDados();
    return { r, m, dano: m.j.pv_max - m.j.pv };
  };
  const sin = golpe(undefined);
  const f = golpe("fuego");
  t(f.dano - sin.dano === 3 && /Runa de fuego/.test(f.r), "runa de fuego: +1d4 (3) al golpe", `${sin.dano}→${f.dano}`);
  t(f.m.j.condiciones.some((x: string) => /quemado/.test(x)) && /CD 13/.test(f.r), "con la salvación fallada, «quemado» (CD 8 + competencia 3 + CON 2 = 13)", f.m.j.condiciones.join("|"));
  const fr = golpe("frio");
  t(/Runa de frío/.test(fr.r) && fr.m.j.condiciones.some((x: string) => /ralentizado|paralizado/.test(x)), "runa de frío: ralentizado", fr.m.j.condiciones.join("|"));
  const ra = golpe("rayo");
  t(/Runa de rayo/.test(ra.r) && ra.m.j.condiciones.some((x: string) => /ralentizado|paralizado/.test(x)), "runa de rayo: ralentizado o paralizado breve", ra.m.j.condiciones.join("|"));
  const pi = golpe("piedra");
  t(/Runa de piedra/.test(pi.r) && pi.m.j.condiciones.some((x: string) => /derribado/.test(x)), "runa de piedra: derribado", pi.m.j.condiciones.join("|"));
  t(f.r.split("Runa de fuego").length === 3 || (f.r.match(/⚒/g) ?? []).length === 1, "un solo dado extra por golpe");
  // dos runas en la misma arma (forzado en la ficha): solo cuenta la primera
  const m2 = mk({ nivel: nvl(9), combate: true }); m2.d().runas_forja = [{ objeto: "hacha de guerra", runa: "fuego", arma: true }, { objeto: "hacha de guerra", runa: "frio", arma: true }];
  fijar(dado(20, 15, 10, 5), dado(12, 6), dado(4, 3, 4)); const r2 = lanza(() => m2.E("atacar", { atacante: "Durin", objetivo: m2.j.nombre, arma: "Hacha de guerra", dano: "1d12+3", ca: 10 })); liberarDados();
  t((r2.match(/⚒/g) ?? []).length === 1 && !/Runa de frío/.test(r2), "dos runas en la misma arma no se acumulan (solo la primera)");
  // otra arma sin runa: sin extra
  const m3 = mk({ combate: true }); m3.d().runas_forja = [{ objeto: "hacha de guerra", runa: "fuego", arma: true }];
  fijar(dado(20, 15, 10, 5), dado(8, 6)); const r3 = lanza(() => m3.E("atacar", { atacante: "Durin", objetivo: m3.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10 })); liberarDados();
  t(!/⚒/.test(r3), "una arma sin runa no suma nada");
  // si el arma ya no está en el inventario, la runa no vale
  const m4 = mk({ combate: true }); m4.d().runas_forja = [{ objeto: "hacha de guerra", runa: "fuego", arma: true }]; m4.d().inventario = ["Espada larga"];
  t(!/⚒/.test(lanza(() => m4.E("atacar", { atacante: "Durin", objetivo: m4.j.nombre, arma: "Hacha de guerra", dano: "1d12+3", ca: 10 }))), "sin el arma en el inventario la runa no cuenta");
}

// ---- 5. La runa de ARMADURA: protección leve (−2 y ventaja en el estado), sin sumar a la completa
{
  const m = mk({ nivel: nvl(5) }); m.d().runas_forja = [{ objeto: "cota de mallas", runa: "fuego", arma: false }];
  const pf = perfilDePersonaje(m.d());
  t(pf.reduce?.some((x) => x.tipo === "fuego" && x.puntos === 2) && pf.ventajaEstado?.some((x) => x.tipo === "fuego"), "perfil: −2 al fuego y ventaja en el estado");
  t(aplicarDanoAPersonaje(m.d(), 8, normalizarTipo("fuego")).final === 6, "8 de fuego → 6", String(aplicarDanoAPersonaje(m.d(), 8, normalizarTipo("fuego")).final));
  t(aplicarDanoAPersonaje(m.d(), 8, normalizarTipo("frío")).final === 8, "no protege de otros tipos");
  m.d().inventario.push("Escudo ignífugo");
  // con resistencia completa (cota ignífuga [O1]) no se acumula: manda la completa
  m.d().inventario.push("Cota de mallas ignífuga [O1]");
  const r = aplicarDanoAPersonaje(m.d(), 8, normalizarTipo("fuego"));
  t(r.final === 4, "con resistencia completa al fuego no se acumula la leve (8 → 4)", String(r.final));
  const q = mk({ nivel: nvl(5) - 1 }); q.d().runas_forja = [{ objeto: "cota de mallas", runa: "fuego", arma: false }];
  t(!perfilDePersonaje(q.d()).reduce?.length, "bajo el nivel, una runa heredada no protege");
}

// ---- 6. Retrocompatibilidad, ayuda y reglas
{
  const m = mk();
  t(m.d().runas_forja === undefined && !/Runas de forja \d/.test(fichaTexto(m.d())) || /Runas de forja 0\/1/.test(fichaTexto(m.d())), "partida antigua sin el campo: carga y la ficha dice 0/1");
  const vieja = JSON.parse(JSON.stringify(m.p)); delete vieja.personajes.Durin.runas_forja; normalizarPartida(vieja);
  t(perfilDePersonaje(vieja.personajes.Durin).reduce === undefined, "sin runas, sin protección extra");
  m.E("grabar_runa", { quien: "Durin", objeto: "Hacha de guerra", runa: "fuego" });
  m.E("guardar_personaje", { don_arcano: false, nombre: "Durin", jugador: "Ana", raza: ENA, clase: "Mercenario del Cuervo", nivel: nvl(5), pv_max: 60, ca: 14, atributos: ATRS, inventario: m.d().inventario });
  t(m.d().runas_forja?.length === 1, "volver a guardar la ficha conserva las runas");
  const ay = ayuda(m.p, "Durin", "raza", ENA).cuerpo.join(" ");
  t(/Ojo de minero/.test(ay) && /Runas de forja/.test(ay), "la ayuda de la raza muestra los rasgos nuevos", ay.slice(0, 80));
  t(/grabar_runa/.test(rasgosAutomaticos(m.d()).join("|")), "rasgos automáticos: grabar_runa");
}
console.log(`${ok} ok, ${mal} fallas`);
