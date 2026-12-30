import { moverConCobertura } from "./cobertura.js";
import { acelerado, volando } from "./hechizos_base.js";
import { nvl } from "./niveles.js";
import { bonoBotas } from "./artificiero_base.js";
// Velocidad de los combatientes: cuánto pueden moverse por asalto en el plano (a la mitad en el agua si no son del agua,
// el doble si corren, 0 si están agarrados, sometidos o paralizados…). Solo cuenta el movimiento voluntario que mueve el DM con plano.
import { faltaFuerzaArmadura, reglasArmaduraNuevas } from "./armadura_clase_base.js";
import type { Partida } from "./estado.js";
import { nivelAgotamiento, efectos } from "./condiciones.js";
import { condsDe, localizar, turnoDe, type Combatiente } from "./combate.js";
import { esAcuatico, estaEnAgua, estaSumergido } from "./agua.js";
import { RAZAS } from "./mundo.js";
import { claveDePunto } from "./espacio.js";
import { pasoHaema } from "./runas_haema_base.js";
import { bonoVelocidadTiburon, esSubespecie, NADA_PEZ_ESPADA } from "./subespecies.js";

const BASE = 9; // metros por asalto de un personaje o PNJ sin dato (los personajes, según su raza)

function numero(texto: string, patron: RegExp): number | undefined {
  const m = patron.exec(texto);
  return m ? Number(m[1].replace(",", ".")) : undefined;
}

/** La velocidad de caminar (o nadar, si está en el agua y es del agua) en metros, con sus modificadores, y por qué. */
export function velocidadDe(partida: Partida, c: Combatiente): { metros: number; motivos: string[] } {
  const conds = condsDe(c);
  const motivos: string[] = [];
  let v = BASE;
  let nada: number | undefined;
  let soloAgua = false;
  if (c.tipo === "pj") {
    const raza = RAZAS.find((r) => r.nombre === c.p.raza);
    v = raza?.velocidad ?? BASE; if (v !== BASE) motivos.push(`velocidad de su raza: ${v} m`);
    nada = raza?.velocidadNado; // natación base de la raza (Tritón: 12 m); sin dato, nada a su paso (si es del agua)
    if (esSubespecie(c.p, "pez_espada")) nada = NADA_PEZ_ESPADA; // Pez espada: 15 m a nado (el Tritón base, 12); no se suma al bono del Tiburón (otra subespecie)
    const bt = esSubespecie(c.p, "tiburon") ? bonoVelocidadTiburon(c.p.nivel) : 0;
    const ph = pasoHaema(c.p);
    if (reglasArmaduraNuevas(c.p) && c.p.clase === "Flagelante" && c.p.nivel >= nvl(2)) { v += 3; if (nada !== undefined) nada += 3; motivos.push("Movimiento sin armadura (Flagelante): +3 m"); } // lo prometía su tabla de progresión; solo en partidas con las reglas de armadura nuevas
    const fa = faltaFuerzaArmadura(c.p);
    if (fa) { v -= 3; if (nada !== undefined) nada -= 3; motivos.push(`${fa.base} pesa demasiado (pide FUE ${fa.minima}): −3 m`); }
    if (ph) { v += ph; if (nada !== undefined) nada += ph; motivos.push(`Paso del penitente: +${String(ph).replace(".", ",")} m`); }
    const bi = bonoBotas(c.p);
    if (bi) { v += bi; if (nada !== undefined) nada += bi; motivos.push(`Botas de impulso (infusión del Artificiero): +${bi} m`); }
    if (bt) { v += bt; if (nada !== undefined) nada += bt; motivos.push(`Tiburón: +${String(bt).replace(".", ",")} m por su nivel (tierra y a nado)`); }
  }
  if (c.tipo === "criatura") {
    const txt = c.j.definicion.velocidad;
    const buena = (n: number | undefined): number | undefined => (n !== undefined && Number.isFinite(n) && n > 0 ? n : undefined);
    const anda = buena(numero(txt ?? "", /^\s*(\d+(?:[.,]\d+)?)\s*m/i));
    const vuela = buena(numero(txt ?? "", /volar\s+(\d+(?:[.,]\d+)?)/i));
    nada = buena(numero(txt ?? "", /nadar\s+(\d+(?:[.,]\d+)?)/i));
    // «0 m en tierra, nadar 24 m» (Bakunawa): solo vive en el agua; fuera de ella no se mueve.
    soloAgua = anda === undefined && nada !== undefined && vuela === undefined && /^\s*0\s*m/i.test(txt ?? "");
    v = soloAgua ? 0 : anda ?? BASE;
    if (vuela !== undefined && vuela > v) { v = vuela; motivos.push(`vuela a ${vuela} m`); } // un volador se mueve a su velocidad de vuelo
    else if (vuela === undefined && anda === undefined && nada === undefined) v = BASE;
  }
  if (c.tipo === "pj" && c.p.forma) { v = c.p.forma.vel; nada = undefined; motivos.length = 0; motivos.push(`forma de ${c.p.forma.nombre.toLowerCase()}: ${v} m`); }
  else if (volando(partida, c.nombre) && v < 18) { v = 18; motivos.push("vuela a 18 m (Volar)"); }
  const enAgua = estaEnAgua(conds) || estaSumergido(conds);
  if (enAgua) {
    if (esAcuatico(c) || conds.some((x) => /nadador/i.test(x))) { if (nada !== undefined) { v = nada; motivos.push(`nada a ${nada} m`); } }
    else { v = v / 2; motivos.push("mitad por el agua"); }
  }
  if (soloAgua && v === 0) motivos.push("0 m en tierra: solo se mueve en el agua (agua {accion: entrar})");
  const ef = efectos(conds);
  if (ef.velocidad0) return { metros: 0, motivos: ["velocidad 0 (agarrado, sometido, paralizado…)"] };
  const ag = nivelAgotamiento(conds);
  if (ag >= 5) return { metros: 0, motivos: ["agotamiento 5: no puede moverse"] };
  if (ag >= 2) { v = v / 2; motivos.push("mitad por el agotamiento"); }
  if (ef.velocidadMitad) { v = v / 2; motivos.push("mitad por estar ralentizado"); }
  const t = partida.combate ? turnoDe(partida, c.nombre) : {};
  if (acelerado(partida, c.nombre)) { v *= 2; motivos.push("Acelerar: el doble"); }
  if (partida.combate && t.corrioRonda === partida.combate.ronda) { v *= 2; motivos.push("corre: el doble"); }
  return { metros: v, motivos };
}

/**
 * Revisa el movimiento hecho con plano {mover} en combate: quien se pasa de su velocidad en este asalto se queda donde le alcanza
 * (se le recorta el movimiento sobre la marcha) y se avisa; apunta lo que cada uno ha recorrido. Devuelve los avisos.
 */
export function limitarMovimiento(partida: Partida, nombres: string[], antes: Record<string, { x: number; y: number }>): string[] {
  const pts = partida.plano?.puntos;
  if (!partida.combate || !pts) return [];
  const avisos: string[] = [];
  const vistos = new Set<string>();
  for (const n of nombres) {
    const k = claveDePunto(partida, n); // el mismo reconocimiento que el plano: nombre corto o de jugador
    if (!k || vistos.has(k)) continue;
    vistos.add(k);
    const a = antes[k], d = pts[k];
    if (!a || !d) continue;
    const metros = Math.hypot(d.x - a.x, d.y - a.y);
    if (metros < 0.05) continue;
    let c: Combatiente; try { c = localizar(partida, k); } catch { continue; } // una cosa del plano, no un combatiente
    const { metros: vel, motivos } = velocidadDe(partida, c);
    const t = turnoDe(partida, c.nombre);
    const quedan = Math.max(0, vel + (t.salto ?? 0) - (t.movido ?? 0));
    if (t.salto && metros > vel) delete t.salto;
    let hecho = metros;
    if (metros > quedan + 0.05) {
      hecho = quedan;
      const f = quedan / metros;
      d.x = Math.round((a.x + (d.x - a.x) * f) * 10) / 10;
      d.y = Math.round((a.y + (d.y - a.y) * f) * 10) / 10;
      avisos.push(`⏱ ${c.nombre} se queda corto: se mueve a ${vel} m por asalto${motivos.length ? ` (${motivos.join(", ")})` : ""}${t.movido ? ` y ya había recorrido ${Math.round(t.movido * 10) / 10} m` : ""}, así que solo avanza ${Math.round(hecho * 10) / 10} de los ${Math.round(metros * 10) / 10} m pedidos y se detiene en el camino.${t.corrioRonda === partida.combate.ronda ? "" : " (Si corre, accion_combate correr, mueve el doble.)"}`);
    }
    t.movido = (t.movido ?? 0) + hecho;
    const sale = moverConCobertura(partida, c.nombre, hecho);
    if (sale) avisos.push(sale);
    if (c.tipo === "pj" && esSubespecie(c.p, "pez_espada")) t.tramo = { x0: a.x, y0: a.y, x1: d.x, y1: d.y }; // para la Embestida: el último movimiento en línea recta
  }
  return avisos;
}
