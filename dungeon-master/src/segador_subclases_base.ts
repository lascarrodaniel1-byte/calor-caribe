// Subclases del Segador de Neter (docs/SEGADOR_SUBCLASES.md, BALANCE §50; decisión del usuario). Parte sin dependencias de la mecánica (la usan la ficha, la CA, el combate y los recursos).
//
// INTERRUPTOR: `reglas_segador` en versión 2 o más (solo lo escribe `nuevaPartida`; el personaje lo copia al crearse). Con la versión 1 (partidas creadas antes de las
// subclases) y sin el campo, no existe nada de esto: no se puede elegir y todas las funciones de aquí devuelven «nada».
//
// NIVELES. Los rasgos llegan en los niveles REALES 3, 6, 10 y 14: NIVEL_SUBCLASE (3, la excepción ya documentada), nvl(4), nvl(8) y nvl(12).
import type { Personaje } from "./estado.js";
import { nvl } from "./niveles.js";
import { NIVEL_SUBCLASE } from "./subclases_flagelante_base.js";

/** Versión de `reglas_segador` a partir de la cual hay subclases. */
export const VERSION_SEGADOR_SUBCLASES = 2;
/** Versión desde la que el Acreedor traspasa menos Deuda por combate: las partidas de la versión 2 conservan su tope. */
export const VERSION_SEGADOR_TRASPASO = 3;
/** Versión desde la que «Que pague la marca» hace menos daño (BALANCE §53): las partidas de las versiones 2 y 3 conservan el suyo. */
export const VERSION_SEGADOR_NV17 = 4;

export type IdSubSegador = "filo" | "sembrador" | "pastor" | "acreedor";
export const NOMBRES_SUB_SEGADOR: Record<IdSubSegador, string> = { filo: "Filo de la siega", sembrador: "Sembrador", pastor: "Pastor de sombras", acreedor: "Acreedor" };
const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

export function buscarSubSegador(texto: string | undefined): IdSubSegador | undefined {
  const t = sinTildes(texto ?? "");
  if (!t) return undefined;
  if (/filo/.test(t)) return "filo";
  if (/sembr/.test(t)) return "sembrador";
  if (/pastor|sombras/.test(t)) return "pastor";
  if (/acreedor/.test(t)) return "acreedor";
  return undefined;
}

type ConSub = Pick<Personaje, "clase" | "nivel"> & { reglas_segador?: number; subclase?: string };
const conReglas = (p: ConSub): boolean => p.clase === "Segador" && (p.reglas_segador ?? 0) >= VERSION_SEGADOR_SUBCLASES;
export const puedeElegirSubSegador = (p: ConSub): boolean => conReglas(p) && p.nivel >= NIVEL_SUBCLASE;
export const subSegadorDe = (p: ConSub): IdSubSegador | undefined => (puedeElegirSubSegador(p) ? buscarSubSegador(p.subclase) : undefined);
/** Rango por nivel: 1 (nivel real 3), 2 (6), 3 (10), 4 (14); 0 sin subclase. */
export const rangoSeg = (p: ConSub): 0 | 1 | 2 | 3 | 4 => (!subSegadorDe(p) ? 0 : p.nivel >= nvl(12) ? 4 : p.nivel >= nvl(8) ? 3 : p.nivel >= nvl(4) ? 2 : 1);
/** ¿Es de esa subclase y tiene al menos ese rango? */
export const esSub = (p: ConSub, id: IdSubSegador, rango = 1): boolean => subSegadorDe(p) === id && rangoSeg(p) >= rango;

// ------------------------------------------------------------------ cifras (BALANCE §50; propuesta a confirmar). El simulador puede probar otras.
export const AJUSTE_SUB_SEGADOR = {
  /** Filo: alcance del segundo golpe y de la Cosecha total (m), bono de CA y natural desde el que es crítico contra un herido. */
  alcance: 3, caFilo: 1, criticoFilo: 19,
  /** Sembrador: radio de las raíces (rango 1 y rango 3) y alcance de la cura compartida. */
  raices: [3, 6], alcanceSavia: 9,
  /** Pastor: la sombra por rango (PV = pvBase + nivel). */
  sombra: { pvBase: 4, ca: [10, 10, 11, 12], bono: [2, 3, 4, 5], dano: ["1d4", "1d4", "1d6", "1d8"] },
  /** Acreedor: bono al daño de guadaña por Deuda (umbrales), traspaso (por vez y por combate) y lo que sufre la marca cuando paga el cobro. */
  deudaBono: [[5, 1], [10, 2], [13, 3]] as [number, number][], traspaso: 3, topeTraspaso: 3, topeTraspasoV2: 6, cobroMarca: "1d6", cobroMarcaV3: "4d6",
};

/** Cuánta Deuda puede traspasar el Acreedor en un combate, según la versión de su partida. */
export const topeTraspaso = (p: { reglas_segador?: number }): number => ((p.reglas_segador ?? 0) >= VERSION_SEGADOR_TRASPASO ? AJUSTE_SUB_SEGADOR.topeTraspaso : AJUSTE_SUB_SEGADOR.topeTraspasoV2);
/** Un texto (ayuda o reglas) escrito con el tope actual, con el de la partida de `p`. */
export const conTopeTraspaso = (p: { reglas_segador?: number }, texto: string): string =>
  texto.replace(`Hasta ${AJUSTE_SUB_SEGADOR.topeTraspaso} por combate`, `Hasta ${topeTraspaso(p)} por combate`).replace(`${AJUSTE_SUB_SEGADOR.topeTraspaso} puntos por combate`, `${topeTraspaso(p)} puntos por combate`);

/** Lo que sufre la marca cuando paga el cobro, según la versión de la partida. */
export const cobroMarca = (p: { reglas_segador?: number }): string => ((p.reglas_segador ?? 0) >= VERSION_SEGADOR_NV17 ? AJUSTE_SUB_SEGADOR.cobroMarca : AJUSTE_SUB_SEGADOR.cobroMarcaV3);
/** Un texto (ayuda o reglas) escrito con las cifras actuales, con las de la partida de `p`: tope de traspaso y daño a la marca. */
export const conCifrasSegador = (p: { reglas_segador?: number }, texto: string): string =>
  conTopeTraspaso(p, texto).replace(`(${AJUSTE_SUB_SEGADOR.cobroMarca} necrótico`, `(${cobroMarca(p)} necrótico`);

/** +1 CA del Filo de la siega (rango 2): empuñando la guadaña. La armadura media o pesada la comprueba la CA (manos.ts). */
export const guadanaEnMano = (p: { manos?: { principal?: string } }): boolean => /guada[ñn]a de neter/i.test(p.manos?.principal ?? "");
/** Crítico desde 19 (Filo, rango 3); el que llama comprueba que el golpe es de guadaña y que el blanco está herido (bajo la mitad de sus PV). */
export const criticoFilo = (p: ConSub): number => (esSub(p, "filo", 3) ? AJUSTE_SUB_SEGADOR.criticoFilo : 20);
/** Acreedor (rango 3): bono al daño de guadaña según su Deuda. */
export function bonoDeudaAfilada(p: ConSub & { deuda?: number }): number {
  if (!esSub(p, "acreedor", 3)) return 0;
  return AJUSTE_SUB_SEGADOR.deudaBono.reduce((b, [desde, v]) => ((p.deuda ?? 0) >= desde ? v : b), 0);
}

// ------------------------------------------------------------------ texto
/** Los rasgos de cada subclase, por rango. Los nombres son las entradas pulsables de la ficha (AYUDA_SUB_SEGADOR). */
export const RASGOS_SUB_SEGADOR: Record<IdSubSegador, readonly [string, string, string, string]> = {
  filo: ["Segada sin pausa", "Guardia del filo", "Siega de heridos", "Cosecha total"],
  sembrador: ["Raíces de Neter", "Savia compartida", "Campo sembrado", "Raíz de vida"],
  pastor: ["Sombra del caído", "Sombra que distrae", "Ojos de la sombra", "Alma para la sombra"],
  acreedor: ["Marca del acreedor", "Traspasar la deuda", "Deuda afilada", "Que pague la marca"],
};

export function textoSubSegador(p: ConSub): string {
  const id = subSegadorDe(p);
  if (!id) return puedeElegirSubSegador(p) ? `  🌀 Subclase: aún sin elegir (${Object.values(NOMBRES_SUB_SEGADOR).join(", ")}): el DM la fija con modificar_personaje {subclase}, una sola vez` : "";
  const r = rangoSeg(p);
  return `  🌀 Subclase ${NOMBRES_SUB_SEGADOR[id]} (rango ${r}/4): ${RASGOS_SUB_SEGADOR[id].slice(0, r).join(" · ")}`;
}

export const AYUDA_SUB_SEGADOR: Record<string, string> = {
  "Filo de la siega": "Subclase de daño cuerpo a cuerpo con la guadaña.",
  "Sembrador": "Subclase de control y curación: Neter fue dios de las cosechas.",
  "Pastor de sombras": "Subclase con un espíritu aliado: la sombra de un caído.",
  "Acreedor": "Subclase de riesgo y maldiciones: cobra la deuda a quien marca.",
  "Segada sin pausa": "Si matas con la guadaña, das otro golpe con ella a un enemigo a 3 m. 1 vez por asalto.",
  "Guardia del filo": "+1 a la CA mientras empuñas la guadaña y no llevas armadura media ni pesada.",
  "Siega de heridos": "Con la guadaña haces crítico con 19-20 contra quien está por debajo de la mitad de sus PV.",
  "Cosecha total": "Un golpe de guadaña a cada enemigo a 3 m, en lugar de tu acción de atacar. 1 vez por descanso largo; al entrar en el Avatar lo haces sin gastarlo.",
  "Raíces de Neter": "Donde muere un enemigo bajo tu guadaña o tu Descarga brotan raíces (3 m): quien falle una salvación de FUE queda retenido un turno. 1 vez por asalto.",
  "Savia compartida": "Cuando quemas un alma para curarte, un aliado recupera lo mismo. Desde aquí puedes quemar almas para curar.",
  "Campo sembrado": "Tus raíces cubren 6 m y ya no atrapan a tus aliados.",
  "Raíz de vida": "Un aliado que cae a 0 PV se queda en 1. 1 vez por descanso largo.",
  "Sombra del caído": "Acción adicional: la sombra de un caído lucha a tu lado (una a la vez, una vez por combate). La ordenas con tu acción adicional.",
  "Sombra que distrae": "1 vez por asalto la sombra distrae: el siguiente ataque de un aliado tiene ventaja.",
  "Ojos de la sombra": "Ves y oyes por tu sombra hasta 100 m; fuera de combate puedes enviarla a mirar.",
  "Alma para la sombra": "Al quemar un alma, tu sombra recupera todos sus PV, o vuelve si había caído.",
  "Marca del acreedor": "Acción adicional: marcas a un enemigo (uno a la vez). Si muere, paga el doble de Deuda.",
  "Traspasar la deuda": "1 vez por asalto pasas hasta 3 de tu Deuda a la marca, que sufre ese daño necrótico. Hasta 3 por combate.",
  "Deuda afilada": "Cuanta más Deuda, más daño con la guadaña: +1 (5), +2 (10), +3 (13).",
  "Que pague la marca": "Cuando Neter va a cobrar, la marca paga en tu lugar (1d6 necrótico). 1 vez por descanso largo.",
};

export const REGLAS_SUBCLASES_SEGADOR = `## Subclases del Segador (solo si su ficha habla de subclase; el DM la fija con modificar_personaje {nombre, subclase} desde el nivel 3, UNA vez y no se cambia; cifras a confirmar)
- Rasgos en los niveles 3, 6, 10 y 14. CD de salvación: 8 + competencia + CAR. La ficha muestra los usos.
- FILO DE LA SIEGA: (3) si mata con la guadaña, otro golpe con ella a un enemigo a 3 m, 1 por asalto (lo resuelve atacar solo). (6) +1 CA con la guadaña empuñada y sin armadura media ni pesada. (10) crítico 19-20 con la guadaña contra quien está bajo la mitad de sus PV. (14) Cosecha total: un golpe a cada enemigo a 3 m en lugar de su acción de atacar, usar_recurso {recurso: "Cosecha total"}, 1 por descanso largo; al entrar en el Avatar de la cosecha ocurre solo y gratis.
- SEMBRADOR: (3) donde muere un enemigo bajo su guadaña o Descarga brotan raíces a 3 m: quien falle FUE queda retenido hasta el final de su siguiente turno (también aliados), 1 por asalto. (6) puede quemar un alma para curar ya a este nivel y un aliado a 9 m recupera lo mismo (usar_recurso {recurso: "Quemar un alma", opcion: "curar", objetivos: [aliado]}; sin aliado, el más herido). (10) raíces de 6 m que no tocan a los aliados. (14) un aliado que cae a 0 PV queda en 1, 1 por descanso largo (solo).
- PASTOR DE SOMBRAS: (3) usar_recurso {recurso: "Sombra del caído"} (acción adicional, en combate): PNJ aliado muy débil y sin magia, una a la vez y una vez por combate; se ordena con atacar {atacante: "Sombra de X", objetivo} (acción adicional del Segador) y se borra al terminar el combate. (6) usar_recurso {recurso: "Sombra que distrae", objetivo: aliado}: su siguiente ataque tiene ventaja, 1 por asalto. (10) ve y oye por la sombra hasta 100 m; fuera de combate puede enviarla (usar_recurso {recurso: "Ojos de la sombra", objetivo: lugar}): cuéntale lo que percibe. (14) al quemar un alma la sombra recupera todos sus PV, o vuelve si había caído.
- ACREEDOR: (3) usar_recurso {recurso: "Marca del acreedor", objetivo} (acción adicional, en combate, uno a la vez): muera como muera la marca, paga el doble de Deuda. (6) usar_recurso {recurso: "Traspasar la deuda", opcion: 1-3}: la Deuda pasa a la marca como daño necrótico, 1 por asalto y 3 puntos por combate. (10) +1/+2/+3 al daño de guadaña con Deuda 5/10/13. (14) cuando Neter cobra, la marca paga en su lugar (1d6 necrótico y la Deuda baja 5), 1 por descanso largo.`;
