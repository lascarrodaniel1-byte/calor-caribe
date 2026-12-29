// Negación (El Cirujano, uno de los Cinco de la Mano Vacía; docs/MANO.md): parte pura. Quien está negado conserva cuerpo, armadura, raza y sus ataques
// cuerpo a cuerpo (también el Ataque adicional); todo lo demás de su clase deja de responder.
import type { Personaje } from "./estado.js";

export interface Negacion { por: string; ronda: number; clase: string }
export const SIN_CLASE = "Negado";
export const CONDICION_NEGADO = "negado";
/** La clase de verdad, también mientras sus rasgos están suspendidos: armadura, competencia en salvaciones y Ataque adicional no se pierden. */
export const claseReal = (p: { clase: string; negado?: Negacion }): string => (p.clase === SIN_CLASE ? p.negado?.clase ?? p.clase : p.clase);

/** Lo que sale del cuerpo del negado mientras se resuelve un golpe o una salvación. */
const PODERES = ["subclase", "votos", "juramento", "cestos", "tatuajes", "avatar", "guardia", "siega", "tactica", "marca_caza", "furia", "quema_golpe", "quema_salv", "almas", "infusiones", "estilo", "presa", "indomito_listo"] as const;
/** Ejecuta `f` con los rasgos de clase de los negados suspendidos y los devuelve después (también si falla). */
export function sinPoderes<T>(pjs: Personaje[], f: () => T): T {
  const fuera = pjs.filter((p) => p.negado && p.clase !== SIN_CLASE).map((p) => {
    const q = p as unknown as Record<string, unknown>, guardado: Record<string, unknown> = {};
    for (const k of PODERES) if (q[k] !== undefined) { guardado[k] = q[k]; delete q[k]; }
    p.negado!.clase = p.clase;
    const clase = p.clase;
    p.clase = SIN_CLASE;
    return { p, q, clase, guardado };
  });
  try { return f(); } finally {
    for (const x of fuera) { x.p.clase = x.clase; for (const [k, v] of Object.entries(x.guardado)) x.q[k] = v; }
  }
}

/** Acciones de clase que un negado no puede hacer. */
const ACCIONES = ["lanzar_hechizo", "imposicion_manos", "guadana", "descarga", "sellar_alma", "liberar_alma", "entregar_almas", "hablar_con_muertos", "invocacion", "papeles", "rastro_magico", "sangre_ajena", "paso_elusivo", "cadenas", "estudiar_presa", "dardos", "forzar_acceso", "artificiero", "grabar_runa"];
export const errorNegado = (p: Personaje, que: string): Error =>
  new Error(`${p.nombre} está negado: ${p.negado!.por} lleva su sangre en la piel y ${que}. Le queda pelear cuerpo a cuerpo. Se corta lavando esa sangre (usar_recurso {quien, recurso: "Lavar la sangre"}) o superando la salvación de cada asalto.`);
export function exigirSinNegar(p: Personaje | undefined, accion: string, sub?: string): void {
  if (p?.negado && ACCIONES.includes(accion) && sub !== "ver") throw errorNegado(p, "sus poderes no responden");
}
