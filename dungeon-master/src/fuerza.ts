// Fuerza mermada: revisión tras cada herramienta (y al correr el reloj solo): anota el «debilitado» recién puesto, avisa de
// lo perdido o recuperado y tumba o despierta a quien se queda sin fuerzas. Sin `reglas_fuerza` no toca nada.
import type { Partida, Personaje } from "./estado.js";
import { FUE_DESMAYO, ligaEstado, MERMA_ENFERMEDAD, purgarMerma, TOPE_HEMORRAGIA, mermaFue, reiniciarSangrado, rotuloFuerza, SIN_FUERZAS, sufrirDebilitado, tieneReglasFuerza } from "./fuerza_base.js";
import { sangra } from "./heridas.js";
import { valor } from "./reglas.js";

const rotulo = (p: Personaje): string => rotuloFuerza(p, valor(p, "fue"));

/** El instante de juego (hora del reloj y asalto): dos «debilitado» en el mismo instante no suman dos veces. */
const marcaDeInstante = (partida: Partida): string => `${partida.reloj?.segundos ?? 0}:${partida.combate?.ronda ?? "-"}`;

export function revisarFuerza(partida: Partida): string[] {
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) {
    if (!tieneReglasFuerza(p) || p.condiciones.includes("muerto")) continue;
    if (!sangra(p)) reiniciarSangrado(p);
    purgarMerma(p);
    if (ligaEstado(p)) { // versión 2: «debilitado» se deriva de su estado; no hay marcas que llevar
      delete p.debil_activo; delete p.debil_marca;
      if (!partida.combate) delete p.drena_marca;
    } else if (p.condiciones.some((c) => /^debilitad[oa]/i.test(c))) {
      if (!p.debil_activo) { sufrirDebilitado(p, marcaDeInstante(partida)); p.debil_activo = true; }
    } else {
      delete p.debil_activo;
      if (!partida.combate) delete p.debil_marca;
    }
    const total = mermaFue(p), antes = p.merma_vista ?? 0;
    const fue = valor(p, "fue");
    const sinFuerzas = total + (p.robado?.fue ?? 0) > 0 && fue <= FUE_DESMAYO; // sin pérdida alguna, una FUE base baja no tumba a nadie
    const caido = p.condiciones.includes(SIN_FUERZAS);
    if (total > antes) out.push(`💪 ${p.nombre} pierde Fuerza: ${rotulo(p)}.`);
    else if (total < antes) out.push(total ? `💪 ${p.nombre} recupera algo de Fuerza: ${rotulo(p)}.` : `💪 ${p.nombre} recupera toda la Fuerza perdida (FUE ${fue}).`);
    if (sinFuerzas && !caido) {
      p.condiciones.push(SIN_FUERZAS);
      p.furia = undefined; // inconsciente, la furia se apaga
      out.push(`⚠ ${p.nombre} cae inconsciente (sin fuerzas): FUE ${fue}. No muere ni hace salvaciones contra muerte por esto; despierta al pasar de ${FUE_DESMAYO}.`);
    } else if (!sinFuerzas && caido) {
      p.condiciones = p.condiciones.filter((c) => c !== SIN_FUERZAS);
      out.push(`${p.nombre} recupera las fuerzas (FUE ${fue})${p.condiciones.some((c) => /inconsciente|dormid/i.test(c)) || p.pv <= 0 ? ", pero sigue sin sentido por otra causa" : " y despierta"}.`);
    } else if (total > antes && !caido && fue <= FUE_DESMAYO + 2) out.push(`⚠ ${p.nombre} está a ${fue - FUE_DESMAYO} punto(s) de caer sin fuerzas.`);
    if (total) p.merma_vista = total; else delete p.merma_vista;
  }
  return out;
}

/** Texto de la versión 1 (partidas empezadas con ella). */
export const REGLAS_FUERZA_1 = `## Fuerza mermada (solo partidas nuevas, \`reglas_fuerza\`; la lleva el motor)
- Es TEMPORAL y no toca la puntuación base: la ficha dice «FUE 16 → 13 (causas)» y todo (ataque, daño, Atletismo, salvaciones de FUE, maniobras, requisitos) usa la efectiva. Al pasar dano en atacar, usa el modificador de la FUE efectiva.
- Pérdidas: hemorragia, 1 punto cada 3 asaltos sangrando (tope ${TOPE_HEMORRAGIA}); «debilitado», 1 cada vez que se sufre (no dos en el mismo asalto); famélico y deshidratado, 1 por día completo en cada estado; enfermedad grave ${MERMA_ENFERMEDAD.grave} y crítica ${MERMA_ENFERMEDAD.critica} mientras dure; lo que drene fuerza (Robar esencia de Vaerth, con sus propias reglas, ya cuenta para el límite). La furia del Berserker (la que contiene la sangre) y la Sangre fría del Flagelante evitan la pérdida por sangrado.
- Con FUE efectiva ${FUE_DESMAYO} o menos (habiendo perdido algo): «${SIN_FUERZAS}». No muere ni hace salvaciones contra muerte; despierta al pasar de ${FUE_DESMAYO}.
- Recuperación: cortar la hemorragia no devuelve nada; descanso corto +1; descanso largo todo, salvo lo de un hambre o sed que sigan; la de enfermedad, al curarse; sangrando no se recupera. La magia y las curas de estado NO devuelven Fuerza.
- Solo personajes jugadores: ni criaturas, ni PNJ, ni invocados.`;

export const REGLAS_FUERZA = `## Fuerza mermada (solo partidas nuevas, \`reglas_fuerza\`; la lleva el motor)
- Es TEMPORAL y no toca la puntuación base: la ficha dice «FUE 16 → 13 (causas)» y todo (ataque, daño, Atletismo, salvaciones de FUE, maniobras, requisitos) usa la efectiva. Al pasar dano en atacar, usa el modificador de la FUE efectiva.
- REGLA ÚNICA: toda pérdida va ligada a un estado visible en la ficha y vuelve ENTERA en cuanto ese estado se quita, sea como sea (vendaje, Medicina, curación, vial, cuidados, descanso, comer o beber, curar la enfermedad, condicion quitar, fin de su duración o del combate). No devuelvas Fuerza a mano: quita el estado.
- Pérdidas: hemorragia, 1 punto cada 3 asaltos sangrando (tope ${TOPE_HEMORRAGIA}); «debilitado», 1 mientras dure (renovarlo no suma); famélico y deshidratado, 1 por día completo en cada estado; enfermedad grave ${MERMA_ENFERMEDAD.grave} y crítica ${MERMA_ENFERMEDAD.critica}; «fuerza drenada», los puntos drenados. La Fuerza nunca baja de 1. La furia del Berserker (la que contiene la sangre) y la Sangre fría del Flagelante evitan la pérdida por sangrado.
- Drenaje (lo aplica el programa en atacar, no lo apliques tú): Banshee del Velo (Toque marchito), Lich (Toque gélido) y Wendigo (Mordisco), 1d4; Ghul de las fosas (Mordisco), 1. Salvación de CON al herir; una vez por asalto por víctima. «fuerza drenada» acaba con un descanso largo, la Esencia Clara o los Cuidados de estado.
- Con FUE efectiva ${FUE_DESMAYO} o menos (habiendo perdido algo): «${SIN_FUERZAS}». No muere ni hace salvaciones contra muerte; despierta al pasar de ${FUE_DESMAYO}.
- Descansos: el largo quita los estados de siempre (y «fuerza drenada»), y con ellos su merma; el corto devuelve 1 punto del drenaje que siga. Sangrando no se recupera nada descansando.
- Solo personajes jugadores: ni criaturas, ni PNJ, ni invocados.`;
