// Veneno en las armas: untar gasta un vial de Hiel de Víbora Gris y envenena los 3 siguientes golpes que hieran con esa arma. El «Veneno» sin más nombre
// que traen las fichas (partida real: «Veneno (x2)») es esa misma Hiel. El efecto sobre la víctima es el de los dardos (degollador.ts).
import { reconocerArma } from "./armadura.js";
import type { Partida, Personaje } from "./estado.js";

export const HIEL = "Hiel de Víbora Gris", GOLPES_POR_VIAL = 3;
export interface ArmaUntada { arma: string; golpes: number }

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s*\[o\d+\]/g, "").trim();
const CORRIENTE = /^(?:\d+\s+)?(?:(?:viale?s?|frascos?|dosis|ampollas?)\s+(?:de\s+|con\s+)?)?venenos?(?:\s+(?:comun|corriente|barato|basico))?(?:\s*(?:\(\s*x?\s*\d+\s*\)|x\s*\d+))?$/;
export const esVenenoCorriente = (x: string) => CORRIENTE.test(norm(x));

/** Dónde lleva el vial, o -1. «Veneno» a secas vale por la Hiel; el nombre exacto va primero. */
export function puestoDelVial(p: Personaje, vial: string): number {
  const i = p.inventario.findIndex((x) => norm(x).includes(norm(vial)));
  return i >= 0 || vial !== HIEL ? i : p.inventario.findIndex(esVenenoCorriente);
}

const palabras = (t: string) => t.split(/[^a-zñ]+/).filter((w) => w.length > 2 && !/^(?:del|con|las|los|una|para)$/.test(w));
const SIN_FILO = /maza|martillo|garrote|bast[oó]n|cayado|\bvara\b|porra|mangual|honda|escudo|cesto|nudiller|cerbatana|dardos?\b|flechas?\b|virotes?\b/i;
/** El arma que nombra el texto: primero las que empuña, luego las demás. Sin texto, la de la mano principal. */
export function armaNombrada(p: Personaje, texto?: string): string | undefined {
  const enMano = [p.manos?.principal, p.manos?.secundaria].filter((x): x is string => !!x);
  const todas = [...enMano, ...p.inventario.filter((x) => reconocerArma(x) && !enMano.includes(x))];
  if (!texto?.trim()) return enMano[0] ?? todas[0];
  const t = norm(texto), exacta = enMano.find((x) => norm(x) === t);
  if (exacta) return exacta;
  // La que más palabras comparte («daga de buena factura» no es «Daga» a secas); a igualdad, la empuñada.
  const pal = new Set(palabras(t)), puntos = (x: string) => palabras(norm(x)).filter((w) => pal.has(w)).length;
  return todas.reduce<string | undefined>((m, x) => (puntos(x) > (m ? puntos(m) : 0) ? x : m), undefined);
}

/** Comprueba que puede untar esa arma y la deja envenenada. No descuenta el vial (lo hace quien llama, si esto no falla). */
export function untar(partida: Partida, p: Personaje, texto?: string): string {
  const arma = armaNombrada(p, texto);
  if (!arma) throw new Error(`${p.nombre} no lleva «${texto ?? "ningún arma"}»: di qué arma suya unta (arma).`);
  if (SIN_FILO.test(arma)) throw new Error(`${arma} no tiene filo ni punta que untar: el veneno solo entra por una herida.${/cerbatana|dardo/i.test(arma) ? " Para los dardos usa dardos {accion: impregnar}." : ""}`);
  const ya = p.untadas?.find((x) => x.arma === arma);
  if (ya && ya.golpes >= GOLPES_POR_VIAL) throw new Error(`${arma} ya está untada con ${HIEL} (${ya.golpes} golpes): no gastes otro vial.`);
  if (partida.combate) {
    const t = ((partida.combate.turnos ??= {})[p.nombre] ??= {});
    if (t.adicional) throw new Error(`${p.nombre} ya usó su acción adicional este asalto (${t.adicional}): no puede untar el arma hasta su próximo turno.`);
    t.adicional = "untar un arma";
  }
  p.untadas = [...(p.untadas ?? []).filter((x) => x.arma !== arma), { arma, golpes: GOLPES_POR_VIAL }];
  return `${p.nombre} unta ${arma} con ${HIEL}: envenena los ${GOLPES_POR_VIAL} próximos golpes que hieran con ella (CON CD 13)${partida.combate ? "; gasta su acción adicional" : ""}.`;
}

/** El arma con la que acaba de herir, si está untada: gasta un golpe y dice cuántos quedan. */
export function golpeUntado(p: Personaje, texto?: string): { arma: string; quedan: number } | null {
  const arma = p.untadas?.length && !p.forma ? armaNombrada(p, texto) : undefined;
  const u = arma ? p.untadas!.find((x) => x.arma === arma) : undefined;
  if (!u) return null;
  u.golpes--;
  if (u.golpes <= 0) { p.untadas = p.untadas!.filter((x) => x !== u); if (!p.untadas.length) delete p.untadas; }
  return { arma: u.arma, quedan: Math.max(0, u.golpes) };
}

export const textoUntadas = (p: Personaje): string => (p.untadas?.length ? `  🧪 Con veneno: ${p.untadas.map((x) => `${x.arma} (${x.golpes} golpe${x.golpes === 1 ? "" : "s"})`).join(", ")}` : "");

// Lo que escribe el jugador: «enveneno la daga de buena factura y la de misericordia». El arma tiene que ser lo que unta, no con lo que hiere a alguien.
const UNTA = /\b(?:unt|envenen|impregn|embadurn)(?:o|ar|e|amos|are|ando)(?:le|les)?\b(?!\s+(?:al?|con)\s)([^.,;\n]*)/g;
const COMUNES = new Set(["corta", "corto", "larga", "largo", "buena", "para", "sobre", "hierro", "mango"]);
export function untadasDichas(p: Personaje, dicho: string): string[] {
  const armas = [...new Set([p.manos?.principal, p.manos?.secundaria, ...p.inventario].filter((x): x is string => !!x && !!reconocerArma(x) && !SIN_FILO.test(x)))];
  const out = new Set<string>();
  for (const m of dicho.matchAll(UNTA)) {
    const antes = dicho.slice(Math.max(0, m.index! - 12), m.index!);
    const que = (m[1] ?? "").split(/\s+(?:y|e)\s+(?!(?:la|el|las|los|mi|mis|otra|tambien)\b)|\s+(?:para|mientras|antes|despues)\b/)[0]!;
    if (/\b(no|sin)\s+$/.test(antes) || /\bdardos?\b/.test(que)) continue;
    const pal = new Set(que.split(/[^a-zñ]+/));
    const propias = armas.filter((x) => norm(x).split(/[^a-zñ]+/).some((w, i) => i > 0 && w.length > 3 && !COMUNES.has(w) && pal.has(w)));
    if (propias.length) { propias.forEach((x) => out.add(x)); continue; }
    const mano = [p.manos?.principal, p.manos?.secundaria].filter((x): x is string => !!x && armas.includes(x));
    const raiz = (x: string) => norm(x).split(/[^a-zñ]+/)[0]!;
    if (/\b(dos|ambas|mis|las)\b/.test(que) && /\b(dagas|armas|hojas|espadas|filos)\b/.test(que)) { mano.forEach((x) => out.add(x)); continue; }
    const una = [...mano, ...armas].find((x) => pal.has(raiz(x))) ?? (/\b(arma|hoja|filo|punta)\b/.test(que) ? mano[0] ?? armas[0] : undefined);
    if (una) out.add(una);
  }
  return [...out];
}
