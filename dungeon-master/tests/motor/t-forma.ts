// Forma salvaje del Druida (reglas_forma): formas, coste, PV propios, daño sobrante, vuelo, olvido, lo que no puede y las partidas empezadas.
import { nuevaPartida, normalizarPartida, fichaTexto, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { consultaDeEstado, mesaParaPrompt } from "../../src/navegador.ts";
import { sistemaWeb, catalogoCompacto } from "../../src/prompt-web.ts";
import { LINEA_CATALOGO_FORMA, FORMAS_ANIMALES } from "../../src/forma_base.ts";
import { volando } from "../../src/hechizos_base.ts";
import { caEfectiva } from "../../src/manos.ts";
import { espaciosLibresDru } from "../../src/druida_base.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const original = crypto.getRandomValues.bind(crypto);
const fijos = (v: number | null) => { crypto.getRandomValues = (v === null ? original : ((b: Uint32Array) => { b[0] = v - 1; return b; })) as typeof crypto.getRandomValues; };

function mk(nivel = 13, vieja = false) {
  fijos(null);
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza; delete p.reglas_dureza;
  if (vieja) delete p.reglas_forma;
  const E = (n: string, d: object) => { const r = ejecutar(n, d as never, p); return { ...r, t: String(r.contenido) }; };
  for (const [nombre, clase] of [["Yara", "Druida"], ["Durin", "Mercenario del Cuervo"]]) {
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: `j${nombre}`, raza: "Humano del Faro", clase, nivel, pv_max: 60, ca: 12, atributos: { fue: 12, des: 12, con: 14, int: 12, sab: 16, car: 10 }, inventario: ["Bastón"] });
    if (r.error) throw new Error(r.t);
  }
  const y = p.personajes["Yara"]!;
  const F = (opcion: string, mas: object = {}) => E("usar_recurso", { quien: "Yara", recurso: "Forma salvaje", opcion, ...mas });
  const combate = () => { E("aparecer_criatura", { nombre: "Ogro", plantilla: "Ogro" }); fijos(10); const r = E("iniciativa", { participantes: ["Yara", "Durin", "Ogro"], pnj: [] }); fijos(null); if (r.error) throw new Error(r.t); };
  const golpe = (a: string, o: string, mas: object = {}) => { fijos(15); const r = E("atacar", { atacante: a, objetivo: o, dano: "1d8+3", ...mas }); fijos(null); return r; };
  return { p, E, y, F, combate, golpe };
}

t(sistemaWeb().length === 59454, "el prompt fijo no cambia", sistemaWeb().length);
// ---------- niveles, coste y explorar
{
  const m = mk(3);
  const antes = espaciosLibresDru(m.y)[0]!;
  let r = m.F("lobo");
  t(!!r.error && /nivel 5/.test(r.t), "el lobo pide nivel 5", r.t);
  r = m.F("rata");
  t(!r.error && m.y.forma?.id === "rata" && espaciosLibresDru(m.y)[0] === antes, "explorar: la primera es gratis", r.t);
  t(!!m.F("gato").error, "no encadena formas sin volver");
  r = m.F("volver");
  t(!r.error && !m.y.forma, "volver", r.t);
  r = m.F("gato");
  t(!r.error && espaciosLibresDru(m.y)[0] === antes - 1, "la segunda gasta un espacio", r.t);
  m.F("volver");
  m.E("descanso", { tipo: "corto" });
  const e2 = espaciosLibresDru(m.y)[0]!;
  m.F("ciervo");
  t(espaciosLibresDru(m.y)[0] === e2, "tras descansar vuelve a haber una gratis");
}
// ---------- todas las formas, ficha, lo que no puede
{
  const m = mk(13);
  m.E("modificar_personaje", { nombre: "Yara", agregar_hechizos: ["Chispa", "Volar"] });
  for (const f of FORMAS_ANIMALES) { m.E("descanso", { tipo: "largo" }); const r = m.F(f.id); t(!r.error && m.y.forma?.id === f.id && m.y.forma.pv > 0, `forma ${f.id}`, r.t); }
  m.E("descanso", { tipo: "largo" });
  t(!m.y.forma, "descansar devuelve a ser él");
  m.F("oso");
  const ficha = fichaTexto(m.y);
  t(/Forma salvaje: Oso — PV de la forma \d+\/\d+/.test(ficha) && /vuelvo a ser yo/.test(ficha), "la ficha enseña la forma, sus PV y cómo volver", ficha);
  t(caEfectiva(m.y) === m.y.forma!.ca, "CA de la forma");
  let r = m.E("lanzar_hechizo", { lanzador: "Yara", hechizo: "Chispa" });
  t(!!r.error && /no habla/.test(r.t), "no lanza", r.t);
  r = m.E("prueba", { quien: "Yara", habilidad: "persuasion", cd: 10, motivo: "pedir paso" });
  t(!!r.error && /no habla/.test(r.t), "no habla", r.t);
  r = m.E("usar_recurso", { quien: "Yara", recurso: "Llamar bestia", opcion: "lobo" });
  t(!!r.error, "ni llama a otros", r.t);
}
// ---------- combate: ataca como animal, PV propios, sobrante, invocados
{
  const m = mk(9);
  m.combate();
  m.E("usar_recurso", { quien: "Yara", recurso: "Llamar bestia", opcion: "lobo" });
  let r = m.F("oso");
  t(!!r.error && /invocado/.test(r.t), "con una bestia llamada no", r.t);
  const n = mk(9); n.combate();
  r = n.F("oso");
  t(!r.error, "en combate", r.t);
  t(!!n.golpe("Yara", "Ogro").error, "transformarse gasta la acción");
  n.E("siguiente_asalto", {});
  r = n.golpe("Yara", "Ogro");
  t(!r.error && /Zarpa de oso/.test(r.t) && r.t.includes(`+${n.y.forma!.bono}`), "pelea con sus armas y su bono", r.t);
  const pvF = n.y.forma!.pv, pv = n.y.pv;
  n.E("modificar_personaje", { nombre: "Yara", pv_cambio: -5 });
  t(n.y.forma!.pv === pvF - 5 && n.y.pv === pv, "el daño va a la forma", [n.y.forma, n.y.pv]);
  n.golpe("Ogro", "Yara", { dano: "2d8+4" });
  t(n.y.pv === pv && n.y.forma!.pv < pvF - 5, "también el de un ataque", [n.y.forma?.pv, n.y.pv]);
  const queda = n.y.forma!.pv;
  r = n.E("modificar_personaje", { nombre: "Yara", pv_cambio: -(queda + 7) });
  t(!n.y.forma && n.y.pv === pv - 7 && /vuelve a ser Yara/.test(r.t), "lo que sobra pasa al Druida y vuelve", [n.y.pv, r.t]);
  n.E("siguiente_asalto", {});
  const c = mk(5); c.combate(); c.F("lobo"); c.E("terminar_combate", { motivo: "huyen" });
  t(!!c.y.forma, "el combate que acaba no lo devuelve");
}
// ---------- vuelo y caída; concentración que se mantiene
{
  const m = mk(9);
  m.combate();
  // Una concentración que ya sostenía (aquí, un Volar sobre Durin puesto a mano: el Druida no lo aprende).
  (m.p.conjuros ??= []).push({ h: "Volar", de: "Yara", a: ["Durin"], c: 3, quedan: 600, conc: true });
  let r;
  r = m.F("aguila");
  t(!r.error && volando(m.p, "Yara") && volando(m.p, "Durin") && m.p.conjuros!.some((k) => k.h === "Volar"), "la concentración ya iniciada se mantiene", r.t);
  t(!!m.golpe("Ogro", "Yara").error, "al águila no la alcanza el suelo");
  fijos(20); r = m.E("modificar_personaje", { nombre: "Yara", pv_cambio: -3 }); fijos(null);
  t(!!m.y.forma && volando(m.p, "Durin"), "el daño a la forma pide CON y si sale se mantiene", r.t);
  t(/intenta mantener/.test(r.t), "se tira concentración", r.t);
  r = m.E("modificar_personaje", { nombre: "Yara", pv_cambio: -m.y.forma!.pv });
  t(!m.y.forma && /cae/.test(r.t) && !volando(m.p, "Yara"), "sin PV de forma en el aire, cae", r.t);
}
// ---------- olvido
{
  const m = mk(9);
  m.E("tiempo", { fijar: { dia: 1, hora: 8 } });
  m.F("cuervo");
  let r = m.E("tiempo", { avanzar: { horas: 4 }, cita: "seguimos volando hasta el mediodía" });
  t(/demasiado tiempo como animal/.test(r.t) && /Olvido/.test(fichaTexto(m.y)), "a las 4 h: primer escalón, visible", r.t);
  r = m.E("tiempo", { avanzar: { horas: 4 } });
  t(/casi no recuerda/.test(r.t) && !!m.y.forma, "a las 8 h: segundo; no pierde el control", r.t);
  t(!!m.F("recordar").error && !!m.F("recordar", { objetivo: "Yara" }).error, "nadie se recuerda solo");
  m.F("volver");
  const pr = m.E("prueba", { quien: "Yara", habilidad: "historia", cd: 10, motivo: "recordar una canción" });
  t(/desventaja/.test(pr.t), "desventaja en INT", pr.t);
  r = m.F("recordar", { objetivo: "Durin" });
  t(!r.error && !m.y.forma_seg && /dice su nombre/.test(r.t) && !/Olvido/.test(fichaTexto(m.y)), "que le digan su nombre lo cura", r.t);
  m.F("cuervo"); m.E("tiempo", { avanzar: { horas: 5 } }); m.F("volver");
  m.E("descanso", { tipo: "largo" });
  t((m.y.forma_seg ?? 0) < 4 * 3600, "un descanso largo quita 4 h", m.y.forma_seg);
}
// ---------- DM, y las empezadas
{
  const m = mk(5);
  t(consultaDeEstado(m.p, "clase", "Druida")!.includes("## Forma salvaje"), "el DM tiene las reglas");
  const mesa = mesaParaPrompt(m.p, false);
  t(catalogoCompacto(mesa.clases, mesa.mesa).includes(LINEA_CATALOGO_FORMA), "línea de catálogo");
  const v = mk(13, true);
  t(!v.y.reglas_forma, "sin interruptor");
  normalizarPartida(v.p);
  t(v.p.reglas_forma === undefined, "normalizar no lo enciende");
  const r = v.F("lobo");
  t(!!r.error && !v.y.forma, "no la tiene", r.t);
  const mv = mesaParaPrompt(v.p, false);
  t(!consultaDeEstado(v.p, "clase", "Druida")?.includes("## Forma salvaje") && !catalogoCompacto(mv.clases, mv.mesa).includes(LINEA_CATALOGO_FORMA) && !/Forma salvaje/.test(fichaTexto(v.y)), "ni en guía, catálogo ni ficha");
}

{
  // El equipo se funde con la forma: ni viales propios ni astillas; de otro, sí.
  const m = mk(5);
  m.y.inventario.push("Astilla de hueso de dios", "Sangre de Santo"); m.p.personajes["Durin"]!.inventario.push("Sangre de Santo");
  m.F("lobo"); m.y.pv = 20;
  const vial = (portador: string) => m.E("usar_vial", { vial: "Sangre de Santo", receptor: "Yara", portador });
  t(!!vial("Yara").error && m.y.inventario.includes("Sangre de Santo"), "como animal no saca un vial suyo (ni lo pierde)");
  fijos(10); const suyo = vial("Durin"); fijos(null); // dados fijos: un 5 % de las veces la Sangre de Santo forma un coágulo
  t(!!m.E("usar_recurso", { quien: "Yara", recurso: "Astilla", opcion: "golpe" }).error, "ni quema una astilla");
  m.F("volver");
  const alVolver = m.E("usar_recurso", { quien: "Yara", recurso: "Astilla", opcion: "golpe" });
  t(!alVolver.error, "al volver, sí", alVolver.t);
}

crypto.getRandomValues = original;
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
