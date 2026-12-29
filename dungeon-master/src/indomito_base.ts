// Indómito (Mercenario del Cuervo, partidas nuevas: `reglas_clases` 3): repite una salvación fallida y se queda con la segunda tirada.
// 1 uso por descanso largo en el nivel 9, 2 en el 13 y 3 en el 17 (niveles REALES, como en 5e). Dos maneras de usarlo, siempre a petición del jugador:
//  · justo después de fallar una salvación pedida por el DM (`prueba`): se repite ya;
//  · preparado de antemano: el programa repite solo la próxima salvación que falle (alientos, venenos, miedo… que resuelve el motor de una vez). El uso se gasta solo si falla.
import type { Partida, Personaje } from "./estado.js";

export const INDOMITO = "Indómito";
/** Niveles reales en que gana cada uso. */
export const NIVELES_INDOMITO: readonly number[] = [9, 13, 17];
export const VERSION_INDOMITO = 3;
type Quien = Pick<Personaje, "clase" | "nivel" | "reglas_clases">;
export const usosIndomito = (p: Quien): number =>
  p.clase === "Mercenario del Cuervo" && (p.reglas_clases ?? 0) >= VERSION_INDOMITO ? NIVELES_INDOMITO.filter((n) => p.nivel >= n).length : 0;
/** Acción súbita: 1 uso por descanso corto; en las mismas partidas nuevas, 2 desde el nivel real 17 (nunca más de una por turno). */
export const NIVEL_SEGUNDA_SUBITA = 17;
export const usosSubita = (p: Quien): number => ((p.reglas_clases ?? 0) >= VERSION_INDOMITO && NIVEL_SEGUNDA_SUBITA <= p.nivel ? 2 : 1);
export const quedanIndomito = (p: Personaje): number => Math.max(0, usosIndomito(p) - (p.gastados?.[INDOMITO] ?? 0));
function gastar(p: Personaje): void {
  (p.gastados ??= {})[INDOMITO] = (p.gastados?.[INDOMITO] ?? 0) + 1;
  delete p.indomito_listo;
  delete p.salv_fallida;
}
const sellado = (p: Personaje): boolean => !!p.sellos?.some((s) => s.habilidad.toLowerCase() === INDOMITO.toLowerCase());

/** Preparado y con usos: lo gasta y dice que sí (la salvación que acaba de fallar se repite). */
export function gastarSiPreparado(p: Personaje): boolean {
  if (!p.indomito_listo || !quedanIndomito(p) || sellado(p)) return false;
  gastar(p);
  return true;
}

/** Recuerda la salvación recién fallada para poder repetirla; un éxito o una ya repetida la borran. */
export function anotarSalvacion(partida: Partida, p: Personaje, datos: object, repetible: boolean): void {
  if (!repetible || !quedanIndomito(p)) { delete p.salv_fallida; return; }
  p.salv_fallida = { datos: { ...datos } as never, ronda: partida.combate?.ronda ?? 0, reloj: partida.reloj?.segundos ?? 0 };
}
/** La salvación fallida que aún se puede repetir: la de este momento (este asalto o el anterior). */
function reciente(partida: Partida, p: Personaje) {
  const s = p.salv_fallida;
  if (!s) return undefined;
  const r = (partida.combate?.ronda ?? 0) - s.ronda;
  return r >= 0 && r <= 1 && (partida.reloj?.segundos ?? 0) - s.reloj <= 600 ? s : undefined;
}

/** usar_recurso {recurso: Indómito}. `resolver` tira otra vez la salvación (pruebas.ts). */
export function usarIndomito(partida: Partida, p: Personaje, resolver: (datos: never) => { texto: string; exito: boolean; automatico?: boolean }): string {
  const s = reciente(partida, p);
  if (!s) {
    if (p.indomito_listo) throw new Error(`${p.nombre} ya tiene ${INDOMITO} preparado: se gastará solo en la próxima salvación que falle.`);
    p.indomito_listo = true;
    return `${p.nombre} aprieta los dientes: ${INDOMITO} preparado. El programa repetirá solo la próxima salvación que falle (el uso se gasta únicamente entonces). Quedan ${quedanIndomito(p)}/${usosIndomito(p)}.`;
  }
  const r = resolver(s.datos);
  if (r.automatico) throw new Error(`La repetición sería un fallo automático por una condición que sufre ${p.nombre}: si se la causó este mismo fallo, quítala antes (condicion) y vuelve a usar ${INDOMITO}. No se ha gastado.`);
  gastar(p);
  return `${INDOMITO}: ${p.nombre} repite la salvación fallida. ${r.texto}\nVale esta segunda tirada${r.exito ? ": la supera. Deshaz lo que le causó el fallo (daño, condición) con modificar_personaje o condicion" : ", aunque sea peor"}. Quedan ${quedanIndomito(p)}/${usosIndomito(p)}.`;
}
