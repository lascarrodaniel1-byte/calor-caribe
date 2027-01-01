// Explosivos arrojadizos (cualquiera que los lleve en el inventario). El DM los resolvía con dados sueltos: tiraba puntería, daño y salvaciones a la
// vez, aunque el tiro cayera fuera, y el daño no llegaba a nadie. Ahora van por `atacar`: puntería contra el punto elegido; si acierta, quien esté a
// 3 m salva DES o recibe el daño, que se resta solo; si falla, cae desviado y no se tira nada más. En los dos casos se gasta uno.
import { estaSumergido } from "./agua.js";
import { danarA } from "./artificiero.js";
import { esArtificiero, R_GRANADA } from "./artificiero_base.js";
import { bonoCobertura, coberturaFrente } from "./cobertura.js";
import { gastarAtaque, localizar, turnoDe, type Combatiente } from "./combate.js";
import { efectos } from "./condiciones.js";
import { describir, tirar } from "./dados.js";
import { distanciaPlano } from "./espacio.js";
import { salvar } from "./estados.js";
import type { Partida, Personaje } from "./estado.js";
import { competencia, mod, valor } from "./reglas.js";
import { gastarEn } from "./sustento.js";
import { exigirAlCorazon } from "./tarasca.js";
import { presionDeDano } from "./tragado.js";
import { avisarFases } from "./trato.js";

export const EXPLOSIVO = { dificultad: 10, cd: 12, dados: "2d6", radio: 3, alcance: 36 };
/** Lo que cuenta como explosivo que se lanza, por su nombre. */
const ES_EXPLOSIVO = /explosiv|\bbombas?\b|\bpetardos?\b|\bgranadas?\b|(?:cartucho|frasco|cilindro)s? (?:de|con) polvora/;
const LANZAR = /\b(?:lanz|arroj|tir(?:o|ar|arl[eoa]s?)\b|us(?:o|ar)\b|prend|encend|enciend|detona|explot|revent|revient|vol(?:ar|arl[oa])\b)/;
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const signo = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

export const esExplosivo = (nombre: string | undefined): boolean => ES_EXPLOSIVO.test(norm(nombre ?? ""));
/** Puesto en el inventario del explosivo que lanza: el que se nombra o, si no, el primero. */
function puesto(p: Personaje, arma?: string): number {
  const a = norm(arma ?? "").replace(/\s*\(?x?\d+\)?\s*$/, ""), i = p.inventario.findIndex((x) => esExplosivo(x) && !!a && norm(x).startsWith(a));
  return i >= 0 ? i : p.inventario.findIndex(esExplosivo);
}
export const explosivoDe = (p: Personaje): string | undefined => p.inventario[puesto(p)];
/** ¿Dice que lo lanza? (`dicho` sin tildes ni mayúsculas) */
export const lanzaExplosivo = (dicho: string): boolean => dicho.split(/[.;\n]/).some((f) => ES_EXPLOSIVO.test(f) && LANZAR.test(f));

/** Para el DM, solo si alguien de la mesa lleva explosivos. */
export function avisoExplosivos(partida: Partida): string {
  const l = Object.values(partida.personajes ?? {}).filter((p) => p.pv > 0 && explosivoDe(p));
  if (!l.length) return "";
  return `# EXPLOSIVOS\n${l.map((p) => `- ${p.nombre}: «${explosivoDe(p)}»`).join("\n")}\nSe lanzan con UNA acción atacar {atacante, objetivo: el punto o la persona, arma: «${explosivoDe(l[0]!)!.replace(/\s*\(.*$/, "")}», alcanza: [TODOS los que estén a ${EXPLOSIVO.radio} m del punto, también aliados], ca: ${EXPLOSIVO.dificultad} o más si hay humo o un hueco estrecho}. El programa tira puntería, daño y salvaciones, resta los PV y gasta el explosivo: no uses tirar_dados ni prueba, ni lo quites del inventario. A quien esté dentro sin ficha, mételo antes en la pelea (iniciativa).`;
}

export interface DatosExplosivo { atacante: string; objetivo: string; arma?: string; alcanza?: unknown; ca?: number; bono?: number; ventaja?: boolean; desventaja?: boolean; reaccion?: boolean; mano_secundaria?: boolean }

const enPie = (c: Combatiente): boolean => (c.tipo === "pj" ? !c.p.condiciones.includes("muerto") : c.tipo === "criatura" ? c.j.pv > 0 : (c.n.pv ?? 1) > 0); // a un PJ caído también le alcanza
const conds = (c: Combatiente): string[] => (c.tipo === "pj" ? c.p.condiciones : (c.tipo === "criatura" ? c.j.condiciones : c.n.condiciones) ?? []);
const buscar = (partida: Partida, n: string): Combatiente | undefined => { try { return localizar(partida, n); } catch { return undefined; } };

/** `insiste`: el DM ya sabe que alguien no tiene ficha y repite: se resuelve sin llevarle los PV. */
export function lanzarExplosivo(partida: Partida, d: DatosExplosivo, insiste = false): { texto: string; aviso: string; acierta: boolean } {
  const at = localizar(partida, d.atacante), p = at.tipo === "pj" ? at.p : undefined;
  const i = p ? puesto(p, d.arma) : -1;
  if (p && i < 0) throw new Error(esArtificiero(p) && /ceniza/.test(norm(d.arma ?? "")) ? `La granada de ceniza se lanza con usar_recurso {quien: «${p.nombre}», recurso: «${R_GRANADA}», objetivos}.` : `${p.nombre} no lleva ningún explosivo en el inventario.`);
  if (d.reaccion || d.mano_secundaria) throw new Error("Lanzar un explosivo es una acción de su turno: no vale como reacción ni con la acción adicional.");
  if (estaSumergido(conds(at))) throw new Error(`${at.nombre} está bajo el agua: la mecha no prende. No se gasta el explosivo.`);
  const lejos = distanciaPlano(partida, at.nombre, d.objetivo);
  if (lejos && lejos.metros > EXPLOSIVO.alcance + 0.05) throw new Error(`${d.objetivo} está a ${Math.round(lejos.metros)} m: un explosivo se lanza a ${EXPLOSIVO.alcance} m como mucho. Que se acerque antes (plano mover).`);

  // A quién alcanza: lo que dice el DM, el propio objetivo y quien el plano sitúe a 3 m del punto (también aliados y quien lo lanza).
  const punto = buscar(partida, d.objetivo), dichos = (Array.isArray(d.alcanza) ? d.alcanza : d.alcanza ? [d.alcanza] : []).map((x) => String((x as { nombre?: unknown })?.nombre ?? x).trim()).filter(Boolean);
  const cerca = Object.entries(partida.plano?.puntos ?? {}).filter(([n, x]) => x.tipo !== "cosa" && (distanciaPlano(partida, d.objetivo, n)?.metros ?? 99) <= EXPLOSIVO.radio).map(([n]) => n);
  const blancos: Combatiente[] = [], sinFicha: string[] = [];
  for (const n of [...(punto ? [punto.nombre] : []), ...dichos, ...cerca]) {
    const c = buscar(partida, n);
    if (!c) { if (dichos.includes(n) && !sinFicha.includes(n)) sinFicha.push(n); continue; }
    if (!enPie(c) || blancos.some((b) => b.nombre === c.nombre)) continue;
    if (c.tipo === "criatura" && c.j.definicion.tarasca === "corazon") exigirAlCorazon(partida, at.nombre);
    blancos.push(c);
  }
  if (sinFicha.length && !insiste) throw new Error(`No tienen ficha y el daño se perdería: ${sinFicha.join(", ")}. Mételos en la pelea (iniciativa con pnj: nombre, pv, ca) y repite este atacar. No se ha tirado ni gastado nada.`);
  gastarAtaque(partida, at);

  // 1. Puntería
  const ef = efectos(conds(at));
  const mala = !!d.desventaja || ef.atacaD, buena = !!d.ventaja || ef.atacaV;
  const bono = p ? mod(valor(p, "des")) + competencia(p) : d.bono ?? (at.tipo === "pnj" ? at.n.bono_ataque : 4);
  const dif = Math.max(EXPLOSIVO.dificultad, Math.round(d.ca ?? 0)), tiro = tirar(`1d20${signo(bono)}`, mala === buena ? "normal" : mala ? "desventaja" : "ventaja");
  const acierta = tiro.total >= dif;
  const nombre = p ? p.inventario[i]!.replace(/\s*\(.*$/, "") : d.arma ?? "Explosivo";
  if (p) gastarEn(p, i);
  const quedan = p ? p.inventario.filter(esExplosivo).join(", ") || "ninguno" : "";
  const cabeza = `🧨 ${at.nombre} lanza un explosivo a ${punto?.nombre ?? d.objetivo}: ${describir(tiro)} vs dificultad ${dif} → ${acierta ? "da en el punto" : "cae desviado"}.`;
  const gasto = p ? `Gasta uno de «${nombre}» (quedan: ${quedan}).` : "";
  if (!acierta) return { acierta, aviso: [`${cabeza} No alcanza a nadie.`, gasto].filter(Boolean).join("\n"), texto: [cabeza, "Estalla fuera del punto: no hiere a nadie y no hay salvaciones. No tires nada más por él.", gasto].filter(Boolean).join("\n") };

  // 2. Daño, una sola tirada para todos, y salvación de cada uno
  const dano = tirar(EXPLOSIVO.dados), dm = [cabeza, `Daño de fuego y metralla: ${describir(dano)}.`], mesa = [...dm];
  for (const c of blancos) {
    const mojado = estaSumergido(conds(c));
    if (mojado) { const l = `· ${c.nombre} está bajo el agua: la explosión no le llega.`; dm.push(l); mesa.push(l); continue; }
    const caido = c.tipo === "pj" && c.p.pv <= 0;
    const s = caido ? { exito: false, texto: "no puede apartarse" }
      : salvar(c, "des", EXPLOSIVO.cd, { motivo: partida.combate && turnoDe(partida, c.nombre).esquiva ? "esquiva" : undefined, contra: "explosión", extra: bonoCobertura(coberturaFrente(partida, c.nombre, at.nombre)) });
    const r = danarA(partida, c, dano.total, "fuego", { mitad: s.exito, magico: false }), cae = !enPie(c) || (c.tipo === "pj" && c.p.pv <= 0 && !caido);
    const linea = `· ${c.nombre}: ${s.texto}${s.exito ? " (mitad)" : ""}`;
    dm.push(linea, ...r.lineas.map((l) => `  ${l.split("\n").join("\n  ")}`));
    mesa.push(c.tipo === "pj" ? [linea, ...r.lineas.map((l) => `  ${l}`)].join("\n") : `${linea} · ${r.final} de daño${cae ? " — CAE" : ""}`);
    if (c.tipo === "criatura" && r.final > 0) { const mas = [...presionDeDano(partida, c.j, r.final, at.nombre), ...(c.j.pv > 0 ? avisarFases(c.j) : [])]; dm.push(...mas); mesa.push(...mas); }
  }
  for (const n of sinFicha) { const t = tirar("1d20"), ok = t.total >= EXPLOSIVO.cd, l = `· ${n}: salvación de DES ${describir(t)} vs CD ${EXPLOSIVO.cd} → ${ok ? "éxito (mitad)" : "fallo"} · ${ok ? Math.floor(dano.total / 2) : dano.total} de daño`; dm.push(`${l} (sin ficha: lleva tú sus PV)`); mesa.push(l); }
  if (!blancos.length && !sinFicha.length) { dm.push(`No hay nadie a ${EXPLOSIVO.radio} m del punto: solo daña el sitio.`); mesa.push("No alcanza a nadie."); }
  if (gasto) { dm.push(gasto); mesa.push(gasto); }
  dm.push("Todo está aplicado (PV y explosivo): no lo repitas con otras acciones.");
  return { acierta, texto: dm.join("\n"), aviso: mesa.join("\n") };
}

/** Ya lanzó un explosivo en este turno: el registro no lo vuelve a quitar de la lista (pasaba de «(x2)» a «(x1)» a mano). */
export function sinQuitarExplosivos<T extends { agregar_objetos?: string[]; quitar_objetos?: string[] }>(e: T): T {
  if (!e.quitar_objetos?.some(esExplosivo)) return e;
  return { ...e, quitar_objetos: e.quitar_objetos.filter((x) => !esExplosivo(x)), ...(e.agregar_objetos ? { agregar_objetos: e.agregar_objetos.filter((x) => !esExplosivo(x)) } : {}) };
}
