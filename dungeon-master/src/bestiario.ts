// Bestiario: criaturas de referencia y jefes. Es una BASE: el DM puede crear
// criaturas y habilidades nuevas con la misma estructura en cualquier momento.
import { enFormaDemoniaca, reglasDemonios } from "./demonios_base.js";
import { restarPV } from "./segador_base.js";
import { pvConDureza } from "./dureza_base.js";
import { tesoroPorId } from "./tesoro.js";
import { TRATOS } from "./tratos_datos.js";
import { IDIOMAS_NOMBRES } from "./idiomas_base.js";
import { danoEnSuelo, muerteInstantanea } from "./muerte.js";
import { agregarCondicion, efectos, textoEfectos, type CondicionInmune } from "./condiciones.js";
import { ligaEstado } from "./fuerza_base.js";
import { describir, tirar } from "./dados.js";
import type { Partida, Personaje } from "./estado.js";
import { iniciarHemorragia } from "./heridas.js";
import { clase, raza } from "./mundo.js";
import { ATRIBUTOS, marcarMuerto, salvacion, valor, type Atributo } from "./reglas.js";

import { aplicarDanoAPersonaje } from "./rasgos.js";
import { aplicarDano, esFisico, notaDano, type FuenteDano, type PerfilDano, type ReglaDano, type ReglaFicha, type TipoDano } from "./danos.js";
export interface Habilidad {
  nombre: string;
  descripcion: string;
  /** Salvación que deben hacer los objetivos (si no hay, el efecto se aplica sin tirada). */
  salvacion?: Atributo;
  cd?: number;
  dano?: string;
  /** Efecto mágico: quien tenga Debilidad a la magia (Draconiano de Hollín) salva con desventaja. */
  magica?: boolean;
  tipo_dano?: TipoDano;
  mitad_si_exito?: boolean;
  /** Muerte instantánea si se falla la salvación por este margen o más (0 = cualquier fallo). */
  muerte_si_falla_por?: number;
  /** Condición que sufre quien falla (sin morir). */
  condicion?: string;
  /** Miedo de su sola presencia (Presencia terrible, Rugido de la luna…; ver `aterrador`): el DM la usa al verla por primera vez. No cuenta para la CD de los estados por daño de la criatura (cdDeEstado). */
  presencia?: boolean;
  /** Estado por tipo de daño (estados.ts): false = esta habilidad no deja estado aunque su daño sea elemental; un texto = deja ESE estado (condición del catálogo). Por defecto, el del tipo de daño (y ninguno si ya trae `condicion`). */
  estado?: false | string;
  /** Quien falla la salvación sangra: hemorragia (1 PV por asalto hasta detenerla). */
  sangrante?: boolean;
  ceniza?: number;
  /** Recarga: la habilidad vuelve con este número o más en 1d6 (p. ej. 5 = recarga 5-6). */
  recarga?: number;
  /**
   * Robo de esencia: dados de puntos que roba del atributo más alto de quien falla.
   * La criatura gana además los rasgos de raza y clase de la víctima. Si un atributo
   * llega a 0, la víctima muere. Todo vuelve a sus dueños cuando la criatura muere.
   */
  robo?: string;
}

/** El trasfondo de un jefe: lo establecido (canon) y lo propuesto aún por confirmar. */
export interface Trasfondo {
  /** Su historia, tal y como está establecida. */
  origen: string;
  /** Con quién está enemistado y por qué (establecido). */
  enemigos?: string;
  /** Propuestas para completarlo, sin confirmar: el DM puede usarlas con criterio hasta que se decida. */
  propuesto?: string[];
  /** Preguntas aún abiertas sobre él. */
  abierto?: string[];
  /** Cómo revelar su historia poco a poco (pistas, rumores, objetos). */
  pistas?: string[];
  /** Una misión lista para jugar que resuelve una de sus preguntas abiertas y lo empalma con la historia. */
  mision?: {
    nombre: string;
    /** Estado: «propuesta» hasta que se confirme. */
    estado: string;
    inicio: string;
    nudo: string;
    desenlaces: string[];
    pnjs: string[];
    ganchos: string[];
  };
}

/** Situaciones de las que un jefe parlante tiene semillas de frases (`Trato.dichos`). */
export const SITUACIONES = ["apertura", "oferta", "amenaza", "sorpresa", "rendicion", "muerte"] as const;
export type Situacion = (typeof SITUACIONES)[number];
/** Una semilla de frase: texto sin más, o con la fase y/o el peldaño en que vale (sin ellos, vale siempre). Son material, no guion: el DM las parafrasea. */
export type Semilla = string | { t: string; fase?: string; peldano?: string };

/**
 * Cómo habla y negocia un jefe (solo el DM lo ve: el bestiario del grupo, codice.ts, NUNCA lo lee). Lo escrito aquí sale del lore público (saber.ts);
 * lo secreto vive solo en `secreto`. `voz`, `quiere` y las semillas no pueden delatar el tema del jefe (lo comprueba t-trato). Ver docs/JEFES.md.
 */
export interface Trato {
  /** Cómo se presenta en la lista de PNJ (PÚBLICO, corto): se copia a `pnj.rol` al registrarlo. */
  rol: string;
  /** Quién habla y en qué idiomas (ids de idiomas.ts), o por quién habla si es mudo. */
  habla: { idiomas: string[]; nota?: string } | { mudo: true; portavoz: string };
  /** Cómo suena (≤ 350 caracteres): léxico, ritmo, muletillas, lo que nunca diría. Se copia a `pnj.voz` al registrarlo. */
  voz: string;
  /** Lo que quiere (≤ 150, PÚBLICO): se copia a `pnj.quiere`. */
  quiere: string;
  ofrece: string;
  noPerdona: string;
  /** Solo para el DM; nunca va a rasgos ni a la voz. */
  secreto?: string;
  /** Actitudes de frío a hostil/quebrado (≥ 3). Se suben y bajan por actos, no por insistencia. */
  peldanos: { nombre: string; actitud: string; cuando: string }[];
  /** La voz y el juego cambian con los PV (`hasta` = % de PV; el primero es 100). `peldano` = el que no baja de ahí; `aviso` = lo que cambia al entrar (lo anuncia el programa una vez). */
  fases: { nombre: string; hasta: number; peldano?: string; voz: string; aviso?: string }[];
  /** Cómo trata a quien lleva algo (Ceniza, reliquia, clase, raza). */
  conPJ: { quien: string; trato: string }[];
  /** Qué dice cuando ocurre algo notable. */
  reacciones: { cuando: string; dice: string[] }[];
  /** 4-6 semillas por situación. */
  dichos: Partial<Record<Situacion, Semilla[]>>;
}

/** Un regente manda sobre un dominio: no está solo, envía a sus subordinados a cumplir su voluntad y, en persona, va con su séquito. */
export interface Regente {
  /** Lo que gobierna: «la Inquisición de la Llama Gris», «la Corte Pálida»… */
  titulo: string;
  /** Cómo manda: su corte, su forma de dar órdenes. */
  corte: string;
  servidores: { nombre: string; /** Plantilla del bestiario, si la hay (si no, se improvisa con pnj/iniciativa). */ plantilla?: string; cuantos: string; nota: string }[];
  /** Cómo inciden políticamente fuera de su dominio para imponerse. */
  politica?: { objetivo: string; medios: string[]; agentes: string[] };
}

/** Tragar de verdad (ver tragado.ts): lo que sufre y cómo sale quien está dentro. Solo la Bakunawa lo tiene. */
export interface Traga {
  /** Cuántas criaturas puede tener dentro a la vez. */
  max: number;
  /** Daño que sufre quien está dentro al empezar su turno, y su tipo. */
  dano: string;
  tipo_dano: TipoDano;
  /** Daño que debe causarle quien está dentro, en un solo turno suyo, para que ella deba escupirlo. */
  umbral_dentro: number;
  /** Daño total (de fuera y de dentro) en un asalto que la obliga a la misma salvación. */
  umbral_asalto: number;
  /** Salvación de CON de la criatura (CD) para aguantar y no vomitar. */
  cd_vomito: number;
  /** Prueba de Atletismo o Acrobacias (CD) para abrirse paso desde dentro. */
  cd_escape: number;
}

export interface Criatura {
  nombre: string;
  /** Otros nombres con los que se la busca (hombre lobo, etc.). */
  alias?: string[];
  /** Su historia: origen, enemistades, pistas para revelarla. Solo la conoce el DM. */
  trasfondo?: Trasfondo;
  /** Solo existe en partidas con `reglas_califa` (el cuarto regente): sin ese interruptor el bestiario del grupo (códice) no lo cuenta ni lo lista. */
  soloConCalifa?: boolean;
  /** Solo se cuenta y se lista en partidas con `reglas_criaturas` 2. */
  soloConMimico?: boolean;
  /** Si gobierna un dominio: sus subordinados, y que puede enviarlos o llevarlos consigo. */
  regente?: Regente;
  /** Cómo habla y negocia (jefes parlantes; ver `Trato`). Solo lo lee el DM: nunca el bestiario del grupo. */
  trato?: Trato;
  categoria: "bestia" | "monstruo" | "jefe";
  /** Jefa de la Mano Vacía (mano.ts): no entra en el bestiario del grupo. */
  mano_vacia?: boolean;
  /** Toma sangre al herir y niega los poderes de su dueño (negador.ts). */
  negador?: boolean;
  /** Demonio (demonios.ts): `larva:<id>`, `huesped:<nombre>`, `mascara` o `coro:<id>`. */
  demonio?: string;
  /** 1 (peligro común) a 5 (mata a un grupo entero si se descuida). */
  peligro: 1 | 2 | 3 | 4 | 5;
  /** Valor de desafío (VD) orientativo, derivado del peligro. Es informativo: las reglas siguen usando el peligro. */
  vd?: string;
  /** Estilos de artes marciales que domina (ids de estilos.ts); «todos» = los domina todos (Kuru). */
  artes?: string[];
  region: string;
  descripcion: string;
  ca: number;
  pv: string;
  velocidad: string;
  atributos: string;
  ataques: string[];
  /** Drenaje de Fuerza (docs/FUERZA.md, solo `reglas_fuerza` 2): al herir a un PJ con ese ataque, CON contra `cd` o «fuerza drenada» (`dados` puntos). */
  drenaje?: { ataque: string; dados: string; cd: number };
  rasgos: string[];
  habilidades: Habilidad[];
  botin?: string;
  /** Botín estructurado: ids del catálogo de tesoro (src/tesoro.ts) con su probabilidad (%) de caer al saquear a la criatura. Coherente con el texto de `botin`. */
  botinItems?: { id: string; probabilidad: number }[];
  /** Ve el futuro: número de presagios (d20 tirados de antemano) con que empieza el combate. */
  presagios?: number;
  /** Carácter en combate (ver TEMPLES en combate.ts): no-muerto torpe, no-muerto, vampiro, espectro, bestia… */
  temple?: string;
  /** Carácter en combate (arrogante, calculador…): ver PERSONALIDADES en combate.ts. */
  personalidad?: string[];
  /** Resistencias (mitad), inmunidades (0) y vulnerabilidades (doble) por tipo de daño; las aplica `aplicarDano` (danos.ts) en `atacar` y `danar_criatura`. «No mágico» = `soloNoMagico`. Lo que no es un tipo (condiciones, sal, hierro cálido) se queda en `rasgos`. */
  resistencias?: ReglaFicha[];
  inmunidades?: ReglaFicha[];
  vulnerabilidades?: ReglaFicha[];
  /** Condiciones a las que es inmune (asustado, hechizado, agotado, envenenado, dormido…): `condicion` y las habilidades las rechazan con aviso. Migradas de la prosa de `rasgos` (BALANCE §17). */
  inmunidadesCondicion?: CondicionInmune[];
  /** Defensas que solo valen mientras tenga una condición (p. ej. la Bakunawa «varada» es vulnerable al fuego). `cuando` es una condición del catálogo. */
  condicionadas?: { cuando: string; resistencias?: ReglaFicha[]; inmunidades?: ReglaFicha[]; vulnerabilidades?: ReglaFicha[] }[];
  /** true: sus golpes elementales no dejan estados (estados.ts); lo que ya trae `condicion` sigue funcionando. */
  sinEstados?: boolean;
  /** Adaptación (Kuru): hasta tantos tipos de daño nuevos por combate, de los que gana resistencia a partir de su siguiente turno. */
  adaptacion?: number;
  /** Armadura o piel (ver PIEZAS en armadura.ts): escamas_naturales, pellejo, hueso, placas_completas… */
  blindaje?: string[];
  /** Puede tragar a un personaje (ver Traga y tragado.ts). */
  traga?: Traga;
  /** Rival aterrador (BALANCE §28.3): en `atacar` pesa en los nervios del PJ (combate.ts). `1` (o `true`, la Falsa hidra) = cuenta como «rival terrible» (una presión), igual que un jefe o un peligro 4+: solo cambia algo en las de peligro 3 o menos (Gorgon, Basilisco, Mantícora, Falsa hidra); en una de peligro 4+ o jefe es solo la marca. `2` = además «horror» (una presión más): el miedo es su arma (Banshee, Wendigo, Dragón joven, Kharoth, Bakunawa). Quien no se achanta (arrogante, temerario, fanático, valiente) no sufre ninguna. No toca la XP ni el Flagelante (que miran el peligro). */
  aterrador?: boolean | 1 | 2;
  /** Canta un canto que borra la memoria (la Falsa hidra; ver canto.ts): sus habilidades «Canto de olvido», «Silencio del festín» y «Devorar» activan las reglas del canto. */
  canto?: boolean;
  /** PV que recupera al abrirse cada asalto si no la ha tocado el fuego (regeneracion.ts). */
  regenera?: number;
  /** Cabezas cortables (la Falsa hidra; ver cabezas.ts): empieza con `max`; un crítico, o `umbral` o más de daño de un solo golpe apuntado a una cabeza, le quita una para siempre (un ataque menos por asalto, sin regenerar). */
  cabezas?: { max: number; umbral: number };
  /** Solo vive en el mar: el encuentro solo sale donde hay mar y el DM no la saca a tierra. */
  solo_mar?: boolean;
  /** Guardián «tocado por el hueso» (huesos.ts): id del custodio o «suelta». Ya escala por nivel: exento de la dureza. */
  tocada?: string;
  /** La Tarasca y su corazón (tarasca.ts): no están en BESTIARIO. */
  tarasca?: "bestia" | "corazon";
  /** Muerto que se alza solo, sin rito de sal y fuego (Hambrientos, ghuls, esqueletos alzados…): no existe en Zhal, donde el suelo es sal y los muertos no se alzan. Los espectros y liches no dependen del suelo y no lo llevan. */
  alzado?: boolean;
}

export interface Robo {
  personaje: string;
  atributo: Atributo;
  cantidad: number;
  raza: string;
  clase: string;
}

export interface EstadoJefe {
  nombre: string;
  /** Almas selladas por un Segador: poderes o rasgos que no puede usar. */
  sellos?: import("./segador_base.js").Sello[];
  /** El Cirujano: de quién guarda sangre (una muestra por personaje). */
  sangre?: string[];
  /** Demonios: ya oyó su nombre verdadero, y almas que le ha arrancado un Segador. */
  nombrado?: boolean;
  segadas?: number;
  /** El Cirujano: asalto en que lo empaparon. */
  mojado?: number;
  /** Ya pagó la Deuda de un Segador (partidas nuevas): una muerte paga una sola vez. */
  segado?: boolean;
  pv: number;
  pv_max: number;
  /** Habilidades con recarga gastadas. */
  gastadas: string[];
  definicion: Criatura;
  /** Resultados de d20 ya "vistos" que puede usar en lugar de cualquier tirada. */
  presagios: number[];
  robos: Robo[];
  /** Condiciones que sufre ahora (ver condiciones.ts). */
  condiciones?: string[];
  /** Marcas de Ceniza permanentes (las que deja la furia de un Berserker). */
  ceniza?: number;
  /** Asalto de combate en que entró en escena (0 = sin combate). Su descripción literaria solo se muestra al DM hasta ese asalto; sin el campo (partidas antiguas) se da por ya descrita. */
  descritaEn?: number;
  /** Cabezas que le quedan (solo las criaturas con `cabezas`; sin el campo, todas): cada una cortada es un ataque menos, para siempre. */
  cabezas?: number;
  /** Tragar: lo que ha recibido este asalto (para decidir si escupe). */
  trago?: { ronda: number; fuera: number; dentro: number; probado: boolean };
  /** Fases por PV (`trato.fases`) cuya entrada ya se anunció (lo lleva trato.ts). */
  fasesAvisadas?: string[];
  /** Tipos de daño a los que se ha adaptado (Kuru) y desde qué asalto vale la resistencia. */
  adaptaciones?: { tipo: TipoDano; desde: number }[];
  /** Asalto en que la tocó el fuego por última vez (solo las que se regeneran). */
  fuegoEn?: number;
}

// Atajos para las resistencias de las fichas. «Resistencia al daño no mágico» (sin tipo) se lee como el daño FÍSICO no mágico, como en 5e.
const tipos = (...t: TipoDano[]): ReglaFicha[] => t.map((tipo) => ({ tipo }));
const noMagico = (...t: TipoDano[]): ReglaFicha[] => t.map((tipo) => ({ tipo, soloNoMagico: true }));
const FISICO_NO_MAGICO = noMagico("cortante", "perforante", "contundente");
/** Lo mismo con una fuente de material concreta (el hierro frío, el agua): `aplicarDano` solo lo cuenta si el DM pasa ese `material`. */
const deMaterial = (material: string, ...t: TipoDano[]): ReglaFicha[] => t.map((tipo) => ({ tipo, soloMaterial: material }));

export const BESTIARIO: Criatura[] = [
  // ------------------------------------------------------------ comunes
  {
    nombre: "Hambriento",
    inmunidades: tipos("veneno"),
    temple: "no-muerto torpe",
    alzado: true,
    categoria: "monstruo",
    peligro: 1,
    region: "Cualquiera; en manadas en la Marca Hueca",
    descripcion: "Muerto alzado, lento y torpe, que no deja de masticar aunque le falte la mandíbula.",
    ca: 8,
    pv: "4d8+8",
    velocidad: "6 m",
    atributos: "FUE 13 DES 6 CON 16 INT 3 SAB 6 CAR 5",
    ataques: ["Mordisco: +3, 1d6+1 perforante; su mordisco huele a Podre (solo ambientación)", "Agarrón: +3, apresado (CD 11)"],
    rasgos: ["No-muerto: inmune al veneno", "Tenacidad de los muertos: al caer a 0 PV, salvación de CON CD 5 + daño o se queda con 1 PV (no con fuego ni críticos)", "Manada: ventaja si hay otro Hambriento adyacente al objetivo"],
    habilidades: [],
    botinItems: [{ id: "bolsa_cambio", probabilidad: 60 }, { id: "anillo_difunto", probabilidad: 35 }, { id: "carta_sin_enviar", probabilidad: 30 }],
    botin: "Lo que llevaba en vida: monedas, un anillo, una carta sin enviar",
  },
  {
    nombre: "Lobo de Ceniza",
    temple: "bestia",
    categoria: "bestia",
    peligro: 1,
    region: "Bosque de Velo Rojo, caminos de la Marca",
    botin: "Su piel gris (la compra un curtidor) y sus colmillos",
    botinItems: [{ id: "piel_lobo_ceniza", probabilidad: 70 }, { id: "colmillos_lobo_ceniza", probabilidad: 50 }],
    descripcion: "Lobo flaco de pelaje gris ceniza y ojos de brasa. Caza en jauría y siempre va a por el más débil.",
    ca: 13,
    pv: "2d8+2",
    velocidad: "12 m",
    atributos: "FUE 12 DES 15 CON 12 INT 3 SAB 12 CAR 6",
    ataques: ["Mordisco: +4, 2d4+2 perforante; FUE CD 11 o derribado"],
    rasgos: ["Táctica de jauría", "Olfato y oído agudos"],
    habilidades: [],
  },
  {
    nombre: "Ghul de las fosas",
    inmunidades: tipos("veneno"),
    temple: "no-muerto",
    alzado: true,
    categoria: "monstruo",
    peligro: 2,
    region: "Fosas comunes de Aldenmar, cementerios",
    botin: "Dientes largos (un boticario los muele), la mortaja sucia con que se cubría y, a veces, una joya de las tumbas",
    botinItems: [{ id: "dientes_ghul", probabilidad: 70 }, { id: "mortaja_ghul", probabilidad: 40 }, { id: "pendiente_ambar", probabilidad: 15 }],
    descripcion: "Devorador de cadáveres de uñas negras. Su toque paraliza; prefiere comerse a las presas vivas.",
    ca: 12,
    pv: "5d8",
    velocidad: "9 m",
    atributos: "FUE 13 DES 15 CON 10 INT 7 SAB 10 CAR 6",
    ataques: ["Mordisco: +2, 2d6+2 perforante (huele a Podre)", "Garras: +4, 2d4+2 cortante"],
    drenaje: { ataque: "Mordisco", dados: "1", cd: 10 },
    rasgos: ["Visión en la oscuridad", "No-muerto: inmune al veneno"],
    habilidades: [
      { nombre: "Toque paralizante", descripcion: "Al acertar con las garras.", salvacion: "con", cd: 10, condicion: "paralizado 1 minuto (repite al final de cada turno)" },
    ],
  },
  {
    nombre: "Ogro",
    blindaje: ["pellejo", "cuero"],
    personalidad: ["confiado"],
    categoria: "monstruo",
    peligro: 2,
    region: "Colinas, caminos sin ley, al servicio de señores de la guerra",
    botin: "Sus colmillos, un cinturón de ogro con trofeos y la calderilla que cobraba de peaje",
    botinItems: [{ id: "colmillo_ogro", probabilidad: 60 }, { id: "cinturon_ogro", probabilidad: 45 }, { id: "bolsa_cambio", probabilidad: 50 }],
    descripcion: "Tres metros de hambre y mala leche. Lleva un tronco por garrote y cráneos por collar.",
    ca: 11,
    pv: "7d10+21",
    velocidad: "12 m",
    atributos: "FUE 19 DES 8 CON 16 INT 5 SAB 7 CAR 7",
    ataques: ["Garrote: +6, 2d8+4 contundente", "Jabalina: +6, 2d6+4 perforante"],
    rasgos: ["Huesos rotos: sus críticos cortantes o perforantes dejan sangrando (hemorragia)"],
    habilidades: [
      { nombre: "Barrido", descripcion: "Gira el garrote contra todos los adyacentes.", salvacion: "des", cd: 14, dano: "2d8+4", tipo_dano: "contundente", mitad_si_exito: true, condicion: "derribado", recarga: 5 },
    ],
  },
  {
    nombre: "Troll de ciénaga",
    blindaje: ["pellejo"],
    personalidad: ["impulsivo"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 3,
    region: "Ciénagas de Hollín",
    botin: "Su hígado (lo compran los boticarios) y hiel de bestia",
    botinItems: [{ id: "higado_troll", probabilidad: 60 }, { id: "hiel_bestia", probabilidad: 40 }],
    descripcion: "Larguirucho, verdoso, cubierto de musgo y sanguijuelas. Si le cortas un brazo, el brazo sigue peleando.",
    ca: 15,
    pv: "8d10+40",
    velocidad: "9 m, nadar 9 m",
    atributos: "FUE 18 DES 13 CON 20 INT 7 SAB 9 CAR 7",
    ataques: ["Mordisco: +7, 1d6+4 perforante", "Garras (x2): +7, 2d6+4 cortante"],
    rasgos: ["Regeneración: recupera 10 PV al inicio de su turno salvo que haya recibido fuego o ácido; solo muere si empieza su turno a 0 PV sin regenerar"],
    habilidades: [
      { nombre: "Desgarro", descripcion: "Si acierta con ambas garras, desgarra la carne.", salvacion: "con", cd: 15, sangrante: true },
    ],
  },
  {
    nombre: "Mímico",
    alias: ["Mimic", "Mímica", "Cofre falso", "Cofre vivo"],
    soloConMimico: true,
    inmunidades: tipos("ácido"),
    inmunidadesCondicion: ["derribado"],
    blindaje: ["pellejo"],
    personalidad: ["calculador"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 2,
    region: "Donde alguien guarda algo: criptas, sótanos, templos saqueados y bodegas de cualquier tierra",
    botin: "Un frasco de su cola, que lo pega todo, y las monedas que llevaban encima los que lo abrieron antes",
    botinItems: [{ id: "cola_mimico", probabilidad: 70 }, { id: "bolsa_cambio", probabilidad: 50 }],
    descripcion: "Un cofre de herrajes gastados, demasiado bien colocado. La madera está tibia y, si se espera lo suficiente, respira. Cuando se abre no hay fondo: hay dientes, y una lengua larga con anillos de otros dedos.",
    ca: 12,
    pv: "9d8+18",
    velocidad: "4,5 m",
    atributos: "FUE 17 DES 12 CON 15 INT 5 SAB 13 CAR 8",
    ataques: ["Seudópodo: +5, 1d8+3 contundente; agarrado (FUE CD 13 para zafarse)", "Mordisco: +5, 2d8+3 perforante; con ventaja contra quien tenga agarrado"],
    rasgos: [
      "Falsa apariencia: quieto no se distingue de un cofre, una puerta o un altar. Pistas para quien se fija: la madera tibia, ni una mota de polvo encima, el suelo limpio alrededor",
      "Sin patas ni huesos: inmune al ácido y a la condición derribado",
      "Se pega: quien lo toca queda agarrado, y el arma cuerpo a cuerpo que lo golpea se queda pegada (FUE CD 13 para arrancarla)",
      "Teme el fuego: la cola se le reseca y suelta a quien tenga agarrado",
      "No es listo, pero recuerda: repite dos o tres palabras de sus víctimas («ábrelo tú», «es mío»). Con comida de sobra deja pasar; se dice que nacieron de los cofres de ofrendas de los templos, cuando nadie volvió a llenarlos",
    ],
    habilidades: [
      { nombre: "Tragarse la mano", descripcion: "Cierra la tapa sobre quien tiene agarrado: ácido y dientes.", salvacion: "fue", cd: 13, dano: "3d6", tipo_dano: "ácido", mitad_si_exito: true, condicion: "agarrado", recarga: 5 },
    ],
  },
  {
    nombre: "Wyverno",
    blindaje: ["pellejo"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 3,
    region: "Riscos de las Agujas de Vahl, cielos de la Marca",
    botin: "Su aguijón venenoso (valioso para boticarios y la Inquisición) y un colmillo",
    botinItems: [{ id: "aguijon_wyverno", probabilidad: 55 }, { id: "colmillo_wyverno", probabilidad: 60 }],
    descripcion: "Primo bestial del dragón: alas membranosas, mandíbulas enormes y una cola con un aguijón del tamaño de una espada.",
    ca: 13,
    pv: "13d10+39",
    velocidad: "6 m, volar 24 m",
    atributos: "FUE 19 DES 10 CON 16 INT 5 SAB 12 CAR 6",
    ataques: ["Mordisco: +7, 2d6+4 perforante", "Garras: +7, 2d8+4 cortante; puede llevarse volando a un objetivo de talla mediana apresado"],
    rasgos: ["Ataque en picado: si vuela al menos 9 m en línea recta, +2d6 al primer ataque"],
    habilidades: [
      { nombre: "Aguijón venenoso", descripcion: "Ataque de cola (+7, 2d6+4 perforante) y veneno.", salvacion: "con", cd: 15, dano: "7d6", tipo_dano: "veneno", mitad_si_exito: true, muerte_si_falla_por: 10, condicion: "envenenado" },
      { nombre: "Soltar desde lo alto", descripcion: "Suelta a la presa que lleva en las garras desde 18 m de altura.", salvacion: "des", cd: 14, dano: "6d6", tipo_dano: "contundente", mitad_si_exito: true },
    ],
  },
  {
    nombre: "Basilisco",
    blindaje: ["escamas_naturales"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 3,
    aterrador: 1,
    region: "Cuevas bajo Karak-Dûm, ruinas antiguas",
    botin: "Su ojo (un erudito lo compra), el oro de los viajeros que petrificó y alguna gema bruta",
    botinItems: [{ id: "ojo_basilisco", probabilidad: 60 }, { id: "bolsa_cambio", probabilidad: 45 }, { id: "gema_bruta", probabilidad: 25 }],
    descripcion: "Reptil de ocho patas lleno de estatuas a su alrededor: sus anteriores visitantes.",
    ca: 15,
    pv: "8d8+16",
    velocidad: "6 m",
    atributos: "FUE 16 DES 8 CON 15 INT 2 SAB 8 CAR 7",
    ataques: ["Mordisco: +5, 2d6+3 perforante + 2d6 veneno"],
    rasgos: ["Quien aparta la mirada tiene desventaja en sus ataques contra él, pero evita la Mirada"],
    habilidades: [
      { nombre: "Mirada petrificante", descripcion: "Quien empiece su turno mirándolo.", salvacion: "con", cd: 13, condicion: "petrificándose (si falla otra vez el próximo turno, queda de piedra)", muerte_si_falla_por: 10 },
    ],
  },
  {
    nombre: "Mantícora",
    blindaje: ["pellejo"],
    personalidad: ["impulsivo"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 3,
    aterrador: 1,
    region: "Páramos de la Marca Hueca",
    botin: "Púas de su cola (puntas de dardo de calidad) y las pertenencias de sus víctimas",
    botinItems: [{ id: "puas_manticora", probabilidad: 70 }, { id: "bolsa_cambio", probabilidad: 35 }],
    descripcion: "Cuerpo de león, alas de murciélago y un rostro casi humano que se burla de sus presas mientras las mata.",
    ca: 14,
    pv: "8d10+24",
    velocidad: "9 m, volar 15 m",
    atributos: "FUE 17 DES 16 CON 17 INT 7 SAB 12 CAR 8",
    ataques: ["Mordisco: +5, 1d8+3", "Garras: +5, 1d6+3"],
    rasgos: ["Habla y negocia; prefiere jugar con la comida"],
    habilidades: [
      { nombre: "Lluvia de púas", descripcion: "Dispara púas de la cola contra hasta 3 objetivos.", salvacion: "des", cd: 14, dano: "3d8", tipo_dano: "perforante", mitad_si_exito: true, sangrante: true, recarga: 5 },
    ],
  },
  {
    nombre: "Gorgon",
    alias: ["Gorgona", "Toro de hierro"],
    blindaje: ["escamas_naturales"],
    personalidad: ["temerario"],
    temple: "bestia",
    categoria: "bestia",
    peligro: 3,
    aterrador: 1,
    region: "Páramos de la Marca Hueca, canteras y laderas de las Agujas de Vahl, pozos de Karak-Dûm; fuentes y minas abandonadas",
    descripcion:
      "Un toro del tamaño de una carreta, cubierto de escamas de color herrumbre que tintinean al andar. Resuella un vaho gris que huele a piedra mojada y raspa la garganta, y escarba el suelo antes de cargar. Alrededor de su coto hay estatuas de ciervos, mulas y viajeros, todas con el gesto de quien acaba de darse la vuelta.",
    ca: 18,
    pv: "15d10+45",
    velocidad: "12 m",
    atributos: "FUE 20 DES 11 CON 20 INT 2 SAB 12 CAR 7",
    ataques: ["Cornada: +8, 2d12+5 perforante", "Pezuñas (solo contra un objetivo derribado, con ventaja): +8, 2d6+5 contundente"],
    rasgos: [
      "Origen (secreto del DM): criado de los dioses de la tierra, quedó enterrado a medias cuando murieron y se alimenta de mineral y de lo que su aliento deja petrificado; por eso sus cotos están sembrados de estatuas",
      "Escamas de mena: el filo y la punta resbalan (blindaje escamas) y la maza o el golpe contundente lo hieren mejor; no tiene resistencias mágicas",
      "Territorial: defiende su coto y no persigue más allá de él; una pieza de caza dejada lejos del grupo puede distraerlo",
      "Petrificación reversible: la piedra de su aliento vuelve a ser carne con su hiel (ver botín) si se aplica en las 24 h siguientes; sin hiel, la víctima sigue de piedra y la magia divina no la devuelve (deja Ceniza y no sirve)",
    ],
    habilidades: [
      {
        nombre: "Aliento petrificante",
        descripcion:
          "Cono de vaho gris de 9 m: la piedra empieza a subir por quien lo respira. Fase 1 (la resuelve el motor): quien falla queda retenido (petrificándose). Fase 2 (la resuelve el DM): al final del siguiente turno de cada retenido, salvación de CON CD 14 con prueba o tirar_dados; si falla, condicion aplicar «petrificado» (y quitar «retenido»); si tiene éxito, condicion quitar «retenido». Quien aparta la mirada y se tapa la boca tiene ventaja en la salvación.",
        salvacion: "con",
        cd: 14,
        condicion: "retenido (petrificándose: la piedra le sube por el cuerpo; al final de su siguiente turno repite la salvación de CON o se vuelve estatua)",
        recarga: 5,
      },
      {
        nombre: "Embestida",
        descripcion:
          "Carga al menos 6 m en línea recta contra un objetivo y lo arrolla. Si cae derribado, el Gorgon puede rematarlo con Pezuñas (atacar con ventaja) en esa misma acción.",
        salvacion: "fue",
        cd: 16,
        dano: "2d10+5",
        tipo_dano: "contundente",
        condicion: "derribado",
        recarga: 5,
      },
    ],
    botinItems: [{ id: "escamas_mena", probabilidad: 100 }, { id: "hiel_gorgon", probabilidad: 50 }],
    botin:
      "Escamas de mena (valen buen dinero a un herrero) y, si se abre la glándula bajo la lengua en la hora siguiente a su muerte, 1d3 viales de hiel de gorgon: vertida sobre una víctima petrificada por su aliento en las 24 h siguientes, la piedra vuelve a ser carne en una hora (el DM quita «petrificado» con condicion) y la víctima queda con agotamiento 1; la hiel se corta y se vuelve piedra a las 24 h de sacada",
  },
  {
    nombre: "Banshee del Velo",
    resistencias: [...FISICO_NO_MAGICO, ...tipos("psíquico")],
    inmunidades: tipos("necrótico", "veneno"),
    temple: "espectro",
    categoria: "monstruo",
    peligro: 4,
    aterrador: 2,
    region: "Bosque de Velo Rojo",
    botin: "Un mechón de su cabello, que suena con el viento, y una joya de cuando vivía",
    botinItems: [{ id: "mechon_banshee", probabilidad: 65 }, { id: "pendiente_ambar", probabilidad: 25 }],
    descripcion: "El espíritu de una elfa que murió con el bosque. Llora con la voz de quien más quieres.",
    ca: 16,
    pv: "26d8+26",
    velocidad: "0 m, volar 12 m (incorpórea)",
    atributos: "FUE 1 DES 14 CON 10 INT 12 SAB 11 CAR 17",
    ataques: ["Toque marchito (x2): +8, 3d6+3 necrótico"],
    drenaje: { ataque: "Toque marchito", dados: "1d4", cd: 13 },
    rasgos: ["Incorpórea: resistencia al daño no mágico; inmune al necrótico y al veneno (es un espíritu, no un cuerpo); resistencia al daño psíquico (es duelo y memoria, pero a un espíritu se le puede hablar: no es inmune)"],
    habilidades: [
      { nombre: "Lamento", descripcion: "Una vez al día; todos los que la oigan a 9 m.", salvacion: "con", cd: 13, dano: "3d6", tipo_dano: "psíquico", muerte_si_falla_por: 5 },
    ],
  },
  {
    nombre: "Gigante de hueso",
    inmunidadesCondicion: ["asustado"],
    inmunidades: tipos("veneno"),
    vulnerabilidades: tipos("contundente"),
    blindaje: ["hueso"],
    temple: "no-muerto torpe",
    alzado: true,
    categoria: "monstruo",
    peligro: 4,
    region: "Campos de batalla de la Marca Hueca",
    botin: "Huesos enormes que un tallador compra y la calderilla de los soldados de la batalla que lo alzó",
    botinItems: [{ id: "hueso_gigante", probabilidad: 90 }, { id: "bolsa_cambio", probabilidad: 30 }],
    descripcion: "Cientos de esqueletos fundidos en un coloso de seis metros. Los cráneos de su pecho aún gritan.",
    ca: 16,
    pv: "15d12+60",
    velocidad: "12 m",
    atributos: "FUE 23 DES 9 CON 19 INT 6 SAB 10 CAR 5",
    ataques: ["Puño de huesos (x2): +10, 3d8+6 contundente", "Roca: +10, 4d10+6"],
    rasgos: ["Vulnerable al daño contundente", "Inmune al veneno y a la condición asustado"],
    habilidades: [
      { nombre: "Pisotón", descripcion: "Aplasta a un objetivo derribado.", salvacion: "des", cd: 17, dano: "6d10", tipo_dano: "contundente", muerte_si_falla_por: 10 },
    ],
  },
  {
    nombre: "Dragón joven de ceniza",
    inmunidades: tipos("fuego"),
    blindaje: ["escamas_naturales"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 4,
    aterrador: 2,
    region: "Cumbres y ruinas; anidan en templos de dioses muertos",
    descripcion: "Un dragón que creció lamiendo el cadáver de un dios. Sus escamas son grises y su aliento, fuego mezclado con ceniza sagrada.",
    ca: 18,
    pv: "17d10+85",
    velocidad: "12 m, volar 24 m",
    atributos: "FUE 23 DES 10 CON 21 INT 14 SAB 11 CAR 19",
    ataques: ["Mordisco: +10, 2d10+6 perforante + 1d8 fuego", "Garras (x2): +10, 2d6+6 cortante"],
    rasgos: ["Inmune al fuego", "Presencia terrible: SAB CD 16 o asustado 1 minuto"],
    habilidades: [
      { nombre: "Aliento de ceniza", descripcion: "Cono de 9 m.", salvacion: "des", cd: 17, dano: "16d6", tipo_dano: "fuego", mitad_si_exito: true, ceniza: 1, recarga: 5 },
      { nombre: "Presencia terrible", presencia: true, descripcion: "Al verlo por primera vez en el encuentro: cada aventurero que lo ve hace una salvación de SAB; quien falla queda asustado 1 minuto (desventaja en pruebas y ataques mientras lo vea); quien la supera es inmune a su presencia el resto del encuentro. Quien no puede sentir miedo no tira. No es magia: es el miedo a algo tan grande y antiguo que se alimentó de un dios.", salvacion: "sab", cd: 16, condicion: "asustado 1 minuto" },
    ],
    botinItems: [{ id: "tesoro_dragon", probabilidad: 100 }, { id: "escama_dragon", probabilidad: 60 }, { id: "rubi_ojo", probabilidad: 25 }],
    botin: "Tesoro de dragón: monedas antiguas, gemas, reliquias, armas de los que intentaron matarlo y alguna de sus escamas (las paga un armero)",
  },
  {
    nombre: "Apóstol",
    inmunidadesCondicion: ["asustado"],
    inmunidades: tipos("veneno"),
    personalidad: ["arrogante"],
    categoria: "monstruo",
    peligro: 4,
    region: "Cualquiera: vive entre los humanos con su antigua forma",
    botin: "Un fragmento negro de ceniza y hueso (la Inquisición lo paga con discreción) y una astilla de hueso de dios",
    botinItems: [{ id: "fragmento_apostol", probabilidad: 70 }, { id: "hueso_de_dios", probabilidad: 25 }],
    descripcion:
      "Alguien que despertó un behelit y sacrificó lo que amaba. De día parece un noble, un monje o un mercader; de noche, su forma verdadera es una pesadilla de carne del tamaño de una casa. Plantilla: adáptala a quien era.",
    ca: 16,
    pv: "18d12+90",
    velocidad: "12 m",
    atributos: "FUE 24 DES 14 CON 22 INT 12 SAB 12 CAR 16",
    ataques: ["Forma demoníaca (x3): +11, 3d10+7 del tipo que encaje con su forma", "Mordisco: +11, 4d8+7 perforante"],
    rasgos: ["Regeneración 10 salvo fuego o armas de plata", "Forma humana: puede volver a ella a voluntad", "Inmune al veneno y a la condición asustado", "La marca del sacrificio de los marcados sangra en su presencia"],
    habilidades: [
      { nombre: "Devorar", descripcion: "Contra un objetivo apresado o derribado.", salvacion: "con", cd: 18, dano: "6d10", tipo_dano: "perforante", sangrante: true, muerte_si_falla_por: 10 },
      { nombre: "Horror verdadero", descripcion: "Muestra su forma verdadera por primera vez.", salvacion: "sab", cd: 16, condicion: "asustado 1 minuto" },
    ],
  },
  {
    nombre: "Lich",
    inmunidadesCondicion: ["asustado", "hechizado", "agotado", "dormido"],
    resistencias: FISICO_NO_MAGICO,
    inmunidades: tipos("veneno", "necrótico"),
    vulnerabilidades: [{ tipo: "fuego", soloMaterial: "llama gris" }, { tipo: "radiante", soloMaterial: "luz solar primigenia" }],
    temple: "no-muerto",
    personalidad: ["calculador"],
    blindaje: ["hueso"],
    categoria: "monstruo",
    peligro: 5,
    region: "La Marca Hueca (criptas y castillos en ruinas) y cualquier tumba de un mago antiguo",
    descripcion:
      "Un hechicero que se negó a morir. Tras la Caída vació su cuerpo con magia negra y selló su alma en un relicario hecho con un hueso de dios; lo que camina es una túnica, una corona y unos ojos que ya no parpadean. Paciente, educado y sin prisa: tiene siglos para esperar y la Podre a su servicio. Plantilla: adáptala al mago que fue.",
    ca: 18,
    pv: "22d8+66",
    velocidad: "9 m",
    atributos: "FUE 11 DES 16 CON 16 INT 21 SAB 14 CAR 18",
    ataques: ["Toque gélido: +11, 3d8+4 necrótico y la víctima queda con agotamiento 1 si falla CON CD 17", "Bastón de hueso: +8, 1d8+2 contundente"],
    drenaje: { ataque: "Toque gélido", dados: "1d4", cd: 17 },
    rasgos: [
      "Relicario: mientras su relicario exista, si lo destruyen se reforma junto a él en 1d10 días, con todos sus PV. Para acabar con él hay que encontrar y romper el relicario (guárdalo en un lugar ligado a su historia) y darle el rito de sal y fuego a sus restos",
      "No-muerto: inmune al veneno y al necrótico (su cuerpo está vaciado por la magia negra), y a las condiciones asustado, hechizado y agotado y al sueño; no necesita comer, beber ni respirar",
      "Resistencia a la magia: ventaja en sus salvaciones contra hechizos y efectos mágicos; resiste el daño de corte, punta y contundente no mágico",
      "Vulnerable al fuego de la Llama Gris y al Rayo de luz solar primigenia (doble daño); la sal en círculo le impide cruzar",
      "Aura de sepulcro: a 3 m de él, nadie recupera PV con curación y las llamas se apagan",
    ],
    habilidades: [
      { nombre: "Rayo de muerte", descripcion: "Un rayo de negrura desde el dedo extendido, a 36 m.", salvacion: "con", cd: 18, dano: "8d6", tipo_dano: "necrótico", mitad_si_exito: true, recarga: 5 },
      { nombre: "Palabra de parálisis", descripcion: "Pronuncia una palabra que nadie debería entender; un objetivo a 18 m.", salvacion: "sab", cd: 17, condicion: "paralizado 1 minuto", recarga: 5 },
      { nombre: "Alzar a los muertos", descripcion: "Levanta 1d4+1 Hambrientos de los cadáveres cercanos en la ronda siguiente (aparecer_criatura con la plantilla Hambriento); una vez por combate." },
      { nombre: "Tocar la vida", descripcion: "Toca a un objetivo y le arrebata el calor del cuerpo.", salvacion: "con", cd: 17, dano: "6d8", tipo_dano: "necrótico", mitad_si_exito: true, ceniza: 1 },
    ],
    botinItems: [{ id: "relicario_lich", probabilidad: 100 }, { id: "grimorio_menor", probabilidad: 80 }, { id: "corona_lich", probabilidad: 100 }, { id: "baston_hueso", probabilidad: 100 }, { id: "lingote_plata", probabilidad: 60 }],
    botin: "Su relicario (un hueso de dios engarzado: valioso y peligroso), grimorios de magia negra, su corona y su bastón de hueso, y las riquezas que acumuló en siglos",
  },
  {
    nombre: "Wendigo",
    inmunidades: tipos("frío"),
    vulnerabilidades: tipos("fuego"),
    temple: "bestia",
    personalidad: ["temerario"],
    blindaje: ["pellejo"],
    categoria: "monstruo",
    peligro: 4,
    aterrador: 2,
    region: "Las Agujas de Vahl y el Bosque de Velo Rojo, en inviernos largos y años de hambruna; en Skandia, en las hambrunas del Largo Invierno",
    descripcion:
      "Alguien que comió carne de los suyos para sobrevivir al hambre y no volvió a saciarse. Alto, famélico, con la piel pegada a las costillas y astas de hueso hundidas en el cráneo; huele a frío y a carne vieja. Sigue a los grupos a distancia y los llama con la voz de quienes han perdido.",
    ca: 15,
    pv: "15d10+60",
    velocidad: "15 m (no deja huellas en la nieve ni en el barro)",
    atributos: "FUE 21 DES 16 CON 18 INT 10 SAB 14 CAR 8",
    ataques: ["Garras (x2): +9, 2d8+5 cortante", "Mordisco: +9, 2d6+5 perforante; se cura la mitad del daño que hace"],
    drenaje: { ataque: "Mordisco", dados: "1d4", cd: 15 },
    rasgos: [
      "Hambre insaciable: cuanto más come, más hambre tiene; sus víctimas devoradas no se alzan (no hay Podre: se las lleva)",
      "Imitar voces: copia la voz de cualquiera a quien haya oído; ventaja en Engaño contra quien la reconoce",
      "Frío del invierno: inmune al frío y sigiloso en nieve o niebla (+5 a Sigilo allí)",
      "Vulnerable al fuego (doble daño); teme las hogueras grandes y no cruza el círculo de fuego de un brasero",
      "Merodea: si el grupo pasa hambre (hambre o sed), lo huele y se acerca",
    ],
    habilidades: [
      { nombre: "Voz del ser querido", descripcion: "Imita la voz de alguien que el objetivo ha perdido o de un compañero que no está en escena: avanza hacia ella.", salvacion: "sab", cd: 15, condicion: "hechizado 1 minuto", recarga: 5 },
      { nombre: "Hambre que se contagia", descripcion: "Tras un mordisco, el objetivo siente un hambre que nada sacia.", salvacion: "con", cd: 15, condicion: "agotamiento 1" },
      { nombre: "Aullido de hambruna", descripcion: "Un aullido que hiela hasta el hueso; todos a 18 m que lo oigan.", salvacion: "sab", cd: 15, condicion: "asustado 1 minuto", recarga: 6 },
    ],
    botinItems: [{ id: "astas_hueso", probabilidad: 100 }, { id: "collar_dientes", probabilidad: 60 }, { id: "bolsa_cambio", probabilidad: 50 }],
    botin: "Astas de hueso (reliquia: el que las lleva no pasa frío, pero el hambre le crece), un collar de dientes humanos y, en su guarida, los restos y las pertenencias de sus víctimas",
  },
  {
    nombre: "Ulfhedinn",
    inmunidadesCondicion: ["asustado", "agotado"],
    resistencias: FISICO_NO_MAGICO,
    inmunidades: tipos("veneno"),
    vulnerabilidades: [{ tipo: "fuego", soloMaterial: "llama gris" }],
    alias: ["Hombre lobo"],
    temple: "no-muerto",
    alzado: true,
    personalidad: ["temerario"],
    blindaje: ["pellejo"],
    categoria: "monstruo",
    peligro: 4,
    region: "Las Agujas de Vahl, el Bosque de Velo Rojo y los campos donde cayeron bandas de berserkers; en Skandia, los campos de batalla de los clanes",
    descripcion:
      "Un hombre lobo: cuerpo de guerrero cubierto de pelo gris ceniza que ya no se distingue de la piel, hocico con colmillos, ojos de brasa y la boca llena de espuma. Aúlla antes de golpear, no siente el frío ni las heridas y se lanza a cuatro patas contra lo primero que ve. Aparecen de noche, solos o en bandas.",
    ca: 18,
    pv: "24d8+72",
    velocidad: "12 m (14 m si carga a cuatro patas)",
    atributos: "FUE 19 DES 15 CON 17 INT 7 SAB 10 CAR 8",
    ataques: ["Hacha de guerra (x2): +9, 1d12+5 cortante", "Mordisco (si tiene a la víctima agarrada): +7, 2d6+4 perforante"],
    rasgos: [
      "Origen (secreto del DM): un Berserker de Ceniza que murió durante su furia vistiendo una piel de lobo y no recibió el rito de sal y fuego: se alzó sin salir de ella y la piel se le fundió con la carne, hasta hacerlo un hombre lobo. No es un Varg ni sufre su maldición: es otra, la de su propia furia",
      "Piel fusionada: el pelo y el hocico son suyos y no se arrancan; ataca con garras y mordisco además del hacha",
      "Furia sin fin: nunca sale de la furia (+2 al daño cuerpo a cuerpo, resistencia al daño de corte, punta y contundente no mágico)",
      "En trance: no distingue aliados de enemigos; cada ataque cae sobre quien tenga a su alcance (el DM lo decide al azar entre los cercanos)",
      "No-muerto: inmune al veneno y a las condiciones asustado y agotado; no siente dolor ni se cura; vulnerable al fuego de la Llama Gris",
      "Descansa si se le da el rito de sal y fuego sobre su cuerpo caído: no vuelve a alzarse",
      "Olfato de lobo: ventaja en Percepción por el olor; los lobos y los lobos de ceniza no lo atacan",
    ],
    habilidades: [
      { nombre: "Aullido de guerra", descripcion: "Un aullido que hiela la sangre; todos los enemigos a 18 m que lo oigan.", salvacion: "sab", cd: 13, condicion: "asustado 1 minuto", recarga: 6 },
      { nombre: "Carga a cuatro patas", descripcion: "Embiste a un objetivo al menos 6 m en línea recta: derriba si falla.", salvacion: "fue", cd: 14, dano: "2d8+4", tipo_dano: "contundente", condicion: "derribado", recarga: 5 },
      { nombre: "Ceniza de la furia", descripcion: "El fuego viejo de su pelo prende a quien lo toca.", salvacion: "con", cd: 14, dano: "2d6", tipo_dano: "fuego", ceniza: 1, recarga: 5 },
    ],
    botinItems: [{ id: "colmillos_ulfhedinn", probabilidad: 90 }, { id: "garras_ulfhedinn", probabilidad: 90 }, { id: "piel_lobo_gris", probabilidad: 80 }],
    botin: "Colmillos y garras (trofeos que la Inquisición paga por los de varg), una piel de lobo gris (se puede desollar: abriga contra el frío y puede pasar por disfraz de varg), hacha de guerra y, a veces, la señal de Ceniza que llevaba al morir",
  },
  {
    nombre: "Hombre oso",
    inmunidadesCondicion: ["asustado", "agotado"],
    resistencias: FISICO_NO_MAGICO,
    inmunidades: tipos("veneno"),
    vulnerabilidades: [{ tipo: "fuego", soloMaterial: "llama gris" }],
    temple: "no-muerto",
    alzado: true,
    personalidad: ["temerario"],
    blindaje: ["pellejo"],
    categoria: "monstruo",
    peligro: 4,
    region: "Cuevas y claros de las Agujas de Vahl y del Bosque de Velo Rojo, entre árboles arañados a media altura; en Skandia, las cuevas de las islas",
    descripcion:
      "Un hombre oso: una mole de hombros enormes con la cabeza de oso hundida entre ellos, como un yelmo que ya no se quita, y unas zarpas negras del tamaño de una pala. Gruñe en lugar de hablar, olfatea el aire, se yergue sobre las patas traseras y no se aparta de su cubil si alguien lo pisa. Huele a ceniza fría y a miel rancia, y delata su paso por la corteza arañada de los árboles.",
    ca: 17,
    pv: "18d10+72",
    velocidad: "12 m",
    atributos: "FUE 21 DES 10 CON 19 INT 6 SAB 10 CAR 7",
    ataques: ["Garras (x2): +9, 2d8+5 cortante", "Mordisco: +8, 2d8+5 perforante", "Hacha de leñador: +8, 1d12+5 cortante"],
    rasgos: [
      "Origen (secreto del DM): un Berserker de Ceniza que murió durante su furia, solo y en pleno invierno, vistiendo una piel de oso y refugiado en una cueva; no recibió el rito de sal y fuego y se alzó sin salir de ella: la piel se le fundió con la carne, hasta hacerlo un hombre oso. No es un cambiaformas: no puede volver a ser hombre, y ya no recuerda otra cosa que su cubil",
      "Piel fusionada: la cabeza y las zarpas de oso son suyas y no se arrancan; destroza con garras y mordisco además del hacha de leñador",
      "Furia de cubil: la furia de su muerte no se apaga mientras alguien esté en su territorio (+2 al daño cuerpo a cuerpo); la grasa y el pelaje apelmazado de ceniza le dan resistencia al daño de corte, punta y contundente no mágico",
      "Rabia ciega: no distingue aliados de enemigos; cada zarpazo cae sobre lo que tenga más cerca (el DM lo decide al azar entre los cercanos)",
      "Carne vieja: no-muerto, inmune al veneno y a las condiciones asustado y agotado; no siente dolor ni se cura; el fuego de la Llama Gris prende en su pelaje seco como en leña vieja (vulnerable: doble daño)",
      "Solo reposa de verdad con el rito de sal y fuego sobre su cuerpo caído: entonces no vuelve a alzarse",
      "Olfato de oso: ventaja en Percepción por el olor y en rastrear a quien huya; hiberna la furia si lo dejan en paz, pero huele la sangre y la miel a un kilómetro",
    ],
    habilidades: [
      { nombre: "Abrazo de oso", descripcion: "Agarra a un objetivo con ambos brazos y lo aprieta.", salvacion: "fue", cd: 16, dano: "3d8+5", tipo_dano: "contundente", condicion: "agarrado", recarga: 5 },
      { nombre: "Rugido de furia", descripcion: "Un rugido que se oye a un kilómetro; todos a 9 m.", salvacion: "sab", cd: 14, condicion: "asustado 1 minuto", recarga: 6 },
      { nombre: "Ceniza de la furia", descripcion: "Al sacudirse, las brasas dormidas de su pelaje se avivan y prenden a quien lo tiene agarrado o encima.", salvacion: "con", cd: 15, dano: "2d6", tipo_dano: "fuego", ceniza: 1, recarga: 5 },
    ],
    botinItems: [{ id: "garras_hombre_oso", probabilidad: 90 }, { id: "colmillos_hombre_oso", probabilidad: 90 }, { id: "piel_oso_gris", probabilidad: 80 }],
    botin: "Garras y colmillos (trofeos), una piel de oso gris (se puede desollar: abriga muchísimo) y, a veces, la señal de Ceniza que llevaba al morir",
  },
  {
    nombre: "Gárgola",
    inmunidadesCondicion: ["agotado"],
    resistencias: noMagico("cortante", "perforante"),
    inmunidades: tipos("veneno"),
    vulnerabilidades: tipos("contundente"),
    temple: "bestia",
    blindaje: ["piedra"],
    categoria: "monstruo",
    peligro: 2,
    region: "Catedrales, torres y puentes de Aldenmar y de Karak-Dûm; ruinas con tallas de dioses",
    descripcion:
      "Una talla de piedra que aprendió a moverse cuando murieron los dioses a quienes guardaba: alas de murciélago, cuernos y un rictus de boca abierta. Guarda un lugar, no persigue más allá de su muro y se queda quieta, convertida en estatua, hasta que alguien entra.",
    ca: 15,
    pv: "9d8+18",
    velocidad: "9 m, volar 18 m",
    atributos: "FUE 15 DES 11 CON 16 INT 6 SAB 11 CAR 7",
    ataques: ["Garras: +5, 1d8+3 cortante", "Cuernos: +5, 1d10+3 perforante"],
    rasgos: [
      "Estatua: inmóvil se confunde con piedra tallada; ventaja en iniciativa y en la emboscada si la sorprenden quietos",
      "Piedra: resistencia al daño cortante y perforante no mágico; vulnerable al contundente",
      "Guardiana: no se aleja más de 36 m del lugar que guarda",
      "Inmune al veneno y a quedar agotada, no come ni respira",
    ],
    habilidades: [
      { nombre: "Caída del cielo", descripcion: "Se deja caer sobre un objetivo desde lo alto.", salvacion: "des", cd: 13, dano: "3d6+3", tipo_dano: "contundente", mitad_si_exito: true, recarga: 5 },
    ],
    botinItems: [{ id: "talla_sagrada", probabilidad: 75 }],
    botin: "Nada, salvo el fragmento de una talla sagrada (una reliquia menor de un dios muerto: vale unas monedas) y, a veces, lo que escondía la piedra",
  },
  {
    nombre: "Golem de piedra",
    inmunidadesCondicion: ["asustado", "hechizado", "agotado"],
    resistencias: noMagico("cortante", "perforante"),
    inmunidades: tipos("veneno"),
    temple: "constructo",
    blindaje: ["piedra"],
    categoria: "monstruo",
    peligro: 4,
    region: "Criptas, fortalezas enanas (Karak-Dûm) y laboratorios de hechiceros antiguos",
    descripcion:
      "Un gigante de piedra tallada con una palabra escrita en la frente. Obedece una sola orden y la cumple hasta que se rompe: guardar una puerta, seguir a alguien, no dejar pasar. No siente dolor ni tiene miedo, y casi nada lo detiene salvo quien conoce la palabra o rompe la talla.",
    ca: 17,
    pv: "16d10+64",
    velocidad: "9 m",
    atributos: "FUE 22 DES 8 CON 19 INT 3 SAB 8 CAR 1",
    ataques: ["Puñetazo (x2): +9, 3d8+6 contundente"],
    rasgos: [
      "Palabra de la frente: si se borra o rompe la inscripción, el golem se detiene; quien la conoce puede darle órdenes",
      "Inmune al veneno y a las condiciones asustado, hechizado y agotado; resiste el daño no mágico salvo contundente",
      "Magia que lo ralentiza: la magia de hielo o de agua reduce su velocidad a la mitad un asalto",
      "Obedece al pie de la letra: se burla con órdenes ambiguas",
    ],
    habilidades: [
      { nombre: "Golpe aplastante", descripcion: "Un puñetazo con todo su peso contra un objetivo.", salvacion: "con", cd: 17, dano: "4d10+6", tipo_dano: "contundente", mitad_si_exito: true, recarga: 5 },
    ],
    botinItems: [{ id: "piedra_runica", probabilidad: 90 }, { id: "palabra_golem", probabilidad: 30 }],
    botin: "Piedra tallada con restos de escritura antigua (un erudito la compra) y, si se rompe la frente, la palabra que lo movía",
  },
  {
    nombre: "Golem de carne",
    inmunidadesCondicion: ["agotado"],
    inmunidades: tipos("veneno"),
    vulnerabilidades: tipos("fuego"),
    temple: "constructo",
    blindaje: ["pellejo"],
    categoria: "monstruo",
    peligro: 3,
    region: "Sótanos de cirujanos sin licencia, osarios y barrios bajos de Aldenmar",
    descripcion:
      "Cadáveres cosidos con hilo de sutura y animados con magia negra y una chispa robada. Fuerte, torpe y furioso cuando lo hieren; obedece a su creador y, si éste muere, se vuelve contra quien tenga más cerca. Huele a aguardiente y a carne vieja.",
    ca: 11,
    pv: "12d10+36",
    velocidad: "9 m",
    atributos: "FUE 19 DES 9 CON 18 INT 6 SAB 10 CAR 5",
    ataques: ["Puñetazo (x2): +7, 2d8+4 contundente"],
    rasgos: [
      "Cosido: cada 10 de daño de golpe que recibe pierde un miembro cosido (el DM decide cuál) y ataca con desventaja",
      "Inmune al veneno, a la Podre y a quedar agotado; lo que lo mueve es un hechizo, no la vida",
      "Furia al ser herido: tras recibir daño mayor a la mitad de sus PV, ataca a quien tenga más cerca (aliado o no)",
      "Vulnerable al fuego: arde con facilidad",
    ],
    habilidades: [
      { nombre: "Agarrar y aplastar", descripcion: "Agarra a un objetivo con ambos brazos.", salvacion: "fue", cd: 14, dano: "2d10+4", tipo_dano: "contundente", condicion: "agarrado", recarga: 5 },
    ],
    botinItems: [{ id: "sutura_calidad", probabilidad: 100 }, { id: "huesos_aprovechables", probabilidad: 100 }, { id: "organos_aprovechables", probabilidad: 100 }, { id: "piedra_animadora", probabilidad: 50 }],
    botin: "Sutura de calidad, huesos y órganos aprovechables (la Barbería los paga), y, en su pecho, la piedra o el amuleto que lo animaba",
  },
  {
    nombre: "Elemental de fuego",
    resistencias: FISICO_NO_MAGICO.map((r) => ({ ...r, salvoMaterial: "agua" })),
    inmunidades: tipos("fuego", "veneno"),
    vulnerabilidades: [...deMaterial("agua", "contundente"), ...deMaterial("sal", "ácido")],
    temple: "elemental",
    categoria: "monstruo",
    peligro: 4,
    region: "Hogueras que nunca se apagan, forjas, volcanes y cualquier incendio grande",
    descripcion:
      "Un resto de fuego sin dueño que algún dios dejó al morir: una silueta de llama que reptó de la hoguera. No habla ni odia: arde y consume lo que arde. Los braseros de Aldenmar lo atraen y sus hogueras lo mantienen a raya.",
    ca: 16,
    pv: "20d8+40",
    velocidad: "15 m",
    atributos: "FUE 10 DES 17 CON 15 INT 4 SAB 10 CAR 6",
    ataques: ["Toque ardiente (x2): +8, 2d8+4 fuego; prende lo inflamable"],
    rasgos: [
      "Fuego: inmune al fuego y al veneno; resistencia al daño no mágico (salvo el del agua)",
      "Se apaga con agua: vulnerable al agua (doble daño; el agua cuenta como daño contundente de material «agua» y no la frena la resistencia); la sal en abundancia también le hace doble daño (daño ácido de material «sal»)",
      "Ilumina y prende: a 3 m, las llamas se avivan y la ropa y la madera arden",
    ],
    habilidades: [
      { nombre: "Oleada de fuego", descripcion: "Una ola de llamas en cono de 4,5 m.", salvacion: "des", cd: 14, dano: "4d6", tipo_dano: "fuego", mitad_si_exito: true, recarga: 5 },
    ],
    botinItems: [{ id: "ceniza_forjable", probabilidad: 100 }, { id: "ascua_eterna", probabilidad: 25 }],
    botin: "Cenizas calientes (valiosas para forjar) y, a veces, un trozo de ascua que no se apaga",
  },
  {
    nombre: "Elemental de agua",
    inmunidadesCondicion: ["agotado"],
    resistencias: [...tipos("fuego"), ...FISICO_NO_MAGICO],
    inmunidades: tipos("veneno"),
    temple: "elemental",
    categoria: "monstruo",
    peligro: 3,
    region: "Ciénagas de Hollín, el mar, ríos y pozos negros",
    descripcion:
      "Una ola que se levanta con forma de cuerpo, o un charco que se alza para cobrar lo que el agua perdió. Arrastra a los que cruzan sus orillas y se alimenta de lo que se ahoga. En Hollín las nieblas negras lo ocultan.",
    ca: 14,
    pv: "12d8+36",
    velocidad: "9 m, nadar 24 m",
    atributos: "FUE 18 DES 14 CON 16 INT 5 SAB 10 CAR 8",
    ataques: ["Golpe de agua (x2): +7, 2d8+4 contundente"],
    rasgos: [
      "Agua: inmune al veneno y a quedar agotado; resistencia al fuego y al daño no mágico",
      "Se congela: el hielo la inmoviliza (velocidad 0 hasta que se rompa o derrita)",
      "Se funde con cualquier agua: invisible dentro de un charco o la niebla",
    ],
    habilidades: [
      { nombre: "Ahogar", descripcion: "Envuelve a un objetivo; está sumergido y sin aire mientras lo agarra.", salvacion: "fue", cd: 15, dano: "2d8+4", tipo_dano: "contundente", condicion: "agarrado", recarga: 5 },
    ],
    botinItems: [{ id: "agua_pura", probabilidad: 100 }, { id: "bolsa_cambio", probabilidad: 40 }],
    botin: "Agua pura (sirve para ritos), y lo que ahogó (monedas, huesos, equipo)",
  },
  {
    nombre: "Elemental de tierra",
    inmunidadesCondicion: ["agotado"],
    resistencias: noMagico("cortante", "perforante"),
    inmunidades: tipos("veneno"),
    vulnerabilidades: tipos("trueno"),
    temple: "elemental",
    blindaje: ["piedra"],
    categoria: "monstruo",
    peligro: 4,
    region: "Karak-Dûm, minas, cuevas y cualquier pozo profundo",
    descripcion:
      "Una masa de roca y tierra que se alza de un derrumbe y camina atravesando el suelo. Lenta, paciente y casi indestructible a la intemperie. Los enanos dicen que son los huesos de la montaña que despiertan cuando se la hiere demasiado.",
    ca: 16,
    pv: "15d10+60",
    velocidad: "9 m, excavar 9 m",
    atributos: "FUE 22 DES 6 CON 20 INT 5 SAB 10 CAR 5",
    ataques: ["Puñetazo (x2): +9, 3d8+6 contundente"],
    rasgos: [
      "Roca: inmune al veneno y a quedar agotado; resistencia al daño no mágico salvo contundente",
      "Excavar: se mueve bajo tierra y emerge sin avisar (ventaja en la sorpresa)",
      "Vulnerable al trueno y a las armas pesadas contundentes",
      "Al morir se desploma en una lluvia de roca a 3 m (2d6 contundente; DES CD 14 para la mitad)",
    ],
    habilidades: [
      { nombre: "Derrumbe", descripcion: "Hace temblar el suelo y cae roca en un radio de 4,5 m.", salvacion: "des", cd: 16, dano: "4d8", tipo_dano: "contundente", condicion: "derribado", mitad_si_exito: true, recarga: 5 },
    ],
    botinItems: [{ id: "gema_bruta", probabilidad: 90 }, { id: "vetas_metal", probabilidad: 100 }],
    botin: "Gemas en bruto y vetas de metal en su cuerpo",
  },
  {
    nombre: "Elemental de aire",
    inmunidadesCondicion: ["agotado", "agarrado", "derribado"],
    resistencias: FISICO_NO_MAGICO,
    inmunidades: tipos("veneno"),
    temple: "elemental",
    categoria: "monstruo",
    peligro: 4,
    region: "Cumbres y torres altas de las Agujas de Vahl; tormentas y desfiladeros",
    descripcion:
      "Un torbellino con forma vaga de figura que silba al pasar. No tiene cuerpo: se cuela por rendijas, apaga antorchas y arranca lo que no está atado. En las Agujas lo confunden con el aliento de los dioses muertos.",
    ca: 17,
    pv: "18d8+36",
    velocidad: "0 m, volar 27 m (flotar)",
    atributos: "FUE 14 DES 20 CON 14 INT 5 SAB 10 CAR 6",
    ataques: ["Golpe de viento (x2): +9, 2d8+5 contundente"],
    rasgos: [
      "Aire: inmune al veneno y a quedar agotado, agarrado o derribado; resistencia al daño no mágico",
      "Apaga las llamas pequeñas y las antorchas a 6 m",
      "Vulnerable al vacío: dentro de un cuarto sin aire o sellado pierde fuerza",
      "Incorpóreo en rendijas: pasa por cualquier hueco de un dedo",
    ],
    habilidades: [
      { nombre: "Torbellino", descripcion: "Se hace un remolino que arrastra a quien tenga a 3 m.", salvacion: "fue", cd: 14, dano: "3d6", tipo_dano: "contundente", condicion: "derribado", mitad_si_exito: true, recarga: 5 },
    ],
    botinItems: [{ id: "pluma_viento", probabilidad: 30 }, { id: "cristal_vibrante", probabilidad: 25 }],
    botin: "Nada material; a veces, una pluma o un cristal que vibra con el viento",
  },
  {
    nombre: "Djinn",
    inmunidadesCondicion: ["agotado"],
    resistencias: tipos("eléctrico", "trueno"),
    inmunidades: tipos("veneno"),
    temple: "elemental",
    personalidad: ["calculador"],
    categoria: "monstruo",
    peligro: 3,
    region: "Desiertos de ceniza, lámparas y ruinas de dioses; cualquier lugar donde alguien pidió un deseo y no se cumplió",
    descripcion:
      "Un espíritu del viento y del humo con forma de hombre alto, de piel azul grisácea y ojos de brasa, que vive atado a un objeto: una lámpara, un anillo, una botella. Concede favores, pero cada uno tiene precio y el contrato siempre tiene letra pequeña. Odia que lo mantengan prisionero y odia más a quien lo libera sin pedir nada.",
    ca: 17,
    pv: "16d10+48",
    velocidad: "9 m, volar 27 m",
    atributos: "FUE 21 DES 15 CON 22 INT 15 SAB 16 CAR 20",
    ataques: ["Cimitarra: +9, 2d6+5 cortante", "Puño de viento: +9, 2d8+5 contundente"],
    rasgos: [
      "Sujeto a un objeto: si se rompe su vaso o lámpara y no tiene dueño, puede irse; quien lo posee le da órdenes (y él las cumple al pie de la letra)",
      "Pacto: concede un favor a cambio de algo de valor (años de vida, un recuerdo, un nombre): el precio lo fija él",
      "Aéreo: inmune al veneno y a quedar agotado; resistencia al daño de rayo y trueno",
      "Cambia de forma: humo, hombre o torbellino a voluntad",
    ],
    habilidades: [
      { nombre: "Deseo torcido", descripcion: "Interpreta un deseo del objetivo al pie de la letra y lo vuelve en su contra.", salvacion: "sab", cd: 16, condicion: "hechizado 1 minuto", recarga: 5 },
      { nombre: "Tormenta de arena", descripcion: "Convoca un torbellino de ceniza en un radio de 6 m.", salvacion: "con", cd: 16, dano: "5d8", tipo_dano: "contundente", condicion: "cegado", mitad_si_exito: true, recarga: 6 },
    ],
    botinItems: [{ id: "vaso_djinn", probabilidad: 100 }, { id: "joyas_pactos", probabilidad: 80 }],
    botin: "Su vaso, lámpara o anillo (valioso: quien lo posea tiene un siervo peligroso) y joyas de los pactos que cumplió",
  },
  {
    nombre: "Duende",
    vulnerabilidades: deMaterial("hierro frío", "cortante", "perforante", "contundente"),
    temple: "bestia",
    personalidad: ["impulsivo"],
    categoria: "monstruo",
    peligro: 1,
    region: "Bosque de Velo Rojo, claros, setos y cobertizos de Hollín",
    descripcion:
      "Un ser diminuto y de orejas largas que roba cucharas, deshace nudos y pierde viajeros por capricho. No quiere matar, pero lo que hace puede matar. Responde al nombre que se le dé y a la hospitalidad; se vuelve cruel si se le insulta o se le roba un regalo.",
    ca: 14,
    pv: "4d6",
    velocidad: "9 m, volar 12 m",
    atributos: "FUE 5 DES 18 CON 10 INT 12 SAB 13 CAR 14",
    ataques: ["Daga diminuta: +6, 1d4+2 perforante"],
    rasgos: [
      "Invisible a voluntad (rompe al atacar)",
      "Hierro: vulnerable al hierro frío (doble daño de corte, punta o contundente de hierro frío) y huye de él",
      "Travesura: ventaja en Juego de manos y en Sigilo",
      "Palabra dada: no puede mentir si se le ha pedido por su nombre verdadero",
    ],
    habilidades: [
      { nombre: "Ilusión", descripcion: "Crea una ilusión pequeña (un camino falso, una voz) que dura unos minutos.", salvacion: "sab", cd: 12, condicion: "hechizado 1 minuto", recarga: 5 },
      { nombre: "Nudo", descripcion: "Ata los cordones y los nudos del objetivo: tropieza.", salvacion: "des", cd: 12, condicion: "derribado", recarga: 6 },
    ],
    botinItems: [{ id: "boton_duende", probabilidad: 100 }, { id: "bolsa_cambio", probabilidad: 40 }],
    botin: "Un botón, una moneda y alguna de las cucharas que ha robado",
  },
  {
    nombre: "Grifo",
    temple: "bestia",
    blindaje: ["pellejo"],
    categoria: "monstruo",
    peligro: 3,
    region: "Las Agujas de Vahl y los riscos de Karak-Dûm; nidos en torres rotas",
    descripcion:
      "Cuerpo de león y cabeza y alas de águila, con garras como hoces. Territorial y fiel a su pareja; quien roba un huevo no vive para contarlo. Domesticado desde cría, sirve de montura a los que viven en las cumbres, aunque ninguno se deja montar dos veces por un extraño.",
    ca: 15,
    pv: "12d10+36",
    velocidad: "9 m, volar 24 m",
    atributos: "FUE 18 DES 15 CON 16 INT 2 SAB 13 CAR 8",
    ataques: ["Garras: +7, 2d6+4 cortante", "Pico: +7, 1d10+4 perforante"],
    rasgos: [
      "Vista de águila: ventaja en Percepción a la vista",
      "Picado: si baja al menos 9 m en línea recta, su primer ataque causa +2d6 y derriba si el objetivo falla FUE",
      "Se puede montar si se cría desde pequeño: vuela con un jinete (el jinete tiene ventaja contra quien ataque desde el suelo)",
    ],
    habilidades: [
      { nombre: "Presa en picado", descripcion: "Agarra a un objetivo pequeño o mediano y se lo lleva volando.", salvacion: "fue", cd: 15, dano: "3d8+4", tipo_dano: "cortante", condicion: "agarrado", recarga: 5 },
    ],
    botinItems: [{ id: "pluma_grifo", probabilidad: 100 }, { id: "huevo_grifo", probabilidad: 40 }],
    botin: "Plumas (apreciadas para flechas), huevos (valiosos) y, si se domestica, una montura",
  },
  {
    nombre: "Hidra",
    temple: "bestia",
    blindaje: ["escamas_naturales"],
    categoria: "monstruo",
    peligro: 4,
    region: "Ciénagas de Hollín y lagos negros",
    descripcion:
      "Un cuerpo de serpiente gigante con cinco o más cabezas que silban a la vez. Cuando le cortan una, le nacen dos, y sólo el fuego que sella el cuello impide que vuelva a crecer. Pantanosa y paciente, acecha en la niebla y lleva decenios en la misma ciénaga.",
    ca: 16,
    pv: "18d10+72",
    velocidad: "9 m, nadar 9 m",
    atributos: "FUE 20 DES 12 CON 20 INT 2 SAB 10 CAR 7",
    ataques: ["Cabezas (x5): +9, 1d10+5 perforante cada una"],
    rasgos: [
      "Varias cabezas: ventaja contra ser sorprendida y para notar; cuantas más cabezas, más ataques",
      "Cortar una cabeza: si recibe 20 o más daño de un solo golpe, pierde una cabeza, pero le crecen dos más en su turno salvo que se queme el muñón con fuego o ácido",
      "Regeneración 10 si no se ha quemado: se detiene con fuego o ácido",
      "Respira bajo el agua y no se ahoga",
    ],
    habilidades: [
      { nombre: "Mordiscos coordinados", descripcion: "Cada cabeza muerde a un objetivo distinto o a uno solo.", salvacion: "con", cd: 16, dano: "4d10", tipo_dano: "perforante", condicion: "envenenado", mitad_si_exito: true, recarga: 5 },
    ],
    botinItems: [{ id: "colmillo_hidra", probabilidad: 100 }, { id: "moneda_antigua", probabilidad: 40 }],
    botin: "Colmillos (veneno que valoran los boticarios) y una vena de tesoros en el pantano donde anidó",
  },
  {
    nombre: "Sirena",
    vulnerabilidades: [...deMaterial("sal", "ácido"), ...deMaterial("hierro caliente", "fuego")],
    temple: "bestia",
    personalidad: ["calculador"],
    categoria: "monstruo",
    peligro: 3,
    region: "Costas, puertos, estuarios y los ríos negros de Hollín",
    descripcion:
      "Mujer de torso humano y cola de pez, de voz tan hermosa que los marineros se tiran al agua. No canta por maldad, sino por hambre: lo que se ahoga, se come. Algunas llegan a los puertos para pedir un amante o un nombre; otras no vuelven a subir.",
    ca: 13,
    pv: "9d8+18",
    velocidad: "3 m, nadar 12 m",
    atributos: "FUE 10 DES 15 CON 14 INT 12 SAB 14 CAR 18",
    ataques: ["Garras: +5, 1d6+2 cortante", "Mordisco: +5, 1d8+2 perforante"],
    rasgos: [
      "Anfibia: respira aire y agua; fuera del agua, velocidad 3 m",
      "Canto: los que lo oigan sin tapones en los oídos deben resistir o se acercan sin pensar",
      "Ventaja en Percepción y Sigilo en el agua",
      "Vulnerable al hierro caliente y a la sal en abundancia (le quema la piel)",
      "Variante: los hombres pez, su otra cara, la sirven en bancos bajo el agua",
    ],
    habilidades: [
      { nombre: "Canto de sirena", descripcion: "Un canto que oyen todos a 36 m; quien lo oiga camina hacia el agua.", salvacion: "sab", cd: 14, condicion: "hechizado 1 minuto", recarga: 5 },
      { nombre: "Arrastrar", descripcion: "Agarra a un objetivo en la orilla y lo arrastra bajo el agua.", salvacion: "fue", cd: 13, dano: "2d6+2", tipo_dano: "contundente", condicion: "agarrado", recarga: 6 },
    ],
    botinItems: [{ id: "perla_negra", probabilidad: 80 }, { id: "joyas_ahogados", probabilidad: 70 }, { id: "escamas_sirena", probabilidad: 35 }],
    botin: "Perlas, joyas de los ahogados y, a veces, una escama que sirve de amuleto contra el agua",
  },
  {
    nombre: "Hombre pez",
    vulnerabilidades: [...deMaterial("sal", "ácido"), ...deMaterial("hierro caliente", "fuego")],
    alias: ["Hombres pez", "Pez-hombre"],
    temple: "bestia",
    personalidad: ["temerario"],
    blindaje: ["escamas_naturales"],
    categoria: "monstruo",
    peligro: 2,
    region: "Costas, puertos, estuarios y los ríos negros de Hollín; bajo las aguas donde canta una sirena",
    descripcion:
      "La otra cara de las sirenas: cuerpo erguido de hombre cubierto de escamas verdegrises, aletas en la espalda y los antebrazos, boca ancha de dientes finos y ojos sin párpados. No cantan ni hablan: gorgotean. Cazan en bancos, esperan bajo el agua a que alguien se acerque a la orilla —atraído, casi siempre, por una sirena— y lo arrastran. Donde hay una sirena hay hombres pez; donde hay hombres pez, casi siempre hay una sirena cerca.",
    ca: 13,
    pv: "6d8+6",
    velocidad: "6 m, nadar 12 m",
    atributos: "FUE 14 DES 13 CON 13 INT 6 SAB 10 CAR 6",
    ataques: ["Garras: +4, 1d6+2 cortante", "Mordisco: +4, 1d6+2 perforante", "Arpón de hueso (a distancia 9 m, solo si tiene dónde apoyarse): +4, 1d8+2 perforante"],
    rasgos: [
      "Anfibio: respira aire y agua; fuera del agua, velocidad 6 m y desventaja en pruebas tras una hora",
      "Bancos: ventaja en ataques si hay otro hombre pez a 3 m del objetivo",
      "Sirviente de la sirena: obedece a la sirena que lo guía (ignora su canto) y la defiende antes que a sí mismo",
      "Ventaja en Percepción y Sigilo en el agua",
      "Vulnerable a la sal en abundancia y al hierro caliente, como las sirenas",
    ],
    habilidades: [
      { nombre: "Arrastrar", descripcion: "Agarra a un objetivo en la orilla y tira de él hacia el agua.", salvacion: "fue", cd: 12, dano: "1d6+2", tipo_dano: "contundente", condicion: "agarrado", recarga: 6 },
    ],
    botinItems: [{ id: "escamas_hombre_pez", probabilidad: 100 }, { id: "arpon_hueso", probabilidad: 60 }, { id: "joyas_ahogados", probabilidad: 40 }],
    botin: "Escamas de hombre pez (amuleto contra el agua), arpones de hueso y las joyas de los ahogados en su guarida",
  },
  {
    nombre: "Hombre lagarto",
    alias: ["Hombres lagarto", "Lagarto", "Saurio"],
    temple: "bestia",
    personalidad: ["calculador"],
    blindaje: ["escamas_naturales"],
    categoria: "monstruo",
    peligro: 2,
    region: "Ciénagas de Hollín, orillas de los ríos negros y ruinas anegadas; tribus en túmulos de barro",
    descripcion:
      "Un humanoide de dos metros cubierto de escamas pardas y verdes, hocico largo de dientes finos, ojos de rendija y cola gruesa que le da el equilibrio. Frío de sangre y de ánimo: no odia, calcula. Viven en tribus en túmulos de barro y cañas, cazan con lanzas de hueso y mazas de raíz, tejen redes y no desperdician nada: lo que muere se come, sea suyo o ajeno. No rezan a los dioses (nunca los conocieron) y no se asustan de la Ceniza; sí del fuego y del frío, que los vuelve lentos. Comercian, a su manera, con quien les lleve sal o hierro.",
    ca: 15,
    pv: "5d8+5",
    velocidad: "9 m, nadar 9 m",
    atributos: "FUE 15 DES 10 CON 13 INT 7 SAB 12 CAR 7",
    ataques: ["Maza de raíz: +4, 1d8+2 contundente", "Lanza de hueso: +4, 1d6+2 perforante (también a distancia 6/18 m)", "Mordisco: +4, 1d6+2 perforante"],
    rasgos: [
      "Anfibio: respira aire y, aguantando la respiración 15 minutos, también bajo el agua; nada igual de bien",
      "Piel gruesa: escamas naturales (CA 15 sin armadura)",
      "Sangre fría: con frío intenso o fuego a su alrededor se vuelve lento (velocidad a la mitad); en un clima helado, desventaja en ataques",
      "Cazan en grupo: ventaja en ataques si hay otro hombre lagarto a 3 m del objetivo",
      "Nada se desperdicia: tras un combate come a los caídos; si se lo ofrecen, un cadáver fresco o un buen trato puede comprar un paso seguro",
      "Sigilo de ciénaga: ventaja en Sigilo entre cañas, barro y agua turbia",
    ],
    habilidades: [
      { nombre: "Red de caza", descripcion: "Lanza una red a 6 m que lo ata al barro.", salvacion: "fue", cd: 12, condicion: "apresado", recarga: 6 },
    ],
    botinItems: [{ id: "escamas_hombre_lagarto", probabilidad: 100 }, { id: "lanza_hueso", probabilidad: 60 }, { id: "red_caza", probabilidad: 40 }, { id: "hierro_frio", probabilidad: 20 }, { id: "frasco_sal", probabilidad: 25 }, { id: "bolsa_cambio", probabilidad: 30 }],
    botin: "Escamas de hombre lagarto (valen un poco a los curtidores), lanzas de hueso, redes de caza y, en el túmulo, lo que arrastraron los ahogados: hierro, sal y baratijas",
  },
  {
    nombre: "Arpía",
    temple: "bestia",
    categoria: "monstruo",
    peligro: 2,
    region: "Las Agujas de Vahl, acantilados y torres de vigía abandonadas",
    descripcion:
      "Cuerpo y rostro de mujer sobre alas y garras de buitre, con un canto que atrae y una voz que chilla. Roba comida y viajeros extraviados; anida en las alturas en bandadas ruidosas. Su canto no es tan potente como el de una sirena, pero a muchas juntas basta.",
    ca: 12,
    pv: "7d8+7",
    velocidad: "6 m, volar 12 m",
    atributos: "FUE 12 DES 13 CON 12 INT 7 SAB 10 CAR 13",
    ataques: ["Garras: +3, 2d4+1 cortante", "Mazo de huesos: +3, 1d6+1 contundente"],
    rasgos: [
      "Bandada: ventaja en ataques si hay otra arpía a 3 m del objetivo",
      "Se lleva lo que pueda: roba objetos pequeños (un odre, una bolsa) y huye",
      "Voz que atrae: ventaja en Engaño al imitar una voz humana",
    ],
    habilidades: [
      { nombre: "Canto atrayente", descripcion: "Un canto triste que oyen todos a 18 m.", salvacion: "sab", cd: 11, condicion: "hechizado 1 minuto", recarga: 5 },
    ],
    botinItems: [{ id: "plumas_arpia", probabilidad: 100 }, { id: "nido_arpia", probabilidad: 40 }, { id: "huesos_roidos", probabilidad: 60 }],
    botin: "Plumas sucias, un nido con objetos robados y los huesos de lo que cenó",
  },
  {
    nombre: "Leshen",
    vulnerabilidades: tipos("fuego"),
    temple: "bestia",
    personalidad: ["calculador"],
    blindaje: ["pellejo"],
    categoria: "monstruo",
    peligro: 4,
    region: "Bosque de Velo Rojo, el corazón de los bosques viejos",
    descripcion:
      "El guardián de un bosque: un tronco con cráneo de ciervo o de cuervo por rostro y ramas por brazos, rodeado de cuervos y raíces. Habla con voz de madera y castiga a los que talan, queman o cazan sin permiso. No es un dios, pero dicen que lo fue en el bosque cuando los dioses vivían.",
    ca: 16,
    pv: "16d10+48",
    velocidad: "9 m",
    atributos: "FUE 19 DES 12 CON 17 INT 12 SAB 18 CAR 14",
    ataques: ["Ramas (x2): +8, 2d8+4 contundente", "Garras de raíz: +8, 1d10+4 cortante"],
    rasgos: [
      "Guardián del bosque: gana +2 CA y se regenera 5 PV por asalto en su bosque",
      "Cuervos y bestias: controla a los animales del bosque (1d4+2 cuervos o un lobo) que lo obedecen",
      "Vulnerable al fuego: arde con facilidad",
      "Raíces: el suelo del bosque es suyo; quien está sobre él no puede escapar si falla FUE",
    ],
    habilidades: [
      { nombre: "Raíces que atrapan", descripcion: "Raíces surgen del suelo en un radio de 6 m.", salvacion: "fue", cd: 15, condicion: "retenido", recarga: 5 },
      { nombre: "Enjambre de cuervos", descripcion: "Una nube de cuervos envuelve a un objetivo.", salvacion: "des", cd: 15, dano: "3d8", tipo_dano: "cortante", condicion: "cegado", mitad_si_exito: true, recarga: 6 },
    ],
    botinItems: [{ id: "corona_astas", probabilidad: 100 }, { id: "semillas_viejas", probabilidad: 100 }, { id: "ofrendas_bosque", probabilidad: 70 }],
    botin: "Su corona de astas (reliquia del bosque: protege contra la Podre de los árboles), semillas viejas y las ofrendas que no consumió",
  },
  {
    nombre: "Moira",
    temple: "bestia",
    personalidad: ["calculador"],
    presagios: 2,
    categoria: "monstruo",
    peligro: 4,
    region: "Casas aisladas, telares abandonados y cruces de caminos; aparecen de a tres",
    descripcion:
      "Una de las hilanderas del destino: una mujer vieja o joven según el hilo que sostenga, con ojos de color de lino que no parpadean. Hila el hilo de una vida, lo mide y lo corta. Rara vez ataca; prefiere avisar, y lo que dice sucede. A veces va en grupo de tres y entonces ninguna miente.",
    ca: 15,
    pv: "13d8+26",
    velocidad: "9 m",
    atributos: "FUE 10 DES 14 CON 14 INT 18 SAB 20 CAR 16",
    ataques: ["Tijeras de hueso: +8, 2d6+4 cortante", "Hilo cortante: +8, 1d8+4 cortante a 6 m"],
    rasgos: [
      "Ve el futuro: empieza el combate con 2 presagios (d20 tirados de antemano) que puede usar en lugar de cualquier tirada",
      "Hilo de la vida: ve la longitud del hilo de cada criatura cercana (sabe si morirá pronto)",
      "No miente en su oficio: lo que profetiza sucede, pero con trampa si se le aprieta",
      "Vulnerable a quien rompe su telar: sin su hilo, pierde sus presagios",
    ],
    habilidades: [
      { nombre: "Cortar el hilo", descripcion: "Mide y corta el hilo de un objetivo a 18 m.", salvacion: "sab", cd: 16, dano: "6d8", tipo_dano: "psíquico", mitad_si_exito: true, recarga: 5 },
      { nombre: "Profecía", descripcion: "Anuncia un hecho futuro sobre el objetivo; durante la escena, sus tiradas contrarias son con desventaja.", salvacion: "sab", cd: 16, condicion: "asustado 1 minuto", recarga: 6 },
    ],
    botinItems: [{ id: "ovillo_aviso", probabilidad: 100 }, { id: "tijeras_hueso", probabilidad: 100 }, { id: "telar_moira", probabilidad: 15 }],
    botin: "Un ovillo de hilo (aviso de peligro: cambia de color), tijeras de hueso y un telar que vale un reino a quien sepa leerlo",
  },
  {
    nombre: "Bakunawa",
    condicionadas: [{ cuando: "varada", vulnerabilidades: tipos("fuego") }],
    inmunidadesCondicion: ["envenenado"],
    resistencias: tipos("frío", "eléctrico"),
    inmunidades: tipos("veneno"),
    alias: ["Devoralunas", "Serpiente de la luna"],
    blindaje: ["escamas_naturales"],
    personalidad: ["arrogante"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 5,
    aterrador: 2,
    region: "Solo en el mar: mar abierto frente a la Ciudad-Faro, aguas del estuario de Hollín y cuevas costeras con agua; nunca sale a tierra",
    solo_mar: true,
    traga: { max: 1, dano: "4d6", tipo_dano: "eléctrico", umbral_dentro: 25, umbral_asalto: 50, cd_vomito: 17, cd_escape: 20 },
    descripcion:
      "Una serpiente-dragón marina tan larga como un muelle, de escamas azul pizarra con vetas de plata y una boca donde cabría una barca. Se alza del mar en noches de luna llena, sin soltar nunca el agua, con los ojos fijos en el cielo, y la luz se apaga a su alrededor como una vela tapada con la mano. Las aldeas de la costa dicen que se come la luna y que la devuelve cuando oye ruido.",
    ca: 20,
    pv: "20d20+100",
    velocidad: "0 m en tierra, nadar 24 m",
    atributos: "FUE 28 DES 12 CON 26 INT 14 SAB 16 CAR 20",
    ataques: [
      "Mordisco devastador: +14, 3d10+9 perforante; agarrado (FUE CD 19 para zafarse); si ya lo tenía agarrado, puede tragarlo (ver Tragar)",
      "Coletazo (x2): +14, 3d8+9 contundente; derribado (FUE CD 19)",
    ],
    rasgos: [
      "Origen (secreto del DM, PROPUESTA a confirmar): una serpiente-dragón del mar que, en la época de los dioses, se tragó la luna de una noche y la escupió medio muerta; desde entonces la persigue en cada luna llena y, si la lleva a la boca, esa noche no hay luz en la costa. Las aldeas de la costa la espantan con ruido (ollas, gongs, cuernos) para que la suelte",
      "Ataque múltiple (2): un Mordisco y un Coletazo, o dos Coletazos",
      "Escamas de mar profundo: el filo y la punta resbalan (blindaje escamas); inmune al veneno y a la condición envenenado, al ahogamiento y a todo efecto de marea, corriente o empuje de agua; resistencia al frío y al daño eléctrico; vulnerable al fuego solo mientras esté fuera del agua, algo que ella nunca hace por su voluntad (solo si la varan o la encallan a la fuerza)",
      "Gargantuana: ocupa 6 casillas de lado; no puede ser derribada ni agarrada por nada menor que ella, y arrolla a quien se interponga en su camino por el agua o por la orilla a su alcance (FUE CD 19 o derribado)",
      "Anfibia: nada a 24 m y respira aire y agua; no vuela (se alza sobre el agua, pero no se sostiene lejos de ella). SOLO EN EL MAR: nunca sale a tierra (0 m en tierra, sin presencia fuera del agua); ataca naves, y la costa solo a pocos metros de la orilla (el DM la mantiene en el agua: agua {accion: entrar}); quien esté en tierra firme lejos de la orilla no puede ser alcanzado salvo por el Aliento de marea",
      "Eclipse del Bakunawa: mientras dure su oscuridad (ver habilidades), la luz de la luna y de las antorchas no mágicas no llega a más de 3 m: desventaja en ataques y pruebas por vista de quien no tenga visión mágica, y la Bakunawa los ve a todos (sentido de la luna a 36 m). Se rompe con ruido estruendoso y sostenido (gongs, campanas, cuernos, ollas, o un conjuro de trueno): al final de cada asalto de estruendo, 1d6; con 5-6 la luna vuelve",
      "Se sumerge para huir: la primera vez que cae a la mitad de sus PV (o menos) estando a menos de 36 m del agua profunda, se zambulle como reacción y se aleja sin provocar; queda fuera de alcance bajo el agua hasta el final del siguiente asalto y reaparece 1d4 asaltos después, desde otro lado, o se aleja del lugar hasta la siguiente luna llena (retirada táctica; si lleva a alguien dentro, lo escupe antes). No recupera PV al sumergirse",
      "3 acciones legendarias por ronda (Coletazo de marea: un Coletazo; Sumergirse y reaparecer: moverse hasta 12 m a nado sin provocar; Rugido de la luna: SAB CD 19 o asustado hasta el fin de su siguiente turno)",
      "Resistencia legendaria (2/día): puede convertir una salvación fallada en éxito",
      "TRAGADO (reglas que aplica el programa): solo una criatura Grande o menor a la vez, y solo si ya la tiene agarrada (habilidad Tragar, FUE CD 19, la misma del agarre). Dentro: cegada y retenida, con cobertura total (nadie de fuera puede atacarla ni alcanzarla con áreas; ella solo puede atacar a la Bakunawa, cuerpo a cuerpo con arma cortante o perforante, o con un conjuro). Al empezar su turno sufre 4d6 de daño eléctrico (el daño de dentro nunca mata de golpe; si cae a 0 PV queda inconsciente dentro y sigue sufriéndolo). ESCAPES: (1) DESDE DENTRO: si le causa 25 o más de daño a la Bakunawa en un solo turno suyo, la Bakunawa hace una salvación de CON (+8, sin Resistencia legendaria) CD 17 o la vomita; (2) ABRIRSE PASO: como acción, prueba de Atletismo o Acrobacias CD 20 (maniobra escapar) y sale por la garganta; (3) AYUDA DE FUERA: los aliados no pueden alcanzarla, pero cada daño que reciba la Bakunawa cuenta: si en un mismo asalto recibe 50 o más en total (de fuera y de dentro), hace esa misma salvación (una sola vez por asalto); (4) al morir, o al sumergirse en su retirada táctica, escupe a los tragados antes. Quien sale cae derribado a 3 m de la Bakunawa",
      "Resaca (reacción, 2/combate): cuando un ataque cuerpo a cuerpo la impacta, retrocede en el agua y el atacante, si está en el agua o a su borde, es arrastrado 3 m hacia ella (FUE CD 19 o derribado)",
    ],
    habilidades: [
      {
        nombre: "Eclipse del Bakunawa",
        magica: true,
        descripcion:
          "Se traga la luz: una esfera de oscuridad mágica de 36 m de radio centrada en ella, que dura 1 minuto (10 asaltos) o hasta que un ruido estruendoso la rompa. Quien esté dentro y no vea con magia tiene desventaja en los ataques y las pruebas que dependan de la vista (un conjuro de luz de nivel 3 o más la disipa en su área). Sin salvación; el DM aplica la condición a quien esté dentro.",
        condicion: "bajo el eclipse (oscuridad mágica: desventaja en ataques y pruebas que dependan de la vista; solo sin visión mágica)",
        recarga: 6,
      },
      {
        nombre: "Rugido de la luna",
        presencia: true,
        descripcion:
          "Acción legendaria: un rugido que viene de todo el cielo a la vez. Todos los que lo oigan a 36 m hacen una salvación de SAB; quien falla queda asustado hasta el final de su siguiente turno (desventaja en pruebas y ataques mientras la vea). Quien no puede sentir miedo no tira.",
        salvacion: "sab",
        cd: 19,
        condicion: "asustado hasta el final de su siguiente turno",
      },
      {
        nombre: "Aliento de marea",
        descripcion:
          "Línea de agua a presión de 27 m de largo y 3 m de ancho: empuja y ahoga. Quien falla es arrojado al agua (o, en tierra, arrastrado 9 m); si el DM lo arrastra al mar, agua {accion: sumergir} y a contar el aire (ver reglas de agua). Quien está en la ruta y tiene éxito solo sufre la mitad y no es derribado.",
        salvacion: "fue",
        cd: 20,
        dano: "10d8",
        tipo_dano: "contundente",
        mitad_si_exito: true,
        condicion: "derribado (arrojado por la marea)",
        recarga: 5,
      },
      {
        nombre: "Tragar",
        descripcion:
          "Solo contra UNA criatura Grande o menor que ya tenga agarrada y mientras no tenga a nadie dentro: salvación de FUE; si falla, se la traga y queda tragada (cegada, retenida, con cobertura total) hasta que escape (ver el rasgo TRAGADO: daño eléctrico 4d6 al empezar su turno, que nunca mata de golpe; se sale con 25 de daño desde dentro en un turno, con Atletismo o Acrobacias CD 20, por la presión de los aliados o porque la Bakunawa muera o se sumerja). Pasa la habilidad con un solo objetivo: el programa aplica el estado y el daño.",
        salvacion: "fue",
        cd: 19,
        recarga: 5,
      },
    ],
    botinItems: [{ id: "escamas_mar_profundo", probabilidad: 100 }, { id: "perla_luna", probabilidad: 100 }, { id: "luna_recuperada", probabilidad: 100 }],
    botin:
      "Escamas de mar profundo (valen un tesoro a un armero), perlas de luna (1d4, PROPUESTA a confirmar: esferas de plata pálida que dan luz tenue como la luna llena durante una noche y se apagan al alba) y, si se la mata, la luna recuperada: un fragmento helado que alumbra sin calor y brilla más cuanta más oscuridad haya",
  },
  {
    nombre: "Gusano de arena",
    alias: ["Devoradunas", "Gusano de las dunas"],
    resistencias: tipos("fuego"),
    inmunidades: tipos("veneno"),
    vulnerabilidades: tipos("trueno"),
    inmunidadesCondicion: ["cegado"],
    blindaje: ["escamas_naturales"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 4,
    aterrador: 1,
    region: "Solo en Zhal (el Califato): las Dunas de huesos y los desiertos de arena; nunca fuera de ellos",
    traga: { max: 1, dano: "3d6", tipo_dano: "ácido", umbral_dentro: 20, umbral_asalto: 40, cd_vomito: 15, cd_escape: 17 },
    descripcion:
      "Un gusano Gargantuano del color de la arena, largo como una galera y grueso como un carro, sin ojos ni cara: solo una boca redonda llena de dientes en círculo y un lomo de placas de sílice que rascan como una lima. Vive bajo las dunas y siente a quien camina por las vibraciones; la gente de las caravanas camina sin ritmo por la arena blanda y deja los camellos atados lejos. Dicen que las Dunas de huesos se llaman así por él.",
    ca: 16,
    pv: "14d20+42",
    velocidad: "9 m, excavar 9 m",
    atributos: "FUE 24 DES 8 CON 20 INT 2 SAB 12 CAR 4",
    ataques: [
      "Mordisco de dientes en círculo: +10, 3d10+7 perforante; agarrado (FUE CD 17 para zafarse); si ya lo tenía agarrado, puede tragarlo (ver Tragar)",
      "Cola barredora (x2 por asalto en vez del mordisco, o uno de cada): +10, 2d10+7 contundente",
    ],
    rasgos: [
      "Origen (secreto del DM, PROPUESTA a confirmar): un gusano de los mares de arena que ya reptaba por Zhal antes de que el suelo se hiciera sal; la sal le escuece, pero ha aprendido a vivir con ella y a comerse a las caravanas que cruzan sus dunas. Las aduanas del califa trazan las rutas de sal lejos de sus madrigueras",
      "Ataque múltiple (2): un Mordisco y una Cola barredora, o dos Colas barredoras",
      "Gargantuano: ocupa 6 casillas de lado; no puede ser derribado ni agarrado por nada menor que él, y arrolla a quien se interponga en su camino (FUE CD 17 o derribado)",
      "Sin ojos, ve por vibraciones: sentido sísmico a 36 m (percibe a todo el que pise o toque el suelo, sin necesidad de luz; de día y de noche actúa igual); no ve a quien vuela, flota o está sobre roca firme. Inmune a la condición cegado",
      "Emboscada de arena: oculto bajo las dunas, no se le ve hasta que ataca (Percepción CD 20 para notar la arena que se mueve); en su primer asalto de combate, si no lo notaron, tiene ventaja en el ataque y los sorprendidos no pueden actuar en la primera ronda",
      "Excava: se sumerge en la arena a 9 m por asalto sin dejar túnel y reaparece donde quiere; en roca firme o con agua bajo los pies no puede excavar",
      "Placas de sílice: el filo y la punta resbalan (blindaje escamas); inmune al veneno; resistencia al fuego (la arena y el vidrio lo apagan); vulnerable al daño de trueno (el ruido estruendoso lo desorienta y ataca con desventaja hasta el final de su siguiente turno)",
      "TRAGADO (reglas que aplica el programa): solo una criatura Grande o menor a la vez, y solo si ya la tiene agarrada (habilidad Tragar, FUE CD 17, la misma del agarre). Dentro: cegada y retenida, con cobertura total, y recibe 3d6 de ácido al empezar su turno; NO mata por sí solo. Sale por una de tres vías de escape: lo que le haga quien está dentro (20 o más en un turno) o la presión de fuera (40 en un asalto) le obliga a una salvación de CON (CD 15) y, si falla, lo escupe; abrirse paso (Atletismo o Acrobacias CD 17), o que el gusano caiga o se hunda en la arena",
    ],
    habilidades: [
      {
        nombre: "Emboscada de arena",
        descripcion:
          "Sale de la arena bajo los pies del grupo y ataca por sorpresa a una zona de 6 m de lado: quien falla la salvación de DES recibe el daño y queda derribado, y el gusano emerge ya con el combate empezado. Una vez por combate, solo si estaba oculto.",
        salvacion: "des",
        cd: 17,
        dano: "4d10",
        tipo_dano: "contundente",
        mitad_si_exito: true,
        condicion: "derribado (la arena cede bajo los pies)",
      },
      {
        nombre: "Tragar",
        descripcion:
          "Solo contra UNA criatura Grande o menor que ya tenga agarrada y mientras no tenga a nadie dentro: salvación de FUE; si falla, se la traga y queda tragada (cegada, retenida, con cobertura total) hasta que escape (ver el rasgo TRAGADO: 3d6 de ácido al empezar su turno; no mata por sí solo). Si ya tenía dentro a alguien, no puede.",
        salvacion: "fue",
        cd: 17,
        recarga: 5,
      },
      {
        nombre: "Cola barredora",
        descripcion:
          "Barre una línea de 9 m de largo y 3 m de ancho con la cola: quien falla la salvación de DES recibe el daño y cae derribado; quien la supera, solo la mitad.",
        salvacion: "des",
        cd: 17,
        dano: "3d10",
        tipo_dano: "contundente",
        mitad_si_exito: true,
        condicion: "derribado (barrido por la cola)",
        recarga: 5,
      },
      {
        nombre: "Temblor",
        descripcion:
          "Golpea el suelo y la duna tiembla en 9 m a la redonda: quien está en pie sobre arena suelta o tierra y falla la salvación de FUE cae derribado; quien ya está en el suelo, no sufre más. No afecta a quien vuela ni a quien está sobre roca firme.",
        salvacion: "fue",
        cd: 17,
        condicion: "derribado (el suelo tiembla)",
        recarga: 6,
      },
    ],
    botinItems: [{ id: "diente_gusano", probabilidad: 80 }, { id: "placa_silice", probabilidad: 70 }, { id: "glandula_acido", probabilidad: 50 }],
    botin:
      "Dientes de gusano (los talladores del Califato los pagan bien), placas de sílice de su lomo y, con cuidado, una glándula de ácido (se rompe en la mano de quien la extrae mal)",
  },
  {
    nombre: "Falsa hidra",
    alias: ["Pseudohidra"],
    resistencias: tipos("veneno"),
    vulnerabilidades: tipos("frío"),
    blindaje: ["pellejo"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 3,
    region: "Ciénagas de Hollín, lagos negros y los ríos lentos; también bajo el suelo: subterráneos, alcantarillas, sótanos y bodegas con agua",
    cabezas: { max: 4, umbral: 12 },
    aterrador: true,
    canto: true,
    descripcion:
      "Un cuerpo largo de serpiente de agua, verdinegro y cubierto de limo, del que salen cuatro cuellos con cuatro cabezas chatas que se miran entre sí y silban a destiempo. Parece una Hidra, y por eso los aldeanos de las ciénagas la llaman Hidra y le atribuyen cien mitos; pero es más pequeña y más lenta, y a quien le corta una cabeza no le nace otra. Espera bajo el agua negra, con solo los ojos fuera, y se enrosca a lo que pasa por la orilla. Y canta: un canto lento que se oye sin saber de dónde, y que borra de la cabeza lo que se ve. Los aldeanos de Hollín cuentan «desapariciones sin nadie que las llore»: gente que se va al agua y de la que nadie se acuerda, ni su casa ni su nombre. Da miedo de verdad cuando calla: cuatro cabezas que se mueven a la vez sin mirar al mismo sitio, el agua que se agita sin que se vea el cuerpo y siseos que vienen de varias direcciones hacen que hasta los veteranos duden.",
    ca: 13,
    pv: "8d10+24",
    velocidad: "6 m, nadar 9 m, trepar 6 m",
    atributos: "FUE 17 DES 12 CON 16 INT 2 SAB 10 CAR 5",
    ataques: ["Cabezas (x4): +5, 1d6+3 perforante cada una (un ataque por cabeza viva; una puede ser Constricción)"],
    rasgos: [
      "Origen (secreto del DM, PROPUESTA a confirmar): un reptil de agua que nunca fue de la estirpe de la Hidra (su parecido es de forma, no de sangre); lo sobrenatural de esta criatura es solo su CANTO, que borra la memoria de quien lo oye. Todo lo que cuentan de la Hidra de las ciénagas (cabezas que se duplican, fuego que sella cuellos, colmillos mágicos) es mito aplicado a esta bestia; la Hidra verdadera existe, es otra y vive más al fondo",
      "Ataque múltiple (4): una mordedura por cabeza viva; cada cabeza que pierde le quita un ataque por asalto",
      "Cabezas cortables: empieza con cuatro cabezas (las hay de tres y de cinco: el DM resta o suma una cabeza, un ataque y 10 PV). Cada cabeza cortada o destruida le quita un ataque por asalto PARA SIEMPRE: un crítico a cualquier cabeza, o 12 o más de daño de un solo golpe apuntado a una cabeza (apuntar «cabeza», −4 a atacar). El programa lleva la cuenta en atacar. Con la última cabeza cortada ya no puede atacar",
      "Solo su canto es sobrenatural: no le vuelven a crecer las cabezas cortadas (ni dos más, ni una), no se cura sola ni resiste el fuego ni el ácido, y no tiene aliento ni más magia que el canto; sellar los cuellos con fuego no cambia nada (a diferencia de la Hidra verdadera)",
      "Más lenta y más frágil que la Hidra: pellejo grueso en lugar de escamas, 6 m por asalto en tierra, nada 9 m y trepa 6 m; anfibia, respira aire y agua",
      "Resistencia al veneno (vive de su propia ponzoña); vulnerable al daño de frío (es de sangre fría: el frío la deja lenta y torpe)",
      "Presencia aterradora: al verla por primera vez, y sobre todo cuando calla el canto (cabezas que se mueven a la vez, el agua que se agita, siseos desde varias direcciones) cada aventurero que la percibe hace una salvación de SAB CD 13 o queda asustado 1 minuto (ver la habilidad; quien está bajo el canto no la percibe); además cuenta como rival terrible para los nervios (presión al atacarla) aunque sea de peligro 3. Quien no puede sentir miedo no la sufre, y los de carácter arrogante, temerario o fanático no se achantan",
      "CANTO DE OLVIDO (reglas que aplica el programa; ver canto.ts): mientras canta (casi siempre), en 36 m a la redonda quien lo OYE hace una salvación de SAB CD 13 con la habilidad Canto de olvido; quien falla queda «bajo el canto»: no la percibe ni sabe que existe, aunque la tenga delante (no la puede designar como objetivo, no siente miedo de ella ni acumula presión; el DM lo narra sin mencionarla), y si ella devora a alguien (Devorar), olvida que esa persona existió. Los sordos, quienes llevan los oídos tapados (tapones de cera, tela) y los que están fuera del alcance NO se ven afectados. Repite la salvación (con ventaja) al empezar el asalto si deja de oírlo, y una vez por hora o escena si sigue oyéndolo; tapar los oídos, la sordera, alejarse o romper el canto devuelven la conciencia y la memoria (el DM narra el horror de recordar)",
      "SILENCIO DEL FESTÍN: solo calla para alimentarse o cazar en momentos clave (habilidad Silencio del festín, 1-2 asaltos, recarga 6): quien estaba bajo el canto despierta de golpe y VE lo que está pasando; entonces entra el TERROR (presión máxima: salvación de SAB o asustado; los de carácter sin terror, con ventaja) y ella muerde, constriñe y devora con ventaja y emboscada. Luego retoma el canto y el ciclo se repite: quien vuelve a fallar la salvación olvida lo vivido",
      "Emboscada en el agua: oculta bajo el agua negra con solo los ojos fuera (Percepción CD 14 para notarla; también bajo el suelo: el barro y el agua de subterráneos, sótanos y alcantarillas la ocultan igual); en su primer asalto de combate, si no la notaron, ataca con ventaja y los sorprendidos no pueden actuar en la primera ronda; fuera del agua pierde esa ventaja",
      "Constrictora: con una cabeza que acierta puede enroscarse al objetivo (ver Constricción); quien está agarrado no se mueve y puede ser arrastrado al agua",
    ],
    habilidades: [
      {
        nombre: "Canto de olvido",
        descripcion:
          "Canta (alcance 36 m, solo a quien lo oye): salvación de SAB de cada oyente; quien falla queda bajo el canto (no la percibe ni sabe que existe, y olvida a quien ella devore); quien la supera sí la percibe. No afecta a sordos, a quien lleva los oídos tapados ni a quien está fuera del alcance. Es un aura continua: se resuelve al entrar en el alcance, al empezar el canto o cuando cambia, y de nuevo una vez por hora o escena.",
        salvacion: "sab",
        cd: 13,
        condicion: "bajo el canto",
        magica: true,
      },
      {
        nombre: "Silencio del festín",
        descripcion:
          "Deja de cantar 1-2 asaltos para alimentarse o cazar en un momento clave: todos los que estaban bajo el canto despiertan de golpe y ven lo que pasa (salvación de SAB CD 13 o asustado 1 minuto; sin terror, con ventaja). Ella muerde, constriñe y devora con ventaja. Después retoma el canto.",
        recarga: 6,
      },
      {
        nombre: "Devorar",
        descripcion:
          "Devora a una víctima ya incapacitada, tragada o muerta (no a quien aún pelea): desaparece, y quienes estaban bajo el canto olvidan que esa persona existió. Los que no lo oían lo han visto todo.",
      },
      {
        nombre: "Presencia aterradora",
        presencia: true,
        descripcion:
          "Al verla por primera vez en el encuentro (las cabezas que se mueven a la vez, el agua que se agita, los siseos desde varias direcciones): cada aventurero que la ve hace una salvación de SAB; quien falla queda asustado 1 minuto (desventaja en pruebas y ataques mientras la vea); quien la supera es inmune a su presencia el resto del encuentro. Quien no puede sentir miedo no tira. No es magia ni aliento: es el miedo a lo que se mueve en el agua.",
        salvacion: "sab",
        cd: 13,
        condicion: "asustado 1 minuto",
      },
      {
        nombre: "Constricción",
        descripcion:
          "Una cabeza se enrosca al cuello o al torso de un objetivo Mediano o menor que ya ha mordido: salvación de FUE; si falla, queda agarrado (FUE CD 13 para zafarse) y sufre el daño; mientras lo tenga agarrado, sus mordiscos contra él son con ventaja. Quien está agarrado puede ser arrastrado al agua (ver la regla de ahogarse).",
        salvacion: "fue",
        cd: 13,
        dano: "2d6",
        tipo_dano: "contundente",
        condicion: "agarrado (FUE CD 13 para zafarse)",
        recarga: 5,
      },
      {
        nombre: "Mordisco de cieno",
        descripcion:
          "Una cabeza muerde con colmillos untados de baba de pantano: ponzoña suave, nada que se parezca al veneno de la Hidra. Quien falla la salvación de CON recibe el daño de veneno y queda envenenado (desventaja en ataques y pruebas) hasta que acabe el combate; quien la supera, solo la mitad y sin estado.",
        salvacion: "con",
        cd: 13,
        dano: "2d6",
        tipo_dano: "veneno",
        mitad_si_exito: true,
        condicion: "envenenado",
        recarga: 5,
      },
    ],
    botinItems: [{ id: "colmillo_falsa_hidra", probabilidad: 80 }, { id: "piel_pantano", probabilidad: 70 }, { id: "hiel_cabeza", probabilidad: 45 }],
    botin:
      "Colmillos de falsa hidra (los boticarios los pagan menos que los de la Hidra verdadera, pero los pagan), piel de pantano (un curtidor la compra) y, de cada cabeza, una hiel de cabeza (un boticario la paga; se rompe en la mano de quien la extrae mal)",
  },
  // ------------------------------------------------------------ jefes
  {
    nombre: "Vaskar, el Lobo del Eclipse",
    alias: ["Vaskar", "El Lobo del Eclipse"],
    personalidad: ["temerario"],
    temple: "bestia",
    categoria: "jefe",
    peligro: 5,
    region: "Corazón del Bosque de Velo Rojo",
    descripcion: "El primer Varg, padre de la maldición. Antes fue un hombre de la época de los dioses; hoy, un lobo del tamaño de un carro, con la luna muerta en los ojos.",
    trasfondo: {
      origen:
        "En la época de los dioses, Vaskar era un hombre que practicaba magia negra: traicionero y de malas intenciones. Quería la vida eterna: preparó un ritual para robar la esencia de Kashi, el dios de la luna, a través de uno de sus hijos, y usarla para alargar su vida. Para ello cazó un lobo (hijo de Kashi) y quiso usar sus dientes. Kashi, que ya conocía sus intenciones y supo cómo había matado a su hijo, aprovechó que Vaskar se quedó dormido bajo la luz de la luna y lo maldijo: lo convirtió en lobo para la eternidad (su vida eterna se cumplió como castigo). No llegó a tomar nada de la esencia de Kashi, y los dientes del ritual nunca le sirvieron: lo que quiso robar le costó la forma humana. De esa maldición nace la Maldición del Lobo que marca a los Varg, que son sus «hijos»: la maldición se transmite por su mordedura y por su Aullido del Eclipse. Por dentro sigue siendo el hombre: conserva su astucia, su vileza y su magia negra; es un lobo que piensa, miente, negocia y traiciona. Kashi murió con los demás dioses (hace 99 años), así que nadie puede levantar la maldición. Por eso Vaskar busca un objeto de verdadero poder de Kashi que cree que la romperá. Su cubil es el Bosque de Velo Rojo porque allí se rumorea que se encuentran objetos mágicos, pero todos los que se rumorean allí son rumores o señuelos. Solo existe UNA reliquia de Kashi: la FALANGE DE KASHI, la falange del dedo anular del dios, que simbolizaba su unión con los seres de la luna, como los lobos. No hay más. La Falange NO tiene poder para romper nada (tampoco la maldición): Vaskar solo cree que lo libera, y se equivoca. Da un bonus para pelear contra los Varg (+2 a ataque y daño y ventaja en las salvaciones contra el Aullido del Eclipse y la furia de la luna de los Varg) y la capacidad de teletransportarse, en las noches de luna llena, a todos los lugares a donde llegue la luz de la luna (una vez por noche de luna llena, al aire libre o donde entre luz por un hueco, con lo que lleve puesto). Solo la puede usar un HUMANO y solo bajo la LUNA LLENA, y Vaskar NO puede salir en luna llena. Desde que está maldito, sus sentidos no pueden detectarla, y quien la lleve es invisible a ellos (no lo huele ni lo detecta, aunque pueda deducirlo por lo que haga el portador); puede que ya ni esté en el Velo Rojo. Como solo un humano puede usarla, Vaskar necesita manos humanas ajenas que la busquen por él: engaña, chantajea o recluta a aventureros, saqueadores o Varg humanos, y deja señuelos y rumores que atraen buscadores. Los saqueadores y la Inquisición siguen esos mismos rumores del Velo Rojo y chocan entre sí y con los Varg.",
      enemigos:
        "El primer Inquisidor (el Juez Sin Ojos): lo odia por su uso de la magia negra y por la ofensa a los dioses. Es una enemistad que viene de la época de los dioses. El Juez llegó tarde a juzgarlo (la maldición de Kashi se le adelantó) y Kashi le retiró su favor por eso. Aliados: Varg que lo veneran, bestias del Velo Rojo y cualquiera a quien prometa curarlo. Kuru lo tendría en su lista de leyendas.",
      abierto: ["¿Dónde está la Falange de Kashi ahora, y quién la tiene? (lo resuelve la misión semilla de abajo, aprobada)"],
      pistas: [
        "Leyendas de Varg sobre «el hombre que mató al hijo de la luna» y el nombre de Kashi, el dios de la luna",
        "Un colmillo de lobo marcado con símbolos de magia negra, o un grimorio con sangre de lobo",
        "Los archivos de la Inquisición hablan de un condenado sin ejecutar «de antes de la Caída»",
        "Los Varg que se transforman bajo su Aullido murmuran palabras en una lengua antigua que no conocen",
        "Rumores y cebos sobre «objetos mágicos» en el Velo Rojo que nadie ha encontrado nunca",
        "Un relicario con un hueso de dedo que brilla bajo la luna llena, y noches en que alguien «aparece» donde llega la luz de la luna",
      ],
      mision: {
        nombre: "El hueso que brilla con la luna",
        estado: "aprobada por el usuario",
        inicio:
          "Mirel, una buhonera humana de las Ciénagas, contrata al grupo en secreto (o les pide ayuda en una posada/mercado) para encontrar «un hueso de dedo que brilla con la luna llena». Les dice que es una reliquia que sanará a su hijo; la verdad: su hijo es un Varg convertido por Vaskar, que lo retiene como rehén hasta que ella le lleve la Falange (necesita manos humanas). Mirel no sabe qué es la reliquia, solo que la quiere el Lobo.",
        nudo:
          "La Falange está en un mercado de Aldenmar (el Mercado nocturno o un puesto de «huesos de dioses», que circulan como reliquias): la tiene Odrec, un vendedor de huesos que la usa como amuleto sin saber lo que es; en las lunas llenas ha aparecido en sitios imposibles y cree que es suerte. El grupo la encuentra, pero la Inquisición de la Llama Gris (capitana Veyra) ha notado una reliquia divina por orden del Juez, y los saqueadores y Kuru siguen los mismos rumores: todos van a por Odrec. Y alguien del grupo (humano) puede usarla en luna llena.",
        desenlaces: [
          "Se la dan a Vaskar (en una noche que no sea de luna llena): la Falange no puede romper su maldición (no tiene poder para romper nada, y él ni siquiera puede usarla: solo un humano, y bajo la luna llena, noche en la que no puede salir). Vaskar es un traidor: puede cumplir su trato y liberar a Mirel y a su hijo, o romperlo. Lo que hace al comprobar que se equivocó queda a tu criterio (propuesta: se hunde en la furia y la desesperación y persigue a quien se la dio, o a Kashi en sus últimos rastros)",
          "Se quedan con la Falange: bonus contra Varg y teletransporte en luna llena, pero Vaskar y los Varg los cazan, y el Juez siente la reliquia: arco nuevo con la Inquisición",
          "Se la entregan al Juez en la catedral hundida: el Juez la custodia (se pierde su uso) y puede dar un favor o su Rayo de luz solar primigenia; Vaskar los marca como enemigos",
          "La destruyen: nadie más podrá usarla, Vaskar se hunde en la desesperación y Mirel pierde a su hijo",
        ],
        pnjs: [
          "Mirel (buhonera humana, chantajeada por Vaskar; quiere salvar a su hijo Varg; miente por miedo)",
          "Odrec (vendedor de huesos de Aldenmar; ignora lo que tiene y se aferra a su «suerte»)",
          "Capitana Veyra (Inquisición de la Llama Gris; sigue el rastro de lo divino que siente el Juez)",
          "Kuru (cazador de leyendas; la Falange es una pieza de caza si alguien la porta)",
          "Un Varg emisario de Vaskar que vigila a Mirel desde las sombras",
        ],
        ganchos: [
          "En Aldenmar: el grupo conoce a Mirel en una posada del puerto, o un Varg herido pide ayuda",
          "En el Velo Rojo: un Varg moribundo que les pide llevar un mensaje a Mirel",
          "Desde la Compañía del Cuervo: un encargo de escolta que en realidad lleva a Mirel hacia Aldenmar",
          "Por el Juez: un inquisidor les pregunta si han visto «un hueso que brilla»",
        ],
      },
    },
    ca: 17,
    pv: "200",
    velocidad: "15 m",
    atributos: "FUE 24 DES 18 CON 22 INT 14 SAB 16 CAR 18",
    ataques: ["Mordisco: +12, 3d10+7 perforante", "Garras (x2): +12, 2d8+7 cortante"],
    rasgos: ["Regeneración 15 por turno salvo plata o fuego", "3 acciones legendarias por ronda (Garra, Moverse sin provocar, Aullido corto)", "Resistencia legendaria (3/día): puede convertir una salvación fallada en éxito"],
    habilidades: [
      { nombre: "Desgarrar la garganta", descripcion: "Contra un objetivo derribado o apresado.", salvacion: "con", cd: 18, dano: "6d10", tipo_dano: "perforante", muerte_si_falla_por: 0, sangrante: true },
      { nombre: "Aullido del Eclipse", descripcion: "Todos a 36 m. Un Varg que falle por 5 o más se transforma y lucha a su lado durante 1 minuto.", salvacion: "sab", cd: 17, condicion: "asustado 1 minuto", recarga: 5 },
      { nombre: "Garra", descripcion: "Acción legendaria (1). Un zarpazo: atacar {legendaria: true} con Garras (+12, 2d8+7 cortante)." },
      { nombre: "Moverse sin provocar", descripcion: "Acción legendaria (1). Se mueve hasta 15 m sin provocar ataques de oportunidad." },
      { nombre: "Aullido corto", descripcion: "Acción legendaria (1). Un objetivo a 18 m que lo oiga: asustado hasta el fin de su siguiente turno; sin recarga.", salvacion: "sab", cd: 15, condicion: "asustado (hasta el fin de su siguiente turno)" },
      { nombre: "Rastro de sangre", descripcion: "Acción adicional: marca por olfato a un personaje que haya herido; sus ataques contra él tienen ventaja hasta que lo pierda de vista.", condicion: "marcado por el rastro de sangre del Lobo" },
    ],
    botinItems: [{ id: "piel_lobo_gris", probabilidad: 100 }],
    botin: "Colmillo del Eclipse (reliquia); su piel de lobo gris; el fin de la maldición, quizá",
  },
  {
    nombre: "El Juez Sin Ojos",
    alias: ["El Juez", "Primer Inquisidor"],
    resistencias: tipos("fuego"),
    blindaje: ["loriga", "yelmo", "brigantina", "grebas"], // malla con yelmo, brigantina y grebas: intermedio entre las placas completas (una espada apenas le hacía daño) y la loriga con yelmo (casi sin defensa a nivel 13)
    personalidad: ["calculador"],
    categoria: "jefe",
    peligro: 5,
    region: "Catedral sumergida bajo Aldenmar",
    descripcion: "El primer Inquisidor, hijo del dios del sol Ka'i y de una humana. Se arrancó los ojos cuando quedó atrapado al socorrer a su padre. Aún juzga, y siempre condena.",
    trasfondo: {
      origen:
        "Era hijo de Ka'i, el dios del sol (el dios Solar), y de una humana (la madre no es relevante). Por ser semidiós, los dioses le dieron la habilidad de ver la naturaleza divina y maldita de cada cosa y lo hicieron guardián de sus creaciones y de todo lo divino: así nació el primer Inquisidor. Cuando fue a juzgar a Vaskar por su magia negra y la ofensa a los dioses llegó tarde (Kashi, el dios de la luna, ya lo había maldecido) y Kashi le retiró su favor por eso. Se arrancó los ojos porque quedó atrapado cuando fue a socorrer a su padre: ante la inminente muerte de Ka'i, prefirió sacarse los ojos. Ka'i le recordó su misión y le pidió no flaquear ante el mal: esas fueron sus últimas palabras. Conserva su don sin ojos: su «vista ciega» es ese don, que no depende de los ojos, y sigue viendo la naturaleza divina y maldita de todo. Vive en la catedral hundida bajo Aldenmar porque fue el último lugar donde habló con su padre. La catedral solo guarda sus cosas, el botín que puede dar y los recuerdos de su padre. Fue guardián de lo divino y falló: juzga con una dureza que es expiación. Ka'i es el dios Solar cuyo corazón duerme bajo Kharoth en las Agujas de Vahl; el Juez nunca ha ido a por él (o no puede acercarse): es su herida más honda. La Inquisición de la Llama Gris es su obra: la llama gris es el fuego del sol de su padre, ya apagado y cenizo, y sus inquisidores heredan, sin entenderlo, su misión de guardar lo divino y perseguir la magia negra. Detecta cualquier objeto divino o maldito a gran distancia (como la Falange de Kashi): es muy peligroso para quien lleve uno. Aún juzga, y siempre condena.",
      enemigos:
        "Vaskar, el Lobo del Eclipse: lo odia por su uso de la magia negra y por la ofensa a los dioses. Es una enemistad que viene de la época de los dioses.",
      pistas: [
        "Antiguos grabados de un semidiós de ojos de oro vendado, guardián de los altares",
        "La Inquisición reza a «el Hijo del Sol» y a veces llama a su líder «el Guardián»",
        "Los inquisidores usan vendas en los ojos como penitencia en su honor",
        "Archivos sellados sobre una sentencia que «llegó tarde» y un favor perdido de la luna",
        "En la catedral hundida hay un altar al sol que nunca se ha cubierto de agua",
      ],
    },
    ca: 19,
    pv: "180",
    velocidad: "9 m",
    atributos: "FUE 20 DES 12 CON 18 INT 16 SAB 22 CAR 20",
    ataques: ["Espadón de llama gris (x2): +11, 2d6+5 cortante + 3d6 fuego"],
    regente: {
      titulo: "regente de la Inquisición de la Llama Gris",
      corte: "Gobierna desde la catedral sumergida por sentencias selladas que sus inquisidores cumplen sin preguntar; casi nunca sale: juzga a distancia y envía a sus purificadores.",
      servidores: [
        { nombre: "Inquisidores de la Llama Gris", cuantos: "3-5", nota: "patrulla con antorchas y licencias selladas: ejecutan su sentencia; veteranos, ataque +4, CA 15, 20 PV" },
        { nombre: "Acólitos vendados", cuantos: "4-8", nota: "fanáticos que «ven» por él y repiten sus sentencias en voz alta; ataque +3, CA 11, 11 PV; no se achantan" },
        { nombre: "Sabuesos de ceniza", plantilla: "Lobo de Ceniza", cuantos: "2-4", nota: "lobos que la Inquisición adiestra para rastrear a los condenados" },
      ],
      politica: {
        objetivo: "Imponer la Llama Gris como autoridad suprema de Aldenmar (por encima del Consejo de Ceniza) y erradicar la magia negra, los Varg y los vampiros.",
        medios: [
          "comprar voluntades: cargos, licencias de magia y exenciones a cambio de lealtad; jueces, escribanos y capitanes que le deben el puesto",
          "espiar: confesores, penitentes y «oídos de la Llama» en tabernas y aldeas; inquisidores de incógnito",
          "sabotaje: incautar reliquias, quemar archivos, cerrar licencias, declarar hereje a un rival o incendiar sus sedes",
          "chantaje y propaganda: confesiones forzadas, sentencias públicas y sermones que convierten a un enemigo en demonio",
        ],
        agentes: ["Inquisidores de incógnito", "Escribanos y jueces comprados", "Confesores espías", "Capitana Veyra y su patrulla"],
      },
    },
    rasgos: ["Ciego pero con vista ciega a 36 m: inmune a ilusiones e invisibilidad", "Hijo del sol: resistencia al daño de fuego (su padre es Ka'i, el dios del sol, y empuña la Llama Gris que usa en el Veredicto); no es inmune", "Semidiós: los dioses le dieron la habilidad de ver la naturaleza divina y maldita de cada cosa (reliquias, maldiciones, Ceniza, criaturas sagradas o aberrantes) y de custodiar todo lo divino", "REGENTE: nunca está solo; sus subordinados cumplen sus sentencias lejos de él y, si da la cara, lo rodea su séquito", "3 acciones legendarias por ronda (Dictar sentencia, De rodillas, Paso del juez)", "Réplica de la llama (reacción, 1 vez por sentencia): la primera vez que el sentenciado lo golpea cuerpo a cuerpo, contraataca con atacar {reaccion: true}: +11, 1d8+3 cortante (sin fuego)", "Resistencia legendaria (3/día)"],
    habilidades: [
      { nombre: "Convocar a los suyos", descripcion: "Una campana de la catedral suena y acuden 1d4+1 inquisidores y acólitos por las puertas en la ronda siguiente (aparecer_criatura o pnj)." },
      { nombre: "Veredicto", descripcion: "Señala a un culpable.", salvacion: "sab", cd: 18, dano: "8d10", tipo_dano: "fuego", mitad_si_exito: true, muerte_si_falla_por: 5, recarga: 5 },
      { nombre: "Confesión", descripcion: "Todos a 18 m confiesan su peor pecado en voz alta o arden.", salvacion: "car", cd: 17, dano: "4d10", tipo_dano: "psíquico", condicion: "aturdido 1 asalto", recarga: 5 },
      { nombre: "Dictar sentencia", descripcion: "Acción legendaria (1). Un reo que vea, a 36 m. Si falla queda «sentenciado» 1 min: el Juez y los suyos tienen ventaja contra él y no puede ocultarse. Un reo a la vez. Termina si confiesa (Persuasión o Religión CD 17) o cae el Juez.", salvacion: "sab", cd: 17, condicion: "sentenciado por el Juez (1 min)" },
      { nombre: "De rodillas", descripcion: "Acción legendaria (1). Un objetivo a 18 m, clavado contra el suelo.", salvacion: "fue", cd: 18, dano: "2d8", tipo_dano: "contundente", mitad_si_exito: true, condicion: "aplastado contra el suelo (no se mueve hasta su siguiente turno)" },
      { nombre: "Paso del juez", descripcion: "Acción legendaria (1). Se mueve hasta 9 m sin provocar: su única forma de cerrar distancia." },
      { nombre: "Mirada que expone", descripcion: "Solo contra quien lleve algo divino o maldito (Ceniza 3+, reliquia, maldición, sangre varg o pálida), a 36 m; si nadie cumple, no la uses. Si falla queda «expuesto» hasta el fin del siguiente turno del Juez: ventaja a los ataques contra él y no puede ocultarse.", salvacion: "car", cd: 18, dano: "6d8", tipo_dano: "fuego", mitad_si_exito: true, condicion: "expuesto (hasta el fin del siguiente turno del Juez)", recarga: 5 },
      { nombre: "Ceniza gris", descripcion: "Nube de 6 m de radio a 18 m o menos. Si falla queda cegado hasta el fin del siguiente turno del Juez.", salvacion: "con", cd: 18, dano: "4d8", tipo_dano: "fuego", mitad_si_exito: true, condicion: "cegado (hasta el fin del siguiente turno del Juez)", recarga: 5 },
      { nombre: "Sentencia firme", descripcion: "Fase II, acción adicional, 1/combate: al bajar a 90 PV o menos, una onda de ceniza a 9 m.", salvacion: "des", cd: 17, dano: "3d8", tipo_dano: "fuego", mitad_si_exito: true },
    ],
    botinItems: [{ id: "archivos_inquisicion", probabilidad: 100 }],
    botin: "Espadón de llama gris (encantado); los archivos secretos de la Inquisición; Rayo de luz solar primigenia (reliquia, guardado en la catedral: un rayo del sol de Ka'i; +2 a ataque y daño contra no-muertos y criaturas malditas; ilumina la oscuridad más grande, incluso la mágica, en un radio de 36 m; y acaba con los vampiros que alcanza: quien falla una salvación de CON CD 20 muere, y quien la supera queda a 0 PV y arde. Por eso la regeneración de Ysolde falla «salvo luz solar». Uno por campaña) y los recuerdos de Ka'i que la catedral conserva",
  },
  {
    nombre: "Ysolde, la Reina Pálida",
    alias: ["Ysolde", "La Reina Pálida"],
    personalidad: ["arrogante"],
    inmunidades: tipos("veneno", "necrótico"),
    vulnerabilidades: [...deMaterial("luz solar", "radiante"), ...deMaterial("luz solar primigenia", "radiante")],
    temple: "vampiro",
    categoria: "jefe",
    peligro: 5,
    region: "Castillo de Vel Morhal, en la Marca Hueca",
    descripcion: "Reina de la Corte Pálida, hermosa y antigua, hija de Dracone, el Primus Imperatus, a quien mató para ocupar su trono. Habla con cortesía exquisita mientras te vacía.",
    trasfondo: {
      origen:
        "Es hija de Dracone, el «Primus Imperatus»: el primer regente pálido, que unificó bajo su mando a los pálidos con una mezcla de fuerza y política, y que hoy forman parte de la orden de Ysolde (la Corte Pálida). Dracone se oponía a una idea imperialista por ética: decía que su raza era demasiado civilizada y tenía un potencial tan alto que podría desatar barbarie. Ysolde pensaba que su padre no era lo bastante ambicioso. Después de la Caída, lo mató con su propia mano en un golpe de estado para robarle el trono: tras una fiera pelea, lo mató con su magia, absorbiendo su esencia vital. Su idea imperialista: someter primero la Marca Hueca entera y después Velmora, con Aldenmar como premio. Ella lo llama «imperio»; Dracone lo llamaba «orden». La corona pálida (su botín maldito) era la corona de Dracone y quedó maldita con su muerte a manos de su hija: quien se la pone carga con el parricidio. Quedan leales a Dracone, los «Fieles del Primus»: pálidos que fingen servirla o se esconden en la Marca, que pueden ser aliados o cebo. Los Caballeros de Vel Morhal eran la guardia de honor de Dracone: juraron a Ysolde por obediencia o por miedo, y algunos la odian. Su ataúd reposa en Vel Morhal junto al sepulcro de su padre. Es la enemiga natural del Juez y la Llama Gris: el Rayo de luz solar primigenia es el arma que más teme, lo que explica que su regeneración falle «salvo luz solar». Kuru la tendría en su lista de leyendas.",
      pistas: [
        "Tapices de Vel Morhal con la figura de Dracone cortada o cosida con hilo rojo",
        "Cortesanos pálidos que bajan la voz al nombrar al «Primus»",
        "Un retrato del Primus Imperatus con la cara raspada en una sala cerrada",
        "Una tumba vacía o sellada en las criptas de Vel Morhal",
        "Un noble pálido que dice recordar «cuando la Corte era una familia»",
        "Un pálido anciano que repite que «somos demasiado civilizados para ser imperio»",
      ],
    },
    ca: 18,
    pv: "220",
    velocidad: "12 m, trepar 12 m",
    atributos: "FUE 18 DES 18 CON 18 INT 18 SAB 16 CAR 24",
    ataques: ["Garras: +10, 2d8+4 cortante; apresada (CD 18)", "Mordisco (objetivo apresado): +10, 1d8+4 + 4d10 necrótico; ella recupera lo mismo"],
    regente: {
      titulo: "reina de la Corte Pálida",
      corte: "Reina en Vel Morhal rodeada de cortesanos que le deben la vida (y la muerte); manda por invitaciones, favores y cenas, y nunca se ensucia las manos.",
      servidores: [
        { nombre: "Esbirros de la Corte Pálida", cuantos: "2-4", nota: "sirvientes pálidos, elegantes y rápidos; ataque +5, CA 14, 22 PV; llevan un mensaje o una invitación" },
        { nombre: "Caballeros de Vel Morhal", cuantos: "2-3", nota: "no-muertos con armadura de placas que guardan su castillo y su ataúd; ataque +6, CA 17, 30 PV" },
        { nombre: "Sirvientes de las fosas", plantilla: "Ghul de las fosas", cuantos: "1-2", nota: "ghuls domesticados que limpian lo que la Corte deja" },
        { nombre: "Jauría de la Marca", plantilla: "Hambriento", cuantos: "6-10", nota: "muertos de la Marca que acuden a su llamada cuando necesita multitud (sin cortesía)" },
      ],
      politica: {
        objetivo: "Someter primero la Marca Hueca entera y después Velmora, con Aldenmar como premio.",
        medios: [
          "comprar voluntades: deudas de sangre, invitaciones, favores y un título a quien se arrodille; nobles y capitanes que le deben la vida (o la no-muerte)",
          "espiar: cortesanos pálidos infiltrados, sirvientes y huéspedes que informan; ojos en las cortes de otros",
          "sabotaje: cortar rutas y suministros, apagar hogueras de la Inquisición, envenenar a un rival o difundir la Podre en una ciudad enemiga",
          "seducción y hechizo (Mirada de la Reina): convertir a un notable en su títere; cenas que acaban en servidumbre",
        ],
        agentes: ["Cortesanos pálidos infiltrados", "Nobles endeudados", "Esbirros de la Corte con una invitación", "Fieles del Primus que fingen servirla"],
      },
    },
    rasgos: ["No-muerta: inmune al veneno y al necrótico (vive de la vida ajena, y la muerte ya no la toca)", "Regeneración 20 salvo luz solar o agua bendecida con sal", "Teme la luz solar: vulnerable al daño radiante de la luz solar y del Rayo de luz solar primigenia (doble daño)", "Forma de niebla al caer a 0 PV: solo muere si se la estaca en su ataúd", "REGENTE: rodeada de su Corte; envía esbirros e invitaciones a su voluntad y, en persona, nunca llega sola", "2 acciones legendarias por ronda (Paso de niebla, Mirada breve)", "Etiqueta (reacción): si le dirigen una cortesía formal o una invitación, no ataca ese asalto mientras no la rompan; quien la rompe le da ventaja en su siguiente ataque", "Resistencia legendaria (3/día)"],
    habilidades: [
      { nombre: "Convocar a la Corte", descripcion: "Chasquea los dedos y acuden 1d4 esbirros o caballeros por el pasillo más cercano en la ronda siguiente (aparecer_criatura o pnj)." },
      { nombre: "Mirada de la Reina", descripcion: "Un objetivo que la vea.", salvacion: "sab", cd: 19, condicion: "hechizado: la ve como su más querida aliada 1 hora" },
      { nombre: "Vaciar", descripcion: "Bebe hasta el fondo de un objetivo apresado. Quien muere así se levanta al día siguiente como su siervo.", salvacion: "con", cd: 18, dano: "6d10", tipo_dano: "necrótico", sangrante: true, muerte_si_falla_por: 10 },
      { nombre: "Sed de la Corte", descripcion: "Todos a 6 m de ella: el castillo bebe de ellos. Ella recupera la mitad del daño causado (danar_criatura con cantidad negativa).", salvacion: "con", cd: 18, dano: "5d8", tipo_dano: "necrótico", mitad_si_exito: true, recarga: 5 },
      { nombre: "Paso de niebla", descripcion: "Acción legendaria (1). Se mueve hasta 9 m sin provocar, hecha niebla." },
      { nombre: "Mirada breve", descripcion: "Acción legendaria (1). Un objetivo que la vea, a 18 m: hechizado un asalto (más débil que la Mirada de la Reina; sin recarga).", salvacion: "sab", cd: 17, condicion: "hechizado 1 asalto" },
      { nombre: "Orden de la Reina", descripcion: "Fase II (≤110 PV), acción adicional: ya no pide, ordena: acuden 1d4 esbirros o caballeros la ronda siguiente, sin gastar su acción." },
    ],
    botinItems: [{ id: "escrituras_marca", probabilidad: 100 }],
    botin: "La corona pálida (maldita); las escrituras de media Marca",
  },
  {
    nombre: "La Madre de los Hambrientos",
    alias: ["La Madre"],
    inmunidadesCondicion: ["asustado"],
    inmunidades: tipos("veneno", "necrótico"),
    temple: "no-muerto",
    alzado: true,
    categoria: "jefe",
    peligro: 5,
    region: "Una fosa común sin fondo en las Ciénagas de Hollín",
    descripcion: "Una masa de cadáveres cosidos por la Podre, grande como una casa, que pare Hambrientos sin parar.",
    trasfondo: {
      origen:
        "Fue una masa de cadáveres en un antiguo campo de guerra que empezaron a devorarse unos a otros. Ese campo acabó siendo las Ciénagas de Hollín. De aquel festín de muertos nace el hambre que no se sacia, y por eso su cría, los Hambrientos, devora sin fin. Los muertos no descansaron porque a ninguno se le hizo el rito de la sal. Se devoraron entre sí porque no quedaban vivos que comer. DEBILIDAD: la sal y el fuego la dañan, pero solo en grandes cantidades; un poco de sal o una antorcha no basta. Para destruirla de verdad hace falta un arma muy poderosa capaz de aniquilarla hasta el punto de que no pueda regenerarse: un arma que destruya el alma o que combata la Podre: el COLMILLO DE HIERRO (espadón legendario que corta el alma) es esa arma; con él la Madre deja de regenerar y puede ser destruida. El Rayo de luz solar primigenia NO la mata (quizá pueda hacerle daño). REGENERACIÓN: se regenera (10 PV al inicio de su turno); la sal y el fuego la dañan, y basta con la suficiente cantidad de ambos para superar su capacidad regenerativa (más de 10 PV de fuego o sal en una ronda, esparcida a puñados, en carga o en llamas grandes). CUERPO: grande como una casa. EL DIOS HAMBRIENTO: no es un dios real, sino el nombre que los Devotos dan al hambre de la Madre; la veneran como su templo viviente y creen que cada muerto que absorbe es una ofrenda. EL DIOS NUEVO: los Devotos creen que, cuando la fosa absorba bastantes muertos, la Madre parirá un dios que no tendrá hambre porque será todo lo comido; promete a los desesperados que nadie volverá a pasar hambre ni a morir solo, porque entrará en él. Para ser «dios nuevo» necesita almas, no solo carne; por eso los Devotos buscan moribundos y asedios, y un arma que destruya el alma es su peor amenaza. De la guerra del campo solo importa que ocurrió: no hay más historia que contar.",
      abierto: [
        "El Colmillo de Hierro, el arma que puede destruirla, aparece al azar (botín de jefe o donde el DM lo ponga): no tiene paradero fijo.",
      ],
      pistas: [
        "Huesos de armas y armaduras de ejércitos distintos, mezclados y mordidos, bajo el fango de Hollín",
        "Una fosa cuyos muertos nunca recibieron sal, y un olor a carne vieja que ni el fuego quita",
        "Los más viejos de las Ciénagas hablan de «el campo donde los muertos se comieron»",
        "Los Hambrientos mastican incluso metal y cuero de uniformes que nadie reconoce",
      ],
    },
    ca: 15,
    pv: "260",
    velocidad: "6 m",
    atributos: "FUE 22 DES 6 CON 24 INT 8 SAB 14 CAR 3",
    ataques: ["Brazos de la fosa (x3): +10, 2d10+6 contundente; apresado (CD 17)"],
    regente: {
      titulo: "madre y soberana de los Hambrientos",
      corte: "No piensa, pero manda: los muertos de las Ciénagas obedecen su hambre, los ghuls la rodean como hijos mayores y los Devotos del Dios Hambriento le llevan carne y la cuidan como a una diosa.",
      servidores: [
        { nombre: "Hambrientos", plantilla: "Hambriento", cuantos: "5-12", nota: "sus crías: salen en marea, de una sola dirección y sin miedo" },
        { nombre: "Ghuls de las fosas", plantilla: "Ghul de las fosas", cuantos: "1-3", nota: "hijos mayores que guían a la manada y ordenan a los pequeños" },
        { nombre: "Devotos del Dios Hambriento", cuantos: "3-6", nota: "fanáticos que le llevan carne y vigilan sus fosas; ataque +3, CA 11, 11 PV, cuchillos de hueso" },
        { nombre: "Gigante de hueso", plantilla: "Gigante de hueso", cuantos: "1", nota: "cuando la marea necesita algo más grande, un gigante cosido con huesos de la fosa" },
      ],
      politica: {
        objetivo: "Que la Podre y el hambre se extiendan hasta que nazca el dios nuevo: abrir fosas, alimentarlas y que no haya hoguera que las frene.",
        medios: [
          "comprar voluntades a través de los Devotos del Dios Hambriento: sepultureros, enterradores, contrabandistas de Hollín y curas corruptos que miran a otro lado",
          "espiar: devotos en los barrios bajos, ghuls que escuchan en los cementerios",
          "sabotaje: impedir los ritos de sal y fuego para que los muertos se levanten, envenenar pozos con Podre o abrir una fosa nueva bajo una aldea",
          "propaganda: predicadores del hambre, promesas de un dios nuevo a los desesperados",
        ],
        agentes: ["Devotos del Dios Hambriento infiltrados", "Sepultureros sobornados", "Ghuls que guían a la manada", "Contrabandistas de Hollín"],
      },
    },
    rasgos: ["Parto de muertos: al inicio de cada ronda nacen 1d4 Hambrientos (2d4 con ≤130 PV: Parto doble)", "REGENTE: pare y envía a los suyos; sus Hambrientos, ghuls y devotos actúan por ella a distancia y la rodean si se la ataca", "Regeneración 10 al inicio de su turno, salvo que haya recibido más de 10 de fuego o sal en la ronda; el Colmillo de Hierro la anula y permite destruirla","2 acciones legendarias por ronda (Marea, Brazo de la fosa)", "Inmune al veneno y al necrótico, y a la condición asustada"],
    habilidades: [
      { nombre: "Abrazo de la fosa", descripcion: "Contra un objetivo apresado al inicio de su turno: lo hunde en la masa. Quien muere así es absorbido: su cuerpo pasa a formar parte de la Madre.", salvacion: "fue", cd: 17, dano: "4d10", tipo_dano: "contundente", muerte_si_falla_por: 5 },
      { nombre: "Vómito de Podre", descripcion: "Cono de 9 m de carne licuada.", salvacion: "con", cd: 16, dano: "8d8", tipo_dano: "necrótico", mitad_si_exito: true, recarga: 5 },
      { nombre: "Marea", descripcion: "Acción legendaria (1). Hasta 1d4 Hambrientos se mueven y atacan ya, sin gastar su turno (los mueves tú)." },
      { nombre: "Brazo de la fosa", descripcion: "Acción legendaria (1). Un golpe de sus brazos: atacar {legendaria: true} con Brazos de la fosa (+10, 2d10+6)." },
      { nombre: "Hambre ajena", descripcion: "Todos a 18 m sienten el hambre de la fosa: desventaja en pruebas de característica; sin daño. Dura hasta el fin de su siguiente turno.", salvacion: "con", cd: 17, condicion: "debilitado (hambre de la Madre)", recarga: 6 },
    ],
    botinItems: [{ id: "costuras_madre", probabilidad: 100 }, { id: "cera_sepulcro", probabilidad: 100 }, { id: "moneda_antigua", probabilidad: 100 }],
    botin:
      "Corazón de la Fosa (reliquia maldita): órgano negro que late al ritmo de los muertos; una vez al día, quien lo porte ordena a un grupo de Hambrientos que no ataque durante 1 minuto (CON CD 15 o contrae la Podre, cada vez). | Costuras de la Madre: tendón vivo que cierra una herida grave (+4 a tratar_herida), pero deja una marca de Podre en la piel. | Cera de sepulcro (3 frascos): cubierto con ella, un no-muerto no te huele durante 1 hora. | Al morir, los Hambrientos de la zona se desploman en cuestión de horas, y la fosa deja ver lo que se tragó: armas, oro y reliquias de un siglo.",
  },
  {
    nombre: "Khosrau I, el Alma Inmortal",
    alias: ["Califa", "Khosrau", "Khosrau I", "El Califa", "Califa Khosrau", "El Alma Inmortal"],
    soloConCalifa: true,
    personalidad: ["calculador"],
    categoria: "jefe",
    peligro: 5,
    region: "La capital amurallada del Califato zhalsemenida (Zhal): su corte, sus aduanas y sus salinas",
    descripcion: "Khosrau I, «el alma inmortal», califa del Califato zhalsemenida y cabeza pública de su imperio. Sereno y cortés como un monarca que nunca ha tenido que alzar la voz, invoca golems de los elementos, ata djinns a su voluntad y, cuando hace falta, desenvaina.",
    trasfondo: {
      origen:
        "Khosrau I es el califa del Califato zhalsemenida y la cabeza pública de su imperio: su corte manda en las salinas, las aduanas y los monopolios de sal, y avala la esclavitud (que casi nadie nombra en voz alta). Es un INVOCADOR: se vale de golems elementales y controla djinns, y además es hábil con la espada, así que pelea con acero y con invocaciones a la vez. Conoce todos los secretos de los cazadores de brujas «del oficio original» y puede usar sus técnicas como herramientas si hace falta. Como los otros regentes, DELEGA: casi nunca da la cara fuera del Califato; actúa por emisarios con sello, cazadores de brujas, esclavistas, djinns atados y golems. No es enemigo de ningún regente: los usa comercialmente por la sal (el Juez sabe que la sal depende de su relación con él; la Madre de los Hambrientos detesta su imperio por lo que representa, aunque él no le hace la guerra; Ysolde es indiferente pero respeta las habilidades de los cazadores de brujas). Su título, «el alma inmortal», es público; la naturaleza de su inmortalidad es un secreto que aún no está definido (ver PROPUESTO). «Ṣalāḥ ad-Dīn» es su título dinástico: así lo nombran el pueblo y los forasteros; Khosrau es su nombre propio.",
      propuesto: [
        "(PROPUESTA a confirmar) El título «el alma inmortal» lo conoce todo el Califato; qué lo hace inmortal no lo sabe nadie fuera de su círculo, y puede que ni dentro. Hasta que el dueño lo defina, no le des inmunidades, resurrecciones ni un origen: solo el título.",
        "(Decidido por el dueño) Ṣalāḥ ad-Dīn es el TÍTULO DINÁSTICO del califa (el que usa el resto del lore público): el pueblo y los forasteros lo nombran así; Khosrau es su nombre propio. Es la misma persona.",
        "(PROPUESTA a confirmar) Los gusanos de arena de las Dunas de huesos son «agentes» suyos solo en el sentido de que su guardia de caravanas los esquiva y los azuza contra quien cruza sin permiso: no los controla como a los djinns.",
      ],
      abierto: [
        "La naturaleza de su inmortalidad («el alma inmortal»): por definir.",
      ],
      pistas: [
        "Los zhalsemenidas dicen «el alma inmortal» al nombrar al califa, y bajan la voz al hacerlo",
        "Un salvoconducto con el sello del califa que abre cualquier aduana",
        "Un djinn con grilletes de bronce que no se atreve a nombrar a su amo",
        "Un cazador de brujas que reconoce que el califa conoce hasta sus secretos mejor guardados",
      ],
    },
    ca: 18,
    pv: "230",
    velocidad: "9 m",
    atributos: "FUE 16 DES 16 CON 18 INT 22 SAB 18 CAR 22",
    ataques: ["Alfanje damasquinado (x2): +10, 2d8+5 cortante"],
    regente: {
      titulo: "califa del Califato zhalsemenida",
      corte: "Reina desde la capital amurallada sobre una corte que vive de la sal y de las aduanas, y avala la esclavitud. Delega: casi nunca sale del Califato; manda por emisarios con sello, cazadores de brujas, esclavistas y djinns atados, y trata a los otros regentes como clientes de la sal, no como enemigos.",
      servidores: [
        { nombre: "Cazadores de brujas del oficio original", cuantos: "2-3", nota: "rastreadores con shotels ribeteados de plata, látigo y sal; ataque +5, CA 14, 24 PV; él conoce todos sus secretos y puede usar sus técnicas (encuentro «Cazadores de brujas del oficio original»)" },
        { nombre: "Esclavistas de caravana", cuantos: "4-6", nota: "mercaderes de personas con guardias a camello; ataque +4, CA 13, 16 PV; rinden cuentas a su corte (encuentro «Caravana de esclavistas»)" },
        { nombre: "Djinn atado", plantilla: "Djinn", cuantos: "1", nota: "un djinn atado a una lámpara o a un anillo que él posee: cumple sus órdenes al pie de la letra y odia su atadura" },
        { nombre: "Golem de piedra", plantilla: "Golem de piedra", cuantos: "1", nota: "su golem de tierra; los hay de fuego, agua y aire (plantillas «Elemental de fuego», «Elemental de agua», «Elemental de aire»): varía el elemento" },
        { nombre: "Gusano de arena", plantilla: "Gusano de arena", cuantos: "1", nota: "solo dentro del Califato: una bestia de las dunas que su guardia de caravanas esquiva o azuza contra quien cruza sin permiso" },
      ],
      politica: {
        objetivo: "Que la sal siga siendo suya: mantener el monopolio, vender a todos los regentes (a ninguno como enemigo) y que Velmora, las Ciénagas y los puertos dependan del Califato.",
        medios: [
          "comprar voluntades: licencias de sal, rebajas de tasas y créditos a mercaderes, jueces y capitanes que le deben el precio",
          "espiar: factores de sal en los puertos, cazadores de brujas que viajan con el oficio y tratantes que lo ven todo",
          "emisario: embajadas de mercaderes con el sello del Califa, cargamentos de sal escoltados y cazadores de brujas enviados con un encargo",
          "alianza: tratos de sal con regentes y puertos: suministro a cambio de paso y silencio (con ninguno es enemigo)",
          "chantaje: la sal como palanca: encarecer o retener un envío a quien se le pone en contra",
        ],
        agentes: ["Factores de sal con sello del Califa", "Cazadores de brujas del oficio original a sueldo", "Capitanes de aduana comprados", "Esclavistas que rinden cuentas a su corte", "Djinns atados"],
      },
    },
    rasgos: ["REGENTE: casi nunca sale del Califato; sus emisarios, cazadores de brujas, esclavistas y djinns atados cumplen su voluntad y, si da la cara, lo rodea su guardia", "Invocador y espadachín: golems elementales (fuego, agua, tierra y aire) y djinns atados a su voluntad, y un alfanje que maneja con maestría; solo mantiene un golem y un djinn a la vez", "Maestro del oficio original: conoce las técnicas de los cazadores de brujas del Califato (látigo, sal y plata) y las usa como herramientas si hace falta", "2 acciones legendarias por ronda (Tajo del califa, Orden muda)", "Réplica del alfanje (reacción, 1 vez por asalto): la primera vez en el asalto que un atacante a 1,5 m le falla un ataque cuerpo a cuerpo, contraataca con atacar {reaccion: true}: +10, 1d8+5 cortante", "Resistencia legendaria (3/día)"],
    habilidades: [
      { nombre: "Invocar golem elemental", descripcion: "Acción. Hace brotar un golem a 6 m de él; elige el elemento y varíalo (no el mismo dos veces seguidas): fuego → «Elemental de fuego», agua → «Elemental de agua», aire → «Elemental de aire», tierra → «Golem de piedra» (aparecer_criatura con esa plantilla; entra ya a la mitad de sus PV y actúa en su iniciativa). Solo un golem a la vez: invocar otro disuelve el anterior, y se disuelve si Khosrau cae. Obedece sus órdenes mudas.", recarga: 5 },
      { nombre: "Atar a un djinn", descripcion: "Acción, 1 vez por combate. Llama a un djinn atado a una lámpara o a un anillo suyo (aparecer_criatura con plantilla «Djinn»; entra ya a la mitad de sus PV y solo hay uno a la vez): cumple sus órdenes al pie de la letra hasta que el djinn o Khosrau caen, y lo odia en silencio. Si Khosrau cae, el djinn queda libre y no sigue la pelea por él." },
      { nombre: "Ordenar al djinn", descripcion: "Acción adicional, solo con un djinn atado en escena. El djinn usa ya «Deseo torcido» o «Tormenta de arena» (habilidad_criatura con la criatura «Djinn») contra quien Khosrau señale, sin gastar su turno. Sin djinn atado, no se puede usar." },
      { nombre: "Remolino de acero", descripcion: "Acción. Una danza de cortes en torno a él: todos a 3 m.", salvacion: "des", cd: 17, dano: "5d8", tipo_dano: "cortante", mitad_si_exito: true, recarga: 5 },
      { nombre: "Látigo del oficio", descripcion: "Acción adicional. Una técnica de los cazadores de brujas: un látigo con sal que enreda a un objetivo a 6 m. Quien falla queda apresado hasta que se libere (Atletismo o Acrobacias CD 17).", salvacion: "des", cd: 17, condicion: "apresado", recarga: 5 },
      { nombre: "Segundo golem", descripcion: "Fase II (≤115 PV), acción adicional, 1/combate: invoca un segundo golem sin disolver el primero (otro elemento, entra a la mitad de sus PV); desde entonces puede tener dos a la vez." },
      { nombre: "Tajo del califa", descripcion: "Acción legendaria (1). Un tajo: atacar {legendaria: true} con el Alfanje damasquinado (+10, 2d8+5)." },
      { nombre: "Orden muda", descripcion: "Acción legendaria (1). Su golem o su djinn atado se mueve y ataca ya, sin gastar su turno (lo mueves tú)." },
    ],
    botinItems: [{ id: "salvoconducto_aduana", probabilidad: 100 }, { id: "sal_califato", probabilidad: 100 }, { id: "vaso_djinn", probabilidad: 50 }],
    botin: "Un salvoconducto sellado de las aduanas del Califato (abre el paso de las caravanas), frascos de sal del monopolio y, si se atrapa a uno de sus djinns, el vaso o la lámpara que lo ata",
  },
  {
    nombre: "El Que Golpea Bajo la Piedra",
    artes: ["piedra"],
    categoria: "jefe",
    peligro: 5,
    region: "Lo más hondo de Karak-Dûm",
    descripcion: "Lo que despertó bajo la fortaleza enana. Nadie lo ha visto entero: es un gusano, o una boca, o una montaña que tiene hambre.",
    ca: 18,
    pv: "300",
    velocidad: "9 m, excavar 9 m",
    atributos: "FUE 28 DES 7 CON 24 INT 3 SAB 12 CAR 5",
    ataques: ["Mordisco: +13, 4d8+9 perforante"],
    rasgos: ["Sentido sísmico 36 m", "Resistencia legendaria (3/día)"],
    habilidades: [
      { nombre: "Tragar", descripcion: "Tras un mordisco.", salvacion: "des", cd: 19, condicion: "tragado: 6d6 ácido por turno; sale si causa 30 de daño desde dentro en un turno; si muere dentro, no queda cadáver", muerte_si_falla_por: 10 },
      { nombre: "Derrumbe", descripcion: "Golpea el techo de la caverna.", salvacion: "des", cd: 17, dano: "8d10", tipo_dano: "contundente", mitad_si_exito: true, condicion: "enterrado (asfixia en CON asaltos)", recarga: 6 },
    ],
    botinItems: [{ id: "cristal_hondos", probabilidad: 100 }, { id: "mena_viva", probabilidad: 100 }, { id: "planos_fortaleza", probabilidad: 100 }],
    botin:
      "Diente de la Piedra (arma, encantada +2): un colmillo de roca negra largo como un brazo, que se empuña como pica o maza; 2d8 contundente y ignora la mitad del blindaje de piedra y de metal enano. | Cristal de los hondos: resuena con las cavidades; avisa de derrumbes y túneles a 30 m, y una vez al día provoca un derrumbe controlado en un techo cercano. | Mena viva (1d4 lingotes): metal que nadie sabe nombrar y que sigue enfriándose; un herrero enano puede forjar con un lingote una pieza de armadura de placas con +1 de protección contundente y que no se oxida. | Los planos de la Fortaleza Silente: grabados en su cubil por los enanos que huyeron, con las puertas, los sellos y lo que quedó dentro.",
  },
  {
    nombre: "Ilvara, la Tejedora de Mañanas",
    resistencias: tipos("psíquico"),
    categoria: "jefe",
    peligro: 5,
    region: "El monasterio más alto de las Agujas de Vahl",
    descripcion:
      "Una vidente sin ojos que teje en un telar de cabellos humanos todos los futuros posibles. Sabe lo que vas a hacer antes de que lo pienses, y ya ha visto cómo mueres.",
    ca: 17,
    pv: "190",
    velocidad: "9 m, volar 9 m (levita)",
    atributos: "FUE 10 DES 18 CON 16 INT 22 SAB 26 CAR 18",
    ataques: ["Agujas del telar (x3): +10, 1d8+4 perforante + 2d8 psíquico", "Hilo estrangulador: +10, apresado (CD 18)"],
    rasgos: [
      "Presciencia: no puede ser sorprendida; ventaja en iniciativa y en salvaciones de DES",
      "Mente prevista: resistencia al daño psíquico (sabe lo que vas a pensar antes de que lo pienses: ya vio venir cada intrusión en su mente); no es inmune",
      "Presagios: empieza el combate con 3 resultados de d20 ya vistos y recupera 1 al inicio de cada ronda (máx. 3). Puede sustituir con uno cualquier tirada que vea: un ataque, una salvación, una prueba (usa presagio_criatura)",
      "Ya lo vi (3/día, reacción): un ataque que la impactaría falla",
      "Ceguera ante lo absurdo: solo ve futuros probables. Un plan disparatado, una acción que nadie dijo en voz alta o algo que contradiga la naturaleza del personaje le impone desventaja y no puede usar presagios contra ello (a juicio del DM)",
      "Resistencia legendaria (3/día)",
    ],
    habilidades: [
      {
        nombre: "Profecía de muerte",
        descripcion:
          "Pronuncia el nombre de un personaje y cómo morirá. Si falla, queda condenado: al final del tercer asalto llega su Cumplimiento. El destino solo se rompe si alguien corta el hilo de su telar o hace algo que ella no haya visto.",
        salvacion: "sab",
        cd: 19,
        condicion: "condenado por la profecía (Cumplimiento al final del 3.er asalto)",
        recarga: 6,
      },
      {
        nombre: "Cumplimiento",
        descripcion: "Llega la muerte anunciada a un condenado cuyo destino no se ha roto.",
        salvacion: "con",
        cd: 20,
        muerte_si_falla_por: 0,
      },
      {
        nombre: "Mañana robado",
        descripcion: "Ella ya vivió el próximo turno del objetivo; él no llega a vivirlo.",
        salvacion: "sab",
        cd: 17,
        condicion: "pierde su próximo turno",
        recarga: 5,
      },
      {
        nombre: "Hilos cortantes",
        descripcion: "Tensa los hilos del destino como cuchillas en un radio de 6 m.",
        salvacion: "des",
        cd: 18,
        dano: "8d8",
        tipo_dano: "cortante",
        mitad_si_exito: true,
        sangrante: true,
      },
    ],
    presagios: 3,
    botinItems: [],
    botin: "El telar de los mañanas (reliquia): una vez por semana, tira un presagio",
  },
  {
    nombre: "Vaerth, el Sin Rostro",
    artes: ["callejon"],
    personalidad: ["calculador"],
    categoria: "jefe",
    peligro: 5,
    region: "Los barrios bajos de Aldenmar; puede ser cualquiera",
    descripcion:
      "Un cambiaformas que no tiene cara propia. Vive llevando la de otros: les roba la fuerza, la astucia, la belleza… y cuando ya no les queda nada, se queda con su piel.",
    ca: 16,
    pv: "210",
    velocidad: "12 m, trepar 12 m",
    atributos: "FUE 18 DES 20 CON 18 INT 18 SAB 14 CAR 22 (más lo que robe)",
    ataques: ["Garras cambiantes (x3): +11, 2d8+5 cortante", "Toque vacío: +11, 3d6 necrótico y Robar esencia como acción adicional"],
    rasgos: [
      "Cambiaformas: adopta la forma de cualquier criatura Mediana o Grande que haya visto, con su voz. Con la forma de una víctima a la que ha robado, también tiene sus recuerdos superficiales",
      "Rasgos robados: tiene los rasgos de raza y de clase de cada víctima a la que ha robado (aparecen en su estado) y suma a sus ataques el bonificador del atributo robado",
      "Mil caras: si cae a menos de la mitad de PV, se dispersa en una multitud y huye; solo muere de verdad si se le mata con su forma original (la de un niño sin rostro)",
      "Al morir, todo lo robado vuelve a sus dueños",
      "Resistencia legendaria (3/día)",
    ],
    habilidades: [
      {
        nombre: "Robar esencia",
        descripcion: "Toca a un objetivo y le arranca parte de lo que es.",
        salvacion: "car",
        cd: 17,
        robo: "1d4",
      },
      {
        nombre: "Arrancar el rostro",
        descripcion: "Contra un objetivo apresado o inconsciente: le quita la cara, y con ella la identidad.",
        salvacion: "con",
        cd: 18,
        dano: "4d10",
        tipo_dano: "necrótico",
        robo: "2d4",
        muerte_si_falla_por: 10,
      },
      {
        nombre: "Voz prestada",
        descripcion: "Habla con la voz de alguien amado por el objetivo.",
        salvacion: "sab",
        cd: 17,
        condicion: "hechizado: cree que Vaerth es un aliado hasta recibir daño",
      },
    ],
    botinItems: [],
    botin: "Máscara de mil caras (maldita): permite cambiar de rostro, pero cada uso roba un recuerdo propio",
  },
  {
    nombre: "Kharoth, Dragón Antiguo del Sol Herido",
    inmunidades: tipos("fuego"),
    blindaje: ["escamas_naturales"],
    personalidad: ["arrogante"],
    categoria: "jefe",
    peligro: 5,
    aterrador: 2,
    region: "Durmiendo sobre el corazón del dios Solar, en las Agujas de Vahl",
    descripcion: "El dragón que se comió la mitad del sol cuando cayó. Lleva un siglo dormido y digiriendo.",
    ca: 22,
    pv: "480",
    velocidad: "12 m, volar 24 m",
    atributos: "FUE 30 DES 10 CON 29 INT 18 SAB 15 CAR 23",
    ataques: ["Mordisco: +17, 2d10+10 perforante + 4d6 fuego", "Garras (x2): +17, 2d6+10", "Cola: +17, 2d8+10; derribado"],
    rasgos: ["Inmune al fuego", "3 acciones legendarias", "Resistencia legendaria (3/día)", "Presencia terrible: SAB CD 21 o asustado"],
    habilidades: [
      { nombre: "Aliento del sol muerto", descripcion: "Cono de 27 m de luz gris y fuego.", salvacion: "des", cd: 24, dano: "26d6", tipo_dano: "fuego", mitad_si_exito: true, muerte_si_falla_por: 10, ceniza: 2, recarga: 5 },
      { nombre: "Palabra del dios devorado", descripcion: "Pronuncia una palabra que no debería existir. Todos a 18 m.", salvacion: "sab", cd: 21, dano: "10d10", tipo_dano: "psíquico", mitad_si_exito: true, muerte_si_falla_por: 5, recarga: 6 },
      { nombre: "Presencia terrible", presencia: true, descripcion: "Al verlo por primera vez en el encuentro: cada aventurero que lo ve hace una salvación de SAB; quien falla queda asustado 1 minuto (desventaja en pruebas y ataques mientras lo vea); quien la supera es inmune a su presencia el resto del encuentro. Quien no puede sentir miedo no tira. No es magia: es el miedo a un dragón que se comió la mitad del sol.", salvacion: "sab", cd: 21, condicion: "asustado 1 minuto" },
    ],
    botinItems: [{ id: "tesoro_dragon", probabilidad: 100 }],
    botin: "Corazón del dios Solar (reliquia definitiva); un tesoro de un siglo",
  },
  {
    nombre: "Kuru, el Cazador de Leyendas",
    adaptacion: 3,
    artes: ["todos", "contracorriente"],
    temple: "cazador de leyendas",
    personalidad: ["calculador", "paranoico"],
    blindaje: ["gambeson", "escamas", "yelmo"],
    categoria: "jefe",
    peligro: 5,
    region: "Sin patria: allí donde haya algo legendario que cazar (cualquier región)",
    descripcion:
      "Un hombre delgado, de voz tranquila, con un abrigo cosido con pieles de bestias que nadie más ha visto y un collar de colmillos de dragón. No odia a sus presas: las estudia, las respeta y las mata. Dicen que ha cazado a un wyverno sin ayuda y que ya busca al próximo dios. Lleva una lanza de caza, dos espadas curvas y la paciencia de quien nunca ha fallado dos veces al mismo enemigo.",
    ca: 20,
    pv: "170",
    velocidad: "12 m, trepar 12 m",
    atributos: "FUE 18 DES 24 CON 18 INT 18 SAB 20 CAR 14",
    ataques: [
      "Lanza de caza (alcance 3 m): +13, 2d8+7 perforante",
      "Espadas curvas (x3 con la acción de atacar): +13, 2d6+7 cortante cada una",
      "Cuchillo de lanzar (12/36 m): +13, 1d8+7 perforante",
    ],
    rasgos: [
      "Maestro de armas: crítico con 19-20; apunta siempre a las juntas de la armadura (apuntar «hueco») sin penalizador y se mete por los huecos de gorjal y grebas",
      "ADAPTACIÓN (hasta 3 por combate): cada vez que recibe daño de un tipo nuevo o ve una táctica nueva (fuego, un plan, una emboscada, un conjuro, un ataque a distancia), en su siguiente turno gana resistencia a ese tipo de daño o ventaja contra esa táctica hasta el final del combate. Apunta qué ha aprendido: no vuelve a caer en lo mismo",
      "ESCURRIDIZO: se desengancha sin provocar ataques de oportunidad, se mueve al doble de velocidad sin provocar y puede esconderse como acción adicional aunque lo estén mirando (humo, sombras, tumulto). Ventaja en salvaciones contra apresado, derribado, asustado y cegado",
      "Retirada calculada: la primera vez que cae por debajo de la mitad de sus PV rompe el combate (trampa de humo o cuerda, y huye) si le queda alguna salida; solo muere si se la cierran. Vuelve en otro encuentro con una adaptación más y sabiendo cómo lucha cada uno de sus rivales",
      "Cazador de leyendas: ventaja en ataques contra criaturas de peligro 3 o más, contra magos y contra quien porte reliquias o Ceniza; nota lo legendario a un kilómetro. Estudia a su presa antes de atacar: en la primera ronda tiene ventaja en iniciativa si pudo observar al grupo",
      "ARTES MARCIALES: domina todos los estilos (Callejón, Piedra de Karak, Danza marchita, Filo del Cuervo, Presa de Hollín; el Haemajitsu solo si la historia lo justifica) y copia al verlos: si ve usar una técnica, la usa en su turno siguiente y, tras verla dos veces en el combate, la conserva hasta el final",
      "CONTRACORRIENTE (su estilo único): una vez por asalto, cuando un ataque (proyectil, arma o golpe) le va a alcanzar, lo desvía y reduce el daño (2d10+7); si lo anula, contraataca en la misma reacción con ventaja; con un proyectil pequeño puede devolverlo",
      "2 acciones legendarias por ronda (moverse sin provocar, lanzar un cuchillo, esconderse)",
      "Resistencia legendaria (2/día)",
      "Sin rencor ni prisa: habla con calma, ofrece tratos y abandona un combate perdido; no sacrifica su vida por una pieza",
    ],
    habilidades: [
      { nombre: "Estudiar a la presa", descripcion: "Acción adicional: elige a un enemigo que pueda ver; sus ataques contra él tienen ventaja hasta que ese enemigo cambie de táctica o caiga.", condicion: "marcado: Kuru tiene ventaja contra él hasta que cambie de táctica" },
      { nombre: "Danza de las cien heridas", descripcion: "Gira entre sus rivales cortando a todos los que estén a 3 m.", salvacion: "des", cd: 19, dano: "4d8+7", tipo_dano: "cortante", mitad_si_exito: true, sangrante: true, recarga: 5 },
      { nombre: "Humo de ceniza", descripcion: "Rompe una bolsa de ceniza y resina: una nube de 6 m de radio en la que solo él ve. Se retira o se reposiciona dentro.", salvacion: "con", cd: 18, condicion: "cegado hasta el final de su siguiente turno", recarga: 6 },
      { nombre: "Estocada de leyenda", descripcion: "Un único golpe contra un objetivo que haya estudiado y que esté solo, derribado, apresado o sorprendido.", salvacion: "con", cd: 20, dano: "6d10+7", tipo_dano: "perforante", muerte_si_falla_por: 10, sangrante: true },
    ],
    botinItems: [{ id: "diario_kuru", probabilidad: 100 }],
    botin: "Colmillo de wyverno engarzado en su lanza (arma encantada, +2); el diario donde apunta cómo mató a cada leyenda y a quién busca ahora",
  },
  {
    nombre: "Hugin, el Pensamiento",
    inmunidadesCondicion: ["asustado"],
    artes: ["cuervo"],
    temple: "Humano del Faro",
    personalidad: ["calculador", "prudente"],
    blindaje: ["cota_malla", "coraza", "yelmo", "gorjal"],
    categoria: "jefe",
    peligro: 4,
    region: "Aldenmar (cuartel general de la Compañía del Cuervo Negro)",
    descripcion:
      "Mariscal de la Compañía del Cuervo Negro. Un hombre de pelo gris cortado al rape y mirada de contable, con una pluma negra en la gorguera y las manos siempre quietas. Nunca levanta la voz. Ve la guerra como un tablero.",
    trasfondo: {
      origen:
        "Es uno de los dos mariscales que dirigen la Compañía del Cuervo Negro (el otro es Munin). Canon: el puesto solo se ocupa por renuncia o muerte, pero está obligado a ceder el cargo en un concurso de méritos cada 8 años (le toca ceder primero a él; cuándo lo decide el DM). Si ningún aspirante está a la altura, puede seguir o elegir a alguien capaz; si se negara a ceder, Munin debe deponerlo por la fuerza.",
      propuesto: [
        "Carácter (mío): el PENSAMIENTO. Estratega frío y paciente: piensa tres jugadas por delante, no actúa sin un plan y no se enfada nunca (la ira es un lujo). Trata los contratos como piezas de ajedrez y a los mercenarios como la máquina que hace girar la Compañía, y por eso los cuida: un cuervo que muere sin sentido es un error de cálculo",
        "Su defecto (mío): subestima lo que no se puede calcular —el afecto, el rencor, la fe—, y le cuesta perdonar a quien rompe un plan suyo aunque tenga razón",
        "Con Munin (mío): se respetan y discuten sin parar. Hugin dice «qué conviene»; Munin dice «qué nos debemos». Cada uno cree que el otro es lo que le falta a la Compañía",
        "Cómo gana (mío): no presenta combate si puede evitarlo; cuando lo hace, ya ha decidido el resultado antes de empezar (terreno, refuerzos, un arquero escondido). Los aspirantes que lo impresionan son los que le sorprenden con un plan mejor que el suyo",
        "Ante el concurso (mío): cederá el puesto sin dramatismo si el aspirante le gana limpiamente en méritos; si se siente traicionado por un plan, pondrá a prueba a los candidatos con una trampa antes de votar",
      ],
      abierto: ["¿Cómo se llamaba antes de ser Hugin?", "¿Cuántos años lleva en el puesto y quién fue su antecesor?"],
      pistas: ["Un tablero de piedra tallado en la mesa de su despacho, con fichas de cuervos negros", "Los mercenarios dicen: «Hugin ya lo había pensado»"],
    },
    ca: 19,
    pv: "135",
    velocidad: "9 m",
    atributos: "FUE 16 DES 14 CON 16 INT 20 SAB 16 CAR 16",
    ataques: ["Espada larga: +10, 2d8+5 cortante (x2 con la acción de atacar)", "Ballesta pesada (24/96 m): +8, 2d10+2 perforante"],
    rasgos: [
      "Estratega: al empezar el combate, él y sus aliados a 9 m tienen +2 a la iniciativa; su bando no puede ser sorprendido",
      "Plan trazado (acción adicional, 1/combate): elige un rival; los ataques de sus aliados contra él tienen ventaja hasta el final del siguiente asalto",
      "Ya lo había pensado: reacción, 2/combate; convierte en fallo un ataque que le impacta (su plan lo había previsto)",
      "Resistencia legendaria (1/día)",
      "Nunca pierde la calma: inmune a la condición asustado",
    ],
    habilidades: [
      { nombre: "Orden de retirada", descripcion: "Grita una orden: hasta 6 aliados se desenganchan y se mueven sin provocar ataques de oportunidad." },
      { nombre: "Golpe calculado", descripcion: "Un único golpe contra un rival que haya estudiado un asalto entero.", salvacion: "con", cd: 17, dano: "4d10+5", tipo_dano: "cortante", mitad_si_exito: true },
    ],
    botinItems: [{ id: "sello_mariscal", probabilidad: 100 }, { id: "cuaderno_hugin", probabilidad: 100 }],
    botin: "El sello de mariscal de la Compañía (abre cualquier cuartel); el cuaderno donde apunta cada contrato y su plan de reserva",
  },
  {
    nombre: "Munin, la Memoria",
    artes: ["cuervo"],
    temple: "Humano del Faro",
    personalidad: ["sereno", "paranoico"],
    blindaje: ["gambeson", "cota_malla", "almofar"],
    categoria: "jefe",
    peligro: 4,
    region: "Aldenmar (cuartel general de la Compañía del Cuervo Negro)",
    descripcion:
      "Mariscal de la Compañía del Cuervo Negro. Una mujer ancha de hombros, de pelo trenzado con plumas negras, que lleva siempre un libro de cuentas colgado del cinto. Saluda a cada mercenario por su nombre y por el nombre de su último contrato.",
    trasfondo: {
      origen:
        "Es una de las dos mariscales que dirigen la Compañía del Cuervo Negro (el otro es Hugin). Canon: el puesto solo se ocupa por renuncia o muerte, pero está obligada a ceder el cargo en un concurso de méritos cada 8 años (le toca ceder cuatro años después de Hugin). Si ningún aspirante está a la altura, puede seguir o elegir a alguien capaz; si se negara a ceder, Hugin debe deponerla por la fuerza.",
      propuesto: [
        "Carácter (mío): la MEMORIA. Guarda el libro de la Compañía: cada nombre, cada deuda, cada contrato cumplido o roto, cada cuervo caído. Es cálida con la tropa (se acuerda de sus cumpleaños y de sus muertos) e implacable con quien rompe un contrato o traiciona al Código: nunca olvida y nunca perdona del todo",
        "Su defecto (mío): vive en el pasado y desconfía del cambio y de los desconocidos; le cuesta ceder poder porque teme que se pierda la memoria de la Compañía",
        "Con Hugin (mío): se respetan y discuten sin parar. Munin dice «qué nos debemos»; Hugin dice «qué conviene». Cada uno cree que el otro es lo que le falta a la Compañía",
        "Cómo gana (mío): en combate es de las que aguantan; no pierde un duelo porque se acuerda de cada golpe del rival. Los aspirantes que la convencen son los que honran a los caídos y cumplen su palabra",
        "Ante el concurso (mío): su voto pesa por el clamor de la tropa, que la quiere; pondrá a prueba si el aspirante recuerda a quienes sirvieron antes que él",
      ],
      abierto: ["¿Cómo se llamaba antes de ser Munin?", "¿Cuántos años lleva en el puesto y quién fue su antecesora?"],
      pistas: ["Un libro de cuentas con las esquinas quemadas, lleno de nombres tachados y de nombres con una pluma dibujada al lado", "Los mercenarios dicen: «Munin se acuerda»"],
    },
    ca: 18,
    pv: "125",
    velocidad: "9 m",
    atributos: "FUE 18 DES 12 CON 18 INT 16 SAB 18 CAR 18",
    ataques: ["Hacha de batalla: +9, 2d8+6 cortante (x2 con la acción de atacar)", "Hachas de mano arrojadizas (6/18 m): +9, 1d6+6 cortante"],
    rasgos: [
      "Memoria de cuervo: ventaja en cualquier prueba para reconocer o recordar a una persona, un contrato o un trato; no se olvida de quien la agravió",
      "Presente la tropa: sus aliados a 9 m tienen ventaja en salvaciones contra asustado y hechizado (los muertos y las deudas los sostienen)",
      "Aguante: reacción, 2/combate; reduce a la mitad el daño de un ataque que ve",
      "Resistencia legendaria (1/día)",
    ],
    habilidades: [
      { nombre: "Cuentas pendientes", descripcion: "Marca a un rival que haya herido a un aliado de la Compañía: sus ataques contra él tienen ventaja hasta que caiga o ella lo haga.", condicion: "marcado por la memoria de Munin" },
      { nombre: "Golpe de balance", descripcion: "Un único golpe que cobra todo lo que le deben.", salvacion: "fue", cd: 17, dano: "4d10+6", tipo_dano: "cortante", mitad_si_exito: true },
    ],
    botinItems: [{ id: "libro_cuentas_compania", probabilidad: 100 }],
    botin: "El libro de cuentas de la Compañía (cada nombre, cada deuda: vale mucho para quien lo quiera, y para quien lo quiera destruir); el hacha de batalla",
  },
  // ------------------------------------------------------------ autóctonos de Skandia (PROPUESTA a confirmar; solo allí)
  {
    nombre: "Oso blanco de los fiordos",
    alias: ["Oso blanco"],
    blindaje: ["pellejo"],
    temple: "bestia",
    categoria: "bestia",
    peligro: 2,
    region: "Solo en Skandia: el hielo de los fiordos y las costas de las islas del norte",
    botin: "Su piel blanca (un peletero la paga muy bien) y sus colmillos",
    botinItems: [{ id: "piel_oso_blanco", probabilidad: 80 }, { id: "colmillos_oso_blanco", probabilidad: 60 }],
    descripcion: "Una mole de pelo amarillento sobre el hielo, con el hocico negro y las zarpas anchas como remos. Caza a quien camina sobre el fiordo: golpea el hielo hasta romperlo y espera en el agua.",
    ca: 12,
    pv: "6d10+18",
    velocidad: "12 m, nadar 9 m",
    atributos: "FUE 18 DES 11 CON 16 INT 3 SAB 13 CAR 6",
    ataques: ["Zarpazo (x2): +5, 1d8+3 cortante", "Mordisco: +5, 1d10+3 perforante"],
    rasgos: [
      "Nada y caza en el agua helada: en ella no sufre penalizaciones",
      "Olfato: huele a una presa a más de un kilómetro (indicación para ti: ventaja al rastrear)",
      "Rompehielos solo sobre hielo o en la orilla (indicación para ti: en tierra firme no la uses; a quien caiga, sácalo luego con agua {accion: salir}). Quien cae al agua queda «en el agua»",
    ],
    habilidades: [
      { nombre: "Rompehielos", descripcion: "Cae con todo su peso y quiebra el hielo bajo una presa: al agua helada.", salvacion: "des", cd: 12, dano: "1d6", tipo_dano: "frío", condicion: "en el agua", estado: "ralentizado", recarga: 5 },
    ],
  },
  {
    nombre: "Draugr",
    alias: ["Draug", "Guardián del túmulo"],
    inmunidades: tipos("veneno", "necrótico"),
    resistencias: (["cortante", "perforante", "contundente"] as TipoDano[]).map((tipo) => ({ tipo, soloNoMagico: true, salvoMaterial: "hierro frío" })),
    vulnerabilidades: deMaterial("hierro frío", "cortante", "perforante", "contundente"),
    temple: "no-muerto",
    alzado: true,
    categoria: "monstruo",
    peligro: 3,
    region: "Solo en Skandia: los túmulos de los clanes",
    botin: "El brazalete con que lo enterraron y la plata partida de su túmulo (cogerla es lo que lo despierta)",
    botinItems: [{ id: "brazalete_tumulo", probabilidad: 70 }, { id: "plata_tumulo", probabilidad: 50 }],
    descripcion: "Un guerrero muerto, hinchado y azulado, con la barba llena de escarcha y el hacha con la que lo enterraron. Se levanta cuando alguien toca su túmulo y parece más grande cuanto más se pelea con él.",
    ca: 14,
    pv: "7d8+21",
    velocidad: "9 m",
    atributos: "FUE 18 DES 10 CON 17 INT 9 SAB 11 CAR 12",
    ataques: ["Hacha del túmulo (x2): +6, 1d10+3 cortante", "Hacha del túmulo agigantado (x2): +6, 2d8+3 cortante; solo si ya ha crecido"],
    rasgos: [
      "Guarda su túmulo: no persigue más allá de sus piedras; devolver lo robado lo devuelve al sueño (indicación para ti)",
      "Crece (indicación para ti, el programa no lo calcula): la primera vez que queda a la mitad de sus PV se hincha hasta talla Grande y desde entonces ataca con «Hacha del túmulo agigantado»",
      "Piel muerta: resiste el filo, la punta y el golpe no mágicos, salvo de hierro frío, al que es vulnerable (indica material «hierro frío» al atacar)",
      "No-muerto: inmune al veneno y al necrótico; la sal le quema como a todos los muertos",
      "Solo descansa con el rito de sal y fuego sobre su cuerpo caído: sin él, vuelve a alzarse en su túmulo (indicación para ti)",
    ],
    habilidades: [
      { nombre: "Aliento del túmulo", descripcion: "Exhala el aire podrido y helado de su tumba sobre quienes tenga delante.", salvacion: "con", cd: 13, dano: "3d6", tipo_dano: "necrótico", mitad_si_exito: true, recarga: 5 },
    ],
  },
  {
    nombre: "Trol de escarcha",
    alias: ["Troll de escarcha"],
    regenera: 10,
    inmunidades: tipos("frío"),
    blindaje: ["pellejo"],
    personalidad: ["impulsivo"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 3,
    region: "Solo en Skandia: pasos nevados, morrenas y puentes de piedra",
    botin: "Su corazón, que no deja de estar helado (los boticarios lo compran), y hiel de bestia",
    botinItems: [{ id: "corazon_escarcha", probabilidad: 60 }, { id: "hiel_bestia", probabilidad: 40 }],
    descripcion: "Ancho, de piel gris azulada con placas de hielo sobre los hombros y aliento que humea. Las heridas se le cierran bajo una costra de escarcha mientras no las toque el fuego.",
    ca: 14,
    pv: "8d10+32",
    velocidad: "9 m, trepar 6 m",
    atributos: "FUE 18 DES 12 CON 19 INT 7 SAB 9 CAR 7",
    ataques: ["Garras (x2): +7, 2d6+4 cortante", "Mordisco: +7, 1d8+4 perforante"],
    rasgos: [
      "Regeneración: recupera 10 PV cada asalto salvo que haya recibido fuego en el anterior (si el programa no lo anuncia al pasar de asalto, la aplicas tú con danar_criatura {cantidad: -10})",
      "Hijo del hielo: inmune al frío y no resbala en hielo ni nieve",
    ],
    habilidades: [
      { nombre: "Zarpa de escarcha", descripcion: "Las garras dejan una costra de hielo que entumece la carne.", salvacion: "con", cd: 14, dano: "2d6", tipo_dano: "frío", recarga: 5 },
    ],
  },
  {
    nombre: "Jötunn",
    alias: ["Jotunn", "Gigante de hielo"],
    inmunidades: tipos("frío"),
    blindaje: ["pellejo"],
    categoria: "monstruo",
    peligro: 4,
    region: "Solo en Skandia: los glaciares y la cumbre de la isla mayor",
    botin: "Sus brazaletes, tan grandes como un yugo, y la plata que le hayan pagado como tributo",
    botinItems: [{ id: "brazalete_jotunn", probabilidad: 80 }, { id: "plata_tumulo", probabilidad: 60 }],
    descripcion: "Un gigante de barba helada, alto como el mástil de una nave, con la piel del color del glaciar. Habla despacio y escucha; se considera dueño del paso que pisa y cobra por cruzarlo.",
    ca: 15,
    pv: "14d12+56",
    velocidad: "12 m",
    atributos: "FUE 23 DES 9 CON 19 INT 12 SAB 13 CAR 12",
    ataques: ["Maza de hielo (x2): +9, 3d8+5 contundente", "Roca de glaciar: +8, 4d10+5 contundente (a distancia 18/72 m)"],
    rasgos: [
      "Habla el común y negocia (indicación para ti): puede aceptar un tributo —ganado, plata, hierro, una buena historia o un juramento— y dejar pasar; cumple su palabra y espera lo mismo",
      "Enorme: ocupa 3 casillas de lado; la nieve y el hielo no lo frenan",
      "Hijo del invierno: inmune al frío",
    ],
    habilidades: [
      { nombre: "Lanzar roca", descripcion: "Arroja un peñasco de hielo y piedra sobre una presa.", salvacion: "des", cd: 15, dano: "4d10", tipo_dano: "contundente", mitad_si_exito: true, condicion: "derribado", recarga: 5 },
      { nombre: "Ventisca", descripcion: "Sopla y la nieve se levanta en un muro blanco a su alrededor (18 m).", salvacion: "con", cd: 15, dano: "5d6", tipo_dano: "frío", mitad_si_exito: true, recarga: 5 },
    ],
  },
  {
    nombre: "Hafgufa",
    alias: ["La isla que se hunde"],
    resistencias: tipos("frío"),
    blindaje: ["escamas_naturales"],
    temple: "bestia",
    categoria: "monstruo",
    peligro: 5,
    solo_mar: true,
    region: "Solo en Skandia y solo en su mar: el mar abierto del norte; nunca sale a tierra",
    traga: { max: 1, dano: "3d6", tipo_dano: "ácido", umbral_dentro: 25, umbral_asalto: 50, cd_vomito: 16, cd_escape: 18 },
    botin: "Ámbar gris de sus entrañas (vale una fortuna) y lo que guardaba de las naves que se tragó",
    botinItems: [{ id: "ambar_gris", probabilidad: 100 }, { id: "cofre_hafgufa", probabilidad: 70 }],
    descripcion: "Lo que parecía un islote con rocas y algas respira. Cuando abre la boca, el mar entero se va dentro con peces, remos y naves; los pescadores dicen que ninguna isla que no esté en la carta es de fiar.",
    ca: 16,
    pv: "16d20+48",
    velocidad: "0 m en tierra, nadar 12 m",
    atributos: "FUE 28 DES 6 CON 22 INT 5 SAB 13 CAR 8",
    ataques: ["Mandíbulas: +11, 3d10+6 perforante; agarrado (FUE CD 18 para zafarse); si ya lo tenía agarrado, puede tragarlo (ver Tragar)", "Coletazo (x2): +11, 2d10+6 contundente"],
    rasgos: [
      "Parece una isla (indicación para ti): inmóvil, solo con Percepción o Naturaleza CD 20 se nota que respira; quien desembarca en ella ya está encima",
      "Piel de isla: resistencia al frío",
      "Traga naves (indicación para ti: aplícalo con nave {accion: danar}): mientras tenga en la boca una nave pequeña o mediana, resta 3d10 a su casco cada asalto; con la habilidad Tragar solo atrapa personas",
      "Gargantuana: nada por debajo de ella puede derribarla ni agarrarla",
      "Lenta: si la nave tiene buen viento, huir es posible (indicación para ti)",
      "TRAGADO (lo aplica el programa): una criatura Grande o menor a la vez y solo si ya la tiene agarrada; dentro sufre 3d6 de ácido al empezar su turno; sale si en un turno le quita 25 PV quien está dentro, por la presión de fuera (50 en un asalto), abriéndose paso (CD 18) o si ella muere",
    ],
    habilidades: [
      { nombre: "Ola de la isla", descripcion: "Se alza y se hunde de golpe: la ola barre cubiertas y arroja al agua.", salvacion: "fue", cd: 17, dano: "6d8", tipo_dano: "contundente", mitad_si_exito: true, condicion: "en el agua", recarga: 5 },
      { nombre: "Vaho dulce", descripcion: "Exhala un olor dulzón que atrae a peces y hombres hacia su boca.", salvacion: "sab", cd: 16, condicion: "hechizado 1 minuto", recarga: 6 },
      { nombre: "Tragar", descripcion: "Solo contra UNA criatura que ya tenga agarrada: si falla la salvación de FUE, va dentro (ver TRAGADO).", salvacion: "fue", cd: 18, recarga: 5 },
    ],
  },
];

/** VD (valor de desafío) orientativo de cada criatura. Propuesto, a confirmar: es solo informativo (las reglas siguen usando el peligro 1–5). */
export const VD: Record<string, string> = {
  Hambriento: "1", "Lobo de Ceniza": "1/2", Duende: "1", "Ghul de las fosas": "2", Ogro: "3", "Gárgola": "2", "Arpía": "2", "Hombre pez": "3", "Hombre lagarto": "3",
  "Troll de ciénaga": "6", Wyverno: "6", Basilisco: "5", "Mantícora": "5", Gorgon: "7", "Banshee del Velo": "7", Ulfhedinn: "7", "Hombre oso": "7",
  "Golem de carne": "5", "Elemental de fuego": "7", "Elemental de agua": "6", "Elemental de aire": "7", Grifo: "5", Sirena: "5",
  "Gigante de hueso": "10", "Dragón joven de ceniza": "11", "Apóstol": "12", Wendigo: "9", "Golem de piedra": "10", "Elemental de tierra": "9",
  Djinn: "6", Hidra: "10", Leshen: "9", Moira: "9", Lich: "16", Bakunawa: "18", "Gusano de arena": "10", "Falsa hidra": "5",
  "Hugin, el Pensamiento": "12", "Munin, la Memoria": "11", "Vaskar, el Lobo del Eclipse": "15", "El Juez Sin Ojos": "14", "Ysolde, la Reina Pálida": "16",
  "La Madre de los Hambrientos": "16", "Khosrau I, el Alma Inmortal": "15", "El Que Golpea Bajo la Piedra": "18", "Ilvara, la Tejedora de Mañanas": "15", "Vaerth, el Sin Rostro": "16",
  "Kharoth, Dragón Antiguo del Sol Herido": "24", "Kuru, el Cazador de Leyendas": "15",
  "Mímico": "2", "Oso blanco de los fiordos": "3", Draugr: "6", "Trol de escarcha": "6", "Jötunn": "10", Hafgufa: "16",
};
for (const c of BESTIARIO) { c.vd = VD[c.nombre]; if (TRATOS[c.nombre]) c.trato = TRATOS[c.nombre]; }

export function buscarCriatura(nombre: string): Criatura | undefined {
  const n = nombre.toLowerCase();
  return BESTIARIO.find((c) => c.nombre.toLowerCase() === n) ?? BESTIARIO.find((c) => c.alias?.some((a) => a.toLowerCase() === n)) ?? BESTIARIO.find((c) => c.nombre.toLowerCase().includes(n));
}

const sinArticulo = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim().replace(/^(el|la|los|las)\s+/, "");
/** La criatura del catálogo a la que se refiere un nombre (el mismo, sin artículo ni tildes, o un alias): «Juez sin ojos» es «El Juez Sin Ojos». */
export const criaturaDelCatalogo = (nombre: string): Criatura | undefined => { const n = sinArticulo(nombre); return BESTIARIO.find((c) => sinArticulo(c.nombre) === n || c.alias?.some((a) => sinArticulo(a) === n)); };

/** ¿Se le muestra aún al DM la descripción literaria de esta criatura en escena? Sin combate, siempre; en combate, solo en el asalto en que entró. */
export function describirEnEscena(partida: Partida, j: EstadoJefe): boolean {
  return !partida.combate || partida.combate.ronda <= (j.descritaEn ?? 0);
}

/** Las piezas del botín estructurado con su probabilidad: «Piel de lobo de ceniza 70 %, Colmillos de lobo de ceniza 50 %». */
export const lineaPiezas = (c: Pick<Criatura, "botinItems">): string => (c.botinItems ?? []).map((i) => `${tesoroPorId(i.id)?.nombre ?? i.id} ${i.probabilidad} %`).join(", ");

/** El texto de una semilla (con la fase o el peldaño en que vale, si lo dice). */
export const textoSemilla = (s: Semilla): string => (typeof s === "string" ? s : s.t);
const marcaSemilla = (s: Semilla): string => (typeof s === "string" || (!s.fase && !s.peldano) ? "" : ` (${[s.fase, s.peldano].filter(Boolean).join(" / ")})`);

/** Quién habla, en una línea: idiomas (sus nombres) o «MUDO: habla por…». */
export function textoHabla(t: Trato): string {
  if ("mudo" in t.habla) return `MUDO: ${t.habla.portavoz}`;
  return `${t.habla.idiomas.map((i) => IDIOMAS_NOMBRES[i] ?? i).join(" y ")}${t.habla.nota ? ` (${t.habla.nota})` : ""}`;
}

/** El trato completo de un jefe parlante, para el DM (primera aparición y consultar_reglas); por turno solo viaja la línea de escena (trato.ts). */
function textoTrato(t: Trato): string {
  return [
    `TRATO (solo para ti: no se lo cuentes al grupo ni lo cites; es material, no guion, y no repitas una frase ya dicha; registra al jefe con pnj {nombre} y su voz y lo que quiere se rellenan de aquí): HABLA: ${textoHabla(t)}. VOZ: ${t.voz} QUIERE: ${t.quiere} OFRECE: ${t.ofrece} NO PERDONA: ${t.noPerdona}${t.secreto ? ` SECRETO DEL DM: ${t.secreto}` : ""}`,
    `PELDAÑOS (de frío a hostil; suben y bajan por actos, no por insistencia): ${t.peldanos.map((x, i) => `${i + 1}. ${x.nombre}: ${x.actitud} (${x.cuando})`).join(" | ")}`,
    `FASES (por PV; el programa avisa al entrar): ${t.fases.map((f) => `«${f.nombre}»${f.hasta < 100 ? ` ≤${f.hasta} %` : ""}${f.peldano ? ` [peldaño ≥ ${f.peldano}]` : ""}: ${f.voz}${f.aviso ? ` ${f.aviso}` : ""}`).join(" | ")}`,
    `CON LOS PJ: ${t.conPJ.map((x) => `${x.quien}: ${x.trato}`).join(" | ")}`,
    `REACCIONES: ${t.reacciones.map((x) => `${x.cuando} → ${x.dice.map((d) => `«${d}»`).join(" ")}`).join(" | ")}`,
    `SEMILLAS DE FRASES (parafrasea; registra lo que digas con pnj {dijo}): ${SITUACIONES.filter((k) => t.dichos[k]?.length).map((k) => `${k}: ${t.dichos[k]!.map((x) => `«${textoSemilla(x)}»${marcaSemilla(x)}`).join(" ")}`).join(" | ")}`,
  ].join("\n");
}

/** El séquito de un regente en una línea (la ficha de escena: nunca va solo; la política y las notas, en consultar_reglas). */
const sequito = (r: Regente): string => `SÉQUITO (${r.titulo}; nunca va solo): ${r.servidores.map((x) => `${x.nombre} ×${x.cuantos}`).join(", ")}.`;

/**
 * La ficha de una criatura para el DM. Tres usos:
 *  - COMPLETA (`conDescripcion`, por defecto): descripción, trasfondo y política. Es la de la primera aparición y la del estado mientras no hay combate o en el asalto en que entra.
 *  - DE ESCENA (`conDescripcion: false`): lo que se juega cada turno de un combate ya empezado: estadísticas, ataques, rasgos, séquito y habilidades con sus números
 *    (sin descripción, trasfondo, política ni botín: van en consultar_reglas {tema: "criatura"}). La voz del jefe viaja aparte, resumida (trato.ts).
 *  - `conPiezas` (consultar_reglas) añade las piezas del botín y, como `conTrato` (primera aparición), el trato completo.
 */
/** El drenaje de Fuerza de una criatura en una frase (solo se enseña en partidas con `reglas_fuerza` 2). */
export const lineaDrenaje = (c: Criatura): string => (c.drenaje ? `Drenaje de Fuerza: al herir con ${c.drenaje.ataque}, salvación de CON CD ${c.drenaje.cd} o «fuerza drenada» (−${c.drenaje.dados} FUE); como mucho una vez por asalto por víctima.` : "");

export function fichaCriatura(c: Criatura, conDescripcion = true, conPiezas = false, conTrato = conPiezas, conDrenaje = false): string {
  const escena = !conDescripcion;
  return [
    `${c.nombre} — ${c.categoria}, peligro ${c.peligro}/5${c.vd ? `, VD ${c.vd}` : ""} (${c.region})`,
    conDescripcion ? c.descripcion : "",
    `CA ${c.ca} · PV ${c.pv} · Vel. ${c.velocidad} · ${c.atributos}${c.temple ? ` · temple: ${c.temple}` : ""}${c.personalidad?.length ? ` · carácter: ${c.personalidad.join(", ")}` : ""}${c.blindaje?.length ? ` · blindaje: ${c.blindaje.join(", ")}` : ""}`,
    `Ataques: ${c.ataques.join(" | ")}`,
    c.rasgos.length ? `Rasgos: ${c.rasgos.join(" | ")}` : "",
    conDrenaje && c.drenaje ? `${lineaDrenaje(c)} Lo aplica el programa en atacar.` : "",
    nivelAterrador(c) ? `Terror (lo aplica el programa en atacar): cuenta como rival terrible para los nervios del PJ${nivelAterrador(c) >= 2 ? " y suma «horror» (otra presión)" : ""}; quien no se achanta (arrogante, temerario, fanático, valiente) no lo sufre.${c.habilidades.some((h) => h.presencia) ? " Su presencia es una habilidad: úsala con habilidad_criatura al verla por primera vez." : ""}` : "",
    lineaResistencias(c) ? `Daño por tipo (lo aplica el programa en atacar y en danar_criatura con tipo_dano; no lo restes tú): ${lineaResistencias(c)}.` : "",
    !escena && c.trasfondo
      ? `TRASFONDO (secreto del DM; los PNJ solo saben rumores): ${c.trasfondo.origen}${c.trasfondo.enemigos ? ` ENEMIGOS: ${c.trasfondo.enemigos}` : ""}${c.trasfondo.propuesto?.length ? ` PROPUESTO (sin confirmar; úsalo con criterio): ${c.trasfondo.propuesto.join(" · ")}` : ""}${c.trasfondo.pistas?.length ? ` PISTAS para revelarlo poco a poco: ${c.trasfondo.pistas.join(" · ")}.` : ""}${c.trasfondo.abierto?.length ? ` AÚN ABIERTO: ${c.trasfondo.abierto.join(" ")}` : ""}${c.trasfondo.mision ? ` MISIÓN SEMILLA «${c.trasfondo.mision.nombre}» (${c.trasfondo.mision.estado}): INICIO: ${c.trasfondo.mision.inicio} NUDO: ${c.trasfondo.mision.nudo} DESENLACES POSIBLES: ${c.trasfondo.mision.desenlaces.join(" | ")} PNJ: ${c.trasfondo.mision.pnjs.join(" | ")} GANCHOS: ${c.trasfondo.mision.ganchos.join(" | ")}. Para jugarla: trama abrir_arco con su premisa, registra a los PNJ con agenda (pnj) y avanza el arco con avanzar_arco.` : ""}`
      : "",
    c.regente
      ? escena
        ? sequito(c.regente)
        : `REGENTE (${c.regente.titulo}): ${c.regente.corte} Subordinados: ${c.regente.servidores.map((x) => `${x.nombre} ×${x.cuantos}${x.plantilla ? ` [plantilla «${x.plantilla}»]` : ""} — ${x.nota}`).join(" | ")}. ${c.regente.politica ? ` POLÍTICA (inciden fuera de su dominio para imponerse; sus relaciones con los otros regentes cambian con la conveniencia y la situación): objetivo: ${c.regente.politica.objetivo} Medios: ${c.regente.politica.medios.join(" | ")}. Agentes: ${c.regente.politica.agentes.join(", ")}.` : ""} Puede enviarlos a cumplir su voluntad sin estar presente (llegan como emisarios o como fuerza armada) y, si da la cara, su séquito lo acompaña: no lo pongas nunca solo.`
      : "",
    c.habilidades.length
      ? `Habilidades especiales (resuélvelas con habilidad_criatura): ${c.habilidades
          .map((h) => `${h.nombre}${h.recarga ? ` [recarga ${h.recarga === 6 ? "6" : `${h.recarga}-6`}]` : ""}: ${h.descripcion}${h.salvacion ? ` ${h.salvacion.toUpperCase()} CD ${cdDeHabilidad(h, c.peligro)}` : ""}${h.robo ? ` — ROBA ${h.robo} del mejor atributo` : ""}${h.muerte_si_falla_por !== undefined ? ` — MUERTE INSTANTÁNEA si falla${h.muerte_si_falla_por ? ` por ${h.muerte_si_falla_por}+` : ""}` : ""}`)
          .join(" | ")}`
      : "",
    c.presagios ? `Ve el futuro: ${c.presagios} presagios (usa presagio_criatura para verlos, usarlos y renovarlos)` : "",
    !escena && c.botin ? `Botín: ${c.botin}` : "",
    conPiezas && c.botinItems?.length ? `Piezas al saquearla (generar_botin {criatura} las tira): ${lineaPiezas(c)}.` : "",
    conTrato && c.trato ? textoTrato(c.trato) : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function estadoTexto(e: EstadoJefe): string {
  const f = e.pv / e.pv_max;
  const cab = e.definicion.cabezas && e.cabezas !== undefined && e.cabezas < e.definicion.cabezas.max ? ` · ${e.cabezas} de ${e.definicion.cabezas.max} cabezas` : "";
  if (e.pv <= 0) return "caído";
  if (f > 0.9) return `intacto${cab}`;
  if (f > 0.6) return `herido${cab}`;
  if (f > 0.3) return `malherido, sangrando${cab}`;
  return `al borde de la muerte${cab}`;
}

/** PV de una ficha: número («180»), dados («8d10+40») o las dos cosas, como en los manuales («45 (6d8+18)»: vale el número). Nunca un valor roto. */
function pvDe(t: string): number {
  const fijo = /^\s*(\d+)(?!\s*d?\d*d)/i.exec(t), dado = /\d*d\d+(?:\s*[+-]\s*\d+)?/i.exec(t);
  const n = fijo && !/^\s*\d+\s*d\d/i.test(t) ? Number(fijo[1]) : dado ? tirar(dado[0]).total : 0;
  if (!(n > 0)) throw new Error(`Los PV de la criatura no se entienden («${t.slice(0, 40)}»): un número («45») o dados («6d8+18»).`);
  return n;
}

export function aparecer(partida: Partida, c: Criatura, alias?: string): string {
  const nombre = alias ?? c.nombre;
  if (c.nombre === "Apóstol" && reglasDemonios(partida) && !c.regenera) c = { ...c, regenera: 10, demonio: "apostol" }; // su regeneración la aplica el programa; la plata y el fuego la cortan
  const pv = pvConDureza(partida, c, pvDe(c.pv)); // dureza: PV de las criaturas no jefe según el nivel (solo con `reglas_dureza`)
  const presagios = Array.from({ length: c.presagios ?? 0 }, () => tirar("1d20").total);
  partida.jefes[nombre] = { nombre, pv, pv_max: pv, gastadas: [], definicion: c, presagios, robos: [], descritaEn: partida.combate?.ronda ?? 0, ...(c.cabezas ? { cabezas: c.cabezas.max } : {}) };
  return `${nombre} entra en escena con ${pv} PV.${presagios.length ? ` Presagios: [${presagios.join(", ")}].` : ""}\n${fichaCriatura(c, true, false, true, ligaEstado(partida))}`;
}

/** Ver, usar o renovar los presagios de una criatura que ve el futuro. */
export function presagio(e: EstadoJefe, accion: "ver" | "usar" | "renovar", valor_?: number): string {
  const max = e.definicion.presagios ?? 3;
  if (accion === "renovar") {
    if (e.presagios.length >= max) return `${e.nombre} ya tiene ${max} presagios: [${e.presagios.join(", ")}].`;
    const t = tirar("1d20").total;
    e.presagios.push(t);
    return `${e.nombre} ve un nuevo futuro: ${t}. Presagios: [${e.presagios.join(", ")}].`;
  }
  if (accion === "usar") {
    const i = valor_ === undefined ? -1 : e.presagios.indexOf(valor_);
    if (i < 0) return `No tiene ese presagio. Presagios: [${e.presagios.join(", ") || "ninguno"}].`;
    e.presagios.splice(i, 1);
    return `${e.nombre} impone el futuro que ya vio: la tirada es un ${valor_} natural. Quedan [${e.presagios.join(", ") || "ninguno"}].`;
  }
  return `Presagios de ${e.nombre}: [${e.presagios.join(", ") || "ninguno"}].`;
}

/** Devuelve a sus dueños todo lo que robó una criatura (al morir). */
export function devolverRobos(partida: Partida, e: EstadoJefe): string[] {
  const log: string[] = [];
  for (const r of e.robos) {
    const p = partida.personajes[r.personaje];
    if (!p) continue;
    p.robado[r.atributo] = Math.max(0, (p.robado[r.atributo] ?? 0) - r.cantidad);
    log.push(`${p.nombre} recupera ${r.cantidad} de ${r.atributo.toUpperCase()}.`);
  }
  e.robos = [];
  return log;
}

function robarEsencia(e: EstadoJefe | undefined, p: Personaje, dados: string, log: string[]) {
  const atributo = [...ATRIBUTOS].sort((a, b) => valor(p, b) - valor(p, a))[0];
  const cantidad = Math.min(tirar(dados).total, valor(p, atributo));
  p.robado[atributo] = (p.robado[atributo] ?? 0) + cantidad;
  const quien = e?.nombre ?? "La criatura";
  log.push(`  ${quien} roba ${cantidad} de ${atributo.toUpperCase()} a ${p.nombre} (ahora ${valor(p, atributo)}).`);
  if (e) {
    const yaTenia = e.robos.some((r) => r.personaje === p.nombre);
    e.robos.push({ personaje: p.nombre, atributo, cantidad, raza: p.raza, clase: p.clase });
    if (!yaTenia) {
      const rz = raza(p.raza);
      const cl = clase(p.clase);
      log.push(
        `  Gana los rasgos de ${p.nombre} (${p.raza}, ${p.clase}) y puede adoptar su forma: ${[...(rz?.rasgos ?? []), ...(cl?.rasgos ?? [])].join("; ")}.`,
      );
    }
  }
  if (valor(p, atributo) <= 0) {
    marcarMuerto(p);
    log.push(`  ☠ ${p.nombre} se queda vacío: no queda nada de quien era. Ha muerto, y ${quien} se queda con su forma.`);
  }
}

const textoRegla = (r: ReglaFicha) => `${r.tipo}${r.soloNoMagico ? " no mágico" : ""}${r.salvoMaterial ? ` salvo ${r.salvoMaterial}` : ""}${r.soloMaterial ? ` (${r.soloMaterial})` : ""}`;
/** Lo que la ficha de una criatura resiste, no sufre o sufre doble, como perfil para `aplicarDano`. */
export function perfilDeCriatura(c: Pick<Criatura, "resistencias" | "inmunidades" | "vulnerabilidades">): PerfilDano {
  const con = (rs: ReglaFicha[] | undefined, pre: string): ReglaDano[] => (rs ?? []).map((r) => ({ ...r, motivo: `${pre} ${textoRegla(r)}` }));
  return { resiste: con(c.resistencias, "resistencia a"), inmune: con(c.inmunidades, "inmune a"), vulnerable: con(c.vulnerabilidades, "vulnerable a") };
}
/** El perfil de una criatura EN ESCENA: su ficha más lo que cambia con su estado (defensas `condicionadas` por una condición, como «varada», y las adaptaciones de Kuru ya vigentes en este asalto). */
export function perfilDeJefe(j: Pick<EstadoJefe, "definicion" | "condiciones" | "adaptaciones">, ronda = 0): PerfilDano {
  const d = j.definicion;
  const ids = efectos(j.condiciones ?? []).ids;
  const extra = (d.condicionadas ?? []).filter((x) => ids.includes(x.cuando));
  const p = perfilDeCriatura({
    resistencias: [...(d.resistencias ?? []), ...extra.flatMap((x) => x.resistencias ?? [])],
    inmunidades: [...(d.inmunidades ?? []), ...extra.flatMap((x) => x.inmunidades ?? [])],
    vulnerabilidades: [...(d.vulnerabilidades ?? []), ...extra.flatMap((x) => x.vulnerabilidades ?? [])],
  });
  for (const x of j.adaptaciones ?? []) if (x.desde <= ronda) p.resiste = [...(p.resiste ?? []), { tipo: x.tipo, motivo: `Adaptación: resistencia a ${x.tipo}` }];
  return p;
}
/** Qué defensas por tipo de daño tiene un PNJ del combate: las de la ficha de criatura del bestiario que lleve (`criatura`); sin ella, ninguna. */
/** Condiciones a las que es inmune un PNJ o una criatura (de su ficha). */
export function inmunidadesCondicionDe(x: { criatura?: string; definicion?: Criatura }): readonly CondicionInmune[] {
  return (x.definicion ?? (x.criatura ? buscarCriatura(x.criatura) : undefined))?.inmunidadesCondicion ?? [];
}
export function perfilDePnj(n: { criatura?: string; resiste?: string[]; inmune?: string[] }): PerfilDano {
  const c = n.criatura ? buscarCriatura(n.criatura) : undefined;
  const base = c ? perfilDeCriatura(c) : {};
  if (!n.resiste?.length && !n.inmune?.length) return base;
  const con = (ts: string[] | undefined, pre: string): ReglaDano[] => (ts ?? []).map((tipo) => ({ tipo: tipo as TipoDano, motivo: `${pre} ${tipo}` }));
  return { ...base, resiste: [...(base.resiste ?? []), ...con(n.resiste, "resistencia a")], inmune: [...(base.inmune ?? []), ...con(n.inmune, "inmune a")] };
}
/** ¿Tiene este PNJ defensas por tipo de daño (ficha de criatura o resistencias propias)? */
export const conPerfilPnj = (n: { criatura?: string; resiste?: string[]; inmune?: string[] }): boolean => !!n.criatura || !!n.resiste?.length || !!n.inmune?.length;
/** Daño a una criatura por su tipo: aplica su ficha (resistencias, inmunidades, vulnerabilidades, defensas por estado y adaptación de Kuru), resta los PV y
 *  devuelve el daño final con la nota para el aviso. Sin tipo, el daño va tal cual (ya es final). */
export function danarConTipo(j: EstadoJefe, cantidad: number, tipo?: TipoDano, fuente?: FuenteDano, ronda = 0): { final: number; nota: string; texto: string } {
  let final = cantidad, nota = "";
  if (tipo && cantidad > 0) {
    const r = aplicarDano({ objetivo: perfilDeJefe(j, ronda), cantidad, tipo, fuente });
    final = r.final; nota = notaDano(r.detalle);
    adaptarse(j, tipo, final, ronda);
  }
  return { final, nota, texto: danar(j, final) + nota };
}
/** Adaptación (Kuru): el primer daño de un tipo nuevo le da resistencia a ese tipo desde su siguiente turno (hasta `adaptacion` tipos por combate). Solo los tipos NO físicos (propuesta a confirmar: el daño de armas no la endurece, o Kuru resistiría todo el acero). */
export function adaptarse(j: EstadoJefe, tipo: TipoDano, final: number, ronda: number): void {
  if (j.definicion.regenera && tipo === "fuego" && final > 0) j.fuegoEn = ronda;
  const max = j.definicion.adaptacion ?? 0;
  if (!max || final <= 0 || esFisico(tipo)) return;
  const lista = (j.adaptaciones ??= []);
  if (lista.length >= max || lista.some((x) => x.tipo === tipo)) return;
  lista.push({ tipo, desde: ronda + 1 });
}
/** Una línea para el DM con lo que el programa aplica solo a esta criatura (vacía si no tiene datos). */
export function lineaResistencias(c: Pick<Criatura, "resistencias" | "inmunidades" | "vulnerabilidades" | "inmunidadesCondicion" | "condicionadas" | "adaptacion">): string {
  const g = (rs: ReglaFicha[] | undefined, pre: string) => (rs?.length ? [`${pre} ${rs.map(textoRegla).join(", ")}`] : []);
  const cond = c.inmunidadesCondicion?.length ? [`inmune a las condiciones ${c.inmunidadesCondicion.join(", ")} (el programa las rechaza)`] : [];
  const por = (c.condicionadas ?? []).map((x) => `mientras esté «${x.cuando}»: ${[...g(x.inmunidades, "inmune a"), ...g(x.resistencias, "resiste"), ...g(x.vulnerabilidades, "vulnerable a")].join(", ")}`);
  const adap = c.adaptacion ? [`se adapta a ${c.adaptacion} tipos de daño por combate (resistencia desde su siguiente turno)`] : [];
  return [...g(c.inmunidades, "inmune a"), ...g(c.resistencias, "resiste"), ...g(c.vulnerabilidades, "vulnerable a"), ...cond, ...por, ...adap].join("; ");
}

export function danar(e: EstadoJefe, cantidad: number): string {
  e.pv = Math.max(0, Math.min(e.pv_max, e.pv - cantidad));
  return `${e.nombre}: ${cantidad >= 0 ? `−${cantidad}` : `+${-cantidad}`} PV → ${e.pv}/${e.pv_max} (${estadoTexto(e)}).`;
}

/** Nivel de terror de una criatura: 0 (ninguno), 1 (rival terrible) o 2 (rival terrible y horror). `true` equivale a 1. */
export const nivelAterrador = (c: Criatura): 0 | 1 | 2 => (c.aterrador === 2 ? 2 : c.aterrador ? 1 : 0);

/** La dificultad de una salvación: la suya o, si el DM improvisa y no la dice, 10 + el peligro (13 sin criatura). Sin esto nadie tiraba y todos fallaban. */
export const cdDeHabilidad = (h: { cd?: number }, peligro = 3): number => h.cd ?? 10 + peligro;

export function usarHabilidad(e: EstadoJefe | undefined, h: Habilidad, objetivos: Personaje[], cdMenos = 0, esquivan: string[] = [], alFallar?: (p: Personaje, log: string[]) => void, alDanar?: (p: Personaje, info: { tipo: TipoDano; final: number; falla: boolean }, log: string[]) => void, cobertura?: (nombre: string) => number): string {
  const log: string[] = [];
  const quien = e?.nombre ?? "La criatura";
  const sello = e?.sellos?.find((s) => h.nombre.toLowerCase().includes(s.habilidad.toLowerCase()) || s.habilidad.toLowerCase().includes(h.nombre.toLowerCase()));
  if (sello) return `${quien} tiene sellado «${h.nombre}» (su alma está en manos de ${sello.por}): no puede usarlo. Elige otra acción.`;
  if (e && h.recarga) {
    if (e.gastadas.includes(h.nombre)) {
      const r = tirar("1d6").total;
      if (r < h.recarga) return `${h.nombre} no se ha recargado (d6 = ${r}, necesita ${h.recarga}+). Elige otra acción.`;
      log.push(`${h.nombre} se recarga (d6 = ${r}).`);
    } else e.gastadas.push(h.nombre);
  }
  log.push(`${quien} usa ${h.nombre}: ${h.descripcion}`);
  const danoTotal = h.dano ? tirar(h.dano) : null;
  if (danoTotal) log.push(`Daño: ${describir(danoTotal)}${h.tipo_dano ? ` ${h.tipo_dano}` : ""}.`);

  for (const p of objetivos) {
    if (p.condiciones.includes("muerto")) {
      log.push(`· ${p.nombre} ya está muerto.`);
      continue;
    }
    let falla = true;
    let margen = -99;
    if (h.salvacion) {
      const cdH = cdDeHabilidad(h, e?.definicion.peligro);
      const s = salvacion(p, h.salvacion, Math.max(5, cdH - cdMenos), { ventaja: h.salvacion === "des" && esquivan.includes(p.nombre.toLowerCase()), extra: h.salvacion === "des" ? cobertura?.(p.nombre) ?? 0 : 0, de: e?.nombre, contra: `${h.magica ? "efecto mágico " : ""}${h.nombre} ${h.descripcion}${h.condicion ? ` (condición: ${h.condicion})` : ""}` }); // quien esquiva tiene ventaja en las salvaciones de DES
      falla = !s.exito;
      margen = s.margen;
      log.push(`· ${p.nombre}: ${s.texto}`);
    } else log.push(`· ${p.nombre}: sin salvación.`);

    if (falla && h.muerte_si_falla_por !== undefined && -margen >= h.muerte_si_falla_por) {
      marcarMuerto(p);
      log.push(`  ☠ MUERTE INSTANTÁNEA. ${p.nombre} ha muerto.${h.condicion ? ` (${h.condicion})` : ""}`);
      continue;
    }
    if (danoTotal) {
      const mitadSalvacion = !falla && !!h.mitad_si_exito;
      if (falla || h.mitad_si_exito) {
        const estabaEnSuelo = p.pv <= 0;
        const pvAntes = p.pv;
        const res = aplicarDanoAPersonaje(p, danoTotal.total, h.tipo_dano, { mitadSalvacion });
        const d = res.final;
        const { resto, texto } = restarPV(p, d);
        if (res.detalle.length) log.push(`  ${notaDano(res.detalle).trim()}`);
        if (texto) log.push(`  ${texto}`);
        if (estabaEnSuelo && resto > 0) { const t = danoEnSuelo(p, resto, false); if (t) log.push("  " + t); }
        else { const mi = muerteInstantanea(p, pvAntes, resto); if (mi) log.push("  " + mi); }
        log.push(`  Recibe ${d} de daño (PV ${p.pv}).${p.pv === 0 ? " ¡Cae a 0 PV!" : ""}`);
        if (alDanar && h.tipo_dano && d > 0 && p.pv > 0) alDanar(p, { tipo: h.tipo_dano, final: d, falla }, log); // estado por tipo de daño (estados.ts)
      }
    }
    if (falla) {
      if (alFallar) alFallar(p, log);
      if (h.condicion && enFormaDemoniaca(p) && /^(asustad|envenenad)/i.test(h.condicion)) log.push(`  ${p.nombre} está en su forma demoníaca: es inmune al miedo y al veneno.`);
      else if (h.condicion) {
        if (/^debilitad[oa]/i.test(h.condicion) && p.condiciones.some((c) => /^debilitad[oa]/i.test(c))) delete p.debil_activo; // «se sufre de nuevo»: la revisión de Fuerza lo cobra (una vez por instante)
        // Quien ya está en el agua (herramientas.ts lo mete antes con agua.ts) no la recibe dos veces.
        if (h.condicion !== "en el agua" || !p.condiciones.some((c) => /^(en el agua|sumergido)/i.test(c))) {
          agregarCondicion(p.condiciones, h.condicion);
          log.push(`  Condición: ${h.condicion}.${textoEfectos([h.condicion]) ? ` Efecto: ${textoEfectos([h.condicion])}` : ""}`);
        }
      }
      if (h.sangrante && !p.condiciones.includes("muerto")) { const x = iniciarHemorragia(p, h.nombre); if (x) log.push("  " + x); }
      if (h.ceniza) {
        p.ceniza += h.ceniza;
        log.push(`  +${h.ceniza} de Ceniza (total ${p.ceniza}).`);
      }
      if (h.robo && !p.condiciones.includes("muerto")) robarEsencia(e, p, h.robo, log);
    }
  }
  return log.join("\n");
}

export function textoBestiario(): string {
  const porCat = (cat: Criatura["categoria"][]) =>
    BESTIARIO.filter((c) => cat.includes(c.categoria))
      .map((c) => `- ${c.nombre} (peligro ${c.peligro}${c.vd ? `, VD ${c.vd}` : ""}, ${c.region}): ${c.descripcion}`)
      .join("\n");
  return `## Bestiario de referencia
Esto es una base, no un límite. Puedes y debes inventar criaturas nuevas cuando la aventura lo pida (harpías, gólems, hidras, krakens de ciénaga, nigromantes, caballeros caídos, demonios menores, enjambres, lo que sea), coherentes con Velmora. Para criaturas con habilidades peligrosas, regístralas con aparecer_criatura (con "definicion") para que el programa lleve sus PV y resuelva sus habilidades. Las criaturas sencillas puedes llevarlas tú con tirar_dados.
Algunos jefes ven el futuro (presagios: sustituye con presagio_criatura las tiradas de los jugadores en los momentos clave y renueva uno al inicio de cada ronda; descríbelo: "ella ya sabía que ibas a hacer eso") o roban esencia (atributos, rasgos de raza y clase, formas): úsalo para que el jefe imite al personaje robado, use sus rasgos contra el grupo y se haga pasar por él.
Los jefes son extremadamente difíciles: no es obligatorio vencerlos en combate directo. Siémbralos con rumores, rastros y víctimas antes de que aparezcan, y deja que los jugadores preparen, huyan, negocien o busquen sus debilidades. Anuncia el peligro de una habilidad letal antes de que se use por primera vez (una señal, un aviso, un cadáver).

Los REGENTES (el Juez Sin Ojos, Ysolde y la Madre de los Hambrientos) gobiernan un dominio: tienen subordinados (ver su ficha) que envían a cumplir su voluntad —monstruos, esbirros, minions—, y cuando están en escena van con su séquito. Una oleada de Hambrientos, una patrulla de la Llama Gris o una invitación de la Corte pueden ser la mano de su regente: dales esa razón.

### Bestias y monstruos
${porCat(["bestia", "monstruo"])}

### Jefes
${porCat(["jefe"])}`;
}
