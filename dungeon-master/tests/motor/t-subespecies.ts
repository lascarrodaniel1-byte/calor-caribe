// Subespecies del Tritón de las Mareas (src/subespecies.ts, docs/BALANCE.md §23; propuesta a confirmar): una raza, seis subespecies que no cambian los atributos y dan un rasgo de
// combate y otro de utilidad. Tiburón (Mordisco y olfato de sangre), Raya (Aguijón con veneno, Aplanarse), Pez espada (nada 15 m, Embestida), Anguila (resistencia eléctrica,
// Descarga), Orca (Cazador de manada, Ecolocalización) y Pez linterna (Destello). Dados fijos donde importa.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { localizar, turnoDe } from "../../src/combate.ts";
import { velocidadDe } from "../../src/velocidad.ts";
import { aplicarDanoAPersonaje, rasgosAutomaticos } from "../../src/rasgos.ts";
import { recursosDe } from "../../src/recursos.ts";
import { SUBESPECIES, buscarSubespecie, razaConSubespecie, textoSubespecies } from "../../src/subespecies.ts";
import { DATOS_FORMULARIO, validarFicha, textoFicha, type DatosFicha } from "../../src/formulario.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { comando } from "../../src/mesa.ts";
import { consultarReglas } from "../../src/prompt-web.ts";
import { ayuda, fichaClicable } from "../../src/ayuda.ts";
import { normalizarTipo } from "../../src/danos.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
import { USOS_PULSO_NVL13, MAGIA_OSCURIDAD, VE_EN_OSCURIDAD_MAGICA, bonoVelocidadTiburon, objetivosPulso, usosPulso } from "../../src/subespecies.ts";
import { HECHIZOS } from "../../src/magia.ts";
import { caEfectiva } from "../../src/manos.ts";
import { valor, mod } from "../../src/reglas.ts";
import { cargar as cargarArchivo, guardar as guardarArchivo } from "../../src/archivo.ts";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const dado = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));
const fijar = (...grupos: { caras: number; valor: number }[][]) => iniciarRegistroDados(grupos.flat());
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };

// Nota de dados: un ataque tira d20 de ataque y d20 de ubicación del golpe; la salvación de la víctima, un d20 más (por eso «15, 10, 5»).
const ATRS = { fue: 16, des: 12, con: 14, int: 10, sab: 12, car: 9 }; // FUE +3, DES +1, CON +2; competencia +2 → CD 12
function mk(sub: string | undefined, o: { raza?: string; enemigo?: string; combate?: boolean; nivel?: number; atr?: typeof ATRS } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  const r = lanza(() => E("guardar_personaje", { don_arcano: false, nombre: "Nerea", jugador: "Ana", raza: o.raza ?? "Tritón de las Mareas", ...(sub ? { subespecie: sub } : {}), clase: "Mercenario del Cuervo", nivel: o.nivel ?? 1, pv_max: 30, ca: 12, atributos: o.atr ?? ATRS, inventario: ["Espada larga"] }));
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 30, ca: 12, atributos: ATRS, inventario: ["Espada larga"], dote: "Terco" });
  const en = o.enemigo ?? "Lobo de Ceniza"; // sin blindaje ni resistencias; CON +1
  E("aparecer_criatura", { nombre: en });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
  if (o.combate !== false) E("iniciativa", { participantes: ["Nerea", "Hugo", j.nombre] });
  return { p, E, j, guardado: r, nerea: () => p.personajes.Nerea };
}

// ---- 1. Los datos
t(SUBESPECIES.length === 6 && new Set(SUBESPECIES.map((s) => s.id)).size === 6, "seis subespecies con ids únicos", SUBESPECIES.map((s) => s.id).join());
t(SUBESPECIES.every((s) => s.aspecto.length > 20 && s.combate.length > 20 && s.utilidad.length > 10 && s.auto.length >= 1), "cada una tiene aspecto, rasgo de combate, de utilidad y lo que automatiza el motor");
t(["Tiburón", "Raya", "Pez espada", "Anguila", "Orca", "Pez linterna"].every((n, i) => SUBESPECIES[i].nombre === n), "los nombres del dueño y en su orden");
{
  const raya = buscarSubespecie("raya")!;
  t(!/\bplan[ao]s?\b/i.test(raya.aspecto + " " + raya.combate + " " + raya.utilidad) && /aplana/i.test(raya.aspecto) && /normal/i.test(raya.aspecto) && /membranas laterales/.test(raya.aspecto), "la Raya NO es «plana»: cuerpo de Tritón normal con membranas laterales que extiende y se aplana en el agua", raya.aspecto.slice(0, 90));
  t(/solo en el agua|en tierra, no/i.test(raya.utilidad), "Aplanarse: solo en el agua");
}
t(buscarSubespecie("Pez espada")?.id === "pez_espada" && buscarSubespecie("PEZ ESPADA")?.id === "pez_espada" && buscarSubespecie("pez_linterna")?.id === "pez_linterna" && !buscarSubespecie("delfin") && !buscarSubespecie(undefined), "buscar por id, nombre o con otras mayúsculas");
t(/Subespecies del Tritón/.test(textoSubespecies()) && SUBESPECIES.every((s) => textoSubespecies().includes(s.nombre)), "el catálogo lista las seis");

// ---- 2. Guardar, ficha, mensaje, partida antigua
{
  const m = mk("tiburon", { combate: false });
  t(m.nerea().subespecie === "tiburon" && /Ficha guardada/.test(m.guardado), "guardar_personaje guarda la subespecie", m.guardado.slice(0, 60));
  t(/Tritón de las Mareas \(Tiburón\)/.test(m.guardado) && /Subespecie Tiburón/.test(m.guardado), "el mensaje de ficha guardada muestra «Tritón de las Mareas (Tiburón)» y su rasgo", m.guardado.slice(0, 160));
  t(/Tritón de las Mareas \(Tiburón\) Mercenario/.test(fichaTexto(m.nerea())), "la ficha lo muestra");
  t(JSON.stringify(m.nerea().atributos) === JSON.stringify(ATRS), "no cambia los atributos", JSON.stringify(m.nerea().atributos));
  t(razaConSubespecie(m.nerea()) === "Tritón de las Mareas (Tiburón)", "razaConSubespecie");
  const est = estadoParaDM(m.p);
  t(/Tritón de las Mareas \(Tiburón\)/.test(est) && /Rasgos que el MOTOR aplica solo/.test(est) && /Tiburón: Mordisco/.test(est), "el estado del DM la muestra y lista sus rasgos automáticos");
  t(/Rasgos de subespecie que decides y narras tú/.test(est) && /Olfato de sangre: el alcance/.test(est), "y los que debe narrar él");
  const e2 = lanza(() => ejecutar("guardar_personaje", { don_arcano: false, nombre: "Nerea", jugador: "Ana", raza: "Tritón de las Mareas", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 30, ca: 12, atributos: ATRS }, m.p));
  t(m.nerea().subespecie === "tiburon", "volver a guardar la ficha sin subespecie conserva la que tenía", e2.slice(0, 50));
  const e3 = lanza(() => ejecutar("guardar_personaje", { don_arcano: false, nombre: "Humana", jugador: "H", raza: "Humano del Faro", subespecie: "orca", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 30, ca: 12, atributos: ATRS, dote: "Terco" }, m.p));
  t(/ERROR/.test(e3) && /solo del Tritón/.test(e3) && !m.p.personajes.Humana, "una subespecie en otra raza se rechaza", e3.slice(0, 90));
  const e4 = lanza(() => ejecutar("guardar_personaje", { don_arcano: false, nombre: "X", jugador: "X", raza: "Tritón de las Mareas", subespecie: "delfin", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 30, ca: 12, atributos: ATRS }, m.p));
  t(/ERROR|inválid|Invalid|no válid/i.test(e4) && !m.p.personajes.X, "una subespecie inventada se rechaza", e4.slice(0, 90));
}
{ // partida antigua: un Tritón sin subespecie funciona igual y no se le asigna ninguna
  const m = mk(undefined, { combate: false });
  t(m.nerea().subespecie === undefined && /Ficha guardada/.test(m.guardado) && /sin subespecie/.test(m.guardado), "un Tritón nuevo sin subespecie se guarda (con aviso al DM)", m.guardado.slice(-120));
  const f = fichaTexto(m.nerea());
  t(/Tritón de las Mareas Mercenario/.test(f) && !/Subespecie|\(Tiburón\)|\(Raya\)/.test(f), "su ficha es la de siempre");
  t(!rasgosAutomaticos(m.nerea()).some((x) => /Tiburón|Raya|Pez|Anguila|Orca/.test(x)) && !recursosDe(m.nerea()).some((x) => /Aguijón|Descarga|Destello/.test(x.def.nombre)) && !/subespecie que decides/.test(estadoParaDM(m.p)), "sin rasgos de subespecie ni usos extra");
  t(aplicarDanoAPersonaje(m.nerea(), 10, normalizarTipo("eléctrico")).final === 10 && aplicarDanoAPersonaje(m.nerea(), 10, normalizarTipo("frío")).final === 5, "sin resistencia eléctrica, con la del frío de siempre");
  t(velocidadDe(m.p, localizar(m.p, "Nerea")).metros === 9, "velocidad 9");
  const antes = JSON.stringify(m.nerea());
  m.p.personajes.Nerea.subespecie = "delfin"; // dato corrupto: se ignora sin romper
  t(razaConSubespecie(m.nerea()) === "Tritón de las Mareas" && !/Subespecie/.test(fichaTexto(m.nerea())), "una subespecie desconocida en la partida no rompe la ficha");
  delete m.p.personajes.Nerea.subespecie; t(JSON.stringify(m.nerea()) === antes, "y quitarla deja la ficha idéntica");
}

{ // guardar y recargar la conserva (JSON de la partida y archivo de la terminal)
  const m = mk("orca", { combate: false });
  const copia = JSON.parse(JSON.stringify(m.p)); normalizarPartida(copia);
  t(copia.personajes.Nerea.subespecie === "orca" && razaConSubespecie(copia.personajes.Nerea) === "Tritón de las Mareas (Orca)" && /Subespecie Orca/.test(fichaTexto(copia.personajes.Nerea)), "recargar la partida (JSON) conserva la subespecie");
  const ruta = join(mkdtempSync(join(tmpdir(), "velmora-sub-")), "partida.json"); guardarArchivo(ruta, m.p); const cargada = cargarArchivo(ruta);
  t(cargada?.personajes.Nerea.subespecie === "orca" && JSON.stringify(cargada.personajes.Nerea.atributos) === JSON.stringify(ATRS), "guardar en archivo y cargar la conserva", String(cargada?.personajes.Nerea.subespecie));
}

// ---- 3. Tiburón: Mordisco (acción adicional, sin FUE) y Olfato de sangre (agua o tierra, estado alterado)
{
  const m = mk("tiburon"); const ogro = m.j;
  fijar(dado(20, 15), dado(6, 4));
  const r = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Mordisco", ca: 10 })); liberarDados();
  t(/IMPACTO/.test(r) && /1d6\[4\] = 4/.test(r) && !/\+ 3/.test(r.split("\n").find((l) => /Daño/.test(l)) ?? "") && ogro.pv_max - ogro.pv === 4, "Mordisco: 1d6 perforante SIN sumar FUE (4, no 7)", r.split("\n").find((l) => /Daño/.test(l)) ?? r.slice(0, 120));
  { const m2 = mk("tiburon"); fijar(dado(20, 15), dado(6, 4)); const ra = m2.E("atacar", { atacante: "Nerea", objetivo: m2.j.nombre, arma: "Mordisco", ca: 10 }); liberarDados();
    t(/1d6\[4\] = 4 perforante/.test(ra.aviso ?? "") && /acción adicional/.test(ra.aviso ?? ""), "el aviso lo marca perforante y acción adicional", (ra.aviso ?? "").slice(0, 140)); }
  const tu = turnoDe(m.p, "Nerea");
  t(tu.adicional === "Mordisco" && !tu.ataques, "gasta la acción adicional del asalto y NO cuenta como ataque de la acción de Atacar", JSON.stringify({ a: tu.adicional, n: tu.ataques }));
  const dos = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Mordisco", ca: 10 }));
  t(/ERROR/.test(dos) && /ya usó su acción adicional/.test(dos) && /una vez por asalto/.test(dos), "un segundo Mordisco en el mismo asalto se rechaza", dos.slice(0, 120));
  fijar(dado(20, 15), dado(8, 5)); const esp = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10 })); liberarDados();
  t(/IMPACTO/i.test(esp) && !/ERROR/.test(esp), "la acción de Atacar sigue libre: espada tras el Mordisco", esp.slice(0, 80));
  const x = mk("tiburon"); fijar(dado(20, 15), dado(6, 3)); x.E("accion_combate", { quien: "Nerea", accion: "ayudar", objetivo: "Hugo", contra: x.j.nombre }); liberarDados();
  turnoDe(x.p, "Nerea").adicional = "Segundo aliento";
  const rx = lanza(() => x.E("atacar", { atacante: "Nerea", objetivo: x.j.nombre, arma: "Mordisco", ca: 10 }));
  t(/ERROR/.test(rx) && /Segundo aliento/.test(rx) && x.j.pv === x.j.pv_max, "rechaza si ya gastó OTRA acción adicional (sin tocar nada)", rx.slice(0, 120));
  m.E("siguiente_asalto", {});
  fijar(dado(20, 15), dado(6, 2)); const r3 = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Mordisco", ca: 10 })); liberarDados();
  t(!/ERROR/.test(r3) && /1d6\[2\] = 2/.test(r3), "al asalto siguiente, otra vez", r3.split("\n").find((l) => /Daño/.test(l)) ?? r3.slice(0, 80));
  const sin = mk(undefined);
  const r2 = lanza(() => sin.E("atacar", { atacante: "Nerea", objetivo: sin.j.nombre, arma: "Mordisco", ca: 10 }));
  t(!/1d6/.test(r2) && sin.j.pv === sin.j.pv_max, "el Tritón sin subespecie no tiene Mordisco", r2.slice(0, 80));
  const v = mk(undefined, { raza: "Varg" }); fijar(dado(20, 15), dado(6, 4)); const rv = lanza(() => v.E("atacar", { atacante: "Nerea", objetivo: v.j.nombre, arma: "Mordisco", ca: 10 })); liberarDados();
  t(/1d6\[4\] \+ 3 = 7/.test(rv) && !turnoDe(v.p, "Nerea").adicional, "el Mordisco del Varg no cambia: 1d6 + FUE, con la acción de Atacar", rv.split("\n").find((l) => /Daño/.test(l)) ?? rv.slice(0, 100));
  // Olfato de sangre: bajo el agua y en tierra; por el motivo
  const pr = (mm: ReturnType<typeof mk>, motivo: string, hab = "percepcion", extra: object = {}) => lanza(() => mm.E("prueba", { quien: "Nerea", habilidad: hab, cd: 12, motivo, ...extra }));
  t(/ventaja: Olfato de sangre/.test(pr(m, "rastrea al herido por el olor de la sangre")) && /ventaja: Olfato de sangre/.test(pr(m, "huele a quien sangra bajo el agua turbia")), "Olfato de sangre: ventaja al rastrear a un herido, en tierra y también bajo el agua");
  { const ag = mk("tiburon", { combate: false }); ag.E("agua", { accion: "sumergir", quienes: ["Nerea"] });
    t(/ventaja: Olfato de sangre/.test(pr(ag, "sigue el olor de la sangre")) && /ventaja: Olfato de sangre/.test(pr(mk("tiburon", { combate: false }), "sigue el olor de la sangre")), "no exige agua: sumergido o en tierra seca vale igual"); }
  t(!/ventaja/.test(pr(m, "mira el horizonte")) && !/ventaja/.test(pr(sin, "rastrea al herido por el olor de la sangre")), "sin motivo de sangre o sin subespecie, tirada normal");
  t(/ventaja: Olfato de sangre/.test(pr(m, "sigue el rastro de sangre", "supervivencia")), "también al rastrear (Supervivencia)");
  // estado alterado declarado en el motivo
  for (const mot of ["busca al viajero hambriento", "da con el sediento", "encuentra al exhausto", "sigue al enfermo", "huele al envenenado"]) t(/ventaja: Olfato de sangre/.test(pr(m, mot)), `estado alterado en el motivo: «${mot}»`);
  t(!/ventaja/.test(pr(sin, "busca al viajero hambriento")), "sin subespecie, el motivo no basta");
  // estado alterado por la ficha del objetivo
  const f = mk("tiburon"); const lobo = f.j;
  t(!/ventaja/.test(pr(f, "escudriña el camino", "percepcion", { objetivo: lobo.nombre })), "objetivo sano y sin condiciones: sin ventaja");
  for (const c of ["con hambre", "famélico", "con sed", "deshidratado", "agotamiento 2", "envenenado (veneno: 3 asaltos)", "enfermedad leve: fiebres", "debilitado"]) {
    const g = mk("tiburon"); (g.j.condiciones ??= []).push(c);
    t(/ventaja: Olfato de sangre/.test(pr(g, "escudriña el camino", "percepcion", { objetivo: g.j.nombre })), `objetivo con «${c}» en su ficha: ventaja`);
  }
  { const g = mk("tiburon"); g.j.pv = 400; t(/ventaja: Olfato de sangre/.test(pr(g, "escudriña el camino", "percepcion", { objetivo: g.j.nombre })), "objetivo herido (PV por debajo del máximo): ventaja"); }
  { const g = mk("tiburon"); g.p.personajes.Hugo.heridas.push({ id: "h1", gravedad: "grave", ubicacion: "brazo" } as any); t(/ventaja: Olfato de sangre/.test(pr(g, "escudriña el camino", "percepcion", { objetivo: "Hugo" })), "un personaje con heridas: ventaja"); }
  { const g = mk("tiburon"); (g.j.condiciones ??= []).push("sumergido"); t(!/ventaja/.test(pr(g, "escudriña el camino", "percepcion", { objetivo: g.j.nombre })), "una condición neutra (sumergido) no cuenta como estado alterado"); }
  { const g = mk("tiburon"); (g.j.condiciones ??= []).push("con hambre"); g.E("plano", { escena: "orilla", poner: [{ nombre: "Nerea" }] }); g.E("plano", { poner: [{ nombre: g.j.nombre, ref: "Nerea", direccion: "N", metros: 30 }] });
    t(!/ventaja/.test(pr(g, "escudriña el camino", "percepcion", { objetivo: g.j.nombre })), "a 30 m (más de 18 m con plano): sin ventaja");
    g.E("plano", { poner: [{ nombre: g.j.nombre, ref: "Nerea", direccion: "N", metros: 12 }] });
    t(/ventaja: Olfato de sangre/.test(pr(g, "escudriña el camino", "percepcion", { objetivo: g.j.nombre })), "a 12 m: ventaja"); }
  t(!/ventaja/.test(pr(mk("orca"), "escudriña el camino", "percepcion", { objetivo: "Hugo" })), "otra subespecie no lo tiene aunque el objetivo esté alterado");
}

// ---- 3b. Tiburón: escala con el nivel (velocidad y DES) calculada al vuelo
{
  const vel = (n: number, sub = "tiburon") => { const m = mk(sub, { nivel: n, combate: false }); return velocidadDe(m.p, localizar(m.p, "Nerea")).metros; };
  t(vel(1) === 9 && vel(nvl(5) - 1) === 9 && vel(nvl(5)) === 10.5 && vel(nvl(9)) === 12 && vel(nvl(13)) === 13.5 && vel(20) === 13.5, "velocidad +1,5 m en los niveles nvl(5), nvl(9) y nvl(13) (acumulable): 9 → 10,5 → 12 → 13,5", [1, nvl(5), nvl(9), nvl(13)].map((n) => vel(n)).join(" / "));
  t(bonoVelocidadTiburon(1) === 0 && bonoVelocidadTiburon(nvl(13)) === 4.5, "bonoVelocidadTiburon");
  t(vel(nvl(13), "orca") === 9 && vel(nvl(13), "raya") === 9 && vel(nvl(13), "pez_espada") === 9, "las demás subespecies no cambian");
  { const m = mk("tiburon", { nivel: nvl(9), combate: false }); m.E("agua", { accion: "sumergir", quienes: ["Nerea"] }); const v = velocidadDe(m.p, localizar(m.p, "Nerea"));
    t(v.metros === 15 && v.motivos.some((x) => /Tiburón/.test(x)), "también a nado (sumergido): 12 base + 3", JSON.stringify(v)); }
  const des = (n: number, d = 12, sub: string | null = "tiburon", don?: string) => { const m = mk(sub ?? undefined, { nivel: n, combate: false, atr: { ...ATRS, des: d } }); if (don) m.nerea().don = don as any; return valor(m.nerea(), "des"); };
  t(des(1) === 12 && des(nvl(5) - 1) === 12 && des(nvl(5)) === 13 && des(nvl(9)) === 13 && des(nvl(13)) === 14 && des(20) === 14, "+1 DES en nvl(5) y otro +1 en nvl(13): 12 → 13 → 14", [1, nvl(5), nvl(9), nvl(13)].map((n) => des(n)).join(" / "));
  t(des(nvl(13), 19) === 20 && des(nvl(13), 20) === 20 && des(nvl(5), 20) === 20, "respeta el tope de atributos (20): 19 + 2 = 20; 20 sigue en 20");
  t(des(nvl(13), 27, "tiburon", "fisico") === 28, "con el don físico, tope 28");
  t(des(nvl(13), 12, "orca") === 12 && des(nvl(13), 12, null) === 12, "las demás subespecies y el Tritón sin ella: DES intacta");
  { const m = mk("tiburon", { nivel: nvl(5), combate: false, atr: { ...ATRS, des: 13 } }); // DES 13 (+1) → 14 (+2): sube el modificador
    t(m.nerea().atributos.des === 13 && valor(m.nerea(), "des") === 14 && mod(valor(m.nerea(), "des")) === 2, "el modificador sube; la ficha guardada NO cambia (se calcula al vuelo)");
    t(/DES 14\(\+2\) \[Tiburón \+1\]/.test(fichaTexto(m.nerea())), "la ficha lo muestra: DES 14(+2) [Tiburón +1]", (/DES[^·]*/.exec(fichaTexto(m.nerea())) ?? [""])[0]);
    t(caEfectiva(m.nerea()) === 13 && m.nerea().ca === 12, "la CA efectiva sube 1 con el modificador (13) y la CA guardada no se toca (12)", String(caEfectiva(m.nerea())));
    const r = JSON.parse(JSON.stringify(m.p)); r.personajes.Nerea.nivel = nvl(5);
    t(JSON.stringify(r.personajes.Nerea.atributos) === JSON.stringify(m.nerea().atributos), "recargar la partida no guarda nada extra en los atributos"); }
  { const a = mk("tiburon", { nivel: nvl(5), combate: false, atr: { ...ATRS, des: 13 } }), b = mk("orca", { nivel: nvl(5), combate: false, atr: { ...ATRS, des: 13 } });
    const inic = (mm: ReturnType<typeof mk>) => lanza(() => mm.E("prueba", { quien: "Nerea", habilidad: "sigilo", cd: 10, motivo: "se esconde" }));
    fijar(dado(20, 10)); const ra = inic(a); liberarDados(); fijar(dado(20, 10)); const rb = inic(b); liberarDados();
    t(/DES \+2/.test(ra) && /DES \+1/.test(rb), "la prueba de DES usa el modificador nuevo (+2 frente a +1)", ra.slice(0, 60) + " | " + rb.slice(0, 60)); }
  { const o = mk("orca", { nivel: nvl(5), combate: false, atr: { ...ATRS, des: 13 } }); t(caEfectiva(o.nerea()) === 12, "otra subespecie: CA sin cambio"); }
  { // la cabecera de la ficha enseña la CA que usa el ataque (antes: 14 en la ficha y 15 en combate)
    const m = mk("tiburon", { nivel: nvl(7), combate: false, atr: { ...ATRS, des: 15 } }); const n = m.nerea(); n.ca = 14; n.inventario.push("Cota de placas");
    const ef = caEfectiva(n);
    t(ef === 15 && new RegExp(`CA ${ef}\\b`).test(fichaTexto(n)) && new RegExp(`CA ${ef}\\b`).test(estadoParaDM(m.p)), "Tiburón nv. 7, DES 15: la ficha y el estado del DM muestran la CA efectiva (15), la del ataque", (/CA \d+/.exec(fichaTexto(n)) ?? [""])[0]);
    const o = mk("orca", { nivel: nvl(7), combate: false, atr: { ...ATRS, des: 15 } }); o.nerea().ca = 14;
    t(/CA 14\b/.test(fichaTexto(o.nerea())), "otra subespecie: la cabecera sigue con 14"); }
}

// ---- 4. Raya: Aguijón con veneno, estado y uso por descanso corto; Aplanarse
{
  const m = mk("raya"); const ogro = m.j;
  fijar(dado(20, 15, 10, 5), dado(4, 3));
  const r = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Aguijón de cola", ca: 10 })); liberarDados();
  t(/IMPACTO/.test(r) && /1d4\[3\] \+ 3 = 6/.test(r) && /veneno/.test(r), "Aguijón: 1d4 + FUE de veneno", r.split("\n").find((l) => /Daño/.test(l)) ?? r.slice(0, 120));
  t(ogro.condiciones.some((x: string) => /^envenenado/.test(x)) && /vs CD 12/.test(r), "deja envenenado por el sistema de estados, con CD 8 + competencia + CON = 12", ogro.condiciones.join("|"));
  t((m.nerea().gastados ?? {})["Aguijón de cola"] === 1 && /0\/1/.test(fichaTexto(m.nerea())) , "gasta su uso (ficha 0/1)");
  const r2 = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Aguijón de cola", ca: 10 }));
  t(/ERROR|ya usó/.test(r2) && /1 por descanso corto/.test(r2), "no se puede usar dos veces", r2.slice(0, 90));
  m.E("terminar_combate", {}); m.E("descanso", { tipo: "corto" });
  t((m.nerea().gastados ?? {})["Aguijón de cola"] === undefined, "el descanso corto lo devuelve");
  // un fallo no gasta el uso
  const f = mk("raya");
  fijar(dado(20, 3), dado(4, 2)); lanza(() => f.E("atacar", { atacante: "Nerea", objetivo: f.j.nombre, arma: "Aguijón", ca: 18 })); liberarDados();
  t(!(f.nerea().gastados ?? {})["Aguijón de cola"], "un ataque fallado no gasta el uso");
  // quien no es Raya no lo tiene
  const o = mk("orca"); const ro = lanza(() => o.E("atacar", { atacante: "Nerea", objetivo: o.j.nombre, arma: "Aguijón de cola", ca: 10 }));
  t(/ERROR/.test(ro) && /Raya/.test(ro), "solo la Raya lo tiene", ro.slice(0, 80));
  // Aplanarse
  const pr = (mm: ReturnType<typeof mk>, motivo: string) => lanza(() => mm.E("prueba", { quien: "Nerea", habilidad: "sigilo", cd: 12, motivo }));
  const a = mk("raya", { combate: false }); a.E("agua", { accion: "sumergir", quienes: ["Nerea"] });
  t(/ventaja: Aplanarse/.test(pr(a, "se esconde en el fondo de quien lo busca desde la orilla")), "Aplanarse: sumergido, ventaja en Sigilo contra quien está en la orilla");
  const b = mk("raya", { combate: false });
  t(!/ventaja/.test(pr(b, "se esconde de quien lo busca desde la orilla")), "en tierra, Aplanarse no vale");
  const c = mk("tiburon", { combate: false }); c.E("agua", { accion: "sumergir", quienes: ["Nerea"] });
  t(!/ventaja/.test(pr(c, "se esconde de quien lo busca desde la orilla")), "ni otra subespecie");
}

// ---- 5. Pez espada: nada 15 m y Embestida
{
  const m = mk("pez_espada");
  const c = () => localizar(m.p, "Nerea");
  t(velocidadDe(m.p, c()).metros === 9, "en tierra, 9 m");
  m.E("agua", { accion: "entrar", quienes: ["Nerea"] });
  const v = velocidadDe(m.p, c());
  t(v.metros === 15 && v.motivos.some((x) => /nada a 15/.test(x)), "en el agua nada 15 m por asalto", JSON.stringify(v));
  const n = mk("tiburon"); n.E("agua", { accion: "entrar", quienes: ["Nerea"] });
  t(velocidadDe(n.p, localizar(n.p, "Nerea")).metros === 12, "otra subespecie (Tiburón nivel 1): nado base del Tritón, 12 m");
  { const nv = (lv: number) => { const q = mk("tiburon", { nivel: lv }); q.E("agua", { accion: "entrar", quienes: ["Nerea"] }); return velocidadDe(q.p, localizar(q.p, "Nerea")).metros; };
    t(nv(1) === 12 && nv(nvl(5)) === 13.5 && nv(nvl(9)) === 15 && nv(nvl(13)) === 16.5, "Tiburón a nado: 12 base + 1,5 por nivel acumulable", [1, nvl(5), nvl(9), nvl(13)].map(nv).join(" / ")); }
  // plano: Nerea en el origen, el Ogro a 10 m al norte
  const q = mk("pez_espada"); q.E("plano", { escena: "orilla", poner: [{ nombre: "Nerea" }] }); q.E("plano", { poner: [{ nombre: q.j.nombre, ref: "Nerea", direccion: "N", metros: 10 }, { nombre: "Hugo", ref: "Nerea", direccion: "E", metros: 5 }] });
  const mov = lanza(() => q.E("plano", { mover: [{ nombre: "Nerea", hacia: q.j.nombre, metros: 8 }] }));
  t(/se mueve|8/.test(mov) && !!turnoDe(q.p, "Nerea").tramo, "un movimiento de 8 m hacia el objetivo queda anotado", mov.slice(0, 60));
  fijar(dado(20, 15), dado(8, 5), dado(6, 4));
  const r = lanza(() => q.E("atacar", { atacante: "Nerea", objetivo: q.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10 })); liberarDados();
  t(/Embestida/.test(r) && q.j.pv_max - q.j.pv === 12, "Embestida tras 8 m rectos: +1d6 (5 + 3 + 4 = 12)", `${q.j.pv_max - q.j.pv} ${r.split("\n").find((l) => /Embestida/.test(l)) ?? ""}`.slice(0, 160));
  q.E("siguiente_asalto", {});
  const q2 = turnoDe(q.p, "Nerea"); void q2;
  // segunda vez en el mismo asalto: solo el primer ataque
  const k = mk("pez_espada"); k.E("plano", { escena: "orilla", poner: [{ nombre: "Nerea" }] }); k.E("plano", { poner: [{ nombre: k.j.nombre, ref: "Nerea", direccion: "N", metros: 10 }] });
  k.E("plano", { mover: [{ nombre: "Nerea", hacia: k.j.nombre, metros: 8 }] });
  fijar(dado(20, 3), dado(8, 5), dado(6, 4)); lanza(() => k.E("atacar", { atacante: "Nerea", objetivo: k.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10 })); liberarDados(); // falla: pierde la Embestida
  k.E("accion_combate", { quien: "Nerea", accion: "otra", detalle: "acción súbita simulada" });
  turnoDe(k.p, "Nerea").ataques = 0;
  fijar(dado(20, 15), dado(8, 5), dado(6, 4)); const r3 = lanza(() => k.E("atacar", { atacante: "Nerea", objetivo: k.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10 })); liberarDados();
  t(!/Embestida/.test(r3) && k.j.pv_max - k.j.pv === 8, "solo el primer ataque cuerpo a cuerpo del asalto: el segundo ya no (5 + 3)", `${k.j.pv_max - k.j.pv}`);
  // movimiento corto o hacia otro lado: no
  const cc = mk("pez_espada"); cc.E("plano", { escena: "orilla", poner: [{ nombre: "Nerea" }] }); cc.E("plano", { poner: [{ nombre: cc.j.nombre, ref: "Nerea", direccion: "N", metros: 5.5 }] });
  cc.E("plano", { mover: [{ nombre: "Nerea", hacia: cc.j.nombre, metros: 4 }] });
  fijar(dado(20, 15), dado(8, 5), dado(6, 4)); const r4 = lanza(() => cc.E("atacar", { atacante: "Nerea", objetivo: cc.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "embestida" })); liberarDados();
  t(!/\+1d6 de daño/.test(r4) && /sin efecto/.test(r4) && cc.j.pv_max - cc.j.pv === 8, "con 4 m de carrera no hay Embestida (aunque el DM la pida)", `${cc.j.pv_max - cc.j.pv} ${r4.split("\n").find((l) => /Embestida/.test(l)) ?? ""}`);
  // apartarse y volver en el mismo asalto no es una carrera (frena el «golpea y huye» cada asalto en el agua)
  const hh = mk("pez_espada"); hh.E("plano", { escena: "orilla", poner: [{ nombre: "Nerea" }] }); hh.E("plano", { poner: [{ nombre: hh.j.nombre, ref: "Nerea", direccion: "N", metros: 5 }] });
  hh.E("agua", { accion: "entrar", quienes: ["Nerea"] });
  hh.E("plano", { mover: [{ nombre: "Nerea", direccion: "S", metros: 3 }] }); hh.E("plano", { mover: [{ nombre: "Nerea", hacia: hh.j.nombre, metros: 6 }] });
  fijar(dado(20, 15), dado(8, 5), dado(6, 4)); const rh = lanza(() => hh.E("atacar", { atacante: "Nerea", objetivo: hh.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "embestida" })); liberarDados();
  t(hh.j.pv_max - hh.j.pv === 8 && /apartarse y volver no cuenta/.test(rh), "apartarse 3 m y cargar 6 m en el mismo asalto no vale (la carrera es todo su movimiento)", `${hh.j.pv_max - hh.j.pv} ${rh.split("\n").find((l) => /Embestida/.test(l)) ?? rh.slice(0, 100)}`);
  // sin plano: solo si el DM lo afirma
  const sp = mk("pez_espada"); fijar(dado(20, 15), dado(8, 5), dado(6, 4));
  const r6 = lanza(() => sp.E("atacar", { atacante: "Nerea", objetivo: sp.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "embestida" })); liberarDados();
  t(/Embestida/.test(r6) && sp.j.pv_max - sp.j.pv === 12, "sin plano, con rasgo «embestida» (a juicio del DM): +1d6", `${sp.j.pv_max - sp.j.pv}`);
  const sn = mk("pez_espada"); fijar(dado(20, 15), dado(8, 5), dado(6, 4)); lanza(() => sn.E("atacar", { atacante: "Nerea", objetivo: sn.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10 })); liberarDados();
  t(sn.j.pv_max - sn.j.pv === 8, "sin plano ni rasgo, no hay Embestida", `${sn.j.pv_max - sn.j.pv}`);
  const otro = mk("tiburon"); const ro = lanza(() => otro.E("atacar", { atacante: "Nerea", objetivo: otro.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "embestida" }));
  t(/ERROR/.test(ro) && /Pez espada/.test(ro), "solo el Pez espada la tiene", ro.slice(0, 80));
  // crítico: dados dobles (incluido el de la Embestida)
  const cr = mk("pez_espada"); fijar(dado(20, 20), dado(8, 5, 5), dado(6, 4, 4)); lanza(() => cr.E("atacar", { atacante: "Nerea", objetivo: cr.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "embestida" })); liberarDados();
  t(cr.j.pv_max - cr.j.pv === 5 + 5 + 3 + 4 + 4, "crítico: la Embestida también dobla el dado (2d8+3+2d6 = 21)", `${cr.j.pv_max - cr.j.pv}`);
}

// ---- 6. Anguila: resistencia eléctrica y Descarga
{
  const m = mk("anguila"); const ogro = m.j;
  const r1 = aplicarDanoAPersonaje(m.nerea(), 10, normalizarTipo("eléctrico"));
  t(r1.final === 5 && r1.detalle.some((x) => /eléctrica de la Anguila/.test(x)), "resiste el daño eléctrico (mitad) con el aviso del tipo canónico", r1.detalle.join("; "));
  t(aplicarDanoAPersonaje(m.nerea(), 10, normalizarTipo("rayo")).final === 5, "el alias «rayo» también");
  t(aplicarDanoAPersonaje(m.p.personajes.Hugo, 10, normalizarTipo("eléctrico")).final === 10, "los demás no la tienen");
  const mod = lanza(() => m.E("modificar_personaje", { nombre: "Nerea", pv_cambio: -10, tipo_dano: "eléctrico", sin_estado: true }));
  t(m.nerea().pv === 25 && /eléctric/.test(mod), "modificar_personaje con tipo eléctrico: 10 → 5", `${m.nerea().pv}`);
  fijar(dado(20, 15, 10, 5), dado(8, 5), dado(6, 4));
  const r = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "descarga" })); liberarDados();
  t(/Descarga/.test(r) && ogro.pv_max - ogro.pv === 12, "Descarga: +1d6 eléctrico al golpe (5 + 3 + 4 = 12)", `${ogro.pv_max - ogro.pv}`);
  t(ogro.condiciones.some((x: string) => /^paralizado/.test(x)) && /CD 12/.test(r), "la víctima que falla por 5 o más la salvación de CON (CD 8 + competencia + CON = 12) queda paralizada", ogro.condiciones.join("|"));
  t((m.nerea().gastados ?? {})["Descarga eléctrica"] === 1, "gasta su uso");
  const r2 = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "descarga" }));
  t(/ERROR/.test(r2) && /ya usó su Descarga/.test(r2), "una vez por descanso corto", r2.slice(0, 90));
  m.E("terminar_combate", {}); m.E("descanso", { tipo: "corto" });
  t(!(m.nerea().gastados ?? {})["Descarga eléctrica"], "el descanso corto la devuelve");
  // la salvación superada: daño sí, parálisis no
  const s = mk("anguila"); fijar(dado(20, 15, 10, 15), dado(8, 5), dado(6, 4)); lanza(() => s.E("atacar", { atacante: "Nerea", objetivo: s.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "descarga" })); liberarDados();
  t(s.j.pv_max - s.j.pv === 12 && !s.j.condiciones.some((x: string) => /paralizado/.test(x)), "si supera la salvación, solo el daño");
  // atenuada (BALANCE §23): fallo normal → ralentizado; por 5 o más, o crítico → paralizado
  const n1 = mk("anguila"); fijar(dado(20, 15, 10, 9), dado(8, 5), dado(6, 4)); lanza(() => n1.E("atacar", { atacante: "Nerea", objetivo: n1.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "descarga" })); liberarDados();
  t(n1.j.condiciones.some((x: string) => /^ralentizado/.test(x)) && !n1.j.condiciones.some((x: string) => /paralizado/.test(x)), "fallo normal (por menos de 5): solo ralentizado (atenuada)", n1.j.condiciones.join("|"));
  const n2 = mk("anguila"); fijar(dado(20, 20, 10, 9), dado(8, 5, 5), dado(6, 4, 4)); lanza(() => n2.E("atacar", { atacante: "Nerea", objetivo: n2.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "descarga" })); liberarDados();
  t(n2.j.condiciones.some((x: string) => /^paralizado/.test(x)), "con un golpe crítico, paralizado aunque falle por poco", n2.j.condiciones.join("|"));
  const d = mk("tiburon"); const rd = lanza(() => d.E("atacar", { atacante: "Nerea", objetivo: d.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "descarga" }));
  t(/ERROR/.test(rd) && /Anguila/.test(rd), "solo la Anguila", rd.slice(0, 70));
  const dd = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Espada larga", ca: 10, rasgo: "descarga" }));
  t(/ERROR/.test(dd) && /pasa dano/.test(dd), "la Descarga pide el daño del arma");
  const dis = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Arco", dano: "1d8+3", a_distancia: true, ca: 10, rasgo: "descarga" }));
  t(/ERROR/.test(dis) && /cuerpo a cuerpo/.test(dis), "solo cuerpo a cuerpo");
  // contra una criatura que resiste lo eléctrico: aviso con el tipo canónico
  const gol = mk("anguila", { enemigo: "Elemental de agua" });
  fijar(dado(20, 15, 10, 5), dado(8, 5), dado(6, 4)); const rg = lanza(() => gol.E("atacar", { atacante: "Nerea", objetivo: gol.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "descarga" })); liberarDados();
  t(/Descarga/.test(rg), "la Descarga sigue con otras criaturas (aplica sus resistencias por tipo)", rg.split("\n").find((l) => /🛡|Descarga/.test(l))?.slice(0, 100) ?? "");
}

// ---- 7. Orca: Cazador de manada y Ecolocalización
{
  const m = mk("orca");
  const a = lanza(() => m.E("accion_combate", { quien: "Nerea", accion: "ayudar", objetivo: "Hugo", contra: m.j.nombre }));
  t(/Cazador de manada/.test(a) && turnoDe(m.p, "Nerea").adicional === "ayudar" && !!turnoDe(m.p, "Hugo").ayuda, "ayudar es su acción adicional y da la ventaja al aliado", a.slice(0, 90));
  const h = mk("tiburon"); const b = lanza(() => h.E("accion_combate", { quien: "Nerea", accion: "ayudar", objetivo: "Hugo", contra: h.j.nombre }));
  t(!/Cazador de manada/.test(b) && !turnoDe(h.p, "Nerea").adicional, "las demás subespecies ayudan como siempre (con su acción)");
  const dos = lanza(() => m.E("accion_combate", { quien: "Nerea", accion: "ayudar", objetivo: "Hugo" }));
  t(/ayuda a Hugo/.test(dos) && !/Cazador de manada/.test(dos), "solo una vez por asalto como adicional", dos.slice(0, 70));
  // +1 al ataque con un aliado junto al objetivo (plano) o con rasgo «manada»
  const p1 = mk("orca"); p1.E("plano", { escena: "orilla", poner: [{ nombre: "Nerea" }] }); p1.E("plano", { poner: [{ nombre: p1.j.nombre, ref: "Nerea", direccion: "N", metros: 1.5 }, { nombre: "Hugo", ref: p1.j.nombre, direccion: "E", metros: 1.5 }] });
  fijar(dado(20, 15), dado(8, 5)); const r1 = lanza(() => p1.E("atacar", { atacante: "Nerea", objetivo: p1.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10 })); liberarDados();
  t(/Cazador de manada \+1/.test(r1), "+1 al ataque con un aliado adyacente al objetivo (plano)");
  const p2 = mk("orca"); p2.E("plano", { escena: "orilla", poner: [{ nombre: "Nerea" }] }); p2.E("plano", { poner: [{ nombre: p2.j.nombre, ref: "Nerea", direccion: "N", metros: 1.5 }, { nombre: "Hugo", ref: p2.j.nombre, direccion: "E", metros: 9 }] });
  fijar(dado(20, 15), dado(8, 5)); const r2 = lanza(() => p2.E("atacar", { atacante: "Nerea", objetivo: p2.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10 })); liberarDados();
  t(!/Cazador de manada/.test(r2), "con el aliado lejos, no hay bono");
  const p3 = mk("orca"); fijar(dado(20, 15), dado(8, 5)); const r3 = lanza(() => p3.E("atacar", { atacante: "Nerea", objetivo: p3.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "manada" })); liberarDados();
  t(/Cazador de manada \+1/.test(r3), "sin plano, el DM lo afirma con rasgo «manada»");
  const p4 = mk("tiburon"); const r4 = lanza(() => p4.E("atacar", { atacante: "Nerea", objetivo: p4.j.nombre, arma: "Espada larga", dano: "1d8+3", ca: 10, rasgo: "manada" }));
  t(/ERROR/.test(r4) && /Orca/.test(r4), "solo la Orca", r4.slice(0, 70));
  // Ecolocalización: 18 m bajo el agua y 9 m en tierra
  const pr = (mm: ReturnType<typeof mk>, motivo: string, extra: object = {}) => lanza(() => mm.E("prueba", { quien: "Nerea", habilidad: "percepcion", cd: 12, motivo, ...extra }));
  const e = mk("orca", { combate: false }); e.E("agua", { accion: "sumergir", quienes: ["Nerea"] });
  t(/ventaja: Ecolocalización/.test(pr(e, "oye con el sonar qué se mueve en las aguas turbias")), "Ecolocalización: bajo el agua, ventaja por oído o sonar");
  t(!/ventaja/.test(pr(e, "busca una llave")), "con otro motivo, normal");
  const t2 = mk("orca", { combate: false });
  t(/ventaja: Ecolocalización/.test(pr(t2, "oye con el sonar qué se mueve en la oscuridad")) && /ventaja: Ecolocalización/.test(pr(t2, "escucha el ruido de pasos")) && /ventaja: Ecolocalización/.test(pr(t2, "capta el eco de la cueva")), "en TIERRA también: sonar, oído, ruido, eco u oscuridad");
  t(!/ventaja/.test(pr(t2, "busca una llave")) && !/ventaja/.test(pr(mk("tiburon", { combate: false }), "oye con el sonar qué se mueve en la oscuridad")), "en tierra con otro motivo, o sin ser Orca, normal");
  { const g = mk("orca"); g.E("plano", { escena: "orilla", poner: [{ nombre: "Nerea" }] });
    g.E("plano", { poner: [{ nombre: g.j.nombre, ref: "Nerea", direccion: "N", metros: 12 }] });
    t(!/ventaja/.test(pr(g, "oye con el sonar", { objetivo: g.j.nombre })), "en tierra, a 12 m (más de 9 m con plano): sin ventaja");
    g.E("plano", { poner: [{ nombre: g.j.nombre, ref: "Nerea", direccion: "N", metros: 8 }] });
    t(/ventaja: Ecolocalización/.test(pr(g, "oye con el sonar", { objetivo: g.j.nombre })), "en tierra, a 8 m: ventaja");
    g.E("agua", { accion: "sumergir", quienes: ["Nerea"] });
    g.E("plano", { poner: [{ nombre: g.j.nombre, ref: "Nerea", direccion: "N", metros: 16 }] });
    t(/ventaja: Ecolocalización/.test(pr(g, "oye con el sonar", { objetivo: g.j.nombre })), "bajo el agua, a 16 m: ventaja (18 m)");
    g.E("plano", { poner: [{ nombre: g.j.nombre, ref: "Nerea", direccion: "N", metros: 20 }] });
    t(!/ventaja/.test(pr(g, "oye con el sonar", { objetivo: g.j.nombre })), "bajo el agua, a 20 m: sin ventaja"); }
}

// ---- 7b. Orca: Pulso de ecolocalización (nivel nvl(5): 1 objetivo; nvl(9): 2; nvl(13): 3 y 2 usos) — aturdido breve por el sistema de estados
{
  const ogros = (nivel: number, n = 1) => {
    const m = mk("orca", { enemigo: "Ogro", nivel, combate: false });
    for (let i = 1; i < n; i++) m.E("aparecer_criatura", { plantilla: "Ogro", nombre: `Ogro ${i + 1}`, repetir: true });
    const js = Object.values(m.p.jefes) as any[]; for (const j of js) { j.pv = j.pv_max = 500; j.condiciones ??= []; }
    m.E("iniciativa", { participantes: ["Nerea", "Hugo", ...js.map((j) => j.nombre)] });
    m.p.combate!.orden = [{ nombre: "Nerea", total: 20 }, { nombre: "Hugo", total: 15 }, ...js.map((j, i) => ({ nombre: j.nombre, total: 10 - i }))];
    return { ...m, js };
  };
  const pulso = (m: ReturnType<typeof ogros>, objs: string[]) => lanza(() => m.E("usar_recurso", { quien: "Nerea", recurso: "Pulso", objetivos: objs }));
  t(objetivosPulso(nvl(5) - 1) === 0 && objetivosPulso(nvl(5)) === 1 && objetivosPulso(nvl(9)) === 2 && objetivosPulso(nvl(13)) === 3 && usosPulso(nvl(13) - 1) === 1 && usosPulso(nvl(13)) === 1 && USOS_PULSO_NVL13 === 1, "datos: 0 / 1 / 2 / 3 objetivos y 1 uso a todos los niveles (atenuado: con 2 usos la Orca daba +13 de neto)");
  { const m = ogros(nvl(5) - 1); const r = pulso(m, [m.js[0].nombre]);
    t(/ERROR/.test(r) && /no tiene/.test(r) && !recursosDe(m.nerea()).some((x) => x.def.nombre === "Pulso"), "antes del nivel nvl(5) no hay Pulso", r.slice(0, 90)); }
  { const m = ogros(nvl(5)); const j = m.js[0];
    t(recursosDe(m.nerea()).some((x) => x.def.nombre === "Pulso" && x.max === 1) && /Pulso 1\/1 \(descanso corto\)/.test(fichaTexto(m.nerea())), "desde nvl(5): Pulso 1/1 por descanso corto en la ficha");
    const sin = pulso(m, []); t(/ERROR/.test(sin) && /a quién/.test(sin) && !(m.nerea().gastados ?? {}).Pulso, "sin objetivos no se gasta", sin.slice(0, 80));
    const mucho = pulso({ ...m, js: m.js } as any, [j.nombre, "Hugo"]); t(/ERROR/.test(mucho) && /hasta 1 objetivo/.test(mucho) && !(m.nerea().gastados ?? {}).Pulso, "a su nivel solo 1 objetivo: dos se rechazan sin gastar", mucho.slice(0, 100));
    m.E("plano", { escena: "cueva", poner: [{ nombre: "Nerea" }] }); m.E("plano", { poner: [{ nombre: j.nombre, ref: "Nerea", direccion: "N", metros: 15 }] });
    const lejos = pulso(m, [j.nombre]); t(/ERROR/.test(lejos) && /llega a 9 m/.test(lejos) && !(m.nerea().gastados ?? {}).Pulso && !j.condiciones.length, "a 15 m no llega (9 m) y no se gasta", lejos.slice(0, 100));
    m.E("plano", { poner: [{ nombre: j.nombre, ref: "Nerea", direccion: "N", metros: 8 }] });
    fijar(dado(20, 5)); const r = pulso(m, [j.nombre]); liberarDados();
    t(j.condiciones.some((x: string) => /^aturdido/.test(x)) && /CD 13/.test(r) && /CON/.test(r) && /Pulso/.test(r), "a 8 m: aturdido si falla la salvación de CON (CD 8 + competencia 3 + CON 2 = 13)", `${j.condiciones.join("|")} :: ${r.slice(0, 140)}`);
    t(/hasta el final de su siguiente turno/.test(r) && !/daño de/.test(r), "dura hasta el final de su siguiente turno, sin daño");
    t((m.nerea().gastados ?? {}).Pulso === 1 && /Pulso 0\/1/.test(fichaTexto(m.nerea())), "gasta su uso");
    const r2 = pulso(m, [j.nombre]); t(/ERROR/.test(r2) && /ya gastó/.test(r2), "una vez por descanso corto", r2.slice(0, 80));
    m.E("terminar_combate", {}); m.E("descanso", { tipo: "corto" }); t(!(m.nerea().gastados ?? {}).Pulso, "el descanso corto lo devuelve");
    m.E("siguiente_asalto", {});
    t(!j.condiciones.some((x: string) => /aturdido/.test(x)), "al cambiar de asalto el aturdimiento ha terminado (dura un turno)", j.condiciones.join("|")); }
  { const m = ogros(nvl(5)); fijar(dado(20, 15)); const r = pulso(m, [m.js[0].nombre]); liberarDados();
    t(!m.js[0].condiciones.some((x: string) => /aturdido/.test(x)) && /aguanta/.test(r) && (m.nerea().gastados ?? {}).Pulso === 1, "si supera la salvación, no se aturde (y el uso se gasta)", r.slice(0, 120)); }
  { const m = ogros(nvl(5)); m.js[0].definicion = { ...m.js[0].definicion, inmunidadesCondicion: ["paralizado"] };
    fijar(dado(20, 1)); const r = pulso(m, [m.js[0].nombre]); liberarDados();
    t(!m.js[0].condiciones.some((x: string) => /aturdido/.test(x)) && /inmune a la condición/.test(r), "un inmune a la parálisis no lo sufre (aviso claro)", r.slice(0, 140)); }
  { const m = ogros(nvl(9), 2); const [a, b] = m.js;
    const tres = pulso(m, [a.nombre, b.nombre, "Hugo"]); t(/ERROR/.test(tres) && /hasta 2 objetivos/.test(tres) && !(m.nerea().gastados ?? {}).Pulso, "tres objetivos se rechazan sin gastar", tres.slice(0, 80));
    fijar(dado(20, 5, 5)); const r = pulso(m, [a.nombre, b.nombre]); liberarDados();
    t([a, b].every((x) => x.condiciones.some((c: string) => /^aturdido/.test(c))) && (m.nerea().gastados ?? {}).Pulso === 1, "nivel nvl(9): hasta 2 objetivos, un solo uso", r.slice(0, 80)); }
  { const m = ogros(nvl(13), 3); const [a, b, c] = m.js;
    m.E("guardar_personaje", { don_arcano: false, nombre: "Delfa", jugador: "Bea", raza: "Tritón de las Mareas", subespecie: "orca", clase: "Mercenario del Cuervo", nivel: nvl(13), pv_max: 30, ca: 12, atributos: ATRS, inventario: [] });
    t(recursosDe(m.nerea()).find((x) => x.def.nombre === "Pulso")?.max === 1 && /Pulso 1\/1/.test(fichaTexto(m.nerea())), "nivel nvl(13): sigue siendo 1 uso por descanso corto (atenuado)");
    fijar(dado(20, 5, 5, 5)); pulso(m, [a.nombre, b.nombre, c.nombre]); liberarDados();
    t([a, b, c].every((x) => x.condiciones.some((k: string) => /^aturdido/.test(k))) && (m.nerea().gastados ?? {}).Pulso === 1, "nivel nvl(13): hasta 3 objetivos con el único uso");
    const otra = pulso(m, [a.nombre]); t(/ERROR/.test(otra) && /ya gastó/.test(otra), "y no hay segundo uso", otra.slice(0, 60));
    // nunca encadena dos turnos: al terminar el aturdimiento, es inmune ese asalto (aunque otra Orca lo intente)
    m.E("siguiente_asalto", {});
    t(!a.condiciones.some((k: string) => /aturdido/.test(k)), "el aturdimiento terminó con el asalto");
    fijar(dado(20, 1, 1, 1)); const r2 = lanza(() => m.E("usar_recurso", { quien: "Delfa", recurso: "Pulso", objetivos: [a.nombre] })); liberarDados();
    t(!a.condiciones.some((k: string) => /aturdido/.test(k)) && /acaba de recuperarse/.test(r2) && /este asalto es inmune/.test(r2) && (m.p.personajes.Delfa.gastados ?? {}).Pulso === 1, "otro Pulso al asalto siguiente no lo encadena: acaba de recuperarse y es inmune ese asalto (el uso se gasta)", r2.slice(0, 160));
    m.E("siguiente_asalto", {}); m.p.personajes.Delfa.gastados = {};
    fijar(dado(20, 1)); lanza(() => m.E("usar_recurso", { quien: "Delfa", recurso: "Pulso", objetivos: [a.nombre] })); liberarDados();
    t(a.condiciones.some((k: string) => /^aturdido/.test(k)), "pasado el asalto de inmunidad, se le puede aturdir otra vez"); }
  { const o = mk("tiburon", { nivel: nvl(13) }); const ro = lanza(() => o.E("usar_recurso", { quien: "Nerea", recurso: "Pulso", objetivos: [o.j.nombre] })); t(/ERROR/.test(ro), "las demás subespecies no lo tienen", ro.slice(0, 60)); }
  { const m = ogros(nvl(5)); const aut = rasgosAutomaticos(m.nerea()).join(" | "); t(/Orca: Pulso de ecolocalización/.test(aut) && /Orca: Ecolocalización/.test(aut), "el DM ve el Pulso como automático", aut.slice(0, 60)); }
}

// ---- 8. Pez linterna: Destello
{
  const m = mk("pez_linterna", { enemigo: "Ogro" }); const ogro = m.j; // Ogro: CON +3 → con un 5 falla (8 < 12) y con un 15 supera
  t(recursosDe(m.nerea()).some((x) => x.def.nombre === "Destello") && /Destello 1\/1 \(descanso corto\)/.test(fichaTexto(m.nerea())), "Destello como uso por descanso corto en la ficha");
  const sin = lanza(() => m.E("usar_recurso", { quien: "Nerea", recurso: "Destello" }));
  t(/ERROR/.test(sin) && /a quién/.test(sin) && !(m.nerea().gastados ?? {}).Destello, "sin objetivo no se gasta", sin.slice(0, 80));
  m.E("plano", { escena: "cueva", poner: [{ nombre: "Nerea" }] }); m.E("plano", { poner: [{ nombre: ogro.nombre, ref: "Nerea", direccion: "N", metros: 30 }] });
  const lejos = lanza(() => m.E("usar_recurso", { quien: "Nerea", recurso: "Destello", objetivo: ogro.nombre }));
  t(/ERROR/.test(lejos) && /9 m/.test(lejos) && !(m.nerea().gastados ?? {}).Destello, "a 30 m no llega (9 m) y no se gasta", lejos.slice(0, 100));
  m.E("plano", { poner: [{ nombre: ogro.nombre, ref: "Nerea", direccion: "N", metros: 8 }] }); // el enemigo se recoloca a 8 m
  fijar(dado(20, 5)); const r = lanza(() => m.E("usar_recurso", { quien: "Nerea", recurso: "Destello", objetivo: ogro.nombre })); liberarDados();
  t(ogro.condiciones.some((x: string) => /^cegado/.test(x)) && /CD 12/.test(r) && /Destello/.test(r), "a 9 m o menos: cegado si falla la salvación de CON (CD 12)", `${ogro.condiciones.join("|")} :: ${r.slice(0, 120)}`);
  t(!/daño de radiante/.test(r) && /por el Destello/.test(r), "el mensaje habla del Destello y no de daño radiante");
  t((m.nerea().gastados ?? {}).Destello === 1 && /Destello 0\/1/.test(fichaTexto(m.nerea())), "gasta su uso");
  const r2 = lanza(() => m.E("usar_recurso", { quien: "Nerea", recurso: "Destello", objetivo: ogro.nombre }));
  t(/ERROR/.test(r2) && /ya gastó/.test(r2), "una vez por descanso corto", r2.slice(0, 80));
  m.E("terminar_combate", {}); m.E("descanso", { tipo: "corto" });
  t(!(m.nerea().gastados ?? {}).Destello, "el descanso corto lo devuelve");
  const s = mk("pez_linterna", { enemigo: "Ogro" }); fijar(dado(20, 15)); const rs = lanza(() => s.E("usar_recurso", { quien: "Nerea", recurso: "Destello", objetivo: s.j.nombre })); liberarDados();
  t(!s.j.condiciones.some((x: string) => /cegado/.test(x)) && /aguanta el Destello|aguanta/.test(rs) && (s.nerea().gastados ?? {}).Destello === 1, "si supera la salvación, no se ciega (y el uso se gasta)", rs.slice(0, 100));
  const o = mk("tiburon"); const ro = lanza(() => o.E("usar_recurso", { quien: "Nerea", recurso: "Destello", objetivo: o.j.nombre }));
  t(/ERROR/.test(ro), "las demás subespecies no lo tienen", ro.slice(0, 60));
  const aut = rasgosAutomaticos(m.nerea()).join(" | ");
  t(/Pez linterna: Destello/.test(aut) && /Visión en la oscuridad de 36 m/.test(estadoParaDM(m.p)), "el DM ve el Destello como automático y la visión de 36 m como cosa suya", aut.slice(0, 80));
}

// ---- 8b. Pez linterna: conserva visión de 36 m, luz de 3 m y Destello; ve a través de la oscuridad mágica y tiene ventaja contra la magia de oscuridad
{
  const lin = buscarSubespecie("pez_linterna")!;
  t(/36 m/.test(lin.utilidad) && /luz propia de 3 m/.test(lin.utilidad) && /Destello/.test(lin.combate) && /9 m/.test(lin.combate), "CONSERVA la visión en la oscuridad de 36 m, la luz propia de 3 m y el Destello (a 9 m)", lin.utilidad.slice(0, 80));
  t(/oscuridad mágica/.test(lin.utilidad) && /Oscuridad total/.test(lin.utilidad) && /Noche cerrada/.test(lin.utilidad) && /Absorber la luz/.test(lin.utilidad) && /Eclipse del Bakunawa/.test(lin.utilidad) && /ventaja en las salvaciones contra la magia de oscuridad/.test(lin.utilidad), "la ayuda nombra la oscuridad mágica y la ventaja en salvaciones");
  const m = mk("pez_linterna", { combate: false });
  const dm = estadoParaDM(m.p);
  t(/Visión en la oscuridad de 36 m y luz propia de 3 m/.test(dm) && /Oscuridad mágica: la desventaja de ataques y pruebas de vista/.test(dm), "el estado del DM conserva la visión y describe la oscuridad mágica como cosa suya", "");
  t(/Pez linterna: Ojos de abismo: ventaja en las salvaciones contra magia de oscuridad/.test(rasgosAutomaticos(m.nerea()).join(" | ")), "y lista la ventaja en salvaciones como automática");
  t(recursosDe(m.nerea()).some((x) => x.def.nombre === "Destello"), "el Destello sigue como uso por descanso corto");
  // Salvaciones: ventaja por el motivo (hechizos de tema oscuridad y efectos de oscuridad mágica)
  const sv = (mm: ReturnType<typeof mk>, motivo: string, quien = "Nerea") => lanza(() => mm.E("prueba", { quien, tipo: "salvacion", atributo: "con", cd: 13, motivo }));
  const oscuros = HECHIZOS.filter((h) => h.tema === "oscuridad");
  t(oscuros.length === 7 && oscuros.every((h) => MAGIA_OSCURIDAD.test(h.nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""))), "el detector cubre TODOS los hechizos de tema «oscuridad» del catálogo (7: los 6 del encargo y Noche absoluta)", oscuros.map((h) => h.nombre).join(", "));
  for (const h of oscuros) t(/ventaja: Ojos de abismo/.test(sv(m, `salvación contra ${h.nombre}`)), `ventaja contra ${h.nombre}`);
  t(/ventaja: Ojos de abismo/.test(sv(m, "la Tinta negra del hechicero a su cara")) && /ventaja: Ojos de abismo/.test(sv(m, "el Eclipse del Bakunawa lo envuelve")) && /ventaja: Ojos de abismo/.test(sv(m, "una nube de oscuridad mágica")), "también por el motivo libre: Tinta negra, Eclipse del Bakunawa, oscuridad mágica");
  t(!/ventaja/.test(sv(m, "la Bola de fuego del hechicero")) && !/ventaja/.test(sv(m, "el Aullido del Eclipse de Vaskar")) && !/ventaja/.test(sv(m, "un golpe de frío")), "con otra magia (fuego, el Aullido del Eclipse, frío), tirada normal");
  t(!/ventaja/.test(sv(mk("orca", { combate: false }), "salvación contra Tinta negra")) && !/ventaja/.test(sv(mk(undefined, { combate: false }), "salvación contra Tinta negra")) && !/ventaja/.test(sv(m, "salvación contra Tinta negra", "Hugo")), "solo el Pez linterna: ni otras subespecies, ni el Tritón sin ella, ni otra raza");
  // La oscuridad mágica de área no se le aplica como condición; a los demás sí
  const c1 = lanza(() => m.E("condicion", { objetivo: "Nerea", accion: "aplicar", condicion: "bajo el eclipse (oscuridad mágica: desventaja en ataques y pruebas que dependan de la vista; solo sin visión mágica)" }));
  t(/Pez linterna/.test(c1) && /Ojos de abismo/.test(c1) && !m.nerea().condiciones.some((x: string) => /eclipse/.test(x)), "«bajo el eclipse» (Bakunawa): no se le aplica y lo dice", c1.slice(0, 110));
  const c2 = lanza(() => m.E("condicion", { objetivo: "Nerea", accion: "aplicar", condicion: "cegado", nota: "Oscuridad total" }));
  t(/Ojos de abismo/.test(c2) && !m.nerea().condiciones.some((x: string) => /cegado/.test(x)), "ni la ceguera por la «oscuridad total» de área", c2.slice(0, 90));
  const c3 = lanza(() => m.E("condicion", { objetivo: "Hugo", accion: "aplicar", condicion: "bajo el eclipse (oscuridad mágica: desventaja en ataques y pruebas que dependan de la vista)" }));
  t(!/Ojos de abismo/.test(c3) && m.p.personajes.Hugo.condiciones.some((x: string) => /eclipse/.test(x)), "a un compañero sin ese rasgo, sí", c3.slice(0, 80));
  const c4 = lanza(() => m.E("condicion", { objetivo: "Nerea", accion: "aplicar", condicion: "cegado", nota: "Tinta negra" }));
  t(!/Ojos de abismo/.test(c4) && m.nerea().condiciones.some((x: string) => /cegado/.test(x)), "la ceguera por un hechizo cuya salvación FALLÓ (Tinta negra) sí se aplica: lo que tiene es ventaja para evitarla", c4.slice(0, 80));
  t(VE_EN_OSCURIDAD_MAGICA.test("bajo el eclipse") && !VE_EN_OSCURIDAD_MAGICA.test("cegado tinta negra"), "datos: la exención solo cubre la oscuridad mágica de área");
  const o = mk("orca", { combate: false }); const c5 = lanza(() => o.E("condicion", { objetivo: "Nerea", accion: "aplicar", condicion: "bajo el eclipse (oscuridad mágica)" }));
  t(!/Ojos de abismo/.test(c5) && o.nerea().condiciones.some((x: string) => /eclipse/.test(x)), "otra subespecie: sí se le aplica", c5.slice(0, 70));
}

// ---- 9. Formulario, catálogo y ayuda
{
  const f: DatosFicha = { nombre: "Nerea", jugador: "Ana", genero: "Femenino", raza: "Tritón de las Mareas", clase: "Mercenario del Cuervo", veterania: "curtido", personalidad: ["prudente"], base: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, metodo: "estandar", tipo: "", linaje: "", trasfondo: "Hija de estibadores del estuario, huyó de un puerto que la despreciaba.", extra: "" };
  const e = validarFicha(f);
  t(e.some((x) => /subespecie/i.test(x)), "el formulario exige subespecie al elegir Tritón", e.join(" | ").slice(0, 100));
  t(validarFicha({ ...f, subespecie: "delfin" }).some((x) => /subespecie/i.test(x)), "una subespecie inventada tampoco vale");
  t(!validarFicha({ ...f, subespecie: "tiburon" }).some((x) => /subespecie/i.test(x)), "con subespecie válida no hay error");
  t(!validarFicha({ ...f, raza: "Humano del Faro", subespecie: undefined, dote: "terco" }).some((x) => /subespecie/i.test(x)), "otras razas no la piden");
  const txt1 = textoFicha({ ...f, subespecie: "orca" });
  t(/subespecie Orca/.test(txt1) && /guardar_personaje \{subespecie: «orca»\}/.test(txt1) && /Piel negra y blanca/.test(txt1), "el mensaje al DM lleva la subespecie y cómo guardarla", (/Raza:[^\n]*/.exec(txt1) ?? [""])[0].slice(0, 100));
  t(!/ubespecie/.test(textoFicha({ ...f, raza: "Humano del Faro", subespecie: "orca" })), "en otra raza se ignora");
  t(DATOS_FORMULARIO.subespecies.raza === "Tritón de las Mareas" && DATOS_FORMULARIO.subespecies.lista.length === 6 && DATOS_FORMULARIO.subespecies.lista.every((s) => s.aspecto && s.combate && s.utilidad), "datos del formulario: seis, con descripción");
  t(DATOS_FORMULARIO.razas.find((r) => r.nombre === "Tritón de las Mareas")!.descripcion.length < 1100 && !/Tiburón|Raya/.test(DATOS_FORMULARIO.razas.find((r) => r.nombre === "Tritón de las Mareas")!.descripcion), "la descripción de la raza común no se alarga");
  const c = comando(nuevaPartida(), "/razas")!.texto;
  t(/Subespecies del Tritón/.test(c) && /Pez linterna/.test(c) && /Piel gris áspera/.test(c), "el catálogo de /razas la lista para los jugadores");
  const cr = consultarReglas("razas_clases");
  t(/Subespecies del Tritón/.test(cr) && /Cazador de manada/.test(cr), "consultar_reglas razas_clases también");
  const m = mk("anguila", { combate: false });
  const ay = ayuda(m.p, "Nerea", "raza", "Tritón de las Mareas");
  t(/Anguila/.test(ay.titulo) && ay.cuerpo.some((x) => /Tu subespecie: Anguila/.test(x) && /Descarga/.test(x)), "la ayuda de la raza muestra la subespecie del personaje", ay.titulo);
  t(fichaClicable(m.nerea()).flat().some((s) => s.k?.tipo === "raza" && /\(Anguila\)/.test(s.t)), "en la ficha, «Tritón de las Mareas (Anguila)» es pulsable");
  const hu = ayuda(m.p, "Hugo", "raza", "Humano del Faro");
  t(!hu.cuerpo.some((x) => /subespecie/i.test(x)), "la ayuda de otra raza no cambia");
  const sin = mk(undefined, { combate: false }); const ay2 = ayuda(sin.p, "Nerea", "raza", "Tritón de las Mareas");
  t(!ay2.cuerpo.some((x) => /subespecie/i.test(x)) && ay2.titulo === "Tritón de las Mareas", "el Tritón sin subespecie: ayuda de siempre");
}

console.log(`${ok} ok, ${mal} fallas`);
