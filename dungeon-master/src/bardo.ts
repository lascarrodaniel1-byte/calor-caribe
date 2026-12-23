// Cantor de Pira (Bardo): Inspiración bárdica y Canto. Oficio de juglar, no magia: sin tributo ni Ceniza. La voz es su límite: no canta quien está
// incapacitado, a 0 PV o sin voz, y no lo oye quien está ensordecido o con los oídos tapados. Detalle y números: docs/BARDO.md.
import type { Partida, Personaje } from "./estado.js";
import { condsDe, localizar, NombreAmbiguo } from "./combate.js";
import { bajoElCanto, cdCanto, intentarRecuperar } from "./canto.js";
import { estadoPorDano, ESTADO_DISONANCIA } from "./estados.js";
import { olvidarEstado } from "./estados_base.js";
import { mismaCondicion, reconocer } from "./condiciones.js";
import { distanciaPlano } from "./espacio.js";
import { oye } from "./canto.js";
import { competencia, mod, valor } from "./reglas.js";
import { ALDESCANSAR, ALDESCANSAR_GRUPO, RECURSOS_CLASE } from "./recursos.js";
import { tirar } from "./dados.js";
import { marcaDeArco } from "./razas_buffs.js";
import { resolverPrueba } from "./pruebas.js";
import { ALCANCE_DISONANCIA, alcanceVoz, CD_ACTITUD, MARGEN_HAZANA, PELDANOS, peldanoDe, dadoCancion, esCantor, MAX_CANCIONES, ASALTOS_HIMNO, caras, nivelCantos, NOMBRE_CANTO, NOMBRE_CONTRACANTO, NOMBRE_DISONANCIA, objetivosContracanto, objetivosDisonancia, NOMBRE_INSPIRACION, sinVoz, usosCanto, usosInspiracion } from "./bardo_base.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

RECURSOS_CLASE["Cantor de Pira"] = [
  {
    nombre: NOMBRE_INSPIRACION, desde: 1, adicional: true, recarga: "largo", max: (p) => usosInspiracion(p.nivel, mod(valor(p, "car"))),
    efecto: (p) => `${p.nombre} se prepara para inspirar. Di a quién: usar_recurso {recurso: «${NOMBRE_INSPIRACION}», objetivo}.`,
  },
  {
    nombre: NOMBRE_CANTO, desde: 1, adicional: true, recarga: "corto", max: (p) => usosCanto(p.nivel),
    efecto: (p) => `${p.nombre} entona un canto. Di cuál: usar_recurso {recurso: «${NOMBRE_CANTO}», opcion}.`,
  },
];

// El dado y el Himno duran hasta el siguiente descanso (corto o largo): una hora de calma los disipa.
ALDESCANSAR.push((p, tipo) => { delete p.inspiracion; delete p.himno; if (tipo === "largo") delete p.cancion; });

/** Hook de `usar_recurso` para los rasgos con objetivo del Cantor de Pira (lanza un Error, y por tanto no gasta el uso, si algo no vale). */
export function rasgoConObjetivoCantor(partida: Partida, p: Personaje, recurso: string, objetivo: string | undefined, opcion: string | undefined, objetivos?: string[]): string | undefined {
  if (recurso === NOMBRE_INSPIRACION) return inspirar(partida, p, objetivo);
  if (recurso === NOMBRE_CANTO) {
    const o = norm(opcion ?? "");
    const lista = objetivos?.length ? objetivos : objetivo ? [objetivo] : [];
    if (/^himno/.test(o)) return himnoDePira(partida, p);
    if (o === NOMBRE_CONTRACANTO) return contracanto(partida, p, lista);
    if (o === NOMBRE_DISONANCIA) return disonancia(partida, p, lista);
    if (o === "actitud" || o === "arenga") return moverActitud(partida, p, o, objetivo ?? lista[0]);
    throw new Error(`${NOMBRE_CANTO}: elige el canto con opcion (himno, contracanto, disonancia, actitud o arenga).`);
  }
  return undefined;
}

/** Quien canta o inspira tiene que poder hablar. */
function exigirVoz(p: Personaje, que: string): void {
  if (sinVoz(p)) throw new Error(`${p.nombre} está sin voz: no puede ${que}.`);
}

/** Inspiración bárdica: da a UN aliado que oye un dado para una tirada que falle por poco. A un PNJ el DM suma el dado a su siguiente tirada. */
export function inspirar(partida: Partida, p: Personaje, objetivo: string | undefined): string {
  if (!objetivo) throw new Error(`${NOMBRE_INSPIRACION}: di a qué aliado inspira (objetivo).`);
  exigirVoz(p, "inspirar");
  const dado = `d${caras(p.nivel)}`;
  const alcance = alcanceVoz(p.nivel);
  const lejos = (nombre: string): string | null => {
    const d = distanciaPlano(partida, p.nombre, nombre);
    return d && d.metros > alcance ? `${nombre} está a ${Math.round(d.metros)} m: no oye a ${p.nombre} (alcance ${alcance} m).` : null;
  };
  let c: ReturnType<typeof localizar> | undefined;
  try { c = localizar(partida, objetivo); } catch (e) { if (e instanceof NombreAmbiguo) throw e; c = undefined; }
  if (c?.tipo === "criatura") throw new Error(`${c.nombre} es una criatura, no un aliado al que inspirar.`);
  if (c?.tipo === "pj") {
    const a = c.p;
    if (norm(a.nombre) === norm(p.nombre)) throw new Error(`${p.nombre} no puede inspirarse a sí mismo: la Inspiración es para un aliado.`);
    if (a.condiciones.includes("muerto") || a.pv <= 0) throw new Error(`${a.nombre} está a 0 PV o muerto: no puede aprovechar la Inspiración.`);
    if (!oye(a)) throw new Error(`${a.nombre} no oye (ensordecido o con los oídos tapados): la Inspiración no le llega.`);
    const lej = lejos(a.nombre); if (lej) throw new Error(lej);
    if (a.inspiracion) throw new Error(`${a.nombre} ya lleva una Inspiración de ${a.inspiracion.por} (${a.inspiracion.dado}): no se acumulan ni se reasignan hasta que se gaste o pase un descanso.`);
    a.inspiracion = { dado, por: p.nombre };
    return `🎶 ${p.nombre} inspira a ${a.nombre}: dado de Inspiración ${dado}. Se añade a UNA tirada de ataque, salvación o prueba suya que falle por un margen no mayor que ${caras(p.nivel)} (no a salvaciones de muerte, daño ni CA); se gasta aunque no baste y caduca con el próximo descanso. Es una acción adicional.`;
  }
  const pnj = c?.tipo === "pnj" ? c.nombre : Object.keys(partida.pnjs ?? {}).find((k) => norm(k) === norm(objetivo));
  if (!pnj) throw new Error(`«${objetivo}» no es un aliado conocido: un personaje, un PNJ del combate (iniciativa {pnj}) o un PNJ registrado.`);
  const lej = lejos(pnj); if (lej) throw new Error(lej);
  return `🎶 ${p.nombre} inspira a ${pnj} (PNJ): suma 1${dado} (tíralo con tirar_dados) a su siguiente tirada de ataque, salvación o prueba si falla por un margen no mayor que ${caras(p.nivel)}; un solo dado por PNJ. Es una acción adicional.`;
}

/** Himno de pira: los aliados que oyen tienen una presión de miedo menos y ventaja contra el miedo hasta el fin del combate (máx. ASALTOS_HIMNO asaltos). */
export function himnoDePira(partida: Partida, p: Personaje): string {
  const c = partida.combate;
  if (!c) throw new Error("El Himno de pira es de combate: cántalo cuando empiece la pelea (iniciativa); fuera de combate no se prepara.");
  exigirVoz(p, "cantar");
  const alcance = alcanceVoz(p.nivel), hasta = c.ronda + ASALTOS_HIMNO - 1;
  const cubiertos: string[] = [], sin: string[] = [];
  for (const a of Object.values(partida.personajes)) {
    if (a.condiciones.includes("muerto") || a.pv <= 0) continue;
    const d = a === p ? null : distanciaPlano(partida, p.nombre, a.nombre);
    if (!oye(a) || (d && d.metros > alcance)) { sin.push(a.nombre); continue; }
    const otro = a.himno && a.himno.por !== p.nombre ? Object.values(partida.personajes).find((x) => x.nombre === a.himno!.por) : undefined;
    if (otro && otro.nivel >= p.nivel) { sin.push(`${a.nombre} (ya lo cubre el Himno de ${otro.nombre}, de mayor nivel o igual)`); continue; }
    a.himno = { por: p.nombre, hasta };
    cubiertos.push(a.nombre);
  }
  return `🔥 ${p.nombre} entona el Himno de pira (acción adicional): ${cubiertos.join(", ") || "nadie"} ${cubiertos.length === 1 ? "tiene" : "tienen"} una presión de miedo menos y ventaja contra el miedo hasta el asalto ${hasta} o el fin del combate.${sin.length ? ` No les llega: ${sin.join(", ")}.` : ""} Sin tributo ni Ceniza.`;
}

const lista = (xs: string[]) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))];
const SUFRE = /^(asustad|hechizad)/i;
const nivelMinimo = (p: Personaje, canto: string): void => {
  if (p.nivel < nivelCantos()) throw new Error(`${canto} llega al nivel ${nivelCantos()}: ${p.nombre} aún no lo conoce.`);
};

/** Contracanto: quita asustado y hechizado a aliados que oyen; a quien está bajo el canto de la Falsa hidra le da su salvación con ventaja para romperlo. Si nadie lo sufre, no se gasta. */
export function contracanto(partida: Partida, p: Personaje, nombres: string[]): string {
  nivelMinimo(p, "El Contracanto");
  exigirVoz(p, "cantar");
  const ns = lista(nombres), max = objetivosContracanto(p.nivel);
  if (!ns.length) throw new Error(`Contracanto: di a qué aliados (objetivos: [nombres]), hasta ${max}.`);
  if (ns.length > max) throw new Error(`Contracanto: a su nivel (${p.nivel}) ${p.nombre} alcanza hasta ${max} aliado${max > 1 ? "s" : ""}, no ${ns.length}.`);
  const alcance = alcanceVoz(p.nivel);
  const aliados: Personaje[] = [];
  for (const n of ns) {
    const c = localizar(partida, n);
    if (c.tipo !== "pj") throw new Error(`${c.nombre} no es un personaje: el Contracanto solo sirve a los del grupo (a un PNJ, narra que se serena).`);
    const a = c.p;
    if (a.condiciones.includes("muerto") || a.pv <= 0) throw new Error(`${a.nombre} está a 0 PV o muerto: el Contracanto no lo levanta.`);
    if (!oye(a)) throw new Error(`${a.nombre} no oye (ensordecido o con los oídos tapados): el Contracanto no le llega.`);
    const d = a === p ? null : distanciaPlano(partida, p.nombre, a.nombre);
    if (d && d.metros > alcance) throw new Error(`${a.nombre} está a ${Math.round(d.metros)} m: no oye a ${p.nombre} (alcance ${alcance} m).`);
    if (!a.condiciones.some((x) => SUFRE.test(reconocer(x)?.id ?? x)) && !bajoElCanto(a)) throw new Error(`${a.nombre} no está asustado, hechizado ni bajo el canto: no hay nada que limpiar (no se gasta).`);
    aliados.push(a);
  }
  const out = [`🎶 ${p.nombre} entona el Contracanto (acción adicional, sin tributo ni Ceniza):`];
  for (const a of aliados) {
    for (const id of ["asustado", "hechizado"]) {
      const quita = a.condiciones.filter((x) => (reconocer(x)?.id ?? x) === id || mismaCondicion(x, id));
      if (!quita.length) continue;
      a.condiciones = a.condiciones.filter((x) => !quita.includes(x));
      olvidarEstado(partida, a.nombre, id);
      out.push(`· ${a.nombre}: ya no está ${id}.`);
    }
    if (bajoElCanto(a)) out.push(...intentarRecuperar(partida, a, cdCanto(partida), "rompe el canto con el Contracanto").map((x) => `· ${x}`));
  }
  return out.join("\n");
}

/** Disonancia: un estallido de voz agria contra uno o dos enemigos a 9 m: SAB contra 8 + competencia + CAR o asustado hasta el final de su siguiente turno. Valida a todos antes de tirar. */
export function disonancia(partida: Partida, p: Personaje, nombres: string[]): string {
  nivelMinimo(p, "La Disonancia");
  exigirVoz(p, "cantar");
  const ns = lista(nombres), max = objetivosDisonancia(p.nivel);
  if (!ns.length) throw new Error(`Disonancia: di a qué enemigos (objetivos: [nombres]), hasta ${max} a ${ALCANCE_DISONANCIA} m.`);
  if (ns.length > max) throw new Error(`Disonancia: a su nivel (${p.nivel}) ${p.nombre} alcanza hasta ${max} enemigo${max > 1 ? "s" : ""}, no ${ns.length}.`);
  const yo = localizar(partida, p.nombre);
  const blancos: ReturnType<typeof localizar>[] = [];
  for (const n of ns) {
    const c = localizar(partida, n);
    if (c.tipo === "pj") throw new Error(`${c.nombre} es del grupo: la Disonancia es contra enemigos.`);
    if (condsDe(c).some((x) => (reconocer(x)?.id ?? x) === "ensordecido")) throw new Error(`${c.nombre} está ensordecido: no oye la Disonancia.`);
    const d = distanciaPlano(partida, p.nombre, c.nombre);
    if (d && d.metros > ALCANCE_DISONANCIA + 0.05) throw new Error(`${c.nombre} está a ${Math.round(d.metros * 10) / 10} m de ${p.nombre}: la Disonancia llega a ${ALCANCE_DISONANCIA} m.`);
    blancos.push(c);
  }
  const cd = 8 + competencia(p) + mod(valor(p, "car"));
  const out = [`🎻 Disonancia de ${p.nombre} (acción adicional; SAB, CD ${cd}; sin daño, tributo ni Ceniza):`];
  for (const c of blancos) {
    // «psíquico» es solo la etiqueta que exige estadoPorDano: con `efecto` no hay daño (final 0), no se mira la resistencia ni la inmunidad al daño y la salvación va sin ventaja por tipo; solo frena la inmunidad a la CONDICIÓN «asustado» (t-bardo §13).
    const e = estadoPorDano({ partida, objetivo: c, atacante: yo, tipo: "psíquico", final: 0, cd, efecto: `la Disonancia de ${p.nombre}`, etiqueta: "disonancia", def: ESTADO_DISONANCIA });
    out.push(...(e.lineas.length ? e.lineas : [`${c.nombre} no sufre efecto.`]));
  }
  return out.join("\n");
}

/**
 * Actitud (Persuasión) y arenga (Interpretación, ante un gentío: CD +2) sobre un PNJ registrado: tira la prueba del Cantor con su Pericia y, si sale, el PNJ sube UN peldaño
 * (hostil · receloso · neutral · amistoso · devoto); si falla por 5 o más, baja uno. Una vez por PNJ y día (el reloj de la partida). Fuera de combate; la arenga también a un PNJ
 * aliado del combate, que recibe un solo dado de Inspiración compartido (apoyo breve, sin daño). Una arenga que sale por 5 o más ofrece una hazaña (una por arco). Cuesta un Canto.
 */
export function moverActitud(partida: Partida, p: Personaje, opcion: "actitud" | "arenga", objetivo: string | undefined): string {
  exigirVoz(p, "cantar");
  if (!objetivo) throw new Error(`${opcion}: di a qué PNJ (objetivo, registrado con pnj; para un gentío, el PNJ que lo representa).`);
  const clave = Object.keys(partida.pnjs ?? {}).find((k) => norm(k) === norm(objetivo));
  const n = clave ? partida.pnjs![clave] : undefined;
  if (!n) throw new Error(`«${objetivo}» no es un PNJ registrado: créalo con pnj (voz, quiere) para que su actitud quede anotada.`);
  if (/muert|abatid|cad[aá]ver/i.test(n.estado ?? "")) throw new Error(`${n.nombre} está muerto: no oye a nadie.`);
  const aliado = Object.values(partida.combate?.pnj ?? {}).find((x) => norm(x.nombre) === norm(n.nombre));
  if (partida.combate && !(opcion === "arenga" && aliado?.aliado)) throw new Error(opcion === "arenga" ? `En combate la arenga solo vale para un PNJ aliado (iniciativa {pnj, aliado: true}); contra el miedo, usa el Himno.` : "La actitud se mueve fuera del combate: en la pelea usa el Himno, la Inspiración o la Disonancia.");
  const dia = Math.floor((partida.reloj?.segundos ?? 0) / 86400);
  if (n.cantada?.dia === dia) throw new Error(`${n.nombre} ya oyó hoy a ${n.cantada.por}: no se le mueve la actitud dos veces en un día.`);
  const antes = peldanoDe(n.actitud);
  if (antes >= PELDANOS.length - 1) throw new Error(`${n.nombre} ya es devoto: no hay un peldaño más.`);
  const cd = CD_ACTITUD[antes] + (opcion === "arenga" ? 2 : 0);
  const r = resolverPrueba(partida, { quien: p.nombre, habilidad: opcion === "arenga" ? "interpretacion" : "persuasion", cd, motivo: `${opcion === "arenga" ? "arenga a" : "gana a"} ${n.nombre} (hoy ${PELDANOS[antes]})` });
  const margen = r.margen ?? 0;
  const despues = r.exito ? antes + 1 : margen <= -MARGEN_HAZANA ? Math.max(0, antes - 1) : antes;
  n.cantada = { por: p.nombre, dia };
  if (despues !== antes) n.actitud = PELDANOS[despues];
  const out = [`🎶 ${p.nombre} canta ante ${n.nombre} (${opcion}; acción, sin tributo ni Ceniza):`, r.texto, despues === antes ? `${n.nombre} sigue ${PELDANOS[antes]}.` : `${n.nombre} pasa de ${PELDANOS[antes]} a ${PELDANOS[despues]} (pnj {nombre: «${n.nombre}», actitud} ya anotada).`];
  if (r.exito && aliado?.aliado) out.push(`Apoyo breve: ${n.nombre} suma 1d${caras(p.nivel)} (tira tirar_dados, un solo dado para todo el grupo que representa) a su primera tirada de ataque o salvación de su siguiente turno; no hace daño por sí solo.`);
  const arco = marcaDeArco(partida.trama?.cerrados);
  if (opcion === "arenga" && r.exito && margen >= MARGEN_HAZANA && p.hazana_arco !== arco) {
    p.hazana_arco = arco;
    out.push(`Hazaña por el canto: puedes anotarla con hazana {quienes: [«${p.nombre}»], magnitud 1 o 2, tono gloria}; es la única de este arco (el canto, no la espada).`);
  }
  return out.join("\n");
}

// Canción de descanso: junto al fuego, el Cantor devuelve el aliento a quien lo oye. Recobrar el aliento, no sanar: un dado de recuperación + el CAR del Cantor (mín. +0), nunca más de la mitad de los PV, y no cierra heridas.
ALDESCANSAR_GRUPO.push((_partida, descansan, tipo) => {
  if (tipo !== "corto") return [];
  const cantores = descansan.filter((c) => esCantor(c) && c.pv > 0 && !c.condiciones.includes("muerto") && !sinVoz(c) && dadoCancion(c.nivel) !== null);
  if (!cantores.length) return [];
  const c = cantores.reduce((a, b) => (b.nivel > a.nivel ? b : a)); // dos Cantores no acumulan: vale el de mayor nivel
  const caras = dadoCancion(c.nivel)!, bono = Math.max(0, mod(valor(c, "car"))), out: string[] = []; // el dado de recuperación suma el CAR del Cantor (mínimo +0)
  for (const a of descansan) {
    if (a === c || a.pv <= 0 || a.condiciones.includes("muerto") || !oye(a)) continue;
    if ((a.cancion ?? 0) >= MAX_CANCIONES) { out.push(`🎵 ${a.nombre}: ya disfrutó de la Canción de descanso ${MAX_CANCIONES} veces desde el último descanso largo.`); continue; }
    const tope = Math.floor(a.pv_max / 2);
    if (a.pv >= tope) { out.push(`🎵 ${a.nombre}: la Canción de descanso de ${c.nombre} no le hace falta (ya tiene la mitad de sus PV o más; no se cuenta).`); continue; }
    const t = tirar(`1d${caras}`);
    const bruto = t.total + bono;
    const cura = Math.min(bruto, tope - a.pv);
    a.pv += cura; a.cancion = (a.cancion ?? 0) + 1;
    out.push(`🎵 ${a.nombre} recobra el aliento con la Canción de descanso de ${c.nombre}: +${cura} PV (1d${caras} = ${t.total}${bono ? ` + CAR ${bono}` : ""}${cura < bruto ? `, tope: la mitad de sus PV` : ""}) → ${a.pv}/${a.pv_max}. No cierra heridas ni es magia.`);
  }
  return out;
});
