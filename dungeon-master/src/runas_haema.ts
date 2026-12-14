// Acción `grabar_runa` del Flagelante: tatúa (o quita, o lista) sus runas de Haema (datos y reglas en runas_haema_base.ts; docs/FLAGELANTE.md).
// Sin material, PV ni herida: solo 1 hora de reloj, y no en combate. Quitar es libre.
import type { Partida, Personaje } from "./estado.js";
import { avanzarSiHay } from "./espacio.js";
import { ajustarPvRuna, buscarRunaHaema, casillasHaema, HORAS_TATUAJE, resolverRegion, RUNAS_HAEMA, tatuajesActivos, textoRunasHaema, gradoHaema } from "./runas_haema_base.js";

export function grabarRunaHaema(partida: Partida, p: Personaje, d: { runa?: string; region?: string; accion?: "grabar" | "quitar" | "ver" }): string {
  const max = casillasHaema(p.nivel);
  const activos = () => tatuajesActivos(p);
  const lista = () => RUNAS_HAEMA.map((r) => `${r.id} (${r.regiones.join("/")})`).join(", ");
  if (d.accion === "ver" || (!d.runa && !d.region && d.accion !== "quitar")) return `${p.nombre}: ${textoRunasHaema(p).trim()}. Runas: ${lista()}. Grabar cuesta ${HORAS_TATUAJE} h de reloj y nada más (no en combate).`;
  if (d.accion === "quitar") {
    const def = buscarRunaHaema(d.runa);
    const k = (d.region ?? "").toLowerCase().trim();
    const i = (p.tatuajes ?? []).findIndex((t) => (def ? t.runa === def.id : false) || (!def && k && (t.region === k || t.region.startsWith(k))));
    if (i < 0) throw new Error(`${p.nombre} no lleva ese tatuaje${d.runa || d.region ? ` («${d.runa ?? d.region}»)` : ""}. ${textoRunasHaema(p).trim()}.`);
    const [q] = p.tatuajes!.splice(i, 1);
    if (!p.tatuajes!.length) delete p.tatuajes;
    const cambio = ajustarPvRuna(p);
    return `${p.nombre} se borra el tatuaje «${RUNAS_HAEMA.find((r) => r.id === q.runa)!.nombre}» (${q.region}): queda el hueco (${activos().length}/${max})${cambio ? `; sus PV máximos bajan ${-cambio} (${p.pv}/${p.pv_max})` : ""}.`;
  }
  if (partida.combate) throw new Error("No se tatúa una runa en pleno combate: hace falta 1 hora de trabajo con la aguja.");
  const def = buscarRunaHaema(d.runa);
  if (!def) throw new Error(`Runa desconocida${d.runa ? ` («${d.runa}»)` : ""}: elige ${lista()}.`);
  const todos = p.tatuajes ?? [];
  if (todos.some((t) => t.runa === def.id)) throw new Error(`${p.nombre} ya lleva «${def.nombre}»: cada runa se tatúa una sola vez (accion: quitar para borrarla).`);
  if (def.estigma && todos.some((t) => RUNAS_HAEMA.find((r) => r.id === t.runa)?.estigma)) throw new Error(`${p.nombre} ya lleva un Estigma: solo uno a la vez (quita el otro antes).`);
  if (activos().length >= max) throw new Error(`${p.nombre} ya tiene ${activos().length}/${max} tatuajes: quita uno (accion: quitar) o espera a la siguiente casilla (niveles 5, 9 y 13).`);
  const region = resolverRegion(def, d.region, todos.map((t) => t.region));
  if (!def.regiones.includes(region as never)) throw new Error(`${region.charAt(0).toUpperCase()}${region.slice(1)}.`);
  (p.tatuajes ??= []).push({ runa: def.id, region });
  avanzarSiHay(partida, HORAS_TATUAJE * 3600);
  const cambio = ajustarPvRuna(p);
  return `${p.nombre} se tatúa «${def.nombre}» en ${region} (${HORAS_TATUAJE} h con la aguja; sin coste): ${def.texto(gradoHaema(p.nivel))}${cambio ? ` (PV ${p.pv}/${p.pv_max})` : ""}. Runas de Haema: ${activos().length}/${max}.`;
}
