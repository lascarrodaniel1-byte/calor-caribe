// La Tarasca (la tarrasca de Velmora): no es un combate, es una catástrofe que camina por el mapa. No odia, no negocia, no habla:
// despierta, come y vuelve a dormir. Solo existe en las partidas con `reglas_tarasca` (las nuevas) y solo si el DM la despierta: no está en
// BESTIARIO, así que ni los encuentros, ni los rumores, ni el tablón de buscados pueden sacarla. Todo su estado vive en `partida.tarasca`
// (se crea al despertarla) y su avance sale del reloj del mundo: determinista, sin depender de que el DM se acuerde.
// El DM la maneja con `encuentro {tarasca: {accion, …}}` (no está en el catálogo: mientras duerme no cuesta nada) y
// `aparecer_criatura {nombre: "La Tarasca"}` la despierta.
import { aparecer, type Criatura, type EstadoJefe } from "./bestiario.js";
import { agregarCondicion, tragadoPor } from "./condiciones.js";
import { tirar } from "./dados.js";

import { avanzarSiHay, textoReloj } from "./espacio.js";
import type { Partida, Personaje } from "./estado.js";
import { registrarHazana } from "./leyenda.js";
import { buscarLugar, buscarRegion, LUGARES_FIJOS, REGIONES, TERRITORIOS, tierraDeRegion, type Tierra } from "./mapa.js";
import { registrarBaja } from "./progresion.js";
import { resolverPrueba } from "./pruebas.js";
import { aplicarDanoAPersonaje } from "./rasgos.js";
import { anotarSuceso } from "./repaso.js";
import { restarPV } from "./segador_base.js";
import { dentroDe, liberarTragados, tragarA } from "./tragado.js";

export const VERSION_REGLAS_TARASCA = 1;
export const reglasTarasca = (x?: { reglas_tarasca?: number }): boolean => (x?.reglas_tarasca ?? 0) >= 1;

export const NOMBRE_TARASCA = "La Tarasca";
export const NOMBRE_CORAZON = "Corazón de la Tarasca";
export const NIVEL_MINIMO_TARASCA = 15;
/** Días que tarda en levantarse tras caer a 0 PV. */
export const DIAS_CAIDA = 3;
/** El corazón se deja atacar con la bestia caída o con esta fracción de sus PV o menos. */
export const UMBRAL_CORAZON = 1 / 3;
export const PV_CORAZON = 150;
export const CA_CORAZON = 17;
export const REGENERACION = 10;
/** Lenta: kilómetros por hora (un grupo a caballo o a buen paso la deja atrás). */
export const KMH = 3;
const HORAS_COMIENDO = 24;
const HORAS_ASEDIO = 48;
/** Pueblos que se come antes de volver a dormir. */
export const COMIDAS_HASTA_DORMIR = 6;
export const COSTE_CEBO = 200;
export const PX_TARASCA = 50000;
const H = 3600, DIA = 86400;

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
export const esNombreTarasca = (n: string | undefined): boolean => /^(la )?(tarr?asca|tarr?asque)$/.test(norm(n ?? ""));
export const esNombreCorazon = (n: string | undefined): boolean => /^(el )?corazon( de (la )?(tarr?asca|bestia))?$/.test(norm(n ?? ""));
const esTarasca = (j: { definicion?: { tarasca?: string } } | undefined): boolean => j?.definicion?.tarasca === "bestia";

export const TARASCA: Criatura = {
  nombre: NOMBRE_TARASCA,
  alias: ["Tarrasca", "Tarasca", "Tarrasque"],
  tarasca: "bestia",
  categoria: "jefe",
  peligro: 5,
  vd: "26",
  region: "Bajo la tierra de Velmora",
  descripcion: "Una mole del tamaño de una iglesia, de caparazón de piedra erizado de púas, fauces como un portón y una cola que abate torres. No ruge contra nadie: solo come.",
  ca: 20,
  pv: "380",
  velocidad: "9 m (no puede correr)",
  atributos: "FUE 30 DES 9 CON 30 INT 3 SAB 11 CAR 11",
  ataques: [
    "Mordisco: +11, 2d8+5 perforante; agarrado (FUE CD 18 para zafarse); si ya lo tenía agarrado, puede tragarlo (ver Tragar)",
    "Garras (x2): +11, 2d6+3 cortante",
    "Cola: +11, 2d8+5 contundente; derribado",
  ],
  rasgos: [
    "3 acciones legendarias por ronda (un zarpazo, la cola o avanzar)",
    "Resistencia legendaria (3/día)",
    "CAPARAZÓN (lo aplica el programa): los conjuros de rayo, línea o proyectil dirigidos a ella rebotan: 1d6, con 6 vuelve contra quien lo lanzó; con 1-5 no hace nada",
    "ARRASA: derriba murallas y edificios; esconderse tras ellos no da cobertura (lo aplica el programa)",
    `REGENERACIÓN (lo aplica el programa): ${REGENERACION} PV al empezar cada asalto`,
    `IMPARABLE PERO LENTA: no puede correr; quien corre la deja atrás. A 0 PV no muere: cae y se levanta a los ${DIAS_CAIDA} días (indicación para ti)`,
    `SOLO MUERE si destruyen su corazón desde dentro (CA ${CA_CORAZON}, ${PV_CORAZON} PV), atacable por quien está tragado cuando ella está caída o con un tercio de sus PV o menos; atacar {objetivo: "${NOMBRE_CORAZON}"}. Es SECRETO: que lo descubran (encuentro {tarasca: {accion: "pista"}})`,
  ],
  habilidades: [
    { nombre: "Tragar", descripcion: "Solo contra UNA criatura que ya tenga agarrada: si falla la salvación de FUE, va dentro.", salvacion: "fue", cd: 18, recarga: 5 },
    { nombre: "Arrasar", descripcion: "Gira sobre sí misma barriendo muros, casas y gente en 12 m.", salvacion: "des", cd: 18, dano: "7d6", tipo_dano: "contundente", mitad_si_exito: true, condicion: "derribado", recarga: 6 },
    { nombre: "Presencia terrible", descripcion: "Levanta la cabeza por encima de los tejados.", salvacion: "sab", cd: 18, condicion: "asustado", presencia: true },
  ],
  traga: { max: 2, dano: "4d6", tipo_dano: "ácido", umbral_dentro: 40, umbral_asalto: 80, cd_vomito: 16, cd_escape: 18 },
  inmunidades: [{ tipo: "veneno" }],
  resistencias: [{ tipo: "fuego" }],
  inmunidadesCondicion: ["asustado", "hechizado", "paralizado", "petrificado", "envenenado", "derribado", "agarrado", "retenido"],
  aterrador: 2,
  temple: "bestia",
  botin: "Placas del caparazón y dientes largos como espadas: material para forjar algo único",
  personalidad: [],
};

/** El corazón: objetivo propio (no está en `partida.jefes`: ni iniciativa, ni bestiario, ni arte); solo se alcanza desde dentro. */
const DEFINICION_CORAZON: Criatura = {
  nombre: NOMBRE_CORAZON, tarasca: "corazon", categoria: "jefe", peligro: 5, region: "Dentro de la Tarasca",
  descripcion: "Un bulto como un carro que late despacio, envuelto en venas gruesas.", ca: CA_CORAZON, pv: String(PV_CORAZON), velocidad: "0 m",
  atributos: "FUE 10 DES 1 CON 20 INT 1 SAB 1 CAR 1", ataques: [], rasgos: [], habilidades: [], botin: "", sinEstados: true,
};

export interface Punto { nombre: string; x: number; y: number; region: string; tipo: string }

export interface EstadoTarasca {
  fase: "presagios" | "marcha" | "caida" | "dormida" | "muerta";
  /** Dónde está (o de dónde salió). */
  en: Punto;
  hacia?: Punto;
  /** Reloj (segundos): salida de `en`, y próxima cosa que pasa (brotar, llegar o levantarse). */
  salida: number;
  llegada: number;
  /** Mientras come o asedia en `en`. */
  come_hasta?: number;
  /** El grupo estaba allí cuando llegó: aún no lo ha arrasado. */
  pendiente?: boolean;
  comidas: number;
  /** Lugares que ya ha visitado en este despertar (no vuelve). */
  visitados: string[];
  arrasados: string[];
  salvados: string[];
  /** Lugar → cuánta gente salió («todos» o «parte»). */
  evacuados: Record<string, "todos" | "parte">;
  /** ¿Sabe el grupo por dónde anda? */
  sabida?: boolean;
  /** Ya avisados en este tramo o parada. */
  cerca?: boolean;
  retrasos?: number;
  cebo?: boolean;
  /** Vías por las que el grupo ha oído algo. */
  pistas: string[];
  /** PV que le quedan si salió de escena sin caer (no se guarda: se regenera). */
  corazon?: EstadoJefe;
  /** Último rebote del caparazón (quién, qué conjuro y en qué asalto). */
  rebote?: { quien: string; hechizo: string; ronda: number; vuelve: boolean };
}

export const activa = (p: Partida): boolean => reglasTarasca(p) && !!p.tarasca && ["presagios", "marcha", "caida"].includes(p.tarasca.fase);
const enEscena = (p: Partida): EstadoJefe | undefined => Object.values(p.jefes ?? {}).find(esTarasca);
const vivos = (p: Partida): Personaje[] => Object.values(p.personajes).filter((x) => !x.condiciones.includes("muerto"));
const ahora = (p: Partida): number => p.reloj?.segundos ?? 0;
const cuando = (s: number): string => textoReloj({ segundos: s }).replace(/ \(.*\)$/, "");
const nota = (p: Partida, t: string): void => {
  p.notas_mundo.push(`[La Tarasca] ${cuando(ahora(p))}: ${t}`);
  anotarSuceso(p, `🐢 ${t}`);
};

// ---------------------------------------------------------------- el mapa
const HABITADOS = new Set(["ciudad", "aldea", "posada", "fortaleza", "puerto", "templo", "campamento"]);
/** Las capitales y sedes de los regentes tienen defensas (y sus dueños): la frenan pero no caen. También cualquier fortaleza. */
const SEDES = /aldenmar$|^aldenmar|catedral|vel morhal|fosas de la madre|ciudad amurallada|karak/;
export const defendido = (l: Punto): boolean => l.tipo === "fortaleza" || (l.tipo === "ciudad" && SEDES.test(norm(l.nombre))) || /catedral|vel morhal|fosas de la madre/.test(norm(l.nombre));

const km = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
const viaje = (a: Punto, b: Punto): number => Math.max(6 * H, Math.round((km(a, b) / KMH) * H));

/** Los sitios donde hay gente en una masa de tierra: los lugares que el grupo conoce, los fijos y las aldeas de cada región. */
function poblados(p: Partida, tierra: Tierra): Punto[] {
  const todos: Punto[] = [
    ...Object.values(p.mapa.lugares).filter((l) => HABITADOS.has(l.tipo)),
    ...LUGARES_FIJOS.filter((l) => HABITADOS.has(l.tipo)),
    ...REGIONES.filter((r) => r.nombre !== "Las Agujas de Vahl").map((r) => ({ nombre: `Las aldeas de ${r.nombre}`, x: r.x, y: r.y, region: r.nombre, tipo: "aldea" })),
  ].map((l) => ({ nombre: l.nombre, x: l.x, y: l.y, region: l.region, tipo: l.tipo }));
  const vistos = new Set<string>();
  return todos.filter((l) => tierraDeRegion(l.region) === tierra && !vistos.has(norm(l.nombre)) && !!vistos.add(norm(l.nombre)));
}

function siguiente(p: Partida, t: EstadoTarasca): Punto | undefined {
  const fuera = new Set([...t.visitados, ...t.arrasados, t.en.nombre].map(norm));
  return poblados(p, tierraDeRegion(t.en.region)).filter((l) => !fuera.has(norm(l.nombre)))
    .sort((a, b) => km(t.en, a) - km(t.en, b) || a.nombre.localeCompare(b.nombre, "es"))[0];
}

function punto(p: Partida, nombre: string): Punto {
  const region = REGIONES.find((r) => norm(r.nombre) === norm(nombre));
  if (region) return { nombre: `Las aldeas de ${region.nombre}`, x: region.x, y: region.y, region: region.nombre, tipo: "aldea" };
  const l = buscarLugar(p.mapa, nombre) ?? LUGARES_FIJOS.find((f) => norm(f.nombre) === norm(nombre)) ?? poblados(p, "Velmora").find((x) => norm(x.nombre) === norm(nombre));
  if (l) return { nombre: l.nombre, x: l.x, y: l.y, region: l.region, tipo: l.tipo };
  // Las sedes de los regentes (Vel Morhal, la catedral, las fosas) no son lugares fijos del mapa: se sitúan en el centro de su región.
  const n = norm(nombre).replace(/^(el|la|las|los) /, "");
  const sede = n.length < 5 ? undefined : TERRITORIOS.find((x) => norm(x.sede).includes(n) || n.includes(norm(x.sede).replace(/^(la|las) /, "")));
  const suya = sede && REGIONES.find((x) => x.nombre === sede.region);
  if (sede && suya) return { nombre: sede.sede.replace(/^l/, "L"), x: suya.x, y: suya.y, region: suya.nombre, tipo: "ciudad" };
  const r = buscarRegion(nombre);
  if (r) return { nombre: `Las aldeas de ${r.nombre}`, x: r.x, y: r.y, region: r.nombre, tipo: "aldea" };
  throw new Error(`No sé dónde está «${nombre}»: di un lugar del mapa o una región (${REGIONES.map((x) => x.nombre).join(", ")}).`);
}

/** Dónde está el grupo (a mitad de camino si viaja). */
function grupo(p: Partida): { x: number; y: number; nombre: string; viajando: boolean } | null {
  const m = p.mapa;
  if (m.ruta && m.lugares[m.ruta.desde] && m.lugares[m.ruta.hasta]) {
    const a = m.lugares[m.ruta.desde], b = m.lugares[m.ruta.hasta];
    return { x: a.x + (b.x - a.x) * m.ruta.progreso, y: a.y + (b.y - a.y) * m.ruta.progreso, nombre: "el camino", viajando: true };
  }
  const l = m.posicion ? m.lugares[m.posicion] : undefined;
  return l ? { x: l.x, y: l.y, nombre: l.nombre, viajando: false } : null;
}
const grupoEn = (p: Partida, l: Punto, radio = 25): boolean => {
  const g = grupo(p);
  return !!g && (norm(g.nombre) === norm(l.nombre) || km(g, l) <= radio);
};
/** Dónde anda ella ahora mismo (a mitad de tramo si camina). */
export function posicionTarasca(p: Partida, t = p.tarasca!): { x: number; y: number } {
  if (t.fase !== "marcha" || !t.hacia || t.come_hasta !== undefined) return t.en;
  const f = Math.max(0, Math.min(1, (ahora(p) - t.salida) / Math.max(1, t.llegada - t.salida)));
  return { x: Math.round(t.en.x + (t.hacia.x - t.en.x) * f), y: Math.round(t.en.y + (t.hacia.y - t.en.y) * f) };
}

/** Marca en el mapa los lugares arrasados (no se borran). */
function marcarArrasados(p: Partida): void {
  for (const n of p.tarasca?.arrasados ?? []) {
    const l = Object.values(p.mapa.lugares).find((x) => norm(x.nombre) === norm(n));
    if (l && !l.descripcion.startsWith("Arrasado")) l.descripcion = `Arrasado por la Tarasca. ${l.descripcion}`.trim();
  }
}

function sacarDeEscena(p: Partida): void {
  const j = enEscena(p);
  if (!j) return;
  liberarTragados(p, j.nombre);
  delete p.jefes[j.nombre];
  if (p.combate) p.combate.orden = p.combate.orden.filter((o) => o.nombre !== j.nombre);
}

/** Lo que pasa al llegar (o terminar de comer) en un sitio. Devuelve el aviso público. */
function arrasa(p: Partida, t: EstadoTarasca): string {
  const l = t.en, ev = t.evacuados[l.nombre];
  t.arrasados.push(l.nombre);
  t.comidas++;
  marcarArrasados(p);
  const gente = ev === "todos" ? "la gente había huido a tiempo: se pierden las casas, no las vidas" : ev === "parte" ? "parte de la gente había huido; el resto no salió" : "casi nadie pudo escapar";
  if (ev === "todos") t.salvados.push(l.nombre);
  const texto = `La Tarasca arrasa ${l.nombre}: ${gente}.`;
  nota(p, texto);
  t.sabida = true;
  return `🐢 ${texto}`;
}

/**
 * Un solo paso del mundo: hace avanzar a la Tarasca hasta la hora del reloj (brota, camina, come, se levanta o se duerme). Determinista.
 * No hace nada sin ella, ni mientras se la combate. Devuelve solo avisos PÚBLICOS (lo que se ve o se sabe).
 */
export function procesarTarasca(p: Partida): string[] {
  if (!activa(p) || !p.reloj) return [];
  const t = p.tarasca!, out: string[] = [];
  const j = enEscena(p);
  if (j && p.combate) return [];
  if (j && grupo(p) && !grupoEn(p, t.en, 40)) sacarDeEscena(p); // el grupo se fue: deja de estar en escena
  marcarArrasados(p);
  const ya = ahora(p);
  let llegoAhora = false;
  for (let i = 0; i < 200 && activa(p); i++) {
    if (t.fase === "presagios") {
      if (t.llegada > ya) break;
      const hacia = siguiente(p, t);
      t.fase = "marcha";
      t.salida = t.llegada;
      t.hacia = hacia;
      t.llegada = t.salida + (hacia ? viaje(t.en, hacia) : DIA);
      const texto = `La tierra se abre en ${t.en.nombre}: algo enorme ha salido y echa a andar.`;
      nota(p, texto);
      out.push(`🐢 ${texto}`);
    } else if (t.fase === "caida") {
      if (t.llegada > ya) break;
      sacarDeEscena(p);
      delete t.corazon;
      t.fase = "marcha";
      t.come_hasta = t.llegada;
      delete t.pendiente;
      const texto = `La Tarasca, a la que daban por muerta, se levanta en ${t.en.nombre}.`;
      nota(p, texto);
      out.push(`🐢 ${texto}`);
    } else if (t.come_hasta !== undefined) {
      if (t.come_hasta > ya) break;
      if (t.pendiente) {
        if (llegoAhora && grupoEn(p, t.en)) { t.come_hasta = ya + H; break; } // nunca por sorpresa: el aviso de que está aquí va en una llamada anterior
        out.push(arrasa(p, t));
        delete t.pendiente;
      }
      sacarDeEscena(p);
      const fin = t.come_hasta;
      const hacia = t.comidas >= COMIDAS_HASTA_DORMIR ? undefined : siguiente(p, t);
      delete t.come_hasta; delete t.retrasos; delete t.cebo; delete t.cerca;
      if (!hacia) {
        t.fase = "dormida";
        const texto = `La Tarasca, harta, se entierra cerca de ${t.en.nombre} y vuelve a dormir.`;
        nota(p, texto);
        out.push(`🐢 ${texto}`);
        break;
      }
      t.salida = fin;
      t.hacia = hacia;
      t.llegada = fin + viaje(t.en, hacia);
      if (t.sabida) out.push(`🐢 La Tarasca deja ${t.en.nombre} y camina hacia ${hacia.nombre}.`);
    } else {
      if (!t.hacia || t.llegada > ya) break;
      t.en = t.hacia;
      delete t.hacia; delete t.cerca;
      t.visitados.push(t.en.nombre);
      const aqui = grupoEn(p, t.en);
      if (defendido(t.en)) {
        t.come_hasta = t.llegada + HORAS_ASEDIO * H;
        const texto = `Las defensas de ${t.en.nombre} frenan a la Tarasca: se rompen muros, pero resiste.`;
        nota(p, texto);
        out.push(`🐢 ${texto}`);
      } else {
        t.come_hasta = t.llegada + HORAS_COMIENDO * H;
        if (aqui) t.pendiente = true;
        else out.push(arrasa(p, t));
      }
      if (aqui) {
        llegoAhora = true;
        t.sabida = true; t.cerca = true;
        out.push(`🐢 ¡La Tarasca llega a ${t.en.nombre}, donde estáis!`);
      }
    }
  }
  // El grupo se cruza con ella (o llega donde come): se avisa una vez por tramo.
  if (activa(p) && t.fase !== "presagios" && !t.cerca) {
    const g = grupo(p), aqui = posicionTarasca(p, t);
    if (g && km(g, aqui) <= 40) {
      t.cerca = true; t.sabida = true;
      out.push(t.fase === "caida" ? `🐢 Cerca de ${t.en.nombre} yace, inmóvil, una mole del tamaño de una iglesia.` : "🐢 La tierra tiembla a cada paso: la Tarasca está muy cerca.");
    }
  }
  return out;
}

// ---------------------------------------------------------------- despertar y estado
export interface DatosTarasca {
  accion: "despertar" | "estado" | "evacuar" | "cebo" | "retrasar" | "dormir" | "pista" | "escena" | "dejarse_tragar";
  quien?: string;
  lugar?: string;
  destino?: string;
  origen?: string;
  dias?: number;
  habilidad?: string;
  via?: string;
  confirmar?: boolean;
}

export function despertar(p: Partida, d: { origen?: string; dias?: number } = {}): { texto: string; aviso: string } {
  if (!reglasTarasca(p)) throw new Error("Esta partida no tiene a la Tarasca.");
  if (p.tarasca?.fase === "muerta") throw new Error("La Tarasca está muerta. No hay otra.");
  if (activa(p)) throw new Error(`Ya está despierta (solo hay una). ${resumen(p)}`);
  if (!vivos(p).some((x) => x.nivel >= NIVEL_MINIMO_TARASCA)) throw new Error(`La Tarasca no despierta: no hay ningún personaje vivo de nivel ${NIVEL_MINIMO_TARASCA} o más (el combate está pensado para un grupo de nivel 17-20).`);
  if (!p.reloj) throw new Error("Fija antes el reloj (tiempo {fijar}): la Tarasca camina con las horas del mundo.");
  const g = grupo(p);
  const en = d.origen ? punto(p, d.origen)
    : punto(p, REGIONES.filter((r) => tierraDeRegion(r.nombre) === "Velmora").sort((a, b) => (g ? km(g, b) - km(g, a) : 0) || a.nombre.localeCompare(b.nombre, "es"))[0].nombre);
  const dias = Math.max(3, Math.min(14, Math.round(d.dias ?? 4)));
  const antes = p.tarasca;
  p.tarasca = { fase: "presagios", en, salida: ahora(p), llegada: ahora(p) + dias * DIA, comidas: 0, visitados: [], arrasados: antes?.arrasados ?? [], salvados: antes?.salvados ?? [], evacuados: {}, pistas: antes?.pistas ?? [] };
  const aviso = `🐢 Malos presagios cerca de ${en.nombre}: la tierra tiembla, aparecen aldeas vacías y el ganado huye en la dirección contraria.`;
  nota(p, `presagios cerca de ${en.nombre}.`);
  return { texto: `La Tarasca empieza a despertar bajo ${en.nombre}: brotará el ${cuando(p.tarasca.llegada)} (${dias} días). ${aviso}\nNárralo como rumores; aún nadie sabe qué es. Guía: consultar_reglas {tema: "tarasca"}.`, aviso };
}

export function resumen(p: Partida): string {
  const t = p.tarasca;
  if (!t) return "La Tarasca duerme.";
  if (t.fase === "muerta") return "La Tarasca está muerta.";
  if (t.fase === "dormida") return `La Tarasca duerme otra vez (cerca de ${t.en.nombre}). Arrasados: ${t.arrasados.join(", ") || "nada"}.`;
  if (t.fase === "presagios") return `presagios en ${t.en.nombre}; brota el ${cuando(t.llegada)}.`;
  if (t.fase === "caida") return `caída en ${t.en.nombre}; se levanta el ${cuando(t.llegada)}.`;
  if (t.come_hasta !== undefined) return `${t.pendiente ? "llegada a" : "en"} ${t.en.nombre}, hasta el ${cuando(t.come_hasta)}.`;
  return `de ${t.en.nombre} a ${t.hacia?.nombre ?? "?"}, llega el ${cuando(t.llegada)}.`;
}

/** Las líneas del estado del DM mientras está activa (≤ 350 caracteres); vacía si duerme, ha muerto o no hay interruptor. */
export function textoTarascaDM(p: Partida): string {
  if (!activa(p)) return "";
  const t = p.tarasca!, aqui = !enEscena(p) && grupoEn(p, t.en) && t.fase !== "presagios";
  return `## La Tarasca (SECRETO)\n${resumen(p).slice(0, 150)}${aqui ? " ¡EL GRUPO ESTÁ AHÍ!" : ""}\nMuévela con encuentro {tarasca:{accion:"evacuar|cebo|retrasar|dormir|escena|pista|estado",quien,…}}; guía: consultar_reglas {tema:"tarasca"}.`.slice(0, 350);
}

// ---------------------------------------------------------------- lo que puede hacer el grupo
function pj(p: Partida, nombre?: string): Personaje {
  const x = nombre ? Object.values(p.personajes).find((q) => norm(q.nombre) === norm(nombre) || (q.jugador && norm(q.jugador) === norm(nombre))) : undefined;
  if (!x) throw new Error("Di quién lo hace (quien: un personaje).");
  if (x.condiciones.includes("muerto") || x.pv <= 0) throw new Error(`${x.nombre} no está en condiciones de hacerlo.`);
  return x;
}
const exigirAqui = (p: Partida, l: Punto, para: string): void => {
  if (!grupoEn(p, l)) throw new Error(`Para ${para} el grupo tiene que estar en ${l.nombre} (mueve con ubicacion o viajar).`);
};
const exigirActiva = (p: Partida): EstadoTarasca => {
  if (!activa(p)) throw new Error(p.tarasca?.fase === "muerta" ? "La Tarasca está muerta." : "La Tarasca duerme: nada que hacer.");
  return p.tarasca!;
};

const PISTAS: Record<string, string> = {
  cicatriz: "Entre las púas del lomo se ve una cicatriz antigua, hundida hacia dentro: alguien la hirió hace siglos y el golpe no bastó; la marca apunta al centro del cuerpo, donde algo late.",
  testigo: "Una anciana que canta para dormir a sus nietos jura que su abuela decía: «Por fuera no se muere. Por dentro le late algo que se puede callar; pero hay que entrar por la boca.»",
  codice: "En un códice apolillado, una miniatura: un guerrero dentro de una bestia erizada clava su lanza en un corazón del tamaño de un buey, y la bestia, fuera, yace como muerta.",
  esqueleto: "En un surco que dejó, un esqueleto antiguo con la armadura corroída por los jugos de una tripa, aferrado a una lanza: murió dentro, intentando llegar a algo.",
  nana: "La nana de la piedra: quien la canta junto a ella la devuelve al sueño, pero la canción se lleva parte de su aliento para siempre.",
};

export function accionTarasca(p: Partida, d: DatosTarasca): { texto: string; aviso: string | null } {
  if (!reglasTarasca(p)) throw new Error("Esta partida no tiene a la Tarasca.");
  switch (d.accion) {
    case "despertar": return despertar(p, d);
    case "estado": return { texto: `${resumen(p)}${p.tarasca ? ` Comidas ${p.tarasca.comidas}/${COMIDAS_HASTA_DORMIR}. Arrasados: ${p.tarasca.arrasados.join(", ") || "nada"}. Pistas dadas: ${p.tarasca.pistas.join(", ") || "ninguna"}.` : ""}`, aviso: null };
    case "pista": {
      const t = exigirActiva(p);
      const via = norm(d.via ?? "");
      if (!PISTAS[via]) throw new Error(`via: ${Object.keys(PISTAS).join(", ")}.`);
      if (!t.pistas.includes(via)) t.pistas.push(via);
      return { texto: `Pista (${via}). Nárrala cuando el grupo se la gane (sin decir reglas):\n${PISTAS[via]}${via === "nana" ? "\nYa pueden intentar dormirla (accion dormir; precio: 2 de Constitución de quien canta, avísalo antes)." : ""}`, aviso: null };
    }
    case "evacuar": {
      const t = exigirActiva(p), q = pj(p, d.quien);
      const l = d.lugar ? punto(p, d.lugar) : t.come_hasta !== undefined ? t.en : t.hacia ?? t.en;
      exigirAqui(p, l, "evacuar");
      if (t.arrasados.some((x) => norm(x) === norm(l.nombre))) throw new Error(`${l.nombre} ya está arrasado.`);
      if (t.evacuados[l.nombre] === "todos") throw new Error(`${l.nombre} ya está vacío.`);
      const prisa = t.hacia && norm(t.hacia.nombre) === norm(l.nombre) && t.llegada - ahora(p) < 4 * H;
      const r = resolverPrueba(p, { quien: q.nombre, habilidad: d.habilidad ?? "persuasion", cd: 17, desventaja: !!prisa || !!t.pendiente, motivo: `evacuar ${l.nombre}` });
      t.evacuados[l.nombre] = r.exito ? "todos" : "parte";
      avanzarSiHay(p, 4 * H);
      const texto = r.exito ? `${l.nombre} se vacía a tiempo: la gente se salva (las casas no).` : `Solo parte de ${l.nombre} se marcha; el resto no se lo cree.`;
      nota(p, texto);
      if (r.exito) registrarHazana(p, { quienes: vivos(p).map((x) => x.nombre), descripcion: `Sacaron a la gente de ${l.nombre} antes de que llegara la Tarasca.`, magnitud: 3, tono: "gloria" });
      return { texto: `${r.texto}\n${texto} (4 horas)`, aviso: `${r.texto}\n🐢 ${texto}` };
    }
    case "cebo": {
      const t = exigirActiva(p), q = pj(p, d.quien);
      if (t.fase === "caida") throw new Error("Está caída: no sigue ningún cebo.");
      if (!d.destino) throw new Error("Di hacia dónde la quieren llevar (destino).");
      if (t.cebo) throw new Error("Ya intentaron cebarla en este tramo: hasta que llegue y coma no hay otra oportunidad.");
      const hacia = punto(p, d.destino);
      if (tierraDeRegion(hacia.region) !== tierraDeRegion(t.en.region)) throw new Error("No cruza el mar.");
      if (t.arrasados.some((x) => norm(x) === norm(hacia.nombre))) throw new Error(`${hacia.nombre} ya está arrasado: allí no queda qué oler.`);
      if (q.oro < COSTE_CEBO) throw new Error(`Hace falta ganado para el cebo: ${COSTE_CEBO} po, y ${q.nombre} tiene ${q.oro}.`);
      q.oro -= COSTE_CEBO;
      t.cebo = true;
      const r = resolverPrueba(p, { quien: q.nombre, habilidad: d.habilidad ?? "supervivencia", cd: 17, motivo: "poner un cebo a la bestia" });
      let texto = `El cebo no la desvía (se pierden ${COSTE_CEBO} po de ganado).`;
      if (r.exito) {
        if (t.fase === "presagios") t.visitados = t.visitados.filter((x) => norm(x) !== norm(hacia.nombre));
        const desde = posicionTarasca(p, t);
        if (t.fase === "marcha") {
          if (t.come_hasta === undefined) t.en = { nombre: "el campo", x: desde.x, y: desde.y, region: t.en.region, tipo: "camino" };
          else if (t.pendiente) { delete t.pendiente; t.salvados.push(t.en.nombre); } // la sacan del pueblo antes de que lo arrase
          delete t.come_hasta;
          t.hacia = hacia;
          t.salida = ahora(p);
          t.llegada = t.salida + viaje(t.en, hacia);
          delete t.cerca;
          sacarDeEscena(p);
          texto = `La bestia sigue el cebo: ahora va hacia ${hacia.nombre}.`;
        } else {
          t.en = hacia;
          texto = `Lo que se remueve bajo tierra se desplaza: brotará en ${hacia.nombre}.`;
        }
      }
      nota(p, texto);
      return { texto: `${r.texto}\n${texto}`, aviso: `${r.texto}\n🐢 ${texto}` };
    }
    case "retrasar": {
      const t = exigirActiva(p), q = pj(p, d.quien);
      if (t.fase !== "marcha") throw new Error("Solo se la retrasa cuando ya anda.");
      if ((t.retrasos ?? 0) >= 2) throw new Error("Ya no hay más que hacer en este tramo (2 intentos).");
      t.retrasos = (t.retrasos ?? 0) + 1;
      const r = resolverPrueba(p, { quien: q.nombre, habilidad: d.habilidad ?? "supervivencia", cd: 17, motivo: "retrasarla (fosos, fuegos, puentes cortados)" });
      const horas = r.exito ? 12 : 2;
      if (t.come_hasta !== undefined) t.come_hasta += horas * H; else t.llegada += horas * H;
      avanzarSiHay(p, 4 * H);
      const texto = `${r.exito ? "La frenan" : "Apenas la estorban"}: ${horas} horas ganadas (les ha costado 4).`;
      nota(p, texto);
      return { texto: `${r.texto}\n${texto}`, aviso: `${r.texto}\n🐢 ${texto}` };
    }
    case "dormir": {
      const t = exigirActiva(p), q = pj(p, d.quien);
      if (!t.pistas.includes("nana")) throw new Error("Aún no saben cómo dormirla: que lo averigüen (accion pista, via nana).");
      if (t.fase === "presagios") throw new Error("Todavía no ha salido: hay que cantarle a ella.");
      if (!grupoEn(p, t.en) && !enEscena(p)) throw new Error("Hay que estar junto a ella.");
      if (!d.confirmar) return { texto: `AVISA antes: cantar la nana le quitará a ${q.nombre} 2 puntos de Constitución para siempre (${q.nivel} PV máximos), y si falla solo se gana agotamiento. Si el jugador acepta, repite con confirmar: true.`, aviso: null };
      const r = resolverPrueba(p, { quien: q.nombre, atributo: "sab", tipo: "salvacion", cd: 17, motivo: "cantar la nana de la piedra junto a la bestia" });
      if (!r.exito) {
        agregarCondicion(q.condiciones, "agotamiento 1");
        return { texto: `${r.texto}\nLa voz se quiebra: la bestia no se duerme y ${q.nombre} queda agotado.`, aviso: `${r.texto}\n🐢 La voz se quiebra: la bestia no se duerme.` };
      }
      q.atributos.con = Math.max(3, q.atributos.con - 2);
      q.pv_max = Math.max(1, q.pv_max - q.nivel);
      q.pv = Math.min(q.pv, q.pv_max);
      sacarDeEscena(p);
      delete t.corazon; delete t.come_hasta; delete t.pendiente; delete t.hacia;
      t.fase = "dormida";
      const texto = `${q.nombre} canta y la Tarasca se entierra a dormir. ${q.nombre} ya nunca respirará igual (−2 CON).`;
      nota(p, texto);
      registrarHazana(p, { quienes: vivos(p).map((x) => x.nombre), descripcion: "Devolvieron a la Tarasca al sueño bajo la tierra.", magnitud: 5, tono: "gloria" });
      return { texto: `${r.texto}\n${texto}`, aviso: `${r.texto}\n🐢 ${texto}` };
    }
    case "escena": {
      const t = exigirActiva(p);
      if (t.fase === "presagios") throw new Error("Todavía no ha salido de la tierra.");
      if (enEscena(p)) throw new Error("Ya está en escena.");
      const donde = posicionTarasca(p, t), g = grupo(p);
      if (g && km(g, donde) > 40) throw new Error(`El grupo no está con ella: ${resumen(p)}`);
      if (t.fase === "marcha" && t.come_hasta === undefined) { // salen a su paso: se planta allí mientras dure la escena
        t.en = { nombre: g?.viajando === false ? g.nombre : "el camino", x: g?.x ?? donde.x, y: g?.y ?? donde.y, region: t.en.region, tipo: "camino" };
        t.come_hasta = ahora(p) + 2 * H;
        delete t.hacia;
      }
      let texto = aparecer(p, TARASCA);
      const j = p.jefes[NOMBRE_TARASCA];
      if (t.fase === "caida") j.pv = 0;
      t.sabida = true; t.cerca = true;
      texto += `\nAnuncia que es lenta: pueden huir corriendo. ${t.fase === "caida" ? "Está caída." : "Llama a iniciativa si plantan cara."}`;
      return { texto, aviso: `⚠️  ${NOMBRE_TARASCA} (JEFE)` };
    }
    case "dejarse_tragar": {
      exigirActiva(p);
      const j = enEscena(p), q = pj(p, d.quien);
      if (!j) throw new Error("La Tarasca no está en escena (accion escena).");
      if (tragadoPor(q.condiciones)) throw new Error(`${q.nombre} ya está dentro.`);
      if (dentroDe(p, j.nombre).length >= (TARASCA.traga?.max ?? 1)) throw new Error("No cabe nadie más dentro.");
      if (!d.confirmar) return { texto: `AVISA antes a ${q.nombre}: dentro está ciego y retenido${j.pv > 0 ? ", sufre 4d6 de ácido al empezar cada turno" : " (caída, ya no digiere)"} y salir cuesta (escapar CD ${TARASCA.traga!.cd_escape}${j.pv > 0 ? "" : "; caída, sale sin tirada"}); puede morir ahí. Si aun así entra, repite con confirmar: true.`, aviso: null };
      const log: string[] = [];
      tragarA(p, j, q, log);
      return { texto: log.join("\n"), aviso: `🫧 ${q.nombre} se mete en las fauces de la Tarasca.` };
    }
  }
  throw new Error("accion: despertar, estado, evacuar, cebo, retrasar, dormir, pista, escena o dejarse_tragar.");
}

// ---------------------------------------------------------------- el combate
/** El corazón, si `nombre` lo nombra y ella está en escena. */
export function corazonDe(p: Partida, nombre: string): EstadoJefe | undefined {
  if (!reglasTarasca(p) || !p.tarasca || !esNombreCorazon(nombre) || !enEscena(p)) return undefined;
  return (p.tarasca.corazon ??= { nombre: NOMBRE_CORAZON, pv: PV_CORAZON, pv_max: PV_CORAZON, gastadas: [], definicion: DEFINICION_CORAZON, presagios: [], robos: [], condiciones: [] });
}

/** Lanza un error si `quien` no puede herir ahora el corazón. */
export function exigirAlCorazon(p: Partida, quien: string | undefined): void {
  const j = enEscena(p);
  const x = quien ? Object.values(p.personajes).find((q) => norm(q.nombre) === norm(quien)) : undefined;
  if (!j || !x || norm(tragadoPor(x.condiciones) ?? "") !== norm(j.nombre)) throw new Error("Al corazón solo lo alcanza quien está dentro de la Tarasca (tragado; o accion dejarse_tragar). En danar_criatura, di quién en «por».");
  if (j.pv > j.pv_max * UMBRAL_CORAZON) throw new Error(`El corazón sigue cerrado bajo carne que se cierra sola: antes hay que dejarla en ${Math.floor(j.pv_max * UMBRAL_CORAZON)} PV o menos, o derribarla (lleva ${j.pv}).`);
}

/**
 * Una criatura de la Tarasca llega a 0 PV. La bestia no muere: cae (sigue en escena, con los tragados dentro, sin digerirlos) y se levanta a los
 * días. El corazón sí: con él muere ella y salen todos.
 */
export function tarascaCae(p: Partida, j: EstadoJefe): void {
  const t = p.tarasca!;
  if (j.definicion.tarasca === "corazon") return muere(p);
  if (t.fase === "caida") return;
  t.fase = "caida";
  t.llegada = ahora(p) + DIAS_CAIDA * DIA;
  delete t.come_hasta; delete t.pendiente; delete t.hacia;
  if (p.combate) p.combate.orden = p.combate.orden.filter((o) => o.nombre !== j.nombre);
  nota(p, `la Tarasca cae en ${t.en.nombre}; no está muerta.`);
}

function muere(p: Partida): void {
  const t = p.tarasca!, j = enEscena(p);
  t.fase = "muerta";
  delete t.corazon;
  if (j) {
    j.pv = 0;
    liberarTragados(p, j.nombre);
    for (const x of Object.values(p.personajes)) x.condiciones = x.condiciones.filter((c) => norm(tragadoPor([c]) ?? "") !== norm(j.nombre)); // los cuerpos también salen
    delete p.jefes[j.nombre];
    if (p.combate) p.combate.orden = p.combate.orden.filter((o) => o.nombre !== j.nombre);
  }
  registrarBaja(p, NOMBRE_TARASCA, PX_TARASCA);
  const quienes = vivos(p).map((x) => x.nombre);
  if (quienes.length) registrarHazana(p, { quienes, descripcion: "Mataron a la Tarasca desde dentro: la bestia que no podía morir.", magnitud: 5, tono: "gloria" });
  p.botinPendiente = { oro: p.botinPendiente?.oro ?? 0, objetos: [...(p.botinPendiente?.objetos ?? []), "Placa del caparazón de la Tarasca (x4)", "Diente de la Tarasca (x6)"], avisos: 0 };
  nota(p, "la Tarasca ha muerto.");
}

/** Aviso tras la muerte o la caída, para añadir al resultado de la herramienta (`antes` = fase al empezar). */
export function avisoDeFase(p: Partida, antes: EstadoTarasca["fase"] | undefined): { dm: string; publico: string } | null {
  const f = p.tarasca?.fase;
  if (f === antes) return null;
  if (f === "muerta") return { publico: "🐢 El corazón se para. La Tarasca está muerta de verdad; quienes estaban dentro salen.", dm: "LA TARASCA HA MUERTO. Botín: placas del caparazón y dientes (modificar_personaje agregar_objetos; para forjar algo único, crear_objeto)." };
  if (f === "caida") return { publico: "🐢 La Tarasca se desploma y queda inmóvil.", dm: `No ha muerto: se levanta en ${DIAS_CAIDA} días. Quien está dentro deja de sufrir ácido.` };
  return null;
}

/** Regeneración al abrirse cada asalto. */
export function regenerar(p: Partida): string[] {
  const j = reglasTarasca(p) ? enEscena(p) : undefined;
  if (!j || j.pv <= 0 || j.pv >= j.pv_max) return [];
  j.pv = Math.min(j.pv_max, j.pv + REGENERACION);
  return [`🐢 La Tarasca se regenera: ${j.pv}/${j.pv_max} PV.`];
}

// ---------------------------------------------------------------- el caparazón
/** Conjuros de rayo, línea o proyectil de Velmora (rebotan). Las áreas, conos, muros y toques no. */
export const CONJUROS_PROYECTIL = ["Chispazo", "Escarcha", "Tinta negra", "Rayo", "Lanza de hielo", "Saeta de fuego", "Cadena de relámpagos", "Látigo de agua", "Chorro a presión", "Cuchilla de viento", "Esquirla", "Lanza de piedra", "Lanza de luz", "Rayo solar", "Sangre de Haema", "Descarga sobrenatural"];
const PROYECTIL = new Set(CONJUROS_PROYECTIL.map(norm));
/** Inventados: se reconocen por cómo se describen. */
export const esProyectil = (nombre: string, efecto = ""): boolean => PROYECTIL.has(norm(nombre)) || /ataque de hechizo a distancia|\brayo en linea|\bproyectil|\bsaeta\b|\ben linea de\b/.test(norm(efecto));

/** Un conjuro de proyectil de `q` contra ella: rebota (una sola tirada por lanzador, conjuro y asalto). Null si no hay caparazón que valga. */
export function rebote(p: Partida, q: Personaje, hechizo: string, dados: string | undefined): string | null {
  const j = reglasTarasca(p) ? enEscena(p) : undefined;
  if (!j || j.pv <= 0 || tragadoPor(q.condiciones)) return null;
  const t = p.tarasca!, ronda = p.combate?.ronda ?? 0;
  if (p.combate && t.rebote && t.rebote.quien === q.nombre && t.rebote.ronda === ronda && norm(t.rebote.hechizo) === norm(hechizo))
    return `🐢 El caparazón ya devolvió ese conjuro este asalto: no hace daño a la Tarasca.`;
  const d6 = tirar("1d6").total;
  t.rebote = { quien: q.nombre, hechizo, ronda, vuelve: d6 === 6 };
  if (d6 < 6) return `🐢 ${hechizo} rebota en el caparazón (d6 = ${d6}): no hace nada. No apliques daño.`;
  const dano = tirar(dados ?? "4d8").total;
  const res = aplicarDanoAPersonaje(q, dano, undefined);
  restarPV(q, res.final);
  return `🐢 ${hechizo} rebota en el caparazón (d6 = 6) y vuelve contra ${q.nombre}: ${res.final} de daño (PV ${q.pv}/${q.pv_max}). No apliques daño a la Tarasca.`;
}

/** ¿Acaba de rebotarle a `quien` un conjuro este asalto? (para rechazar el daño que el DM quiera aplicar). */
export const rebotado = (p: Partida, quien: string | undefined): boolean =>
  !!(quien && p.combate && p.tarasca?.rebote && norm(p.tarasca.rebote.quien) === norm(quien) && p.tarasca.rebote.ronda === p.combate.ronda);

export const GUIA_TARASCA = `## La Tarasca (guía del DM)
Catástrofe única: no habla, no negocia, no tiene plan. Despierta solo si la historia lo pide (aparecer_criatura {nombre: "La Tarasca"} o encuentro {tarasca: {accion: "despertar", origen?, dias?}}; grupo con nivel ${NIVEL_MINIMO_TARASCA}+). Días de presagios; luego camina sola con el reloj, come ${HORAS_COMIENDO} h en cada pueblo y lo arrasa; las fortalezas, capitales y sedes la frenan y no caen; tras ${COMIDAS_HASTA_DORMIR} pueblos vuelve a dormir.
Acciones (encuentro {tarasca: {accion, quien, …}}): evacuar {lugar?} (salva gente, no casas), cebo {destino} (${COSTE_CEBO} po), retrasar, dormir (requiere la pista nana y un precio), pista {via: cicatriz|testigo|codice|esqueleto|nana}, escena (plantar cara), dejarse_tragar {confirmar}, estado.
Combate: lenta, se puede huir. Caparazón (rebotan rayos y proyectiles), traga, regenera, a 0 PV solo cae (${DIAS_CAIDA} días). Muere SOLO destruyendo el corazón desde dentro (atacar o danar_criatura {nombre: "${NOMBRE_CORAZON}", por}) con ella caída o a un tercio. Ofrece al menos tres pistas del corazón antes del choque final y avisa antes de que alguien entre.
Ataduras: su rastro y los pueblos en su camino (la casa de alguien, un juramento, un deudor) son el mejor lazo para que no puedan mirar a otro lado.`;
