// Parte sin dependencias del Degollador (la usan la ficha, el combate y las salvaciones).
import { tieneLuna } from "./huesos_base.js";
import type { Personaje } from "./estado.js";
import { raza } from "./mundo.js";
import { armaduraMasPesada, type ArmaduraFuria } from "./furia_base.js";
import { VERSION_REGLAS_ARMADURA } from "./armadura_clase_base.js";

import { nvl } from "./niveles.js";
import { esSubespecie, VISION_PEZ_LINTERNA } from "./subespecies.js";
export const esDegollador = (p: Personaje) => p.clase === "Degollador";
// Ataque furtivo y armadura (README 119; PROPUESTA A CONFIRMAR, mismo patrón que la Furia del Berserker): el Degollador solo hace ataque furtivo con armadura LIGERA
// (Armadura de cuero CA 11, Cuero tachonado CA 12). Escamas y Coraza (CA 14) son medias; Cota de mallas (16) y Placas (18), pesadas. Se decide por la CA base del catálogo
// (función pura de furia_base.ts); el escudo no cuenta y una armadura sin base reconocible (loriga, brigantina…) no bloquea. Puede ponerse la que quiera: pierde el furtivo.
export const CA_MAX_FURTIVO = 12;
/** ¿Lleva una armadura media o pesada que le impide el ataque furtivo y estudiar a la presa? (solo el Degollador; CA base > CA_MAX_FURTIVO). Devuelve cuál, o null. */
export function armaduraBloqueaFurtivo(p: Pick<Personaje, "clase" | "inventario" | "armadura"> & { nivel?: number; reglas_armadura?: number }): ArmaduraFuria | null {
  if (p.clase !== "Degollador") return null;
  const a = armaduraMasPesada(p);
  return a && a.ca > CA_MAX_FURTIVO ? a : null;
}
export const categoriaArmadura = (ca: number) => (ca > 14 ? "pesada" : "media");
export const textoBloqueoFurtivo = (a: ArmaduraFuria) => `Con ${a.nombre} (CA ${a.ca}, armadura ${categoriaArmadura(a.ca)}) el Degollador no puede estudiar a su presa ni hacer ataque furtivo: solo con armadura ligera (cuero o cuero tachonado, CA ${CA_MAX_FURTIVO} o menos).`;
export const avisoFichaFurtivo = (a: ArmaduraFuria) => `🚫 Ataque furtivo bloqueado por armadura ${categoriaArmadura(a.ca)} (${a.nombre}, CA ${a.ca}; solo ligera, máximo ${CA_MAX_FURTIVO})`;
/** Formulario: ¿el equipo inicial de la clase más el extra escrito supera CA 12 para un Degollador? Aviso corto o "". */
export function avisoFormularioFurtivo(clase: string, equipoInicial: string, extra: string, nuevas = false): string {
  const a = armaduraBloqueaFurtivo({ clase, inventario: [equipoInicial, extra], armadura: undefined, ...(nuevas ? { nivel: 1, reglas_armadura: VERSION_REGLAS_ARMADURA } : {}) });
  return a ? `⚠ ${a.nombre} (CA ${a.ca}) le quitaría el ataque furtivo: el Degollador solo lo hace con armadura ligera (cuero o cuero tachonado). Puedes llevarla, pero sin furtivo.` : "";
}
export const REGLAS_FURTIVO_ARMADURA = `- FURTIVO Y ARMADURA: el Degollador solo hace ataque furtivo (y estudiar a la presa, que lo lleva) con armadura LIGERA: Armadura de cuero (CA 11) o Cuero tachonado (CA 12). Armadura de escamas y Coraza (CA 14, medias) y Cota de mallas (16) y Armadura de placas (18, pesadas) lo bloquean; sirven también sus versiones de buena factura, encantadas y reliquias, que se evalúan por su base. El escudo no cuenta. Una armadura sin base en el catálogo (loriga, brigantina…) no bloquea. Con ella puesta, estudiar_presa falla con el motivo y no gasta el uso, y un atacar contra una presa ya estudiada no tiene ventaja ni suma el furtivo (la presa no se consume). Tampoco sumes tú furtivo a mano. Se libera quitándose la armadura (quitar_objetos o armadura: []). La ficha avisa «🚫 Ataque furtivo bloqueado por armadura». Nada más cambia: puede llevarla, vender o guardar armaduras, y la armadura por regiones es la de siempre.`;
export const DARDOS_INICIALES = 20, DARDOS_POR_VIAL = 3, MAX_DARDOS = 50, ALCANCE_CERBATANA = 30;
/** Sustancias con que se impregnan los dardos: los viales de veneno y de sueño. */
export const SUSTANCIAS = ["Hiel de Víbora Gris", "Leche de Amapola Negra"] as const;

export interface Dardos {
  sanos: number;
  impregnados: { sustancia: string; n: number }[];
}

export const dardosDe = (p: Personaje): Dardos => (p.dardos ??= { sanos: DARDOS_INICIALES, impregnados: [] });
export const totalDardos = (d: Dardos) => d.sanos + d.impregnados.reduce((s, x) => s + x.n, 0);
/** El inventario dice los dardos que quedan de verdad (partida real: 18 en la bolsa y «Dardos (20)» en la ficha). */
export function rotularDardos(p: Personaje): void {
  const i = p.inventario.findIndex((x) => /^dardos( de cerbatana)?( \(x?\d+\))?$/i.test(x.trim()));
  if (i >= 0 && p.dardos) p.inventario[i] = p.inventario[i]!.trim().replace(/( \(x?\d+\))?$/, ` (${totalDardos(p.dardos)})`);
}
/** Dados de ataque furtivo por nivel. */
export const furtivoDados = (nivel: number) => (nivel >= nvl(5) ? 3 : nivel >= nvl(3) ? 2 : 1);
/** Nivel 10: Ojos en la espalda. */
export const ojosEnLaEspalda = (p: Personaje) => esDegollador(p) && p.nivel >= nvl(8);
/** Nivel 7: Esquiva asombrosa (reacción automática: mitad de daño de un ataque que ve; la aplica `atacar`). */
export const esquivaAsombrosa = (p: Personaje) => esDegollador(p) && p.nivel >= nvl(5);
/** Nivel 6: Ojos de gato. */
export const ojosDeGato = (p: Personaje) => esDegollador(p) && p.nivel >= nvl(4);
/** Metros base de la visión en la oscuridad (raza con «Visión en la oscuridad»; también lo que da Ojos de gato a quien no la tenía). */
export const VISION_BASE = 18;
/** ¿Su raza tiene «Visión en la oscuridad»? */
const razaVeEnOscuridad = (p: Personaje): boolean => !!raza(p.raza)?.rasgos.some((r) => /visi[oó]n en la oscuridad/i.test(r));
/** Metros a los que ve en la oscuridad (0 = no ve). Raza: 18 m (36 m el Tritón Pez linterna, por su subespecie). Ojos de gato (Degollador): 18 m, o el doble si ya veía en la oscuridad por raza.
 *  Si se suman varias fuentes (Tritón Pez linterna Degollador) NO se acumulan: se toma el MÁXIMO (36 m, no 72). */
export function visionEnOscuridad(p: Personaje): number {
  const base = razaVeEnOscuridad(p) ? VISION_BASE : 0;
  const deSub = base && esSubespecie(p, "pez_linterna") ? VISION_PEZ_LINTERNA : base;
  const deGato = ojosDeGato(p) ? (base ? base * 2 : VISION_BASE) : 0;
  return Math.max(deSub, deGato, tieneLuna(p) ? VISION_BASE : 0);
}
/** Aviso fijo de la ficha para el DM: lo que significa ver en la oscuridad (el motor solo lo usa en los nervios de combate). Vacío si no ve. */
export function avisoVisionOscuridad(p: Personaje): string[] {
  const m = visionEnOscuridad(p);
  return m > 0 ? [`Ve en la oscuridad a ${m} m${p.raza === "Tritón de las Mareas" ? ", también en aguas turbias" : ""} (cuenta como luz a esa distancia: sin desventaja de vista por noche ni por oscuridad no mágica; la oscuridad MÁGICA sí la sufre salvo Pez linterna)`] : [];
}
/** Nivel 5: sus accesos no fallan hasta esta dificultad. */
export const CD_ACCESO_SEGURO = 15;

export function textoDegollador(p: Personaje): string {
  if (!esDegollador(p)) return "";
  const d = p.dardos ?? { sanos: DARDOS_INICIALES, impregnados: [] };
  const imp = d.impregnados.filter((x) => x.n > 0).map((x) => `${x.n} con ${x.sustancia}`);
  return `  🗡 Cerbatana: ${d.sanos} dardo(s) sano(s)${imp.length ? `, ${imp.join(", ")}` : ""}${p.presa && !p.presa.usada ? ` · Presa estudiada: ${p.presa.objetivo}` : ""}${ojosDeGato(p) ? ` · Ojos de gato (ve en la oscuridad a ${visionEnOscuridad(p)} m)` : ""}${ojosEnLaEspalda(p) ? " · Ojos en la espalda" : ""}`;
}

export const REGLAS_DEGOLLADOR = `## Degollador (asesino a sueldo de la organización criminal de Aldenmar)
- Es un asesino por contrato: trabaja para la organización criminal de Aldenmar (sin nombre ni ritos; simplemente una organización criminal) o por su cuenta. Entra, mata y sale; el sigilo y la preparación son su oficio. Hablan poco y cobran por adelantado.
- Estudiar a la presa (estudiar_presa, 1 uso por descanso corto): observa un rato (como mínimo un minuto, fuera de combate) a un objetivo y conoce su rutina. Su primer ataque contra él tiene ventaja y suma los dados de ataque furtivo; el programa lo aplica solo.
- Dagas y cerbatana: lleva dos dagas (con DES 13 o más, pelea con las dos) y una cerbatana con dardos (ataque a distancia con atacar {arma: «cerbatana»}, 1 de daño, alcance 30 m). Los dardos se impregnan con viales de veneno o de sueño (dardos {accion: impregnar}, una acción; un vial cubre 3 dardos): si el dardo hace daño (la armadura que lo frena lo deja sin efecto), la víctima hace una salvación de CON como con el vial. Los no-muertos son inmunes. Empuña la cerbatana con empuñar antes de soplar.
- Entrar y salir (forzar_acceso): abre cerraduras, ventanas, puertas atrancadas, rejas y ataduras con ventaja. Con herramientas de ladrón para las cerraduras; desde el nivel 4 lo hace como acción adicional en combate; desde el nivel 5 no falla hasta CD 15. Nada que esté sellado por magia.
- Magia: sombra (Paso de sombra de inicio, Manto de noche) y, de la elemental, solo la oscuridad menor: Velo de penumbra (esconderse) y Tinta negra (cegar a un objetivo, CON). Puede aprenderlos con un maestro o grimorio (agregar_hechizos). Camuflaje de sombra (círculo 3, nivel 11+ o maestría de adepto): invisible incluso a plena luz, muy difícil de ver.
- Esquiva: ventaja en las salvaciones de DES y esquivar le resulta fácil: la acción de Esquivar la hace como acción adicional (si no la ha gastado ya), así que puede atacar y esquivar en el mismo turno. Nivel 6: Ojos de gato (ve en la oscuridad a 18 m, o el doble si ya veía en ella). Nivel 7: Esquiva asombrosa (reacción, mitad de daño de un ataque que ve). Nivel 10: Ojos en la espalda: +5 para notar emboscadas, reacciona aunque lo hayan sorprendido y los ataques por la espalda o el flanco no le dan ventaja al atacante.`;
