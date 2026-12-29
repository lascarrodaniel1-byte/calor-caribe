// Cambiarse de armadura. Lo que protege, pesa en Sigilo y da CA es `p.armadura` (lo puesto), no el inventario: si solo se tocaba el
// inventario («+ Jubón acolchado (prestado)»), el personaje seguía con las escamas puestas para los dados (partida real). Vale en los dos modos.
import { claseReal } from "./negador_base.js";
import { armaduraDe, deducirPiezas, textoArmadura } from "./armadura.js";
import { baseDePieza, caDeBase, caSinArmadura, puedeLlevar, puedeLlevarEscudo } from "./armadura_clase_base.js";
import type { Partida, Personaje } from "./estado.js";
import { mod, valor } from "./reglas.js";

const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const PRENDA = "(?:armaduras?|jubon|escamas|cota|coraza|peto|gambeson|brigantina|loriga|acolchad[oa]|placas|mallas|cuero|pieles)";
const VERBO = "(?:ya no (?:teng|tien|llev|us)\\w*|equip\\w*|me pongo|pon(?:er|erme|erse|go|gan|te)|vest\\w*|viste|cambi\\w*|quit\\w*|desnud\\w*|desvest\\w*|despoj\\w*|recuper\\w*|recog\\w*|dej(?:o|ar|arl[ao])|guard(?:o|ar|arl[ao])|devolv\\w*|devuelv\\w*)";
const CAMBIO = new RegExp(`\\b${VERBO}\\b[^.!?\\n]{0,60}\\b${PRENDA}\\b`);
/** ¿Habla de ponerse, quitarse o cambiarse la armadura? */
export const hablaDeVestirse = (texto: string): boolean => CAMBIO.test(norm(texto));

const DE_CUERPO = new Set(["gambeson", "cuero", "cuero_endurecido", "pieles", "escamas", "coraza", "brigantina", "cota_malla", "loriga", "placas_completas"]);
const esDeCuerpo = (k: string) => DE_CUERPO.has(k);
const piezasDe = (p: Personaje, objetos: string[]) => deducirPiezas(objetos.join(" | "), (p.reglas_armadura ?? 0) >= 1);
const bono = (objetos: string[]) => objetos.reduce((n, x) => n + Number(/\+(\d)/.exec(x)?.[1] ?? 0), 0);

/** La CA de la ficha que corresponde a unas piezas: la mejor armadura de cuerpo (gambesón y pieles, 11 + DES) o sin armadura, más el escudo que lleve y sus +N. */
export function caDeLoPuesto(p: Personaje, piezas: string[]): number {
  const base = { ...p, subespecie: undefined }; // el +1 DES del Tiburón ya lo suma caEfectiva
  const des = mod(valor(base, "des"));
  const cas = piezas.filter((k) => !p.reglas_armadura || puedeLlevar(claseReal(p), k).cuenta).map((k) => { const b = baseDePieza(k, true); return b ? caDeBase(b, des) : k === "gambeson" || k === "pieles" ? 11 + des : 0; });
  const escudos = !p.reglas_armadura || puedeLlevarEscudo(claseReal(p)) ? p.inventario.filter((x) => /escudo|rodela|adarga/i.test(x)) : [];
  const puestos = p.inventario.filter((x) => piezasDe(p, [x]).some((k) => esDeCuerpo(k) && piezas.includes(k)));
  return Math.max(caSinArmadura(base), ...cas) + (escudos.length ? 2 + bono(escudos.slice(0, 1)) : 0) + bono(puestos.slice(0, 1));
}

export interface CambioDeArmadura { armadura?: string[]; agregar_objetos?: string[]; quitar_objetos?: string[]; notas?: string }
/**
 * Tras un modificar_personaje: deja `p.armadura` y `p.ca` de acuerdo con el cambio. Llamar con el inventario YA cambiado.
 * `antes`: piezas puestas y CA que les correspondía. `dicho`: lo que ha escrito su jugador este turno. Devuelve qué cambió («» si nada).
 */
export function vestir(p: Personaje, e: CambioDeArmadura, antes: { piezas: string[]; ca: number }, dicho: string): string {
  let piezas = [...antes.piezas];
  if (e.armadura !== undefined) piezas = [...e.armadura];
  else {
    const nuevas = piezasDe(p, e.agregar_objetos ?? []), quedan = piezasDe(p, p.inventario.filter((x) => !e.agregar_objetos?.includes(x)));
    const fuera = piezasDe(p, e.quitar_objetos ?? []).filter((k) => !quedan.includes(k));
    piezas = piezas.filter((k) => !fuera.includes(k));
    // Lo recogido se lleva puesto si lo dice el jugador o la nota, o si acaba de soltar la que llevaba; un botín cualquiera va a la bolsa.
    const seViste = hablaDeVestirse(dicho) || hablaDeVestirse(e.notas ?? "") || fuera.some(esDeCuerpo);
    const cuerpo = nuevas.filter(esDeCuerpo);
    if (seViste && cuerpo.length) piezas = [...piezas.filter((k) => !esDeCuerpo(k)), ...cuerpo];
    if (seViste) piezas.push(...nuevas.filter((k) => !esDeCuerpo(k) && !piezas.includes(k)));
  }
  if (piezas.length === antes.piezas.length && piezas.every((k) => antes.piezas.includes(k))) return "";
  p.armadura = [...new Set(piezas)];
  const ca = p.ca;
  p.ca = caDeLoPuesto(p, piezas) + Math.max(0, ca - antes.ca); // lo que la ficha tuviera de más (anillos, bendiciones) se conserva
  return `lleva puesto: ${textoArmadura(piezas) || "ninguna armadura"}${p.ca !== ca ? ` · CA ${ca} → ${p.ca}` : ""}`;
}
export const loPuesto = (p: Personaje): { piezas: string[]; ca: number } => { const piezas = armaduraDe(p).piezas; return { piezas, ca: caDeLoPuesto(p, piezas) }; };

/** Lo que escribió cada jugador este turno («Nombre: texto»), para el personaje suyo. */
export const dichoPor = (p: Personaje, acciones: string[] | null): string =>
  (acciones ?? []).filter((a) => [p.jugador, p.nombre].some((n) => n && norm(a).startsWith(`${norm(n)}: `))).map((a) => a.slice(a.indexOf(": ") + 2)).join("\n");

/** Aviso para el DM (normal y ahorro) cuando un jugador dice que se cambia de armadura: sin esto, solo tocaba el inventario o ni eso. */
export function avisoVestirse(partida: Partida, acciones: string[] | null): string {
  return Object.values(partida.personajes ?? {}).filter((p) => hablaDeVestirse(dichoPor(p, acciones))).map((p) =>
    `👕 ${p.nombre} habla de cambiarse de armadura. Para los dados lleva puesto: ${textoArmadura(armaduraDe(p).piezas) || "nada"}. Si se cambia, hazlo ANTES de tirar nada: modificar_personaje {nombre, armadura: [piezas que se deja puestas; [] si ninguna], agregar_objetos/quitar_objetos}. Jubón acolchado = gambeson. La CA se ajusta sola.`).join("\n");
}
