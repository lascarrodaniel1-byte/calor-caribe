// Aura de coraje (Caballero Juramentado, partidas nuevas: `reglas_clases` 5). Es lo que da el voto de Lealtad desde el nivel 5, en lugar de la ventaja
// que solo le servía a él: mientras cumple su juramento y está en pie, ni él ni los suyos a 3 m pueden quedar asustados ni pierden puntería por los nervios de miedo (rival terrible, horror, inferioridad…). La aplica el motor.
import type { Partida } from "./estado.js";
import { efectos, reconocer } from "./condiciones.js";
import { olvidarEstado } from "./estados_base.js";
import { tieneAura, METROS_AURA } from "./juramento_base.js";
import { metrosEntre } from "./proteger.js";

const conAuraEncendida = (p: Partida) => Object.values(p.personajes).filter((x) => tieneAura(x) && !x.negado && x.pv > 0 && !x.condiciones.includes("muerto") && !efectos(x.condiciones).incapacitado);
const alcanza = (p: Partida, de: string, a: string) => de === a || !p.combate || (metrosEntre(p, de, a) ?? 0) <= METROS_AURA + 0.05;
/** El Caballero cuyo aura cubre a `nombre` (él mismo, otro personaje o un aliado), o null. */
export function auraSobre(p: Partida, nombre: string): string | null {
  if (!p.personajes[nombre] && !p.combate?.pnj[nombre]?.aliado) return null;
  return conAuraEncendida(p).find((j) => alcanza(p, j.nombre, nombre))?.nombre ?? null;
}

/** Quita el miedo a quien está dentro de un aura. Devuelve las líneas para la mesa. En combate cuenta la distancia del plano; fuera, el grupo va junto. */
export function revisarAura(p: Partida): string[] {
  const jinetes = conAuraEncendida(p);
  if (!jinetes.length) return [];
  const out: string[] = [];
  const suyos = [...Object.values(p.personajes), ...Object.values(p.combate?.pnj ?? {}).filter((n) => n.aliado)];
  for (const o of suyos) {
    const miedo = (o.condiciones ?? []).filter((c) => reconocer(c)?.id === "asustado");
    if (!miedo.length || o.condiciones!.includes("muerto")) continue;
    const de = jinetes.find((j) => alcanza(p, j.nombre, o.nombre));
    if (!de) continue;
    o.condiciones = o.condiciones!.filter((c) => !miedo.includes(c));
    olvidarEstado(p, o.nombre, "asustado");
    out.push(`☀ Aura de coraje de ${de.nombre}: ${o.nombre} no se deja asustar.`);
  }
  return out;
}
