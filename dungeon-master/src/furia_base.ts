// Furia y armadura (README 114; TODO PROPUESTA A CONFIRMAR): el Berserker de Ceniza no puede entrar en furia con una armadura de CA base mayor de 14.
// Datos y función pura, sin dependencias del motor (patrón de los *_base.ts): los usan furia.ts (activar y mantener), estado.ts (ficha) y formulario.ts (equipo inicial).
// El número lo manda el CATÁLOGO de equipo.ts (detalle «CA n»), no el nombre del objeto: un «Cota de mallas ignífuga» o «Armadura de placas de buena factura» se evalúa por su base.
// Escudo: no cuenta. Armadura sin base en el catálogo y sin nombre reconocible (loriga, brigantina…): no bloquea.
import { BASES } from "./equipo.js";
import { armaduraPuesta, baseDePieza, reglasArmaduraNuevas } from "./armadura_clase_base.js";
import type { Personaje } from "./estado.js";

export const CA_MAX_FURIA = 14;
export const CLASE_FURIA = "Berserker de Ceniza";

/** Pieza de `armadura.ts` → base del catálogo de `equipo.ts` (solo las que equivalen a una armadura del catálogo). */
const BASE_DE_PIEZA: Record<string, string> = {
  cuero: "Armadura de cuero",
  cuero_endurecido: "Cuero tachonado",
  escamas: "Armadura de escamas",
  coraza: "Coraza",
  cota_malla: "Cota de mallas",
  placas_completas: "Armadura de placas",
};

/** CA base de una armadura del catálogo (la «CA n» de su detalle); undefined si no está. */
export function caBaseDeCatalogo(nombre: string): number | undefined {
  const b = BASES.find((x) => x.clase === "armadura" && x.nombre === nombre);
  const m = b && /^CA (\d+)/.exec(b.detalle);
  return m ? Number(m[1]) : undefined;
}

export interface ArmaduraFuria { nombre: string; ca: number }

/** La armadura de mayor CA base que lleva (por piezas de la ficha o deducida del inventario); null si no lleva ninguna reconocible. Con las reglas nuevas (reforma de armaduras) solo mira lo que CUENTA para su clase, y loriga y brigantina ya tienen base. */
export function armaduraMasPesada(p: Pick<Personaje, "inventario" | "armadura"> & { clase?: string; nivel?: number; reglas_armadura?: number }): ArmaduraFuria | null {
  let mejor: ArmaduraFuria | null = null;
  const nuevas = reglasArmaduraNuevas(p);
  for (const k of armaduraPuesta({ clase: "", nivel: 1, ...p } as Personaje).piezas) {
    const nombre = nuevas ? baseDePieza(k, true) : BASE_DE_PIEZA[k];
    const ca = nombre ? caBaseDeCatalogo(nombre) : undefined;
    if (nombre && ca !== undefined && (!mejor || ca > mejor.ca)) mejor = { nombre, ca };
  }
  return mejor;
}

/** ¿Lleva una armadura que le impide la furia? (solo el Berserker de Ceniza; CA base > CA_MAX_FURIA). Devuelve cuál, o null. */
export function armaduraBloqueaFuria(p: Pick<Personaje, "clase" | "inventario" | "armadura"> & { nivel?: number; reglas_armadura?: number }): ArmaduraFuria | null {
  if (p.clase !== CLASE_FURIA) return null;
  const a = armaduraMasPesada(p);
  return a && a.ca > CA_MAX_FURIA ? a : null;
}

/** El error al intentar entrar en furia con armadura pesada. */
export const textoBloqueoFuria = (a: ArmaduraFuria) => `Con ${a.nombre} (CA ${a.ca}) el Berserker no puede entrar en furia: solo con armadura de CA ${CA_MAX_FURIA} o menos.`;

/** El aviso de la ficha. */
export const avisoFichaFuria = (a: ArmaduraFuria) => `🚫 Furia bloqueada por armadura pesada (${a.nombre}, CA ${a.ca}; máximo ${CA_MAX_FURIA})`;

/** Formulario: ¿el equipo inicial de la clase más el extra escrito supera CA 14 para un Berserker? Aviso corto o "". */
export function avisoFormularioFuria(clase: string, equipoInicial: string, extra: string): string {
  const a = armaduraBloqueaFuria({ clase, inventario: [equipoInicial, extra], armadura: undefined });
  return a ? `⚠ ${a.nombre} (CA ${a.ca}) le impediría entrar en furia: el Berserker solo puede con armadura de CA ${CA_MAX_FURIA} o menos. Puedes llevarla, pero sin furia.` : "";
}

export const REGLAS_FURIA_ARMADURA = `- FURIA Y ARMADURA: el Berserker no puede entrar en furia con una armadura de CA base mayor de ${CA_MAX_FURIA} (Cota de mallas CA 16 y Armadura de placas CA 18; sirven también sus versiones de buena factura, encantadas y reliquias, que se evalúan por su base). Armadura de cuero 11, Cuero tachonado 12, Armadura de escamas 14 y Coraza 14 NO bloquean; el escudo no cuenta. Una armadura sin base en el catálogo (loriga, brigantina…) no bloquea. usar_recurso {recurso: "Furia"} falla con el motivo y no gasta el uso. Si ya está en furia y se pone armadura pesada, la furia termina al instante (con su salvación de CON) si lo haces con modificar_personaje, o con aviso al pasar el asalto si la tenía de antes (partidas viejas). Se libera quitándose la armadura (quitar_objetos o armadura: []). La ficha avisa «🚫 Furia bloqueada por armadura pesada». La armadura por regiones y las resistencias de la furia no cambian.`;
