// Subespecies del Tritón de las Mareas (src/subespecies.ts, docs/BALANCE.md §23; propuesta a confirmar): una raza, seis subespecies que no cambian los atributos y dan un rasgo de
// combate y otro de utilidad. Tiburón (Mordisco y olfato de sangre), Raya (Aguijón con veneno, Aplanarse), Pez espada (nada 12 m, Embestida), Anguila (resistencia eléctrica,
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
function mk(sub: string | undefined, o: { raza?: string; enemigo?: string; combate?: boolean } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  const r = lanza(() => E("guardar_personaje", { don_arcano: false, nombre: "Nerea", jugador: "Ana", raza: o.raza ?? "Tritón de las Mareas", ...(sub ? { subespecie: sub } : {}), clase: "Mercenario del Cuervo", nivel: 1, pv_max: 30, ca: 12, atributos: ATRS, inventario: ["Espada larga"] }));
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

// ---- 3. Tiburón: Mordisco y olfato de sangre
{
  const m = mk("tiburon"); const ogro = m.j;
  fijar(dado(20, 15), dado(6, 4));
  const r = lanza(() => m.E("atacar", { atacante: "Nerea", objetivo: ogro.nombre, arma: "Mordisco", ca: 10 })); liberarDados();
  t(/IMPACTO/.test(r) && /1d6\[4\] \+ 3 = 7/.test(r) && ogro.pv_max - ogro.pv === 7, "Mordisco: 1d6 + FUE sin pasar daño ni arma", r.split("\n").find((l) => /Daño/.test(l)) ?? r.slice(0, 120));
  { const m2 = mk("tiburon"); fijar(dado(20, 15), dado(6, 4)); const ra = m2.E("atacar", { atacante: "Nerea", objetivo: m2.j.nombre, arma: "Mordisco", ca: 10 }); liberarDados();
    t(/1d6\[4\]\+3 = 7 perforante/.test(ra.aviso ?? ""), "el aviso lo marca perforante", (ra.aviso ?? "").slice(0, 120)); }
  const sin = mk(undefined);
  const r2 = lanza(() => sin.E("atacar", { atacante: "Nerea", objetivo: sin.j.nombre, arma: "Mordisco", ca: 10 }));
  t(!/1d6/.test(r2) && sin.j.pv === sin.j.pv_max, "el Tritón sin subespecie no tiene Mordisco", r2.slice(0, 80));
  const pr = (mm: ReturnType<typeof mk>, motivo: string, hab = "percepcion") => lanza(() => mm.E("prueba", { quien: "Nerea", habilidad: hab, cd: 12, motivo }));
  t(/ventaja: Olfato de sangre/.test(pr(m, "rastrea al herido por el olor de la sangre")) && /ventaja: Olfato de sangre/.test(pr(m, "huele a quien sangra bajo el agua turbia")), "Olfato de sangre: ventaja al rastrear a un herido (también bajo el agua)");
  t(!/ventaja/.test(pr(m, "mira el horizonte")) && !/ventaja/.test(pr(sin, "rastrea al herido por el olor de la sangre")), "sin motivo de sangre o sin subespecie, tirada normal");
  t(/ventaja: Olfato de sangre/.test(pr(m, "sigue el rastro de sangre", "supervivencia")), "también al rastrear (Supervivencia)");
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
  m.E("descanso", { tipo: "corto" });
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

// ---- 5. Pez espada: nada 12 m y Embestida
{
  const m = mk("pez_espada");
  const c = () => localizar(m.p, "Nerea");
  t(velocidadDe(m.p, c()).metros === 9, "en tierra, 9 m");
  m.E("agua", { accion: "entrar", quienes: ["Nerea"] });
  const v = velocidadDe(m.p, c());
  t(v.metros === 12 && v.motivos.some((x) => /nada a 12/.test(x)), "en el agua nada 12 m por asalto", JSON.stringify(v));
  const n = mk("tiburon"); n.E("agua", { accion: "entrar", quienes: ["Nerea"] });
  t(velocidadDe(n.p, localizar(n.p, "Nerea")).metros === 9, "otra subespecie sigue en 9 m");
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
  m.E("descanso", { tipo: "corto" });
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
  // Ecolocalización
  const pr = (mm: ReturnType<typeof mk>, motivo: string) => lanza(() => mm.E("prueba", { quien: "Nerea", habilidad: "percepcion", cd: 12, motivo }));
  const e = mk("orca", { combate: false }); e.E("agua", { accion: "sumergir", quienes: ["Nerea"] });
  t(/ventaja: Ecolocalización/.test(pr(e, "oye con el sonar qué se mueve en las aguas turbias")), "Ecolocalización: bajo el agua, ventaja por oído o sonar");
  t(!/ventaja/.test(pr(e, "busca una llave")), "con otro motivo, normal");
  const t2 = mk("orca", { combate: false }); t(!/ventaja/.test(pr(t2, "oye con el sonar qué se mueve en las aguas turbias")), "en tierra no hay sonar");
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
  m.E("descanso", { tipo: "corto" });
  t(!(m.nerea().gastados ?? {}).Destello, "el descanso corto lo devuelve");
  const s = mk("pez_linterna", { enemigo: "Ogro" }); fijar(dado(20, 15)); const rs = lanza(() => s.E("usar_recurso", { quien: "Nerea", recurso: "Destello", objetivo: s.j.nombre })); liberarDados();
  t(!s.j.condiciones.some((x: string) => /cegado/.test(x)) && /aguanta el Destello|aguanta/.test(rs) && (s.nerea().gastados ?? {}).Destello === 1, "si supera la salvación, no se ciega (y el uso se gasta)", rs.slice(0, 100));
  const o = mk("tiburon"); const ro = lanza(() => o.E("usar_recurso", { quien: "Nerea", recurso: "Destello", objetivo: o.j.nombre }));
  t(/ERROR/.test(ro), "las demás subespecies no lo tienen", ro.slice(0, 60));
  const aut = rasgosAutomaticos(m.nerea()).join(" | ");
  t(/Pez linterna: Destello/.test(aut) && /Visión en la oscuridad de 36 m/.test(estadoParaDM(m.p)), "el DM ve el Destello como automático y la visión de 36 m como cosa suya", aut.slice(0, 80));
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
