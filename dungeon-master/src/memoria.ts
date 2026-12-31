// El diario del DM («situación actual»), que un cronista reescribe cada pocos turnos. Dos fallos vistos en partida real:
// 1) solo leía los relatos, así que «herido del muslo» seguía ahí días después de curarse: ahora recibe los hechos del motor, que mandan;
// 2) si se pasaba de largo se cortaba por el final, y promesas, objetos e hilos se perdían para siempre: ahora se recorta por apartados.
import type { Partida } from "./estado.js";
import { textoReloj } from "./espacio.js";

export const MAX_DIARIO = 3200;

const APARTADO = /^\s*[*#]*\s*(DÓNDE ESTAMOS|MISIÓN|PERSONAJES|PROMESAS|OBJETOS|HILOS)/;

/** Recorta la situación a `max` quitando líneas (o frases) del final del apartado más largo: ninguno desaparece. */
export function recortarSituacion(texto: string, max = MAX_DIARIO): string {
  const t = texto.trim();
  if (t.length <= max) return t;
  const partes: string[] = [];
  for (const l of t.split("\n")) {
    if (!partes.length || APARTADO.test(l)) partes.push(l);
    else partes[partes.length - 1] += `\n${l}`;
  }
  const largo = () => partes.join("\n").length;
  while (largo() > max) {
    const i = partes.reduce((m, x, k) => (x.length > partes[m].length ? k : m), 0);
    const x = partes[i].trimEnd();
    const corte = Math.max(x.lastIndexOf("\n"), x.slice(0, -1).lastIndexOf(". ") + 1);
    if (corte < 40) { partes[i] = x.slice(0, Math.max(0, x.length - (largo() - max) - 1)) + "…"; break; }
    partes[i] = x.slice(0, corte).trimEnd();
  }
  return partes.join("\n").slice(0, max);
}

/** Lo que el motor sabe con certeza ahora mismo, para que el cronista no arrastre lo viejo. Solo lo que la mesa ya ve: el diario se enseña a los jugadores, así que nada de PNJ ni de la amenaza. */
export function hechosDelMotor(p: Partida): string {
  const t = p.trama;
  const sitio = p.mapa?.posicion ? p.mapa.lugares[p.mapa.posicion] : undefined;
  return [
    p.reloj ? `Ahora: ${textoReloj(p.reloj)}` : "",
    sitio ? `Lugar: ${sitio.nombre}` : "",
    // En partida real el cronista llamó «Fabian» (el jugador) a un preso del muelle y lo dio por muerto.
    ...Object.values(p.personajes).filter((x) => x.jugador && x.jugador !== x.nombre).map((x) => `«${x.jugador}» es la persona que juega y su personaje es ${x.nombre}: escribe siempre ${x.nombre}, y nunca llames «${x.jugador}» a un PNJ`),
    ...Object.values(p.personajes).map((x) =>
      `${x.nombre}: ${x.heridas.length ? `heridas abiertas: ${x.heridas.map((h) => h.texto).join("; ")}` : "sin heridas abiertas (ni cojera ni vendas)"}` +
      `${x.curadas?.length ? `; ya curado: ${x.curadas.map((c) => c.texto).join("; ")}` : ""}; condiciones: ${x.condiciones.join(", ") || "ninguna"}; lleva: ${x.inventario.join(", ")}`),
    t?.objetivo ? `Objetivo vigente: ${t.objetivo}` : "",
    ...(t?.cerrados ?? []).slice(-2).map((c) => `Historia ya cerrada: ${c.nombre}: ${c.desenlace}`),
  ].filter(Boolean).map((x) => `- ${x}`).join("\n");
}
