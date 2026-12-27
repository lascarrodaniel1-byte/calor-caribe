// Hechicero: el único mago de verdad, con el don arcano innato. Su poder no tiene techo (maestría por nivel hasta ascendido),
// los hechizos de círculo bajo le cuestan cada vez menos y su bastón sirve de catalizador. La Recuperación arcana tiene usos reales.
import { tiene } from "./dotes_base.js";
import type { Partida, Personaje } from "./estado.js";
import { hechizoNuevo, reglasHechizos } from "./hechizos_base.js";
import { buscarHechizo, buscarHechizoDe, buscarTipo, MAESTRIAS, nombreEscuelaHechiceria, sincronizarGrimorio, tipoDe, tiposMax, tiposDeEscuelas, type Hechizo } from "./magia.js";
import { avanzarSiHay } from "./espacio.js";
import { normalizarTipo, TIPOS_DANO_CANONICOS } from "./danos.js";
import { RECURSOS_CLASE } from "./recursos.js";

import { nvl } from "./niveles.js";
RECURSOS_CLASE["Hechicero"] = [
  {
    nombre: "Recuperación arcana",
    desde: 2,
    max: (p) => (p.nivel >= nvl(9) ? 2 : 1),
    recarga: "largo",
    efecto: (p) => {
      const m = p.magia;
      if (!m) return `${p.nombre} no tiene magia de la que recuperarse.`;
      if (!m.calor && !m.aliento) throw new Error(`${p.nombre} no tiene calor ni aliento gastados: no hay nada que recuperar (no se gasta el uso).`);
      let resto = Math.ceil(p.nivel / 2);
      const partes: string[] = [];
      const calor = Math.min(m.calor, resto); m.calor -= calor; resto -= calor; if (calor) partes.push(`${calor} de calor`);
      const aliento = Math.min(m.aliento, resto); m.aliento -= aliento; resto -= aliento; if (aliento) partes.push(`${aliento} de aliento`);
      return `${p.nombre} respira hondo y recompone su cuerpo: recupera ${partes.join(" y ") || "nada (no tenía calor ni aliento gastados)"}.`;
    },
  },
];

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const CIRCULO_MAX: Record<string, number> = { profano: -1, iniciado: 1, adepto: 2, maestro: 3, archimago: 4, ascendido: 5 };

function hechicero(partida: Partida, quien: string): Personaje {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(quien) || (x.jugador && norm(x.jugador) === norm(quien)));
  if (!p) throw new Error(`No hay ningún personaje llamado «${quien}».`);
  if (p.clase !== "Hechicero" || !p.magia) throw new Error(`${p.nombre} no es un Hechicero.`);
  return p;
}

/** Horas de reloj que cuesta estudiar un capítulo (un tipo de magia nuevo) del grimorio. */
export const HORAS_ESTUDIO = 8;

/**
 * Estudia un nuevo tipo de magia (el segundo en el nivel real nvl(5) = 7, el tercero en nvl(9) = 11): el tipo es un capítulo de su grimorio
 * y lo estudia él mismo, sin maestro, en 8 horas de reloj. La licencia es de sabor: la escuela con licencia de la Inquisición «lo enseña»; la magia negra no.
 * El del don arcano ya los domina todos.
 */
export function aprenderTipo(partida: Partida, d: { quien: string; tipo: string; maestro?: string }, antesDeEstudiar?: () => void): string {
  const p = hechicero(partida, d.quien);
  const m = p.magia!;
  if (m.don) return `${p.nombre} tiene el don arcano: ya domina todos los tipos de magia y aprende los hechizos con solo verlos (comprender_magia con visto=true).`;
  const t = buscarTipo(d.tipo);
  if (!t) throw new Error(`«${d.tipo}» no es un tipo de magia conocido.`);
  m.tipos ??= tiposDeEscuelas(m.escuelas);
  if (m.tipos.includes(t.id)) throw new Error(`${p.nombre} ya domina la magia de ${t.nombre}: no se estudia otra vez.`);
  const max = tiposMax(p.nivel, false, tiene(p, "discipulo_de_escuela") ? 1 : 0);
  if (m.tipos.length >= max) throw new Error(`${p.nombre} (nivel ${p.nivel}) no tiene hueco para otro tipo de magia: solo puede dominar ${max} y ya domina ${m.tipos.join(", ")} (el segundo llega en el nivel ${nvl(5)} y el tercero en el ${nvl(9)}). Nada se estudia ni pasa el reloj.`);
  if (partida.combate) throw new Error(`${p.nombre} no puede estudiar ${HORAS_ESTUDIO} horas en pleno combate.`);
  antesDeEstudiar?.(); // la guarda de cita de los saltos de 6 h o más (si falla, no se toca nada)
  m.tipos.push(t.id);
  if (!m.escuelas.includes(t.escuela)) m.escuelas.push(t.escuela);
  const antes = m.hechizos.length;
  sincronizarGrimorio(p);
  let licencia: string;
  if (t.licenciado) { (m.licencias ??= []).push(t.id); licencia = `${nombreEscuelaHechiceria(t.id)} (con licencia de la Inquisición) le da su licencia para ese tipo.`; }
  else licencia = `${t.nombre} es magia negra: nadie la licencia y la Inquisición la persigue. Estudiarla es herejía.`;
  avanzarSiHay(partida, HORAS_ESTUDIO * 3600); // la misma función que pasar_tiempo mueve el reloj (si ya está fijado)
  const aviso = d.maestro?.trim() ? ` (Aviso: «maestro» ya no hace falta y se ignora; el Hechicero estudia solo.)` : "";
  return `${p.nombre} pasa ${HORAS_ESTUDIO} horas estudiando el capítulo de ${t.nombre} de su grimorio. ${licencia} Ahora domina ${m.tipos.join(", ")} (${m.tipos.length}/${max}) y su grimorio gana ${m.hechizos.length - antes} hechizo(s).${aviso}`;
}

// ---------------------------------------------------------------- inventar hechizos (maestro y archimago)

/** Invenciones máximas por personaje: una al llegar a maestro (nivel real nvl(5) = 7) y otra al llegar a archimago (nvl(9) = 11). */
export const INVENCIONES_MAX = 2;
/** Círculo más alto que se inventa: el del rango, con tope 4 (el ascendido, 5, sigue inventando hasta el 4). */
const TOPE_INVENCION = 4;
/** Daño máximo por círculo (media de los dados), coherente con el catálogo: c0 1d6, c1 2d10 (Lanza de hielo), c2 4d8 (Drenar vida), c3 8d6 (Bola de fuego), c4 10d8 (Cadena de relámpagos). */
const DANO_MAX: { media: number; dados: string }[] = [
  { media: 3.5, dados: "1d6" }, { media: 11, dados: "2d10" }, { media: 18, dados: "4d8" }, { media: 28, dados: "8d6" }, { media: 45, dados: "10d8" },
];
/** Estados que puede dejar un hechizo inventado y el círculo mínimo para cada uno (petrificar, dormir o dejar inconsciente es círculo 5: no se inventa). */
const ESTADOS_INVENCION: Record<string, number> = {
  cegado: 1, ensordecido: 1, ralentizado: 1, derribado: 1, asustado: 1, envenenado: 1, debilitado: 1, quemado: 1,
  retenido: 2, hechizado: 2, agarrado: 2,
  aturdido: 3, paralizado: 3,
};
/** Asaltos máximos del estado según los círculos que sobran sobre su mínimo: 0 → 3, 1 → 5, 2 o más → 10 (un minuto). */
const DURACION_MAX = [3, 5, 10];
const SALVACIONES = ["FUE", "DES", "CON", "INT", "SAB", "CAR"];

export interface DatosInvencion { quien: string; nombre: string; circulo: number; efecto: string; salvacion?: string; dano?: string; tipo_dano?: string; estado?: string; duracion?: number }

const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const rangoDe = (m: { maestria: string }) => MAESTRIAS.indexOf(m.maestria as (typeof MAESTRIAS)[number]);

/** Cuántas invenciones le tocan por rango: 1 desde maestro, 2 desde archimago. */
export function invencionesPermitidas(m: { maestria: string }): number {
  return (rangoDe(m) >= MAESTRIAS.indexOf("maestro") ? 1 : 0) + (rangoDe(m) >= MAESTRIAS.indexOf("archimago") ? 1 : 0);
}

/**
 * Un Hechicero de rango maestro o archimago inventa un hechizo de su PRIMER tipo de magia y queda en su grimorio para siempre.
 * Cuesta calor/aliento (o el tributo de su escuela) como cualquier hechizo de ese círculo. Lo que pase de la tabla por círculo se rechaza con el máximo.
 */
export function inventarHechizo(partida: Partida, d: DatosInvencion): string {
  const p = hechicero(partida, d.quien);
  const m = p.magia!;
  const primero = m.tipos?.[0] ? buscarTipo(m.tipos[0]) : undefined;
  if (!primero) throw new Error(`${p.nombre} no tiene un primer tipo de magia del que inventar.`);
  if (partida.combate) throw new Error(`${p.nombre} no puede inventar un hechizo en pleno combate: es trabajo de grimorio, con calma. Que lo pida cuando acabe la pelea.`);
  const permitidas = invencionesPermitidas(m);
  const usadas = m.inventados?.length ?? 0;
  if (permitidas === 0) throw new Error(`${p.nombre} es ${m.maestria}: solo un Hechicero de rango maestro (nivel ${nvl(5)}) o más inventa hechizos.`);
  if (usadas >= permitidas) throw new Error(usadas >= INVENCIONES_MAX ? `${p.nombre} ya inventó sus ${INVENCIONES_MAX} hechizos: no hay más.` : `${p.nombre} ya inventó el hechizo que le toca como maestro (${m.inventados![0].nombre}); el segundo llega con el rango de archimago (nivel ${nvl(9)}).`);
  const tope = Math.min(TOPE_INVENCION, CIRCULO_MAX[m.maestria] ?? 0);
  if (!Number.isInteger(d.circulo) || d.circulo < 0 || d.circulo > tope) throw new Error(`Su rango (${m.maestria}) permite inventar hasta el círculo ${tope}: el ${d.circulo} no. Elige entre 0 y ${tope}.`);

  const nombre = d.nombre.trim().replace(/\s+/g, " ");
  if (nombre.length < 3 || nombre.length > 40 || !/^[\p{L}][\p{L}\s'’-]*$/u.test(nombre)) throw new Error("El nombre del hechizo debe tener 3-40 letras (sin cifras ni símbolos).");
  const choca = (reglasHechizos(partida) ? hechizoNuevo(nombre) : undefined) ?? buscarHechizo(nombre);
  if (choca) throw new Error(`«${nombre}» choca con ${choca.nombre}, que ya está en el catálogo: elige otro nombre.`);
  const repetido = Object.values(partida.personajes).flatMap((x) => x.magia?.inventados ?? []).find((h) => sinTildes(h.nombre) === sinTildes(nombre));
  if (repetido) throw new Error(`Ya existe un hechizo inventado llamado ${repetido.nombre}: el nombre debe ser único.`);

  const efecto = d.efecto.trim().replace(/\s+/g, " ");
  if (efecto.length < 15 || efecto.length > 240) throw new Error(`El efecto debe describirse en 15-240 caracteres (ahora ${efecto.length}).`);
  if (/\d+\s*d\s*\d+/i.test(efecto)) throw new Error("No pongas dados en el efecto: el daño va en «dano» (con tipo_dano) para que el programa lo compruebe y lo tire.");
  if (/\b(muert[eo]|mata|matar|petrific|inconsciente|dormid|duerm[ae]|resucit|desintegra|aniquil|borra de la existencia)/i.test(efecto)) throw new Error("Un hechizo inventado no mata, petrifica ni duerme: eso son efectos de círculo 5 (prohibidos). Descríbelo sin eso o como un estado permitido.");

  let dados: string | undefined, tipoDano: string | undefined;
  if (d.dano) {
    const mt = /^(\d{1,2})d(4|6|8|10|12)$/i.exec(d.dano.replace(/\s/g, ""));
    if (!mt) throw new Error(`«dano» debe ser una tirada simple como 3d6 (ahora «${d.dano}»).`);
    const lim = DANO_MAX[d.circulo];
    if (Number(mt[1]) * (Number(mt[2]) + 1) / 2 > lim.media) throw new Error(`En el círculo ${d.circulo} el daño máximo es ${lim.dados} (media ${lim.media}): ${d.dano} se pasa de la tabla. Baja los dados o sube el círculo.`);
    tipoDano = normalizarTipo(d.tipo_dano);
    if (!tipoDano) throw new Error(`Con «dano» hace falta un tipo_dano válido (${TIPOS_DANO_CANONICOS.join(", ")}); «${d.tipo_dano ?? ""}» no lo es.`);
    dados = `${Number(mt[1])}d${mt[2]}`;
  } else if (d.tipo_dano) throw new Error("tipo_dano sin «dano»: o pones los dados o lo quitas.");

  const salv = d.salvacion?.trim().toUpperCase();
  if (salv && !SALVACIONES.includes(salv)) throw new Error(`Salvación no válida «${d.salvacion}»: usa ${SALVACIONES.join(", ")}.`);
  let estado: string | undefined, duracion: number | undefined;
  if (d.estado) {
    estado = sinTildes(d.estado);
    const minimo = ESTADOS_INVENCION[estado];
    if (minimo === undefined) throw new Error(`El estado «${d.estado}» no se puede inventar. Permitidos: ${Object.keys(ESTADOS_INVENCION).join(", ")} (petrificado, dormido e inconsciente son círculo 5).`);
    if (d.circulo < minimo) throw new Error(`«${estado}» exige círculo ${minimo} o más (ahora ${d.circulo}).`);
    if (!salv) throw new Error("Un hechizo que deja un estado exige salvacion (la víctima tiene que poder resistirlo).");
    const maxAsaltos = DURACION_MAX[Math.min(2, d.circulo - minimo)];
    duracion = d.duracion ?? maxAsaltos;
    if (!Number.isInteger(duracion) || duracion < 1 || duracion > maxAsaltos) throw new Error(`En el círculo ${d.circulo}, «${estado}» dura como mucho ${maxAsaltos} asalto(s) (ahora ${d.duracion}).`);
  } else if (d.duracion !== undefined) throw new Error("duracion sin «estado»: o pones el estado o la quitas.");

  const h: Hechizo = { nombre, escuela: primero.escuela, ...(primero.tema ? { tema: primero.tema } : {}), circulo: d.circulo, efecto, inventado: true, ...(dados ? { dados, tipo_dano: tipoDano } : {}), ...(salv ? { salvacion: salv } : {}), ...(estado ? { estado, duracion } : {}) };
  (m.inventados ??= []).push(h);
  if (!m.hechizos.includes(nombre)) m.hechizos.push(nombre);
  const tributo = primero.escuela === "elemental" ? "calor" : primero.escuela === "proteccion" ? "aliento" : primero.escuela === "curacion" ? "sangre" : primero.escuela === "necromancia" ? "años de vida" : "cordura";
  return `${p.nombre} inventa ${nombre} (${primero.nombre}, círculo ${d.circulo}): ${efecto.replace(/[.\s]+$/, "")}.${dados ? ` Daño ${dados} de ${tipoDano}.` : ""}${salv ? ` Salvación ${salv}.` : ""}${estado ? ` Deja ${estado} hasta ${duracion} asalto(s).` : ""} Queda en su grimorio para siempre (${m.inventados.length}/${permitidas}${permitidas < INVENCIONES_MAX ? `; la segunda llega en archimago, nivel ${nvl(9)}` : ""}) y se lanza con lanzar_hechizo como uno de círculo ${d.circulo}: cuesta ${tributo} (${d.circulo} por lanzamiento, rebajado por el dominio de lo menor).`;
}

/** Comprender un hechizo o un tipo de magia aunque no se domine (y, con el don arcano, aprender un hechizo con solo verlo). */
export function comprenderMagia(partida: Partida, d: { quien: string; hechizo: string; visto?: boolean }): string {
  const p = hechicero(partida, d.quien);
  const m = p.magia!;
  const t = buscarTipo(d.hechizo);
  if (t) {
    const quedan = m.don || (m.tipos ?? []).includes(t.id);
    return `${p.nombre} comprende la magia de ${t.nombre}: ${t.canaliza}. ${t.licenciado ? `La enseña la ${nombreEscuelaHechiceria(t.id)} (con licencia de la Inquisición).` : "Es magia negra: nadie la licencia y la Inquisición la persigue."} ${quedan ? "Además la domina." : "No la domina: comprenderla no es poder lanzarla; necesita estudiarla con un maestro (aprender_tipo)."}`;
  }
  const h: Hechizo | undefined = buscarHechizoDe(p, d.hechizo);
  if (!h) throw new Error(`No conozco el hechizo ni el tipo «${d.hechizo}».`);
  const tipo = buscarTipo(tipoDe(h))!;
  const lineas = [`${p.nombre} comprende ${h.nombre} (${tipo.nombre}, círculo ${h.circulo}): ${h.efecto}. Para lanzarlo ${tipo.canaliza}.${h.salvacion ? ` Salvación: ${h.salvacion}.` : ""}`];
  const sabe = m.hechizos.some((x) => norm(x) === norm(h.nombre));
  const domina = m.don || (m.tipos ?? tiposDeEscuelas(m.escuelas)).includes(tipo.id);
  if (sabe) lineas.push("Ya lo sabe lanzar.");
  else if (m.don && d.visto) {
    const tope = CIRCULO_MAX[m.maestria] ?? 2;
    if (h.circulo > tope) lineas.push(`Lo ha visto y entiende cómo se canaliza, pero su poder aún no llega al círculo ${h.circulo} (su maestría, ${m.maestria}, alcanza el ${tope}); lo aprenderá cuando crezca.`);
    else { m.hechizos.push(h.nombre); if (m.tipos && !m.tipos.includes(tipo.id)) m.tipos.push(tipo.id); lineas.push(`Con el don arcano le basta verlo: entiende cómo se canaliza y ya sabe lanzar ${h.nombre}, con las mismas reglas y precios que cualquier hechizo.`); }
  } else if (domina) lineas.push("Domina ese tipo: lo aprende con el grimorio al subir el círculo que domina.");
  else lineas.push(`No domina la magia de ${tipo.nombre}: lo comprende pero no puede lanzarlo.${m.don ? "" : " Necesita estudiar el tipo (aprender_tipo, si tiene hueco)."}`);
  return lineas.join(" ");
}

/** Nota para el DM (no para los jugadores): lanzar un tipo sin licencia, ante la Inquisición, es herejía. */
export function avisoLicencia(p: Personaje, h: Hechizo): string {
  if (p.clase !== "Hechicero" || !p.magia) return "";
  const tipo = buscarTipo(tipoDe(h));
  if (!tipo) return "";
  if (!tipo.licenciado) return `⚠ (solo DM) ${h.nombre} es magia negra (${tipo.nombre}): la Inquisición persigue a quien la practica.`;
  if (!p.magia.don && !(p.magia.licencias ?? []).includes(tipo.id)) return `⚠ (solo DM) ${p.nombre} no tiene licencia de la Inquisición para la magia de ${tipo.nombre}: si lo ven, es un hereje.`;
  return "";
}
