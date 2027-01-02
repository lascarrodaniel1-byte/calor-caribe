// Combate: iniciativa y ataques resueltos por el programa. La experiencia del
// combatiente (veteranía), su raza o naturaleza y su clase deciden lo fácil que
// es que falle: un recluta se enreda con su propia arma a menos que golpee
// primero; un veterano casi nunca falla del todo, y cuando falla aún roza.
// Los nervios crecen con la presión (golpear después, un monstruo terrible,
// estar malherido) y pesan mucho más en los novatos. Las emboscadas y los planes
// dan ventaja, pero a un veterano cuesta más sorprenderlo, y la personalidad
// (arrogancia, prudencia, impulsividad…) cambia lo fácil que es engañar a alguien.
import { vencerAsalto } from "./plazos.js";
import { auraSobre } from "./aura.js";
import { AL_LADO, escudoEnMano, metrosEntre, protectoresDe, type Protege } from "./proteger.js";
import { errorNegado } from "./negador_base.js";
import { acelerado, confundido, guardianDe, tamanio, volando } from "./hechizos_base.js";
import { conDios, DADO_AESIR, DADO_QUEMA, DADO_SOL, PATRON_ASTILLA, PROTEGE_ZHAL, sumarRastro, tieneSol } from "./huesos_base.js";
import { gastarUnidad } from "./sustento.js";
import { ajustesDeAtaque, criticoEnemigo, defensaEnemigo, exigirRemate, extrasDeDano, retirarPuestas, furiaAlAtacar, seVe, tieneHab, toparGolpe, type FichaEnemigo } from "./enemigos.js";
import { reglasCriaturas, reglasEnemigos } from "./enemigos_base.js";
import { materialDelArma } from "./regeneracion.js";
import { DANO_APOSTOL, anotarCaida, enFormaDemoniaca } from "./demonios_base.js";
import { BONO_GUARDIA, BONO_MARCA, cazadorNuevo, DANO_FILOS, esFilo, filosValen, marcaA } from "./marca_caza_base.js";
import { corazonDe, esProyectil, exigirAlCorazon, rebote, tarascaCae } from "./tarasca.js";
import { tiene } from "./dotes_base.js";
import { adaptarse, buscarCriatura, conPerfilPnj, danar, danarConTipo, devolverRobos, estadoTexto, inmunidadesCondicionDe, nivelAterrador, perfilDeJefe, perfilDePnj, type Criatura, type EstadoJefe } from "./bestiario.js";
import { describir, tirar, type Modo } from "./dados.js";
import type { Partida, Personaje } from "./estado.js";
import { proteccion, reconocerArma, regionDe, REGLAS_ARMADURA, tirarUbicacion, type TipoDanoArmadura, type Ubicacion } from "./armadura.js";
import { armaduraPuesta } from "./armadura_clase_base.js";
import { iniciarHemorragia } from "./heridas.js";
import { mermaFue } from "./fuerza_base.js";
import { bonoFuriaLuna } from "./razas_reglas.js";
import { competencia, mod, salvacion, signo, valor } from "./reglas.js";
import { dadosCastigo, esCaballero, juramentoActivo } from "./juramento_base.js";
import { bonoVoto, ecoVoto } from "./votos_base.js";
import { gastarReserva, usoDivino } from "./juramento.js";
import { autoManos, caEfectiva, propiedades } from "./manos.js";
import { bonoCobertura, coberturaFrente, cubiertoDe, descubrir, NOMBRE_COBERTURA, type Cubierto } from "./cobertura.js";
import { armaduraBloqueaFurtivo, esDegollador, furtivoDados, ojosEnLaEspalda, esquivaAsombrosa } from "./degollador_base.js";
import { inspiracionAlFallar, revisarHimnos } from "./bardo_base.js";
import { esFlagelante, esquivaAutomatica, nivelDolor, pasoElusivoActivo } from "./flagelante_base.js";
import { dolorTambaleo, golpeDragon, menteAstral } from "./subclases_flagelante_base.js";
import { absorberFusion, armaInfundidaMagica, DADO_FILO_BRASA, filoDeBrasa } from "./artificiero_base.js";
import { ORDEN_ADICIONAL, type Invocado } from "./druida_base.js";
import { absorberTemporales, AJUSTE_SEGADOR, almaParaQuemar, puedeQuemar, segadorNuevo, selloDe, tieneHambrienta } from "./segador_base.js";
import { criticoFilo } from "./segador_subclases_base.js";
import { danoEnSuelo, muerteInstantanea } from "./muerte.js";
import { pxCriatura, registrarBaja } from "./progresion.js";
import { ajusteAgua, danoEnAgua, esArmaDePunta, esAcuatico, estaEnAgua, estaSumergido } from "./agua.js";
import { ventajaMontada } from "./montura.js";
import { ajusteMar, ventajaNaval } from "./naves.js";
import { bloqueoDeSal } from "./sal.js";
import { agregarCondicion, condicionInmune, efectos, mismaCondicion, reconocer, textoEfectos, nivelAgotamiento, tragadoPor } from "./condiciones.js";
import { liberarTragados } from "./tragado.js";
import { ESTADO_DESCARGA, ESTADO_LLAMA, ESTADOS_RUNA, estadoPorDano, drenajeDeAtaque, perfilDe as perfilDeCombatiente } from "./estados.js";
import { ARMA_COLA, COLA_SUMA_FUE, DANO_CABEZAZO, DANO_COLA, esDraconiano } from "./draconiano.js";
import { BONO_DISPARO_CERTERO, dadosLlama, esArco, esCegueraDeHumo, RAZA_CENIZO, RAZA_ELFO } from "./razas_buffs.js";
import { buscarRuna, DADO_RUNA, runaDeArma, SOLO_GRAVE_RUNA, UNA_PRUEBA_RUNA } from "./runas_forja_base.js";
import { bonoAtaqueCestos, conSangre, estigmaDe } from "./runas_haema_base.js";
import { VE_EN_OSCURIDAD_MAGICA, ARMA_MORDISCO, CARRERA_EMBESTIDA, DANO_DESCARGA, DANO_MORDISCO, MORDISCO_SUMA_FUE, DANO_EMBESTIDA, esSubespecie, USO_AGUIJON, USO_DESCARGA } from "./subespecies.js";
import { limpiarEstados, olvidarEstado, registrarEstado } from "./estados_base.js";

import { nvl } from "./niveles.js";
import { arteDeCombatiente, maestriaDe } from "./estilos_base.js";
import { dadoHaemajitsu } from "./estilos_base.js";
import { REGLAS_DUREZA, exentaDeDureza, extraDano, mediaDados, paramsDureza } from "./dureza_base.js";
import { distanciaPlano, numeros, palabras } from "./espacio.js";
import { bonoClima, luzActual } from "./clima.js";
import { bajoLaArena, esDelDesierto, fueraDeVista } from "./arena_base.js";
import { aplicarDano, aVocabularioArmadura, deVocabularioArmadura, esFisico, type FuenteDano, type TipoDano } from "./danos.js";
import { armaEsMagica } from "./equipo.js";
import { bajoElCanto, cdCanto, intentarRecuperar, recordar, recuperacionesDelAsalto } from "./canto.js";
import { visionEnOscuridad } from "./degollador_base.js";
import { PERSONALIDADES, NOMBRES_PERSONALIDADES, type Personalidad } from "./personalidades.js";
import { aplicarDanoAPersonaje, ataquesPorAccion, criticoVeterano, desviaProyectiles, presaMarcada, temerarioActivo } from "./rasgos.js";
export const VETERANIAS = ["recluta", "curtido", "veterano", "leyenda"] as const;
export type Veterania = (typeof VETERANIAS)[number];

interface Oficio {
  /** Bonificador al ataque. */
  golpe: number;
  iniciativa: number;
  /** Penalizador por nervios según la presión (0, 1, 2, 3, 4 o más fuentes de presión). */
  nervios: number[];
  /** Sangre fría para notar emboscadas y leer planes. */
  deteccion: number;
  /** Penalizador a su percepción si lo pillan dormido. */
  dormido: number;
  /** Un d20 natural igual o menor que esto es una torpeza (fallo seguro) si no actúa antes que su rival; si actúa antes, solo el 1. */
  torpeza: number;
  /** Si falla por este margen o menos, aún roza (mitad de daño, sin herida). */
  roce: number;
  /** Crítico con este natural o más. */
  critico: number;
  /** Repite el 1 natural (una vez por tirada). */
  repiteUno: boolean;
  descripcion: string;
}

export const OFICIO: Record<Veterania, Oficio> = {
  recluta: { golpe: 0, iniciativa: 0, nervios: [0, -2, -3, -4, -5], deteccion: 0, dormido: -10, torpeza: 2, roce: 0, critico: 20, repiteUno: false, descripcion: "pocas peleas de verdad: los nervios le pesan mucho (−2 con una presión, hasta −5) y se enreda con 1-2 natural salvo si actúa antes que su rival; fácil de sorprender" },
  curtido: { golpe: 1, iniciativa: 1, nervios: [0, -1, -1, -2, -3], deteccion: 2, dormido: -7, torpeza: 1, roce: 1, critico: 20, repiteUno: false, descripcion: "algunos años de oficio: +1 a atacar e iniciativa, nervios moderados (−1 a −3), +2 para no ser sorprendido; si falla por 1, roza" },
  veterano: { golpe: 2, iniciativa: 2, nervios: [0, 0, 0, -1, -2], deteccion: 4, dormido: -5, torpeza: 1, roce: 2, critico: 20, repiteUno: false, descripcion: "muchos años matando: +2 a atacar e iniciativa, solo le pesan los nervios con tres presiones o más, +4 para no ser sorprendido (duerme con un ojo abierto); si falla por 2 o menos, aún roza" },
  leyenda: { golpe: 3, iniciativa: 3, nervios: [0, 0, 0, 0, -1], deteccion: 6, dormido: -3, torpeza: 1, roce: 3, critico: 19, repiteUno: true, descripcion: "toda una vida en el filo: +3 a atacar e iniciativa, casi inmune a los nervios, +6 para no ser sorprendido, repite el 1 natural, roza si falla por 3 o menos y hace crítico con 19-20" },
};

/** Veteranía por defecto según el nivel (el DM la fija por trasfondo al crear el personaje). */
export const veteraniaPorNivel = (nivel: number): Veterania => (nivel >= 13 ? "leyenda" : nivel >= 7 ? "veterano" : nivel >= 3 ? "curtido" : "recluta");
export const veteraniaDe = (p: Personaje): Veterania => p.veterania ?? veteraniaPorNivel(p.nivel);

interface Temple {
  iniciativa: number;
  cuerpo: number;
  distancia: number;
  /** Se suma al rango de torpeza. */
  torpeza: number;
  /** Sentidos para notar emboscadas. */
  deteccion?: number;
  /** Sin mente o sin miedo: no sufre nervios. */
  sinNervios?: boolean;
  nota: string;
}

/** Carácter en combate de cada raza y naturaleza. */
export const TEMPLES: Record<string, Temple> = {
  "Humano del Faro": { iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "tozudos y versátiles: sin ventajas ni vicios" },
  "Enano de Karak-Dûm": { iniciativa: -1, cuerpo: 1, distancia: 0, torpeza: 0, nota: "lentos en arrancar, implacables cuerpo a cuerpo (+1)" },
  "Elfo Marchito": { deteccion: 1, iniciativa: 2, cuerpo: 0, distancia: 1, torpeza: 0, nota: "reflejos de siglos (+2 iniciativa, +1 para notar emboscadas), certeros a distancia (+1)" },
  Varg: { deteccion: 2, iniciativa: 1, cuerpo: 1, distancia: -1, torpeza: 0, nota: "instinto de lobo: +1 iniciativa y cuerpo a cuerpo, −1 a distancia; su olfato da +2 para notar emboscadas" },
  "Nacido Pálido": { deteccion: 1, iniciativa: 2, cuerpo: 0, distancia: 0, torpeza: 0, nota: "reflejos de depredador (+2 iniciativa)" },
  Cenizo: { iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "serenos: sin ventajas ni vicios" },
  "Draconiano de Hollín": { iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "fríos y calculadores: sin ventajas ni vicios" },
  "Tritón de las Mareas": { deteccion: 1, iniciativa: 0, cuerpo: 0, distancia: 1, torpeza: 0, nota: "pacientes y atentos a la corriente (+1 para notar emboscadas), certeros con arpón y jabalina (+1 a distancia)" },
  "no-muerto torpe": { deteccion: -2, sinNervios: true, iniciativa: -3, cuerpo: 0, distancia: -2, torpeza: 1, nota: "carne muerta sin mente: −3 iniciativa, una torpeza más, sin nervios, −2 para notar emboscadas" },
  constructo: { sinNervios: true, deteccion: -1, iniciativa: -2, cuerpo: 0, distancia: 0, torpeza: 0, nota: "hecho, no nacido: −2 iniciativa, sin nervios, obedece sin dudar" },
  elemental: { sinNervios: true, iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "fuerza sin mente: sin nervios ni miedo" },
  "no-muerto": { sinNervios: true, iniciativa: -1, cuerpo: 0, distancia: 0, torpeza: 0, nota: "muertos con mente, sin reflejos de vivo: −1 iniciativa; no sienten nervios" },
  vampiro: { deteccion: 2, iniciativa: 2, cuerpo: 0, distancia: 0, torpeza: 0, nota: "velocidad antinatural: +2 iniciativa, +2 para notar emboscadas" },
  espectro: { iniciativa: 1, cuerpo: 0, distancia: 0, torpeza: 0, nota: "incorpóreos: +1 iniciativa" },
  bestia: { deteccion: 2, iniciativa: 1, cuerpo: 0, distancia: 0, torpeza: 0, nota: "instinto: +1 iniciativa, +2 para notar emboscadas" },
  "cazador de leyendas": { deteccion: 3, iniciativa: 3, cuerpo: 1, distancia: 1, torpeza: 0, nota: "oficio de cazar a los que ya nadie caza: +3 iniciativa, +3 para notar emboscadas, +1 a todo ataque" },
};
export const NOMBRES_TEMPLES = Object.keys(TEMPLES) as [string, ...string[]];
const SIN_TEMPLE: Temple = { iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "" };
const temple = (t?: string) => (t ? (TEMPLES[t] ?? Object.entries(TEMPLES).find(([k]) => k.toLowerCase() === t.toLowerCase())?.[1] ?? SIN_TEMPLE) : SIN_TEMPLE);

/** Estilo de lucha de cada clase. */
export const ESTILO_CLASE: Record<string, { iniciativa: number; cuerpo: number; distancia: number; torpeza: number; nota: string }> = {
  "Mercenario del Cuervo": { iniciativa: 0, cuerpo: 1, distancia: 1, torpeza: 0, nota: "oficio de la Compañía: +1 a todo ataque con armas" },
  "Berserker de Ceniza": { iniciativa: 1, cuerpo: 1, distancia: 0, torpeza: 1, nota: "furia: +1 iniciativa y cuerpo a cuerpo, pero una torpeza más" },
  "Caballero Juramentado": { iniciativa: -1, cuerpo: 1, distancia: 0, torpeza: 0, nota: "disciplina (+1 cuerpo a cuerpo) bajo acero pesado (−1 iniciativa)" },
  "Cazador de Brujas": { iniciativa: 1, cuerpo: 0, distancia: 1, torpeza: 0, nota: "+1 iniciativa y a distancia" },
  Degollador: { iniciativa: 2, cuerpo: 0, distancia: 0, torpeza: 0, nota: "golpea primero: +2 iniciativa" },
  Flagelante: { iniciativa: 1, cuerpo: 0, distancia: 0, torpeza: 0, nota: "+1 iniciativa" },
  Segador: { iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "" },
  Hechicero: { iniciativa: 0, cuerpo: -2, distancia: -2, torpeza: 1, nota: "no es un guerrero: −2 con armas y una torpeza más (sus hechizos van con lanzar_hechizo)" },
  "Barbero-Cirujano": { iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "" },
  "Cantor de Pira": { iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "" },
  Artificiero: { iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "" },
  Druida: { iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "" },
};
const SIN_ESTILO = { iniciativa: 0, cuerpo: 0, distancia: 0, torpeza: 0, nota: "" };

/** Carácter de combate: tabla y reglas en personalidades.ts (se reexporta aquí por compatibilidad). */
export { PERSONALIDADES, NOMBRES_PERSONALIDADES };

export const PLANES = {
  improvisado: { iniciativa: 1, sigilo: 0, cd: 0, nota: "+1 iniciativa al bando" },
  bueno: { iniciativa: 2, sigilo: 2, cd: 14, nota: "+2 iniciativa y sigilo; +1 a sus ataques en el primer asalto contra quien no lo lea (CD 14)" },
  brillante: { iniciativa: 4, sigilo: 4, cd: 18, nota: "+4 iniciativa y sigilo; ventaja en sus ataques del primer asalto contra quien no lo lea (CD 18)" },
} as const;
export type CalidadPlan = keyof typeof PLANES;
export const ALERTAS = { dormidos: 0, distraidos: -5, normal: 0, en_guardia: 5 } as const;
export type Alerta = keyof typeof ALERTAS;

export interface Tactica {
  /** Quienes tienden la emboscada o siguen el plan; el resto son sus rivales. */
  bando: string[];
  emboscada?: boolean;
  plan?: CalidadPlan;
  alerta?: Alerta;
}

/** PNJ sin ficha que entran en un combate (un capitán, unos bandidos…). */
export interface PnjCombate {
  nombre: string;
  /** Almas selladas por un Segador: poderes o rasgos que no puede usar. */
  sellos?: import("./segador_base.js").Sello[];
  /** Ya pagó la Deuda de un Segador (partidas nuevas): una muerte paga una sola vez. */
  segado?: boolean;
  bono_ataque: number;
  ca: number;
  /** Ataques de su acción de Atacar por asalto (1 por defecto, máx. 4). */
  ataques_por_asalto?: number;
  des?: number;
  veterania?: Veterania;
  temple?: string;
  sab?: number;
  personalidad?: string[];
  /** Piezas de armadura que lleva (ver PIEZAS en armadura.ts). */
  armadura?: string[];
  /** Lucha del lado de los jugadores (un guardia que los acompaña). */
  aliado?: boolean;
  /** Si se da, el programa lleva sus PV. */
  pv?: number;
  pv_max?: number;
  /** Condiciones que sufre ahora (ver condiciones.ts). */
  condiciones?: string[];
  /** Marcas de Ceniza permanentes (las que deja la furia de un Berserker). */
  ceniza?: number;
  /** Ficha de criatura del bestiario cuyas resistencias, inmunidades, vulnerabilidades e inmunidades a condiciones tiene este PNJ (un hambriento, un gólem…). */
  criatura?: string;
  /** Tipos de daño a los que resiste o es inmune este PNJ sin ficha de criatura (los espíritus invocados del Druida). */
  resiste?: string[];
  inmune?: string[];
  /** Druida: es un espíritu o una bestia invocada (no entra en la iniciativa; ataca por orden de su dueño con su acción adicional). Ver druida_base.ts. */
  invocado?: Invocado;
  /** Raza, clase y habilidades (solo `reglas_enemigos`; enemigos.ts). */
  ficha?: FichaEnemigo;
}

/** Lo que cada combatiente ha hecho este asalto (acciones de combate y reacción). */
export interface EstadoTurno {
  /** Ya sumó su ataque furtivo este asalto (una vez por asalto). */
  furtivo?: boolean;
  /** A quién golpeó cuerpo a cuerpo por última vez: sin plano, dice quién está trabado con quién. No caduca con el asalto. */
  frente?: string;
  /** Puerta dimensional: metros extra para el próximo movimiento. */
  salto?: number;
  /** Ya atacó este asalto con un arma ligera (habilita el ataque de la mano secundaria). */
  atacoLigero?: boolean;
  /** Qué acción adicional ha usado este asalto (solo una). */
  adicional?: string;
  /** Cambios de objeto en las manos este asalto (el primero es gratis). */
  interacciones?: number;
  /** Ya usó su reacción este asalto. */
  reaccion?: boolean;
  /** Esquivando: los ataques contra él tienen desventaja y tiene ventaja en salvaciones de DES. */
  esquiva?: boolean;
  /** Se retiró: su movimiento no provoca ataques de oportunidad. */
  retirada?: boolean;
  /** Corrió: movimiento doble (sin acción para atacar). */
  corrio?: boolean;
  /** Asalto en el que corrió (el doble de velocidad solo vale ese asalto) y metros que lleva recorridos en el asalto actual. */
  corrioRonda?: number;
  movido?: number;
  /** Pez espada: el último movimiento sobre el plano (un tramo recto) y el asalto en que ya hizo su Embestida. */
  tramo?: { x0: number; y0: number; x1: number; y1: number };
  embestida?: number;
  /** Contracorriente (Maestro, Remolino): a quién ha desviado ya en este asalto (una vez por rival). */
  remolino?: string[];
  /** Alguien lo ayudó: su próximo ataque (contra `contra`, si se dice) tiene ventaja. */
  ayuda?: { por: string; contra?: string };
  /** Flagelante: declaró su Paso elusivo (gastó su reacción): el siguiente ataque contra él se esquiva con una tirada. */
  pasoElusivo?: boolean;
  /** Segador: a quién hirió con la guadaña este asalto (su sangre está fresca para sellar un alma). */
  heridos?: string[];
  /** Segador (partidas nuevas): ya quemó (o preparó) un alma este asalto. */
  quemo?: boolean;
  /** Subclases del Segador: ya dio el golpe extra del Filo, ya brotaron sus raíces, su sombra ya distrajo y ya traspasó Deuda este asalto. */
  segoFilo?: boolean;
  raices?: boolean;
  distrajo?: boolean;
  traspaso?: boolean;
  /** Flagelante: ya sacó provecho de la sangre de un enemigo este asalto (curación pasiva). */
  sangre?: boolean;
  /** Flagelante de la Merced: ya curó con su Mano piadosa este asalto. Maestro borracho: el Tambaleo ya desvió el primer golpe cuerpo a cuerpo de este asalto. */
  piedad?: boolean;
  tambaleo?: boolean;
  /** Ataques de la acción de Atacar ya hechos este asalto (Ataque adicional: 2; Acción súbita: otra acción completa). */
  ataques?: number;
  /** Usó Acción súbita este asalto: tiene otra acción de Atacar. */
  subita?: boolean;
  /** Criaturas: ya usó su habilidad (con recarga o especial) de este asalto. */
  habilidad?: boolean;
  /** Criaturas: acciones legendarias gastadas este asalto (entre los turnos de otros). */
  legendarias?: number;
  /** Criaturas y PNJ: ataques hechos como reacción este asalto (ataque de oportunidad, contragolpe…). */
  reaccionAtaques?: number;
  /** Berserker: ronda en la que atacó con temeridad (los ataques contra él tienen ventaja hasta su próximo turno). */
  temerario?: number;
  /** Cazador de Brujas: ya usó la Presa marcada este asalto. */
  presa?: boolean;
  /** Cazador de Brujas (partidas nuevas): ya sumó el daño de sus filos este asalto, y quién lo ha golpeado en él (Guardia cerrada). */
  filos?: boolean;
  golpeado_por?: string[];
  /** A cubierto (cobertura.ts): no caduca con el asalto, sino al moverse. */
  cubierto?: Cubierto;
  /** Cubre a otro con su escudo (proteger.ts) hasta su próximo turno. */
  protege?: Protege;
  /** Acción preparada: qué hará cuando ocurra el disparador (gasta su reacción). */
  preparada?: { disparador: string; accion: string };
}

export interface EstadoCombate {
  /** Qué combate es: no cambia aunque se deshaga un turno y el asalto baje (las reacciones preparadas valen para él y no para el siguiente). */
  id?: string;
  /** Huesos: quién ha quemado ya una astilla en este combate. */
  hueso_quemado?: string[];
  /** `reglas_enemigos`: quién gastó recursos en el primer asalto y qué PJ han lanzado magia. */
  gasto?: string;
  lanzaron?: string[];
  /** `reglas_enemigos`: personajes que ya estaban en el suelo al empezar este asalto (solo a ellos los puede rematar la gente). */
  en_suelo?: string[];
  /** Inspiración del Cantor ya gastada en este combate: el asalto de la última y cuántas van (una por asalto, dos por combate). */
  inspiracion?: { ronda: number; usos: number };
  ronda: number;
  /** Runas de forja del Enano y Llama sagrada del Cenizo que ya probaron su estado en este combate («Durin|fuego|Ogro» o «Cin|llama|Ogro»: una sola prueba por víctima y combate; BALANCE §25). */
  runas_probadas?: string[];
  /** Elfo Marchito: personajes que ya hicieron su primer ataque a distancia de este combate (Disparo certero). */
  certero?: string[];
  /** Acciones y reacciones por combatiente. */
  turnos?: Record<string, EstadoTurno>;
  orden: { nombre: string; total: number }[];
  pnj: Record<string, PnjCombate>;
  /** Sorprendidos: no actúan en el primer asalto y se les ataca con ventaja. */
  sorprendidos?: string[];
  /** Quien se metió en la pelea por su cuenta y en qué asalto: ese asalto ya lo ha jugado. */
  entraron?: Record<string, number>;
  /** Esgrimistas que ya usaron su ventaja de duelo en este combate. */
  duelos?: string[];
  /** Jefes en cuya guarida se lucha, y qué acción de guarida usaron por última vez. */
  guaridas?: string[];
  guaridaUso?: Record<string, { ronda: number; ultima: string }>;
  plan?: { bando: string[]; calidad: CalidadPlan; leido_por: string[] };
  /** Mesa por turnos: lo que dejó el avance automático del asalto (condiciones activas, etc.); el DM lo lee en su siguiente turno y se borra. */
  avisoAsalto?: string;
  /** De quién es el turno que aún se está contando cuando el asalto ya ha empezado (solo durante ese mensaje). */
  sigue?: string;
}

export type Combatiente =
  | { tipo: "pj"; nombre: string; p: Personaje }
  | { tipo: "criatura"; nombre: string; j: EstadoJefe }
  | { tipo: "pnj"; nombre: string; n: PnjCombate };

export const igual = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** El nombre puede ser más de una criatura: quien lo capture para tolerar un «no está» debe dejar pasar este. */
export class NombreAmbiguo extends Error {}

/**
 * La criatura en escena a la que se refiere un nombre: exacto primero; si no, por palabras enteras («Ogro» por «Ogro del pantano»), solo cuando hay UN
 * candidato en pie (o ninguno en pie y uno solo caído) y sin cambiar el número («Lobo» nunca es «Lobo 2»). Con varios es un error que los lista; también
 * cuentan los PNJ del combate que encajen.
 */
export function criaturaEnEscena(partida: Partida, nombre: string): EstadoJefe | undefined {
  const jefes = Object.values(partida.jefes);
  const exacta = partida.jefes[nombre] ?? jefes.find((x) => igual(x.nombre, nombre));
  if (exacta) return exacta;
  const n = palabras(nombre);
  if (n === "  ") return undefined;
  const encaja = (x: { nombre: string }) => palabras(x.nombre).includes(n);
  const cands = jefes.filter(encaja);
  if (!cands.length) return undefined;
  const vivas = cands.filter((x) => x.pv > 0);
  const pnjs = Object.values(partida.combate?.pnj ?? {}).filter((x) => encaja(x) && (x.pv === undefined || x.pv > 0));
  const posibles = [...(vivas.length ? vivas : cands), ...pnjs];
  if (posibles.length > 1) throw new NombreAmbiguo(`"${nombre}" puede ser varios (${posibles.map((x) => x.nombre).join(", ")}): di el nombre completo.`);
  const unica = vivas[0] ?? cands[0];
  return numeros(unica.nombre) === numeros(nombre) ? unica : undefined;
}

/** `exacto`: para los nombres que el programa ya guardó (orden de iniciativa, almas, estados…): quien salió de escena no se confunde con otro parecido. */
export function localizar(partida: Partida, nombre: string, exacto = false): Combatiente {
  const p = partida.personajes[nombre] ?? Object.values(partida.personajes).find((x) => igual(x.nombre, nombre));
  if (p) return { tipo: "pj", nombre: p.nombre, p };
  // Primero los nombres exactos (de criaturas y de PNJ); la coincidencia parcial, al final.
  const j = partida.jefes[nombre] ?? Object.values(partida.jefes).find((x) => igual(x.nombre, nombre));
  if (j) return { tipo: "criatura", nombre: j.nombre, j };
  const n = Object.values(partida.combate?.pnj ?? {}).find((x) => igual(x.nombre, nombre));
  if (n) return { tipo: "pnj", nombre: n.nombre, n };
  // Sin tildes ni signos («Tomas» por «Tomás»), si es el de uno solo.
  const clave = exacto ? "  " : palabras(nombre);
  if (clave !== "  ") {
    const igualSinTildes = (x: { nombre: string }) => palabras(x.nombre) === clave;
    const mismos: Combatiente[] = [
      ...Object.values(partida.personajes).filter(igualSinTildes).map((x) => ({ tipo: "pj" as const, nombre: x.nombre, p: x })),
      ...Object.values(partida.jefes).filter(igualSinTildes).map((x) => ({ tipo: "criatura" as const, nombre: x.nombre, j: x })),
      ...Object.values(partida.combate?.pnj ?? {}).filter(igualSinTildes).map((x) => ({ tipo: "pnj" as const, nombre: x.nombre, n: x })),
    ];
    if (mismos.length === 1) return mismos[0];
  }
  const corazon = corazonDe(partida, nombre); // el corazón de la Tarasca: solo se alcanza desde dentro (lo comprueba atacar)
  if (corazon) return { tipo: "criatura", nombre: corazon.nombre, j: corazon };
  const parcial = exacto ? undefined : criaturaEnEscena(partida, nombre);
  if (parcial) return { tipo: "criatura", nombre: parcial.nombre, j: parcial };
  throw new Error(
    `"${nombre}" no es un personaje, ni una criatura en escena, ni un PNJ del combate. Registra a los PNJ sin ficha en iniciativa (pnj) y a las criaturas con aparecer_criatura; si es una persona corriente: iniciativa {"participantes":[…los PJ…],"pnj":[{"nombre":"${nombre}","bono_ataque":…,"ca":…,"pv":…}]} y repite la acción. Criaturas en escena: ${Object.keys(partida.jefes).join(", ") || "ninguna"}.`,
  );
}

const NO_MUERTO_PJ = /no-muerto|no muerto|retornad|cadáver andante/i;

function templeDe(c: Combatiente): string | undefined {
  if (c.tipo === "pj") return c.p.condiciones.some((x) => NO_MUERTO_PJ.test(x)) ? "no-muerto" : c.p.raza;
  if (c.tipo === "criatura") return c.j.definicion.temple;
  return c.n.temple;
}

function veteraniaCombatiente(c: Combatiente): Veterania {
  if (c.tipo === "pj") return veteraniaDe(c.p);
  if (c.tipo === "pnj") return c.n.veterania ?? "curtido";
  // Las criaturas ya llevan su pericia en el bonificador de su ficha: solo fallan seguro con un 1.
  return "veterano";
}

const desDeCriatura = (c: Criatura) => Number(/DES\s*(\d+)/i.exec(c.atributos)?.[1] ?? 10);
const sabDeCriatura = (c: Criatura) => Number(/SAB\s*(\d+)/i.exec(c.atributos)?.[1] ?? 10);

function personalidadDe(c: Combatiente): Personalidad[] {
  const lista = c.tipo === "pj" ? c.p.personalidad : c.tipo === "criatura" ? c.j.definicion.personalidad : c.n.personalidad;
  return (lista ?? []).map((x) => PERSONALIDADES[x.toLowerCase()]).filter(Boolean);
}
const suma = (ps: Personalidad[], k: "deteccion" | "lectura" | "iniciativa" | "presion" | "torpeza" | "torpezaDespues") => ps.reduce((s, p) => s + (p[k] ?? 0), 0);

/** Bonificador para notar emboscadas (sentidos) o leer planes (lectura). */
function bonoAlerta(c: Combatiente, que: "deteccion" | "lectura"): { bono: number; detalle: string } {
  const sab = c.tipo === "pj" ? valor(c.p, "sab") : c.tipo === "criatura" ? sabDeCriatura(c.j.definicion) : (c.n.sab ?? 10);
  const vet = c.tipo === "criatura" ? 0 : OFICIO[veteraniaCombatiente(c)].deteccion;
  const tp = que === "deteccion" ? (temple(templeDe(c)).deteccion ?? 0) : 0;
  const pers = suma(personalidadDe(c), que);
  const ojos = que === "deteccion" && c.tipo === "pj" && ojosEnLaEspalda(c.p) ? 5 : 0; // Degollador nivel 8
  const partes = [`SAB ${signo(mod(sab))}`, vet ? `oficio ${signo(vet)}` : "", tp ? `temple ${signo(tp)}` : "", pers ? `carácter ${signo(pers)}` : "", ojos ? `ojos en la espalda ${signo(ojos)}` : ""];
  return { bono: mod(sab) + vet + tp + pers + ojos, detalle: partes.filter(Boolean).join(", ") };
}

const nuncaSorprendido = (c: Combatiente) =>
  (c.tipo === "pnj" && c.n.ficha?.raza === "Varg") || c.tipo === "criatura" && (!!c.j.definicion.presagios || c.j.definicion.rasgos.some((r) => /no puede ser sorprendid/i.test(r)));

function bonoIniciativa(c: Combatiente): { bono: number; modo: Modo; detalle: string } {
  const t = temple(templeDe(c));
  const of = c.tipo === "criatura" ? 0 : OFICIO[veteraniaCombatiente(c)].iniciativa;
  const estilo = c.tipo === "pj" ? (ESTILO_CLASE[c.p.clase] ?? SIN_ESTILO).iniciativa : 0;
  const des = c.tipo === "pj" ? valor(c.p, "des") : c.tipo === "criatura" ? desDeCriatura(c.j.definicion) : (c.n.des ?? 10);
  const presciencia = (c.tipo === "criatura" && c.j.definicion.rasgos.some((r) => /ventaja en iniciativa/i.test(r))) || (c.tipo === "pj" && esDegollador(c.p) && c.p.nivel >= nvl(3)); // Filo del asesino
  const pers = suma(personalidadDe(c), "iniciativa");
  const partes = [`DES ${signo(mod(des))}`, of ? `oficio ${signo(of)}` : "", t.iniciativa ? `temple ${signo(t.iniciativa)}` : "", estilo ? `clase ${signo(estilo)}` : "", pers ? `carácter ${signo(pers)}` : ""];
  const danza = arteDeCombatiente(c, "danza") ? 2 : 0; // Danza marchita: +2 a la iniciativa
  if (danza) partes.push("Danza marchita +2");
  return { bono: mod(des) + of + t.iniciativa + estilo + pers + danza, modo: presciencia ? "ventaja" : "normal", detalle: partes.filter(Boolean).join(", ") };
}

/** Si la iniciativa falla (un nombre que no existe, una táctica mal dada), el combate en curso se queda como estaba. */
export function tirarIniciativa(partida: Partida, nombres: string[], pnj: PnjCombate[], tactica?: Tactica): string {
  const previo = partida.combate;
  const copia = previo ? JSON.parse(JSON.stringify(previo)) : undefined;
  try { return tirarIniciativaInterna(partida, nombres, pnj, tactica); } catch (e) { partida.combate = copia ? previo : undefined; if (previo && copia) Object.assign(previo, copia); throw e; }
}

function tirarIniciativaInterna(partida: Partida, nombres: string[], pnj: PnjCombate[], tactica?: Tactica): string {
  const combate: EstadoCombate = { ronda: 1, orden: [], pnj: {}, sorprendidos: [], id: partida.combate?.id ?? `${partida.reloj?.segundos ?? 0}-${partida.secuencia?.total ?? 0}` };
  for (const n of pnj) combate.pnj[n.nombre] = { ...n, pv_max: n.pv_max ?? n.pv };
  partida.combate = combate;
  // Quien viene en las dos listas (participantes y pnj) o repetido entra una sola vez: si no, actuaría dos veces por asalto.
  const todos = [...nombres, ...pnj.map((n) => n.nombre)].map((n) => localizar(partida, n)).filter((c, i, l) => l.findIndex((o) => igual(o.nombre, c.nombre)) === i);
  const lineas: string[] = [];
  for (const cb of todos) if (cb.tipo === "pj") { const m = autoManos(cb.p); if (m) lineas.push(m); }

  // Bandos: quien tiende la emboscada o sigue el plan, y sus rivales.
  const enBando = (c: Combatiente) => !!tactica?.bando.some((b) => igual(b, c.nombre));
  if (tactica) {
    const fuera = tactica.bando.filter((b) => !todos.some((c) => igual(c.nombre, b)));
    if (fuera.length) throw new Error(`${fuera.join(", ")} no está entre los participantes del combate.`);
  }
  const bando = todos.filter(enBando);
  // El resto del grupo no es rival de sus propios compañeros: ni se le sorprende ni lee su plan. Pasó en partida real: Dionisio emboscó a un
  // ballestero, el motor dio a Dario por SORPRENDIDO y su jugador perdió el asalto.
  const delGrupo = (c: Combatiente) => c.tipo === "pj" || (c.tipo === "pnj" && !!c.n.aliado);
  const otros = todos.filter((c) => !enBando(c));
  const enfrente = bando.length ? otros.filter((c) => delGrupo(c) !== delGrupo(bando[0]!)) : otros;
  const rivales = enfrente.length ? enfrente : otros;
  const plan = tactica?.plan ? PLANES[tactica.plan] : undefined;

  // Emboscada: el sigilo del más torpe del bando contra la percepción de cada rival.
  if (tactica?.emboscada && bando.length) {
    const sigilos = bando.map((c) => {
      const des = c.tipo === "pj" ? valor(c.p, "des") : c.tipo === "criatura" ? desDeCriatura(c.j.definicion) : (c.n.des ?? 10);
      const of = c.tipo === "criatura" ? 0 : OFICIO[veteraniaCombatiente(c)].golpe;
      const clase = c.tipo === "pj" && /Degollador|Cazador/.test(c.p.clase) ? 2 : 0;
      const b = mod(des) + of + clase + (plan?.sigilo ?? 0);
      const t = tirar(`1d20${signo(b)}`);
      return { nombre: c.nombre, t };
    });
    const peor = sigilos.reduce((a, b) => (b.t.total < a.t.total ? b : a));
    lineas.push(`Emboscada — sigilo del bando: ${sigilos.map((x) => `${x.nombre} ${describir(x.t)}`).join("; ")}. Cuenta el más torpe: ${peor.nombre} (${peor.t.total}).`);
    const alerta = tactica.alerta ?? "normal";
    for (const r of rivales) {
      if (nuncaSorprendido(r)) {
        lineas.push(`${r.nombre}: no se le puede sorprender.`);
        continue;
      }
      const a = bonoAlerta(r, "deteccion");
      const extra = alerta === "dormidos" ? (r.tipo === "criatura" ? -5 : OFICIO[veteraniaCombatiente(r)].dormido) : ALERTAS[alerta];
      const pasiva = 10 + a.bono + extra;
      // Umbral cerrado: donde está la guarda, al grupo no lo sorprenden.
      const guardado = r.tipo === "pj" && !!partida.conjuros?.some((k) => k.h === "Umbral cerrado" && k.lugar === partida.mapa.posicion);
      const sorprendido = !guardado && peor.t.total > pasiva;
      if (sorprendido) combate.sorprendidos!.push(r.nombre);
      lineas.push(`${r.nombre}: percepción ${pasiva} [10, ${a.detalle}${extra ? `, ${alerta} ${signo(extra)}` : ""}] → ${sorprendido ? "SORPRENDIDO" : "lo ve venir"}`);
    }
  }

  // Plan: cada rival que no esté sorprendido puede leerlo.
  if (plan && tactica?.plan && plan.cd) {
    const leido: string[] = [];
    for (const r of rivales) {
      if (combate.sorprendidos!.includes(r.nombre)) continue;
      const a = bonoAlerta(r, "lectura");
      const t = tirar(`1d20${signo(a.bono)}`);
      const lee = t.total >= plan.cd;
      if (lee) leido.push(r.nombre);
      lineas.push(`${r.nombre} intenta leer el plan: ${describir(t)} [${a.detalle}] vs CD ${plan.cd} → ${lee ? "lo lee" : "cae en él"}`);
    }
    combate.plan = { bando: bando.map((c) => c.nombre), calidad: tactica.plan, leido_por: leido };
  }

  const tiradas = todos.map((c) => {
    const b = bonoIniciativa(c);
    const pl = plan && enBando(c) ? plan.iniciativa : 0;
    const t = tirar(`1d20${signo(b.bono + pl)}`, b.modo);
    lineas.push(`${c.nombre}: ${describir(t)}${b.modo === "ventaja" ? " (ventaja)" : ""} [${b.detalle}${pl ? `, plan ${signo(pl)}` : ""}]`);
    return { nombre: c.nombre, total: t.total, des: b.bono, sorprendido: combate.sorprendidos!.includes(c.nombre) };
  });
  // Los sorprendidos conservan su puesto: solo pierden el primer asalto.
  tiradas.sort((a, b) => b.total - a.total || b.des - a.des);
  combate.orden = tiradas.map(({ nombre, total }) => ({ nombre, total }));
  const sorpr = combate.sorprendidos!.length ? `\nSorprendidos (no actúan en el primer asalto; se les ataca con ventaja): ${combate.sorprendidos!.join(", ")}` : "";
  return `Iniciativa:\n${lineas.join("\n")}\nOrden: ${combate.orden.map((o) => `${o.nombre} (${o.total})`).join(" → ")}${sorpr}`;
}

/** Suma combatientes a un combate en curso (refuerzos, una criatura que aparece): tiran su iniciativa y entran en el orden. */
/** Si falla, el orden y los PNJ del combate quedan como estaban. */
export function agregarAlCombate(partida: Partida, nombres: string[], pnj: PnjCombate[] = []): string {
  const c0 = partida.combate;
  const copia = c0 ? JSON.parse(JSON.stringify(c0)) : undefined;
  try { return agregarAlCombateInterno(partida, nombres, pnj); } catch (e) { if (c0 && copia) { for (const k of Object.keys(c0)) delete (c0 as never as Record<string, unknown>)[k]; Object.assign(c0, copia); } throw e; }
}

function agregarAlCombateInterno(partida: Partida, nombres: string[], pnj: PnjCombate[] = []): string {
  const combate = partida.combate;
  if (!combate) throw new Error("No hay ningún combate en curso: empieza con iniciativa.");
  for (const n of pnj) combate.pnj[n.nombre] ??= { ...n, pv_max: n.pv_max ?? n.pv };
  const nuevos = [...new Set([...nombres, ...pnj.map((n) => n.nombre)].map((n) => localizar(partida, n).nombre))].filter((n) => !combate.orden.some((o) => igual(o.nombre, n)));
  const lineas: string[] = [];
  for (const n of nuevos) {
    const cb = localizar(partida, n);
    const b = bonoIniciativa(cb);
    const t = tirar(`1d20${signo(b.bono)}`, b.modo);
    lineas.push(`${cb.nombre}: ${describir(t)} [${b.detalle}]`);
    const pos = combate.orden.findIndex((o) => o.total < t.total);
    combate.orden.splice(pos < 0 ? combate.orden.length : pos, 0, { nombre: cb.nombre, total: t.total });
  }
  if (!nuevos.length) return "Todos ya estaban en el orden de iniciativa.";
  return `Se suma al combate:\n${lineas.join("\n")}\nOrden: ${combate.orden.map((o) => `${o.nombre} (${o.total})`).join(" → ")}`;
}

/** Fuera de combate sin haber muerto: el PNJ al que dejaron inconsciente o dormido por horas (un sueño de pocos asaltos no cuenta). */
export const noqueado = (n: PnjCombate): boolean => (n.pv === undefined || n.pv > 0) && (n.condiciones ?? []).some((c) => /^inconsciente|^noquead|^dormid[oa] \([^)]*hora/i.test(c));

/**
 * Un personaje que ataca (o recibe el ataque de un enemigo) sin estar en la iniciativa entra en ella. Pasó en partida real: el DM abrió la pelea solo
 * con Dario, Dionisio se tiró al agua a ayudarlo y peleó cinco asaltos fuera del orden (siempre con los nervios de quien golpea después).
 */
export function meterEnLaPelea(partida: Partida, nombre: string, d: { atacante?: string; lanzador?: string; objetivo?: string; reaccion?: boolean }): { texto: string; quienes: string[] } | "" {
  const c = partida.combate;
  if (!c || !c.orden.length) return "";
  const pj = (n: string | undefined) => { const p = n ? Object.values(partida.personajes).find((x) => igual(x.nombre, n) || (!!x.jugador && igual(x.jugador, n))) : undefined; return p && p.pv > 0 && !p.condiciones.includes("muerto") && !c.orden.some((o) => igual(o.nombre, p.nombre)) ? p.nombre : undefined; };
  const enLiza = (n: string | undefined) => !!n && c.orden.some((o) => igual(o.nombre, n)) && !Object.values(partida.personajes).some((p) => igual(p.nombre, n));
  const quien = pj(nombre === "lanzar_hechizo" ? d.lanzador : d.atacante), contra = pj(d.objetivo);
  const quienes = [...(quien && enLiza(d.objetivo) ? [quien] : []), ...(contra && enLiza(d.atacante) ? [contra] : [])];
  if (!quienes.length) return "";
  const texto = agregarAlCombate(partida, quienes);
  if (quien && quienes.includes(quien) && !d.reaccion) (c.entraron ??= {})[quien] = c.ronda; // ya juega este asalto: su puesto en el orden cuenta desde el siguiente
  return { texto: `${quienes.join(" y ")} entra${quienes.length > 1 ? "n" : ""} en la pelea. ${texto}`, quienes };
}
/** El ataque se rechazó: quien iba a entrar con él sigue fuera. */
export function sacarDeLaPelea(partida: Partida, e: { quienes: string[] }): void {
  const c = partida.combate;
  if (!c) return;
  c.orden = c.orden.filter((o) => !e.quienes.includes(o.nombre));
  for (const q of e.quienes) delete c.entraron?.[q];
}

/** Pasa al siguiente asalto: la sorpresa y el efecto del plan solo duran el primero. */
/** Lo que se recupera al empezar un asalto. */
function turnoNuevo(t: EstadoTurno): void {
  delete t.retirada; delete t.corrio; delete t.furtivo; delete t.salto; delete t.reaccion; delete t.ataques; delete t.subita; delete t.habilidad; delete t.legendarias; delete t.reaccionAtaques; delete t.presa; delete t.atacoLigero; delete t.adicional; delete t.interacciones; delete t.sangre; delete t.piedad; delete t.tambaleo; delete t.heridos; delete t.quemo; delete t.segoFilo; delete t.raices; delete t.distrajo; delete t.traspaso; delete t.movido; delete t.remolino;
}
/** El mensaje de quien actuaba mientras empezaba el asalto ha terminado: ahora sí, lo suyo queda libre para su turno de verdad. */
export function acabarTurnoEnCurso(partida: Partida): void {
  const c = partida.combate;
  if (!c?.sigue) return;
  const t = Object.entries(c.turnos ?? {}).find(([k]) => igual(k, c.sigue!))?.[1];
  if (t) { const { reaccion, reaccionAtaques } = t; turnoNuevo(t); if (reaccion) t.reaccion = reaccion; if (reaccionAtaques) t.reaccionAtaques = reaccionAtaques; delete t.corrioRonda; }
  delete c.sigue;
}

/**
 * `sigue`: el personaje cuyo turno se está contando. Si el DM abre el asalto antes de moverlo, lo que haga después aún es de su turno anterior.
 * Pasó en partida real: la carrera se apuntó al asalto nuevo y en su turno siguiente avanzó 0 m.
 */
export function siguienteAsalto(partida: Partida, sigue?: string): string {
  const c = partida.combate;
  if (!c) throw new Error("No hay ningún combate en curso: empieza con iniciativa.");
  c.ronda += 1;
  if (reglasEnemigos(partida)) c.en_suelo = Object.values(partida.personajes).filter((p) => p.pv <= 0 && !p.condiciones.includes("muerto")).map((p) => p.nombre);
  revisarHimnos(partida);
  delete c.avisoAsalto;
  const sueltos = retirarPuestas(partida);
  const fin = c.ronda === 2 && (c.sorprendidos?.length || c.plan) ? " Se acaban la sorpresa y la ventaja del plan." : "";
  c.sorprendidos = [];
  // Nuevo asalto: la reacción se recupera y lo que duraba "hasta su próximo turno" caduca.
  // Lo que dura «hasta su próximo turno» (esquivar, ayudar, preparar, paso elusivo) NO caduca aquí: caduca cuando ese combatiente actúa de nuevo.
  // Retirarse y correr solo valen en el turno propio: si no, quien mueve antes de actuar seguiría «retirado».
  const sigueEl = sigue && !c.sigue ? Object.keys(c.turnos ?? {}).find((k) => igual(k, sigue)) ?? sigue : undefined;
  for (const [k, t] of Object.entries(c.turnos ?? {})) {
    if (sigueEl && igual(k, sigueEl)) { delete t.reaccion; delete t.reaccionAtaques; if (t.corrioRonda === c.ronda - 1) t.corrioRonda = c.ronda; } // su turno aún no ha acabado: lo que gasta sigue contando
    else turnoNuevo(t);
  }
  if (sigueEl) c.sigue = sigueEl; else delete c.sigue;
  const pasadas = vencerAsalto(partida);
  const activas = condicionesActivas(partida);
  const canto = recuperacionesDelAsalto(partida);
  return `Asalto ${c.ronda}.${fin}${sueltos.length ? `\n${sueltos.join("\n")}` : ""}${canto.length ? `\n${canto.join("\n")}` : ""}${pasadas.length ? `\n${pasadas.join("\n")}` : ""}${activas.length ? `\nCondiciones activas (¿alguna debe terminar?):\n- ${activas.join("\n- ")}` : ""}`;
}

/** ¿Actúa el atacante antes que el objetivo en este combate? */
export function actuaAntes(partida: Partida, a: string, b: string): boolean {
  const orden = partida.combate?.orden ?? [];
  const ia = orden.findIndex((o) => igual(o.nombre, a));
  const ib = orden.findIndex((o) => igual(o.nombre, b));
  return ia >= 0 && ib >= 0 && ia < ib;
}

const CONDICIONES_DESVENTAJA = /jadeando/i; // condición propia de la magia; el resto vive en condiciones.ts

/** Al acabar el combate caducan las condiciones pasajeras (agarrado, derribado, aturdido…); las que duran (veneno, petrificado, agotamiento…) se quedan. */
export function limpiarTrasCombate(partida: Partida): void {
  const pasajeras = new Set(["agarrado", "derribado", "retenido", "tragado", "aturdido", "incapacitado", "asustado", "cegado", "ensordecido", "invisible", "hechizado"]);
  for (const p of Object.values(partida.personajes)) { p.condiciones = p.condiciones.filter((x) => !pasajeras.has(reconocer(x)?.id ?? "") && !/^marcado por runas/i.test(x)); delete p.unguento; delete p.himno; delete p.cestos; delete p.avatar; delete p.siega; delete p.guardia; delete p.quema_golpe; delete p.quema_salv; delete p.hueso_golpe; delete p.hueso_repetir; delete p.marca; delete p.traspasado; delete p.cobro_marca; delete p.savia; delete p.alma_gastada; } // el ungüento del Barbero dura hasta el fin del combate siguiente
  for (const j of Object.values(partida.jefes)) j.condiciones = [];
  limpiarEstados(partida, {}); // los estados por tipo de daño acaban con el combate (salvo corroído, hasta el descanso)
  // Tope: las criaturas que sobreviven (huyeron, se perdonaron…) se quedaban para siempre en `jefes` y en el estado del DM.
  // Se conservan las MAX_CRIATURAS_FUERA más recientes; de las más antiguas, caen primero las de peligro 3 o menos.
  const claves = Object.keys(partida.jefes);
  if (claves.length > MAX_CRIATURAS_FUERA) {
    const sobran = claves.length - MAX_CRIATURAS_FUERA;
    const orden = [...claves.entries()].sort((a, b) => ((partida.jefes[a[1]].definicion.peligro ?? 0) > 3 ? 1 : 0) - ((partida.jefes[b[1]].definicion.peligro ?? 0) > 3 ? 1 : 0) || a[0] - b[0]);
    for (const [, k] of orden.slice(0, sobran)) { devolverRobos(partida, partida.jefes[k]); delete partida.jefes[k]; }
  }
}
/** Criaturas vivas que se conservan en la partida al acabar un combate (las más antiguas se retiran). */
export const MAX_CRIATURAS_FUERA = 24;

/** ¿Sigue alguien con ese nombre en escena? (Un nombre que encaja con varios cuenta como que sí.) */
export function estaPresente(partida: Partida, nombre: string): boolean {
  try { localizar(partida, nombre); return true; } catch (e) { return e instanceof NombreAmbiguo; }
}

/** Por qué un combatiente no puede actuar ni reaccionar (null = puede). */
export function puedeActuar(c: Combatiente): string | null {
  const e = efectos(condsDe(c));
  if (c.tipo === "pj" && c.p.condiciones.includes("muerto")) return `${c.nombre} está muerto`;
  if (c.tipo === "pj" && c.p.pv <= 0) return `${c.nombre} está a 0 PV`;
  if (c.tipo === "criatura" && c.j.pv <= 0) return `${c.nombre} ha caído`;
  if (c.tipo === "pnj" && c.n.pv !== undefined && c.n.pv <= 0) return `${c.nombre} ha caído`;
  if (e.incapacitado) return `${c.nombre} está ${e.motivos.join(", ")}: no puede actuar ni reaccionar`;
  if (e.agotamiento >= 6) return `${c.nombre} ha muerto de agotamiento`;
  return null;
}

/** Gasta un ataque de la acción de quien lanza algo que no es un arma (un explosivo), con los mismos límites que atacar. Lanza el error SIN tocar nada. */
export function gastarAtaque(partida: Partida, at: Combatiente): void {
  const c = partida.combate, no = puedeActuar(at);
  if (no) throw new Error(`${no}: no puede lanzar nada.`);
  if (at.tipo === "pj" && at.p.negado) throw errorNegado(at.p, "no puede atacar a distancia");
  if (at.tipo === "pj" && at.p.forma) throw new Error(`${at.nombre} está en forma de ${at.p.forma.nombre}: no puede lanzar objetos.`);
  if (!c) return;
  if (c.ronda === 1 && c.sorprendidos?.some((x) => igual(x, at.nombre))) throw new Error(`${at.nombre} está sorprendido: no puede actuar en el primer asalto.`);
  const t = turnoDe(partida, at.nombre);
  if ((t.ataques ?? 0) >= ataquesPorAsalto(at, t, acelerado(partida, at.nombre))) throw new Error(`${at.nombre} ya gastó su acción de este asalto: no puede lanzar nada más. Si es un asalto nuevo, usa siguiente_asalto.`);
  t.ataques = (t.ataques ?? 0) + 1;
  if (t.adicional !== "esquivar") t.esquiva = false;
  if (t.adicional !== "retirarse") t.retirada = false;
  if (t.adicional !== "correr") t.corrio = false;
  t.pasoElusivo = false; delete t.preparada;
  if (t.protege && t.protege.ronda !== c.ronda) delete t.protege;
  const a = cubiertoDe(partida, at.nombre);
  if (a?.tipo === "total") a.tipo = "tres_cuartos"; // hay que asomarse para lanzar
}

/** Una criatura que ha muerto sale de escena: se devuelve lo que robó y se quita del orden de iniciativa. */
export function retirarCaido(partida: Partida, j: EstadoJefe): string[] {
  if (j.definicion.tarasca) { const d = devolverRobos(partida, j); tarascaCae(partida, j); return d; } // cae sin morir (o, por el corazón, muere)
  const devueltos = devolverRobos(partida, j);
  liberarTragados(partida, j.nombre); // quien estaba dentro sale (el aviso lo da presionDeDano)
  registrarBaja(partida, j.nombre, pxCriatura(j.definicion)); // su experiencia se reparte al cerrar el combate
  for (const pj of Object.values(partida.personajes)) if (segadorNuevo(pj)) for (const a of pj.almas ?? []) if (igual(a.nombre, j.nombre)) a.muerto = true; // Segador: su alma pasa a ser «segada»
  for (const pj of Object.values(partida.personajes)) if (pj.marca && igual(pj.marca.nombre, j.nombre)) pj.marca.muerta = true; // Acreedor: su marca ha muerto (paga al cerrar la acción)
  if (j.definicion.negador && partida.mano && !partida.mano.caidos?.includes("cirujano")) (partida.mano.caidos ??= []).push("cirujano"); // uno de los Cinco menos
  anotarCaida(partida, j.definicion); // demonios: se atiende al cerrar la acción
  delete partida.jefes[j.nombre];
  if (partida.combate) partida.combate.orden = partida.combate.orden.filter((o) => !igual(o.nombre, j.nombre));
  return devueltos;
}

export function condsDe(c: Combatiente): string[] {
  return c.tipo === "pj" ? c.p.condiciones : c.tipo === "criatura" ? (c.j.condiciones ??= []) : (c.n.condiciones ??= []);
}

/** Ataques de la acción de Atacar de una criatura: el «(xN)» de su ficha (el mayor) o un «Ataque múltiple» de sus rasgos; por defecto 1; con cabezas cortables (`cabezas` = las que le quedan), nunca más que ellas. */
export function ataquesDeCriatura(c: Criatura, cabezas?: number): number {
  let n = 1;
  for (const l of c.ataques) { const m = /\(x\s*(\d+)/i.exec(l); if (m) n = Math.max(n, Number(m[1])); }
  for (const r of c.rasgos) { const m = /(?:ataque m[uú]ltiple|multiataque)\D{0,40}?(\d+)/i.exec(r); if (m) n = Math.max(n, Number(m[1])); }
  return c.cabezas && cabezas !== undefined ? Math.min(n, cabezas) : n; // cada cabeza cortada es un ataque menos (cabezas.ts)
}

/** Acciones legendarias por ronda de una criatura («2 acciones legendarias por ronda» en sus rasgos); 0 si no tiene. */
export function legendariasDe(c: Criatura): number {
  for (const r of c.rasgos) { const m = /(\d+)\s+acciones legendarias/i.exec(r); if (m) return Number(m[1]); }
  return 0;
}

/** Ataques que puede hacer un combatiente con su acción de Atacar en un asalto. */
function ataquesPorAsalto(c: Combatiente, t: EstadoTurno, extra = 0): number {
  if (c.tipo === "pj") return ataquesPorAccion(c.p) * (t.subita ? 2 : 1) + extra;
  if (c.tipo === "criatura") return ataquesDeCriatura(c.j.definicion, c.j.cabezas) + extra;
  return Math.max(1, Math.min(4, c.n.ataques_por_asalto ?? 1)) + extra;
}

/** Criaturas y PNJ: una acción de Atacar por asalto (N ataques), una reacción y las legendarias del jefe. Lanza el error SIN tocar nada. */
function exigirAccionDisponible(partida: Partida, d: DatosAtaque, at: Combatiente): void {
  if (!partida.combate || d.mano_secundaria || d.sin_contar) return;
  if (at.tipo === "pj" && !d.reaccion) return; // los PJ llevan su cuenta de ataques por acción aparte (Ataque adicional)
  const t = turnoDe(partida, at.nombre);
  const leg = at.tipo === "criatura" ? legendariasDe(at.j.definicion) : 0;
  const pie = `Para un asalto nuevo usa siguiente_asalto.`;
  if (d.legendaria && at.tipo !== "pj") {
    if (!leg) throw new Error(`${at.nombre} no tiene acciones legendarias: quita legendaria: true.`);
    if ((t.legendarias ?? 0) >= leg) throw new Error(`${at.nombre} ya gastó sus ${leg} acciones legendarias de este asalto. ${pie}`);
    return;
  }
  if (d.reaccion) {
    const permitidas = Math.max(1, t.remolino?.length ?? 0); // la Contracorriente en remolino contesta a cada rival una vez
    if ((t.reaccionAtaques ?? 0) >= permitidas) throw new Error(`${at.nombre} ya atacó como reacción este asalto (1 de 1: solo tiene una reacción por asalto). ${pie}`);
    return;
  }
  const max = ataquesPorAsalto(at, t, acelerado(partida, at.nombre));
  if ((t.ataques ?? 0) >= max)
    throw new Error(`${at.nombre} ya ha actuado este asalto (${t.ataques ?? 0} de ${max} ataque${max > 1 ? "s" : ""}). Cada criatura actúa UNA vez por asalto, en su iniciativa: no la hagas atacar de nuevo en el turno de otro. Si es una reacción (ataque de oportunidad, etc.) pasa reaccion: true; ${leg ? `si es una acción legendaria (${leg} por asalto), legendaria: true; ` : ""}${pie}`);
}

/** Habilidad de criatura: una por asalto salvo las de acción adicional o legendarias (esas, por su pozo). Lanza el error SIN tocar nada. */
export function exigirHabilidadDisponible(partida: Partida, j: EstadoJefe, h: { nombre: string; descripcion: string }, legendaria: boolean): { legendaria: boolean; contar: boolean } {
  const texto = `${h.nombre} ${h.descripcion}`;
  const leg = legendaria || /acci[oó]n(?:es)? legendaria/i.test(texto);
  if (!partida.combate) return { legendaria: false, contar: false };
  const t = turnoDe(partida, j.nombre);
  if (leg) {
    const n = legendariasDe(j.definicion);
    if (!n) throw new Error(`${j.nombre} no tiene acciones legendarias: quita legendaria: true.`);
    if ((t.legendarias ?? 0) >= n) throw new Error(`${j.nombre} ya gastó sus ${n} acciones legendarias de este asalto. Para un asalto nuevo usa siguiente_asalto.`);
    return { legendaria: true, contar: true };
  }
  if (/acci[oó]n adicional/i.test(texto)) return { legendaria: false, contar: false };
  if (t.habilidad) throw new Error(`${j.nombre} ya usó una habilidad este asalto (1 de 1). Cada criatura actúa UNA vez por asalto, en su iniciativa: no la hagas actuar de nuevo en el turno de otro. ${j.definicion.rasgos.some((r) => /acciones legendarias/i.test(r)) ? "Si es una acción legendaria, legendaria: true. " : ""}Para un asalto nuevo usa siguiente_asalto.`);
  return { legendaria: false, contar: true };
}

/** Gasta la habilidad (o la legendaria) una vez usada con éxito. */
export function gastarHabilidad(partida: Partida, j: EstadoJefe, r: { legendaria: boolean; contar: boolean }): void {
  if (!r.contar) return;
  const t = turnoDe(partida, j.nombre);
  if (r.legendaria) t.legendarias = (t.legendarias ?? 0) + 1; else t.habilidad = true;
}

/** Quién ha actuado ya en el asalto y quién falta (para el DM): una línea por combatiente, en orden de iniciativa. */
export function estadoDelAsalto(partida: Partida): string {
  const c = partida.combate;
  if (!c) return "";
  const filas = c.orden.map((o) => {
    let cb: Combatiente | null = null;
    try { cb = localizar(partida, o.nombre, true); } catch { /* ya no está en escena */ }
    if (!cb || !estaVivo(cb)) return null;
    const t = turnoDe(partida, o.nombre);
    const max = ataquesPorAsalto(cb, t);
    const leg = cb.tipo === "criatura" ? legendariasDe(cb.j.definicion) : 0;
    const actuo = (t.ataques ?? 0) > 0 || !!t.habilidad || !!t.adicional || !!t.subita || (!!t.corrio && t.corrioRonda === c.ronda);
    const partes = [`acción ${t.ataques ?? 0}/${max} ataques${t.habilidad ? " + habilidad" : ""}`, t.reaccion ? "reacción gastada" : "reacción libre"];
    if (leg) partes.push(`legendarias ${leg - (t.legendarias ?? 0)}/${leg}`);
    return { nombre: cb.nombre, actuo, linea: `- ${cb.nombre}: ${partes.join(" · ")}`.slice(0, 120) };
  }).filter((x): x is { nombre: string; actuo: boolean; linea: string } => !!x);
  const ya = filas.filter((f) => f.actuo).map((f) => f.nombre), faltan = filas.filter((f) => !f.actuo).map((f) => f.nombre);
  return `Asalto ${c.ronda} — ya actuaron: ${ya.join(", ") || "nadie"}; faltan: ${faltan.join(", ") || "nadie"} (en orden de iniciativa)\n${filas.map((f) => f.linea).join("\n")}`;
}

/** Aplica, quita o consulta una condición de un personaje, criatura o PNJ en combate. */
export function turnoDe(partida: Partida, nombre: string): EstadoTurno {
  const c = partida.combate;
  if (!c) return {};
  c.turnos ??= {};
  const clave = Object.keys(c.turnos).find((k) => igual(k, nombre)) ?? nombre;
  return (c.turnos[clave] ??= {});
}

export function aplicarCondicion(
  partida: Partida,
  d: { objetivo: string; accion: "aplicar" | "quitar" | "ver"; condicion?: string; nota?: string; nivel?: number },
): string {
  const c = localizar(partida, d.objetivo);
  const lista = condsDe(c);
  if (d.accion === "ver") {
    const t = textoEfectos(lista);
    return `${c.nombre}: ${lista.length ? lista.join(", ") : "sin condiciones"}${t ? `\n${t}` : ""}`;
  }
  if (!d.condicion) throw new Error("Di qué condición (p. ej. paralizado, derribado, agotamiento).");
  if (d.accion === "quitar") {
    const antes = lista.length;
    const resto = lista.filter((x) => !mismaCondicion(x, d.condicion!) && !x.toLowerCase().includes(d.condicion!.toLowerCase()));
    lista.splice(0, lista.length, ...resto);
    const cq = reconocer(d.condicion); if (cq) olvidarEstado(partida, c.nombre, cq.id);
    if (cq?.id === "canto" && c.tipo === "pj" && lista.length !== antes) return `${c.nombre} ya no está ${d.condicion}.\n${recordar(partida, c.p)}`;
    return lista.length === antes ? `${c.nombre} no tenía «${d.condicion}».` : `${c.nombre} ya no está ${d.condicion}.`;
  }
  const inmune = c.tipo === "criatura" ? condicionInmune(inmunidadesCondicionDe(c.j), d.condicion) : c.tipo === "pnj" ? condicionInmune(inmunidadesCondicionDe(c.n), d.condicion) : undefined;
  if (inmune) return `${c.nombre} es inmune a la condición ${inmune} (su ficha): no se aplica «${d.condicion}». No lo narres como efecto.`;
  if (c.tipo === "pj" && esSubespecie(c.p, "pez_linterna") && VE_EN_OSCURIDAD_MAGICA.test(`${d.condicion} ${d.nota ?? ""}`.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""))) // Ojos de abismo: la oscuridad mágica de área no le da desventaja ni le oculta
    return `${c.nombre} es un Pez linterna: ve a través de la oscuridad mágica (Ojos de abismo) y no sufre «${d.condicion}». No se aplica; no lo narres como efecto (la ceguera por salvación fallada de Tinta negra, Cegar o Noche cerrada sí se aplica).`;
  if (c.tipo === "pj" && c.p.raza === RAZA_CENIZO) { // Corazón de brasa y Ojos de brasa
    if (/quemad/i.test(d.condicion)) return `${c.nombre} es Cenizo: su Corazón de brasa lo hace INMUNE a «quemado». No se aplica; no lo narres como efecto (el daño de fuego sí lo resiste a la mitad).`;
    if (esCegueraDeHumo(`${d.condicion} ${d.nota ?? ""}`)) return `${c.nombre} es Cenizo: sus Ojos de brasa ven a través del humo y la ceniza (visión en la oscuridad de 18 m). No se aplica «${d.condicion}»; no lo narres como efecto.`;
  }
  const cat = reconocer(d.condicion);
  if (c.tipo === "pj" && enFormaDemoniaca(c.p) && (cat?.id === "asustado" || cat?.id === "envenenado")) return `${c.nombre} está en su forma demoníaca: es inmune al miedo y al veneno. No se aplica «${d.condicion}».`;
  const esAgot = /agotamiento/i.test(d.condicion);
  let texto = d.condicion;
  if (esAgot) {
    const nuevo = Math.min(6, d.nivel ?? (nivelAgotamiento(lista) + 1));
    const resto = lista.filter((x) => !/agotamiento/i.test(x));
    lista.splice(0, lista.length, ...resto);
    texto = `agotamiento ${nuevo}`;
    if (nuevo >= 6) {
      if (c.tipo === "pj") { c.p.pv = 0; if (!c.p.condiciones.includes("muerto")) c.p.condiciones.push("muerto"); }
      else if (c.tipo === "criatura") { c.j.pv = 0; retirarCaido(partida, c.j); }
    }
  } else if (lista.some((x) => mismaCondicion(x, d.condicion!))) {
    return `${c.nombre} ya está ${cat?.nombre ?? d.condicion}.`;
  }
  if (d.nota) texto += ` (${d.nota})`;
  lista.push(texto);
  // «Quemado» puesto a mano también arde y caduca como el de un golpe de fuego (3 asaltos; fuera de combate, por reloj): queda registrado.
  if (cat?.id === "quemado") registrarEstado(partida, { nombre: c.nombre, id: "quemado", texto, tipo: "fuego", asaltos: 3 });
  // Quien queda incapacitado suelta a todos los que tenía agarrados.
  const recupera = (cat?.id === "ensordecido" || cat?.id === "tapones") && c.tipo === "pj" && bajoElCanto(c.p) ? intentarRecuperar(partida, c.p, cdCanto(partida), "deja de oír el canto").join("\n") : "";
  const soltados = cat?.incapacitado ? soltarAgarrados(partida, c.nombre) : [];
  const t = (recupera ? `${recupera}\n` : "") + textoEfectos([texto]) + (soltados.length ? `${textoEfectos([texto]) ? "\n" : ""}${c.nombre} suelta a ${soltados.join(", ")}.` : "");
  return `${c.nombre}: ${texto}.${t ? `\nEfecto: ${t}` : cat ? "" : "\n(No está en el catálogo: es texto libre, sin efecto automático.)"}${esAgot && nivelAgotamiento(lista) >= 6 ? "\n☠ Agotamiento 6: muere." : ""}`;
}

/** Quita «agarrado (por X)» / «agarrado (cadenas de X)» de todos los que tenía agarrados X. */
export function soltarAgarrados(partida: Partida, agarrador: string): string[] {
  const out: string[] = [];
  const quitar = (nombre: string, lista: string[] | undefined) => {
    if (!lista) return;
    const resto = lista.filter((x) => !(reconocer(x)?.id === "agarrado" && new RegExp(`(?:por|cadenas de) ${agarrador.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\)`, "i").test(x)));
    if (resto.length !== lista.length) { lista.splice(0, lista.length, ...resto); out.push(nombre); }
  };
  for (const p of Object.values(partida.personajes)) quitar(p.nombre, p.condiciones);
  for (const j of Object.values(partida.jefes)) quitar(j.nombre, j.condiciones);
  for (const n of Object.values(partida.combate?.pnj ?? {})) quitar(n.nombre, n.condiciones);
  return out;
}

/** Condiciones activas de todos los presentes en el combate (para recordarlas al empezar cada asalto). */
export function condicionesActivas(partida: Partida): string[] {
  const out: string[] = [];
  const vistos = new Set<string>();
  const poner = (nombre: string, conds: string[]) => {
    const e = efectos(conds);
    if (!conds.length || vistos.has(nombre)) return;
    vistos.add(nombre);
    out.push(`${nombre}: ${conds.join(", ")}${e.incapacitado ? " (no actúa)" : ""}`);
  };
  for (const p of Object.values(partida.personajes)) poner(p.nombre, p.condiciones.filter((x) => x !== "muerto"));
  for (const j of Object.values(partida.jefes)) if (j.pv > 0) poner(j.nombre, j.condiciones ?? []);
  for (const n of Object.values(partida.combate?.pnj ?? {})) poner(n.nombre, n.condiciones ?? []);
  return out;
}

export interface DatosAtaque {
  atacante: string;
  objetivo: string;
  arma?: string;
  dano?: string;
  a_distancia?: boolean;
  atributo?: "fue" | "des" | "car" | "sab" | "int";
  bono_arma?: number;
  /** Fuente del daño para las resistencias «no mágicas» de la criatura atacada: true si el arma es mágica (se deduce si es un objeto encantado del inventario). */
  magico?: boolean;
  /** Material del arma para «salvo plata» y vulnerabilidades a un material (plata, llama gris…). */
  material?: string;
  bono?: number;
  ventaja?: boolean;
  desventaja?: boolean;
  ca?: number;
  /** Tipo canónico del daño (el esquema ya traduce los alias). */
  tipo_dano?: TipoDano;
  /** Región a la que apunta, o "hueco" para buscar las juntas de la armadura. */
  apuntar?: Ubicacion | "hueco";
  /** Cobertura del objetivo: media (+2 CA), tres_cuartos (+5) o total (no se le puede atacar). */
  cobertura?: "media" | "tres_cuartos" | "total" | "ninguna";
  /** Castigo divino del Caballero Juramentado (nivel 4+): gasta 5 PV de su reserva y añade dados de daño radiante. */
  castigo?: boolean;
  /** Es un ataque hecho como reacción (en turno ajeno): no cuenta como su turno. */
  reaccion?: boolean;
  /** Acción legendaria de un jefe (entre los turnos de otros): no gasta su acción normal; tiene N por asalto. */
  legendaria?: boolean;
  /** Pelea con dos armas: ataca con el arma ligera de la mano secundaria (acción adicional). */
  mano_secundaria?: boolean;
  /** Filo del Cuervo (técnica Desarmar): si impacta, el rival salva (FUE o DES) o suelta el arma. */
  desarmar?: boolean;
  /** Piedra de Karak (Practicante, Golpe de yunque): el golpe aplasta la armadura (como un martillo: penetra la armadura). */
  yunque?: boolean;
  /** Estilo de lucha con arma a dos manos: repite los 1 y 2 de los dados de daño. */
  repetir_bajos?: boolean;
  /** Barbero-Cirujano: golpea un nervio (brazo, pierna o columna): puede incapacitar. */
  nervio?: "brazo" | "pierna" | "columna";
  /** Cerbatana del Degollador: qué dardo sopla (por defecto, uno impregnado si tiene). */
  dardo?: "sano" | "impregnado" | "hiel" | "amapola";
  /** PNJ o criatura que combate sobre la cubierta de una nave (los PJ ya lo saben por estar a bordo). */
  en_cubierta?: boolean;
  /** Golpe demoledor (dote): con arma pesada, −5 al ataque y +10 al daño. */
  golpe_demoledor?: boolean;
  /** El daño ya trae los dados del ataque furtivo (la presa estudiada los pone antes). */
  con_furtivo?: boolean;
  /** No es la acción de Atacar (un rayo de la Descarga sobrenatural): no cuenta para el Ataque adicional. */
  sin_contar?: boolean;
  /** Berserker: false = no ataca con temeridad (por defecto lo hace solo, con ventaja pero dándola a los enemigos). */
  temerario?: boolean;
  /** Esgrimista (dote): es un duelo uno contra uno: ventaja en su primer ataque del combate. */
  duelo?: boolean;
  /** true: este golpe elemental no deja estado (fuego → quemado, eléctrico → paralizado…; ver estados.ts). */
  sin_estado?: boolean;
  /** Subespecie del Tritón: descarga (Anguila), embestida (Pez espada, sin plano) o manada (Orca, sin plano). */
  rasgo?: "descarga" | "embestida" | "manada";
  /** CD fija del estado que deja este golpe (la pone el motor: Aguijón de la Raya). */
  cd_estado?: number;
  /** Nervios (BALANCE §28.4): true = pelea a oscuras (sin luz); false = hay luz aunque sea de noche. Por defecto, de noche (calendario o reloj), sin visión en la oscuridad y sin que nadie en pie lleve una antorcha, linterna o farol, cuenta como oscuridad. */
  oscuridad?: boolean;
  /** Nervios (BALANCE §28.4): presión de miedo que el DM añade por lo que ve el PJ (1 = escena de horror; 2 = algo devastador). Quien no se achanta (sinTerror) no la sufre. */
  presion_extra?: number;
  /** Ataque natural que es una ACCIÓN ADICIONAL (Golpe de cola del Draconiano): la pone el motor; gasta la acción adicional del asalto. */
  adicional_racial?: string;
}

/** CD de los rasgos de subespecie y raza con salvación (Aguijón, Descarga, Destello, Aliento de ácido): 8 + competencia + CON. */
export const cdSubespecie = (p: Personaje): number => 8 + competencia(p) + mod(valor(p, "con"));

/** Embestida del Pez espada: ¿el último movimiento sobre el plano fue de 6 m o más en línea recta hacia el objetivo? Sin movimiento registrado, solo si el DM lo afirma (rasgo «embestida»). */
function embestidaValida(partida: Partida, ob: Combatiente, t: EstadoTurno, explicita: boolean): { aplica: boolean; nota: string } {
  const tr = t.tramo;
  if (tr) {
    const largo = Math.hypot(tr.x1 - tr.x0, tr.y1 - tr.y0);
    if ((t.movido ?? 0) - largo > 1) return { aplica: false, nota: "antes de la carrera se movió en este mismo asalto (apartarse y volver no cuenta: la carrera es todo su movimiento)" };
    if (largo < CARRERA_EMBESTIDA - 0.05) return { aplica: false, nota: `su último movimiento fue de ${Math.round(largo * 10) / 10} m y hacen falta ${CARRERA_EMBESTIDA}` };
    const k = Object.keys(partida.plano?.puntos ?? {}).find((x) => x.toLowerCase() === ob.nombre.toLowerCase());
    const dest = k ? partida.plano!.puntos[k] : undefined;
    if (dest) {
      const wx = dest.x - tr.x0, wy = dest.y - tr.y0, w = Math.hypot(wx, wy);
      if (w > 0.05 && ((tr.x1 - tr.x0) * wx + (tr.y1 - tr.y0) * wy) / (largo * w) < 0.9) return { aplica: false, nota: "no corrió en línea recta hacia el objetivo" };
    }
    return { aplica: true, nota: `${Math.round(largo * 10) / 10} m en línea recta` };
  }
  return explicita ? { aplica: true, nota: "carrera de 6 m confirmada por el DM" } : { aplica: false, nota: "" };
}


export interface ResultadoAtaque {
  texto: string;
  aviso: string;
  /** Criatura que ha caído con este ataque (para devolver lo que robó y sacarla de escena). */
  muerto?: string;
  /** Cómo salió la tirada y cuánto daño pasó la armadura (para efectos que dependen de herir: dardos con veneno). */
  resultado?: "torpeza" | "fallo" | "roce" | "impacto" | "critico";
  dano?: number;
}

/** Bonificador de ataque de una criatura: el que se pasa o el del ataque nombrado (o el primero) de su ficha. */
function bonoCriatura(c: Criatura, arma?: string): number {
  const linea = (arma && c.ataques.find((a) => a.toLowerCase().includes(arma.toLowerCase()))) || c.ataques[0] || "";
  const m = /:\s*\+(\d+)/.exec(linea);
  if (!m) throw new Error(`No encuentro el bonificador de ataque de ${c.nombre}: pásalo en "bono".`);
  return Number(m[1]);
}

function doblarDados(expr: string): string {
  return expr.replace(/(\d*)d(\d+)/gi, (_, n, c) => `${(Number(n) || 1) * 2}d${c}`);
}

/** Tira una expresión de daño que puede sumar varios grupos de dados ("2d6+3+1d8"). */
function tirarDano(expr: string, repetirBajos = false): { total: number; texto: string } {
  const partes = expr.replace(/\s+/g, "").replace(/-/g, "+-").split("+").filter(Boolean);
  let total = 0;
  const textos: string[] = [];
  for (const parte of partes) {
    if (/d/i.test(parte)) {
      let t = tirar(parte.replace(/^-/, ""));
      if (repetirBajos && !parte.startsWith("-") && t.dados.some((x) => x <= 2)) {
        // Estilo con arma a dos manos: solo se repiten los dados que sacaron 1 o 2 (y se queda con el nuevo resultado).
        const caras = Number(/d(\d+)/i.exec(parte)?.[1] ?? 6);
        const nuevosDados = t.dados.map((x) => (x <= 2 ? tirar(`1d${caras}`).dados[0] : x));
        textos.push(`(repite ${t.dados.filter((x) => x <= 2).length} dado(s) de ${parte}[${t.dados.join(",")}])`);
        const modif = Number(/([+-]\d+)$/.exec(parte)?.[1] ?? 0);
        t = { ...t, dados: nuevosDados, total: nuevosDados.reduce((a, b) => a + b, 0) + modif };
      }
      const v = parte.startsWith("-") ? -t.total : t.total;
      total += v;
      textos.push(`${parte}[${t.dados.join(",")}]`);
    } else {
      total += Number(parte);
      textos.push(parte);
    }
  }
  return { total: Math.max(0, total), texto: `${textos.join(" + ")} = ${Math.max(0, total)}` };
}


/** Mordisco, Mordisco vampírico, Aguijón, Cabezazo, Golpe de cola y Llama sagrada: ataques de raza con daño propio. Devuelve los datos completados, o null si no es uno de ellos. */
function ataqueRacial(partida: Partida, d: DatosAtaque): DatosAtaque | null {
  const arma = (d.arma ?? "").toLowerCase().trim();
  if (!arma) return null;
  let at: Combatiente;
  try { at = localizar(partida, d.atacante); } catch { return null; }
  if (at.tipo !== "pj") return null;
  const p = at.p;
  if (/^mordisco vamp[ií]rico$/.test(arma)) {
    if (p.raza !== "Nacido Pálido") throw new Error(`${p.nombre} no es un Nacido Pálido: no tiene Mordisco vampírico.`);
    if ((p.gastados?.["Mordisco vampírico"] ?? 0) >= 1) throw new Error(`${p.nombre} ya usó su Mordisco vampírico (1 por descanso corto).`);
    return { ...d, dano: d.dano ?? `1d4${signo(mod(valor(p, "con")))}`, atributo: d.atributo ?? (valor(p, "fue") >= valor(p, "des") ? "fue" : "des"), tipo_dano: d.tipo_dano ?? "perforante", a_distancia: false };
  }
  if (/^aguij[oó]n( de cola)?$/.test(arma)) {
    if (!esSubespecie(p, "raya")) throw new Error(`${p.nombre} no es un Tritón de la subespecie Raya: no tiene Aguijón de cola.`);
    if ((p.gastados?.[USO_AGUIJON] ?? 0) >= 1) throw new Error(`${p.nombre} ya usó su Aguijón de cola (1 por descanso corto).`);
    return { ...d, dano: d.dano ?? `1d4${signo(mod(valor(p, "fue")))}`, atributo: d.atributo ?? "fue", tipo_dano: d.tipo_dano ?? "veneno", a_distancia: false, cd_estado: d.cd_estado ?? cdSubespecie(p) };
  }
  if (/^mordisco$/.test(arma) && esSubespecie(p, "tiburon")) { // Tiburón: acción adicional, una vez por asalto, 1d6 perforante sin FUE; no cuenta como ataque de la acción de Atacar (como el Golpe de cola)
    return { ...d, arma: ARMA_MORDISCO, dano: d.dano ?? `${DANO_MORDISCO}${MORDISCO_SUMA_FUE ? signo(mod(valor(p, "fue"))) : ""}`, atributo: d.atributo ?? "fue", tipo_dano: d.tipo_dano ?? "perforante", a_distancia: false, sin_contar: true, adicional_racial: ARMA_MORDISCO };
  }
  if (/^mordisco$/.test(arma)) {
    if (p.raza !== "Varg" && p.raza !== "Nacido Pálido") return null;
    return { ...d, dano: d.dano ?? `1d6${signo(mod(valor(p, "fue")))}`, atributo: d.atributo ?? "fue", tipo_dano: d.tipo_dano ?? "perforante", a_distancia: false };
  }
  if (/^cabezazo$/.test(arma)) { // Cuernos del Draconiano: ataque natural, cuenta como un ataque de la acción de Atacar
    if (!esDraconiano(p)) throw new Error(`${p.nombre} no es un Draconiano de Hollín: no tiene cuernos para un Cabezazo.`);
    return { ...d, dano: d.dano ?? `${DANO_CABEZAZO}${signo(mod(valor(p, "fue")))}`, atributo: d.atributo ?? "fue", tipo_dano: d.tipo_dano ?? "contundente", a_distancia: false };
  }
  if (/^(golpe de )?cola$/.test(arma)) { // Cola del Draconiano: acción adicional, una vez por asalto; no cuenta como ataque de la acción de Atacar
    if (!esDraconiano(p)) throw new Error(`${p.nombre} no es un Draconiano de Hollín: no tiene cola para un Golpe de cola.`);
    return { ...d, arma: ARMA_COLA, dano: d.dano ?? `${DANO_COLA}${COLA_SUMA_FUE ? signo(mod(valor(p, "fue"))) : ""}`, atributo: d.atributo ?? "fue", tipo_dano: d.tipo_dano ?? "contundente", a_distancia: false, sin_contar: true, adicional_racial: ARMA_COLA };
  }
  if (/^llama sagrada$/.test(arma)) {
    if (p.raza !== "Cenizo") throw new Error(`${p.nombre} no es un Cenizo: no conoce el truco Llama sagrada.`);
    // Chispa divina (BALANCE §25.3): +1 dado radiante en los niveles nvl(5), nvl(9) y nvl(13); antes subía en el 5, 11 y 17 sin desplazar.
    return { ...d, dano: d.dano ?? `${dadosLlama(p.nivel)}d8`, tipo_dano: d.tipo_dano ?? "radiante", atributo: "sab", a_distancia: true, sin_contar: true };
  }
  return null;
}

/** Druida: un ataque de un invocado lo ordena su dueño con la acción adicional (una por asalto para todos sus invocados). Rellena bono, daño, tipo y alcance; el invocado ataca una vez por asalto (lo exige exigirAccionDisponible). */
function ataqueInvocado(partida: Partida, d: DatosAtaque): DatosAtaque | null {
  let at: Combatiente;
  try { at = localizar(partida, d.atacante); } catch { return null; }
  if (at.tipo !== "pnj" || !at.n.invocado) return null;
  const inv = at.n.invocado;
  if (!partida.combate) throw new Error(`${at.nombre} solo actúa en combate.`);
  if (at.n.pv !== undefined && at.n.pv <= 0) throw new Error(`${at.nombre} ya se ha desvanecido (0 PV).`);
  const dueno = localizar(partida, inv.dueno);
  if (dueno.tipo !== "pj") throw new Error(`${at.nombre} no tiene a su dueño en la escena.`);
  const no = puedeActuar(dueno);
  if (no) throw new Error(`${no}: no puede ordenar a ${at.nombre}.`);
  if (condsDe(at).length && efectos(condsDe(at)).incapacitado) throw new Error(`${at.nombre} está incapacitado y no obedece.`);
  if ((turnoDe(partida, at.nombre).ataques ?? 0) >= 1) throw new Error(`${at.nombre} ya actuó este asalto (los invocados atacan una vez por asalto). Para un asalto nuevo usa siguiente_asalto.`);
  const t = turnoDe(partida, dueno.nombre);
  if (t.adicional && t.adicional !== ORDEN_ADICIONAL) throw new Error(`${dueno.nombre} ya usó su acción adicional este asalto (${t.adicional}): ordenar a ${at.nombre} es una acción adicional.`);
  t.adicional = ORDEN_ADICIONAL; // si el ataque se rechaza, ataqueCompleto devuelve los turnos como estaban
  return { ...d, arma: inv.ataque, dano: inv.dano, tipo_dano: (d.tipo_dano ?? inv.tipoDano) as DatosAtaque["tipo_dano"], a_distancia: !!inv.distancia, bono_arma: 0, ...(inv.sinEstado ? { sin_estado: true } : { cd_estado: inv.cd }) };
}

/** Forma salvaje: el Druida pelea con las armas del animal (su bono, daño y tipo); las de explorar no pelean. */
function ataqueEnForma(partida: Partida, d: DatosAtaque): DatosAtaque | null {
  const p = Object.values(partida.personajes).find((x) => igual(x.nombre, d.atacante));
  if (!p?.forma) return null;
  const f = p.forma;
  if (!f.ataque) throw new Error(`${p.nombre} es ${f.nombre.toLowerCase()}: esa forma no pelea (puede huir, explorar o volver).`);
  return { ...d, arma: f.ataque, dano: f.dano, tipo_dano: f.tipoDano as DatosAtaque["tipo_dano"], a_distancia: false, atributo: "fue", bono_arma: 0 };
}

/** Bando a grandes rasgos: los personajes jugadores por un lado; criaturas y PNJ por el otro. */
/** Armas que llegan a quien vuela bajo. */
const ARMA_CON_ALCANCE = /lanza|alabarda|\bpica\b|guada[ñn]a|l[aá]tigo|cadena|alcance/i;
const ladoDe = (c: Combatiente) => (c.tipo === "pj" ? "pj" : "otros");
/** Hay papeles de runas dispuestos en la escena, o uno clavado en este combatiente. */
const conRunas = (partida: Partida, c: Combatiente): boolean => !!partida.runas || condsDe(c).some((x) => /marcado por runas/i.test(x));
/** Algún Cazador en pie lo tiene marcado y las runas lo alcanzan: ataca con desventaja. */
export const marcadoConRunas = (partida: Partida, c: Combatiente): boolean => conRunas(partida, c) && Object.values(partida.personajes).some((p) => marcaA(p, c.nombre));
const estaVivo = (c: Combatiente) => (c.tipo === "pj" ? c.p.pv > 0 && !c.p.condiciones.includes("muerto") : c.tipo === "criatura" ? c.j.pv > 0 : (c.n.pv ?? 1) > 0);
/** Aliados (mismo bando, vivos) del combatiente `c` que están a 1,5 m (2,2 m en diagonal) de `de`. */
function aliadosJuntoA(partida: Partida, c: Combatiente, de: Combatiente): Combatiente[] {
  const out: Combatiente[] = [];
  for (const o of partida.combate?.orden ?? []) {
    if (igual(o.nombre, c.nombre) || igual(o.nombre, de.nombre)) continue;
    let x: Combatiente; try { x = localizar(partida, o.nombre, true); } catch { continue; }
    if (ladoDe(x) !== ladoDe(c) || !estaVivo(x)) continue;
    const dd = distanciaPlano(partida, x.nombre, de.nombre);
    if (dd && dd.metros <= 2.2) out.push(x);
  }
  return out;
}

/** Ataque furtivo del Degollador fuera de la presa estudiada: arma sutil o a distancia, con ventaja, o con un aliado pegado al objetivo y sin desventaja.
 *  Devuelve los dados que suma y por qué, o null. Si el DM ya los puso en el daño (más de un dado), no se suman otra vez. */
function furtivoDe(partida: Partida, d: DatosAtaque, at: Combatiente, ob: Combatiente, modo: Modo, distancia: boolean): { dados: string; por: string } | null {
  if (at.tipo !== "pj" || !esDegollador(at.p) || modo === "desventaja" || selloDe(at.p.sellos, "Ataque furtivo") || armaduraBloqueaFurtivo(at.p)) return null;
  const arma = d.arma ?? at.p.manos?.principal ?? "";
  if (/cerbatana/i.test(arma) || (!distancia && !propiedades(arma)?.sutil)) return null;
  if (partida.combate && turnoDe(partida, at.nombre).furtivo) return null;
  const aliado = modo === "ventaja" ? undefined : trabadoCon(partida, at, ob);
  if (modo !== "ventaja" && !aliado) return null;
  return { dados: `${furtivoDados(at.p.nivel)}d6`, por: aliado ? `${aliado} lo tiene ocupado` : "ataca con ventaja" };
}
/** Un aliado pegado al objetivo: por el plano y, si falta alguno en él, por quién golpeó a quién. */
function trabadoCon(partida: Partida, at: Combatiente, ob: Combatiente): string | undefined {
  const cerca = aliadosJuntoA(partida, at, ob).find((x) => !efectos(condsDe(x)).incapacitado);
  if (cerca) return cerca.nombre;
  const frente = (n: string) => partida.combate?.turnos?.[n]?.frente ?? "";
  for (const o of partida.combate?.orden ?? []) {
    if (igual(o.nombre, at.nombre) || igual(o.nombre, ob.nombre)) continue;
    let x: Combatiente; try { x = localizar(partida, o.nombre, true); } catch { continue; }
    if (ladoDe(x) !== ladoDe(at) || !estaVivo(x) || efectos(condsDe(x)).incapacitado || distanciaPlano(partida, x.nombre, ob.nombre)) continue;
    if (igual(frente(x.nombre), ob.nombre) || igual(frente(ob.nombre), x.nombre)) return x.nombre;
  }
  return undefined;
}
const dadosEn = (dano: string) => [...dano.matchAll(/(\d*)d\d+/gi)].reduce((s, m) => s + Number(m[1] || 1), 0);

const LUZ = /antorcha|linterna|farol|l[aá]mpara|\bvela\b/i;
const activoPJ = (p: Personaje) => p.pv > 0 && !p.condiciones.includes("muerto") && !p.condiciones.includes("inconsciente");
/** ¿Es de noche cerrada? Con calendario, por la luz de su región y estación; sin él, de las 21:00 a las 05:00 (noche y madrugada del reloj). */
function esDeNoche(partida: Partida): boolean {
  const luz = luzActual(partida);
  if (luz) return luz.estado === "noche cerrada";
  if (!partida.reloj) return false;
  const h = Math.floor((partida.reloj.segundos % 86400) / 3600);
  return h >= 21 || h < 5;
}
/** Presiones de MIEDO por la situación que sufre un PJ al atacar (BALANCE §28.4), además del rival terrible: inferioridad numérica (los rivales superan en 2 o más a los PJ en pie), un aliado caído en este combate (los PNJ con `aliado: true` cuentan como aliados, no como rivales) y oscuridad
 *  (sin visión en la oscuridad). Solo los PJ en combate: las criaturas nunca sufren nervios. */
function presionesDeSituacion(partida: Partida, at: Combatiente, d: DatosAtaque): string[] {
  if (at.tipo !== "pj" || !partida.combate) return [];
  if (veteraniaDe(at.p) === "veterano" || veteraniaDe(at.p) === "leyenda") return []; // niveles bajos: al veterano estas presiones no lo mueven (el miedo a un rival terrible, sí)
  let aliados = 0, caidos = 0, rivales = 0;
  for (const o of partida.combate.orden) {
    let c: Combatiente; try { c = localizar(partida, o.nombre, true); } catch { continue; }
    // Un PNJ con `aliado: true` lucha del lado de los jugadores: cuenta a favor (en pie) o como aliado caído (a 0 PV), nunca como rival.
    const delGrupo = c.tipo === "pj" || (c.tipo === "pnj" && !!c.n.aliado);
    if (delGrupo) { if (c.tipo === "pj" ? activoPJ(c.p) : estaVivo(c)) aliados++; else caidos++; } else if (estaVivo(c)) rivales++;
  }
  const out: string[] = [];
  if (rivales >= aliados + 2 && rivales * 2 > aliados * 3) out.push("inferioridad numérica"); // 2 o más de diferencia y la mitad más (4 PJ: desde 7 rivales; 2 PJ: desde 4; 1 PJ: desde 3)
  if (caidos > 0 && caidos * 2 >= caidos + aliados) out.push("aliado caído"); // la mitad del grupo o más está en el suelo (4 PJ: 2 caídos; 2 PJ: 1)
  const conLuz = Object.values(partida.personajes).some((p) => activoPJ(p) && (p.inventario.some((x) => LUZ.test(x)) || tieneSol(p))); // (o una astilla del sol engarzada) // alguien en pie lleva una antorcha, linterna o farol
  if ((d.oscuridad ?? (esDeNoche(partida) && !conLuz)) && visionEnOscuridad(at.p) <= 0) out.push("oscuridad");
  return out;
}

/** Filo del Cuervo (Muralla de cuervos, Maestro) y Callejón (Arrastre, Maestro): a veces otro recibe el golpe en lugar del objetivo. */
function redirigirAtaque(partida: Partida, d: DatosAtaque, at: Combatiente, ob: Combatiente): { objetivo: string; nota: string; desventaja?: boolean } | null {
  const combate = partida.combate;
  if (!combate || d.reaccion) return null;
  const dist = (a: string, b: string) => distanciaPlano(partida, a, b)?.metros;
  // Confundir: ataca al más cercano, sea quien sea. Cadena de guardia: el golpe va a quien lanzó.
  if (confundido(partida, at.nombre)) {
    const otros = combate.orden.flatMap((o) => { if (igual(o.nombre, at.nombre)) return []; let c: Combatiente; try { c = localizar(partida, o.nombre, true); } catch { return []; } return estaVivo(c) ? [{ c, m: dist(at.nombre, c.nombre) ?? 1000 }] : []; });
    if (otros.length) {
      const min = Math.min(...otros.map((o) => o.m)), cerca = otros.filter((o) => o.m === min);
      const elegido = cerca[cerca.length > 1 ? tirar(`1d${cerca.length}`).total - 1 : 0]!.c;
      if (!igual(elegido.nombre, ob.nombre)) return { objetivo: elegido.nombre, nota: `🌀 Confundir: ${at.nombre} no distingue amigos de enemigos y ataca a quien tiene más cerca, ${elegido.nombre}.` };
    }
  }
  const cadena = guardianDe(partida, ob.nombre);
  if (cadena && cadena.usado !== combate.ronda && !igual(cadena.de, at.nombre) && !igual(cadena.de, ob.nombre)) {
    let g: Combatiente | undefined; try { g = localizar(partida, cadena.de, true); } catch { g = undefined; }
    if (g && estaVivo(g) && !efectos(condsDe(g)).incapacitado && !turnoDe(partida, g.nombre).reaccion) {
      cadena.usado = combate.ronda;
      turnoDe(partida, g.nombre).reaccion = true;
      return { objetivo: g.nombre, nota: `⛓ Cadena de guardia: el golpe contra ${ob.nombre} va a ${g.nombre}.` };
    }
  }
  // Arrastre: tiene agarrado a alguien y lo usa de escudo contra los ataques a distancia.
  if (d.a_distancia && arteDeCombatiente(ob, "callejon") && maestriaDe(ob) === 3) {
    for (const o of combate.orden) {
      if (igual(o.nombre, at.nombre) || igual(o.nombre, ob.nombre)) continue;
      let c: Combatiente; try { c = localizar(partida, o.nombre, true); } catch { continue; }
      if (condsDe(c).some((x) => reconocer(x)?.id === "agarrado" && new RegExp(`(?:por|cadenas de) ${ob.nombre}\\)`, "i").test(x)))
        return { objetivo: c.nombre, nota: `🛡 Arrastre (Callejón de Aldenmar): ${ob.nombre} se escuda tras ${c.nombre}, a quien tiene agarrado, y el ataque de ${at.nombre} se lo lleva él.` };
    }
  }
  // Muralla de cuervos: un Maestro del Filo del Cuervo cubre a un aliado adyacente y recibe el golpe cuerpo a cuerpo por él.
  if (!d.a_distancia) {
    for (const o of combate.orden) {
      if (igual(o.nombre, ob.nombre) || igual(o.nombre, at.nombre)) continue;
      let g: Combatiente; try { g = localizar(partida, o.nombre, true); } catch { continue; }
      if (ladoDe(g) !== ladoDe(ob) || !estaVivo(g) || !arteDeCombatiente(g, "cuervo") || maestriaDe(g) < 3) continue;
      if (efectos(condsDe(g)).incapacitado || turnoDe(partida, g.nombre).reaccion) continue;
      const a = dist(g.nombre, ob.nombre), b = dist(g.nombre, at.nombre);
      if (a === undefined || b === undefined || a > 2.2 || b > 2.2) continue; // adyacente, diagonal incluida (1,5 m y 2,1 m)
      turnoDe(partida, g.nombre).reaccion = true;
      return { objetivo: g.nombre, desventaja: true, nota: `🛡 Muralla de cuervos (Filo del Cuervo): ${g.nombre} se interpone y recibe el golpe dirigido a ${ob.nombre} (el atacante tiene desventaja). Gasta su reacción.` };
    }
  }
  return null;
}

export function atacar(partida: Partida, d: DatosAtaque): ResultadoAtaque {
  // Ataques raciales con su propio daño (si el DM no lo da): Mordisco del Varg y del Nacido Pálido, Llama sagrada del Cenizo.
  const racial = ataqueRacial(partida, d);
  if (racial) d = racial;
  const invocado = ataqueInvocado(partida, d);
  if (invocado) d = invocado;
  const animal = ataqueEnForma(partida, d);
  if (animal) d = animal;
  if (d.dano && !/^[0-9dD+\-\s]+$/.test(d.dano)) throw new Error(`Daño no válido «${d.dano}»: usa solo dados y números, como «1d8+3» o «2d6+4+1d6» (el tipo de daño va en tipo_dano, no en el texto).`);
  const at = localizar(partida, d.atacante);
  exigirAccionDisponible(partida, d, at); // antes de cualquier efecto (la Muralla gasta reacciones): si se excede, se rechaza sin tocar nada
  if (d.adicional_racial && partida.combate) { const ya = turnoDe(partida, at.nombre).adicional; if (ya) throw new Error(`${at.nombre} ya usó su acción adicional este asalto (${ya}): el ${d.adicional_racial} es una acción adicional, una vez por asalto.`); }
  let ob = localizar(partida, d.objetivo);
  const redir = redirigirAtaque(partida, d, at, ob);
  let notaRedir = "";
  if (redir) { ob = localizar(partida, redir.objetivo); d = { ...d, objetivo: redir.objetivo, desventaja: d.desventaja || redir.desventaja }; notaRedir = redir.nota; }
  if (ob.tipo === "pj" && ob.p.condiciones.includes("muerto")) throw new Error(`${ob.nombre} ya está muerto: no se le puede atacar.`);
  // Vuelo: el cuerpo a cuerpo desde el suelo no llega sin un arma de alcance (o alas propias).
  if (!d.a_distancia && volando(partida, ob.nombre) && !volando(partida, at.nombre) && !ARMA_CON_ALCANCE.test(d.arma ?? (at.tipo === "pj" ? at.p.manos?.principal ?? "" : "")) && !(at.tipo === "criatura" && /volar/i.test(at.j.definicion.velocidad ?? "")))
    throw new Error(`${ob.nombre} está volando: ${at.nombre} no llega cuerpo a cuerpo. Usa un ataque a distancia (a_distancia: true) o un arma con alcance.`);
  if (at.tipo === "pj" && ob.tipo === "criatura" && ob.j.definicion.canto && bajoElCanto(at.p)) throw new Error(`${at.nombre} está bajo el canto: no percibe a ${ob.nombre} ni sabe que existe, así que no puede designarla como objetivo. No la menciones al narrarle; que lo rompan sus compañeros o los oídos tapados (condicion quitar «bajo el canto»).`);
  // Tragado: cobertura total frente a lo de fuera, y desde dentro solo se ataca a quien lo tragó (cuerpo a cuerpo, con arma cortante o perforante).
  const tragaOb = tragadoPor(condsDe(ob)), tragaAt = tragadoPor(condsDe(at));
  const corazon = ob.tipo === "criatura" && ob.j.definicion.tarasca === "corazon"; // dentro, cualquier arma lo alcanza
  if (corazon) exigirAlCorazon(partida, at.nombre);
  if (at.tipo === "pnj" && at.n.ficha && ob.tipo === "pj") exigirRemate(partida, at.nombre, ob.p);
  if (tragaOb && !igual(tragaOb, at.nombre)) throw new Error(`${ob.nombre} está tragado por ${tragaOb}: tiene cobertura total frente a todo lo de fuera. Los aliados solo pueden ayudarlo dañando a ${tragaOb} (cada daño cuenta como presión para que lo escupa).`);
  if (tragaAt && !corazon) {
    if (!igual(tragaAt, ob.nombre)) throw new Error(`${at.nombre} está tragado por ${tragaAt}: desde dentro solo puede atacar a ${tragaAt}.`);
    const tipoDentro = d.tipo_dano ?? deVocabularioArmadura(reconocerArma(d.arma)?.tipo);
    if (d.a_distancia || tipoDentro === "contundente") throw new Error(`${at.nombre} está dentro de ${tragaAt}: solo puede atacar cuerpo a cuerpo con arma cortante o perforante (o lanzar un conjuro y aplicar el daño con danar_criatura {por: «${at.nombre}»}).`);
  }
  if (ob.tipo === "pnj" && ob.n.pv !== undefined && ob.n.pv <= 0) throw new Error(`${ob.nombre} ya ha caído (0 PV): no se le puede atacar.`);
  // Enemigo con ficha: su arma y su daño si el DM no los pone.
  const suFicha = at.tipo === "pnj" ? at.n.ficha : undefined;
  let notaFicha = "";
  // La ficha manda: un enemigo con oficio no pega más de lo que dice su ficha aunque el DM pase otro daño (menos, sí; y lo que no es un arma, como un frasco de fuego, va aparte).
  if (suFicha && d.dano && mediaDados(d.dano) > mediaDados(suFicha.dano) && (!d.arma || igual(d.arma, suFicha.arma) || !!propiedades(d.arma) || !!reconocerArma(d.arma))) {
    notaFicha = `Daño de ${at.nombre} según su ficha: ${suFicha.dano} (no ${d.dano}).`;
    d = { ...d, dano: suFicha.dano };
  }
  if (suFicha && !d.dano) d = { ...d, dano: suFicha.dano, arma: d.arma ?? suFicha.arma, tipo_dano: d.tipo_dano ?? suFicha.tipo_dano, a_distancia: d.a_distancia ?? suFicha.distancia };
  const distancia = !!d.a_distancia;
  const arena = distancia && bajoLaArena(partida) && !esDelDesierto(at); // tormenta de arena: a más de 9 m no se ve a nadie
  if (arena) { const x = fueraDeVista(partida, at.nombre, ob.nombre, distanciaPlano(partida, at.nombre, ob.nombre)?.metros); if (x) throw new Error(x); }
  // La Tarasca: el caparazón devuelve los proyectiles mágicos; sus golpes derriban lo que dé cobertura.
  if (ob.tipo === "criatura" && ob.j.definicion.tarasca === "bestia" && at.tipo === "pj" && d.arma && esProyectil(d.arma)) {
    const r = rebote(partida, at.p, d.arma, d.dano);
    if (r) return { texto: r, aviso: r, resultado: "fallo" };
  }
  if (at.tipo === "criatura" && at.j.definicion.tarasca) { d = { ...d, cobertura: "ninguna" }; descubrir(partida, ob.nombre); }
  const sal = bloqueoDeSal(partida, at, ob, distancia);
  if (sal) return { texto: sal, aviso: sal, resultado: "fallo" };
  const vet = veteraniaCombatiente(at);
  const of = OFICIO[vet];
  const tp = temple(templeDe(at));
  const estilo = at.tipo === "pj" ? (ESTILO_CLASE[at.p.clase] ?? SIN_ESTILO) : SIN_ESTILO;
  const desglose: string[] = [];

  // Bonificador
  let bono: number;
  if (at.tipo === "pj") {
    const p = at.p;
    const attr = d.atributo ?? (distancia ? "des" : valor(p, "des") > valor(p, "fue") ? "des" : "fue");
    const mAttr = mod(valor(p, attr));
    // El daño de un arma llega sin su modificador («1d4» en vez de «1d4+3»): se lo suma el programa. Pasó en partida real con una daga lanzada.
    if (d.dano && d.arma && !d.mano_secundaria && mAttr > 0 && (attr === "fue" || attr === "des") && propiedades(d.arma) && !/cerbatana/i.test(d.arma) && /^\s*\d*d\d+(\s*\+\s*\d*d\d+)*\s*$/i.test(d.dano)) {
      d = { ...d, dano: `${d.dano.trim()}${signo(mAttr)}` };
      desglose.push(`daño con su modificador: ${signo(mAttr)}`);
    }
    const merma = mermaFue(p);
    if (merma && d.dano && attr === "fue") { // Fuerza mermada: si el daño llega con el modificador de antes de la pérdida, se corrige
      const sin = mod(valor(p, "fue") + merma), m = /([+-]\s*\d+)\s*$/.exec(d.dano);
      if (m && sin !== mAttr && Number(m[1].replace(/\s/g, "")) === sin) { d = { ...d, dano: d.dano.slice(0, m.index) + signo(mAttr) }; desglose.push(`daño corregido por Fuerza mermada: ${signo(mAttr)}`); }
    }
    const comp = competencia(p);
    const extraTemple = distancia ? tp.distancia : tp.cuerpo;
    const extraClase = distancia ? estilo.distancia : estilo.cuerpo;
    bono = mAttr + comp + of.golpe + extraTemple + extraClase + (d.bono_arma ?? 0);
    if (at.p.forma) bono = at.p.forma.bono!; // Forma salvaje: el del animal
    desglose.push(`${attr.toUpperCase()} ${signo(mAttr)}`, `competencia ${signo(comp)}`);
    if (of.golpe) desglose.push(`${vet} ${signo(of.golpe)}`);
    if (extraTemple) desglose.push(`raza ${signo(extraTemple)}`);
    if (extraClase) desglose.push(`clase ${signo(extraClase)}`);
    if (d.bono_arma) desglose.push(`arma ${signo(d.bono_arma)}`);
  } else if (at.tipo === "criatura") {
    bono = (d.bono ?? bonoCriatura(at.j.definicion, d.arma)) + (d.bono_arma ?? 0);
    desglose.push(`ataque ${signo(bono)}`);
    const dur = exentaDeDureza(at.j.definicion) ? null : paramsDureza(partida); // dureza (solo con `reglas_dureza`; jefes exentos): +ataque y +% de daño por nivel
    if (dur?.atq) { bono += dur.atq; desglose.push(`dureza ${signo(dur.atq)}`); }
    if (dur && d.dano) { const x = extraDano(d.dano, dur.danoPct); if (x) d = { ...d, dano: d.dano + x }; }
  } else {
    bono = (d.bono ?? at.n.bono_ataque) + of.golpe + (distancia ? tp.distancia : tp.cuerpo) + (d.bono_arma ?? 0);
    desglose.push(`base ${signo(d.bono ?? at.n.bono_ataque)}`);
    if (of.golpe) desglose.push(`${vet} ${signo(of.golpe)}`);
    const extra = distancia ? tp.distancia : tp.cuerpo;
    if (extra) desglose.push(`temple ${signo(extra)}`);
  }

  // Piedra de Karak, Golpe de yunque (Practicante): el golpe aplasta la armadura (se resuelve como un martillo de guerra).
  if (d.yunque) {
    if (!arteDeCombatiente(at, "piedra")) throw new Error(`${at.nombre} no domina la Piedra de Karak: no puede dar un golpe de yunque.`);
    if (maestriaDe(at) < 2) throw new Error(`${at.nombre} aún no tiene la maestría para el Golpe de yunque (hace falta Practicante).`);
    d = { ...d, arma: `${d.arma ?? "golpe"} (golpe de yunque, como un martillo)`, tipo_dano: "contundente" };
    desglose.push("golpe de yunque (aplasta la armadura)");
  }
  if (d.golpe_demoledor) {
    if (at.tipo !== "pj" || !tiene(at.p, "golpe_demoledor")) throw new Error(`${at.nombre} no tiene la dote Golpe demoledor.`);
    const arma = propiedades(d.arma ?? at.p.manos?.principal);
    if (!(arma?.pesada || arma?.dosManos || at.p.manos?.dosManos)) throw new Error("Golpe demoledor pide un arma pesada o a dos manos.");
    if (!d.dano) throw new Error("Golpe demoledor suma +10 al daño: pasa dano.");
    bono -= 5; desglose.push("golpe demoledor −5");
    d = { ...d, dano: `${d.dano}+10` };
  }

  // Defensa
  // La cobertura recordada vale contra lo que llega de lejos; quien golpea cuerpo a cuerpo ya la ha rodeado (salvo que el DM diga otra cosa).
  const cobertura = d.cobertura ?? (distancia ? coberturaFrente(partida, ob.nombre, at.nombre) : undefined);
  if (cobertura === "total") throw new Error(`${ob.nombre} tiene cobertura total${d.cobertura ? "" : " (se puso a cubierto)"}: no se le puede atacar directamente (rodéalo, destruye la cobertura o usa un efecto de área; si el atacante ya lo ve sin nada en medio, cobertura: «ninguna»).`);
  const cobBono = bonoCobertura(cobertura);
  // Piedra de Karak, Postura de muro: +1 a la CA contra cuerpo a cuerpo si no ha corrido ni se ha retirado este asalto.
  const posturaMuro = !distancia && ob.tipo === "pj" && arteDeCombatiente(ob, "piedra") && !(partida.combate && (turnoDe(partida, ob.nombre).corrio || turnoDe(partida, ob.nombre).retirada)) ? 1 : 0;
  // Cazador de Brujas (partidas nuevas): la CA contra el enemigo que tiene marcado y, con Guardia cerrada, contra quien ya lo golpeó este asalto.
  const marcaCa = ob.tipo === "pj" && marcaA(ob.p, at.nombre) ? BONO_MARCA : 0;
  const guardiaCa = ob.tipo === "pj" && ob.p.tactica === "guardia" && partida.combate && turnoDe(partida, ob.nombre).golpeado_por?.some((x) => igual(x, at.nombre)) ? BONO_GUARDIA : 0;
  const ca = marcaCa + guardiaCa + cobBono + posturaMuro - efectos(condsDe(ob)).caMenos + (d.ca ?? (ob.tipo === "pj" ? caEfectiva(ob.p) : ob.tipo === "criatura" ? ob.j.definicion.ca : ob.n.ca)); // corroído: −1

  // Filo del Cuervo: +1 al ataque por cada aliado adyacente al objetivo (máx. +2) y, desde Practicante (Cuña), ventaja si hay uno.
  let aliadosCuervo = 0;
  if (arteDeCombatiente(at, "cuervo") && !distancia) {
    aliadosCuervo = aliadosJuntoA(partida, at, ob).length;
    if (aliadosCuervo) { const b = Math.min(2, aliadosCuervo); bono += b; desglose.push(`Filo del Cuervo ${signo(b)} (${aliadosCuervo} aliado(s) junto al objetivo)`); }
  }
  // Cazador de manada (Orca): +1 al ataque si un aliado ya está junto al objetivo (sobre el plano, o el DM lo afirma con rasgo «manada»).
  if (at.tipo === "pj" && esSubespecie(at.p, "orca") && (d.rasgo === "manada" || aliadosJuntoA(partida, at, ob).length > 0)) { bono += 1; desglose.push("Cazador de manada +1 (un aliado junto al objetivo)"); }
  // Ventaja y desventaja
  let ventaja = !!d.ventaja;
  if (aliadosCuervo && maestriaDe(at) >= 2) { ventaja = true; }
  let desventaja = !!d.desventaja;
  const motivos: string[] = [];
  const combate = partida.combate;
  const primerAsalto = combate?.ronda === 1;
  const sorprendido = (n: string) => primerAsalto && !!combate?.sorprendidos?.some((x) => igual(x, n));
  // Primero las validaciones: si el ataque no puede hacerse, no se gasta nada (ni la ayuda ni la esquiva).
  if (at.tipo === "pj" && at.p.negado && (distancia || d.castigo)) throw errorNegado(at.p, distancia ? "no puede atacar a distancia" : "su castigo no prende");
  if (at.tipo === "pnj" && at.n.invocado) { const amo = Object.values(partida.personajes).find((x) => igual(x.nombre, (at as { n: PnjCombate }).n.invocado!.dueno)); if (amo?.negado) throw errorNegado(amo, `${at.nombre} no obedece`); }
  if (d.castigo && at.tipo === "pj" && (at.p.en_sala || at.p.condiciones.includes("apagado"))) throw new Error(`Aquí el castigo divino de ${at.nombre} no prende (${at.p.en_sala ? "Sala Sin Cielo" : "apagado por la Primera Mano"}): ataca sin castigo.`);
  if (d.castigo && suFicha) {
    if (!tieneHab(at.tipo === "pnj" ? at.n : undefined, "castigo") || !suFicha.usos.castigo) throw new Error(`${at.nombre} no tiene castigo (o ya lo gastó).`);
  } else if (d.castigo) {
    if (at.tipo !== "pj" || !esCaballero(at.p)) throw new Error("El castigo divino es solo del Caballero Juramentado.");
    if (at.p.nivel < nvl(2)) throw new Error(`${at.nombre} aún no tiene el castigo divino (nivel 4).`);
    if (selloDe(at.p.sellos, "Castigo divino")) throw new Error(`${at.nombre} tiene sellado su castigo divino (su alma está en manos de un Segador): no puede usarlo.`);
    if (!d.dano) throw new Error("El castigo divino suma dados al daño del ataque: pasa dano.");
    if (!juramentoActivo(at.p)) throw new Error(`${at.nombre} no tiene poder: ${at.p.juramento ? "su juramento está roto o perdido" : "aún no ha jurado"}.`);
    if ((at.p.juramento?.reserva ?? 0) < 5) throw new Error(`${at.nombre} no tiene 5 PV en su reserva de imposición de manos para el castigo divino.`);
  }
  if (d.rasgo === "descarga") {
    if (at.tipo !== "pj" || !esSubespecie(at.p, "anguila")) throw new Error("La Descarga es solo del Tritón de la subespecie Anguila.");
    if (distancia) throw new Error("La Descarga va en un ataque cuerpo a cuerpo.");
    if (!d.dano) throw new Error("La Descarga suma 1d6 eléctrico al daño del ataque: pasa dano.");
    if ((at.p.gastados?.[USO_DESCARGA] ?? 0) >= 1) throw new Error(`${at.nombre} ya usó su Descarga (1 por descanso corto).`);
  }
  if (d.rasgo === "embestida" && (at.tipo !== "pj" || !esSubespecie(at.p, "pez_espada"))) throw new Error("La Embestida es solo del Tritón de la subespecie Pez espada.");
  if (d.rasgo === "manada" && (at.tipo !== "pj" || !esSubespecie(at.p, "orca"))) throw new Error("Cazador de manada es solo del Tritón de la subespecie Orca.");
  const noPuede = puedeActuar(at);
  if (noPuede) throw new Error(`${noPuede}: no puede atacar.`);
  if (sorprendido(at.nombre)) throw new Error(`${at.nombre} está sorprendido: no puede actuar en el primer asalto. Cuando empiece el siguiente, usa siguiente_asalto.`);
  const efAt = efectos(condsDe(at));
  // Lo pasivo de los enemigos con oficio (formación, temeridad, quien cubre al objetivo…).
  const furiaSuya = suFicha && !d.reaccion && !puedeActuar(at) && !sorprendido(at.nombre) ? furiaAlAtacar(partida, (at as { n: PnjCombate }).n) : "";
  const oficio = ajustesDeAtaque(partida, suFicha ? (at as { n: PnjCombate }).n : undefined, ob.tipo === "pnj" ? ob.n : undefined, ob.nombre, distancia);
  bono += oficio.bono; ventaja ||= oficio.ventaja; desventaja ||= oficio.desventaja; motivos.push(...oficio.motivos);
  if (oficio.bono) desglose.push(`oficio ${signo(oficio.bono)}`);
  if (oficio.reaccionDe && combate) turnoDe(partida, oficio.reaccionDe).reaccion = true;
  if (cobBono) motivos.push(`${ob.nombre} tiene cobertura ${cobertura === "media" ? "media (+2 CA)" : "de tres cuartos (+5 CA)"}`);
  const efOb = efectos(condsDe(ob));
  // Cada fuente cuenta por separado: cualquier ventaja y cualquier desventaja, de donde vengan, se anulan al final.
  if (efAt.atacaD) { desventaja = true; motivos.push(`desventaja por ${efAt.motivos.join(", ")}`); }
  if (efAt.atacaV) { ventaja = true; motivos.push(`ventaja: ${efAt.motivos.join(", ")}`); }
  if (at.tipo === "pj" && at.p.condiciones.some((c) => CONDICIONES_DESVENTAJA.test(c))) {
    desventaja = true;
    motivos.push(`desventaja por ${at.p.condiciones.filter((c) => CONDICIONES_DESVENTAJA.test(c)).join(", ")}`);
  }
  const tAt = turnoDe(partida, at.nombre);
  const tOb = turnoDe(partida, ob.nombre);
  // Ataque adicional: la acción de Atacar da 1 ataque, o 2 con el rasgo (la Acción súbita da otra acción completa).
  if (at.tipo === "pj" && combate && !d.reaccion && !d.mano_secundaria && !d.sin_contar) {
    const permitidos = ataquesPorAccion(at.p) * (tAt.subita ? 2 : 1) + acelerado(partida, at.nombre);
    if ((tAt.ataques ?? 0) >= permitidos) throw new Error(`${at.nombre} ya hizo ${tAt.ataques} ataque(s) este asalto (${ataquesPorAccion(at.p) > 1 ? "su Ataque adicional da 2 por acción" : "sin Ataque adicional solo hace 1 por acción"}${tAt.subita ? ", ya con la Acción súbita" : ""}). Si es un asalto nuevo usa siguiente_asalto; si no, elige otra cosa (Acción súbita, acción adicional, movimiento).`);
  }
  // Empieza su turno: lo que hizo en el anterior (esquivar, retirarse, correr) ya no vale.
  if (!d.reaccion && !d.legendaria) { if (tAt.adicional !== "esquivar") tAt.esquiva = false; if (tAt.adicional !== "retirarse") tAt.retirada = false; if (tAt.adicional !== "correr") tAt.corrio = false; tAt.pasoElusivo = false; delete tAt.preparada; if (tAt.protege && tAt.protege.ronda !== combate?.ronda) delete tAt.protege; } // la esquiva del Degollador (acción adicional) no se pierde al atacar
  // Para atacar hay que asomarse: la cobertura total baja a tres cuartos hasta que vuelva a cubrirse.
  const asomado = cubiertoDe(partida, at.nombre);
  if (asomado?.tipo === "total") { asomado.tipo = "tres_cuartos"; motivos.push(`${at.nombre} se asoma para atacar: su cobertura baja a tres cuartos`); }
  if (tAt.ayuda && (!tAt.ayuda.contra || igual(tAt.ayuda.contra, ob.nombre))) {
    ventaja = true;
    motivos.push(`ventaja: lo ayuda ${tAt.ayuda.por}`);
    delete tAt.ayuda;
  }
  if (tOb.esquiva && !efOb.incapacitado && efAt.ids.indexOf("cegado") < 0) {
    desventaja = true;
    motivos.push(`desventaja: ${ob.nombre} esquiva`);
  }
  if (!distancia && combate && ob.tipo === "pj" && !tOb.tambaleo && !efOb.incapacitado && dolorTambaleo(ob.p) > 0 && nivelDolor(ob.p) >= dolorTambaleo(ob.p)) { // Maestro borracho, Tambaleo: el primer golpe cuerpo a cuerpo de cada asalto contra él, herido y errático, tiene desventaja
    tOb.tambaleo = true; desventaja = true; motivos.push(`desventaja: ${ob.nombre} tambalea (Tambaleo, dolor ${nivelDolor(ob.p)}/4)`);
  }
  if (distancia ? efOb.distV : efOb.cuerpoV) { ventaja = true; motivos.push(`ventaja: ${ob.nombre} está ${efOb.motivos.join(", ")}`); }
  if (distancia ? efOb.distD : efOb.cuerpoD) { desventaja = true; motivos.push(`desventaja: ${ob.nombre} está ${efOb.motivos.join(", ")}`); }
  if (sorprendido(ob.nombre)) {
    ventaja = true;
    motivos.push(`ventaja: ${ob.nombre} está sorprendido`);
  }
  const plan = combate?.plan;
  if (primerAsalto && plan && plan.bando.some((x) => igual(x, at.nombre)) && !plan.bando.some((x) => igual(x, ob.nombre))) {
    if (plan.leido_por.some((x) => igual(x, ob.nombre))) motivos.push(`${ob.nombre} leyó el plan: no cae en él`);
    else if (plan.calidad === "brillante") {
      ventaja = true;
      motivos.push("ventaja: el plan funciona");
    } else if (plan.calidad === "bueno") {
      bono += 1;
      desglose.push("plan +1");
    }
  }
  // El entorno: bajo el agua, a caballo y sobre la cubierta de una nave.
  const estadoAgua = { sumergido: estaSumergido(condsDe(at)), enAgua: estaEnAgua(condsDe(at)) || estaSumergido(condsDe(at)), acuatico: esAcuatico(at) || condsDe(at).some((c) => /nadador/i.test(c)) && at.tipo !== "pj" };
  const entrenadoAgua = condsDe(at).some((c) => /nadador/i.test(c)) || (at.tipo === "pj" && tiene(at.p, "marinero"));
  const aguaAj = ajusteAgua({ ...estadoAgua, entrenado: entrenadoAgua }, distancia, d.arma);
  if (aguaAj.desventaja) { desventaja = true; motivos.push(aguaAj.desventaja); }
  const monta = ventajaMontada(partida, at.nombre, ob.nombre, distancia);
  if (monta) { ventaja = true; motivos.push(monta); }
  // Disparo certero (Elfo Marchito): +1 a los ataques con arco y ventaja en su primer ataque a distancia de cada combate.
  if (at.tipo === "pj" && at.p.raza === RAZA_ELFO && distancia) {
    if (esArco(d.arma ?? at.p.manos?.principal)) { bono += BONO_DISPARO_CERTERO; desglose.push(`Disparo certero ${signo(BONO_DISPARO_CERTERO)}`); }
    if (combate && !combate.certero?.some((x) => igual(x, at.nombre))) { ventaja = true; (combate.certero ??= []).push(at.nombre); motivos.push("ventaja: Disparo certero (primer ataque a distancia del combate)"); }
  }
  if (at.tipo === "pj" && at.p.avatar && segadorNuevo(at.p)) { ventaja = true; motivos.push("ventaja: Avatar de la cosecha"); }
  if (d.duelo && at.tipo === "pj" && tiene(at.p, "esgrimista") && !distancia) {
    const usados = (combate ? (combate.duelos ??= []) : []);
    if (!usados.some((x) => igual(x, at.nombre))) { ventaja = true; usados.push(at.nombre); motivos.push("ventaja: duelo (Esgrimista, primer ataque)"); }
  }
  // Ataque temerario (Berserker): ventaja en sus ataques cuerpo a cuerpo de FUE, pero los ataques contra él la tienen hasta su próximo turno.
  if (at.tipo === "pj" && combate && temerarioActivo(at.p) && d.temerario !== false && !distancia && (d.atributo ?? (valor(at.p, "des") > valor(at.p, "fue") ? "des" : "fue")) === "fue") {
    ventaja = true; tAt.temerario = combate.ronda;
    motivos.push("ventaja: ataque temerario (hasta su próximo turno, los ataques contra él tienen ventaja)");
  }
  if (ob.tipo === "pj" && combate && tOb.temerario !== undefined && (tOb.temerario === combate.ronda || (tOb.temerario + 1 === combate.ronda && actuaAntes(partida, at.nombre, ob.nombre)))) {
    ventaja = true; motivos.push(`ventaja: ${ob.nombre} atacó con temeridad`);
  }
  const naval = ventajaNaval(partida, at.nombre, d.arma, distancia, d.en_cubierta);
  if (naval) { ventaja = true; motivos.push(naval); }
  const mar = ajusteMar(partida, at.nombre, distancia);
  if (mar) { desventaja = true; motivos.push(mar); }
  if (arena) { desventaja = true; motivos.push("desventaja: tormenta de arena"); }
  // Marca del cazador con runas (dispuestas en la escena o clavadas en el marcado): él lo ataca con ventaja y el marcado ataca con desventaja.
  if (marcaCa) motivos.push(`Marca del cazador: +${marcaCa} a la CA de ${ob.nombre}`);
  if (guardiaCa) motivos.push(`Guardia cerrada: +${guardiaCa} a la CA de ${ob.nombre}`);
  if (at.tipo === "pj" && marcaA(at.p, ob.nombre) && conRunas(partida, ob)) { ventaja = true; motivos.push("ventaja: las runas pesan sobre el marcado"); }
  if (at.tipo !== "pj" && marcadoConRunas(partida, at)) { desventaja = true; motivos.push("desventaja: marcado entre las runas del Cazador"); }
  if (d.reaccion && !distancia && ob.tipo === "pj" && ob.p.tactica === "horda") { desventaja = true; motivos.push("desventaja: Contra la horda"); }
  // Un compañero le cubre con el escudo: gasta su reacción, y solo si sirve de algo.
  let protegeAviso = "";
  if (combate && !desventaja) for (const n of protectoresDe(partida, ob.nombre)) {
    if (igual(n, at.nombre)) continue;
    let g: Combatiente; try { g = localizar(partida, n); } catch { continue; }
    if (puedeActuar(g) || sorprendido(g.nombre) || efectos(condsDe(g)).ids.includes("cegado") || (g.tipo === "pj" && !escudoEnMano(g.p))) continue;
    const lejos = metrosEntre(partida, g.nombre, ob.nombre);
    if (lejos !== null && lejos > AL_LADO) { protegeAviso = `🛡 ${g.nombre} no llega a cubrir a ${ob.nombre}: está a ${String(lejos).replace(".", ",")} m (tiene que estar a su lado).`; continue; }
    desventaja = true;
    turnoDe(partida, g.nombre).reaccion = true;
    motivos.push(`desventaja: ${g.nombre} lo cubre con su escudo (gasta su reacción)`);
    protegeAviso = `🛡 ${g.nombre} cruza el escudo para cubrir a ${ob.nombre}: ese ataque va con desventaja (gasta su reacción).`;
    break;
  }
  const modo: Modo = ventaja && !desventaja ? "ventaja" : desventaja && !ventaja ? "desventaja" : "normal";

  // Apuntar: a una región concreta o a los huecos de la armadura (cuanto más oficio, menos cuesta).
  if (d.apuntar) {
    const castigo =
      d.apuntar === "hueco" ? (at.tipo === "criatura" ? -4 : { recluta: -6, curtido: -5, veterano: -4, leyenda: -3 }[vet]) : d.apuntar === "cabeza" || d.apuntar === "cuello" ? -4 : -2;
    const anatomia = at.tipo === "pj" && at.p.clase === "Barbero-Cirujano"; // conoce el cuerpo: apuntar le cuesta la mitad
    const costo = anatomia ? Math.trunc(castigo / 2) : castigo;
    bono += costo;
    desglose.push(`apunta ${d.apuntar === "hueco" ? "a un hueco" : `a ${d.apuntar}`} ${signo(costo)}${anatomia ? " (anatomía)" : ""}`);
  }

  // Barbero-Cirujano: golpear un nervio exige precisión (brazo y pierna −2, columna −3, ya con su anatomía).
  if (d.nervio) {
    const c = d.nervio === "columna" ? -3 : -2;
    bono += c;
    desglose.push(`apunta al nervio (${d.nervio}) ${signo(c)}`);
  }

  // Torpeza: cuanto menos oficio, más fácil enredarse… salvo si golpea antes que su rival.
  const primero = actuaAntes(partida, at.nombre, ob.nombre) || sorprendido(ob.nombre);
  const pers = personalidadDe(at);
  const torpezaBase = at.tipo === "criatura" ? 1 : of.torpeza;
  // Flagelante: el dolor no lo entorpece (nunca tiene más torpeza que el 1 natural).
  const sinDolor = at.tipo === "pj" && esFlagelante(at.p);
  const torpeza = sinDolor ? 1 : Math.max(1, (primero ? 1 : torpezaBase) + tp.torpeza + estilo.torpeza + suma(pers, "torpeza") + (primero ? 0 : suma(pers, "torpezaDespues")));

  // Nervios: cada fuente de presión suma; cuánto pesan depende de la veteranía.
  const presiones: string[] = [];
  if (!primero) presiones.push("golpea después");
  const terror = ob.tipo === "criatura" ? nivelAterrador(ob.j.definicion) : 0; // marca `aterrador` de la ficha (BALANCE §28.3)
  const terrible = ob.tipo === "criatura" && (ob.j.definicion.categoria === "jefe" || ob.j.definicion.peligro >= 4 || terror > 0);
  const sinMiedo = pers.some((x) => x.sinTerror); // arrogante, temerario, fanático: no se achantan ante ningún monstruo (valiente y sereno solo tienen ventaja en la salvación)
  if (terrible && !sinMiedo) presiones.push("rival terrible");
  if (terror >= 2 && !sinMiedo) presiones.push("horror");
  if (!sinMiedo) { presiones.push(...presionesDeSituacion(partida, at, d)); if (at.tipo === "pj" && (d.presion_extra ?? 0) > 0) presiones.push(...Array.from({ length: Math.min(2, Math.trunc(d.presion_extra!)) }, (_, i) => (i ? "presión del DM (otra)" : "presión del DM"))); }
  if (at.tipo === "pj" && at.p.pv < at.p.pv_max / 2 && !sinDolor) presiones.push("malherido"); // al Flagelante el dolor no lo achica
  // Carácter y presión (BALANCE §28.5): un carácter tenso (paranoico, cobarde) suma una presión cuando ya hay una de MIEDO (no la crea de la nada); uno sereno o confiado quita presiones de MIEDO (no el golpear después ni estar malherido).
  const presionCaracter = suma(pers, "presion");
  const deMiedo = presiones.filter((x) => x !== "golpea después" && x !== "malherido").length;
  if (presionCaracter > 0 && deMiedo) presiones.push("carácter tenso");
  revisarHimnos(partida); // el Himno de pira (Cantor): una presión de miedo menos, que no se suma a sereno o confiado (vale el mayor)
  const himno = at.tipo === "pj" && !!at.p.himno;
  const quita = Math.max(presionCaracter < 0 ? -presionCaracter : 0, himno || suFicha?.raza === "Humano del Faro" ? 1 : 0);
  const aura = deMiedo ? auraSobre(partida, at.nombre) : null; // Aura de coraje: ninguna presión de miedo (quedan golpear después y estar malherido)
  if (aura) for (let i = presiones.length - 1; i >= 0; i--) if (presiones[i] !== "golpea después" && presiones[i] !== "malherido") presiones.splice(i, 1);
  if (aura) motivos.push(`Aura de coraje de ${aura}: sin nervios de miedo`);
  const presion = Math.max(0, Math.min(4, presiones.length - (aura ? 0 : Math.min(quita, deMiedo))));
  const nervios = at.tipo === "criatura" || tp.sinNervios ? 0 : of.nervios[presion];
  if (nervios) {
    bono += nervios;
    desglose.push(`nervios ${signo(nervios)} (${presiones.join(", ")})`);
  }

  if (at.tipo === "pj" && combate && !d.reaccion && !d.mano_secundaria && !d.sin_contar) tAt.ataques = (tAt.ataques ?? 0) + 1;
  if (at.tipo === "pj" && combate && d.reaccion && !d.mano_secundaria && !d.sin_contar) { tAt.reaccionAtaques = (tAt.reaccionAtaques ?? 0) + 1; tAt.reaccion = true; } // un ataque de reacción de un PJ gasta su reacción (y solo se permite uno)
  if (at.tipo !== "pj" && combate && !d.mano_secundaria && !d.sin_contar) {
    if (d.legendaria) tAt.legendarias = (tAt.legendarias ?? 0) + 1;
    else if (d.reaccion) { tAt.reaccionAtaques = (tAt.reaccionAtaques ?? 0) + 1; tAt.reaccion = true; }
    else tAt.ataques = (tAt.ataques ?? 0) + 1;
  }
  if (combate && !distancia) tAt.frente = ob.nombre;
  if (d.adicional_racial && combate) tAt.adicional = d.adicional_racial; // el Golpe de cola gasta la acción adicional del asalto (acierte o no)
  // Embestida (Pez espada): el PRIMER ataque cuerpo a cuerpo del asalto (acierte o no) gasta la oportunidad; si hubo carrera recta de 6 m, +1d6 al daño.
  let embestida = "", embestidaNota = "";
  if (at.tipo === "pj" && esSubespecie(at.p, "pez_espada") && !distancia && !d.reaccion && !d.mano_secundaria && !(combate && tAt.embestida === combate.ronda)) {
    const ev = embestidaValida(partida, ob, tAt, d.rasgo === "embestida");
    if (combate) tAt.embestida = combate.ronda;
    if (ev.aplica) embestida = ev.nota; else embestidaNota = d.rasgo === "embestida" && ev.nota ? `Embestida (Pez espada) sin efecto: ${ev.nota}.` : "";
  }
  if (at.tipo === "pj") { const bc = bonoClima(partida, at.p); if (bc.bono) { bono += bc.bono; desglose.push(bc.texto); } } // lluvia (Tritón, con estaciones)
  if (at.tipo === "pj" && !distancia) { const bcs = bonoAtaqueCestos(at.p); if (bcs) { bono += bcs; desglose.push(`Cestos de sangre ${signo(bcs)}`); } } // Flagelante: los cestos de sangre afilan su golpe cuerpo a cuerpo
  if (at.tipo === "pj") { const bvo = bonoVoto(at.p, "ataque"); if (bvo) { bono += bvo; desglose.push(`voto ${signo(bvo)}`); } } // el voto vigente (Hierro, Sangre) suma al ataque
  let t = tirar(`1d20${signo(bono)}`, modo);
  let repetido = "";
  if (t.dados[0] === 1 && (of.repiteUno && at.tipo !== "criatura")) {
    const antes = describir(t);
    t = tirar(`1d20${signo(bono)}`, "normal");
    repetido = ` (repite el 1: ${antes})`;
  }
  const natural = t.dados[0];
  const umbralCritico = at.tipo === "criatura" ? 20 : Math.min(of.critico, at.tipo === "pj" && criticoVeterano(at.p) ? 19 : 20, at.tipo === "pj" && !distancia && /guada[ñn]a de neter/i.test(d.arma ?? at.p.manos?.principal ?? "") && bajoMitad(ob) ? criticoFilo(at.p) : 20, suFicha ? criticoEnemigo((at as { n: PnjCombate }).n, bajoMitad(ob)) : 20); // Veterano de compañía: 19-20; Filo de la siega contra heridos: 19-20
  let margen = t.total - ca - oficio.ca;

  let resultado: "torpeza" | "fallo" | "roce" | "impacto" | "critico";
  if (natural >= umbralCritico) resultado = "critico";
  else if (efOb.critCuerpo && !distancia && natural > torpeza && t.total >= ca + oficio.ca) resultado = "critico"; // paralizado o inconsciente, a quemarropa
  else if (natural <= torpeza) resultado = "torpeza";
  else if (margen >= 0) resultado = "impacto";
  else if (at.tipo !== "criatura" && -margen <= of.roce) resultado = "roce";
  else resultado = "fallo";
  // Inspiración bárdica: el dado de un Cantor convierte en impacto un fallo o un roce que el dado puede cubrir (nunca un 1 natural ni una torpeza).
  if (at.tipo === "pj" && (resultado === "fallo" || resultado === "roce") && margen < 0) {
    const ins = inspiracionAlFallar(at.p, -margen);
    if (ins) { desglose.push(ins.texto); if (ins.exito) { resultado = "impacto"; margen = 0; } }
  }

  // Flagelante (nivel 7): Paso elusivo. Con el dolor al máximo es una esquiva automática que no falla nunca; con menos, si la
  // declaró (herramienta paso_elusivo), tira Acrobacias contra el total del ataque. Gasta su reacción; no sorprendido ni incapacitado.
  let notaElusivo = "";
  if (ob.tipo === "pj" && pasoElusivoActivo(ob.p) && combate && !efOb.incapacitado && !sorprendido(ob.nombre) && ob.p.pv > 0 && ["impacto", "critico", "roce"].includes(resultado)) {
    if (esquivaAutomatica(ob.p) && !tOb.reaccion) {
      tOb.reaccion = true;
      resultado = "fallo";
      notaElusivo = `Esquiva automática: ${ob.nombre} tiene el dolor al máximo (4/4) y se aparta del golpe sin fallar. Gasta su reacción.`;
    } else if (tOb.pasoElusivo) {
      tOb.pasoElusivo = false;
      const e = tirar(`1d20${signo(Math.max(mod(valor(ob.p, "des")), menteAstral(ob.p) ? mod(valor(ob.p, "sab")) : -9) + competencia(ob.p))}`); // Yo astral (rango 3): el mejor de DES y SAB
      if (e.total >= t.total) { resultado = "fallo"; notaElusivo = `Paso elusivo: ${ob.nombre} tira Acrobacias ${describir(e)} contra el ataque (${t.total}) y se aparta.`; }
      else notaElusivo = `Paso elusivo: ${ob.nombre} tira Acrobacias ${describir(e)} contra el ataque (${t.total}), pero no llega a tiempo.`;
    }
  }

  const lineas = [
    `${at.nombre}${at.tipo !== "criatura" ? ` (${vet})` : ""} ataca a ${ob.nombre}${d.arma ? ` con ${d.arma}` : ""}${distancia ? " a distancia" : ""}: ` +
      `${describir(t)}${modo !== "normal" ? ` (${modo})` : ""}${repetido} [${desglose.join(", ")}] vs CA ${ca}`,
  ];
  if (furiaSuya) lineas.push(furiaSuya);
  lineas.push(...oficio.vistos.filter(Boolean));
  if (suFicha && at.tipo === "pnj" && tieneHab(at.n, "siega") && bajoMitad(ob)) { const v = seVe(at.n, "siega"); if (v) lineas.push(v); }
  if (notaRedir) lineas.push(notaRedir);
  if (notaFicha) lineas.push(notaFicha);
  if (motivos.length) lineas.push(motivos.join("; "));
  if (posturaMuro) lineas.push(`🪨 Postura de muro (Piedra de Karak): ${ob.nombre} tiene +1 a la CA.`);
  // Danza marchita, Contragolpe (Practicante): si un ataque cuerpo a cuerpo le falla, contraataca como reacción.
  if (["fallo", "torpeza"].includes(resultado) && !distancia && combate && !tOb.reaccion && !efOb.incapacitado && arteDeCombatiente(ob, "danza") && maestriaDe(ob) >= 2 && (ob.tipo !== "pj" || ob.p.pv > 0) && !sorprendido(ob.nombre)) {
    tOb.reaccion = true;
    lineas.push(`💃 Contragolpe (Danza marchita): el golpe de ${at.nombre} no le llega y ${ob.nombre} responde. 👉 Haz su ataque ya con atacar {atacante: «${ob.nombre}», objetivo: «${at.nombre}», reaccion: true}. Gasta su reacción.`);
  }
  if (primero && at.tipo !== "criatura" && torpezaBase > 1) lineas.push(`Actúa antes que ${ob.nombre}: no se enreda.`);
  if (torpeza > 1) lineas.push(`Torpeza con 1-${torpeza} natural.`);

  const etiquetas = {
    torpeza: "TORPEZA: falla y queda expuesto (el siguiente ataque contra él tiene ventaja, o se le cae el arma, o pierde pie: narra según su oficio)",
    fallo: "FALLO",
    roce: "ROCE: la experiencia lo salva; mitad de daño",
    impacto: "IMPACTO",
    critico: "¡CRÍTICO! dados de daño dobles",
  } as const;
  lineas.push(`→ ${etiquetas[resultado]}`);
  if (notaElusivo) lineas.push(notaElusivo);

  if (ob.tipo === "pj" && ob.p.tactica === "guardia" && combate && ["impacto", "critico", "roce"].includes(resultado)) (tOb.golpeado_por ??= []).push(at.nombre); // Guardia cerrada
  let dano = 0;
  let muerto: string | undefined;
  let danoVisible = 0; // lo que enseña la tirada de daño antes de armadura y resistencias (para marcar «→ N» si cambia)
  let furtivoAviso = ""; // «🗡 Ataque furtivo: +1d6 (…)», también en la pantalla de los jugadores
  let avisoEstado = ""; // el estado que deja un golpe elemental (🔥 quemado…)
  let danoTirado = ""; // la tirada de daño tal como la ve la mesa en el aviso («1d8[6]+3 = 9 perforante»)
  if (d.dano && (resultado === "impacto" || resultado === "critico" || resultado === "roce")) {
    // En furia, +2 al daño cuerpo a cuerpo (y otros +2 con la Furia de la luna del Varg).
    const lunaMas = at.tipo === "pj" && (at.p.luna ?? 0) > 0 && !distancia ? bonoFuriaLuna(at.p) : 0; // +2 (con `reglas_razas`: +3 desde el nivel 9, +4 desde el 13)
    const votoMas = at.tipo === "pj" ? bonoVoto(at.p, "dano") : 0; // el voto vigente (Piedad, Sangre) suma al daño
    const fuerzaAesir = at.tipo === "pj" && at.p.sin_furia && !distancia ? 2 : 0; // Mano Vacía: devolvió el fuego, la fuerza se quedó
    const furiaMas = (at.tipo === "pj" && at.p.furia?.activa && !distancia ? 2 : 0) + lunaMas;
    const salaStr = at.tipo === "pj" && at.p.en_sala && at.p.furia?.activa && !distancia ? "+1d6" : ""; // la furia dentro del cadáver de Æsir
    const aposStr = at.tipo === "pj" && enFormaDemoniaca(at.p) && !distancia ? `+${DANO_APOSTOL}` : "";
    if (aposStr) lineas.push(`🩸 Forma demoníaca: +${DANO_APOSTOL}.`);
    if (salaStr) lineas.push("🔥 El fuego de Æsir arde más aquí: +1d6.");
    if (fuerzaAesir) lineas.push("🔥 Fuerza de Æsir: +2 al daño cuerpo a cuerpo.");
    // Castigo divino: dados de daño radiante (más contra no-muertos y malditos); gasta 5 PV de la reserva al impactar.
    let castigoStr = "";
    if (d.castigo && at.tipo === "pj") {
      const maldito = ob.tipo === "criatura" && /no-muerto|vampiro|espectro/i.test(`${ob.j.definicion.temple ?? ""} ${ob.j.definicion.nombre}`);
      const descanso = maldito && at.p.nivel >= nvl(3) && at.p.juramento?.votos.includes("descanso");
      castigoStr = `+${dadosCastigo(at.p) + (maldito ? 1 : 0)}d8${descanso ? "+1d6" : ""}`;
      gastarReserva(at.p, 5);
      const uso = usoDivino(at.p);
      lineas.push(`☀ Castigo divino: +${castigoStr.slice(1)} de daño radiante${maldito ? " (contra lo maldito, un dado más)" : ""}; gasta 5 PV de su reserva (${at.p.juramento!.reserva}). ${uso}`);
    }
    // Presa marcada (Cazador de Brujas): una vez por turno, +1d8 contra una criatura que ya está herida.
    let presaStr = "";
    if (at.tipo === "pj" && presaMarcada(at.p) && !tAt.presa) {
      const herido = ob.tipo === "criatura" ? ob.j.pv < ob.j.pv_max : ob.tipo === "pnj" ? ob.n.pv !== undefined && ob.n.pv_max !== undefined && ob.n.pv < ob.n.pv_max : ob.p.pv < ob.p.pv_max;
      const marcado = marcaA(at.p, ob.nombre);
      if (herido || marcado) { presaStr = "+1d8"; tAt.presa = true; lineas.push(`🎯 Presa marcada: +1d8 contra ${marcado ? "el marcado" : "una criatura ya herida"}.`); }
    }
    if (suFicha) {
      const otros = ob.tipo === "pj" ? Object.values(partida.personajes).filter((p) => p !== ob.p && p.pv > 0) : [];
      const x = extrasDeDano(partida, (at as { n: PnjCombate }).n, { distancia, modo, objetivoBajoMitad: bajoMitad(ob), yaUsado: !!tAt.presa, objetivoSolo: ob.tipo === "pj" && (!otros.length || (!!distanciaPlano(partida, ob.nombre, at.nombre) && !aliadosJuntoA(partida, ob, ob).length)),
        objetivoHerido: ob.tipo === "pj" ? ob.p.pv < ob.p.pv_max : ob.tipo === "criatura" ? ob.j.pv < ob.j.pv_max : (ob.n.pv ?? 0) < (ob.n.pv_max ?? 0) });
      presaStr += x.dano; lineas.push(...x.lineas);
      if (x.unaVez) tAt.presa = true;
      if (d.castigo) { castigoStr = "+2d8"; (at as { n: PnjCombate }).n.ficha!.usos.castigo -= 1; lineas.push("☀ Castigo: +2d8 de daño radiante."); }
    }
    // Ataque furtivo (Degollador): lo suma el programa, una vez por asalto y solo si el golpe entra.
    if (d.con_furtivo) { if (combate) tAt.furtivo = true; }
    else {
      const f = furtivoDe(partida, d, at, ob, modo, distancia);
      if (f) {
        if (combate) tAt.furtivo = true;
        if (dadosEn(d.dano) < 2) { presaStr += `+${f.dados}`; furtivoAviso = `🗡 Ataque furtivo: +${f.dados} (${f.por}).`; lineas.push(furtivoAviso); }
      }
    }
    // Filos de cazador (Cazador de Brujas): contra criaturas, nunca contra personas.
    const armaFilo = at.tipo === "pj" ? d.arma ?? at.p.manos?.principal ?? at.p.inventario.find((x) => reconocerArma(x)) : undefined;
    const fichaOb = ob.tipo === "criatura" ? ob.j.definicion : ob.tipo === "pnj" && ob.n.criatura && !ob.n.ficha ? { nombre: ob.n.criatura, temple: ob.n.temple } : undefined;
    const filos = at.tipo === "pj" && !!fichaOb && filosValen(at.p, armaFilo, fichaOb);
    const filosMas = filos && at.tipo === "pj" && cazadorNuevo(at.p) && !tAt.filos ? DANO_FILOS : 0;
    if (filosMas) { tAt.filos = true; lineas.push(`⚔ Filos de cazador: +${filosMas} de daño a una criatura.`); }
    const embStr = embestida ? `+${DANO_EMBESTIDA}` : "";
    if (embestida) lineas.push(`🔱 Embestida (Pez espada): ${embestida} hacia ${ob.nombre}; el primer golpe del asalto lleva +${DANO_EMBESTIDA} de daño perforante.`);
    else if (embestidaNota) lineas.push(`🔱 ${embestidaNota}`);
    const r = tirarDano((resultado === "critico" ? doblarDados(d.dano + presaStr + embStr + salaStr + aposStr) : d.dano + presaStr + embStr + salaStr + aposStr) + (furiaMas + votoMas + fuerzaAesir + filosMas ? `+${furiaMas + votoMas + fuerzaAesir + filosMas}` : ""), !!d.repetir_bajos);
    if (votoMas) lineas.push(`⛓ Voto: +${votoMas} al daño.`);
    // El radiante del Castigo NO es físico: se tira aparte y se suma al final, sin pasar por la armadura ni la resistencia de la Furia.
    const rad = castigoStr ? tirarDano(resultado === "critico" ? doblarDados(castigoStr.slice(1)) : castigoStr.slice(1)) : undefined;
    let radFinal = rad ? (resultado === "roce" ? Math.floor(rad.total / 2) : rad.total) : 0;
    if (furiaMas - lunaMas) lineas.push("🔥 Furia: +2 al daño cuerpo a cuerpo.");
    if (lunaMas) lineas.push(`🌕 Furia de la luna: +${lunaMas} al daño cuerpo a cuerpo.`);
    let bruto = resultado === "roce" ? Math.floor(r.total / 2) : r.total;
    // Tipo de daño y arma (hace falta ya aquí: el agua frena menos las armas de punta).
    const lineaAtaque = at.tipo === "criatura" ? lineaDeFicha(at.j.definicion, d.arma) : "";
    // Sin arma nombrada, la primera del inventario del PJ.
    const delInventario = !d.arma && at.tipo === "pj" ? at.p.inventario.find((x) => reconocerArma(x)) : undefined;
    const arma = reconocerArma(d.arma) ?? reconocerArma(lineaAtaque) ?? reconocerArma(delInventario);
    // `tipoCanon`: el tipo del daño (canónico, con todos sus elementos); `tipo`: su traducción al vocabulario de armadura (solo lo físico).
    const tipoCanon: TipoDano | undefined = d.tipo_dano ?? deVocabularioArmadura(arma?.tipo);
    const tipo: TipoDanoArmadura | undefined = d.tipo_dano ? aVocabularioArmadura(d.tipo_dano) : arma?.tipo;
    // El agua frena a quien no es del agua: sumergido, la mitad del daño (un tercio menos con armas de punta); en el agua, −2 en cuerpo a cuerpo.
    const dAgua = danoEnAgua(estadoAgua, distancia, bruto, esArmaDePunta(tipo, d.arma ?? delInventario ?? lineaAtaque));
    if (dAgua.nota) { bruto = dAgua.dano; lineas.push(dAgua.nota); }
    lineas.push(`Daño: ${r.texto}${resultado === "roce" ? ` → la mitad, ${bruto}` : ""}`);

    // Armadura: dónde cae el golpe, qué lo cubre y cuánto penetra el arma.
    if (delInventario && !d.tipo_dano) lineas.push(`(Arma por defecto: ${delInventario}.)`);
    const hueco = d.apuntar === "hueco";
    const ubicacion: Ubicacion =
      d.apuntar && d.apuntar !== "hueco" ? d.apuntar : hueco ? (["cuello", "torso", "abdomen", "cabeza"] as const)[tirar("1d4").total - 1] : tirarUbicacion();
    const piezas = ob.tipo === "pj" ? armaduraPuesta(ob.p).piezas : ob.tipo === "criatura" ? (ob.j.definicion.blindaje ?? []) : (ob.n.armadura ?? []);
    let reduccion = 0;
    if (tipo) {
      const region = regionDe(ubicacion);
      const prot = proteccion(piezas, region, tipo, hueco);
      const conMetal = proteccion(piezas, region, tipo).valor > proteccion(piezas, region, tipo, true).valor;
      const pen = (arma?.penetracion ?? 0) < 0 && !conMetal ? 0 : (arma?.penetracion ?? 0);
      reduccion = prot.valor < 0 ? prot.valor : Math.max(0, prot.valor - pen);
      const cubre = prot.piezas.length ? `${prot.piezas.join(" + ")} (${prot.valor} contra ${tipo})` : `nada lo cubre`;
      lineas.push(
        `Cae en ${ubicacion}${hueco ? " (por un hueco: el metal no cuenta)" : ""}: ${cubre}` +
          `${pen ? `; ${arma!.nombre} ${pen > 0 ? `penetra ${pen}` : `es ligera contra el metal (+${-pen})`}` : ""}` +
          ` → ${reduccion < 0 ? `vulnerable: +${-reduccion} de daño` : `frena ${reduccion}`}.`,
      );
    } else if (!tipoCanon) {
      lineas.push(`(Sin tipo de daño: no sé si es cortante, perforante o contundente; pasa tipo_dano o un arma reconocible para que cuente la armadura.)`);
    }
    dano = Math.max(0, bruto - reduccion);
    // Fuente del daño (para las resistencias «no mágicas» y de material de las criaturas): el DM puede pasarla; si no, se deduce del arma.
    const fuente: FuenteDano = { magico: d.magico ?? ((at.tipo === "pj" && armaEsMagica(partida, at.p.inventario, d.arma ?? at.p.manos?.principal ?? delInventario)) || (at.tipo === "pj" && armaInfundidaMagica(at.p, d.arma ?? at.p.manos?.principal ?? delInventario))), material: d.material ?? materialDelArma(partida, d.arma ?? (at.tipo === "pj" ? at.p.manos?.principal ?? delInventario : undefined), at.tipo === "pj" ? at.p : undefined) };
    const astilla = at.tipo === "pj" && at.p.hueso_golpe; // huesos (quemar): este golpe cuenta como mágico
    if (astilla) { fuente.magico = true; delete at.p.hueso_golpe; gastarUnidad(at.p, PATRON_ASTILLA); sumarRastro(partida, 2); } // se gasta al acertar
    if (fuente.material === "plata" && ob.tipo === "criatura" && reglasCriaturas(partida) && ob.j.definicion.rasgos.some((x) => /regenera.*plata/i.test(x))) lineas.push(`⚪ El arma es de plata: ${ob.nombre} no se regenera en su próximo turno.`);
    if (ob.tipo === "criatura" && ob.j.definicion.demonio && combate && (fuente.material === "plata" || (at.tipo === "pj" && !fuente.material && cazadorNuevo(at.p) && esFilo(armaFilo)))) ob.j.fuegoEn = combate.ronda; // la plata le corta la regeneración
    if (at.tipo === "pj" && !fuente.material && cazadorNuevo(at.p) && esFilo(armaFilo)) fuente.material = "plata"; // sus filos van ribeteados de plata
    danoVisible = (resultado === "roce" ? bruto : r.total) + (rad ? rad.total : 0);
    danoTirado = `${r.texto.replace(/ \+ -/g, "-").replace(/ \+ /g, "+")}${tipoCanon ? ` ${tipoCanon}` : ""}${resultado === "roce" ? ` (mitad: ${bruto})` : ""}${rad ? ` + ${rad.texto.replace(/ \+ -/g, "-").replace(/ \+ /g, "+")} radiante` : ""}`;
    if (ob.tipo === "pj" && dano > 0) { // resistencias del PJ (Furia, raciales, voto de Luz) en una sola mitad, tras la armadura; sin tipo se supone físico
      const res = aplicarDanoAPersonaje(ob.p, dano, tipoCanon, { sinTipoEsFisico: true });
      if (res.detalle.length) { dano = res.final; lineas.push(`🔥 ${res.detalle.join("; ")}.`); }
    }
    if (ob.tipo === "criatura" && dano > 0) { // resistencias, inmunidades y vulnerabilidades de la ficha (tras la armadura, como la Furia)
      // La armadura por regiones y la ficha describen lo mismo (la dureza de la piel): donde el blindaje ya frena el golpe, manda el blindaje y no se suma la
      // resistencia física de la ficha; donde ya lo agrava (reducción negativa), no se suma la vulnerabilidad física. No se duplica nada.
      const perfil = perfilDeJefe(ob.j, combate?.ronda ?? 0);
      const fisica = (r: { tipo: TipoDano; soloNoMagico?: boolean }) => esFisico(r.tipo);
      if (reduccion > 0) perfil.resiste = perfil.resiste?.filter((r) => !fisica(r));
      if (filos && perfil.resiste?.some(fisica)) { perfil.resiste = perfil.resiste.filter((r) => !fisica(r)); lineas.push(`⚔ Los filos del Cazador ignoran la resistencia de ${ob.nombre}.`); }
      if (reduccion < 0) perfil.vulnerable = perfil.vulnerable?.filter((r) => !fisica(r));
      const res = aplicarDano({ objetivo: perfil, cantidad: dano, tipo: tipoCanon, fuente });
      if (res.detalle.length) { dano = res.final; lineas.push(`🛡 ${res.detalle.join("; ")}.`); }
      if (tipoCanon) adaptarse(ob.j, tipoCanon, dano, combate?.ronda ?? 0); // Kuru: el tipo nuevo le da resistencia desde su siguiente turno
    }
    if (ob.tipo === "pnj" && dano > 0 && conPerfilPnj(ob.n)) { // PNJ con ficha de criatura: mismas defensas por tipo que una criatura
      const pf = perfilDePnj(ob.n);
      const res = aplicarDano({ objetivo: filos ? { ...pf, resiste: pf.resiste?.filter((r) => !esFisico(r.tipo)) } : pf, cantidad: dano, tipo: tipoCanon, fuente });
      if (res.detalle.length) { dano = res.final; lineas.push(`🛡 ${res.detalle.join("; ")}.`); }
    }
    if (ob.tipo === "pnj" && ob.n.ficha && dano > 0) {
      const def = defensaEnemigo(partida, ob.n, dano, !tipoCanon || esFisico(tipoCanon), !!combate && !tOb.reaccion);
      dano = def.dano; lineas.push(...def.lineas);
      if (def.gastaReaccion) tOb.reaccion = true;
    }
    // Desviar proyectiles (Flagelante): reacción automática que reduce el daño de un proyectil que lo alcanza.
    if (dano > 0 && distancia && ob.tipo === "pj" && desviaProyectiles(ob.p) && combate && !tOb.reaccion && ob.p.pv > 0 && !efOb.incapacitado) {
      const dv = tirar(`1d10${signo(mod(valor(ob.p, "des")) + ob.p.nivel)}`);
      const antes = dano;
      dano = Math.max(0, dano - dv.total);
      tOb.reaccion = true;
      lineas.push(`🌀 Desviar proyectiles: ${ob.nombre} reduce el daño ${describir(dv)} (${antes} → ${dano}). Gasta su reacción.`);
    }
    // Huesos, astilla de Zhal: los golpes de no-muertos hacen menos daño.
    if (dano > 0 && ob.tipo === "pj" && at.tipo === "criatura" && conDios(ob.p, "zhal") && /no-muerto|vampiro|espectro/i.test(`${at.j.definicion.temple ?? ""} ${at.j.definicion.nombre}`)) {
      const antes = dano;
      dano = Math.max(0, dano - PROTEGE_ZHAL);
      lineas.push(`🧂 Astilla de Zhal: la sal protege a ${ob.nombre} del muerto (${antes} → ${dano}).`);
    }
    // Haemajitsu, Fluir (Practicante): la sangre acude al punto de contacto y endurece la zona (reacción, solo cuerpo a cuerpo).
    if (dano > 0 && combate && !distancia && !tOb.reaccion && ob.tipo === "pj" && ob.p.pv > 0 && !efOb.incapacitado && arteDeCombatiente(ob, "haemajitsu") && maestriaDe(ob) >= 2) {
      const fl = tirar(`${dadoHaemajitsu(ob.p)}${signo(mod(valor(ob.p, "con")))}`);
      const antes = dano;
      dano = Math.max(0, dano - Math.max(1, fl.total));
      tOb.reaccion = true;
      lineas.push(`🩸 Fluir (Haemajitsu): la sangre de ${ob.nombre} acude al punto del golpe y endurece la zona ${describir(fl)} (${antes} → ${dano}). Gasta su reacción.`);
    }
    // Degollador, Esquiva asombrosa (nivel real nvl(5)): reacción automática que reduce a la mitad (hacia abajo) el daño de un ataque que impacta y que ve
    // (no cegado ni incapacitado, atacante no invisible). No hay mecanismo de «reservar la reacción»: es automática y gasta la reacción, una vez por asalto, como Fluir.
    if (dano > 0 && combate && !tOb.reaccion && ob.tipo === "pj" && ob.p.pv > 0 && esquivaAsombrosa(ob.p) && !efOb.incapacitado && efOb.ids.indexOf("cegado") < 0 && efAt.ids.indexOf("invisible") < 0 && !sorprendido(ob.nombre)) {
      const antes = dano;
      dano = Math.floor(dano / 2);
      tOb.reaccion = true;
      lineas.push(`🗡 Esquiva asombrosa: ${ob.nombre} ve el golpe y gira con él: el daño pasa de ${antes} a ${dano}. Gasta su reacción.`);
    }
    // Guardia de hueso (Segador, declarada antes): su reacción reduce 1d10 + CAR el golpe; la Deuda la cobra el Segador al acabar la acción.
    if (dano > 0 && combate && !tOb.reaccion && ob.tipo === "pj" && ob.p.guardia && segadorNuevo(ob.p) && ob.p.pv > 0 && !efOb.incapacitado) {
      const gd = tirar(`${AJUSTE_SEGADOR.guardia}${signo(mod(valor(ob.p, "car")))}`);
      const antes = dano;
      dano = Math.max(0, dano - Math.max(0, gd.total));
      tOb.reaccion = true;
      delete ob.p.guardia;
      ob.p.guardia_deuda = true;
      lineas.push(`🦴 Guardia de hueso: ${ob.nombre} levanta un costillar de Neter ${describir(gd)} (${antes} → ${dano}). Gasta su reacción.`);
    }
    // Contracorriente (Kuru): reacción que desvía cualquier ataque (proyectil, arma o golpe) y, si lo anula, contraataca.
    const remolino = arteDeCombatiente(ob, "contracorriente") && maestriaDe(ob) === 3; // Remolino: desvía y contraataca a cada rival una vez por asalto
    if (dano > 0 && combate && (remolino ? !(tOb.remolino ?? []).some((x) => igual(x, at.nombre)) : !tOb.reaccion) && arteDeCombatiente(ob, "contracorriente") && !efOb.incapacitado && (ob.tipo !== "pj" || ob.p.pv > 0)) {
      const dv = tirar(ob.tipo === "pj" ? `1d10${signo(mod(valor(ob.p, "des")) + ob.p.nivel)}` : "2d10+7");
      const antes = dano;
      dano = Math.max(0, dano - dv.total);
      if (remolino) (tOb.remolino ??= []).push(at.nombre); else tOb.reaccion = true;
      lineas.push(`🌊 Contracorriente: ${ob.nombre} desvía el ${distancia ? "proyectil" : "golpe"} ${describir(dv)} (${antes} → ${dano}). ${remolino ? "Remolino: puede hacerlo una vez con cada rival en el asalto." : "Gasta su reacción."}`);
      if (dano === 0) lineas.push(`👉 CONTRAATAQUE de ${ob.nombre}: ataca ya a ${at.nombre} con atacar {atacante: «${ob.nombre}», objetivo: «${at.nombre}», reaccion: true, ventaja: true}${distancia ? " (si era un proyectil pequeño, puede devolverlo: a distancia)" : ""}.`);
    }
    // Filo del Cuervo, Desarmar: si impacta, el rival salva (la mejor de FUE o DES) o suelta el arma.
    if (d.desarmar) {
      if (!arteDeCombatiente(at, "cuervo")) throw new Error(`${at.nombre} no domina el Filo del Cuervo: no puede desarmar.`);
      const modCrit = (txt: string) => Math.max(mod(Number(/FUE\s+(\d+)/i.exec(txt)?.[1] ?? 10)), mod(Number(/DES\s+(\d+)/i.exec(txt)?.[1] ?? 10)));
      const cdD = 8 + (at.tipo === "pj" ? competencia(at.p) + Math.max(mod(valor(at.p, "fue")), mod(valor(at.p, "des"))) : 4 + (at.tipo === "criatura" ? modCrit(at.j.definicion.atributos) : 0));
      let sal: { exito: boolean; texto: string };
      if (ob.tipo === "pj") { const s2 = salvacion(ob.p, valor(ob.p, "fue") >= valor(ob.p, "des") ? "fue" : "des", cdD, { extra: 0 }); sal = s2; }
      else { const s3 = tirar(`1d20${signo(ob.tipo === "criatura" ? Math.max(mod(Number(/FUE\s+(\d+)/i.exec(ob.j.definicion.atributos)?.[1] ?? 10)), mod(Number(/DES\s+(\d+)/i.exec(ob.j.definicion.atributos)?.[1] ?? 10))) : 0)}`); sal = { exito: s3.total >= cdD, texto: `salvación ${describir(s3)} contra CD ${cdD}` }; }
      if (sal.exito) lineas.push(`🗡 Desarmar: ${ob.nombre} aguanta el arma (${sal.texto}).`);
      else { agregarCondicion(condsDe(ob), "desarmado"); lineas.push(`🗡 Desarmar: ${ob.nombre} suelta el arma (${sal.texto}); recogerla le cuesta una acción y, mientras, ataca sin ella.`); }
    }
    if (radFinal > 0 && ob.tipo === "criatura") { // el radiante del Castigo es mágico y puede topar con la ficha (inmunidad o vulnerabilidad al radiante)
      const rr = aplicarDano({ objetivo: perfilDeJefe(ob.j, combate?.ronda ?? 0), cantidad: radFinal, tipo: "radiante", fuente: { magico: true } });
      if (rr.detalle.length) { lineas.push(`🛡 ${rr.detalle.join("; ")}.`); radFinal = rr.final; }
    }
    const danoArma = dano; // el daño del tipo del arma, sin el Castigo radiante: solo ese cuenta para el estado
    if (radFinal > 0) { dano += radFinal; lineas.push(`☀ Radiante: ${rad!.texto}${resultado === "roce" ? ` → la mitad, ${radFinal}` : ""}; no es daño físico: ni la armadura ni la Furia lo frenan.`); }
    /** Suma un dado necrótico mágico del Segador (doblado en crítico, a la mitad en roce; pasa por las resistencias). */
    const dadoNecrotico = (dado: string, titulo: string): { texto: string } => {
      const ex = tirarDano(resultado === "critico" ? doblarDados(dado) : dado);
      let n = resultado === "roce" ? Math.floor(ex.total / 2) : ex.total;
      const rd = aplicarDano({ objetivo: perfilDeCombatiente(partida, ob), cantidad: n, tipo: "necrótico", fuente: { ...fuente, magico: true } });
      if (rd.detalle.length) { n = rd.final; lineas.push(`🛡 ${rd.detalle.join("; ")}.`); }
      dano += n; danoVisible += ex.total;
      danoTirado += ` + ${ex.texto.replace(/ \+ -/g, "-").replace(/ \+ /g, "+")} necrótico`;
      return { texto: `${titulo}: +${ex.texto} necrótico${resultado === "roce" ? " (la mitad)" : ""} → ${n}.` };
    };
    // Descarga (Anguila): +1d6 eléctrico (no físico: la armadura no lo frena; sí las resistencias), con paralizado si falla la salvación; gasta el uso por descanso corto.
    let descargaFinal = 0;
    if (d.rasgo === "descarga" && at.tipo === "pj") {
      const ex = tirarDano(resultado === "critico" ? doblarDados(DANO_DESCARGA) : DANO_DESCARGA);
      descargaFinal = resultado === "roce" ? Math.floor(ex.total / 2) : ex.total;
      const rd = aplicarDano({ objetivo: perfilDeCombatiente(partida, ob), cantidad: descargaFinal, tipo: "eléctrico", fuente });
      if (rd.detalle.length) { descargaFinal = rd.final; lineas.push(`🛡 ${rd.detalle.join("; ")}.`); }
      (at.p.gastados ??= {})[USO_DESCARGA] = 1;
      dano += descargaFinal; danoVisible += ex.total;
      danoTirado += ` + ${ex.texto.replace(/ \+ -/g, "-").replace(/ \+ /g, "+")} eléctrico`;
      lineas.push(`⚡ Descarga (Anguila): +${ex.texto} eléctrico${resultado === "roce" ? " (la mitad)" : ""} → ${descargaFinal}. Gasta su uso (vuelve con el descanso corto).`);
    }
    // Runa de forja de arma (Enano, BALANCE §25): +1d4 de su tipo (un solo dado extra por golpe: no se suma a la Descarga ni a otra runa), con su estado por daño.
    let runaFinal = 0; let runaDef: ReturnType<typeof buscarRuna>;
    if (at.tipo === "pj" && descargaFinal === 0 && (runaDef = runaDeArma(at.p, d.arma ?? delInventario))) {
      const ex = tirarDano(resultado === "critico" ? doblarDados(DADO_RUNA) : DADO_RUNA);
      runaFinal = resultado === "roce" ? Math.floor(ex.total / 2) : ex.total;
      const rd = aplicarDano({ objetivo: perfilDeCombatiente(partida, ob), cantidad: runaFinal, tipo: runaDef.tipo, fuente });
      if (rd.detalle.length) { runaFinal = rd.final; lineas.push(`🛡 ${rd.detalle.join("; ")}.`); }
      dano += runaFinal; danoVisible += ex.total;
      danoTirado += ` + ${ex.texto.replace(/ \+ -/g, "-").replace(/ \+ /g, "+")} ${runaDef.tipo}`;
      lineas.push(`⚒ ${runaDef.nombre} (Enano): +${ex.texto} de ${runaDef.tipo}${resultado === "roce" ? " (la mitad)" : ""} → ${runaFinal}. Un solo dado extra por golpe.`);
    }
    // Estigma de Haema (Flagelante, docs/FLAGELANTE.md): un solo dado mágico extra por golpe cuerpo a cuerpo (no se suma a la Descarga ni a la runa de forja); pasa por aplicarDano como daño MÁGICO (sin armadura por regiones; salta la «resistencia al daño no mágico»).
    const estigma = at.tipo === "pj" && !distancia && descargaFinal === 0 && runaFinal === 0 ? estigmaDe(at.p) : undefined;
    if (estigma && at.tipo === "pj") {
      const ex = tirarDano(resultado === "critico" ? doblarDados(estigma.dado) : estigma.dado);
      let est = resultado === "roce" ? Math.floor(ex.total / 2) : ex.total;
      const rd = aplicarDano({ objetivo: perfilDeCombatiente(partida, ob), cantidad: est, tipo: estigma.tipo, fuente: { ...fuente, magico: true } });
      if (rd.detalle.length) { est = rd.final; lineas.push(`🛡 ${rd.detalle.join("; ")}.`); }
      dano += est; danoVisible += ex.total;
      danoTirado += ` + ${ex.texto.replace(/ \+ -/g, "-").replace(/ \+ /g, "+")} ${estigma.tipo}`;
      lineas.push(`🩸 ${estigma.nombre}: +${ex.texto} de ${estigma.tipo} mágico${resultado === "roce" ? " (la mitad)" : ""} → ${est}. Un solo dado extra por golpe.`);
      if (estigma.cura && est > 0 && conSangre(ob)) {
        const cura = Math.max(0, Math.min(Math.max(1, Math.floor(est / 2)), at.p.pv_max - at.p.pv));
        if (cura > 0) { at.p.pv += cura; lineas.push(`🩸 Estigma de Haema: ${at.nombre} se cura la mitad del daño (${cura} PV; ${at.p.pv}/${at.p.pv_max}).`); }
      }
    }
    // Filo de brasa (infusión del Artificiero): +1d4 de fuego mágico por golpe cuerpo a cuerpo o a distancia con el arma infundida (un solo dado extra por golpe).
    const armaBrasa = at.tipo === "pj" && descargaFinal === 0 && runaFinal === 0 && !estigma && filoDeBrasa(at.p, d.arma ?? at.p.manos?.principal ?? delInventario);
    if (armaBrasa && at.tipo === "pj") {
      const ex = tirarDano(resultado === "critico" ? doblarDados(DADO_FILO_BRASA) : DADO_FILO_BRASA);
      let br = resultado === "roce" ? Math.floor(ex.total / 2) : ex.total;
      const rd = aplicarDano({ objetivo: perfilDeCombatiente(partida, ob), cantidad: br, tipo: "fuego", fuente: { ...fuente, magico: true } });
      if (rd.detalle.length) { br = rd.final; lineas.push(`🛡 ${rd.detalle.join("; ")}.`); }
      dano += br; danoVisible += ex.total;
      danoTirado += ` + ${ex.texto.replace(/ \+ -/g, "-").replace(/ \+ /g, "+")} fuego`;
      lineas.push(`🔥 Filo de brasa (infusión): +${ex.texto} de fuego${resultado === "roce" ? " (la mitad)" : ""} → ${br}. Un solo dado extra por golpe.`);
    }
    // Sangre dracónica (Dragón ascendente): +1d4/1d6/1d8 mágico del elemento por golpe cuerpo a cuerpo (un solo dado extra por golpe: no se suma a la Descarga, la runa de forja, el Estigma ni el Filo de brasa).
    const dragon = at.tipo === "pj" && !distancia && descargaFinal === 0 && runaFinal === 0 && !estigma && !armaBrasa ? golpeDragon(at.p) : undefined;
    if (dragon) {
      const ex = tirarDano(resultado === "critico" ? doblarDados(dragon.dado) : dragon.dado);
      let dr = resultado === "roce" ? Math.floor(ex.total / 2) : ex.total;
      const rd = aplicarDano({ objetivo: perfilDeCombatiente(partida, ob), cantidad: dr, tipo: dragon.tipo, fuente: { ...fuente, magico: true } });
      if (rd.detalle.length) { dr = rd.final; lineas.push(`🛡 ${rd.detalle.join("; ")}.`); }
      dano += dr; danoVisible += ex.total;
      danoTirado += ` + ${ex.texto.replace(/ \+ -/g, "-").replace(/ \+ /g, "+")} ${dragon.tipo}`;
      lineas.push(`🐉 Sangre dracónica: +${ex.texto} de ${dragon.tipo} mágico${resultado === "roce" ? " (la mitad)" : ""} → ${dr}. Un solo dado extra por golpe.`);
    }
    // Huesos: la astilla quemada suma 2d6 radiante; la engarzada del sol, 1d4 contra no-muertos.
    const talla = tamanio(partida, at.nombre);
    if (talla && !d.a_distancia) {
      const ex = tirarDano("1d4"), h = Math.min(ex.total, talla === "reducir" ? Math.max(0, dano - 1) : ex.total);
      dano += talla === "reducir" ? -h : h; danoVisible += talla === "reducir" ? -h : h;
      danoTirado += ` ${talla === "reducir" ? "-" : "+"} ${h} (${talla === "reducir" ? "reducido" : "agrandado"})`;
      lineas.push(`${talla === "reducir" ? "🔽 Reducido: −" : "🔼 Agrandado: +"}${h} de daño.`);
    }
    const noMuerto = ob.tipo === "criatura" && /no-muerto|vampiro|espectro/i.test(`${ob.j.definicion.temple ?? ""} ${ob.j.definicion.nombre}`);
    const sangreHaema = at.tipo === "pj" && at.p.pv < at.p.pv_max / 2 && conDios(at.p, "haema");
    for (const [dado, que, tipoH] of [[astilla ? DADO_QUEMA : "", "🦴 Astilla quemada", "radiante"], [at.tipo === "pj" && noMuerto && tieneSol(at.p) ? DADO_SOL : "", "☀ Astilla del sol", "radiante"], [sangreHaema ? DADO_SOL : "", "🩸 Astilla de Haema", "necrótico"], [at.tipo === "pj" && !distancia && conDios(at.p, "aesir") && pvMaxDe(ob) > at.p.pv_max ? DADO_AESIR : "", "🪓 Astilla de Æsir", "fuerza"]] as const) {
      if (!dado) continue;
      const ex = tirarDano(resultado === "critico" ? doblarDados(dado) : dado);
      let h = resultado === "roce" ? Math.floor(ex.total / 2) : ex.total;
      const rd = aplicarDano({ objetivo: perfilDeCombatiente(partida, ob), cantidad: h, tipo: tipoH, fuente: { ...fuente, magico: true } });
      if (rd.detalle.length) { h = rd.final; lineas.push(`🛡 ${rd.detalle.join("; ")}.`); }
      dano += h; danoVisible += ex.total;
      danoTirado += ` + ${ex.texto.replace(/ \+ -/g, "-").replace(/ \+ /g, "+")} ${tipoH}`;
      lineas.push(`${que}: +${ex.texto} ${tipoH}${resultado === "roce" ? " (la mitad)" : ""} → ${h}.`);
    }
    // Guadaña hambrienta (Segador, partidas nuevas): +1d6 necrótico contra quien está por debajo de la mitad de sus PV (un solo dado extra por golpe).
    if (at.tipo === "pj" && !distancia && descargaFinal === 0 && runaFinal === 0 && !estigma && !armaBrasa && !dragon && tieneHambrienta(at.p) && /guada[ñn]a de neter/i.test(d.arma ?? at.p.manos?.principal ?? "") && bajoMitad(ob)) {
      const h = dadoNecrotico(AJUSTE_SEGADOR.hambrienta, "🌾 Guadaña hambrienta");
      lineas.push(`${h.texto} Un solo dado extra por golpe.`);
    }
    // Quemar un alma (golpe): +2d8 necrótico sobre el primer golpe que acierta tras declararlo; el alma se consume aquí.
    if (at.tipo === "pj" && at.p.quema_golpe && puedeQuemar(at.p)) {
      const alma = almaParaQuemar(at.p, at.p.quema_golpe) ?? almaParaQuemar(at.p);
      delete at.p.quema_golpe;
      if (alma) { alma.quemada = true; lineas.push(dadoNecrotico(AJUSTE_SEGADOR.quemarGolpe, `🔥 Alma de ${alma.nombre} quemada`).texto); }
    }
    if (tipo && bruto > 0 && dano === 0) lineas.push(`La armadura aguanta: el golpe no atraviesa.`);
    // Quien duerme despierta al recibir daño.
    if (dano > 0) {
      const lista = condsDe(ob);
      const dormidas = lista.filter((x) => /^dormid[oa]/i.test(x));
      if (dormidas.length) { lista.splice(0, lista.length, ...lista.filter((x) => !dormidas.includes(x))); lineas.push(`${ob.nombre} despierta con el golpe.`); }
    }

    // Mordisco vampírico (Nacido Pálido): gasta su uso al herir y se cura lo que muerde.
    if (at.tipo === "pj" && /^mordisco vamp[ií]rico$/i.test((d.arma ?? "").trim())) {
      (at.p.gastados ??= {})["Mordisco vampírico"] = 1;
      const cura = Math.max(0, Math.min(at.p.pv_max - at.p.pv, dano)); 
      at.p.pv += cura;
      lineas.push(`🩸 Mordisco vampírico: ${at.nombre} recupera ${cura} PV (${at.p.pv}/${at.p.pv_max}). Gasta su uso (vuelve con el descanso corto).`);
    }
    // Aguijón de cola (Raya): gasta su uso al herir.
    if (at.tipo === "pj" && /^aguij[oó]n( de cola)?$/i.test((d.arma ?? "").trim())) {
      (at.p.gastados ??= {})[USO_AGUIJON] = 1;
      lineas.push(`🦂 Aguijón de cola: ${at.nombre} gasta su uso (vuelve con el descanso corto).`);
    }
    if (ob.tipo === "criatura") {
      if (dano) lineas.push(danar(ob.j, dano));
      if (ob.j.pv <= 0) muerto = ob.j.nombre;
    } else if (ob.tipo === "pj") {
      const p = ob.p;
      const estabaEnSuelo = p.pv <= 0;
      const pvAntes = p.pv;
      if (suFicha) dano = toparGolpe(p, dano); // un enemigo con oficio no mata de un golpe a quien está entero
      { const absF = absorberFusion(p, dano); if (absF.texto) lineas.push(absF.texto); dano = absF.resto; } // Artificiero fusionado: el autómata recibe el daño primero
      { const absT = absorberTemporales(p, dano); if (absT.texto) lineas.push(absT.texto); dano = absT.resto; } // PV temporales (Cosecha amarga)
      p.pv = Math.max(0, p.pv - dano);
      if (dano) lineas.push(`${p.nombre}: −${dano} PV → ${p.pv}/${p.pv_max}.`);
      if (estabaEnSuelo && dano > 0) {
        const t = danoEnSuelo(p, dano, resultado === "critico");
        if (t) lineas.push(t);
      } else {
        const mi = muerteInstantanea(p, pvAntes, dano);
        if (mi) lineas.push(mi);
      }
      const ficha = at.tipo === "criatura" ? at.j.definicion : at.tipo === "pnj" && at.n.criatura ? buscarCriatura(at.n.criatura) : undefined; // un PNJ con ficha de criatura drena igual
      if (dano > 0 && ficha) { // drenaje de Fuerza de su ficha (docs/FUERZA.md, solo `reglas_fuerza` 2)
        const dr = drenajeDeAtaque(partida, at.nombre, ficha.drenaje, at.tipo === "pnj" ? lineaDeFicha(ficha, d.arma) : lineaAtaque, p);
        lineas.push(...dr.lineas);
        if (dr.aviso) avisoEstado = dr.aviso;
      }
      // Los ataques solo quitan PV. Un crítico con arma cortante o perforante que hiere abre una hemorragia (1 PV por asalto hasta detenerla).
      if (resultado === "critico" && dano > 0 && (tipoCanon === "cortante" || tipoCanon === "perforante")) {
        const h = iniciarHemorragia(p, `crítico ${tipoCanon}`);
        if (h) lineas.push(h);
      }
    } else if (dano) {
      if (ob.n.pv !== undefined) {
        ob.n.pv = Math.max(0, ob.n.pv - dano);
        lineas.push(`${ob.nombre}: −${dano} PV → ${ob.n.pv}/${ob.n.pv_max ?? "?"}${ob.n.pv === 0 ? " — CAE." : ""}`);
      } else lineas.push(`${ob.nombre} recibe ${dano} de daño (lleva tú sus PV).`);
    }
    // Estado por tipo de daño (fuego → quemado, eléctrico → paralizado…): solo si el golpe causó daño final > 0 de ese tipo y el objetivo sigue en pie.
    if (danoArma > 0 && tipoCanon && !d.sin_estado && !(at.tipo === "criatura" && at.j.definicion.sinEstados)) {
      const llama = at.tipo === "pj" && /^llama sagrada$/i.test((d.arma ?? "").trim()); // Chispa divina: no deja «cegado»; solo «quemado», con un fallo grave y una sola prueba por víctima y combate
      const claveLlama = `${at.nombre}|llama|${ob.nombre}`.toLowerCase();
      const probada = llama && !!combate && (combate.runas_probadas ?? []).includes(claveLlama);
      if (llama && combate && !probada) (combate.runas_probadas ??= []).push(claveLlama);
      const e = probada ? { lineas: [], aviso: null } : estadoPorDano({ partida, objetivo: ob, atacante: at, tipo: tipoCanon, final: danoArma, fuente, atributo: d.atributo, critico: resultado === "critico", cd: d.cd_estado, ...(llama ? { def: ESTADO_LLAMA, soloGrave: true } : {}) });
      lineas.push(...e.lineas);
      if (e.aviso) avisoEstado = avisoEstado ? `${avisoEstado}\n${e.aviso}` : e.aviso;
    }
    if (descargaFinal > 0 && at.tipo === "pj" && !d.sin_estado) { // el paralizado de la Descarga: salvación de CON contra 8 + competencia + CON
      const e = estadoPorDano({ partida, objetivo: ob, atacante: at, tipo: "eléctrico", final: descargaFinal, fuente, critico: resultado === "critico", cd: cdSubespecie(at.p), def: ESTADO_DESCARGA });
      lineas.push(...e.lineas);
      if (e.aviso) avisoEstado = avisoEstado ? `${avisoEstado}\n${e.aviso}` : e.aviso;
    }
    const claveRuna = `${at.nombre}|${runaDef?.id}|${ob.nombre}`.toLowerCase();
    if (runaFinal > 0 && runaDef && at.tipo === "pj" && !d.sin_estado && !(UNA_PRUEBA_RUNA && combate?.runas_probadas?.includes(claveRuna))) {
      if (combate) (combate.runas_probadas ??= []).push(claveRuna); // el estado de la runa: salvación contra 8 + competencia + CON (quemado, ralentizado, paralizado breve o derribado)
      const piedra = runaDef.id === "piedra";
      const e = estadoPorDano({ partida, objetivo: ob, atacante: at, tipo: piedra ? "fuerza" : runaDef.tipo, final: runaFinal, fuente, critico: resultado === "critico", cd: cdSubespecie(at.p), def: ESTADOS_RUNA[runaDef.id], soloGrave: SOLO_GRAVE_RUNA, ...(piedra ? { efecto: `la ${runaDef.nombre.toLowerCase()} de ${at.nombre}`, etiqueta: "derribado" } : {}) });
      lineas.push(...e.lineas);
      if (e.aviso) avisoEstado = avisoEstado ? `${avisoEstado}\n${e.aviso}` : e.aviso;
    }
  }

  const icono = resultado === "critico" ? "💥" : resultado === "impacto" ? "⚔️" : resultado === "roce" ? "🗡️" : "💨";
  const estadoObj = ob.tipo === "criatura" ? ` (${estadoTexto(ob.j)})` : ob.tipo === "pj" && dano ? ` (${ob.p.pv}/${ob.p.pv_max} PV)` : "";
  // El aviso que ve la mesa lleva la tirada (d20, bonificador, total) y la de daño; la CA solo se enseña si el aviso ya la enseñaba (no la de las criaturas).
  const caras = t.descartados.length ? `${t.dados.join(", ")} | ${t.descartados.join(", ")}` : t.dados.join(", ");
  const d20 = `d20${modo !== "normal" ? ` ${modo}` : ""} [${caras}]${t.modificador ? (t.modificador > 0 ? `+${t.modificador}` : `${t.modificador}`) : ""} = ${t.total}`;
  const marcas = [d.reaccion ? "reacción" : "", d.legendaria ? "legendaria" : "", d.mano_secundaria ? "mano secundaria" : "", d.adicional_racial ? "acción adicional" : "", !d.reaccion && !d.legendaria && !d.mano_secundaria && !d.sin_contar && combate && (tAt.ataques ?? 0) > 1 ? `${tAt.ataques}.º ataque` : ""].filter(Boolean);
  const etiquetaRes = resultado === "critico" ? `¡crítico! (${natural} natural)` : resultado === "torpeza" ? `torpeza (${natural} natural)` : resultado;
  // Lo que baja la tirada y no se ve en la ficha: por qué un +5 salió como +1.
  const pesan = desglose.filter((x) => /^(apunta |nervios )/.test(x)).map((x) => x.replace(/ \([^)]*\)$/, ""));
  const tiradaAviso = `🎲 ${d20}${pesan.length ? ` (${pesan.join(", ")})` : ""}${repetido ? " ↻ repite el 1" : ""}${ob.tipo === "criatura" ? "" : ` vs CA ${ca}`}${cobBono && cobertura ? ` (cobertura ${NOMBRE_COBERTURA[cobertura as "media"]}: CA +${cobBono})` : ""} → ${etiquetaRes}`;
  const danoAviso = dano ? ` · daño ${danoTirado}${dano !== danoVisible ? ` → ${dano} efectivos` : ""}` : d.dano && (resultado === "impacto" || resultado === "critico") ? ` · daño ${danoTirado}, la armadura aguanta` : "";
  let aviso = `${icono} ${at.nombre} → ${ob.nombre}${marcas.length ? ` (${marcas.join(", ")})` : ""}: ${tiradaAviso}${danoAviso}${estadoObj}${protegeAviso ? `\n${protegeAviso}` : ""}${furtivoAviso ? `\n${furtivoAviso}` : ""}`;
  // La furia deja marcas de Ceniza —permanentes— en todo el que hiere (una por individuo y furia); si el herido es otro
  // personaje, el propio Berserker carga también con una.
  if (at.tipo === "pj" && at.p.furia?.activa && dano > 0 && ob.nombre !== at.nombre) {
    const f = (at.p.furia.marcados ??= []);
    if (!f.some((x) => igual(x, ob.nombre))) {
      f.push(ob.nombre);
      let cuenta: number;
      if (ob.tipo === "pj") { ob.p.ceniza += 1; ob.p.ceniza_fija = (ob.p.ceniza_fija ?? 0) + 1; cuenta = ob.p.ceniza; }
      else if (ob.tipo === "criatura") cuenta = ob.j.ceniza = (ob.j.ceniza ?? 0) + 1;
      else cuenta = ob.n.ceniza = (ob.n.ceniza ?? 0) + 1;
      let m = `🩶 Marca de Ceniza: la furia deja ceniza en la piel de ${ob.nombre} (${cuenta}); no se quita.`;
      if (ob.tipo === "pj") {
        at.p.ceniza += 1;
        at.p.ceniza_fija = (at.p.ceniza_fija ?? 0) + 1;
        m += ` ${at.nombre} carga también con una (${at.p.ceniza}).`;
      }
      lineas.push(m);
      aviso += `\n${m}`;
    }
  }
  // Senda de la Ceniza (nivel 5+): quien golpea cuerpo a cuerpo a un berserker en furia se quema.
  if (ob.tipo === "pj" && ob.p.furia?.activa && ob.p.nivel >= nvl(3) && !distancia && (resultado === "impacto" || resultado === "critico")) {
    const f = tirar("1d4").total;
    if (at.tipo === "pj") at.p.pv = Math.max(0, at.p.pv - f);
    else if (at.tipo === "criatura") { danarConTipo(at.j, f, "fuego", undefined, combate?.ronda ?? 0); if (at.j.pv <= 0 && !muerto) muerto = at.j.nombre; }
    else if (at.n.pv !== undefined) at.n.pv = Math.max(0, at.n.pv - (conPerfilPnj(at.n) ? aplicarDano({ objetivo: perfilDePnj(at.n), cantidad: f, tipo: "fuego" }).final : f));
    lineas.push(`🔥 Senda de la Ceniza: la ceniza de ${ob.nombre} arde y quema a ${at.nombre} (${f} de fuego).`);
    aviso += `\n🔥 ${at.nombre} se quema (${f}).`;
  }
  if (at.tipo === "pj") lineas.push(...ecoVoto(at.p, { tipo: "ataque", condicionesObjetivo: condsDe(ob), objetivo: ob.nombre })); // el voto podría estar vulnerándose: el DM decide
  if (notaElusivo) aviso += `\n${notaElusivo}`;
  if (avisoEstado) aviso += `\n${avisoEstado}`;
  return { texto: lineas.join("\n"), aviso, muerto, resultado, dano };
}

/** La línea de ataque de una ficha a la que se refiere el arma (la primera si no la nombra). */
const lineaDeFicha = (c: Criatura, arma: string | undefined): string => (arma && c.ataques.find((a) => a.toLowerCase().includes(arma.toLowerCase()))) || c.ataques[0] || "";

/** ¿Está por debajo de la mitad de sus PV? (sin máximo conocido, no). */
const pvMaxDe = (c: Combatiente): number => (c.tipo === "pj" ? c.p.pv_max : c.tipo === "criatura" ? c.j.pv_max : c.n.pv_max ?? 0);
function bajoMitad(c: Combatiente): boolean {
  if (c.tipo === "pj") return c.p.pv < c.p.pv_max / 2;
  if (c.tipo === "criatura") return c.j.pv < c.j.pv_max / 2;
  return c.n.pv !== undefined && !!c.n.pv_max && c.n.pv < c.n.pv_max / 2;
}

export const REGLAS_COMBATE = `## Combate (iniciativa y ataques los resuelve el programa)
- Al empezar un combate, iniciativa con todos: PJ, criaturas en escena y los PNJ sin ficha (pnj: nombre, bono_ataque, ca, des, sab, veterania, temple, personalidad). Guarda el orden; repítela solo en un combate nuevo.
- Cada ataque con armas (de PJ, criatura o PNJ) va con atacar (un puñetazo o patada, con arma: "puño"; no se empuña). Si pasas dano (p. ej. "1d8+3", con el modificador ya sumado), se tira, pasa por la armadura y se aplica solo: a las criaturas en escena y a los PJ (un crítico cortante o perforante contra un PJ lo deja sangrando: hemorragia). Los hechizos van con lanzar_hechizo.
- Veteranía (ponla en guardar_personaje según el trasfondo: quien lleva años en el oficio NO es recluta aunque sea nivel 1; sin ella se deduce del nivel). Los PNJ también la tienen: un capitán de la Compañía es veterano o leyenda, un miliciano es recluta.
${Object.entries(OFICIO).map(([k, o]) => `  - ${k}: ${o.descripcion}.`).join("\n")}
- Nervios: cada presión suma (golpear después que el rival, un rival terrible —jefe, peligro 4+ o una criatura marcada «aterrador», que si es de horror suma otra—, estar malherido, un carácter tenso y, en el combate, la situación: inferioridad numérica —los rivales superan en 2 o más a los PJ en pie—, un aliado caído y la oscuridad —de noche, sin visión en la oscuridad y sin antorcha ni linterna en el grupo; atacar {oscuridad: false} si hay luz, {oscuridad: true} si es una cueva a oscuras—; además atacar {presion_extra: 1-2} suma tú el miedo de una escena de horror); quien no se achanta (arrogante, temerario, fanático) no sufre ninguna de las de miedo; el sereno y el confiado quitan una presión de miedo, y el cobarde, el paranoico y el supersticioso se ponen más tensos. Ventaja ante «asustado»: impulsivo, sereno, valiente y los que no se achantan; desventaja: cobarde y supersticioso. El temerario, si golpea después que su rival, suma dos torpezas más. Cuánto restan depende de la veteranía (arriba). Actuar antes que el rival quita una presión y la torpeza extra. Las criaturas y los no-muertos no sienten nervios.
- Emboscadas y planes (iniciativa con tactica: bando, emboscada, plan, alerta de los rivales): el sigilo del más torpe del bando contra la percepción de cada rival (10 + SAB + oficio + sentidos + carácter; dormidos, distraídos o en guardia cuentan). A un veterano cuesta mucho más sorprenderlo. Los sorprendidos no actúan en el primer asalto y se les ataca con ventaja. Planes:
${Object.entries(PLANES).map(([k, p]) => `  - ${k}: ${p.nota}.`).join("\n")}
  Juzga tú la calidad del plan de los jugadores (o de los PNJ) por lo que han preparado. Al empezar cada asalto nuevo, siguiente_asalto (salvo que «TURNOS DE COMBATE» diga que lo avanza el programa: en la mesa por turnos lo hace él).
- Personalidad (en guardar_personaje, en los PNJ y en las criaturas): 
${Object.entries(PERSONALIDADES).map(([k, p]) => `  - ${k}: ${p.nota}.`).join("\n")}
- Temple de cada raza o naturaleza (en las criaturas, campo temple de su ficha):
${Object.entries(TEMPLES).map(([k, t]) => `  - ${k}: ${t.nota}.`).join("\n")}
- Estilo de cada clase:
${Object.entries(ESTILO_CLASE).filter(([, e]) => e.nota).map(([k, e]) => `  - ${k}: ${e.nota}.`).join("\n")}
- Las criaturas usan el bonificador de su ficha (o "bono"), fallan seguro solo con un 1 y no rozan. Envenenado, asustado, cegado, jadeando, agotado, derribado o retenido dan desventaja al PJ que ataca.

${REGLAS_ARMADURA}

${REGLAS_DUREZA}`;
