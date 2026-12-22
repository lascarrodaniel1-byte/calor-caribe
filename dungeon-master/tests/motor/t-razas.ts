// Reglas de raza nuevas (src/razas_reglas.ts, src/varg.ts, docs/RAZAS.md, BALANCE §42; PROPUESTA A CONFIRMAR): interruptor por partida `reglas_razas`.
// Varg: Mordisco con hemorragia, Furia de la luna que escala, Lamer heridas, Pelaje de invierno y rastreo. Tritón: +2 CON, +1 FUE, −1 CAR.
// Sin el interruptor, las dos razas son idénticas a las de siempre. Dados fijos: nada depende del azar.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { recursosDe } from "../../src/recursos.ts";
import { RAZAS } from "../../src/mundo.ts";
import { DATOS_FORMULARIO, finales, pvIniciales, textoFicha } from "../../src/formulario.ts";
import { perfilDePersonaje } from "../../src/rasgos.ts";
import { aplicarDano } from "../../src/danos.ts";
import { ayuda } from "../../src/ayuda.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
import { consultarReglas } from "../../src/prompt-web.ts";
import { VERSION_REGLAS_RAZAS, bonoFuriaLuna, usosFuriaLuna, reglasRazasNuevas } from "../../src/razas_reglas.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const dado = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));
const fijar = (...g: { caras: number; valor: number }[][]) => iniciarRegistroDados(g.flat());
const ATRS = { fue: 16, des: 12, con: 14, int: 10, sab: 12, car: 8 };

/** Partida con un Varg (nuevo o de una partida empezada antes) y un Lobo de Ceniza o lo que se pida, en combate. */
function mk(o: { nuevas?: boolean; nivel?: number; criatura?: string; combate?: boolean; raza?: string } = {}) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (o.nuevas === false) delete p.reglas_razas;
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Lobo", jugador: "Ana", raza: o.raza ?? "Varg", clase: "Mercenario del Cuervo", nivel: o.nivel ?? 1, pv_max: 40, ca: 14, atributos: ATRS, inventario: ["Espada larga"] });
  E("aparecer_criatura", { nombre: o.criatura ?? "Lobo de Ceniza" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
  if (o.combate !== false) E("iniciativa", { participantes: ["Lobo", j.nombre] });
  return { p, E, j, v: () => p.personajes.Lobo as any };
}
type M = ReturnType<typeof mk>;
/** Un Mordisco: d20 de ataque (y el de la salvación del objetivo) y d6 de daño fijos. */
function muerde(m: M, d20: number, sal: number, d6 = 4) {
  fijar(dado(20, d20, sal, sal), dado(6, d6)); // el segundo d20 sobrante cubre una tirada interna de nervios que a veces se come uno
  const r = lanza(() => m.E("atacar", { atacante: "Lobo", objetivo: m.j.nombre, arma: "Mordisco" })); liberarDados();
  return r;
}
const sangra = (m: M) => (m.j.condiciones ?? []).some((c: string) => /^hemorragia/i.test(c));

// ---- 1. Interruptor
{ const n = nuevaPartida();
  t(n.reglas_razas === VERSION_REGLAS_RAZAS && VERSION_REGLAS_RAZAS === 3 && reglasRazasNuevas(n) && !reglasRazasNuevas({}), "nuevaPartida escribe reglas_razas: 3 (versión 1: Varg y Tritón; 2: además el Enano; 3: además Elfo y Nacido Pálido); una partida sin él no lo tiene");
  const m = mk();
  t(m.v().reglas_razas === 3, "el personaje hereda el interruptor de su partida al crearse");
  const v = mk({ nuevas: false });
  t(v.v().reglas_razas === undefined, "una partida empezada antes: su personaje no lo recibe");
  const copia = JSON.parse(JSON.stringify(v.p)); normalizarPartida(copia);
  t(copia.reglas_razas === undefined && copia.personajes.Lobo.reglas_razas === undefined, "normalizarPartida nunca lo activa en una partida antigua");
  const copia2 = JSON.parse(JSON.stringify(m.p)); normalizarPartida(copia2);
  t(copia2.reglas_razas === 3 && copia2.personajes.Lobo.reglas_razas === 3, "y en una partida nueva sigue ahí tras guardar y cargar");
  m.E("guardar_personaje", { don_arcano: false, nombre: "Lobo", jugador: "Ana", raza: "Varg", clase: "Mercenario del Cuervo", nivel: 2, pv_max: 40, ca: 14, atributos: ATRS, inventario: ["Espada larga"] });
  t(m.v().reglas_razas === 3, "volver a guardar la ficha conserva el interruptor del personaje");
  v.E("guardar_personaje", { don_arcano: false, nombre: "Lobo", jugador: "Ana", raza: "Varg", clase: "Mercenario del Cuervo", nivel: 2, pv_max: 40, ca: 14, atributos: ATRS, inventario: ["Espada larga"] });
  t(v.v().reglas_razas === undefined, "y el de una partida antigua sigue sin él");
}

// ---- 2. SIN interruptor: el Varg es idéntico a hoy
{
  const v = mk({ nuevas: false, nivel: 9 });
  const rec = recursosDe(v.v()).filter((x) => /luna|Lamer/.test(x.def.nombre)).map((x) => `${x.def.nombre}:${x.max}`).join(",");
  t(rec === "Furia de la luna:1", "sin interruptor: solo Furia de la luna, 1 uso aunque sea nivel 9, y sin Lamer heridas", rec);
  t(/ERROR/.test(lanza(() => v.E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" }))), "sin interruptor, Lamer heridas no existe");
  v.E("usar_recurso", { quien: "Lobo", recurso: "Furia de la luna" });
  const r = muerde(v, 17, 1);
  t(/Furia de la luna: \+2 al daño/.test(r) && !/Furia de la luna: \+3/.test(r), "sin interruptor, la Furia de la luna sigue en +2 también en el nivel 9", r.slice(0, 160));
  t(!sangra(v) && !/Mordisco de Lobo/.test(r), "sin interruptor, el Mordisco no deja hemorragia aunque la salvación falle");
  t(perfilDePersonaje(v.v()).resiste.every((x) => x.tipo !== "frío"), "sin interruptor, el Varg no resiste el frío");
  t(aplicarDano({ objetivo: perfilDePersonaje(v.v()), cantidad: 10, tipo: "frío" }).final === 10, "y recibe el frío entero");
  const pr = lanza(() => v.E("prueba", { quien: "Lobo", habilidad: "supervivencia", cd: 5, motivo: "sigue el rastro del ciervo" }));
  t(!/\(ventaja/.test(pr) && !/Rastro fresco/.test(pr), "sin interruptor, Supervivencia al rastrear sin ventaja ni nota", pr.slice(0, 160));
  const po = lanza(() => v.E("prueba", { quien: "Lobo", habilidad: "percepcion", cd: 5, motivo: "huele el rastro" }));
  t(/\(ventaja/.test(po) && !/Rastro fresco/.test(po), "el Olfato de lobo de siempre da ventaja en Percepción y sin nota", po.slice(0, 160));
  const varg = RAZAS.find((x) => x.nombre === "Varg")!;
  t(varg.atributos === "+2 FUE, +1 CON" && varg.rasgos.length === 4 && /Furia de la luna: una vez por descanso largo, \+2 al daño/.test(varg.rasgos[3]), "mundo.ts: el Varg no cambia (el texto de siempre)");
  t(/Olfato de lobo/.test(ayuda(v.p, "Lobo", "raza", "Varg").cuerpo.join(" ")) && !/Lamer heridas|Pelaje/.test(ayuda(v.p, "Lobo", "raza", "Varg").cuerpo.join(" ")), "la ayuda de la raza de una partida antigua no habla de lo nuevo");
}

// ---- 3. Mordisco con hemorragia
{
  const m = mk();
  const r = muerde(m, 17, 1);
  t(sangra(m) && /Mordisco de Lobo/.test(r) && /hemorragia/.test(r), "con interruptor: el Mordisco que hiere y falla la salvación deja hemorragia", r.slice(-220));
  const cd = 8 + 2 + 3; // 8 + competencia (nivel 1) + mod. FUE (16)
  t(new RegExp(`CD ${cd}\\b`).test(r), `la CD es 8 + competencia + mod. FUE = ${cd}`, r.slice(-200));
  const m2 = mk();
  const r2 = muerde(m2, 17, 20);
  t(!sangra(m2) && /aguanta/.test(r2), "con la salvación superada no sangra", r2.slice(-200));
  const m3 = mk();
  const r3 = muerde(m3, 2, 1);
  t(!sangra(m3) && !/Mordisco de Lobo/.test(r3), "si el Mordisco falla, ni salvación ni hemorragia");
  // la hemorragia es la de siempre: −1 PV por asalto a una criatura
  const pv0 = m.j.pv;
  m.E("siguiente_asalto", {});
  t(m.j.pv === pv0 - 1, "la hemorragia quita 1 PV por asalto como siempre", `${pv0} → ${m.j.pv}`);
  // no repite si ya sangra
  fijar(dado(20, 17, 1, 1), dado(6, 4));
  const r4 = lanza(() => m.E("atacar", { atacante: "Lobo", objetivo: m.j.nombre, arma: "Mordisco" })); liberarDados();
  t(/ya sangra/.test(r4) && (m.j.condiciones as string[]).filter((c) => /^hemorragia/i.test(c)).length === 1, "si ya sangra, no abre otra", r4.slice(-120));
  // objetivo sin sangre
  const h = mk({ criatura: "Hambriento" });
  const r5 = muerde(h, 19, 1);
  t(!sangra(h) && !/Mordisco de Lobo/.test(r5), "un no-muerto (Hambriento) no sangra: ni salvación ni hemorragia", r5.slice(-160));
  // otra arma del Varg no sangra
  const e = mk();
  fijar(dado(20, 17, 1), dado(8, 5));
  const r6 = lanza(() => e.E("atacar", { atacante: "Lobo", objetivo: e.j.nombre, arma: "Espada larga", dano: "1d8+3" })); liberarDados();
  t(!sangra(e) && !/Mordisco de Lobo/.test(r6), "la espada no abre hemorragia: solo el Mordisco");
  // contra un PJ
  const pj = mk();
  pj.E("guardar_personaje", { don_arcano: false, nombre: "Rival", jugador: "Rai", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 30, ca: 10, atributos: { ...ATRS, con: 8 }, inventario: ["Daga"], dote: "Terco" });
  pj.E("iniciativa", { participantes: ["Lobo", "Rival"] });
  fijar(dado(20, 17, 1, 1), dado(6, 4));
  lanza(() => pj.E("atacar", { atacante: "Lobo", objetivo: "Rival", arma: "Mordisco" })); liberarDados();
  t((pj.p.personajes.Rival as any).condiciones.some((c: string) => /^hemorragia/i.test(c)), "contra un personaje también: queda con el estado «hemorragia»");
  // el Mordisco del Nacido Pálido y el Tiburón no lo hacen
  const np = mk({ raza: "Nacido Pálido" });
  const rn = (() => { fijar(dado(20, 17, 1, 1), dado(6, 4)); const r = lanza(() => np.E("atacar", { atacante: "Lobo", objetivo: np.j.nombre, arma: "Mordisco" })); liberarDados(); return r; })();
  t(!sangra(np) && !/Mordisco de Lobo/.test(rn), "el Mordisco de otra raza no sangra");
}

// ---- 4. Furia de la luna: +2 / +3 / +4 y usos 1 / 2
{
  t(bonoFuriaLuna({ nivel: 1, reglas_razas: 1 }) === 2 && bonoFuriaLuna({ nivel: 8, reglas_razas: 1 }) === 2 && bonoFuriaLuna({ nivel: 9, reglas_razas: 1 }) === 3 && bonoFuriaLuna({ nivel: 12, reglas_razas: 1 }) === 3 && bonoFuriaLuna({ nivel: 13, reglas_razas: 1 }) === 4 && bonoFuriaLuna({ nivel: 20, reglas_razas: 1 }) === 4, "bono por nivel real: +2, +3 desde el 9, +4 desde el 13");
  t(bonoFuriaLuna({ nivel: 13 }) === 2, "sin interruptor, siempre +2");
  t(usosFuriaLuna({ nivel: 4 }) === 1 && usosFuriaLuna({ nivel: 5 }) === 2, "usos: 1 hasta el nivel 4, 2 desde el 5");
  for (const [nivel, bono, usos] of [[1, 2, 1], [4, 2, 1], [5, 2, 2], [9, 3, 2], [13, 4, 2]] as const) {
    const m = mk({ nivel });
    const rec = recursosDe(m.v()).find((x) => x.def.nombre === "Furia de la luna")!;
    t(rec.max === usos, `nivel ${nivel}: ${usos} uso(s) de Furia de la luna`, String(rec.max));
    const a = lanza(() => m.E("usar_recurso", { quien: "Lobo", recurso: "Furia de la luna" }));
    t(new RegExp(`\\+${bono} al daño`).test(a) && m.v().luna === 10, `nivel ${nivel}: la Furia de la luna da +${bono} y dura 1 minuto (10 asaltos)`, a.slice(0, 120));
    const r = muerde(m, 17, 20, 3); // d6 = 3, FUE +3 se suma aparte; el mordisco lleva 1d6+3
    t(new RegExp(`Furia de la luna: \\+${bono} al daño`).test(r), `nivel ${nivel}: el ataque cuerpo a cuerpo suma +${bono}`, r.slice(0, 140));
    if (usos === 2) {
      m.E("siguiente_asalto", {}); m.v().luna = 0;
      const b = lanza(() => m.E("usar_recurso", { quien: "Lobo", recurso: "Furia de la luna" }));
      const c = lanza(() => m.E("usar_recurso", { quien: "Lobo", recurso: "Furia de la luna" }));
      t(!/ERROR/.test(b) && /ERROR/.test(c) && /ya gastó/.test(c), `nivel ${nivel}: el segundo uso vale y el tercero no`, c.slice(0, 100));
    }
  }
  // el daño sube de verdad: mismo golpe en nivel 9 con y sin Furia
  const m = mk({ nivel: 9 });
  const sin = (() => { const antes = m.j.pv; muerde(m, 17, 20, 3); return antes - m.j.pv; })();
  m.E("siguiente_asalto", {});
  m.E("usar_recurso", { quien: "Lobo", recurso: "Furia de la luna" });
  const con = (() => { const antes = m.j.pv; muerde(m, 17, 20, 3); return antes - m.j.pv; })();
  t(con - sin === 3, "nivel 9: el golpe con Furia hace 3 de daño más que sin ella", `${sin} → ${con}`);
  // descanso largo devuelve los 2 usos
  const d = mk({ nivel: 5, combate: false });
  d.E("usar_recurso", { quien: "Lobo", recurso: "Furia de la luna" }); d.v().luna = 0; d.E("usar_recurso", { quien: "Lobo", recurso: "Furia de la luna" });
  d.E("descanso", { tipo: "largo" });
  t(recursosDe(d.v()).find((x) => x.def.nombre === "Furia de la luna")!.gastados === 0, "el descanso largo recupera sus dos usos");
}

// ---- 5. Lamer heridas
{
  const m = mk({ nivel: 5, combate: false });
  m.v().pv = 10;
  fijar(dado(8, 5));
  const r = lanza(() => m.E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" })); liberarDados();
  const cura = 5 + 2 + Math.floor(5 / 2); // 1d8 [5] + mod. CON (14: +2) + nivel/2 (5/2 = 2)
  t(!/ERROR/.test(r) && m.v().pv === 10 + cura && /Lamer heridas|lame sus heridas/.test(r), `cura 1d8 + CON + nivel/2: ${cura} PV`, `${m.v().pv} ${r.slice(0, 120)}`);
  t(m.v().gastados?.["Lamer heridas"] === 1 && /Quedan 0\/1/.test(r), "gasta su uso (1 por descanso corto)");
  m.v().pv = 10;
  t(/ERROR/.test(lanza(() => m.E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" }))) && m.v().pv === 10, "sin uso no cura");
  m.E("descanso", { tipo: "corto" });
  t(recursosDe(m.v()).find((x) => x.def.nombre === "Lamer heridas")!.gastados === 0, "se recupera con el descanso corto");
  fijar(dado(8, 1));
  const r2 = lanza(() => m.E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" })); liberarDados();
  t(m.v().pv === 10 + 1 + 2 + 2, "se puede volver a usar tras el descanso corto", r2.slice(0, 80));
  // cierra su hemorragia
  const b = mk({ nivel: 1, combate: false });
  b.v().pv = 20; b.v().condiciones.push("hemorragia");
  fijar(dado(8, 4));
  const rb = lanza(() => b.E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" })); liberarDados();
  t(!b.v().condiciones.some((c: string) => /^hemorragia/i.test(c)) && /hemorragia se cierra/.test(rb), "cierra su propia hemorragia", rb.slice(0, 160));
  // sano y sin hemorragia: no se gasta
  const s = mk({ nivel: 1, combate: false });
  const rs = lanza(() => s.E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" }));
  t(/ERROR/.test(rs) && !s.v().gastados?.["Lamer heridas"], "sano y sin hemorragia: error claro y no gasta el uso", rs.slice(0, 120));
  // incapacitado
  const i = mk({ nivel: 1, combate: false });
  i.v().pv = 10; i.v().condiciones.push("aturdido");
  t(/ERROR/.test(lanza(() => i.E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" }))) && i.v().pv === 10, "incapacitado no puede lamerse las heridas");
  // acción adicional: solo una por asalto, en combate
  const c = mk({ nivel: 1 });
  c.v().pv = 10;
  const a1 = lanza(() => c.E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" }));
  const a2 = lanza(() => c.E("usar_recurso", { quien: "Lobo", recurso: "Furia de la luna" }));
  t(!/ERROR/.test(a1) && !/ERROR/.test(a2) && !/acción adicional/.test(a2), "Furia de la luna no es acción adicional y vale en el mismo asalto");
  c.E("siguiente_asalto", {}); c.v().pv = 10; c.v().gastados = {};
  c.E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" });
  t(c.p.combate?.turnos?.["Lobo"]?.adicional === "Lamer heridas", "es una acción adicional (lo anota en el turno)");
  // otras razas no lo tienen
  const o = mk({ raza: "Cenizo", combate: false });
  t(/ERROR/.test(lanza(() => o.E("usar_recurso", { quien: "Lobo", recurso: "Lamer heridas" }))), "otra raza no tiene Lamer heridas");
}

// ---- 6. Pelaje de invierno
{
  const m = mk();
  const perfil = perfilDePersonaje(m.v());
  t(perfil.resiste.some((x) => x.tipo === "frío" && /Pelaje de invierno/.test(x.motivo)), "con interruptor el Varg resiste el frío (Pelaje de invierno)");
  const r = aplicarDano({ objetivo: perfil, cantidad: 10, tipo: "frío" });
  t(r.final === 5, "recibe la mitad del daño de frío", String(r.final));
  const rm = aplicarDano({ objetivo: perfil, cantidad: 10, tipo: "frío", fuente: { magico: true } });
  t(rm.final === 5, "también si es frío mágico", String(rm.final));
  t(aplicarDano({ objetivo: perfil, cantidad: 10, tipo: "fuego" }).final === 10, "no resiste el fuego");
  const pv0 = m.v().pv;
  fijar(dado(20, 20, 20, 20, 20)); m.E("modificar_personaje", { nombre: "Lobo", pv_cambio: -10, tipo_dano: "frío" }); liberarDados();
  t(pv0 - m.v().pv === 5, "modificar_personaje con tipo_dano «frío» le quita la mitad", `${pv0} → ${m.v().pv}`);
  t(perfilDePersonaje(mk({ raza: "Humano del Faro" }).v()).resiste.every((x) => x.tipo !== "frío"), "otra raza (Humano) no lo resiste");
}

// ---- 7. Rastreo
{
  const m = mk({ combate: false });
  const ventaja = (motivo: string, hab = "supervivencia") => lanza(() => m.E("prueba", { quien: "Lobo", habilidad: hab, cd: 1, motivo }));
  const a = ventaja("sigue el rastro de los bandidos por el bosque");
  t(/\(ventaja/.test(a), "Supervivencia al seguir un rastro: ventaja", a.slice(0, 150));
  t(/Rastro fresco/.test(a) && /hace menos de un día/.test(a) && /cuántos eran/.test(a) && /sangraba/.test(a), "y deja la nota «Rastro fresco» para el DM", a.slice(-260));
  const b = ventaja("busca huellas en el barro");
  t(/\(ventaja/.test(b), "también con «huellas»");
  const c = ventaja("cruza el pantano sin perderse");
  t(!/\(ventaja/.test(c) && !/Rastro fresco/.test(c), "sin motivo de rastreo, Supervivencia sin ventaja ni nota", c.slice(0, 150));
  const c2 = ventaja("consigue el permiso de caza");
  t(!/\(ventaja/.test(c2), "«consigue» no cuenta como seguir (nada de falsos positivos por «segui»)");
  const d = ventaja("huele el rastro del herido", "percepcion");
  t(/\(ventaja/.test(d) && /Rastro fresco/.test(d), "Percepción por olfato: ventaja y nota", d.slice(-200));
  const e = ventaja("vigila la puerta", "percepcion");
  t(!/\(ventaja/.test(e) && !/Rastro fresco/.test(e), "Percepción sin olfato: ni ventaja ni nota");
  const f = lanza(() => m.E("prueba", { quien: "Lobo", habilidad: "supervivencia", cd: 35, motivo: "sigue el rastro" }));
  t(/FALLO/.test(f) && !/Rastro fresco/.test(f), "si la prueba falla, no hay pista (ni nota)", f.slice(-120));
  const h = mk({ raza: "Humano del Faro", combate: false });
  const g = lanza(() => h.E("prueba", { quien: "Lobo", habilidad: "supervivencia", cd: 1, motivo: "sigue el rastro" }));
  t(!/\(ventaja/.test(g) && !/Rastro fresco/.test(g), "otra raza no tiene el rastreo", g.slice(0, 120));
}

// ---- 8. Tritón: +2 CON, +1 FUE, −1 CAR (propuesta a confirmar), solo con interruptor
{
  const r = RAZAS.find((x) => x.nombre === "Tritón de las Mareas")!;
  t(r.atributos === "+2 CON, +2 FUE, −1 CAR", "mundo.ts: el Tritón sigue con el texto de siempre (sin interruptor)", r.atributos);
  const f: any = { nombre: "Brunilda", jugador: "Ana", genero: "Femenino", raza: "Tritón de las Mareas", clase: "Mercenario del Cuervo", veterania: "curtido", personalidad: ["temerario"], base: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, metodo: "estandar", subespecie: "orca", trasfondo: "Hija del estuario, cargadora de redes y sal.", extra: "" };
  const v = finales(f), n = finales(f, true);
  t(v.fue === 17 && v.con === 15 && v.car === 7, "sin interruptor: FUE 17, CON 15, CAR 7 (como siempre)", JSON.stringify(v));
  t(n.fue === 16 && n.con === 15 && n.car === 7 && n.des === 14, "con interruptor: FUE 16 (+1), CON 15 (+2), CAR 7 (−1)", JSON.stringify(n));
  t(pvIniciales(f, true) === pvIniciales(f) && /FUE 16 \(\+3\)/.test(textoFicha(f, false, true)) && /\(\+2 CON, \+1 FUE, −1 CAR\)/.test(textoFicha(f, false, true)), "el mensaje de la ficha de una partida nueva trae +2 CON, +1 FUE, −1 CAR y FUE 16");
  t(/FUE 17 \(\+3\)/.test(textoFicha(f)) && /\(\+2 CON, \+2 FUE, −1 CAR\)/.test(textoFicha(f)) && /\(\+2 CON, \+2 FUE, −1 CAR\)/.test(textoFicha(f, true)), "y el de una partida antigua (o con solo la reforma de armaduras) sigue con +2 FUE");
  const df = DATOS_FORMULARIO.razas.find((x) => x.nombre === r.nombre)!;
  t(df.bonos === "+2 CON, +2 FUE, −1 CAR" && df.valores.fue === 2 && df.bonosNuevos === "+2 CON, +1 FUE, −1 CAR" && df.valoresNuevos.fue === 1 && df.valoresNuevos.con === 2 && df.valoresNuevos.car === -1, "el formulario de la página lleva los dos bonos");
  const dh = DATOS_FORMULARIO.razas.find((x) => x.nombre === "Humano del Faro")!;
  t(dh.bonosNuevos === dh.bonos && JSON.stringify(dh.valoresNuevos) === JSON.stringify(dh.valores), "las demás razas no cambian en el formulario");
  const dv = DATOS_FORMULARIO.razas.find((x) => x.nombre === "Varg")!;
  t(dv.bonosNuevos === "+2 FUE, +1 CON" && dv.rasgosNuevos.length === 7 && dv.rasgosNuevos.some((x: string) => /Lamer heridas/.test(x)) && dv.rasgos.length === 4, "el formulario enseña los rasgos nuevos del Varg y los de siempre");
  const P = mk({ raza: "Tritón de las Mareas", combate: false });
  t(/\+2 CON, \+1 FUE, −1 CAR/.test(ayuda(P.p, "Lobo", "raza", "Tritón de las Mareas").cuerpo.join(" ")), "la ayuda de la raza de una partida nueva dice +1 FUE");
  const A = mk({ nuevas: false, raza: "Tritón de las Mareas", combate: false });
  t(/\+2 CON, \+2 FUE, −1 CAR/.test(ayuda(A.p, "Lobo", "raza", "Tritón de las Mareas").cuerpo.join(" ")) && !/\+1 FUE/.test(ayuda(A.p, "Lobo", "raza", "Tritón de las Mareas").cuerpo.join(" ")), "la de una partida antigua, +2 FUE");
  // un Tritón ya guardado no se recalcula
  const copia = JSON.parse(JSON.stringify(A.p)); normalizarPartida(copia);
  t(JSON.stringify(copia.personajes.Lobo.atributos) === JSON.stringify(ATRS), "un Tritón ya creado conserva sus atributos al cargar");
  const copiaN = JSON.parse(JSON.stringify(P.p)); normalizarPartida(copiaN);
  t(JSON.stringify(copiaN.personajes.Lobo.atributos) === JSON.stringify(ATRS), "también el de una partida nueva (los atributos se guardan ya sumados)");
  // lo demás del Tritón no cambia
  t(r.rasgos.some((x) => /Resistencia al daño de frío/.test(x)) && r.rasgos.some((x) => /\+1 \(\+2 en tormenta\) a ataques, pruebas y salvaciones/.test(x)) && r.rasgos.some((x) => /Piel que pide agua/.test(x)), "no cambian la lluvia, la sed ni la resistencia al frío");
}

// ---- 8b. Enano de Karak-Dûm: +2 FUE, +1 SAB desde la versión 2 de reglas_razas (decisión del usuario); versión 1 y sin interruptor, +2 CON, +1 FUE
{
  const r = RAZAS.find((x) => x.nombre === "Enano de Karak-Dûm")!;
  t(r.atributos === "+2 CON, +1 FUE", "mundo.ts: el Enano conserva el texto de siempre", r.atributos);
  const f: any = { nombre: "Durin", jugador: "Ana", genero: "Masculino", raza: "Enano de Karak-Dûm", clase: "Mercenario del Cuervo", veterania: "curtido", personalidad: ["temerario"], base: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, metodo: "estandar", trasfondo: "Hijo de la fortaleza silente, huyó de los golpes tras la puerta sellada.", extra: "" };
  const sin = finales(f), v1 = finales(f, 1), v2 = finales(f, 2), tr = finales(f, true);
  const dif = JSON.stringify;
  t(sin.fue === 16 && sin.con === 15 && sin.sab === 10, "sin interruptor: FUE 16, CON 15, SAB 10 (como siempre)", dif(sin));
  t(dif(v1) === dif(sin) && dif(tr) === dif(sin) && dif(finales(f, 0)) === dif(sin) && dif(finales(f, false)) === dif(sin), "versión 1 (y el booleano true): el Enano es idéntico a hoy", dif(v1));
  t(v2.fue === 17 && v2.con === 13 && v2.sab === 11 && v2.des === 14, "versión 2: FUE 17 (+2), CON 13 (+0), SAB 11 (+1)", dif(v2));
  t(pvIniciales(f, 2) === pvIniciales(f, 1) - 1 && pvIniciales(f, 1) === pvIniciales(f), "los PV iniciales usan la CON de la versión (CON 13 en vez de 15: −1)");
  t(/\(\+2 FUE, \+1 SAB\)/.test(textoFicha(f, false, 2)) && /FUE 17/.test(textoFicha(f, false, 2)) && /SAB 11/.test(textoFicha(f, false, 2)), "la ficha de una partida v2 trae +2 FUE, +1 SAB");
  t(/\(\+2 CON, \+1 FUE\)/.test(textoFicha(f, false, 1)) && /\(\+2 CON, \+1 FUE\)/.test(textoFicha(f)) && /FUE 16/.test(textoFicha(f, false, 1)), "la de v1 y la antigua, +2 CON, +1 FUE");
  const df = DATOS_FORMULARIO.razas.find((x) => x.nombre === r.nombre)!;
  t(df.bonos === "+2 CON, +1 FUE" && df.bonosNuevos === "+2 CON, +1 FUE" && df.bonosV2 === "+2 FUE, +1 SAB" && df.valoresV2.fue === 2 && df.valoresV2.sab === 1 && df.valoresV2.con === 0 && df.valores.con === 2, "el formulario lleva los bonos de siempre, de la v1 y de la v2");
  const dt = DATOS_FORMULARIO.razas.find((x) => x.nombre === "Tritón de las Mareas")!;
  t(dt.bonosNuevos === "+2 CON, +1 FUE, −1 CAR" && dt.bonosV2 === dt.bonosNuevos, "el Tritón y las demás razas no cambian entre la v1 y la v2");
  const P2 = mk({ raza: "Enano de Karak-Dûm", combate: false });
  t(/\+2 FUE, \+1 SAB/.test(ayuda(P2.p, "Lobo", "raza", "Enano de Karak-Dûm").cuerpo.join(" ")), "la ayuda de la raza de una partida v2 dice +2 FUE, +1 SAB");
  const P1 = mk({ raza: "Enano de Karak-Dûm", combate: false }); P1.p.reglas_razas = 1; P1.v().reglas_razas = 1;
  const c1 = ayuda(P1.p, "Lobo", "raza", "Enano de Karak-Dûm").cuerpo.join(" ");
  t(/\+2 CON, \+1 FUE/.test(c1) && !/\+1 SAB/.test(c1), "la de una partida v1 sigue con +2 CON, +1 FUE");
  const A = mk({ nuevas: false, raza: "Enano de Karak-Dûm", combate: false });
  t(/\+2 CON, \+1 FUE/.test(ayuda(A.p, "Lobo", "raza", "Enano de Karak-Dûm").cuerpo.join(" ")), "la de una partida antigua, también");
  const copia = JSON.parse(JSON.stringify(P1.p)); normalizarPartida(copia);
  t(copia.reglas_razas === 1 && copia.personajes.Lobo.reglas_razas === 1, "normalizarPartida no sube una partida v1 a la v2");
  const antes = dif(P2.v().atributos), copia2 = JSON.parse(JSON.stringify(P2.p)); normalizarPartida(copia2);
  t(dif(copia2.personajes.Lobo.atributos) === antes, "un personaje guardado no se recalcula al cargar");
  t(r.rasgos.length === 6 && r.velocidad === 7.5 && r.rasgos.some((x) => /Ojo de minero/.test(x)) && r.rasgos.some((x) => /Runas de forja/.test(x)) && r.rasgos.some((x) => /veneno/.test(x)), "lo demás del Enano no cambia");
}

// ---- 8c. Elfo Marchito (+2 DES, +1 INT) y Nacido Pálido (+2 CAR, +1 INT) desde la versión 3; versión 2 o menos, de siempre
{
  const dif = JSON.stringify;
  const base = { fue: 12, des: 14, con: 13, int: 10, sab: 10, car: 8 };
  const ficha = (raza: string): any => ({ nombre: "Ilen", jugador: "Ana", genero: "Masculino", raza, clase: "Mercenario del Cuervo", veterania: "curtido", personalidad: ["temerario"], base, metodo: "estandar", trasfondo: "Hijo de un bosque muerto, camina sin rumbo desde la ceniza.", extra: "" });
  const elfo = ficha("Elfo Marchito"), pal = ficha("Nacido Pálido");
  const e0 = finales(elfo), e2 = finales(elfo, 2), e3 = finales(elfo, 3), p0 = finales(pal), p2 = finales(pal, 2), p3 = finales(pal, 3);
  t(e0.des === 16 && e0.sab === 11 && e0.int === 10 && dif(e2) === dif(e0) && dif(finales(elfo, 1)) === dif(e0) && dif(finales(elfo, true)) === dif(e0), "Elfo sin interruptor, v1 y v2: DES +2, SAB +1, INT sin bono", dif(e0));
  t(e3.des === 16 && e3.sab === 10 && e3.int === 11, "Elfo v3: DES 16, INT 11, SAB 10", dif(e3));
  t(p0.car === 10 && p0.des === 15 && p0.int === 10 && dif(p2) === dif(p0), "Pálido sin interruptor y v2: CAR +2, DES +1, INT sin bono", dif(p0));
  t(p3.car === 10 && p3.des === 14 && p3.int === 11, "Pálido v3: CAR 10, DES 14, INT 11", dif(p3));
  t(/\(\+2 DES, \+1 INT\)/.test(textoFicha(elfo, false, 3)) && /INT 11/.test(textoFicha(elfo, false, 3)) && /\(\+2 DES, \+1 SAB\)/.test(textoFicha(elfo, false, 2)) && /\(\+2 DES, \+1 SAB\)/.test(textoFicha(elfo)), "la ficha del Elfo: v3 con INT, v2 y antigua con SAB");
  t(/\(\+2 CAR, \+1 INT\)/.test(textoFicha(pal, false, 3)) && /\(\+2 CAR, \+1 DES\)/.test(textoFicha(pal, false, 2)), "la ficha del Pálido: v3 con INT, v2 con DES");
  for (const [n, a3, a0] of [["Elfo Marchito", "+2 DES, +1 INT", "+2 DES, +1 SAB"], ["Nacido Pálido", "+2 CAR, +1 INT", "+2 CAR, +1 DES"]]) {
    const r = RAZAS.find((x) => x.nombre === n)!, df = DATOS_FORMULARIO.razas.find((x) => x.nombre === n)!;
    t(r.atributos === a0 && df.bonos === a0 && df.bonosNuevos === a0 && df.bonosV2 === a0 && df.bonosV3 === a3 && df.valoresV3.int === 1 && df.valores.int === 0, `${n}: mundo.ts y el formulario (v0-v2) conservan «${a0}»; v3 «${a3}»`);
    const P3 = mk({ raza: n, combate: false }), P2 = mk({ raza: n, combate: false }); P2.p.reglas_razas = 2; P2.v().reglas_razas = 2;
    t(ayuda(P3.p, "Lobo", "raza", n).cuerpo.join(" ").includes(`Atributos: ${a3}.`) && ayuda(P2.p, "Lobo", "raza", n).cuerpo.join(" ").includes(`Atributos: ${a0}.`), `${n}: la ayuda sigue la versión de la partida`);
    const A = mk({ nuevas: false, raza: n, combate: false });
    t(ayuda(A.p, "Lobo", "raza", n).cuerpo.join(" ").includes(`Atributos: ${a0}.`), `${n}: la ayuda de una partida antigua, la de siempre`);
    const c2 = JSON.parse(JSON.stringify(P2.p)); normalizarPartida(c2);
    t(c2.reglas_razas === 2 && c2.personajes.Lobo.reglas_razas === 2, `${n}: normalizarPartida no sube una partida v2 a la v3`);
    const antes = dif(P3.v().atributos), c3 = JSON.parse(JSON.stringify(P3.p)); normalizarPartida(c3);
    t(dif(c3.personajes.Lobo.atributos) === antes, `${n}: un personaje guardado no se recalcula al cargar`);
  }
  t(dif(finales(ficha("Tritón de las Mareas"), 3)) === dif(finales(ficha("Tritón de las Mareas"), 1)) && dif(finales(ficha("Enano de Karak-Dûm"), 3)) === dif(finales(ficha("Enano de Karak-Dûm"), 2)) && dif(finales(ficha("Draconiano de Hollín"), 3)) === dif(finales(ficha("Draconiano de Hollín"))) && dif(finales(ficha("Cenizo"), 3)) === dif(finales(ficha("Cenizo"))) && dif(finales(ficha("Varg"), 3)) === dif(finales(ficha("Varg"))), "Tritón, Enano, Draconiano, Cenizo y Varg no cambian de v2 a v3");
  t(/Elfo Marchito: \+2 DES, \+1 INT/.test(consultarReglas("razas_clases")), "consultar_reglas razas_clases explica el cambio");
}

// ---- 9. Consulta bajo demanda y prompt fijo
{
  const c = consultarReglas("razas_clases");
  t(/Mordisco con hemorragia/.test(c) && /Lamer heridas/.test(c) && /Pelaje de invierno/.test(c) && /\+2 CON, \+1 FUE, −1 CAR/.test(c) && /propuesta a confirmar/.test(c), "consultar_reglas razas_clases explica el Varg nuevo y el Tritón (marcado como propuesta)");
  t(sistemaWeb().length === 59454, "el prompt fijo sigue en 59.454 caracteres", String(sistemaWeb().length));
}
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
