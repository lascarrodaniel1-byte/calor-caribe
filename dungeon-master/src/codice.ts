// El bestiario del grupo: lo que los personajes saben de cada criatura. Los monstruos corrientes están siempre a la
// vista con su información general; los jefes aparecen cuando el grupo los conoce (los encuentra o se descubren). Cada
// ficha crece con la experiencia: enfrentarse a una criatura enseña cómo ataca, derrotarla enseña sus rasgos y
// debilidades, y el DM puede dar al grupo más conocimiento de lore (capas de saber.ts) o notas con saber {descubrir}.
import { reglasMimico } from "./enemigos_base.js";
import { reglasTarasca } from "./tarasca.js";
import { ligaEstado } from "./fuerza_base.js";
import { BESTIARIO, buscarCriatura, criaturaDelCatalogo as delCatalogo, type Criatura, type EstadoJefe } from "./bestiario.js";
import type { PnjCombate } from "./combate.js";
import type { Partida } from "./estado.js";
import { MUERTO } from "./narrativa.js";
import { reglasCalifaNuevas } from "./regentes.js";
import { buscarTema, TEMAS, type Capa, type TemaSaber } from "./saber.js";

export interface RegistroCodice {
  vistas: number;
  derrotadas: number;
  /** Capas de lore que el grupo ya conoce (erudito, restringido, secreto). */
  capas: Capa[];
  /** Cosas que el grupo ha averiguado (las anota el DM). */
  notas: string[];
  /** Solo para lo que NO está en el catálogo (una criatura ad hoc, un PNJ nombrado, un combatiente sin ficha) y ha caído: lo poco que el grupo sabe de ello. */
  ficha?: FichaCodice;
}

/** Ficha mínima de un ser fuera del catálogo: nombre, descripción y los datos que el grupo ha podido ver. */
export interface FichaCodice {
  nombre: string;
  categoria: Criatura["categoria"] | "pnj";
  peligro: number;
  vd?: string;
  region: string;
  descripcion: string;
  ataques: string[];
  rasgos: string[];
}

/** Tope de seres fuera del catálogo que recuerda el bestiario (los más antiguos se olvidan). */
const MAX_AD_HOC = 60;

export interface SeccionCodice {
  titulo: string;
  texto?: string;
  /** Si está bloqueada: cómo se desbloquea. */
  bloqueada?: string;
}

export interface EntradaCodice {
  nombre: string;
  categoria: FichaCodice["categoria"];
  peligro: number;
  vd?: string;
  region: string;
  secciones: SeccionCodice[];
  notas: string[];
  vistas: number;
  derrotadas: number;
  /** Cuántas secciones conoce el grupo y cuántas tiene la ficha. */
  conocido: number;
  total: number;
  /** Sube cada vez que el grupo aprende algo: la página la compara con la última que vio el jugador. */
  version: number;
}

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
/** Jefes que todo el mundo conoce de nombre: aparecen en el bestiario desde el principio. */
const JEFES_PUBLICOS = new Set(["el juez sin ojos", "hugin, el pensamiento", "munin, la memoria"].map(norm));

const registro = (p: Partida, nombre: string): RegistroCodice => ((p.codice ??= {})[norm(nombre)] ??= { vistas: 0, derrotadas: 0, capas: [], notas: [] });
const registroDe = (p: Partida, nombre: string): RegistroCodice | undefined => p.codice?.[norm(nombre)];

/** Quién está en escena antes de una herramienta (para ver después quién ha caído): criaturas y combatientes sin ficha. */
export const criaturasEnEscena = (p: Partida): (EstadoJefe | PnjCombate)[] => [...Object.values(p.jefes), ...Object.values(p.combate?.pnj ?? {})];

/** Anota una baja de un ser que no está en el catálogo con su ficha mínima; si es la primera vez, cuenta como visto y derrotado. */
function anotarBaja(p: Partida, f: FichaCodice): void {
  const c = p.codice ??= {};
  const clave = norm(f.nombre);
  const r = c[clave] ??= { vistas: 0, derrotadas: 0, capas: [], notas: [] };
  r.ficha ??= f;
  r.vistas = Math.max(r.vistas, 1);
  r.derrotadas++;
  const fuera = Object.keys(c).filter((k) => c[k].ficha);
  for (const k of fuera.slice(0, Math.max(0, fuera.length - MAX_AD_HOC))) delete c[k];
}

const fichaDeCriatura = (d: Criatura): FichaCodice => ({ nombre: d.nombre, categoria: d.categoria, peligro: d.peligro, vd: d.vd, region: d.region, descripcion: d.descripcion, ataques: d.ataques.slice(0, 6), rasgos: d.rasgos.slice(0, 10) });

/** Después de una herramienta: anota las criaturas nuevas como vistas y las caídas (en combate o dadas por muertas) como derrotadas. */
export function actualizarCodice(p: Partida, antes: (EstadoJefe | PnjCombate)[]): void {
  const visibles = new Set<EstadoJefe | PnjCombate>([...antes, ...criaturasEnEscena(p)]);
  for (const j of visibles) {
    const m = j as (EstadoJefe | PnjCombate) & { cod_visto?: boolean; cod_derrota?: boolean };
    if ("definicion" in j) {
      if (j.definicion.mano_vacia) continue; // secreta: nunca entra en el bestiario del grupo
      if (j.definicion.tarasca) continue; // la Tarasca tiene su entrada de leyenda (abajo), sin rasgos ni secretos
      const cat = delCatalogo(j.definicion.nombre);
      if (cat) {
        if (!m.cod_visto) { m.cod_visto = true; registro(p, cat.nombre).vistas++; }
        if (j.pv <= 0 && !m.cod_derrota) { m.cod_derrota = true; registro(p, cat.nombre).derrotadas++; }
      } else if (j.pv <= 0 && !m.cod_derrota) { m.cod_derrota = true; anotarBaja(p, fichaDeCriatura(j.definicion)); }
    } else if (j.pv !== undefined && j.pv <= 0 && !j.aliado && !m.cod_derrota) { // combatiente sin ficha caído (un aliado que cae no es una baja del enemigo)
      m.cod_derrota = true;
      const cat = delCatalogo(j.nombre);
      if (cat) { const r = registro(p, cat.nombre); r.vistas = Math.max(r.vistas, 1); r.derrotadas++; } else anotarBaja(p, fichaDePnj(p, j.nombre));
    }
  }
  // PNJ nombrados dados por muertos (pnj {estado: muerto}): una sola vez; si ya cayó en combate con ese nombre, no se cuenta otra vez.
  for (const n of Object.values(p.pnjs ?? {})) {
    if (!muerto(n.estado)) continue;
    const cat = delCatalogo(n.nombre);
    const r = cat ? registro(p, cat.nombre) : p.codice?.[norm(n.nombre)];
    if (r?.derrotadas) continue;
    if (cat) { r!.vistas = Math.max(r!.vistas, 1); r!.derrotadas++; } else anotarBaja(p, fichaDePnj(p, n.nombre));
  }
}

/** «Muerto», «abatido»… pero no «herido, no muerto». */
const muerto = (estado?: string): boolean => !!estado && MUERTO.test(estado) && !/\b(no|casi|a punto de)\b[^,.;]{0,15}(muert|abatid)/i.test(estado);

/** Lo que el grupo sabe de un ser sin ficha: su nombre y, si es un PNJ de la trama, su rol (nunca su voz ni lo que quiere: eso es del DM). */
function fichaDePnj(p: Partida, nombre: string): FichaCodice {
  const n = Object.values(p.pnjs ?? {}).find((x) => norm(x.nombre) === norm(nombre));
  return { nombre: n?.nombre ?? nombre, categoria: "pnj", peligro: 0, region: "—", descripcion: n?.rol ? n.rol.charAt(0).toUpperCase() + n.rol.slice(1) + "." : "Un combatiente que se enfrentó al grupo.", ataques: [], rasgos: [] };
}

/** Lo que hace falta de un ser para su ficha: una criatura del catálogo o la ficha mínima de uno que no lo está. */
type FichaBestiario = FichaCodice & { trasfondo?: Criatura["trasfondo"] };

/** El tema de lore de una criatura (si lo hay): el escrito a mano o el de su ficha. */
const temaDe = (c: FichaBestiario): TemaSaber | undefined => buscarTema(c.nombre);

const primera = (t: string) => t.split(/(?<=[.!?])\s/)[0] ?? t;

/** Nombres propios que solo aparecen en la capa secreta de un tema (p. ej. «Ka'i» en el Juez): un rasgo que los cita delataría el secreto antes de tiempo. */
function nombresSecretos(t: TemaSaber): string[] {
  const resto = norm([t.publico, t.rumor, t.erudito, t.restringido].filter(Boolean).join(" "));
  const nombres = (t.secreto ?? "").match(/(?<=[\s,;(])[A-ZÁÉÍÓÚÑÆ][\wáéíóúñæ']{2,}/g) ?? [];
  return [...new Set(nombres.map(norm))].filter((n) => !resto.includes(n));
}

/** Las notas para quien dirige («(indicación para ti…)», «(… agua {accion: salir})») no se enseñan a los jugadores. */
const sinNotasDm = (rasgo: string): string => rasgo.replace(/\s*\([^()]*(?:para ti|aplicas tú|lo aplica el programa|\{)[^()]*\)/g, "");

/** La ficha del bestiario de una criatura según lo que el grupo sabe. */
function entradaDe(p: Partida, c: FichaBestiario): EntradaCodice {
  const r = registroDe(p, c.nombre) ?? { vistas: 0, derrotadas: 0, capas: [], notas: [] };
  const tema = temaDe(c);
  const curado = !!tema && TEMAS.some((t) => t.id === tema.id);
  const reveladas = (tema ? p.saber?.reveladas?.[tema.id] : undefined) ?? [];
  const sabe = (capa: Capa) => r.capas.includes(capa) || reveladas.includes(capa);
  const secciones: SeccionCodice[] = [];
  // Lo que se ve: los monstruos y los jefes sin lore secreto enseñan su descripción; los jefes con lore, solo lo público de su tema.
  if (c.categoria === "jefe" && (curado || c.trasfondo)) {
    secciones.push({ titulo: "Lo que se sabe", texto: tema?.publico ?? primera(c.descripcion) });
  } else {
    secciones.push({ titulo: "Lo que se ve", texto: c.descripcion });
    if (c.categoria === "jefe" && tema?.publico) secciones[0].texto = `${primera(c.descripcion)} ${tema.publico}`;
  }
  if (tema?.rumor) secciones.push({ titulo: "Lo que se dice (rumor)", texto: tema.rumor });
  if (c.ataques.length) secciones.push(r.vistas > 0 ? { titulo: "Cómo ataca", texto: c.ataques.join(" · ") + (ligaEstado(p) && (c as Partial<Criatura>).drenaje ? ` · Su ${(c as Criatura).drenaje!.ataque} arranca la fuerza (una salvación de Constitución lo evita).` : "") } : { titulo: "Cómo ataca", bloqueada: "Hay que enfrentarse a ella para saberlo." });
  if (c.rasgos.length) secciones.push(r.derrotadas > 0 ? { titulo: "Rasgos y puntos débiles", texto: c.rasgos.filter((x) => !/^Origen \(secreto/.test(x) && !(tema && !sabe("secreto") && nombresSecretos(tema).some((n) => norm(x).includes(n)))).map(sinNotasDm).join(" · ") } : { titulo: "Rasgos y puntos débiles", bloqueada: "Se descubre al derrotarla (o con la ayuda de un erudito)." });
  const conErudito = r.derrotadas > 0 || sabe("erudito");
  if (tema?.erudito) secciones.push(conErudito ? { titulo: "Lo que dicen los eruditos", texto: tema.erudito } : { titulo: "Lo que dicen los eruditos", bloqueada: "Los escribas y eruditos saben más: derrótala o pregúntales." });
  if (tema?.restringido && sabe("restringido")) secciones.push({ titulo: "Lo que sólo saben unos pocos", texto: tema.restringido });
  if (tema?.secreto && sabe("secreto")) secciones.push({ titulo: "La verdad", texto: tema.secreto });
  const conocido = secciones.filter((s) => !s.bloqueada).length + (r.notas.length ? 1 : 0);
  const total = secciones.length + (r.notas.length ? 1 : 0);
  return {
    nombre: c.nombre, categoria: c.categoria, peligro: c.peligro, vd: c.vd, region: c.region, secciones, notas: r.notas, vistas: r.vistas, derrotadas: r.derrotadas,
    conocido, total, version: r.vistas + r.derrotadas * 2 + r.capas.length * 3 + r.notas.length * 2 + reveladas.length * 3,
  };
}

/** ¿Aparece esta criatura en el bestiario del grupo? Los monstruos, siempre; los jefes, al conocerlos. */
function visible(p: Partida, c: Criatura): boolean {
  if (c.categoria !== "jefe") return true;
  if (JEFES_PUBLICOS.has(norm(c.nombre))) return true;
  const t = temaDe(c);
  return !!registroDe(p, c.nombre) || !!(t && (p.saber?.reveladas?.[t.id]?.length ?? 0) > 0);
}

/** La Tarasca en el bestiario: solo la leyenda popular. */
const LEYENDA_TARASCA: FichaBestiario = { nombre: "La Tarasca", categoria: "jefe", peligro: 5, region: "Bajo la tierra de Velmora", ataques: [], rasgos: [], descripcion: "Un cuento para asustar niños: la bestia del caparazón que duerme bajo los campos desde antes del Sol Herido y que, cuando despierta, se come los pueblos y vuelve a dormirse." };

/** Todo el bestiario del grupo: las entradas visibles (A–Z) y cuántos jefes aún no conoce. */
export function bestiarioGrupo(p: Partida): { entradas: EntradaCodice[]; ocultos: number } {
  const entradas: EntradaCodice[] = [];
  let ocultos = 0;
  for (const c of BESTIARIO) { if ((c.soloConCalifa && !reglasCalifaNuevas(p)) || (c.soloConMimico && !reglasMimico(p))) continue; if (visible(p, c)) entradas.push(entradaDe(p, c)); else ocultos++; } // el cuarto regente no existe sin `reglas_califa`
  // Los seres que no están en el catálogo y han caído (criaturas ad hoc, PNJ de la trama, combatientes sin ficha).
  for (const r of Object.values(p.codice ?? {})) if (r.ficha && !delCatalogo(r.ficha.nombre)) entradas.push(entradaDe(p, r.ficha));
  if (p.tarasca && reglasTarasca(p)) entradas.push(entradaDe(p, LEYENDA_TARASCA));
  entradas.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  return { entradas, ocultos };
}

/** El DM da al grupo más conocimiento de una criatura: una capa de lore y/o una nota. */
export function descubrirCodice(p: Partida, d: { tema?: string; capa?: Capa; texto?: string }): string {
  const c = d.tema ? buscarCriatura(d.tema) : undefined;
  if (!c) throw new Error(`«${d.tema ?? ""}» no es una criatura del bestiario: dime cuál (nombre del bestiario) para anotar lo que el grupo ha averiguado.`);
  const r = registro(p, c.nombre);
  const out: string[] = [];
  if (d.capa && d.capa !== "secreto" && !r.capas.includes(d.capa)) { r.capas.push(d.capa); out.push(`capa «${d.capa}»`); }
  if (d.capa === "secreto" && !r.capas.includes("secreto")) { r.capas.push("secreto", "restringido", "erudito"); out.push("la verdad"); }
  if (d.texto) { r.notas.push(d.texto.slice(0, 300)); if (r.notas.length > 8) r.notas.shift(); out.push("una nota"); }
  if (!out.length && r.vistas === 0) { r.vistas = 1; out.push("la criatura ya es conocida"); }
  return `Bestiario del grupo — ${c.nombre}: ${out.join(", ") || "sin cambios"}.`;
}
