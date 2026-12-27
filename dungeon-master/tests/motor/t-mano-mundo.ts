// La Mano Vacía en el mundo (reglas_mano 2): partidas de la versión 1 intactas, carteles, golpes y sus efectos, rivales, secretos y guardado.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar, tiempoDeTurno } from "../../src/herramientas.ts";
import { consultaDeEstado, estadoParaDM, mesaParaPrompt } from "../../src/navegador.ts";
import { sistemaWeb, catalogoCompacto } from "../../src/prompt-web.ts";
import { accionesDeEscena, escenaDe } from "../../src/ahorro.ts";
import { CELULAS, LOS_CINCO } from "../../src/mano_base.ts";
import { primeraMano, estadoManoDM, NOMBRE_JEFA } from "../../src/mano.ts";
import { CARTELES_MANO, R_CALIFATO, R_SKANDIA, TIPOS_GOLPE, efectos, pesoMundo, plantillasMundo, recargoEn, type TipoGolpe } from "../../src/mano_mundo_base.ts";
import { BANDA_VIVA, BUSCADOS, cartelPorId, vistaTablon } from "../../src/buscados.ts";
import { TABLA } from "../../src/encuentros.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const original = crypto.getRandomValues.bind(crypto);
const fijos = (v: number | null) => { crypto.getRandomValues = (v === null ? original : ((b: Uint32Array) => { b[0] = v - 1; return b; })) as typeof crypto.getRandomValues; };
// Semilla fija: las rachas de estas pruebas se repiten igual.
let semilla = 7;
crypto.getRandomValues = ((b: Uint32Array) => { semilla = (semilla + 0x6d2b79f5) | 0; let x = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; b[0] = (x ^ (x >>> 14)) >>> 0; return b; }) as typeof crypto.getRandomValues;
const sembrado = crypto.getRandomValues;

const DONDE = { Velmora: { lugar: "Puerto de Aldenmar", region: "Aldenmar", tipo: "puerto" }, Califato: { lugar: "Puerto de las Salinas", region: R_CALIFATO, tipo: "puerto" }, Skandia: { lugar: "Puerto de Skandia", region: R_SKANDIA, tipo: "puerto" } } as const;
function mk(nivel = 7, version = 2) {
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza; delete p.reglas_dureza;
  p.reglas_mano = version;
  const E = (n: string, d: object) => { const r = ejecutar(n, d as never, p); return { ...r, t: String(r.contenido) }; };
  for (const [nombre, clase] of [["Korr", "Berserker de Ceniza"], ["Dora", "Caballero Juramentado"], ["Durin", "Mercenario del Cuervo"]]) {
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: `j${nombre}`, raza: "Humano del Faro", clase, nivel, pv_max: 90, ca: 14, atributos: { fue: 16, des: 12, con: 14, int: 12, sab: 12, car: 12 }, inventario: ["Espada larga"], dote: "Alerta" });
    if (r.error) throw new Error(r.t);
  }
  const ir = (tierra: keyof typeof DONDE) => E("ubicacion", DONDE[tierra]);
  const dias = (n: number) => E("tiempo", { avanzar: { dias: n } });
  const M = (opcion: string, objetivo?: string, mano?: object) => E("usar_recurso", { quien: "Durin", recurso: "Mano Vacía", opcion, objetivo, mano });
  const B = (d: object) => E("buscados", d);
  const mundo = () => p.mano!.mundo!;
  /** Lanza ya un golpe del tipo pedido en esa tierra. */
  const golpe = (tipo: TipoGolpe, lugar = "Pozo Tizón", region = "La Marca Hueca", tierra: "Velmora" | "Califato" | "Skandia" = "Velmora") => {
    ir(tierra); const m = (p.mano!.mundo ??= { fuerza: 0, carteles: {}, rivales: [] });
    delete m.golpe; m.previsto = { tipo, lugar, region, tierra }; m.proximo = 1; m.visto = 0; dias(1);
    if (!m.golpe) throw new Error("no se lanzó");
    return m.golpe;
  };
  return { p, E, ir, dias, M, B, mundo, golpe };
}

t(sistemaWeb().length === 59454, "el prompt fijo no cambia", sistemaWeb().length);

// ---------- partidas de la versión 1: nada de esto
{
  const m = mk(9, 1);
  m.ir("Velmora");
  for (let i = 0; i < 20; i++) m.dias(3);
  t(m.p.mano!.mundo === undefined && m.p.buscados === undefined, "sin mundo ni carteles en la versión 1");
  m.B({ accion: "ver" });
  t(!vistaTablon(m.p)!.carteles.some((c) => /^M/.test(c.id)) && vistaTablon(m.p)!.mundo === undefined, "su tablón es el de siempre");
  t(!!m.M("golpe").error && !!m.M("frenar", "fuerza", { como: "a golpes con los guardias" }).error, "las opciones nuevas no existen");
  t(!/palma de ceniza \(golpe|## En el mundo/.test(`${estadoParaDM(m.p)}${consultaDeEstado(m.p, "mano")}`), "ni en el estado ni en la guía");
  m.ir("Califato"); m.B({ accion: "ver" });
  t(vistaTablon(m.p)!.carteles.some((c) => c.id === "B15"), "en el Califato sigue viendo el tablón de antes");
  const antes = JSON.stringify(m.p.mano);
  normalizarPartida(m.p);
  t(JSON.stringify(m.p.mano) === antes && m.p.reglas_mano === 1, "normalizar no la sube de versión");
  t(nuevaPartida().reglas_mano === 2, "las partidas nuevas nacen en la versión 2");
}

// ---------- ritmo: no el día 1, uno solo, y un salto grande no encadena
{
  const m = mk(7);
  m.ir("Velmora");
  t(!m.mundo()?.golpe && estadoManoDM(m.p).indexOf("golpe") < 0, "el día 1 no hay golpe");
  let primero = 0;
  for (let i = 0; i < 12 && !primero; i++) { m.dias(1); if (m.mundo().golpe) primero = i + 2; }
  t(primero >= 5 && primero <= 9, "el primero llega tras unos días", primero);
  const g = { ...m.mundo().golpe! };
  m.dias(200);
  t(m.mundo().golpe!.lugar === g.lugar && m.mundo().golpe!.paso === 1, "un viaje de 200 días avanza un paso, no encadena", m.mundo().golpe);
  t(!m.mundo().secuela && m.mundo().fuerza === 0, "aún no se ha consumado");
  let cerrado = 0;
  for (let i = 0; i < 40 && m.mundo().golpe; i++) { m.dias(1); cerrado = i; }
  t(!m.mundo().golpe && m.mundo().fuerza === 1 && !!m.mundo().secuela, "ignorado: se consuma y la Mano crece", cerrado);
  const hoy = Math.floor(m.p.reloj!.segundos / 86400) + 1, faltan = m.mundo().proximo! - hoy;
  t(faltan >= 14 && faltan <= 21, "el siguiente, entre 14 y 21 días", faltan);
  m.dias(faltan - 1); t(!m.mundo().golpe, "antes no llega");
  m.dias(1); t(!!m.mundo().golpe && m.mundo().golpe!.lugar !== g.lugar, "llega otro, en otro sitio");
  t(!m.mundo().secuela, "la secuela anterior se levanta");
  m.dias(300);
  t(Object.keys(m.mundo().carteles).length < CARTELES_MANO.length / 2, "los carteles no salen todos de golpe", Object.keys(m.mundo().carteles));
}

// ---------- sorteo sin repetir, y pueblo solo desde el 5
{
  for (const nivel of [3, 9]) {
    const m = mk(nivel); m.ir("Velmora");
    const vistos: { tipo: string; lugar: string; forma: string }[] = [];
    for (let i = 0; i < 1500 && vistos.length < 60; i++) {
      m.dias(1);
      const g = m.mundo().golpe;
      if (!g) continue;
      vistos.push({ tipo: g.tipo, lugar: g.lugar, forma: g.forma });
      t(g.sucesos.length >= 2 && g.sucesos.length <= 3 && !!g.quieren && !!g.manda && !!g.entera, "golpe completo", g);
      if (!m.M("frenar", "negociar", { como: "pactaron la retirada a cambio de grano" }).error) continue;
      m.ir(g.tierra); const r = m.M("frenar", "negociar", { como: "pactaron la retirada a cambio de grano" }); if (r.error) throw new Error(r.t);
      m.ir("Velmora");
    }
    t(vistos.length >= 30, "salen muchos golpes", vistos.length);
    t(vistos.every((v, i) => !i || (v.tipo !== vistos[i - 1]!.tipo && v.lugar !== vistos[i - 1]!.lugar && v.forma !== vistos[i - 1]!.forma)), "no repite tipo, lugar ni forma seguidos", nivel);
    t(nivel < 5 ? !vistos.some((v) => v.tipo === "pueblo") : TIPOS_GOLPE.every((k) => vistos.some((v) => v.tipo === k)), "los tipos según nivel", [nivel, [...new Set(vistos.map((v) => v.tipo))]]);
    t(new Set(vistos.map((v) => v.forma)).size >= 6, "las formas de enterarse varían", [...new Set(vistos.map((v) => v.forma))]);
    t(m.mundo().fuerza === -4, "frenar baja la fuerza, con tope", m.mundo().fuerza);
  }
}

// ---------- cada tipo: efecto puesto y quitado
{
  const reg = "La Marca Hueca";
  const conSorteo = (p: Partida, id: string) => { const x = [...TABLA, ...plantillasMundo(p, reg)].find((y) => y.id === id)!; return pesoMundo(p, reg, x); };
  for (const tipo of TIPOS_GOLPE) {
    const m = mk(9); const g = m.golpe(tipo);
    const estado = estadoParaDM(m.p);
    t(estado.includes(g.lugar) && /La palma de ceniza \(golpe/.test(estado), `${tipo}: el DM lo ve en el estado`, estado.slice(-600));
    const bloque = estadoManoDM(m.p).split("## La palma de ceniza")[1] ?? "";
    t(bloque.split("\n").length <= 4, `${tipo}: en 2-4 líneas`, bloque);
    const consecuencia = () => ({ precio: recargoEn(m.p, reg) > 1, muertos: conSorteo(m.p, "hambrientos") > 1, redada: conSorteo(m.p, "inquisicion") > 1, pueblo: efectos(m.p).some((e) => e.tipo === "pueblo") });
    const c = consecuencia();
    t(c.precio === (tipo === "caravana" || tipo === "recurso") && c.muertos === (tipo === "sacerdotes") && c.redada === (tipo === "asesinatos") && c.pueblo === (tipo === "pueblo"), `${tipo}: su consecuencia`, c);
    t(plantillasMundo(m.p, reg).some((x) => x.id === "palma_refugiados"), `${tipo}: entran encuentros del golpe`);
    if (tipo === "caravana") {
      const compra = m.E("generar_botin", { origen: "compra", cantidad: 3, region: "Marca Hueca", peligro: 2 });
      t(!compra.error && /30 %/.test(compra.t), "comprar allí sale más caro (región abreviada)", compra.t);
    }
    if (tipo === "pueblo") {
      m.E("ubicacion", { lugar: g.lugar, region: reg, tipo: "aldea" });
      m.p.personajes["Durin"]!.pv = 10;
      fijos(1); const r = m.E("descanso", { tipo: "largo" }); crypto.getRandomValues = sembrado;
      t(/no es seguro/.test(r.t) && /Descanso corto/.test(r.t) && m.p.personajes["Durin"]!.pv === 10, "allí el descanso largo se queda en corto", r.t);
    }
    t(!!m.M("frenar", "magia", { como: "soplaron muy fuerte contra ellos" }).error && !!m.M("frenar", "fuerza").error, "frenar pide forma y relato");
    m.ir("Skandia"); t(!!m.M("frenar", "fuerza", { como: "desde la otra orilla del mar" }).error, "desde otra tierra no se frena");
    m.ir("Velmora");
    const r = m.M("frenar", "rescatar", { como: "sacaron a la gente de noche por el río" });
    t(!r.error && !m.mundo().golpe && m.mundo().fuerza === -1 && efectos(m.p).length === 0, `${tipo}: frenarlo quita el efecto`, r.t);
    t(recargoEn(m.p, reg) === 1 && conSorteo(m.p, "hambrientos") === 1 && conSorteo(m.p, "inquisicion") === 1, `${tipo}: todo vuelve a su sitio`);
    t(plantillasMundo(m.p, reg).some((x) => x.id === "palma_represalia"), "después mandan gente a por el grupo");
    t(estadoManoDM(m.p).indexOf("golpe;") < 0, "sin nada vivo, cero texto del golpe", estadoManoDM(m.p));
    for (let i = 0; i < 30; i++) { const e = m.E("encuentro", {}); if (e.error) t(false, "encuentro", e.t); }
  }
  const m = mk(9); m.golpe("caravana");
  for (let i = 0; i < 40 && m.mundo().golpe; i++) m.dias(1);
  t(recargoEn(m.p, reg) > 1, "consumado: el efecto dura hasta el siguiente");
  m.dias(30); t(recargoEn(m.p, reg) === 1, "y luego se apaga");
  t(plantillasMundo(mk(9).p, reg).length === 0, "sin nada vivo el sorteo de encuentros es el de siempre");
}

// ---------- carteles por tierra y nivel
{
  t(CARTELES_MANO.length >= 10 && CARTELES_MANO.length <= 14 && new Set(CARTELES_MANO.map((c) => c.id)).size === CARTELES_MANO.length, "10-14 carteles", CARTELES_MANO.length);
  t([1, 2, 3, 4, 5].every((n) => CARTELES_MANO.some((c) => c.peligro === n)), "peligro 1 a 5");
  t(CARTELES_MANO.every((c) => c.viva >= BANDA_VIVA[c.peligro][0] && c.viva <= BANDA_VIVA[c.peligro][1] && (c.muerta === null || c.muerta >= Math.ceil(c.viva / 2))), "recompensas en banda");
  t(CARTELES_MANO.every((c) => /palma de ceniza/.test(`${c.cargo} ${c.descripcion}`)), "todos hablan de la palma");
  const publico = JSON.stringify(CARTELES_MANO.map(({ nota: _, perfil: __, ...x }) => x));
  const prohibido = ["Mano Vacía", "Primera Mano", "célula", "Sala Sin Cielo", "Centenario", "Olvidado", ...CELULAS.flatMap((c) => c.nombre.split(" ").filter((w) => /^[A-ZÁÉÍÓÚ]\p{Ll}{3,}/u.test(w) && !["Hermana", "Sargento", "Viejo", "Maestra"].includes(w))), ...LOS_CINCO.flatMap((c) => [c.nombre, c.quien.split(",")[0]!])];
  t(!prohibido.some((s) => publico.includes(s)), "nada secreto en los carteles", prohibido.filter((s) => publico.includes(s)));
  for (const tierra of ["Velmora", "Califato", "Skandia"] as const) {
    const m = mk(3); m.ir(tierra); m.B({ accion: "ver" });
    const v = vistaTablon(m.p)!, palma = v.carteles.filter((c) => /^M/.test(c.id));
    t(palma.length === 1 && CARTELES_MANO.find((c) => c.id === palma[0]!.id)!.tierra === tierra, `${tierra}: al mirar el tablón sale uno suyo`, palma);
    if (tierra !== "Velmora") t(v.carteles.every((c) => /^[MGP]/.test(c.id)) && !/Llama/.test(JSON.stringify(v.carteles)) && !!palma[0]!.sello, `${tierra}: su tablón, sus firmas`, v.carteles);
    else t(v.carteles.some((c) => c.id === "B02") && !v.carteles.some((c) => c.sello), "Velmora: los de la Llama y el de la palma");
  }
  const m = mk(1); m.ir("Velmora");
  for (let i = 0; i < 200; i++) { m.dias(1); if (m.mundo().golpe) m.M("frenar", "negociar", { como: "les dieron lo que pedían" }); }
  const salidos = Object.keys(m.mundo().carteles).map((id) => CARTELES_MANO.find((c) => c.id === id)!);
  t(salidos.length >= 1 && salidos.every((c) => c.peligro === 1), "a nivel 1, solo peligro 1", salidos.map((c) => c.peligro));
}

// ---------- aceptar, entregar, el preso habla y el que manda
{
  const m = mk(9); m.ir("Velmora");
  const g = m.golpe("caravana");
  m.mundo().carteles["M03"] = 1; m.p.buscados ??= undefined; m.B({ accion: "ver" });
  Object.assign(g, { cartel: "M03" });
  const det = m.B({ accion: "detalle", id: "M03" });
  t(/NOTA DEL DM/.test(det.t) && !/NO lo merece/.test(det.aviso ?? "") && !/NO lo merece|delató quien/.test(JSON.stringify(vistaTablon(m.p))), "la nota de culpa es solo del DM", det.aviso);
  t(!m.B({ accion: "aceptar", id: "M03", quien: "Durin" }).error, "se acepta como cualquiera");
  t(!m.B({ accion: "pista", id: "M03", quien: "Durin" }).error, "y se rastrea");
  const r = m.B({ accion: "entregar", id: "M03", estado: "vivo" });
  t(!r.error && /sin esa cabeza/.test(r.t) && /preso/.test(r.t) && !m.mundo().golpe && !/preso|célula/.test(r.aviso ?? ""), "entregar al que manda frena el golpe y vivo suelta algo, sin aviso público", r.t);
  const rotas = m.p.mano!.rotas?.length ?? 0, pistas = m.p.mano!.pistas ?? 0;
  const datos = new Set<string>();
  for (const x of CARTELES_MANO.filter((c) => c.id !== "M03")) {
    m.mundo().carteles[x.id] = 1; m.p.buscados!.rep = 30;
    m.B({ accion: "aceptar", id: x.id, quien: "Durin" });
    const e = m.B({ accion: "entregar", id: x.id, estado: "vivo" });
    datos.add(/avisa del siguiente/.test(e.t) ? "golpe" : /señala a alguien/.test(e.t) ? "celula" : /solo sabe un rumor/.test(e.t) ? "rumor" : "nada");
  }
  t([...datos].sort().join() === "celula,golpe,rumor", "el preso cuenta cosas distintas", [...datos]);
  t((m.p.mano!.rotas?.length ?? 0) === rotas && (m.p.mano!.pistas ?? 0) === pistas, "no regala trozos de la Sala ni pistas");
  const previsto = m.mundo().previsto!;
  m.mundo().proximo = 1; m.dias(1);
  t(!!previsto && m.mundo().golpe!.lugar === previsto.lugar && m.mundo().golpe!.tipo === previsto.tipo, "el golpe avisado es el que llega");
}

// ---------- cazarrecompensas rivales
{
  for (const aliado of [false, true]) {
    const m = mk(9); m.ir("Velmora"); m.B({ accion: "ver" });
    const id = Object.keys(m.mundo().carteles)[0]!;
    m.B({ accion: "aceptar", id, quien: "Durin" });
    m.mundo().proximo = 999; // sin golpes: su cabecilla no tiene cazador detrás
    m.dias(5);
    const rv = m.mundo().rival!;
    t(!!rv && rv.id === id, "un cazador se pone tras el cartel", rv);
    rv.aliado = aliado; rv.dia = Math.floor(m.p.reloj!.segundos / 86400) + 2;
    t(vistaTablon(m.p)!.carteles.find((c) => c.id === id)!.rival === rv.nombre && !/aliado/.test(JSON.stringify(vistaTablon(m.p))), "se sabe quién, no sus intenciones");
    t(estadoParaDM(m.p).includes(`${rv.nombre} va tras`), "el DM lo ve");
    const r = m.dias(1);
    if (aliado) t(m.p.buscados!.pistas[id] === 1 && !!m.p.buscados!.contratos[id] && /comparte un dato/.test(r.aviso ?? ""), "el aliado comparte una pista", r.aviso);
    else t(m.p.buscados!.estados[id] === "entregado" && !m.p.buscados!.contratos[id] && /se adelanta/.test(r.aviso ?? ""), "el rival cobra antes", r.aviso);
  }
}

// ---------- la fuerza llega a la Primera Mano, acotada
{
  const pv = (fuerza: number) => {
    const m = mk(15); m.ir("Velmora");
    (m.p.mano!.mundo ??= { fuerza: 0, carteles: {}, rivales: [] }).fuerza = fuerza;
    for (const q of Object.values(m.p.personajes)) q.en_sala = true;
    const r = m.M("jefa"); if (r.error) throw new Error(r.t);
    return m.p.jefes[NOMBRE_JEFA]!.pv_max;
  };
  const base = Number(primeraMano(3, 15).pv);
  t(pv(0) === base && pv(4) === Math.round(base * 1.05) && pv(-4) === Math.round(base * 0.95), "±5 % de PV como mucho", [base, pv(4), pv(-4)]);
}

// ---------- secretos, guía, catálogo, paso automático y guardado
{
  const m = mk(9); m.ir("Velmora");
  const g = m.golpe("pueblo");
  m.B({ accion: "ver" });
  const secretos = ["Mano Vacía", "Primera Mano", ...CELULAS.map((c) => c.nombre), ...LOS_CINCO.map((c) => c.nombre)];
  const vista = JSON.stringify(vistaTablon(m.p));
  t(!secretos.some((s) => vista.includes(s)), "nada secreto en la vista del tablón", secretos.filter((s) => vista.includes(s)));
  const guia = consultaDeEstado(m.p, "mano")!;
  t(guia.includes(g.lugar) && /Califa/.test(guia) && /Ysolde/.test(guia) && guia.length < 9000, "la guía lo recoge y sigue contenida", guia.length);
  const det = m.M("golpe");
  t(!det.error && det.aviso === null && det.t.includes(g.lugar), "opcion golpe: solo para el DM");
  const mesa = mesaParaPrompt(m.p, false);
  t(catalogoCompacto(mesa.clases, mesa.mesa).includes("Mano Vacía") && cartelPorId(m.p, BUSCADOS[0]!.id) !== undefined, "catálogo y carteles de siempre");
  const escena = escenaDe(m.p, [{ nombre: "jDurin", texto: "Pregunto por la palma y arranco el cartel" }]);
  const acciones = accionesDeEscena(m.p, escena);
  t(acciones.includes("usar_recurso") && acciones.includes("buscados"), "el modo ahorro lleva las acciones", acciones);
  const copia = JSON.parse(JSON.stringify(m.p)) as Partida;
  normalizarPartida(copia);
  t(JSON.stringify(copia.mano) === JSON.stringify(m.p.mano) && estadoManoDM(copia) === estadoManoDM(m.p) && JSON.stringify(vistaTablon(copia)) === vista, "guardar y recargar");
  delete (copia.mano!.mundo as Partial<NonNullable<typeof copia.mano>["mundo"]>)!.rivales;
  normalizarPartida(copia);
  t(Array.isArray(copia.mano!.mundo!.rivales), "normalizarPartida completa un estado recortado");
  m.mundo().proximo = 1; delete m.mundo().golpe; m.mundo().visto = 0;
  m.p.reloj!.segundos += 86400; tiempoDeTurno(m.p, m.p.reloj!.segundos);
  t(!!m.mundo().golpe, "el paso automático del turno también mueve el mundo");
  m.M("fin", undefined, { como: "la anciana soltó las manos y la sacaron al sol" });
  t(estadoManoDM(m.p) === "" && efectos(m.p).length === 0 && plantillasMundo(m.p, "Aldenmar").length === 0, "vencida la Mano, se acaban golpes y efectos");
}

{ // el DM ve los carteles de aquí sin pedirlos, y lo que paga un jarl no es cosa de la Llama
  const m = mk(7); m.ir("Skandia");
  const e = estadoParaDM(m.p);
  const id = CARTELES_MANO.filter((x) => x.tierra === "Skandia").find((x) => m.mundo().carteles[x.id] !== undefined)!.id;
  t(/En el tablón de aquí/.test(e) && e.includes(cartelPorId(m.p, id)!.nombre), "los carteles del lugar van en el estado");
  t(!m.B({ accion: "aceptar", id, quien: "Durin" }).error && !new RegExp(`tablón de aquí:.*${id}`).test(estadoParaDM(m.p)), "el cogido ya no se ofrece");
  m.B({ accion: "capturar", id, quien: "Durin", estado: "vivo" });
  const r = m.B({ accion: "entregar", id, estado: "vivo" });
  t(!r.error && !/Llama/.test(String(r.aviso)), "entregar a un jarl no da fama con la Llama", r.aviso ?? r.t);
  const v = mk(7, 1); v.ir("Skandia");
  t(!/tablón de aquí/.test(estadoParaDM(v.p)), "partida anterior: sin esa línea");
}

crypto.getRandomValues = original;
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
