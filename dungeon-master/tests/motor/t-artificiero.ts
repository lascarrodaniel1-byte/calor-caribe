// Artificiero (docs/ARTIFICIERO.md; docs/BALANCE.md §43; propuesta a confirmar): ficha y rasgos por nivel, infusiones con cupo, artefactos (recursos) con usos y descanso,
// Reparar, autómata, FUSIÓN como armadura, competencias/pericias con ventajas por motivo, magia con tope, equipo inicial y prompt. Datos sintéticos; solo lore público.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
import { caEfectiva } from "../../src/manos.ts";
import { clase } from "../../src/mundo.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
import { cupoInfusiones, planosMax, pvAutomata, caFusion, hechizosMax, circuloMaxArt, maxCompetenciasExtra, maxPericiasArt } from "../../src/artificiero_base.ts";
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
  m.E("descanso", { tipo: "largo" });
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
  m.E("descanso", { tipo: "corto" });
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

console.log(`\n${ok} ok, ${mal} fallas`); process.exit(mal ? 1 : 0);
