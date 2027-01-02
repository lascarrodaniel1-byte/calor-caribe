// Tormentas de arena del Califato: cubrirse la cara, el refugio, la arena en los ojos cada asalto y el rumbo al viajar.
// Todo por `usar_recurso {recurso: "Tormenta de arena", opcion}` y solo con `reglas_arena`. En combate, la visión y la desventaja al disparar las pone atacar().
import type { Partida } from "./estado.js";
import { CEGADO_ARENA, CD_ARENA, CD_RUMBO, VISION_ARENA, bajoLaArena, enRefugio, esDelDesierto, hayTormenta, reglasArena } from "./arena_base.js";
import { diaDePartida, regionActual } from "./clima.js";
import { aplicarCondicion, condsDe, igual, localizar, turnoDe, type Combatiente } from "./combate.js";
import { salvar } from "./estados.js";
import { mejorEn, resolverPrueba } from "./pruebas.js";

export const esTormentaDeArena = (r: string | undefined): boolean => /^\s*(la )?tormenta( de arena)?\b/i.test(r ?? "");
const cara = (p: Partida): string[] => ((p.arena ??= {}).cara ??= []);
const tapado = (p: Partida, n: string) => !!p.arena?.cara?.some((x) => igual(x, n));

/** La trae un encuentro o el DM: dura unas horas aunque el día no la trajera. */
export function empezarTormenta(partida: Partida, horas: number): string | null {
  if (!reglasArena(partida) || !partida.reloj || !partida.calendario || !/califato/i.test(regionActual(partida))) return null;
  const a = (partida.arena ??= {});
  a.hasta = partida.reloj.segundos + horas * 3600; delete a.calma;
  return `La tormenta dura unas ${horas} h. ${GUIA_CORTA}`;
}
const GUIA_CORTA = `Lo aplica el programa al aire libre: no se ve a más de ${VISION_ARENA} m, los ataques a distancia van con desventaja, y en combate, cada asalto, CON CD ${CD_ARENA} o arena en los ojos (cegado hasta el asalto siguiente) para quien no lleve la cara tapada.`;

export function accionArena(partida: Partida, d: { quien: string; opcion?: string; objetivo?: string }): { texto: string; aviso: string | null } {
  const o = (d.opcion ?? "ver").toLowerCase();
  if (o === "empieza") {
    const t = empezarTormenta(partida, 4);
    if (!t) throw new Error("Solo hay tormentas de arena en el Califato, con reloj y calendario en marcha.");
    return { texto: t, aviso: "🏜 Se levanta una tormenta de arena." };
  }
  if (!hayTormenta(partida)) throw new Error("Ahora no hay ninguna tormenta de arena.");
  const a = (partida.arena ??= {});
  if (o === "ver") return { texto: `${GUIA_CORTA} Cara tapada: ${a.cara?.join(", ") || "nadie"}.${bajoLaArena(partida) ? "" : " Ahora están a cubierto."}`, aviso: null };
  if (o === "acaba") { delete a.hasta; a.calma = diaDePartida(partida); revisarArena(partida); return { texto: "La tormenta pasa.", aviso: "🏜 El viento cae y el cielo vuelve a verse." }; }
  if (o === "refugio") {
    if (partida.combate) throw new Error("En pleno combate no hay refugio para todos: acaba antes la pelea o aléjalos.");
    a.refugio = { dia: diaDePartida(partida), lugar: partida.mapa?.posicion ?? "" };
    return { texto: "El grupo está a resguardo: la tormenta no les afecta ni les da más sed hasta que salgan (opcion salir) o viajen.", aviso: "🏜 El grupo se pone a resguardo de la tormenta." };
  }
  if (o === "salir") { delete a.refugio; return { texto: "Salen a la tormenta.", aviso: "🏜 El grupo sale a la tormenta." }; }
  const c = localizar(partida, d.objetivo ?? d.quien);
  if (o === "descubrirse") { a.cara = cara(partida).filter((x) => !igual(x, c.nombre)); return { texto: `${c.nombre} se destapa la cara.`, aviso: `🏜 ${c.nombre} se destapa la cara.` }; }
  if (o !== "cubrirse") throw new Error("Opciones: cubrirse, descubrirse, refugio, salir, empieza, acaba o ver.");
  if (tapado(partida, c.nombre)) throw new Error(`${c.nombre} ya lleva la cara tapada.`);
  if (c.tipo === "pj" && (c.p.pv <= 0 || c.p.condiciones.includes("muerto"))) throw new Error(`${c.nombre} no puede: está en el suelo.`);
  if (partida.combate) {
    const t = turnoDe(partida, c.nombre);
    if (t.adicional) throw new Error(`${c.nombre} ya usó su acción adicional este asalto (${t.adicional}).`);
    t.adicional = "Taparse la cara";
  }
  cara(partida).push(c.nombre);
  return { texto: `${c.nombre} se tapa la cara${partida.combate ? " (acción adicional)" : ""}: no tira más contra la arena mientras dure la tormenta.`, aviso: `🏜 ${c.nombre} se tapa la cara con una tela.` };
}

function destapar(c: Combatiente): void {
  const l = condsDe(c), i = l.indexOf(CEGADO_ARENA);
  if (i >= 0) l.splice(i, 1);
}
const enPelea = (p: Partida): Combatiente[] => (p.combate?.orden ?? []).flatMap((o) => { try { return [localizar(p, o.nombre, true)]; } catch { return []; } });
const pvDe = (c: Combatiente): number => (c.tipo === "pj" ? c.p.pv : c.tipo === "criatura" ? c.j.pv : c.n.pv ?? 1);

/** Al abrirse el asalto: se les aclaran los ojos a los de antes y tira quien no lleve la cara tapada. La gente sin ficha se tapa sola tras el primer fallo. */
export function pasarAsaltoArena(partida: Partida): string[] {
  if (!reglasArena(partida) || !partida.combate) return [];
  const todos = enPelea(partida);
  todos.forEach(destapar);
  if (!bajoLaArena(partida)) return [];
  const out: string[] = [];
  for (const c of todos) {
    if (pvDe(c) <= 0 || condsDe(c).some((x) => /^(muerto|sumergid|tragad|cegad)/i.test(x)) || tapado(partida, c.nombre) || esDelDesierto(c)) continue;
    if (c.tipo === "pj" && c.p.sumergido) continue;
    const s = salvar(c, "con", CD_ARENA, { motivo: "arena en los ojos" });
    if (s.exito) continue;
    aplicarCondicion(partida, { objetivo: c.nombre, accion: "aplicar", condicion: CEGADO_ARENA });
    if (!condsDe(c).includes(CEGADO_ARENA)) continue; // inmune
    if (c.tipo === "pnj") cara(partida).push(c.nombre);
    out.push(`🏜 ${c.nombre}: la arena le entra en los ojos; cegado hasta el próximo asalto.${c.tipo === "pnj" ? " Se tapa la cara." : ""}`);
  }
  return out;
}

/** Tras cada acción: lo que ya no vale se borra. */
export function revisarArena(partida: Partida): void {
  const a = partida.arena;
  if (!a) return;
  if (a.hasta !== undefined && (partida.reloj?.segundos ?? 0) >= a.hasta) delete a.hasta;
  if (a.calma !== undefined && a.calma !== diaDePartida(partida)) delete a.calma;
  if (a.refugio && !enRefugio(partida)) delete a.refugio;
  const hay = hayTormenta(partida);
  if (!hay) { delete a.cara; delete a.refugio; }
  if (!hay || !partida.combate) { for (const p of Object.values(partida.personajes)) p.condiciones = p.condiciones.filter((x) => x !== CEGADO_ARENA); enPelea(partida).forEach(destapar); }
  if (!Object.keys(a).length) delete partida.arena;
}

/** Aviso a la mesa al empezar una pelea dentro de la tormenta. */
export const avisoDePelea = (p: Partida): string | null => bajoLaArena(p) ? `🏜 Tormenta de arena: no se ve a más de ${VISION_ARENA} m y se dispara con desventaja. Taparse la cara (acción adicional) evita que la arena os ciegue.` : null;

/** Antes de viajar: quien mejor lo haga busca el rumbo. Si falla, la mitad del camino se va en rodeos. */
export function buscarRumbo(partida: Partida): { factor: number; texto: string } | null {
  if (!reglasArena(partida)) return null;
  if (partida.arena) delete partida.arena.refugio; // se ponen en marcha
  if (!bajoLaArena(partida)) return null;
  const guia = mejorEn(partida, "supervivencia");
  if (!guia) return null;
  const r = resolverPrueba(partida, { quien: guia, tipo: "habilidad", habilidad: "supervivencia", cd: CD_RUMBO, motivo: "no perder el rumbo en la tormenta de arena" });
  return { factor: r.exito ? 1 : 0.5, texto: `${r.texto}\n🏜 ${r.exito ? "Mantienen el rumbo." : "Pierden el rumbo: la mitad del camino se les va en rodeos."}` };
}

export const textoArenaDM = (p: Partida): string => !hayTormenta(p) ? "" : bajoLaArena(p)
  ? `🏜 TORMENTA DE ARENA sobre el grupo. ${GUIA_CORTA} usar_recurso {quien, recurso: "Tormenta de arena", opcion: cubrirse|descubrirse|refugio|salir|acaba|ver}.${p.arena?.cara?.length ? ` Cara tapada: ${p.arena.cara.join(", ")}.` : ""}`
  : "🏜 Fuera hay tormenta de arena; el grupo está a cubierto.";
export const GUIA_ARENA = `
- TORMENTA DE ARENA (Califato, al aire libre): ${GUIA_CORTA} Las criaturas del desierto (gusano de arena, djinn, mantícora…) no la sufren. La sed corre ×1,25 más y al viajar el mejor en Supervivencia tira CD ${CD_RUMBO} solo: si falla, la mitad de los km se pierden.
  usar_recurso {quien, recurso: "Tormenta de arena", opcion}: cubrirse (acción adicional en combate; objetivo para un enemigo), descubrirse, refugio (fuera de combate), salir, empieza (4 h), acaba, ver.`;
