// Votos vinculantes a la magia (docs/VOTOS.md; BALANCE §48): botín raro solo con `reglas_votos`, sellado con uno de tres medios (pergamino, grimorio, oficiante), un voto vigente,
// beneficio aplicado por el motor, ruptura con maldición mecánica, expiación, disolución, ecos y partidas antiguas idénticas. Datos sintéticos; solo lore público.
import { nuevaPartida, normalizarPartida, fichaTexto, fichaCorta } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { generarBotinDe } from "../../src/botin.ts";
import { sistemaWeb, catalogoCompacto, consultarReglas } from "../../src/prompt-web.ts";
import { iniciarRegistroDados } from "../../src/dados.ts";
import { valor } from "../../src/reglas.ts";
import { bonoVoto, ecoVoto, tributoVoto, VOTOS_CATALOGO, VERSION_REGLAS_VOTOS, textoBeneficio } from "../../src/votos_base.ts";
import { leerPapelDeVoto } from "../../src/votos.ts";
import { ayuda, fichaClicable } from "../../src/ayuda.ts";
import { leerPergamino } from "../../src/pergaminos_base.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, c ? "" : x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const d20 = (...v: number[]) => iniciarRegistroDados(v.map((valor) => ({ caras: 20, valor })));
const ATRS = { fue: 14, des: 14, con: 14, int: 14, sab: 14, car: 12 };

function mesa(antigua = false) {
  const P = nuevaPartida(); normalizarPartida(P);
  if (antigua) delete (P as any).reglas_votos;
  const E = (n: string, d: object): any => ejecutar(n, d, P);
  E("tiempo", { fijar: { dia: 1, hora: 9 } });
  const pj = (nombre: string, extra: object = {}) => E("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 40, ca: 14, atributos: ATRS, inventario: ["Espada larga"], dote: "Terco", ...extra });
  const dru = (nombre: string, extra: object = {}) => E("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase: "Druida", nivel: 1, pv_max: 30, ca: 13, atributos: ATRS, inventario: ["Bastón", "Honda"], ...extra });
  const pnj = (nombre: string, rol: string, en_escena = true) => E("pnj", { nombre, rol, voz: "Pausada y seca", quiere: "Que le paguen", actitud: "neutral", en_escena });
  const voto = (nombre: string, v: object) => lanza(() => E("modificar_personaje", { nombre, voto: v }));
  return { P, E, pj, dru, pnj, voto, p: (n: string) => P.personajes[n] as any, segs: () => (P as any).reloj?.segundos as number };
}
const botines = (P: any, n: number, b: object) => { let con = 0; const ids: string[] = []; for (let i = 0; i < n; i++) { if (i % 50 === 0) { P.objetos = {}; delete P.botinPendiente; } const r = generarBotinDe(P, { cantidad: 2, ...b } as any); const l = r.dm.split("\n").filter((x: string) => /^- (Pergamino|Grimorio) de voto: /.test(x)); if (l.length) con++; ids.push(...l); } return { con, ids }; };

// ---- 1. Interruptor y botín raro
{ const m = mesa(true);
  t(!(m.P as any).reglas_votos, "una partida antigua no trae reglas_votos (normalizarPartida no lo activa)");
  const a = botines(m.P, 300, { origen: "jefe", peligro: 5 }), b = botines(m.P, 300, { origen: "hallazgo", peligro: 4 });
  t(a.con + b.con === 0, "sin el interruptor ningún botín saca votos", `${a.con} ${b.con}`);
  m.pj("Vac"); m.p("Vac").inventario.push("Pergamino de voto: Hierro");
  t(/no usa votos vinculantes/.test(m.voto("Vac", { accion: "sellar", medio: "pergamino", cual: "hierro" })), "sin el interruptor sellar da error claro y no toca nada");
  t(!m.p("Vac").votos && m.p("Vac").inventario.includes("Pergamino de voto: Hierro"), "…y no se consume el papel"); }
{ const m = mesa(); t((m.P as any).reglas_votos === VERSION_REGLAS_VOTOS && VERSION_REGLAS_VOTOS === 1, "una partida nueva trae reglas_votos = 1");
  const n = 1200;
  const j = botines(m.P, n, { origen: "jefe", peligro: 4 }), h = botines(m.P, n, { origen: "hallazgo", peligro: 3 }), s = botines(m.P, n, { origen: "saqueo", peligro: 4 }), c = botines(m.P, n, { origen: "compra", peligro: 4 });
  t(j.con / n > 0.08 && j.con / n < 0.22, "jefe P4: ~14 % de los botines llevan un papel de voto", String(j.con / n));
  t(h.con / n > 0.012 && h.con / n < 0.065, "hallazgo P3: ~3 %", String(h.con / n));
  t(s.con === 0 && c.con === 0, "saqueos y tiendas nunca los dan");
  const p1 = botines(m.P, 400, { origen: "jefe", peligro: 1 }); t(p1.con === 0, "con peligro 1 no salen");
  const mat = botines(m.P, 400, { origen: "jefe", peligro: 5, categorias: ["material"] }); t(mat.con === 0, "con categorías sin «documento» no salen");
  const eq = botines(m.P, 400, { origen: "jefe", peligro: 5, calidad: "normal" }); t(eq.con === 0, "pedir equipo o calidad no los saca");
  t(j.ids.every((x) => /\[O\d+\] — \d+ po/.test(x) && /modificar_personaje/.test(x)), "cada papel es un objeto registrado [O#] con precio y la línea de uso");
  t(j.ids.some((x) => /^- Pergamino/.test(x)) && j.ids.some((x) => /^- Grimorio/.test(x)), "salen pergaminos y grimorios (estos, una minoría)");
  t(leerPergamino("Pergamino de voto: Hierro [O3]") === null && leerPapelDeVoto("Pergamino de voto: Hierro [O3]")?.voto.id === "hierro" && leerPapelDeVoto("Grimorio de voto: Sangre")?.libro === true, "el papel de voto no se confunde con un pergamino de hechizo y se lee con o sin [O#]"); }

// ---- 2. Sin ninguno de los tres medios: rechazado, sin tocar nada
{ const m = mesa(); m.pj("Ana"); m.p("Ana").oro = 1000; const segs = m.segs();
  t(/no es fácil.*medio/.test(m.voto("Ana", { accion: "sellar", cual: "hierro" })), "sin medio: error claro");
  t(/ningún Pergamino de voto/.test(m.voto("Ana", { accion: "sellar", medio: "pergamino", cual: "hierro" })), "pergamino sin papel en el inventario: error");
  t(/ningún Grimorio de voto/.test(m.voto("Ana", { accion: "sellar", medio: "grimorio", cual: "hierro" })), "grimorio sin papel: error");
  t(/Falta el oficiante/.test(m.voto("Ana", { accion: "sellar", medio: "oficiante", cual: "hierro" })), "oficiante sin nombre: error");
  t(/No conozco a «Fulano»/.test(m.voto("Ana", { accion: "sellar", medio: "oficiante", cual: "hierro", oficiante: "Fulano" })), "oficiante que no existe: error");
  m.pnj("Tabernero", "tabernero de El Cuervo Cojo");
  t(/no sabe de magia/.test(m.voto("Ana", { accion: "sellar", medio: "oficiante", cual: "hierro", oficiante: "Tabernero" })), "un PNJ sin rol de mago no oficia");
  m.pnj("Mago lejano", "hechicero retirado", false);
  t(/no está en la escena/.test(m.voto("Ana", { accion: "sellar", medio: "oficiante", cual: "hierro", oficiante: "Mago lejano" })), "un mago que no está en escena no oficia");
  t(/propio rito/.test(m.voto("Ana", { accion: "sellar", medio: "oficiante", cual: "hierro", oficiante: "Ana" })), "nadie oficia su propio voto");
  m.pj("Bruto"); t(/no sabe de magia|en pie|no puede oficiar/.test(m.voto("Ana", { accion: "sellar", medio: "oficiante", cual: "hierro", oficiante: "Bruto" })), "un PJ guerrero tampoco oficia");
  t(!m.p("Ana").votos && m.p("Ana").oro === 1000 && m.segs() === segs, "ningún rechazo gasta oro ni reloj ni sella nada"); }

// ---- 3. Pergamino: se consume, reloj, ficha, estado compacto y beneficio
{ const m = mesa(); m.pj("Ana"); m.p("Ana").inventario.push("Pergamino de voto: Hierro [O5]", "Pergamino de voto: Verdad [O6]");
  const antes = m.segs();
  t(/varios papeles/.test(m.voto("Ana", { accion: "sellar", medio: "pergamino" })), "con dos pergaminos, pide cuál");
  const r = m.voto("Ana", { accion: "sellar", medio: "pergamino", cual: "hierro" });
  t(/sella el Voto de Hierro/.test(r) && /carga:/.test(r) && /maldición si lo rompe: −2 FUE/.test(r), "sella el voto con el pergamino y explica beneficio, carga y maldición", r.slice(0, 300));
  t(!m.p("Ana").inventario.some((x: string) => /voto: Hierro/.test(x)) && m.p("Ana").inventario.some((x: string) => /voto: Verdad/.test(x)), "solo se consume el pergamino usado");
  t(m.segs() - antes === 3600, "el reloj corre 1 h", String(m.segs() - antes));
  const f = fichaTexto(m.p("Ana")); t(/⛓ Voto de Hierro: \+1 a ataque · carga: no huye/.test(f), "la ficha muestra el voto con su beneficio y su carga", f);
  t(/⛓ Hierro/.test(fichaCorta(m.p("Ana"))), "el estado compacto lo marca");
  t(bonoVoto(m.p("Ana"), "ataque") === 1 && bonoVoto(m.p("Ana"), "salv") === 0, "+1 a ataque (nivel 1) y nada más");
  t(/ya tiene 1 voto/.test(m.voto("Ana", { accion: "sellar", medio: "pergamino", cual: "verdad" })), "un solo voto activo sin el don: el segundo se rechaza (y no gasta el pergamino)");
  t(m.p("Ana").inventario.some((x: string) => /voto: Verdad/.test(x)), "…el pergamino sigue en el inventario"); }

// ---- 4. Grimorio: solo Hechicero/Druida con don mágico; no se gasta
{ const m = mesa(); m.pj("Ana"); m.p("Ana").inventario.push("Grimorio de voto: Hilo");
  t(/solo lo sella un Hechicero o un Druida con el don arcano mágico/.test(m.voto("Ana", { accion: "sellar", medio: "grimorio", cual: "hilo" })), "un guerrero no lee un grimorio de voto");
  m.dru("Sin", {}); m.p("Sin").inventario.push("Grimorio de voto: Hilo");
  t(/solo lo sella un Hechicero o un Druida con el don arcano mágico/.test(m.voto("Sin", { accion: "sellar", medio: "grimorio", cual: "hilo" })), "un Druida sin don mágico tampoco");
  m.dru("Savia", { don_arcano: true }); m.p("Savia").inventario.push("Grimorio de voto: Hilo [O9]");
  const antes = m.segs(); const r = m.voto("Savia", { accion: "sellar", medio: "grimorio", cual: "hilo" });
  t(/sella el Voto de Hilo/.test(r) && m.p("Savia").inventario.some((x: string) => /Grimorio de voto: Hilo/.test(x)) && m.segs() - antes === 7200, "el Druida con don lo sella (2 h) y el grimorio no se gasta", r.slice(0, 200)); }

// ---- 5. Oficiante: PNJ (oro, 4 h, negociación) y PJ lanzador
{ const m = mesa(); m.pj("Ana"); m.p("Ana").oro = 500; m.pnj("Orsolya", "hechicera de la Corte"); m.pnj("Sacerdote Beto", "sacerdote de Ka'i");
  const coste = 100 + 50 * 1;
  d20(2); const antes = m.segs(); const f = m.voto("Ana", { accion: "sellar", medio: "oficiante", cual: "hierro", oficiante: "Orsolya" });
  t(/no se deja convencer/.test(f) && m.p("Ana").oro === 500 && !m.p("Ana").votos && m.segs() - antes === 4 * 3600, "negociación fallida: pasan 4 h, no se paga y no se sella", f.slice(0, 300));
  t(/Persuasión/.test(f), "la negociación es de Persuasión");
  d20(20); const r = m.voto("Ana", { accion: "sellar", medio: "oficiante", cual: "hierro", oficiante: "Orsolya" });
  t(/sella el Voto de Hierro/.test(r) && m.p("Ana").oro === 500 - coste && m.p("Ana").votos?.[0]?.medio === "oficiante", `negociación lograda: ofrenda de ${coste} po y voto sellado`, r.slice(0, 300));
  const pobre = mesa(); pobre.pj("Pep"); pobre.p("Pep").oro = 10; pobre.pnj("Mago", "mago de feria");
  t(/no puede pagar la ofrenda/.test(pobre.voto("Pep", { accion: "sellar", medio: "oficiante", cual: "verdad", oficiante: "Mago" })), "sin oro para la ofrenda: error y no se sella");
  const c = mesa(); c.pj("Bel"); c.p("Bel").oro = 400; c.pj("Cantor", { clase: "Cantor de Pira" });
  const r2 = c.voto("Bel", { accion: "sellar", medio: "oficiante", cual: "temple", oficiante: "Cantor" });
  t(/sella el Voto de Temple/.test(r2) && c.p("Bel").oro === 400 - coste, "un PJ Cantor de Pira oficia (sin negociación)", r2.slice(0, 200));
  // voto libre
  const l = mesa(); l.pj("Lia"); l.p("Lia").oro = 400; l.pnj("Orsolya", "hechicera"); d20(20);
  t(/carga del voto libre/.test(l.voto("Lia", { accion: "sellar", medio: "oficiante", cual: "libre", oficiante: "Orsolya", libre: { beneficio: "ataque", carga: "no come carne", atributo: "con" } })), "voto libre con carga vaga: rechazado");
  d20(20); const rl = l.voto("Lia", { accion: "sellar", medio: "oficiante", cual: "libre", oficiante: "Orsolya", libre: { beneficio: "salvaciones", carga: "no pronuncia su nombre ante nadie ni firma con él", atributo: "car" } });
  t(/sella el Voto libre: \+1 a salvaciones/.test(rl) && bonoVoto(l.p("Lia"), "salv") === 1 && /Voto libre/.test(fichaTexto(l.p("Lia"))), "voto libre sellado con magnitud media", rl.slice(0, 250)); }

// ---- 6. Dos votos con el don mágico; uno sin él
{ const m = mesa(); m.dru("Savia", { don_arcano: true }); m.p("Savia").inventario.push("Pergamino de voto: Hilo", "Pergamino de voto: Camino", "Pergamino de voto: Sangre");
  t(/sella/.test(m.voto("Savia", { accion: "sellar", medio: "pergamino", cual: "hilo" })) && /sella/.test(m.voto("Savia", { accion: "sellar", medio: "pergamino", cual: "camino" })), "con el don mágico, dos votos");
  t(/ya tiene 2 voto/.test(m.voto("Savia", { accion: "sellar", medio: "pergamino", cual: "sangre" })), "…el tercero no"); }

// ---- 7. Beneficio aplicado por el motor (ataque, salvaciones, pruebas, hechizos, nivel)
{ const m = mesa(); m.pj("Ana", { nivel: 5 }); m.p("Ana").votos = [{ id: "verdad", medio: "pergamino" }];
  const P = m.p("Ana");
  t(bonoVoto(P, "hab", "persuasion") === 2 && bonoVoto(P, "hab", "atletismo") === 0 && bonoVoto(P, "hab") === 0, "Verdad suma +2 (nivel 5) solo a Persuasión, Perspicacia e Intimidación");
  d20(10); const r = txt(m.E("prueba", { quien: "Ana", habilidad: "persuasion", cd: 10, motivo: "convencer al guardia" }));
  t(/voto \+2/.test(r), "la prueba lo muestra en el desglose", r.slice(0, 200));
  P.votos = [{ id: "temple", medio: "pergamino" }];
  d20(10); const s = txt(m.E("prueba", { quien: "Ana", tipo: "salvacion", atributo: "des", cd: 14, motivo: "esquivar" }));
  t(bonoVoto(P, "salv") === 2 && /éxito/i.test(s), "Temple suma +2 a las salvaciones (10 + 2 + 2 = 14)", s.slice(0, 200));
  P.votos = [{ id: "sangre", medio: "pergamino" }, { id: "hierro", medio: "pergamino" }];
  t(bonoVoto(P, "ataque") === 2 && bonoVoto(P, "dano") === 1, "Sangre + Hierro: ataque +1 +1 y daño +1 (tope +3 por clase)");
  P.nivel = 13; t(bonoVoto(P, "ataque") === 3 && bonoVoto(P, "dano") === 2, "a nivel 13 la magnitud media es +2 (ataque tope +3)");
  P.votos = [{ id: "hilo", medio: "pergamino" }]; P.nivel = 1; t(bonoVoto(P, "hechizo") === 1, "Hilo suma al lanzamiento y a la CD de hechizos");
  m.pj("Cesar"); m.pj("Rival"); const C = m.p("Cesar"); C.votos = [{ id: "hierro", medio: "pergamino" }];
  m.E("tiempo", { fijar: { dia: 1, hora: 9 } });
  const a = txt(m.E("atacar", { atacante: "Cesar", objetivo: "Rival", arma: "espada larga", dano: "1d8", ca: 5, bono: 0 })); t(/voto \+1/.test(a), "el ataque lo suma y lo muestra en el desglose", a.slice(0, 300));
  C.votos = [{ id: "piedad", medio: "pergamino" }];
  d20(15); const b = txt(m.E("atacar", { atacante: "Cesar", objetivo: "Rival", arma: "espada larga", dano: "1d8", ca: 1, bono: 5 })); t(/⛓ Voto: \+1 al daño/.test(b), "con Piedad, un impacto suma +1 al daño", b.slice(0, 400)); }

// ---- 7b. Ayuda pulsable de la ficha
{ const m = mesa(); m.pj("Ana"); m.p("Ana").votos = [{ id: "hierro", medio: "pergamino" }];
  const trozos = fichaClicable(m.p("Ana")).flat();
  t(trozos.some((x) => x.k?.tipo === "rasgo" && x.k.nombre === "Voto de Hierro"), "«Voto de Hierro» es pulsable en la ficha");
  const a = ayuda(m.P, "Ana", "rasgo", "Voto de Hierro"); t(a.cuerpo.length === 4 && /Carga que debe cumplir/.test(a.cuerpo.join(" ")) && /−2 FUE/.test(a.cuerpo.join(" ")), "la ayuda explica beneficio, carga y maldición", a.cuerpo.join(" | ")); }

// ---- 8. Romper → maldición mecánica
{ const m = mesa(); m.pj("Ana", { nivel: 5 }); const P = m.p("Ana"); P.votos = [{ id: "hierro", medio: "pergamino" }]; P.oro = 900;
  const fue = valor(P, "fue");
  t(/Di en «motivo»/.test(m.voto("Ana", { accion: "romper" })), "romper exige motivo concreto");
  const r = m.voto("Ana", { accion: "romper", motivo: "huyó del combate dejando a sus compañeros" });
  t(/MALDICIÓN: −2 FUE/.test(r) && valor(P, "fue") === fue - 2, "romper: −2 al atributo ligado, ya contado en sus tiradas", r.slice(0, 300));
  t(bonoVoto(P, "ataque") === 0, "pierde el beneficio");
  t(/ROTO.*maldición activa: −2 FUE/.test(fichaTexto(P)) && /FUE \d+\([+-]?\d+\) \[maldición del voto −2\]/.test(fichaTexto(P)) && /\(maldición\)/.test(fichaCorta(P)), "la ficha y el estado compacto lo dicen");
  P.inventario.push("Pergamino de voto: Verdad");
  t(/maldición de voto sin expiar|ya tiene 1 voto/.test(m.voto("Ana", { accion: "sellar", medio: "pergamino", cual: "verdad" })), "con la maldición activa no sella otro voto");
  t(/ya tiene roto/.test(m.voto("Ana", { accion: "romper", motivo: "otra vez, por si acaso" })), "no se rompe dos veces");
  t(/primero hay que expiarlo/.test(m.voto("Ana", { accion: "disolver", oficiante: "X" })), "un voto roto no se disuelve: se expía");
  P.nivel = 13; t(valor(P, "fue") === fue - 3, "desde el nivel 13 la maldición es −3"); P.nivel = 5;
  // expiar
  t(/pide medio/.test(m.voto("Ana", { accion: "expiar" })), "expiar sin medio: error");
  t(/exige «motivo»/.test(m.voto("Ana", { accion: "expiar", medio: "mision", motivo: "ya" })), "la misión exige una penitencia concreta, no a voluntad");
  const e = m.voto("Ana", { accion: "expiar", medio: "mision", motivo: "volvió al campo de batalla y rescató al escuadrón entero" });
  t(/maldición se levanta/.test(e) && valor(P, "fue") === fue && bonoVoto(P, "ataque") === 1 && !P.votos[0].rota, "expiar por misión: la maldición cae y recupera beneficio y carga", e.slice(0, 250));
  m.voto("Ana", { accion: "romper", cual: "hierro", motivo: "pidió cuartel a mitad del combate" });
  m.pnj("Orsolya", "hechicera"); P.oro = 900; const segs = m.segs(); d20(20);
  const x = m.voto("Ana", { accion: "expiar", medio: "oficiante", oficiante: "Orsolya" });
  t(/maldición se levanta/.test(x) && P.oro === 900 - (100 + 50 * 5) && m.segs() - segs === 8 * 3600 && !P.votos[0].rota, "expiar con oficiante: ofrenda 100 + 50 × nivel, 8 h y negociación", x.slice(0, 250));
  t(/no tiene roto/.test(m.voto("Ana", { accion: "expiar", medio: "mision", motivo: "una penitencia que no hacía falta" })), "no se expía lo que no está roto"); }

// ---- 9. Disolver: no a voluntad (ofrenda doble ante un oficiante)
{ const m = mesa(); m.pj("Ana"); const P = m.p("Ana"); P.votos = [{ id: "hierro", medio: "pergamino" }]; P.oro = 1000; m.pnj("Orsolya", "hechicera");
  t(/Falta el oficiante/.test(m.voto("Ana", { accion: "disolver" })), "sin oficiante no se disuelve");
  d20(20); const r = m.voto("Ana", { accion: "disolver", oficiante: "Orsolya" });
  t(/disuelto/.test(r) && !P.votos && P.oro === 1000 - 2 * 150, "disolver cuesta el doble y quita el voto", r.slice(0, 250)); }

// ---- 10. Ecos (el DM decide) y tributo
{ const m = mesa(); m.pj("Ana", { nivel: 5 }); const P = m.p("Ana"); P.oro = 5;
  P.votos = [{ id: "verdad", medio: "pergamino" }];
  d20(10); const r = txt(m.E("prueba", { quien: "Ana", habilidad: "engano", cd: 10, motivo: "mentir al guardia" }));
  t(/⛓ Ana lleva el voto de Verdad.*¿esto lo vulnera\?/.test(r) && /accion: "romper"/.test(r), "una prueba de Engaño con Verdad da el eco", r.slice(0, 400));
  d20(10); t(!/⛓/.test(txt(m.E("prueba", { quien: "Ana", habilidad: "atletismo", cd: 10, motivo: "trepar" }))), "otra habilidad no da eco");
  t(ecoVoto(P, { tipo: "ataque", condicionesObjetivo: ["inconsciente"] }).length === 0, "Verdad no se ve afectado por un ataque");
  P.votos = [{ id: "piedad", medio: "pergamino" }];
  t(ecoVoto(P, { tipo: "ataque", condicionesObjetivo: ["rendido"] }).length === 1 && ecoVoto(P, { tipo: "ataque", condicionesObjetivo: ["derribado"] }).length === 0, "Piedad: eco al atacar a un rendido, no a un derribado");
  P.votos = [{ id: "temple", medio: "pergamino" }]; P.armadura = ["peto de cuero"];
  t(ecoVoto(P, { tipo: "ataque" }).length === 1, "Temple con armadura puesta: eco al atacar");
  P.votos = [{ id: "hilo", medio: "pergamino" }];
  t(ecoVoto(P, { tipo: "hechizo", escuela: "sombra" }).length === 1 && ecoVoto(P, { tipo: "hechizo", escuela: "fuego" }).length === 0, "Hilo: eco con magia negra");
  P.votos = [{ id: "pobreza", medio: "pergamino" }]; P.oro = 50;
  const o = txt(m.E("modificar_personaje", { nombre: "Ana", oro_cambio: 200 })); t(/⛓ Ana lleva el voto de Pobreza/.test(o), "Pobreza: al ganar oro por encima del tope (20 po por nivel), eco", o.slice(-300));
  P.votos = [{ id: "vigilia", medio: "pergamino" }];
  const d = txt(m.E("descanso", { tipo: "largo" })); t(/⛓ Ana lleva el voto de Vigilia/.test(d), "Vigilia: eco al descanso largo");
  P.votos = [{ id: "sangre", medio: "pergamino" }]; P.pv = 10;
  const ds = txt(m.E("descanso", { tipo: "largo" }));
  t(tributoVoto(P) === Math.round(P.pv_max * 0.2) && /Voto de Sangre: el tributo le cuesta \d+ PV/.test(ds) && P.pv === P.pv_max - tributoVoto(P), "Sangre: el descanso largo cobra el 20 % de los PV máximos", ds.slice(0, 300));
  P.votos[0].rota = { motivo: "x" }; t(tributoVoto(P) === 0, "roto, ya no hay tributo (ni beneficio)"); }

// ---- 11. Catálogo
{ t(VOTOS_CATALOGO.length === 9 && new Set(VOTOS_CATALOGO.map((v) => v.id)).size === 9, "catálogo de 9 votos");
  t(VOTOS_CATALOGO.every((v) => v.carga.length > 10 && v.efectos.length > 0 && textoBeneficio(v, 1).startsWith("+1")), "cada voto tiene beneficio, carga y atributo");
  const r = consultarReglas("votos");
  t(/Pergamino de voto/.test(r) && /Grimorio de voto/.test(r) && /oficiante/.test(r) && /MALDICIÓN/.test(r) && VOTOS_CATALOGO.every((v) => r.includes(v.nombre)), "consultar_reglas votos describe medios, catálogo y maldición"); }

// ---- 12. Sin votos todo idéntico; prompt fijo; juramento intacto
{ const a = mesa(), b = mesa(true); a.pj("Ana"); b.pj("Ana");
  t(fichaTexto(a.p("Ana")) === fichaTexto(b.p("Ana")) && fichaCorta(a.p("Ana")) === fichaCorta(b.p("Ana")), "sin votos sellados la ficha de una partida nueva y la de una antigua son idénticas");
  t(bonoVoto(a.p("Ana"), "ataque") === 0 && valor(a.p("Ana"), "fue") === 14, "sin votos no hay bonos ni penalizaciones");
  const len = sistemaWeb().length; t(len <= 59454 + 100, "el prompt fijo no crece más de ~100 caracteres", String(len));
  t(/ magia \| votos \| /.test(catalogoCompacto()) && /voto\?: \{/.test(catalogoCompacto()), "el catálogo compacto nombra el tema votos y el parámetro voto");
  const cab = mesa(); cab.E("guardar_personaje", { don_arcano: false, nombre: "Sir", jugador: "Sir", raza: "Humano del Faro", clase: "Caballero Juramentado", nivel: 1, pv_max: 40, ca: 16, atributos: ATRS, inventario: ["Espada larga"], dote: "Terco" });
  cab.p("Sir").inventario.push("Pergamino de voto: Hierro"); cab.p("Sir").oro = 0;
  t(/sella el Voto de Hierro/.test(cab.voto("Sir", { accion: "sellar", medio: "pergamino", cual: "hierro" })) && /jura ante/.test(txt(cab.E("juramento", { quien: "Sir", accion: "jurar", votos: ["Verdad"] }))), "un Caballero puede tener un voto mágico y su juramento: son independientes");
  const g = mesa(); g.pj("Ana"); g.p("Ana").votos = [{ id: "hierro", medio: "pergamino" }];
  g.E("guardar_personaje", { don_arcano: false, nombre: "Ana", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 40, ca: 14, atributos: ATRS, inventario: ["Espada larga"], dote: "Terco" });
  t(g.p("Ana").votos?.[0]?.id === "hierro", "volver a guardar la ficha conserva el voto"); }

// ---- Pasada final: un segundo papel del mismo voto no se gasta, y sin maldición `valor` es la cuenta de siempre (sin tope de 1)
{ const m = mesa(); m.pj("Ana"); m.p("Ana").inventario.push("Pergamino de voto: Hierro [O5]", "Pergamino de voto: Hierro [O6]");
  t(/Voto de Hierro|sella/.test(m.voto("Ana", { accion: "sellar", medio: "pergamino", cual: "hierro" })) && m.p("Ana").votos?.length === 1, "sella el primer Hierro");
  const r = m.voto("Ana", { accion: "sellar", medio: "pergamino" });
  t(/ERROR/.test(r) && m.p("Ana").votos.length === 1 && m.p("Ana").inventario.filter((x: string) => /Pergamino de voto: Hierro/.test(x)).length === 1, "el segundo papel del mismo voto se rechaza y no se consume", r.slice(0, 120));
  const q = m.p("Ana"); q.atributos.fue = 0; t(valor(q, "fue") === 0, "sin maldición, un atributo 0 sigue valiendo 0 (no se sube a 1)");
  q.votos[0].rota = { motivo: "huyó de un combate sin cuartel" }; t(valor(q, "fue") === 1, "con la maldición activa, el atributo no baja de 1"); }

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
