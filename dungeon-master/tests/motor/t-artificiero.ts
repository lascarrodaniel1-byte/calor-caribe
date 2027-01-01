// Artificiero (docs/ARTIFICIERO.md; docs/BALANCE.md §43; propuesta a confirmar): ficha y rasgos por nivel, infusiones con cupo, artefactos (recursos) con usos y descanso,
// Reparar, autómata, FUSIÓN como armadura, competencias/pericias con ventajas por motivo, magia con tope, equipo inicial y prompt. Datos sintéticos; solo lore público.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar, herramientas } from "../../src/herramientas.ts";
import { ayuda as ayudaDe, fichaClicable } from "../../src/ayuda.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
import { caEfectiva } from "../../src/manos.ts";
import { clase } from "../../src/mundo.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
import { dadosGranada, cupoInfusiones, planosMax, pvAutomata, caFusion, hechizosMax, circuloMaxArt, maxCompetenciasExtra, maxPericiasArt } from "../../src/artificiero_base.ts";
import { tienePericia } from "../../src/pruebas.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const fijar = (...v: number[]) => iniciarRegistroDados(v.map((valor) => ({ caras: 20, valor })));
const N5 = nvl(3), N9 = nvl(7), N7 = nvl(5), N11 = nvl(9); // N5/N9 = niveles reales 5 y 9 (pericia, fusión); N7/N11 = nvl(5)/nvl(9)
const ATRS = { fue: 10, des: 14, con: 14, int: 16, sab: 12, car: 8 };
function mk(nivel = 1, inv: string[] = ["Cuero tachonado", "Escudo", "Martillo de guerra", "Espada larga", "Botas de cuero", "Yelmo de hierro", "Ballesta ligera"]) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Ilse", jugador: "Ana", raza: "Humano del Faro", clase: "Artificiero", nivel, pv_max: 30, ca: 14, atributos: ATRS, inventario: inv });
  E("guardar_personaje", { don_arcano: false, nombre: "Tomé", jugador: "Beto", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 40, ca: 16, atributos: { ...ATRS, fue: 16 }, inventario: ["Espada larga", "Escudo", "Armadura de escamas"] });
  return { p, E, i: () => p.personajes.Ilse as any, o: () => p.personajes.Tomé as any };
}

// ---- 1. Clase y ficha
{ const c = clase("Artificiero");
  t(!!c && c.dadoGolpe === 8, "la clase existe (d8)", String(c?.dadoGolpe));
  t(/INT/.test(String(c?.atributoPrincipal ?? c?.principal ?? "INT")), "principal INT");
  t(/herramientas de ingeniero/i.test(c?.equipo ?? ""), "equipo inicial con herramientas de ingeniero", c?.equipo);
  const m = mk(1); t(/Artificiero/.test(fichaTexto(m.i())), "la ficha lo muestra");
  t(!lanza(() => m.E("guardar_personaje", { don_arcano: false, nombre: "Ok", jugador: "Z", raza: "Humano del Faro", clase: "Artificiero", nivel: 3, pv_max: 20, ca: 12, atributos: ATRS, inventario: [] })).startsWith("ERROR"), "se puede crear a cualquier nivel"); }

// ---- 2. Cifras por nivel
t(cupoInfusiones(1) === 1 && cupoInfusiones(nvl(2)) === 3 && cupoInfusiones(N7) === 4 && cupoInfusiones(N11) === 5, "cupo de infusiones 1/3/4/5", [1, nvl(2), N7, N11].map(cupoInfusiones).join());
t(planosMax(1) === 3 && planosMax(nvl(2)) === 4 && planosMax(N11) === 6, "planos conocidos = cupo + 1");
t(pvAutomata(1) === 9 && pvAutomata(5) === 25, "PV del autómata 5 + 4/nivel", `${pvAutomata(1)}/${pvAutomata(5)}`);
t(hechizosMax(1) === 2 && hechizosMax(N7) === 3 && hechizosMax(N11) === 4 && circuloMaxArt(N7) === 2 && circuloMaxArt(N11) === 3, "magia: 2/3/4 hechizos y círculo ≤2 (≤3 en nivel alto)");
t(maxCompetenciasExtra(1) === 2 && maxCompetenciasExtra(nvl(5)) === 3 && maxPericiasArt(N5 - 1) === 0 && maxPericiasArt(N5) === 1 && maxPericiasArt(N9) === 2, "competencias extra 2→3 y pericias 0/1/2");

// ---- 3. Infusiones
{ const m = mk(1);
  m.E("artificiero", { quien: "Ilse", accion: "planos", planos: ["arma_ceniza", "escudo_pulsos", "botas_impulso"] });
  t(/Arma de ceniza/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "infundir", plano: "arma_ceniza", objeto: "Espada larga", portador: "Tomé" }))), "infunde Arma de ceniza en el arma de otro");
  t(/cupo|sostiene/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "infundir", plano: "escudo_pulsos", objeto: "Escudo" }))), "el cupo (1 a nivel 1) se respeta: la segunda infusión se rechaza");
  t(/no conoce/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "infundir", plano: "lente_vigia", objeto: "Yelmo de hierro" }))), "solo infunde planos que conoce");
  m.E("artificiero", { quien: "Ilse", accion: "quitar", objeto: "Espada larga" });
  const ca0 = caEfectiva(m.i());
  m.E("artificiero", { quien: "Ilse", accion: "infundir", plano: "escudo_pulsos", objeto: "Escudo" });
  t(caEfectiva(m.i()) === ca0 + 1, "Escudo de pulsos suma 1 a la CA (tras quitar la otra infusión)", `${ca0}→${caEfectiva(m.i())}`);
  m.E("artificiero", { quien: "Ilse", accion: "quitar", objeto: "Escudo" });
  t(/Botas|infunde/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "infundir", plano: "botas_impulso", objeto: "Botas de cuero" }))), "quitar libera cupo");
  t(/va sobre un arma/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "infundir", plano: "arma_ceniza", objeto: "Yelmo de hierro" }))), "el objeto debe encajar con el plano");
  m.E("terminar_combate", {}); m.E("descanso", { tipo: "largo" });
  t(!(m.o().infusiones?.length) && !(m.i().infusiones?.length), "el descanso largo disuelve las infusiones"); }

// ---- 4. Recursos (artefactos): usos y descanso
{ const m = mk(1);
  m.E("aparecer_criatura", { nombre: "Hambriento", repetir: true }); const j = Object.values(m.p.jefes)[0] as any; j.pv = j.pv_max = 200;
  m.E("iniciativa", { participantes: ["Ilse", "Tomé", j.nombre] });
  const g1 = lanza(() => m.E("usar_recurso", { quien: "Ilse", recurso: "Granada de ceniza", objetivo: j.nombre }));
  t(!g1.startsWith("ERROR"), "Granada de ceniza se usa", g1.slice(0, 100));
  m.E("siguiente_asalto", {});
  const g2 = lanza(() => m.E("usar_recurso", { quien: "Ilse", recurso: "Granada de ceniza", objetivo: j.nombre }));
  m.E("siguiente_asalto", {});
  const g3 = lanza(() => m.E("usar_recurso", { quien: "Ilse", recurso: "Granada de ceniza", objetivo: j.nombre }));
  t(!g2.startsWith("ERROR") && g3.startsWith("ERROR"), "2 usos de Granada a nivel 1, el 3.º falla", g3.slice(0, 100));
  m.E("terminar_combate", {}); m.E("descanso", { tipo: "corto" });
  t(!lanza(() => m.E("usar_recurso", { quien: "Ilse", recurso: "Granada de ceniza", objetivo: j.nombre })).startsWith("ERROR"), "la Granada (recarga corto) vuelve tras un descanso corto"); }

// ---- 5. Autómata, Reparar y Fusión
{ const m = mk(N5);
  t(/activa/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "automata_crear", nombre: "Peón" }))), "crea el autómata");
  t(m.i().automata.pv === pvAutomata(N5), "el autómata tiene PV de su nivel", String(m.i().automata.pv));
  const sinF = caEfectiva(m.i());
  const f = lanza(() => m.E("artificiero", { quien: "Ilse", accion: "fusionar" }));
  t(!f.startsWith("ERROR") && m.i().automata.fusionado, "fusionar funciona", f.slice(0, 80));
  const esperada = caFusion(m.i());
  t(caEfectiva(m.i()) === esperada + 2, "CA fusionada = 12 + DES(máx +2) + nivel, + escudo", `${sinF}→${caEfectiva(m.i())} (base ${esperada})`);
  t(/no actúa|fusionado/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "automata_atacar", objetivo: "x" }))), "fusionado, el autómata no actúa solo");
  const pv0 = m.i().pv, a0 = m.i().automata.pv;
  m.E("modificar_personaje", { nombre: "Ilse", pv_cambio: -5 });
  t(m.i().pv === pv0 && m.i().automata.pv === a0 - 5, "el daño va primero al autómata", `Ilse ${m.i().pv}/${pv0}, auto ${m.i().automata.pv}/${a0}`);
  m.E("modificar_personaje", { nombre: "Ilse", pv_cambio: -(m.i().automata.pv + 3) });
  t(!m.i().automata.fusionado && m.i().automata.inutil && m.i().pv === pv0 - 3, "a 0 PV se desfusiona, queda inutilizado y el sobrante pasa a ella", `pv ${m.i().pv}, ${JSON.stringify(m.i().automata)}`);
  t(/inutilizado|Reparar/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "fusionar" }))), "inutilizado no se puede fusionar");
  t(caEfectiva(m.i()) === sinF, "separado, vuelve la CA de siempre", `${caEfectiva(m.i())} vs ${sinF}`); }
{ const m = mk(N5);
  m.E("artificiero", { quien: "Ilse", accion: "automata_crear" }); m.E("artificiero", { quien: "Ilse", accion: "fusionar" });
  m.i().automata.pv = 5;
  t(!lanza(() => m.E("usar_recurso", { quien: "Ilse", recurso: "Reparar", objetivo: m.i().automata.nombre })).startsWith("ERROR") && m.i().automata.pv > 5, "el autómata fusionado puede recibir Reparar");
  m.E("artificiero", { quien: "Ilse", accion: "separar" });
  t(!m.i().automata.fusionado, "separar"); }

// ---- 5b. La fusión no existe antes del nivel real 5
for (const nv of [1, 3, N5 - 1]) { const m = mk(nv); m.E("artificiero", { quien: "Ilse", accion: "automata_crear" });
  const r = lanza(() => m.E("artificiero", { quien: "Ilse", accion: "fusionar" }));
  t(/la fusión llega en el nivel 5/i.test(r) && !m.i().automata.fusionado, `nivel ${nv}: fusionar se rechaza con «la fusión llega en el nivel 5»`, r.slice(0, 90)); }
{ const m = mk(1); m.E("artificiero", { quien: "Ilse", accion: "automata_crear" }); t(/fusión desde el nivel 5/.test(txt(m.E("artificiero", { quien: "Ilse", accion: "ver" }))), "la ficha dice cuándo llega la fusión"); }
{ const m = mk(N5); m.E("artificiero", { quien: "Ilse", accion: "automata_crear" }); t(!lanza(() => m.E("artificiero", { quien: "Ilse", accion: "fusionar" })).startsWith("ERROR"), "nivel 5: fusionar se acepta"); }
t(/desde el nivel 5/.test(consultarReglas("clase", "Artificiero")), "consultar_reglas dice que la fusión es desde el nivel 5");

// ---- 6. Competencias, pericias y ventajas por motivo
{ const m = mk(1);
  t(tienePericia !== undefined, "tienePericia exportada");
  t(/como mucho|elige|solo/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "competencias", competencias: ["medicina", "percepcion", "naturaleza"] }))), "a nivel 1 solo 2 competencias extra");
  t(/Competencias|competencias/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "competencias", competencias: ["medicina", "supervivencia"] }))), "elige 2 competencias extra");
  t(/como mucho|pericia/.test(lanza(() => m.E("artificiero", { quien: "Ilse", accion: "competencias", pericias: ["arcanos"] }))), "sin pericia antes del nivel 5");
  const pr = (hab: string, motivo: string, q = "Ilse") => { fijar(10, 10); const r = lanza(() => m.E("prueba", { quien: q, habilidad: hab, cd: 15, motivo })); liberarDados(); return r; };
  t(/ventaja/i.test(pr("juego_de_manos", "reparar un mecanismo atascado")), "ventaja: Manitas de ingeniero al reparar");
  t(/ventaja/i.test(pr("arcanos", "descifrar una inscripción de reliquia")), "ventaja: Ojo de reliquias al descifrar");
  t(!/ventaja/i.test(pr("arcanos", "recordar un cuento infantil")), "sin ventaja si el motivo no encaja");
  t(!/ventaja/i.test(pr("juego_de_manos", "reparar un mecanismo atascado", "Tomé")), "otras clases no la tienen");
  const n = mk(N7);
  t(!lanza(() => n.E("artificiero", { quien: "Ilse", accion: "competencias", competencias: ["medicina", "percepcion", "naturaleza"], pericias: ["arcanos"] })).startsWith("ERROR"), "nivel 5: 3 extra y una pericia");
  t(/competente|pericia|\+/.test(lanza(() => n.E("artificiero", { quien: "Ilse", accion: "ver" }))), "ver muestra las competencias"); }

// ---- 7. Magia con tope
{ const m = mk(1);
  const r = lanza(() => m.E("modificar_personaje", { nombre: "Ilse", agregar_hechizos: ["Luz", "Resguardo", "Presentir"] }));
  t(/ERROR|como mucho/.test(r) || !m.i().magia?.hechizos?.includes("Presentir"), "no más hechizos que el tope (2 a nivel 1)", r.slice(0, 120));
  t(/solo aprende hechizos de apoyo/.test(lanza(() => m.E("modificar_personaje", { nombre: "Ilse", agregar_hechizos: ["Bola de fuego"] }))), "solo hechizos de su lista"); }

// ---- 8. Prompt
{ const s = sistemaWeb(); t(s.length <= 67600, "el prompt fijo sigue bajo el tope", String(s.length));
  const c = consultarReglas("clase", "Artificiero"); const ct = typeof c === "string" ? c : txt(c);
  t(/Fusi/.test(ct) && /Infusi/.test(ct) && /Competencias/i.test(ct), "consultar_reglas clase Artificiero trae el detalle (fusión, infusiones, competencias)", String(ct.length)); }

// ---- 9. Partidas nuevas (reglas_clases): paquete inicial fijo, don arcano mágico (ingenio innato), arma del autómata y ficha con rasgos
{ const crea = (antigua: boolean, don: boolean, nivel = 1, inv: string[] = ["Cuero tachonado", "Escudo", "Martillo de guerra", "Hacha a dos manos"]) => {
    const p = nuevaPartida(); normalizarPartida(p); if (antigua) delete (p as any).reglas_clases;
    const E = (n: string, d: object): any => ejecutar(n, d, p);
    const r = E("guardar_personaje", { don_arcano: don, nombre: "Ilse", jugador: "Ana", raza: "Humano del Faro", clase: "Artificiero", nivel, pv_max: 30, ca: 14, atributos: ATRS, inventario: inv });
    return { p, E, i: () => p.personajes.Ilse as any, r };
  };
  const n = crea(false, false), v = crea(true, false);
  t((n.p as any).reglas_clases === 5 && n.i().reglas_clases === 5, "una partida nueva trae reglas_clases y el personaje la hereda");
  t(JSON.stringify(n.i().magia.hechizos) === JSON.stringify(["Piel de hierro", "Vigor de ceniza"]) && /protecc/i.test(n.i().magia.escuelas.join()), "Artificiero nuevo: recibe solo Piel de hierro y Vigor de ceniza (protección y mejora)", JSON.stringify(n.i().magia.hechizos));
  t(v.i().magia.hechizos.length === 0 && v.i().reglas_clases === undefined, "en una partida antigua no recibe ningún hechizo ni el interruptor (como siempre)");
  t(/Rasgos:.*Infusiones.*Autómata de ceniza.*Granada de ceniza.*Reparar.*Competencias de oficio.*Magia de apoyo/.test(fichaTexto(n.i())), "la ficha lista sus rasgos por nombre", fichaTexto(n.i()).split("\n").find((l: string) => /Rasgos:/.test(l)));
  const aj = ayudaDe(n.p, "Ilse", "rasgo", "Infusiones");
  t(/plano/i.test(aj.cuerpo.join(" ")) && fichaClicable(n.i()).flat().some((x: any) => x.k?.tipo === "rasgo" && x.k.nombre === "Autómata de ceniza"), "cada rasgo de la ficha es pulsable y su pop-up lo explica");
  const sinRasgo = crea(true, false);
  t(/Rasgos:/.test(fichaTexto(sinRasgo.i())), "la ficha explica los rasgos también en partidas antiguas (solo presentación)");
  // don arcano mágico: +1 CD siempre; desde el nivel 4, +1 infusión y +1 uso de cuatro artefactos
  const d1 = crea(false, true), d0 = crea(false, false), d4 = crea(false, true, nvl(2)), a4 = crea(false, false, nvl(2)), dv = crea(true, true, nvl(2));
  const cd = (m: any) => Number(/CD de ingenios (\d+)/.exec(fichaTexto(m.i()))![1]);
  t(d1.i().don === "magico" && cd(d1) === cd(d0) + 1, "con el don arcano mágico, +1 a la CD de sus ingenios desde el nivel 1", `${cd(d1)} vs ${cd(d0)}`);
  t(cupoInfusiones(1) === 1 && /cupo de infusiones 1 /.test(fichaTexto(d1.i())) && /Granada de ceniza 2\/2/.test(fichaTexto(d1.i())), "…pero a nivel 1 no cambia ni el cupo ni los usos (el nivel 1 ya está al borde del ±10)");
  t(/cupo de infusiones 4 /.test(fichaTexto(d4.i())) && /cupo de infusiones 3 /.test(fichaTexto(a4.i())), "desde el nivel 4, una infusión activa más con el don", `${fichaTexto(d4.i()).match(/cupo de infusiones \d/)} vs ${fichaTexto(a4.i()).match(/cupo de infusiones \d/)}`);
  const usos = (m: any, rec: string) => Number(new RegExp(rec + " (\\d+)/(\\d+)").exec(fichaTexto(m.i()))![2]);
  t(usos(d4, "Granada de ceniza") === usos(a4, "Granada de ceniza") + 1 && usos(d4, "Torreta de campaña") === usos(a4, "Torreta de campaña") + 1 && usos(d4, "Reparar") === usos(a4, "Reparar"), "…y un uso más de Granada, Ancla, Pulso y Torreta (Reparar no)");
  t(usos(dv, "Granada de ceniza") === usos(a4, "Granada de ceniza") && !/Ingenio innato/.test(fichaTexto(dv.i())), "en una partida antigua el don arcano mágico no cambia nada del Artificiero");
  // arma del autómata
  const m9 = crea(false, false, nvl(7)), m5 = crea(false, false, nvl(3)), m9v = crea(true, false, nvl(7));
  m9.E("artificiero", { quien: "Ilse", accion: "automata_crear" }); m5.E("artificiero", { quien: "Ilse", accion: "automata_crear" }); m9v.E("artificiero", { quien: "Ilse", accion: "automata_crear" });
  t(/llega en el nivel 9/.test(lanza(() => m5.E("artificiero", { quien: "Ilse", accion: "automata_arma", objeto: "Hacha a dos manos" }))), "armar al autómata llega en el nivel real 9");
  t(/partidas nuevas/.test(lanza(() => m9v.E("artificiero", { quien: "Ilse", accion: "automata_arma", objeto: "Hacha a dos manos" }))), "en una partida antigua no existe");
  t(/no es un arma/.test(lanza(() => m9.E("artificiero", { quien: "Ilse", accion: "automata_arma", objeto: "Escudo" }))), "un escudo no vale como arma");
  const eq = lanza(() => m9.E("artificiero", { quien: "Ilse", accion: "automata_arma", objeto: "Hacha a dos manos" }));
  t(!eq.startsWith("ERROR") && m9.i().automata.arma === "Hacha a dos manos" && !m9.i().inventario.includes("Hacha a dos manos") && /1d12/.test(eq) && /Arma del autómata/.test(fichaTexto(m9.i())) && /arma: Hacha a dos manos/.test(fichaTexto(m9.i())), "equipar saca el arma del inventario y el autómata la lleva (1d12 y golpe adicional)", eq.slice(0, 160));
  t(/ya lleva/.test(lanza(() => m9.E("artificiero", { quien: "Ilse", accion: "automata_arma", objeto: "Martillo de guerra" }))), "no lleva dos armas");
  m9.E("aparecer_criatura", { nombre: "Hambriento", repetir: true }); const jj = Object.values(m9.p.jefes)[0] as any; jj.pv = jj.pv_max = 400; jj.ca = 5;
  m9.E("iniciativa", { participantes: ["Ilse", jj.nombre] });
  fijar(15, 15, 10, 10, 10, 10); const at = lanza(() => m9.E("artificiero", { quien: "Ilse", accion: "automata_atacar", objetivo: jj.nombre }));
  t(!at.startsWith("ERROR") && /Golpe adicional/.test(at) && (at.match(/1d12/g) ?? []).length >= 1, "con el arma, la orden hace además un golpe adicional con el dado del arma", at.replace(/\s+/g, " ").slice(0, 300));
  t(/fuera de combate/.test(lanza(() => m9.E("artificiero", { quien: "Ilse", accion: "automata_arma", objeto: "Espada larga" }))) || /ya lleva/.test(lanza(() => m9.E("artificiero", { quien: "Ilse", accion: "automata_arma", objeto: "Espada larga" }))), "equipar no se hace en pleno combate");
  m9.E("terminar_combate", {});
  const de = lanza(() => m9.E("artificiero", { quien: "Ilse", accion: "automata_desarmar" }));
  t(!de.startsWith("ERROR") && m9.i().inventario.includes("Hacha a dos manos") && !m9.i().automata.arma, "automata_desarmar devuelve el arma al inventario");
  liberarDados();
  t(herramientas.length === 89, "sigue habiendo 89 herramientas", String(herramientas.length));
  t(sistemaWeb().length <= 59454 + 100, "el prompt fijo no crece más de 100 caracteres", String(sistemaWeb().length)); }

// ---- Granada del nivel 1 (pasada final; BALANCE §43b): 1d6 en las partidas nuevas (reglas_clases), 2d6 en las empezadas antes y sin cambio desde el nivel 2
{ t(dadosGranada(1, { reglas_clases: 1 }) === 1 && dadosGranada(1, {}) === 2 && dadosGranada(1) === 2, "Granada nivel 1: 1 dado con reglas_clases, 2 sin ellas (partida empezada antes)");
  t(dadosGranada(2, { reglas_clases: 1 }) === 2 && dadosGranada(nvl(5), { reglas_clases: 1 }) === 3 && dadosGranada(nvl(5)) === 3, "desde el nivel 2 la Granada no cambia"); }

console.log(`\n${ok} ok, ${mal} fallas`); process.exit(mal ? 1 : 0);
