// Cantor de Pira (Bardo): Inspiración bárdica y Canto. Oficio de juglar, no magia: sin tributo ni Ceniza. La voz es su límite: no canta quien está
// incapacitado, a 0 PV o sin voz, y no lo oye quien está ensordecido o con los oídos tapados. Detalle y números: docs/BARDO.md.
import type { Partida, Personaje } from "./estado.js";
import { localizar } from "./combate.js";
import { distanciaPlano } from "./espacio.js";
import { oye } from "./canto.js";
import { mod, valor } from "./reglas.js";
import { ALDESCANSAR, RECURSOS_CLASE } from "./recursos.js";
import { alcanceVoz, ASALTOS_HIMNO, caras, NOMBRE_CANTO, NOMBRE_INSPIRACION, sinVoz, usosCanto, usosInspiracion } from "./bardo_base.js";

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
ALDESCANSAR.push((p) => { delete p.inspiracion; delete p.himno; });

/** Hook de `usar_recurso` para los rasgos con objetivo del Cantor de Pira (lanza un Error, y por tanto no gasta el uso, si algo no vale). */
export function rasgoConObjetivoCantor(partida: Partida, p: Personaje, recurso: string, objetivo: string | undefined, opcion: string | undefined): string | undefined {
  if (recurso === NOMBRE_INSPIRACION) return inspirar(partida, p, objetivo);
  if (recurso === NOMBRE_CANTO) {
    if (/^himno/.test(norm(opcion ?? ""))) return himnoDePira(partida, p);
    throw new Error(`${NOMBRE_CANTO}: elige el canto con opcion (himno).`);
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
  try { c = localizar(partida, objetivo); } catch { c = undefined; }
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
