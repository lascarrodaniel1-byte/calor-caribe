// Herramientas de narración: los PNJ con voz propia (y lo que ya han dicho, para
// no repetirse) y el hilo de la trama (objetivo, pistas, como mucho tres hilos
// abiertos y una amenaza que avanza), para que la historia avance en vez de dar
// vueltas sobre el mismo punto.
import type { Criatura } from "./bestiario.js";
import type { Partida } from "./estado.js";

import { rangoDe } from "./saber.js";
import { anotarApertura, anotarCierre, quitarSecuela, reglasAtaduras, revisarApertura, revisarCierre, secuelaSuelta, textoAtadura, type ArcoAtado, type Atadura, type EntradaSecuela, type Secuela } from "./ataduras.js";
import { accionGancho, cerrarVinculos, notaGanchosSinUsar, reglasTrasfondo, vincularArco, type DatosGancho } from "./trasfondo.js";
import { datosDeFicha, marcarSemillasUsadas, textoTratoPnj, tratoDe } from "./trato.js";
export interface Pnj {
  nombre: string;
  rol: string;
  /** Cómo habla: registro, muletillas, ritmo, acento, lo que nunca diría. */
  voz: string;
  quiere: string;
  actitud: string;
  /** Cómo está ahora: vivo, herido, muerto, capturado… */
  estado?: string;
  en_escena: boolean;
  /** Rango de saber (vulgo, letrado, alto); si no se fija, sale de su rol (ver saber.ts). */
  saber?: "vulgo" | "letrado" | "alto";
  /** Lo lleva a cabo cuando los protagonistas no lo ven: qué hace y hacia dónde va. Nadie se queda parado. */
  agenda?: string;
  /** Arco de la historia en el que incide. */
  arco?: string;
  /** Lo sacó de escena el programa al cambiar de lugar el grupo (`dejarAtras`), no el DM. */
  atras?: boolean;
  /** Turnos seguidos fuera de escena sin moverse (lo lleva la página). */
  fuera_turnos?: number;
  /** Último turno (`secuencia.total`) en que el DM lo tocó con `pnj`: sirve para compactarlo en el estado si lleva tiempo sin aparecer. */
  visto?: number;
  /** Lo que ya ha revelado, prometido o dicho de importante (lo más reciente al final). */
  dicho: string[];
  /** Semillas de frase de su ficha (trato.ts) que ya ha dicho, aunque las parafrasease: no se le vuelven a ofrecer. Solo los jefes parlantes. */
  usadas?: string[];
  /** Un Cantor de Pira le movió la actitud con el Canto (actitud o arenga): quién y qué día del reloj; solo una vez por día (ver bardo.ts). */
  cantada?: { por: string; dia: number };
  /** Ficha de combate en texto (los datos de `iniciativa {pnj}`: bono de ataque, CA, PV, veteranía…): solo la ven el DM y sus consultas, nunca los jugadores. */
  ficha?: string;
  /** Historias o temas que cuenta si se le pregunta (semillas de conversación). Solo el DM las ve. */
  semillas?: string[];
}

export type FaseArco = "inicio" | "nudo" | "desenlace";

/** Un arco: una historia con principio, nudo y final. */
export interface Arco {
  nombre: string;
  /** El principio: de qué va, quién interviene y qué se juega. */
  premisa: string;
  fase: FaseArco;
  /** El nudo: la complicación o el giro que lo tensa. */
  nudo?: string;
  /** Hacia dónde apunta el final (puede cambiar). */
  final_previsto?: string;
  /** Qué ha pasado en el último paso de fase. */
  hito?: string;
  /** Prueba del «para qué» (arcos nuevos; los antiguos no la tienen): quién mueve esto, qué quiere, por qué y qué pasa si nadie lo frena. */
  quien?: string;
  quiere?: string;
  porque?: string;
  si_nadie_lo_frena?: string;
  /** Ganchos de personajes que toca este arco (solo partidas con `reglas_trasfondo`; ver trasfondo.ts). */
  vinculos?: { pj: string; gancho: string }[];
  /** Solo con `reglas_ataduras` (ver ataduras.ts): a quién ata y qué pierde si se va, o arco libre. */
  ata?: Atadura[];
  libre?: boolean;
  pnjs: string[];
  /** Turnos desde que se abrió. */
  turnos: number;
  /** Turnos en la fase actual. */
  turnos_fase: number;
}

export interface ArcoCerrado {
  nombre: string;
  desenlace: string;
}

export interface Trama {
  objetivo: string;
  /** «Qué está pasando»: una frase con quién mueve qué, qué saben los jugadores y qué solo sospechan. */
  situacion?: string;
  /** El siguiente paso concreto que el grupo puede dar ahora (quién, dónde, qué). */
  paso?: string;
  /** Turnos desde que se actualizó el objetivo o el paso. */
  paso_turnos?: number;
  pistas: string[];
  /** Nombres de los arcos abiertos (los detalles están en `arcos`). */
  hilos: string[];
  arcos?: Arco[];
  /** Arcos ya resueltos, del más antiguo al más reciente: no se reabren. */
  cerrados?: ArcoCerrado[];
  amenaza: string;
  /** 0-6: al llegar a 6, la amenaza golpea. */
  reloj: number;
  /** Turnos que lleva la amenaza parada a 6/6 (ya golpeó y nadie ha dicho qué viene después). */
  seis_turnos?: number;
  /** Cuántas veces ha avanzado la trama (lo usa la página para saber si un turno avanzó). */
  avances: number;
  /** Turnos seguidos sin avanzar (lo lleva la página). */
  sin_avance: number;
  /** Ataduras y secuelas (solo con `reglas_ataduras`; ver ataduras.ts). */
  ataduras?: ArcoAtado[];
  saltos?: Record<string, number>;
  secuelas?: Secuela[];
  cobros?: number;
  cobro_abierto?: { pj: string; pesa: boolean };
}

export const MAX_ARCOS = 3;
const MIN_CAMPO = 12;
const MAX_SITUACION = 300;
const recorta = (x: string, n: number) => (x.length > n ? x.slice(0, n - 1).trimEnd() + "…" : x);
/** Cuántos turnos como mucho en cada fase antes de que el programa avise al DM de que empuje. */
export const RITMO = { inicio: 3, nudo: 7, desenlace: 3 } as const;
/**
 * El nudo no dura siempre (partidas con `reglas_ataduras`). Pasó en partida real: al DM se le recordó más de 30 veces, siempre con un «si ya se encamina a su final»,
 * y siguió añadiendo eslabones: 179 turnos en el nudo. Desde `GIRO_FINAL` turnos, el siguiente giro que anote ya es el desenlace; a los `NUDO_MAXIMO`, lo pasa el programa.
 */
export const GIRO_FINAL = 21, NUDO_MAXIMO = 28;
/** Turnos fuera de escena tras los que un PNJ con nombre tiene que mover ficha (y que su eco llegue a los protagonistas). */
export const FUERA_ECO = 3;
const MAX_CERRADOS = 8;
export const MUERTO = /muert|abatid|cad[aá]ver|ejecutad|destruid/i;
const MAX_PNJS = 40;
const MAX_DICHO = 8;

export const tramaVacia = (): Trama => ({ objetivo: "", pistas: [], hilos: [], arcos: [], cerrados: [], amenaza: "", reloj: 0, avances: 0, sin_avance: 0 });

/** Partidas anteriores: cada hilo suelto se convierte en un arco (en su nudo) y `hilos` pasa a ser la lista de sus nombres. */
export function normalizarTrama(t: Trama): Trama {
  t.arcos ??= [];
  t.cerrados ??= [];
  for (const h of t.hilos ?? []) {
    if (!t.arcos.some((a) => a.nombre === h)) t.arcos.push({ nombre: h, premisa: h, fase: "nudo", pnjs: [], turnos: 0, turnos_fase: 0 });
  }
  t.hilos = t.arcos.map((a) => a.nombre);
  return t;
}

/** Nombres iguales sin distinguir mayúsculas ni signos diacríticos («Ṣalāḥ ad-Dīn» = «Salah ad-Din»). */
const sinSignos = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const igual = (a: string, b: string) => sinSignos(a) === sinSignos(b);

/** ¿Se le conoce ya (registrado, o jefe parlante con ficha propia)? Entonces no hace falta inventarle voz ni deseo. */
export const pnjConocido = (partida: Partida, nombre: string): boolean => Object.keys(partida.pnjs ?? {}).some((k) => igual(k, nombre)) || !!datosDeFicha(nombre);

export interface DatosPnj {
  nombre: string;
  rol?: string;
  voz?: string;
  quiere?: string;
  actitud?: string;
  estado?: string;
  en_escena?: boolean;
  dijo?: string;
  agenda?: string;
  arco?: string;
  saber?: "vulgo" | "letrado" | "alto";
}

export function registrarPnj(partida: Partida, d: DatosPnj): string {
  partida.pnjs ??= {};
  const clave = Object.keys(partida.pnjs).find((k) => igual(k, d.nombre)) ?? d.nombre;
  const previo = partida.pnjs[clave];
  // Un jefe parlante del catálogo (trato en su ficha) se registra solo: su rol, su voz y lo que quiere salen de la ficha, y el DM no improvisa una voz genérica.
  const ficha = !previo ? datosDeFicha(d.nombre) : undefined;
  if (ficha) d = { ...d, rol: d.rol ?? ficha.rol, voz: d.voz ?? ficha.voz, quiere: d.quiere ?? ficha.quiere };
  if (!previo && !d.voz) throw new Error(`${d.nombre} es nuevo: dale una voz (cómo habla) para que no suene como los demás.`);
  if (!previo && !(d.quiere ?? "").trim()) throw new Error(`${d.nombre} es nuevo: di qué quiere (quiere) y para qué sirve en la historia; un PNJ sin objetivo no se introduce.`);
  const p: Pnj = previo ?? { nombre: d.nombre, rol: "", voz: "", quiere: "", actitud: "", en_escena: true, dicho: [] };
  if (d.rol !== undefined) p.rol = d.rol;
  if (d.voz !== undefined) p.voz = d.voz;
  if (d.quiere !== undefined) p.quiere = d.quiere;
  if (d.actitud !== undefined) p.actitud = d.actitud;
  if (d.estado !== undefined) p.estado = d.estado;
  if (d.en_escena !== undefined) p.en_escena = d.en_escena;
  else if (d.dijo && p.atras) p.en_escena = true; // el programa lo dejó atrás y habla: ha vuelto
  if (p.en_escena) delete p.atras;
  if (d.agenda !== undefined) p.agenda = d.agenda;
  if (d.saber !== undefined) p.saber = d.saber;
  if (d.arco !== undefined) {
    p.arco = d.arco;
    const a = partida.trama?.arcos?.find((x) => igual(x.nombre, d.arco!));
    if (a && !a.pnjs.some((n) => igual(n, p.nombre))) a.pnjs.push(p.nombre);
  }
  // Mover ficha (agenda, estado, volver a escena) cuenta como haber actuado: se reinicia su cuenta de turnos parado.
  if (d.agenda !== undefined || d.estado !== undefined || d.en_escena === true) p.fuera_turnos = 0;
  p.visto = partida.secuencia?.total ?? 0;
  if (d.dijo && !p.dicho.some((x) => igual(x, d.dijo!.slice(0, 200)))) {
    p.dicho.push(d.dijo.slice(0, 200));
    if (p.dicho.length > MAX_DICHO) p.dicho.splice(0, p.dicho.length - MAX_DICHO);
  }
  const trato = tratoDe(p.nombre);
  if (d.dijo && trato) marcarSemillasUsadas(trato.t, p, d.dijo);
  partida.pnjs[clave] = p;
  // Si hay demasiados, se olvida primero a los muertos y después a quien lleva más tiempo sin salir (antes, a los primeros apuntados, aunque siguieran vivos).
  const claves = Object.keys(partida.pnjs);
  if (claves.length > MAX_PNJS) {
    const vivo = (k: string) => Number(!constaMuerto(partida.pnjs![k].estado)), visto = (k: string) => partida.pnjs![k].visto ?? 0;
    const fuera = claves.filter((k) => !partida.pnjs![k].en_escena).sort((x, y) => vivo(x) - vivo(y) || visto(x) - visto(y));
    for (const k of fuera.slice(0, claves.length - MAX_PNJS)) delete partida.pnjs[k];
  }
  return `${previo ? "PNJ actualizado" : "PNJ nuevo"}${ficha ? " (voz y deseo de su ficha)" : ""}: ${textoPnj(p, false, MAX_DICHO, partida)}`;
}

/** El estado dice sin rodeos que ha muerto («muerto, caído al fondo»; no «medio muerto» ni «dado por muerto»). */
const YA_MUERTO = /^\s*(?:muert[oa]|cad[aá]ver|fallecid[oa]|ejecutad[oa]|rematad[oa]|sin vida)\b/i;
export const constaMuerto = (estado: string | undefined): boolean => YA_MUERTO.test(estado ?? "");
/** Se registra la muerte de alguien que en la pelea seguía en pie: también cae ahí. Pasó en partida real: el vigía murió en el relato y el combate no se cerró ni dio su experiencia. */
export function caeSiMurio(partida: Partida, nombre: string, estado: string | undefined): string {
  const n = Object.values(partida.combate?.pnj ?? {}).find((x) => igual(x.nombre, nombre));
  if (!n || !constaMuerto(estado) || n.pv === undefined || n.pv <= 0) return "";
  n.pv = 0;
  return `${n.nombre} también cae en el combate (0 PV).`;
}
/** Quien cae en la pelea no sigue «vivo» en la lista de PNJ. Si luego resulta inconsciente o preso, el DM lo cambia. */
export function anotarCaidos(partida: Partida): void {
  for (const n of Object.values(partida.combate?.pnj ?? {})) {
    if (n.pv === undefined || n.pv > 0) continue;
    const p = Object.values(partida.pnjs ?? {}).find((x) => igual(x.nombre, n.nombre));
    if (p && !/muert|ca[ií]d|inconsc|pres[oa]|captur|atad|cad[aá]ver|rematad|ejecutad|sin vida/i.test((p.estado ?? "").replace(/(?:medio|casi|dad[oa] por) muert[oa]/gi, ""))) p.estado = "caído en combate (0 PV)";
  }
}
/** Gente de la pelea que el relato da por muerta y el motor tiene en pie. Solo si su nombre no se confunde con el de otro. */
export function muertosSoloEnElRelato(partida: Partida, texto: string): { nombre: string; pv: number }[] {
  const sin = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const vivos = Object.values(partida.combate?.pnj ?? {}).filter((n) => n.pv !== undefined && n.pv > 0), cabeza = (n: string) => sin(n).split(/[^a-zñ]+/).find((w) => w.length > 3) ?? "";
  const frases = sin(texto).split(/[.;!?\n]+/).filter((f) => /\b(?:ha muerto|esta muert[oa]|muere|cae muert[oa]|sin vida|yace muert[oa]|cadaver|deja de respirar|ya no respira)\b/.test(f) && !/\b(?:si|no|casi|medio|o) (?:\w+ )?(?:muere|ha muerto|esta muert)/.test(f));
  return vivos.filter((n) => { const c = cabeza(n.nombre); return c && vivos.filter((x) => cabeza(x.nombre) === c).length === 1 && frases.some((f) => new RegExp(`\\b${c}\\b`).test(f)); }).map((n) => ({ nombre: n.nombre, pv: n.pv! }));
}

/** ¿Ya lleva el bloque de PNJ del estado (en escena y activo) el detalle de este jefe parlante? Entonces su ficha de escena no repite su voz. */
export function pnjEnDetalle(partida: Partida, c: Criatura): boolean {
  const x = Object.values(partida.pnjs ?? {}).find((n) => tratoDe(n.nombre)?.c === c);
  return !!x && x.en_escena && pnjActivo(partida, x);
}

export function textoPnj(p: Pnj, corto = false, dichos = MAX_DICHO, partida?: Partida): string {
  if (corto) return `${p.nombre} (${p.rol}${p.estado ? `, ${p.estado}` : ""}${p.actitud ? `, ${p.actitud}` : ""})`;
  return (
    `${p.nombre} — ${p.rol || "?"} (saber: ${rangoDe(p.rol, p.saber)}). Estado: ${p.estado || "vivo"}. Voz: ${p.voz || "?"}. Quiere: ${p.quiere || "?"}. Actitud: ${p.actitud || "?"}.` +
    (p.agenda ? ` Agenda: ${p.agenda}.` : "") +
    (p.arco ? ` Arco: ${p.arco}.` : "") +
    (p.ficha ? ` Ficha de combate (para iniciativa {pnj}): ${p.ficha}` : "") +
    (p.semillas?.length ? ` Si se le pregunta, puede contar: ${p.semillas.map((x) => `«${x}»`).join(" ")}` : "") +
    (p.dicho.length ? ` Ya ha dicho: ${p.dicho.slice(-dichos).map((x) => `«${x}»`).join(" ")}` : "") +
    (partida ? ((t) => (t ? ` ${t}` : ""))(textoTratoPnj(partida, p)) : "")
  );
}

export interface DatosTrama {
  objetivo?: string;
  proximo_paso?: string;
  revelar_pista?: string;
  retirar_pista?: string;
  /** Alias antiguo de abrir_arco (el texto es la premisa). */
  abrir_hilo?: string;
  /** Alias antiguo de cerrar_arco. */
  cerrar_hilo?: string;
  resolucion?: string;
  abrir_arco?: string;
  premisa?: string;
  quien?: string;
  quiere?: string;
  porque?: string;
  si_nadie_lo_frena?: string;
  situacion?: string;
  final_previsto?: string;
  avanzar_arco?: string;
  fase?: "nudo" | "desenlace";
  hito?: string;
  cerrar_arco?: string;
  desenlace?: string;
  /** Al cerrar: qué se consiguió y qué costó (obligatorios). */
  conseguido?: string;
  costo?: string;
  /** Al cerrar: cuánta experiencia da el arco. */
  importancia?: "menor" | "normal" | "mayor" | "epica";
  amenaza?: string;
  avanzar_amenaza?: number;
  /** abrir_arco con `reglas_trasfondo`: ganchos de personajes que toca el arco (pj = nombre o jugador; gancho = id o trozo del texto). */
  vincula?: { pj: string; gancho: string }[];
  /** Con `reglas_trasfondo`: añadir, usar o ver ganchos, o fijar el trasfondo de un personaje. */
  ganchos?: DatosGancho;
  /** Con `reglas_ataduras`: al abrir (ata o libre), al cerrar (lo_suyo, secuela) y las secuelas pendientes. */
  ata?: Atadura[];
  libre?: boolean;
  lo_suyo?: "salvado" | "perdido";
  secuela?: EntradaSecuela;
  cerrar_secuela?: string;
}

const VACIO = /^(algo|alguien|desconocid[oa]s?|nada|no se sabe|se desconoce|misterio|misterios[oa]|secreto|por determinar|sin definir|tbd|n\/?a|\?+|\.+)\W*$/i;
/** Un campo del «para qué»: corto pero concreto (al menos 12 caracteres y 2 palabras, y no «algo» ni «desconocido»). */
const campoValido = (x: string | undefined) => {
  const v = (x ?? "").replace(/\s+/g, " ").trim();
  return v.length >= MIN_CAMPO && v.split(" ").length >= 2 && !VACIO.test(v);
};

/** `quien`: además de una frase, vale un nombre propio de dos palabras aunque sea corto («Maese Hugón», «Odón Quell»). */
const quienValido = (x: string | undefined) => campoValido(x) || (!VACIO.test((x ?? "").trim()) && /(^|\s)\p{Lu}\p{L}+\s+(\p{L}+\s+)*\p{Lu}\p{L}+/u.test((x ?? "").trim()));

function buscarArco(t: Trama, nombre: string): Arco {
  const n = nombre.toLowerCase().trim();
  const arcos = t.arcos ?? [];
  const a = arcos.find((x) => igual(x.nombre, nombre)) ?? arcos.find((x) => x.nombre.toLowerCase().includes(n) || n.includes(x.nombre.toLowerCase()));
  if (!a) throw new Error(`No hay ningún arco abierto llamado "${nombre}". Abiertos: ${arcos.map((x) => x.nombre).join(" | ") || "ninguno"}`);
  return a;
}

export function actualizarTrama(partida: Partida, d: DatosTrama): string {
  partida.trama ??= tramaVacia();
  const t = normalizarTrama(partida.trama);
  const log: string[] = [];
  let avanza = false;
  // Validaciones antes de tocar nada: si la llamada se rechaza, no queda a medias.
  const abrir = d.abrir_arco ?? d.abrir_hilo;
  const atan = reglasAtaduras(partida);
  const avisosAta: string[] = [];
  // Con ataduras, todo lo que falte para abrir se dice junto (cada rechazo cuesta otra ronda).
  const fallos: string[] = [];
  const rechazar = (m: string) => { if (!atan) throw new Error(m); fallos.push(m); };
  if (abrir) {
    const campos = { quien: d.quien, quiere: d.quiere, porque: d.porque, si_nadie_lo_frena: d.si_nadie_lo_frena };
    const ayuda = { quien: "quien (quién mueve esto)", quiere: "quiere (qué quiere conseguir)", porque: "porque (motivo humano: dinero, poder, miedo, venganza, familia, herencia, lealtad…)", si_nadie_lo_frena: "si_nadie_lo_frena (qué pasa, qué se pierde y a quién le afecta)" } as const;
    const faltan = (Object.keys(campos) as (keyof typeof campos)[]).filter((k) => !(k === "quien" ? quienValido : campoValido)(campos[k])).map((k) => ayuda[k]);
    if (faltan.length)
      rechazar(`«${abrir}» no se abre sin su «para qué»: faltan o son demasiado vagos ${faltan.join("; ")}. Cada campo, una frase corta y concreta (mínimo ${MIN_CAMPO} caracteres, nada de «algo» ni «desconocido»). Si no sabes qué quiere nadie ni para qué, no abras el arco.`);
    const amenaza = d.amenaza ?? t.amenaza;
    if (!campoValido(amenaza) || amenaza.trim().length < 20)
      rechazar(`Antes de abrir «${abrir}» la amenaza no puede estar vacía: fíjala (trama {amenaza}) en una frase con quién es, qué quiere y su plan en marcha aunque nadie intervenga.`);
    if (atan) {
      const r = revisarApertura(partida, d);
      avisosAta.push(...r.avisos);
      if (r.errores.length) fallos.push(`«${abrir}» no se abre: ${r.errores.join("; ")}.`);
      if (fallos.length) throw new Error(fallos.join(" "));
    }
  }
  if (d.situacion !== undefined && !campoValido(d.situacion)) throw new Error("La situación («qué está pasando») es una frase concreta: quién mueve qué, qué saben los jugadores y qué solo sospechan.");
  if (d.amenaza !== undefined && ((((t.arcos ?? []).length - ((d.cerrar_arco ?? d.cerrar_hilo) ? 1 : 0)) > 0 || abrir) && (!campoValido(d.amenaza) || d.amenaza.trim().length < 20)))
    throw new Error("La amenaza no puede quedar vacía ni vaga mientras haya arcos abiertos: quién es, qué quiere y su plan en marcha, en una frase.");
  const cerrar = d.cerrar_arco ?? d.cerrar_hilo;
  if (atan && cerrar) {
    const a = buscarArco(t, cerrar);
    const r = revisarCierre(partida, a, d);
    avisosAta.push(...r.avisos);
    // Todo lo que falte, junto: conseguido, costo y (con paga) la secuela.
    const faltan = [...(campoValido(d.conseguido) ? [] : ["conseguido (qué se consiguió)"]), ...(campoValido(d.costo) ? [] : ["costo (qué costó o qué se perdió)"]), ...r.errores];
    if (faltan.length) throw new Error(`«${a.nombre}» no se cierra: falta ${faltan.join("; ")}.`);
  }
  if (atan && d.cerrar_secuela) log.push(quitarSecuela(partida, d.cerrar_secuela));
  if (atan && d.secuela !== undefined && !abrir && !cerrar) log.push(...secuelaSuelta(partida, d.secuela));
  if (d.ganchos) log.push(accionGancho(partida, d.ganchos)); // trasfondo y ganchos (interno del DM; solo con `reglas_trasfondo`)
  if (cerrar) {
    const a = buscarArco(t, cerrar);
    const faltan = [["conseguido (qué se consiguió)", d.conseguido], ["costo (qué costó o qué se perdió)", d.costo]].filter(([, v]) => !campoValido(v as string | undefined)).map(([k]) => k);
    if (faltan.length)
      throw new Error(`Un arco no se cierra con un desenlace vacío: faltan o son demasiado cortos ${faltan.join(" y ")} de «${a.nombre}» (frases concretas, mínimo ${MIN_CAMPO} caracteres). Opcional: desenlace (qué cambia). No lo cierres dejando otra puerta, llave o nombre que abra otro misterio.`);
    const fin = `${d.conseguido!.trim()}. Costó: ${d.costo!.trim()}.${(d.desenlace ?? d.resolucion) ? ` ${(d.desenlace ?? d.resolucion)!.trim()}` : ""}`;
    t.arcos = t.arcos!.filter((x) => x !== a);
    t.cerrados = [...(t.cerrados ?? []), { nombre: a.nombre, desenlace: fin }].slice(-MAX_CERRADOS);
    t.pistas.push(`${a.nombre}: ${fin}`);
    log.push(`Arco cerrado: ${a.nombre} → ${fin}`);
    if (reglasTrasfondo(partida)) log.push(...cerrarVinculos(partida, a, atan && a.ata && d.lo_suyo ? `Lo suyo, ${d.lo_suyo}. ${fin}` : fin));
    if (atan) log.push(...anotarCierre(partida, a, d));
    // Los PNJ que incidían en él no se quedan parados: pasan a otra historia o a su propia agenda.
    const huerfanos = a.pnjs.filter((n) => Object.values(partida.pnjs ?? {}).some((p) => igual(p.nombre, n) && !MUERTO.test(p.estado ?? "")));
    if (huerfanos.length) log.push(`Con este final, ${huerfanos.join(", ")} ya no ${huerfanos.length > 1 ? "tienen" : "tiene"} su asunto: dales una nueva agenda o un nuevo arco (pnj).`);
    avanza = true;
    // Cerrar un arco sin decir qué viene después es lo que enreda la historia: el siguiente objetivo, claro, en el mismo acto.
    if (d.objetivo === undefined && d.proximo_paso === undefined)
      log.push(`⚠ Al cerrar «${a.nombre}» la historia no puede quedarse sin rumbo: en este mismo turno fija el NUEVO objetivo y el próximo paso (trama {objetivo, proximo_paso}), que nazcan de lo que acaba de pasar, y abre su arco (abrir_arco) si hace falta. Sin personajes ni facciones nuevos que no vengan ya de este arco.`);
  }
  if (abrir) {
    if ((t.arcos ?? []).length >= MAX_ARCOS)
      throw new Error(`Ya hay ${MAX_ARCOS} arcos abiertos (${t.arcos!.map((a) => a.nombre).join(" | ")}). Lleva uno al desenlace (cerrar_arco) antes de abrir otro: la historia debe avanzar hasta su final, no acumular asuntos.`);
    if (t.arcos!.some((a) => igual(a.nombre, abrir))) throw new Error(`Ya existe un arco llamado "${abrir}".`);
    const premisa = d.premisa ?? (d.abrir_hilo ? abrir : "");
    if (!premisa) throw new Error("Un arco empieza con su premisa: de qué va, quién interviene y qué se juega (premisa).");
    t.arcos!.push({ nombre: abrir, premisa, fase: "inicio", final_previsto: d.final_previsto, quien: d.quien!.trim(), quiere: d.quiere!.trim(), porque: d.porque!.trim(), si_nadie_lo_frena: d.si_nadie_lo_frena!.trim(), pnjs: [], turnos: 0, turnos_fase: 0 });
    if (d.situacion === undefined && !t.situacion) t.situacion = recorta(`${d.quien!.trim()} quiere ${d.quiere!.trim()}`, MAX_SITUACION);
    log.push(`Arco abierto (inicio): ${abrir} — ${premisa}`);
    const nuevo = t.arcos![t.arcos!.length - 1];
    let vincula = d.vincula;
    if (atan) {
      const r = anotarApertura(partida, nuevo, d);
      log.push(...r.log);
      vincula = r.vincula.length ? r.vincula : undefined;
    }
    if (reglasTrasfondo(partida)) {
      const lv = vincularArco(partida, nuevo, vincula ?? []);
      const tocados = new Set(nuevo.vinculos?.map((v) => v.pj));
      const nota = notaGanchosSinUsar(partida, tocados);
      log.push(...lv, ...(nota ? [vincula?.length ? nota.replace("tramas deben tocar a TODOS", "faltan por tocar") : nota] : []));
    }
  }
  if (d.avanzar_arco) {
    const a = buscarArco(t, d.avanzar_arco);
    // Sin fase: del inicio solo se pasa al nudo; en el nudo, lo que cuenta es un giro más y queda anotado (antes se perdía entero).
    if (!d.fase && a.fase === "inicio") d = { ...d, fase: "nudo" };
    if (!d.fase && a.fase === "nudo" && d.hito && atan && a.turnos_fase >= GIRO_FINAL) d = { ...d, fase: "desenlace" };
    if (!d.fase && a.fase === "nudo" && d.hito) {
      a.hito = d.hito;
      log.push(`Giro en el nudo: ${a.nombre} — ${d.hito} (sigue en el nudo; si con esto se encamina a su final, avanzar_arco con fase: desenlace)`);
      avanza = true;
    } else {
    if (!d.fase) throw new Error("Falta la fase a la que pasa el arco: nudo o desenlace.");
    if (!d.hito) throw new Error(`Cuenta qué pasó para que «${a.nombre}» pase a ${d.fase} (hito): la complicación, el giro o la decisión.`);
    const orden = { inicio: 0, nudo: 1, desenlace: 2 } as const;
    if (orden[d.fase] <= orden[a.fase]) throw new Error(`«${a.nombre}» ya está en ${a.fase}: solo puede avanzar a ${a.fase === "inicio" ? "nudo o desenlace" : "desenlace"}.`);
    a.fase = d.fase;
    a.hito = d.hito;
    if (d.fase === "nudo") a.nudo = d.hito;
    if (d.final_previsto) a.final_previsto = d.final_previsto;
    a.turnos_fase = 0;
    log.push(`Arco ${d.fase === "nudo" ? "al nudo" : "al desenlace"}: ${a.nombre} — ${d.hito}`);
    avanza = true;
    }
  }
  if (d.retirar_pista) {
    const buscado = d.retirar_pista.toLowerCase().trim();
    const coinciden = t.pistas.map((x, k) => [x, k] as const).filter(([x]) => x.toLowerCase().includes(buscado));
    if (!coinciden.length) throw new Error(`No hay ninguna pista que contenga "${d.retirar_pista}". Pistas: ${t.pistas.join(" | ") || "ninguna"}`);
    if (coinciden.length > 1) throw new Error(`"${d.retirar_pista}" aparece en varias pistas: ${coinciden.map(([x]) => `«${x}»`).join(" | ")}. Usa un trozo más específico.`);
    log.push(`Pista retirada: ${t.pistas.splice(coinciden[0][1], 1)[0]}`);
    avanza = true;
  }
  if (d.revelar_pista) {
    t.pistas.push(d.revelar_pista);
    if (t.pistas.length > 20) t.pistas.splice(0, t.pistas.length - 20);
    log.push(`Pista revelada: ${d.revelar_pista}`);
    avanza = true;
  }
  if (d.proximo_paso !== undefined) {
    t.paso_turnos = 0; // reafirmarlo también cuenta como revisado
    if (!igual(d.proximo_paso, t.paso ?? "")) {
      t.paso = d.proximo_paso;
      log.push(`Próximo paso: ${d.proximo_paso}`);
    } else log.push("Próximo paso revisado: sigue vigente.");
  }
  if (d.objetivo !== undefined) {
    t.paso_turnos = 0;
    if (!igual(d.objetivo, t.objetivo)) {
      t.objetivo = d.objetivo;
      if (d.proximo_paso === undefined && t.paso) log.push("⚠ El objetivo cambió: ¿sigue valiendo el próximo paso de antes? Actualízalo con proximo_paso (se ve en la barra de los jugadores).");
      log.push(`Objetivo: ${d.objetivo}`);
      avanza = true;
    } else log.push("Objetivo revisado: sigue vigente.");
  }
  if (d.situacion !== undefined) {
    const v = d.situacion.replace(/\s+/g, " ").trim();
    t.situacion = recorta(v, MAX_SITUACION);
    log.push(`Situación: ${t.situacion}`);
  } else if ((abrir || cerrar) && !t.situacion) log.push("⚠ Falta la SITUACIÓN: una frase con quién mueve qué, qué saben los jugadores y qué solo sospechan (trama {situacion}).");
  if (d.amenaza !== undefined) {
    t.amenaza = d.amenaza;
    t.reloj = 0;
    delete t.seis_turnos;
    log.push(`Amenaza: ${d.amenaza}`);
  }
  if (d.avanzar_amenaza) {
    if (atan && t.reloj >= 6 && (t.seis_turnos ?? 0) > 0) { t.reloj = 0; delete t.seis_turnos; log.push("La amenaza ya golpeó: su reloj vuelve a empezar."); } // antes se quedaba a 6/6 para siempre
    t.reloj = Math.max(0, Math.min(6, t.reloj + d.avanzar_amenaza));
    log.push(`La amenaza avanza: ${t.reloj}/6${t.reloj >= 6 ? " — ¡GOLPEA! Hazlo ocurrir ahora, en la ficción." : ""}`);
    avanza = true;
  }
  log.push(...avisosAta);
  t.hilos = (t.arcos ?? []).map((a) => a.nombre);
  if (avanza) {
    t.avances += 1;
    t.sin_avance = 0;
  }
  if (!log.length) throw new Error("No hay nada que actualizar en la trama.");
  if (!t.objetivo) log.push("⚠ Falta el OBJETIVO del grupo: una frase clara y concreta (qué hay que lograr, con quién o dónde, por qué importa y qué pasa si no). Fíjalo con trama {objetivo}.");
  else if (!t.paso) log.push("⚠ Falta el PRÓXIMO PASO: lo siguiente que el grupo puede hacer ahora, concreto (a quién ir a ver, adónde ir, qué hacer). Fíjalo con trama {proximo_paso}.");
  return log.join("\n");
}

/** Cuenta un turno más: los arcos envejecen en su fase y los PNJ fuera de escena llevan un turno más sin moverse. Devuelve lo que la mesa debe ver. */
export function contarTurno(partida: Partida): string[] {
  const avisos: string[] = [], atan = reglasAtaduras(partida);
  const t = partida.trama ? normalizarTrama(partida.trama) : null;
  if (t) t.paso_turnos = (t.paso_turnos ?? 0) + 1;
  for (const a of t?.arcos ?? []) {
    a.turnos += 1;
    a.turnos_fase += 1;
    if (atan && !partida.combate && a.fase === "nudo" && a.turnos_fase >= NUDO_MAXIMO) {
      a.fase = "desenlace";
      a.turnos_fase = 0;
      t!.avances += 1;
      t!.sin_avance = 0;
      avisos.push(`📖 Arco al desenlace: ${a.nombre}`);
    }
  }
  if (t && atan && t.reloj >= 6) t.seis_turnos = (t.seis_turnos ?? 0) + 1;
  for (const p of Object.values(partida.pnjs ?? {})) {
    if (MUERTO.test(p.estado ?? "")) continue;
    p.fuera_turnos = p.en_escena ? 0 : (p.fuera_turnos ?? 0) + 1;
  }
  return avisos;
}

const ETAPA = { inicio: "INICIO", nudo: "NUDO", desenlace: "DESENLACE" } as const;

/** Avisos de ritmo de un arco (vacío si va bien). */
function avisoArco(a: Arco, atan: boolean): string {
  if (atan && a.fase === "nudo" && a.turnos_fase >= GIRO_FINAL) return `⚠ El nudo ya se ha alargado demasiado (${a.turnos_fase} turnos): basta de intermediarios. Lo próximo que averigüen señala a quien lo mueve y dónde dar con él, y eso es el desenlace (avanzar_arco a desenlace).`;
  if (atan && a.fase === "desenlace") return `⚠ DESENLACE (${a.turnos_fase} turnos): nada de eslabones ni sospechosos nuevos. Quien lo mueve queda a su alcance; llévalos al enfrentamiento o a la decisión final y, al resolverse, ciérralo con su consecuencia (cerrar_arco).`;
  if (a.fase === "inicio" && a.turnos_fase >= RITMO.inicio) return `⚠ Lleva ${a.turnos_fase} turnos en el inicio: plantea ya la complicación y pásalo al nudo (avanzar_arco).`;
  if (a.fase === "nudo" && a.turnos_fase >= RITMO.nudo) return `⚠ El nudo se alarga (${a.turnos_fase} turnos): acércalo al desenlace con una decisión, un giro o un coste (avanzar_arco a desenlace).`;
  if (a.fase === "desenlace" && a.turnos_fase >= RITMO.desenlace) return `⚠ Lleva ${a.turnos_fase} turnos en el desenlace: ciérralo ya, con su consecuencia (cerrar_arco).`;
  return "";
}

/** Arcos cerrados: los dos últimos con su desenlace (recortado) y los anteriores solo por el nombre (no se reabren). */
function resueltos(t: Trama): string {
  const c = (t.cerrados ?? []).slice(-6);
  if (!c.length) return "";
  const corta = (x: string) => (x.length > 320 ? x.slice(0, 319).trimEnd() + "…" : x);
  const viejos = c.slice(0, -2).map((x) => x.nombre);
  return `Arcos ya resueltos (no los reabras ni los repitas): ${[...(viejos.length ? [`antes: ${viejos.join(", ")}`] : []), ...c.slice(-2).map((x) => `${x.nombre} → ${corta(x.desenlace)}`)].join(" | ")}`;
}

/** Pistas reveladas (las 8 últimas) sin las que solo repiten el desenlace de uno de los dos últimos arcos cerrados (ya va entero en «Arcos ya resueltos»). */
function pistasVisibles(t: Trama): string[] {
  const copia = new Set((t.cerrados ?? []).slice(-2).filter((c) => c.desenlace.length <= 320).map((c) => `${c.nombre}: ${c.desenlace}`));
  return t.pistas.filter((x) => !copia.has(x)).slice(-8).map((x) => (x.length > 220 ? x.slice(0, 219).trimEnd() + "…" : x));
}

export function textoTrama(t: Trama, atan = false): string {
  normalizarTrama(t);
  const arcos = t.arcos ?? [];
  return [
    t.situacion ? `Qué está pasando: ${t.situacion}` : "",
    `Objetivo del grupo: ${t.objetivo || "(sin fijar) ⚠ fija ya un objetivo claro con trama {objetivo}"}`,
    `Próximo paso concreto: ${t.paso || "(sin fijar) ⚠ dile al grupo qué puede hacer ahora y apúntalo con trama {proximo_paso}"}`,
    (t.paso_turnos ?? 0) >= 5 && (t.objetivo || t.paso) ? `⚠ Hace ${t.paso_turnos} turnos que no revisas el objetivo y el próximo paso: ¿siguen vigentes? Si cambiaron, actualízalos (trama) y que los jugadores lo noten en la narración.` : "",
    `Arcos abiertos (${arcos.length}/${MAX_ARCOS}; cada uno debe llegar a su desenlace):`,
    ...(arcos.length
      ? arcos.map(
          (a) =>
            `- «${a.nombre}» [${ETAPA[a.fase]} · ${a.turnos_fase} turno(s) en esta fase] ${a.premisa}` +
            (a.nudo ? ` | Nudo: ${a.nudo}` : "") +
            (a.quien ? ` | Mueve: ${recorta(a.quien, 60)} quiere ${recorta(a.quiere ?? "?", 80)} por ${recorta(a.porque ?? "?", 60)}; si nadie lo frena: ${recorta(a.si_nadie_lo_frena ?? "?", 90)}` : "") +
            (a.final_previsto ? ` | Final previsto: ${a.final_previsto}` : "") +
            textoAtadura(a) +
            (a.pnjs.length ? ` | Inciden: ${a.pnjs.join(", ")}` : "") +
            (avisoArco(a, atan) ? `\n  ${avisoArco(a, atan)}` : ""),
        )
      : ["  ninguno" + (t.objetivo ? " ⚠ abre un arco (abrir_arco) para el siguiente tramo de la historia: la historia necesita siempre su próximo inicio, nudo y desenlace" : "")]),
    resueltos(t),
    pistasVisibles(t).length ? `Ya revelado (no lo contradigas ni lo vuelvas a esconder): ${pistasVisibles(t).join(" | ")}` : "",
    t.amenaza ? `Amenaza: ${t.amenaza} — reloj ${t.reloj}/6${atan && t.reloj >= 6 ? " ⚠ GOLPEA: que ocurra ya en escena y, después, fija la siguiente (trama {amenaza}): el reloj vuelve a 0" : ""}` : arcos.length ? "Amenaza: (sin fijar) fíjala con trama {amenaza}: quién, qué quiere y su plan en marcha" : "",
    t.sin_avance >= 3 ? `⚠ Llevas ${t.sin_avance} turnos sin que la trama avance: en este turno haz avanzar un arco (nudo, desenlace), revela una pista o haz avanzar la amenaza.` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Turnos sin tocar a un PNJ «en escena» a partir de los cuales el estado del DM lo resume en una línea (el detalle: consultar_reglas {tema: "pnj", nombre}). */
export const PNJ_QUIETO = 6;
const plano = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s*\(.*?\)\s*/g, " ").trim();
const mismo = (a: string, b: string) => { const x = plano(a), y = plano(b); return x === y || (x.length >= 4 && y.length >= 4 && (x.includes(y) || y.includes(x))); };

/** ¿Está este PNJ de verdad en la escena ahora? Lo tocó el DM hace poco, está en el plano o el combate, tiene situación reciente o sale en los últimos turnos. */
export function pnjActivo(partida: Partida, p: Pnj, sinPlano = false): boolean {
  const total = partida.secuencia?.total ?? 0;
  if (p.visto !== undefined && total - p.visto <= PNJ_QUIETO) return true;
  // «taller de Ludo Parr» es una cosa, no Ludo Parr.
  if (!sinPlano && Object.entries(partida.plano?.puntos ?? {}).some(([n, x]) => x.tipo !== "cosa" && mismo(n, p.nombre))) return true;
  if (partida.combate && (Object.values(partida.combate.pnj ?? {}).some((n) => mismo(n.nombre, p.nombre)) || partida.combate.orden.some((o) => mismo(o.nombre, p.nombre)))) return true;
  const sit = Object.entries(partida.secuencia?.situacion ?? {}).find(([k]) => mismo(k, p.nombre));
  if (sit && total - sit[1].paso <= PNJ_QUIETO) return true;
  const claves = [plano(p.nombre), plano(p.nombre).split(" ")[0]].filter((x) => x.length >= 4);
  return (partida.secuencia?.pasos ?? []).slice(-3).some((x) => { const t = plano(`${x.accion} ${x.resultado}`); return claves.some((c) => t.includes(c)); });
}

/** Quien quedó tendido no se va andando con el grupo (si lo cargan, el DM lo vuelve a poner en escena). */
const CAIDO = /^(ca[ií]d[oa]|muert[oa]|inconsciente|fuera de combate|derribad[oa])\b/i;
/** El grupo ha cambiado de lugar: los PNJ marcados en escena que llevan turnos sin aparecer se quedaron atrás (en ahorro nadie los sacaba nunca). */
export function dejarAtras(partida: Partida): string[] {
  const fuera = Object.values(partida.pnjs ?? {}).filter((x) => x.en_escena && (!pnjActivo(partida, x, true) || /* el plano es el del sitio que dejan */ CAIDO.test(x.estado ?? "")));
  for (const x of fuera) { x.en_escena = false; x.atras = true; }
  return fuera.map((x) => x.nombre);
}

/** Bloque «PNJ» del estado del DM: el detalle (voz, lo que quiere, lo ya dicho) solo de los que están activos; el resto, en una línea. */
export function textoBloquePnj(partida: Partida): string {
  const pnjs = Object.values(partida.pnjs ?? {});
  if (!pnjs.length) return "";
  const vivo = (x: Pnj) => !MUERTO.test(x.estado ?? "");
  const activos = pnjs.filter((x) => x.en_escena && pnjActivo(partida, x));
  const quietos = pnjs.filter((x) => x.en_escena && !activos.includes(x));
  const otros = pnjs.filter((x) => !x.en_escena);
  // Los que llevan mucho fuera y no tienen agenda no piden nada: una sola línea con su rol.
  const olvidados = otros.filter((x) => vivo(x) && !x.agenda && (x.atras || (x.fuera_turnos ?? 0) >= 12));
  const fuera = otros.filter((x) => !olvidados.includes(x));
  const corto = (t: string, n: number) => (t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t);
  const resumen = (x: Pnj) => `${x.nombre} (${corto(x.rol || "?", 60)}${x.estado ? `, ${corto(x.estado, 40)}` : ""})`;
  const lineasQuietos = quietos.map((x) => `- ${resumen(x)}${x.quiere ? ` · quiere: ${corto(x.quiere, 70)}` : ""}`);
  return (
    "## PNJ" +
    (activos.length ? `\nEn escena (habla con SU voz y no repitas lo que ya dijo):\n${activos.map((x) => `- ${textoPnj(x, false, 4, partida)}`).join("\n")}` : "") +
    (quietos.length ? `\nMarcados en escena pero sin aparecer hace ${PNJ_QUIETO}+ turnos (resumen; su voz y lo ya dicho: consultar_reglas {tema: "pnj", nombre}; si vuelven a hablar, llama a pnj y se detalla otra vez):\n${lineasQuietos.join("\n")}` : "") +
    (fuera.length ? `\nFuera de escena (siguen con su vida; si llevan turnos parados, que muevan ficha y su eco llegue a los protagonistas):\n${textoPnjsFuera(fuera)}` : "") +
    (olvidados.length ? `\nSin moverse desde hace tiempo y sin agenda (detalle: consultar_reglas {tema: "pnj", nombre}): ${olvidados.map(resumen).join("; ")}` : "")
  );
}

/** PNJ vivos fuera de escena: qué hacen mientras tanto y cuáles tienen que mover ficha ya. */
export function textoPnjsFuera(pnjs: Pnj[]): string {
  const fuera = pnjs.filter((p) => !p.en_escena && !MUERTO.test(p.estado ?? ""));
  if (!fuera.length) return "";
  return fuera
    .map((p) => {
      const n = p.fuera_turnos ?? 0;
      const aviso = !p.agenda
        ? n >= 2
          ? ` ⚠ sin agenda: dale una (pnj agenda) para que no se quede parado`
          : ""
        : n >= FUERA_ECO
          ? ` ⚠ lleva ${n} turnos fuera: que mueva ficha y su acción tenga eco en la escena (un rumor, un mensaje, una huella, una llegada) o cierre su asunto; luego actualiza su agenda`
          : "";
      return `- ${textoPnj(p, true)}${p.agenda ? ` · hace/hará: ${p.agenda}` : ""}${p.arco ? ` · arco «${p.arco}»` : ""} · ${n} turno(s) fuera${aviso}`;
    })
    .join("\n");
}

/** Lo esencial de voces, arcos y PNJ vivos (lo que va siempre en el prompt web); el detalle completo es REGLAS_NARRATIVA (consultar_reglas {tema: "arcos"}). */
export const REGLAS_NARRATIVA_BASE = `## Voces y trama
- Cada PNJ con nombre tiene su voz (pnj: rol, voz, quiere, actitud) y su agenda (pnj agenda: qué hace cuando nadie lo ve); habla siempre desde ahí y nunca repite una frase ya dicha (si insisten, reacciona distinto; lo importante que revele, prometa o mienta, a dijo). Fuera de escena avanza y llega a los protagonistas como ECO breve, no en cada turno.
- La historia va en arcos (trama): abrir_arco exige premisa, quien, quiere, porque (motivo humano: dinero, poder, miedo, venganza, familia, herencia…) y si_nadie_lo_frena, con la amenaza ya fijada (quién, qué quiere, su plan en marcha), o el motor lo rechaza → avanzar_arco (nudo) → cerrar_arco (conseguido y costo). Como mucho ${MAX_ARCOS} abiertos y UN solo misterio: antes de abrir otro, cierra uno. Todo elemento nuevo (objeto, cargo, ser, nombre) se explica en una frase y tiene dueño y utilidad la 2.ª vez que sale, o se descarta de forma explícita. El motor del conflicto es terrenal; lo fantástico, el medio. No cierres con «queda otra puerta o nombre».
- CLARIDAD: el misterio puede estar en el quién, nunca en qué hay que hacer: al abrir o cerrar un arco y cuando cambien, fija trama {objetivo, proximo_paso, situacion (nota tuya: quién mueve qué, qué sabe el grupo)}. Tú marcas el ritmo: ocasión concreta; si se atascan, una salida clara y avanza el reloj de la amenaza (avanzar_amenaza; a 6, golpea).
- NOTAS INTERNAS: quien/quiere/porque/si_nadie_lo_frena, situacion, amenaza y conseguido/costo son solo tuyos: NUNCA los cites ni enumeres ni narres «el motivo del arco es…»; que se sientan en actos, diálogos y pistas, y que los personajes descubran «qué quiere X y para qué» jugando.
- Detalle (ritmo de fases, claridad, PNJ vivos, no enredar la historia): consultar_reglas {tema: "arcos"}.`;

export const REGLAS_NARRATIVA = `## Voces y trama (que no se repita, no dé vueltas y nada quede en el aire)
- Cada PNJ con nombre tiene su propia voz: regístralo con pnj (rol, voz —léxico, muletillas, ritmo, lo que nunca diría—, quiere, actitud). Habla siempre con esa voz y desde lo que quiere.
- Nunca repitas una frase ya dicha: si insisten, el PNJ reacciona (se impacienta, sospecha, cede algo más) y dice algo distinto. Lo importante que revele, prometa o mienta, a dijo.

## Arcos: la historia se cuenta en principio, nudo y desenlace
- TODO se narra en arcos de tres tiempos. INICIO: quién, qué se juega y por qué importa (premisa). NUDO: complicación, giro, coste o decisión difícil; aquí está la tensión. DESENLACE: se resuelve con consecuencias claras (qué se consiguió, qué costó, qué cambia) y se cierra. Herramienta trama: abrir_arco (nombre, premisa, quien, quiere, porque, si_nadie_lo_frena, final_previsto), avanzar_arco (fase nudo o desenlace + hito) y cerrar_arco (conseguido, costo, desenlace opcional). Llegan al jugador como avisos 📖.
- Arcos grandes (la campaña) y pequeños (un encargo, un misterio). Como mucho ${MAX_ARCOS} abiertos a la vez: antes de abrir otro, cierra uno. Ritmo (el programa avisa con ⚠ si un arco se alarga): inicio 1-3 turnos, nudo 4-7, desenlace 1-3.
- EL «PARA QUÉ» (el motor lo exige al abrir un arco): quien (nombre o grupo concreto), quiere, porque (dinero, poder, miedo, venganza, familia, herencia, lealtad…; nunca un concepto abstracto como «un nombre dado» o «una llave»), si_nadie_lo_frena (qué se pierde y quién lo sufre). Mal: «una sombra antigua despierta el Libro de nombres». Bien: «el prestamista Orlo quiere el astillero porque lo arruinaron; si nadie lo frena, 40 familias pierden el trabajo». Lo fantástico es el medio, no el motivo. Si no sabes qué quiere nadie ni para qué, no abras el arco.
- ELEMENTOS CON FINALIDAD: todo objeto, cargo, ser o nombre nuevo se explica en una frase y, la 2.ª vez que sale, ya tiene dueño y utilidad; si no, no lo introduzcas o descártalo explícitamente. Prohibido cerrar con «queda otra puerta/nombre/llave» que abra otro misterio: cerrar_arco pide conseguido y costo (desenlace opcional: qué cambia).
- ANTAGONISTA: la amenaza (trama {amenaza}, fijada siempre con arcos abiertos) tiene quién, qué quiere y un PLAN EN MARCHA aunque nadie intervenga, ligado a lugares, aliados o problemas que el grupo ya valora. Si lo ignoran, avanza o golpea algo cercano; si lo enfrentan, reacciona.
- SITUACIONES, NO GUIONES: problemas, pistas y encuentros modulares. PNJ nuevo con nombre: rol, rasgo, quiere (obligatorio) y utilidad. Entre tramas mayores, UNA misión secundaria o rumor breve que toque la línea principal o dé recompensa clara.
- PUNTO DE PARTIDA: una BASE (pueblo, ciudad o campamento: descansar, comprar, pistas; anotar_mundo) y un GANCHO DIRECTO en la primera escena.
- Nada queda en el aire: toda promesa, pregunta, misterio, deuda, amenaza u objeto que introduzcas se resuelve (en su arco) o se descarta de forma explícita («el rumor era falso»). No abras un misterio nuevo sin cerrar otro (solo UNO a la vez) ni escondas lo que ya se supo. 
- CLARIDAD (muy importante): el misterio puede estar en el quién y el porqué, NUNCA en qué hay que hacer. Los jugadores deben saber siempre (1) su OBJETIVO en una frase concreta (qué lograr, con quién o dónde, por qué importa, qué pasa si fallan o tardan), (2) su PRÓXIMO PASO (a quién ver, adónde ir, qué hacer) y (3) qué saben y qué solo sospechan. Fija trama {objetivo, proximo_paso} al abrir cada arco y cuando cambien (se ven en una barra). Quien encarga una misión dice qué quiere, dónde, cuándo y qué paga; las pistas, concretas. Fija también {situacion}. NOTAS INTERNAS: quien/quiere/porque/si_nadie_lo_frena, situacion, amenaza y conseguido/costo son solo tuyos: NUNCA los cites ni enumeres ni narres «el motivo del arco es…»; que se sientan por la narración y que los personajes descubran «qué quiere X y para qué» jugando.
- TÚ MARCAS EL RITMO: los jugadores deciden cómo, tú adónde va la historia: que lleguen a lo que importa (encargo, mensajero, huida, consecuencia). Cada turno, una ocasión concreta; si se desvían, ata el desvío al hilo y retoma el rumbo.
- NO SE ENREDA TRAS EL PRIMER OBJETIVO: el siguiente nace de las CONSECUENCIAS del anterior (lo conseguido, lo revelado, a quién enfadó), no de un tema nuevo. Hay una línea principal (la amenaza grande) y todo arco pequeño debe empujarla o tocarla; si no, ciérralo. Al cerrar un arco, en ese turno: di cómo se resolvió, fija nuevo objetivo y próximo paso y muestra el vínculo («y esto os lleva a…»). Como mucho UN personaje o facción nuevo con peso por arco. Con más de 5 pendientes o 3 arcos abiertos, no añadas nada: simplifica y cierra. No menciones a los jugadores pendientes ni avisos ⚠.

## PNJ vivos: nadie se queda parado porque el grupo se vaya
- Cada PNJ con nombre tiene una agenda (pnj agenda) y, si pesa, un arco (pnj arco): no esperan, persiguen lo que quieren y eso cambia el mundo. Fuera de escena, su avance llega como ECO breve (rumor, mensaje, huella, llegada) cuando toca; la narración se centra en los protagonistas. El programa avisa de los que llevan turnos fuera sin moverse: que muevan ficha (y actualiza su agenda). Si su arco se cierra, dale agenda nueva o un final (se va, muere, cambia de bando).
- Antes de narrar registra TODO lo que cambió (personaje, ubicación, pnj, trama, notas). Un hecho que sustituye a otro se corrige con anotar_mundo (nota + reemplaza) o se borra (olvidar), sin dos versiones; una pista falsa se retira con trama.retirar_pista. Al recapitular, parte del ESTADO ACTUAL; si dos fuentes se contradicen, vale la más reciente; lo que cambió se cuenta como cambio; si dudas, no lo afirmes.
- Si están atascados, no añadas complicaciones: una salida clara (un PNJ que habla, una pista evidente, la amenaza que obliga a moverse) y lleva el arco al siguiente tiempo. Cada vez que pierdan tiempo, avanza el reloj de la amenaza (avanzar_amenaza); a 6, golpea.`;
