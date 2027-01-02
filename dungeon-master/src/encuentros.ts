// Encuentros aleatorios con variedad. El DM (el modelo) no tiene azar propio: si nadie se lo impone, tiende a repetir
// los enemigos que más pesan en la ambientación (Hambrientos, la Inquisición). Aquí vive una tabla de encuentros que
// tira el programa (según región, hora, nivel y dificultad) y una memoria de los últimos enemigos que penaliza repetirse.
import { EMPUJE_RASTRO, rastroActual, reglasHuesos } from "./huesos_base.js";
const BUSCAN_HUESOS = ["inquisicion", "contrabandistas", "contrabandistas_sal", "saqueadores"];
import { FAMILIAS_DE_GENTE, reglasCriaturas, reglasEnemigos, reglasMimico, usoEncuentro } from "./enemigos_base.js";
import { reglasAtaduras } from "./ataduras.js";
import { tirar } from "./dados.js";
import { exentaDeDureza, humanosDeMas, secuacesTexto, statsConDureza } from "./dureza_base.js";
import { buscarCriatura } from "./bestiario.js";
import type { Partida } from "./estado.js";
import { pesoProscrito } from "./demonios_base.js";
import { pesoMundo, plantillasMundo, masMuertos } from "./mano_mundo_base.js";
import { famaDelGrupo, pesoPorFama, cantidadPorFama, bonusJefePorFama, topeConFama, porQueVienen, porQueJefe, type FamaGrupo } from "./notoriedad.js";
import { pesoPorInfluencia, regenteCaido, notaSinAmo, reglasCalifaNuevas, CALIFA_ID } from "./regentes.js";
import { pesoEstacion } from "./clima.js";
import { empezarTormenta } from "./arena.js";
import { enZhal, esAlzado } from "./zonas.js";
import { reglasSkandia } from "./skandia_base.js";

export type TipoEncuentro = "combate" | "peligro" | "social" | "hallazgo";

export interface Plantilla {
  id: string;
  nombre: string;
  /** Para no repetir: no-muertos, fauna, humanos, inquisicion, culto, corte_palida, monstruos, entorno, social… */
  familia: string;
  tipo: TipoEncuentro;
  /** Trozos del nombre de la región donde encaja (vacío = en cualquier parte). */
  regiones: string[];
  /** 1 (peligro común) a 5. */
  peligro: 1 | 2 | 3 | 4 | 5;
  cuantos: [number, number];
  /** Por debajo de este nivel medio del grupo sale solo UNO (cuantos [1,1]): criaturas cuya dureza no está medida de dos en dos a niveles bajos. */
  soloUnoHastaNivel?: number;
  momento?: "noche" | "dia";
  /** Muertos que se alzan solos, sin rito de sal y fuego (esqueletos sin criatura del bestiario): no salen en Zhal, donde el suelo es sal y los muertos no se alzan. Las plantillas con una criatura «alzada» del bestiario (Hambriento, Ghul…) quedan vetadas igual. */
  alzados?: boolean;
  /** Solo sale bajo el suelo (cueva, mazmorra, alcantarilla, sótano, mina…): ver `enSubterraneo`. No pesa por región. */
  subterraneo?: boolean;
  /** Solo en sus regiones: fuera de ellas la plantilla no entra en el sorteo (no pesa ni 0,25). Así las regiones nuevas no cambian la tabla de las demás. */
  exclusiva?: boolean;
  /** Solo en el mar: la plantilla solo entra en el sorteo si el grupo está en el mar, en una costa o puerto, o a bordo de una nave (ver enMar). */
  mar?: boolean;
  /** Llega por mar: con `reglas_criaturas`, solo entra si el grupo está en la costa, en un puerto o embarcado. */
  costa?: boolean;
  /** Solo en mar abierto: a bordo de una nave, o con un nombre de región o lugar que diga «mar» (un puerto no basta). */
  altaMar?: boolean;
  /** La Salida de Skandia en la costa de Velmora: solo entra en el sorteo de partidas con `reglas_skandia`. */
  skandia?: boolean;
  /** Solo en partidas con `reglas_criaturas` 2. */
  mimico?: boolean;
  /** Estaciones en que más abunda (con calendario: peso ×2 en ellas y ×0,5 fuera; sin calendario no cuenta). */
  estaciones?: string[];
  peso: number;
  /** Plantilla del bestiario (aparecer_criatura). Si no hay, se improvisa con pnj/iniciativa. */
  bestiario?: string;
  quienes: string;
  quieren: string;
  salida: string;
  /** Cómo pedir el botín al acabar (argumentos de generar_botin: botín náutico o acuático, trofeos de la criatura). Solo en los encuentros marítimos y acuáticos. */
  botin?: string;
  /** Para encuentros sin bestiario: bonificador de ataque, CA y PV orientativos de cada uno. */
  stats?: string;
}

const PALABRAS_SUBSUELO = /alcantarill|cloaca|s[oó]tano|bodega|\bminas?\b|catacumba|cripta|cueva|caverna|subterr[aá]ne|t[uú]nel|galer[ií]a/i;
/** ¿Está el grupo (o la región forzada) bajo el suelo? Por el texto de la región o por el lugar actual (tipo cueva o mazmorra, o un nombre de sótano, alcantarilla, mina…). */
export function enSubterraneo(partida: Partida, region?: string): boolean {
  const l = partida.mapa.lugares[partida.mapa.posicion ?? ""];
  return PALABRAS_SUBSUELO.test(region ?? "") || (!!l && (l.tipo === "cueva" || l.tipo === "mazmorra" || PALABRAS_SUBSUELO.test(l.nombre)));
}
const PALABRAS_MAR = /\b(mar|mares|oc[eé]ano|costa|costero|costera|litoral|bah[ií]a|golfo|estuario|arrecife|puerto|muelle|embarcadero|isla|islote|faro)\b/i;

/**
 * ¿Está el grupo en el mar? Sí si va a bordo de una nave que no se ha hundido, si el lugar donde está es un puerto o su nombre o región nombra el mar o la costa,
 * o si `region` (la que fuerza el DM) los nombra. Las regiones de tierra («Aldenmar», «Las Ciénagas de Hollín») no cuentan por sí solas.
 */
export function enMar(partida: Partida, region?: string): boolean {
  if (region !== undefined && PALABRAS_MAR.test(region)) return true;
  if (Object.values(partida.personajes).some((p) => p.nave && partida.naves?.[p.nave] && partida.naves[p.nave].estado !== "hundida")) return true;
  if (region !== undefined) return false;
  const l = partida.mapa.lugares[partida.mapa.posicion ?? ""];
  return !!l && (l.tipo === "puerto" || PALABRAS_MAR.test(`${l.nombre} ${l.region}`));
}

/** ¿Está el grupo en mar abierto? A bordo de una nave no hundida, o la región forzada (o, sin ella, el lugar actual) dice «mar». */
export function enAltaMar(partida: Partida, region?: string): boolean {
  if (Object.values(partida.personajes).some((p) => p.nave && partida.naves?.[p.nave] && partida.naves[p.nave].estado !== "hundida")) return true;
  const l = partida.mapa.lugares[partida.mapa.posicion ?? ""];
  return /\bmar\b/i.test(region ?? (l ? `${l.nombre} ${l.region}` : ""));
}

export const TABLA: Plantilla[] = [
  // ---- no-muertos
  { id: "hambrientos", nombre: "Manada de Hambrientos", familia: "no-muertos", tipo: "combate", regiones: ["Marca Hueca", "Aldenmar", "Ciénagas"], peligro: 1, cuantos: [3, 6], estaciones: ["Otoño", "Invierno"], peso: 7, bestiario: "Hambriento", quienes: "Muertos alzados sin rito, atraídos por el olor a carne viva.", quieren: "Comer. No negocian ni huyen.", salida: "El fuego y las sombras los frenan; se puede rodearlos o dejarlos atrás en una fuente de luz." },
  { id: "ghul", nombre: "Ghul de las fosas", familia: "no-muertos", tipo: "combate", regiones: ["Aldenmar", "Marca Hueca"], peligro: 2, cuantos: [1, 2], momento: "noche", peso: 4, bestiario: "Ghul de las fosas", quienes: "Devoradores de cadáveres que merodean cementerios y osarios.", quieren: "Carroña fresca; atacan a quien huela a sangre.", salida: "Prefieren cadáveres a vivos: un cebo los distrae." },
  { id: "banshee", nombre: "Banshee del Velo", familia: "no-muertos", tipo: "peligro", regiones: ["Velo Rojo"], peligro: 4, cuantos: [1, 1], momento: "noche", peso: 2, bestiario: "Banshee del Velo", quienes: "Un espectro que llora entre los árboles rojos y atrae a los viajeros.", quieren: "Que alguien oiga su historia antes de matarlo.", salida: "Escucharla y prometerle un rito la aplaca." },
  { id: "huesos", nombre: "Esqueletos de un campo de batalla", familia: "no-muertos", tipo: "combate", regiones: ["Marca Hueca"], alzados: true, peligro: 2, cuantos: [3, 5], peso: 3, quienes: "Soldados sin carne que repiten su última orden.", quieren: "Cumplir una orden de hace un siglo (defender un cruce, guardar un puente).", salida: "Si se entiende la orden, se les puede dar otra o pasar sin cruzar su línea.", stats: "ataque +3, CA 13, 13 PV, lanzas y escudos astillados" },
  // ---- fauna y monstruos
  { id: "lobos", nombre: "Jauría de lobos de ceniza", familia: "fauna", tipo: "combate", regiones: ["Velo Rojo", "Marca Hueca", "Aldenmar"], peligro: 1, cuantos: [3, 5], estaciones: ["Otoño", "Invierno"], peso: 7, bestiario: "Lobo de Ceniza", quienes: "Lobos flacos de pelaje gris, hambrientos por el invierno largo.", quieren: "Comida; un animal herido o una presa fácil.", salida: "Fuego, carne que lanzar y no correr: prefieren la presa que huye." },
  { id: "ogro", nombre: "Ogro al servicio de un señor de la guerra", familia: "monstruos", tipo: "combate", regiones: ["Marca Hueca", "Aldenmar"], peligro: 2, cuantos: [1, 1], peso: 3, bestiario: "Ogro", quienes: "Un ogro cobrador que vigila un paso o cobra un peaje en carne.", quieren: "Comida y órdenes; es tozudo, no listo.", salida: "Se le puede engañar, sobornar con comida o desviar su atención." },
  { id: "troll", nombre: "Troll de ciénaga", familia: "monstruos", tipo: "combate", regiones: ["Ciénagas"], peligro: 3, cuantos: [1, 1], peso: 4, bestiario: "Troll de ciénaga", quienes: "Una masa de brazos largos y cieno que acecha bajo el agua negra.", quieren: "Carne y territorio.", salida: "El fuego lo daña de verdad; las barcas y los senderos firmes le quitan ventaja." },
  { id: "mimico", nombre: "Un cofre donde no debería haber nada", familia: "monstruos", tipo: "combate", regiones: [], mimico: true, peligro: 2, cuantos: [1, 1], peso: 1.5, bestiario: "Mímico", quienes: "Un cofre cerrado (o una puerta, o un altar) en un sitio raro: una celda vacía, el cruce de un camino, la bodega de una posada. Es un mímico. No lo digas: descríbelo como cofre y deja pistas (madera tibia, ni polvo encima).", quieren: "Comer. Espera a que alguien lo toque.", salida: "Fijarse antes de abrirlo, pincharlo de lejos, fuego, echarle comida o dejarlo en paz." },
  { id: "wyverno", nombre: "Wyverno cazando", familia: "monstruos", tipo: "combate", regiones: ["Agujas", "Marca Hueca"], peligro: 3, cuantos: [1, 1], momento: "dia", peso: 2, bestiario: "Wyverno", quienes: "Un wyverno que baja en picado a por la presa más aislada.", quieren: "Un solo cuerpo que llevarse al nido.", salida: "Cubierto y en grupo, pierde interés." },
  { id: "wendigo", nombre: "Wendigo que sigue al grupo", familia: "monstruos", tipo: "combate", regiones: ["Agujas", "Velo Rojo"], peligro: 4, cuantos: [1, 1], momento: "noche", estaciones: ["Invierno"], peso: 1, bestiario: "Wendigo", quienes: "Algo alto y famélico que lleva días siguiendo al grupo a distancia; los llama con la voz de alguien que no está.", quieren: "Carne, y que el hambre del grupo se le parezca cada vez más.", salida: "Fuego grande y constante (no cruza una hoguera), no responder a las voces, o darle algo que comer que no sea uno de ellos." },
  { id: "arpias", nombre: "Arpías sobre un paso", familia: "monstruos", tipo: "combate", regiones: ["Agujas"], peligro: 2, cuantos: [2, 4], estaciones: ["Primavera", "Verano"], peso: 2, bestiario: "Arpía", quienes: "Una bandada que anida en el risco y baja a robar lo que brilla.", quieren: "Comida, bolsas y objetos brillantes.", salida: "Dejarles una ofrenda, taparse los oídos o espantarlas con fuego." },
  { id: "grifo", nombre: "Grifo defendiendo su nido", familia: "monstruos", tipo: "combate", regiones: ["Agujas", "Karak"], peligro: 3, cuantos: [1, 1], peso: 1, bestiario: "Grifo", quienes: "Un grifo que patrulla su nido en una torre rota.", quieren: "Que nadie se acerque a los huevos.", salida: "Evitar el nido, dejarle carne o calmarlo con un criador de grifos." },
  { id: "hidra", nombre: "Hidra en la ciénaga", familia: "monstruos", tipo: "combate", regiones: ["Hollín"], peligro: 4, cuantos: [1, 1], peso: 1, bestiario: "Hidra", quienes: "Una masa de cabezas que acecha bajo la niebla negra.", quieren: "Presas que crucen sus aguas.", salida: "Fuego para sellar los cuellos, un rodeo largo o un señuelo." },
  { id: "falsa_hidra", nombre: "Falsa hidra en el agua", familia: "monstruos", tipo: "combate", regiones: ["Ciénagas", "Hollín", "río"], exclusiva: true, peligro: 3, cuantos: [1, 1], peso: 3, bestiario: "Falsa hidra", quienes: "Una cabeza chata asoma sin ruido a ras del agua negra y luego otra, y otra: parece una Hidra y los aldeanos la llaman así, pero es una serpiente de pantano de cuatro cuellos que no regenera y no tiene aliento.", quieren: "Comer lo que pase por la orilla o el vado, enroscarlo y arrastrarlo al agua.", salida: "Alejarse del agua, cruzar por tierra firme, tirarle carroña como señuelo o cortarle las cabezas una a una (cada una le quita un ataque y no le vuelve a crecer); a diferencia de la Hidra, el fuego no hace nada especial.", botin: 'origen: "saqueo", criatura: "Falsa hidra", region: "Ciénagas"' },
  { id: "restos_hidra", nombre: "Restos de una «hidra» en la orilla", familia: "hallazgo", tipo: "hallazgo", regiones: ["Ciénagas", "Hollín"], exclusiva: true, peligro: 1, cuantos: [1, 1], peso: 2, quienes: "Un esqueleto largo y enroscado al borde del agua, con cuatro cráneos chatos clavados en estacas por los aldeanos como aviso: «la Hidra», dicen. Quien sabe de bestias ve que son demasiado pequeños y que ninguno tiene muñones quemados: es una falsa hidra muerta, de las que no regeneran.", quieren: "(Es una escena) cuenta que el mito de la Hidra es medio cierto y medio miedo: en la ciénaga hay una bestia peor de lo que parece y mejor de lo que cuentan, y quizá la Hidra verdadera esté más al fondo.", salida: "Se examina con calma (Naturaleza o Supervivencia CD 12 para saber qué eran); se pueden recoger colmillos y piel (generar_botin {origen: saqueo, criatura: Falsa hidra, region: Ciénagas}) o llevar un cráneo a un erudito; los aldeanos creen aún que la Hidra ronda y pueden pagar por «matarla»." },
  { id: "falsa_hidra_subsuelo", nombre: "Falsa hidra bajo el suelo", familia: "monstruos", tipo: "combate", regiones: [], subterraneo: true, peligro: 3, cuantos: [1, 1], peso: 1, bestiario: "Falsa hidra", quienes: "En el agua negra y el barro de un subterráneo (alcantarilla, sótano inundado, mina, bodega) algo canta muy bajito, y quien lo oye deja de ver lo que tiene delante: una falsa hidra de cuatro cuellos que asoman del cieno cuando calla.", quieren: "Cazar a quien baje al agua del subsuelo, enroscarlo y arrastrarlo al fondo sin que nadie lo recuerde.", salida: "Taparse los oídos con cera o tela, no bajar al agua, salir del alcance del canto (36 m), o atacar a ciegas cuando calle; cortarle las cabezas (cada una le quita un ataque).", botin: 'origen: "saqueo", criatura: "Falsa hidra", region: "Ciénagas"' },
  { id: "hombres_pez", nombre: "Banco de hombres pez", familia: "monstruos", tipo: "combate", regiones: ["Hollín", "Aldenmar"], peligro: 2, cuantos: [2, 4], estaciones: ["Verano", "Primavera"], peso: 2, bestiario: "Hombre pez", quienes: "Escamas verdegrises que asoman a ras del agua: gorgoteos y ojos sin párpados.", quieren: "Arrastrar a quien se acerque a la orilla (a menudo, guiados por una sirena cercana).", salida: "Alejarse del agua, fuego o sal; si hay una sirena, el banco no huye sin ella.", botin: 'origen: "saqueo", criatura: "Hombre pez", region: "costa"' },
  { id: "hombres_lagarto", nombre: "Partida de caza de hombres lagarto", familia: "monstruos", tipo: "combate", regiones: ["Hollín", "Ciénagas"], peligro: 2, cuantos: [2, 4], estaciones: ["Verano", "Primavera"], peso: 3, bestiario: "Hombre lagarto", quienes: "Una tribu de la ciénaga: figuras de escamas pardas que se mueven entre las cañas, con lanzas de hueso y redes.", quieren: "Comida (lo que cace o lo que muera) o su territorio libre de intrusos; escuchan si les ofrecen sal, hierro o un trato.", salida: "Negociar (piden sal o hierro), alejarse de su ciénaga o espantarlos con fuego." },
  { id: "sirena", nombre: "Sirena en el estuario", familia: "monstruos", tipo: "peligro", regiones: ["Hollín", "Aldenmar"], peligro: 3, cuantos: [1, 2], estaciones: ["Verano", "Primavera"], peso: 1, bestiario: "Sirena", quienes: "Una voz hermosa que llama desde el agua en la niebla.", quieren: "Que alguien se acerque a la orilla.", salida: "Tapones en los oídos, no responder o negociar (piden un nombre o un amante).", botin: 'origen: "saqueo", criatura: "Sirena", region: "costa"' },
  { id: "leshen", nombre: "Leshen del bosque viejo", familia: "monstruos", tipo: "combate", regiones: ["Velo Rojo"], peligro: 4, cuantos: [1, 1], peso: 1, bestiario: "Leshen", quienes: "El guardián del bosque que sale cuando se tala, se quema o se caza sin permiso.", quieren: "Que se vayan los que dañan el bosque.", salida: "Dejar una ofrenda, replantar o salir del bosque; el fuego lo enfurece." },
  { id: "duende", nombre: "Duende travieso", familia: "monstruos", tipo: "peligro", regiones: ["Velo Rojo", "Hollín"], peligro: 1, cuantos: [1, 3], estaciones: ["Primavera", "Verano"], peso: 2, bestiario: "Duende", quienes: "Un ser diminuto que desata cordones, mueve piedras de sitio y pierde viajeros por capricho.", quieren: "Divertirse y que lo traten con respeto.", salida: "Un regalo, su nombre dicho en voz alta o hierro frío." },
  { id: "gargola", nombre: "Gárgola de una torre", familia: "monstruos", tipo: "combate", regiones: ["Aldenmar", "Karak"], peligro: 2, cuantos: [1, 2], peso: 1, bestiario: "Gárgola", quienes: "Una talla que se mueve cuando alguien entra en la torre o el puente que guarda.", quieren: "Que nadie pase.", salida: "Pasar sin tocar lo que guarda, o romperla con un maza." },
  { id: "ulfhedinn", nombre: "Ulfhedinn (hombre lobo) en la noche", familia: "monstruos", tipo: "combate", regiones: ["Agujas", "Velo Rojo", "Marca Hueca"], peligro: 4, cuantos: [1, 2], soloUnoHastaNivel: 7, momento: "noche", peso: 1, bestiario: "Ulfhedinn", quienes: "Un hombre lobo gris y de ojos de brasa (en pareja, a niveles altos), mitad guerrero y mitad bestia, que aúlla antes de cargar contra lo primero que ve.", quieren: "Nada: siguen en la furia en que murieron.", salida: "Huir (no cansan, pero tampoco persiguen más allá de su campo), el rito de sal y fuego sobre el que caiga, o fuego grande." },
  { id: "hombre_oso", nombre: "Hombre oso en el claro", familia: "monstruos", tipo: "combate", regiones: ["Agujas", "Velo Rojo"], peligro: 4, cuantos: [1, 1], peso: 1, bestiario: "Hombre oso", quienes: "Un hombre oso encorvado y de ojos de brasa, mitad berserker y mitad bestia, que gruñe y defiende a zarpazos el trozo de bosque que tomó por cubil.", quieren: "Nada: sigue en la furia en que murió y no tolera a nadie en su cubil.", salida: "Dejarlo atrás (no persigue lejos), fuego grande o el rito de sal y fuego sobre su cuerpo caído." },
  { id: "basilisco", nombre: "Basilisco en las ruinas", familia: "monstruos", tipo: "peligro", regiones: ["Karak", "Marca Hueca"], peligro: 3, cuantos: [1, 1], peso: 2, bestiario: "Basilisco", quienes: "Estatuas de viajeros en un patio: algo de ojos fríos las hizo.", quieren: "Que nadie turbe su nido.", salida: "Espejos, mirar de reojo, rodear por arriba." },
  { id: "manticora", nombre: "Mantícora en los páramos", familia: "monstruos", tipo: "combate", regiones: ["Marca Hueca"], peligro: 3, cuantos: [1, 1], peso: 2, bestiario: "Mantícora", quienes: "Una bestia de rostro casi humano que juega con la comida.", quieren: "Presa y conversación cruel.", salida: "Le gustan los acertijos: hablar puede ganar tiempo." },
  { id: "gorgon", nombre: "Gorgon en su coto", familia: "fauna", tipo: "combate", regiones: ["Marca Hueca", "Agujas", "Karak"], peligro: 3, cuantos: [1, 1], estaciones: ["Primavera", "Verano", "Otoño"], peso: 2, bestiario: "Gorgon", quienes: "Un toro de escamas de herrumbre que escarba entre estatuas de ciervos, mulas y viajeros: su coto, en una cantera, una fuente seca o una mina abandonada.", quieren: "Defender su territorio y comer mineral; embiste y respira su vaho gris contra quien se adentra en el coto.", salida: "No cruzar su coto (lo marcan las estatuas); dejarle carne de caza lejos del grupo; no mirar ni respirar el vaho gris (taparse la boca y apartar la vista); una maza lo hiere mejor que el filo." },
  { id: "bakunawa", nombre: "Bakunawa en el mar", familia: "monstruos", tipo: "peligro", regiones: [], mar: true, peligro: 5, cuantos: [1, 1], momento: "noche", peso: 1, bestiario: "Bakunawa", quienes: "Una serpiente-dragón marina que se alza del agua en una noche de luna llena con los ojos en el cielo: la luz se apaga a su alrededor y, en la costa o a bordo, la gente golpea ollas y gongs. Nunca sale a tierra: solo ataca naves y la orilla a pocos metros del agua.", quieren: "La luna: se la lleva a la boca; ataca solo a lo que se le pone delante (naves, gente en la orilla) o a quien le roba la oscuridad.", salida: "Ruido estruendoso y sostenido (gongs, campanas, cuernos, ollas) que le hace soltar la luna; alejarse del agua y no mirarla (en tierra firme lejos de la orilla no puede alcanzar a nadie, salvo con el aliento); no luchar de noche cerca del mar; se sumerge y se va si se la hiere mucho, y si tenía a alguien dentro, lo escupe antes.", botin: 'origen: "saqueo", criatura: "Bakunawa", region: "mar"' },
  // ---- humanos
  { id: "bandoleros", nombre: "Bandoleros del camino", familia: "humanos", tipo: "combate", regiones: [], peligro: 1, cuantos: [3, 6], peso: 8, quienes: "Salteadores desesperados: campesinos arruinados y desertores con garrotes y ballestas viejas.", quieren: "Bolsas, armas y caballos; no quieren morir por unas monedas.", salida: "Se rinden o huyen si su cabecilla cae; se les puede pagar un peaje o convencerlos.", stats: "ataque +3, CA 12, 9 PV, garrote o ballesta" },
  { id: "desertores", nombre: "Desertores de la Compañía del Cuervo", familia: "humanos", tipo: "social", regiones: ["Aldenmar", "Marca Hueca"], peligro: 2, cuantos: [2, 4], peso: 4, quienes: "Mercenarios que huyen de una paga que no llegó (o de algo que vieron en la muralla).", quieren: "Pasar desapercibidos y comer; saben cosas que el Cuervo oculta.", salida: "Se les puede comprar información, ayudar, delatar o enfrentar.", stats: "ataque +4, CA 14, 16 PV, veteranos" },
  { id: "cazarrecompensas", nombre: "Cazarrecompensas tras uno de los PJ", familia: "humanos", tipo: "combate", regiones: [], peligro: 2, cuantos: [2, 3], peso: 3, quienes: "Profesionales con cartel de recompensa y red de captura: quieren al vivo.", quieren: "Cobrar por alguien del grupo (o por un PNJ que viaja con él).", salida: "Se puede negociar, pagarles más o convencerlos de que el cartel miente.", stats: "ataque +4, CA 14, 18 PV, redes y porras" },
  { id: "contrabandistas", nombre: "Contrabandistas de Hollín", familia: "humanos", tipo: "social", regiones: ["Ciénagas", "Aldenmar"], peligro: 1, cuantos: [2, 4], peso: 4, quienes: "Barqueros con un cargamento que no debe ver la Inquisición.", quieren: "Que nadie hable; buscan quien les cubra o a quien silenciar.", salida: "Trato, soborno, chantaje o un trabajo a cambio de silencio.", stats: "ataque +3, CA 12, 11 PV, dagas y ballestas ligeras" },
  { id: "saqueadores", nombre: "Saqueadores de ruinas", familia: "humanos", tipo: "combate", regiones: ["Karak", "Marca Hueca", "Agujas"], peligro: 2, cuantos: [3, 5], peso: 3, quienes: "Buscadores de reliquias que ya cavaron demasiado hondo.", quieren: "Quedarse con lo que encuentren (y con lo que lleve el grupo).", salida: "Pueden aliarse contra algo peor, o repartirse el botín.", stats: "ataque +3, CA 13, 12 PV, picos y hachas" },
  { id: "resurreccionistas", nombre: "Ladrones de cadáveres", familia: "humanos", tipo: "social", regiones: ["Aldenmar"], peligro: 1, cuantos: [2, 3], momento: "noche", peso: 3, quienes: "Gente de las Hermanas de la Sutura sin licencia, que vende cuerpos frescos a cirujanos.", quieren: "No ser vistos: un cadáver fresco vale más que una bolsa.", salida: "Tratar con ellos, delatarlos a la Inquisición o seguirlos hasta su comprador.", stats: "ataque +2, CA 11, 8 PV, palas y cuchillos" },
  // ---- inquisición, culto, corte
  { id: "inquisicion", nombre: "Patrulla de la Llama Gris", familia: "inquisicion", tipo: "social", regiones: ["Aldenmar"], peligro: 2, cuantos: [3, 5], peso: 2, quienes: "Purificadores con antorchas y escritos de licencia: buscan brujas, varg y nacidos pálidos.", quieren: "Comprobar licencias y encontrar un culpable.", salida: "Papeles en regla, un soborno, un chivo expiatorio o una buena mentira; la violencia llama a más." , stats: "ataque +4, CA 15, 20 PV, espadas y antorchas" },
  { id: "devotos", nombre: "Devotos del Dios Hambriento", familia: "culto", tipo: "combate", regiones: ["Ciénagas", "Marca Hueca", "Aldenmar"], peligro: 2, cuantos: [3, 5], momento: "noche", peso: 3, quienes: "Fanáticos con cuchillos de hueso que alimentan fosas para que nazca su dios.", quieren: "Sangre para una fosa; o un converso.", salida: "Se les puede infiltrar, engañar o dejar que se destruyan entre ellos.", stats: "ataque +3, CA 11, 11 PV, cuchillos de hueso y fe ciega" },
  { id: "corte", nombre: "Esbirros de la Corte Pálida", familia: "corte_palida", tipo: "combate", regiones: ["Marca Hueca", "Velo Rojo"], peligro: 3, cuantos: [2, 3], momento: "noche", peso: 2, quienes: "Sirvientes pálidos de una vampira: elegantes, rápidos y pacientes.", quieren: "Un mensaje que entregar, una invitación o una cena.", salida: "Hablan: se les puede escuchar, rechazar con cortesía o tenderles una trampa de luz.", stats: "ataque +5, CA 14, 22 PV, estoques y mirada hipnótica" },
  // ---- entorno, sociales y hallazgos
  { id: "niebla", nombre: "Niebla de ceniza", familia: "entorno", tipo: "peligro", regiones: [], peligro: 1, cuantos: [1, 1], estaciones: ["Otoño", "Invierno"], peso: 4, quienes: "Una nube gris que cubre el camino y quema la garganta.", quieren: "(Es el entorno) pierde a quien se separa y esconde lo que acecha dentro.", salida: "Cuerdas, trapos mojados y no separarse; o esperar a que pase." },
  { id: "pantano", nombre: "Pantano hundiente", familia: "entorno", tipo: "peligro", regiones: ["Ciénagas"], peligro: 1, cuantos: [1, 1], estaciones: ["Primavera", "Otoño"], peso: 4, quienes: "El sendero firme desaparece: el cieno traga botas, mochilas y mulas.", quieren: "(Es el entorno) cuesta tiempo y equipo.", salida: "Sondear con varas, ligar cuerdas, un guía local." },
  { id: "derrumbe", nombre: "Derrumbe o puente roto", familia: "entorno", tipo: "peligro", regiones: ["Karak", "Agujas"], peligro: 1, cuantos: [1, 1], estaciones: ["Primavera", "Invierno"], peso: 3, quienes: "Un paso cortado por piedra suelta o un puente podrido.", quieren: "(Es el entorno) obliga a rodear o a arriesgar.", salida: "Cuerdas, un rodeo largo o ayuda ajena." },
  { id: "mensajero", nombre: "Mensajero herido", familia: "social", tipo: "social", regiones: [], peligro: 1, cuantos: [1, 1], peso: 4, quienes: "Alguien herido que huye con un mensaje que no debería llegar a su destino… ni a otro.", quieren: "Entregarlo vivo; teme a quienes lo persiguen.", salida: "Curarlo, escoltarlo o abrir el mensaje: tres caminos distintos." },
  { id: "peregrinos", nombre: "Peregrinos de camino", familia: "social", tipo: "social", regiones: [], peligro: 1, cuantos: [3, 8], momento: "dia", estaciones: ["Primavera", "Verano", "Otoño"], peso: 3, quienes: "Gente cansada hacia un santuario sin dios: llevan noticias, rumores y quizá algo escondido.", quieren: "Compañía y protección; alguno miente sobre quién es.", salida: "Compartir fuego, intercambiar noticias, descubrir al impostor." },
  { id: "mercader", nombre: "Mercader de lo imposible", familia: "social", tipo: "hallazgo", regiones: [], peligro: 1, cuantos: [1, 1], peso: 3, quienes: "Un vendedor ambulante con carro de reliquias dudosas (algunas, de verdad).", quieren: "Vender caro y comprar secretos.", salida: "Regatear, robarle, comprarle un objeto con historia." },
  { id: "campamento", nombre: "Campamento abandonado", familia: "hallazgo", tipo: "hallazgo", regiones: [], peligro: 1, cuantos: [1, 1], peso: 3, quienes: "Un campamento con brasas todavía calientes y nadie a la vista.", quieren: "(Es una escena) cuenta qué pasó con huellas y objetos; puede haber una trampa o un superviviente.", salida: "Investigar con calma revela más que fuerza." },
  { id: "tablon", nombre: "Tablón de buscados", familia: "hallazgo", tipo: "hallazgo", regiones: ["Aldenmar", "Ciénagas"], peligro: 1, cuantos: [1, 1], peso: 3, quienes: "Un tablón de la Llama Gris en la Casa de Registros, el muelle o la plaza: carteles con sello, recompensas y gente que los lee en voz baja.", quieren: "(Es una escena) ofrece trabajo de cazarrecompensas; un funcionario aburrido atiende y un rival puede estar mirando el mismo cartel.", salida: "buscados {accion: ver}: leer los carteles y aceptar uno (consultar_reglas buscados)." },
  { id: "pecio", nombre: "Pecio a la deriva", familia: "hallazgo", tipo: "hallazgo", regiones: [], mar: true, peligro: 1, cuantos: [1, 1], peso: 3, quienes: "Los restos de una nave a flote entre la espuma o varados en una cala: casco abierto, cabos y algún cofre.", quieren: "(Es una escena) cuenta qué le pasó a la nave con lo que dejó atrás; puede haber un superviviente, un cadáver con un diario o algo que aún vive en la bodega.", salida: "Registrar con calma y cuidado con el casco: se hunde si lo cargan.", botin: 'origen: "hallazgo", peligro: 1, region: "mar", cofre: true' },
  // ---- Califato zhalsemenida (desierto; PROPUESTAS a confirmar, solo salen allí)
  { id: "caravana_sal", nombre: "Caravana de sal del Califato", familia: "social", tipo: "social", regiones: ["Califato"], exclusiva: true, peligro: 1, cuantos: [4, 8], momento: "dia", peso: 6, quienes: "Camellos cargados de bloques de sal bajo toldos blancos, con arrieros, un aduanero del Califato y escoltas de lanza y arco: la riqueza del Califato en marcha.", quieren: "Llegar al Puerto de las Salinas sin pérdidas; comerciar, cobrar peaje al que cruza sus rutas y que nadie hable de dónde sale su sal.", salida: "Comerciar (sal de calidad y Frascos de sal a un precio que no es el de Velmora; generar_botin {origen: compra, region: Califato}), unirse como escolta, comprar un rumor o robarla: un robo trae a los escoltas y a toda la aduana." },
  { id: "bandidos_dunas", nombre: "Bandidos de las dunas", familia: "humanos", tipo: "combate", regiones: ["Califato"], exclusiva: true, peligro: 1, cuantos: [3, 6], peso: 9, quienes: "Saqueadores de caravanas a camello, con el rostro envuelto en lino y arcos cortos: salen de entre las dunas al caer el sol.", quieren: "El agua, la sal y los camellos del grupo; no quieren morir por un odre.", salida: "Se rinden si su jefe cae; se les puede pagar un peaje, un guía los despista o los espanta una caravana mayor.", stats: "ataque +3, CA 12, 9 PV, arcos cortos y cimitarras" },
  { id: "emboscada_ruta_sal", nombre: "Emboscada en la ruta de la sal", familia: "humanos", tipo: "combate", regiones: ["Califato"], exclusiva: true, peligro: 2, cuantos: [4, 7], peso: 5, quienes: "Una banda de salteadores que vive de las vías de Zhal: esperan tras una duna o un pozo seco, en el camino a las Salinas o al oasis, y cortan el paso a caravanas y viajeros con ballestas y cimitarras.", quieren: "Sal, agua, bestias de carga y bolsas; algunos, también gente que vender. No quieren pelear contra quien pueda defenderse.", salida: "Pagar el peaje, negociar con su jefe, hacerles creer que la caravana es de la aduana o que hay escolta cerca; se rinden o huyen si cae el cabecilla (generar_botin {origen: saqueo, region: Califato}).", stats: "ataque +4, CA 13, 14 PV, cimitarras, ballestas y túnicas de lino" },
  { id: "esclavistas_caravana", nombre: "Caravana de esclavistas", familia: "humanos", tipo: "social", regiones: ["Califato"], exclusiva: true, peligro: 2, cuantos: [4, 6], peso: 3, quienes: "Mercaderes de personas con guardias a camello y un carro de cautivos encadenados que cruza las dunas hacia un mercado sin licencia. En Zhal la esclavitud existe y casi nadie la nombra en voz alta; aquí solo se ve el carro, el silencio de los cautivos y los papeles que el mercader no quiere enseñar.", quieren: "Llegar al mercado con la mercancía viva y sin pagar tasas ni dar explicaciones; que nadie mire sus papeles.", salida: "Liberar a los cautivos (por la fuerza, comprándolos, o denunciando al mercader ante una aduana del califa Ṣalāḥ ad-Dīn que no mire a otro lado), seguirlos hasta el mercado, sobornar a un guardia, o dejarlos pasar y cargar con ello. Cada cautivo tiene nombre, oficio y alguien que lo busca (un gancho de misión); tono sobrio, sin escenas gráficas.", stats: "ataque +4, CA 13, 16 PV, látigos, cimitarras y ballestas" },
  { id: "contrabandistas_sal", nombre: "Contrabandistas de sal sin tasar", familia: "social", tipo: "social", regiones: ["Califato"], exclusiva: true, peligro: 1, cuantos: [2, 5], peso: 4, quienes: "Arrieros con mulas cargadas de sal sin precinto del monopolio, que se salen de la ruta oficial para esquivar las aduanas del Califato; llevan también salvoconductos falsos y algún fardo robado.", quieren: "Pasar la carga a un comprador sin que la aduana la tase; comprar silencio o, si hace falta, cambiar de ruta.", salida: "Comprarles sal barata, escoltarlos, venderles un rumor, denunciarlos a la aduana (o chantajearlos): el contrabando de sal enfada al califa, pero la sal sin tasar sigue siendo sal (generar_botin {origen: saqueo, region: Califato})." },
  { id: "mercado_negro", nombre: "Mercado negro entre las dunas", familia: "hallazgo", tipo: "hallazgo", regiones: ["Califato"], exclusiva: true, peligro: 1, cuantos: [1, 1], peso: 3, quienes: "Un caravasar abandonado o un pozo con toldos que solo aparece a ciertas horas: sal sin tasar, salvoconductos y sellos falsos, mercancía robada, información y, al fondo, el mercado de esclavos que todos fingen no ver. Lo vigila gente armada que paga a quien tiene que pagar.", quieren: "(Es una escena) un mercado sin licencia: se compra y se vende casi todo, y los vendedores no quieren testigos ni peleas dentro; un comprador puede reconocer a alguien a quien buscaba.", salida: "Comprar, vender o sobornar (generar_botin {origen: compra, region: Califato}), seguir una pista hasta un traficante, liberar o rescatar a un cautivo (con plan y con riesgo), o denunciarlo en la ciudad; tono sobrio, sin escenas gráficas." },
  { id: "gusano_arena", nombre: "Gusano de arena en las dunas", familia: "monstruos", tipo: "combate", regiones: ["Califato"], exclusiva: true, peligro: 4, cuantos: [1, 1], peso: 2, bestiario: "Gusano de arena", quienes: "La arena de una duna se mueve sin viento y, de golpe, un gusano Gargantuano revienta el suelo bajo los pies del grupo: sin ojos, siente las vibraciones, de día y de noche. Las Dunas de huesos le deben el nombre.", quieren: "Comerse a lo que camina sobre su duna: camellos, caravanas, viajeros.", salida: "Caminar sin ritmo, dejar las monturas lejos, un ruido estruendoso que lo desoriente, cruzar por roca firme o por el aire; los caravaneros trazan rutas lejos de sus madrigueras. Si se supera su emboscada (Percepción CD 20) hay tiempo para correr hacia roca." },
  { id: "cazadores_brujas_califato", nombre: "Cazadores de brujas del oficio original", familia: "humanos", tipo: "social", regiones: ["Califato"], exclusiva: true, peligro: 2, cuantos: [2, 3], peso: 3, quienes: "Rastreadores del Califato con shotels, látigos y cuadernos de runas: siguen el rastro de alguien que, según un cartel o un aldeano, practica magia negra.", quieren: "Encontrar a su presa, y comprobar antes de juzgar («primero se rastrea, luego se juzga»); desconfían de quien huele a magia.", salida: "Demostrar que no se es la presa, ayudarlos con el rastro o convencerlos de que el cartel miente; un fugitivo que se les cruza se las verá con ellos.", stats: "ataque +5, CA 14, 24 PV, shotels ribeteados de plata, látigo y sal" },
  { id: "tormenta_arena", nombre: "Tormenta de arena", familia: "entorno", tipo: "peligro", regiones: ["Califato"], exclusiva: true, peligro: 1, cuantos: [1, 1], estaciones: ["Primavera", "Verano"], peso: 5, quienes: "Un muro ocre en el horizonte que borra el cielo: la arena entra por todas partes y se pierde el rumbo y a los que se separan.", quieren: "(Es el entorno) cuesta agua, rumbo, tiempo y animales.", salida: "Refugio detrás de una duna o una ruina, telas húmedas sobre la cara, cuerdas entre todos y esperar a que pase." },
  { id: "huesos_caravana", nombre: "Restos de una caravana en las dunas", familia: "hallazgo", tipo: "hallazgo", regiones: ["Califato"], exclusiva: true, peligro: 1, cuantos: [1, 1], peso: 3, quienes: "Los restos de una caravana que el viento destapa en las Dunas de huesos: arrieros, camellos y fardos resecos, conservados por la sal del suelo. Los muertos de Zhal no se alzan: aquí solo hay silencio, huesos y cosas que se quedaron.", quieren: "(Es una escena) cuenta qué le pasó a la caravana (sed, bandidos, una tormenta de arena) y qué dejó atrás: agua en un odre, cartas de porte, un mapa de pozos.", salida: "Se registra con calma; si hay algo vivo cerca (bandidos, una bestia de las dunas), se anuncia con otro encuentro, no con muertos que se levantan." },
  { id: "manticora_dunas", nombre: "Mantícora de las dunas", familia: "monstruos", tipo: "combate", regiones: ["Califato"], exclusiva: true, peligro: 3, cuantos: [1, 1], peso: 2, bestiario: "Mantícora", quienes: "Una bestia de rostro casi humano que sigue desde las crestas a las caravanas rezagadas.", quieren: "Presa y conversación cruel.", salida: "Le gustan los acertijos: hablar puede ganar tiempo; una caravana grande la disuade." },
  { id: "djinn_dunas", nombre: "Djinn en una duna", familia: "monstruos", tipo: "peligro", regiones: ["Califato"], exclusiva: true, peligro: 3, cuantos: [1, 1], momento: "dia", peso: 1, bestiario: "Djinn", quienes: "Un remolino de arena con voz que se queda quieto ante el grupo y ofrece un trato.", quieren: "Cumplir un deseo al pie de la letra… y que cueste.", salida: "No pedir nada, pedirlo con precisión o rodear su duna sin mirarlo." },
  // ---- Islas del norte (Skandia): PROPUESTAS a confirmar, solo salen allí
  { id: "lobos_skandia", nombre: "Jauría de lobos del hielo", familia: "fauna", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 1, cuantos: [3, 6], estaciones: ["Otoño", "Invierno"], peso: 7, bestiario: "Lobo de Ceniza", quienes: "Lobos flacos de pelaje claro que siguen los rastros por la nieve: el invierno es largo y el hambre, más.", quieren: "Comida; un animal herido o una presa fácil.", salida: "Fuego, carne que lanzar y no correr: prefieren la presa que huye." },
  { id: "berserkers_skandia", nombre: "Berserkers de un clan", familia: "humanos", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 2, cuantos: [2, 4], peso: 4, quienes: "Guerreros de un clan de las islas con hachas a dos manos y pieles: si el jarl lo ordena o hay sangre de por medio, entran en furia.", quieren: "Honor, botín de las naves o el pago de una deuda de sangre; respetan a quien no teme mirarlos.", salida: "Pagar el precio de la deuda, un duelo, la palabra de un jarl o demostrar que se es de otro clan.", stats: "ataque +5, CA 13, 26 PV, hachas a dos manos; en furia resisten el daño físico" },
  { id: "ventisca_skandia", nombre: "Ventisca sobre los fiordos", familia: "entorno", tipo: "peligro", regiones: ["Skandia"], exclusiva: true, peligro: 1, cuantos: [1, 1], estaciones: ["Otoño", "Invierno"], peso: 6, quienes: "Un muro blanco que cae en minutos: no se ve la mano delante de la cara y el frío mata más que cualquier hacha.", quieren: "(Es el entorno) pierde a quien se separa y se cobra dedos, caballos y rumbo.", salida: "Refugio, cuerdas entre todos, fuego bajo techo y esperar; o llegar a un poblado antes." },
  { id: "hielo_fiordo", nombre: "Hielo quebradizo sobre un fiordo", familia: "entorno", tipo: "peligro", regiones: ["Skandia"], exclusiva: true, peligro: 1, cuantos: [1, 1], estaciones: ["Primavera", "Otoño"], peso: 3, quienes: "El atajo helado entre dos poblados cruje bajo los pies: bajo el hielo, agua que mata en minutos.", quieren: "(Es el entorno) cuesta equipo y, si sale mal, vidas.", salida: "Sondear con varas, repartir el peso, un rodeo largo o un guía local." },
  { id: "wyverno_skandia", nombre: "Ataque de wyrm: un wyverno sobre el poblado", familia: "monstruos", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 3, cuantos: [1, 1], peso: 2, bestiario: "Wyverno", quienes: "Un wyrm baja desde el cielo gris sobre un poblado, un rebaño o una nave en el fiordo: los gritos y el fuego de las atalayas ya lo anuncian.", quieren: "Un solo cuerpo (una vaca, un guerrero, un marinero) que llevarse al nido.", salida: "Cubierto y en grupo pierde interés; los arqueros de las atalayas y el fuego lo espantan; también se puede ayudar a evacuar." },
  { id: "dragon_skandia", nombre: "Ataque de dragón a una fortaleza", familia: "monstruos", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 4, cuantos: [1, 1], estaciones: ["Invierno"], peso: 1, bestiario: "Dragón joven de ceniza", quienes: "Un dragón de ceniza llega con el hambre del invierno sobre una fortaleza o un poblado: las campanas suenan, los tejados arden y el hielo humea.", quieren: "Comida, y el calor de los hogares y del metal de las fortalezas; ataca lo que se mueve.", salida: "Refugio en piedra, ballestas y arpones contra su vuelo, fuego que no lo daña (es inmune)… y no luchar a la vez contra él y contra el frío; pocos lo derrotan, muchos lo sobreviven." },
  { id: "oso_blanco_skandia", nombre: "Oso blanco sobre el hielo del fiordo", familia: "fauna", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 2, cuantos: [1, 1], estaciones: ["Invierno", "Primavera"], peso: 5, bestiario: "Oso blanco de los fiordos", quienes: "Un oso blanco que ha olido las provisiones y cruza el hielo hacia el grupo, tanteando dónde cruje.", quieren: "Comer: el invierno también es largo para él.", salida: "Carne o pescado que lanzar, fuego y ruido todos juntos, o salir del hielo a la roca." },
  { id: "draugr_skandia", nombre: "Draugr en su túmulo", familia: "no-muertos", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 3, cuantos: [1, 2], soloUnoHastaNivel: 7, momento: "noche", peso: 7, bestiario: "Draugr", quienes: "Un túmulo abierto, plata a la vista y un muerto de barba escarchada que se levanta a defenderla (a niveles altos, dos hermanos de armas).", quieren: "Que nadie se lleve nada de lo suyo.", salida: "No tocar el ajuar o devolverlo, salir de sus piedras, o darle descanso con el rito de sal y fuego sobre su cuerpo caído." },
  { id: "trol_escarcha_skandia", nombre: "Trol de escarcha en el paso", familia: "monstruos", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 3, cuantos: [1, 1], estaciones: ["Invierno"], peso: 4, bestiario: "Trol de escarcha", quienes: "Un trol gris azulado agazapado bajo un puente de piedra o en una morrena, muerto de hambre.", quieren: "Carne: la de las bestias de carga le vale igual.", salida: "Fuego a la vista (lo teme porque no se cura de él), entregarle una presa, o rodear el paso." },
  { id: "jotunn_skandia", nombre: "Jötunn que cobra el paso", familia: "monstruos", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 4, cuantos: [1, 1], estaciones: ["Invierno"], peso: 2, bestiario: "Jötunn", quienes: "Un gigante de hielo sentado en mitad del paso como en su casa: pregunta quién cruza y qué trae.", quieren: "Un tributo digno (ganado, plata, hierro, una buena historia o un juramento) y respeto.", salida: "Hablar y pagar el tributo, ofrecerle un trato o un servicio, o dar la vuelta: no empieza él si se le trata con respeto." },
  { id: "hafgufa_skandia", nombre: "Hafgufa: una isla que no está en la carta", familia: "monstruos", tipo: "peligro", regiones: ["Skandia"], exclusiva: true, altaMar: true, peligro: 5, cuantos: [1, 1], peso: 1, bestiario: "Hafgufa", quienes: "Un islote con algas y gaviotas donde la carta marca mar abierto; los peces saltan hacia él y el agua huele dulce.", quieren: "Comer: bancos de peces, y lo que venga con ellos.", salida: "Reconocerlo a tiempo y virar, no desembarcar, soltar la pesca por la borda y remar o huir con buen viento.", botin: 'origen: "saqueo", criatura: "Hafgufa", region: "Skandia"' },
  // criaturas del continente que también viven en las islas
  { id: "ulfhedinn_skandia", nombre: "Ulfhedinn en un campo de clanes", familia: "monstruos", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 4, cuantos: [1, 2], soloUnoHastaNivel: 7, momento: "noche", peso: 2, bestiario: "Ulfhedinn", quienes: "Un hombre lobo gris y de ojos de brasa que ronda un viejo campo de batalla entre clanes (en pareja, a niveles altos).", quieren: "Nada: siguen en la furia en que murieron.", salida: "Huir hasta un poblado, el rito de sal y fuego sobre el que caiga, o fuego grande." },
  { id: "hombre_oso_skandia", nombre: "Hombre oso en una cueva de las islas", familia: "monstruos", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 4, cuantos: [1, 1], peso: 1, bestiario: "Hombre oso", quienes: "La cueva donde se pensaba dormir ya tiene dueño: encorvado, de ojos de brasa y olor a ceniza fría.", quieren: "Nada: no tolera a nadie en su cubil.", salida: "Salir de la cueva (no persigue lejos), fuego grande o el rito de sal y fuego sobre su cuerpo caído." },
  { id: "wendigo_skandia", nombre: "Wendigo del hambre del invierno", familia: "monstruos", tipo: "combate", regiones: ["Skandia"], exclusiva: true, peligro: 4, cuantos: [1, 1], momento: "noche", estaciones: ["Invierno"], peso: 3, bestiario: "Wendigo", quienes: "Algo alto y famélico que sigue al grupo por la nieve sin dejar huellas; los jarls no hablan de las aldeas que se quedaron sin grano.", quieren: "Carne, y que el hambre del grupo se le parezca cada vez más.", salida: "Fuego grande y constante (no cruza una hoguera), no responder a las voces y no viajar con hambre." },
  // ---- La Salida de Skandia en la costa de Velmora (solo partidas con `reglas_skandia`)
  { id: "nave_skandia", nombre: "Nave saqueadora de Skandia", costa: true, familia: "humanos", tipo: "combate", regiones: ["Aldenmar", "Ciénagas", "Hollín"], exclusiva: true, skandia: true, peligro: 2, cuantos: [4, 7], estaciones: ["Otoño"], peso: 0.7, quienes: "Una nave larga de vela remendada toca tierra en una cala o un estuario: skandios flacos con hachas y escudos que vienen a por grano, ganado y plata antes de que el mar de su casa se hiele del todo.", quieren: "Comida y algo de valor que llevar o gastar en casa, con las menos bajas posibles: tienen familias esperando una ración.", salida: "Pagarles un rescate en grano o plata, contratarlos (se alquilan mejor que saquean), parlamentar con quien manda o demostrar que la aldea cuesta más de lo que da: se van.", stats: "ataque +4, CA 13, 16 PV, hachas, escudos y alguna lanza" },
  { id: "banda_skandia", nombre: "Banda skandia que busca contrato", familia: "humanos", tipo: "social", regiones: ["Aldenmar", "Ciénagas", "Hollín"], exclusiva: true, skandia: true, peligro: 2, cuantos: [3, 5], estaciones: ["Otoño"], peso: 0.7, quienes: "Un grupo de hombres y mujeres de Skandia con sus armas envueltas en piel, que ofrece sus brazos en una taberna, un muelle o un cruce de caminos; alguno piensa probar suerte en la Compañía del Cuervo.", quieren: "Un contrato con paga y techo para pasar el invierno; no quieren pelear gratis.", salida: "Contratarlos, recomendarlos, comprarles pieles, ámbar o hierro frío, o invitarlos a comer y escuchar lo que han visto en el camino.", stats: "ataque +5, CA 13, 22 PV, hachas a dos manos y escudos" },
  { id: "naufragos_skandia", nombre: "Náufragos skandios hambrientos", familia: "social", tipo: "social", regiones: ["Aldenmar", "Ciénagas", "Hollín"], exclusiva: true, skandia: true, peligro: 1, cuantos: [2, 6], estaciones: ["Otoño"], peso: 0.7, quienes: "Supervivientes de una nave rota, ateridos junto a una hoguera de restos: comen lo que encuentran y esconden el hambre con orgullo. La gente de la costa ya habla de saqueadores.", quieren: "Comer, secarse y no volver a casa con las manos vacías.", salida: "Darles comida y abrigo, buscarles trabajo o pasaje, mediar con los aldeanos; si se les acorrala, pelean por desesperación.", stats: "ataque +3, CA 11, 9 PV, cuchillos y remos" },
];

/** Palabras que delatan la familia de un enemigo a partir de su nombre. */
const FAMILIAS: [RegExp, string][] = [
  [/hambrient|ghul|zombi|esquelet|no-?muert|banshee|espectro|cad[aá]ver|gigante de hueso|madre de los hambrientos/i, "no-muertos"],
  [/inquisi|llama gris|purificador/i, "inquisicion"],
  [/lobo|jaur[ií]a|bestia|wyverno|mant[ií]cora|basilisco|troll|ogro|drag[oó]n/i, "monstruos"],
  [/cultist|devoto|dios hambriento/i, "culto"],
  [/vampir|corte p[aá]lida|reina p[aá]lida|esbirro/i, "corte_palida"],
  [/bandol|salteador|bandid|desertor|mercenari|cazarrecompensas|contraband|saqueador|ladr[oó]n/i, "humanos"],
];

export function familiaDe(nombre: string): string {
  for (const [re, f] of FAMILIAS) if (re.test(nombre)) return f;
  return nombre.toLowerCase().replace(/\s*\d+$/, "").trim();
}

/** El bonus especial de cada región: qué familias de enemigos pesan más allí y cuánto se acerca un jefe. */
export interface BonusRegion {
  /** Multiplicadores por familia (1 = sin bonus). */
  familias: Record<string, number>;
  /** Probabilidad extra (puntos porcentuales) de que el encuentro tenga que ver con un jefe fuera de su zona. */
  jefe: number;
  nota: string;
}
export const BONUS_REGION: Record<string, BonusRegion> = {
  Aldenmar: { familias: { humanos: 1.8, inquisicion: 1.5, culto: 1.3, social: 1.4 }, jefe: 2, nota: "ciudad de intrigas: abundan los humanos con intereses (bandas, desertores, cazarrecompensas), la Llama Gris y los cultos subterráneos" },
  "Ciénagas": { familias: { monstruos: 2, entorno: 1.6, culto: 1.4, humanos: 1.2 }, jefe: 3, nota: "cieno y fosas: trolls y monstruos de pantano, peligros del terreno y devotos que alimentan la fosa sin fondo" },
  Karak: { familias: { monstruos: 1.8, entorno: 1.7, humanos: 1.3 }, jefe: 3, nota: "ruinas enanas selladas: monstruos de cueva, derrumbes y saqueadores atraídos por lo que duerme abajo" },
  "Velo Rojo": { familias: { fauna: 2.2, "no-muertos": 1.4, corte_palida: 1.6, social: 0.8 }, jefe: 4, nota: "bosque de voces: jaurías y bestias, espectros y los emisarios pálidos de la Corte" },
  "Marca Hueca": { familias: { "no-muertos": 2, monstruos: 1.5, corte_palida: 1.5, humanos: 1.1 }, jefe: 5, nota: "campo de batalla de un siglo: muertos alzados, monstruos del páramo y la sombra de la Corte Pálida" },
  Agujas: { familias: { monstruos: 2, entorno: 1.6, culto: 1.2 }, jefe: 3, nota: "cumbres y monasterios: wyvernos y dragones, pasos peligrosos y flagelantes fanáticos" },
  // Zonas nuevas (PROPUESTA a confirmar)
  Califato: { familias: { humanos: 2, social: 1.5, entorno: 1.5, monstruos: 1.2 }, jefe: 2, nota: "desierto de caravanas: más bandidos en las vías (rutas de sal, caminos a las Salinas y al oasis), contrabandistas, mercado negro y caravanas de esclavistas, bandidos de las dunas, caravanas de sal y sus escoltas, cazadores de brujas, tormentas de arena y restos de caravanas (sin Hambrientos: el suelo de sal impide que los muertos se alcen)" },
  Skandia: { familias: { fauna: 1.8, humanos: 1.4, entorno: 1.6, monstruos: 1.3, "no-muertos": 1.5 }, jefe: 3, nota: "islas heladas: lobos y osos blancos, clanes de berserkers, ventiscas y hielo, túmulos y troles, y de vez en cuando un gigante, un wyrm o un dragón" },
};

export function bonusDe(region: string): { clave: string; bonus: BonusRegion } | null {
  const k = Object.keys(BONUS_REGION).find((x) => region.toLowerCase().includes(x.toLowerCase()));
  return k ? { clave: k, bonus: BONUS_REGION[k] } : null;
}

/** Jefes que pueden aparecer fuera de su zona, con el plan que los trae y las razones posibles. */
interface JefeFuera {
  /** Nombre (o parte) en el bestiario. */
  bestiario: string;
  corto: string;
  /** Dónde suele estar (trozos de nombre de región). */
  zona: string[];
  /** Nivel medio a partir del cual puede dar la cara en persona; por debajo, solo sus señales. */
  minNivel: number;
  plan: string;
  razones: string[];
  senales: string;
  /** Con quién está enfrentado (si el otro está activo cerca, chocan). */
  enemigo?: string;
}
export const JEFES_FUERA: JefeFuera[] = [
  { bestiario: "Kuru", corto: "Kuru", zona: [], minNivel: 4, plan: "Cazar la próxima leyenda: sigue el rastro de quien porte reliquias, Ceniza o un destino marcado (quizá alguien del grupo).", razones: ["Sigue a un objetivo del grupo o a un PNJ que viaja con él", "Un contrato: alguien ha pagado por la cabeza de una criatura legendaria que el grupo está a punto de encontrar", "Persigue a otro jefe y el grupo está en su camino"], senales: "Una pieza cazada con una limpieza que ninguna banda tiene, un campamento sin huellas, un cadáver legendario desollado con oficio, preguntas sobre «quién lleva algo antiguo»" },
  { bestiario: "Vaerth", corto: "Vaerth", zona: ["Aldenmar"], minNivel: 4, plan: "Reunir rostros y esencias hasta tener los de alguien que importe: busca a quien lleve un apellido, un cargo o un talento valioso.", razones: ["Ha robado la cara de un PNJ que el grupo conoce y la lleva por el camino", "Sigue a una víctima que huyó de Aldenmar", "Sustituye a un contacto del grupo para llegar a un tesoro"], senales: "Un conocido que actúa raro, que olvida algo que sabía o que sabe algo que no debería; mercaderes con la misma voz en dos sitios" },
  { bestiario: "Ilvara", corto: "Ilvara", zona: ["Agujas"], minNivel: 4, plan: "Cumplir una profecía de muerte que ya escribió: va tejiendo el mañana de unos pocos hacia un lugar concreto.", razones: ["Un encargo de la misión es en realidad una profecía suya que necesita que se cumpla", "Ha enviado a un emisario ciego a recoger algo del camino del grupo", "Un hilo de su telar ha cruzado a uno de los personajes"], senales: "Una profecía de muerte escrita en una pared o anunciada por un desconocido; hilos de plata en las puertas; un PNJ que «ya sabía» lo que pasaría" },
  { bestiario: "Vaskar", corto: "Vaskar", zona: ["Velo Rojo"], minNivel: 5, plan: "Romper su maldición y volver a ser humano (cree que la Falange de Kashi lo conseguirá, y se equivoca: la Falange no tiene poder para romper nada): llama a los Varg, que son de su sangre, y rastrea el Colmillo del Eclipse (el diente del hijo de la luna) o cualquier rito que prometa liberarlo. Sigue siendo el traidor de siempre: engaña y usa a quien le sirva.", razones: ["Un Varg del grupo (o su contacto) ha sido llamado por su sangre", "Busca la Falange de Kashi (la única reliquia de Kashi; puede estar fuera del Velo Rojo); sus sentidos malditos no la detectan y solo un humano puede usarla (en luna llena, noche en que él no puede salir), así que necesita manos humanas ajenas: puede engañar, chantajear o reclutar al grupo para que la encuentre", "Persigue el Colmillo del Eclipse o un grimorio de magia negra que cree que lo libera", "Huye o ataca a la Inquisición del Juez, su enemigo, y la misión se cruza", "La misión lleva el olor de su manada"], senales: "Aullidos que ningún lobo da, huellas de un tamaño imposible, Varg que se transforman sin querer, dientes de lobo con signos de magia negra", enemigo: "El Juez Sin Ojos (el primer Inquisidor): su enemigo desde la época de los dioses por su magia negra y la ofensa a los dioses; llegó tarde a juzgarlo y Kashi le retiró el favor. Si el Juez o la Llama Gris están activos cerca, chocan." },
  { bestiario: "Juez Sin Ojos", corto: "El Juez", zona: ["Aldenmar"], minNivel: 5, enemigo: "Vaskar, el Lobo del Eclipse: su enemigo desde la época de los dioses (magia negra, ofensa a los dioses); llegó tarde a juzgarlo y Kashi le retiró su favor; quemar a los Varg es parte de esa guerra.", plan: "Dictar su sentencia sobre un culpable que ya eligió y custodiar lo divino: ve la naturaleza divina y maldita de todo, persigue reliquias de los dioses, magia negra y maldiciones, y no olvida la sentencia pendiente contra Vaskar y los Varg.", razones: ["Un PNJ del grupo es su culpable y viaja con ellos", "La misión transporta algo que él considera un pecado", "Ha detectado una reliquia divina o una maldición que el grupo lleva (puede ser la Falange de Kashi o la marca de un Varg)", "Sigue a un fugitivo que juró no ser juzgado"], senales: "Sentencias clavadas en puertas, confesiones forzadas que llegan por rumores, acólitos de la Llama Gris con vendas en los ojos" },
  { bestiario: "Ysolde", corto: "Ysolde", zona: ["Marca Hueca"], minNivel: 5, plan: "Extender su imperio pálido (la idea imperialista por la que mató a su padre, Dracone): someter primero la Marca Hueca entera y después Velmora, con Aldenmar como premio; busca sangre noble, un heredero, aliados o a quien pueda convertir en servidor, y a los «Fieles del Primus», leales a su padre.", razones: ["Un invitado de su corte ha sido «invitado» fuera de su zona", "La misión toca una promesa que ella hizo hace siglos", "Quiere el cuerpo de alguien que el grupo protege"], senales: "Invitaciones sin remitente, esbirros muy corteses, animales que se acercan en silencio, un banquete preparado para el grupo" },
  { bestiario: "Madre de los Hambrientos", corto: "La Madre de los Hambrientos", zona: ["Ciénagas"], minNivel: 5, plan: "Parir una nueva marea: sus Hambrientos buscan carne y llevan un olor hacia algo que ella desea.", razones: ["Sus crías se desbordan por un camino nuevo porque algo se ha roto en la fosa", "Un culto la está moviendo (o alimentando) hacia otra fosa"], senales: "Manadas de Hambrientos que llegan juntos y de una sola dirección, olor a carne licuada, fosas que se hunden" },
];

/** El cuarto regente (solo con `reglas_califa`): casi nunca da la cara fuera del Califato; actúa por emisarios y servidores. */
const JEFE_CALIFA: JefeFuera = {
  bestiario: CALIFA_ID, corto: "El Califa", zona: ["Califato"], minNivel: 5,
  plan: "Vender sal a todos y que todos dependan de ella: conservar el monopolio del Califato, comprar voluntades con licencias y tasas, y mantener contentos a los regentes de Velmora (no es enemigo de ninguno); cuando alguien amenaza la sal, sus cazadores de brujas, sus djinns atados y sus golems se ocupan.",
  razones: ["Una caravana o un cargamento de sal del Califato se ha cruzado con el grupo (retenido, robado o escoltado por sus agentes)", "Sus cazadores de brujas del oficio original siguen un rastro que toca a alguien del grupo", "Un emisario con sello del Califa viene a tratar la sal con un PNJ importante (o con el grupo, si lleva algo que le interesa)", "Un djinn atado a su voluntad ha sido enviado a recoger una deuda"],
  senales: "Un sello del Califato en un cargamento o un salvoconducto, un factor de sal demasiado bien informado, cazadores de brujas con shotels ribeteados de plata, un djinn con grilletes de bronce o un golem de arena quieto a la puerta de un almacén",
};
/** Los jefes que pueden salir fuera de su zona en esta partida: el Califa solo con `reglas_califa`. */
export const jefesFuera = (partida: { reglas_califa?: number }): JefeFuera[] => (reglasCalifaNuevas(partida) ? [...JEFES_FUERA, JEFE_CALIFA] : JEFES_FUERA);

export interface RegistroEncuentro {
  familia: string;
  nombre: string;
  /** Paso de la secuencia en el que ocurrió (para no contar dos veces el mismo). */
  paso: number;
}
const MAX_HISTORIAL = 12;

/** Anota un enemigo nuevo en la memoria de encuentros; devuelve false si es el mismo encuentro que el último. */
export function registrarEnemigo(partida: Partida, nombre: string): boolean {
  const h = (partida.encuentros ??= []);
  const familia = familiaDe(nombre);
  const paso = partida.secuencia?.total ?? 0;
  const ultimo = h[h.length - 1];
  // Mientras dure el combate (o en el mismo turno) los refuerzos de la misma familia son el mismo encuentro.
  if (ultimo && ultimo.familia === familia && (ultimo.paso === paso || partida.combate)) return false;
  h.push({ familia, nombre, paso });
  if (h.length > MAX_HISTORIAL) h.splice(0, h.length - MAX_HISTORIAL);
  return true;
}

/** ¿Los dos últimos encuentros fueron de esta familia? */
export function repetida(partida: Partida, nombre: string): string | null {
  const h = partida.encuentros ?? [];
  const f = familiaDe(nombre);
  const paso = partida.secuencia?.total ?? 0;
  const ultimo = h[h.length - 1];
  if (ultimo && ultimo.familia === f && (ultimo.paso === paso || partida.combate)) return null; // sigue siendo el mismo encuentro
  const dos = h.slice(-2);
  return dos.length === 2 && dos.every((x) => x.familia === f) ? f : null;
}

export function textoVariedad(partida: Partida): string {
  const h = partida.encuentros ?? [];
  const region = partida.mapa.lugares[partida.mapa.posicion ?? ""]?.region ?? "";
  const b = bonusDe(region);
  const linea = b ? `Bonus de la región (${b.clave}): ${b.bonus.nota}. Pesan más ahí: ${Object.entries(b.bonus.familias).filter(([, m]) => m > 1).map(([f]) => f).join(", ")}.\n` : "";
  if (!h.length) return linea ? `## Variedad de enemigos\n${linea.trimEnd()}` : "";
  const fam = h.slice(-5).map((x) => x.familia);
  const cuenta = new Map<string, number>();
  for (const f of fam) cuenta.set(f, (cuenta.get(f) ?? 0) + 1);
  const [top, n] = [...cuenta.entries()].sort((a, b) => b[1] - a[1])[0];
  return (
    `## Variedad de enemigos (últimos encuentros: ${h.slice(-6).map((x) => x.nombre).join(" → ")})\n${linea}` +
    (n >= 3 || (fam.length >= 3 && n / fam.length > 0.5)
      ? `⚠ ${n} de los últimos ${fam.length} encuentros fueron de «${top}»: el próximo, de otra familia (usa la herramienta encuentro).`
      : "Bien repartidos: sigue variando (humanos, fauna, culto, entorno, social…), no todo es un combate.")
  );
}

export interface DatosEncuentro {
  /** "azar" o el nombre de un jefe: fuerza que el encuentro sea un jefe fuera de su zona. */
  jefe?: string;
  /** Impide que salga un jefe aunque toque. */
  sin_jefe?: boolean;
  /** La misión en curso: si sale un jefe, se explica cómo su plan la provocó. */
  mision?: string;
  tipo?: TipoEncuentro;
  dificultad?: "facil" | "media" | "dificil" | "mortal";
  /** Fuerza la región (por defecto, donde está el grupo). */
  region?: string;
  /** Familias que no pueden salir (además de las repetidas). */
  excluir?: string[];
}

/** Peligro máximo de un encuentro sorteado según el nivel medio del grupo (firme): 2 hasta el nivel 2, 3 hasta el 4, 4 hasta el 8 y 5 desde el 9. */
export const topePeligro = (nivel: number): number => (nivel <= 2 ? 2 : nivel <= 4 ? 3 : nivel <= 8 ? 4 : 5);
/** Nivel medio desde el que un jefe fuera de su zona puede dar la cara en persona (antes solo emisarios o indicios, salvo ventaja clara del grupo, que decide el DM). */
export const NIVEL_JEFE_EN_PERSONA = 7;

const horaDe = (p: Partida) => (p.reloj ? Math.floor((p.reloj.segundos % 86400) / 3600) : null);

/** Un jefe fuera de su zona: casi siempre sus señales o un emisario, rara vez en persona, y siempre con su plan detrás. */
function encuentroDeJefe(partida: Partida, d: DatosEncuentro, region: string, nivel: number, motivo: string, fama: FamaGrupo | null = null): string | null {
  const h = partida.encuentros ?? [];
  const recientes = new Set(h.slice(-10).filter((x) => x.familia === "jefe").map((x) => x.nombre));
  const quiere = (d.jefe ?? "azar").toLowerCase();
  const jefes = jefesFuera(partida);
  let candidatos = jefes.filter((j) => !recientes.has(j.corto));
  if (quiere !== "azar") candidatos = jefes.filter((j) => j.corto.toLowerCase().includes(quiere) || j.bestiario.toLowerCase().includes(quiere));
  else candidatos = candidatos.filter((j) => !j.zona.some((z) => region.toLowerCase().includes(z.toLowerCase()))); // fuera de su zona
  candidatos = candidatos.filter((j) => !regenteCaido(partida, j.bestiario)); // un regente caído no vuelve (solo con `reglas_caida`)
  if (enZhal(region)) candidatos = candidatos.filter((j) => { const c = buscarCriatura(j.bestiario); return !(c && esAlzado(c)); }); // en Zhal no salen jefes de muertos alzados (la Madre de los Hambrientos)
  if (!candidatos.length) return null;
  const j = candidatos[tirar(`1d${candidatos.length < 2 ? 2 : candidatos.length}`).total - 1] ?? candidatos[0];
  const tirada = tirar("1d100").total;
  const regente = buscarCriatura(j.bestiario)?.regente;
  // Los regentes delegan: casi nunca dan la cara y casi siempre actúan a través de sus subordinados.
  const enPersona = nivel >= Math.max(j.minNivel, NIVEL_JEFE_EN_PERSONA) && tirada <= (regente ? 8 : 15);
  const emisario = !enPersona && tirada <= (regente ? 75 : nivel >= j.minNivel ? 55 : 45);
  const servidores = regente ? regente.servidores.filter((x) => { const c = x.plantilla ? buscarCriatura(x.plantilla) : undefined; return !(c && ((enZhal(region) && esAlzado(c)) || (!enZhal(region) && /^Solo en Zhal/.test(c.region)))); }) : []; // en Zhal no hay alzados; lo que vive «solo en Zhal» (el gusano de arena) no sale de él
  const servidor = regente ? servidores[tirar(`1d${Math.max(2, servidores.length)}`).total - 1] ?? servidores[0] ?? regente.servidores[0] : null;
  const usoServidor = servidor ? `${servidor.nombre} (${servidor.cuantos})${servidor.plantilla ? `, plantilla «${servidor.plantilla}»` : ""}: ${servidor.nota}` : "";
  const modo = enPersona ? "EN PERSONA" : emisario ? "EMISARIO" : "INDICIOS";
  partida.encuentros ??= [];
  partida.encuentros.push({ familia: "jefe", nombre: j.corto, paso: partida.secuencia?.total ?? 0 });
  if (partida.encuentros.length > MAX_HISTORIAL) partida.encuentros.splice(0, partida.encuentros.length - MAX_HISTORIAL);
  const razones = j.razones.map((r) => `   · ${r}`).join("\n");
  return [
    `🎲 ENCUENTRO — JEFE FUERA DE SU ZONA (${motivo}; d100 = ${tirada}; ${region || "región sin fijar"}, nivel medio ${nivel})`,
    `Jefe: ${j.corto} (${j.bestiario}${j.zona.length ? `; su sitio: ${j.zona.join("/")}` : "; no tiene sitio fijo"}). Presencia: ${modo}.`,
    regente ? `Es un REGENTE (${regente.titulo}): ${regente.corte}` : "",
    enPersona
      ? `En persona: aparecer_criatura con plantilla «${j.bestiario}»${regente ? `, SIEMPRE con su séquito (${regente.servidores.map((x) => x.nombre).join(", ")}: elige 1-2 grupos)` : ""}. Es mortal para este grupo: planifica un trato, una huida, un terreno que cambie la pelea o una intervención; un jefe no tiene por qué luchar a muerte ni al primer encuentro.`
      : emisario
        ? regente
          ? `Lo envía a cumplir su voluntad, sin estar presente: ${usoServidor}. Que se note quién los manda (insignia, sentencia, invitación, marea) y qué buscan.`
          : `Un emisario suyo (un servidor, un rastreador, un agente que no sabe todo): usa un enemigo corriente acorde al nivel, con un encargo y una pista de quién lo manda. El jefe sigue lejos.`
        : `Solo indicios, sin enemigos a la vista: ${j.senales}.`,
    porQueJefe(fama, !!regente, enPersona),
    `Su plan: ${j.plan}`,
    j.enemigo ? `Su enemigo: ${j.enemigo}` : "",
    (() => {
      const m = buscarCriatura(j.bestiario)?.trasfondo?.mision;
      return m ? `Misión semilla lista (${m.estado}): «${m.nombre}»: ${m.inicio} Si encaja, ábrela con trama abrir_arco${reglasAtaduras(partida) ? " (con ata o libre)" : ""} y sigue su nudo y desenlaces (consulta_reglas criatura «${j.corto}»).` : "";
    })(),
    `Por qué está aquí (elige una o inventa otra coherente con la historia; la explicas TÚ cuando toque, con pistas y no de golpe):\n${razones}`,
    d.mision ? `Misión en curso: «${d.mision}». Haz que sea consecuencia de su plan o de su acción (¿quién la encargó de verdad? ¿qué buscaba?) y revélalo poco a poco.` : "Si hay una misión en curso, puede ser consecuencia de su plan: ese es el hilo que une todo.",
    `REGÍSTRALO para que no sea un adorno y viva en segundo plano: pnj {nombre: «${j.corto}», rol, voz, quiere, agenda: su plan en marcha, arco, en_escena: false}; trama abrir_arco (o avanzar el arco de la misión) con la premisa de su plan; el programa te avisará cuando lleve turnos fuera de escena para que su avance llegue como eco.`,
  ].filter(Boolean).join("\n");
}

/** ¿La plantilla trae muertos que se alzan solos (Hambrientos, ghuls, esqueletos alzados)? En Zhal no salen. */
function plantillaAlzada(t: Plantilla): boolean {
  const c = t.bestiario ? buscarCriatura(t.bestiario) : undefined;
  return !!t.alzados || (!!c && esAlzado(c));
}

export function sortearEncuentro(partida: Partida, d: DatosEncuentro = {}): string {
  const region0 = d.region ?? partida.mapa.lugares[partida.mapa.posicion ?? ""]?.region ?? "";
  const zhal = enZhal(region0);
  const region = zhal && !/califato/i.test(region0) ? "Califato zhalsemenida" : region0; // «Zhal» es el Califato
  const hora = horaDe(partida);
  const noche = hora !== null ? hora >= 19 || hora < 6 : null;
  const pjs = Object.values(partida.personajes);
  const nivel = pjs.length ? Math.round(pjs.reduce((s, p) => s + p.nivel, 0) / pjs.length) : 1;
  const dif = d.dificultad ?? "media";
  // ¿Un jefe fuera de su zona? Pequeña probabilidad, mayor en regiones peligrosas, con la amenaza en marcha o en dificultad alta.
  const bonusReg = bonusDe(region);
  const fama = famaDelGrupo(partida); // null sin `reglas_fama` o sin fama: todo igual que antes
  const prob = Math.max(0, 5 + (bonusReg?.bonus.jefe ?? 0) + bonusJefePorFama(fama) + ((partida.trama?.reloj ?? 0) >= 4 ? 4 : 0) + { facil: -4, media: 0, dificil: 2, mortal: 6 }[dif]);
  const hayJefeReciente = (partida.encuentros ?? []).slice(-8).some((x) => x.familia === "jefe");
  if (!d.sin_jefe && (d.tipo === undefined || d.tipo === "combate" || d.jefe !== undefined)) {
    const forzado = d.jefe !== undefined;
    const dado = tirar("1d100").total;
    if (forzado || (!hayJefeReciente && dado <= prob)) {
      const r = encuentroDeJefe(partida, d, region, nivel, forzado ? "forzado: el origen de la misión" : `salió con ${dado} ≤ ${prob} %`, fama);
      if (r) return r;
    }
  }
  const techo = topeConFama(topePeligro(nivel), fama) + (dif === "mortal" ? 1 : dif === "facil" ? -1 : 0);
  const h = partida.encuentros ?? [];
  const prohibidas = new Set<string>(d.excluir ?? []);
  const ultimas2 = h.slice(-2);
  if (ultimas2.length === 2 && ultimas2[0].familia === ultimas2[1].familia) prohibidas.add(ultimas2[0].familia);
  const pesoInf = pesoPorInfluencia(partida, region);
  const rastro = reglasHuesos(partida) ? rastroActual(partida) : 0;
  const palma = plantillasMundo(partida, region); // vacío sin `reglas_mano` 2 o sin nada vivo
  const pesos = [...TABLA, ...palma].filter((t) => (!d.tipo || t.tipo === d.tipo) && !prohibidas.has(t.familia) && (!t.mar || enMar(partida, d.region)) && (!t.costa || !reglasCriaturas(partida) || enMar(partida, d.region) || enMar(partida)) && (!t.subterraneo || enSubterraneo(partida, d.region)) && (!t.altaMar || enAltaMar(partida, d.region)) && (!t.skandia || reglasSkandia(partida)) && (!t.mimico || reglasMimico(partida)) && (!t.exclusiva || t.regiones.some((r) => region.toLowerCase().includes(r.toLowerCase()))) && !(zhal && plantillaAlzada(t))).map((t) => {
    let w = t.peso;
    if (t.regiones.length) w *= t.regiones.some((r) => region.toLowerCase().includes(r.toLowerCase())) ? 3 : 0.25;
    if (t.momento && noche !== null) w *= (t.momento === "noche") === noche ? 1.6 : 0.3;
    if (bonusReg) w *= bonusReg.bonus.familias[t.familia] ?? 1; // el bonus especial de la región
    w *= pesoEstacion(partida, region, t.estaciones); // la estación (solo con calendario)
    w *= pesoInf[t.familia] ?? 1; // la política de los regentes empuja a sus familias
    w *= pesoPorFama(t.id, fama); // la fama atrae perseguidores (solo con `reglas_fama`)
    w *= pesoProscrito(partida, region, t.id); // acusar a un poderoso sin pruebas (solo `reglas_demonios`)
    w *= pesoMundo(partida, region, t); // golpes de la palma de ceniza (solo `reglas_mano` 2)
    if (rastro && BUSCAN_HUESOS.includes(t.id)) w *= 1 + rastro * EMPUJE_RASTRO; // huesos usados y encima atraen a quien los busca
    if (t.peligro > techo) w *= 1e-9; // tope firme de peligro por nivel (solo la dificultad «mortal» lo sube un punto: la emboscada excepcional); solo sale si no queda otra cosa
    if (t.peligro < techo - 2) w *= 0.6;
    // Memoria: cada vez que esta familia salió entre los últimos encuentros, pesa menos.
    const veces = h.slice(-6).filter((x) => x.familia === t.familia).length;
    w *= Math.pow(0.4, veces);
    return { t, w };
  });
  if (!pesos.length) throw new Error("Con esos filtros no queda ningún encuentro posible: quita excluir o el tipo.");
  const total = pesos.reduce((s, x) => s + x.w, 0);
  const tirada = tirar("1d1000").total;
  let acum = 0;
  const hayValidos = pesos.some((x) => x.w > 1e-6);
  let elegido = ([...pesos].reverse().find((x) => !hayValidos || x.w > 1e-6) ?? pesos[pesos.length - 1]).t; // por redondeo, una tirada de 1000 puede no llegar a ninguna: la última que no esté vetada por el tope de peligro
  for (const x of pesos) {
    acum += (x.w / total) * 1000;
    if ((!hayValidos || x.w > 1e-6) && tirada <= acum) { elegido = x.t; break; } // una plantilla vetada por el tope (peso ~0) no sale por redondeo con la tirada 1000
  }
  const [min, max] = elegido.soloUnoHastaNivel && nivel < elegido.soloUnoHastaNivel ? [1, 1] : elegido.cuantos; // dureza medida solo de uno en uno a niveles bajos
  const mult = { facil: 0.6, media: 1, dificil: 1.5, mortal: 2 }[dif];
  const muertos = elegido.familia === "no-muertos" && masMuertos(partida, region) ? 1 : 0; // sacerdotes raptados: uno más
  const n0 = Math.max(1, Math.round((min + ((max - min) * (tirar("1d100").total - 1)) / 99) * (max > 1 ? mult * cantidadPorFama(fama) : 1))) + muertos;
  const n = n0 + (!elegido.bestiario && elegido.tipo === "combate" && elegido.stats && max > 1 ? humanosDeMas(partida) : 0); // dureza: los humanos sin ficha vienen más numerosos (solo con `reglas_dureza`)
  partida.encuentros ??= [];
  partida.encuentros.push({ familia: elegido.familia, nombre: elegido.nombre, paso: partida.secuencia?.total ?? 0 });
  if (partida.encuentros.length > MAX_HISTORIAL) partida.encuentros.splice(0, partida.encuentros.length - MAX_HISTORIAL);
  const criatura = elegido.bestiario ? buscarCriatura(elegido.bestiario) : undefined;
  const secuaces = elegido.tipo === "combate" && criatura && !exentaDeDureza(criatura) ? secuacesTexto(partida, elegido.peligro) : ""; // dureza (solo con `reglas_dureza`): secuaces de peligro−1
  // `reglas_enemigos`: la gente viene con raza, oficio y composición hechos (menos cabezas si hay profesionales).
  const conOficio = reglasEnemigos(partida) && !elegido.bestiario && FAMILIAS_DE_GENTE.includes(elegido.familia) && !!elegido.stats;
  const arena = elegido.id === "tormenta_arena" ? empezarTormenta(partida, 2 + (tirada % 4)) : null; // solo con `reglas_arena`
  const uso = arena ? arena : conOficio
    ? `${elegido.tipo === "combate" ? "" : "no es necesariamente un combate; si lo es: "}${usoEncuentro(elegido.id, n, elegido.peligro, `${partida.encuentros.length}|${partida.secuencia?.total ?? 0}`)}`
    : elegido.bestiario
    ? `aparecer_criatura con plantilla «${elegido.bestiario}» (${n}; nómbralas «${elegido.bestiario} 1», «${elegido.bestiario} 2»…) y luego iniciativa${secuaces ? `. ${secuaces}` : ""}`
    : elegido.tipo === "combate"
      ? `iniciativa con pnj (${n} enemigos) — ${elegido.stats ? statsConDureza(partida, elegido.stats, elegido.peligro) : "stats a tu criterio, acordes al nivel"}`
      : "no es necesariamente un combate: juega la escena";
  return [
    `🎲 ENCUENTRO (tirada real: d1000 = ${tirada}; ${region || "región sin fijar"}${hora !== null ? `, ${String(hora).padStart(2, "0")}:00` : ""}, nivel medio ${nivel}, dificultad ${dif})`,
    `Qué es: ${elegido.nombre} (${elegido.tipo}${n > 1 ? `, ${n}` : ""}) — ${elegido.quienes}`,
    `Qué quieren: ${elegido.quieren}`,
    `Cómo se evita o se resuelve sin pelear: ${elegido.salida}`,
    `Cómo usarlo: ${uso}`,
    elegido.botin ? `Botín al acabar: generar_botin {${elegido.botin}}.` : "",
    porQueVienen(elegido.id, fama),
    rastro >= 3 && BUSCAN_HUESOS.includes(elegido.id) ? "Buscan huesos de dioses: han seguido el rastro del grupo." : "",
    notaSinAmo(partida, elegido.familia, elegido.id),
    bonusReg ? `Bonus de la región (${bonusReg.clave}): ${bonusReg.bonus.nota}.` : "",
    `Mételo en la historia (por qué están aquí ahora, cómo toca a un arco o a un PNJ), no lo sueltes sin más. Familia: ${elegido.familia}${prohibidas.size ? ` (se evitaron: ${[...prohibidas].join(", ")} por repetición)` : ""}.`,
  ].filter(Boolean).join("\n");
}

export const REGLAS_ENCUENTROS = `## Variedad de enemigos y encuentros (no todo es un Hambriento ni de la Inquisición)
- Tú no tienes azar propio y tiendes a repetir lo que más aparece (Hambrientos, Inquisición de la Llama Gris): son UNA amenaza de fondo entre muchas, no el enemigo por defecto. Para cualquier encuentro aleatorio (viaje, exploración, descanso interrumpido, «¿qué hay en esta calle?») NO lo decidas tú: llama a encuentro, que tira de verdad según región, hora, nivel y dificultad y evita repetir lo reciente.
- Reparte: humanos (bandoleros, desertores, cazarrecompensas, saqueadores), fauna y monstruos, no-muertos, culto, Corte Pálida, Inquisición, entorno (niebla, pantano, derrumbe) y encuentros sociales o de hallazgo. Como mucho uno de cada tres de la misma familia; el programa te lo recuerda y te niega aparecer_criatura a la tercera repetición (repetir=true solo si la trama lo exige).
- Cada región tiene su bonus de familias y encuentro lo aplica. Hay además una pequeña posibilidad de un JEFE FUERA DE SU ZONA (casi siempre indicios o un emisario; en persona, rara vez y solo desde el nivel 7 o con clara ventaja del grupo: trampa, aliados, terreno). Si sale, la razón la pones tú: su plan, lo que persigue o el origen de la misión en curso (pasa la misión en mision, o jefe: "azar"/nombre para que una misión sea consecuencia de un jefe). Regístralo siempre como PNJ con agenda y arco (pnj + trama), para que viva fuera de escena y llegue como eco.
- TOPE de peligro por nivel medio (el sorteo lo respeta; tú también): 2 en los niveles 1-2, 3 en el 3-4 (un 4 solo en emboscada excepcional), 4 en el 5-8, 5 desde el 9.
- No todo encuentro es un combate: muchos se resuelven hablando, pagando, huyendo o sorteando el peligro. Cada enemigo, con un motivo para estar ahí y una forma de evitarlo.`;
