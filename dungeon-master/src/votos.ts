// Votos vinculantes a la magia (docs/VOTOS.md; BALANCE §48): sellar, romper, expiar y disolver un voto, y el botín raro que los contiene.
//
//  · DIFÍCIL DE SELLAR: exige UNO de tres medios (si falta, error claro y no se toca nada): (a) un «Pergamino de voto: X» (botín raro de jefe o hallazgo; se consume), (b) un «Grimorio de voto: X»
//    (botín raro; no se consume; solo lo lee un Hechicero o un Druida con el don arcano mágico) o (c) un OFICIANTE que sepa de magia (un PNJ en escena con rol de hechicero, druida, cantor,
//    mago, sacerdote…, o un PJ Hechicero, Druida o Cantor de Pira que no sea el propio): ofrenda en oro, 4 h de reloj y una negociación (Persuasión) si es un PNJ.
//  · Un voto vigente (dos con el don mágico). No se anula a voluntad: solo se rompe (maldición) o se disuelve ante un oficiante con un rito caro.
//  · ROMPERLO: maldición mecánica (pierde el beneficio, −2 al atributo ligado y no sella otro voto) hasta expiar (rito con oficiante o misión que decide el DM).
//  · Sin herramientas nuevas: va por `modificar_personaje {nombre, voto: {accion, …}}`. SIN `reglas_votos` (solo `nuevaPartida` lo escribe) nada de esto existe.
import { gastarEn } from "./sustento.js";
import { tirar } from "./dados.js";
import { crearObjeto, type Origen } from "./equipo.js";
import type { Partida, Personaje } from "./estado.js";
import { avanzarSiHay } from "./espacio.js";
import { motivoNoActua } from "./condiciones.js";
import { diaDePartida } from "./clima.js";
import { resolverPrueba } from "./pruebas.js";
import { tieneDonMagico } from "./reglas_clases_base.js";
import { NIVEL_VOTO_ALTO, NIVEL_VOTO_MEDIO, BENEFICIOS_LIBRES, VOTOS_CATALOGO, buscarVoto, defDe, hayMaldicion, maxVotos, penalizacion, reglasVotosNuevas, textoBeneficio, votosDe, type DefVoto, type VotoLibre, type VotoSellado } from "./votos_base.js";
import type { Atributo } from "./reglas.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const NOMBRE_ATR: Record<Atributo, string> = { fue: "FUE", des: "DES", con: "CON", int: "INT", sab: "SAB", car: "CAR" };

// ---------------------------------------------------------------- botín
/** Probabilidad (%) por intento de que un botín saque un papel de voto, por origen; se multiplica por 0,6 + 0,2 × peligro. Nunca en tiendas ni en saqueos. */
const PROB_VOTO: Record<Origen, number> = { compra: 0, saqueo: 0, hallazgo: 2.5, jefe: 10 };
const PRECIO_PERGAMINO = 400, PRECIO_GRIMORIO = 900;
const RE_PAPEL = /^(Pergamino|Grimorio) de voto: (.+?)(?: \[O\d+\])?$/i;

/** ¿Es esta línea del inventario un papel de voto? Devuelve el voto y si es un grimorio (que no se gasta). */
export function leerPapelDeVoto(linea: string): { voto: DefVoto; libro: boolean } | null {
  const m = RE_PAPEL.exec(linea.trim());
  const v = m && buscarVoto(m[2]);
  return m && v ? { voto: v, libro: /^grimorio$/i.test(m[1]) } : null;
}

/**
 * Un intento por botín (los jefes y los hallazgos; peligro 2 o más). Sin `reglas_votos` no hace NADA (ni tira dados): los generadores existentes quedan idénticos.
 * Con categorías pedidas sin «documento», no sale.
 */
export function extrasVoto(partida: Partida, b: { origen: Origen }, peligro: number, dm: string[], jug: string[], categorias?: readonly string[]): void {
  if (!reglasVotosNuevas(partida) || b.origen === "compra" || b.origen === "saqueo") return;
  if (categorias?.length && !categorias.includes("documento")) return;
  const p = Math.min(5, Math.max(1, Math.round(peligro)));
  if (p < 2) return;
  const prob = PROB_VOTO[b.origen] * (0.6 + 0.2 * p) * (categorias?.length === 1 && categorias[0] === "documento" ? 2 : 1);
  if (tirar("1d1000").total > prob * 10) return;
  const v = VOTOS_CATALOGO[Math.min(VOTOS_CATALOGO.length - 1, Math.floor((tirar("1d1000").total - 1) / 1000 * VOTOS_CATALOGO.length))];
  const libro = tirar("1d100").total <= 25;
  const precio = libro ? PRECIO_GRIMORIO : PRECIO_PERGAMINO;
  const o = crearObjeto(partida, {
    nombre: `${libro ? "Grimorio" : "Pergamino"} de voto: ${v.nombre}`, calidad: "encantado", precio,
    apariencia: libro ? "Un libro de tapas selladas con cera negra, lleno de cláusulas y de firmas de sangre" : "Un pergamino sellado con cera negra y cláusulas escritas en una letra minuciosa",
    verdad: `Contiene el Voto de ${v.nombre} (${textoBeneficio(v, 5)}; carga: ${v.carga}). Se sella con modificar_personaje {voto: {accion: sellar, medio: ${libro ? "grimorio" : "pergamino"}}}.`,
  });
  dm.push(`- ${o.nombre} — ${precio} po: contiene el Voto de ${v.nombre} (${textoBeneficio(v, 5)}; carga: ${v.carga}). Raro: nunca en tiendas. ${libro ? "El libro no se gasta, pero solo lo lee un Hechicero o un Druida con el don arcano mágico" : "Lo sella quien lo lleve y se consume"}: modificar_personaje {nombre, voto: {accion: "sellar", medio: "${libro ? "grimorio" : "pergamino"}", cual: "${v.id}"}}. El voto ata de verdad: romperlo trae una maldición (consultar_reglas {tema: "votos"}).`);
  jug.push(`- ${o.nombre}: ${o.apariencia}`);
}

// ---------------------------------------------------------------- acciones
export interface DatosVoto {
  accion: "sellar" | "romper" | "expiar" | "disolver" | "ver";
  /** Qué voto: id o nombre del catálogo (con «libre», el voto libre). */
  cual?: string;
  medio?: "pergamino" | "grimorio" | "oficiante" | "mision";
  oficiante?: string;
  libre?: VotoLibre;
  motivo?: string;
}

const RE_OFICIANTE = /hechicer|druid|cantor|mago\b|maga\b|bruj|sacerdot|arcan|nigroman|ilusionist|or[aá]culo|chaman|alquimist|clerig|vidente|adivin/i;
const COSTE_BASE = 100, COSTE_NIVEL = 50;
const coste = (nivel: number): number => COSTE_BASE + COSTE_NIVEL * nivel;
const cdNegociacion = (nivel: number): number => (nivel >= NIVEL_VOTO_ALTO ? 17 : nivel >= NIVEL_VOTO_MEDIO ? 15 : 13);
const HORAS = { pergamino: 1, grimorio: 2, oficiante: 4 } as const;

function buscarPj(partida: Partida, quien: string): Personaje {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(quien) || (x.jugador && norm(x.jugador) === norm(quien)));
  if (!p) throw new Error(`No hay ningún personaje llamado «${quien}».`);
  return p;
}

/** El oficiante: un PNJ en escena que sepa de magia, o un PJ Hechicero, Druida o Cantor de Pira que no sea el propio personaje. */
function buscarOficiante(partida: Partida, p: Personaje, nombre?: string): { nombre: string; pnj: boolean } {
  if (!nombre) throw new Error(`Falta el oficiante: alguien que sepa de magia (un PNJ en escena con rol de hechicero, druida, cantor, mago, sacerdote…, o un Hechicero, Druida o Cantor de Pira de la mesa). Sin pergamino de voto, sin grimorio con don mágico y sin oficiante, nadie sella un voto.`);
  const pj = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(nombre) || (x.jugador && norm(x.jugador) === norm(nombre)));
  if (pj) {
    if (pj === p) throw new Error(`${p.nombre} no puede oficiar su propio rito: necesita a otra persona que sepa de magia.`);
    if (!["Hechicero", "Druida", "Cantor de Pira"].includes(pj.clase) || pj.condiciones.includes("muerto") || motivoNoActua(pj)) throw new Error(`${pj.nombre} (${pj.clase}) no puede oficiar el rito: hace falta un Hechicero, un Druida o un Cantor de Pira en pie.`);
    return { nombre: pj.nombre, pnj: false };
  }
  const n = Object.values(partida.pnjs ?? {}).find((x) => norm(x.nombre) === norm(nombre));
  if (!n) throw new Error(`No conozco a «${nombre}» como oficiante: registra antes al PNJ con pnj (nombre, rol, en_escena) o usa a un PJ Hechicero, Druida o Cantor de Pira.`);
  if (!n.en_escena) throw new Error(`${n.nombre} no está en la escena: el rito exige su presencia (ponlo en escena con pnj).`);
  if (!RE_OFICIANTE.test(n.rol) || /muert/i.test(n.estado ?? "")) throw new Error(`${n.nombre} (${n.rol}) no sabe de magia o no está en condiciones: solo oficia quien tiene rol de hechicero, druida, cantor, mago, sacerdote o similar.`);
  return { nombre: n.nombre, pnj: true };
}

/** Rito ante un oficiante: ofrenda, tiempo y, con PNJ, negociación. Devuelve null si la negociación fracasa (el tiempo corre, no se paga). */
function rito(partida: Partida, p: Personaje, of: { nombre: string; pnj: boolean }, oro: number, horas: number, cdExtra: number, motivo: string, lineas: string[]): boolean {
  if (partida.combate) throw new Error("No se sella ni se expía un voto en pleno combate.");
  if (p.oro < oro) throw new Error(`${p.nombre} no puede pagar la ofrenda: ${oro} po (tiene ${p.oro}).`);
  avanzarSiHay(partida, horas * 3600);
  if (of.pnj) {
    const r = resolverPrueba(partida, { quien: p.nombre, habilidad: "persuasion", cd: cdNegociacion(p.nivel) + cdExtra, motivo });
    lineas.push(`${p.nombre} negocia con ${of.nombre} durante ${horas} h. ${r.texto}`);
    if (!r.exito) { lineas.push(`${of.nombre} no se deja convencer: el rito no se celebra, la ofrenda no se paga y las ${horas} h ya pasaron. Puede volver a intentarlo (otras ${horas} h), mejorar la oferta o buscar a otro.`); return false; }
  } else lineas.push(`${of.nombre} oficia el rito durante ${horas} h.`);
  p.oro -= oro;
  lineas.push(`Ofrenda: ${oro} po (quedan ${p.oro}).`);
  return true;
}

function elegirVoto(p: Personaje, cual?: string): { v: VotoSellado; d: DefVoto } {
  const lista = votosDe(p);
  if (!lista.length) throw new Error(`${p.nombre} no tiene ningún voto.`);
  const v = cual ? lista.find((x) => { const d = defDe(x); return norm(x.id) === norm(cual) || (!!d && norm(d.nombre) === norm(cual)); }) : lista.length === 1 ? lista[0] : undefined;
  if (!v) throw new Error(cual ? `${p.nombre} no tiene el voto «${cual}». Sus votos: ${lista.map((x) => defDe(x)?.nombre ?? x.id).join(", ")}.` : `${p.nombre} tiene varios votos (${lista.map((x) => defDe(x)?.nombre ?? x.id).join(", ")}): di cuál en «cual».`);
  return { v, d: defDe(v)! };
}

const resumen = (p: Personaje, v: VotoSellado): string => { const d = defDe(v)!; return `Voto ${d.nombre === "libre" ? "libre" : `de ${d.nombre}`}: ${textoBeneficio(d, p.nivel)}; carga: ${d.carga}; maldición si lo rompe: −${penalizacion(p.nivel)} ${NOMBRE_ATR[d.atributo]}, sin beneficio y sin poder sellar otro hasta expiar.`; };

/** Acciones de voto de `modificar_personaje {voto}`. Todas las comprobaciones van ANTES de gastar papel, oro o reloj. */
export function accionVoto(partida: Partida, quien: string, d: DatosVoto): string {
  if (!reglasVotosNuevas(partida)) throw new Error("Esta partida no usa votos vinculantes (solo las partidas nuevas).");
  const p = buscarPj(partida, quien);
  if (d.accion === "ver") return votosDe(p).length ? `${p.nombre}: ${votosDe(p).map((v) => `${resumen(p, v)}${v.rota ? ` ROTO (${v.rota.motivo}): maldición activa` : ""}`).join(" | ")}` : `${p.nombre} no tiene ningún voto (puede tener ${maxVotos(p)}).`;

  if (d.accion === "romper") {
    const { v, d: def } = elegirVoto(p, d.cual);
    if (v.rota) throw new Error(`${p.nombre} ya tiene roto el voto de ${def.nombre}: la maldición sigue activa hasta que expíe.`);
    if (!d.motivo || d.motivo.trim().length < 10) throw new Error("Di en «motivo» qué hizo para romperlo (una frase concreta, de la acción de un jugador o de la historia).");
    v.rota = { motivo: d.motivo.trim(), dia: diaDePartida(partida) };
    return [
      `⛓ ${p.nombre} rompe su voto ${def.nombre === "libre" ? "libre" : `de ${def.nombre}`} («${def.carga}») — ${v.rota.motivo}.`,
      `MALDICIÓN: −${penalizacion(p.nivel)} ${NOMBRE_ATR[def.atributo]} (ya cuenta en sus tiradas), pierde el beneficio del voto y no puede sellar otro voto. Se levanta con un rito de expiación (modificar_personaje {voto: {accion: "expiar", medio: "oficiante", oficiante}}: ofrenda de ${coste(p.nivel)} po y 8 h) o con una misión que decidas tú (medio «mision»).`,
      "Narra la ruptura: la magia del pacto se vuelve contra quien lo traicionó.",
    ].join("\n");
  }

  if (d.accion === "expiar") {
    const { v, d: def } = elegirVoto(p, d.cual);
    if (!v.rota) throw new Error(`${p.nombre} no tiene roto el voto de ${def.nombre}: no hay nada que expiar.`);
    const lineas: string[] = [];
    if (d.medio === "mision") {
      if (!d.motivo || d.motivo.trim().length < 20) throw new Error("La expiación por misión exige «motivo»: qué misión o penitencia cumplió (una frase, de la historia; no vale a voluntad).");
      lineas.push(`${p.nombre} cumple su penitencia: ${d.motivo.trim()}.`);
    } else if (d.medio === "oficiante") {
      const of = buscarOficiante(partida, p, d.oficiante);
      if (!rito(partida, p, of, coste(p.nivel), 8, 2, `rito de expiación del voto de ${def.nombre}`, lineas)) return lineas.join("\n");
    } else throw new Error("La expiación pide medio: «oficiante» (rito ante alguien que sepa de magia, con ofrenda y 8 h) o «mision» (una penitencia que el DM da por cumplida).");
    delete v.rota;
    lineas.push(`La maldición se levanta: ${p.nombre} recupera el beneficio del voto ${def.nombre === "libre" ? "libre" : `de ${def.nombre}`} y vuelve a deber su carga («${def.carga}»). Narra el rito.`);
    return lineas.join("\n");
  }

  if (d.accion === "disolver") {
    const { v, d: def } = elegirVoto(p, d.cual);
    if (v.rota) throw new Error(`El voto de ${def.nombre} está roto: primero hay que expiarlo.`);
    const of = buscarOficiante(partida, p, d.oficiante);
    const lineas: string[] = [];
    if (!rito(partida, p, of, 2 * coste(p.nivel), 8, 2, `disolver el voto de ${def.nombre}`, lineas)) return lineas.join("\n");
    p.votos = votosDe(p).filter((x) => x !== v);
    if (!p.votos.length) delete p.votos;
    lineas.push(`El voto ${def.nombre === "libre" ? "libre" : `de ${def.nombre}`} queda disuelto: ${p.nombre} pierde su beneficio y su carga. No se anula a voluntad: ha costado una ofrenda doble.`);
    return lineas.join("\n");
  }

  // sellar
  if (votosDe(p).length >= maxVotos(p)) throw new Error(`${p.nombre} ya tiene ${votosDe(p).length} voto(s) (máximo ${maxVotos(p)}${tieneDonMagico(p) ? "" : ", 2 con el don arcano mágico"}): un voto no se anula a voluntad (disolver ante un oficiante, o rompiéndolo).`);
  if (hayMaldicion(p)) throw new Error(`${p.nombre} tiene una maldición de voto sin expiar: no puede sellar otro voto hasta el rito de expiación.`);
  const quieto = motivoNoActua(p);
  if (quieto) throw new Error(`${quieto}: no puede sellar un voto.`);
  if (partida.combate) throw new Error("No se sella un voto en pleno combate.");
  if (!d.medio || d.medio === "mision") throw new Error("Sellar un voto no es fácil: pide medio «pergamino» (un Pergamino de voto en su inventario), «grimorio» (un Grimorio de voto, solo un Hechicero o Druida con don arcano mágico) u «oficiante» (alguien que sepa de magia, con ofrenda y negociación). Sin uno de los tres, el voto se rechaza.");
  const idNuevo = norm(d.cual ?? "") === "libre" ? "libre" : buscarVoto(d.cual ?? "")?.id;
  if (idNuevo && votosDe(p).some((x) => x.id === idNuevo)) throw new Error(`${p.nombre} ya tiene ese voto.`);
  const lineas: string[] = [];
  let sellado: VotoSellado;

  if (d.medio === "pergamino" || d.medio === "grimorio") {
    const papeles = p.inventario.map((x, i) => ({ x, i, l: leerPapelDeVoto(x) })).filter((y) => y.l && y.l.libro === (d.medio === "grimorio") && (!d.cual || y.l.voto.id === buscarVoto(d.cual)?.id));
    if (!papeles.length) throw new Error(`${p.nombre} no lleva ningún ${d.medio === "grimorio" ? "Grimorio" : "Pergamino"} de voto${d.cual ? ` de «${d.cual}»` : ""} en su inventario (en él: ${p.inventario.filter((x) => leerPapelDeVoto(x)).join(", ") || "ninguno"}).`);
    if (papeles.length > 1 && !d.cual) throw new Error(`${p.nombre} lleva varios papeles de voto (${papeles.map((y) => y.x).join(", ")}): di cuál en «cual».`);
    const { x, i, l } = papeles[0] as { x: string; i: number; l: { voto: DefVoto; libro: boolean } };
    if (d.medio === "grimorio" && !((p.clase === "Hechicero" || p.clase === "Druida") && tieneDonMagico(p))) throw new Error(`${p.nombre} no puede leer ${x}: un grimorio de voto solo lo sella un Hechicero o un Druida con el don arcano mágico. Que busque a un oficiante.`);
    if (votosDe(p).some((v) => v.id === l.voto.id)) throw new Error(`${p.nombre} ya tiene el voto de ${l.voto.nombre}: el papel no se gasta.`); // sin esto, un segundo papel del mismo voto se consumía para nada
    avanzarSiHay(partida, HORAS[d.medio] * 3600);
    sellado = { id: l.voto.id, medio: d.medio, dia: diaDePartida(partida) };
    if (d.medio === "pergamino") { gastarEn(p, i); lineas.push(`${p.nombre} lee en voz alta ${x} durante ${HORAS.pergamino} h; la cera arde y el pergamino se consume.`); }
    else lineas.push(`${p.nombre} lee y sella el voto con ${x} durante ${HORAS.grimorio} h; el libro no se gasta (sigue en su inventario).`);
  } else {
    const cual = (d.cual ?? "").trim();
    if (!cual) throw new Error(`Di qué voto sella: ${VOTOS_CATALOGO.map((v) => v.nombre).join(", ")} o «libre» (con beneficio, carga y atributo).`);
    let libre: VotoLibre | undefined;
    let def: DefVoto | undefined;
    if (norm(cual) === "libre") {
      const l = d.libre;
      if (!l) throw new Error(`El voto libre pide «libre»: {beneficio: ${Object.keys(BENEFICIOS_LIBRES).join(" | ")}, carga (qué promete cumplir, concreto), atributo (el que se resiente si lo rompe)}. El programa fija la magnitud media (+1; +2 desde el nivel 13).`);
      if (!BENEFICIOS_LIBRES[l.beneficio]) throw new Error(`Beneficio «${l.beneficio}» no válido: ${Object.keys(BENEFICIOS_LIBRES).join(", ")}.`);
      if (!l.carga || l.carga.trim().length < 20) throw new Error("La carga del voto libre debe ser una promesa concreta que cueste de verdad (al menos una frase de 20 caracteres): no hacer algo, renunciar a algo, pagar algo.");
      libre = { beneficio: l.beneficio, carga: l.carga.trim().slice(0, 160), atributo: l.atributo };
      def = defDe({ id: "libre", medio: "oficiante", libre });
    } else {
      def = buscarVoto(cual);
      if (!def) throw new Error(`No existe el voto «${cual}». Los votos: ${VOTOS_CATALOGO.map((v) => v.nombre).join(", ")}, o «libre».`);
    }
    const of = buscarOficiante(partida, p, d.oficiante);
    if (!rito(partida, p, of, coste(p.nivel), HORAS.oficiante, 0, `convencer a ${of.nombre} de oficiar el voto de ${def!.nombre}`, lineas)) return lineas.join("\n");
    sellado = { id: libre ? "libre" : def!.id, medio: "oficiante", dia: diaDePartida(partida), ...(libre ? { libre } : {}) };
  }
  (p.votos ??= []).push(sellado);
  lineas.push(`✦ ${p.nombre} sella el ${resumen(p, sellado)}`);
  lineas.push(`Ya figura en su ficha. Cuando la historia vulnere la carga, modificar_personaje {voto: {accion: "romper", motivo}}; el programa te avisará cuando un ataque, una prueba o un descanso pueda vulnerarla. Narra el sellado.`);
  return lineas.join("\n");
}

/** Texto de `consultar_reglas {tema: "votos"}` (solo partidas con `reglas_votos`; fuera del prompt fijo). */
export const REGLAS_VOTOS = `## Votos vinculantes a la magia (solo partidas nuevas)
Un voto es un pacto con la magia: un BENEFICIO a cambio de una CARGA que el personaje promete cumplir; si la rompe, hay una MALDICIÓN. Es raro y difícil: no se pide en cualquier esquina.
- Catálogo (magnitud por nivel: «plena» +1 (nv. 1-4), +2 (5-12), +3 (13+); «media» +1, +1, +2): ${VOTOS_CATALOGO.map((v) => `${v.nombre} (${textoBeneficio(v, 5)}; carga: ${v.carga}; maldición: −${penalizacion(5)} ${NOMBRE_ATR[v.atributo]})`).join("; ")}. Voto «libre» (solo ante un oficiante): beneficio de ataque, daño, salvaciones, pruebas u hechizos con magnitud media y una carga concreta que tú propones (≥20 caracteres) y un atributo para la maldición.
- Para SELLAR hace falta UNO de tres medios (modificar_personaje {nombre, voto: {accion: "sellar", medio, cual, oficiante?}}); sin ellos el programa lo rechaza: (a) pergamino: un «Pergamino de voto: X» en su inventario, botín raro de jefe o hallazgo (nunca en tiendas); lo lee quien lo lleve (1 h) y se consume; (b) grimorio: un «Grimorio de voto: X»; solo un Hechicero o un Druida con don arcano mágico lo sella (2 h) y no se gasta; (c) oficiante: un PNJ en escena con rol de hechicero, druida, cantor, mago, sacerdote… (registrado con pnj) o un PJ Hechicero, Druida o Cantor de Pira que no sea él: ofrenda de ${COSTE_BASE} + ${COSTE_NIVEL} × nivel po, 4 h de reloj y, con un PNJ, negociación de Persuasión (CD 13; 15 desde el nivel 5; 17 desde el 13); si falla, el tiempo pasa y no se paga.
- Un voto vigente (dos con el don arcano mágico). No se anula a voluntad: solo se rompe o se disuelve ante un oficiante (accion "disolver": ofrenda doble, 8 h, CD +2).
- Beneficio: lo aplica el programa solo (ataque, daño, salvaciones, pruebas, hechizos; la ficha muestra «⛓ Voto de X»). Dos votos suman como mucho +3 por clase de tirada.
- CARGA: la juzgas tú. Cuando una acción pueda vulnerarla (un ataque a un rendido con Piedad, una prueba de Engaño con Verdad, armadura con Temple, magia negra con Hilo, oro de más con Pobreza, un descanso largo con Vigilia), el programa te da un eco «⛓ … ¿esto lo vulnera?»: decide con la historia. Si la rompe: modificar_personaje {voto: {accion: "romper", cual?, motivo}}.
- MALDICIÓN (voto roto, sin expiar): −2 al atributo ligado (−3 desde el nivel 13; ya cuenta en sus tiradas), pierde el beneficio y no puede sellar otro voto («⛓ … ROTO · maldición activa» en la ficha). Se levanta con un RITO DE EXPIACIÓN (accion "expiar", medio "oficiante": ofrenda de ${COSTE_BASE} + ${COSTE_NIVEL} × nivel po, 8 h y negociación CD +2) o con una MISIÓN o penitencia que tú des por cumplida (medio "mision", motivo ≥20 caracteres; no a voluntad). Al expiar recupera el beneficio y vuelve a deber la carga.
- Voto de Sangre: cada descanso largo (descanso) empieza con el 20 % de sus PV máximos menos.
- Es independiente del juramento del Caballero Juramentado (no lo toca).`;
