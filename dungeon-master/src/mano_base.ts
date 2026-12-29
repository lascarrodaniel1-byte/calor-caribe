// La Mano Vacía (docs/MANO.md): datos y sorteo. INTERRUPTOR POR PARTIDA `reglas_mano` (solo `nuevaPartida()` lo escribe).
// SECRETO DEL DM: todo lo de este archivo salvo SIGNO y RUMOR. Nunca en avisos, códice, bestiario, guía ni textos del jugador.

import { nvl } from "./niveles.js";
import type { EstadoMundo } from "./mano_mundo_base.js";

export const VERSION_REGLAS_MANO = 4; // 4: El Cirujano se puede combatir (src/negador.ts); 2: la Mano en el mundo (src/mano_mundo_base.ts); 3: el gran golpe (src/mano_grande.ts)
export const reglasCinco = (x?: { reglas_mano?: number }): boolean => (x?.reglas_mano ?? 0) >= 4;
export const reglasMano = (x?: { reglas_mano?: number }): boolean => (x?.reglas_mano ?? 0) >= 1;

/** Lo único público. */
export const SIGNO = "una palma abierta pintada con ceniza";
export const RUMOR = "Dicen que hay quien deja una palma de ceniza donde antes se rezaba.";

export const LINEA_CATALOGO_MANO = '- usar_recurso, la Mano Vacía: recurso "Mano Vacía" (opcion senal|atentado|celula|infiltrar|romper|pista|convencer|sala|salir|jefa|apagar|sacar|regresa|dudar|devolver|fin). Antes, consultar_reglas {tema: "mano"}.';

export type TierraMano = "Velmora" | "Califato" | "Skandia";

export interface Celula {
  id: string;
  tierra: TierraMano;
  nombre: string;
  /** Quién es de día. */
  dia: string;
  perdio: string;
  /** Qué hace para la Mano. */
  hace: string;
  /** Qué pista guarda (además del trozo de camino que le toque en el sorteo). */
  guarda: string;
  /** Cómo se rompe su lealtad. */
  rompe: string;
}

export const CELULAS: readonly Celula[] = [
  // ---- Velmora
  { id: "panadero", tierra: "Velmora", nombre: "Matías Orbe", dia: "panadero del barrio bajo de Aldenmar; fía pan a medio barrio",
    perdio: "a su mujer, Lena, quemada porque las hogazas le salían siempre bien y una vecina dijo que era brujería", hace: "lleva recados en la corteza del pan y esconde a los que huyen de la Inquisición (a muchos les ha salvado la vida de verdad)",
    guarda: "una lista de hornos con dos cuentas: el pan vendido y el pan que baja a sitios donde no vive nadie", rompe: "su hija tiene fiebre que solo cura la magia divina; si entiende que lo que planean la apagaría, habla" },
  { id: "hermana", tierra: "Velmora", nombre: "Hermana Ilse", dia: "cirujana de las Hermanas de la Sutura, la mejor de su enfermería",
    perdio: "la fe: vio a un sacerdote cobrar por curar a un niño que se le murió esperando turno", hace: "señala qué sacerdotes curan y por dónde vuelven a casa; cree que es para avergonzarlos",
    guarda: "un cuaderno de curas con la anatomía de un cuerpo demasiado grande para ser de nadie", rompe: "enseñarle que de sus avisos salió una muerte; no lo sabía y no lo perdona" },
  { id: "inquisidor", tierra: "Velmora", nombre: "Sargento Bruno Hale", dia: "inquisidor de la Llama Gris, de los que encienden la pira",
    perdio: "el sueño: quemó a una muchacha que seguía diciendo su nombre cuando ya no le quedaba cara", hace: "avisa de las redadas y «pierde» sellos y antorchas",
    guarda: "el registro de condenados sin ejecutar y uno de antes de la Caída que la Inquisición sigue buscando", rompe: "que alguien le diga el nombre de la muchacha y no le pida que se perdone" },
  { id: "enterrador", tierra: "Velmora", nombre: "Viejo Caspio", dia: "enterrador de la fosa de fuera de la muralla",
    perdio: "a su hijo, que se levantó porque no había sal para los dos cuerpos de aquella noche", hace: "guarda armas y ceniza bajo las fosas y saca gente de la ciudad en el carro de muertos",
    guarda: "un plano de la fosa con un hueco donde la tierra está tibia en pleno invierno", rompe: "es el que peor lo lleva: si sabe que todos los muertos se alzarían, vuelve a ver a su hijo de pie y se derrumba" },
  // ---- Califato
  { id: "salinera", tierra: "Califato", nombre: "Nadira de las balsas", dia: "capataza de salinas; reparte la sal de los ritos que parte en barco a Velmora",
    perdio: "a dos hermanos, presos por un frasco que faltaba en un envío de la Llama Gris", hace: "estropea partidas de sal de rito para que los templos pierdan la confianza de la gente",
    guarda: "los albaranes de una sal que no llega a ningún templo: va a un muelle sin dueño", rompe: "una aldea donde los muertos se alzaron por su sal; llevarla a verlo" },
  { id: "caravanero", tierra: "Califato", nombre: "Harún el guía", dia: "guía de caravanas, contador de historias junto al fuego",
    perdio: "a su compañera en una riada de arena mientras un santón rezaba y no pasaba nada", hace: "mueve gente entre continentes sin que consten en ningún puerto",
    guarda: "canciones de caravana que nombran un cuerpo que cayó del norte y pasó ardiendo sobre el desierto", rompe: "quiere a los suyos más que a la causa: protege a su caravana y os dará la ruta" },
  { id: "escriba", tierra: "Califato", nombre: "Maestra Salwa", dia: "escriba del califa, traduce tratados de medicina",
    perdio: "a su maestro, acusado de necromante por abrir cuerpos para aprender a curarlos", hace: "falsifica salvoconductos y corrige mapas",
    guarda: "una copia de un tratado sobre por qué en tierra de sal nadie se levanta", rompe: "ganarle la discusión con pruebas: es de las pocas que cambian de idea por un argumento" },
  { id: "aguador", tierra: "Califato", nombre: "Idris el aguador", dia: "aguador de mercado, sordo de un oído; nadie se calla delante de él",
    perdio: "a su padre, muerto de sed el día que el pozo se reservó para una procesión", hace: "escucha y pasa nombres",
    guarda: "de memoria, los días en que la Primera Mano manda recado y cuál de los Cinco lo trae", rompe: "tiene miedo, no fe: ofrecerle una salida para él y su madre" },
  // ---- Skandia
  { id: "escalda", tierra: "Skandia", nombre: "Sigrun la escalda", dia: "cantora de las casas largas, pone nombre a las hazañas",
    perdio: "a su hijo en un holmgang que el jarl declaró justo «porque Æsir miraba»", hace: "compone canciones donde los dioses son amos y los hombres salen libres; la gente las tararea sin saber",
    guarda: "la estrofa vieja, que ya nadie canta, sobre adónde fue a caer Æsir", rompe: "cantarle una versión donde su hijo no sea un número en una causa" },
  { id: "carpintero", tierra: "Skandia", nombre: "Torvald Manos de Brea", dia: "carpintero de ribera; calafatea las naves de la Salida",
    perdio: "a toda su aldea, mientras el jarl juraba ante Æsir en otra orilla", hace: "esconde gente en los dobles fondos y señala qué casas tienen Berserkers",
    guarda: "una cuenta de muescas: Berserkers que embarcaron y no volvieron", rompe: "uno de esos nombres era de alguien a quien él vio crecer; si se entera de qué les hacen, se vuelve contra la Mano" },
  { id: "partera", tierra: "Skandia", nombre: "Ama Gudrid", dia: "partera; es quien nota primero la mecha gris en un recién nacido",
    perdio: "a una hija elegida para Berserker que volvió sin reconocerla", hace: "avisa a la Mano de cada niño con mecha gris",
    guarda: "los nombres de los niños señalados y de quién se llevó a los que faltan", rompe: "ella quería salvarlos del rito, no que desaparecieran: enseñarle la verdad" },
  { id: "huskarl", tierra: "Skandia", nombre: "Ketil el Cojo", dia: "antiguo huskarl del jarl, hoy portero de una taberna",
    perdio: "la pierna y el sitio en la mesa; los suyos brindaron por Yorr mientras él pedía ayuda fuera", hace: "es el brazo: quema los altares de las casas largas cuando no hay nadie dentro",
    guarda: "el juramento que le tomó su Palma, palabra por palabra, con un nombre de lugar dentro", rompe: "nunca ha querido matar; si la Mano le pide que lo haga delante del grupo, se planta" },
];

export const LOS_CINCO: readonly { id: string; nombre: string; quien: string; quiere: string; dobla: string }[] = [
  { id: "juez", nombre: "La Jueza", quien: "Orla Devane, magistrada del Consejo de Ceniza", quiere: "que ningún tribunal vuelva a escudarse en un dios muerto", dobla: "pruebas de que el plan mata también a inocentes: es jurista y lo pesa" },
  { id: "cirujano", nombre: "El Cirujano", quien: "Maese Aubin, que amputó durante la peor epidemia de Podre", quiere: "que se cure con las manos y no con un favor que mancha", dobla: "sin rito, la Podre gana: es su pesadilla; enseñárselo" },
  { id: "viuda", nombre: "La Viuda", quien: "Zarina bint Yusuf, armadora de la sal", quiere: "romper el monopolio que arruinó y mató a los suyos", dobla: "no le importan los dioses, le importan sus barcos y sus nietos: con ellos se negocia" },
  { id: "jarl", nombre: "El Sin Juramento", quien: "Eirik, jarl depuesto de Skandia", quiere: "que nadie mande en nombre de Æsir", dobla: "no sabe dónde duerme el plan: saber que van a usar el cuerpo de Æsir le revuelve las tripas" },
  { id: "nino", nombre: "El Heredero", quien: "Lucan, criado por la Primera Mano desde los cinco años", quiere: "que ella descanse al fin", dobla: "es el más fiel: solo cambia si ve que ella ya no recuerda por qué lo hacía" },
];

export interface Respuesta { id: string; verdad: string; mentira: string; pistas: [string, string, string] }
/** Quién mató a los dioses: se sortea UNA por partida. Ninguna desmiente lo escrito: fueron asesinados, y nadie lo sabe. */
export const RESPUESTAS: readonly Respuesta[] = [
  { id: "rito", verdad: "Los mataron personas. Sus propios padres, con otras once casas, terminaron el rito que Vaskar dejó a medias: él no pudo robar la esencia de un dios; ellos, juntos, sí abrieron la de todos.",
    mentira: "Dice que fue una rebelión justa de gente con hambre. Eran nobles y buscaban lo mismo que Vaskar: no morir.",
    pistas: ["Un grimorio de magia negra con dos letras: la primera se corta a media página y la segunda, muchos años después, la termina", "Doce casas nobles que desaparecieron de todos los registros la misma noche", "Una muñeca de niña rica en la Sala, con el blasón de una de las doce"] },
  { id: "deseo", verdad: "Los mató un deseo. Ella, con ocho años y tras ver morir a su madre sin que nadie bajara a ayudar, pidió al Olvidado que ningún dios volviera a decidir por nadie. Él, dios de las promesas, no pudo negarse.",
    mentira: "Dice que solo lo vio. Fue ella quien lo pidió, y lleva 99 años sin poder decirlo.",
    pistas: ["El Hueso Mayor es del dios de los deseos, y ese dios no dejó cadáver donde caen los demás: cumplió y se rompió", "Un canto a Velia al que le falta la respuesta: «y él nunca dijo que no a quien pedía»", "La Primera Mano no soporta que nadie diga «ojalá» delante de ella"] },
  { id: "aesir", verdad: "Los mató Æsir. El más antiguo vio a los demás convertirse en amos que peleaban por rebaños y los fue matando; el último golpe se lo llevó a él también. Su fuego quedó en quienes aún pelean como él.",
    mentira: "Dice que Æsir fue la primera víctima. Lo necesita: su cuerpo es el arma del plan y sus Cinco no lo usarían si supieran que él opinaba como ellos.",
    pistas: ["Heridas en huesos de otros dioses que encajan con un hacha de guerra descomunal", "La estrofa de Skandia: «no huyó al caer; fue a caer donde estaba el último»", "El cuerpo de Æsir no tiene heridas por la espalda, y en la mano aún cierra el arma"] },
  { id: "sacerdotes", verdad: "Los mataron sus primeros sacerdotes, para quedarse con lo que ahora se llama Ceniza: un dios muerto se administra; uno vivo, no.",
    mentira: "Dice que los dioses eran los amos. Los amos eran quienes hablaban por ellos, y su madre era una de esas sacerdotisas.",
    pistas: ["Actas fundacionales de una orden fechadas tres días ANTES de la Caída", "Una reliquia con marcas de cuchillo ritual hechas en vida, no al desenterrarla", "La Primera Mano sabe de memoria una liturgia que solo se enseñaba a las novicias"] },
  { id: "hambre", verdad: "Los mató un hambre anterior a ellos, la misma que hoy los Devotos quieren hacer nacer. Los dioses eran la reja. Cada resto divino que queda es un barrote.",
    mentira: "Cree (o quiere creer) que borrar los restos libera al mundo. Lo que libera es lo que se comió a los dioses; una parte de ella lo sabe y no mira.",
    pistas: ["La Podre no toca los huesos de dios: se aparta de ellos", "Los Devotos celebran a la Mano Vacía sin conocerla: «quitan los clavos»", "En sueños, la Primera Mano mastica"] },
];

/** La Sala Sin Cielo: dónde está el cadáver esta partida. Tres trozos: cada célula rota da uno. */
export const SALAS: readonly { id: string; donde: string; trozos: [string, string, string] }[] = [
  { id: "fosas", donde: "bajo la fosa común de fuera de la muralla de Aldenmar", trozos: ["la entrada se abre desde abajo de donde nadie pone nombre a los muertos", "se baja cuando los enterradores cambian de turno, por una boca que huele a pan", "dentro, la primera puerta solo cede a una mano desnuda"] },
  { id: "cienaga", donde: "bajo las Ciénagas de Hollín, en una isla que no sale en ningún mapa", trozos: ["está donde el agua negra no se hiela ni en lo peor del invierno", "se llega en barca siguiendo burbujas tibias", "la isla se hunde de día: se entra de noche"] },
  { id: "marca", donde: "bajo un campo de batalla de la Marca Hueca donde no se levanta ningún muerto", trozos: ["buscad la loma donde los Hambrientos dan un rodeo", "la boca está en el pozo seco de un castillo sin techo", "bajando, ninguna plegaria se oye: ni el eco"] },
  { id: "karak", donde: "en una galería de Karak-Dûm anterior al sellado, por fuera de las puertas", trozos: ["los enanos la tapiaron sin escribir runa, cosa que no hacen nunca", "la galería respira: aire caliente cada pocos minutos", "los golpes que se oyen en Karak no vienen de dentro de la ciudad"] },
];

export const DIA_CENTENARIO = 361; // un año justo desde el día 1 de la campaña: la misma fecha, noventa y nueve años «y uno»
export const PLAZO_APAGON = 90;
export const RECUERDOS = 5;

export interface EstadoMano {
  respuesta: string;
  sala: string;
  /** Las células que existen esta partida: dos por tierra. */
  celulas: string[];
  /** Célula → PNJ ya querido que resulta ser esa persona. */
  infiltrados?: Record<string, string>;
  /** Tramo de nivel → señal ya dada. */
  senales?: Record<string, number>;
  /** Células rotas (cada una da un trozo del camino). */
  rotas?: string[];
  /** Pistas de la respuesta ya entregadas. */
  pistas?: number;
  /** Miembros de los Cinco convencidos. */
  convencidos?: string[];
  /** Miembros de los Cinco muertos en combate (`reglas_mano` 4). */
  caidos?: string[];
  recuerdos?: number;
  /** La jefa está fuera de la Sala (asaltos que lleva). */
  fuera?: number;
  duda?: boolean;
  plazo_visto?: number;
  vencida?: boolean;
  pendiente?: { quien: string };
  /** El PNJ Berserker que ya devolvió su fuego (uno por partida). */
  pnj_fuego?: string;
  /** Golpes, carteles y perseguidores (solo `reglas_mano` 2). */
  mundo?: EstadoMundo;
}

export function sortearMano(azar: (n: number) => number): EstadoMano {
  const celulas = (["Velmora", "Califato", "Skandia"] as TierraMano[]).flatMap((t) => {
    const l = CELULAS.filter((c) => c.tierra === t);
    const a = l.splice(azar(l.length), 1)[0]!, b = l[azar(l.length)]!;
    return [a.id, b.id];
  });
  return { respuesta: RESPUESTAS[azar(RESPUESTAS.length)]!.id, sala: SALAS[azar(SALAS.length)]!.id, celulas };
}

/** Tramos de la trama, en nivel real: 1-4, 5-8, 9-12, 13-14 y 15+. */
export const tramoDeNivel = (nivel: number): number => (nivel >= nvl(13) ? 5 : nivel >= nvl(11) ? 4 : nivel >= nvl(7) ? 3 : nivel >= nvl(3) ? 2 : 1);
/** 0: queda más de 90 días; 1: 90 o menos; 2: 30 o menos; 3+: el Centenario pasó (un apagón más cada 90 días, hasta tres). */
export function etapaPlazo(dia: number): number {
  if (dia >= DIA_CENTENARIO) return 3 + Math.min(2, Math.floor((dia - DIA_CENTENARIO) / PLAZO_APAGON));
  return dia >= DIA_CENTENARIO - 30 ? 2 : dia >= DIA_CENTENARIO - 90 ? 1 : 0;
}
