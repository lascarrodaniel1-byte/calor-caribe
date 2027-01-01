// Magia de Velmora: rara y cara. Cada hechizo se cobra un tributo en el cuerpo
// o la mente de quien lo lanza (calor, aliento, sangre, cordura o años de vida),
// mayor cuanto más alto es su círculo. Los catalizadores absorben ese precio.
import { gastarEn } from "./sustento.js";
import { tiene } from "./dotes_base.js";
import { exigirLibre, restarPV } from "./segador_base.js";
import { motivoNoActua } from "./condiciones.js";
import { levantarse } from "./muerte.js";
import { describir, tirar } from "./dados.js";
import type { Partida, Personaje } from "./estado.js";
import { anotarNota, cortarHemorragia, sangra } from "./heridas.js";
import { competencia, marcarMuerto, mod, salvacion, signo, valor } from "./reglas.js";

import { nvl } from "./niveles.js";
import { HECHIZOS_NUEVOS, hechizoNuevo, reglasHechizos, SIEMPRE_CUESTAN } from "./hechizos_base.js";
import { ajustarMagiaCantor, CLASE_CANTOR, secretoDe } from "./bardo_base.js";
import { ajustarMagiaArtificiero, CLASE_ARTIFICIERO, hechizoArt } from "./artificiero_base.js";
import { ajustarMagiaDruida, CLASE_DRUIDA, gastarEspaciosDru, hechizoDru } from "./druida_base.js";
import { esDraconiano, registrarHechizosMagicos, SIN_DON_DRACONIANO } from "./draconiano.js";
import { bonoVoto, ecoVoto } from "./votos_base.js";
export const ESCUELAS = ["elemental", "curacion", "necromancia", "mente", "proteccion", "sombra", "adivinacion"] as const;
export type Escuela = (typeof ESCUELAS)[number];
export const TRIBUTOS = ["calor", "aliento", "sangre", "cordura", "anios"] as const;
export type Tributo = (typeof TRIBUTOS)[number];
export const MAESTRIAS = ["profano", "iniciado", "adepto", "maestro", "archimago", "ascendido"] as const;
export type Maestria = (typeof MAESTRIAS)[number];

/** Círculo más alto que domina cada maestría y bono a la tirada de lanzamiento. */
const MAESTRIA: Record<Maestria, { circulo: number; bono: number }> = {
  profano: { circulo: -1, bono: 0 },
  iniciado: { circulo: 1, bono: 0 },
  adepto: { circulo: 2, bono: 2 },
  maestro: { circulo: 3, bono: 4 },
  archimago: { circulo: 4, bono: 6 },
  ascendido: { circulo: 5, bono: 8 },
};

/** La maestría que le corresponde a un Hechicero por su nivel: adepto, maestro (7), archimago (11) y ascendido (15). */
export function maestriaHechicero(nivel: number, don = true): Maestria {
  // Solo quien nace con el don arcano llega a ascendido; el que estudió en una escuela se queda en archimago.
  return nivel >= nvl(13) && don ? "ascendido" : nivel >= nvl(9) ? "archimago" : nivel >= nvl(5) ? "maestro" : "adepto";
}

/** Sube la maestría de un Hechicero a la de su nivel (nunca la baja). Devuelve la nueva si cambió. */
export function ajustarMaestriaHechicero(p: Personaje): Maestria | null {
  if (p.clase === CLASE_DRUIDA) { ajustarMagiaDruida(p); return null; } // el Druida: adepto, maestro (nivel 11) y archimago (nivel 15) en la escuela elemental (druida_base.ts)
  if (p.clase === CLASE_ARTIFICIERO) { ajustarMagiaArtificiero(p); return null; } // el Artificiero: adepto (círculo 2) y maestro desde el nivel 11 (artificiero_base.ts)
  if (p.clase === CLASE_CANTOR) { ajustarMagiaCantor(p); return null; } // el Cantor de Pira es adepto de sus Secretos mágicos desde el nivel 7 (bardo_base.ts)
  if (p.clase !== "Hechicero" || !p.magia) return null;
  const nueva = maestriaHechicero(p.nivel, !!p.magia.don);
  if (nueva === p.magia.maestria) { sincronizarGrimorio(p); return null; }
  p.magia.maestria = nueva; // sube o baja con el nivel (el DM puede corregir el nivel)
  recortarTipos(p);
  sincronizarGrimorio(p);
  return nueva;
}

const TRIBUTO_ESCUELA: Record<Escuela, Tributo> = {
  elemental: "calor",
  curacion: "sangre",
  necromancia: "anios",
  mente: "cordura",
  proteccion: "aliento",
  sombra: "cordura",
  adivinacion: "cordura",
};

// ---------------------------------------------------------------- tipos de magia y escuelas de hechicería

/** Un tipo de magia: lo que enseña cada escuela de hechicería. Los licenciados los enseña una escuela con licencia de la Inquisición. */
export interface TipoMagia {
  id: string;
  nombre: string;
  escuela: Escuela;
  tema?: "fuego" | "rayo" | "hielo" | "viento" | "oscuridad" | "agua" | "tierra" | "luz";
  licenciado: boolean;
  /** Cómo se canaliza este tipo (lo comprende cualquier hechicero, aunque no lo domine). */
  canaliza: string;
}

export const TIPOS_MAGIA: TipoMagia[] = [
  { id: "fuego", nombre: "fuego", escuela: "elemental", tema: "fuego", licenciado: true, canaliza: "se llama al calor del propio cuerpo y se empuja hacia fuera" },
  { id: "rayo", nombre: "rayo", escuela: "elemental", tema: "rayo", licenciado: true, canaliza: "se carga el aire de la mano hasta que salta" },
  { id: "hielo", nombre: "hielo", escuela: "elemental", tema: "hielo", licenciado: true, canaliza: "se roba el calor del entorno y se lo deja quieto" },
  { id: "viento", nombre: "viento", escuela: "elemental", tema: "viento", licenciado: true, canaliza: "se manda el propio aliento y se le da forma" },
  { id: "agua", nombre: "agua", escuela: "elemental", tema: "agua", licenciado: true, canaliza: "se convoca la humedad del aire y de la sangre" },
  { id: "tierra", nombre: "tierra", escuela: "elemental", tema: "tierra", licenciado: true, canaliza: "se escucha el peso del suelo y se le pide que se mueva" },
  { id: "oscuridad", nombre: "oscuridad", escuela: "elemental", tema: "oscuridad", licenciado: true, canaliza: "se aparta la luz con la voluntad hasta que solo queda sombra" },
  { id: "luz", nombre: "luz", escuela: "elemental", tema: "luz", licenciado: true, canaliza: "se reúne la luz presente y se la concentra" },
  { id: "curacion", nombre: "curación", escuela: "curacion", licenciado: true, canaliza: "se ofrece la propia sangre y se la dirige a la carne ajena" },
  { id: "proteccion", nombre: "protección", escuela: "proteccion", licenciado: true, canaliza: "se cierra el aliento en torno a algo y se le da dureza" },
  { id: "mente", nombre: "mente", escuela: "mente", licenciado: true, canaliza: "se toca el pensamiento ajeno con el propio" },
  { id: "adivinacion", nombre: "adivinación", escuela: "adivinacion", licenciado: true, canaliza: "se escucha lo que dejaron los hechizos y los muertos" },
  { id: "sombra", nombre: "sombra", escuela: "sombra", licenciado: false, canaliza: "se desprende la sombra propia y se la manda" },
  { id: "necromancia", nombre: "necromancia", escuela: "necromancia", licenciado: false, canaliza: "se paga con años de vida para hablar con la muerte" },
];
export const TIPOS_IDS = TIPOS_MAGIA.map((t) => t.id) as [string, ...string[]];
export const buscarTipo = (id: string): TipoMagia | undefined => TIPOS_MAGIA.find((t) => t.id === id.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""));
/** El tipo de magia de un hechizo: el tema si es elemental; si no, su escuela. */
export const tipoDe = (h: { escuela: Escuela; tema?: string }): string => (h.escuela === "elemental" ? (h.tema ?? "fuego") : h.escuela);
/** La escuela de hechicería que enseña un tipo (todas con licencia de la Inquisición, salvo las de magia negra). */
export const nombreEscuelaHechiceria = (tipo: string): string => `Escuela de ${buscarTipo(tipo)?.nombre ?? tipo}`;
/** Cuántos tipos puede dominar un Hechicero de escuela: 1 al empezar, 2 desde el nivel 7 y 3 desde el 11. El del don, todos. */
export const tiposMax = (nivel: number, don: boolean, extra = 0): number => (don ? TIPOS_MAGIA.length : (nivel >= nvl(9) ? 3 : nivel >= nvl(5) ? 2 : 1) + extra);

export interface Hechizo {
  nombre: string;
  escuela: Escuela;
  circulo: number;
  /** Si no se indica, el de su escuela. */
  tributo?: Tributo;
  /** Solo con nivel 11 o más, maestría de adepto o afinidad racial con la magia. */
  requiere_alto?: boolean;
  /** Tema de un hechizo elemental (el Berserker solo domina rayo y hielo). */
  tema?: "fuego" | "rayo" | "hielo" | "viento" | "oscuridad" | "agua" | "tierra" | "luz";
  efecto: string;
  /** Dados de daño o efecto que el programa tira al lanzarlo. */
  dados?: string;
  /** Dados de curación que se aplican al objetivo. */
  cura?: string;
  /** El hechizo detiene la hemorragia del objetivo (toda curación mágica lo hace además de curar). */
  detiene_hemorragia?: boolean;
  /** Salvación que hacen los objetivos (CD = la del lanzador). */
  salvacion?: string;
  /** Efecto que el programa aplica a un paciente o a su herida (cirugía). */
  cuerpo?: "anestesia" | "anestesia_profunda" | "frio" | "brasa";
  /** Hechizo inventado por un Hechicero (inventar_hechizo): vive en su grimorio (magia.inventados), no en el catálogo. */
  inventado?: boolean;
  /** Tipo de daño canónico de los dados (solo los inventados; ver src/danos.ts). */
  tipo_dano?: string;
  /** Estado que deja a quien falle la salvación (solo los inventados) y cuántos asaltos dura como mucho. */
  estado?: string;
  duracion?: number;
}

export const HECHIZOS: Hechizo[] = [
  // Elemental
  { nombre: "Chispa", escuela: "elemental", tema: "fuego", circulo: 0, efecto: "Enciende una llama pequeña, calienta las manos o hace 1d6 de fuego a un objetivo", dados: "1d6" },
  { nombre: "Velo de penumbra", escuela: "elemental", tema: "oscuridad", circulo: 0, efecto: "Una nube de sombra de 3 m de radio durante 1 minuto: dentro hay penumbra, con ventaja en Sigilo para esconderse y desventaja en Percepción para quien mira desde fuera" },
  { nombre: "Tinta negra", escuela: "elemental", tema: "oscuridad", circulo: 0, efecto: "Un chorro de oscuridad a la cara de un objetivo a 9 m: salvación de CON o queda cegado hasta el final de su siguiente turno (aplícalo con condicion)", salvacion: "CON" },
  { nombre: "Sangre hirviente", escuela: "elemental", tema: "fuego", circulo: 1, efecto: "Durante 1 minuto, los golpes del lanzador hacen +1d6 de fuego" },
  { nombre: "Chispazo", escuela: "elemental", tema: "rayo", circulo: 0, efecto: "Una descarga pequeña salta a un objetivo a 9 m: 1d6 de relámpago", dados: "1d6" },
  { nombre: "Escarcha", escuela: "elemental", tema: "hielo", circulo: 0, efecto: "Un aliento de escarcha a un objetivo a 9 m: 1d6 de frío, y su velocidad baja a la mitad hasta su siguiente turno", dados: "1d6" },
  { nombre: "Rayo", escuela: "elemental", tema: "rayo", circulo: 1, efecto: "Un rayo en línea recta de 18 m: 3d6 de relámpago, mitad si supera la salvación", dados: "3d6", salvacion: "DES" },
  { nombre: "Lanza de hielo", escuela: "elemental", tema: "hielo", circulo: 1, efecto: "Ataque de hechizo a distancia (36 m): 2d10 de frío", dados: "2d10" },
  { nombre: "Puño de trueno", escuela: "elemental", tema: "rayo", circulo: 2, efecto: "El siguiente golpe cuerpo a cuerpo del lanzador hace +3d6 de relámpago y empuja 3 m al objetivo", dados: "3d6" },
  { nombre: "Muro de escarcha", escuela: "elemental", tema: "hielo", circulo: 2, efecto: "Un muro de hielo de 9 m de largo y 3 m de alto durante 1 minuto: bloquea el paso y la vista, y quien lo atraviesa sufre 2d6 de frío", dados: "2d6" },
  { nombre: "Saeta de fuego", escuela: "elemental", tema: "fuego", circulo: 1, efecto: "Ataque de hechizo a distancia (36 m): 2d10 de fuego", dados: "2d10" },
  { nombre: "Ráfaga", escuela: "elemental", tema: "viento", circulo: 1, tributo: "aliento", efecto: "Un cono de viento de 4,5 m empuja 3 m y derriba", salvacion: "FUE" },
  { nombre: "Asfixiar", escuela: "elemental", tema: "viento", circulo: 3, tributo: "aliento", efecto: "Le roba el aire a un objetivo: sin respirar 1 minuto (repite la salvación cada asalto)", salvacion: "CON" },
  { nombre: "Bola de fuego", escuela: "elemental", tema: "fuego", circulo: 3, efecto: "Esfera de 6 m de radio: 8d6 de fuego, mitad si supera la salvación", dados: "8d6", salvacion: "DES" },
  { nombre: "Cadena de relámpagos", escuela: "elemental", tema: "rayo", circulo: 4, efecto: "Un rayo salta entre hasta 4 objetivos: 10d8 de relámpago, mitad si supera", dados: "10d8", salvacion: "DES" },
  { nombre: "Tormenta de ceniza", escuela: "elemental", tema: "fuego", circulo: 5, efecto: "Una tormenta de fuego y ceniza de 30 m durante 1 minuto: 12d6 por asalto", dados: "12d6", salvacion: "DES" },
  // Más magia elemental por tipo (propuesta): cada tipo tiene hechizos desde el truco hasta los círculos altos
  { nombre: "Muro de llamas", escuela: "elemental", tema: "fuego", circulo: 2, efecto: "Un muro de fuego de 9 m de largo durante 1 minuto: quien lo cruza sufre 5d6 de fuego", dados: "5d6", salvacion: "DES" },
  { nombre: "Pilar de fuego", escuela: "elemental", tema: "fuego", circulo: 4, efecto: "Un cilindro de fuego de 3 m de radio cae del cielo: 8d8 de fuego, mitad si supera la salvación", dados: "8d8", salvacion: "DES" },
  { nombre: "Tormenta eléctrica", escuela: "elemental", tema: "rayo", circulo: 3, efecto: "Un trueno sacude un área de 6 m de radio: 6d8 de relámpago y aturde un asalto al que falle", dados: "6d8", salvacion: "CON" },
  { nombre: "Ira del cielo", escuela: "elemental", tema: "rayo", circulo: 5, efecto: "Un rayo del cielo cae sobre un punto a la vista: 14d8 de relámpago en 3 m de radio", dados: "14d8", salvacion: "DES" },
  { nombre: "Aguanieve", escuela: "elemental", tema: "hielo", circulo: 3, efecto: "Un área de 6 m de radio se cubre de hielo y aguanieve: 4d6 de frío, velocidad a la mitad y derriba al que falle", dados: "4d6", salvacion: "DES" },
  { nombre: "Prisión de hielo", escuela: "elemental", tema: "hielo", circulo: 4, efecto: "Encierra a un objetivo en hielo: retenido un minuto y 6d6 de frío", dados: "6d6", salvacion: "FUE" },
  { nombre: "Invierno", escuela: "elemental", tema: "hielo", circulo: 5, efecto: "Un invierno de 30 m de radio durante 1 minuto: 12d6 de frío por asalto y velocidad a la mitad", dados: "12d6", salvacion: "CON" },
  { nombre: "Soplo", escuela: "elemental", tema: "viento", circulo: 0, tributo: "aliento", efecto: "Un soplo empuja 3 m a un objetivo pequeño, apaga una llama o aleja el humo" },
  { nombre: "Torbellino", escuela: "elemental", tema: "viento", circulo: 2, tributo: "aliento", efecto: "Un torbellino de 3 m de radio levanta y derriba a quien falle la salvación y lo arrastra 6 m", salvacion: "FUE" },
  { nombre: "Ciclón", escuela: "elemental", tema: "viento", circulo: 4, tributo: "aliento", efecto: "Un cono de 18 m de ciclón: 12d6 contundente, derriba y empuja 9 m", dados: "12d6", salvacion: "FUE" },
  { nombre: "Ojo de la tormenta", escuela: "elemental", tema: "viento", circulo: 5, tributo: "aliento", efecto: "Una tormenta de 30 m: nadie vuela ni dispara, 8d6 por asalto y el lanzador se mueve por dentro sin trabas", dados: "8d6", salvacion: "FUE" },
  { nombre: "Gota de rocío", escuela: "elemental", tema: "agua", circulo: 0, tributo: "aliento", efecto: "Crea un trago de agua pura, apaga una llama pequeña o limpia una herida" },
  { nombre: "Látigo de agua", escuela: "elemental", tema: "agua", circulo: 1, tributo: "aliento", efecto: "Ataque de hechizo a distancia (18 m): 2d6 contundente y empuja 1,5 m", dados: "2d6" },
  { nombre: "Niebla", escuela: "elemental", tema: "agua", circulo: 2, tributo: "aliento", efecto: "Una niebla de 9 m de radio durante 10 minutos: oculta la vista, desventaja en Percepción" },
  { nombre: "Ola", escuela: "elemental", tema: "agua", circulo: 3, tributo: "aliento", efecto: "Una ola de 9 m: 8d6 contundente, derriba y arrastra 6 m", dados: "8d6", salvacion: "FUE" },
  { nombre: "Marea", escuela: "elemental", tema: "agua", circulo: 4, tributo: "aliento", efecto: "Una marea que arrastra a todos en 18 m: 10d8 contundente y los deja en el suelo", dados: "10d8", salvacion: "FUE" },
  { nombre: "Diluvio", escuela: "elemental", tema: "agua", circulo: 5, tributo: "aliento", efecto: "Un diluvio de 30 m durante 1 minuto: 10d6 por asalto, apaga todo fuego y vuelve el suelo un lodazal", dados: "10d6", salvacion: "FUE" },
  { nombre: "Aguas curativas", escuela: "elemental", tema: "agua", circulo: 2, tributo: "aliento", efecto: "Un agua limpia envuelve a un aliado al alcance: recupera 2d8 PV y su hemorragia se detiene", cura: "2d8", detiene_hemorragia: true },
  { nombre: "Chorro a presión", escuela: "elemental", tema: "agua", circulo: 2, tributo: "aliento", efecto: "Ataque de hechizo a distancia (18 m): un chorro de agua a presión hace 4d8 contundente", dados: "4d8" },
  { nombre: "Cárcel de agua", escuela: "elemental", tema: "agua", circulo: 4, tributo: "aliento", efecto: "Encierra a un objetivo en una esfera de agua: retenido un minuto, sin aire, y 6d6 contundente; salvación de FUE para evitarlo", dados: "6d6", salvacion: "FUE" },
  { nombre: "Piel de roca", escuela: "elemental", tema: "tierra", circulo: 2, efecto: "La piel de un aliado se endurece como piedra durante 1 minuto: +2 a la CA" },
  { nombre: "Cuchilla de viento", escuela: "elemental", tema: "viento", circulo: 2, tributo: "aliento", efecto: "Ataque de hechizo a distancia (18 m): una hoja de aire afilado hace 3d8 cortante", dados: "3d8" },
  { nombre: "Llamarada", escuela: "elemental", tema: "fuego", circulo: 3, efecto: "Un cono de fuego de 6 m: 6d6 de fuego, mitad si supera la salvación", dados: "6d6", salvacion: "DES" },
  { nombre: "Esquirla", escuela: "elemental", tema: "tierra", circulo: 0, efecto: "Lanza una esquirla de piedra a un objetivo a 9 m: 1d8 perforante", dados: "1d8" },
  { nombre: "Lanza de piedra", escuela: "elemental", tema: "tierra", circulo: 1, efecto: "Una lanza de piedra surge del suelo: 2d8 perforante a un objetivo a 18 m", dados: "2d8" },
  { nombre: "Raíces", escuela: "elemental", tema: "tierra", circulo: 2, efecto: "Raíces y piedra atrapan a quien falle la salvación en 3 m de radio: retenido un minuto", salvacion: "FUE" },
  { nombre: "Temblor", escuela: "elemental", tema: "tierra", circulo: 3, efecto: "El suelo tiembla en 9 m: 6d6 contundente y derriba a quien falle", dados: "6d6", salvacion: "DES" },
  { nombre: "Muro de roca", escuela: "elemental", tema: "tierra", circulo: 4, efecto: "Un muro de roca de 12 m de largo y 6 de alto, infranqueable durante 10 minutos" },
  { nombre: "Terremoto", escuela: "elemental", tema: "tierra", circulo: 5, efecto: "Un terremoto de 30 m de radio: 12d6 contundente, derriba, abre grietas y derrumba lo frágil", dados: "12d6", salvacion: "DES" },
  { nombre: "Cegar", escuela: "elemental", tema: "oscuridad", circulo: 1, efecto: "Una nube de oscuridad sobre la cabeza de un objetivo: cegado un minuto", salvacion: "CON" },
  { nombre: "Oscuridad total", escuela: "elemental", tema: "oscuridad", circulo: 2, efecto: "Una esfera de oscuridad de 6 m durante 10 minutos que ninguna luz vence" },
  { nombre: "Absorber la luz", escuela: "elemental", tema: "oscuridad", circulo: 3, efecto: "Apaga todas las luces en 18 m, mágicas incluidas, y los rivales sin visión en la oscuridad tienen desventaja" },
  { nombre: "Luz", escuela: "elemental", tema: "luz", circulo: 0, efecto: "Un objeto brilla como una antorcha (9 m) durante 1 hora" },
  { nombre: "Destello", escuela: "elemental", tema: "luz", circulo: 1, efecto: "Un fogonazo de luz en 4,5 m: ciega un asalto a quien falle y hace 2d6 radiante a los no-muertos", dados: "2d6", salvacion: "CON" },
  { nombre: "Lanza de luz", escuela: "elemental", tema: "luz", circulo: 2, efecto: "Un rayo de luz a un objetivo a 36 m: 3d8 radiante", dados: "3d8" },
  { nombre: "Sol momentáneo", escuela: "elemental", tema: "luz", circulo: 3, efecto: "Una esfera de luz de 6 m: 8d6 radiante, los no-muertos con desventaja en sus salvaciones", dados: "8d6", salvacion: "CON" },
  { nombre: "Rayo solar", escuela: "elemental", tema: "luz", circulo: 4, efecto: "Un rayo de sol en línea de 36 m: 12d8 radiante", dados: "12d8", salvacion: "CON" },
  { nombre: "Amanecer", escuela: "elemental", tema: "luz", circulo: 5, efecto: "Un amanecer de 30 m durante 1 minuto: 10d10 radiante por asalto a no-muertos y malditos, y cura 2d8 a los aliados cada asalto", dados: "10d10", salvacion: "CON" },
  { nombre: "Noche cerrada", escuela: "elemental", tema: "oscuridad", circulo: 4, efecto: "Una noche cerrada de 18 m durante 10 minutos: ninguna luz la vence y quien falle la salvación queda cegado mientras esté dentro", salvacion: "CON" },
  { nombre: "Noche absoluta", escuela: "elemental", tema: "oscuridad", circulo: 5, efecto: "Un kilómetro de radio queda a oscuras una hora: ni el sol ni el fuego alumbran, y los que ven en la oscuridad lo hacen a 9 m" },
  // Curación
  { nombre: "Cerrar la carne", escuela: "curacion", circulo: 1, efecto: "Toque: el objetivo recupera 2d8 + mod. del lanzador PV", cura: "2d8" },
  { nombre: "Sutura arcana", escuela: "curacion", circulo: 2, efecto: "Toque: detiene la hemorragia y cierra la carne (el objetivo recupera 1d8 PV)", cura: "1d8", detiene_hemorragia: true },
  { nombre: "Restaurar", escuela: "curacion", circulo: 3, efecto: "Toque: detiene la hemorragia y el objetivo recupera 4d8 PV", detiene_hemorragia: true, cura: "4d8" },
  { nombre: "Devolver el aliento", escuela: "curacion", circulo: 5, efecto: "Devuelve a la vida a alguien muerto hace menos de un minuto, con 1 PV" },
  { nombre: "Sangre de Haema", escuela: "curacion", circulo: 1, efecto: "Lanza una salpicadura de su propia sangre que quema a un objetivo a 9 m: 2d6 de daño necrótico (la sangre es el precio, como en toda la curación)", dados: "2d6" },
  // Cirugía: magia contra el dolor y elemental leve de fuego y hielo (Barbero-Cirujano)
  { nombre: "Adormecer el dolor", escuela: "mente", circulo: 0, cuerpo: "anestesia", efecto: "Toque: el paciente no siente dolor durante la cura (+2 al próximo detener_hemorragia, como un paciente sedado, pero despierto)" },
  { nombre: "Anestesia profunda", escuela: "mente", circulo: 1, cuerpo: "anestesia_profunda", efecto: "Toque: duerme al paciente sin dolor ni sobresalto (+4 al próximo detener_hemorragia)" },
  { nombre: "Brasa cauterizadora", escuela: "elemental", tema: "fuego", circulo: 0, cuerpo: "brasa", efecto: "Una brasa en la punta de los dedos cauteriza y detiene la hemorragia sin hierro candente (1d3 de fuego al paciente)" },
  { nombre: "Frío de quirófano", escuela: "elemental", tema: "hielo", circulo: 0, cuerpo: "frio", efecto: "Toque helado: adormece y enfría la hemorragia (+1 al próximo detener_hemorragia)" },
  { nombre: "Aliento tibio", escuela: "curacion", circulo: 0, efecto: "Toque: estabiliza a alguien a 0 PV o le devuelve 1d4 PV" , cura: "1d4" },
  { nombre: "Regeneración", escuela: "curacion", circulo: 4, efecto: "Toque: detiene la hemorragia y el objetivo recupera 6d8 PV", cura: "6d8", detiene_hemorragia: true },
  { nombre: "Resguardo", escuela: "proteccion", circulo: 0, efecto: "Un escudo de aire: +1 a la CA del lanzador o de un aliado hasta su siguiente turno" },
  { nombre: "Fortaleza", escuela: "proteccion", circulo: 5, efecto: "Los aliados a 9 m ganan +2 a la CA y resistencia a un tipo de daño a elegir durante 10 minutos" },
  { nombre: "Miedo", escuela: "mente", circulo: 3, efecto: "Una oleada de terror en un cono de 9 m: asustado un minuto a quien falle la salvación", salvacion: "SAB" },
  { nombre: "Presentir", escuela: "adivinacion", circulo: 0, efecto: "Siente el peligro inmediato a 9 m (emboscadas, trampas, enemigos ocultos) durante 10 minutos" },
  { nombre: "Ver a lo lejos", escuela: "adivinacion", circulo: 4, efecto: "Ve y oye durante 10 minutos un lugar o persona conocidos, sin importar la distancia (si no supera la salvación, lo nota)", salvacion: "SAB" },
  { nombre: "Ojo del destino", escuela: "adivinacion", circulo: 5, efecto: "Ve el mañana de un objetivo: tira 3d20 y guarda los resultados; cada uno puede sustituir una tirada suya o de un aliado hoy", dados: "3d20" },
  { nombre: "Marchitar", escuela: "necromancia", circulo: 1, efecto: "Toque: 2d8 de daño necrótico y el objetivo se agota (desventaja en la siguiente tirada de fuerza)", dados: "2d8", salvacion: "CON" },
  // Necromancia
  { nombre: "Toque de la tumba", escuela: "necromancia", circulo: 0, efecto: "Toque: 1d8 de daño necrótico", dados: "1d8" },
  { nombre: "Drenar vida", escuela: "necromancia", circulo: 2, efecto: "4d8 de daño necrótico a un objetivo a 9 m; el lanzador recupera la mitad", dados: "4d8", salvacion: "CON" },
  { nombre: "Levantar al muerto", escuela: "necromancia", circulo: 3, efecto: "Un cadáver se alza y obedece durante 1 hora (Hambriento)" },
  { nombre: "Palabra de pudrición", escuela: "necromancia", circulo: 4, efecto: "10d8 necrótico y la Podre a un objetivo; mitad y sin Podre si supera", dados: "10d8", salvacion: "CON" },
  { nombre: "Ejército de huesos", escuela: "necromancia", circulo: 5, efecto: "Se alzan todos los muertos en 60 m y luchan por el lanzador durante 1 hora" },
  // Mente
  { nombre: "Susurro", escuela: "mente", circulo: 0, efecto: "Envía un mensaje mental de una frase a alguien a la vista" },
  { nombre: "Encantar", escuela: "mente", circulo: 1, efecto: "El objetivo trata al lanzador como un amigo durante 1 hora", salvacion: "SAB" },
  { nombre: "Ilusión mayor", escuela: "mente", circulo: 2, efecto: "Una ilusión con sonido y olor de hasta 6 m durante 10 minutos", salvacion: "INT" },
  { nombre: "Dominar", escuela: "mente", circulo: 4, efecto: "Controla las acciones de un objetivo durante 1 minuto", salvacion: "SAB" },
  { nombre: "Romper la mente", escuela: "mente", circulo: 5, efecto: "Destroza la mente de un objetivo: 10d10 psíquico y, si falla por 5, queda en estado vegetativo", dados: "10d10", salvacion: "INT" },
  // Protección
  { nombre: "Vigor de ceniza", escuela: "proteccion", circulo: 1, efecto: "Durante 1 minuto, +2 a las pruebas y salvaciones de FUE y ventaja en agarrar y empujar (refuerzo)" },
  { nombre: "Arma que regresa", escuela: "proteccion", circulo: 3, efecto: "Encanta un arma arrojadiza o de mano durante 1 hora: tras lanzarla vuelve a la mano del lanzador al final del turno. Exige nivel 11 o más, maestría de adepto o afinidad con la magia", requiere_alto: true },
  { nombre: "Piel de hierro", escuela: "proteccion", circulo: 1, efecto: "+2 a la CA del lanzador o de un aliado durante 10 minutos" },
  { nombre: "Escudo de sal", escuela: "proteccion", circulo: 2, efecto: "Durante 1 minuto, los no-muertos no pueden tocar al objetivo sin superar SAB" },
  { nombre: "Círculo de custodia", escuela: "proteccion", circulo: 3, efecto: "Un círculo de 6 m que ninguna criatura hostil puede cruzar durante 10 minutos", salvacion: "CAR" },
  { nombre: "Muro de fe", escuela: "proteccion", circulo: 4, efecto: "Un muro de luz gris de 18 m, infranqueable durante 10 minutos" },
  // Sombra
  { nombre: "Paso de sombra", escuela: "sombra", circulo: 1, efecto: "Se teletransporta hasta 9 m de una sombra a otra" },
  { nombre: "Manto de noche", escuela: "sombra", circulo: 2, efecto: "Invisible en penumbra u oscuridad durante 10 minutos" },
  { nombre: "Robar la sombra", escuela: "sombra", circulo: 3, efecto: "Arranca la sombra de un objetivo: queda aturdido y con desventaja 1 minuto", salvacion: "CAR" },
  { nombre: "Camuflaje de sombra", escuela: "sombra", circulo: 3, requiere_alto: true, efecto: "Se funde con lo que lo rodea 10 minutos, también a plena luz: queda invisible y muy difícil de ver (quien lo busca necesita Percepción CD 20, y los ataques contra él tienen desventaja si lo adivinan). Se rompe si ataca o lanza un hechizo ofensivo. Exige nivel 11 o más, maestría de adepto o afinidad racial con la magia" },
  { nombre: "Puerta negra", escuela: "sombra", circulo: 5, efecto: "Abre un paso entre dos sombras cualesquiera de Velmora durante 1 minuto" },
  // Adivinación
  { nombre: "Ojo de bruja", escuela: "adivinacion", circulo: 1, efecto: "Durante 10 minutos ve magia, no-muertos y malditos a 9 m" },
  { nombre: "Leer el rastro", escuela: "adivinacion", circulo: 1, efecto: "Sabe quién pasó por aquí en las últimas 24 horas y hacia dónde" },
  { nombre: "Hablar con los muertos", escuela: "adivinacion", circulo: 2, efecto: "Un cadáver responde a tres preguntas, con lo que sabía en vida" },
  { nombre: "Visión del mañana", escuela: "adivinacion", circulo: 3, efecto: "Ve un instante del futuro: tira un d20 y guárdalo; puede sustituir una tirada propia o de un aliado hoy", dados: "1d20" },
];

/** Hechizos de unos tipos hasta cierto círculo. */
export function hechizosDeTipos(tipos: string[], circuloMax: number): string[] {
  return HECHIZOS.filter((h) => tipos.includes(tipoDe(h)) && h.circulo <= circuloMax).map((h) => h.nombre);
}

/** Los tipos de magia que usa un personaje con escuelas heredadas (partidas antiguas): todos los de esas escuelas. */
export const tiposDeEscuelas = (escuelas: Escuela[]): string[] => TIPOS_MAGIA.filter((t) => escuelas.includes(t.escuela)).map((t) => t.id);

/** Si el nivel baja, no puede dominar más tipos de los que le tocan a su nivel. */
function recortarTipos(p: Personaje): void {
  const m = p.magia;
  if (!m || p.clase !== "Hechicero" || m.don || !m.tipos) return;
  const max = tiposMax(p.nivel, false, tiene(p, "discipulo_de_escuela") ? 1 : 0);
  if (m.tipos.length > max) { m.tipos = m.tipos.slice(0, max); m.licencias = (m.licencias ?? []).filter((t) => m.tipos!.includes(t)); m.escuelas = [...new Set(m.tipos.map((t) => buscarTipo(t)!.escuela))] as Escuela[]; }
}

/** El grimorio de un Hechicero de escuela: sabe todos los hechizos de sus tipos hasta el círculo que domina; cuanto más nivel, más hechizos. */
registrarHechizosMagicos(HECHIZOS.map((h) => h.nombre)); // Debilidad a la magia del Draconiano: reconoce los hechizos del catálogo por su nombre
export function sincronizarGrimorio(p: Personaje): void {
  const m = p.magia;
  if (!m || p.clase !== "Hechicero" || m.don) return; // el del don aprende viendo
  const tipos = m.tipos ?? tiposDeEscuelas(m.escuelas);
  const sabidos = new Set(m.hechizos);
  const max = MAESTRIA[m.maestria].circulo;
  for (const n of hechizosDeTipos(tipos, max)) sabidos.add(n);
  if (reglasHechizos(p)) for (const h of HECHIZOS_NUEVOS) if (h.circulo <= max && tipos.includes(tipoDe(h))) sabidos.add(h.nombre);
  m.hechizos = [...sabidos];
}

export function buscarHechizo(nombre: string): Hechizo | undefined {
  const n = nombre.toLowerCase();
  return HECHIZOS.find((h) => h.nombre.toLowerCase() === n) ?? HECHIZOS.find((h) => h.nombre.toLowerCase().includes(n));
}

/** Un hechizo por nombre: primero los que inventó el propio personaje, luego el catálogo. */
export function buscarHechizoDe(p: Personaje, nombre: string): Hechizo | undefined {
  const n = nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  return p.magia?.inventados?.find((h) => h.nombre.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "") === n) ?? (reglasHechizos(p) ? hechizoNuevo(nombre) : undefined) ?? buscarHechizo(nombre);
}

/** Tipos de magia que un Hechicero de escuela aún puede estudiar (con hueco libre), o [] si no hay hueco o tiene el don (ya los domina todos). */
export function capitulosPorEstudiar(p: Personaje): string[] {
  const m = p.magia;
  if (p.clase !== "Hechicero" || !m || m.don || !m.tipos) return [];
  if (m.tipos.length >= tiposMax(p.nivel, false, tiene(p, "discipulo_de_escuela") ? 1 : 0)) return [];
  return TIPOS_MAGIA.map((t) => t.id).filter((id) => !m.tipos!.includes(id));
}

// ---------------------------------------------------------------- razas y clases

export interface AfinidadRaza {
  bono: number;
  escuelas?: Partial<Record<Escuela, number>>;
  /** Reducción por hechizo de algunos tributos (negativo = cuesta más). */
  descuento?: Partial<Record<Tributo, number>>;
  /** Multiplicador de los años de vida que cuesta la magia. */
  anios?: number;
  nota: string;
}

export const AFINIDAD: Record<string, AfinidadRaza> = {
  "Humano del Faro": { bono: 0, nota: "sin afinidad especial" },
  "Enano de Karak-Dûm": { bono: -2, escuelas: { proteccion: 3 }, nota: "−2 a lanzar, pero +1 en protección (runas)" },
  "Elfo Marchito": { bono: 2, descuento: { cordura: 1 }, nota: "+2 a lanzar; la magia de la mente le cuesta 1 de cordura menos" },
  "Draconiano de Hollín": { bono: 0, nota: "sin afinidad especial" },
  Varg: { bono: -2, descuento: { calor: -1 }, nota: "−2 a lanzar; la magia le hierve la sangre (+1 de calor)" },
  "Nacido Pálido": { bono: 1, escuelas: { necromancia: 2 }, anios: 0.5, nota: "+1 a lanzar, +2 en necromancia; envejece la mitad" },
  "Tritón de las Mareas": { bono: 0, escuelas: { elemental: 1 }, nota: "+1 en elemental (agua y frío)" },
  Cenizo: { bono: 0, escuelas: { elemental: 2 }, descuento: { calor: 1 }, nota: "+2 en elemental; el calor le cuesta 1 menos" },
};

/** Magia con la que empieza cada clase. */
export const MAGIA_CLASE: Record<string, { maestria: Maestria; escuelas: Escuela[]; hechizos: string[]; atributo: "int" | "sab" | "car" }> = {
  "Mercenario del Cuervo": { maestria: "iniciado", escuelas: ["proteccion"], hechizos: ["Piel de hierro"], atributo: "sab" },
  "Berserker de Ceniza": { maestria: "iniciado", escuelas: ["elemental", "proteccion"], hechizos: ["Chispazo", "Escarcha"], atributo: "car" },
  "Caballero Juramentado": { maestria: "iniciado", escuelas: ["curacion", "proteccion"], hechizos: ["Cerrar la carne", "Escudo de sal"], atributo: "car" },
  "Cazador de Brujas": { maestria: "iniciado", escuelas: ["adivinacion"], hechizos: ["Ojo de bruja", "Leer el rastro"], atributo: "sab" },
  Degollador: { maestria: "iniciado", escuelas: ["sombra", "elemental"], hechizos: ["Paso de sombra"], atributo: "int" },
  Flagelante: { maestria: "iniciado", escuelas: ["curacion"], hechizos: ["Cerrar la carne", "Sangre de Haema"], atributo: "sab" },
  Segador: { maestria: "adepto", escuelas: ["necromancia"], hechizos: ["Toque de la tumba", "Drenar vida"], atributo: "car" },
  "Barbero-Cirujano": { maestria: "iniciado", escuelas: ["mente", "elemental"], hechizos: ["Adormecer el dolor", "Brasa cauterizadora", "Anestesia profunda", "Frío de quirófano"], atributo: "sab" },
  Hechicero: { maestria: "adepto", escuelas: [], hechizos: [], atributo: "int" },
};

export interface MagiaPersonaje {
  maestria: Maestria;
  escuelas: Escuela[];
  hechizos: string[];
  atributo: "int" | "sab" | "car";
  calor: number;
  aliento: number;
  cordura: number;
  anios_perdidos: number;
  /** Tramos de 10 años ya descontados de FUE y DES. */
  tramos_vejez: number;
  /** Nació con don arcano que aún duerme (el Mercenario lo despierta al subir de nivel). En el Hechicero, el don lo hace dominar todos los tipos. */
  don?: boolean;
  /** Hechicero: tipos de magia que domina (fuego, hielo, agua…), de los que lanza hechizos. */
  tipos?: string[];
  /** Hechicero: tipos de magia que cubre su licencia de la Inquisición (la de las escuelas en que estudió). */
  licencias?: string[];
  /** Hechicero: por qué entró en la hechicería: noble, rico o «don» (incluido por fuerza mayor). */
  origen?: "noble" | "rico" | "don";
  /** Hechicero: hechizos que inventó él mismo (máximo 2: uno en maestro y otro en archimago), de su primer tipo; permanentes. */
  inventados?: Hechizo[];
  /** Hechicero sin don: hechizos de otro tipo que aprendió de un pergamino o grimorio (docs/PERGAMINOS.md; máximo 2, 3 desde archimago); los lanza aunque no domine ese tipo. */
  sueltos?: string[];
}

/** Los dones arcanos son de dos tipos: físico y mágico. */
export type Don = "fisico" | "magico";
export interface TiradaDon { tipo: Don | "ninguno"; don: boolean; tirada?: number; texto: string }

/** La tirada del DM antes de crear a un personaje: un d20; 19 = don físico, 20 = don mágico. */
export function tirarDon(raza?: string): TiradaDon {
  const d = tirar("1d20").total;
  // Draconiano de Hollín (BALANCE §24): el 20 no le da el don mágico (la magia lo rehúye); el 19, el físico, sí.
  if (d === 20 && raza && esDraconiano({ raza })) return { tipo: "ninguno", don: false, tirada: d, texto: `Don arcano (d20 = 20) → SIN DON MÁGICO: ${SIN_DON_DRACONIANO}` };
  const tipo: TiradaDon["tipo"] = d === 20 ? "magico" : d === 19 ? "fisico" : "ninguno";
  return { tipo, don: tipo === "magico", tirada: d, texto: `Don arcano (d20 = ${d}; 19 físico, 20 mágico) → ${tipo === "magico" ? "¡TIENE EL DON MÁGICO!" : tipo === "fisico" ? "¡TIENE EL DON FÍSICO!" : "no tiene don"}` };
}

const claveDon = (x: string) => x.toLowerCase().trim();

/** Una tirada del don: pertenece a un personaje nuevo (no al jugador). Pendiente hasta que un personaje la consume. */
export interface RegistroDon extends TiradaDon {
  id: number;
  jugador: string;
  estado: "pendiente" | "usada";
  /** El personaje que la consumió. */
  personaje?: string;
  /** El DM fijó el don por el trasfondo (no hubo dado). */
  forzada?: boolean;
}

/** La tirada pendiente de un jugador (la de su próximo personaje), si el DM ya la hizo. */
export function tiradaPendiente(partida: Partida, jugador: string): RegistroDon | undefined {
  return (partida.tiradas_don ?? []).find((t) => claveDon(t.jugador) === claveDon(jugador) && t.estado === "pendiente");
}

/** El DM tira el don del personaje nuevo de un jugador. Si ya hay una pendiente la devuelve (cerrar el formulario no permite repetirla). */
export function tirarDonJugador(partida: Partida, jugador: string, raza?: string): { t: RegistroDon; nueva: boolean } {
  const previa = tiradaPendiente(partida, jugador);
  if (previa) return { t: previa, nueva: false };
  const lista = (partida.tiradas_don ??= []);
  const t: RegistroDon = { ...tirarDon(raza), id: lista.length + 1, jugador, estado: "pendiente" };
  lista.push(t);
  return { t, nueva: true };
}

/** El personaje nuevo consume su tirada. */
export function consumirTirada(partida: Partida, jugador: string, personaje: string): void {
  const t = tiradaPendiente(partida, jugador);
  if (t) { t.estado = "usada"; t.personaje = personaje; }
}

/** Un don fijado por el DM por el trasfondo: queda en el historial, y cierra la tirada pendiente si la había. */
export function registrarDonForzado(partida: Partida, jugador: string, personaje: string, tipo: Don | "ninguno"): void {
  consumirTirada(partida, jugador, personaje);
  const lista = (partida.tiradas_don ??= []);
  lista.push({ id: lista.length + 1, jugador, tipo, don: tipo === "magico", texto: `Don fijado por el trasfondo: ${tipo}`, estado: "usada", personaje, forzada: true });
}

/** Las tiradas de un jugador (o de todos) y qué personaje consumió cada una. */
export function historialDones(partida: Partida, jugador?: string): string {
  const l = (partida.tiradas_don ?? []).filter((t) => !jugador || claveDon(t.jugador) === claveDon(jugador));
  return l.length ? l.map((t) => `#${t.id} ${t.jugador}: ${t.tipo}${t.tirada ? ` (d20 ${t.tirada})` : ""}${t.forzada ? " [fijado]" : ""} — ${t.estado === "usada" ? `usada por ${t.personaje}` : "PENDIENTE"}`).join("\n") : "Aún no se ha tirado ningún don.";
}

/** La magia con la que empieza un personaje. Los guerreros, solo si tienen el don. */
export function magiaInicial(clase: string, escuelasElegidas?: Escuela[], don = false, tiposElegidos?: string[]): MagiaPersonaje {
  const vacia = { calor: 0, aliento: 0, cordura: 0, anios_perdidos: 0, tramos_vejez: 0 };
  const base = MAGIA_CLASE[clase];
  if (clase === "Hechicero") {
    // Escuela de hechicería: empieza con UN tipo de magia (el que enseña su escuela), con licencia de la Inquisición si es de los licenciados.
    // Con el don arcano domina todos los tipos y su magia cuenta igual (mismas reglas y precios).
    const validos = (tiposElegidos ?? []).filter((t) => buscarTipo(t)).map((t) => buscarTipo(t)!.id);
    const tipos = validos.length ? [...new Set(validos)].slice(0, 1) : escuelasElegidas?.length ? tiposDeEscuelas(escuelasElegidas.slice(0, 1)).slice(0, 1) : ["fuego"];
    const escuelas = don ? [...ESCUELAS] : ([...new Set(tipos.map((t) => buscarTipo(t)!.escuela))] as Escuela[]);
    const hechizos = hechizosDeTipos(tipos, 1);
    return { maestria: "adepto", escuelas, hechizos, atributo: "int", don, tipos, licencias: don ? TIPOS_MAGIA.filter((t) => t.licenciado).map((t) => t.id) : tipos.filter((t) => buscarTipo(t)?.licenciado), ...vacia };
  }
  if (clase === CLASE_DRUIDA) return { maestria: "adepto", escuelas: ["elemental"], hechizos: [], atributo: "sab", ...vacia }; // magia media elemental, sin don: sus hechizos se aprenden con modificar_personaje (cupo en druida_base.ts)
  if (clase === CLASE_ARTIFICIERO) return { maestria: "adepto", escuelas: [], hechizos: [], atributo: "int", ...vacia }; // magia media de apoyo, sin don: sus hechizos se aprenden con modificar_personaje (cupo en artificiero_base.ts)
  // El Mercenario es la clase más corriente: aunque tenga el don, la magia no despierta hasta que suba de nivel.
  if (base && don && clase === "Mercenario del Cuervo") return { maestria: "profano", escuelas: [], hechizos: [], atributo: base.atributo, don: true, ...vacia };
  if (base && don) return { maestria: base.maestria, escuelas: [...base.escuelas], hechizos: [...base.hechizos], atributo: base.atributo, ...vacia };
  return { maestria: "profano", escuelas: [], hechizos: [], atributo: base?.atributo ?? "int", ...vacia };
}

/** Cuando un guerrero aprende magia en la historia, empieza por la de su estilo. */
export function despertarMagia(clase: string, m: MagiaPersonaje) {
  const base = MAGIA_CLASE[clase];
  if (!base || m.escuelas.length) return;
  m.escuelas = [...base.escuelas];
  m.hechizos = [...base.hechizos];
  m.atributo = base.atributo;
}

export function textoMagia(m: MagiaPersonaje | undefined, p?: Personaje): string {
  if (!m || m.maestria === "profano") return "";
  const tributos = [m.calor && `calor ${m.calor}`, m.aliento && `aliento ${m.aliento}`, m.cordura && `cordura ${m.cordura}`, m.anios_perdidos && `${m.anios_perdidos} años perdidos`]
    .filter(Boolean)
    .join(" · ");
  const hechicero = m.tipos ? `\n  Tipos de magia: ${m.don ? "todos (don arcano)" : m.tipos.join(", ")}${m.origen ? ` · origen ${m.origen}` : ""} · licencia de la Inquisición: ${m.don ? "todos los tipos licenciados (tutela por el don arcano)" : m.licencias?.length ? m.licencias.map((t) => nombreEscuelaHechiceria(t)).join(", ") : "ninguna (hereje si lo descubren)"}` : "";
  const sueltos = m.sueltos?.length ? `\n  Hechizos sueltos de pergamino (${m.sueltos.length}): ${m.sueltos.join(", ")}` : "";
  const inventados = m.inventados?.length ? `\n  Hechizos inventados (${m.inventados.length}/2): ${m.inventados.map((h) => `${h.nombre} (círculo ${h.circulo})`).join(", ")}` : "";
  const pend = p ? capitulosPorEstudiar(p) : [];
  const capitulos = pend.length
    ? `\n  Capítulos por estudiar (hueco de tipo ${m.tipos!.length}/${tiposMax(p!.nivel, false, tiene(p!, "discipulo_de_escuela") ? 1 : 0)}; aprender_tipo {quien, tipo, cita}, 8 h de estudio): ${pend.filter((id) => buscarTipo(id)!.licenciado).join(", ")} · magia negra, sin licencia: ${pend.filter((id) => !buscarTipo(id)!.licenciado).join(", ") || "ninguna"}`
    : "";
  return `  Magia: ${m.maestria} (${m.don && m.tipos ? "todas las escuelas" : m.escuelas.join(", ")}) · ${m.hechizos.join(", ") || "sin hechizos"}${hechicero}${inventados}${sueltos}${capitulos}${tributos ? `\n  Tributos: ${tributos}` : ""}`;
}

// ---------------------------------------------------------------- catalizadores

export interface Catalizador {
  nombre: string;
  tributo: Tributo | "cualquiera";
  /** Puntos que absorbe por hechizo (años en el caso de años; 99 = todo). */
  absorbe: number;
  /** Si absorbe varios tributos (el bastón del Hechicero: calor, aliento y cordura). */
  tributos?: Tributo[];
  /** Absorbe más cuanto más nivel tiene quien lo usa: 1 + nivel/4. */
  escala?: boolean;
  consumible: boolean;
  precio: number | null;
  descripcion: string;
}

export const CATALIZADORES: Catalizador[] = [
  { nombre: "Piedra de brasa", tributo: "calor", absorbe: 4, consumible: true, precio: 40, descripcion: "Una piedra que se pone al rojo y se agrieta en lugar de la carne del mago." },
  { nombre: "Ámbar de tormenta", tributo: "aliento", absorbe: 4, consumible: true, precio: 40, descripcion: "Ámbar con una burbuja de aire de tormenta: se rompe y respira por ti." },
  { nombre: "Corazón de cuervo", tributo: "sangre", absorbe: 99, consumible: true, precio: 30, descripcion: "Un corazón seco que se llena de tu sangre en lugar de tus venas." },
  { nombre: "Incienso de amapola gris", tributo: "cordura", absorbe: 3, consumible: true, precio: 25, descripcion: "Su humo calma las voces que trae la magia." },
  { nombre: "Reloj de arena de hueso", tributo: "anios", absorbe: 10, consumible: true, precio: null, descripcion: "Arena de hueso de un dios: se vacía en tu lugar. Rarísimo; no se vende." },
  { nombre: "Diente de dios", tributo: "cualquiera", absorbe: 99, consumible: true, precio: null, descripcion: "Absorbe todo el precio de un hechizo, sea cual sea. Reliquia de un dios muerto." },
  { nombre: "Bastón", tributo: "calor", tributos: ["calor", "aliento", "cordura"], absorbe: 1, escala: true, consumible: false, precio: null, descripcion: "El bastón del hechicero, cargado de años de uso: absorbe parte del calor, del aliento o de la cordura que cobra un hechizo (1 + un punto más cada 4 niveles). No sirve contra la sangre ni los años de vida." },
  { nombre: "Báculo de roble petrificado", tributo: "calor", absorbe: 1, consumible: false, precio: 300, descripcion: "Permanente: cada hechizo cuesta 1 de calor menos." },
];

export function buscarCatalizador(nombre: string): Catalizador | undefined {
  const n = nombre.toLowerCase();
  return CATALIZADORES.find((c) => n.includes(c.nombre.toLowerCase()) || c.nombre.toLowerCase().includes(n));
}

// ---------------------------------------------------------------- lanzar

export interface DatosLanzamiento {
  hechizo?: string;
  hechizo_nuevo?: Hechizo;
  /** Para lanzar un hechizo en un círculo más alto (más efecto, más precio). */
  circulo?: number;
  catalizador?: string;
  /** Lanzar por encima de la maestría: CD +5 y precio doble. */
  forzar?: boolean;
  objetivo?: Personaje;
  /** La partida (opcional): con ella, apagar el fuego limpia también el registro de estados. */
  partida?: Partida;
  /** Rasgo de clase (Marea y Diluvio del Druida): el mismo motor, pero sin lista, espacio, tirada de lanzamiento ni precio. */
  rasgo?: boolean;
  /** Hechizos nuevos: el motor aplica su efecto si el lanzamiento sale bien. */
  motor?: (cd: number) => string[];
}

/** Años de vida que se cobra un hechizo: la necromancia siempre; el resto, desde el círculo 4. */
function aniosDe(circulo: number, escuela: Escuela): number {
  if (escuela === "necromancia") return [0, 0.25, 1, tirar("1d4").total, tirar("2d6").total, tirar("4d10").total][circulo] ?? 0;
  return circulo >= 5 ? tirar("3d6").total : circulo === 4 ? tirar("1d4").total : 0;
}

export function lanzar(p: Personaje, d: DatosLanzamiento): string {
  const m = p.magia;
  exigirLibre(p, "Magia");
  const quieto = motivoNoActua(p);
  if (quieto) throw new Error(`${quieto}: no puede lanzar hechizos.`);
  if (p.condiciones.some((c) => /^sin voz/i.test(c))) throw new Error(`${p.nombre} se ha quedado sin voz (el aliento): no puede lanzar hechizos durante un minuto.`);
  if (p.forma) throw new Error(`${p.nombre} es ${p.forma.nombre.toLowerCase()}: un animal no habla ni lanza hechizos (usar_recurso Forma salvaje, opcion «volver»).`);
  if (!m || m.maestria === "profano") return `${p.nombre} no sabe magia: necesita un maestro, un grimorio o un objeto que la contenga.`;
  if (p.clase === "Caballero Juramentado") {
    if (!p.juramento) return `${p.nombre} aún no ha jurado: su poder viene del juramento.`;
    if (p.juramento.perdido) return `${p.nombre} perdió su juramento para siempre: no puede usar magia divina.`;
    if (p.juramento.roto) return `${p.nombre} tiene el juramento roto (${p.juramento.roto.voto}): su poder calla hasta que expíe.`;
  }
  const h = d.hechizo_nuevo ?? (d.hechizo ? buscarHechizoDe(p, d.hechizo) : undefined);
  if (!h && !d.hechizo) throw new Error(`Di qué lanza ${p.nombre}: hechizo (uno de los que conoce) o hechizo_nuevo.`);
  if (!h) throw new Error(`No conozco el hechizo "${d.hechizo}". Usa uno de la lista (consultar_reglas magia) o descríbelo con hechizo_nuevo.`);
  const suelto = p.clase === "Hechicero" && !!m.sueltos?.some((x) => x.toLowerCase() === h.nombre.toLowerCase()); // aprendido de un pergamino: no exige dominar su tipo
  if (!suelto && !m.escuelas.includes(h.escuela)) throw new Error(`${p.nombre} no domina la escuela de ${h.escuela} (domina: ${m.escuelas.join(", ") || "ninguna"}).`);
  if (p.clase === "Hechicero" && !m.don && !suelto) {
    const tipos = m.tipos ?? tiposDeEscuelas(m.escuelas);
    if (!tipos.includes(tipoDe(h))) throw new Error(`${p.nombre} comprende la magia de ${tipoDe(h)} pero no la domina: solo ha estudiado ${tipos.join(", ")}. Para lanzar ${h.nombre} necesita estudiar ese tipo en una escuela (aprender_tipo; puede dominar ${tiposMax(p.nivel, false)} a su nivel).`);
  }
  if (p.clase === CLASE_CANTOR && !(secretoDe(h.nombre, p) && m.hechizos.some((x) => x.toLowerCase() === h.nombre.toLowerCase())))
    throw new Error(`Un Cantor de Pira solo lanza los Secretos mágicos que ha aprendido (de su lista cerrada, sin daño y de círculo 2 como mucho): ${h.nombre} no es uno de ellos.`);
  if (p.clase === CLASE_DRUIDA && !d.rasgo && !(hechizoDru(h.nombre, p) && m.hechizos.some((x) => x.toLowerCase() === h.nombre.toLowerCase())))
    throw new Error(`Un Druida solo lanza los hechizos elementales que ha aprendido (de su lista cerrada; los trucos son gratis y el resto gasta un espacio de conjuro): ${h.nombre} no es uno de ellos.`);
  if (p.clase === CLASE_ARTIFICIERO && !(hechizoArt(h.nombre, p) && m.hechizos.some((x) => x.toLowerCase() === h.nombre.toLowerCase())))
    throw new Error(`Un Artificiero solo lanza los hechizos de apoyo que ha aprendido (de su lista cerrada, sin daño; círculo 2 como mucho, 3 desde el nivel ${nvl(9)}): ${h.nombre} no es uno de ellos.`);
  if (p.clase === "Berserker de Ceniza" && h.escuela === "elemental" && !(h.tema && ["rayo", "hielo"].includes(h.tema) && h.circulo <= 2))
    throw new Error(`Un Berserker de Ceniza solo domina de la magia elemental los rayos y el hielo básicos (hasta círculo 2): ${h.nombre} queda fuera.`);
  if (p.clase === "Barbero-Cirujano" && h.escuela === "elemental" && !(h.tema && ["fuego", "hielo"].includes(h.tema) && h.circulo <= 1))
    throw new Error(`Un Barbero-Cirujano solo domina de la magia elemental el fuego y el hielo leves para cauterizar y enfriar (hasta círculo 1): ${h.nombre} queda fuera.`);
  if (p.clase === "Degollador" && h.escuela === "elemental" && !(h.tema === "oscuridad" && h.circulo <= 1))
    throw new Error(`Un Degollador solo domina de la magia elemental la oscuridad menor (esconderse y cegar): ${h.nombre} queda fuera.`);
  if (h.requiere_alto && p.nivel < nvl(9) && MAESTRIAS.indexOf(m.maestria) < MAESTRIAS.indexOf("adepto") && !((AFINIDAD[p.raza]?.bono ?? 0) > 0))
    throw new Error(`${h.nombre} exige nivel ${nvl(9)} o más, maestría de adepto o afinidad racial con la magia: ${p.nombre} (nivel ${p.nivel}, ${m.maestria}) aún no puede.`);
  const conocido = d.hechizo_nuevo || d.rasgo || m.hechizos.some((x) => x.toLowerCase() === h.nombre.toLowerCase());
  const log: string[] = [];
  const circulo = d.rasgo ? h.circulo : Math.max(h.circulo, Math.min(5, d.circulo ?? h.circulo));
  const max = MAESTRIA[m.maestria].circulo;
  const forzado = !d.rasgo && circulo > max;
  const sinPrecio = !!d.rasgo || p.clase === CLASE_DRUIDA; // el Druida paga con espacios de conjuro y sus rasgos no cuestan nada
  if (forzado && p.clase === CLASE_DRUIDA) throw new Error(`${p.nombre} es Druida: no fuerza hechizos, solo lanza con los espacios de conjuro que tiene (círculo máximo ${max}).`);
  if (forzado && !d.forzar) throw new Error(`${h.nombre} en círculo ${circulo} supera la maestría de ${p.nombre} (${m.maestria}, hasta círculo ${max}). Pasa forzar=true para intentarlo igualmente (CD +5 y precio doble).`);
  if (forzado && circulo > max + 1) throw new Error(`Ni forzando se puede lanzar dos círculos por encima de la maestría.`);

  const af = AFINIDAD[p.raza] ?? { bono: 0, nota: "" };
  const tributo = h.tributo ?? TRIBUTO_ESCUELA[h.escuela];
  // El Druida gasta un espacio de conjuro (círculo igual o superior) en lugar de pagar tributo; si no queda, no se lanza (Error antes de nada).
  const espacio = p.clase === CLASE_DRUIDA && !d.rasgo && circulo > 0 ? gastarEspaciosDru(p, circulo, 1, `lanzar ${h.nombre}`) : undefined;
  log.push(`${p.nombre} lanza ${h.nombre} (${h.escuela}, círculo ${espacio ? espacio.circulo : circulo}${forzado ? ", FORZADO" : ""}${conocido ? "" : ", improvisado"}). ${d.rasgo ? "Rasgo de clase: sin precio." : espacio ? `Gasta un espacio de conjuro de círculo ${espacio.circulo} (quedan ${espacio.quedan}); sin tributo.` : p.clase === CLASE_DRUIDA ? "Truco: gratis." : `Precio: ${tributo === "anios" ? "años de vida" : tributo}.`}`);

  log.push(...ecoVoto(p, { tipo: "hechizo", escuela: h.escuela })); // un voto de Hilo prohíbe la magia negra: el DM decide si se vulnera
  // Los trucos (círculo 0) no se tiran ni cuestan.
  let exito = true;
  let pifia = false;
  if (circulo > 0 && !d.rasgo) {
    const bono =
      mod(valor(p, m.atributo)) + MAESTRIA[m.maestria].bono + (p.clase === "Hechicero" ? competencia(p) : 0) + af.bono + (af.escuelas?.[h.escuela] ?? 0) + bonoVoto(p, "hechizo") - (conocido ? 0 : 2);
    const cd = 10 + 2 * circulo + (forzado ? 5 : 0);
    const t = tirar(`1d20${signo(bono)}`);
    const nat = t.dados[0];
    exito = nat === 20 || (nat !== 1 && t.total >= cd);
    pifia = nat !== 20 && (nat === 1 || t.total <= cd - 5); // un 20 natural nunca es pifia
    log.push(`Lanzamiento: ${describir(t)} vs CD ${cd} → ${exito ? "ÉXITO" : pifia ? "PIFIA" : "fallo"}.`);
  }

  // Efecto
  const cdObjetivos = 8 + competencia(p) + mod(valor(p, m.atributo)) + bonoVoto(p, "hechizo") + (circulo - h.circulo);
  if (exito) {
    log.push(`Efecto: ${h.efecto}.${h.salvacion ? ` Los objetivos hacen salvación de ${h.salvacion} CD ${cdObjetivos}.` : ""}`);
    if (h.dados) {
      const extra = circulo - h.circulo;
      const dados = extra > 0 && /^\d+d\d+/.test(h.dados) ? h.dados.replace(/^(\d+)/, (n) => String(Number(n) + extra * 2)) : h.dados;
      log.push(`Tirada del hechizo: ${describir(tirar(dados))}${h.tipo_dano ? ` de ${h.tipo_dano}` : ""}.`);
    }
    if (d.motor) log.push(...d.motor(cdObjetivos));
    if (h.estado) log.push(`Quien falle la salvación queda ${h.estado} hasta ${h.duracion ?? 1} asalto(s) como mucho (aplícalo con condicion).`);
    const o = d.objetivo;
    if (o && h.cuerpo === "brasa") { // Cauterio y quemaduras (Barbero-Cirujano): la brasa apaga el fuego del objetivo
      const fuego = o.condiciones.filter((x) => /^quemad/i.test(x));
      if (fuego.length && p.clase === "Barbero-Cirujano") {
        o.condiciones = o.condiciones.filter((x) => !fuego.includes(x));
        if (d.partida?.estadosDano) { d.partida.estadosDano = d.partida.estadosDano.filter((e) => !(e.nombre === o.nombre && e.id === "quemado" && e.inmuneHasta === undefined)); if (!d.partida.estadosDano.length) delete d.partida.estadosDano; }
        log.push(`La brasa cauterizadora de ${p.nombre} apaga el fuego de ${o.nombre}: deja de estar quemado.`);
      }
    }
    if (o && h.cuerpo) {
      if (h.cuerpo === "anestesia" || h.cuerpo === "anestesia_profunda") {
        o.anestesia = h.cuerpo === "anestesia" ? 2 : 4;
        log.push(`${o.nombre} deja de sentir dolor: +${o.anestesia} al próximo detener_hemorragia${h.cuerpo === "anestesia_profunda" ? " (duerme sin sobresalto)" : ""}.`);
      } else if (h.cuerpo === "frio") {
        if (!sangra(o)) log.push(`${o.nombre} no sangra: el frío no tiene nada que enfriar.`);
        else { o.anestesia = Math.max(o.anestesia ?? 0, 1); log.push(`La sangre de ${o.nombre} se entumece y se enfría: +1 al próximo detener_hemorragia.`); }
      } else if (!sangra(o)) log.push(`${o.nombre} no sangra: no hay nada que cauterizar.`);
      else {
        const t = tirar("1d3");
        o.pv = Math.max(0, o.pv - t.total);
        cortarHemorragia(o);
        log.push(`${p.nombre} cauteriza con su brasa mágica: ${t.total} de daño de fuego (PV ${o.pv}) y la hemorragia de ${o.nombre} se detiene.`);
      }
    }
    if (o && h.cura && o.condiciones.includes("muerto")) log.push(`${o.nombre} está muerto: la curación no lo devuelve (solo lo hacen Devolver el aliento o la Ceniza Viva).`);
    else if (o && h.cura) {
      const c = tirar(h.cura);
      const curado = c.total + Math.max(0, mod(valor(p, m.atributo)));
      const enSuelo = o.pv <= 0;
      o.pv = Math.min(o.pv_max, o.pv + curado);
      log.push(`${o.nombre} recupera ${curado} PV (PV ${o.pv}).`);
      if (enSuelo && o.pv > 0) { const l = levantarse(o); if (l) log.push(l); }
    }
    if (o && (h.cura || h.detiene_hemorragia) && !o.condiciones.includes("muerto") && cortarHemorragia(o)) log.push(`La hemorragia de ${o.nombre} se detiene (toda curación mágica la cierra).`);
  } else {
    log.push(pifia ? "La magia se revuelve contra el lanzador." : "El hechizo se deshace entre los dedos.");
  }

  // El precio
  if (circulo > 0 && sinPrecio) { if (pifia) reves(p, h.escuela, log); } // el Druida no paga tributo; la pifia sigue teniendo su revés
  else if (circulo > 0) {
    let coste = circulo * (forzado ? 2 : 1) * (pifia ? 2 : 1);
    if (!exito && !pifia) coste = Math.ceil(coste / 2);
    coste = Math.max(0, coste - (af.descuento?.[tributo] ?? 0));
    let aniosPagados = Math.round(aniosDe(circulo, h.escuela) * (af.anios ?? 1) * (forzado ? 2 : 1) * (pifia ? 2 : 1) * 10) / 10;

    // Catalizador: solo cuenta si lo lleva, existe y absorbe de verdad este precio (si no, no se gasta).
    const cat = d.catalizador ? buscarCatalizador(d.catalizador) : undefined;
    const idxCat = cat ? p.inventario.findIndex((x) => x.toLowerCase().includes(cat.nombre.toLowerCase())) : -1;
    const absorbe = !!cat && idxCat >= 0 && (cat.tributo === "cualquiera" ? coste > 0 || aniosPagados > 0 : cat.tributo === "anios" ? aniosPagados > 0 : (cat.tributos ?? [cat.tributo]).includes(tributo) && coste > 0);
    if (d.catalizador && !absorbe) {
      if (!cat) log.push(`"${d.catalizador}" no es un catalizador conocido.`);
      else if (idxCat < 0) log.push(`${p.nombre} no lleva ${cat.nombre}.`);
      else log.push(`${cat.nombre} no absorbe este precio (${tributo === "anios" ? "años" : tributo}${coste === 0 && aniosPagados === 0 ? ", que además es nulo" : ""}): no se gasta.`);
    }

    // Hechicero: los hechizos de círculo bajo le cuestan menos cuanto más poder tiene (sin catalizador que se use de verdad):
    // dos círculos por debajo de su máximo, nada; uno por debajo, la mitad.
    if (p.clase === "Hechicero" && !absorbe && !forzado && !(reglasHechizos(p) && SIEMPRE_CUESTAN.includes(h.nombre))) {
      const bajo = max - circulo;
      if (bajo >= 2) { coste = 0; aniosPagados = 0; log.push(`Dominio: ${h.nombre} le sale ya de memoria (dos círculos por debajo de su máximo): no le cuesta nada.`); }
      else if (bajo === 1) { coste = Math.ceil(coste / 2); aniosPagados = Math.round((aniosPagados / 2) * 10) / 10; log.push(`Dominio: ${h.nombre} está un círculo por debajo de su máximo: cuesta la mitad (redondeando hacia arriba).`); }
    }

    if (absorbe && cat) {
      if (cat.tributo === "cualquiera") { coste = 0; aniosPagados = 0; }
      else if (cat.tributo === "anios") aniosPagados = Math.max(0, aniosPagados - cat.absorbe);
      else coste = Math.max(0, coste - (cat.escala ? 1 + Math.floor(p.nivel / 4) : cat.absorbe));
      if (cat.consumible) gastarEn(p, idxCat);
      log.push(`${cat.nombre} absorbe parte del precio${cat.consumible ? " y se consume" : ""}.`);
    }

    if (coste > 0) {
      if (tributo === "sangre") {
        const pv = tirar(`${coste}d4`).total;
        const t = restarPV(p, pv).texto;
        log.push(`Precio en sangre: pierde ${pv} PV (PV ${p.pv}).${t ? ` ${t}` : ""}`);
      } else if (tributo !== "anios") {
        m[tributo] += coste;
        log.push(`Precio: +${coste} de ${tributo} (total ${m[tributo]}).`);
        consecuencias(p, tributo, log);
      }
    }
    if (aniosPagados > 0) {
      m.anios_perdidos = Math.round((m.anios_perdidos + aniosPagados) * 10) / 10;
      log.push(`La magia le arranca ${aniosPagados} año(s) de vida (total ${m.anios_perdidos}).`);
      envejecer(p, log);
    }
    if (pifia) reves(p, h.escuela, log);
  }
  return log.join("\n");
}

function consecuencias(p: Personaje, t: "calor" | "aliento" | "cordura", log: string[]) {
  const m = p.magia!;
  const v = m[t];
  const pon = (c: string) => {
    if (!p.condiciones.includes(c)) p.condiciones.push(c);
  };
  if (t === "calor") {
    if (v >= 10) {
      const s = salvacion(p, "con", 15);
      if (!s.exito) {
        marcarMuerto(p);
        log.push(`☠ COMBUSTIÓN: ${s.texto}. ${p.nombre} arde desde dentro y muere.`);
      } else {
        log.push(`${s.texto}: sobrevive a la combustión por un pelo. ` + `Herida anotada: ${anotarNota(p, "torso: se coció por dentro (combustión)").id}.`);
        m.calor = 6;
      }
    } else if (v >= 7) {
      pon("agotamiento por calor");
      log.push("Fiebre de mago: la piel humea. Agotamiento y quemaduras internas. " + `Herida anotada: ${anotarNota(p, "torso: quemadura por dentro (fiebre de mago)").id}.`);
    } else if (v >= 4) {
      pon("sobrecalentado (desventaja en salvaciones de CON)");
      log.push("Le arde la sangre: sobrecalentado.");
    }
  } else if (t === "aliento") {
    if (v >= 9) {
      p.pv = 0;
      log.push("☠ Se ahoga en tierra firme: 0 PV y salvaciones contra muerte.");
    } else if (v >= 7) {
      pon("inconsciente (sin aire)");
      log.push("Se le va el aire del todo: cae inconsciente 1d4 asaltos.");
    } else if (v >= 5) {
      pon("sin voz (no puede lanzar hechizos 1 minuto)");
      log.push("No le queda aire ni para hablar: sin hechizos durante 1 minuto.");
    } else if (v >= 3) {
      pon("jadeando (desventaja en ataques, no puede correr)");
      log.push("Jadea como un ahogado.");
    }
  } else {
    if (v >= 12) {
      p.secuelas.push("locura de mago: oye a los dioses muertos todo el tiempo; desventaja permanente en SAB");
      m.cordura = 6;
      log.push("☠ La mente se le parte: locura permanente (secuela).");
    } else if (v >= 9) {
      pon(`delirante (ataca al más cercano, ${tirar("1d6").total} asaltos)`);
      log.push("Las voces toman el control: delira.");
    } else if (v >= 6) {
      if (!p.secuelas.some((x) => x.startsWith("pesadillas de mago"))) p.secuelas.push("pesadillas de mago: tras usar magia, SAB CD 12 o no descansa esa noche");
      log.push("Empieza a ver cosas que no están: pesadillas.");
    } else if (v >= 3) {
      pon("oye voces (desventaja en pruebas de SAB)");
      log.push("Oye voces al borde del oído.");
    }
  }
}

export function envejecer(p: Personaje, log: string[]) {
  const m = p.magia!;
  const tramos = Math.floor(m.anios_perdidos / 10);
  for (let i = m.tramos_vejez ?? 0; i < tramos; i++) {
    p.atributos.fue = Math.max(1, p.atributos.fue - 1);
    p.atributos.des = Math.max(1, p.atributos.des - 1);
    log.push("El cuerpo acusa los años: −1 FUE y −1 DES.");
  }
  m.tramos_vejez = tramos;
  p.secuelas = p.secuelas.filter((x) => !x.startsWith("envejecido por la magia"));
  const aspecto = m.anios_perdidos < 5 ? "alguna cana nueva" : m.anios_perdidos < 15 ? "canas y arrugas prematuras" : m.anios_perdidos < 30 ? "pelo blanco y manos de viejo" : "un anciano consumido";
  p.secuelas.push(`envejecido por la magia: ${m.anios_perdidos} años de más (${aspecto})`);
  if (m.anios_perdidos >= 50) {
    const s = salvacion(p, "con", 15);
    if (!s.exito) {
      marcarMuerto(p);
      log.push(`☠ ${s.texto}: el corazón, demasiado viejo, se para. ${p.nombre} muere de vejez.`);
    } else log.push(`${s.texto}: aguanta, pero ya es un anciano.`);
  }
}

function reves(p: Personaje, escuela: Escuela, log: string[]) {
  const efectos: Record<Escuela, string> = {
    elemental: "La llama le estalla en las manos",
    curacion: "La herida se abre en su propia carne",
    necromancia: "La muerte le roza",
    mente: "Su propia mente se vuelve contra él",
    proteccion: "La custodia se cierra a su alrededor y le aplasta",
    sombra: "Su sombra se suelta y le ataca",
    adivinacion: "Ve demasiado",
  };
  const t = tirar("2d6");
  const temp = restarPV(p, t.total).texto;
  log.push(`Revés de la magia: ${efectos[escuela]} (${t.total} de daño, PV ${p.pv}).${temp ? ` ${temp}` : ""}`);
}

/** Recuperación de calor y aliento con el paso de los asaltos y los días. */
export function enfriar(p: Personaje, asaltos: number) {
  const m = p.magia;
  if (!m) return;
  m.aliento = Math.max(0, m.aliento - Math.floor(asaltos / 3));
  m.calor = Math.max(0, m.calor - Math.floor(asaltos / 5));
  if (m.aliento < 3) p.condiciones = p.condiciones.filter((c) => !/^(jadeando|sin voz|inconsciente \(sin aire\))/.test(c));
  if (m.calor < 4) p.condiciones = p.condiciones.filter((c) => !c.startsWith("sobrecalentado"));
}

export function descansar(p: Personaje, dias: number, calidad: string) {
  const m = p.magia;
  if (!m) return;
  m.calor = 0;
  m.aliento = 0;
  const alivio = calidad === "esfuerzo" ? 0 : calidad === "enfermeria" ? 2 : 1;
  m.cordura = Math.max(0, m.cordura - alivio * dias);
  p.condiciones = p.condiciones.filter((c) => !/^(jadeando|sin voz|inconsciente \(sin aire\)|sobrecalentado|agotamiento por calor|oye voces)/.test(c));
  p.anestesia = undefined; // la anestesia mágica no sobrevive a un descanso
  if (dias >= 1) { delete p.pielHueso; p.condiciones = p.condiciones.filter((c) => !/^guadaña fría/.test(c)); } // lo que dura una hora o un día
}

export const REGLAS_HECHICERO = `## Hechicero (el sujeto más poderoso posible)
- Escuelas de hechicería: solo los nobles o los ricos entran en ellas; quien nace con el don arcano es la excepción y lo incluyen por fuerza mayor. Cada escuela enseña UN tipo de magia —fuego, rayo, hielo, viento, agua, tierra, oscuridad, luz, curación, protección, mente o adivinación— y tienen licencia de la Inquisición (la sombra y la necromancia son magia negra, sin licencia: quien las practica es un hereje). El Hechicero (guardar_personaje con tipos_magia y linaje) empieza con un tipo; domina dos desde el 7 y tres desde el 11, y cada uno nuevo lo estudia él solo, sin maestro, con aprender_tipo (8 h de reloj; exige cita). De maestro (7) en adelante inventa hasta 2 hechizos de su primer tipo (inventar_hechizo; consultar_reglas magia). Su maestría sube con el nivel: adepto (círculo 2), maestro (5, círculo 3) y archimago (9, círculo 4).
- Comprensión: cualquier Hechicero comprende cómo funciona cada tipo de magia y cada hechizo (comprender_magia), cuánto cuesta y cómo se canaliza, aunque no lo domine: comprender no es poder lanzar; para lanzar hay que estudiarlo.
- El don arcano MÁGICO (d20 antes de crear: 20 = mágico, 19 = físico; es la excepción de linaje) hace del Hechicero el sujeto más poderoso posible, domina TODOS los tipos de magia con las mismas reglas y los mismos precios que los demás, comprende cómo se canaliza cada hechizo solo con verlo (comprender_magia con visto=true: lo aprende al instante hasta el círculo que domina), su maestría llega a ascendido (círculo 5, +8) en el nivel 15 y su INT, a 24. A nivel 15 nadie lo iguala en poder puro. Los poderosos lo saben: la Inquisición, la Corte Pálida y los regentes lo temen, lo cazan o intentan atraerlo, aunque sea de nivel 1. El Hechicero de escuela es poderoso pero tiene techo (archimago, tres tipos).
- Dominio de lo menor: sin catalizador, un hechizo dos círculos por debajo de su círculo máximo no le cuesta nada y uno de un círculo por debajo cuesta la mitad. El programa lo aplica solo. Con catalizador no hay descuento (el catalizador ya absorbe el precio).
- Su bastón es catalizador permanente (catalizador: «Bastón»): absorbe calor, aliento o cordura (1 + 1 cada 4 niveles), no sangre ni años de vida.
- Recuperación arcana (usar_recurso): en cualquier momento (sin descansar) recupera calor o aliento gastado igual a la mitad de su nivel; una vez al día (dos desde el nivel 11).`;

export const REGLAS_MAGIA = `## Magia (usa lanzar_hechizo; el programa tira y cobra el precio)
La magia es rara y temida. La Inquisición persigue a los magos sin licencia y la gente corriente no la ha visto nunca. Nunca es gratis: cada hechizo se cobra un tributo en quien lo lanza, mayor cuanto más alto es su círculo (0 = truco gratuito, 5 = prohibido).
- Tributos por escuela: elemental → CALOR (fiebre, quemaduras internas; a 10, combustión); aire y protección → ALIENTO (jadeo, sin voz, asfixia); curación → SANGRE (PV); mente, sombra y adivinación → CORDURA (voces, pesadillas, delirio, locura); necromancia → AÑOS DE VIDA. Todo hechizo de círculo 4 o 5 cuesta además años de vida. Envejecer resta FUE y DES cada 10 años; con 50 años perdidos el corazón puede pararse.
- El calor y el aliento bajan con unos asaltos de calma y desaparecen al descansar un día; la cordura vuelve despacio con descanso; los años no vuelven nunca.
- Lanzar: d20 + atributo mágico + maestría (+ competencia si es Hechicero) + afinidad de la raza, contra CD 10 + 2 × círculo. Fallo: se paga la mitad. Pifia (1 natural o fallo por 5): precio doble y revés.
- Maestría: profano (no lanza), iniciado (hasta círculo 1), adepto (2), maestro (3), archimago (4), ascendido (5, solo el Hechicero con don arcano a nivel 15+). Forzar un círculo por encima: CD +5 y precio doble. El círculo 5 solo lo intenta un archimago forzando, o lo lanza con soltura un ascendido.
- Catalizadores (en el inventario; pásalo en catalizador): Piedra de brasa (calor), Ámbar de tormenta (aliento), Corazón de cuervo (sangre), Incienso de amapola gris (cordura), Reloj de arena de hueso (años; rarísimo), Diente de dios (todo; reliquia), Báculo de roble petrificado (permanente, −1 de calor) y el bastón del Hechicero (permanente; absorbe calor, aliento o cordura: 1 + un punto cada 4 niveles). Los demás son caros o raros: que cueste conseguirlos.
- Afinidad de las razas: ${Object.entries(AFINIDAD).map(([r, a]) => `${r}: ${a.nota}`).join("; ")}.
- Quién sabe magia: casi nadie. El Hechicero es el único mago de verdad (adepto, un tipo de magia al empezar y hasta tres con el nivel —el del don arcano, todos—, suma su competencia; ver las reglas del Hechicero). Un guerrero solo la usa si nació con el don arcano MÁGICO (el DM tira un d20 por cada personaje nuevo ANTES de crearlo: 19 = don físico, 20 = don mágico) o si es de élite y la aprendió en la historia con un maestro, un grimorio o un pacto, tras mucho esfuerzo (modificar_personaje con maestria "iniciado": recibe la magia de su estilo). Estilo de cada clase: ${Object.entries(MAGIA_CLASE).filter(([c]) => c !== "Hechicero").map(([c, x]) => `${c}: ${x.hechizos.join(", ")}`).join("; ")}. Entre los PNJ, igual: los soldados, aldeanos y mercaderes no saben magia; solo algunos veteranos de élite (inquisidores de alto rango, cazadores de brujas curtidos, caballeros de órdenes antiguas) y unos pocos dotados.
- Subir de maestría o aprender hechizos exige maestros, grimorios o pactos, y tiempo (modificar_personaje con maestria, agregar_escuelas o agregar_hechizos).
- Hechicero, tipos nuevos: el segundo (nivel 7) y el tercer tipo (nivel 11) aparecen en su grimorio como «Capítulos por estudiar» (ficha); los estudia él solo con aprender_tipo {quien, tipo, cita}, sin maestro: 8 h de reloj (pide la cita del jugador, como todo salto de 6 h o más). La escuela con licencia de la Inquisición «enseña» los licenciados; la magia negra (sombra, necromancia) no tiene licencia: sabor y aviso para ti, no un requisito. Un tipo que ya domina no se estudia otra vez, y sin hueco de tipo no se estudia.
- Pergaminos y grimorios de hechizo (solo partidas nuevas; botín «Pergamino de <hechizo>» —círculos 0-2, se gasta— y «Grimorio de <hechizo>» —círculos 3-4, no se gasta—, de saqueos, hallazgos y jefes): comprender_magia {quien, pergamino, sustituir?}. Solo el Hechicero y el Druida. ESTUDIO: 1 h de reloj por círculo (mínimo 1) y prueba de Arcanos (Hechicero) o Naturaleza (Druida) contra CD 10 + 2 × círculo; si falla, el papel sigue (fallo por 5 o más: el pergamino se estropea). Con el don arcano MÁGICO, solo con leerlo (sin tiempo ni prueba). Círculo hasta el que domina. El Druida: solo su lista elemental y su cupo (2/3/4; lleno, «sustituir»). El Hechicero sin don: lo de sus tipos ya está en su grimorio; el papel le da un hechizo SUELTO de otro tipo (máximo 2, 3 desde el nivel 11) que lanza sin dominar el tipo. Artificiero y Cantor de Pira no aprenden de papeles.
- Hechicero, hechizos inventados (inventar_hechizo {quien, nombre, circulo, efecto, salvacion?, dano?, tipo_dano?, estado?, duracion?, cita}): solo si un jugador lo pide (cita literal). Maestro (nivel 7) inventa UNO y archimago (nivel 11) otro más: 2 en total, siempre de su PRIMER tipo, de cualquier círculo hasta el de su rango (maestro 3, archimago 4), con nombre único que no choque con el catálogo y efecto de 15-240 caracteres sin dados. Daño máximo por círculo (tipo_dano canónico: fuego, frío, eléctrico, necrótico…): 0 → 1d6; 1 → 2d10; 2 → 4d8; 3 → 8d6; 4 → 10d8 (se mide por la media: 5d10 vale como 8d6). Estados (siempre con salvación): cegado, ensordecido, ralentizado, derribado, asustado, envenenado, debilitado y quemado desde el círculo 1; retenido, hechizado y agarrado desde el 2; aturdido y paralizado desde el 3. Duración máxima: 3 asaltos en el círculo mínimo del estado, 5 con uno más y 10 (1 minuto) con dos o más. Matar, petrificar o dormir son del círculo 5: no se inventan. Queda en su grimorio para siempre y se lanza con lanzar_hechizo como cualquier hechizo de ese círculo (mismo coste en calor, aliento o lo que cobre su tipo).
- Hechizos de referencia por tipo de magia: ${TIPOS_MAGIA.map((t) => `${t.nombre}: ${HECHIZOS.filter((h) => tipoDe(h) === t.id).sort((a, b) => a.circulo - b.circulo).map((h) => `${h.nombre} (${h.circulo})`).join(", ")}`).join(" | ")}. Puedes improvisar otros con hechizo_nuevo, respetando escuela, círculo y precio.
- Los PNJ magos pagan el mismo precio: que se note en la ficción (manos quemadas, labios azules, canas prematuras).`;
