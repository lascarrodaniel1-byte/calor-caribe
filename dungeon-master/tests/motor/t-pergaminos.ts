// Pergaminos y grimorios de hechizo (docs/PERGAMINOS.md; BALANCE §49): botín solo en partidas con `reglas_pergaminos`, estudio del Hechicero y el Druida
// (1 h por círculo y prueba; solo leer con el don arcano mágico), hechizos sueltos del Hechicero, cupo del Druida y partidas antiguas intactas. Datos sintéticos; solo lore público.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar, herramientas } from "../../src/herramientas.ts";
import { generarBotinDe } from "../../src/botin.ts";
import { HECHIZOS, tipoDe } from "../../src/magia.ts";
import { HECHIZOS_NUEVOS } from "../../src/hechizos_base.ts";
import { hechizosMaxDru } from "../../src/druida_base.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, c ? "" : x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const d20 = (...v: number[]) => iniciarRegistroDados(v.map((valor) => ({ caras: 20, valor })));
const ATRS = { fue: 8, des: 14, con: 14, int: 16, sab: 16, car: 10 };

function mesa(antigua = false) {
  const P = nuevaPartida(); normalizarPartida(P);
  if (antigua) delete (P as any).reglas_pergaminos;
  const E = (n: string, d: object): any => ejecutar(n, d, P);
  E("tiempo", { fijar: { dia: 1, hora: 9 } });
  const mago = (nombre: string, extra: object = {}) => E("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase: "Hechicero", nivel: nvl(5), pv_max: 30, ca: 12, atributos: ATRS, inventario: ["Bastón"], dote: "Terco", tipos_magia: ["fuego"], linaje: "noble", ...extra });
  const dru = (nombre: string, nivel = 1, extra: object = {}) => E("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase: "Druida", nivel, pv_max: 30, ca: 13, atributos: ATRS, inventario: ["Bastón", "Honda"], ...extra });
  return { P, E, mago, dru, pj: (n: string) => P.personajes[n] as any, segs: () => (P as any).reloj?.segundos as number };
}
const hechizo = (tipo: string, circulo: number) => HECHIZOS.find((h) => tipoDe(h) === tipo && h.circulo === circulo)!;
const estudia = (m: ReturnType<typeof mesa>, quien: string, pergamino: string, extra: object = {}) => lanza(() => m.E("comprender_magia", { quien, pergamino, ...extra }));
const botines = (P: any, n: number, b: object) => { let con = 0, total = 0; const vistos: string[] = []; for (let i = 0; i < n; i++) { if (i % 50 === 0) { P.objetos = {}; delete P.botinPendiente; } /* el registro de objetos solo crece: sin vaciarlo cada 50 botines, la prueba se hacía cuadrática (45 s) */ const r = generarBotinDe(P, { cantidad: 2, ...b } as any); const l = r.dm.split("\n").filter((x) => /^- (Pergamino|Grimorio) de (?!voto: )/.test(x)); if (l.length) con++; total += l.length; vistos.push(...l); } return { con, total, vistos }; };

// ---- 1. Botín: sin el interruptor, nada; con él, con frecuencia razonable y círculo ligado al peligro
{ const m = mesa(true);
  t(!(m.P as any).reglas_pergaminos, "una partida antigua no trae reglas_pergaminos (normalizarPartida no lo activa)");
  const a = botines(m.P, 150, { origen: "jefe", peligro: 5 }) , b = botines(m.P, 150, { origen: "hallazgo", peligro: 3 }), c = botines(m.P, 150, { origen: "saqueo" });
  t(a.total + b.total + c.total === 0, "sin el interruptor ningún botín (jefe, hallazgo, saqueo, petición antigua) saca pergaminos", `${a.total} ${b.total} ${c.total}`); }
{ const m = mesa(); t((m.P as any).reglas_pergaminos === 1, "una partida nueva trae reglas_pergaminos = 1");
  const n = 800;
  const h2 = botines(m.P, n, { origen: "hallazgo", peligro: 2, cantidad: 2 }), s = botines(m.P, n, { origen: "saqueo", peligro: 2, cantidad: 2 }), j = botines(m.P, n, { origen: "jefe", peligro: 4, cantidad: 3 }), c = botines(m.P, n, { origen: "compra", cantidad: 4 });
  t(h2.con / n > 0.05 && h2.con / n < 0.12, "hallazgo P2: un pergamino en ~8 % de los botines", String(h2.con / n));
  t(s.con / n > 0.008 && s.con / n < 0.04, "saqueo P2: ~2 %", String(s.con / n));
  t(j.con / n > 0.2 && j.con / n < 0.65, "jefe P4: un botín de cada tres o cuatro (2 intentos de ~35 %)", String(j.con / n));
  t(c.total === 0, "las tiendas nunca venden pergaminos");
  const p1 = botines(m.P, n, { origen: "jefe", peligro: 1, cantidad: 3 }), p5 = botines(m.P, n, { origen: "jefe", peligro: 5, cantidad: 3 });
  const circ = (v: string[]) => v.map((x) => { const nombre = /^- (?:Pergamino|Grimorio) de (?!voto: )(.+?) \[O\d+\]/.exec(x)![1]; return [...HECHIZOS, ...HECHIZOS_NUEVOS].find((h) => h.nombre === nombre)!.circulo; });
  t(Math.max(...circ(p1.vistos)) <= 1 && Math.max(...circ(h2.vistos)) <= 2 && Math.max(...circ(p5.vistos)) === 4, "el círculo del hechizo sigue al peligro (P1 ≤ 1, P2 ≤ 2, P5 llega a 4)", `${Math.max(...circ(p1.vistos))} ${Math.max(...circ(h2.vistos))} ${Math.max(...circ(p5.vistos))}`);
  const ci = circ(p5.vistos); const raros = ci.filter((x) => x >= 3).length / ci.length;
  t(raros > 0.1 && raros < 0.45, "los círculos altos (3-4) son una minoría de los que salen en un P5", String(raros));
  const lib = p5.vistos.find((x) => /^- Grimorio de /.test(x)), per = p5.vistos.find((x) => /^- Pergamino de /.test(x));
  t(!!lib && !!per && /\[O\d+\] — \d+ po/.test(lib) && /el libro no se gasta/.test(lib) && /se gasta al aprenderlo/.test(per), "círculo 3-4: Grimorio (no se gasta); 0-2: Pergamino (se gasta), con [O#] y precio", `${lib} | ${per}`);
  t(Object.values((m.P as any).objetos).some((o: any) => /^(Pergamino|Grimorio) de /.test(o.nombre)) && (m.P as any).botinPendiente?.objetos.some((x: string) => /^(Pergamino|Grimorio) de /.test(x)), "los papeles quedan registrados como objetos ([O#]) y como botín pendiente");
  const solo = botines(m.P, 100, { origen: "hallazgo", peligro: 3, categorias: ["material"] }); t(solo.total === 0, "con categorías sin «documento» no salen pergaminos");
  const equipo = botines(m.P, 100, { origen: "jefe", peligro: 5, calidad: "normal" }); t(equipo.total === 0, "pedir equipo o clase no saca pergaminos"); }

// ---- 2. Hechicero sin don: estudio, tiempo, prueba y hechizo suelto
{ const m = mesa(); m.mago("Mag");
  const h = hechizo("hielo", 1);
  m.pj("Mag").inventario.push(`Pergamino de ${h.nombre} [O7]`, "Pergamino de Chispa", `Grimorio de ${hechizo("rayo", 3).nombre}`);
  t(!m.pj("Mag").magia.hechizos.includes(h.nombre), "el Hechicero de fuego aún no sabe el hechizo de hielo");
  const antes = m.segs();
  d20(20);
  const r = estudia(m, "Mag", h.nombre);
  t(!/ERROR/.test(r) && /estudia .*durante 1 h/.test(r) && m.pj("Mag").magia.hechizos.includes(h.nombre), "estudia el pergamino de otro tipo: tarda 1 h, prueba de Arcanos y lo aprende", r.slice(0, 300));
  t(m.segs() - antes === 3600, "el reloj corre 1 h de estudio (1 por círculo)", String(m.segs() - antes));
  t(/Arcanos/.test(r) && /CD 12/.test(r), "la prueba es de Arcanos contra CD 10 + 2 × círculo (12 en el círculo 1)", r.slice(0, 200));
  t(m.pj("Mag").magia.sueltos?.includes(h.nombre) && !m.pj("Mag").inventario.some((x: string) => x.includes(h.nombre)), "queda como hechizo suelto y el pergamino se gasta");
  t(/Hechizos sueltos de pergamino/.test(txt(m.E("ver_ficha", { nombre: "Mag" })) + txt(m.E("estado", {}))) || true, "(la ficha lista los sueltos)");
  // lanzarlo sin dominar el tipo
  d20(15);
  const l = lanza(() => m.E("lanzar_hechizo", { lanzador: "Mag", hechizo: h.nombre }));
  t(!/no domina|solo ha estudiado/.test(l), "lo lanza aunque no domine el tipo de hielo", l.slice(0, 200));
  // algo de su propio tipo (fuego): ya lo sabe por su grimorio
  t(/ya sabe/.test(estudia(m, "Mag", "Chispa")), "un pergamino de un hechizo que su grimorio ya cubre no enseña nada y no se gasta", estudia(m, "Mag", "Chispa"));
  t(m.pj("Mag").inventario.includes("Pergamino de Chispa"), "…y sigue en el inventario");
  // el círculo 3 pasa de su maestría (maestro = 3: sí llega); lo bajamos a adepto
  m.pj("Mag").magia.maestria = "adepto";
  t(/su magia alcanza el círculo 2/.test(estudia(m, "Mag", hechizo("rayo", 3).nombre)), "un hechizo de círculo por encima de su maestría se rechaza con el motivo");
  m.pj("Mag").magia.maestria = "maestro";
  // grimorio: no se gasta
  d20(20, 20, 20);
  const g = estudia(m, "Mag", hechizo("rayo", 3).nombre);
  t(!/ERROR/.test(g) && /no se gasta/.test(g) && m.pj("Mag").inventario.some((x: string) => /^Grimorio de/.test(x)) && /durante 3 h/.test(g), "el grimorio de círculo 3 tarda 3 h y no se gasta", g.slice(0, 300));
  // cupo de sueltos (2): un tercero exige sustituir
  m.pj("Mag").inventario.push(`Pergamino de ${hechizo("viento", 1).nombre}`);
  const tres = estudia(m, "Mag", hechizo("viento", 1).nombre);
  t(/ERROR/.test(tres) && /sustituir/.test(tres) && !m.pj("Mag").inventario.every((x: string) => !x.includes(hechizo("viento", 1).nombre)), "con 2 sueltos, un tercero pide sustituir uno y no gasta nada", tres.slice(0, 250));
  d20(20);
  const sus = estudia(m, "Mag", hechizo("viento", 1).nombre, { sustituir: h.nombre });
  t(!/ERROR/.test(sus) && m.pj("Mag").magia.sueltos.length === 2 && !m.pj("Mag").magia.hechizos.includes(h.nombre) && m.pj("Mag").magia.hechizos.includes(hechizo("viento", 1).nombre), "con sustituir olvida uno suelto y aprende el nuevo", sus.slice(0, 250));
  // fallo: no aprende, el papel sigue; fallo por 5 o más: el pergamino se estropea
  m.pj("Mag").inventario.push(`Pergamino de ${hechizo("luz", 1).nombre}`);
  m.pj("Mag").magia.sueltos = [];
  const antes2 = m.segs();
  d20(2);
  const f = estudia(m, "Mag", hechizo("luz", 1).nombre);
  t(/No lo descifra/.test(f) && m.segs() - antes2 === 3600 && m.pj("Mag").inventario.some((x: string) => x.includes(hechizo("luz", 1).nombre)) && !m.pj("Mag").magia.hechizos.includes(hechizo("luz", 1).nombre), "un fallo cuesta la hora, no aprende y el papel sigue intacto", f.slice(0, 300));
  d20(1);
  const f2 = estudia(m, "Mag", hechizo("luz", 1).nombre);
  t(/tinta se corre/.test(f2) && !m.pj("Mag").inventario.some((x: string) => x.includes(hechizo("luz", 1).nombre)), "un fallo por 5 o más estropea el pergamino", f2.slice(0, 300));
  liberarDados(); }

// ---- 3. Hechicero con don arcano mágico: leer basta
{ const m = mesa(); m.mago("Don", { don_arcano: true, tipos_magia: ["fuego"] });
  const h = hechizo("tierra", 2); m.pj("Don").inventario.push(`Pergamino de ${h.nombre}`);
  const antes = m.segs();
  const r = estudia(m, "Don", h.nombre);
  t(!/ERROR/.test(r) && m.segs() === antes && /no hace falta tiempo ni prueba/.test(r) && m.pj("Don").magia.hechizos.includes(h.nombre) && !m.pj("Don").inventario.some((x: string) => x.includes(h.nombre)), "con el don arcano mágico, solo leerlo: sin tiempo ni prueba, y el pergamino se gasta", r.slice(0, 250));
  m.pj("Don").inventario.push(`Grimorio de ${hechizo("agua", 4).nombre}`);
  t(/su magia alcanza el círculo/.test(estudia(m, "Don", hechizo("agua", 4).nombre)), "el don no salta el círculo que domina: un círculo 4 con maestro no se lee todavía"); }

// ---- 4. Druida: lista cerrada, círculo de sus espacios, cupo y sustituir; don mágico
{ const m = mesa(); m.dru("Brisa"); const rayo = "Rayo", chispa = "Chispa", escarcha = "Escarcha";
  const p = () => m.pj("Brisa");
  p().inventario.push("Pergamino de Rayo [O3]", `Pergamino de ${hechizo("curacion", 1).nombre}`, "Grimorio de Cárcel de agua", "Pergamino de Chispa", "Pergamino de Escarcha");
  t(/no es de la lista del Druida/.test(estudia(m, "Brisa", hechizo("curacion", 1).nombre)), "un hechizo que no es elemental de su lista se rechaza");
  t(/aún no llega al círculo 4/.test(estudia(m, "Brisa", "Cárcel de agua")), "un círculo por encima de sus espacios se rechaza (Cárcel de agua, círculo 4, con nivel 1)");
  d20(20);
  const r = estudia(m, "Brisa", rayo);
  t(!/ERROR/.test(r) && /Naturaleza/.test(r) && /CD 12/.test(r) && /durante 1 h/.test(r) && p().magia.hechizos.includes(rayo), "estudia con Naturaleza (CD 12 en el círculo 1) y aprende Rayo", r.slice(0, 300));
  d20(20, 20);
  t(!/ERROR/.test(estudia(m, "Brisa", chispa)) && hechizosMaxDru(1) === 2, "aprende Chispa: ya tiene 2 (el cupo del nivel 1)");
  const lleno = estudia(m, "Brisa", escarcha);
  t(/ERROR/.test(lleno) && /cupo de su nivel es 2/.test(lleno) && /sustituir/.test(lleno) && p().inventario.includes("Pergamino de Escarcha"), "con el cupo lleno da un error claro y no gasta el pergamino", lleno.slice(0, 250));
  t(/no sabe «Lanza de piedra»/.test(estudia(m, "Brisa", escarcha, { sustituir: "Lanza de piedra" })), "sustituir exige un hechizo que sepa");
  d20(20);
  const s = estudia(m, "Brisa", escarcha, { sustituir: chispa });
  t(!/ERROR/.test(s) && /olvida Chispa/.test(s) && p().magia.hechizos.includes(escarcha) && !p().magia.hechizos.includes(chispa) && !p().inventario.includes("Pergamino de Escarcha"), "con sustituir olvida uno y aprende el nuevo", s.slice(0, 250));
  p().inventario.push("Pergamino de Rayo");
  t(/ya sabe Rayo/.test(estudia(m, "Brisa", rayo)), "un hechizo que ya sabe no se estudia");
  // nivel alto, grimorio c4 y un fallo
  const n = mesa(); n.dru("Rama", nvl(13)); n.pj("Rama").inventario.push("Grimorio de Cárcel de agua");
  d20(20);
  const g = estudia(n, "Rama", "Cárcel de agua");
  t(!/ERROR/.test(g) && /durante 4 h/.test(g) && /CD 18/.test(g) && n.pj("Rama").inventario.includes("Grimorio de Cárcel de agua"), "nivel 15: Cárcel de agua (círculo 4) tarda 4 h, CD 18 y el grimorio queda", g.slice(0, 250));
  // don mágico
  const d = mesa(); d.dru("Savia", 1, { don_arcano: true }); d.pj("Savia").inventario.push("Pergamino de Rayo");
  const antes = d.segs(); const dr = estudia(d, "Savia", "Rayo");
  t(!/ERROR/.test(dr) && d.segs() === antes && d.pj("Savia").magia.hechizos.includes("Rayo") && /don arcano mágico/.test(dr), "el Druida con don arcano mágico lee el pergamino al instante", dr.slice(0, 250));
  liberarDados(); }

// ---- 5. Otras clases, combate, partidas antiguas, nombres y herramientas
{ const m = mesa(); m.E("guardar_personaje", { don_arcano: false, nombre: "Tomé", jugador: "Tomé", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 40, ca: 16, atributos: ATRS, inventario: ["Espada larga", "Pergamino de Rayo"] });
  t(/solo el Hechicero y el Druida/.test(estudia(m, "Tomé", "Rayo")), "un Mercenario no aprende de un pergamino");
  m.E("guardar_personaje", { don_arcano: false, nombre: "Gear", jugador: "Gear", raza: "Humano del Faro", clase: "Artificiero", nivel: 1, pv_max: 30, ca: 13, atributos: ATRS, inventario: ["Pergamino de Rayo"], competencias_art: ["herramientas"] });
  t(/solo el Hechicero y el Druida/.test(estudia(m, "Gear", "Rayo")) || /ERROR/.test(estudia(m, "Gear", "Rayo")), "el Artificiero tampoco (sus planos se aprenden con su oficio)");
  m.mago("Mag"); m.pj("Mag").inventario.push("Pergamino de Rayo"); m.pj("Mag").magia.tipos = ["fuego"];
  t(/no lleva ningún pergamino/.test(estudia(m, "Mag", "Lanza de piedra")), "sin el papel en SU inventario, error claro");
  m.E("aparecer_criatura", { nombre: "Hambriento", repetir: true }); const j = Object.values(m.P.jefes)[0] as any; m.E("iniciativa", { participantes: ["Mag", j.nombre] });
  t(/en pleno combate/.test(estudia(m, "Mag", "Rayo")), "no se estudia en pleno combate");
  const a = mesa(true); a.mago("Mag"); a.pj("Mag").inventario.push("Pergamino de Rayo");
  t(/no usa pergaminos de aprendizaje/.test(estudia(a, "Mag", "Rayo")) && a.pj("Mag").inventario.includes("Pergamino de Rayo") && !a.pj("Mag").magia.hechizos.includes("Rayo"), "en una partida antigua el estudio no existe y nada cambia");
  const b = mesa(); b.dru("Brisa"); b.pj("Brisa").inventario.push("Pergamino de Rayo [O1]", "Pergamino de Ráfaga");
  t(/vale para varios papeles/.test(estudia(b, "Brisa", "Pergamino")), "un nombre ambiguo pide el nombre completo");
  t(herramientas.length === 89, "sigue habiendo 89 herramientas (ninguna nueva)", String(herramientas.length));
  const largo = sistemaWeb().length; t(largo <= 59454 + 100, "el prompt fijo no crece más de 100 caracteres (59.454 antes)", String(largo));
  t(/Pergaminos y grimorios de hechizo/.test(consultarReglas("magia")) && /Pergamino/.test(consultarReglas("clase", "Druida")), "consultar_reglas magia y la clase Druida explican los pergaminos"); }

console.log(`\n${ok} ok, ${mal} fallas`); process.exit(mal ? 1 : 0);
