// Experiencia y subida de nivel (reglas básicas de D&D 5e): tabla de PX, PV por nivel, aumentos de característica y
// los rasgos de clase hasta el nivel 7 (se desbloquean dos niveles después de la tabla base; ver niveles.ts). Más allá del 7 el programa sigue dando PV, competencia y aumentos, y el DM
// diseña los rasgos de clase nuevos.
import { CAZADOR_SEGUNDA_MARCA, CAZADOR_TACTICA, cazadorNuevo, MARCA, RASGO_TACTICA } from "./marca_caza_base.js";
import { INDOMITO, NIVEL_SEGUNDA_SUBITA, NIVELES_INDOMITO, usosIndomito } from "./indomito_base.js";
import { segadorNuevo } from "./segador_base.js";
import { NIVEL_SUBCLASE } from "./subclases_flagelante_base.js";
import { tomarDote } from "./dotes.js";
import { tiene } from "./dotes_base.js";
import { tirar } from "./dados.js";
import { despertarMagia, ajustarMaestriaHechicero } from "./magia.js";
import type { Partida, Personaje } from "./estado.js";
import { CLASES } from "./mundo.js";
import { nvl, NIVEL_ATAQUE_ADICIONAL, NIVEL_PRESA_MARCADA, NIVEL_VETERANO } from "./niveles.js";
import { CON_ATAQUE_ADICIONAL } from "./rasgos.js";
import { ajustarPvRuna, resumenCestos } from "./runas_haema_base.js";
import { ATRIBUTOS, mod, valor, type Atributo, pvPorCon } from "./reglas.js";

/** PX necesarios para llegar a cada nivel (índice = nivel − 1). */
export const PX_NIVEL = [0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000, 85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000];
export const NIVEL_MAX = 20;
export const NIVELES_AUMENTO = [4, 8, 12, 16, 19];
/** PX por peligro de la criatura (1-5), como el valor de desafío de 5e. */
export const PX_PELIGRO: Record<number, number> = { 1: 50, 2: 450, 3: 1800, 4: 5000, 5: 15000 };
/** Los jefes (criaturas únicas, con nombre propio) valen la mitad más que un monstruo del mismo peligro. */
export const pxCriatura = (c: { peligro: number; categoria?: string }): number => Math.round((PX_PELIGRO[c.peligro] ?? 0) * (c.categoria === "jefe" ? 1.5 : 1));

const RASGOS_BASE: Record<string, Record<number, string[]>> = {
  "Mercenario del Cuervo": {
    2: ["Acción súbita (1 por descanso corto): una acción adicional en su turno"],
    4: [],
  },
  "Berserker de Ceniza": {
    2: ["Ataque temerario: ventaja en sus ataques cuerpo a cuerpo de FUE, pero los ataques contra él tienen ventaja", "Sentido del peligro: ventaja en salvaciones de DES contra efectos que pueda ver"],
    3: ["Furia lúcida: el trance de la furia se aclara; ya distingue aliados de enemigos", "Furia (3 usos por descanso largo)", "Senda de la Ceniza: en furia, la ceniza de su piel arde: los atacantes cuerpo a cuerpo que lo golpean sufren 1d4 de fuego"],
    5: ["Movimiento rápido: +3 m de velocidad sin armadura pesada", "Furia que contiene la sangre: mientras dura la furia, su hemorragia deja de sangrar (se reabre al terminar)"],
    6: ["Furia (4 usos por descanso largo)"],
  },
  "Caballero Juramentado": {
    2: ["Estilo de combate", "Castigo divino (atacar {castigo: true}): al impactar, gasta 5 PV de su reserva para +2d8 de daño radiante (3d8 con 3 votos, 4d8 con 5; un dado más contra no-muertos y malditos)"],
    3: ["Salud divina: casi inmune a las enfermedades comunes (+5 a esas salvaciones)", "Ventaja de cada voto: mientras cumple un voto jurado, obtiene su ventaja concreta (la ficha la muestra)"],
    4: ["Sentido divino mayor: su alcance sube a 36 m"],
    5: ["Luz contra la Podre: su luz purga la Podre de lo que toca (ambientación: sin efecto en las reglas)"],
  },
  "Cazador de Brujas": {
    2: ["Estilo de combate"],
    3: ["Conciencia primigenia: siente a no-muertos, brujos y hechiceros a 9 m", "Rastro: ahora sabe el rumbo del casteador"],
    4: [],
    5: ["Rastro: ahora sabe la región del casteador"],
    7: ["Rastro: ahora sabe el lugar exacto del casteador"],
    8: ["Runas que curan: dentro de las runas, cada asalto se cierra una herida leve y cada tres asaltos una moderada baja un nivel"],
    10: ["Rastro: reconoce al casteador por su nombre y puede seguirlo en tiempo real"],
  },
  Degollador: {
    2: ["Acción astuta: acción adicional para Correr, Retirarse, Esconderse o forzar un acceso (Entrar y salir)"],
    3: ["Ataque furtivo 2d6", "Filo del asesino: ventaja en la iniciativa y crítico automático al impactar a un sorprendido", "Entrar y salir: no falla al abrir nada de CD 15 o menos"],
    4: ["Ojos de gato: ve en la oscuridad a 18 m (el doble si su raza ya veía en ella)"],
    5: ["Esquiva asombrosa: reacción para reducir a la mitad el daño de un ataque que ve", "Ataque furtivo 3d6"],
    8: ["Ojos en la espalda: +5 para notar emboscadas, reacciona aunque lo hayan sorprendido y los ataques por la espalda o el flanco no dan ventaja al atacante"],
  },
  Flagelante: {
    2: ["Devolver el dolor: reacción; cuando un enemigo a su alcance le hace daño, le devuelve (nivel de dolor)d4 de daño, una vez por asalto", "Movimiento sin armadura: +3 m"],
    3: ["Contacto con la sangre: curación pasiva; ya no necesita untarla, el mero contacto con la sangre de un enemigo al que hiere cuerpo a cuerpo lo cura (1d6 PV, cierra hemorragias y baja un nivel su herida más grave, una vez por asalto)", "Desviar proyectiles: reacción para reducir 1d10 + DES + nivel el daño de un proyectil", `Runas de Haema: 2.ª casilla de tatuaje (grabar_runa). Cestos de sangre: ${resumenCestos(2)}`],
    4: ["Caída lenta: reduce el daño de caída en 5 × nivel"],
    5: ["Paso elusivo (paso_elusivo, reacción): se aparta del ataque con una tirada de Acrobacias; con el dolor al máximo (nivel 4) es una esquiva automática que no falla nunca", "Golpe aturdidor (1 uso por descanso corto): CON CD 8 + competencia + SAB o queda aturdido hasta el final de su próximo turno"],
    7: [`Runas de Haema: 3.ª casilla de tatuaje. Cestos de sangre: ${resumenCestos(3)}`],
    11: [`Runas de Haema: 4.ª casilla de tatuaje. Cestos de sangre: ${resumenCestos(4)}`],
  },
  Segador: {
    2: ["Invocaciones de Neter (invocacion): elige dos (Ojos del dios muerto, Presencia sepulcral, Voz de los muertos, Piel de hueso)", "Sellar almas (sellar_alma): tras herir a un vivo con la guadaña, sella su habilidad firma; sostiene hasta la mitad de su nivel almas", "Descarga con dos usos por descanso corto"],
    3: ["Don del pacto: su guadaña ahora cuenta como mágica"],
    5: ["Descarga sobrenatural: dos rayos", "Tercera invocación; la Deuda de Neter pesa ×2"],
    9: ["Cuarta invocación; la Deuda de Neter pesa ×3"],
  },
  Hechicero: {
    2: ["Recuperación arcana (usar_recurso, 1 vez al día; 2 desde el nivel 11): en cualquier momento, sin necesidad de descansar, recupera calor o aliento gastado igual a la mitad de su nivel (redondeando arriba); se recarga con el descanso largo"],
    3: ["Dominio de lo menor: sin catalizador, los hechizos dos círculos por debajo de su máximo no le cuestan nada y los de un círculo por debajo, la mitad. Su bastón sirve de catalizador (calor, aliento o cordura)"],
    5: ["Maestro: lanza hasta el círculo 3 con +4 al lanzamiento e inventa UN hechizo propio de su primer tipo, hasta círculo 3 (inventar_hechizo)", "Segundo tipo de magia: aparece en su grimorio como capítulo y lo estudia él solo, sin maestro (aprender_tipo, 8 h de reloj); el del don arcano ya los domina todos"],
    9: ["Archimago: lanza hasta el círculo 4 con +6, inventa un segundo hechizo propio de su primer tipo (hasta círculo 4) y su Recuperación arcana es dos veces al día", "Tercer tipo de magia (el máximo para quien estudió en escuela): otro capítulo de su grimorio, 8 h de estudio sin maestro"],
    13: ["Solo con el don arcano: Ascendido, lanza hasta el círculo 5 con +8. No hay poder en Velmora por encima del suyo: ni regentes, ni leyendas, ni los vestigios de los dioses muertos"],
  },
  "Barbero-Cirujano": {
    2: ["Mano de cirujano mejorada: +1 más a toda tirada de tratamiento", "Cuidados de estado (1/descanso corto), Ungüento (1/descanso corto) y Frío de quirófano que ralentiza a un enemigo (1/descanso corto), con usar_recurso"],
    3: ["Corte limpio: al tratar una herida, las complicaciones por fallo pegan la mitad"],
    5: ["Mano firme (2/descanso largo)"],
    7: ["Ungüentos: 2 por descanso corto"],
  },
  "Cantor de Pira": {
    2: ["Canto: 3 usos por descanso corto", "Contracanto (quita asustado y hechizado a un aliado) y Disonancia (asusta un instante a un enemigo)", "Canción de descanso (automática en el descanso corto): cada aliado que oye recupera un dado (d6; d8 desde el nivel 11, d10 desde el 15) más el mod. de CAR del Cantor, sin pasar de la mitad de sus PV máximos; 2 veces como mucho entre descansos largos"],
    5: ["Disonancia a 2 enemigos y Contracanto a 2 aliados", "Inspiración d8 y un uso más", "Pericia en 2 habilidades más (por defecto Percepción y Sigilo; elige con modificar_personaje {pericias})", "Secretos mágicos: es adepto (CAR) y aprende 2 hechizos de la lista cerrada del Cantor (modificar_personaje {agregar_hechizos}; ver consultar_reglas clase Cantor de Pira)"],
    7: ["Contracanto a 3 aliados"],
    9: ["Inspiración d10 y un uso más; Canto: 4 usos por descanso corto", "Secretos mágicos: 2 más (4 en total)"],
    13: ["Inspiración d12 y un uso más", "Secretos mágicos: 2 más (6 en total)"],
  },
  Artificiero: {
    2: ["Infusiones: 3 activas a la vez y 4 planos conocidos"],
    5: ["Infusiones: 4 activas y 5 planos", "Autómata: Golpe de pistón 1d8", "Granada de ceniza: +1d6 · Ancla magnética: 2 usos", "Magia de apoyo: 3 hechizos", "Competencias de oficio: una tercera a elegir (artificiero {accion: competencias})"],
    9: ["Infusiones: 5 activas y 6 planos; Arma de ceniza +2", "Autómata: Golpe de pistón 1d10", "Granada de ceniza: +1d6 y 3 usos · Pulso eléctrico y Torreta: 2 usos · Reparar: 4 usos", "Magia de apoyo: 4 hechizos y círculo 3"],
    13: ["Granada de ceniza: +1d6"],
  },
  Druida: {
    2: ["Espacios de conjuro: 4 (3 de círculo 1 y 1 de círculo 2) y el invocado crece (14 PV base)"],
    5: ["Segundo invocado (el segundo, con la mitad de PV): 2 invocados a la vez", "Oso (bestia grande)", "Espacios de conjuro: 5 · Tejer savia: 4 usos", "Magia elemental: 3 hechizos", "El invocado sube de potencia (24 PV base, 1d8+3)"],
    9: ["Espacios de conjuro: 6 (con el círculo 3) · el invocado sube de potencia (36 PV base, 1d10+4)", "Magia elemental: 4 hechizos y círculo 3"],
    13: ["El invocado sube de potencia (50 PV base, 2d6+5)", "Espacios de conjuro: 9 (con el círculo 4)", "Magia elemental: círculo 4 (Cárcel de agua) · Marea (rasgo: 10d8 de agua, 1 vez por descanso largo)"],
    17: ["Diluvio (rasgo: 10d6 de agua por asalto durante 1 minuto, 1 vez por descanso largo)"],
  },
};

/** Rasgos de combate que llegan en un nivel REAL fijo, sin desplazar (excepciones deliberadas de niveles.ts). */
const ANTICIPADOS: Record<string, { nivel: number; rasgo: string }[]> = {
  "Mercenario del Cuervo": [{ nivel: NIVEL_VETERANO, rasgo: "Veterano de compañía: los críticos con 19-20 en el d20" }],
  "Cazador de Brujas": [{ nivel: NIVEL_PRESA_MARCADA, rasgo: "Presa marcada: una vez por turno, +1d8 de daño a una criatura que ya esté herida" },
    // niveles REALES en que el motor sube la potencia (potenciaDe) y entrega el urumi
    { nivel: 3, rasgo: "Runas de potencia 2 (dominan a seres de peligro 2)" },
    { nivel: 5, rasgo: "Urumi: como veterano del oficio, recibe un urumi (espada-látigo de láminas de acero, 1d8 cortante, alcance 3 m) que sustituye a su látigo de metal" },
    { nivel: 6, rasgo: "Runas de potencia 3 (dominan a seres de peligro 3)" },
    { nivel: 9, rasgo: "Runas de potencia 4 (dominan a seres de peligro 4)" },
    { nivel: 12, rasgo: "Runas de potencia 5 (dominan hasta a los jefes de peligro 5)" }],
  // Artificiero: Pericia (doble competencia) en los niveles REALES 5 y 9 (como la fusión: +1 CA en cada uno), sin desplazar.
  Artificiero: [
    { nivel: 5, rasgo: "Fusión con el autómata como armadura (artificiero {accion: fusionar}): CA 12 + DES (máx. 2) + 1 · Pericia: competencia doble en una de sus competencias fijas (por defecto Arcanos; elige con artificiero {accion: competencias, pericias}) · Fusión: +1 a la CA" },
    { nivel: 9, rasgo: "Pericia: competencia doble en una segunda competencia fija (por defecto Investigación) · Fusión: +1 a la CA" },
  ],
};

/** Ataque adicional: EXCEPCIÓN deliberada al desplazamiento. Llega en el nivel real NIVEL_ATAQUE_ADICIONAL (4), no en nvl(5) (7). */
const ATAQUE_ADICIONAL: Record<string, string> = Object.fromEntries(
  [...CON_ATAQUE_ADICIONAL].map((c) => [c, c === "Segador" ? "Ataque adicional: puede atacar dos veces con la guadaña" : "Ataque adicional: puede atacar dos veces cuando hace la acción de Atacar"]),
);

/** Rasgos de clase por nivel REAL: lo que la tabla base desbloquea en el nivel n llega en nvl(n) (dos niveles después; ver niveles.ts), salvo las excepciones de niveles.ts (Ataque adicional en el 4; Presa marcada y Veterano de compañía en el 3). */
export const RASGOS_NIVEL: Record<string, Record<number, string[]>> = Object.fromEntries(
  Object.entries(RASGOS_BASE).map(([clase, t]) => {
    const real: Record<number, string[]> = Object.fromEntries(Object.entries(t).map(([n, r]) => [nvl(Number(n)), [...r]]));
    if (ATAQUE_ADICIONAL[clase]) real[NIVEL_ATAQUE_ADICIONAL] = [ATAQUE_ADICIONAL[clase], ...(real[NIVEL_ATAQUE_ADICIONAL] ?? [])];
    for (const a of ANTICIPADOS[clase] ?? []) real[a.nivel] = [a.rasgo, ...(real[a.nivel] ?? [])];
    return [clase, real];
  }),
);

/** Segador de una partida nueva (`reglas_segador`): lo que cambia en su tabla, por nivel REAL (docs/SEGADOR.md). */
function rasgosSegadorNuevo(subclases: boolean): Record<number, string[]> {
  const t: Record<number, string[]> = { ...RASGOS_NIVEL.Segador };
  t[nvl(2)] = [ATAQUE_ADICIONAL.Segador, "Invocaciones de Neter (invocacion): elige dos entre ocho", "Sellar almas (sellar_alma): sostiene hasta la mitad de su nivel almas; si el dueño muere, la conserva como alma segada", "Descarga con dos usos por descanso corto"];
  t[nvl(5)] = ["Descarga sobrenatural: dos rayos", "Tercera invocación; la Deuda de Neter pesa ×2 y cada muerte paga su peligro +1", "Quemar un alma (usar_recurso): curarse, +2d8 necrótico a un golpe o repetir una salvación; una vez por asalto"];
  t[nvl(9)] = ["Cuarta invocación; cada muerte paga su peligro +2"];
  t[nvl(11)] = ["Guadaña hambrienta: +1d6 necrótico contra quien está por debajo de la mitad de sus PV"];
  t[nvl(13)] = ["Quinta invocación"];
  t[nvl(15)] = ["Avatar de la cosecha (1 vez por descanso largo): 1 minuto con ventaja en sus ataques; si cae a 0 PV quema un alma y queda en 1"];
  if (subclases) { // reglas_segador 2: subclases (docs/SEGADOR_SUBCLASES.md), niveles reales 3, 6, 10 y 14
    t[NIVEL_SUBCLASE] = [...(t[NIVEL_SUBCLASE] ?? []), "Subclase, una sola vez (modificar_personaje {subclase}): Filo de la siega, Sembrador, Pastor de sombras o Acreedor"];
    for (const n of [nvl(4), nvl(8), nvl(12)]) t[n] = [...(t[n] ?? []), "Nuevo rasgo de subclase"];
  }
  return t;
}
/** Mercenario de una partida nueva (`reglas_clases` 3): la de siempre más Indómito en los niveles reales 9, 13 y 17. */
function rasgosMercenarioNuevo(): Record<number, string[]> {
  const t: Record<number, string[]> = { ...RASGOS_NIVEL["Mercenario del Cuervo"] };
  NIVELES_INDOMITO.forEach((n, i) => { t[n] = [...(t[n] ?? []), i ? `${INDOMITO}: ${i + 1} usos por descanso largo` : `${INDOMITO} (1 por descanso largo): repite una salvación fallida y se queda con la segunda tirada; al fallarla o preparado de antemano (usar_recurso)`]; });
  t[NIVEL_SEGUNDA_SUBITA] = [...(t[NIVEL_SEGUNDA_SUBITA] ?? []), "Acción súbita: 2 usos por descanso corto (una por turno)"];
  return t;
}
/** Cazador de Brujas de una partida nueva (`reglas_clases` 4): la de siempre más la Táctica de supervivencia y la segunda Marca. */
function rasgosCazadorNuevo(): Record<number, string[]> {
  const t: Record<number, string[]> = { ...RASGOS_NIVEL["Cazador de Brujas"] };
  t[NIVEL_PRESA_MARCADA] = (t[NIVEL_PRESA_MARCADA] ?? []).map((r) => (r.startsWith("Presa marcada") ? `${r}, o a la que tenga marcada` : r));
  for (const n of Object.keys(t).map(Number)) t[n] = t[n]!.filter((r) => !r.startsWith("Runas de potencia")); // sus runas ya no dominan a nadie: no tienen potencia
  t[CAZADOR_TACTICA] = [RASGO_TACTICA, ...(t[CAZADOR_TACTICA] ?? [])];
  t[CAZADOR_SEGUNDA_MARCA] = [`${MARCA}: 2 usos por descanso corto`, ...(t[CAZADOR_SEGUNDA_MARCA] ?? [])];
  return t;
}
/** La tabla de rasgos por nivel de ESTE personaje (la de su clase; el Segador de una partida nueva, la suya). */
export const rasgosNivelDe = (p: { clase: string; reglas_segador?: number; reglas_clases?: number }): Record<number, string[]> => (usosIndomito({ ...p, nivel: NIVEL_MAX }) ? rasgosMercenarioNuevo() : cazadorNuevo(p) ? rasgosCazadorNuevo() : segadorNuevo(p) ? rasgosSegadorNuevo((p.reglas_segador ?? 0) >= 2) : RASGOS_NIVEL[p.clase] ?? {});

/** Los rangos de la Compañía del Cuervo Negro: el Mercenario asciende al subir de nivel. */
export const RANGOS_COMPANIA: { desde: number; rango: string; grado: string; ventaja: string }[] = [
  { desde: 1, rango: "Polluelo", grado: "recluta", ventaja: "Cama, comida y rumores de contratos en cualquier puesto de la Compañía. Cobra la paga mínima y las peores guardias" },
  { desde: 3, rango: "Cuervo", grado: "mercenario hecho", ventaja: "Contratos propios: el DM le ofrece encargos mejor pagados. Puede pedir prestadas armas comunes y armaduras ligeras del arsenal del puesto" },
  { desde: 5, rango: "Garra", grado: "sargento", ventaja: "Puede reclutar a 1d4 Polluelos para una misión (PNJ a sueldo suyo) y manda en las guardias del puesto. Los contratos le pagan el doble que a un Cuervo" },
  { desde: 8, rango: "Corax", grado: "capitán", ventaja: "Manda una escuadra de 4-6 mercenarios por contrato, requisa suministros y una montura, y la Compañía lo respalda ante la ley y la Inquisición. Conoce a los pagadores de la región" },
  { desde: 11, rango: "Ala Mayor", grado: "comandante", ventaja: "Una vez por campaña puede llamar a refuerzos de la Compañía (una compañía entera, a días de camino). Los señores y las ciudades negocian con él o ella; los desertores lo temen. Puede concursar por el puesto de mariscal (Hugin o Munin) cuando toque" },
];

export function rangoCompania(nivel: number) {
  return [...RANGOS_COMPANIA].reverse().find((r) => nivel >= r.desde) ?? RANGOS_COMPANIA[0];
}

export const pxActual = (p: Personaje) => p.px ?? PX_NIVEL[Math.max(0, p.nivel - 1)];

export function pxSiguiente(p: Personaje): number | null {
  return p.nivel >= NIVEL_MAX ? null : PX_NIVEL[p.nivel];
}

export function puedeSubir(p: Personaje): boolean {
  const s = pxSiguiente(p);
  return s !== null && pxActual(p) >= s;
}

export function textoProgresion(p: Personaje): string {
  const s = pxSiguiente(p);
  const rango = p.clase === "Mercenario del Cuervo" ? `\n  Compañía del Cuervo Negro: ${p.mariscal ? `MARISCAL ${p.mariscal}` : `${rangoCompania(p.nivel).rango} (${rangoCompania(p.nivel).grado})`}` : "";
  const rasgos = p.rasgos?.length ? ` | Rasgos de nivel: ${p.rasgos.join("; ")}` : "";
  return `${rango ? rango.slice(1) + "\n" : ""}  Experiencia: ${pxActual(p)}${s !== null ? `/${s} PX` : " PX (nivel máximo)"}${puedeSubir(p) ? " ⬆ SUBIRÁ DE NIVEL EN CUANTO TERMINE ESTA ACCIÓN" : ""}${p.eleccion_pendiente?.length ? ` · ⬆ ELIGE: aumento de característica o dote del nivel ${p.eleccion_pendiente[0]} (eleccion_nivel)` : ""}${rasgos}`;
}

/** PX de un enemigo con ficha de PNJ que cae en combate, según su veteranía. */
export const PX_PNJ: Record<string, number> = { recluta: 25, curtido: 50, veterano: 150, leyenda: 450 };
/** Una misión o arco da a cada personaje este porcentaje FIJO de su tramo de nivel (PX del siguiente nivel − PX del actual), sin importar cuánto lleve ya. */
export const PX_MISION: Record<string, number> = { menor: 0.15, normal: 0.3, mayor: 0.5, epica: 0.8 };

/** Anota los PX de un enemigo derrotado; se reparten al cerrar el combate. */
export function registrarBaja(partida: Partida, nombre: string, px: number): void {
  if (!(px > 0)) return;
  const l = (partida.px_pendiente ??= { total: 0, bajas: [] });
  l.total += px;
  l.bajas.push(`${nombre} (${px})`);
}

/** Reparte los PX anotados en los combates (criaturas y enemigos caídos) entre el grupo; vacío si no hay nada. */
export function repartirBajas(partida: Partida, extra: { nombre: string; px: number }[] = []): string {
  for (const x of extra) registrarBaja(partida, x.nombre, x.px);
  const l = partida.px_pendiente;
  if (!l || l.total <= 0) return "";
  delete partida.px_pendiente;
  try {
    return darExperiencia(partida, { accion: "dar", px: l.total, motivo: `la victoria (${l.bajas.join(", ")})` });
  } catch { return ""; } // sin supervivientes a quienes darla
}

export interface DatosExperiencia {
  accion: "dar" | "por_criatura" | "ver" | "mision";
  /** mision: cuánto pesa (menor 15 %, normal 30 %, mayor 50 %, épica 80 % del tramo del nivel actual, a cada uno). */
  importancia?: "menor" | "normal" | "mayor" | "epica";
  px?: number;
  /** por_criatura: peligro de la criatura derrotada (1-5) y cuántas. */
  peligro?: number;
  cantidad?: number;
  motivo?: string;
  /** A quién; por defecto, a todo el grupo, repartido a partes iguales. */
  quienes?: string[];
}

export function darExperiencia(partida: Partida, d: DatosExperiencia): string {
  const pjs = Object.values(partida.personajes).filter((p) => !p.condiciones.includes("muerto"));
  if (!pjs.length) throw new Error("No hay personajes a quienes dar experiencia.");
  if (d.accion === "ver") return pjs.map((p) => `${p.nombre}: ${textoProgresion(p).trim()}`).join("\n") + (partida.px_pendiente ? `\nPX por repartir al cerrar el combate: ${partida.px_pendiente.total} (${partida.px_pendiente.bajas.join(", ")}).` : "");
  if (d.accion === "mision") {
    const f = PX_MISION[d.importancia ?? "normal"];
    const receptores = d.quienes?.length ? pjs.filter((p) => d.quienes!.some((n) => n.toLowerCase() === p.nombre.toLowerCase() || n.toLowerCase() === p.jugador?.toLowerCase())) : pjs;
    if (!receptores.length) throw new Error("Nadie a quien dar la experiencia de la misión.");
    const lineas = receptores.map((p) => {
      const antes = puedeSubir(p);
      const parte = p.nivel >= NIVEL_MAX ? 0 : Math.round(f * (PX_NIVEL[p.nivel] - PX_NIVEL[p.nivel - 1]));
      p.px = pxActual(p) + parte;
      return `${p.nombre}: +${parte} PX (${p.px}${pxSiguiente(p) !== null ? `/${pxSiguiente(p)}` : ""})${!antes && puedeSubir(p) ? " ⬆ ¡puede subir de nivel!" : ""}`;
    });
    return `Experiencia por ${d.motivo ?? "la misión"} (${d.importancia ?? "normal"}, ${Math.round(f * 100)} % del tramo de su nivel, a cada uno):\n${lineas.join("\n")}`;
  }
  let total = d.px ?? 0;
  if (d.accion === "por_criatura") {
    if (!d.peligro || !PX_PELIGRO[d.peligro]) throw new Error("por_criatura: di el peligro (1-5) de la criatura derrotada.");
    total = PX_PELIGRO[d.peligro] * (d.cantidad ?? 1);
  }
  if (!(total > 0)) throw new Error("Di cuántos PX (px) o la criatura derrotada (peligro).");
  const receptores = d.quienes?.length
    ? d.quienes.map((n) => {
        const p = pjs.find((x) => x.nombre.toLowerCase() === n.toLowerCase() || x.jugador?.toLowerCase() === n.toLowerCase());
        if (!p) throw new Error(`No hay ningún personaje «${n}».`);
        return p;
      })
    : pjs;
  const parte = Math.floor(total / receptores.length);
  const lineas: string[] = [];
  for (const p of receptores) {
    const antes = puedeSubir(p);
    p.px = pxActual(p) + parte;
    lineas.push(`${p.nombre}: +${parte} PX (${p.px}${pxSiguiente(p) !== null ? `/${pxSiguiente(p)}` : ""})${!antes && puedeSubir(p) ? " ⬆ ¡puede subir de nivel!" : ""}`);
  }
  return `Experiencia${d.motivo ? ` por ${d.motivo}` : ""}: ${total} PX repartidos entre ${receptores.length}.\n${lineas.join("\n")}${receptores.some(puedeSubir) ? "\nQuien pueda subir de nivel lo hace con subir_nivel (en un momento tranquilo, tras un descanso)." : ""}`;
}

export interface DatosSubirNivel {
  quien: string;
  pv: "promedio" | "tirar";
  /** Nivel de aumento de característica (4, 8, 12, 16, 19): +2 a una o +1 a dos. */
  aumento?: Partial<Record<Atributo, number>>;
  /** Sube sin tener los PX (hito de la historia). */
  por_hito?: boolean;
  /** En los niveles de aumento: una dote en lugar del aumento de característica. */
  dote?: string;
  opcion?: string;
  /** Subida automática: sube el nivel y deja la elección de aumento o dote pendiente. */
  elegir_despues?: boolean;
}

/** Un aumento de característica (+2 a una o +1 a dos) O una dote, de un nivel 4, 8, 12, 16 o 19. Devuelve lo que cambió. */
function aplicarEleccion(p: Personaje, nivel: number, d: { aumento?: Partial<Record<Atributo, number>>; dote?: string; opcion?: string }): string[] {
  const cambio: string[] = [];
  const a = d.dote ? [] : Object.entries(d.aumento ?? {}).filter(([, v]) => v);
  if (d.dote && Object.values(d.aumento ?? {}).some((v) => v)) throw new Error("Elige una cosa o la otra: un aumento de característica O una dote.");
  const malas = a.filter(([k]) => !(ATRIBUTOS as readonly string[]).includes(k)).map(([k]) => k);
  if (malas.length) throw new Error(`Característica no válida: ${malas.join(", ")}. Usa fue, des, con, int, sab o car.`);
  const suma = a.reduce((s, [, v]) => s + (v as number), 0);
  if (!a.length && !d.dote) throw new Error(`El nivel ${nivel} da un aumento de característica o una dote: pasa aumento (+2 a una, o +1 a dos) o dote (dote {accion: lista} las enseña).`);
  if (a.length && (suma !== 2 || a.some(([, v]) => (v as number) < 1 || (v as number) > 2))) throw new Error("El aumento son 2 puntos: +2 a una característica o +1 a dos distintas.");
  for (const [k, v] of a) {
    // el don arcano no tiene techo: la INT del Hechicero con don mágico y la FUE, DES y CON de quien nació con el don físico llegan a 24 y 28 respectivamente
    const tope = p.don === "fisico" && (k === "fue" || k === "des" || k === "con") ? 28 : p.clase === "Hechicero" && p.magia?.don && k === "int" ? 24 : 20;
    if (p.atributos[k as Atributo] + (v as number) > tope) throw new Error(`${k.toUpperCase()} no puede pasar de ${tope}.`);
  }
  for (const [k, v] of a) {
    const antes = p.atributos.con;
    p.atributos[k as Atributo] += v as number;
    const pv = k === "con" ? pvPorCon(p, antes) : 0;
    cambio.push(`${k.toUpperCase()} +${v}${pv ? ` (+${pv} PV máximos por los niveles que ya tenía)` : ""}`);
  }
  if (d.dote) cambio.push(tomarDote(p, d.dote, d.opcion).replace(/\.$/, ""));
  return cambio;
}

/** El jugador elige el aumento o la dote de un nivel que subió solo (el más antiguo pendiente). */
export function eleccionNivel(partida: Partida, d: { quien: string; aumento?: Partial<Record<Atributo, number>>; dote?: string; opcion?: string }): string {
  const p = Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === d.quien.toLowerCase() || x.jugador?.toLowerCase() === d.quien.toLowerCase());
  if (!p) throw new Error(`No hay ningún personaje llamado «${d.quien}».`);
  if (!p.eleccion_pendiente?.length) throw new Error(`${p.nombre} no tiene ninguna elección de nivel pendiente.`);
  const nivel = p.eleccion_pendiente[0];
  const cambio = aplicarEleccion(p, nivel, d);
  p.eleccion_pendiente.shift();
  if (!p.eleccion_pendiente.length) delete p.eleccion_pendiente;
  return `${p.nombre} elige en el nivel ${nivel}: ${cambio.join(", ")}.${p.eleccion_pendiente?.length ? ` Le queda otra elección pendiente (nivel ${p.eleccion_pendiente[0]}).` : ""}`;
}

/** Quien tiene los PX del siguiente nivel sube solo (PV por el promedio, rasgos y competencia); la elección de aumento o dote queda pendiente. */
export function subirAutomatico(partida: Partida): string[] {
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) {
    if (p.condiciones.includes("muerto")) continue;
    let vueltas = 0;
    while (puedeSubir(p) && p.nivel < NIVEL_MAX && vueltas++ < 20) {
      try { out.push(`${subirNivel(partida, { quien: p.nombre, pv: "promedio", elegir_despues: true })} (subida automática)`); }
      catch (e) { out.push(`${p.nombre} debería subir de nivel pero no se pudo: ${(e as Error).message}`); break; }
    }
  }
  return out;
}

export function subirNivel(partida: Partida, d: DatosSubirNivel): string {
  const p = Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === d.quien.toLowerCase() || x.jugador?.toLowerCase() === d.quien.toLowerCase());
  if (!p) throw new Error(`No hay ningún personaje llamado «${d.quien}».`);
  if (p.condiciones.includes("muerto")) throw new Error(`${p.nombre} está muerto.`);
  if (p.nivel >= NIVEL_MAX) throw new Error(`${p.nombre} ya está en el nivel máximo (${NIVEL_MAX}).`);
  if (!puedeSubir(p) && !d.por_hito) throw new Error(`${p.nombre} lleva ${pxActual(p)} PX y necesita ${pxSiguiente(p)} para el nivel ${p.nivel + 1}. Dale experiencia (experiencia) o, si es un hito de la historia, pasa por_hito=true.`);
  const nuevo = p.nivel + 1;
  const cambioAtr: string[] = [];
  const sinEleccion = !d.dote && !Object.values(d.aumento ?? {}).some((v) => v);
  if (NIVELES_AUMENTO.includes(nuevo) && d.elegir_despues && sinEleccion) {
    // Subida automática: el nivel se sube ya (PV, competencia, rasgos) y el jugador elige su aumento o dote después.
    (p.eleccion_pendiente ??= []).push(nuevo);
    cambioAtr.push(`(pendiente: el jugador elige un aumento de característica o una dote del nivel ${nuevo}: eleccion_nivel)`);
  } else if (NIVELES_AUMENTO.includes(nuevo)) {
    cambioAtr.push(...aplicarEleccion(p, nuevo, d));
  } else if ((d.dote || (d.aumento && Object.keys(d.aumento).length))) throw new Error(`El nivel ${nuevo} no da aumento de característica (solo en ${NIVELES_AUMENTO.join(", ")}).`);
  const c = CLASES.find((x) => x.nombre === p.clase);
  const dado = c?.dadoGolpe ?? 8;
  const fortaleza = (p.clase === "Berserker de Ceniza" ? 1 : 0) + (tiene(p, "duro_de_pelar") ? 2 : 0); // +1 PV por nivel del Berserker; +2 de Duro de pelar
  const m = mod(valor(p, "con"));
  let ganado: number;
  let detalle: string;
  if (d.pv === "tirar") {
    const t = tirar(`1d${dado}`);
    ganado = Math.max(1, t.total + m + fortaleza);
    detalle = `1d${dado} → ${t.total} ${m >= 0 ? "+" : "−"} ${Math.abs(m)} (CON)${fortaleza ? " + 1 (fortaleza)" : ""}`;
  } else {
    ganado = Math.max(1, Math.floor(dado / 2) + 1 + m + fortaleza);
    detalle = `promedio ${Math.floor(dado / 2) + 1} ${m >= 0 ? "+" : "−"} ${Math.abs(m)} (CON)${fortaleza ? " + 1 (fortaleza)" : ""}`;
  }
  p.nivel = nuevo;
  p.pv_max += ganado;
  if (p.pv > 0) p.pv = Math.min(p.pv + ganado, p.pv_max); // subir de nivel no cura a quien está a 0 PV ni pasa del máximo efectivo (heridas abiertas)
  if (p.px === undefined || p.px < PX_NIVEL[nuevo - 1]) p.px = PX_NIVEL[nuevo - 1];
  const rasgos = [...(rasgosNivelDe(p)[nuevo] ?? [])];
  const pvRuna = ajustarPvRuna(p); // Corazón de Haema: su bono crece con la casilla (2 → 5 → 7 → 9 PV máximos)
  if (pvRuna) rasgos.push(`Corazón de Haema: ${pvRuna > 0 ? "+" : ""}${pvRuna} PV máximos más (${p.pv}/${p.pv_max})`);
  if (p.clase === "Mercenario del Cuervo") {
    const antes = rangoCompania(nuevo - 1), ahora = rangoCompania(nuevo);
    if (antes.rango !== ahora.rango) rasgos.push(`ASCENSO en la Compañía del Cuervo Negro: ${ahora.rango} (${ahora.grado}). ${ahora.ventaja}`);
  }
  // El Cazador de Brujas veterano recibe el urumi, el arma de los más altos de la orden.
  if (p.clase === "Cazador de Brujas" && nuevo === 5 && !p.inventario.some((x) => /urumi/i.test(x))) {
    const i = p.inventario.findIndex((x) => /l[aá]tigo de metal/i.test(x));
    if (i >= 0) p.inventario.splice(i, 1, "Urumi (espada-látigo)");
    else p.inventario.push("Urumi (espada-látigo)");
  }
  // El Mercenario con don arcano lo despierta al subir de nivel (antes dormía).
  if (p.clase === "Mercenario del Cuervo" && nuevo === 2 && p.magia?.don && p.magia.maestria === "profano") {
    p.magia.maestria = "iniciado";
    despertarMagia(p.clase, p.magia);
    rasgos.push("Don despierto: nació con talento arcano y ahora despierta. Es iniciado en Protección con Piel de hierro (SAB). Su magia, como siempre, cobra un precio");
  }
  // El Hechicero gana la maestría de su nivel: su poder no tiene techo.
  const nm = ajustarMaestriaHechicero(p);
  if (nm) rasgos.push(`Maestría ${nm}: lanza hasta el círculo ${{ maestro: 3, archimago: 4, ascendido: 5 }[nm as string] ?? 2} con un bono de lanzamiento mayor. Los hechizos de círculo bajo le cuestan cada vez menos`);
  p.rasgos = [...(p.rasgos ?? []), ...rasgos.map((r) => `nv. ${nuevo}: ${r}`)];
  const comp = 2 + Math.floor((nuevo - 1) / 4);
  return [
    `⬆ ${p.nombre} sube al nivel ${nuevo} (${p.clase}).`,
    `PV: +${ganado} (${detalle}) → ${p.pv}/${p.pv_max}.`,
    `Bonificador de competencia: +${comp}.`,
    cambioAtr.length ? `Aumento de característica: ${cambioAtr.join(", ")}.` : "",
    rasgos.length ? `Rasgos nuevos:\n- ${rasgos.join("\n- ")}` : nuevo > 5 ? "Sin rasgos de clase predefinidos para este nivel: el DM puede concederle uno acorde a su clase (anótalo en notas)." : "",
    puedeSubir(p) ? "Aún tiene PX para otro nivel." : "",
    p.clase === "Mercenario del Cuervo" && rangoCompania(p.nivel - 1).rango !== rangoCompania(p.nivel).rango ? "Haz que el ascenso se viva en la historia: una ceremonia, un oficial que le entrega la insignia, un contrato nuevo acorde a su rango." : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export const REGLAS_PROGRESION = `## Experiencia y niveles
- La experiencia es AUTOMÁTICA: cada criatura que muere suma sus PX según su peligro (1: 50, 2: 450, 3: 1800, 4: 5000, 5: 15000; los jefes, un 50 % más: cuanto más poderoso, mucho más) y cada enemigo con ficha de PNJ que cae, según su veteranía (recluta 25, curtido 50, veterano 150, leyenda 450); al cerrar el combate (terminar_combate) se reparten a partes iguales entre los personajes vivos. NO la repartas tú a mano por esos combates. Las criaturas que huyen o se perdonan no dan PX.
- Cerrar un arco (trama cerrar_arco) da experiencia solo: a cada personaje, el 30 % de su tramo de nivel (PX del siguiente nivel menos los del actual; importancia: menor 15 %, normal 30 %, mayor 50 %, épica 80 %). Una misión menor o un encargo que no es un arco se premia con experiencia {accion: mision, importancia, motivo}. Para un desafío suelto, un buen plan o una escena memorable, usa experiencia {accion: dar, px}. En la ficha verás los PX y «⬆ PUEDE SUBIR DE NIVEL».
- Los NIVELES SUBEN SOLOS: en cuanto un personaje tiene los PX del siguiente nivel, el programa lo sube (PV por el promedio, competencia y rasgos de clase) y te lo cuenta; cuéntaselo al jugador con ceremonia. En los niveles 4, 8, 12, 16 y 19 el jugador elige un aumento de característica (+2 a una o +1 a dos) O una dote: la ficha muestra la elección pendiente; pregúntale y guárdala con eleccion_nivel {quien, aumento | dote, opcion} (si su jugador está ausente, queda pendiente hasta que vuelva). subir_nivel solo hace falta para subir por hito (por_hito) o con tirada de PV (pv: tirar). No cambies el nivel a mano con modificar_personaje salvo para corregir un error.
- Los niveles dan poder lentamente: no regales niveles por hito más de uno cada varias sesiones.`;
