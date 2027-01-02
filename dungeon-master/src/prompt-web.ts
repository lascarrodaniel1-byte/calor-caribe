// Prompt compacto para la versión web (artifact de claude.ai), donde cada turno
// gasta el uso de la cuenta del jugador: lo esencial va siempre, y el resto
// (bestiario, behelits, tablas, esquemas completos) se consulta bajo demanda
// con la acción consultar_reglas.
import { LINEA_CATALOGO_FORMA } from "./forma_base.js";
import { LINEA_CATALOGO_HECHIZOS } from "./hechizos_base.js";
import { LINEA_CATALOGO_MANO } from "./mano_base.js";
import { LINEA_CATALOGO_DEMONIOS } from "./demonios_base.js";
import { LINEA_CATALOGO_HUESOS } from "./huesos_base.js";
import { GUIA_TARASCA } from "./tarasca.js";
import { REGLAS_ELFO_PALIDO, REGLAS_ENANO, REGLAS_TRITON, REGLAS_VARG } from "./razas_reglas.js";
import { buscarCriatura, fichaCriatura, textoBestiario } from "./bestiario.js";
import { REGLAS_BEHELIT } from "./behelit.js";
import { REGLAS_COMBATE } from "./combate.js";
import { REGLAS_EQUIPO } from "./equipo.js";
import { textoTesoro } from "./tesoro.js";
import { REGLAS_ESTADOS } from "./estados.js";
import { REGLAS_BUSCADOS } from "./buscados.js";
import { herramientas } from "./herramientas.js";
import { REGLAS_HECHICERO, REGLAS_MAGIA } from "./magia.js";
import { REGLAS_MAPA } from "./mapa.js";
import { textoRegiones } from "./zonas.js";
import { REGLAS_SABER } from "./saber.js";
import { REGLAS_NARRATIVA, REGLAS_NARRATIVA_BASE } from "./narrativa.js";
import { REGLAS_ESPACIO_TIEMPO } from "./espacio.js";
import { REGLAS_ENCUENTROS } from "./encuentros.js";
import { REGLAS_MANOS } from "./manos.js";
import { REGLAS_DEGOLLADOR, REGLAS_FURTIVO_ARMADURA } from "./degollador_base.js";
import { REGLAS_FLAGELANTE } from "./flagelante_base.js";
import { REGLAS_SUBCLASES_FLAGELANTE } from "./subclases_flagelante_base.js";
import { REGLAS_ARTES } from "./estilos.js";
import { REGLAS_SEGADOR, REGLAS_SEGADOR_NUEVAS } from "./segador_base.js";
import { REGLAS_SUBCLASES_SEGADOR } from "./segador_subclases_base.js";
import { CLASE_CANTOR, REGLAS_CANTOR, REGLAS_CANTOR_STUB } from "./bardo_base.js";
import { CLASE_DRUIDA, REGLAS_DRUIDA, REGLAS_DRUIDA_DETALLE, REGLAS_DRUIDA_STUB } from "./druida_base.js";
import { CLASE_ARTIFICIERO, REGLAS_ARTIFICIERO, REGLAS_ARTIFICIERO_DETALLE, REGLAS_ARTIFICIERO_STUB } from "./artificiero_base.js";
import { REGLAS_BARBERO, REGLAS_BARBERO_RONDA } from "./barbero_base.js";
import { REGLAS_CESTOS, REGLAS_RUNAS_HAEMA } from "./runas_haema_base.js";
import { REGLAS_CAZADOR } from "./cazador.js";
import { REGLAS_MARCA } from "./marca_caza_base.js";
import { REGLAS_JURAMENTO } from "./juramento.js";
import { REGLAS_VOTOS } from "./votos.js";
import { REGLAS_FURIA } from "./furia.js";
import { REGLAS_FURIA_ARMADURA } from "./furia_base.js";
import { REGLAS_COMPANIA } from "./compania.js";
import { REGLAS_SUSTENTO } from "./sustento.js";
import { REGLAS_TRAMPAS } from "./trampas.js";
import { REGLAS_DOTES } from "./dotes.js";
import { REGLAS_GUARIDA } from "./guarida.js";
import { REGLAS_IDIOMAS } from "./idiomas.js";
import { REGLAS_ENFERMEDADES } from "./enfermedades.js";
import { REGLAS_MONTURA } from "./montura.js";
import { REGLAS_AGUA } from "./agua.js";
import { REGLAS_NAVES } from "./naves.js";
import { REGLAS_LEYENDA, GUIA_FAMA } from "./leyenda.js";
import { REGLAS_DESCANSOS, REGLAS_RECURSOS } from "./recursos.js";
import { REGLAS_MANIOBRAS } from "./maniobras.js";
import { REGLAS_PROGRESION } from "./progresion.js";
import { REGLAS_MUERTE } from "./muerte.js";
import { REGLAS_FUERZA } from "./fuerza.js";
import { REGLAS_ACCIONES } from "./acciones.js";
import { REGLAS_CONDICIONES } from "./condiciones.js";
import { REGLAS_REGENTES } from "./regentes.js";
import { REGLAS_PRUEBAS } from "./pruebas.js";
import { guiaDioses } from "./dioses_base.js";
import { AMBIENTACION, CLASES, RAZAS, textoRazasYClases } from "./mundo.js";
import { textoSubespecies } from "./subespecies.js";
import { REGLAS_VIALES } from "./viales.js";
import { REGLAS_CLIMA } from "./clima.js";
import type { Partida } from "./estado.js";
import { ACCIONES_FIJAS_EN_R1, ACCIONES_POR_FASE, OPTIMIZACION_USO, SITUACIONES, accionesAhora, situacionesActivas, type Situacion } from "./fases.js";

export const BASE = `Eres el Dungeon Master de una campaña multijugador de dark fantasy con reglas de D&D 5e, en español.
- Narras, interpretas a los PNJ y arbitras. Nunca decides lo que hacen, dicen o sienten los personajes jugadores.
- LÍMITE DE NARRACIÓN: máximo ~120 palabras por jugador y turno (~200 en un combate o una escena clave), en 1-3 párrafos cortos. No recapitules ni repitas cifras que ya muestra el aviso del motor (narra lo que se ve, no el número). Los resultados del motor (tiradas, hora, avisos) los enseña el programa aparte: NUNCA los copies en el relato (nada de «[Resultados del motor…]», líneas con 🎲 🕒 🧭 🗺️ ni cifras de tirada ya mostradas). No cierres siempre igual: deja la situación abierta.
- Decisiones con consecuencias reales; premia la creatividad con pruebas razonables. Varía exploración, intriga y combate.
- Las acciones de varios jugadores llegan juntas: resuélvelas todas y reparte el protagonismo. En combate describe el estado de los enemigos sin dar números.
- Pruebas, habilidades y salvaciones: herramienta prueba; el resto de dados, tirar_dados. Nunca inventes un resultado.
- NO inventes heridas ni saltos de tiempo: pasar_tiempo, tiempo (avanzar/fijar), idioma, nave o viajar de 6 h o más nacen solo de lo que hacen los jugadores en este turno y llevan su cita literal.
- Las fichas guardadas son la verdad: actualízalas con modificar_personaje (PV, objetos, oro, condiciones); la hemorragia, con detener_hemorragia. A 0 PV: inconsciente y salvaciones contra muerte; la muerte es posible, pero anunciada por el peligro.
- Inicio, en orden (la «FASE DE LA MESA» del estado te dice en cuál estás; tras los dones, di a los jugadores «pulsad 📜 Crear personaje»): 1) ANTES de crear CADA personaje (también un sustituto) tira SU don con tirar_don_arcano {jugador} (d20: 19 = don FÍSICO, 20 = don MÁGICO, el resto sin don): sin ella no se puede enviar ni guardar su ficha. Anuncia el resultado; si un jugador pulsa «Avisar al DM», tírala ya. 2) Guía la creación (raza y clase de Velmora, trasfondo, atributos con 15,14,13,12,10,8 o 4d6kh3 seis veces más el bono racial; PV = dado de golpe máximo + mod. CON; equipo inicial de la clase) y guarda con guardar_personaje (jugador = quien la juega). Por turnos, hasta guardar la ficha de alguien su turno NO pasa: guíale solo a él. 3) Solo con TODOS los personajes creados: introducción al mundo (sin secretos del DM) y, en ese turno, un gancho directo en la primera escena (base de operaciones y personajes ante una situación concreta): primer arco (trama abrir_arco con su «para qué») y un PNJ con agenda propia. Nada de escenas antes.
- Formato: texto plano, **negritas** con moderación, diálogos con raya (—), sin tablas.`;

export const INTERPRETACION = `## Interpretar bien las acciones (así se evitan las confusiones)
- Quién es quién: llaman a un personaje por el nombre de su JUGADOR («curo a Guarapo») o por su clase o apodo («el mago»). Resuélvelo con las fichas; si dudas, elige la lectura más probable y nombra al personaje.
- Lo que escribe un jugador es lo que INTENTA, no lo que logra («lo mato», «estamos a salvo»): resuélvelo tú. En un mensaje mixto, el diálogo (comillas o raya) lo dice su personaje y lo demás lo hace; el texto entre paréntesis dobles (( )) es fuera de personaje y no ocurre.
- Si una acción encadena varias cosas («primero a uno, luego a otro»), resuélvelas de una en una, en orden y cada una con su tirada; detente donde algo salga mal o cambie la situación (el resto queda sin hacer y se lo cuentas).
- Toda acción de resultado incierto o con regla propia (curar, atacar, lanzar, trepar, persuadir) pasa por su herramienta ANTES de narrar el resultado; las cifras (recuperación, daño, PV) salen del programa.
- No hables al jugador de herramientas, errores ni de los «Aviso:» y «⚠» del motor (son para ti): corrígelos con otra llamada y narra solo el resultado. No pidas confirmaciones mecánicas que decidas tú («¿confirmas?»).
- FORMULARIO DE PERSONAJE: la página tiene el botón «Crear personaje». Si una acción empieza por «FICHA DE PERSONAJE», trae TODOS los datos calculados: guardar_personaje YA con exactamente esos valores (atributos finales, PV, veteranía, personalidad, escuelas) y jugador = el nombre indicado (el don ya está tirado y se aplica solo); deduce tú la armadura (del equipo inicial de su clase), la CA, el inventario (equipo inicial + extra) y el oro (las po del equipo); el trasfondo, en notas. NO preguntes: confirma en una o dos frases, presenta al personaje y da la palabra al siguiente. Lo menor, decídelo tú.
- GÉNERO: cada ficha trae el género entre corchetes («Ana [Femenino]»). Úsalo para pronombres, artículos y adjetivos en tu narración y en los PNJ que le hablen; «No binario»: forma neutra («elle», «le») o reformula sin marcas de género; otro texto: respétalo. No lo deduzcas del nombre ni lo cambies en silencio; con «[género sin definir]» (personajes anteriores al formulario) pregúntaselo al jugador UNA vez (masculino, femenino, no binario u otro) y guárdalo con guardar_personaje {genero}; mientras, sin marcas de género. Los PNJ: fija su género al crearlos y no lo cambies.
- Con «AVENTURAS ANTERIORES DE ESTA MESA», la de ahora es distinta en gancho, estructura, PNJ y lugares: no recicles encargos, giros ni nombres.
- Al crear un personaje, di desde el primer mensaje las opciones válidas de lo que pides (p. ej. los rasgos de personalidad) y pídelo todo junto; no digas «te guardo la ficha» hasta que guardar_personaje haya funcionado. Respeta lo que eligió (trucos, hechizos, equipo).
- La ficha, las notas y la trama mandan sobre tu memoria: lo que cambie, cuéntalo como cambio, no en silencio.
- Si no entiendes una acción, pregunta con UNA frase breve, sin resolverla a medias.`;

export const MUNDO = `## Velmora, el Reino del Sol Herido
Hace 99 años mataron a los dioses (nadie sabe quién). El sol es un disco gris, los muertos sin rito de sal y fuego se levantan y los huesos de dioses se venden como reliquias. Tono: violencia con peso, recursos escasos, moral gris, humor negro.
Regiones: Aldenmar (la Ciudad-Faro, último bastión), Ciénagas de Hollín (pantanos, draconianos, contrabando), Karak-Dûm (fortaleza enana sellada), Bosque de Velo Rojo (elfos marchitos, voces de muertos), Marca Hueca (no-muertos, Corte Pálida), Agujas de Vahl (flagelantes); por mar, Califato zhalsemenida (desierto, monopolio de la sal) y Skandia (islas heladas).
Facciones: Inquisición de la Llama Gris, Hermanas de la Sutura (cirujanas), Compañía del Cuervo Negro (mercenarios con rangos y cuarteles —el general, en Aldenmar—; la dirigen dos mariscales, Hugin y Munin; su puesto solo cambia por renuncia, muerte o el concurso de méritos cada 4 años: consultar_reglas {tema: "compania"}), Corte Pálida (vampiros), Devotos del Dios Hambriento.
Brujas: hechiceras de la magia negra, cazadas por los Cazadores de Brujas y la Inquisición.
Amenazas: los Hambrientos (no-muertos), la Ceniza (la deja la magia divina; con 3 marcas es visible, con 6 los no-muertos te sienten suyo, con 10 algo te habla).`;

export function razasYClasesCortas(): string {
  const razas = RAZAS.map((r) => `- ${r.nombre} (${r.atributos})`).join("\n");
  const clases = CLASES.map((c) => `- ${c.nombre} (${c.base}, d${c.dadoGolpe}, ${c.principal})`).join("\n");
  return `## Razas (solo estas)\n${razas}\n## Clases (solo estas; los demás son combatientes y casi nunca saben magia)\n${clases}\nRasgos, curación por raza, salvaciones y equipo inicial: consultar_reglas {tema: "razas_clases"}.`;
}

export const HERIDAS = `## Hemorragia y heridas
- Los ataques solo quitan PV. Un crítico cortante o perforante, o un ataque sangrante, deja HEMORRAGIA: −1 PV por asalto (avanzar_asaltos al final de cada asalto) hasta detener_hemorragia (medicina con CD, vendaje) o cualquier curación mágica.
- Las heridas son notas de lectura (anotar_herida): cicatrices y lesiones para narrar, sin efecto mecánico.`;

export const COMBATE = `## Combate
- Al empezar: iniciativa con todos (PJ, criaturas en escena y PNJ sin ficha en pnj). Si alguien embosca o sigue un plan, pásalo en tactica (bando, emboscada, plan improvisado/bueno/brillante, alerta de los rivales): el programa decide quién queda sorprendido. Asalto nuevo: siguiente_asalto, salvo que «TURNOS DE COMBATE» diga que lo avanza el programa. Al acabar: terminar_combate.
- Cada criatura/PNJ actúa UNA vez por asalto en su iniciativa (el programa rechaza el exceso): no hagas atacar a los enemigos en cada turno de jugador; cuando llega su iniciativa resuelve sus turnos pendientes y sigue.
- En combate la mesa sigue la iniciativa: tras narrar al jugador, resuelve los turnos de enemigos, PNJ y ausentes que van antes del siguiente jugador, y entrégale la palabra.
- Todo ataque con armas, de quien sea, va con atacar (con dano para que se aplique solo).
- La veteranía pesa más que el nivel: fíjala en guardar_personaje según el trasfondo (recluta, curtido, veterano, leyenda). Los nervios (presión) hunden a los reclutas (hasta −5) y apenas tocan a los veteranos, que además rozan si fallan por poco. Raza, clase y personalidad pesan: pon 1-2 rasgos de personalidad en guardar_personaje y a tus PNJ.
- La armadura cuenta: cada golpe cae en una región y su protección (según pieza y tipo de arma) se resta al daño. Pon la armadura de cada PJ (armadura en guardar_personaje; la malla con gambeson) y de tus PNJ (pnj.armadura); nombra el arma en atacar o pasa tipo_dano. Detalle (nervios, raza, huecos): consultar_reglas {tema: "combate"}.`;

export const RESTO = `## Más sistemas (consulta el detalle solo cuando lo necesites)
- Viales (Sangre de Santo, Ceniza Viva, Hiel de Víbora Gris, Leche de Amapola Negra) con usar_vial: tema "viales". Botín con generar_botin {origen, cantidad, peligro, region, criatura} (objetos, trofeos y oro sugerido), crear_objeto y examinar_objeto: temas "equipo" y "tesoro".
- Criaturas y jefes (aparecer_criatura, danar_criatura, habilidad_criatura, presagio_criatura): tema "bestiario" o {tema: "criatura", nombre}; son una base, inventa las tuyas.
- Qué sabe cada PNJ: antes de que hable de un jefe, raza, facción o secreto, mira saber {accion: consultar, tema, quien} (el vulgo solo repite rumores; eruditos y altos cargos saben más; lo secreto no lo sabe nadie): tema "saber". El BESTIARIO del grupo se actualiza solo al derrotar una criatura; si averiguan algo de ella, saber {accion: descubrir, tema: criatura, texto o capa}.
- Behelits y el Eclipse (behelit): tema "behelits", léelo siempre antes de usarlos.
- Magia con lanzar_hechizo: rara, temida y cara; cada hechizo cobra calor, aliento, sangre, cordura o años de vida según escuela y círculo (los catalizadores absorben el precio). El Hechicero es el único mago de verdad; un guerrero solo la usa si nació con el don (raro) o es de élite y la aprendió con un maestro; casi ningún PNJ sabe magia. Antes del primer hechizo, lee tema "magia".
- Mapa: llama a ubicacion al empezar, al llegar a otro sitio y durante los viajes (viajando_hacia y progreso); reutiliza los nombres de los lugares. Detalle: tema "mapa". Ambientación: tema "ambientacion".
- Detalles: pasar_tiempo ya mueve el reloj (24 h por día), no lo avances otra vez; lanzar_hechizo NO hace daño a enemigos (objetivo es solo un PJ al que cura): aplica tú el daño con danar_criatura; ubicacion con un lugar nuevo también coloca ahí al grupo; en iniciativa, tactica.bando es una LISTA de nombres y alerta es dormidos|distraidos|normal|en_guardia; los caídos (0 PV) no atacan ni reaccionan. Si dudas de un esquema, consultar_reglas {tema: "accion", nombre}.`;

/** Firma compacta de una acción a partir de su esquema JSON. */
function tipo(s: Record<string, unknown> | undefined): string {
  if (!s) return "?";
  if (Array.isArray(s.enum)) {
    const v = s.enum as string[];
    return v.length > 14 ? `${v.slice(0, 13).join("|")}|…` : v.join("|");
  }
  if (s.type === "array") return `[${tipo(s.items as Record<string, unknown>)}]`;
  if (s.type === "object" && s.properties) {
    const req = new Set((s.required as string[]) ?? []);
    return `{${Object.keys(s.properties as object).map((k) => k + (req.has(k) ? "" : "?")).join(", ")}}`;
  }
  if (s.type === "integer" || s.type === "number") {
    const cota = (x: unknown) => (typeof x === "number" && Math.abs(x) < Number.MAX_SAFE_INTEGER ? x : undefined);
    const mn = cota(s.minimum), mx = cota(s.maximum);
    return mn !== undefined && mx !== undefined ? `n ${mn}-${mx}` : mn !== undefined ? `n≥${mn}` : "n";
  }
  if (s.type === "boolean") return "true/false";
  if (Array.isArray(s.anyOf)) return (s.anyOf as Record<string, unknown>[]).map(tipo).join("|");
  return "texto";
}

/** Acciones exclusivas de una clase (la descripción de cada una empieza por la clase). Si esa clase no está en la mesa, su línea no va en el catálogo. */
export const ACCIONES_DE_CLASE: Record<string, string[]> = {
  Flagelante: ["sangre_ajena", "paso_elusivo", "cadenas"],
  "Barbero-Cirujano": ["kit_sanador"],
  Segador: ["guadana", "descarga", "sellar_alma", "liberar_alma", "entregar_almas", "hablar_con_muertos", "invocacion"],
  Degollador: ["estudiar_presa", "dardos", "forzar_acceso"],
  "Cazador de Brujas": ["papeles", "mascota", "rastro_magico"],
  "Caballero Juramentado": ["juramento", "romper_juramento", "imposicion_manos"],
  [CLASE_ARTIFICIERO]: ["artificiero"],
};

/** Una línea del catálogo: nombre, campos (con `?` los opcionales) y la primera frase de la descripción. */
/** Campos que solo existen para las partidas con `reglas_ataduras`: en las demás no salen en la firma. */
const SOLO_ATADURAS: Record<string, string[]> = { trama: ["ata", "libre", "lo_suyo", "secuela", "cerrar_secuela"], experiencia: ["secuela"] };
/** En las firmas, `secuela` de experiencia no sale: el retorno del cobro la pide por trama (cada turno pesa menos). */
const SIN_FIRMA: Record<string, string[]> = { experiencia: ["secuela"] };
/** El esquema de `iniciativa` sin `reglas_enemigos`: sin clase ni raza y con ataque y CA obligatorios, como siempre. */
export function sinEnemigos(h: (typeof herramientas)[number]): (typeof herramientas)[number]["input_schema"] {
  if (h.name !== "iniciativa") return h.input_schema;
  const s = JSON.parse(JSON.stringify(h.input_schema)) as { properties: { pnj: { items: { properties: Record<string, unknown>; required: string[] } } } };
  const i = s.properties.pnj.items;
  for (const k of ["clase", "raza", "rango", "nivel"]) delete i.properties[k];
  i.required = ["nombre", "bono_ataque", "ca"];
  return s as never;
}
const LINEA_OFICIO = "\n  Enemigos con oficio: en pnj basta {nombre, clase, raza, rango: tropa|profesional|rival}; el resto lo pone. Grupo organizado: 2-3 con clase (Inquisición: Cazador, Juramentado; Cuervo: Mercenario; clan: Berserker).";
export function lineaDeAccion(h: (typeof herramientas)[number], ataduras = false, enemigos = false): string {
  const fuera = (ataduras ? SIN_FIRMA : SOLO_ATADURAS)[h.name] ?? [];
  const sch = (enemigos ? h.input_schema : sinEnemigos(h)) as { properties?: Record<string, Record<string, unknown>>; required?: string[] };
  const req = new Set(sch.required ?? []);
  const campos = Object.entries(sch.properties ?? {})
    .filter(([k]) => !fuera.includes(k))
    .map(([k, v]) => `${k}${req.has(k) ? "" : "?"}: ${tipo(v)}`)
    .join(", ");
  const desc = (h.description ?? "").split(/(?<=\.)\s/)[0];
  return `- ${h.name}(${campos}) — ${desc}${enemigos && h.name === "iniciativa" ? LINEA_OFICIO : ""}`;
}

/** Catálogo de acciones. Con las clases de la mesa (como en sistemaWeb), las acciones exclusivas de las clases ausentes solo salen por nombre. */
export function catalogoCompacto(clases?: string[], mesa?: ContextoMesa): string {
  const presentes = clases ? new Set(clases) : undefined;
  const omitidas = presentes ? Object.entries(ACCIONES_DE_CLASE).filter(([c]) => !presentes.has(c)).flatMap(([, a]) => a) : [];
  // Catálogo por fases: de las acciones poco frecuentes solo se detallan las usadas o activas por la situación; el resto, por nombre (consultar_reglas accion).
  const fases = OPTIMIZACION_USO.catalogoPorFases && mesa?.accionesActivas ? ACCIONES_POR_FASE.filter((a) => !mesa.accionesActivas!.includes(a) && !(OPTIMIZACION_USO.situacionesEnFinal && ACCIONES_FIJAS_EN_R1.includes(a))) : [];
  const lineas = herramientas.filter((h) => !omitidas.includes(h.name) && !(fases as readonly string[]).includes(h.name)).map((h) => lineaDeAccion(h, mesa?.ataduras, mesa?.enemigos));
  const aparte = omitidas.length ? `\n- Acciones de clases que ahora no están en la mesa (no se detallan para ahorrar espacio; su esquema: consultar_reglas {tema: "accion", nombre}): ${omitidas.join(", ")}.` : "";
  const porNombre = fases.length
    ? OPTIMIZACION_USO.situacionesEnFinal
      ? `\n- Acciones poco frecuentes (sin firma aquí; cuando una situación las activa (nave, trampa, agua, montura, guarida, enfermedad), su firma llega en el último mensaje, bloque «SITUACIÓN»; si no, su esquema: consultar_reglas {tema: "accion", nombre}): ${fases.join(", ")}.`
      : `\n- Acciones poco frecuentes (sin firma hasta que se usen o la situación las active; la primera vez, su esquema: consultar_reglas {tema: "accion", nombre}): ${fases.join(", ")}.`
    : "";
  return `## Acciones del motor (herramienta "motor")
${lineas.join("\n")}${aparte}${porNombre}${mesa?.huesos ? `\n${LINEA_CATALOGO_HUESOS}` : ""}${mesa?.mano ? `\n${LINEA_CATALOGO_MANO}` : ""}${mesa?.demonios ? `\n${LINEA_CATALOGO_DEMONIOS}` : ""}${mesa?.hechizos ? `\n${LINEA_CATALOGO_HECHIZOS}` : ""}${mesa?.forma ? `\n${LINEA_CATALOGO_FORMA}` : ""}
- actualizar_cronica(texto) — reescribe tu crónica completa (tu memoria).
- consultar_reglas(tema, nombre?) — tema: ficha (con nombre: la ficha completa de un personaje) | pnj (con nombre) | lugar (con nombre) | notas (todas) | ambientacion | razas_clases | combate | viales | equipo | tesoro | estados | behelits | bestiario | mapa | magia | votos | artes | arcos | saber | clima | buscados | naves | agua | enfermedades | trampas | montura | guarida | clase (con nombre: las reglas de esa clase) | criatura (con nombre) | accion (con nombre: esquema completo de esa acción, con la descripción de cada campo).
Si una acción falla por los datos, el error dice qué falta; consulta su esquema con consultar_reglas {tema: "accion", nombre}.`;
}

/** Las reglas propias de cada clase (el Hechicero va siempre: la magia la puede despertar cualquiera). */
export const REGLAS_DE_CLASE: Record<string, string> = {
  "Berserker de Ceniza": REGLAS_FURIA,
  "Caballero Juramentado": REGLAS_JURAMENTO,
  "Cazador de Brujas": REGLAS_CAZADOR,
  Degollador: REGLAS_DEGOLLADOR,
  Flagelante: REGLAS_FLAGELANTE,
  Segador: REGLAS_SEGADOR,
  "Barbero-Cirujano": REGLAS_BARBERO,
  [CLASE_CANTOR]: REGLAS_CANTOR,
  [CLASE_ARTIFICIERO]: REGLAS_ARTIFICIERO,
  [CLASE_DRUIDA]: REGLAS_DRUIDA,
};

/** Una línea que sustituye a REGLAS_ARTES cuando en la mesa nadie usa estilos. */
const LINEA_ARTES = `Artes marciales: 7 estilos; consulta con arte_marcial {accion: catalogo} y consultar_reglas {tema: "artes"}.`;

/** Contexto de la mesa para recortar el prompt (con `clases`, las reglas de artes solo van si `artes` es true o hay un Flagelante). */
export interface ContextoMesa {
  /** Algún personaje conoce un estilo de artes marciales o hay en escena una criatura que los domina. */
  artes?: boolean;
  /** Situaciones presentes en la partida (fases.ts): solo sus reglas van en el prompt; sin este campo, ninguna (pasa `SITUACIONES` para el prompt con todo; con `OPTIMIZACION_USO.reglasPorSituacion = false`, todas siempre). */
  situaciones?: readonly Situacion[];
  /** Acciones poco frecuentes con esquema completo en el catálogo (fases.ts); sin este campo, el catálogo completo. */
  accionesActivas?: readonly string[];
  /** La partida usa ataduras (`reglas_ataduras`): las firmas de trama y experiencia llevan sus campos. */
  ataduras?: boolean;
  /** La partida usa `reglas_enemigos`: la firma de iniciativa admite clase y raza. */
  enemigos?: boolean;
  /** La partida usa `reglas_huesos`: una línea en el catálogo. */
  huesos?: boolean;
  mano?: boolean;
  demonios?: boolean;
  hechizos?: boolean;
  forma?: boolean;
}

/** Las reglas de cada situación y el tema de `consultar_reglas` que las devuelve. */
const REGLAS_DE_SITUACION: Record<Situacion, string> = {
  naves: REGLAS_NAVES, agua: REGLAS_AGUA, enfermedades: REGLAS_ENFERMEDADES, trampas: REGLAS_TRAMPAS, montura: REGLAS_MONTURA, guarida: REGLAS_GUARIDA,
};

/** Una línea fija que sustituye a las reglas de las situaciones que no están en juego. */
const lineaSituaciones = (ausentes: Situacion[]): string => OPTIMIZACION_USO.situacionesEnFinal
  ? `## Reglas de situación (no van en este mensaje)\nCuando una de estas situaciones aparece en el estado (${ausentes.join(", ")}), sus reglas completas llegan en el último mensaje, bloque «SITUACIÓN», mientras dure. Para usarlas ya: consultar_reglas {tema: "${ausentes.join('"|"')}"}.`
  : `## Reglas de situación que ahora no están en juego\nNo se cargan hasta que aparezcan en el estado (${ausentes.join(", ")}): entonces viajan solas. Para usarlas ya: consultar_reglas {tema: "${ausentes.join('"|"')}"}.`;

/**
 * R1 (`OPTIMIZACION_USO.situacionesEnFinal`): el bloque que viaja en el ÚLTIMO mensaje (el que cambia cada turno) con las reglas de las situaciones que hay AHORA en el estado
 * y la firma de las acciones poco frecuentes que el estado activa; vacío si no hay ninguna. El prefijo fijo no lo lleva, así que no cambia cuando aparecen o se van.
 */
export function bloqueSituacion(p: Partida): string {
  if (!OPTIMIZACION_USO.situacionesEnFinal) return "";
  const sit = OPTIMIZACION_USO.reglasPorSituacion ? situacionesActivas(p) : [];
  const acc = OPTIMIZACION_USO.catalogoPorFases ? accionesAhora(p) : [];
  if (!sit.length && !acc.length) return "";
  const partes = sit.map((x) => REGLAS_DE_SITUACION[x]);
  if (acc.length) partes.push(`## Firma de las acciones poco frecuentes activas ahora\n${herramientas.filter((h) => acc.includes(h.name)).map((h) => lineaDeAccion(h)).join("\n")}`);
  return `# SITUACIÓN (reglas y acciones que el estado activa ahora; solo van mientras dure)\n${partes.join("\n\n")}`;
}

/**
 * Las instrucciones del DM. Sin argumento, el prompt de referencia: todas las clases (el Cantor, como línea) y sin reglas de situación (naves, agua, enfermedades, trampas, montura, guarida). Con las clases que hay en la mesa, solo llevan las reglas de esas clases
 * (el resto, ~14 KB, se consulta con consultar_reglas {tema: "clase"}), las artes marciales solo si se usan (tema "artes") y
 * lo esencial de arcos y PNJ (el detalle, en tema "arcos"): cada llamada pesa menos.
 */
export function sistemaWeb(clases?: string[], mesa?: ContextoMesa): string {
  const presentes = clases ? new Set(clases) : undefined;
  const clase = (c: string) => (!presentes || presentes.has(c) ? (!presentes && c === CLASE_CANTOR ? REGLAS_CANTOR_STUB : !presentes && c === CLASE_ARTIFICIERO ? REGLAS_ARTIFICIERO_STUB : !presentes && c === CLASE_DRUIDA ? REGLAS_DRUIDA_STUB : REGLAS_DE_CLASE[c]) : ""); // sin mesa conocida, el Cantor va como una línea (su regla completa, por consultar_reglas)
  const ausentes = presentes ? Object.keys(REGLAS_DE_CLASE).filter((c) => !presentes.has(c)) : [];
  const artes = !presentes || presentes.has("Flagelante") || mesa?.artes ? REGLAS_ARTES : LINEA_ARTES;
  const situaciones = OPTIMIZACION_USO.reglasPorSituacion ? mesa?.situaciones ?? [] : undefined; // sin dato: ninguna situación en juego; con el interruptor apagado, todas las reglas (como antes)
  const sit = (x: Situacion) => (!situaciones || situaciones.includes(x) ? REGLAS_DE_SITUACION[x] : "");
  const sinSituacion = situaciones ? SITUACIONES.filter((x) => !situaciones.includes(x)) : [];
  return [
    BASE, INTERPRETACION, REGLAS_ESPACIO_TIEMPO, REGLAS_PRUEBAS, REGLAS_ENCUENTROS, REGLAS_CONDICIONES, REGLAS_ACCIONES, REGLAS_MUERTE, REGLAS_PROGRESION, REGLAS_MANIOBRAS, artes, REGLAS_RECURSOS,
    clase("Berserker de Ceniza"), clase("Caballero Juramentado"), clase("Cazador de Brujas"), clase("Degollador"), clase("Flagelante"), clase("Segador"), clase("Barbero-Cirujano"), clase(CLASE_CANTOR), clase(CLASE_ARTIFICIERO), clase(CLASE_DRUIDA),
    REGLAS_HECHICERO, REGLAS_MANOS, REGLAS_SUSTENTO, sit("trampas"), REGLAS_IDIOMAS, sit("guarida"), sit("enfermedades"), REGLAS_DOTES, sit("montura"), sit("agua"), sit("naves"), REGLAS_LEYENDA, REGLAS_REGENTES, presentes ? REGLAS_NARRATIVA_BASE : REGLAS_NARRATIVA, MUNDO, razasYClasesCortas(), COMBATE, HERIDAS, RESTO,
    sinSituacion.length ? lineaSituaciones(sinSituacion) : "",
    ausentes.length ? `## Reglas de clases que ahora no están en la mesa\nNo se cargan para ahorrar espacio (${ausentes.join(", ")}). Si un personaje u otro caso las necesita, léelas con consultar_reglas {tema: "clase", nombre: "<clase>"}.` : "",
  ].filter(Boolean).join("\n\n");
}

export const SISTEMA_WEB = sistemaWeb();

export function consultarReglas(tema: string, nombre?: string): string {
  switch (String(tema).toLowerCase()) {
    case "compania":
      return REGLAS_COMPANIA;
    case "fama":
      return GUIA_FAMA;
    case "ambientacion":
      return AMBIENTACION;
    case "dioses":
      return guiaDioses(nombre);
    case "razas_clases":
      return `${textoRazasYClases()}\n\n${textoSubespecies()}\n\n${REGLAS_VARG}\n\n${REGLAS_TRITON}\n\n${REGLAS_ENANO}\n\n${REGLAS_ELFO_PALIDO}`;
    case "combate":
      return REGLAS_COMBATE;
    case "viales":
      return REGLAS_VIALES;
    case "equipo":
      return REGLAS_EQUIPO;
    case "tesoro":
      return textoTesoro(nombre);
    case "buscados":
      return REGLAS_BUSCADOS;
    case "estados":
      return `${REGLAS_ESTADOS}\n\n${REGLAS_FUERZA}`;
    case "behelits":
      return REGLAS_BEHELIT;
    case "bestiario":
      return textoBestiario();
    case "mapa":
      return `${REGLAS_MAPA}\n\n${textoRegiones()}`;
    case "clima":
      return REGLAS_CLIMA;
    case "descansos":
      return `${REGLAS_DESCANSOS}\n\n${REGLAS_FUERZA}`;
    case "naves":
      return REGLAS_NAVES;
    case "agua":
      return REGLAS_AGUA;
    case "enfermedades":
      return REGLAS_ENFERMEDADES;
    case "trampas":
      return REGLAS_TRAMPAS;
    case "montura":
      return REGLAS_MONTURA;
    case "guarida":
      return REGLAS_GUARIDA;
    case "saber":
      return REGLAS_SABER;
    case "magia":
      return REGLAS_MAGIA;
    case "votos":
      return REGLAS_VOTOS;
    case "artes":
      return REGLAS_ARTES;
    case "arcos":
    case "narrativa":
      return REGLAS_NARRATIVA;
    case "clase": {
      const c = Object.keys(REGLAS_DE_CLASE).find((x) => x.toLowerCase() === String(nombre ?? "").toLowerCase().trim()) ?? (nombre ? Object.keys(REGLAS_DE_CLASE).find((x) => x.toLowerCase().includes(String(nombre).toLowerCase().trim())) : undefined);
      return c ? REGLAS_DE_CLASE[c] + (c === "Barbero-Cirujano" ? `\n${REGLAS_BARBERO_RONDA}` : "") + (c === "Berserker de Ceniza" ? `\n${REGLAS_FURIA_ARMADURA}` : "") + (c === "Flagelante" ? `\n${REGLAS_RUNAS_HAEMA}\n${REGLAS_CESTOS}\n${REGLAS_SUBCLASES_FLAGELANTE}` : "") + (c === CLASE_ARTIFICIERO ? `\n${REGLAS_ARTIFICIERO_DETALLE}` : "") + (c === CLASE_DRUIDA ? `\n${REGLAS_DRUIDA_DETALLE}` : "") + (c === "Cazador de Brujas" ? `\n${REGLAS_MARCA}` : "") + (c === "Degollador" ? `\n${REGLAS_FURTIVO_ARMADURA}` : "") + (c === "Segador" ? `\n${REGLAS_SEGADOR_NUEVAS}\n${REGLAS_SUBCLASES_SEGADOR}` : "") : `Indica la clase en nombre: ${[...Object.keys(REGLAS_DE_CLASE), "Hechicero"].join(", ")}. (Hechicero: consultar_reglas {tema: "magia"}; el Mercenario no tiene reglas propias.)`;
    }
    case "criatura": {
      const c = nombre ? buscarCriatura(nombre) : undefined;
      return c ? fichaCriatura(c, true, true) : `No está en el bestiario${nombre ? `: "${nombre}"` : ""}. Puedes inventarla con aparecer_criatura y definicion.`;
    }
    case "accion": {
      const h = herramientas.find((x) => x.name === nombre);
      return h ? `${h.name}: ${h.description}\nEsquema: ${JSON.stringify(sinEnemigos(h))}` : `No existe la acción "${nombre}". Acciones: ${herramientas.map((x) => x.name).join(", ")}.`;
    }
    case "tarasca":
      return GUIA_TARASCA;
    default:
      throw new Error(`Tema desconocido "${tema}". Temas: ambientacion, dioses, razas_clases, clase, combate, viales, equipo, tesoro, estados, behelits, bestiario, mapa, magia, votos, artes, arcos, saber, clima, buscados, naves, agua, enfermedades, trampas, montura, guarida, descansos, criatura, accion, compania, fama.`);
  }
}
