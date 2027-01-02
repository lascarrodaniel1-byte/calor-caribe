// Estado persistente de la partida: historial de la conversación, fichas y notas del mundo.
import { textoUntadas, type ArmaUntada } from "./veneno.js";
import { VERSION_REGLAS_CRIATURAS, VERSION_REGLAS_ENEMIGOS } from "./enemigos_base.js";
import { VERSION_REGLAS_TARASCA } from "./tarasca.js";
import { sortearMano, VERSION_REGLAS_MANO } from "./mano_base.js";
import { VERSION_REGLAS_ARENA } from "./arena_base.js";
import { VERSION_REGLAS_DEMONIOS, demoniosVacio } from "./demonios_base.js";
import { VERSION_REGLAS_HUESOS, sortearHuesos, textoHuesos } from "./huesos_base.js";
import { IDIOMAS_NOMBRES, idiomasIniciales } from "./idiomas_base.js";
import { rotuloDote } from "./dotes_base.js";
import type { Leyenda } from "./leyenda.js";
import { textoLeyenda } from "./leyenda.js";
import type { Runas, RegistroMagia } from "./cazador_base.js";
import { textoCazador } from "./cazador_base.js";
import { textoMarca } from "./marca_caza_base.js";
import { textoDegollador, type Dardos } from "./degollador_base.js";
import { textoFlagelante } from "./flagelante_base.js";
import { textoArtes } from "./estilos.js";
import { textoCompetencia } from "./pruebas.js";
import { textoSegador, VERSION_REGLAS_SEGADOR, type AlmaSellada, type Sello } from "./segador_base.js";
import { textoBarbero } from "./barbero_base.js";
import { textoCantor, type Inspiracion, type Himno } from "./bardo_base.js";
import { textoDruida } from "./druida_base.js";
import { textoForma, VERSION_REGLAS_FORMA, type FormaActiva } from "./forma_base.js";
import { textoArtificiero, type Automata, type Infusion, type Torreta } from "./artificiero_base.js";
import { caEfectiva, textoManos } from "./manos.js";
import type { Juramento } from "./juramento_base.js";
import { textoJuramento } from "./juramento_base.js";
import { VERSION_REGLAS_VOTOS, marcaVotos, penalizacionVoto, textoVotos, type VotoSellado } from "./votos_base.js";
import { textoRecursos } from "./recursos.js";
import { textoDadosGolpe } from "./dadosgolpe.js";
import { textoRunasForja } from "./runas_forja_base.js";
import { textoCestos, textoRunasHaema } from "./runas_haema_base.js";
import { bonoDesTiburon, lineaFicha, razaConSubespecie } from "./subespecies.js";
import { textoProgresion } from "./progresion.js";
import { textoMuerte } from "./muerte.js";
import { efectos, textoEfectos } from "./condiciones.js";
import { textoResistenciasEquipo } from "./resistencia_objeto.js";
import type Anthropic from "@anthropic-ai/sdk";
import type { EstadoRegentes } from "./regentes.js";
import type { EstadoJefe } from "./bestiario.js";
import type { EstadoBehelit } from "./behelit.js";
import { textoArmadura } from "./armadura.js";
import { VERSION_REGLAS_ARMADURA, armaduraPuesta, avisoArmaduraNoCuenta, inventarioQueCuenta, nombresQueNoCuentan } from "./armadura_clase_base.js";
import { VERSION_REGLAS_FAMA } from "./notoriedad.js";
import { VERSION_REGLAS_DUREZA } from "./dureza_base.js";
import { VERSION_REGLAS_CAIDA, VERSION_REGLAS_CALIFA } from "./regentes.js";
import { VERSION_REGLAS_RAZAS } from "./razas_reglas.js";
import { VERSION_REGLAS_PERGAMINOS } from "./pergaminos_base.js";
import { VERSION_REGLAS_CLASES } from "./reglas_clases_base.js";
import { ligaEstado, mermaFue, purgarMerma, rotuloFuerza, SIN_FUERZAS, VERSION_REGLAS_FUERZA } from "./fuerza_base.js";
import { VERSION_REGLAS_TRASFONDO, type Gancho } from "./trasfondo.js";
import { VERSION_REGLAS_ATADURAS } from "./ataduras.js";
import { VERSION_REGLAS_SKANDIA } from "./skandia_base.js";
import { armaduraBloqueaFuria, avisoFichaFuria } from "./furia_base.js";
import { armaduraBloqueaFurtivo, avisoFichaFurtivo } from "./degollador_base.js";
import { veteraniaDe, type EstadoCombate, type Veterania } from "./combate.js";
import type { Objeto } from "./equipo.js";
import { resumenHerida, sangra, type Herida } from "./heridas.js";
import { textoCuradas } from "./pasado.js";
import { magiaInicial, textoMagia, type MagiaPersonaje } from "./magia.js";
import { lugarMansion, pnjsRetirados } from "./retirados.js";
import { mapaVacio, migrarMapa, type EstadoMapa } from "./mapa.js";
import { VERSION_REGLAS_HECHIZOS, type ConjuroActivo } from "./hechizos_base.js";
import { normalizarTrama, tramaVacia, type Pnj, type Trama } from "./narrativa.js";
import type { Plano, Reloj } from "./espacio.js";
import type { RegistroEncuentro } from "./encuentros.js";
import type { Calendario } from "./clima.js";
import { secuenciaVacia, type Secuencia } from "./secuencia.js";
import { valor } from "./reglas.js";
import { normalizarBuscados } from "./buscados.js";
import { normalizarMundo } from "./mano_mundo_base.js";

import { nvl } from "./niveles.js";
import { VERSION_REGLAS_SUBCLASES } from "./subclases_flagelante_base.js";
export interface Personaje {
  /** Heredado de su partida: los treinta hechizos nuevos. */
  reglas_hechizos?: number;
  /** Armadura de mago y Respirar bajo el agua, mientras duran. */
  armadura_mago?: boolean;
  /** Forma salvaje: el animal que es ahora, lo que lleva siéndolo sin que le recuerden quién es y el daño que ha parado la forma. */
  reglas_forma?: number;
  forma?: FormaActiva;
  /** Mano Vacía: dentro de la Sala Sin Cielo, y el Berserker que devolvió el fuego. */
  en_sala?: boolean;
  /** Apóstol en su forma demoníaca (demonios.ts). */
  forma_demoniaca?: boolean;
  sin_furia?: boolean;
  forma_seg?: number;
  dano_forma?: number;
  respira_conjuro?: boolean;
  nombre: string;
  jugador?: string;
  /** Género del personaje (Masculino, Femenino, No binario u otro texto): el DM lo usa para los pronombres y los artículos. */
  genero?: string;
  /** Enfermedades que sufre (ver enfermedades.ts) y si está aislado (no contagia ni se contagia). */
  enfermedades?: import("./enfermedades.js").Enfermedad[];
  /** Recibió el rito de sal y fuego: descansa y no se alza. */
  salado?: boolean;
  aislado?: boolean;
  /** Idiomas que habla (ids de idiomas.ts; si falta, solo Común). */
  idiomas?: string[];
  /** Niveles (4, 8, 12, 16, 19) ya subidos cuyo aumento de característica o dote aún no se ha elegido. */
  eleccion_pendiente?: number[];
  /** Dotes elegidas (las que llevan opción: «id:opción»; ver dotes.ts) y la dote gratis del Humano del Faro. */
  dotes?: string[];
  dote_humano?: string;
  /** Humano del Faro: la competencia de habilidad adicional de su raza. */
  habilidad_extra?: string;
  /** Varg: asaltos que le quedan de Furia de la luna (+2 al daño cuerpo a cuerpo). */
  luna?: number;
  /** Don arcano de nacimiento: físico o mágico (el mágico es magia.don). */
  don?: "fisico" | "magico";
  /** Cuándo comió y bebió por última vez y el agotamiento ya cobrado (ver sustento.ts). */
  sustento?: import("./sustento.js").Sustento;
  /** Monta una criatura o PNJ (ver montura.ts). */
  montura?: import("./montura.js").Montura;
  /** Bajo el agua: el aire que le queda (ver agua.ts). */
  sumergido?: import("./agua.js").Sumergido;
  /** La nave en la que va a bordo (ver naves.ts). */
  nave?: string;
  raza: string;
  /** Solo el Tritón de las Mareas: id de su subespecie (tiburon, raya, pez_espada, anguila, orca, pez_linterna; ver subespecies.ts). Sin ella, el Tritón de siempre. */
  subespecie?: string;
  clase: string;
  nivel: number;
  /** Años de oficio en combate; si falta, se deduce del nivel. */
  veterania?: Veterania;
  /** Rasgos de carácter que pesan en combate (arrogante, prudente…). */
  personalidad?: string[];
  /** Piezas de armadura puestas (ver PIEZAS en armadura.ts); si falta, se deduce del inventario. */
  armadura?: string[];
  /** Versión de las reglas de armadura por clase (reforma de armaduras, docs/ARMADURAS.md): la copia el personaje de `Partida.reglas_armadura` al crearse. Sin ella (partidas empezadas antes), todo sigue como era. */
  reglas_armadura?: number;
  /** Versión de las reglas de raza nuevas: la copia el personaje de `Partida.reglas_razas` al crearse. Sin ella, su raza es la de siempre. */
  reglas_razas?: number;
  /** Fuerza mermada (docs/FUERZA.md): el personaje lo copia de `Partida.reglas_fuerza` al crearse. Sin él, nunca pierde Fuerza por estas reglas. */
  reglas_fuerza?: number;
  /** Puntos de Fuerza perdidos por causa (temporales; `atributos.fue` no se toca) y contadores de la regla. */
  mermada?: import("./fuerza_base.js").Mermada;
  sangre_asaltos?: number;
  debil_activo?: boolean;
  debil_marca?: string;
  /** Instante del último intento de drenaje de Fuerza (uno por asalto y víctima). */
  drena_marca?: string;
  merma_vista?: number;
  /** Versión de las mejoras de clase (Artificiero y Druida) que copia el personaje de `Partida.reglas_clases` al crearse. */
  reglas_clases?: number;
  /** Versión de las subclases del Flagelante que copia el personaje de `Partida.reglas_subclases` al crearse; sin ella no tiene subclase ni puede elegirla. */
  reglas_subclases?: number;
  /** Subclase del Flagelante (id: merced, astral, dragon o borracho; solo con `reglas_subclases`, nivel 3+) y, en el Dragón ascendente, su elemento. */
  subclase?: string;
  subclase_elemento?: string;
  /** Trasfondo del jugador (solo partidas con `reglas_trasfondo`): interno del DM, nunca en la ficha pública. */
  trasfondo?: string;
  /** Puntos de su historia que una trama puede tocar (ver trasfondo.ts); interno del DM. */
  ganchos?: Gancho[];
  pv: number;
  pv_max: number;
  ca: number;
  atributos: Record<"fue" | "des" | "con" | "int" | "sab" | "car", number>;
  inventario: string[];
  oro: number;
  condiciones: string[];
  notas: string;
  /** Heridas de LECTURA: notas narrativas sin efecto mecánico (lo que sangra es la condición «hemorragia»). */
  heridas: Herida[];
  /** Heridas ya cerradas por un descanso largo (se recuerdan unos días para no narrarlas abiertas). */
  curadas?: { texto: string; dia: number }[];
  /** Condiciones de texto libre puestas por el DM: segundo de reloj en que empezaron (caducan solas). */
  libres?: Record<string, number>;
  /** Secuelas permanentes o de larga duración (Behelit, magia, viales…). */
  secuelas: string[];
  /** Marcas de Ceniza por recibir magia divina. */
  ceniza: number;
  /** Puntos de atributo robados por criaturas (vuelven cuando muere el ladrón). */
  robado: Partial<Record<"fue" | "des" | "con" | "int" | "sab" | "car", number>>;
  /** Magia: maestría, escuelas, hechizos y tributos acumulados. */
  magia: MagiaPersonaje;
  /** Viales tomados en las últimas 24 h (se reinician con pasar_tiempo). */
  dosis: { curacion: number; sueno: number };
  /** Salvaciones contra muerte mientras está a 0 PV (ver muerte.ts). */
  /** Puntos de experiencia (si falta, los del umbral de su nivel). */
  px?: number;
  /** Barbero-Cirujano: ungüento preparado para el combate siguiente (protección leve a un tipo de daño; ver barbero.ts). Opcional. */
  unguento?: { tipo: string; por: string };
  /** Elfo Marchito: marca del arco en que ya usó su Memoria larguísima (se reinicia al cerrar el arco; ver razas_buffs.ts). Opcional. */
  erudito_arco?: string;
  /** Enano de Karak-Dûm: runas de forja grabadas en sus armas y armaduras (ver runas_forja_base.ts). Opcional. */
  runas_forja?: import("./runas_forja_base.js").RunaGrabada[];
  /** Flagelante: runas de Haema tatuadas (runas_haema_base.ts), los PV máximos que da su Corazón de Haema (ya incluidos en pv_max) y los Cestos de sangre conjurados. Opcionales. */
  tatuajes?: import("./runas_haema_base.js").Tatuaje[];
  pv_runa?: number;
  cestos?: import("./runas_haema_base.js").EstadoCestos;
  /** Dados de golpe gastados desde el último descanso (ver dadosgolpe.ts); ausente = todos. */
  dg_gastados?: number;
  /** Día del reloj del último descanso largo (el reposo por días de pasar_tiempo no cura ese mismo día). */
  largo_dia?: number;
  /** Usos gastados de rasgos con usos limitados (ver recursos.ts). */
  gastados?: Record<string, number>;
  /** Hazañas, fama y, si la hay, la Leyenda (ver leyenda.ts). */
  leyenda?: Leyenda;
  /** Furia del Berserker (ver furia.ts). */
  furia?: { activa: boolean; asaltos: number; marcados?: string[]; desbordada?: boolean };
  /** Marcas de Ceniza que no se pueden quitar (las de la furia). */
  ceniza_fija?: number;
  /** Juramento del Caballero Juramentado (ver juramento_base.ts). */
  juramento?: Juramento;
  /** Votos vinculantes a la magia sellados (docs/VOTOS.md): solo existen en partidas con `reglas_votos`; hasta 2 con el don arcano mágico. */
  votos?: VotoSellado[];
  /** Papeles de runas del Cazador de Brujas (ver cazador.ts). */
  papeles?: { hojas: number; estacas: number };
  mascota?: { tipo: "halcon" | "raton"; nombre: string };
  /** Artificiero (artificiero_base.ts): infusiones que LLEVA este personaje (hasta el descanso largo), planos que conoce, su autómata de ceniza, la torreta desplegada y sus competencias elegidas. */
  infusiones?: Infusion[];
  planos?: string[];
  automata?: Automata;
  torreta?: Torreta;
  competencias_art?: string[];
  pericias_art?: string[];
  /** Cantor de Pira: habilidades con Pericia (competencia doble) que eligió; si faltan, las de serie (ver bardo_base.ts). */
  pericias?: string[];
  /** Dado de Inspiración que lleva (concedido por un Cantor de Pira) y Himno de pira que lo cubre (ver bardo.ts). */
  inspiracion?: Inspiracion;
  himno?: Himno;
  /** Veces que la Canción de descanso de un Cantor lo ha curado desde el último descanso largo (tope 2). */
  cancion?: number;
  /** Cantor de Pira: el arco (marcaDeArco) en que ya se le ofreció su hazaña por el canto (una por arco). */
  hazana_arco?: string;
  /** Estilos de artes marciales que conoce (ver estilos.ts); el Flagelante lleva el Haemajitsu de serie. */
  artes?: string[];
  /** Degollador: a quién estudió (su primer ataque contra él lleva ventaja) y los dardos de su cerbatana. */
  presa?: { objetivo: string; usada: boolean };
  /** Segador: su Deuda con Neter, las almas que lleva selladas y sus invocaciones. */
  deuda?: number;
  almas?: AlmaSellada[];
  invocaciones?: string[];
  pielHueso?: boolean;
  /** Versión de las reglas nuevas del Segador que copia el personaje de `Partida.reglas_segador` al crearse (docs/SEGADOR.md); sin ella, el Segador es el de siempre. */
  reglas_segador?: number;
  /** Subclases del Segador (reglas_segador 2; docs/SEGADOR_SUBCLASES.md), solo en combate: la marca del Acreedor, la Deuda que ya traspasó, y lo pendiente de cerrar la acción (cobro que paga la marca, Savia compartida, alma consumida para la sombra). */
  marca?: { nombre: string; peligro: number; muerta?: boolean };
  traspasado?: number;
  cobro_marca?: boolean;
  savia?: { cura: number; aliado?: string };
  alma_gastada?: boolean;
  /** Solo con `reglas_segador`: PV temporales (Cosecha amarga), Avatar de la cosecha en curso y lo que tiene preparado (Siega ancha, Guardia de hueso, alma para el próximo golpe o salvación). */
  pv_temp?: number;
  avatar?: { asaltos: number; desde: number };
  siega?: string;
  guardia?: boolean;
  /** La Guardia de hueso se activó: falta cobrar su Deuda (lo hace el Segador al acabar la acción). */
  guardia_deuda?: boolean;
  quema_golpe?: string;
  /** Huesos (reglas_huesos): astillas engarzadas, la encendida para el próximo golpe, el origen ya reconocido y la última tirada fallada. */
  hueso?: import("./huesos_base.js").Engaste[];
  hueso_golpe?: boolean;
  hueso_origen?: { dios: import("./huesos_base.js").Dios; efecto?: number };
  hueso_repetir?: { tipo: "prueba" | "atacar"; datos: never; ronda: number; reloj: number };
  quema_salv?: string;
  /** Indómito (Mercenario, `reglas_clases` 3): preparado para la próxima salvación que falle, y la última fallada que aún puede repetir. */
  indomito_listo?: boolean;
  /** Cazador de Brujas (`reglas_clases` 4): a quién tiene marcado (vacío: espera al siguiente enemigo) y desde cuándo, y su táctica del nivel 7. */
  marca_caza?: { objetivo: string; ronda?: number; reloj?: number };
  tactica?: import("./marca_caza_base.js").Tactica;
  /** Negado por El Cirujano (`reglas_mano` 4): quién lleva su sangre, desde qué asalto y su clase de verdad. */
  negado?: import("./negador_base.js").Negacion;
  salv_fallida?: { datos: never; ronda: number; reloj: number };
  /** Almas selladas por un Segador: habilidades que no puede usar. */
  sellos?: Sello[];
  /** Barbero-Cirujano: anestesia mágica en este paciente (bono al próximo tratamiento: 2, o 4 si es profunda) y usos que le quedan del kit de sanador. */
  anestesia?: number;
  kit_usos?: number;
  dardos?: Dardos;
  /** Armas untadas con veneno y los golpes que les quedan (veneno.ts). */
  untadas?: ArmaUntada[];
  /** Rivales cuya sangre tiene guardada (para marcarlos a distancia con un papel). */
  muestras?: string[];
  /** Qué empuña en cada mano (ver manos.ts) y su estilo de lucha. */
  manos?: { principal?: string; secundaria?: string; dosManos?: boolean };
  estilo?: string;
  /** Mariscal de la Compañía del Cuervo Negro (si ganó el concurso). */
  mariscal?: "Hugin" | "Munin";
  /** Rasgos de clase ganados al subir de nivel. */
  rasgos?: string[];
  muerte?: { exitos: number; fallos: number; estable: boolean; desventaja?: boolean };
}

export interface Partida {
  creada: string;
  /** Interruptor de la reforma de armaduras (docs/ARMADURAS.md): solo las partidas NUEVAS lo traen (`nuevaPartida`); una partida guardada sin él sigue con las reglas antiguas y `normalizarPartida` NUNCA lo activa. */
  reglas_armadura?: number;
  /** Interruptor de la dureza (docs/DUREZA.md): PV, ataque y daño de las criaturas no jefe, secuaces y stats de humanos según el nivel. Solo `nuevaPartida` lo escribe (2 = Duro); sin él, todo como era. */
  reglas_dureza?: number;
  /** Interruptor de «la fama atrae perseguidores» (docs/FAMA.md): solo `nuevaPartida` lo escribe; sin él, los encuentros no miran la fama. */
  reglas_fama?: number;
  /** Interruptor de «la caída de un regente» (docs/REGENTES.md): solo `nuevaPartida` lo escribe; sin él, `regente accion=caida` da error y todo sigue como era. */
  reglas_caida?: number;
  /** Interruptor del cuarto regente, el Califa Khosrau I (docs/REGENTES.md): solo `nuevaPartida` lo escribe; sin él, los regentes siguen siendo tres y el Califa no sale como jefe ni en `regente estado`. */
  reglas_califa?: number;
  /** Interruptor de las reglas de raza nuevas (Varg mejorado y atributos del Tritón; docs/RAZAS.md): solo `nuevaPartida` lo escribe; sin él, las dos razas son las de siempre. */
  reglas_razas?: number;
  /** Interruptor de los pergaminos de aprendizaje (docs/PERGAMINOS.md): botín «Pergamino de <hechizo>» y estudio del Hechicero y el Druida. Solo `nuevaPartida` lo escribe; sin él, no sale ninguno y todo sigue como era. */
  reglas_pergaminos?: number;
  /** Interruptor de los votos vinculantes a la magia (docs/VOTOS.md): botín raro de votos y sellado. Solo `nuevaPartida` lo escribe; sin él, no sale ninguno y el sellado da error. */
  reglas_votos?: number;
  /** Interruptor de las mejoras de Artificiero y Druida (docs/ARTIFICIERO.md, docs/DRUIDA.md): paquete inicial, don arcano mágico y arma del autómata. Solo `nuevaPartida` lo escribe; sin él, todo como era. */
  reglas_clases?: number;
  /** Interruptor de «el DM arma tramas con el trasfondo de los personajes» (ganchos; docs/TRAMAS.md): solo `nuevaPartida` lo escribe; sin él, no hay trasfondo ni ganchos y todo sigue como era. */
  reglas_trasfondo?: number;
  /** Interruptor de ataduras y secuelas de los arcos (docs/TRAMAS.md): solo `nuevaPartida` lo escribe; sin él, los arcos son como antes. */
  reglas_ataduras?: number;
  /** Interruptor de las subclases del Flagelante (docs/FLAGELANTE_SUBCLASES.md): solo `nuevaPartida` lo escribe; sin él, los Flagelantes no tienen subclase y todo sigue como era. */
  reglas_subclases?: number;
  /** Interruptor de la Fuerza mermada (docs/FUERZA.md): solo `nuevaPartida` lo escribe; sin él, nadie pierde Fuerza. */
  reglas_fuerza?: number;
  /** Interruptor de las reglas nuevas del Segador (docs/SEGADOR.md): solo `nuevaPartida` lo escribe; sin él, el Segador es el de siempre. */
  reglas_segador?: number;
  /** Interruptor de la Salida de Skandia en la costa de Velmora (docs/MUNDO.md): solo `nuevaPartida` lo escribe; sin él, esos encuentros no salen. */
  reglas_skandia?: number;
  /** Interruptor de la Tarasca (docs/MUNDO.md): solo `nuevaPartida` lo escribe; sin él, no se puede despertar ni aparecer. */
  reglas_tarasca?: number;
  /** Enemigos y aliados con raza y clase (enemigos.ts); solo partidas nuevas. */
  reglas_enemigos?: number;
  /** Huesos de dioses con función (huesos.ts). Solo lo escribe `nuevaPartida()`; `huesos` guarda el sorteo secreto. */
  reglas_huesos?: number;
  /** La Mano Vacía (mano.ts). Solo lo escribe `nuevaPartida()`; `mano` guarda el sorteo secreto. */
  reglas_mano?: number;
  mano?: import("./mano_base.js").EstadoMano;
  /** Los demonios (demonios.ts). Solo lo escribe `nuevaPartida()`; `demonios` guarda el estado secreto. */
  reglas_demonios?: number;
  /** Tormentas de arena con reglas (arena.ts); solo lo escribe nuevaPartida(). */
  reglas_arena?: number;
  /** La tormenta: hasta qué segundo del reloj sigue, día en que se calmó, refugio del grupo y quién lleva la cara tapada. */
  arena?: { hasta?: number; calma?: number; refugio?: { dia: number; lugar: string }; cara?: string[] };
  demonios?: import("./demonios_base.js").EstadoDemonios;
  /** Treinta hechizos más (hechizos_base.ts); solo partidas nuevas. */
  reglas_hechizos?: number;
  /** Forma salvaje del Druida (forma_base.ts); solo partidas nuevas. */
  reglas_forma?: number;
  /** Conjuros que duran (reglas_hechizos). */
  conjuros?: ConjuroActivo[];
  /** Segundo del reloj en que murió cada uno (Ancla de alma). */
  muertes?: Record<string, number>;
  huesos?: import("./huesos_base.js").EstadoHuesos;
  /** Regeneración automática, material del arma por su nombre y nave saqueadora solo en la costa (regeneracion.ts); solo partidas nuevas. */
  reglas_criaturas?: number;
  /** Don arcano que el DM tiró para cada jugador antes de crear su personaje (d20: 19 físico, 20 mágico); no se repite. `don` = tiene el mágico. */
  dones?: Record<string, { don: boolean; tipo?: "fisico" | "magico" | "ninguno"; tirada?: number; texto: string }>;
  /** Tiradas del don por personaje nuevo (ver magia.ts): pendientes hasta que el personaje se guarda. */
  tiradas_don?: import("./magia.js").RegistroDon[];
  historial: Anthropic.Beta.BetaMessageParam[];
  personajes: Record<string, Personaje>;
  notas_mundo: string[];
  /** Registro de objetos generados (incluye la verdad oculta de los malditos). */
  objetos: Record<string, Objeto>;
  /** La Tarasca despierta, su ruta y lo que ha dejado (tarasca.ts). Falta mientras duerme. */
  tarasca?: import("./tarasca.js").EstadoTarasca;
  /** Jefes que han aparecido, con su estado. */
  jefes: Record<string, EstadoJefe>;
  behelit: EstadoBehelit;
  mapa: EstadoMapa;
  /** Combate en curso: orden de iniciativa y PNJ sin ficha. */
  combate?: EstadoCombate;
  /** PNJ con nombre: voz, deseos, actitud y lo que ya han dicho. */
  pnjs?: Record<string, Pnj>;
  /** Hilo de la trama: objetivo, pistas, hilos abiertos y amenaza. */
  trama?: Trama;
  /** PX ganados por derrotar criaturas y enemigos que aún no se han repartido: se reparten solos al cerrar el combate. */
  /** Trampas colocadas por el DM (ver trampas.ts). */
  /** Día en que un cofre salió mímico por última vez (mimico.ts). */
  mimico_dia?: number;
  trampas?: Record<string, import("./trampas.js").Trampa>;
  /** Círculo de sal en pie (ver sal.ts). */
  sal?: import("./sal.js").CirculoSal;
  /** Botín SUGERIDO por generar_botin y aún sin aplicar (oro y objetos): el repaso avisa hasta que modificar_personaje lo registre (oro_cambio, agregar_objetos). `avisos`: veces que ya se avisó. */
  botinPendiente?: { oro: number; objetos: string[]; avisos: number };
  /** Estados dejados por el daño elemental en curso (estados.ts): para que acaben a su hora. */
  estadosDano?: import("./estados_base.js").EstadoDano[];
  /** Condiciones que dicen cuánto duran («asustado 1 minuto»): cuándo acaba cada una (plazos.ts). */
  plazos?: import("./plazos.js").Plazo[];
  /** Botes, balsas y barcos (ver naves.ts). */
  naves?: Record<string, import("./naves.js").Nave>;
  /** Situaciones cuyas reglas ya se han cargado alguna vez en el prompt del DM (naves, agua, enfermedades…; ver fases.ts): siguen cargadas para no cambiar el prefijo de caché. */
  situacionesVistas?: string[];
  /** Acciones poco frecuentes del motor que el DM ya ha llamado (ver fases.ts): su esquema completo se queda en el catálogo. */
  accionesUsadas?: string[];
  /** Libro de sucesos: lo que el DM ha ido registrando, con la hora (ver repaso.ts). */
  sucesos?: string[];
  /** Lo que el grupo sabe de cada criatura del bestiario (ver codice.ts). */
  codice?: Record<string, import("./codice.js").RegistroCodice>;
  /** Qué capas de conocimiento ya son de dominio público (ver saber.ts). */
  saber?: import("./saber.js").EstadoSaber;
  px_pendiente?: { total: number; bajas: string[] };
  /** Secuencia de turnos y asuntos pendientes (la escribe el DM al final de cada respuesta). */
  secuencia?: Secuencia;
  /** Plano de la escena actual: dónde está cada uno, en metros (norte arriba). */
  plano?: Plano;
  /** Día y hora del mundo. */
  reloj?: Reloj;
  /** Estaciones y clima (opcional: sin él, todo neutro). `inicio` = día del año (1-360) en que cae el «Día 1» de la partida. */
  calendario?: Calendario;
  /** Últimos encuentros (para no repetir enemigos). */
  encuentros?: RegistroEncuentro[];
  /** Runas dispuestas por un Cazador de Brujas en la escena. */
  runas?: Runas;
  /** Hechizos y maldiciones recientes (los rastrea el Cazador de Brujas). */
  hechizos?: RegistroMagia[];
  /** Política de los regentes: influencia, espías, relaciones y jugadas. */
  regentes?: EstadoRegentes;
  /** Tablero de buscados de la Llama Gris: contratos, carteles de la trama y reputación (ver buscados.ts). Falta hasta que se usa. */
  buscados?: import("./buscados.js").EstadoBuscados;
  /** El canto de la Falsa hidra (canto.ts): lo que los que estaban bajo el canto han olvidado. */
  olvidos?: import("./canto.js").Olvido[];
  /** Quiénes despertaron durante un silencio de la criatura (si vuelven a caer bajo el canto, olvidan lo vivido). */
  canto?: { despertados: string[] };
}

export function nuevaPartida(): Partida {
  const mapa = mapaVacio();
  mapa.lugares.L1 = lugarMansion("L1"); // la mansión de la Casa Llamabrillante (partidas nuevas)
  return { creada: new Date().toISOString(), reglas_arena: VERSION_REGLAS_ARENA, reglas_armadura: VERSION_REGLAS_ARMADURA, reglas_dureza: VERSION_REGLAS_DUREZA, reglas_pergaminos: VERSION_REGLAS_PERGAMINOS, reglas_votos: VERSION_REGLAS_VOTOS, reglas_clases: VERSION_REGLAS_CLASES, reglas_fama: VERSION_REGLAS_FAMA, reglas_caida: VERSION_REGLAS_CAIDA, reglas_califa: VERSION_REGLAS_CALIFA, reglas_razas: VERSION_REGLAS_RAZAS, reglas_trasfondo: VERSION_REGLAS_TRASFONDO, reglas_ataduras: VERSION_REGLAS_ATADURAS, reglas_hechizos: VERSION_REGLAS_HECHIZOS, reglas_forma: VERSION_REGLAS_FORMA, reglas_subclases: VERSION_REGLAS_SUBCLASES, reglas_segador: VERSION_REGLAS_SEGADOR, reglas_fuerza: VERSION_REGLAS_FUERZA, reglas_skandia: VERSION_REGLAS_SKANDIA, reglas_tarasca: VERSION_REGLAS_TARASCA, reglas_enemigos: VERSION_REGLAS_ENEMIGOS, reglas_criaturas: VERSION_REGLAS_CRIATURAS, reglas_mano: VERSION_REGLAS_MANO, mano: sortearMano((n) => Math.floor(Math.random() * n)), reglas_demonios: VERSION_REGLAS_DEMONIOS, demonios: demoniosVacio(), reglas_huesos: VERSION_REGLAS_HUESOS, huesos: sortearHuesos((n) => Math.floor(Math.random() * n)), historial: [], personajes: {}, notas_mundo: [], objetos: {}, jefes: {}, behelit: { carmesi_creado: false, destinados: [] }, mapa, pnjs: pnjsRetirados() };
}

/**
 * Heridas de partidas anteriores (con gravedad, ubicación y demás) → notas de lectura «gravedad ubicación, descripción»;
 * las que seguían sangrando activan la hemorragia. Ya no hay máximo efectivo: los PV solo se comparan con `pv_max`; los viejos
 * campos de anemia se descartan. Es idempotente (una nota ya convertida no se toca).
 */
export function migrarHeridas(p: Personaje): void {
  const viejo = p as Personaje & { anemia?: number; sangrado?: number; anemia_progreso?: number };
  let sangraba = false;
  p.heridas = (p.heridas ?? []).map((h, i) => {
    const v = h as Herida & { gravedad?: string; ubicacion?: string; descripcion?: string; estructura?: string; sangrando?: boolean };
    if (v.texto !== undefined && v.gravedad === undefined) return { id: v.id ?? `H${i + 1}`, texto: v.texto, ...(v.fecha ? { fecha: v.fecha } : {}) };
    if (v.sangrando) sangraba = true;
    const partes = [[v.gravedad, v.ubicacion].filter(Boolean).join(" "), v.descripcion].filter(Boolean).join(", ");
    return { id: v.id ?? `H${i + 1}`, texto: (partes || v.estructura || "herida").slice(0, 200) };
  });
  delete viejo.anemia; delete viejo.sangrado; delete viejo.anemia_progreso;
  p.condiciones = (p.condiciones ?? []).filter((c) => c !== "inconsciente (anemia)");
  if (sangraba && !p.condiciones.includes("muerto") && !sangra(p)) p.condiciones.push("hemorragia");
}

/** Rellena los campos que faltan en fichas y partidas guardadas con versiones anteriores. */
export function normalizar(p: Personaje): Personaje {
  p.heridas ??= [];
  migrarHeridas(p);
  p.secuelas ??= [];
  p.ceniza ??= 0;
  p.dosis ??= { curacion: 0, sueno: 0 };
  p.robado ??= {};
  p.magia ??= magiaInicial(p.clase);
  p.magia.tramos_vejez ??= 0;
  return p;
}

/** Completa una partida guardada con versiones anteriores del programa. */
export function normalizarPartida(partida: Partida): Partida {
  partida.historial ??= [];
  partida.notas_mundo ??= [];
  partida.personajes ??= {};
  partida.objetos ??= {};
  partida.jefes ??= {};
  partida.behelit ??= { carmesi_creado: false, destinados: [] };
  partida.mapa ??= mapaVacio();
  partida.pnjs ??= {};
  partida.trama = normalizarTrama(partida.trama ?? tramaVacia());
  partida.secuencia ??= secuenciaVacia();
  partida.mapa.lugares ??= {};
  partida.mapa.rastro ??= [];
  partida.reloj ??= { segundos: 8 * 3600, auto: true }; // el tiempo siempre corre (el hambre, la sed y las enfermedades lo cuentan): empieza el día 1 a las 08:00
  for (const pj of Object.values(partida.personajes)) pj.idiomas ??= idiomasIniciales(pj).idiomas; // partidas anteriores a los idiomas
  migrarMapa(partida.mapa);
  normalizarBuscados(partida);
  normalizarMundo(partida); // solo si la partida ya trae el estado del mundo de la Mano
  for (const j of Object.values(partida.jefes)) {
    j.presagios ??= [];
    j.robos ??= [];
  }
  Object.values(partida.personajes).forEach(normalizar);
  if (partida.reglas_armadura) for (const pj of Object.values(partida.personajes)) pj.reglas_armadura ??= partida.reglas_armadura; // solo si la partida ya las trae: una partida antigua no las recibe nunca
  if (partida.reglas_clases) for (const pj of Object.values(partida.personajes)) pj.reglas_clases ??= partida.reglas_clases; // igual: solo si la partida ya las trae
  if (partida.reglas_razas) for (const pj of Object.values(partida.personajes)) pj.reglas_razas ??= partida.reglas_razas; // igual: solo si la partida ya las trae
  if (partida.reglas_subclases) for (const pj of Object.values(partida.personajes)) pj.reglas_subclases ??= partida.reglas_subclases; // igual
  if (partida.reglas_segador) for (const pj of Object.values(partida.personajes)) pj.reglas_segador ??= partida.reglas_segador; // igual
  for (const pj of Object.values(partida.personajes)) if (ligaEstado(pj)) { // Fuerza mermada v2: sin su estado no queda merma (correcciones e importaciones)
    purgarMerma(pj);
    if (!mermaFue(pj) && !pj.robado.fue) pj.condiciones = pj.condiciones.filter((c) => c !== SIN_FUERZAS);
  }
  return partida;
}

/** La CA que usa el ataque (`caEfectiva`: escudo, Defensa, Tiburón…); con «corroído» (el ácido come el equipo), la efectiva y por qué: «CA 11 (12, −1 corroído)». */
const caTexto = (p: Personaje): string => { const ca = caEfectiva(p), m = efectos(p.condiciones).caMenos; return m > 0 ? `${Math.max(0, ca - m)} (${ca}, −${m} corroído)` : String(ca); };

/** Ficha abreviada: lo que el DM necesita de un jugador que no actúa en este turno (la completa, con consultar_reglas ficha). */
export function fichaCorta(p: Personaje): string {
  const heridas = p.heridas.map((h) => `${h.id} ${h.texto}`).join("; ");
  return (
    `${p.nombre}${p.jugador ? ` (${p.jugador})` : ""} — ${p.raza} ${p.clase} nv. ${p.nivel} · PV ${p.pv}/${p.pv_max} · CA ${caTexto(p)}` +
    (nombresQueNoCuentan(p).length ? ` · 🚫 no cuenta: ${nombresQueNoCuentan(p).join(", ")}` : "") +
    (marcaVotos(p) ? ` · ${marcaVotos(p)}` : "") +
    (mermaFue(p) ? ` · ${rotuloFuerza(p, valor(p, "fue"))}` : "") +
    (p.condiciones.length ? ` · ${p.condiciones.join(", ")}` : "") +
    (heridas ? ` · Heridas: ${heridas}` : "") +
    (p.curadas?.length ? ` · ${textoCuradas(p)}` : "") +
    (p.secuelas.length ? ` · ${p.secuelas.length} secuela(s)` : "")
  );
}

export function fichaTexto(p: Personaje): string {
  const mod = (v: number) => {
    const m = Math.floor((v - 10) / 2);
    return m >= 0 ? `+${m}` : `${m}`;
  };
  return [
    `${p.nombre}${p.jugador ? ` (${p.jugador})` : ""}${p.genero ? ` [${p.genero}]` : " [género sin definir]"} — ${razaConSubespecie(p)} ${p.clase} nv. ${p.nivel}, ${veteraniaDe(p)}${p.veterania ? "" : " (por nivel)"}${p.personalidad?.length ? `, ${p.personalidad.join(" y ")}` : ""}`,
    `  PV ${p.pv}/${p.pv_max} · CA ${caTexto(p)} · Oro ${p.oro}`,
    p.enfermedades?.some((e) => e.etapa !== "incubando") ? `  Enfermo: ${p.enfermedades.filter((e) => e.etapa !== "incubando").map((e) => `${e.id.replace(/_/g, " ")} (${e.etapa})`).join(", ")}` : "",
    lineaFicha(p),
    p.idiomas?.length ? `  Idiomas: ${p.idiomas.map((i) => IDIOMAS_NOMBRES[i] ?? i).join(", ")}` : "",
    p.dotes?.length ? `  Dotes: ${p.dotes.map(rotuloDote).join(", ")}` : "",
    p.don === "fisico" ? "  Don arcano FÍSICO: competencia +1 y FUE, DES y CON hasta 28" : p.don === "magico" ? "  Don arcano MÁGICO" : "",
    "  " +
      (["fue", "des", "con", "int", "sab", "car"] as const)
        .map((k) => {
          const v = valor(p, k);
          if (k === "fue" && mermaFue(p)) return `${rotuloFuerza(p, v)} [${mod(v)}]`;
          const marcas = [p.robado[k] ? `robado −${p.robado[k]}` : "", k === "des" && bonoDesTiburon(p) ? `Tiburón +${bonoDesTiburon(p)}` : "", penalizacionVoto(p, k) ? `maldición del voto −${penalizacionVoto(p, k)}` : ""].filter(Boolean);
          return `${k.toUpperCase()} ${v}(${mod(v)})${marcas.length ? ` [${marcas.join(", ")}]` : ""}`;
        })
        .join(" "),
    `  Inventario: ${p.inventario.join(", ") || "—"}`,
    textoResistenciasEquipo(inventarioQueCuenta(p)) ? `  Resiste por equipo: ${textoResistenciasEquipo(inventarioQueCuenta(p))}` : "",
    (() => {
      const a = armaduraPuesta(p);
      return `  Armadura: ${a.piezas.length ? textoArmadura(a.piezas) : "ninguna"}${a.deducida && a.piezas.length ? " (deducida del inventario)" : ""}`;
    })(),
    textoMuerte(p) ? `  ${textoMuerte(p)}` : "",
    textoProgresion(p),
    textoRecursos(p),
    textoDadosGolpe(p),
    textoRunasForja(p), textoHuesos(p),
    textoLeyenda(p),
    textoManos(p),
    textoJuramento(p),
    textoVotos(p),
    textoCazador(p),
    textoMarca(p),
    textoDegollador(p), textoUntadas(p),
    textoFlagelante(p),
    textoRunasHaema(p),
    textoCestos(p),
    textoArtes(p),
    textoCompetencia(p),
    textoSegador(p),
    textoBarbero(p),
    textoCantor(p),
    textoArtificiero(p),
    textoDruida(p),
    textoForma(p),
    p.forma_demoniaca ? "  🩸 FORMA DEMONÍACA (la aplica el programa): +2d8 a cada golpe cuerpo a cuerpo, recupera 10 PV por asalto, inmune al miedo y al veneno" : "",
    p.sin_furia ? "  🔥 Fuerza de Æsir (devolvió el fuego: sin furia): +2 al daño cuerpo a cuerpo y resistencia al daño contundente, cortante y perforante" : "",
    p.furia?.activa ? `  🔥 EN FURIA (pelo cenizo, ${p.furia.asaltos} asalto(s)) · INT y CAR a la mitad, +2 al modificador de FUE${p.nivel < nvl(3) ? " · EN TRANCE: no distingue aliados de enemigos" : ""}${p.nivel >= nvl(5) ? "" : ""}` : "",
    (() => { const a = avisoArmaduraNoCuenta(p, p.ca, caEfectiva(p)); return a ? `  ${a}` : ""; })(),
    (() => { const b = armaduraBloqueaFuria(p); return b ? `  ${avisoFichaFuria(b)}` : ""; })(),
    (() => { const b = armaduraBloqueaFurtivo(p); return b ? `  ${avisoFichaFurtivo(b)}` : ""; })(),
    p.condiciones.length ? `  Condiciones: ${p.condiciones.join(", ")}${textoEfectos(p.condiciones) ? ` → ${textoEfectos(p.condiciones)}` : ""}` : "",
    p.heridas.length ? `  Heridas (solo lectura):\n${p.heridas.map((h) => `    ${resumenHerida(h)}`).join("\n")}` : "",
    p.curadas?.length ? `  ${textoCuradas(p)}` : "",
    p.secuelas.length ? `  Secuelas: ${p.secuelas.join("; ")}` : "",
    p.ceniza ? `  Ceniza: ${p.ceniza}` : "",
    textoMagia(p.magia, p),
    p.notas ? `  Notas: ${p.notas}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}
