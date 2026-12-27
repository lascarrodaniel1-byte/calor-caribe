// La Mano Vacía (reglas_mano): secretos, ritmo, Sala, Primera Mano, devolver el fuego, Centenario y partidas empezadas.
import { nuevaPartida, normalizarPartida, fichaTexto, type Partida } from "../../src/estado.ts";
import { ejecutar, fijarAccionesDelTurno } from "../../src/herramientas.ts";
import { consultaDeEstado, mesaParaPrompt, estadoParaDM } from "../../src/navegador.ts";
import { sistemaWeb, catalogoCompacto } from "../../src/prompt-web.ts";
import { CELULAS, LINEA_CATALOGO_MANO, RESPUESTAS, SALAS, etapaPlazo, sortearMano } from "../../src/mano_base.ts";
import { NOMBRE_JEFA, estadoManoDM } from "../../src/mano.ts";
import { recursosDe } from "../../src/recursos.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const original = crypto.getRandomValues.bind(crypto);
const fijos = (v: number | null) => { crypto.getRandomValues = (v === null ? original : ((b: Uint32Array) => { b[0] = v - 1; return b; })) as typeof crypto.getRandomValues; };

function mk(nivel = 15, vieja = false) {
  fijos(null);
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza; delete p.reglas_dureza;
  if (vieja) { delete p.reglas_mano; delete p.mano; }
  const avisos: string[] = [];
  const E = (n: string, d: object) => { const r = ejecutar(n, d as never, p); if (r.aviso) avisos.push(r.aviso); return { ...r, t: String(r.contenido) }; };
  for (const [nombre, clase] of [["Korr", "Berserker de Ceniza"], ["Dora", "Caballero Juramentado"], ["Durin", "Mercenario del Cuervo"], ["Ivana", "Degollador"]]) {
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: `j${nombre}`, raza: "Humano del Faro", clase, nivel, pv_max: 120, ca: 14, atributos: { fue: 16, des: 12, con: 14, int: 12, sab: 12, car: 12 }, inventario: ["Espada larga", "Astilla de hueso de dios"], dote: "Alerta" });
    if (r.error) throw new Error(r.t);
  }
  const M = (opcion: string, objetivo?: string, mano?: object, quien = "Durin") => E("usar_recurso", { quien, recurso: "Mano Vacía", opcion, objetivo, mano });
  const sala = () => { for (const id of p.mano!.celulas.slice(0, 3)) { const r = M("romper", id, { como: "le enseñaron lo que había hecho la sal" }); if (r.error) throw new Error(r.t); } const r = M("sala"); if (r.error) throw new Error(r.t); };
  return { p, E, M, sala, avisos, pj: (n: string) => p.personajes[n]! };
}
const SECRETOS = [...CELULAS.map((c) => c.nombre), ...SALAS.map((s) => s.donde), ...RESPUESTAS.flatMap((r) => [r.verdad.slice(0, 40), r.mentira.slice(0, 40)]), "Centenario", "Æsir es", "Orla Devane", "fuego de los Berserkers", "La Primera Mano de niña"];

t(sistemaWeb().length === 59454, "el prompt fijo no cambia", sistemaWeb().length);
// ---------- sorteo
{
  const vistas = new Set<string>();
  for (let i = 0; i < 300; i++) { const h = sortearMano((n) => Math.floor(Math.random() * n)); vistas.add(h.respuesta); vistas.add(h.sala); for (const c of h.celulas) vistas.add(c);
    if (new Set(h.celulas).size !== 6) t(false, "seis células distintas", h.celulas); }
  t(vistas.size === RESPUESTAS.length + SALAS.length + CELULAS.length, "el sorteo recorre respuestas, salas y las 12 células", vistas.size);
  t(CELULAS.length === 12 && RESPUESTAS.length >= 4, "reserva de 12 células y varias respuestas");
}
// ---------- ritmo y estado
{
  const m = mk(3);
  t(estadoManoDM(m.p).includes("palma abierta"), "hay línea cuando toca una señal");
  { const u = mk(3); for (const q of Object.values(u.p.personajes)) delete q.ganchos; u.pj("Dora").ganchos = [{ texto: "busca a su hermana" }] as never; const s = u.M("senal"); t(!s.error && /hermana/.test(s.t), "con un solo gancho la señal también sale", s.t); }
  t(estadoManoDM(m.p, "## Hueso mayor\nCuando venga bien, suelta el rumor") === "", "no compite con los huesos");
  const r = m.M("senal");
  t(!r.error && /palma/i.test(m.avisos.at(-1) ?? ""), "la señal pública es la palma y el rumor", m.avisos.at(-1));
  t(estadoManoDM(m.p) === "" && !!m.M("atentado").error, "una por tramo");
  t(!!m.M("romper", m.p.mano!.celulas[0], { como: "con una pregunta muy buena" }).error, "por debajo del 5 las células no se abren");
  t(!!m.M("sala").error && !!m.M("jefa").error, "sin pistas no hay Sala ni jefa");
}
{
  const m = mk(7);
  t(estadoManoDM(m.p, "## Hueso mayor\nCuando venga bien, suelta el rumor") !== "" && estadoManoDM(m.p, "## Hueso mayor\nAquí hay una pieza") === "", "el rumor de los huesos no la tapa desde el nivel 5; una pieza sí");
}
// ---------- guía, catálogo, infiltrar
{
  const m = mk(9);
  const g = consultaDeEstado(m.p, "mano")!;
  const h = m.p.mano!;
  t(g.includes(RESPUESTAS.find((r) => r.id === h.respuesta)!.verdad) && g.includes(SALAS.find((s) => s.id === h.sala)!.donde) && h.celulas.every((id) => g.includes(CELULAS.find((c) => c.id === id)!.nombre)), "la guía del DM lo tiene todo");
  t(g.length < 9000, "guía contenida", g.length);
  const mesa = mesaParaPrompt(m.p, false);
  t(catalogoCompacto(mesa.clases, mesa.mesa).includes(LINEA_CATALOGO_MANO), "línea de catálogo");
  m.E("pnj", { accion: "guardar", nombre: "Tomás el posadero", rol: "posadero", voz: "bajo", quiere: "paz", agenda: "cerrar pronto", saber: "vulgo", descripcion: "Gordo y amable." });
  const r = m.M("infiltrar", "Tomás el posadero");
  t(!r.error && !!r.t.match(/Tomás el posadero/) && !r.aviso, "un PNJ querido resulta ser de ellos, sin aviso", r.t);
  t(/Tomás el posadero es de la Mano.*Perdió/.test(estadoParaDM(m.p)), "el DM lo sabe sin consultar la guía", estadoManoDM(m.p));
  t(!/Mano/.test(m.p.pnjs!["Tomás el posadero"]?.rol ?? Object.values(m.p.pnjs!).find((x) => /Tomás/.test(x.nombre))!.rol ?? ""), "su rol no lo dice");
}
// ---------- Sala, jefa, límites
{
  const m = mk(15);
  m.sala();
  t(Object.values(m.p.personajes).every((x) => x.en_sala), "todos en la Sala");
  let r = m.E("usar_recurso", { quien: "Dora", recurso: "Sentido divino" });
  t(!!r.error && /Sala/.test(r.t), "sin magia divina", r.t);
  r = m.E("usar_recurso", { quien: "Durin", recurso: "Astilla", opcion: "golpe" });
  t(!!r.error, "ni astillas", r.t);
  const furia = () => recursosDe(m.pj("Korr")).find((x) => x.def.nombre === "Furia")!.max;
  const enSala = furia(); delete m.pj("Korr").en_sala; const fuera = furia(); m.pj("Korr").en_sala = true;
  t(enSala === fuera + 2, "la furia sale más fácil", [enSala, fuera]);
  r = m.M("jefa");
  t(!r.error && !!m.p.jefes[NOMBRE_JEFA], "la jefa sale a escena", r.t);
  const j = m.p.jefes[NOMBRE_JEFA]!;
  t(Object.keys(m.p.codice ?? {}).every((k) => !/primera mano/i.test(k)), "no entra en el bestiario");
  m.E("iniciativa", { participantes: ["Korr", "Dora", "Durin", "Ivana", NOMBRE_JEFA] });
  fijos(1); r = m.M("apagar", "Dora"); fijos(null);
  t(!r.error && m.p.mano!.recuerdos === 4 && m.pj("Dora").condiciones.includes("apagado"), "apagar gasta un recuerdo y apaga lo divino", r.t);
  t(!!m.M("apagar", "Durin").error, "una vez por asalto");
  delete m.pj("Dora").en_sala;
  t(!!m.E("usar_recurso", { quien: "Dora", recurso: "Sentido divino" }).error, "apagado hasta descansar");
  for (let i = 0; i < 4; i++) { m.E("siguiente_asalto", {}); fijos(20); m.M("apagar", "Durin"); fijos(null); }
  m.E("siguiente_asalto", {});
  t(m.p.mano!.recuerdos === 0 && !!m.M("apagar", "Durin").error, "se le acaban los recuerdos", m.p.mano!.recuerdos);
  const antes = j.pv; t(!!m.M("sacar").error, "sacarla exige decir cómo"); m.M("sacar", undefined, { como: "Korr la agarró y la arrastró hasta la puerta" }); m.E("siguiente_asalto", {});
  t(j.pv < antes, "fuera de la Sala se consume", [antes, j.pv]);
  const alVolver = j.pv; m.M("regresa"); m.E("siguiente_asalto", {});
  t(j.pv === alVolver && !!m.M("regresa").error, "si vuelve a entrar, deja de consumirse");
  for (const [a, d] of [["imposicion_manos", { quien: "Dora", objetivo: "Durin", pv: 1 }], ["lanzar_hechizo", { lanzador: "Dora", nombre: "Bendición", tipo: "curacion", nivel: 1 }]] as const) t(/no hay magia divina|apagó/.test(m.E(a, d).t), `${a} no responde`, m.E(a, d).t);
  t(!!m.M("devolver", "Un cualquiera").error, "un PNJ que nadie conoce no puede devolver el fuego");
  m.E("pnj", { accion: "guardar", nombre: "Halla Pelo de Ceniza", rol: "berserker de Skandia", voz: "ronca", quiere: "descansar", agenda: "ninguna", saber: "vulgo", descripcion: "Vieja guerrera de mecha gris." });
  t(!m.M("devolver", "Halla Pelo de Ceniza").error && !!m.M("devolver", "Halla Pelo de Ceniza").error, "un PNJ Berserker, una sola vez");
  t(!!m.M("dudar", undefined, { como: "le enseñaron la muñeca de la Sala" }).error, "dudar pide pistas y recuerdos");
}
// ---------- devolver el fuego
{
  const m = mk(15); m.sala(); m.M("jefa"); m.E("iniciativa", { participantes: ["Korr", "Dora", "Durin", "Ivana", NOMBRE_JEFA] });
  const j = m.p.jefes[NOMBRE_JEFA]!, pv = j.pv, fue = m.pj("Korr").atributos.fue;
  t(!!m.M("devolver", "Durin").error, "solo un Berserker");
  let r = m.M("devolver", "Korr", {}, "Korr");
  t(!r.error && j.pv === pv && !m.pj("Korr").sin_furia && /PARA SIEMPRE/.test(r.t), "primero avisa y no pasa nada", r.t);
  fijarAccionesDelTurno(["[jKorr] Korr mira a la anciana."]);
  r = m.M("devolver", "Korr", { confirmar: true, cita: "sí, lo devuelvo" }, "Korr");
  fijarAccionesDelTurno(null);
  t(!!r.error && !m.pj("Korr").sin_furia, "sin cita del jugador no", r.t);
  fijarAccionesDelTurno(["[jKorr] Sí, devuelvo el fuego, que se lo lleve."]);
  r = m.M("devolver", "Korr", { confirmar: true, cita: "devuelvo el fuego" }, "Korr");
  fijarAccionesDelTurno(null);
  t(!r.error && m.pj("Korr").sin_furia === true && m.pj("Korr").atributos.fue === fue + 2 && j.pv < pv && j.pv > 0, "con cita: golpe grande sin matarla y fuerza permanente", r.t);
  t(!!m.E("usar_recurso", { quien: "Korr", recurso: "Furia" }).error, "sin furia para siempre");
  t(!!m.M("devolver", "Korr", {}, "Korr").error, "solo una vez");
  m.E("siguiente_asalto", {});
  const at = m.E("atacar", { atacante: "Korr", objetivo: NOMBRE_JEFA, dano: "1d8+3", arma: "Espada larga" });
  t(!at.error, "sigue jugable", at.t);
  r = m.M("fin", undefined, { como: "la anciana soltó las manos y la sacaron al sol" });
  t(!r.error && m.p.mano!.vencida === true && estadoManoDM(m.p) === "" && !m.pj("Korr").en_sala, "fin", r.t);
}
// ---------- la furia cuesta apagarla en la Sala
{
  const m = mk(9); m.sala();
  m.E("usar_recurso", { quien: "Korr", recurso: "Furia" });
  fijos(1); const r = m.E("usar_recurso", { quien: "Korr", recurso: "Furia", accion: "terminar" }); fijos(null);
  t(!!m.pj("Korr").furia?.desbordada && /asalto más/.test(r.t), "resiste un asalto, en trance", r.t);
  fijos(1); const r2 = m.E("usar_recurso", { quien: "Korr", recurso: "Furia", accion: "terminar" }); fijos(null);
  t(!m.pj("Korr").furia, "a la segunda se apaga: nunca control total", r2.t);
}
// ---------- Centenario
{
  t([1, 270, 271, 331, 361, 451, 2000].map(etapaPlazo).join() === "0,0,1,2,3,4,5", "etapas del plazo", [1, 270, 271, 331, 361, 451, 2000].map(etapaPlazo));
  const m = mk(9);
  m.E("tiempo", { fijar: { dia: 2, hora: 8 } });
  m.M("senal");
  m.E("tiempo", { fijar: { dia: 362, hora: 8 } });
  t(/Centenario/.test(estadoParaDM(m.p)), "llegar tarde se nota en el estado", "");
  t(/primer apagón/.test(consultaDeEstado(m.p, "mano")!) && estadoManoDM(m.p) === "" && !m.M("celula").error, "consecuencia grande y la partida sigue");
}
// ---------- secretos y partidas empezadas
{
  const m = mk(15);
  m.M("senal"); m.M("romper", m.p.mano!.celulas[0], { como: "le enseñaron lo que había hecho la sal" });
  m.M("convencer", "juez", { como: "le enseñaron las actas del plan" }); m.M("pista");
  const publico = m.avisos.join("\n") + Object.values(m.p.personajes).map(fichaTexto).join("\n");
  const fuga = SECRETOS.filter((s) => publico.includes(s));
  t(!fuga.length, "nada secreto en avisos ni fichas", fuga);
  const v = mk(15, true);
  normalizarPartida(v.p);
  t(v.p.reglas_mano === undefined && v.p.mano === undefined, "normalizar no la enciende");
  t(!!v.M("senal").error && !v.p.mano, "la opción no existe en una empezada");
  const mv = mesaParaPrompt(v.p, false);
  t(!consultaDeEstado(v.p, "mano")?.includes("Mano Vacía") && !catalogoCompacto(mv.clases, mv.mesa).includes(LINEA_CATALOGO_MANO) && !estadoParaDM(v.p).includes("Mano Vacía"), "ni guía, ni catálogo, ni estado");
}

crypto.getRandomValues = original;
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
