// El mímico: un cofre que no lo es. El motor lo sortea EN SECRETO al colocar un cofre con trampa o al generar el botín de un cofre.
// INTERRUPTOR `reglas_criaturas` >= 2 (solo partidas nuevas). Lo que llevaba dentro sale al matarlo (trampa {accion: abrir}).
import { aparecer, buscarCriatura } from "./bestiario.js";
import type { PeticionBotinTesoro } from "./botin.js";
import { tirar } from "./dados.js";
import { registrarEnemigo } from "./encuentros.js";
import { reglasMimico } from "./enemigos_base.js";
import type { Partida } from "./estado.js";
import { percepcionPasiva, type Trampa } from "./trampas.js";

export const DORMIDO = "dormido";
/** Uno de cada tantos cofres. */
const UNO_DE = 8;
/** Días sin que salga otro solo (el DM puede poner los que quiera por su nombre). */
const DIAS_DESCANSO = 10;
const CD_NOTARLO = 15;
export const PISTAS_MIMICO = "la madera está tibia, no tiene polvo encima o el suelo de alrededor está demasiado limpio";

export const esMimico = (t: Trampa): boolean => !!t.mimico;
export const mimicoVivo = (p: Partida, nombre: string | undefined): boolean => !!nombre && (p.jefes[nombre]?.pv ?? 0) > 0;
const dia = (p: Partida) => Math.floor((p.reloj?.segundos ?? 0) / 86400) + 1;

/** ¿Este cofre es un mímico? Siempre si el DM lo nombra así; si no, a suertes y sin repetir pronto. */
export function tocaMimico(p: Partida, nombre = ""): boolean {
  if (!reglasMimico(p)) return false;
  if (!/m[ií]mic/i.test(nombre)) {
    if (p.combate || (p.mimico_dia !== undefined && dia(p) < p.mimico_dia + DIAS_DESCANSO) || tirar(`1d${UNO_DE}`).total !== 1) return false;
  }
  p.mimico_dia = dia(p);
  return true;
}

/** Sale a escena. `notado`: ya sabían que algo pasaba (no hay sorpresa). */
export function despertarMimico(p: Partida, notado: boolean, quien?: string): { nombre: string; texto: string; publico: string } {
  const def = buscarCriatura("Mímico")!;
  let nombre = "Mímico";
  for (let i = 2; p.jefes[nombre]; i++) nombre = `Mímico ${i}`;
  registrarEnemigo(p, def.nombre);
  const ficha = aparecer(p, def, nombre);
  const victima = quien ?? "quien lo haya tocado";
  return {
    nombre,
    texto: `ES UN MÍMICO.\n${ficha}\n${notado
      ? "Lo habían notado: no hay sorpresa. Tira iniciativa."
      : `SORPRESA: antes de la iniciativa, un ataque suyo contra ${victima} (atacar {atacante: "${nombre}", …, ventaja: true}); si acierta, queda agarrado. Luego iniciativa.`}\nLo que guardaba sale al matarlo: trampa {accion: "abrir"}.`,
    publico: "🦷 El cofre no es un cofre: ¡es un mímico!",
  };
}

/** Un botín de cofre que resulta ser un mímico: no se reparte nada, se guarda dentro. null = es un cofre de verdad. */
export function cofreFalso(p: Partida, b: PeticionBotinTesoro): { texto: string; publico: string } | null {
  if (b.origen !== "hallazgo" || b.criatura || !(b.cofre || /cofre|arc[oó]n|ba[uú]l/i.test(b.region ?? "")) || !tocaMimico(p)) return null;
  const mejor = Object.values(p.personajes).filter((x) => x.pv > 0).map((x) => ({ x, v: percepcionPasiva(x) })).sort((a, c) => c.v - a.v)[0];
  const notado = !!mejor && mejor.v >= CD_NOTARLO;
  const r = despertarMimico(p, notado);
  const trampas = (p.trampas ??= {});
  let clave = "Cofre del mímico";
  for (let i = 2; trampas[clave]; i++) clave = `Cofre del mímico ${i}`;
  trampas[clave] = { nombre: clave, cd_detectar: CD_NOTARLO, cd_desarmar: CD_NOTARLO, efecto: { nombre: "Mímico", descripcion: "Era un mímico." }, estado: "disparada", mimico: r.nombre, contiene: { peligro: b.peligro ?? 2, cantidad: b.cantidad, categorias: b.categorias as string[] | undefined } };
  return { texto: `No repartas nada todavía. ${notado ? `${mejor.x.nombre} (Percepción pasiva ${mejor.v}) lo nota a tiempo: ${PISTAS_MIMICO}.\n` : ""}${r.texto} (nombre: "${clave}")`, publico: r.publico };
}
