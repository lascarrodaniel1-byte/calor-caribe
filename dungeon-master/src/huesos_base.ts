// Huesos de dioses con función (docs/HUESOS.md). INTERRUPTOR POR PARTIDA `reglas_huesos` (solo `nuevaPartida()` lo escribe). Datos y funciones puras, sin
// dependencias del motor: las usan reglas.ts, rasgos.ts, degollador_base.ts, combate.ts, muerte.ts, pruebas.ts y estado.ts. Las acciones, en huesos.ts.
// SECRETO DEL DM: custodios, sitio de las piezas, guardianes y rival. Nunca en avisos, códice, bestiario, guía ni textos del jugador.

import type { IdDios } from "./dioses_base.js";

/** 1: astillas del sol, de la luna o sin nombre. 2 (nuevas): de cualquiera de los diez dioses o sin nombre. */
export const VERSION_REGLAS_HUESOS = 2;
export const reglasHuesos = (x?: { reglas_huesos?: number }): boolean => (x?.reglas_huesos ?? 0) >= 1;
export const astillasDeNueve = (x?: { reglas_huesos?: number }): boolean => (x?.reglas_huesos ?? 0) >= 2;

/** La única línea que añade el catálogo de acciones (partidas con la regla). */
export const LINEA_CATALOGO_HUESOS = '- usar_recurso, huesos de dioses: recurso "Astilla" (opcion repetir|golpe|levantar|examinar|engarzar|quitar) o "Hueso mayor". Antes, consultar_reglas {tema: "huesos"}.';

/** De quién es el Hueso Mayor, como se dice en público. Quién es (dioses_base.ts, OLVIDADO) es secreto del DM. */
export const DIOS_HUESO = "un dios del que nadie recuerda el nombre";

export const ASTILLA = "Astilla de hueso de dios";
export const PATRON_ASTILLA = /astillas? de hueso de dios/i;
/** Lo que se quema: dado extra del golpe. */
export const DADO_QUEMA = "2d6";
export const DADO_SOL = "1d4";
export const MAX_ENGASTES = 2;
export const HORAS_ENGASTE = 4;
export const HORAS_ENGASTE_HERRERO = 8;
/** Días que tarda el rival en dar cada paso; al tercero se hace con una pieza. */
export const DIAS_PASO_RIVAL = 20;
export const TOPE_RASTRO = 8;
/** Cuánto empuja cada punto de rastro el peso de los encuentros de gente que busca huesos. */
export const EMPUJE_RASTRO = 0.35;
/** Probabilidad (%) de que un encuentro sea una bestia suelta tocada por el hueso, con una astilla dentro (solo desde NIVEL_MINIMO_GUARDIAN). */
export const PROB_BESTIA_SUELTA = 2;
/** % de que un botín peleado o hallado traiga una astilla (+4 por punto de peligro sobre 1). */
export const PROB_ASTILLA = 10;
/** Los guardianes nunca son más flojos que los de este nivel: por debajo, «huid y volved». */
export const NIVEL_MINIMO_GUARDIAN = 5;

/** «sol» es Ka'i, «luna» Kashi y «nombre» el dios sin nombre (ids de la versión 1); los demás, solo desde la 2. */
export type Dios = "sol" | "luna" | "nombre" | Exclude<IdDios, "kai" | "kashi">;
export interface Engaste { objeto: string; dios: Dios; /** Solo «sin nombre»: fila de la tabla (1-6). */ efecto?: number }

export const NOMBRE_DIOS: Record<Dios, string> = {
  sol: "del sol (Ka'i)", luna: "de la luna (atribuida a Kashi)", nombre: "de un dios sin nombre",
  aesir: "de Æsir", haema: "de Haema", neter: "atribuida a Neter", sehra: "de Sehra", zhal: "de Zhal", yorr: "de Yorr", durn: "de Durn", velia: "de Velia",
};
/** Daño que quita Zhal a los golpes de no-muertos y Durn a los golpes físicos; PV de más por dado de golpe (Neter). */
export const PROTEGE_ZHAL = 2;
export const DADO_AESIR = "1";
export const PROTEGE_DURN = 1;
export const CURA_NETER = 2;
export const TEXTO_DIOS: Record<Exclude<Dios, "nombre">, string> = {
  sol: `da luz; +${DADO_SOL} radiante a no-muertos`,
  luna: "ves en la oscuridad; ventaja contra el miedo",
  aesir: `+${DADO_AESIR} de daño cuerpo a cuerpo contra quien tiene más PV máximos que tú`,
  haema: `por debajo de la mitad de tus PV, +${DADO_SOL} necrótico en cada golpe`,
  neter: `+${CURA_NETER} PV por cada dado de golpe que gastes`,
  sehra: "ventaja en las salvaciones contra muerte",
  zhal: `−${PROTEGE_ZHAL} al daño de los golpes de no-muertos`,
  yorr: "aguantas el frío (clima) y −2 al daño de frío",
  durn: `por debajo de la mitad de tus PV, −${PROTEGE_DURN} al daño cortante, perforante y contundente`,
  velia: "ventaja contra hechizos de la mente, sueño y olvido",
};
export const EFECTOS_SIN_NOMBRE: { nombre: string; texto: string; malo?: boolean }[] = [
  { nombre: "Brasa dormida", texto: "−2 al daño de fuego que recibes" },
  { nombre: "Escarcha quieta", texto: "−2 al daño de frío que recibes" },
  { nombre: "Latido terco", texto: "ventaja en las salvaciones contra muerte" },
  { nombre: "Pulso firme", texto: "+1 a tus salvaciones de CON" },
  { nombre: "Miedo ajeno", texto: "desventaja en las salvaciones contra el miedo", malo: true },
  { nombre: "Susurros", texto: "−1 a tus salvaciones de SAB", malo: true },
];

type ConHuesos = { inventario: readonly string[]; hueso?: Engaste[] };
export const limpiaObjeto = (t: string): string => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\[o\d+\]/g, "").replace(/\s*\(\d+\)\s*$/, "").trim();
/** Los engastes que valen ahora (el objeto sigue en el inventario). */
export const engastes = (p: ConHuesos): Engaste[] => (p.hueso ?? []).filter((e) => p.inventario.some((x) => limpiaObjeto(x).includes(e.objeto)));
export const conDios = (p: ConHuesos, d: Dios): boolean => engastes(p).some((e) => e.dios === d);
export const tieneSol = (p: ConHuesos): boolean => conDios(p, "sol");
export const tieneLuna = (p: ConHuesos): boolean => conDios(p, "luna");
/** ¿Lleva el efecto n (1-6) de una astilla sin nombre? */
export const efectoSinNombre = (p: ConHuesos, n: number): boolean => engastes(p).some((e) => e.dios === "nombre" && e.efecto === n);
/** Con dos a la vez «oye cosas que no son suyas». */
export const oyeVoces = (p: ConHuesos): boolean => engastes(p).length >= 2;
export const PENA_VOCES = 2;
/** Lo que los engastes suman o restan a una salvación. */
export const bonoHuesoSalvacion = (p: ConHuesos, atributo: string): number =>
  (atributo === "con" && efectoSinNombre(p, 4) ? 1 : 0) - (atributo === "sab" && efectoSinNombre(p, 6) ? 1 : 0) - (atributo === "sab" && oyeVoces(p) ? PENA_VOCES : 0);

export function textoEngaste(e: Engaste): string {
  if (e.dios !== "nombre") return `Astilla ${NOMBRE_DIOS[e.dios]} en ${e.objeto}: ${TEXTO_DIOS[e.dios]}`;
  const x = EFECTOS_SIN_NOMBRE[(e.efecto ?? 1) - 1]!;
  return `Astilla ${NOMBRE_DIOS.nombre} en ${e.objeto}: ${x.nombre}, ${x.texto}`;
}
/** Línea de la ficha ("" si no lleva nada). */
export function textoHuesos(p: ConHuesos & { hueso_golpe?: boolean }): string {
  const l = engastes(p).map(textoEngaste);
  if (oyeVoces(p)) l.push(`oyes cosas que no son tuyas: −${PENA_VOCES} a salvaciones de SAB y a Percepción hasta que te quites una`);
  if (p.hueso_golpe) l.push(`astilla encendida: tu próximo golpe que acierte es mágico y suma ${DADO_QUEMA} radiante`);
  return l.length ? `  🦴 Huesos: ${l.join(" · ")}` : "";
}

// ---------------------------------------------------------------- el hueso mayor

export type TierraHueso = "Velmora" | "Califato" | "Skandia";
export const TIERRAS: TierraHueso[] = ["Velmora", "Califato", "Skandia"];
export const itemPieza = (t: TierraHueso): string => `Pieza del Hueso Mayor (${t})`;

/** Lo que el hueso ha hecho a su alrededor. `bestia`: una criatura del bestiario tocada; `nacido`: un monstruo que no existiría sin él; `sitio`: peligro sin combate. */
export interface Guardian {
  clase: "bestia" | "nacido" | "sitio";
  /** Nombre en el bestiario (bestia) o en NACIDOS (nacido). */
  criatura?: string;
  texto: string;
  /** Ajuste de PV medido (BALANCE §58): cada ficha pega y aguanta distinto. */
  aguante?: number;
}
export interface Custodio {
  id: string;
  tierra: TierraHueso;
  quien: string;
  /** Región o lugar fijo del mapa (mapa.ts). */
  lugar: string;
  sitio: string;
  cree: string;
  porque: string;
  si: string;
  caminos: string[];
  pista: string;
  /** Sin él, el custodio es puramente social (la excepción). */
  guardian?: Guardian;
}

export const CUSTODIOS: Custodio[] = [
  // ---- Velmora
  { id: "silencio", tierra: "Velmora", quien: "La aldea de Umbral y su anciana Orsa", lugar: "El Bosque de Velo Rojo", sitio: "bajo una losa en el centro de la plaza",
    cree: "El diente de la Santa Callada, que hace callar al bosque de noche.", porque: "Desde que la enterraron, las voces del bosque no llaman a los niños por su nombre. Orsa perdió dos antes.",
    si: "La primera noche las voces vuelven y un niño sale descalzo hacia los árboles.",
    caminos: ["Cercar la aldea con sal de Zhal (diez sacos) y enseñarles el rito: las voces no cruzan y Orsa la entrega ella misma", "Cazar lo que imita las voces en el bosque: sin ello, la losa ya no hace falta", "Robarla de noche: fácil, y el grupo lo sabrá cuando oigan llamar al niño"],
    pista: "Hay una aldea del Velo Rojo donde de noche no se oye nada, ni siquiera lo que debería.",
    guardian: { clase: "bestia", criatura: "Leshen", aguante: 0.9, texto: "Un leshen que creció sobre la losa protege la aldea: mata a lo que la amenaza y nunca a los suyos. Matarlo la deja indefensa. Se aparta si se le ofrece otro corazón para su bosque (un retoño plantado con una astilla) o si la aldea se lo pide. Sacada la pieza, en un mes vuelve a ser un leshen corriente y se hunde en el bosque." } },
  { id: "noble", tierra: "Velmora", quien: "Don Aubrec Vantier, noble arruinado", lugar: "Aldenmar", sitio: "de pomo en su bastón, en la casa Vantier",
    cree: "Marfil del abuelo que le da suerte a las cartas. No tiene ni idea de lo que es.", porque: "Es lo último que su prestamista acepta como aval; si desaparece, la deuda cae sobre su hija Elin, prometida a la fuerza.",
    si: "El prestamista se cobra con Elin antes de fin de mes.",
    caminos: ["Pagar o renegociar la deuda (600 po, o tener algo sucio del prestamista): Aubrec regala el bastón", "Ganárselo a las cartas en su mesa del jueves; perderlo le empuja a apostar a la hija, y se puede parar ahí", "Sacar a Elin de Aldenmar con ella de acuerdo: entonces el bastón puede robarse sin que pague nadie"],
    pista: "En Aldenmar, un noble sin blanca lleva meses sin perder una mano de cartas." },
  { id: "relicario", tierra: "Velmora", quien: "El hermano Osric, archivero de la Llama Gris", lugar: "Aldenmar", sitio: "en un relicario sellado en la cripta de la catedral",
    cree: "Una reliquia prohibida que debe seguir cerrada; sospecha qué es y le da miedo.", porque: "Cada luna pasan lista. Si falta, queman al que estaba de guardia: la novicia Mila, que no sabe nada.",
    si: "Mila arde en la plaza a la semana siguiente.",
    caminos: ["Dar el cambiazo: una réplica tallada con una astilla dentro pasa la lista", "Negociar con Osric: quiere sus diarios incautados y salir vivo de Aldenmar, y puede llevarse a Mila", "Ganarse un traslado oficial con sello resolviendo un caso para la Inquisición; a cambio se quedan con el nombre del grupo"],
    pista: "Un archivero de la catedral pregunta, en voz muy baja, quién sabe falsificar huesos.",
    guardian: { clase: "sitio", texto: "En la cripta los muertos no se están quietos: los huesos de los nichos giran hacia quien entra y agarran tobillos (salvación de DES CD 12 o retenido un asalto; SAB CD 12 o asustado). No matan: retienen hasta que llega la guardia. Cantarles el rito de sal y fuego nicho a nicho los calma. Sacada la pieza, se quedan quietos para siempre." } },
  { id: "mantícora", tierra: "Velmora", quien: "Una mantícora que habla y su cría enferma", lugar: "La Marca Hueca", sitio: "en su cubil, entre las patas de la cría",
    cree: "Una piedra tibia que mantiene viva a su hija pequeña.", porque: "La cría respira porque duerme pegada a ella. No hay nada que la madre no haga.",
    si: "La cría muere antes del amanecer y la madre caza gente en los caminos hasta que la maten.",
    caminos: ["Curar a la cría (hierbas, un Barbero o un Druida, medicina CD 15 durante tres días): la madre paga con la piedra", "Ganarla a los acertijos: apuesta la piedra contra un recuerdo del jugador", "Matarlas a las dos: se puede, y la cría pregunta por su madre"],
    pista: "Dicen que la mantícora de la Marca ya no juega con los viajeros: les pregunta si saben curar.",
    guardian: { clase: "bestia", criatura: "Mantícora", aguante: 0.95, texto: "La madre lleva años durmiendo junto a la pieza: le brilla la sangre bajo la piel. Curada la cría, deja pasar sin luchar; también se la aleja con la cría (se muda si le dan un cubil mejor). Sacada la pieza, la luz se le apaga en una semana." } },
  { id: "forja", tierra: "Velmora", quien: "El clan Barbahollín y su forjadora Dagna", lugar: "Karak-Dûm", sitio: "en el fondo de la forja grande",
    cree: "La piedra viva del primer martillo: por ella el fuego no se apaga.", porque: "La ley de Karak quita galería y nombre al clan que deja morir su forja. Son cuarenta, con niños.",
    si: "La forja se apaga esa noche y el clan sale al camino en invierno.",
    caminos: ["Bajar a la galería cegada y devolverles la veta de fuego antiguo: la forja arde sola y Dagna entrega la piedra", "Retar al clan a una prueba de forja delante del consejo (un Enano con runa de fuego tiene ventaja)", "Cambiarla por el nombre limpio: quien acusó al clan de fraude mintió, y probarlo vale más que la piedra"],
    pista: "Hay una forja en Karak-Dûm que nadie ha visto apagada ni ha visto alimentar.",
    guardian: { clase: "bestia", criatura: "Elemental de fuego", aguante: 0.8, texto: "El fuego de la forja ha despertado: es un elemental que brilla desde dentro y ataca a quien mete la mano. Con agua o sal se le reduce; obedece a Dagna mientras ella martillea. Sacada la pieza, mengua hasta ser una brasa corriente." } },
  { id: "hospital", tierra: "Velmora", quien: "La madre Sabel, de las Hermanas de la Sutura", lugar: "Las Ciénagas de Hollín", sitio: "cosida bajo la mesa del lazareto",
    cree: "Un hueso que aguanta las suturas que no deberían aguantar.", porque: "Seis enfermos siguen vivos encima de esa mesa. Uno es un niño.",
    si: "Los seis empeoran en horas; sin otra cosa, mueren en dos días.",
    caminos: ["Traer a un cirujano de verdad y remedio caro para que los seis sanen sin ella", "Esperar tres semanas a que se levanten: Sabel la promete y cumple, pero el rival no espera", "Dejarle dos astillas en su lugar: sostienen a cuatro; decidir qué hacer con los otros dos"],
    pista: "En un lazareto de las Ciénagas sobreviven heridos que en otro sitio ya estarían en la pira.",
    guardian: { clase: "nacido", criatura: "La Cosida", aguante: 1.2, texto: "Lo que la mesa cosió de más: los miembros amputados se han unido en una sola cosa que vive en el sótano y vuelve de noche a proteger la mesa. Sabel la calma cantando; no ataca a quien lleva a un enfermo en brazos. Sacada la pieza, se deshace en paz." } },
  // ---- Califato (en Zhal los muertos no se alzan)
  { id: "pozo", tierra: "Califato", quien: "Nasrin, maestra de las aguadoras", lugar: "El oasis del Califato", sitio: "encajada en la boca de manantial del pozo viejo",
    cree: "La piedra que llama al agua.", porque: "El pozo mana mientras siga dentro, y es el único del barrio de los salineros, que no pueden pagar otra agua.",
    si: "El pozo se seca en un día; la gente del barrio se vende por un odre.",
    caminos: ["Desatascar el viejo canal subterráneo bajo las dunas: el agua vuelve sin hueso", "Comprar para el barrio un derecho de agua (caro, o con un favor grande)", "Sacarla de noche: se puede, y a la mañana la cola del agua llega hasta los esclavistas"],
    pista: "En el oasis hay un pozo que no baja ni en plena sequía, y sus aguadoras no dejan mirar dentro.",
    guardian: { clase: "nacido", criatura: "El Aguador de Sal", aguante: 0.86, texto: "Las ofrendas echadas al pozo (dátiles, monedas, cintas, sal) se han levantado con forma de aguador y defienden el brocal. Se detiene ante quien ofrece agua de su propio odre y ante una aguadora. Sacada la pieza, se desmorona en sus ofrendas." } },
  { id: "caravana", tierra: "Califato", quien: "Yusra, guía de una caravana de sal", lugar: "Dunas de huesos", sitio: "colgada de su cuello",
    cree: "El hueso de la suerte de su madre: con él nunca ha perdido un camello en una tormenta.", porque: "Juró llevar esta caravana entera hasta el puerto; veinte arrieros confían en que la piedra la avisa.",
    si: "La siguiente tormenta la coge a ciegas y se entierra media caravana.",
    caminos: ["Escoltarla hasta el Puerto de las Salinas: al cumplir el juramento, la regala", "Cambiársela por algo que guíe igual de bien (un halcón, un mapa de pozos, un djinn en deuda)", "Ganarla en una carrera de camellos; si pierde, la da, y el grupo sabe que salen sin ella"],
    pista: "Una guía de caravanas presume de no haberse perdido jamás; cuentan que su collar tiembla antes que el viento.",
    guardian: { clase: "sitio", texto: "La arena la sigue: quien se la arranca a quien la lleva queda dentro de un muro de tormenta que camina con la pieza (cada hora, CON CD 14 o un nivel de agotamiento; no se sale andando). Solo se calma cuando la pieza cambia de manos de buen grado. Regalada, no pasa nada." } },
  { id: "subasta", tierra: "Califato", quien: "Marwan el Tasador, subastador sin licencia", lugar: "Mercado negro del Califato", sitio: "en el lote final de la subasta de luna nueva",
    cree: "Sabe que es un hueso raro, no cuál; quiere venderlo antes de que se lo pregunten.", porque: "El comprador ya apalabrado paga con la libertad de su hermano.",
    si: "Si la roban, Marwan salda la deuda vendiendo a la familia de cautivos que guarda para esa noche.",
    caminos: ["Pujar: con lo mismo se compra el hueso o se libera a la familia; reunir para ambos exige otro trabajo", "Denunciarlo a la aduana con su libro de cuentas: caen Marwan y la subasta, y hay que sacar pieza y cautivos en la redada", "Robar pieza y llaves a la vez, con un plan que no deje atrás a nadie"],
    pista: "En el mercado sin licencia anuncian para la luna nueva un hueso que nadie sabe tasar." },
  { id: "cazadores", tierra: "Califato", quien: "El maestro Idris, de los Cazadores de Brujas del oficio original", lugar: "Ciudad amurallada del Califato", sitio: "colgada como plomada en su sala de rastreo",
    cree: "La aguja que señala la nigromancia.", porque: "Con ella sigue a una bruja que alza niños; sin ella la pierde.",
    si: "La bruja se esfuma y en un mes hay otra casa con un niño que volvió mal.",
    caminos: ["Cazar juntos a la bruja: cumplido el rastro, Idris entrega la plomada", "Demostrar que la bruja es alguien de su propia casa y cobrar el silencio", "Robarla y quedarse la caza: la pieza también vibra cerca de ella"],
    pista: "Los cazadores del Califato tienen una aguja de hueso que, dicen, nunca se equivoca de puerta.",
    guardian: { clase: "sitio", texto: "En la sala de rastreo nadie envejece ni duerme, y quien pasa una noche no quiere salir (SAB CD 14 para cruzar la puerta; si falla, vuelve a la silla). Idris lleva once años dentro. Se rompe sacando a alguien a la fuerza o dándole un motivo suyo para salir. Sacada la pieza, a Idris le caen los once años de golpe." } },
  { id: "gusano", tierra: "Califato", quien: "Los salineros de la duna roja y el gusano de arena con el que viven", lugar: "Las Salinas del Califato", sitio: "en el nido, bajo la duna",
    cree: "El gusano duerme enroscado en ella; los salineros la llaman «la nana».", porque: "Mientras duerme, la aldea corta sal a un tiro de piedra y espanta a los bandidos.",
    si: "El gusano despierta furioso y la aldea desaparece bajo la arena.",
    caminos: ["Evacuar la aldea y buscarle otra veta antes de sacarla", "Dormirlo de otro modo: tambores a su ritmo, o un Cantor toda la noche, mientras otro baja", "Matarlo: es muy peligroso, pero la aldea queda a salvo y gana una veta nueva"],
    pista: "Hay salineros que viven pegados a un nido de gusano y duermen tranquilos.",
    guardian: { clase: "bestia", criatura: "Gusano de arena", aguante: 0.72, texto: "Ha crecido sobre la pieza: la arena hierve y se levanta sola a su alrededor. Los tambores a su ritmo lo duermen; un señuelo lejano lo aleja. Sacada la pieza con él dormido, encoge a lo largo de un año hasta ser un gusano corriente." } },
  // ---- Skandia
  { id: "jarl", tierra: "Skandia", quien: "El jarl Hallvard", lugar: "Puerto de Skandia", sitio: "en un arcón bajo su silla",
    cree: "Que por ella ha vuelto la pesca.", porque: "Desde que la tiene, nadie de su poblado ha tenido que embarcarse en la Salida. Sin ella, tendrá que elegir quién se va.",
    si: "La pesca sigue igual, pero él no lo cree: echa al mar en pleno invierno a la mitad que sobra.",
    caminos: ["Descubrir por qué volvió el pescado (una corriente cálida, una ballena varada en el fondo) y probárselo al consejo", "Traerle grano o un trato de comercio que alimente el invierno: cambia el hueso por eso", "Retarlo a holmgang por la pieza: si el grupo gana, hereda también el problema de quién come"],
    pista: "En el Puerto de Skandia el pescado ha vuelto, y el jarl ha puesto guardia a su propia silla." },
  { id: "tumulo", tierra: "Skandia", quien: "Un draugr que fue capitán, en su túmulo", lugar: "Fortaleza de la isla oeste", sitio: "apretada en su mano, dentro del túmulo",
    cree: "Lo único que le deja recordar cómo se llamaba.", porque: "Sin ella olvida quién es y sale a buscarlo casa por casa.",
    si: "Cada noche baja a la fortaleza a preguntar su nombre, y mata al que no lo sabe.",
    caminos: ["Encontrar su nombre en la saga que guarda una escalda vieja y decírselo: suelta la pieza y descansa", "Darle el rito de sal y fuego tras vencerlo con hierro frío", "Jugarle al tafl por ella: juega bien y cumple lo apostado"],
    pista: "Hay un túmulo en la isla oeste del que sale alguien preguntando cómo se llama.",
    guardian: { clase: "bestia", criatura: "Draugr", aguante: 0.9, texto: "Noventa años abrazado a la pieza: la escarcha no se le funde encima. Con su nombre no hay pelea; fuego en la puerta del túmulo lo retiene mientras otro negocia. Sacada la pieza por las buenas, se le funde la escarcha y muere en paz." } },
  { id: "niño", tierra: "Skandia", quien: "Ragna, madre del clan del estrecho, y su hijo Ulf", lugar: "Fortaleza del estrecho", sitio: "cosida en la almohada del niño",
    cree: "Un amuleto que calma la furia.", porque: "Ulf, de nueve años, tiene la furia berserker sin mecha ni maestro. Con el hueso duerme; sin él ya rompió un brazo a su hermana.",
    si: "La furia vuelve y el clan lo abandona en el hielo, como manda la costumbre.",
    caminos: ["Enseñarle a gobernarla (un Berserker, un Cantor o un mes de paciencia)", "Llevarse al niño, con su madre de acuerdo, a quien sepa criarlo en Velmora", "Cambiarla por una astilla engarzada en un amuleto: le basta, pero hay que conseguirla y montarla"],
    pista: "En el estrecho, un clan presume de tener el único niño furioso que duerme de un tirón.",
    guardian: { clase: "bestia", criatura: "Oso blanco de los fiordos", aguante: 1.12, texto: "Un oso blanco duerme contra el muro, bajo la ventana de Ulf, y lo defiende como a un osezno: lleva escarcha que no se funde. Deja acercarse a quien Ulf lleva de la mano; pescado y humo lo alejan. Sacada la pieza, adelgaza hasta ser un oso corriente y vuelve al hielo." } },
  { id: "jötunn", tierra: "Skandia", quien: "Grimbol, un jötunn que cobra el paso", lugar: "Cumbre de la isla mayor", sitio: "en la bolsa donde cuenta sus peajes",
    cree: "La mejor ficha de su juego, pagada por un peaje justo.", porque: "Es un trato cumplido, y para él un trato robado rompe todos los demás.",
    si: "Cierra el paso con hielo y los poblados del otro lado se quedan sin grano.",
    caminos: ["Pagarle un tributo que le guste más (una historia que no conozca, un tonel de Zhal, algo del grupo que duela dar)", "Ganársela bebiendo, a acertijos o echando un pulso con trampa permitida por sus reglas", "Pelear: es un gigante; y si muere, el paso se queda sin quien quite el hielo"],
    pista: "El gigante del paso ha empezado a presumir de una ficha blanca que no quiere jugar.",
    guardian: { clase: "bestia", criatura: "Jötunn", aguante: 1.02, texto: "Grimbol mismo está tocado: le crece escarcha que no se funde y es más grande que ningún otro. Acepta trato antes que pelea. Sin la pieza encoge hasta su talla en un invierno." } },
  { id: "proa", tierra: "Skandia", quien: "La capitana Signy y su tripulación de la Salida", lugar: "Islas del norte (Skandia)", sitio: "detrás del mascarón de su nave",
    cree: "Que con ella la nave no se hunde.", porque: "Sus familias comen de lo que traiga. Y este año piensa saquear una aldea de la costa de Velmora.",
    si: "La tripulación no se atreve a zarpar: sus casas pasan hambre. Si zarpa con ella, arde la aldea de Velmora.",
    caminos: ["Contratarla para otra cosa mejor pagada (llevar al grupo a Zhal, por ejemplo): la paga es la pieza", "Ganarla en holmgang y darle a la tripulación otro amuleto y otro rumbo", "Navegar con ella y torcer la incursión desde dentro"],
    pista: "Una capitana dice que su nave no puede hundirse y busca remeros para ir a la costa sur.",
    guardian: { clase: "nacido", criatura: "El Mascarón", aguante: 1.08, texto: "La talla de proa está viva: se arranca de la nave contra quien toca la pieza sin permiso de la capitana. A una orden de Signy vuelve a ser madera. Sacada la pieza, se queda quieta y se raja en paz." } },
];

export interface Rival { id: string; nombre: string; quiere: string; trato: string; pasos: [string, string, string] }
export const RIVALES: Rival[] = [
  { id: "madre", nombre: "Ysabet Corl, lavandera de Aldenmar", quiere: "que su hijo, ahogado a los siete años, vuelva", trato: "Escucha; cede si alguien le promete pedir por su hijo o la ayuda a despedirse.",
    pasos: ["Vende cuanto tiene y pregunta por huesos en los muelles.", "Embarca con un contrabandista; ya sabe lo que sabe el grupo.", "Se ha hecho con una pieza, la lleva cosida al pecho y pide ayuda para las otras."] },
  { id: "inquisidor", nombre: "El hermano Teodric Vaal, inquisidor", quiere: "destruir el hueso antes de que alguien pida: vio lo que un deseo así puede abrir", trato: "Razona; se aparta si el grupo jura ante él qué pedirá y que no tocará a los dioses.",
    pasos: ["Interroga a quien haya vendido astillas.", "Sigue al grupo con dos acólitos y paga por cualquier noticia.", "Tiene una pieza en un cofre de plomo y busca el modo de quemarla."] },
  { id: "viudo", nombre: "Rashid ibn Salim, escribano de Zhal", quiere: "volver a ver a su esposa, aunque sea una vez", trato: "Cortés y con dinero; negocia, y engaña solo al final. Se conforma si alguien le trae la última carta de ella.",
    pasos: ["Compra mapas y leyendas, y paga mejor que nadie.", "Ha contratado mercenarios y va un paso por delante en los puertos.", "Ha comprado una pieza y ofrece comprar las otras dos."] },
  { id: "escalda", nombre: "Eira la Coja, escalda de Skandia", quiere: "que su poblado no vuelva a pasar un invierno de hambre", trato: "Honrada y terca; es la que mejor deseo tiene. Puede sumarse al grupo si la dejan proponer.",
    pasos: ["Canta por las tabernas la historia del hueso y anota quién se inquieta.", "Zarpa con la Salida: cambia canciones por pasaje.", "Ganó una pieza en un reto de versos y la guarda."] },
];

export interface EstadoHuesos {
  /** Sorteo secreto de la partida nueva: una pieza por tierra, en el orden en que se señalan (cada una apunta a la siguiente). */
  piezas: { /** La tierra sale del custodio (no se guarda). */ custodio: string; tomada?: boolean }[];
  rival: { id: string; /** Índice de la pieza que se lleva si el grupo tarda. */ pieza: number; visto?: number };
  /** Nivel medio desde el que el rumor está por contar. */
  nivelRumor: number;
  /** Día en que el grupo oyó el rumor (desde entonces avanza el rival). */
  rumor?: number;
  rastro?: { valor: number; dia: number };
  pendiente?: { quien: string; tipo: string; texto: string; sobre?: string };
  deseo?: { quien: string; tipo: string; texto: string; dia: number; resultado: string };
}

export const custodio = (id: string): Custodio => CUSTODIOS.find((c) => c.id === id)!;
export const rival = (id: string): Rival => RIVALES.find((r) => r.id === id)!;
export const tierraDe = (x: { custodio: string }): TierraHueso => custodio(x.custodio).tierra;

/** Sorteo secreto: un custodio por tierra, el orden de las señales y el rival. `azar` devuelve un entero de 0 a n−1. */
export function sortearHuesos(azar: (n: number) => number): EstadoHuesos {
  const orden: TierraHueso[] = azar(2) ? TIERRAS : ["Velmora", "Skandia", "Califato"];
  const piezas = orden.map((tierra) => { const l = CUSTODIOS.filter((c) => c.tierra === tierra); return { custodio: l[azar(l.length)]!.id }; });
  return { piezas, rival: { id: RIVALES[azar(RIVALES.length)]!.id, pieza: azar(3) }, nivelRumor: 2 + azar(3) };
}

// ---------------------------------------------------------------- rastro y rival (puros)

type ConReloj = { reloj?: { segundos: number }; personajes: Record<string, { nivel: number; inventario: readonly string[]; hueso?: Engaste[] }>; huesos?: EstadoHuesos };
const diaDe = (x: ConReloj) => Math.floor((x.reloj?.segundos ?? 0) / 86400);
export function nivelGrupo(x: ConReloj): number {
  const l = Object.values(x.personajes);
  return l.length ? Math.round(l.reduce((s, p) => s + p.nivel, 0) / l.length) : 1;
}
/** Lo gastado (baja un punto por día) más lo que llevan encima (hasta 3). */
export function rastroActual(x: ConReloj): number {
  const r = x.huesos?.rastro;
  const gastado = r ? Math.max(0, r.valor - (diaDe(x) - r.dia)) : 0;
  const encima = Object.values(x.personajes).reduce((s, p) => s + engastes(p).length + p.inventario.filter((i) => PATRON_ASTILLA.test(i) || i.startsWith("Pieza del Hueso Mayor")).length, 0);
  return Math.min(TOPE_RASTRO, gastado + Math.min(3, encima));
}
export function sumarRastro(x: ConReloj, puntos: number): void {
  if (!x.huesos) return;
  const r = x.huesos.rastro;
  const queda = r ? Math.max(0, r.valor - (diaDe(x) - r.dia)) : 0;
  x.huesos.rastro = { valor: Math.min(TOPE_RASTRO, queda + puntos), dia: diaDe(x) };
}
/** 0-3: cuánto ha avanzado el rival desde que el grupo oyó el rumor. */
export function etapaRival(x: ConReloj): number {
  const d = x.huesos?.rumor;
  return d === undefined ? 0 : Math.min(3, Math.floor((diaDe(x) - d) / DIAS_PASO_RIVAL));
}
/** La pieza que se lleva el rival: la suya del sorteo o, si el grupo ya la tiene, la siguiente libre. */
export function piezaDelRival(h: EstadoHuesos): number {
  return [0, 1, 2].map((k) => (h.rival.pieza + k) % 3).find((i) => !h.piezas[i]!.tomada) ?? -1;
}
