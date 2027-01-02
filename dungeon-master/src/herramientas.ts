// Herramientas que el Dungeon Master (Claude) puede usar. Los dados los tira
// este programa, no el modelo, para que los resultados sean realmente aleatorios.
import { HIEL, puestoDelVial, untar } from "./veneno.js";
import { revisarAura } from "./aura.js";
import { bonoCobertura, coberturaFrente } from "./cobertura.js";
import { exigirSinNegar, SIN_CLASE, sinPoderes } from "./negador_base.js";
import { arteDelNegador, esLavar, lavarSangre, revisarNegados, tomarSangre } from "./negador.js";
import { accionDemonios, esAccionDeDemonios, esFormaDemoniaca, formaDemoniaca, regenerarApostoles, revisarDemonios, type ExtraDemonio } from "./demonios.js";
import { almaDevorada, reglasDemonios } from "./demonios_base.js";
import { accionArena, avisoDePelea, buscarRumbo, esTormentaDeArena, pasarAsaltoArena, revisarArena } from "./arena.js";
import { bajoLaArena, fueraDeVista, reglasArena } from "./arena_base.js";
import { accionMano, consumirJefa, esAccionDeMano, type ExtraMano } from "./mano.js";
import { reglasCinco, reglasMano } from "./mano_base.js";
import { reglasManoMundo } from "./mano_mundo_base.js";
import { alEntregar, avanzarMundo, descansoInseguro, publicarSiFalta } from "./mano_mundo.js";
import { accionHuesos, anotarTirada, bestiaSuelta, esAccionDeHuesos, type ExtraHueso } from "./huesos.js";
import { reglasHuesos } from "./huesos_base.js";
import { costumbreDelLugar } from "./dioses_base.js";
import { armarPnj, lineaEnemigo, pnjConFicha, presentacion, retirarPuestas, usarHabilidadPnj } from "./enemigos.js";
import { RANGOS, matonBase, pesoRango, reglasEnemigos } from "./enemigos_base.js";
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { describir, dadosFijados, liberarDados, tirar } from "./dados.js";
import { aplicarPresa, dardos, estudiarPresa, forzarAcceso, NOMBRES_OBSTACULOS, prepararSoplo, resolverSoplo, resolverUntada } from "./degollador.js";
import { ALCANCE_CERBATANA } from "./degollador_base.js";
import { golpeNervio, gastarKit, gastarManoFirme, kitSanador, rasgoConObjetivoBarbero, usosKit } from "./barbero.js";
import { esBarberoC } from "./barbero_base.js";
import { anotarHerida, cosechar, deudaPorHechizo, entregarAlmas, guadana, hablarConMuertos, invocacion, liberarAlma, liberarSiMuere, pasarAsaltoSegador, prepararDescarga, rasgoConObjetivoSegador, resolverSegador, segundoDeLaSiega, sellarAlma } from "./segador.js";
import { absorberTemporales, esSegador, exigirLibre } from "./segador_base.js";
import { cosechaTotal, elegirSubSegador, golpeDeFilo, raicesDeNeter, rasgoConObjetivoSubSegador, resolverSubSegador } from "./segador_subclases.js";
import { bonoDeudaAfilada, esSub } from "./segador_subclases_base.js";
import { motivoNoActua } from "./condiciones.js";
import { arteMarcial, haemajitsu } from "./estilos.js";
import { limitarMovimiento } from "./velocidad.js";
import { mordiscoSangrante } from "./varg.js";
import { elegirSubclase, golpePiadoso, rasgoConObjetivoSubclase } from "./subclases_flagelante.js";
import { aplicarDolor, cadenas, curacionPasiva, devolverDolor, golpeDeCestos, pasarAsaltoHaema, pasoElusivo, sangreAjena } from "./flagelante.js";
import {
  aparecer,
  buscarCriatura,
  estadoTexto,
  danarConTipo,
  lineaResistencias,
  presagio,
  usarHabilidad,
  type Criatura,
  type EstadoJefe,
} from "./bestiario.js";
import { aceptar, CIRCUNSTANCIAS, crearCarmesi, despertar, RAZONES, rechazar, type Circunstancia } from "./behelit.js";
import { CALIDADES_OBJETO, conSuEtiqueta, crearObjeto, etiquetarLlevado, ORIGENES } from "./equipo.js";
import { CATEGORIAS_BOTIN, generarBotinDe } from "./botin.js";
import { cofreFalso } from "./mimico.js";
import { ACCIONES_BUSCADOS, buscados, cartelPorId } from "./buscados.js";
import { fichaTexto, normalizar, type Partida, type Personaje } from "./estado.js";
import { anotarLibre, caducarLibres, cerrarLoPasado } from "./pasado.js";
import { revisarPlazos } from "./plazos.js";
import { anotarNota, CALIDADES, cortarHemorragia, detenerHemorragia, ENTORNOS, pasarTiempo, quitarNota, sangra, sangrar } from "./heridas.js";
import { UBICACIONES } from "./armadura.js";
import { estudiarPergamino } from "./pergaminos.js";
import { rasgoDeCazador, revisarMarcas } from "./marca_caza.js";
import { PAQUETE_ARTIFICIERO, reglasClasesNuevas } from "./reglas_clases_base.js";
import { aprenderTipo, avisoLicencia, comprenderMagia, HORAS_ESTUDIO, inventarHechizo } from "./hechicero.js";
import { ajustarMaestriaHechicero, consumirTirada, historialDones, registrarDonForzado, sincronizarGrimorio, tiradaPendiente, tirarDonJugador, buscarHechizoDe, TIPOS_IDS, descansar, despertarMagia, enfriar, ESCUELAS, lanzar, MAESTRIAS, magiaInicial, TRIBUTOS } from "./magia.js";
import { DIRECCIONES, DISTANCIAS, moverGrupo, NOMBRE_DIRECCION as NOMBRES_DIR, NOMBRES_REGIONES, TIPOS_LUGAR } from "./mapa.js";
import { actualizarPlano, actualizarReloj, adelantoDeFijar, avanzarSiHay, distanciaPlano, textoReloj } from "./espacio.js";
import { furiaPorArmadura, pasarAsaltoFuria, redirigirTrance, terminarFuria, terminarTodas } from "./furia.js";
import { ajustarAtaque, empunar, ESTILOS, estiloCombate } from "./manos.js";
import { curarConRunas, esMagiaNegra, mascota, mitigacion, papeles, rastroMagico, registrarMagia } from "./cazador.js";
import { imponerManos, juramento, romperJuramento } from "./juramento.js";
import { accionVoto } from "./votos.js";
import { ecoVoto } from "./votos_base.js";
import { concurso } from "./compania.js";
import { coronarLeyenda, registrarHazana } from "./leyenda.js";
import { descanso, esDivino, usarRecurso } from "./recursos.js";
import { USO_BRASA_CORTA } from "./razas_buffs.js";
import { IDS_SUBESPECIE, RAZA_CON_SUBESPECIE, USO_DESTELLO, USO_PULSO } from "./subespecies.js";
import { grabarRuna } from "./runas_forja.js";
import { ajustarPvRuna } from "./runas_haema_base.js";
import { USO_ALIENTO, esDraconiano, SIN_CANTOR_DRACONIANO, SIN_DON_DRACONIANO } from "./draconiano.js";
import { ajustarMagiaCantor, CLASE_CANTOR, errorPericias, errorSecretos, fijarPartidaActiva, PERICIAS_POSIBLES, secretoDe } from "./bardo_base.js";
import { rasgoConObjetivoCantor } from "./bardo.js";
import { accionArtificiero, pasarAsaltoTorreta, rasgoConObjetivoArtificiero } from "./artificiero.js";
import { rasgoConObjetivoDruida } from "./druida.js";
import { revisarFormas } from "./forma.js";
import { reglasForma } from "./forma_base.js";
import { prepararHechizo, revisarConjuros, soltar } from "./hechizos.js";
import { hechizoNuevo, reglasHechizos, silenciado } from "./hechizos_base.js";
import { ajustarMagiaDruida, errorHechizosDru, esDruida, hechizoDru } from "./druida_base.js";
import { absorberFusion, ajustarMagiaArtificiero, armaDeCeniza, errorHechizosArt, esArtificiero, hechizoArt } from "./artificiero_base.js";
import { caida, maniobra } from "./maniobras.js";
import { trampa } from "./trampas.js";
import { dote, tomarDote } from "./dotes.js";
import { sal } from "./sal.js";
import { anotarSuceso, sucesoDeHerramienta } from "./repaso.js";
import { avisoGuaridas, guarida } from "./guarida.js";
import { idioma, idiomasIniciales } from "./idiomas.js";
import { enfermedad, procesarEnfermedades } from "./enfermedades.js";
import { agua, entrarEnAgua, estaEnAgua, estaSumergido, pasarAsaltoAgua } from "./agua.js";
import { montura, revisarMonturas } from "./montura.js";
import { marcarTiempo, nave, pasarAsaltoNave, procesarTiempo } from "./naves.js";
import { comerCadaDia, gastarEn, LLENA_ODRES, revisarSustento, sustento, viajar } from "./sustento.js";
import { revisarFuerza } from "./fuerza.js";
import { mermaFue } from "./fuerza_base.js";
import { avisosDeCalendario, clima as ejecutarClima } from "./clima.js";
import { darExperiencia, eleccionNivel, PX_PNJ, repartirBajas, subirAutomatico, subirNivel } from "./progresion.js";
import { estabilizar, revisarCaidas, salvacionMuerte } from "./muerte.js";
import { accionCombate, ACCIONES, alcanceCuerpo, instantanea, provocados, reaccion } from "./acciones.js";
import { agregarCondicion, mismaCondicion, reconocer } from "./condiciones.js";
import { registrarEstado } from "./estados_base.js";
import { actualizarRegentes, TIPOS_JUGADA } from "./regentes.js";
import { registrarFases } from "./fases.js";
import { regenerarCriaturas } from "./regeneracion.js";
import { accionTarasca, activa as activaTarasca, avisoDeFase, corazonDe, despertar as despertarTarasca, esNombreTarasca, esProyectil, exigirAlCorazon, procesarTarasca, rebotado, rebote, reglasTarasca, regenerar, type DatosTarasca } from "./tarasca.js";
import { enMar, registrarEnemigo, repetida, sortearEncuentro } from "./encuentros.js";
import { avisoAlzadoEnZhal, enZhal, esAlzado } from "./zonas.js";
import { dichoPor, loPuesto, vestir } from "./vestir.js";
import { fotoDe } from "./reponer.js";
import { esExplosivo, explosivoDe, lanzaExplosivo, lanzarExplosivo, sinQuitarExplosivos } from "./explosivos.js";
import { danoDeTragados, presionDeDano, tragarA, validarTragar } from "./tragado.js";
import { cortarCabeza } from "./cabezas.js";
import { avisarFases } from "./trato.js";
import { alFallarElCanto, devorar, esDelCanto, filtrarObjetivos, silencio } from "./canto.js";
import { tragadoPor } from "./condiciones.js";
import { clave, NOMBRES_HABILIDADES, pareceUnaPrueba, resolverPrueba } from "./pruebas.js";
import { NOMBRES_CLASES, NOMBRES_RAZAS } from "./mundo.js";
import { NOMBRES_PIEZAS } from "./armadura.js";
import { juicioDeArmadura } from "./armadura_clase_base.js";
import { tolerar } from "./tolerar.js";
import { actualizarTrama, anotarCaidos, caeSiMurio, dejarAtras, registrarPnj } from "./narrativa.js";
import { TIPOS_ATADURA, TIPOS_SECUELA, alCobrar } from "./ataduras.js";
import { TIPOS_GANCHO, anadirGanchos, guardarTrasfondo, reglasTrasfondo } from "./trasfondo.js";
import { estaPresente, cdSubespecie, localizar as localizarCombatiente, limpiarTrasCombate, agregarAlCombate, meterEnLaPelea, noqueado, sacarDeLaPelea, aplicarCondicion, retirarCaido, type DatosAtaque, type ResultadoAtaque, ALERTAS, atacar, NOMBRES_PERSONALIDADES, NOMBRES_TEMPLES, PLANES, siguienteAsalto, tirarIniciativa, VETERANIAS, exigirHabilidadDisponible, gastarHabilidad, criaturaEnEscena, NombreAmbiguo } from "./combate.js";
import { ATRIBUTOS, competencia, mod, signo, valor } from "./reglas.js";
import { NOMBRES_VIALES, usarVial } from "./viales.js";

import { avisoLegible } from "./legible.js";
import { tiempoConPeleaAbierta } from "./turnos.js";
import { aplicarDanoAPersonaje } from "./rasgos.js";
import { alientoDeAcido, caducarEstadosFuera, destello, estadoPorDano, pulso, ganchoEstados, pasarAsaltoEstados, purgarEstadosHeredados } from "./estados.js";
import { notaDano, tipoDanoSchema } from "./danos.js";
import { accionSaber } from "./saber.js";
import { actualizarCodice, criaturasEnEscena, descubrirCodice } from "./codice.js";
const habilidad = z.object({
  nombre: z.string(),
  descripcion: z.string(),
  salvacion: z.enum(ATRIBUTOS).optional().describe("Salvación de los objetivos; omítela si el efecto no admite salvación"),
  cd: z.number().int().optional(),
  dano: z.string().optional().describe('Dados de daño, p. ej. "8d10"'),
  tipo_dano: tipoDanoSchema.optional(),
  mitad_si_exito: z.boolean().optional(),
  muerte_si_falla_por: z
    .number()
    .int()
    .min(0)
    .optional()
    .describe("Muerte instantánea si falla la salvación por este margen o más (0 = cualquier fallo). Úsalo con cuidado"),
  condicion: z.string().optional().describe("Condición que sufre quien falla"),
  sangrante: z.boolean().optional().describe("true: quien falla la salvación sangra (hemorragia: 1 PV por asalto hasta detenerla)"),
  ceniza: z.number().int().min(1).optional(),
  recarga: z.number().int().min(2).max(6).optional().describe("Recarga X-6 en 1d6"),
  robo: z
    .string()
    .optional()
    .describe('Robo de esencia: dados que roba del mejor atributo de quien falla, p. ej. "1d4"; la criatura gana sus rasgos de raza y clase'),
});

const criatura = z.object({
  nombre: z.string(),
  categoria: z.enum(["bestia", "monstruo", "jefe"]),
  peligro: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  region: z.string(),
  descripcion: z.string(),
  ca: z.number().int(),
  pv: z.string().describe('Número fijo ("180") o dados ("8d10+40")'),
  velocidad: z.string(),
  atributos: z.string(),
  ataques: z.array(z.string()),
  rasgos: z.array(z.string()),
  habilidades: z.array(habilidad),
  botin: z.string().optional(),
  presagios: z.number().int().min(1).max(5).optional().describe("Si ve el futuro: d20 que tira por adelantado"),
  temple: z.enum(NOMBRES_TEMPLES).optional().describe("Carácter en combate: no-muerto torpe (zombis, esqueletos), no-muerto, vampiro, espectro, bestia…"),
  personalidad: z.array(z.enum(NOMBRES_PERSONALIDADES)).max(2).optional(),
  blindaje: z.array(z.enum(NOMBRES_PIEZAS)).optional().describe("Su armadura o piel: escamas_naturales, pellejo, hueso, placas_completas…"),
});

const atributo = z.number().int().min(1).max(30);

const secuelaEsquema = z.union([z.string(), z.object({ texto: z.string(), tipo: z.enum(TIPOS_SECUELA).optional(), pj: z.string().optional() })]);

const esquemas = {
  tirar_dados: z.object({
    expresion: z.string().describe('Notación de dados, p. ej. "1d20+5", "2d6+3", "4d6kh3", "1d100"'),
    motivo: z.string().describe('Para qué es la tirada, p. ej. "Ataque con espada larga de Thorin contra el goblin"'),
    modo: z.enum(["normal", "ventaja", "desventaja"]).optional().describe("Ventaja o desventaja (solo aplica a 1d20)"),
    oculta: z.boolean().optional().describe("true si es una tirada secreta del DM que los jugadores no deben ver"),
  }),
  guardar_personaje: z.object({
    nombre: z.string(),
    jugador: z.string().optional().describe("Nombre de la persona que lo juega"),
    genero: z.string().max(30).optional().describe("Género del personaje tal y como lo eligió el jugador (Masculino, Femenino, No binario u otro texto): úsalo para pronombres y artículos"),
    raza: z.enum(NOMBRES_RAZAS),
    clase: z.enum(NOMBRES_CLASES),
    nivel: z.number().int().min(1).max(20),
    veterania: z.enum(VETERANIAS).optional().describe("Años de oficio según el trasfondo: recluta (pocas peleas), curtido, veterano (muchos años), leyenda. Un mercenario con años de servicio es veterano aunque sea nivel 1. Si se omite, sale del nivel"),
    personalidad: z.array(z.enum(NOMBRES_PERSONALIDADES)).max(2).optional().describe("1 o 2 rasgos de carácter según cómo lo describe el jugador: pesan en emboscadas, planes y nervios"),
    armadura: z.array(z.enum(NOMBRES_PIEZAS)).optional().describe("Piezas que lleva puestas; la malla, siempre con gambeson debajo"),
    pv_max: z.number().int().min(1),
    pv: z.number().int().optional().describe("PV actuales; por defecto, igual a pv_max"),
    ca: z.number().int().min(1),
    atributos: z
      .object({ fue: atributo, des: atributo, con: atributo, int: atributo, sab: atributo, car: atributo })
      .describe("Valores finales, con el bonificador racial ya sumado"),
    inventario: z.array(z.string()).optional(),
    oro: z.number().int().min(0).optional(),
    notas: z.string().optional().describe("Trasfondo, rasgos, conjuros, competencias…"),
    trasfondo: z.string().max(900).optional().describe("Solo partidas con trasfondo y ganchos: el trasfondo que escribió el jugador, tal cual (interno del DM, no sale en la ficha)"),
    ganchos: z.array(z.union([z.string(), z.object({ tipo: z.enum(TIPOS_GANCHO).optional(), texto: z.string() })])).max(6).optional().describe("Solo partidas con trasfondo y ganchos: 2-3 puntos concretos de su historia que las tramas pueden tocar (persona, deuda, enemigo, secreto, meta, lugar)"),
    escuelas_magia: z.array(z.enum(ESCUELAS)).max(2).optional().describe("Obsoleto (partidas antiguas): usa tipos_magia"),
    tipos_magia: z.array(z.enum(TIPOS_IDS)).max(1).optional().describe("Solo Hechicero: el tipo de magia con que empieza (el que enseña su escuela): fuego, rayo, hielo, viento, agua, tierra, oscuridad, luz, curacion, proteccion, mente, adivinacion; sombra y necromancia son magia negra, sin licencia"),
    linaje: z.enum(["noble", "rico", "humilde"]).optional().describe("Solo Hechicero: solo los nobles o los ricos entran en las escuelas de hechicería, salvo quien nace con el don arcano (se incluye por fuerza mayor)"),
    hechizos: z.array(z.string()).max(2).optional().describe("Druida: sus 2 hechizos del formulario"),
    idiomas: z.array(z.string()).optional().describe("Idiomas extra (hasta el modificador de INT, uno más el Humano del Faro): comun, karak, marchito, hollin, varg, palido, ceniza, solar, cuervo o bajos"),
    dote: z.string().optional().describe("Solo Humano del Faro: su dote gratis (dote {accion: lista})"),
    opcion_dote: z.string().optional().describe("Opción de esa dote (Lengua de plata: persuasion o intimidacion)"),
    subespecie: z.enum(IDS_SUBESPECIE).optional().describe("Solo Tritón de las Mareas: la subespecie que eligió en el formulario (tiburon, raya, pez_espada, anguila, orca o pez_linterna); no cambia los atributos. Los Tritones sin ella siguen valiendo"),
    habilidad_extra: z.string().optional().describe("Solo Humano del Faro: la habilidad en la que tiene competencia adicional (p. ej. percepcion, sigilo, persuasion)"),
    pericias: z.array(z.enum(PERICIAS_POSIBLES)).max(4).optional().describe("Solo Cantor de Pira: sus habilidades con Pericia (competencia doble): 2 al crear (por defecto persuasion y engano) y 4 desde el nivel 7 (percepcion y sigilo por defecto). Solo persuasion, engano, interpretacion, percepcion, sigilo, perspicacia o historia"),
    don_arcano: z.union([z.boolean(), z.enum(["fisico", "magico"])]).optional().describe("Solo si la historia lo exige (trasfondo pactado): fuerza el don (true = mágico). Si se omite, vale el que tiró el DM con tirar_don_arcano antes de crear al personaje"),
  }),
  modificar_personaje: z.object({
    nombre: z.string(),
    pv_cambio: z.number().int().optional().describe("Negativo para daño, positivo para curación"),
    tipo_dano: tipoDanoSchema.optional().describe("Con pv_cambio negativo: el tipo del daño (fuego, veneno…). Enano/veneno, Cenizo/fuego, Tritón/frío, Draconiano/ácido y Furia/físico: el programa aplica la mitad"),
    sin_estado: z.boolean().optional().describe("Con tipo_dano: true = el daño NO deja estado (fuego → quemado…; consultar_reglas estados)"),
    cd_estado: z.number().int().min(5).max(30).optional().describe("CD de la salvación del estado (por defecto 13)"),
    atributo: z.enum(["int", "sab", "car", "fue", "des"]).optional().describe("Atributo de lanzamiento de quien lo causa (para la CD del estado)"),
    oro_cambio: z.number().int().optional(),
    agregar_objetos: z.array(z.string()).optional(),
    quitar_objetos: z.array(z.string()).optional(),
    agregar_condiciones: z.array(z.string()).optional().describe('p. ej. "envenenado", "derribado"'),
    quitar_condiciones: z.array(z.string()).optional(),
    nivel: z.number().int().min(1).max(20).optional(),
    veterania: z.enum(VETERANIAS).optional().describe("Sube cuando el personaje ha sobrevivido a muchas batallas"),
    personalidad: z.array(z.enum(NOMBRES_PERSONALIDADES)).max(2).optional().describe("Reemplaza sus rasgos de carácter si la historia lo ha cambiado"),
    armadura: z.array(z.enum(NOMBRES_PIEZAS)).optional().describe("Reemplaza las piezas de armadura que lleva puestas ([] si se la quita)"),
    pv_max: z.number().int().min(1).optional(),
    agregar_secuelas: z.array(z.string()).optional().describe("Secuelas narrativas permanentes"),
    quitar_secuelas: z.array(z.string()).optional().describe("Solo con magia o ritos extraordinarios"),
    ceniza_cambio: z.number().int().optional().describe("Ceniza ganada o purgada por medios narrativos"),
    maestria: z.enum(MAESTRIAS).optional().describe("Nueva maestría mágica (tras entrenar con un maestro, un grimorio o un pacto)"),
    agregar_escuelas: z.array(z.enum(ESCUELAS)).optional(),
    agregar_hechizos: z.array(z.string()).optional(),
    pericias: z.array(z.enum(PERICIAS_POSIBLES)).max(4).optional().describe("Solo Cantor de Pira: reemplaza sus habilidades con Pericia (2 hasta el nivel 6, 4 desde el 7)"),
    subclase: z.string().optional().describe("Flagelante o Segador nivel 3+ de partida nueva: su subclase, una sola vez y no se cambia (Flagelante: Merced, Yo astral, Dragón ascendente o Maestro borracho; Segador: Filo de la siega, Sembrador, Pastor de sombras o Acreedor)"),
    elemento: z.string().optional().describe("Dragón ascendente: fuego (por defecto), frio, electrico, acido o veneno"),
    voto: z.object({
      accion: z.enum(["sellar", "romper", "expiar", "disolver", "ver"]),
      cual: z.string().optional().describe("Voto del catálogo (consultar_reglas votos) o «libre»"),
      medio: z.enum(["pergamino", "grimorio", "oficiante", "mision"]).optional().describe("Sellar: pergamino, grimorio u oficiante. Expiar: oficiante o mision"),
      oficiante: z.string().optional().describe("PNJ en escena o PJ que sabe de magia"),
      libre: z.object({ beneficio: z.enum(["ataque", "dano", "salvaciones", "pruebas", "hechizos"]), carga: z.string(), atributo: z.enum(["fue", "des", "con", "int", "sab", "car"]) }).optional(),
      motivo: z.string().optional().describe("Romper: qué lo vulnera. Expiar por mision: qué cumplió"),
    }).optional().describe("Voto vinculante a la magia (solo partidas nuevas; difícil de sellar y con maldición al romperlo): consultar_reglas votos"),
    notas: z.string().optional().describe("Reemplaza las notas de la ficha"),
  }),
  anotar_herida: z.object({
    nombre: z.string().describe("Personaje jugador herido"),
    texto: z.string().min(2).max(200).optional().describe('Nota de lectura, sin efecto en el juego: lugar y descripción, p. ej. "tajo de hacha oxidada en el antebrazo"'),
    fecha: z.string().max(40).optional().describe("Cuándo ocurrió (libre), p. ej. «día 4»"),
    quitar: z.string().optional().describe("Id de una nota que borrar (H2), p. ej. cuando ya ha cicatrizado en la historia"),
    cita: z.string().min(5).max(200).optional().describe("Sin combate: cita literal (de las acciones de este turno) de lo que hicieron los jugadores y provoca la herida"),
  }),
  detener_hemorragia: z.object({
    paciente: z.string(),
    sanador: z.string().describe("Quién la trata: un personaje jugador o un PNJ"),
    metodo: z.enum(["medicina", "vendaje"]).describe("medicina: tirada de Sabiduría (Medicina) · vendaje: con kit de sanador o vendas del inventario, sin tirar"),
    bono_medicina: z
      .number()
      .int()
      .optional()
      .describe("Bonificador de Medicina del sanador (obligatorio para un PNJ: +2 aficionado, +5 Hermana de la Sutura, +7 maestra cirujana)"),
    entorno: z.enum(Object.keys(ENTORNOS) as [keyof typeof ENTORNOS, ...(keyof typeof ENTORNOS)[]]).optional(),
    cd: z.number().int().min(8).max(20).optional().describe("CD de Medicina (10 por defecto; más alta si la sangre brota a chorros)"),
    usar_mano_firme: z.boolean().optional().describe("Barbero-Cirujano: repetir si falla (1 vez por descanso largo)"),
  }),
  pasar_tiempo: z.object({
    dias: z.number().int().min(1).max(90),
    calidad: z.enum(CALIDADES),
    personajes: z.array(z.string()).optional().describe("Por defecto, todos los personajes"),
    cita: z.string().min(5).max(200).optional().describe("Frase literal de la acción de un jugador de este turno que pide descansar, dormir, esperar o viajar ese tiempo (obligatoria: todo salto de 1 día o más)"),
  }),
  avanzar_asaltos: z.object({
    asaltos: z.number().int().min(1).max(600).describe("Asaltos de 6 s; 10 = 1 minuto"),
    personajes: z.array(z.string()).optional().describe("Por defecto, todos los que sangran"),
  }),
  usar_vial: z.object({
    vial: z.enum(NOMBRES_VIALES),
    supervisa: z.string().optional().describe("Barbero-Cirujano que vigila la dosis de Sangre de Santo (−10 al riesgo de coágulo)"),
    receptor: z.string().optional().describe("Personaje jugador que lo bebe o lo recibe"),
    portador: z.string().optional().describe("Personaje de cuyo inventario sale el vial (se descuenta)"),
    objetivo_pnj: z
      .object({ nombre: z.string(), bono_con: z.number().int() })
      .optional()
      .describe("Solo para envenenar a un PNJ"),
    via: z.enum(["bebido", "arma"]).optional().describe("Hiel: bebida (CD 15) o arma: portador unta un arma suya (CD 13 en sus 3 siguientes golpes que hieran; en combate, su acción adicional)"),
    arma: z.string().optional().describe("Qué arma unta (sin ella, la de la mano principal)"),
    dosis: z.number().int().min(1).max(10).optional().describe("Leche de Amapola: dosis que toma ahora"),
  }),
  generar_botin: z.object({
    origen: z.enum(ORIGENES),
    cantidad: z.number().int().min(1).max(10),
    clase: z.enum(["arma", "armadura", "accesorio"]).optional(),
    calidad: z.enum(CALIDADES_OBJETO).optional().describe("Fuerza una calidad (p. ej. el arma encantada de una misión)"),
    incluir_viales: z.boolean().optional(),
    peligro: z.number().int().min(1).max(5).optional().describe("Peligro del lugar o la criatura: reparte materiales, comida, documentos… y oro sugerido"),
    region: z.string().optional().describe("Región o lugar (Ciénagas, Karak, mar…)"),
    criatura: z.string().optional().describe("Criatura saqueada: sus trofeos y su peligro"),
    categorias: z.array(z.enum(CATEGORIAS_BOTIN as [string, ...string[]])).optional().describe("Limita el reparto a estas categorías"),
    cofre: z.boolean().optional().describe("Es un cofre: el oro sugerido se multiplica (×2). Las trampas con cofre y los tesoros de guarida ya lo son"),
  }),
  buscados: z.object({
    accion: z.enum(ACCIONES_BUSCADOS),
    id: z.string().optional().describe("Id del cartel (B01, G01, P01) o el nombre del buscado"),
    quien: z.string().optional().describe("El personaje del grupo que lleva el contrato"),
    estado: z.enum(["vivo", "muerto"]).optional().describe("entregar: cómo llega el buscado"),
    datos: z.record(z.string(), z.unknown()).optional().describe("pista: habilidad · entregar: pruebas, equivocado · ver: region, todos, renovar · cartel: nombre, delito, descripcion, viva, firma, rango_firma, peligro, plazo, solo_vivo, muerta, lugar, region, pista_rumor, pista_erudita, visible, nota (con id: solo visible) · consultar_reglas {tema: buscados}"),
  }),
  crear_objeto: z.object({
    nombre: z.string(),
    calidad: z.enum(CALIDADES_OBJETO),
    apariencia: z.string().describe("Lo que ven y saben los jugadores"),
    verdad: z.string().optional().describe("La verdad completa, con maldiciones ocultas"),
    precio: z.number().int().min(0).optional(),
  }),
  examinar_objeto: z.object({
    id: z.string().describe('Id del objeto, p. ej. "O4"'),
    revelar: z.boolean().optional().describe("true cuando los jugadores descubren su verdadera naturaleza"),
  }),
  aparecer_criatura: z.object({
    nombre: z.string().describe("Nombre de la criatura (del bestiario o nueva) o alias de esta instancia, p. ej. \"Ogro tuerto\""),
    plantilla: z.string().optional().describe("Criatura del bestiario en la que se basa (si el nombre es un alias)"),
    definicion: criatura.optional().describe("Para criaturas nuevas inventadas por ti"),
    repetir: z.boolean().optional().describe("Solo si la trama exige otra vez el mismo tipo de enemigo tras dos encuentros seguidos de su familia"),
    motivo: z.string().max(200).optional().describe("Solo para un muerto alzado (Hambriento…) en Zhal, donde los muertos no se alzan: el motivo narrativo que lo justifica"),
  }),
  regente: z.object({
    accion: z.enum(["jugada", "relacion", "estado", "caida"]).describe("jugada: un regente mueve su política; relacion: fijas cómo están dos regentes; estado: consultas; caida: un regente ha muerto (regente, motivo, quien opcional)"),
    regente: z.string().optional().describe("El Juez Sin Ojos, Ysolde o La Madre de los Hambrientos"),
    tipo: z.enum(TIPOS_JUGADA).optional(),
    region: z.string().optional().describe("Dónde incide (región del mapa)"),
    objetivo: z.string().optional().describe("Contra o con quién: otro regente, facción, PNJ o lugar"),
    detalle: z.string().optional().describe("Qué hace en concreto, con agentes y medios"),
    con: z.string().optional().describe("Para relacion: el otro regente"),
    valor: z.number().int().min(-3).max(3).optional().describe("Para relacion: -3 guerra … +3 alianza"),
    motivo: z.string().optional(),
    quien: z.string().optional().describe("Para caida: quién lo derribó"),
  }),
  accion_combate: z.object({
    quien: z.string(),
    accion: z.enum(ACCIONES),
    objetivo: z.string().optional().describe("ayudar o proteger: a quién"),
    contra: z.string().optional().describe("ayudar: contra quién (opcional)"),
    disparador: z.string().optional().describe("preparar: «cuando…»"),
    detalle: z.string().optional().describe("preparar: qué hará; cubrirse: tras qué; otras: descripción"),
    cobertura: z.enum(["media", "tres_cuartos", "total", "ninguna"]).optional().describe("cubrirse: cuánto tapa (ninguna: sale de ella)"),
  }),
  reaccion: z.object({
    quien: z.string(),
    tipo: z.enum(["ataque_oportunidad", "preparada", "centinela", "otra"]).describe("centinela: dote Centinela, contra quien ataca a un aliado cercano"),
    objetivo: z.string().optional().describe("Contra quién ataca"),
    arma: z.string().optional(),
    dano: z.string().optional().describe("Daño del ataque, p. ej. 1d8+3: si se da, el ataque se resuelve aquí mismo"),
    detalle: z.string().optional(),
  }),
  maniobra: z.object({
    atacante: z.string(),
    objetivo: z.string(),
    tipo: z.enum(["agarrar", "empujar", "escapar", "lanzar", "sucio", "palanca", "sumision"]).describe("lanzar: Presa de Hollín, sobre alguien que ya tiene agarrado (con lance); sucio: Callejón de Aldenmar (Practicante), arena y codo: salvación de CON o queda cegado"),
    lance: z.enum(["cadera", "hombro", "molino"]).optional().describe("lanzar: cadera (derriba), hombro (lo estampa, 1d6; puede ir contra otro) o molino (3 m, 2d6)"),
    contra: z.string().optional().describe("lanzar con hombro: el otro enemigo cercano (1,5 m) contra el que lo estampa"),
    efecto: z.enum(["derribar", "alejar"]).optional().describe("empujar: derribarlo o apartarlo 1,5 m"),
    bono_atacante: z.number().int().optional().describe("Atletismo total del atacante (obligatorio solo para PNJ sin datos)"),
    bono_objetivo: z.number().int().optional().describe("Atletismo/Acrobacias total del objetivo (obligatorio solo para PNJ sin datos)"),
    ventaja: z.boolean().optional(),
    desventaja: z.boolean().optional(),
    escudo: z.boolean().optional().describe("Dote Maestro del escudo: empuja con el escudo como acción adicional"),
    adicional: z.boolean().optional().describe("Dote Pendenciero: agarra como acción adicional"),
  }),
  empunar: z.object({
    quien: z.string(),
    principal: z.string().optional().describe("Arma de la mano principal (del inventario); «ninguna» la deja libre"),
    secundaria: z.string().optional().describe("Escudo o segunda arma ligera de la otra mano; «ninguna» la deja libre"),
    a_dos_manos: z.boolean().optional().describe("Empuña con las dos manos un arma versátil (más daño, sin escudo)"),
    usa_accion: z.boolean().optional().describe("En combate, confirma que gasta su acción (segundo cambio de objeto del asalto, o ponerse/quitarse el escudo)"),
  }),
  sangre_ajena: z.object({
    quien: z.string().describe("El Flagelante"),
    objetivo: z.string().describe("Enemigo vivo y herido a su alcance (2 m) cuya sangre recoge"),
  }),
  kit_sanador: z.object({
    quien: z.string().describe("El Barbero-Cirujano"),
    accion: z.enum(["ver", "reponer"]),
    usos: z.number().int().min(1).max(10).optional(),
  }),
  guadana: z.object({
    quien: z.string().describe("El Segador"),
    accion: z.enum(["invocar", "despedir"]).describe("invocar (acción adicional) o despedir la guadaña de huesos de Neter"),
  }),
  descarga: z.object({
    quien: z.string().describe("El Segador"),
    objetivo: z.string(),
    objetivo2: z.string().optional().describe("Nivel 7: el segundo rayo puede ir a otro objetivo"),
  }),
  sellar_alma: z.object({
    quien: z.string().describe("El Segador (nivel 4+)"),
    objetivo: z.string().describe("Al que acaba de herir con la guadaña"),
    habilidad: z.string().optional().describe("PJ: su habilidad firma (por defecto la principal de su clase); criatura/PNJ: el poder o rasgo que sellas"),
    con_sangre: z.boolean().optional().describe("Fuera de combate: true si acaba de herirlo con la guadaña"),
  }),
  liberar_alma: z.object({
    quien: z.string().describe("El Segador"),
    nombre: z.string().optional().describe("Alma a liberar (omítelo para todas)"),
    por: z.enum(["voluntad", "rito"]).optional().describe("voluntad suya o rito de las Hermanas"),
  }),
  entregar_almas: z.object({
    quien: z.string().describe("El Segador"),
    en_tumba: z.boolean().describe("true si está en una tumba de Neter"),
    nombre: z.string().optional(),
  }),
  hablar_con_muertos: z.object({
    quien: z.string().describe("El Segador"),
    objetivo: z.string().describe("El cadáver o espíritu con el que habla"),
    preguntas: z.number().int().min(1).max(3).optional(),
  }),
  invocacion: z.object({
    quien: z.string().describe("El Segador"),
    accion: z.enum(["ver", "elegir", "usar"]),
    nombre: z.string().optional().describe("Ojos del dios muerto, Presencia sepulcral, Voz de los muertos o Piel de hueso; partidas nuevas, además: Siega ancha, Cosecha amarga, Paso entre tumbas, Guardia de hueso"),
    objetivo: z.string().optional().describe("Siega ancha: el segundo enemigo · Paso entre tumbas: junto a quién o qué aparece"),
  }),
  paso_elusivo: z.object({
    quien: z.string().describe("El Flagelante (nivel 7+)"),
  }),
  cadenas: z.object({
    quien: z.string().describe("El Flagelante"),
    objetivo: z.string(),
    accion: z.enum(["atar", "atraer", "soltar"]).describe("atar (agarrado, velocidad 0), atraer hasta su alcance o soltar"),
  }),
  estudiar_presa: z.object({
    quien: z.string().describe("El Degollador"),
    objetivo: z.string().describe("A quién estudia (criatura, PNJ o personaje)"),
  }),
  dardos: z.object({
    quien: z.string().describe("El Degollador"),
    accion: z.enum(["ver", "impregnar", "reponer"]),
    sustancia: z.string().optional().describe("Impregnar: Hiel de Víbora Gris o Leche de Amapola Negra (gasta un vial; cubre 3 dardos)"),
    cantidad: z.number().int().min(1).max(50).optional().describe("Reponer: dardos nuevos"),
    usa_accion: z.boolean().optional().describe("En combate, confirma que impregnar gasta su acción"),
  }),
  forzar_acceso: z.object({
    quien: z.string().describe("El Degollador"),
    obstaculo: z.enum(NOMBRES_OBSTACULOS),
    cd: z.number().int().min(1).max(30).optional().describe("Sustituye la dificultad por defecto del obstáculo"),
    sellado_magico: z.boolean().optional().describe("true si lo sella magia o runas: no se abre con maña"),
  }),
  aprender_tipo: z.object({
    quien: z.string().describe("El Hechicero"),
    tipo: z.enum(TIPOS_IDS),
    cita: z.string().min(5).max(200).optional().describe("Frase literal de la acción de un jugador de este turno que pide estudiar el capítulo (obligatoria: son 8 h de reloj)"),
    maestro: z.string().optional().describe("Obsoleto: ya no hace falta maestro; se ignora"),
  }),
  inventar_hechizo: z.object({
    quien: z.string().describe("El Hechicero (rango maestro o archimago)"),
    nombre: z.string().describe("Nombre único del hechizo"),
    circulo: z.number().int().min(0).max(4).describe("Hasta el círculo de su rango (maestro 3, archimago 4)"),
    efecto: z.string().min(15).max(240).describe("Qué hace, sin dados"),
    salvacion: z.enum(["FUE", "DES", "CON", "INT", "SAB", "CAR"]).optional(),
    dano: z.string().optional().describe("Dados de daño, p. ej. 3d6 (tope por círculo: consultar_reglas magia)"),
    tipo_dano: z.string().optional().describe("Tipo de daño (obligatorio con dano)"),
    estado: z.string().optional().describe("Estado que deja a quien falle la salvación (exige salvacion)"),
    duracion: z.number().int().min(1).max(10).optional().describe("Asaltos del estado"),
    cita: z.string().min(5).max(200).describe("Frase literal de la acción de un jugador de este turno que pide inventar el hechizo (obligatoria)"),
  }),
  comprender_magia: z.object({
    quien: z.string().describe("Hechicero o Druida"),
    hechizo: z.string().optional().describe("Hechizo o tipo de magia"),
    visto: z.boolean().optional().describe("Con el don arcano: true si acaba de ver cómo se lanza; lo aprende con solo verlo"),
    pergamino: z.string().optional().describe("Pergamino o Grimorio del inventario"),
    sustituir: z.string().optional().describe("Hechizo que olvida"),
  }),
  reabrir_tiradas: z.object({
    motivo: z.string().describe("Qué dato corregido es clave para la acción que se tiró, y por qué cambia la tirada"),
  }),
  estilo_combate: z.object({
    quien: z.string(),
    estilo: z.enum(ESTILOS),
  }),
  papeles: z.object({
    quien: z.string().describe("El Cazador de Brujas"),
    accion: z.enum(["ver", "colocar", "recoger", "escribir", "clavar", "tomar_sangre", "marcar_sangre"]),
    escenario: z.enum(["cerrado", "abierto"]).optional().describe("colocar: sala cerrada (4 hojas, una por pared) o círculo al aire libre"),
    radio: z.number().min(2).max(20).optional().describe("colocar al aire libre: radio del círculo en metros"),
    cantidad: z.number().int().min(1).max(40).optional().describe("escribir: cuántas hojas"),
    objetivo: z.string().optional().describe("clavar: a quién le clava un papel con una estaca; tomar_sangre / marcar_sangre: de quién es la sangre (marcar_sangre lo marca a distancia)"),
  }),
  arte_marcial: z.object({
    accion: z.enum(["catalogo", "ver", "aprender"]),
    quien: z.string().optional().describe("ver / aprender: el personaje"),
    arte: z.string().optional().describe("aprender: Haemajitsu, Callejón de Aldenmar, Piedra de Karak, Danza marchita, Filo del Cuervo, Presa de Hollín o Contracorriente"),
    via: z.enum(["clase", "maestro", "historia"]).optional().describe("aprender: por su clase, con un maestro o porque la historia lo justifica"),
    maestro: z.string().optional().describe("aprender con maestro: quién lo enseña"),
    motivo: z.string().optional().describe("aprender con maestro o por historia: cómo y por qué (tiempo y esfuerzo, o la razón en la ficción)"),
    segundo: z.boolean().optional().describe("aprender: es un segundo estilo (segundo maestro e INT o SAB 14+)"),
  }),
  artificiero: z.object({
    quien: z.string().describe("El Artificiero"),
    accion: z.enum(["ver", "infundir", "quitar", "planos", "competencias", "automata_crear", "automata_atacar", "automata_arma", "automata_desarmar", "fusionar", "separar"]),
    plano: z.string().optional().describe("infundir / quitar: arma_ceniza, filo_brasa, escudo_pulsos, coraza_resonancia, botas_impulso o lente_vigia"),
    objeto: z.string().optional().describe("infundir / quitar: la pieza del inventario de quien la lleva; automata_arma: el arma"),
    portador: z.string().optional().describe("infundir / quitar: quién lleva el objeto (por defecto, el propio Artificiero)"),
    tipo: z.string().optional().describe("Coraza de resonancia: fuego, frío, eléctrico, ácido, veneno o necrótico"),
    planos: z.array(z.string()).optional().describe("planos: los planos que conoce (cupo + 1)"),
    competencias: z.array(z.string()).optional().describe("competencias: las 2 (3 desde el nivel 7) extra: medicina, percepcion, naturaleza, supervivencia, perspicacia o sigilo"),
    pericias: z.array(z.string()).optional().describe("competencias: su pericia (1 desde el nivel 5, 2 desde el 9) entre arcanos, historia, investigacion y juego_de_manos"),
    nombre: z.string().optional().describe("automata_crear: cómo se llama su autómata"),
    objetivo: z.string().optional().describe("automata_atacar: el enemigo al que golpea el autómata (acción adicional)"),
  }),
  mascota: z.object({
    quien: z.string(),
    accion: z.enum(["elegir", "ver"]),
    tipo: z.enum(["halcon", "raton"]).optional(),
    nombre: z.string().optional(),
  }),
  rastro_magico: z.object({
    quien: z.string().describe("El Cazador de Brujas (para registrar, cualquiera)"),
    accion: z.enum(["detectar", "registrar", "amarrar", "rastrear"]),
    lanzador: z.string().optional().describe("registrar: quién lanzó el hechizo o la maldición (secreto del DM)"),
    hechizo: z.string().optional().describe("Hechizo o maldición"),
    escuela: z.string().optional(),
    victima: z.string().optional().describe("Sobre quién recae (para amarrar o rastrear, quien está delante)"),
    objeto: z.string().optional().describe("O el objeto en que reside"),
    lugar: z.string().optional().describe("registrar: lugar del mapa donde está de verdad el casteador (secreto)"),
    negra: z.boolean().optional().describe("registrar: es magia negra (por defecto se deduce)"),
  }),
  juramento: z.object({
    quien: z.string(),
    accion: z.enum(["jurar", "añadir_voto", "ver", "expiar"]),
    votos: z.array(z.string()).optional().describe("Verdad, Amparo, Lealtad, Luz, Descanso, Merced (hasta 5 en total)"),
  }),
  romper_juramento: z.object({
    quien: z.string(),
    voto: z.string().describe("El voto que viola"),
    motivo: z.string().describe("Qué hizo, en una frase"),
  }),
  imposicion_manos: z.object({
    quien: z.string().describe("El Caballero"),
    objetivo: z.string().describe("A quién cura (puede ser él mismo)"),
    pv: z.number().int().min(1).max(500).describe("PV que gasta de su reserva y devuelve"),
  }),
  concurso_compania: z.object({
    puesto: z.enum(["Hugin", "Munin"]).describe("El puesto de mariscal que se disputa (primero Hugin, cuatro años después Munin)"),
    candidatos: z.array(z.object({
      nombre: z.string(),
      hazanas: z.number().min(0).max(10).optional().describe("0-10; en un PJ se calcula de su fama"),
      clamor: z.number().min(0).max(10).optional().describe("Votos de la tropa 0-10; en un PJ, si falta, se tira"),
      combate: z.number().min(0).max(10).describe("Resultado del combate de prueba, 0-10 (llévalo con atacar)"),
      decision: z.number().min(0).max(10).describe("Decisión de los mariscales, 0-10"),
    })).min(1),
    aplicar: z.boolean().optional().describe("true para dejar al ganador (si es PJ) como mariscal en su ficha"),
  }),
  hazana: z.object({
    quienes: z.array(z.string()).min(1).describe("Los personajes que la hicieron"),
    descripcion: z.string().describe("Qué hicieron y qué cambió (concreto)"),
    magnitud: z.number().int().min(1).max(5).describe("1 la cuenta el pueblo · 2 la región · 3 el reino · 4 ÉPICA (jefe, ejército, ciudad) · 5 cambia el reino (matar a un regente, romper una maldición del mundo). Sé muy tacaño"),
    tono: z.enum(["gloria", "infamia"]),
  }),
  coronar_leyenda: z.object({
    quien: z.string(),
    titulo: z.string().describe("El título por el que se le conocerá"),
    tono: z.enum(["gloria", "infamia", "ambigua"]),
    razon: z.string().describe("Las hazañas que lo justifican, en una frase"),
    atributo: z.enum(["fue", "des", "con", "int", "sab", "car"]).describe("Característica que sube +2 (máx. 22)"),
  }),
  usar_recurso: z.object({
    quien: z.string(),
    recurso: z.string().optional().describe("Segundo aliento, Acción súbita, Aliento de ácido, Pulso… (omítelo con accion ver para listar)"),
    accion: z.enum(["usar", "ver", "terminar"]).optional().describe("terminar: acaba la furia en curso"),
    objetivo: z.string().optional().describe("Destello (Pez linterna): el enemigo a 9 m al que deslumbra. Cantor de Pira: el aliado al que inspira (Inspiración) o el PNJ (actitud, arenga). Druida: el invocado al que cura (Tejer savia)"),
    opcion: z.string().optional().describe("Barbero-Cirujano: Cuidados de estado (el estado que limpia, si hay varios) o Ungüento (fuego, frío, eléctrico, ácido, veneno o necrótico). Cantor de Pira: el canto (himno, contracanto, disonancia, actitud, arenga). Druida: el elemento (fuego, hielo, rayo, viento, agua, tierra) o la bestia (lobo, halcon, jabali, oso) que llama"),
    objetivos: z.array(z.string()).optional().describe("Aliento de ácido (Draconiano): los de la línea de 4,5 m, salvan DES. Pulso (Orca): hasta 3 enemigos a 9 m, salvan CON"),
  }),
  grabar_runa: z.object({
    quien: z.string().describe("El Enano de Karak-Dûm o el Flagelante que graba"),
    objeto: z.string().optional().describe("Enano: el arma o la armadura de su inventario"),
    runa: z.string().optional().describe("Enano: fuego, frio, rayo (eléctrico) o piedra (contundente, solo en armas). Flagelante: mano, dolor, hierro, haema, corazon, costra, paso o cadena"),
    region: z.string().optional().describe("Flagelante: la región del cuerpo donde se tatúa (cabeza, cuello, torso, abdomen, brazo izquierdo/derecho, pierna izquierda/derecha); sin ella, la primera libre válida"),
    accion: z.enum(["grabar", "quitar", "ver"]).optional().describe("grabar (por defecto), quitar la runa (Enano: de un objeto; Flagelante: de una región o por su nombre) o ver las activas"),
  }),
  descanso: z.object({
    tipo: z.enum(["corto", "largo"]).describe("corto: 1 hora; largo: 8 horas"),
    quienes: z.array(z.string()).optional().describe("Por defecto, todo el grupo"),
    dados: z.array(z.object({ quien: z.string(), cantidad: z.number().int().min(1).max(20) })).optional().describe("Solo en el corto: dados de golpe que gasta cada jugador a petición suya (el programa tira dado de clase + CON, mín. 1 por dado, sin pasar de pv_max)"),
  }),
  caida: z.object({
    quien: z.string(),
    metros: z.number().min(1).max(500),
    blando: z.boolean().optional().describe("Cae sobre agua, paja, nieve…: un dado de daño menos"),
  }),
  experiencia: z.object({
    accion: z.enum(["dar", "por_criatura", "ver", "mision"]).describe("dar: PX sueltos · por_criatura: por peligro · mision: según importancia · ver"),
    importancia: z.enum(["menor", "normal", "mayor", "epica"]).optional().describe("mision: menor 15 %, normal 30 %, mayor 50 %, épica 80 % del tramo del nivel actual, a cada uno"),
    px: z.number().int().min(1).max(100000).optional().describe("PX totales a repartir (accion dar)"),
    peligro: z.number().int().min(1).max(5).optional().describe("por_criatura: peligro de lo derrotado"),
    cantidad: z.number().int().min(1).max(50).optional().describe("por_criatura: cuántas"),
    motivo: z.string().optional(),
    quienes: z.array(z.string()).optional().describe("Por defecto, todo el grupo"),
    secuela: secuelaEsquema.optional().describe("mision (encargo pagado): qué le deja a un personaje"),
  }),
  eleccion_nivel: z.object({
    quien: z.string(),
    aumento: z.record(z.string(), z.number().int()).optional().describe("{fue: 2} o {des: 1, con: 1}"),
    dote: z.string().optional().describe("En lugar del aumento: una dote (dote {accion: lista})"),
    opcion: z.string().optional().describe("Opción de la dote (Lengua de plata: persuasion o intimidacion)"),
  }),
  subir_nivel: z.object({
    quien: z.string(),
    pv: z.enum(["promedio", "tirar"]).describe("Cómo se calculan los PV ganados"),
    aumento: z.record(z.string(), z.number().int()).optional().describe("Solo en los niveles 4, 8, 12, 16 y 19: {fue: 2} o {des: 1, con: 1}"),
    por_hito: z.boolean().optional().describe("Sube sin los PX, por un hito de la historia"),
    dote: z.string().optional().describe("Niveles 4, 8, 12, 16 y 19: una dote en lugar del aumento de característica (dote {accion: lista})"),
    opcion: z.string().optional().describe("Opción de la dote (Lengua de plata: persuasion o intimidacion)"),
  }),
  salvacion_muerte: z.object({ quien: z.string().describe("Personaje a 0 PV que tira la salvación") }),
  estabilizar: z.object({
    objetivo: z.string().describe("Personaje a 0 PV"),
    quien: z.string().describe("Personaje que intenta estabilizarlo"),
    automatico: z.boolean().optional().describe("true si un objeto o un hechizo lo estabiliza sin tirada"),
  }),
  condicion: z.object({
    objetivo: z.string().describe("Personaje, criatura en escena o PNJ del combate"),
    accion: z.enum(["aplicar", "quitar", "ver"]),
    condicion: z.string().optional().describe("cegado, hechizado, ensordecido, asustado, agarrado, incapacitado, invisible, paralizado, petrificado, envenenado, derribado, retenido, aturdido, inconsciente o agotamiento"),
    nota: z.string().optional().describe("Duración o causa, p. ej. «1 minuto»"),
    nivel: z.number().int().min(1).max(6).optional().describe("Solo para agotamiento: el nivel (por defecto, +1)"),
  }),
  encuentro: z.object({
    jefe: z.string().optional().describe('"azar" o el nombre de un jefe (Kuru, Vaerth, Ilvara, Vaskar, El Juez, Ysolde, La Madre de los Hambrientos): fuerza que la causa sea un jefe fuera de su zona; sirve para que una misión sea consecuencia de su plan'),
    sin_jefe: z.boolean().optional().describe("Impide que salga un jefe"),
    mision: z.string().optional().describe("La misión en curso: si sale un jefe, se explica cómo su plan la provocó"),
    tipo: z.enum(["combate", "peligro", "social", "hallazgo"]).optional().describe("Restringe el tipo; por defecto, cualquiera"),
    dificultad: z.enum(["facil", "media", "dificil", "mortal"]).optional().describe("Cuántos y cuán fuertes (por defecto media)"),
    region: z.string().optional().describe("Por defecto, la región donde está el grupo"),
    excluir: z.array(z.string()).optional().describe("Familias que no pueden salir: no-muertos, fauna, monstruos, humanos, inquisicion, culto, corte_palida, entorno, social, hallazgo"),
  }),
  danar_criatura: z.object({
    nombre: z.string(),
    cantidad: z.number().int().describe("Sin tipo_dano: daño FINAL ya con resistencias; negativo para curarla. Con tipo_dano: daño bruto y el programa aplica las resistencias, inmunidades y vulnerabilidades de su ficha (no las apliques tú)"),
    tipo_dano: tipoDanoSchema.optional().describe("Tipo del daño (conjuro, trampa…): activa las resistencias de la ficha"),
    magico: z.boolean().optional().describe("true si el daño es mágico (conjuro, arma encantada)"),
    material: z.string().optional().describe("plata, llama gris… (para «salvo plata» y vulnerabilidades a un material)"),
    por: z.string().optional().describe("Quién le causa el daño (un conjuro de un tragado cuenta como daño desde dentro; su CD da la del estado)"),
    sin_estado: z.boolean().optional().describe("true: no deja estado (fuego → quemado, frío → ralentizado…) aunque el tipo lo permita"),
    cd_estado: z.number().int().min(5).max(30).optional().describe("CD de la salvación del estado (por defecto, la de quien lo causa en «por» o 13)"),
    atributo: z.enum(["int", "sab", "car", "fue", "des"]).optional().describe("Atributo de lanzamiento de quien lo causa (para la CD del estado)"),
  }),
  habilidad_criatura: z.object({
    criatura: z.string().describe("Nombre de la criatura en escena"),
    habilidad: z.string().optional().describe("Nombre de una de sus habilidades registradas"),
    habilidad_nueva: habilidad.optional().describe("Habilidad improvisada que no está en su ficha"),
    objetivos: z.array(z.string()).min(1).describe("Personajes jugadores afectados"),
    legendaria: z.boolean().optional().describe("Acción legendaria del jefe (entre los turnos de otros; máx. las N de su ficha por asalto)"),
  }),
  presagio_criatura: z.object({
    criatura: z.string(),
    accion: z.enum(["ver", "usar", "renovar"]).describe("usar: sustituye una tirada por un presagio; renovar: al inicio de su ronda"),
    valor: z.number().int().min(1).max(20).optional().describe("Con usar: el presagio que impone"),
  }),
  behelit: z.object({
    accion: z.enum(["despertar", "aceptar", "rechazar", "crear_carmesi"]),
    portador: z.string().optional().describe("Personaje jugador que tiene el behelit"),
    portador_pnj: z
      .object({ nombre: z.string(), bono: z.number().int().optional().describe("Bonificador de SAB para rechazar") })
      .optional()
      .describe("Si el behelit lo tiene un PNJ"),
    carmesi: z.boolean().optional().describe("despertar: true si es el Behelit Carmesí"),
    razones: z.array(z.enum(RAZONES)).optional().describe("despertar: motivos de desesperación reales en la ficción"),
    ambicion: z.string().optional().describe("despertar del carmesí: la ambición del portador"),
    sacrificados: z
      .array(
        z.object({
          nombre: z.string().describe("Personaje jugador o PNJ"),
          circunstancias: z
            .array(z.enum(Object.keys(CIRCUNSTANCIAS) as [Circunstancia, ...Circunstancia[]]))
            .optional()
            .describe("Lo que hizo o tuvo a su favor durante el ritual"),
          bono_pnj: z.number().int().optional().describe("Solo PNJ: bonificador para sobrevivir"),
        }),
      )
      .optional()
      .describe("aceptar: lo que se sacrifica (para un jugador, sus compañeros)"),
    destinado: z.string().optional().describe("crear_carmesi: fija el destinado (si no, lo decide el azar en secreto)"),
  }),
  lanzar_hechizo: z.object({
    lanzador: z.string().describe("Personaje jugador que lanza"),
    hechizo: z.string().optional().describe("Hechizo de la lista de referencia que conoce"),
    hechizo_nuevo: z
      .object({
        nombre: z.string(),
        escuela: z.enum(ESCUELAS),
        circulo: z.number().int().min(0).max(5),
        tributo: z.enum(TRIBUTOS).optional(),
        efecto: z.string(),
        dados: z.string().optional(),
        salvacion: z.string().optional(),
      })
      .optional()
      .describe("Hechizo improvisado (−2 a lanzarlo si no lo conoce)"),
    circulo: z.number().int().min(0).max(5).optional().describe("Lanzarlo en un círculo más alto: más efecto, más precio"),
    catalizador: z.string().optional().describe("Catalizador del inventario que absorbe el precio"),
    forzar: z.boolean().optional().describe("Lanzar un círculo por encima de su maestría (CD +5, precio doble)"),
    objetivo: z.string().optional().describe("Personaje jugador al que cura"),
  }),
  ubicacion: z.object({
    lugar: z.string().describe("Dónde está el grupo ahora (o de dónde parte si viaja). Reutiliza el mismo nombre para el mismo sitio"),
    region: z.enum(NOMBRES_REGIONES).optional().describe("Región, si el lugar es nuevo"),
    cerca_de: z.string().optional().describe("Lugar conocido junto al que está, si es nuevo"),
    direccion: z.enum(DIRECCIONES).optional().describe("Hacia dónde queda respecto a cerca_de (o al centro de su región): N, NE, E, SE, S, SO, O, NO. El norte es ARRIBA del mapa. Si el lugar ya existe y estaba mal colocado, se recoloca"),
    distancia: z.enum(Object.keys(DISTANCIAS) as [keyof typeof DISTANCIAS, ...(keyof typeof DISTANCIAS)[]]).optional().describe("pegado, cerca, lejos o muy_lejos (por defecto cerca)"),
    tipo: z.enum(TIPOS_LUGAR).optional(),
    descripcion: z.string().optional().describe("Una línea para el mapa"),
    dentro: z.boolean().optional().describe("true si está dentro de la ciudad (barrio, casa, muelle); false si queda fuera. Si no se dice, lo deduce el programa"),
    viajando_hacia: z.string().optional().describe("Destino, si están de viaje; omítelo al llegar"),
    destino_region: z.enum(NOMBRES_REGIONES).optional(),
    destino_cerca_de: z.string().optional(),
    destino_direccion: z.enum(DIRECCIONES).optional().describe("Rumbo del destino respecto a destino_cerca_de o al lugar de partida"),
    destino_distancia: z.enum(Object.keys(DISTANCIAS) as [keyof typeof DISTANCIAS, ...(keyof typeof DISTANCIAS)[]]).optional(),
    destino_tipo: z.enum(TIPOS_LUGAR).optional(),
    progreso: z.number().min(0).max(1).optional().describe("Parte del viaje recorrida, de 0 a 1"),
  }),
  iniciativa: z.object({
    participantes: z.array(z.string()).describe("Nombres de los PJ y de las criaturas en escena que luchan"),
    pnj: z
      .array(
        z.object({
          nombre: z.string(),
          bono_ataque: z.number().int().optional().describe("Bonificador de ataque base (sin veteranía)"),
          ca: z.number().int().optional(),
          des: z.number().int().optional().describe("Destreza (10 por defecto)"),
          aliado: z.boolean().optional().describe("true si lucha del lado de los jugadores"),
          veterania: z.enum(VETERANIAS).optional().describe("Por defecto curtido"),
          temple: z.enum(NOMBRES_TEMPLES).optional().describe("Su raza o naturaleza"),
          sab: z.number().int().optional().describe("Sabiduría (10 por defecto): para notar emboscadas y leer planes"),
          ataques_por_asalto: z.number().int().min(1).max(4).optional().describe("Ataques de su acción de Atacar por asalto (1 por defecto; un capitán veterano, 2)"),
          pv: z.number().int().min(1).optional().describe("Si lo das, el programa lleva sus PV"),
          criatura: z.string().optional().describe("Ficha del bestiario de la que toma resistencias, inmunidades y vulnerabilidades por tipo de daño y a condiciones (un no-muerto, un gólem…)"),
          armadura: z.array(z.enum(NOMBRES_PIEZAS)).optional(),
          personalidad: z.array(z.enum(NOMBRES_PERSONALIDADES)).max(2).optional(),
          clase: z.string().optional().describe("Su clase (una de las 12): el motor le pone cifras, arma y habilidades"),
          raza: z.string().optional().describe("Su raza (una de las 8)"),
          rango: z.enum(RANGOS).optional().describe("tropa (raza y arma), profesional (clase y 1-2 habilidades) o rival (capitán o némesis, 3-5)"),
          nivel: z.number().int().min(1).max(20).optional(),
        }),
      )
      .optional()
      .describe("PNJ sin ficha que luchan (aliados o enemigos): un capitán, unos bandidos…"),
    sumar: z.boolean().optional().describe("true para añadir refuerzos o recién llegados a un combate EN CURSO sin reiniciarlo: solo tiran su iniciativa y entran en el orden"),
    tactica: z
      .object({
        bando: z.array(z.string()).min(1).describe("Quienes tienden la emboscada o siguen el plan (participantes); los demás son sus rivales"),
        emboscada: z.boolean().optional().describe("Atacan sin ser vistos: se tira sigilo contra la percepción de cada rival"),
        plan: z.enum(Object.keys(PLANES) as [string, ...string[]]).optional().describe("Calidad del plan según lo preparado: improvisado, bueno o brillante"),
        alerta: z.enum(Object.keys(ALERTAS) as [string, ...string[]]).optional().describe("Estado de los rivales: dormidos, distraidos, normal o en_guardia"),
      })
      .optional()
      .describe("Emboscadas y planes que dan ventaja a un bando"),
  }),
  atacar: z.object({
    atacante: z.string().describe("PJ, criatura en escena o PNJ registrado en la iniciativa"),
    objetivo: z.string(),
    arma: z.string().optional().describe("Arma o ataque usado (en criaturas, el nombre del ataque de su ficha)"),
    dano: z.string().optional().describe('Daño con el modificador ya sumado, p. ej. "1d8+3" o "2d6+4+1d6"; si lo pasas, se aplica solo'),
    a_distancia: z.boolean().optional(),
    atributo: z.enum(["fue", "des", "car", "sab", "int"]).optional().describe("Solo PJ: por defecto el mejor de FUE/DES (DES a distancia)"),
    bono_arma: z.number().int().optional().describe("Bonificador mágico o de calidad del arma"),
    magico: z.boolean().optional().describe("true si el daño es mágico (arma encantada o +N sin objeto registrado): salta las resistencias «no mágicas» de la criatura. Un objeto encantado del inventario se deduce solo"),
    material: z.string().optional().describe("Material del arma para «salvo plata» o vulnerabilidades a un material (plata, llama gris…)"),
    cobertura: z.enum(["media", "tres_cuartos", "total", "ninguna"]).optional().describe("Cobertura del objetivo: +2 CA, +5 CA o no se le puede atacar. Si se puso a cubierto (cubrirse) ya se cuenta sola a distancia; ninguna: este atacante lo ve sin nada en medio"),
    nervio: z.enum(["brazo", "pierna", "columna"]).optional().describe("Barbero-Cirujano: golpea un nervio (−2, columna −3): si hiere, CON o brazo entumecido, pierna entumecida o paralizado un asalto"),
    oscuridad: z.boolean().optional().describe("Nervios del PJ: true = pelea a oscuras (sin luz); false = hay luz (antorchas, hoguera) aunque sea de noche. Por defecto, de noche y sin visión en la oscuridad ni luz en el grupo (antorcha, linterna) cuenta como oscuridad (una presión de miedo)"),
    presion_extra: z.number().int().min(1).max(2).optional().describe("Nervios del PJ: presión de miedo que añades tú por lo que ve (1 = escena de horror, 2 = algo devastador). Solo PJ; quien no se achanta (arrogante, temerario, fanático, valiente) no la sufre"),
    dardo: z.enum(["sano", "impregnado", "hiel", "amapola"]).optional().describe("Cerbatana del Degollador: qué dardo sopla. Si el jugador nombra el veneno, el suyo: hiel (mata) o amapola (duerme)"),
    temerario: z.boolean().optional().describe("Berserker: false = NO ataca con temeridad. Por defecto el motor lo hace solo en sus ataques cuerpo a cuerpo de FUE (ventaja para él y para quien lo ataque hasta su próximo turno)"),
    yunque: z.boolean().optional().describe("Piedra de Karak (Practicante, Golpe de yunque): el golpe aplasta la armadura (como un martillo)"),
    desarmar: z.boolean().optional().describe("Filo del Cuervo (técnica Desarmar): si impacta, el rival salva (FUE o DES) o suelta el arma"),
    golpe_demoledor: z.boolean().optional().describe("Dote Golpe demoledor: con arma pesada, −5 al ataque y +10 al daño"),
    duelo: z.boolean().optional().describe("Dote Esgrimista: es un duelo uno contra uno (ventaja en el primer ataque del combate)"),
    en_cubierta: z.boolean().optional().describe("PNJ o criatura que lucha sobre la cubierta de una nave: sus armas de cubierta (sable de abordaje…) dan ventaja"),
    legendaria: z.boolean().optional().describe("Acción legendaria de un jefe (entre los turnos de otros; máx. las N de su ficha por asalto): no gasta su acción normal"),
    reaccion: z.boolean().optional().describe("Ataque de oportunidad ya anunciado con reaccion (sin dano): resuelve aquí su único ataque cuerpo a cuerpo, sin exigir que siga al alcance"),
    mano_secundaria: z.boolean().optional().describe("Pelea con dos armas: ataca con el arma ligera de la mano secundaria usando la acción adicional (tras atacar con una arma ligera en la principal). No suma su modificador al daño"),
    castigo: z.boolean().optional().describe("Castigo divino del Caballero Juramentado (nivel 4+): gasta 5 PV de su reserva y suma dados de daño radiante"),
    sin_estado: z.boolean().optional().describe("true: este golpe elemental NO deja estado (fuego → quemado, eléctrico → paralizado…; consultar_reglas estados)"),
    rasgo: z.enum(["descarga", "embestida", "manada"]).optional().describe("Subespecie del Tritón: descarga (Anguila: +1d6 eléctrico y ralentizado o paralizado, 1 por descanso corto), embestida (Pez espada, si hubo carrera recta de 6 m sin plano) o manada (Orca: hay un aliado junto al objetivo sin plano)"),
    bono: z.number().int().optional().describe("Criaturas y PNJ: sustituye su bonificador base"),
    ventaja: z.boolean().optional(),
    desventaja: z.boolean().optional(),
    ca: z.number().int().optional().describe("Sustituye la CA del objetivo (cobertura, escudo alzado…)"),
    tipo_dano: tipoDanoSchema.optional().describe("tipo del daño si el arma no se reconoce por su nombre (cortante, perforante, contundente…)"),
    apuntar: z.enum([...UBICACIONES, "hueco"]).optional().describe('Región a la que apunta (−2; cabeza o cuello −4) o "hueco": las juntas de la armadura, con daga o estoque'),
  }),
  pnj: z.object({
    nombre: z.string(),
    rol: z.string().optional().describe("Quién es: posadera de El Cuervo Cojo, sargento de la Inquisición…"),
    voz: z.string().optional().describe("Cómo habla: registro, muletillas, ritmo, acento, lo que nunca diría. Obligatoria la primera vez"),
    quiere: z.string().optional().describe("Lo que quiere y lo que teme"),
    actitud: z.string().optional().describe("Actitud hacia el grupo ahora mismo; cámbiala según cómo lo traten"),
    en_escena: z.boolean().optional(),
    agenda: z.string().optional().describe("Qué hace y hacia dónde va cuando los protagonistas no lo ven (no se queda parado: persigue lo que quiere). Actualízala cuando avance"),
    arco: z.string().optional().describe("Nombre del arco abierto en el que incide"),
    dijo: z.string().optional().describe("Lo importante que ha revelado, prometido o mentido en este turno (resumen corto)"),
    estado: z.string().optional().describe("Cómo está ahora: vivo, herido, muerto, capturado, huido, traidor… Cámbialo cuando cambie"),
    saber: z.enum(["vulgo", "letrado", "alto"]).optional().describe("Cuánto sabe del mundo: vulgo (rumores), letrado (escribas, eruditos, sacerdotes, médicos: lo documentado) o alto (altos cargos: los asuntos de su facción). Si no lo pones sale de su rol"),
  }),
  saber: z.object({
    accion: z.enum(["consultar", "revelar", "descubrir", "lista", "memoria"]).describe("memoria: Elfo Marchito, una vez por arco, la pista erudita de un tema sin tirada (quien = el elfo) · consultar: qué sabe un PNJ de un tema · revelar: un secreto ya es público · descubrir: el GRUPO averigua algo de una criatura (sale en su bestiario) · lista: los temas"),
    tema: z.string().optional().describe("Un jefe, raza, facción o secreto (Juez Sin Ojos, Ysolde, varg, Falange…)"),
    quien: z.string().optional().describe("El PNJ que habla (su rango sale de su rol) o, si no está registrado, su oficio"),
    rango: z.enum(["vulgo", "letrado", "alto"]).optional().describe("Fuerza el rango de saber"),
    capa: z.enum(["erudito", "restringido", "secreto"]).optional().describe("revelar o descubrir: qué capa pasa a ser pública o conocida por el grupo (por defecto, el secreto)"),
    texto: z.string().optional().describe("descubrir: lo que el grupo ha averiguado (una frase corta) para su bestiario"),
  }),
  trama: z.object({
    objetivo: z.string().optional().describe("Objetivo actual del grupo, en una frase CLARA y concreta: qué lograr, con quién o dónde, por qué importa y qué pasa si falla. Los jugadores lo ven siempre en la página"),
    proximo_paso: z.string().optional().describe("Lo siguiente concreto que el grupo puede hacer ahora (a quién ver, adónde ir, qué hacer). Se ve siempre en la página"),
    revelar_pista: z.string().optional().describe("Algo que los jugadores acaban de descubrir"),
    retirar_pista: z.string().optional().describe("Un trozo del texto de una pista que resultó falsa o que ya no vale; se borra (si hay una versión corregida, pásala en revelar_pista)"),
    importancia: z.enum(["menor", "normal", "mayor", "epica"]).optional().describe("Al cerrar el arco: cuánta experiencia da (normal 30 % del tramo del nivel; menor 15, mayor 50, épica 80)"),
    abrir_arco: z.string().optional().describe("Nombre de un arco nuevo (empieza en INICIO; como mucho 3 abiertos). Requiere premisa, quien, quiere, porque y si_nadie_lo_frena, y una amenaza ya fijada"),
    premisa: z.string().optional().describe("El principio del arco: de qué va, quién interviene y qué se juega"),
    quien: z.string().optional().describe("abrir_arco (obligatorio): quién mueve esto, un nombre o grupo concreto"),
    quiere: z.string().optional().describe("abrir_arco (obligatorio): qué quiere conseguir, concreto"),
    porque: z.string().optional().describe("abrir_arco (obligatorio): motivo humano reconocible (dinero, poder, miedo, venganza, familia, herencia, lealtad…), no un concepto abstracto"),
    si_nadie_lo_frena: z.string().optional().describe("abrir_arco (obligatorio): qué pasa si nadie interviene, qué se pierde y a quién afecta"),
    situacion: z.string().optional().describe("«Qué está pasando», UNA frase (quién mueve qué, qué saben los jugadores y qué solo sospechan). Nota interna del DM (los jugadores no la ven): actualízala al abrir o cerrar arcos y cuando cambie"),
    final_previsto: z.string().optional().describe("Hacia dónde apunta el final del arco (puede cambiar)"),
    avanzar_arco: z.string().optional().describe("Arco que pasa a su siguiente tiempo (requiere fase y hito)"),
    fase: z.enum(["nudo", "desenlace"]).optional().describe("Fase a la que pasa el arco"),
    hito: z.string().optional().describe("Qué ha pasado para que el arco avance: la complicación, el giro, la decisión"),
    cerrar_arco: z.string().optional().describe("Arco que termina (requiere conseguido y costo)"),
    conseguido: z.string().optional().describe("cerrar_arco (obligatorio): qué se consiguió, concreto"),
    costo: z.string().optional().describe("cerrar_arco (obligatorio): qué costó o qué se perdió"),
    desenlace: z.string().optional().describe("cerrar_arco (opcional): qué cambia después, sin dejar otro misterio abierto"),
    abrir_hilo: z.string().optional().describe("(Antiguo) igual que abrir_arco, con el texto como premisa (exige los mismos campos)"),
    cerrar_hilo: z.string().optional().describe("(Antiguo) igual que cerrar_arco"),
    resolucion: z.string().optional().describe("(Antiguo) igual que desenlace"),
    amenaza: z.string().optional().describe("Fija la amenaza (quién, qué quiere y su plan en marcha aunque nadie intervenga); reinicia su reloj. No puede estar vacía con arcos abiertos"),
    avanzar_amenaza: z.preprocess((v) => (v === true ? 1 : v === false || v === 0 ? undefined : v), z.number().int().min(1).max(6).optional()).describe("Pasos que avanza el reloj de la amenaza (a 6 golpea)"),
    vincula: z.array(z.object({ pj: z.string(), gancho: z.string().describe("id (g1…) o un trozo de su texto") })).max(6).optional().describe("abrir_arco, solo partidas con trasfondo y ganchos: ganchos de personajes que toca el arco (cuenta su uso)"),
    ganchos: z.object({
      accion: z.enum(["añadir", "anadir", "usar", "ver", "trasfondo"]).describe("añadir un gancho (quien, texto, tipo), usar uno a mano (quien, gancho, nota), ver los de uno o todos o fijar el trasfondo (quien, texto)"),
      quien: z.string().optional(), texto: z.string().optional(), tipo: z.enum(TIPOS_GANCHO).optional(), gancho: z.string().optional(), nota: z.string().optional(),
    }).optional().describe("Solo partidas con trasfondo y ganchos (interno del DM): ganchos de la historia de cada personaje"),
    ata: z.array(z.object({
      pj: z.string(), tipo: z.enum(TIPOS_ATADURA),
      pierde: z.string().describe("Qué SUYO y concreto pierde este personaje si se va (paga: cuánto cobra y para qué)"),
      gancho: z.string().optional().describe("id de gancho (g1) o de secuela pendiente (s1) en que se apoya"),
      secuela: z.string().optional().describe("Solo paga: qué le dejará el trabajo después de cobrar"),
    })).max(6).optional().describe("abrir_arco: por qué le toca a cada personaje; o libre: true"),
    libre: z.boolean().optional().describe("abrir_arco: el arco no ata a nadie (como mucho uno de cada tres)"),
    lo_suyo: z.enum(["salvado", "perdido"]).optional().describe("cerrar_arco atado: si lo que «pierde» se salvó o se perdió"),
    secuela: secuelaEsquema.optional().describe("Consecuencia con nombre y dueño: al cerrar un arco (obligatoria con paga) o tras cobrar un encargo"),
    cerrar_secuela: z.string().optional().describe("Secuela pendiente (s1) ya usada o descartada"),
  }),
  plano: z.object({
    escena: z.string().optional().describe("Nombre de la escena (un sitio concreto). Si cambia, el plano se reinicia"),
    poner: z
      .array(
        z.object({
          nombre: z.string().describe("Personaje, PNJ, criatura o cosa (el fuego, el carro, la puerta norte…)"),
          tipo: z.enum(["pj", "pnj", "cosa"]).optional().describe("Se deduce del nombre; fíjalo si no"),
          ref: z.string().optional().describe("Punto ya colocado respecto al que se sitúa (omítelo solo para el primero)"),
          direccion: z.enum(DIRECCIONES).optional().describe("Rumbo respecto a ref: el norte es ARRIBA"),
          metros: z.number().min(0.5).max(500).optional(),
          nota: z.string().optional().describe("Una nota corta: «arde», «mirando al sur»…"),
        }),
      )
      .optional()
      .describe("Coloca (o recoloca) puntos"),
    mover: z
      .array(
        z.object({
          nombre: z.string(),
          direccion: z.enum(DIRECCIONES).optional(),
          hacia: z.string().optional().describe("Avanza hacia este punto"),
          de: z.string().optional().describe("Se aleja de este punto"),
          metros: z.number().min(0.5).max(500),
        }),
      )
      .optional()
      .describe("Mueve a quien se desplaza (llámalo ANTES de narrar el movimiento)"),
    quitar: z.array(z.string()).optional().describe("Puntos que ya no importan"),
  }),
  tiempo: z.object({
    fijar: z.object({ dia: z.number().int().min(1).optional(), hora: z.number().int().min(0).max(23), minuto: z.number().int().min(0).max(59).optional() }).optional().describe("Pon el reloj en una hora (la primera vez, al empezar; luego solo hacia delante; adelantarlo 6 h o más exige cita)"),
    avanzar: z.object({ segundos: z.number().int().min(1).optional(), minutos: z.number().int().min(1).optional(), horas: z.number().int().min(1).optional(), dias: z.number().int().min(1).optional() }).optional().describe("Cuánto pasa en este turno según lo que dura lo hecho"),
    motivo: z.string().optional().describe("Qué ha pasado en ese tiempo, en pocas palabras"),
    cita: z.string().min(5).max(200).optional().describe("Obligatoria si avanzas o adelantas (fijar) 6 h o más: frase literal de la acción de un jugador de este turno que pide ese descanso, espera o viaje"),
  }),
  prueba: z.object({
    quien: z.string().describe("Personaje (o PNJ) que hace la prueba"),
    habilidad: z.enum(NOMBRES_HABILIDADES).optional().describe("Habilidad: su característica es la que cuenta. Omítela en una prueba pura de característica o una salvación"),
    atributo: z.enum(ATRIBUTOS).optional().describe("Obligatorio en salvaciones y pruebas puras. Si lo pasas junto a una habilidad y no es la suya, la herramienta rechaza la tirada"),
    tipo: z.enum(["habilidad", "salvacion"]).optional().describe("salvacion para una salvación (suma la competencia de salvación de su clase)"),
    cd: z.number().int().min(1).max(35),
    competente: z.boolean().optional().describe("Fuerza la competencia en la habilidad si su trasfondo la justifica (true) o la quita (false); por defecto, la de su clase"),
    ventaja: z.boolean().optional(),
    desventaja: z.boolean().optional(),
    bono: z.number().int().optional().describe("PNJ: su bonificador total. PJ: ajuste por situación (herramientas…)"),
    cobertura: z.enum(["media", "tres_cuartos", "ninguna"]).optional().describe("Salvación de DES a cubierto: +2 o +5 (si usó cubrirse se suma sola; ninguna: aquí no le vale)"),
    conoce_su_nombre: z.boolean().optional().describe("Una leyenda: quien la oye conoce su nombre (ventaja en Persuasión si es de gloria, Intimidación si es de infamia)"),
    objetivo: z.string().optional().describe("Percepción o rastreo sobre alguien concreto: el motor lee sus condiciones y heridas y, con plano, su distancia (Olfato de sangre, Ecolocalización)"),
    motivo: z.string().describe("Qué intenta, en pocas palabras"),
  }),
  siguiente_asalto: z.object({}),
  terminar_combate: z.object({}),
  montura: z.object({
    accion: z.enum(["montar", "desmontar", "caer"]),
    jinete: z.string(),
    montura: z.string().optional().describe("montar: el animal o la criatura (si está en escena, el jinete cae si ella cae)"),
    control: z.enum(["controlada", "independiente"]).optional().describe("controlada (entrenada, por defecto) o independiente"),
    grande: z.boolean().optional().describe("Mayor que quien va a pie (por defecto sí): da ventaja cuerpo a cuerpo al jinete"),
    motivo: z.string().optional(),
  }),
  agua: z.object({
    accion: z.enum(["sumergir", "emerger", "nadar", "ver", "entrar", "salir"]),
    quienes: z.array(z.string()).optional().describe("Por defecto, todo el grupo (PJ, criaturas y PNJ por su nombre)"),
    nadador: z.boolean().optional().describe("sumergir: sabe nadar de verdad (sin desventaja en el cuerpo a cuerpo)"),
    minutos: z.number().min(0.5).max(60).optional().describe("nadar: minutos bajo el agua"),
  }),
  nave: z.object({
    accion: z.enum(["crear", "abordar", "desembarcar", "navegar", "danar", "reparar", "mar", "abordaje", "ver"]),
    nave: z.string().optional(),
    tipo: z.string().optional().describe("crear: balsa, bote, barca, carraca o galera"),
    casco: z.number().int().min(1).optional().describe("crear: PV del casco si no son los del tipo"),
    quienes: z.array(z.string()).optional(),
    horas: z.number().min(0.5).max(48).optional(),
    cita: z.string().min(5).max(200).optional().describe("navegar 6 h o más: frase literal de la acción de un jugador de este turno que pide ese viaje (obligatoria)"),
    viento: z.enum(["favorable", "normal", "calmo", "contrario", "tormenta"]).optional(),
    cantidad: z.number().int().min(1).optional().describe("danar: daño al casco"),
    tipo_dano: tipoDanoSchema.optional().describe("danar: el fuego hace el doble y prende"),
    mar: z.enum(["calmo", "picado", "tormenta"]).optional(),
    tarea: z.enum(["achicar", "remendar", "apagar"]).optional().describe("reparar"),
    otra: z.string().optional().describe("abordaje: la otra nave"),
  }),
  trampa: z.object({
    accion: z.enum(["colocar", "detectar", "desarmar", "disparar", "abrir", "ver"]),
    nombre: z.string().optional(),
    lugar: z.string().optional(),
    cd_detectar: z.number().int().min(5).max(30).optional(),
    cd_desarmar: z.number().int().min(5).max(30).optional(),
    efecto: habilidad.optional().describe("colocar: lo que hace al saltar (salvación, cd, dano, tipo_dano, condicion, sangrante…)"),
    reutilizable: z.boolean().optional(),
    contiene: z.object({ peligro: z.number().int().min(1).max(5), cantidad: z.number().int().min(1).max(10).optional(), categorias: z.array(z.enum(CATEGORIAS_BOTIN as [string, ...string[]])).optional() }).optional().describe("colocar: la trampa guarda un cofre con tesoro de ese peligro (sale al desarmarla o con abrir)"),
    quienes: z.array(z.string()).optional().describe("detectar activo / desarmar: quién lo intenta · disparar: quién la sufre"),
    activa: z.boolean().optional().describe("detectar: registran a propósito (prueba de Percepción) en vez de solo la pasiva"),
    herramientas: z.boolean().optional().describe("desarmar: con herramientas de ladrón; si no, desventaja"),
    rapido: z.boolean().optional().describe("detectar pasivo: van a ritmo rápido (−5)"),
  }),
  sustento: z.object({
    accion: z.enum(["comer", "beber", "ver"]),
    quienes: z.array(z.string()).optional().describe("Por defecto, todo el grupo"),
    libre: z.boolean().optional().describe("Comió o bebió de algo que no es del inventario (posada, río, caza): no gasta provisiones"),
  }),
  clima: z.object({
    accion: z.enum(["ver", "pronostico", "anomalia", "terminar_anomalia"]),
    id: z.string().optional().describe("terminar_anomalia: id de la anomalía (A1…); por defecto la activa"),
    nombre: z.string().max(60).optional().describe("anomalia: nombre («El Invierno Largo»)"),
    causa: z.string().max(300).optional().describe("anomalia: qué hecho de la historia la provoca (≥ 20 caracteres, obligatoria)"),
    tipo: z.enum(["larga", "intensa", "ambas"]).optional(),
    estacion: z.enum(["Primavera", "Verano", "Otoño", "Invierno"]).optional().describe("anomalia: estación afectada (por defecto la actual)"),
    region: z.string().optional().describe("anomalia: región o «todas» (por defecto la del grupo)"),
    desde: z.number().int().min(1).optional().describe("anomalia: día de la partida en que empieza (por defecto hoy; no en el pasado)"),
    extra_dias: z.number().int().min(0).max(60).optional().describe("anomalia larga o ambas: días que alarga la estación"),
    intensidad: z.number().int().min(1).max(3).optional().describe("anomalia intensa o ambas: 1-3"),
    publica: z.boolean().optional().describe("anomalia: ¿lo saben los jugadores? (true por defecto; false = rumor del DM)"),
    cita: z.string().min(5).max(200).optional().describe("anomalia: frase literal de la acción de un jugador de este turno que la desencadena (obligatoria con turno en marcha, salvo origen trama)"),
    origen: z.enum(["trama"]).optional().describe("anomalia: la causa es un hecho de la trama sin acción de jugador (solo con un arco abierto)"),
  }),
  viajar: z.object({
    horas: z.number().min(0.5).max(24),
    ritmo: z.enum(["lento", "normal", "rapido"]),
    terreno: z.enum(["camino", "abierto", "dificil"]),
    motivo: z.string().optional().describe("Adónde van"),
    cita: z.string().min(5).max(200).optional().describe("Frase literal de la acción de un jugador de este turno que pide ese viaje (obligatoria si dura 6 h o más)"),
  }),
  idioma: z.object({
    accion: z.enum(["lista", "ver", "comprobar", "aprender"]),
    quien: z.string().optional().describe("aprender: el personaje"),
    quienes: z.array(z.string()).optional().describe("ver: de quién (por defecto, todos)"),
    idioma: z.string().optional().describe("comun, karak, marchito, hollin, varg, palido, ceniza, solar, cuervo o bajos"),
    maestro: z.string().optional().describe("aprender: quién o qué lo enseña"),
    dias: z.number().int().min(1).max(365).optional().describe("aprender: días de estudio (30 por defecto)"),
    cita: z.string().min(5).max(200).optional().describe("aprender: frase literal de la acción de un jugador de este turno que pide estudiar (obligatoria)"),
  }),
  guarida: z.object({
    accion: z.enum(["ver", "declarar", "actuar", "salir"]),
    criatura: z.string().optional().describe("El jefe (Vaskar, el Juez, Ysolde, la Madre, el Que Golpea, Ilvara, Vaerth o Kharoth)"),
    nombre_accion: z.string().optional().describe("actuar: la acción de guarida"),
    objetivos: z.array(z.string()).optional().describe("actuar: por defecto, todos los personajes en pie"),
  }),
  sal: z.object({
    accion: z.enum(["circulo", "lanzar", "cadaver", "romper"]),
    quien: z.string().describe("Quién usa la sal (debe llevar frascos de sal)"),
    objetivo: z.string().optional().describe("lanzar: el no-muerto · cadaver: el muerto"),
    protegidos: z.array(z.string()).optional().describe("circulo: quiénes quedan dentro (por defecto, todo el grupo)"),
  }),
  enfermedad: z.object({
    accion: z.enum(["catalogo", "exponer", "tratar", "curar", "aislar", "ver"]),
    enfermedad: z.string().optional().describe("fiebre_cienaga, tos_ceniza o peste_ratas"),
    quienes: z.array(z.string()).optional().describe("exponer/aislar: por defecto, todo el grupo · tratar/curar: el enfermo"),
    cd: z.number().int().min(5).max(25).optional().describe("exponer: otra CD si la exposición es más suave o más fuerte"),
    sanador: z.string().optional().describe("tratar: quién cuida"),
    metodo: z.enum(["cuidados", "hierbas", "remedio_raro", "magia_divina"]).optional(),
    aislado: z.boolean().optional().describe("aislar: false para dejar de aislar"),
  }),
  dote: z.object({
    accion: z.enum(["lista", "elegir", "ver"]),
    quien: z.string().optional(),
    dote: z.string().optional(),
    opcion: z.string().optional(),
  }),
  tirar_don_arcano: z.object({
    jugador: z.string().describe("El jugador para quien se tira el don de su personaje NUEVO, ANTES de crear su personaje"),
    historial: z.boolean().optional().describe("En vez de tirar, ver las tiradas de ese jugador y qué personaje consumió cada una"),
    raza: z.string().optional().describe("Si ya sabes la raza del personaje nuevo (p. ej. «Draconiano de Hollín»): un Draconiano no puede recibir el don MÁGICO (un 20 da «sin don» con el motivo; el físico sí)"),
  }),
  anotar_mundo: z.object({
    nota: z.string().optional().describe("Hecho importante de la campaña, tal y como es AHORA: PNJ, misión, lugar, deuda, promesa…"),
    reemplaza: z.string().optional().describe("Un trozo del texto de una nota anterior que este hecho sustituye porque algo cambió (así no quedan dos versiones). Requiere nota"),
    olvidar: z.string().optional().describe("Un trozo del texto de una nota que ya no es cierta y debe borrarse"),
  }),
};

type Nombre = keyof typeof esquemas;

const descripciones: Record<Nombre, string> = {
  pnj: "Registra o actualiza un PNJ con nombre: su voz, lo que quiere, su actitud, su agenda (qué hace cuando no lo ven) y lo que ya ha dicho, para que hable siempre como él, no se repita y no se quede parado.",
  trama:
    "Lleva la trama en arcos con inicio, nudo y desenlace (abrir_arco con quien/quiere/porque/si_nadie_lo_frena, avanzar_arco, cerrar_arco con conseguido/costo; como mucho 3 abiertos), la situación, el objetivo, las pistas y el reloj de la amenaza (que debe estar fijada). Úsala cada vez que la historia avance.",
  iniciativa:
    "Empieza un combate: tira la iniciativa de PJ, criaturas y PNJ con su destreza, veteranía, raza, clase y carácter, y resuelve emboscadas (sorpresa) y planes. Actuar antes que el rival calma los nervios de los novatos.",
  atacar:
    "Resuelve un ataque con armas de cualquiera (PJ, criatura o PNJ): bonificador por atributo, competencia, veteranía, raza y clase; torpezas, roces de los veteranos y críticos; tira y aplica el daño.",
  siguiente_asalto: "Empieza el siguiente asalto del combate (la sorpresa y el plan solo valen en el primero).",
  montura:
    "Combate montado: montar, desmontar o caer de la montura (DES CD 10). El jinete grande ataca con ventaja a los de a pie; si la montura cae, el jinete cae.",
  agua:
    "Combate en el agua: entrar (nadando o vadeando), sumergir, emerger, salir (tierra firme), nadar (minutos) o ver el aire. Quien no es del agua (todos salvo Tritones, sirenas, hombres pez, ahogados y lo que nada) ataca con desventaja, hace menos daño (la mitad si está sumergido) y va a la mitad de velocidad; los del agua no sufren nada. Gasta aire por asalto y ahoga.",
  nave:
    "Botes, balsas y barcos: crear, abordar, desembarcar, navegar (horas y viento), mar, danar el casco, reparar (achicar, remendar, apagar) y abordaje. Navegar 6 h o más exige cita literal de lo que pidieron los jugadores. Se hunde, arde y tira gente por la borda.",
  trampa:
    "Trampas secretas: colocar, detectar, desarmar, disparar y abrir. Colocar (CD de detectar y de desarmar, efecto), detectar (Percepción pasiva del grupo o búsqueda activa), desarmar (Juego de manos), disparar y abrir (el cofre con tesoro de una trampa con contiene). Nunca avises de una trampa que nadie ha descubierto.",
  sustento:
    "Comer, beber o ver el sustento del grupo. Gasta raciones y agua del inventario (o libre=true si come en una posada o bebe de un río). El hambre y la sed las cuenta el reloj solas: sin comer 3 + mod. CON días, sin beber 1 día, y luego agotamiento por día.",
  clima:
    "Estaciones y clima (solo con calendario): ver, pronostico, anomalia (exige cita) o terminar_anomalia. Pronóstico a 3 días, vago; la anomalía alarga o intensifica una estación por una causa de la historia. El estado ya trae la estación y el clima de hoy.",
  viajar:
    "Caminar: horas, ritmo (lento, normal, rápido) y terreno (camino, abierto, difícil). Avanza el reloj, calcula los km y cobra la marcha forzada pasadas 8 horas. Un viaje de 6 horas o más exige cita literal de lo que pidieron los jugadores.",
  idioma:
    "Idiomas: lista, ver los del grupo, comprobar quién entiende uno o aprender uno con un maestro. Quien no entiende un idioma oye sonidos sin sentido; aprender uno cuesta 30 días y una prueba de INT, y exige cita literal de lo que pidieron los jugadores.",
  guarida:
    "Combate en la guarida de un jefe: declararla y, en la iniciativa 20 de cada asalto, una acción de guarida (el lugar ataca) sin repetir la misma dos asaltos seguidos. ver enseña las acciones y los efectos regionales.",
  sal:
    "La sal de los frascos: círculo que frena a los no-muertos, lanzarla contra uno o el rito del cadáver (no se alza). Gasta frascos de sal del inventario.",
  enfermedad:
    "Enfermedades: exponer (salvación de CON; si falla incuba en secreto), tratar (cuidados, hierbas, remedio raro, magia divina), curar, aislar, ver y catalogo. El reloj hace avanzar la enfermedad solo.",
  dote:
    "Dotes: lista (todas), ver (las de un personaje) o elegir (la dote gratis del Humano del Faro; las demás se eligen en subir_nivel).",
  tirar_don_arcano:
    "ANTES de crear cada personaje nuevo (también el que sustituye a uno muerto): el DM tira un d20 para ver si nace con un don arcano. 19 = don FÍSICO (cuerpo prodigioso), 20 = don MÁGICO (talento para la magia); cualquier otro resultado, sin don. Una tirada por cada personaje nuevo (si ya tiene una pendiente, devuelve esa). Anuncia el resultado y luego guía la creación del personaje.",
  terminar_combate: "Cierra el combate en curso (borra el orden de iniciativa y los PNJ sin ficha).",
  tirar_dados:
    "Tira dados de verdad. Úsala SIEMPRE que haya que tirar (ataques, daño, salvaciones, pruebas, iniciativa, " +
    "tablas aleatorias). Nunca inventes un resultado de dados.",
  guardar_personaje:
    "Crea o reemplaza la ficha completa de un personaje jugador. Úsala al terminar la creación de personaje.",
  modificar_personaje:
    "Aplica cambios a la ficha de un personaje: daño/curación, oro, objetos, condiciones, subida de nivel; votos vinculantes (voto; consultar_reglas votos).",
  anotar_herida:
    "Anota (o borra con quitar) una herida de LECTURA en la ficha: texto libre sin efecto en el juego. Los ataques solo quitan PV; lo que sangra es la condición «hemorragia». Sin combate exige cita literal de la acción de un jugador de este turno.",
  detener_hemorragia:
    "Intenta detener una hemorragia: Medicina contra CD 10 (metodo medicina) o vendaje con kit de sanador o vendas, sin tirar. Cualquier curación mágica también la detiene.",
  pasar_tiempo:
    "Hace avanzar días de convalecencia: recuperación de PV según la calidad del descanso (no cura el día de un descanso largo; quien sigue sangrando muere). También mueve el reloj del mundo 24 h por día: no avances el tiempo otra vez con tiempo por lo mismo, y cuida los plazos de la trama. Exige cita literal de la acción de un jugador de este turno que lo pida.",
  avanzar_asaltos:
    "Fuera de combate, hace avanzar las hemorragias asalto a asalto (1 PV por asalto). En combate sangran solas al cambiar de asalto.",
  usar_vial:
    "Usa un vial (Sangre de Santo, Ceniza Viva, Hiel de Víbora Gris, Leche de Amapola Negra). El programa aplica efectos y riesgos y lo descuenta del inventario del portador.",
  generar_botin:
    "Genera botín al azar según el origen (compra, saqueo, hallazgo, jefe); con peligro, región o criatura reparte además materiales, comida, documentos, trofeos y oro sugerido (consultar_reglas tesoro).",
  buscados: "Cazarrecompensas: tablero de buscados de la Llama Gris (consultar_reglas buscados).",
  crear_objeto: "Registra un objeto único inventado por ti (con su verdad oculta si está maldito).",
  examinar_objeto: "Consulta la verdad de un objeto registrado; con revelar=true, los jugadores la descubren.",
  aparecer_criatura:
    "Pone en escena una criatura peligrosa (del bestiario, basada en una plantilla o inventada con definicion) y lleva sus PV.",
  danar_criatura: "Aplica daño (o curación) a una criatura en escena.",
  habilidad_criatura:
    "Resuelve una habilidad especial de una criatura (registrada o improvisada): salvaciones reales, daño, condiciones, hemorragia y muerte instantánea.",
  presagio_criatura:
    "Para criaturas que ven el futuro: consulta sus presagios, impón uno en lugar de una tirada (de un jugador o suya) o renueva uno al inicio de su ronda.",
  behelit:
    "Behelits: crear el Behelit Carmesí (único), intentar despertarlos en la desesperación y resolver la oferta del Coro (aceptar o rechazar).",
  lanzar_hechizo:
    "Lanza un hechizo de un personaje jugador: tirada de lanzamiento, efecto y el precio que paga (calor, aliento, sangre, cordura o años), con catalizadores. «objetivo» es solo un personaje jugador al que cura. NO aplica daño a enemigos: el daño del hechizo lo aplicas tú después con danar_criatura (criaturas) o atacar/daño de PNJ.",
  ubicacion:
    "Mueve al grupo en el mapa que ven los jugadores: el lugar donde están, o el viaje en curso con su destino y progreso (de 0 a 1). Un lugar nuevo se crea y el grupo se coloca ahí al instante: si solo quieres anotarlo, vuelve a llamar con el lugar donde siguen. Crea los lugares nuevos con su direccion (el norte es arriba del mapa); con direccion recoloca uno mal puesto.",
  encuentro:
    "Tira un encuentro aleatorio de verdad (tabla por región, hora, nivel y dificultad) que evita repetir lo reciente. Enemigos de varias familias, peligros, escenas sociales y hallazgos. Úsalo siempre que necesites un encuentro que no esté ya decidido por la historia.",
  regente:
    "Política de los regentes (Juez Sin Ojos, Ysolde, Madre de los Hambrientos) en segundo plano. Comprar voluntades, espías, sabotajes, chantaje, propaganda, emisarios, alianzas y traiciones; y la relación entre ellos, que cambia por conveniencia y situación.",
  accion_combate:
    "Acción de combate que no es un ataque: esquivar, correr, retirarse (evita ataques de oportunidad), ayudar a un aliado (ventaja), preparar una acción, esconderse, usar un objeto o cubrirse (ponerse a cubierto: solo movimiento, no gasta acción) o proteger (cubrir a otro que está a su lado con el escudo en la mano: sin acción; da desventaja al primer ataque contra él y gasta la reacción del que cubre, lo hace el programa). El programa recuerda sus efectos.",
  reaccion:
    "Gasta la reacción de un combatiente (una por asalto): ataque de oportunidad contra quien sale de su alcance, o ejecutar una acción preparada.",
  maniobra:
    "Agarrar, empujar (derribar o apartar) o escapar de un agarre: prueba enfrentada de Atletismo contra Atletismo o Acrobacias. Sustituye a un ataque.",
  empunar:
    "Dice qué empuña un personaje en cada mano: un arma a dos manos (o una versátil a dos manos) ocupa ambas; el escudo da +2 a la CA mientras está en la mano. El programa lo comprueba al atacar y calcula la CA.",
  sangre_ajena:
    "Flagelante de Haema (acción adicional): bebe o se unta la sangre de un enemigo vivo y herido a su alcance y recupera PV. Recupera 2d6 + nivel PV y detiene su hemorragia. No sirve con no-muertos.",
  kit_sanador:
    "Barbero-Cirujano: ver o reponer los usos de su kit de sanador (10); cada vendaje con el kit gasta uno.",
  guadana:
    "Segador: invoca (acción adicional) o despide la guadaña de huesos de Neter (1d10 cortante, alcance 3 m, a dos manos, ataca con CAR). Se ataca con atacar {arma: «Guadaña de Neter»}.",
  descarga:
    "Segador: descarga sobrenatural (1d10 de fuerza a 36 m, ataque de CAR; dos rayos desde el nivel 7). Gasta un uso por descanso corto y suma Deuda de Neter.",
  sellar_alma:
    "Segador (nivel 4+, acción adicional): tras herir a un vivo con la guadaña este asalto, sella su alma (salvación de CAR). Pierde su habilidad firma (la furia, el Ataque adicional…) mientras el Segador la sostenga. Suma 3 de Deuda.",
  liberar_alma:
    "Segador: libera un alma sellada por su voluntad o por un rito de las Hermanas; también cuando él muere.",
  entregar_almas:
    "Segador: entrega a Neter, en una tumba del dios, las almas selladas: se pierden para siempre y pagan el doble de su valor de la Deuda.",
  hablar_con_muertos:
    "Segador: habla con un cadáver o espíritu (hasta tres preguntas, con lo que sabía en vida). Suma 1 de Deuda.",
  invocacion:
    "Segador: ver, elegir (nivel 4: dos) o usar una invocación de Neter: Ojos del dios muerto, Presencia sepulcral, Voz de los muertos o Piel de hueso (+2 CA); partidas nuevas, ocho (consultar_reglas clase Segador).",
  paso_elusivo:
    "Flagelante (nivel 7): declara su Paso elusivo (gasta su reacción) ANTES de que lo ataquen. El siguiente ataque que fuera a acertar se esquiva si su tirada de Acrobacias lo iguala o supera. Con el dolor al máximo (4/4) es una esquiva automática que no falla nunca y no hace falta declararla.",
  cadenas:
    "Flagelante: lanza las cadenas (hasta 6 m) con prueba de Atletismo enfrentada para atar a un enemigo (agarrado) o atraerlo hasta su alcance; también soltarlo. Las criaturas de peligro 4+ no se arrastran.",
  estudiar_presa:
    "Degollador: estudia a un objetivo (fuera de combate, al menos un minuto): su primer ataque contra él tiene ventaja y suma el ataque furtivo, y conoce su rutina. 1 uso por descanso corto.",
  dardos:
    "Degollador: ver, reponer o impregnar los dardos de su cerbatana con un vial de Hiel de Víbora Gris o de Leche de Amapola Negra (3 dardos por vial). Se sopla con atacar {arma: «cerbatana»}.",
  forzar_acceso:
    "Degollador (Entrar y salir): abre ventanas, puertas atrancadas, cerraduras, rejas, cadenas o ataduras con ventaja en Juego de manos. Desde el nivel 5 no falla hasta CD 15; desde el 4, en combate es acción adicional.",
  aprender_tipo:
    "Hechicero: estudia él mismo un nuevo tipo de magia (el segundo desde el nivel 7, el tercero desde el 11), sin maestro. Cuesta 8 h de reloj y cita del jugador. Los licenciados dan licencia de la Inquisición; la sombra y la necromancia son magia negra. El del don ya los domina todos.",
  inventar_hechizo:
    "Hechicero: inventa un hechizo de su primer tipo, de por vida (maestro, círculo hasta 3; archimago, hasta 4; máximo 2); exige cita y respeta la tabla de daño por círculo (consultar_reglas magia).",
  comprender_magia:
    "Hechicero: comprende un hechizo o un tipo de magia aunque no lo domine (cómo funciona, qué cuesta, cómo se canaliza). Con el don arcano, si lo ha visto lanzar (visto=true), lo aprende al instante hasta el círculo que domina. Con pergamino (Hechicero o Druida; solo partidas nuevas): aprende el hechizo de un Pergamino o Grimorio de su inventario por estudio (1 h por círculo, Arcanos o Naturaleza) o solo leyéndolo con el don arcano mágico (consultar_reglas magia).",
  reabrir_tiradas:
    "SOLO al repetir un turno corregido por los jugadores: los dados que ya salieron se repiten igual. Llámala únicamente si el dato corregido es CLAVE para la acción que se tiró (se tiró contra el objetivo equivocado, sin una circunstancia que cambiaba la ventaja o la dificultad…); desde entonces los dados salen nuevos. Un error de narración, de consecuencia o de resultado no la justifica.",
  estilo_combate:
    "Elige el estilo de lucha (arquería, defensa, duelo, lucha con arma a dos manos, protección o lucha con dos armas) de un Mercenario, un Caballero (nivel 4+) o un Cazador de Brujas (nivel 4+).",
  papeles:
    "Cazador de Brujas: papeles de runas (disponerlos en la pelea, recogerlos, escribir más o usarlos sobre un rival). Los dispuestos alrededor de la zona apagan la regeneración y quitan CD a los poderes de brujas, hechiceros y no-muertos (a nivel alto curan); sobre un rival, clavándole uno con una estaca o, a distancia, con su sangre (tomar_sangre, marcar_sangre).",
  arte_marcial:
    "Artes marciales: catálogo de los 7 estilos, lo que sabe un personaje o aprender un estilo (por clase, con un maestro o por historia). Estilos: Haemajitsu, Callejón de Aldenmar, Piedra de Karak, Danza marchita, Filo del Cuervo, Presa de Hollín y Contracorriente.",
  artificiero:
    "Artificiero (ingeniero de reliquias): infunde objetos del grupo (arma de ceniza, filo de brasa, escudo de pulsos, coraza de resonancia, botas de impulso, lente de vigía; 1 hora, hasta el descanso largo), crea y manda a su autómata de ceniza (golpe con la acción adicional), se funde con él como armadura (fusionar, separar), elige sus planos y competencias o consulta la ficha (ver). Artefactos y Reparar: usar_recurso.",
  mascota:
    "Cazador de Brujas: elige su mascota (halcón o ratón, a elección del jugador) o consulta lo que hace.",
  rastro_magico:
    "Cazador de Brujas: detecta hechizos y maldiciones recientes, amarra un hechizo negro a quien lo lanzó y lo rastrea (cuanto más nivel, más sabe). El DM anota con registrar las maldiciones y hechizos de los PNJ.",
  juramento:
    "Caballero Juramentado: jura (1-3 votos de Ka'i al crear la ficha), añade votos (hasta 5), consulta o expía un juramento roto. El juramento le da su poder mágico: más votos, más poder... y más duele romperlo.",
  romper_juramento:
    "Un Caballero viola uno de sus votos: consecuencias según cuántos votos tenía jurados, de la debilidad a que su propio poder lo queme y pierda la magia para siempre.",
  imposicion_manos:
    "Imposición de manos: el Caballero gasta PV de su reserva para curar PV a alguien (sin Ceniza). También detiene una hemorragia.",
  concurso_compania:
    "Puntúa el concurso de méritos de la Compañía del Cuervo Negro (mínimo 24 de 40) y dice quién cede el puesto a quién. Cuatro pruebas de 0-10: hazañas, clamor de la tropa, combate de prueba y decisión de los mariscales.",
  hazana:
    "Anota una hazaña (una gesta concreta con su magnitud 1-5 y su tono, gloria o infamia) de uno o varios personajes: construye su fama. Sé muy tacaño con las magnitudes altas.",
  coronar_leyenda:
    "Convierte en LEYENDA a un personaje de nivel 5 con hazañas enormes (nivel extra para cualquier clase o raza). Da título, fama, competencia +1, PV, +2 a una característica y el Aliento de leyenda. Muy difícil.",
  usar_recurso:
    "Gasta un uso de un rasgo de clase con usos limitados (Segundo aliento y Acción súbita del Mercenario…) y aplica su efecto; con accion ver lista los usos que quedan.",
  grabar_runa:
    "Enano de Karak-Dûm (forja, en un arma o armadura) o Flagelante (runa de Haema, en su cuerpo): graba una runa. Enano (nivel 7+): arma, +1d4 de fuego, frío, rayo o piedra por golpe, con su estado por daño; armadura, protección leve a un tipo; gasta 1 hora de reloj y 1 mena de hierro; 1 runa activa (2 desde el nivel 11). Flagelante: tatúa una de las 8 runas de Haema en una región del cuerpo (1/2/3/4 casillas a los niveles 1/5/9/13); solo 1 hora de reloj, sin coste y no en combate.",
  descanso:
    "Descanso corto (1 h) o largo (8 h) del grupo: recuperan los usos de los rasgos de clase y bajan el calor y el aliento. El largo devuelve todos los PV y la mitad de los dados de golpe; en el corto, dados: gasta dados de golpe a petición del jugador. No detienen hemorragias.",
  caida:
    "Una caída desde cierta altura: 1d6 de daño contundente por cada 3 m (máx. 20d6), derriba y puede herir.",
  experiencia:
    "Reparte puntos de experiencia al grupo (a partes iguales) por un combate, un desafío o un hito, o consulta cuántos lleva cada uno.",
  eleccion_nivel:
    "El jugador elige el aumento de característica (+2 a una o +1 a dos) o la dote de un nivel 4, 8, 12, 16 o 19 que su personaje ya subió solo. La ficha muestra cuándo hay una elección pendiente.",
  subir_nivel:
    "Sube de nivel a un personaje que ya tiene los PX (o por hito): suma PV, competencia, rasgos de clase y, en los niveles 4, 8, 12, 16 y 19, un aumento de característica.",
  salvacion_muerte:
    "Tira la salvación contra muerte de un personaje a 0 PV y lleva la cuenta de éxitos y fallos (3 éxitos: estable; 3 fallos: muerto; 1 natural: dos fallos; 20: se levanta con 1 PV).",
  estabilizar:
    "Un compañero intenta estabilizar a un personaje a 0 PV (prueba de Medicina CD 10): deja de hacer salvaciones contra muerte.",
  condicion:
    "Aplica, quita o consulta una condición (cegado, asustado, paralizado, derribado, envenenado, aturdido, inconsciente, agotamiento…) de un personaje, criatura o PNJ. El programa aplica sus efectos reales en ataques, salvaciones y pruebas.",
  plano:
    "Plano de la escena en metros (norte arriba): coloca y mueve a personajes, PNJ, criaturas y puntos de referencia (el fuego, el carro, la puerta). El programa calcula distancias y rumbos y te los devuelve como verdad espacial; los ataques cuerpo a cuerpo comprueban el alcance.",
  tiempo:
    "Reloj del mundo (día y hora): fíjalo al empezar y avánzalo cada turno según lo que dura la acción. Los asaltos y los días de reposo lo mueven solos. Un avance o un fijar que adelante 6 h o más exige cita literal de lo que pidieron los jugadores.",
  prueba:
    "Prueba de habilidad, de característica o salvación de un personaje: aplica la característica correcta (rechaza la que no corresponde a la habilidad), la competencia de su clase y compara con la CD.",
  saber:
    "Qué sabe cada PNJ y qué sabe el grupo de las criaturas (su bestiario): el conocimiento tiene capas (público, rumor, erudito, restringido, secreto) y el rango de cada PNJ (vulgo, letrado, alto) decide cuáles conoce. consultar: antes de que un PNJ hable de un jefe, raza, facción o secreto. revelar: cuando la historia hace público un secreto. descubrir {tema: nombre de la criatura, capa y/o texto}: el grupo averigua algo de ella (lo que le cuenta un erudito, una pista, un hallazgo) y su bestiario se actualiza; enfrentarse a una criatura y derrotarla ya lo actualiza solo. Escribas, eruditos y altos cargos saben más que el vulgo.",
  anotar_mundo:
    "Guarda un hecho importante de la campaña, o corrige uno anterior que ha cambiado (reemplaza) o que ya no es cierto (olvidar).",
};

/** Quita del esquema JSON lo que no dice nada: los límites de entero seguro y «additionalProperties: false» (zod ya valida). */
/** Brasa interior (Cenizo): cauteriza con la mano la hemorragia de un aliado o la propia, sin daño. */
function brasaInterior(partida: Partida, p: Personaje, objetivo?: string): string {
  const o = objetivo ? buscar(partida, objetivo) : p;
  if (!sangra(o)) throw new Error(`${o.nombre} no sangra: no hay hemorragia que cauterizar (el uso no se gasta).`);
  cortarHemorragia(o);
  return `${p.nombre} cauteriza con la mano la hemorragia de ${o.nombre} sin daño adicional.`;
}

function aligerar(x: unknown): unknown {
  if (Array.isArray(x)) return x.map(aligerar);
  if (x && typeof x === "object") {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(x as Record<string, unknown>)) {
      if (k === "additionalProperties" && v === false) continue;
      if ((k === "minimum" || k === "maximum") && typeof v === "number" && Math.abs(v) >= Number.MAX_SAFE_INTEGER) continue;
      o[k] = aligerar(v);
    }
    return o;
  }
  return x;
}

export const herramientas: Anthropic.Beta.BetaTool[] = (Object.keys(esquemas) as Nombre[]).map((nombre) => {
  const { $schema: _ignorado, ...schema } = aligerar(z.toJSONSchema(esquemas[nombre], { io: "input" })) as Record<string, unknown>;
  return {
    name: nombre,
    description: descripciones[nombre],
    input_schema: schema as Anthropic.Beta.BetaTool.InputSchema,
    // Con streaming, los argumentos llegan a medida que se generan; por eso
    // los validamos nosotros con zod antes de ejecutar.
    eager_input_streaming: true,
  };
});

export interface Resultado {
  contenido: string;
  /** Lo que se le muestra al jugador en pantalla (null = nada). */
  aviso: string | null;
  error?: boolean;
}

function buscar(partida: Partida, nombre: string): Personaje {
  const p =
    partida.personajes[nombre] ??
    Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === nombre.toLowerCase());
  if (!p) {
    const hay = Object.keys(partida.personajes).join(", ") || "ninguno";
    throw new Error(`No existe el personaje "${nombre}". Personajes: ${hay}`);
  }
  return p;
}

function enEscena(partida: Partida, nombre: string): EstadoJefe {
  const j = corazonDe(partida, nombre) ?? criaturaEnEscena(partida, nombre);
  if (!j) throw new Error(`${nombre} no está en escena. En escena: ${Object.keys(partida.jefes).join(", ") || "nadie"}`);
  return j;
}

/** El nombre completo de quien ataca o recibe: los ganchos del ataque (plano, víctima, Siega…) comparan nombres. Si no está, se deja como vino. */
function nombreCompleto(partida: Partida, nombre: string): string {
  try { return localizarCombatiente(partida, nombre).nombre; } catch (e) { if (e instanceof NombreAmbiguo) throw e; return nombre; }
}

/** Un ataque completo: comprueba el alcance real en el plano, lo resuelve y, si la criatura cae, la retira de escena. */
/** Si el ataque falla (objetivo fuera de alcance, daño mal escrito…), no se gasta nada: ni la acción adicional, ni la ayuda, ni la reserva. */
function ataqueCompleto(partida: Partida, e: DatosAtaque): ResultadoAtaque {
  e = { ...e, atacante: nombreCompleto(partida, e.atacante), objetivo: nombreCompleto(partida, e.objetivo) };
  const turnos = partida.combate?.turnos ? JSON.parse(JSON.stringify(partida.combate.turnos)) : undefined;
  const reservas = Object.values(partida.personajes).map((p) => [p, p.juramento?.reserva] as const);
  try {
    const r = ataqueCompletoInterno(partida, e);
    const siega = segundoDeLaSiega(partida, e, r); // Segador: la Siega ancha preparada alcanza a un segundo enemigo
    if (siega) {
      const extra = ataqueCompleto(partida, { ...e, objetivo: siega.objetivo, sin_contar: true });
      const nota = `🌾 Siega ancha: el golpe sigue hasta ${siega.objetivo}.`, deuda = siega.deuda();
      r.texto += `\n${nota}\n${extra.texto}\n${deuda}`;
      r.aviso += `\n${nota}\n${extra.aviso}\n${deuda}`;
    }
    const filo = golpeDeFilo(partida, e, r); // Segador, Filo de la siega: tras matar, otro golpe (uno por asalto)
    if (filo) {
      const nota = `🌾 Segada sin pausa: la guadaña sigue hasta ${filo}.`;
      try {
        const extra = ataqueCompleto(partida, { atacante: e.atacante, objetivo: filo, arma: e.arma, dano: e.dano, tipo_dano: e.tipo_dano, atributo: e.atributo, sin_contar: true });
        r.texto += `\n${nota}\n${extra.texto}`;
        r.aviso += `\n${nota}\n${extra.aviso}`;
      } catch (err) { r.texto += `\n(${nota} No pudo: ${(err as Error).message})`; }
    }
    return r;
  } catch (err) {
    if (turnos && partida.combate) partida.combate.turnos = turnos;
    for (const [p, r] of reservas) if (p.juramento && r !== undefined) p.juramento.reserva = r;
    throw err;
  }
}

function ataqueCompletoInterno(partida: Partida, e: DatosAtaque): ResultadoAtaque {
  // Cerbatana del Degollador: a distancia (30 m), 1 de daño y un dardo de la reserva.
  const soplo = /cerbatana/i.test(e.arma ?? "") ? prepararSoplo(partida, e, Object.values(partida.personajes).filter((x) => sinTildes(x.nombre) === sinTildes(e.atacante)).map((x) => dichoPor(x, contextoTurno)).join(" ")) : null;
  if (soplo) e = soplo.e;
  if (/^llama sagrada$/i.test((e.arma ?? "").trim())) e = { ...e, a_distancia: true }; // el truco del Cenizo es a distancia (18 m)
  if (e.nervio && !esBarberoC(Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === e.atacante.toLowerCase()) ?? ({} as never)))
    throw new Error("Solo un Barbero-Cirujano sabe golpear los nervios.");
  // Segador: la guadaña ataca con CAR.
  const segP = Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === e.atacante.toLowerCase());
  if (segP && esSegador(segP) && !e.a_distancia && (/guada[ñn]a/i.test(e.arma ?? "") || (!e.arma && /guada[ñn]a/i.test(segP.manos?.principal ?? ""))))
    e = { ...e, arma: e.arma ?? segP.manos!.principal, atributo: e.atributo ?? "car" };
  // Con los dos en el plano, el alcance es real: cuerpo a cuerpo (alcanceCuerpo) o a distancia (hasta 120 m).
  const dist = e.reaccion ? null : distanciaPlano(partida, e.atacante, e.objetivo); // el ataque de oportunidad se hace justo al salir del alcance
  if (dist) {
    const lanza = /lanza/i.test(e.arma ?? "") ? 3 : 0; // atacar con lanza admite 3 m (no amenaza a esa distancia)
    const alcance = soplo ? ALCANCE_CERBATANA : /descarga sobrenatural/i.test(e.arma ?? "") ? 36 : /^llama sagrada$/i.test((e.arma ?? "").trim()) ? 18 : e.a_distancia ? 120 : Math.max(lanza, alcanceCuerpo(partida, e.atacante, e.arma));
    if (dist.metros > alcance)
      throw new Error(`${dist.a} está a ${dist.metros} m al ${NOMBRES_DIR[dist.dir]} de ${dist.de}: ${e.a_distancia ? "fuera del alcance de ese ataque" : `fuera de alcance cuerpo a cuerpo (${alcance} m)`}. Muévelo antes con plano (mover hacia) o elige otro ataque.`);
  }
  // En trance de furia (niveles 1-4) el berserker no distingue aliados de enemigos.
  let aviso0 = "";
  if (!e.reaccion) {
    const red = redirigirTrance(partida, e.atacante, e.objetivo);
    if (red.aviso) { e = { ...e, objetivo: red.objetivo }; aviso0 = red.aviso; }
  }
  // Reglas del libro: arma en la mano, segunda arma con la acción adicional, pesadas, estilos de lucha.
  const aj = ajustarAtaque(partida, e);
  if (e.mano_secundaria) e = { ...e, arma: Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === e.atacante.toLowerCase())?.manos?.secundaria ?? e.arma };
  if (aj.dano || aj.bono_arma || aj.desventaja || aj.repetirBajos) e = { ...e, dano: aj.dano ?? e.dano, bono_arma: (e.bono_arma ?? 0) + (aj.bono_arma ?? 0), desventaja: e.desventaja || aj.desventaja, repetir_bajos: aj.repetirBajos };
  if (aj.notas.length) aviso0 = [aviso0, ...aj.notas].filter(Boolean).join("\n");
  // Degollador: su presa estudiada recibe el primer ataque con ventaja y furtivo.
  const presa = aplicarPresa(partida, e);
  e = presa.e;
  if (presa.nota) aviso0 = [aviso0, presa.nota].filter(Boolean).join("\n");
  // Flagelante: la comunión del dolor suma de +1 a +4 al daño según lo cerca que esté de la muerte.
  const hj = haemajitsu(partida, e); // golpe sin armas del Flagelante = maza (antes de sumar la comunión del dolor)
  e = hj.e;
  if (hj.nota) aviso0 = [aviso0, hj.nota].filter(Boolean).join("\n");
  const dolor = aplicarDolor(partida, e);
  e = dolor.e;
  if (dolor.nota) aviso0 = [aviso0, dolor.nota].filter(Boolean).join("\n");
  { // Segador, Acreedor: la Deuda afila la guadaña
    const b = segP && !e.a_distancia && e.dano && /guada[ñn]a/i.test(e.arma ?? segP.manos?.principal ?? "") ? bonoDeudaAfilada(segP) : 0;
    if (b) { e = { ...e, dano: `${e.dano}+${b}` }; aviso0 = [aviso0, `⛓ Deuda afilada: +${b} al daño.`].filter(Boolean).join("\n"); }
  }
  { // Artificiero: Arma de ceniza infundida (la lleve quien la lleve): +N al ataque y al daño
    const q = Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === e.atacante.toLowerCase());
    const b = q ? armaDeCeniza(q, e.arma ?? q.manos?.principal) : 0;
    if (b) { e = { ...e, bono_arma: (e.bono_arma ?? 0) + b, dano: e.dano ? `${e.dano}+${b}` : e.dano }; aviso0 = [aviso0, `⚙ Arma de ceniza (infusión): +${b} al ataque${e.dano ? " y al daño" : ""}; el arma es mágica.`].filter(Boolean).join("\n"); }
  }
  let r: ReturnType<typeof atacar>;
  try { r = atacar(partida, e); } catch (err) { presa.deshacer(); throw err; }
  // Flagelante herido por un golpe cuerpo a cuerpo: devuelve el dolor.
  const contacto = curacionPasiva(partida, e, r);
  if (contacto) { r.texto += `\n${contacto}`; r.aviso += `\n${contacto}`; }
  const cestos = golpeDeCestos(partida, e, r);
  if (cestos) { r.texto += `\n${cestos}`; r.aviso += `\n${cestos}`; }
  const sangrante = mordiscoSangrante(partida, e, r); // Varg con `reglas_razas`: el Mordisco que hiere puede abrir una hemorragia
  if (sangrante) { r.texto += `\n${sangrante}`; r.aviso += `\n${sangrante}`; }
  const devuelto = devolverDolor(partida, e, r);
  if (devuelto) { r.texto += `\n${devuelto}`; r.aviso += `\n${devuelto}`; }
  const piadoso = golpePiadoso(partida, e, r); // Flagelante de la Merced: el golpe que hiere cura al aliado más herido
  if (piadoso) { r.texto += `\n${piadoso}`; r.aviso += `\n${piadoso}`; }
  if (soplo) {
    const s = resolverSoplo(partida, e, r, soplo);
    if (s.texto) { r.texto += `\n${s.texto}`; r.aviso += `\n${s.texto}`; }
    if (s.muerto && !r.muerto) r.muerto = s.muerto;
  }
  else {
    const u = resolverUntada(partida, e, r); // arma untada con Hiel (veneno.ts)
    if (u.texto) { r.texto += `\n${u.texto}`; r.aviso += `\n${u.texto}`; }
    if (u.muerto && !r.muerto) r.muerto = u.muerto;
  }
  if ((r.dano ?? 0) > 0) { // la Bakunawa con alguien dentro: el daño de fuera y de dentro cuenta como presión para que lo escupa
    const ob = Object.values(partida.jefes).find((x) => x.nombre.toLowerCase() === e.objetivo.toLowerCase());
    const pres = ob ? presionDeDano(partida, ob, r.dano ?? 0, e.atacante) : [];
    if (pres.length) { r.texto += `\n${pres.join("\n")}`; r.aviso += `\n${pres.join("\n")}`; }
    const cab = ob ? cortarCabeza(ob, { resultado: r.resultado, dano: r.dano, apuntar: e.apuntar }) : []; // Falsa hidra: una cabeza cortada es un ataque menos, para siempre
    if (cab.length) { r.texto += `\n${cab.join("\n")}`; r.aviso += `\n${cab.join("\n")}`; }
    const fase = ob ? avisarFases(ob) : []; // jefe parlante: al cruzar el umbral de una fase por PV, se avisa una sola vez (trato.ts)
    if (fase.length) { r.texto += `\n${fase.join("\n")}`; r.aviso += `\n${fase.join("\n")}`; }
  }
  const sangre = tomarSangre(partida, e.atacante, e.objetivo, r.dano ?? 0); // El Cirujano guarda la sangre de quien hiere
  if (sangre) { r.texto += `\n${sangre}`; r.aviso += `\n${sangre}`; }
  const nervio = golpeNervio(partida, e, r);
  if (nervio) { r.texto += `\n${nervio}`; r.aviso += `\n${nervio}`; }
  // Segador: anota a quién hirió (sangre fresca) y siega el alma de quien cae (paga Deuda).
  anotarHerida(partida, e, r);
  const siega = cosechar(partida, e, r);
  if (siega) { r.texto += `\n${siega}`; r.aviso += `\n${siega}`; }
  const raices = raicesDeNeter(partida, e, r); // Sembrador: donde cae el enemigo brotan raíces
  if (raices) { r.texto += `\n${raices}`; r.aviso += `\n${raices}`; }
  if (aviso0) {
    r.texto = `${aviso0}\n${r.texto}`;
    r.aviso = `${aviso0}\n${r.aviso}`;
  }
  if (r.muerto) {
    const devueltos = retirarCaido(partida, enEscena(partida, r.muerto));
    if (devueltos.length) {
      r.texto += `\nAl morir, lo robado vuelve a sus dueños:\n${devueltos.join("\n")}`;
      r.aviso += `\n${devueltos.join("\n")}`;
    }
  }
  return r;
}

/** Segundos que el programa suma solo a un turno de exploración o diálogo si el DM no movió el reloj. PROPUESTA A CONFIRMAR (antes eran 600). */
export const SEGUNDOS_TURNO_AUTOMATICO = 180;

/**
 * Cuánto avanza el programa el reloj al acabar un turno (función pura; 0 = no toca nada).
 * Solo avanza si hay reloj, si el DM no lo movió en el turno (`relojAntes` distinto del actual), si no hay combate (los asaltos ya cuentan 6 s con
 * siguiente_asalto) y si el turno no es de creación de personaje (la fase previa, con jugadores sin ficha).
 */
export function segundosAutomaticos(partida: Pick<Partida, "reloj">, c: { relojAntes?: number; enCombate?: boolean; creando?: boolean } = {}): number {
  if (!partida.reloj) return 0;
  if (c.relojAntes !== undefined && partida.reloj.segundos !== c.relojAntes) return 0; // el DM ya lo movió: las herramientas lo contaron
  if (c.enCombate || c.creando) return 0;
  return SEGUNDOS_TURNO_AUTOMATICO;
}

/**
 * Al acabar un turno de narración: si el DM no movió el reloj (ni hay combate ni creación de personajes), pasan 3 minutos de escena y se cuentan
 * las consecuencias del tiempo (hambre, sed, enfermedades, fuego y agua, estados que caducan), con el mismo paso que usan las herramientas.
 * Devuelve el aviso público «🕒 … · ⏱ automático» seguido de esas consecuencias. El DM conserva `tiempo` para los saltos mayores.
 */
export function tiempoDeTurno(partida: Partida, relojAntes?: number, c: { enCombate?: boolean; creando?: boolean } = {}): string[] {
  const seg = segundosAutomaticos(partida, { relojAntes, ...c });
  if (!seg || !partida.reloj) return [];
  const antes = partida.reloj.segundos;
  partida.reloj.segundos += seg;
  return [`🕒 ${textoReloj(partida.reloj)} · ⏱ automático`, ...avisosDeCalendario(partida, antes), ...caducarEstadosFuera(partida, seg), ...revisarPlazos(partida, "", null, seg, ""), ...caducarLibres(partida), ...revisarSustento(partida), ...procesarEnfermedades(partida), ...procesarTiempo(partida), ...revisarFuerza(partida), ...procesarTarasca(partida), ...(reglasManoMundo(partida) ? avanzarMundo(partida) : [])];
}

// Contexto del turno (solo en memoria, fuera de `partida`: no se guarda ni se exporta). null = sin contexto (suites, CLI): sin guardas.
let contextoTurno: string[] | null = null;
/** El personaje cuyo turno de combate se narra en este mensaje (mesa por turnos). */
let turnoDeCombate: string | undefined;
/** Quién ha lanzado un explosivo en este turno y a quién se ha pedido ya ficha. */
const lanzados = new Set<string>(), sinFichaAvisada = new Set<string>();
/** Si su personaje ya gastó su ataque antes de este mensaje, abrir otro asalto sí le devuelve la acción. */
export const turnoPorJugar = (partida: Partida, entrada?: string): string | undefined => (entrada && !(partida.combate?.turnos?.[entrada]?.ataques) ? entrada : undefined);
export function fijarAccionesDelTurno(textos: string[] | null, entrada?: string): void {
  turnoDeCombate = entrada; lanzados.clear(); sinFichaAvisada.clear();
  contextoTurno = textos && textos.length ? textos.slice() : textos ? [] : null;
}
export function accionesDelTurno(): string[] | null {
  return contextoTurno ? contextoTurno.slice() : null;
}
const sinTildes = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
const citaValida = (cita: string | undefined): boolean => {
  const c = sinTildes(cita ?? "");
  return c.length >= 5 && !!contextoTurno?.some((a) => sinTildes(a).includes(c));
};
const listaAcciones = (): string => (contextoTurno ?? []).map((a) => a.replace(/\s+/g, " ").slice(0, 160)).join(" | ") || "ninguna";
const horasTexto = (seg: number): string => `${Math.round(seg / 360) / 10} h`;
/** Con contexto de turno, un salto de reloj exige cita literal de la acción de un jugador; sin ella, error y no se toca nada. */
function exigirCitaDeSalto(cita: string | undefined, cuanto: string): void {
  if (!citaValida(cita)) throw new Error(`No avances el reloj por tu cuenta: esto pasa ${cuanto} (hambre y sed incluidos). Solo si los jugadores lo piden en este turno; pasa en cita la frase de su acción. Acciones de este turno: ${listaAcciones()}.`);
}
/** El deseo del Hueso Mayor no se gasta sin las palabras del jugador que lo confirma (en turno de mesa). */
function exigirCitaDeHueso(cita: string | undefined): void {
  if (contextoTurno && !citaValida(cita)) throw new Error(`Solo se hace si quien juega lo confirma en este turno: pasa en cita sus palabras. Acciones de este turno: ${listaAcciones()}.`);
}
/** Los dados de un explosivo que lanza un personaje no van sueltos: atacar hace la puntería, el daño y las salvaciones, y los aplica. */
function exigirExplosivoEnAtacar(partida: Partida, motivo: string): void {
  if (!contextoTurno || !(esExplosivo(motivo) || /explosi[oó]n|metralla/i.test(motivo))) return;
  if (lanzados.size) throw new Error("El explosivo de este turno ya está resuelto por atacar (puntería, daño y salvaciones): no tires nada más por él.");
  const p = Object.values(partida.personajes).find((x) => explosivoDe(x) && lanzaExplosivo(sinTildes(dichoPor(x, contextoTurno))));
  if (p) throw new Error(`El explosivo de ${p.nombre} se resuelve con UNA acción: atacar {atacante: «${p.nombre}», objetivo: el punto o la persona, arma: «${explosivoDe(p)!.replace(/\s*\(.*$/, "")}», alcanza: [todos los que estén a 3 m], ca: 10 o más}. Tira, aplica el daño y gasta el explosivo; no uses dados sueltos.`);
}
const avisoSustento = (cuanto: string): string => `El reloj avanza ${cuanto}: recuerda que comer y beber corren (sustento): narra el paso del tiempo.`;

/**
 * Avance automático del asalto para la mesa por turnos: hace lo mismo que la herramienta siguiente_asalto, UNA vez.
 * Idempotente: solo avanza si el combate sigue en el asalto `desde` (por omisión, el actual); si el DM ya llamó a
 * siguiente_asalto en el mismo turno, o el combate terminó o se reemplazó, no hace nada y devuelve null.
 * Lo que avisa (condiciones activas: «¿alguna debe terminar?») queda en `combate.avisoAsalto` para el DM del turno siguiente.
 */
export function cerrarAsalto(partida: Partida, desde?: number): { texto: string; avisos: string[] } | null {
  const c = partida.combate;
  if (!c || (desde !== undefined && c.ronda !== desde)) return null;
  const suyo = turnoDeCombate;
  turnoDeCombate = undefined; // aquí el mensaje ya ha terminado: el asalto nuevo es nuevo para todos
  const r = ejecutar("siguiente_asalto", {}, partida);
  turnoDeCombate = suyo;
  if (r.error) return null;
  c.avisoAsalto = r.contenido;
  // Los jugadores ven por qué bajan los PV: quemaduras y estados que caducan
  const estados = r.contenido.split("\n").filter((l) => /^(🔥 .* arde:|⏱ .* ya no está|🩸 .*: la carne se le cierra|🏜 .*: la arena le entra)/.test(l.trim())).map((l) => l.trim());
  return { texto: r.contenido, avisos: [`⚔ Asalto ${c.ronda}`, ...estados] };
}

let nombresDeAcciones: Set<string> | undefined;
/** Ejecuta una acción del DM. El aviso es lo que lee la mesa: sale sin nombres internos del programa. */
export function ejecutar(nombre: string, entrada: unknown, partida: Partida): Resultado {
  const r = ejecutarConCuentas(nombre, entrada, partida);
  if (r.aviso) r.aviso = avisoLegible(r.aviso, (nombresDeAcciones ??= new Set(herramientas.map((h) => h.name)))) || null;
  return r;
}

function ejecutarConCuentas(nombre: string, entrada: unknown, partida: Partida): Resultado {
  // Quién estaba a 0 PV antes: tras la herramienta, quien cae a 0 se queda inconsciente y empieza sus salvaciones contra muerte.
  fijarPartidaActiva(partida);
  const antes = Object.fromEntries(Object.values(partida.personajes).map((p) => [p.nombre, { pv: p.pv, muerto: p.condiciones.includes("muerto") }]));
  const enEscena = criaturasEnEscena(partida);
  const segAntes = partida.reloj?.segundos;
  const faseTarasca = partida.tarasca?.fase;
  const reponer = fotoDe(partida);
  const peleaba = !!partida.combate;
  let r = ejecutarInterno(nombre, entrada, partida);
  const abierta = !r.error && peleaba ? tiempoConPeleaAbierta(partida, nombre, (partida.reloj?.segundos ?? 0) - (segAntes ?? partida.reloj?.segundos ?? 0)) : "";
  if (abierta) r = { contenido: abierta, aviso: null, error: true };
  const robada = !r.error && reglasDemonios(partida) ? Object.keys(antes).find((n) => antes[n]!.muerto && partida.personajes[n] && !partida.personajes[n]!.condiciones.includes("muerto") && almaDevorada(partida, n)) : undefined;
  if (robada && nombre !== "guardar_personaje") r = { contenido: `${robada} no puede volver: ${almaDevorada(partida, robada)} le devoró el alma. Hay que acabar antes con ese demonio.`, aviso: null, error: true };
  // Un salto de varios días no es un ayuno: cada día se come y se bebe (en un poblado, allí; fuera, de lo que llevan).
  const comidas = !r.error && segAntes !== undefined ? comerCadaDia(partida, segAntes, nombre === "tiempo" && !!(entrada as { fijar?: unknown } | null)?.fijar) : { lineas: [], falta: "" };
  if (comidas.falta) r = { contenido: comidas.falta, aviso: null, error: true };
  else if (comidas.lineas.length) { r.contenido = `${r.contenido.replace("recuerda que comer y beber corren (sustento): narra", "la comida y la bebida de esos días ya van contadas: narra")}\n${comidas.lineas.join("\n")}`; r.aviso = [r.aviso, ...comidas.lineas].filter(Boolean).join("\n"); }
  if (r.error) reponer(); // rechazada: no queda nada a medias
  else {
    // Quien cae por un camino que no lo retiró (el autómata, el agua, un veneno…) tampoco sigue en la iniciativa ni a medio robar.
    for (const j of Object.values(partida.jefes)) if (j.pv <= 0 && !j.definicion.tarasca) { const dev = retirarCaido(partida, j), t = `☠ ${j.nombre} cae y sale de escena.${dev.length ? ` Lo robado vuelve a sus dueños: ${dev.join(" ")}` : ""}`; r.contenido += `\n${t}`; r.aviso = [r.aviso, t].filter(Boolean).join("\n"); }
    anotarCaidos(partida);
  }
  registrarFases(partida, nombre); // situaciones vistas y acciones poco frecuentes usadas (fases.ts)
  if (!r.error && segAntes !== undefined && partida.reloj && partida.reloj.segundos !== segAntes) { // cambio de estación o de anomalía al avanzar el reloj
    const cal = avisosDeCalendario(partida, segAntes);
    if (cal.length) { r.contenido += `\n${cal.join("\n")}`; r.aviso = [r.aviso, ...cal].filter(Boolean).join("\n"); }
  }
  if (!r.error) { // los estados por daño caducan por RELOJ (fuera de combate y los de larga duración): aviso de los que vencen
    const entradaT = entrada as { dias?: number; asaltos?: number } | null;
    const delta = partida.reloj && segAntes !== undefined ? partida.reloj.segundos - segAntes
      : nombre === "pasar_tiempo" ? (entradaT?.dias ?? 0) * 86400 : nombre === "avanzar_asaltos" ? (entradaT?.asaltos ?? 0) * 6 : nombre === "siguiente_asalto" ? 6 : 0;
    const venc = [...(delta > 0 ? caducarEstadosFuera(partida, delta) : []), ...revisarPlazos(partida, nombre, entrada, delta, r.contenido)];
    if (venc.length) { r.contenido += `\n${venc.join("\n")}`; r.aviso = [r.aviso, ...venc].filter(Boolean).join("\n"); }
  }
  if (!r.error && nombre !== "condicion") { const pasa = caducarLibres(partida); if (pasa.length) { r.contenido += `\n${pasa.join("\n")}`; r.aviso = [r.aviso, ...pasa].filter(Boolean).join("\n"); } } // un zumbido de oídos no dura toda la partida
  if (!r.error) { const aura = revisarAura(partida); if (aura.length) { r.contenido += `\n${aura.join("\n")}`; r.aviso = [r.aviso, ...aura].filter(Boolean).join("\n"); } }
  if (!r.error) actualizarCodice(partida, enEscena); // el bestiario del grupo aprende de lo que ve y derrota
  if (!r.error) for (const [n, a] of Object.entries(antes)) { const p = partida.personajes[n]; if (p && !a.muerto && p.condiciones.includes("muerto")) anotarSuceso(partida, `☠ ${n} muere`); }
  if (r.error || nombre === "salvacion_muerte") return r;
  // El tiempo normal también corre: fuego, agua que entra, tormenta y aire de los sumergidos. Lo que ya contó su propio tiempo solo deja la marca.
  const accion = (entrada as { accion?: string } | null)?.accion;
  if (nombre === "siguiente_asalto" || (nombre === "agua" && accion === "nadar") || (nombre === "nave" && accion === "navegar")) marcarTiempo(partida);
  else {
    const paso = procesarTiempo(partida);
    if (paso.length) { r.contenido += `\n${paso.join("\n")}`; r.aviso = [r.aviso, ...paso.map((x) => x.split("\n")[0])].filter(Boolean).join("\n"); }
  }
  if (reglasHechizos(partida)) { // conjuros que duran: tiempo, concentración, sueño y vuelo
    for (const [n, a] of Object.entries(antes)) if (!a.muerto && partida.personajes[n]?.condiciones.includes("muerto") && partida.reloj) (partida.muertes ??= {})[n] = partida.reloj.segundos;
    const segundos = nombre === "siguiente_asalto" ? 6 : partida.reloj && segAntes !== undefined ? partida.reloj.segundos - segAntes : 0;
    const conj = revisarConjuros(partida, segundos, nombre === "siguiente_asalto");
    if (conj.length) { r.contenido += `\n${conj.join("\n")}`; r.aviso = [r.aviso, ...conj].filter(Boolean).join("\n"); }
  }
  if (nombre === "siguiente_asalto" && reglasMano(partida)) { const m = consumirJefa(partida); if (m.length) r.contenido += `\n${m.join("\n")}`; }
  const mundo = reglasManoMundo(partida) ? avanzarMundo(partida) : []; // golpes, carteles y rivales: al cambiar de día
  if (mundo.length) { r.contenido += `\n${mundo.join("\n")}`; r.aviso = [r.aviso, ...mundo].filter(Boolean).join("\n"); }
  if (reglasArena(partida)) { revisarArena(partida); const x = nombre === "iniciativa" && !r.error ? avisoDePelea(partida) : null; if (x) { r.contenido += `\n${x}`; r.aviso = [r.aviso, x].filter(Boolean).join("\n"); } }
  if (reglasDemonios(partida)) { const x = revisarDemonios(partida, antes, nombre === "siguiente_asalto"); if (x.dm.length) r.contenido += `\n${x.dm.join("\n")}`; if (x.publico.length) r.aviso = [r.aviso, ...x.publico].filter(Boolean).join("\n"); }
  if (reglasForma(partida)) { // Forma salvaje: PV de la forma, olvido y descanso
    const d = entrada as { tipo?: string; quienes?: string[]; dias?: number; personajes?: string[] } | null;
    const descansa = nombre === "descanso" ? { largo: d?.tipo === "largo", quienes: d?.quienes } : nombre === "pasar_tiempo" ? { largo: true, quienes: d?.personajes } : undefined;
    const segundos = nombre === "siguiente_asalto" ? 6 : partida.reloj && segAntes !== undefined ? partida.reloj.segundos - segAntes : 0;
    const formas = revisarFormas(partida, segundos, descansa);
    if (formas.length) { r.contenido += `\n${formas.join("\n")}`; r.aviso = [r.aviso, ...formas.map((x) => x.split("\n")[0])].filter(Boolean).join("\n"); }
  }
  if (reglasCinco(partida)) { const neg = revisarNegados(partida, nombre === "siguiente_asalto"); if (neg.length) { r.contenido += `\n${neg.join("\n")}`; r.aviso = [r.aviso, ...neg].filter(Boolean).join("\n"); } }
  const marcas = revisarMarcas(partida); // Marca del cazador: pasa al siguiente enemigo o caduca
  if (marcas.length) { r.contenido += `\n${marcas.join("\n")}`; r.aviso = [r.aviso, ...marcas].filter(Boolean).join("\n"); }
  const monturas = revisarMonturas(partida); // si cae la montura, el jinete cae con ella
  if (monturas.length) { r.contenido += `\n${monturas.join("\n")}`; r.aviso = [r.aviso, ...monturas.map((m) => `🐎 ${m.split("\n")[0]}`)].filter(Boolean).join("\n"); }
  sucesoDeHerramienta(partida, nombre, entrada, r.contenido, r.aviso ?? undefined); // el libro de sucesos
  const niveles = subirAutomatico(partida); // quien tiene los PX del siguiente nivel sube solo
  if (niveles.length) { r.contenido += `\n${niveles.join("\n")}`; r.aviso = [r.aviso, ...niveles.map((n) => n.split("\n")[0])].filter(Boolean).join("\n"); }
  const mal = procesarEnfermedades(partida); // el reloj hace avanzar las enfermedades
  if (mal.length) { r.contenido += `\n${mal.join("\n")}`; r.aviso = [r.aviso, ...mal.map((m) => `🤒 ${m}`)].filter(Boolean).join("\n"); }
  const hambre = revisarSustento(partida); // el reloj puede haber pasado de la hora de comer o beber
  if (hambre.length) { r.contenido += `\n${hambre.join("\n")}`; r.aviso = [r.aviso, ...hambre.map((h) => `🍖 ${h}`)].filter(Boolean).join("\n"); }
  const libres = [...resolverSegador(partida, antes), ...resolverSubSegador(partida, antes, nombre), ...liberarSiMuere(partida)]; // Segador: cierra la acción; uno muerto libera las almas que sostenía
  if (libres.length) { r.contenido += `\n${libres.join("\n")}`; r.aviso = [r.aviso, ...libres].filter(Boolean).join("\n"); }
  const fuerza = revisarFuerza(partida); // Fuerza mermada: avisos, desmayo y despertar (solo con `reglas_fuerza`)
  if (fuerza.length) { r.contenido += `\n${fuerza.join("\n")}`; r.aviso = [r.aviso, ...fuerza].filter(Boolean).join("\n"); }
  // La Tarasca: regenera cada asalto, avisa si cae o muere y camina con el reloj.
  const regen = nombre === "siguiente_asalto" ? regenerar(partida) : [];
  const cambio = avisoDeFase(partida, faseTarasca);
  const camino = procesarTarasca(partida);
  if (regen.length || cambio || camino.length) {
    r.contenido += `\n${[...regen, ...(cambio ? [cambio.publico, cambio.dm] : []), ...camino].join("\n")}`;
    r.aviso = [r.aviso, ...regen, ...(cambio ? [cambio.publico] : []), ...camino].filter(Boolean).join("\n") || r.aviso;
  }
  const avisos = revisarCaidas(partida, antes);
  if (!avisos.length) return r;
  return { ...r, contenido: `${r.contenido}\n${avisos.join("\n")}`, aviso: [r.aviso, ...avisos.map((a) => a.split(/\.\s/)[0].replace(/\.?$/, "."))].filter(Boolean).join("\n") };
}

function iniciativaDeSiempre() {
  const item = esquemas.iniciativa.shape.pnj.unwrap().element;
  const viejo = item.omit({ clase: true, raza: true, rango: true, nivel: true }).extend({ bono_ataque: z.number().int(), ca: z.number().int() });
  return esquemas.iniciativa.extend({ pnj: z.array(viejo).optional() });
}

/** Mano Vacía: lo que viene de los dioses no responde en la Sala Sin Cielo ni a quien la Primera Mano apagó. */
const ACCIONES_DIVINAS = ["lanzar_hechizo", "imposicion_manos", "guadana", "descarga", "sellar_alma", "liberar_alma", "hablar_con_muertos", "invocacion"];
function exigirDivino(partida: Partida, nombre: string, entrada: unknown): void {
  const d = entrada as { quien?: string; lanzador?: string; accion?: string } | null;
  if (!ACCIONES_DIVINAS.includes(nombre) || d?.accion === "ver" || d?.accion === "despedir") return;
  const q = Object.values(partida.personajes).find((x) => [x.nombre, x.jugador].some((n) => n && n.toLowerCase() === String(d?.quien ?? d?.lanzador ?? "").toLowerCase()));
  if (q && esDivino(q) && (q.en_sala || q.condiciones.includes("apagado"))) throw new Error(`Eso no le responde a ${q.nombre}: ${q.en_sala ? "en la Sala Sin Cielo no hay magia divina" : "la Primera Mano le apagó lo divino (hasta un descanso largo)"}.`);
}

/** Los objetivos de un hechizo cuando alguno no es un personaje: sus nombres. Vacío si es un personaje (o si nadie se llama así: que lo diga `buscar`). */
function objetivosAjenos(partida: Partida, texto: string): string[] {
  const uno = (n: string) => { try { return localizarCombatiente(partida, n); } catch { return undefined; } };
  const solo = uno(texto);
  const l = solo ? [solo] : texto.split(/\s*,\s*|\s+y\s+/).filter(Boolean).map(uno);
  return l.every((c) => c) && l.some((c) => c!.tipo !== "pj") ? l.map((c) => c!.nombre) : [];
}

/** El último vial descontado por usar_vial: si en el mismo turno el DM lo quita además a mano, no se descuenta dos veces. */
let vialRecien: { partida: Partida; vial: string; paso: number } | null = null;
const sinCantidad = (t: string) => t.replace(/\s*(?:\(\s*x?\s*\d+\s*\)|[x×]\s*\d+)\s*$/i, "").trim().toLowerCase();
/** quitar_objetos: el nombre tal cual quita la línea entera; sin la cantidad («Sangre de Santo» de «Sangre de Santo (x3)») gasta una, y con otra menor («(x2)»), esas. */
function quitarObjeto(partida: Partida, p: Personaje, o: string, cambia: boolean): { quitado?: string; nota?: string } {
  const v = vialRecien;
  if (v && !cambia && v.partida === partida && v.paso === (partida.secuencia?.total ?? 0) && sinCantidad(o) === v.vial) {
    vialRecien = null;
    return { nota: `${o} no se quita otra vez: usar_vial ya la descontó de quien la llevaba.` };
  }
  const i = p.inventario.findIndex((x) => x.toLowerCase() === o.trim().toLowerCase());
  if (i >= 0) { p.inventario.splice(i, 1); return { quitado: o }; }
  const j = p.inventario.findIndex((x) => sinCantidad(x) === sinCantidad(o));
  if (j < 0) return { nota: `${p.nombre} no lleva «${o}»: no se ha quitado nada. Usa el nombre exacto de su inventario.` };
  const base = p.inventario[j]!, cuantas = Number(/(\d+)\s*\)?\s*$/.exec(o.slice(sinCantidad(o).length))?.[1] ?? 1);
  let hechas = 0;
  while (hechas < cuantas && p.inventario[j] && sinCantidad(p.inventario[j]!) === sinCantidad(base)) { gastarEn(p, j); hechas++; }
  return { quitado: `${sinCantidad(base) === base.toLowerCase() ? base : base.replace(/\s*(?:\(\s*x?\s*\d+\s*\)|[x×]\s*\d+)\s*$/i, "")}${hechas > 1 ? ` (x${hechas})` : ""}` };
}

function ejecutarInterno(nombre: string, entrada: unknown, partida: Partida): Resultado {
  if (!(nombre in esquemas)) return { contenido: `Herramienta desconocida: ${nombre}`, aviso: null, error: true };
  // Sin enemigos con oficio, iniciativa valida con el esquema de siempre (mismo error, byte a byte).
  const esquema: z.ZodType<unknown> = nombre === "iniciativa" && !reglasEnemigos(partida) ? iniciativaDeSiempre() : esquemas[nombre as Nombre];
  entrada = tolerar(nombre, entrada);
  const validado = esquema.safeParse(entrada);
  if (!validado.success) {
    return { contenido: `Argumentos no válidos: ${z.prettifyError(validado.error).replace(/Invalid input: expected (\w+), received undefined/g, "falta ($1)").replace(/, received undefined/g, "")}`, aviso: null, error: true };
  }

  try {
    if (reglasMano(partida)) exigirDivino(partida, nombre, entrada);
    const pjs = Object.values(partida.personajes);
    if (pjs.some((x) => x.negado && x.clase !== SIN_CLASE)) { // El Cirujano: sin acciones de clase, y golpes y salvaciones sin sus rasgos
      const d = entrada as { quien?: string; lanzador?: string; accion?: string };
      exigirSinNegar(pjs.find((x) => [x.nombre, x.jugador].some((n) => n && n.toLowerCase() === String(d.quien ?? d.lanzador ?? "").toLowerCase())), nombre, d.accion);
      if (["atacar", "reaccion", "habilidad_criatura", "accion_combate", "maniobra"].includes(nombre)) return sinPoderes(pjs, () => ejecutarInterno(nombre, entrada, partida));
    }
    const entran = partida.combate && ["atacar", "maniobra", "lanzar_hechizo"].includes(nombre) ? meterEnLaPelea(partida, nombre, validado.data as never) : "";
    if (entran) {
      const r = ejecutarInterno(nombre, entrada, partida);
      if (r.error) sacarDeLaPelea(partida, entran);
      return { ...r, ...(r.error ? {} : { contenido: `${entran.texto}\n${r.contenido}`, aviso: [`⏳ ${entran.texto.split("\n")[0]}`, r.aviso].filter(Boolean).join("\n") }) };
    }
    switch (nombre as Nombre) {
      case "tirar_dados": {
        const e = validado.data as z.infer<typeof esquemas.tirar_dados>;
        exigirExplosivoEnAtacar(partida, e.motivo ?? "");
        if (pareceUnaPrueba(partida, e.expresion, e.motivo))
          throw new Error("Esto es una prueba de característica, habilidad o salvación de un personaje: hazla con la herramienta prueba (aplica su característica y competencia y comprueba que la habilidad corresponde). tirar_dados es para dados sueltos (daño, tablas, azar).");
        const t = tirar(e.expresion, e.modo ?? "normal");
        // Si la tirada es de un personaje, se le recuerda al DM su competencia real (con el don arcano), por si suma a mano.
        const motivoN = (e.motivo ?? "").toLowerCase();
        const quien = Object.values(partida.personajes).find((p) => [p.nombre, p.jugador].some((n) => n && n.length > 1 && motivoN.includes(n.toLowerCase())));
        const recordatorio = quien && /^\s*\d*d20/i.test(e.expresion) ? `Competencia de ${quien.nombre}: ${signo(competencia(quien))}${quien.don === "fisico" ? " (incluye el don arcano físico)" : ""}. Si esto es una prueba, ataque o salvación suya, usa prueba, atacar o lanzar: la aplican solas.` : undefined;
        const linea = describir(t);
        const modo = e.modo && e.modo !== "normal" ? ` con ${e.modo}` : "";
        return {
          contenido: JSON.stringify({ ...t, motivo: e.motivo, ...(recordatorio ? { recordatorio } : {}) }),
          aviso: e.oculta ? "🎲 (el DM tira en secreto…)" : `🎲 ${e.motivo}${modo} → ${linea}`,
        };
      }
      case "guardar_personaje": {
        const e = validado.data as z.infer<typeof esquemas.guardar_personaje>;
        const previo = partida.personajes[e.nombre];
        // Un personaje NUEVO (o el que sustituye a uno muerto) necesita su tirada del don, hecha ANTES por el DM; cambiar de clase o volver a guardar la ficha no tira nada.
        const nuevoPj = !previo || previo.condiciones.includes("muerto");
        const nuevoEnClase = nuevoPj || previo.clase !== e.clase; // volver a guardar la ficha de siempre no vuelve a comprobar el linaje
        const jugadorDon = e.jugador ?? e.nombre;
        let tipoDon: "fisico" | "magico" | "ninguno" = !nuevoPj && previo ? previo.don ?? "ninguno" : "ninguno";
        let tiradaDon = "";
        let consumirDon: (() => void) | undefined;
        let avisoDon = "";
        // Draconiano: sin don mágico, no hay Hechicero (la clase se abre como rechazo aunque tenga linaje noble o rico).
        if (e.clase === "Hechicero" && esDraconiano(e)) throw new Error(`${e.nombre} no puede ser Hechicero: ${SIN_DON_DRACONIANO} Elige otra clase.`);
        if (e.raza === "Humano del Faro" && e.habilidad_extra) e.habilidad_extra = clave(e.habilidad_extra); // si no existe, se rechaza con la lista (guardada mal, la ficha no se podía mostrar y con ella la partida)
        if (e.pericias) { const mal = errorPericias(e, e.pericias); if (mal) throw new Error(`${e.nombre}: ${mal}`); }
        if (e.clase === CLASE_CANTOR && esDraconiano(e)) throw new Error(`${e.nombre}: ${SIN_CANTOR_DRACONIANO}`);
        if (nuevoPj) {
          if (e.don_arcano !== undefined) {
            tipoDon = e.don_arcano === true ? "magico" : e.don_arcano === false ? "ninguno" : e.don_arcano;
            if (tipoDon === "magico" && esDraconiano(e)) throw new Error(`${e.nombre}: ${SIN_DON_DRACONIANO} Quita don_arcano mágico (el físico sí vale).`);
            consumirDon = () => registrarDonForzado(partida, jugadorDon, e.nombre, tipoDon);
          } else {
            const pend = tiradaPendiente(partida, jugadorDon);
            if (!pend) throw new Error(`Antes de crear a ${e.nombre}, tira el don arcano de su personaje: tirar_don_arcano {jugador: «${jugadorDon}»}. Cada personaje nuevo tiene su propia tirada, hecha ANTES de guardar su ficha.`);
            tipoDon = pend.tipo;
            tiradaDon = pend.texto;
            if (tipoDon === "magico" && esDraconiano(e)) { tipoDon = "ninguno"; tiradaDon = `${pend.texto} → ${SIN_DON_DRACONIANO}`; avisoDon = `⚠ ${e.nombre} es Draconiano: su tirada de don MÁGICO (d20 ${pend.tirada}) no vale; queda SIN don.`; }
            consumirDon = () => consumirTirada(partida, jugadorDon, e.nombre);
          }
        }
        if (nuevoEnClase && reglasClasesNuevas(partida) && esDruida(e) && e.hechizos?.length) { // hechizos elegidos en el formulario: se comprueban ANTES de gastar el don o guardar nada
          const mal = new Set(e.hechizos.map((x) => x.toLowerCase())).size !== e.hechizos.length ? "No repitas hechizos." : errorHechizosDru({ nombre: e.nombre, nivel: e.nivel, reglas_hechizos: partida.reglas_hechizos, magia: { hechizos: [] } } as unknown as Personaje, e.hechizos);
          if (mal) throw new Error(`${mal} Corrige «hechizos»: la ficha no se ha guardado.`);
        }
        // Subespecie: solo el Tritón la tiene. Volver a guardar la ficha sin ella conserva la que tenía (más abajo).
        if (e.subespecie && e.raza !== RAZA_CON_SUBESPECIE) throw new Error(`La subespecie es solo del ${RAZA_CON_SUBESPECIE}: ${e.nombre} es ${e.raza}. Quita «subespecie».`);
        const don = tipoDon === "magico";
        // Las escuelas de hechicería solo admiten a nobles y ricos; el don arcano lo incluye por fuerza mayor.
        if (e.clase === "Hechicero" && nuevoEnClase && !don && e.linaje !== "noble" && e.linaje !== "rico")
          throw new Error(`Solo los nobles o los ricos entran en las escuelas de hechicería, y ${e.nombre} no nació con el don arcano (${tiradaDon || "sin don"}). Indica linaje «noble» o «rico» en su trasfondo, o cambia de clase: sin dinero ni título no hay escuela.`);
        const p: Personaje = normalizar({
          ...e,
          pv: e.pv ?? (previo ? Math.min(previo.pv, e.pv_max) : e.pv_max), // volver a guardar una ficha no cura
          inventario: e.inventario ?? [],
          oro: e.oro ?? 0,
          condiciones: previo?.condiciones ?? [],
          px: previo?.px,
          rasgos: previo?.rasgos,
          muerte: previo?.muerte,
          notas: e.notas ?? "",
          trasfondo: undefined, // trasfondo y ganchos: solo con `reglas_trasfondo` (más abajo); sin el interruptor no se guardan
          ganchos: undefined,
          heridas: partida.personajes[e.nombre]?.heridas ?? [],
          secuelas: partida.personajes[e.nombre]?.secuelas ?? [],
          ceniza: partida.personajes[e.nombre]?.ceniza ?? 0,
          ceniza_fija: partida.personajes[e.nombre]?.ceniza_fija,
          furia: partida.personajes[e.nombre]?.furia,
          dosis: partida.personajes[e.nombre]?.dosis ?? { curacion: 0, sueno: 0 },
          robado: partida.personajes[e.nombre]?.robado ?? {},
          magia: !nuevoEnClase && previo?.magia ? previo.magia : magiaInicial(e.clase, e.escuelas_magia, don, e.tipos_magia),
          don: tipoDon === "ninguno" ? undefined : tipoDon,
        });
        // Volver a guardar la ficha conserva el estado propio de cada clase (sellos, Deuda, juramento, usos, dardos…).
        if (!nuevoEnClase && previo) {
          const q = previo as unknown as Record<string, unknown>, n = p as unknown as Record<string, unknown>;
          for (const k of ["en_sala", "sin_furia", "forma", "forma_seg", "dano_forma", "armadura_mago", "respira_conjuro", "sellos", "almas", "deuda", "invocaciones", "pielHueso", "pv_temp", "avatar", "siega", "guardia", "quema_golpe", "quema_salv", "indomito_listo", "curadas", "libres", "salv_fallida", "marca_caza", "tactica", "negado", "marca", "traspasado", "gastados", "dardos", "presa", "kit_usos", "anestesia", "sustento", "idiomas", "enfermedades", "aislado", "dotes", "dote_humano", "habilidad_extra", "luna", "montura", "sumergido", "nave", "juramento", "papeles", "muestras", "mascota", "artes", "genero", "manos", "estilo", "leyenda", "mariscal", "veterania", "subespecie", "runas_forja", "tatuajes", "pv_runa", "cestos", "subclase", "subclase_elemento", "votos", "erudito_arco", "pericias", "inspiracion", "himno", "cancion", "infusiones", "planos", "automata", "torreta", "competencias_art", "pericias_art"]) if (q[k] !== undefined && n[k] === undefined) n[k] = q[k];
        }
        { const rv = nuevoPj ? partida.reglas_armadura : previo?.reglas_armadura; if (rv) p.reglas_armadura = rv; else delete p.reglas_armadura; } // reforma de armaduras: el personaje hereda el interruptor de SU partida al crearse; una partida antigua (sin él) nunca lo recibe
        { const rc = nuevoPj ? partida.reglas_clases : previo?.reglas_clases; if (rc) p.reglas_clases = rc; else delete p.reglas_clases; } // mejoras de Artificiero y Druida: igual, el personaje hereda el interruptor de SU partida al crearse
        { const rs = nuevoPj ? partida.reglas_subclases : previo?.reglas_subclases; if (rs) p.reglas_subclases = rs; else delete p.reglas_subclases; } // subclases del Flagelante: igual, el personaje hereda el interruptor de SU partida al crearse
        { const rg = nuevoPj ? partida.reglas_segador : previo?.reglas_segador; if (rg) p.reglas_segador = rg; else delete p.reglas_segador; } // Segador: igual, el personaje hereda el interruptor de SU partida al crearse
        { const rf = nuevoPj ? partida.reglas_fuerza : previo?.reglas_fuerza; if (rf) p.reglas_fuerza = rf; else delete p.reglas_fuerza; }
        { const rm = nuevoPj ? partida.reglas_forma : previo?.reglas_forma; if (rm) p.reglas_forma = rm; else delete p.reglas_forma; } // Forma salvaje: hereda el interruptor de SU partida
        { const rh = nuevoPj ? partida.reglas_hechizos : previo?.reglas_hechizos; if (rh) { p.reglas_hechizos = rh; sincronizarGrimorio(p); } else delete p.reglas_hechizos; } // hechizos nuevos: hereda el interruptor de SU partida // Fuerza mermada: igual, el personaje hereda el interruptor de SU partida al crearse
        if (!nuevoPj && previo) {
          for (const k of ["mermada", "sangre_asaltos", "debil_activo", "debil_marca", "merma_vista", "drena_marca"] as const) if (previo[k] !== undefined) (p as unknown as Record<string, unknown>)[k] = previo[k];
          if (mermaFue(previo) && p.atributos.fue === valor(previo, "fue")) p.atributos = { ...p.atributos, fue: previo.atributos.fue }; // quien copia la FUE mermada de la ficha no la convierte en base
        }
        { const rr = nuevoPj ? partida.reglas_razas : previo?.reglas_razas; if (rr) p.reglas_razas = rr; else delete p.reglas_razas; } // reglas de raza nuevas: igual, el personaje hereda el interruptor de SU partida al crearse
        let txt_trasfondo = "";
        delete p.trasfondo; delete p.ganchos;
        if (reglasTrasfondo(partida)) { // el DM arma tramas con el trasfondo (trasfondo.ts): interno, solo en el retorno y en el estado del DM
          const heredado = previo && !previo.condiciones.includes("muerto") ? previo : undefined;
          const t0 = e.trasfondo ?? heredado?.trasfondo;
          if (t0) guardarTrasfondo(p, t0);
          if (heredado?.ganchos?.length) p.ganchos = heredado.ganchos.map((g) => ({ ...g }));
          const log = e.ganchos?.length ? anadirGanchos(p, e.ganchos) : [];
          if (nuevoPj && (!p.trasfondo || (p.ganchos?.length ?? 0) < 2)) log.push(`🧵 Trasfondo y ganchos (interno, no lo muestres): ${p.trasfondo ? "" : "guarda el trasfondo del jugador (guardar_personaje {trasfondo}) y "}extrae 2-3 ganchos concretos de su historia (persona, deuda, enemigo, secreto, meta o lugar) con trama {ganchos: {accion: añadir, quien: «${p.nombre}», texto, tipo}}. Si es vago, pídele UN gancho (no un secreto vital).`);
          txt_trasfondo = log.length ? `\n${log.join("\n")}` : "";
        }
        if (p.tatuajes?.length || p.pv_runa) { if (p.pv_runa && previo && p.pv_max !== previo.pv_max) delete p.pv_runa; ajustarPvRuna(p); } // Corazón de Haema: el pv_max nuevo es el base y el tatuaje se suma encima
        p.pv = Math.min(p.pv, p.pv_max); // los PV no pasan del máximo
        partida.personajes[p.nombre] = p;
        consumirDon?.();
        if (nuevoEnClase && reglasClasesNuevas(p) && p.magia) { // paquete inicial de las partidas nuevas: el Artificiero lo recibe fijo; el Druida, lo que eligió en el formulario
          if (esArtificiero(p)) { p.magia.hechizos = [...PAQUETE_ARTIFICIERO]; ajustarMagiaArtificiero(p); }
          else if (esDruida(p) && e.hechizos?.length) { p.magia.hechizos = e.hechizos.map((x) => hechizoDru(x, p)!.nombre); ajustarMagiaDruida(p); }
        }
        p.idiomas = nuevoPj ? idiomasIniciales(p, e.idiomas).idiomas : previo?.idiomas ?? idiomasIniciales(p).idiomas;
        delete (p as unknown as Record<string, unknown>).dote;
        delete (p as unknown as Record<string, unknown>).opcion_dote;
        let dote_txt = "";
        if (p.raza !== RAZA_CON_SUBESPECIE) delete p.subespecie;
        else if (nuevoPj && !p.subespecie) dote_txt += `\n🐟 Tritón de las Mareas sin subespecie: el formulario la pide (tiburon, raya, pez_espada, anguila, orca o pez_linterna). Pregunta al jugador cuál y guárdala volviendo a guardar la ficha con subespecie; no cambia los atributos.`;
        if (p.raza === "Humano del Faro" && e.habilidad_extra) p.habilidad_extra = e.habilidad_extra;
        if (nuevoPj && p.raza === "Humano del Faro" && !p.habilidad_extra) dote_txt += `\n🎓 Humano del Faro: tiene UNA competencia de habilidad adicional. Pregunta al jugador cuál y guárdala volviendo a guardar la ficha con habilidad_extra (percepcion, sigilo, persuasion…).`;
        if (nuevoEnClase && p.raza === "Humano del Faro" && !previo?.dote_humano) {
          if (e.dote) {
            try { dote_txt = `\n🎓 ${tomarDote(p, e.dote, e.opcion_dote)}`; p.dote_humano = p.dotes![p.dotes!.length - 1]; }
            catch (err) { dote_txt = `\n⚠ ${(err as Error).message} Elige otra con dote {accion: elegir, quien: «${p.nombre}», dote}.`; }
          } else dote_txt = `\n🎓 Humano del Faro: tiene una dote GRATIS. Pregunta al jugador cuál quiere (dote {accion: lista}) y guárdala con dote {accion: elegir, quien: «${p.nombre}», dote}.`;
        }
        if (e.clase === "Hechicero" && p.magia && nuevoEnClase) p.magia.origen = don && e.linaje !== "noble" && e.linaje !== "rico" ? "don" : (e.linaje as "noble" | "rico");
        ajustarMaestriaHechicero(p); // un Hechicero de nivel alto ya tiene la maestría de su nivel
        if (avisoDon) dote_txt += `\n${avisoDon}`;
        const don_txt = tipoDon === "fisico"
          ? `\n💪 ${tiradaDon || "Don arcano físico."} Nació con un cuerpo prodigioso: competencia +1 y FUE, DES y CON pueden llegar a 28. Revélalo en la historia de forma memorable.`
          : tipoDon === "magico"
            ? `\n✨ ${tiradaDon || "Don arcano mágico."} Nació con talento para la magia${e.clase === "Hechicero" ? " (domina todos los tipos)" : " de su estilo"}: revélalo en la historia de forma memorable.${e.clase === "Mercenario del Cuervo" ? " Pero es un Mercenario, la clase más corriente: su don dormirá hasta que suba de nivel." : ""}`
            : tiradaDon ? `\n· ${tiradaDon}` : "";
        return { contenido: `Ficha guardada:\n${fichaTexto(p)}${don_txt}${dote_txt}${txt_trasfondo}`, aviso: `📜 Ficha guardada:\n${fichaTexto(p)}${don_txt}${dote_txt}` };
      }
      case "modificar_personaje": {
        let e = validado.data as z.infer<typeof esquemas.modificar_personaje>;
        const p = buscar(partida, e.nombre);
        if (lanzados.has(p.nombre)) e = sinQuitarExplosivos(e);
        const cambios: string[] = [];
        let avisoEstadoMod = "";
        const lineasEstadoMod: string[] = [];
        if (e.pv_max !== undefined) { p.pv_max = e.pv_max; p.pv = Math.min(p.pv, p.pv_max); } // bajar el máximo no deja los PV por encima
        if (e.nivel !== undefined) {
          p.nivel = e.nivel;
          cambios.push(`nivel ${p.nivel}`);
          const nm = ajustarMaestriaHechicero(p);
          if (nm) cambios.push(`maestría ${nm}`);
        }
        if (e.subclase !== undefined) cambios.push(p.clase === "Segador" ? elegirSubSegador(p, e.subclase) : elegirSubclase(p, e.subclase, e.elemento)); // subclase del Flagelante (reglas_subclases) o del Segador (reglas_segador 2)
        const vestia = loPuesto(p); // antes de tocar el inventario
        if (e.veterania !== undefined) {
          p.veterania = e.veterania;
          cambios.push(`veteranía: ${p.veterania}`);
        }
        if (e.pv_cambio) {
          let cambio = e.pv_cambio, nota = "";
          if (cambio < 0) { const r = aplicarDanoAPersonaje(p, -cambio, e.tipo_dano); const ab = absorberFusion(p, r.final), at = absorberTemporales(p, ab.resto); cambio = -at.resto; nota = notaDano(r.detalle) + (ab.texto ? ` ${ab.texto}` : "") + (at.texto ? ` ${at.texto}` : ""); } // Artificiero fusionado: el autómata recibe el daño primero
          p.pv = Math.max(0, Math.min(p.pv_max, p.pv + cambio)); // el tope es pv_max
          cambios.push(`${cambio > 0 ? "+" : ""}${cambio} PV (${p.pv}/${p.pv_max})${nota}`);
          // El daño elemental narrado por el DM da estado igual que sobre una criatura (salvación; sin_estado: true lo evita)
          if (cambio < 0 && e.tipo_dano && !e.sin_estado) {
            const est = estadoPorDano({ partida, objetivo: localizarCombatiente(partida, p.nombre), tipo: e.tipo_dano, final: -cambio, cd: e.cd_estado, atributo: e.atributo });
            lineasEstadoMod.push(...est.lineas);
            if (est.aviso) avisoEstadoMod = est.aviso;
          }
        }
        if (e.oro_cambio) {
          p.oro = Math.max(0, p.oro + e.oro_cambio);
          cambios.push(`${e.oro_cambio > 0 ? "+" : ""}${e.oro_cambio} oro`);
          if (e.oro_cambio > 0) lineasEstadoMod.push(...ecoVoto(p, { tipo: "oro" })); // voto de Pobreza: el eco avisa si se pasa del tope
          if (e.oro_cambio > 0 && partida.botinPendiente) partida.botinPendiente.oro = Math.max(0, partida.botinPendiente.oro - e.oro_cambio); // lo sugerido ya está aplicado: sin doble conteo
        }
        for (const dicho of e.agregar_objetos ?? []) {
          const o = conSuEtiqueta(partida, dicho);
          if (partida.botinPendiente) partida.botinPendiente.objetos = partida.botinPendiente.objetos.filter((x) => x.toLowerCase() !== o.toLowerCase());
          p.inventario.push(o);
          cambios.push(`+ ${o}`);
        }
        for (const o of e.quitar_objetos ?? []) {
          const q = quitarObjeto(partida, p, o, !!e.agregar_objetos?.length);
          if (q.quitado) cambios.push(`- ${q.quitado}`);
          if (q.nota) lineasEstadoMod.push(q.nota);
        }
        { const v = vestir(p, e, vestia, dichoPor(p, contextoTurno)); if (v) cambios.push(v); } // lo puesto y su CA siguen al cambio
        for (const c of e.agregar_condiciones ?? []) {
          if (agregarCondicion(p.condiciones, c) && reconocer(c)?.id === "quemado") registrarEstado(partida, { nombre: p.nombre, id: "quemado", texto: c, tipo: "fuego", asaltos: 3 }); // el quemado puesto a mano también arde y caduca
          anotarLibre(partida, p, c);
        }
        if (e.quitar_condiciones) p.condiciones = p.condiciones.filter((c) => !e.quitar_condiciones!.some((q) => c === q || mismaCondicion(c, q) || c.toLowerCase().startsWith(q.toLowerCase())));
        for (const x of e.agregar_secuelas ?? []) p.secuelas.push(x);
        if (e.quitar_secuelas) p.secuelas = p.secuelas.filter((x) => !e.quitar_secuelas!.includes(x));
        if (e.ceniza_cambio) {
          p.ceniza = Math.max(p.ceniza_fija ?? 0, p.ceniza + e.ceniza_cambio); // las marcas de la furia no se quitan
          cambios.push(`Ceniza ${p.ceniza}`);
        }
        if (e.maestria) {
          if (p.magia.maestria === "profano" && e.maestria !== "profano") despertarMagia(p.clase, p.magia);
          if (p.clase === "Hechicero" && e.maestria === "ascendido" && !p.magia.don) throw new Error(`${p.nombre} no tiene el don arcano: sin él no pasa de archimago.`);
          p.magia.maestria = e.maestria;
          cambios.push(`maestría ${e.maestria}`);
        }
        for (const x of e.agregar_escuelas ?? []) if (!p.magia.escuelas.includes(x)) p.magia.escuelas.push(x);
        if (esArtificiero(p) && e.agregar_hechizos?.length) { // Magia de apoyo: lista cerrada y el cupo de su nivel
          const mal = errorHechizosArt(p, e.agregar_hechizos);
          if (mal) throw new Error(mal);
        }
        if (esDruida(p) && e.agregar_hechizos?.length) { // Magia elemental media: lista cerrada y el cupo de su nivel
          const mal = errorHechizosDru(p, e.agregar_hechizos);
          if (mal) throw new Error(mal);
          if (p.magia.maestria === "profano") p.magia.maestria = "adepto";
        }
        if (p.clase === CLASE_CANTOR && e.agregar_hechizos?.length) { // Secretos mágicos: solo su lista cerrada y los que le da su nivel
          const mal = errorSecretos(p, e.agregar_hechizos);
          if (mal) throw new Error(mal);
          if (p.magia.maestria === "profano") p.magia.maestria = "iniciado";
        }
        for (const x of e.agregar_hechizos ?? []) if (!p.magia.hechizos.includes(x)) {
          p.magia.hechizos.push(p.clase === CLASE_CANTOR ? secretoDe(x, p)!.nombre : esArtificiero(p) ? hechizoArt(x, p)!.nombre : esDruida(p) ? hechizoDru(x, p)!.nombre : x);
          cambios.push(`aprende ${x}`);
        }
        if (p.clase === CLASE_CANTOR) ajustarMagiaCantor(p);
        if (esArtificiero(p)) ajustarMagiaArtificiero(p);
        if (esDruida(p)) ajustarMagiaDruida(p);
        if (e.pericias) {
          const mal = errorPericias(p, e.pericias);
          if (mal) throw new Error(`${p.nombre}: ${mal}`);
          p.pericias = [...e.pericias];
          cambios.push(`pericias: ${e.pericias.join(", ")}`);
        }
        const textoVoto = e.voto ? accionVoto(partida, p.nombre, e.voto) : ""; // votos vinculantes (reglas_votos): sellar, romper, expiar, disolver (tras objetos y oro del mismo cambio)
        if (e.notas !== undefined) p.notas = e.notas;
        if (partida.botinPendiente && !partida.botinPendiente.oro && !partida.botinPendiente.objetos.length) delete partida.botinPendiente;
        if (p.pv === 0) cambios.push("¡a 0 PV! (inconsciente)");
        { const fa = furiaPorArmadura(p); if (fa) { lineasEstadoMod.push(fa); avisoEstadoMod = [avisoEstadoMod, fa].filter(Boolean).join("\n"); } } // se puso una armadura de CA > 14 en plena furia: la furia termina
        return {
          contenido: `Ficha actualizada:\n${fichaTexto(p)}${lineasEstadoMod.length ? `\n${lineasEstadoMod.join("\n")}` : ""}${textoVoto ? `\n${textoVoto}` : ""}`,
          aviso: [cambios.length ? `✏️  ${p.nombre}: ${cambios.join(" · ")}` : "", avisoEstadoMod, textoVoto ? `⛓ ${textoVoto.split("\n")[0]}` : ""].filter(Boolean).join("\n") || null,
        };
      }
      case "anotar_herida": {
        const e = validado.data as z.infer<typeof esquemas.anotar_herida>;
        const p = buscar(partida, e.nombre);
        if (e.quitar) {
          const h = quitarNota(p, e.quitar);
          if (!h) throw new Error(`${p.nombre} no tiene la nota ${e.quitar}. Notas: ${p.heridas.map((x) => x.id).join(", ") || "ninguna"}.`);
          return { contenido: `Nota ${h.id} borrada de ${p.nombre}.`, aviso: null };
        }
        if (!e.texto) throw new Error("Pasa texto: lo que se anota (lugar y descripción) o quitar con el id de la nota.");
        if (contextoTurno && !partida.combate && !citaValida(e.cita)) {
          throw new Error(`No anotes heridas por tu cuenta: sin combate, una herida solo nace de lo que han hecho los jugadores en este turno. Pasa en cita la frase literal de su acción que la provoca. Acciones de este turno: ${listaAcciones()}.`);
        }
        const h = anotarNota(p, e.texto, e.fecha);
        return { contenido: `${p.nombre}: herida anotada (solo lectura, sin efecto en el juego) ${h.id}: ${h.texto}${h.fecha ? ` (${h.fecha})` : ""}.`, aviso: `🩸 ${p.nombre}: ${h.texto}` };
      }
      case "detener_hemorragia": {
        const e = validado.data as z.infer<typeof esquemas.detener_hemorragia>;
        const p = buscar(partida, e.paciente);
        if (!sangra(p)) throw new Error(`${p.nombre} no sangra.`);
        const sanador = Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === e.sanador.toLowerCase());
        if (sanador) {
          const quieto = motivoNoActua(sanador);
          if (quieto) throw new Error(`${quieto}: no puede atender a nadie.`);
          if (esBarberoC(sanador)) exigirLibre(sanador, "Cirugía");
        }
        const barbero = !!sanador && esBarberoC(sanador);
        if (e.metodo === "vendaje") {
          if (barbero && usosKit(sanador!) <= 0) throw new Error("El kit de sanador se ha quedado sin usos: repónlo antes de vendar con él.");
          if (sanador && !barbero && !sanador.inventario.some((x) => /kit de sanador|venda|vendaje/i.test(x))) throw new Error(`${sanador.nombre} no lleva kit de sanador ni vendas en el inventario.`);
        } else if (e.bono_medicina === undefined) throw new Error("Pasa bono_medicina: el bonificador de Sabiduría (Medicina) de quien trata.");
        const r = detenerHemorragia(p, { ...e, sanador, nombre_sanador: e.sanador, barbero, gastar_mano_firme: sanador ? () => gastarManoFirme(partida, sanador) : undefined });
        if (e.metodo === "vendaje" && barbero && r.hecho) gastarKit(sanador!); // el vendaje gasta un uso del kit; el DM descuenta el de los demás
        const recuerdo = e.metodo === "vendaje" && !barbero && r.hecho ? "\n(Recuerda gastar 1 uso del kit de sanador o unas vendas con modificar_personaje.)" : "";
        return { contenido: `${r.texto}${recuerdo}\n\nFicha actual:\n${fichaTexto(p)}`, aviso: `🩹 ${r.texto}` };
      }
      case "pasar_tiempo": {
        const e = validado.data as z.infer<typeof esquemas.pasar_tiempo>;
        if (contextoTurno) exigirCitaDeSalto(e.cita, `${e.dias} día(s)`);
        const ps = e.personajes?.length ? e.personajes.map((n) => buscar(partida, n)) : Object.values(partida.personajes);
        const furias = terminarTodas(partida, "se apaga con el paso del tiempo");
        const diaIni = partida.reloj ? Math.floor(partida.reloj.segundos / 86400) : undefined;
        for (const p of ps) descansar(p, e.dias, e.calidad);
        avanzarSiHay(partida, e.dias * 86400);
        const otros = Object.values(partida.personajes).filter((p) => !ps.includes(p)).length;
        const aviso = [
          ...(contextoTurno ? [avisoSustento(`${e.dias} día(s)`)] : []),
          ...(e.personajes?.length && otros ? [`Ojo: el reloj del mundo avanza para todos (${otros} personajes no descansan y sufren hambre y sed).`] : []),
        ];
        const texto = [...furias, ...ps.map((p) => `## ${p.nombre}\n${[pasarTiempo(p, e.dias, e.calidad, p.largo_dia !== undefined && p.largo_dia === diaIni ? 1 : 0), ...(p.condiciones.includes("muerto") ? [] : cerrarLoPasado(partida, p, e.dias >= 1 && e.calidad !== "esfuerzo"))].join("\n")}`), ...aviso].join("\n\n");
        return { contenido: texto, aviso: `⏳ ${e.dias} día(s), ${e.calidad}\n${texto}` };
      }
      case "avanzar_asaltos": {
        const e = validado.data as z.infer<typeof esquemas.avanzar_asaltos>;
        const ps = e.personajes?.length ? e.personajes.map((n) => buscar(partida, n)) : Object.values(partida.personajes).filter((p) => sangra(p));
        for (const p of Object.values(partida.personajes)) enfriar(p, e.asaltos);
        avanzarSiHay(partida, e.asaltos * 6);
        if (!ps.length) return { contenido: "Nadie está sangrando.", aviso: null };
        const texto = ps.map((p) => sangrar(p, e.asaltos) || `${p.nombre} no sangra.`).join("\n");
        return { contenido: texto, aviso: `🩸 ${texto}` };
      }
      case "usar_vial": {
        const e = validado.data as z.infer<typeof esquemas.usar_vial>;
        const port = e.portador ? buscar(partida, e.portador) : undefined;
        if (port?.forma) throw new Error(`${port.nombre} es ${port.forma.nombre.toLowerCase()}: su equipo está fundido con la forma. Que vuelva antes, o que otro le dé un vial suyo.`);
        const i = port ? puestoDelVial(port, e.vial) : -1;
        if (port && i < 0) throw new Error(`${port.nombre} no lleva ${e.vial} en el inventario.`);
        if (port && e.vial === HIEL && e.via === "arma") { // untar: el veneno espera en el filo; atacar lo aplica solo
          const texto = untar(partida, port, e.arma);
          const de = gastarEn(port, i);
          vialRecien = { partida, vial: sinCantidad(de), paso: partida.secuencia?.total ?? 0 };
          return { contenido: `${texto} atacar pide la salvación y descuenta los golpes solo: no llames a usar_vial al herir.\n\nFicha:\n${fichaTexto(port)}`, aviso: `🧪 ${texto}` };
        }
        const receptor = e.receptor ? buscar(partida, e.receptor) : undefined;
        const supervisor = e.supervisa ? buscar(partida, e.supervisa) : undefined;
        const texto = usarVial({ ...e, receptor, supervisor, partida, portador: port });
        if (port) { vialRecien = { partida, vial: sinCantidad(gastarEn(port, i)), paso: partida.secuencia?.total ?? 0 }; }
        return { contenido: texto + (receptor ? `\n\nFicha:\n${fichaTexto(receptor)}` : ""), aviso: `🧪 ${texto}` };
      }
      case "generar_botin": {
        const e = validado.data as z.infer<typeof esquemas.generar_botin>;
        const falso = cofreFalso(partida, e as Parameters<typeof generarBotinDe>[1]); // un cofre que es un mímico (solo `reglas_criaturas` 2)
        if (falso) return { contenido: falso.texto, aviso: falso.publico };
        const b = generarBotinDe(partida, e as Parameters<typeof generarBotinDe>[1]);
        return { contenido: b.dm, aviso: b.jugadores ? `💰 ${e.origen === "compra" ? "A la venta" : "Botín"}:\n${b.jugadores}` : null };
      }
      case "buscados": {
        const e = validado.data as z.infer<typeof esquemas.buscados>;
        if (e.accion === "ver" && reglasManoMundo(partida)) publicarSiFalta(partida);
        const r = buscados(partida, e);
        const entregado = e.accion === "entregar" && reglasManoMundo(partida) ? cartelPorId(partida, e.id)?.id : undefined;
        const preso = entregado && partida.buscados?.estados[entregado] === "entregado" ? alEntregar(partida, entregado, e.estado === "vivo") : ""; // carteles de la palma
        return { contenido: preso ? `${r.texto}\n${preso}` : r.texto, aviso: r.publico };
      }
      case "crear_objeto": {
        const e = validado.data as z.infer<typeof esquemas.crear_objeto>;
        const o = crearObjeto(partida, e), ya = etiquetarLlevado(partida, e.nombre, o);
        return { contenido: `Registrado ${o.nombre}: ${o.verdad}.${ya}`, aviso: `✨ ${o.nombre}: ${o.apariencia}` };
      }
      case "examinar_objeto": {
        const e = validado.data as z.infer<typeof esquemas.examinar_objeto>;
        const o = partida.objetos[e.id.toUpperCase()];
        if (!o) throw new Error(`No hay ningún objeto ${e.id}.`);
        if (e.revelar) o.identificado = true;
        return {
          contenido: `${o.nombre} (${o.calidad}, ${o.precio} po). Verdad: ${o.verdad}. ${o.identificado ? "Los jugadores lo conocen." : "Los jugadores solo conocen: " + o.apariencia}${((l) => (l.length ? `\n¿A quién le sirve? ${l.join(" · ")}` : ""))(Object.values(partida.personajes).map((x) => juicioDeArmadura(x, o.nombre)).filter(Boolean))}`,
          aviso: e.revelar ? `🔍 ${o.nombre}: ${o.verdad}` : null,
        };
      }
      case "aparecer_criatura": {
        const e = validado.data as z.infer<typeof esquemas.aparecer_criatura>;
        if (reglasTarasca(partida) && [e.nombre, e.plantilla, e.definicion?.nombre].some(esNombreTarasca)) { // despierta (o, ya despierta y junto al grupo, sale a escena)
          const r = activaTarasca(partida) ? accionTarasca(partida, { accion: "escena" }) : despertarTarasca(partida);
          return { contenido: r.texto, aviso: r.aviso };
        }
        const def: Criatura | undefined = e.definicion ?? buscarCriatura(e.plantilla ?? e.nombre);
        if (!def) throw new Error(`"${e.plantilla ?? e.nombre}" no está en el bestiario. Si es una persona corriente no hace falta ficha: iniciativa {pnj:[{nombre, bono_ataque, ca, pv}]}. Si es una criatura nueva, pasa una definicion completa.`);
        const rep = !e.repetir && def.categoria !== "jefe" ? repetida(partida, def.nombre) : null;
        if (rep)
          throw new Error(`Llevas dos encuentros seguidos con enemigos de la familia «${rep}»: este sería el tercero. Varía: llama a encuentro (tira de verdad según región, hora y nivel y evita lo reciente). Si la trama exige repetir, vuelve a llamar con repetir=true.`);
        registrarEnemigo(partida, def.nombre);
        let texto = aparecer(partida, def, e.nombre);
        if (esAlzado(def) && enZhal(partida.mapa.lugares[partida.mapa.posicion ?? ""]?.region)) texto += `\n${avisoAlzadoEnZhal(def.nombre, e.motivo)}`; // aviso, no error: el DM puede forzarlo con un motivo narrativo
        if (def.solo_mar && !enMar(partida)) texto += `\n⚠ ${def.nombre} SOLO vive en el mar: no sale a tierra (0 m en tierra). Colócala en el agua o a pocos metros de la orilla y no la hagas perseguir a nadie tierra adentro${def.habilidades.some((h) => h.nombre === "Aliento de marea") ? " (solo el Aliento de marea llega lejos)" : ""}.`;
        // Si ya hay un combate en marcha, la criatura tira su iniciativa y entra en el orden.
        if (partida.combate) {
          try { texto += "\n" + agregarAlCombate(partida, [e.nombre]); } catch { /* sin datos suficientes para tirar: lo hará el DM con iniciativa {sumar:true} */ }
        }
        return { contenido: texto, aviso: `⚠️  ${e.nombre}${def.categoria === "jefe" ? " (JEFE)" : ""}` };
      }
      case "danar_criatura": {
        const e = validado.data as z.infer<typeof esquemas.danar_criatura>;
        const j = enEscena(partida, e.nombre);
        if (j.definicion.tarasca === "corazon" && e.cantidad > 0) exigirAlCorazon(partida, e.por);
        if (j.definicion.tarasca === "bestia" && e.cantidad > 0 && rebotado(partida, e.por)) throw new Error(`El conjuro de ${e.por} rebotó en el caparazón: no apliques su daño.`);
        let cantidad = e.cantidad;
        const dt = danarConTipo(j, cantidad, e.tipo_dano, { magico: e.magico, material: e.material }, partida.combate?.ronda ?? 0);
        if (e.tipo_dano && cantidad > 0) cantidad = dt.final;
        let texto = dt.texto;
        // Estado por tipo de daño (conjuro, trampa…): salvación del objetivo contra la CD de quien lo causa
        let avisoEst = "";
        if (e.tipo_dano && dt.final > 0 && j.pv > 0 && !e.sin_estado && !j.definicion.sinEstados) {
          let por: ReturnType<typeof localizarCombatiente> | undefined; if (e.por) { try { por = localizarCombatiente(partida, e.por); } catch { por = undefined; } }
          const est = estadoPorDano({ partida, objetivo: localizarCombatiente(partida, j.nombre), atacante: por, tipo: e.tipo_dano, final: dt.final, fuente: { magico: e.magico, material: e.material }, cd: e.cd_estado, atributo: e.atributo });
          if (est.lineas.length) texto += `\n${est.lineas.join("\n")}`;
          if (est.aviso) avisoEst = est.aviso;
        }
        // Sin tipo, el daño va «tal cual»: si la criatura tiene defensas por tipo, el DM debe pasar tipo_dano (y magico/material) para que cuenten
        if (!e.tipo_dano && e.cantidad > 0 && lineaResistencias(j.definicion)) texto += `\n(Sin tipo_dano: lo aplico como daño FINAL. ${j.nombre} tiene defensas por tipo (${lineaResistencias(j.definicion)}): si es de un conjuro, arma o trampa, pasa tipo_dano y magico/material y las aplica el programa.)`;
        const presion = presionDeDano(partida, j, cantidad, e.por); // si lleva a alguien tragado: ¿lo escupe?
        if (presion.length) texto += `\n${presion.join("\n")}`;
        const fase = e.cantidad > 0 ? avisarFases(j) : []; // jefe parlante: la fase nueva se avisa una vez (trato.ts)
        if (fase.length) texto += `\n${fase.join("\n")}`;
        let aviso = `⚔️  ${j.nombre}: ${estadoTexto(j)}${presion.length ? `\n${presion.join("\n")}` : ""}${avisoEst ? `\n${avisoEst}` : ""}${fase.length ? `\n${fase.join("\n")}` : ""}`;
        if (j.pv <= 0) {
          const devueltos = retirarCaido(partida, j);
          if (devueltos.length) {
            texto += `\nAl morir, lo robado vuelve a sus dueños:\n${devueltos.join("\n")}`;
            aviso += `\n${devueltos.join("\n")}`;
          }
        }
        return { contenido: texto, aviso };
      }
      case "habilidad_criatura": {
        const e = validado.data as z.infer<typeof esquemas.habilidad_criatura>;
        const conOficio = pnjConFicha(partida, e.criatura); // el DM la pide por aquí a veces: es lo mismo que usar_recurso
        if (conOficio) {
          const r = usarHabilidadPnj(partida, conOficio, { recurso: e.habilidad ?? e.habilidad_nueva?.nombre ?? "", objetivo: e.objetivos[0], objetivos: e.objetivos });
          return { contenido: r.texto, aviso: r.aviso };
        }
        const j = e.habilidad_nueva ? criaturaEnEscena(partida, e.criatura) : enEscena(partida, e.criatura);
        const h =
          e.habilidad_nueva ??
          j?.definicion.habilidades.find((x) => x.nombre.toLowerCase() === (e.habilidad ?? "").toLowerCase());
        if (!h) {
          const hay = j?.definicion.habilidades.map((x) => x.nombre).join(", ") || "ninguna registrada";
          throw new Error(`No encuentro esa habilidad. Habilidades de ${e.criatura}: ${hay}. Usa habilidad_nueva para improvisar.`);
        }
        if (j?.definicion.negador) { const arte = arteDelNegador(partida, j, h.nombre, e.objetivos[0] ? buscar(partida, e.objetivos[0]) : undefined); if (arte) return { contenido: arte, aviso: arte }; }
        const canta = !!(j && j.definicion.canto && esDelCanto(h.nombre)) || !!(j && j.definicion.canto && h.nombre === "Presencia aterradora");
        const devora = !!(j && j.definicion.canto && h.nombre === "Devorar");
        const victimasPnj: string[] = []; // Devorar también vale con un PNJ que no es ficha de jugador
        const objetivos0 = e.objetivos.flatMap((n) => { try { return [buscar(partida, n)]; } catch (err) { if (devora) { victimasPnj.push(n); return []; } throw err; } });
        const objetivos = j && canta ? filtrarObjetivos(partida, j, h, objetivos0).validos : objetivos0;
        const avisosCanto = j && canta ? filtrarObjetivos(partida, j, h, objetivos0).avisos : [];
        for (const o of objetivos) { const dentro = tragadoPor(o.condiciones); if (dentro && !(j && dentro.toLowerCase() === j.nombre.toLowerCase())) throw new Error(`${o.nombre} está tragado por ${dentro}: tiene cobertura total, ninguna habilidad de fuera lo alcanza.`); }
        const tragando = !!(j && j.definicion.traga && h.nombre === "Tragar");
        if (j && tragando) validarTragar(partida, j, objetivos);
        const gasto = j ? exigirHabilidadDisponible(partida, j, h, !!e.legendaria) : null; // antes de tirar nada: si se excede, se rechaza sin efecto
        const mit = j ? mitigacion(partida, j) : null;
        const esquivan = Object.entries(partida.combate?.turnos ?? {}).filter(([, t]) => t.esquiva).map(([k]) => k.toLowerCase());
        const alFallar = tragando ? (p: Personaje, log: string[]) => tragarA(partida, j!, p, log) : j && j.definicion.canto && h.nombre === "Canto de olvido" ? (p: Personaje, log: string[]) => alFallarElCanto(partida, j, p, log)
          // Caer al agua es lo mismo venga de donde venga (agua.ts): apaga a quien arde y respeta a los del agua.
          : h.condicion === "en el agua" ? (p: Personaje, log: string[]) => { log.push(...entrarEnAgua(partida, [p.nombre]).map((l) => `  ${l}`)); } : undefined;
        let texto = usarHabilidad(j, h, objetivos, mit?.cdMenos ?? 0, esquivan, alFallar, ganchoEstados(partida, j, h), (q) => bonoCobertura(coberturaFrente(partida, q, j?.nombre))) + (mit ? `\n📜 Runas: ${mit.texto}.` : "");
        if (j && j.definicion.canto && !texto.includes("Elige otra acción.")) {
          if (h.nombre === "Silencio del festín") texto += `\n${silencio(partida, j)}`;
          if (h.nombre === "Devorar") { for (const p of objetivos) texto += `\n${devorar(partida, j, p.nombre, p)}`; for (const n of victimasPnj) texto += `\n${devorar(partida, j, n)}`; }
          if (avisosCanto.length) texto += `\n${avisosCanto.join("\n")}`;
        }
        if (j && gasto && !texto.includes("Elige otra acción.")) gastarHabilidad(partida, j, gasto); // si no se recargó o está sellada, no se gasta
        if (j) registrarMagia(partida, { hechizo: h.nombre, lanzador: j.nombre, victima: objetivos[0]?.nombre, negra: esMagiaNegra(undefined, `${h.nombre} ${h.descripcion} ${h.condicion ?? ""}`) && /no-muerto|vampiro|espectro|hechic|brujo|bruja|mago|culti/i.test(`${j.definicion.temple ?? ""} ${j.definicion.nombre}`), lugar: partida.mapa.posicion ? partida.mapa.lugares[partida.mapa.posicion]?.nombre : undefined });
        return { contenido: texto, aviso: `💀 ${texto}` };
      }
      case "presagio_criatura": {
        const e = validado.data as z.infer<typeof esquemas.presagio_criatura>;
        const j = enEscena(partida, e.criatura);
        if (!j.definicion.presagios) throw new Error(`${j.nombre} no ve el futuro.`);
        const texto = presagio(j, e.accion, e.valor);
        return { contenido: texto, aviso: e.accion === "usar" && !texto.startsWith("No") ? `👁  ${texto}` : null };
      }
      case "behelit": {
        const e = validado.data as z.infer<typeof esquemas.behelit>;
        if (e.accion === "crear_carmesi") {
          // Los jugadores no se enteran: el DM lo introduce en la historia cuando toque.
          const r = crearCarmesi(partida, e.destinado);
          return { contenido: `${r.dm}\nDescripción para cuando lo encuentren: ${r.jugadores}`, aviso: null };
        }
        if (!e.portador && !e.portador_pnj) throw new Error("Falta el portador (portador o portador_pnj).");
        const portador = e.portador
          ? { nombre: buscar(partida, e.portador).nombre, pc: buscar(partida, e.portador) }
          : { nombre: e.portador_pnj!.nombre, bono: e.portador_pnj!.bono };
        if (e.accion === "despertar") {
          const r = despertar(partida, portador, e.carmesi ?? false, e.razones ?? [], e.ambicion);
          return { contenido: r.dm, aviso: `👁  ${r.jugadores}` };
        }
        if (e.accion === "aceptar") {
          const texto = aceptar(partida, portador, e.sacrificados ?? []);
          return { contenido: texto, aviso: `🌑 ${texto}` };
        }
        const texto = rechazar(partida, portador);
        return { contenido: texto, aviso: `👁  ${texto}` };
      }
      case "lanzar_hechizo": {
        const e = validado.data as z.infer<typeof esquemas.lanzar_hechizo>;
        const p = buscar(partida, e.lanzador);
        const aLaBestia = reglasTarasca(partida) && esNombreTarasca(e.objetivo);
        if (e.objetivo && bajoLaArena(partida)) for (const o of e.objetivo.split(",")) { const x = fueraDeVista(partida, p.nombre, o.trim(), distanciaPlano(partida, p.nombre, o.trim())?.metros); if (x) throw new Error(x); }
        // Hechizos nuevos (reglas_hechizos): su objetivo puede ser cualquiera (o varios) y el motor resuelve el efecto.
        const nuevo = !e.hechizo_nuevo && e.hechizo && reglasHechizos(p) ? hechizoNuevo(e.hechizo) : undefined;
        if (reglasHechizos(partida) && /^soltar/i.test(e.hechizo ?? "")) { const t = soltar(partida, p); return { contenido: t, aviso: `✨ ${t}` }; }
        if (silenciado(partida, p.nombre)) throw new Error(`${p.nombre} está dentro de un Silencio sagrado: ahí nadie lanza magia.`);
        const preparado = nuevo && buscarHechizoDe(p, e.hechizo!) === nuevo
          ? prepararHechizo(partida, p, nuevo, e.objetivo, { circulo: e.circulo ?? nuevo.circulo, nombre: e.hechizo! }, (a, b) => ataqueCompleto(partida, { atacante: a, objetivo: b, dano: `1d8${signo(mod(valor(partida.personajes[a]!, "fue")))}`, sin_contar: true, ventaja: true }).texto)
          : undefined;
        // Quien no es personaje (una criatura, un PNJ del combate, o varios) no lleva ficha que curar: el hechizo se lanza igual y sus efectos los aplica el DM.
        const ajenos = e.objetivo && !aLaBestia && !preparado ? objetivosAjenos(partida, e.objetivo) : [];
        const objetivo = e.objetivo && !aLaBestia && !preparado && !ajenos.length ? buscar(partida, e.objetivo) : undefined;
        if (objetivo && tragadoPor(objetivo.condiciones) && objetivo !== p) throw new Error(`${objetivo.nombre} está tragado: cobertura total, ningún conjuro de fuera lo alcanza.`);
        const texto0 = lanzar(p, { ...e, objetivo, partida, ...(preparado ? { motor: preparado.aplicar } : {}) });
        if (reglasEnemigos(partida) && partida.combate && !(partida.combate.lanzaron ??= []).includes(p.nombre)) partida.combate.lanzaron.push(p.nombre);
        const hzc = e.hechizo_nuevo ?? (e.hechizo ? buscarHechizoDe(p, e.hechizo) : undefined);
        const deuda = hzc && !/no sabe magia|aún no ha jurado|perdió su juramento|juramento roto/.test(texto0) ? deudaPorHechizo(p, Math.max(hzc.circulo, e.circulo ?? hzc.circulo), hzc.nombre) : "";
        const hz = hzc;
        // Caparazón de la Tarasca: los proyectiles dirigidos a ella (o sin otro objetivo, con ella delante) rebotan.
        const rebota = hz && !objetivo && !/no sabe magia|aún no ha jurado|perdió su juramento|juramento roto/.test(texto0) && esProyectil(hz.nombre, hz.efecto) ? rebote(partida, p, hz.nombre, hz.dados) : null;
        const alcanza = ajenos.length && /→ ÉXITO/.test(texto0) ? `Objetivo: ${ajenos.join(", ")}. Aplica tú el efecto con esa tirada: danar_criatura, y condicion si deja algún estado.` : "";
        const texto = [texto0, alcanza, deuda, rebota].filter(Boolean).join("\n");
        if (hz && !/no sabe magia|aún no ha jurado|perdió su juramento|juramento roto/.test(texto))
          registrarMagia(partida, { hechizo: hz.nombre, escuela: hz.escuela, lanzador: p.nombre, victima: objetivo?.nombre, negra: esMagiaNegra(hz.escuela, hz.nombre), lugar: partida.mapa.posicion ? partida.mapa.lugares[partida.mapa.posicion]?.nombre : undefined });
        const licencia = hz ? avisoLicencia(p, hz) : "";
        return { contenido: `${texto}${licencia ? `\n${licencia}` : ""}\n\nFicha:\n${fichaTexto(p)}`, aviso: `✨ ${texto}` };
      }
      case "regente": {
        const e = validado.data as z.infer<typeof esquemas.regente>;
        return { contenido: actualizarRegentes(partida, e), aviso: null };
      }
      case "accion_combate": {
        const e = validado.data as z.infer<typeof esquemas.accion_combate>;
        const texto = accionCombate(partida, e);
        return { contenido: texto, aviso: (e.accion === "cubrirse" || e.accion === "proteger") && !/no estaba a cubierto/.test(texto) ? `🛡 ${texto}` : null };
      }
      case "reaccion": {
        const e = validado.data as z.infer<typeof esquemas.reaccion>;
        const r = reaccion(partida, e, (d) => ataqueCompleto(partida, d));
        return { contenido: r.texto, aviso: r.aviso };
      }
      case "maniobra": {
        const e = validado.data as z.infer<typeof esquemas.maniobra>;
        const texto = maniobra(partida, e);
        return { contenido: texto, aviso: `🤼 ${texto}` };
      }
      case "empunar": {
        const e = validado.data as z.infer<typeof esquemas.empunar>;
        const texto = empunar(partida, e);
        return { contenido: texto, aviso: `✋ ${texto}` };
      }
      case "sangre_ajena": {
        const e = validado.data as z.infer<typeof esquemas.sangre_ajena>;
        const texto = sangreAjena(partida, e);
        return { contenido: texto, aviso: `🩸 ${texto}` };
      }
      case "kit_sanador": {
        const e = validado.data as z.infer<typeof esquemas.kit_sanador>;
        const texto = kitSanador(partida, e);
        return { contenido: texto, aviso: e.accion === "ver" ? null : `🩺 ${texto}` };
      }
      case "guadana": {
        const e = validado.data as z.infer<typeof esquemas.guadana>;
        const texto = guadana(partida, e);
        return { contenido: texto, aviso: `💀 ${texto}` };
      }
      case "descarga": {
        const e = validado.data as z.infer<typeof esquemas.descarga>;
        const pre = prepararDescarga(partida, e);
        const rs: { texto: string; aviso: string }[] = [];
        for (const a of pre.ataques) {
          try { rs.push(ataqueCompleto(partida, { ...a, sin_contar: true })); }
          catch (err) {
            if (!rs.length) throw err;
            const cayo = !estaPresente(partida, a.objetivo); // el primer rayo ya acabó con él
            const t = cayo ? `El segundo rayo se pierde: ${a.objetivo} ya ha caído.` : `(El segundo rayo no se lanzó: ${(err as Error).message})`;
            rs.push({ texto: t, aviso: t });
          }
        }
        const nota = pre.gastar();
        const deuda = pre.deuda();
        return { contenido: `${nota}\n${rs.map((r) => r.texto).join("\n")}\n${deuda}`, aviso: `💀 ${nota}\n${rs.map((r) => r.aviso).join("\n")}\n${deuda}` };
      }
      case "sellar_alma": {
        const e = validado.data as z.infer<typeof esquemas.sellar_alma>;
        const texto = sellarAlma(partida, e);
        return { contenido: texto, aviso: `🔒 ${texto}` };
      }
      case "liberar_alma": {
        const e = validado.data as z.infer<typeof esquemas.liberar_alma>;
        const texto = liberarAlma(partida, e);
        return { contenido: texto, aviso: `🕊 ${texto}` };
      }
      case "entregar_almas": {
        const e = validado.data as z.infer<typeof esquemas.entregar_almas>;
        const texto = entregarAlmas(partida, e);
        return { contenido: texto, aviso: `💀 ${texto}` };
      }
      case "hablar_con_muertos": {
        const e = validado.data as z.infer<typeof esquemas.hablar_con_muertos>;
        const texto = hablarConMuertos(partida, e);
        return { contenido: texto, aviso: `💀 ${texto.split(". ")[0]}.` };
      }
      case "invocacion": {
        const e = validado.data as z.infer<typeof esquemas.invocacion>;
        const texto = invocacion(partida, e);
        return { contenido: texto, aviso: e.accion === "ver" ? null : `💀 ${texto}` };
      }
      case "paso_elusivo": {
        const e = validado.data as z.infer<typeof esquemas.paso_elusivo>;
        const texto = pasoElusivo(partida, e);
        return { contenido: texto, aviso: `💨 ${texto}` };
      }
      case "cadenas": {
        const e = validado.data as z.infer<typeof esquemas.cadenas>;
        const texto = cadenas(partida, e);
        return { contenido: texto, aviso: `⛓ ${texto}` };
      }
      case "estudiar_presa": {
        const e = validado.data as z.infer<typeof esquemas.estudiar_presa>;
        const texto = estudiarPresa(partida, e);
        return { contenido: texto, aviso: `🎯 ${texto}` };
      }
      case "dardos": {
        const e = validado.data as z.infer<typeof esquemas.dardos>;
        const texto = dardos(partida, e);
        return { contenido: texto, aviso: e.accion === "ver" ? null : `🗡 ${texto}` };
      }
      case "forzar_acceso": {
        const e = validado.data as z.infer<typeof esquemas.forzar_acceso>;
        const texto = forzarAcceso(partida, e);
        return { contenido: texto, aviso: `🗝 ${texto}` };
      }
      case "aprender_tipo": {
        const e = validado.data as z.infer<typeof esquemas.aprender_tipo>;
        let estudia = false; // la cita se exige justo antes de gastar las 8 h (no con el don arcano, que no estudia)
        const texto = aprenderTipo(partida, e, () => { estudia = true; if (contextoTurno) exigirCitaDeSalto(e.cita, `${HORAS_ESTUDIO} h de estudio`); });
        return { contenido: contextoTurno && estudia ? `${texto}\n${avisoSustento(`${HORAS_ESTUDIO} h`)}` : texto, aviso: `📚 ${texto}` };
      }
      case "inventar_hechizo": {
        const e = validado.data as z.infer<typeof esquemas.inventar_hechizo>;
        if (contextoTurno && !citaValida(e.cita)) throw new Error(`No inventes hechizos por tu cuenta: solo si un jugador lo pide en este turno. Pasa en cita la frase literal de su acción. Acciones de este turno: ${listaAcciones()}.`);
        const texto = inventarHechizo(partida, e);
        return { contenido: texto, aviso: `📖 ${texto}` };
      }
      case "comprender_magia": {
        const e = validado.data as z.infer<typeof esquemas.comprender_magia>;
        if (e.pergamino) { const t = estudiarPergamino(partida, { quien: e.quien, pergamino: e.pergamino, sustituir: e.sustituir }); return { contenido: t, aviso: `📜 ${t.replace(/ ⚠ \(solo DM\).*$/, "")}` }; }
        if (!e.hechizo) throw new Error("Di el hechizo o el tipo de magia que quiere comprender (o el pergamino que estudia).");
        const texto = comprenderMagia(partida, { quien: e.quien, hechizo: e.hechizo, visto: e.visto });
        return { contenido: texto, aviso: `📚 ${texto}` };
      }
      case "reabrir_tiradas": {
        const e = validado.data as z.infer<typeof esquemas.reabrir_tiradas>;
        if (!dadosFijados()) throw new Error("No hay tiradas fijadas: solo se usa al repetir un turno corregido. Las tiradas de ahora ya son nuevas.");
        if (e.motivo.trim().length < 15) throw new Error("Explica con una frase qué dato corregido es clave para la tirada.");
        liberarDados();
        return { contenido: `Tiradas liberadas: desde ahora los dados salen nuevos (motivo: ${e.motivo.trim()}).`, aviso: `🎲 Se vuelve a tirar porque el dato corregido es clave para la acción: ${e.motivo.trim()}` };
      }
      case "estilo_combate": {
        const e = validado.data as z.infer<typeof esquemas.estilo_combate>;
        const texto = estiloCombate(partida, e);
        return { contenido: texto, aviso: `⚔ ${texto}` };
      }
      case "papeles": {
        const e = validado.data as z.infer<typeof esquemas.papeles>;
        const texto = papeles(partida, e, (d) => ataqueCompleto(partida, d));
        return { contenido: texto, aviso: `📜 ${texto.split("\n")[0]}` };
      }
      case "arte_marcial": {
        const e = validado.data as z.infer<typeof esquemas.arte_marcial>;
        const texto = arteMarcial(partida, e);
        return { contenido: texto, aviso: e.accion === "aprender" ? `🥋 ${texto.split("\n")[0]}` : null };
      }
      case "artificiero": {
        const e = validado.data as z.infer<typeof esquemas.artificiero>;
        const texto = accionArtificiero(partida, e);
        return { contenido: texto, aviso: e.accion === "ver" ? null : `⚙ ${e.accion === "automata_atacar" ? texto : texto.split("\n")[0]}` }; // un ataque se ve entero: tirada y daño
      }
      case "mascota": {
        const e = validado.data as z.infer<typeof esquemas.mascota>;
        const texto = mascota(partida, e);
        return { contenido: texto, aviso: e.accion === "ver" ? null : `🐾 ${texto.split("\n")[0]}` };
      }
      case "rastro_magico": {
        const e = validado.data as z.infer<typeof esquemas.rastro_magico>;
        const texto = rastroMagico(partida, e);
        return { contenido: texto, aviso: e.accion === "registrar" ? null : `🔍 ${texto.split("\n")[0]}` };
      }
      case "juramento": {
        const e = validado.data as z.infer<typeof esquemas.juramento>;
        const texto = juramento(partida, e);
        return { contenido: texto, aviso: e.accion === "ver" ? null : `☀ ${texto.split("\n")[0]}` };
      }
      case "romper_juramento": {
        const e = validado.data as z.infer<typeof esquemas.romper_juramento>;
        const texto = romperJuramento(partida, e);
        return { contenido: texto, aviso: `⛓ ${texto.split("\n").slice(0, 2).join("\n")}` };
      }
      case "imposicion_manos": {
        const e = validado.data as z.infer<typeof esquemas.imposicion_manos>;
        const texto = imponerManos(partida, e);
        return { contenido: texto, aviso: `🙌 ${texto.split("\n")[0]}` };
      }
      case "concurso_compania": {
        const e = validado.data as z.infer<typeof esquemas.concurso_compania>;
        const texto = concurso(partida, e);
        return { contenido: texto, aviso: `🪶 ${texto.split("\n").slice(-2)[0]}` };
      }
      case "hazana": {
        const e = validado.data as z.infer<typeof esquemas.hazana>;
        const texto = registrarHazana(partida, e);
        return { contenido: texto, aviso: e.magnitud >= 3 ? `📜 ${texto.split("\n")[0]}` : null };
      }
      case "coronar_leyenda": {
        const e = validado.data as z.infer<typeof esquemas.coronar_leyenda>;
        const texto = coronarLeyenda(partida, e);
        return { contenido: texto, aviso: `★ ${texto.split("\n")[0].replace(/^★ /, "")}` };
      }
      case "usar_recurso": {
        const e = validado.data as z.infer<typeof esquemas.usar_recurso>;
        if (reglasCinco(partida) && esLavar(e.recurso)) { const l = lavarSangre(partida, e.quien); return { contenido: l, aviso: l }; }
        if (reglasMano(partida) && esAccionDeMano(e.recurso)) { // la Mano Vacía (guía: consultar_reglas mano)
          const r = accionMano(partida, { ...e, mano: (entrada as { mano?: ExtraMano }).mano }, { exigirCita: exigirCitaDeHueso });
          return { contenido: r.texto, aviso: r.aviso };
        }
        if (reglasArena(partida) && esTormentaDeArena(e.recurso)) return ((r) => ({ contenido: r.texto, aviso: r.aviso }))(accionArena(partida, e));
        if (reglasDemonios(partida) && esFormaDemoniaca(e.recurso)) { const r = formaDemoniaca(partida, e.quien, e.accion); return { contenido: r.texto, aviso: r.aviso }; }
        if (reglasDemonios(partida) && esAccionDeDemonios(e.recurso)) { // demonios (guía: consultar_reglas demonios)
          const r = accionDemonios(partida, { ...e, demonio: (entrada as { demonio?: ExtraDemonio }).demonio });
          return { contenido: r.texto, aviso: r.aviso };
        }
        if (reglasHuesos(partida) && esAccionDeHuesos(e.recurso)) { // huesos: fuera del esquema (guía: consultar_reglas huesos)
          const r = accionHuesos(partida, { ...e, hueso: (entrada as { hueso?: ExtraHueso }).hueso }, { atacar: (d) => ataqueCompleto(partida, d), exigirCita: exigirCitaDeHueso });
          return { contenido: r.texto, aviso: r.aviso };
        }
        const enemigo = pnjConFicha(partida, e.quien);
        if (enemigo) {
          if (e.accion === "ver" || !e.recurso) return { contenido: lineaEnemigo(partida, enemigo) || `${enemigo.nombre} no tiene habilidades.`, aviso: null };
          const r = usarHabilidadPnj(partida, enemigo, { recurso: e.recurso, objetivo: e.objetivo, objetivos: e.objetivos });
          return { contenido: r.texto, aviso: r.aviso };
        }
        const conAvatar = new Set(Object.values(partida.personajes).filter((p) => p.avatar));
        let texto = usarRecurso(partida, { ...e, recurso: e.recurso ?? "", alTerminar: (p) => terminarFuria(p, "se apaga por decisión suya"), conObjetivo: (p, recurso, objetivo, objetivos, opcion) => ((recurso === USO_BRASA_CORTA || recurso === "Brasa interior") ? brasaInterior(partida, p, objetivo) : recurso === USO_DESTELLO ? destello(partida, p, objetivo, cdSubespecie(p)) : recurso === USO_PULSO ? pulso(partida, p, objetivos ?? (objetivo ? [objetivo] : undefined), cdSubespecie(p)) : recurso === USO_ALIENTO ? alientoDeAcido(partida, p, objetivos ?? (objetivo ? [objetivo] : undefined), cdSubespecie(p)) : (rasgoDeCazador(partida, p, recurso, objetivo, opcion) ?? rasgoConObjetivoCantor(partida, p, recurso, objetivo, opcion, objetivos) ?? rasgoConObjetivoBarbero(partida, p, recurso, objetivo, opcion) ?? rasgoConObjetivoArtificiero(partida, p, recurso, objetivo, opcion, objetivos) ?? rasgoConObjetivoDruida(partida, p, recurso, objetivo, opcion) ?? rasgoConObjetivoSegador(partida, p, recurso, objetivo, opcion, objetivos) ?? rasgoConObjetivoSubSegador(partida, p, recurso, objetivo, opcion, (d) => ataqueCompleto(partida, d)) ?? rasgoConObjetivoSubclase(partida, p, recurso, objetivo, objetivos))) });
        // Segador, Filo de la siega (nivel 14): al entrar en el Avatar, la Cosecha total ocurre sola y no gasta su uso.
        for (const p of Object.values(partida.personajes)) if (p.avatar && !conAvatar.has(p) && partida.combate && esSub(p, "filo", 4)) {
          try { texto += `\n${cosechaTotal(partida, p, (d) => ataqueCompleto(partida, d), true).texto}`; } catch (err) { texto += `\n(Cosecha total al entrar en el Avatar: ${(err as Error).message})`; }
        }
        return { contenido: texto, aviso: e.accion === "ver" ? null : `💪 ${texto.split("\n")[0]}` };
      }
      case "grabar_runa": {
        const e = validado.data as z.infer<typeof esquemas.grabar_runa>;
        const texto = grabarRuna(partida, e);
        return { contenido: texto, aviso: e.accion === "ver" ? null : `⚒ ${texto.split("\n")[0]}` };
      }
      case "descanso": {
        const e = validado.data as z.infer<typeof esquemas.descanso>;
        const furias = terminarTodas(partida, "se apaga con el descanso");
        const alarma = e.tipo === "largo" && reglasManoMundo(partida) ? descansoInseguro(partida) : null; // pueblo tomado
        const tipo = alarma ? "corto" : e.tipo;
        const texto = [...furias, ...(alarma ? [alarma] : []), descanso(partida, { ...e, tipo })].join("\n");
        return { contenido: texto, aviso: `${alarma ? `${alarma}\n` : ""}🛏 Descanso ${tipo}: ${tipo === "largo" ? "se recuperan PV, fuerzas y rasgos" : e.dados?.length ? "se recuperan rasgos y se gastan dados de golpe" : "se recuperan rasgos (nadie gasta dados de golpe)"}.` };
      }
      case "caida": {
        const e = validado.data as z.infer<typeof esquemas.caida>;
        const texto = caida(partida, e);
        return { contenido: texto, aviso: `⬇ ${texto.split("\n")[0]}` };
      }
      case "experiencia": {
        const e = validado.data as z.infer<typeof esquemas.experiencia>;
        const texto = darExperiencia(partida, e);
        const nota = e.accion === "mision" ? alCobrar(partida, e.quienes?.[0], e.secuela) : ""; // interno: el aviso a la mesa es solo la primera línea
        return { contenido: nota ? `${texto}\n${nota}` : texto, aviso: e.accion === "ver" ? null : `✨ ${texto.split("\n")[0]}` };
      }
      case "eleccion_nivel": {
        const e = validado.data as z.infer<typeof esquemas.eleccion_nivel>;
        const texto = eleccionNivel(partida, e as Parameters<typeof eleccionNivel>[1]);
        return { contenido: texto, aviso: `⬆ ${texto}` };
      }
      case "subir_nivel": {
        const e = validado.data as z.infer<typeof esquemas.subir_nivel>;
        const texto = subirNivel(partida, e as Parameters<typeof subirNivel>[1]);
        return { contenido: texto, aviso: `⬆ ${texto.split("\n")[0]}` };
      }
      case "salvacion_muerte": {
        const e = validado.data as z.infer<typeof esquemas.salvacion_muerte>;
        const texto = salvacionMuerte(partida, e.quien);
        return { contenido: texto, aviso: texto };
      }
      case "estabilizar": {
        const e = validado.data as z.infer<typeof esquemas.estabilizar>;
        const texto = estabilizar(partida, e);
        return { contenido: texto, aviso: `🩹 ${texto.split("\n").slice(-1)[0]}` };
      }
      case "condicion": {
        const e = validado.data as z.infer<typeof esquemas.condicion>;
        const texto = aplicarCondicion(partida, e);
        if (e.accion === "aplicar" && e.condicion) for (const p of Object.values(partida.personajes)) if (texto.startsWith(p.nombre)) anotarLibre(partida, p, p.condiciones.at(-1) ?? "");
        return { contenido: texto, aviso: e.accion === "ver" ? null : `🩸 ${texto.split("\n")[0]}` };
      }
      case "encuentro": {
        const e = validado.data as z.infer<typeof esquemas.encuentro>;
        const tarasca = (entrada as { tarasca?: DatosTarasca }).tarasca; // fuera del esquema: no cuesta nada en el catálogo (guía: consultar_reglas tarasca)
        if (tarasca && reglasTarasca(partida)) { const r = accionTarasca(partida, tarasca); return { contenido: r.texto, aviso: r.aviso }; }
        return { contenido: bestiaSuelta(partida, e) ?? sortearEncuentro(partida, e), aviso: null };
      }
      case "plano": {
        const e = validado.data as z.infer<typeof esquemas.plano>;
        const antes = instantanea(partida);
        const base = actualizarPlano(partida, e);
        // Velocidad: nadie se mueve más de lo que le da su velocidad en el asalto (a la mitad en el agua si no es del agua, el doble si corre).
        const cortos = partida.combate && e.mover?.length ? limitarMovimiento(partida, e.mover.map((m) => m.nombre), antes) : [];
        const avisos = e.mover?.length ? provocados(partida, antes) : [];
        const texto = [base, ...cortos, ...avisos].join("\n");
        const visto = texto.split("\n").filter((l) => l && !l.startsWith("-") && !l.startsWith("##") && !/ avanza hacia .* 0 m\.$/.test(l)).join("\n"); // quien ya está al lado no «avanza 0 m»
        return { contenido: texto, aviso: visto ? `🗺️ ${visto}` : null };
      }
      case "tiempo": {
        const e = validado.data as z.infer<typeof esquemas.tiempo>;
        // Suma lo que avanza y lo que adelanta fijar (fijar hacia atrás, igual o la primera vez no cuenta).
        const seg = (e.avanzar ? (e.avanzar.segundos ?? 0) + (e.avanzar.minutos ?? 0) * 60 + (e.avanzar.horas ?? 0) * 3600 + (e.avanzar.dias ?? 0) * 86400 : 0)
          + (e.fijar ? Math.max(0, adelantoDeFijar(partida, e.fijar)) : 0);
        const salto = !!contextoTurno && seg >= 6 * 3600;
        if (salto) exigirCitaDeSalto(e.cita, horasTexto(seg));
        const texto = actualizarReloj(partida, e);
        const nota = salto ? `\n${avisoSustento(horasTexto(seg))}` : "";
        return { contenido: texto + nota, aviso: texto };
      }
      case "prueba": {
        const e = validado.data as z.infer<typeof esquemas.prueba>;
        if (/lanz|arroj|punter/i.test(e.motivo ?? "") || e.tipo === "salvacion") exigirExplosivoEnAtacar(partida, e.motivo ?? "");
        const r = resolverPrueba(partida, e);
        if (reglasHuesos(partida)) anotarTirada(partida, e.quien, "prueba", e, !r.exito);
        return { contenido: r.texto, aviso: r.texto };
      }
      case "ubicacion": {
        const e = validado.data as z.infer<typeof esquemas.ubicacion>;
        const desde = partida.mapa.posicion;
        const texto = moverGrupo(partida.mapa, { ...e, nombre: e.lugar }, Object.values(partida.personajes).some((p) => p.nave && partida.naves?.[p.nave] && partida.naves[p.nave].estado !== "hundida"));
        // Los avisos «Aviso: …» son instrucciones para el DM (corrige él solo con otra llamada): los jugadores no los ven.
        const paraJugadores = texto.split("\n").filter((l) => !/^Aviso:/.test(l.trim())).join("\n").replace(/\s*Aviso: .*$/s, "").trim();
        const sitio = partida.mapa.posicion !== desde && partida.mapa.posicion ? partida.mapa.lugares[partida.mapa.posicion] : undefined;
        const atras = sitio && desde ? dejarAtras(partida) : [];
        const costumbre = sitio ? costumbreDelLugar(sitio.nombre, sitio.region) : ""; // panteón: solo para el DM, al llegar
        return { contenido: [texto, atras.length ? `Se quedan atrás (fuera de escena; si alguno va con ellos, pnj {en_escena: true}): ${atras.join(", ")}.` : "", costumbre].filter(Boolean).join("\n"), aviso: paraJugadores || texto };
      }
      case "iniciativa": {
        const e = validado.data as z.infer<typeof esquemas.iniciativa>;
        const nuevo = !(e.sumar && partida.combate);
        const heredados = nuevo ? purgarEstadosHeredados(partida) : []; // los estados de fuera de combate no pasan al combate nuevo
        const armados = armarPnj(partida, e.pnj ?? [], !nuevo);
        const texto = (nuevo
          ? tirarIniciativa(partida, e.participantes, armados.pnj, e.tactica as Parameters<typeof tirarIniciativa>[3])
          : agregarAlCombate(partida, e.participantes, armados.pnj)) + (heredados.length ? `\n${heredados.join("\n")}` : "");
        return { contenido: texto + presentacion(armados.pnj, armados.notas), aviso: `⏳ ${texto}` };
      }
      case "atacar": {
        const e = validado.data as z.infer<typeof esquemas.atacar>;
        if (esExplosivo(e.arma)) {
          const alcanza = (entrada as { alcanza?: unknown }).alcanza, clave = JSON.stringify([e.atacante, alcanza]); // fuera del esquema: lo explica avisoExplosivos, solo si alguien los lleva
          const quien = nombreCompleto(partida, e.atacante);
          if (lanzados.has(quien) && !/\b(?:dos|ambos|todos|varios|otro)\b/.test(sinTildes((contextoTurno ?? []).join(" ")).replace(/^.*?: /, ""))) throw new Error(`El explosivo de ${quien} ya está resuelto en este turno, con todos los que alcanza: no se lanza otro.`);
          let r: ReturnType<typeof lanzarExplosivo>;
          try { r = lanzarExplosivo(partida, { ...e, alcanza }, sinFichaAvisada.has(clave)); } catch (err) { if (contextoTurno && /no tienen ficha/i.test((err as Error).message)) sinFichaAvisada.add(clave); throw err; }
          if (contextoTurno) lanzados.add(quien);
          return { contenido: r.texto, aviso: r.aviso };
        }
        const r = ataqueCompleto(partida, e);
        if (reglasHuesos(partida)) anotarTirada(partida, nombreCompleto(partida, e.atacante), "atacar", e, r.resultado === "fallo" || r.resultado === "torpeza");
        return { contenido: r.texto, aviso: r.aviso };
      }
      case "saber": {
        const e = validado.data as z.infer<typeof esquemas.saber>;
        const texto = e.accion === "descubrir" ? descubrirCodice(partida, e) : accionSaber(partida, e);
        return { contenido: texto, aviso: e.accion === "revelar" || e.accion === "descubrir" ? `📖 ${texto}` : null };
      }
      case "pnj": {
        const e = validado.data as z.infer<typeof esquemas.pnj>;
        const texto = registrarPnj(partida, e), cae = caeSiMurio(partida, e.nombre, e.estado);
        return { contenido: cae ? `${texto}\n${cae}` : texto, aviso: null };
      }
      case "trama": {
        const e = validado.data as z.infer<typeof esquemas.trama>;
        let texto = actualizarTrama(partida, e);
        let xpArco = "";
        if ((e.cerrar_arco ?? e.cerrar_hilo) && /^Arco cerrado/m.test(texto)) {
          try { xpArco = darExperiencia(partida, { accion: "mision", importancia: e.importancia ?? "normal", motivo: "cerrar el arco" }); } catch { /* sin personajes vivos */ }
          if (xpArco) texto += `\n${xpArco}`;
        }
        const visible = texto.split("\n").filter((l) => /^(Pista revelada|Hilo cerrado|Objetivo|Arco)/.test(l));
        const arcos = visible.filter((l) => l.startsWith("Arco")).map((l) => `📖 ${l.replace(/^(Arco cerrado: .+?) → .*$/, "$1")}`); // conseguido/costo son notas del DM: la mesa solo ve que el arco se cerró
        const otros = visible.filter((l) => !l.startsWith("Arco"));
        return { contenido: texto, aviso: [...arcos, ...(otros.length ? [`🧭 ${otros.join("\n")}`] : []), ...(xpArco ? [`✨ ${xpArco.split("\n")[0]}`] : [])].join("\n") || null };
      }
      case "siguiente_asalto": {
        avanzarSiHay(partida, 6);
        const texto = [siguienteAsalto(partida, turnoDeCombate), ...regenerarCriaturas(partida), ...pasarAsaltoArena(partida), ...regenerarApostoles(partida), ...pasarAsaltoFuria(partida), ...pasarAsaltoHaema(partida), ...danoDeTragados(partida), ...pasarAsaltoTorreta(partida), ...pasarAsaltoSegador(partida), ...pasarAsaltoEstados(partida), ...curarConRunas(partida), ...pasarAsaltoAgua(partida), ...pasarAsaltoNave(partida), ...avisoGuaridas(partida)].join("\n");
        return { contenido: texto, aviso: `⏳ ${texto}` };
      }
      case "montura": {
        const e = validado.data as z.infer<typeof esquemas.montura>;
        const texto = montura(partida, e);
        return { contenido: texto, aviso: `🐎 ${texto.split("\n")[0]}` };
      }
      case "agua": {
        const e = validado.data as z.infer<typeof esquemas.agua>;
        const texto = agua(partida, e);
        return { contenido: texto, aviso: e.accion === "ver" ? null : `🌊 ${texto.split("\n").join(" ")}` };
      }
      case "nave": {
        const e = validado.data as z.infer<typeof esquemas.nave>;
        const largo = !!contextoTurno && e.accion === "navegar" && (e.horas ?? 0) >= 6;
        if (largo) exigirCitaDeSalto(e.cita, `${e.horas} h`);
        const r = nave(partida, e);
        return { contenido: largo ? `${r.texto}\n${avisoSustento(`${e.horas} h`)}` : r.texto, aviso: r.publico };
      }
      case "trampa": {
        const e = validado.data as z.infer<typeof esquemas.trampa>;
        const r = trampa(partida, e as Parameters<typeof trampa>[1]);
        return { contenido: r.texto, aviso: r.publico };
      }
      case "sustento": {
        const e = validado.data as z.infer<typeof esquemas.sustento>;
        const texto = sustento(partida, e.accion === "beber" && !e.libre && contextoTurno?.some((a) => LLENA_ODRES.test(a)) ? { ...e, libre: true } : e);
        return { contenido: texto, aviso: e.accion === "ver" ? null : `🍖 ${texto.split("\n").slice(1).join(" ")}` };
      }
      case "clima": {
        const e = validado.data as z.infer<typeof esquemas.clima>;
        if (e.accion === "anomalia" && contextoTurno && !(e.origen === "trama" && (partida.trama?.arcos?.length ?? 0) > 0)) {
          if (!citaValida(e.cita)) throw new Error(`No crees anomalías por tu cuenta: nacen de lo que hacen los jugadores en este turno. Pasa en cita la frase literal de su acción que la desencadena (o origen: "trama" si es un hecho de la trama y hay un arco abierto). Acciones de este turno: ${listaAcciones()}.`);
        }
        const r = ejecutarClima(partida, e);
        return { contenido: r.texto, aviso: r.aviso ?? null };
      }
      case "viajar": {
        const e = validado.data as z.infer<typeof esquemas.viajar>;
        const largo = !!contextoTurno && e.horas >= 6; // viajar avanza el reloj exactamente `horas` (ritmo y terreno solo cambian los km)
        if (largo) exigirCitaDeSalto(e.cita, `${e.horas} h`);
        const texto = viajar(partida, e, buscarRumbo(partida));
        if (!partida.combate) for (const q of Object.values(partida.personajes)) delete q.en_sala; // de viaje ya no están en la Sala
        return { contenido: largo ? `${texto}\n${avisoSustento(`${e.horas} h`)}` : texto, aviso: `🥾 ${texto.split("\n")[0]}` };
      }
      case "idioma": {
        const e = validado.data as z.infer<typeof esquemas.idioma>;
        const largo = !!contextoTurno && e.accion === "aprender";
        const dias = e.dias ?? 30;
        if (largo) exigirCitaDeSalto(e.cita, `${dias} día(s)`);
        const r = idioma(partida, e);
        return { contenido: largo ? `${r.texto}\n${avisoSustento(`${dias} día(s)`)}` : r.texto, aviso: r.publico };
      }
      case "guarida": {
        const e = validado.data as z.infer<typeof esquemas.guarida>;
        const r = guarida(partida, e);
        return { contenido: r.texto, aviso: r.publico };
      }
      case "sal": {
        const e = validado.data as z.infer<typeof esquemas.sal>;
        const r = sal(partida, e, (a) => ataqueCompleto(partida, a));
        return { contenido: r.texto, aviso: r.publico };
      }
      case "enfermedad": {
        const e = validado.data as z.infer<typeof esquemas.enfermedad>;
        const r = enfermedad(partida, e);
        return { contenido: r.texto, aviso: r.publico };
      }
      case "dote": {
        const e = validado.data as z.infer<typeof esquemas.dote>;
        const texto = dote(partida, e);
        return { contenido: texto, aviso: e.accion === "elegir" ? `🎓 ${texto.split("\n")[0]}` : null };
      }
      case "tirar_don_arcano": {
        const e = validado.data as z.infer<typeof esquemas.tirar_don_arcano>;
        if (e.historial) { const h = historialDones(partida, e.jugador); return { contenido: h, aviso: null }; }
        const { t, nueva } = tirarDonJugador(partida, e.jugador, e.raza);
        const lectura = t.tipo === "fisico" ? "Don FÍSICO: cuerpo prodigioso (competencia +1; FUE, DES y CON hasta 28). Cuéntaselo y que lo tenga en cuenta al crear su personaje." : t.tipo === "magico" ? "Don MÁGICO: talento para la magia (si es Hechicero, domina todos los tipos; si es otra clase, la magia de su estilo despierta). Cuéntaselo y que lo tenga en cuenta al crear su personaje." : "Sin don arcano: un mortal corriente (si quiere ser Hechicero, necesitará linaje noble o rico).";
        const txt = `${nueva ? "" : "(Ya tenía una tirada pendiente: es la de su próximo personaje) "}${e.jugador}: ${t.texto}. ${lectura}\nCuando guarde su ficha, esta tirada queda usada; el siguiente personaje que cree necesitará otra.`;
        return { contenido: txt, aviso: `🎲 ${e.jugador}: ${t.texto}` };
      }
      case "terminar_combate": {
        const furias = terminarTodas(partida, "se apaga al acabar el combate");
        furias.push(...retirarPuestas(partida, true));
        // La experiencia de la victoria: criaturas caídas (ya anotadas) y enemigos con ficha de PNJ que cayeron.
        const caidos = Object.values(partida.combate?.pnj ?? {}).filter((n) => !n.aliado && ((n.pv !== undefined && n.pv <= 0) || noqueado(n))).map((n) => ({ nombre: n.nombre, px: (PX_PNJ[n.veterania ?? "curtido"] ?? 50) * (n.ficha ? pesoRango(n.ficha.rango, matonBase(n.ficha.nivel).peligro) : 1) }));
        const xp = repartirBajas(partida, caidos);
        if (xp) furias.push(`✨ ${xp.split("\n")[0]}`);
        if (partida.runas) furias.push("📜 Las runas se agotan y los papeles se queman: la zona queda limpia.");
        delete partida.runas;
        limpiarTrasCombate(partida);
        delete partida.combate;
        // El agua es un sitio, no una condición pasajera: no caduca sola, pero se avisa para que no quede puesta por olvido.
        const mojados = Object.values(partida.personajes).filter((p) => !p.condiciones.includes("muerto") && (estaEnAgua(p.condiciones) || estaSumergido(p.condiciones))).map((p) => p.nombre);
        const enElAgua = mojados.length ? `\n🌊 Siguen en el agua: ${mojados.join(", ")}. Cuando pisen tierra firme: agua {accion: salir}.` : "";
        return { contenido: `Combate cerrado. Caducan las condiciones pasajeras (agarrado, derribado, aturdido…).${furias.length ? "\n" + furias.join("\n") : ""}${xp ? "\n" + xp : ""}${enElAgua}`, aviso: furias.length ? `🔥 ${furias.join("\n")}` : null };
      }
      case "anotar_mundo": {
        const e = validado.data as z.infer<typeof esquemas.anotar_mundo>;
        if (!e.nota && !e.olvidar) throw new Error("Pasa nota (un hecho nuevo) o olvidar (el texto de una nota que ya no es cierta).");
        if (e.reemplaza && !e.nota) throw new Error("Para reemplazar una nota hay que pasar la nota nueva.");
        const hallar = (trozo: string) => {
          const t = trozo.toLowerCase().trim();
          const idx = partida.notas_mundo.map((x, i) => [x, i] as const).filter(([x]) => x.toLowerCase().includes(t));
          if (!idx.length) throw new Error(`No hay ninguna nota que contenga "${trozo}". Notas: ${partida.notas_mundo.map((x, i) => `${i + 1}. ${x}`).join(" | ") || "ninguna"}`);
          if (idx.length > 1) throw new Error(`"${trozo}" aparece en varias notas: ${idx.map(([x]) => `«${x}»`).join(" | ")}. Usa un trozo más específico.`);
          return idx[0][1];
        };
        const log: string[] = [];
        if (e.olvidar) {
          const i = hallar(e.olvidar);
          log.push(`Nota borrada: ${partida.notas_mundo.splice(i, 1)[0]}`);
        }
        if (e.nota) {
          if (e.reemplaza) {
            const i = hallar(e.reemplaza);
            log.push(`Nota corregida: «${partida.notas_mundo[i]}» → «${e.nota}»`);
            partida.notas_mundo[i] = e.nota;
          } else if (partida.notas_mundo.some((x) => x.toLowerCase() === e.nota!.toLowerCase())) {
            log.push("Esa nota ya estaba.");
          } else {
            partida.notas_mundo.push(e.nota);
            log.push("Nota guardada.");
          }
        }
        if (partida.notas_mundo.length > 50) log.push(`Hay ${partida.notas_mundo.length} notas: funde las repetidas y borra las obsoletas con olvidar.`);
        return { contenido: log.join("\n"), aviso: null };
      }
    }
  } catch (err) {
    return { contenido: (err as Error).message, aviso: null, error: true };
  }
}
