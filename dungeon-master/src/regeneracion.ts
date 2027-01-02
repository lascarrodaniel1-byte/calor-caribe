// Regeneración automática de criaturas con `regenera` (el Trol de escarcha) y material del arma por su nombre. Interruptor `reglas_criaturas`: solo partidas nuevas.
import type { Partida, Personaje } from "./estado.js";
import { reglasCriaturas } from "./enemigos_base.js";
import { mitigacion } from "./cazador.js";

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\[[^\]]*\]/g, "").trim();

/** Al abrirse el asalto: recupera sus PV salvo que en el anterior le tocara el fuego, siga ardiendo, o la sal, las runas o un sello se lo impidan. A 0 PV está muerta. */
export function regenerarCriaturas(partida: Partida): string[] {
  const c = partida.combate;
  if (!c || !reglasCriaturas(partida)) return [];
  const out: string[] = [];
  for (const j of Object.values(partida.jefes)) {
    const r = j.definicion.regenera;
    if (!r || j.pv <= 0 || j.pv >= j.pv_max) continue;
    const quemada = j.fuegoEn === c.ronda - 1 || (j.condiciones ?? []).some((x) => /^quemad[oa]/i.test(x)); // «quemado» y «quemado por la sal»
    if (quemada) { out.push(`🔥 ${j.nombre}: la quemadura no se le cierra; este asalto no recupera nada.`); continue; }
    if (mitigacion(partida, j)?.sinRegeneracion || j.sellos?.some((s) => /regenera/i.test(s.habilidad))) { out.push(`${j.nombre}: algo le impide cerrar las heridas; este asalto no recupera nada.`); continue; }
    const antes = j.pv;
    j.pv = Math.min(j.pv_max, j.pv + r);
    if (j.definicion.demonio) { out.push(`🩸 ${j.nombre}: la carne se le cierra con las almas que lleva dentro (+${j.pv - antes} PV).`); continue; }
    out.push(`❄ ${j.nombre}: las heridas se le cierran bajo una costra de escarcha (+${j.pv - antes} PV).`);
  }
  return out;
}

/** «Espada larga de plata», «daga plateada», «hacha de hierro frío». */
const materialEnNombre = (s?: string): string | undefined => {
  const t = norm(s ?? "");
  return /\bhierro frio\b/.test(t) ? "hierro frío" : /\bde plata\b|\bplatead[oa]s?\b/.test(t) ? "plata" : undefined;
};
/** El material del arma con la que se ataca, por su nombre o por el del objeto que lleva (el DM suele abreviar «espada larga»). */
export function materialDelArma(partida: Partida, arma?: string, p?: Personaje): string | undefined {
  if (!reglasCriaturas(partida)) return undefined;
  const dicho = materialEnNombre(arma);
  if (dicho || !p || !arma) return dicho;
  const q = norm(arma), mano = p.manos?.principal;
  if (mano && norm(mano).includes(q)) return materialEnNombre(mano);
  const suyas = p.inventario.filter((x) => norm(x).includes(q)).map(materialEnNombre);
  return suyas.length && suyas.every((m) => m === suyas[0]) ? suyas[0] : undefined; // con dos espadas distintas no se adivina
}
