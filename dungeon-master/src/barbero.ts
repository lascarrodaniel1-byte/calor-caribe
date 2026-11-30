// Barbero-Cirujano: cirujano de campo independiente. Anatomía (golpear nervios), diagnóstico, amputación, kit de sanador
// y Mano firme con usos reales.
import type { Partida, Personaje } from "./estado.js";
import { aplicarCondicion, condsDe, localizar, type DatosAtaque, type ResultadoAtaque } from "./combate.js";
import { describir, tirar } from "./dados.js";
import { esBarberoC, KIT_USOS } from "./barbero_base.js";
import { infligirSecuela, REGLAS, resumenHerida } from "./heridas.js";
import { resolverPrueba } from "./pruebas.js";
import { competencia, mod, salvacion, signo, valor } from "./reglas.js";
import { ALDESCANSAR, RECURSOS_CLASE, usarRecurso } from "./recursos.js";
import { exigirLibre } from "./segador_base.js";
import { ESTADOS_TEMPORALES, motivoNoActua, reconocer } from "./condiciones.js";
import { ESTADO_FRIO_QUIROFANO, estadoPorDano } from "./estados.js";

import { nvl } from "./niveles.js";
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const SIN_NERVIOS = /no-muerto|no muerto|ghul|espectro|vampiro|esqueleto|aut[oó]mata|constructo|hambriento|elemental|planta|vegetal/i;

function barbero(partida: Partida, quien: string): Personaje {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(quien) || (x.jugador && norm(x.jugador) === norm(quien)));
  if (!p) throw new Error(`No hay ningún personaje llamado «${quien}».`);
  if (!esBarberoC(p)) throw new Error(`${p.nombre} no es un Barbero-Cirujano.`);
  return p;
}
const paciente = (partida: Partida, n: string): Personaje => {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(n) || (x.jugador && norm(x.jugador) === norm(n)));
  if (!p) throw new Error(`No hay ningún personaje llamado «${n}».`);
  return p;
};

const CUIDADOS = "Cuidados de estado", UNGUENTO = "Ungüento", FRIO = "Frío de quirófano";
RECURSOS_CLASE["Barbero-Cirujano"] = [
  {
    nombre: "Mano firme",
    desde: 1,
    max: (p) => (p.nivel >= nvl(5) ? 2 : 1),
    recarga: "largo",
    efecto: (p) => `${p.nombre} respira hondo y su pulso no tiembla: repite la tirada de tratamiento fallida.`,
  },
  // Rasgos de la ronda de bonos (BALANCE §25.4): se usan con usar_recurso {recurso, objetivo, opcion}; el efecto vive en las funciones de abajo.
  { nombre: CUIDADOS, desde: 2, max: () => 1, recarga: "corto", efecto: (p) => `${p.nombre} limpia un estado de un aliado. Di a quién: usar_recurso {recurso: «${CUIDADOS}», objetivo, opcion: estado (opcional)}.` },
  { nombre: UNGUENTO, desde: 2, max: (p) => (p.nivel >= nvl(7) ? 2 : 1), recarga: "corto", efecto: (p) => `${p.nombre} prepara un ungüento. Di para quién y contra qué: usar_recurso {recurso: «${UNGUENTO}», objetivo, opcion: fuego, frío, eléctrico, ácido, veneno o necrótico}.` },
  { nombre: FRIO, desde: 2, max: () => 1, recarga: "corto", efecto: (p) => `${p.nombre} enfría el aire. Di a qué enemigo: usar_recurso {recurso: «${FRIO}», objetivo}.` },
];

ALDESCANSAR.push((p, tipo) => { if (tipo === "largo") delete p.unguento; }); // un ungüento sin usar no dura más allá de un descanso largo

/** Hook de `usar_recurso` para los rasgos con objetivo del Barbero-Cirujano (lanza un Error, y por tanto no gasta el uso, si algo no vale). */
export function rasgoConObjetivoBarbero(partida: Partida, p: Personaje, recurso: string, objetivo: string | undefined, opcion: string | undefined): string | undefined {
  if (recurso === CUIDADOS) return cuidadosDeEstado(partida, p, objetivo, opcion);
  if (recurso === UNGUENTO) return preparaUnguento(partida, p, objetivo, opcion);
  if (recurso === FRIO) return frioDeQuirofano(partida, p, objetivo);
  return undefined;
}

/** Tipos a los que protege un ungüento (BALANCE §25.4; propuesta a confirmar). */
export const TIPOS_UNGUENTO = ["fuego", "frío", "eléctrico", "ácido", "veneno", "necrótico"] as const;

/** Cuidados de estado: limpia UN estado temporal (ESTADOS_TEMPORALES) de un aliado, como la Esencia Clara pero de uno solo y sin dejar inmunidad. No toca maldiciones, enfermedades, heridas, agotamiento ni muerte. */
export function cuidadosDeEstado(partida: Partida, p: Personaje, objetivo: string | undefined, estado: string | undefined): string {
  if (!objetivo) throw new Error(`${CUIDADOS}: di a qué aliado atiende (objetivo).`);
  const c = localizar(partida, objetivo);
  if (c.tipo === "criatura") throw new Error(`${c.nombre} es una criatura, no un aliado al que atender.`);
  if (c.tipo === "pj" && c.p.condiciones.includes("muerto")) throw new Error(`${c.nombre} está muerto: los cuidados solo limpian estados temporales.`);
  const lista = condsDe(c);
  const ids = new Set<string>(ESTADOS_TEMPORALES);
  const candidatos = lista.filter((x) => ids.has(reconocer(x)?.id ?? ""));
  if (!candidatos.length) throw new Error(`${c.nombre} no sufre ningún estado temporal (${ESTADOS_TEMPORALES.join(", ")}): el uso no se gasta.`);
  const elegido = estado ? candidatos.find((x) => norm(x).includes(norm(estado)) || (reconocer(x)?.id ?? "") === norm(estado)) : candidatos[0];
  if (!elegido) throw new Error(`${c.nombre} no tiene «${estado}». Estados que puede limpiar: ${candidatos.join(", ")}.`);
  const id = reconocer(elegido)?.id ?? "";
  lista.splice(0, lista.length, ...lista.filter((x) => x !== elegido));
  if (partida.estadosDano) { // el registro, sin dejar asalto de inmunidad (los marcadores de inmunidad ya vigentes no se tocan)
    partida.estadosDano = partida.estadosDano.filter((e) => !(e.nombre === c.nombre && e.id === id && e.inmuneHasta === undefined));
    if (!partida.estadosDano.length) delete partida.estadosDano;
  }
  return `🩺 ${p.nombre} atiende a ${c.nombre} (una acción): se le va «${elegido}». Solo uno por cuidado; no toca maldiciones, enfermedades, heridas, agotamiento ni muerte, y no deja inmunidad.${candidatos.length > 1 ? ` (Aún sufre: ${candidatos.filter((x) => x !== elegido).join(", ")}.)` : ""}`;
}

/** Ungüento: protección leve (−2 por golpe y ventaja en la salvación del estado: la regla de las prendas de material) a UN tipo de daño para UN aliado durante el combate siguiente (se apaga al acabar ese combate o con un descanso largo). */
export function preparaUnguento(partida: Partida, p: Personaje, objetivo: string | undefined, tipo: string | undefined): string {
  if (partida.combate) throw new Error("El ungüento se prepara en un descanso, no en pleno combate: aplícalo antes del combate siguiente.");
  if (!objetivo) throw new Error(`${UNGUENTO}: di para qué aliado (objetivo).`);
  const t = TIPOS_UNGUENTO.find((x) => norm(x) === norm(tipo ?? "") || (norm(x) === "electrico" && /rayo/.test(norm(tipo ?? ""))));
  if (!t) throw new Error(`${UNGUENTO}: elige el tipo de daño (opcion): ${TIPOS_UNGUENTO.join(", ")}.`);
  const a = paciente(partida, objetivo);
  if (a.condiciones.includes("muerto")) throw new Error(`${a.nombre} está muerto.`);
  a.unguento = { tipo: t, por: p.nombre };
  return `🧴 ${p.nombre} prepara un ungüento contra ${t} para ${a.nombre}: durante el combate siguiente, −2 por golpe de ${t} y ventaja en la salvación del estado (no se suma a una resistencia completa). Se acaba con ese combate o con un descanso largo.`;
}

/** Frío de quirófano contra un enemigo: salvación de CON (CD 8 + competencia + su mejor atributo) o «ralentizado» 2 asaltos (el estado del frío); 1 uso por descanso corto. */
export function frioDeQuirofano(partida: Partida, p: Personaje, objetivo: string | undefined): string {
  if (!objetivo) throw new Error(`${FRIO}: di a qué enemigo ralentiza (objetivo).`);
  const ob = localizar(partida, objetivo);
  if (ob.nombre === p.nombre || ob.tipo === "pj") throw new Error(`${FRIO} ralentiza a un enemigo: ${ob.nombre} es un aliado (para una herida usa el hechizo con lanzar_hechizo).`);
  const cd = 8 + competencia(p) + Math.max(...(["fue", "des", "con", "int", "sab", "car"] as const).map((a) => mod(valor(p, a))));
  const e = estadoPorDano({ partida, objetivo: ob, atacante: { tipo: "pj", nombre: p.nombre, p }, tipo: "frío", final: 0, cd, efecto: `el Frío de quirófano de ${p.nombre}`, etiqueta: "helado", def: ESTADO_FRIO_QUIROFANO });
  return `🥶 Frío de quirófano de ${p.nombre} sobre ${ob.nombre} (CON, CD ${cd}):\n${e.lineas.join("\n") || `${ob.nombre} no sufre efecto.`}`;
}

/** Gasta un uso de Mano firme (para tratar_herida). Devuelve un mensaje si ya no le quedan. */
export function gastarManoFirme(partida: Partida, p: Personaje): string | null {
  try { usarRecurso(partida, { quien: p.nombre, recurso: "Mano firme" }); return null; } catch (e) { return `${(e as Error).message} No puede repetir la tirada.`; }
}

// ------------------------------------------------------------------ kit de sanador

export function usosKit(p: Personaje): number { return p.kit_usos ?? KIT_USOS; }

/** Un tratamiento con el kit gasta un uso (solo se cuenta al Barbero-Cirujano). */
export function gastarKit(p: Personaje): string | null {
  if (!esBarberoC(p)) return null;
  const n = usosKit(p);
  if (n <= 0) return "El kit de sanador se ha quedado sin usos: repónlo antes de tratar con él.";
  p.kit_usos = n - 1;
  return null;
}

export function kitSanador(partida: Partida, d: { quien: string; accion: "ver" | "reponer"; usos?: number }): string {
  const p = barbero(partida, d.quien);
  if (d.accion === "ver") return `${p.nombre}: kit de sanador ${usosKit(p)}/${KIT_USOS} usos.`;
  const n = Math.max(1, d.usos ?? KIT_USOS);
  p.kit_usos = Math.min(KIT_USOS, usosKit(p) + n);
  return `${p.nombre} repone su kit de sanador: ${p.kit_usos}/${KIT_USOS} usos.`;
}

// ------------------------------------------------------------------ anatomía: nervios

/** Tras un golpe a un nervio: si hirió, el objetivo hace una salvación de CON o queda incapacitado en parte. */
export function golpeNervio(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): string {
  if (!e.nervio) return "";
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p || !esBarberoC(p)) return "";
  if ((r.resultado !== "impacto" && r.resultado !== "critico") || !((r.dano ?? 0) > 0)) return `🩺 El golpe al nervio no encuentra su sitio${r.resultado === "impacto" || r.resultado === "critico" ? " (la armadura lo frena)" : ""}.`;
  const c = localizar(partida, e.objetivo);
  const naturaleza = c.tipo === "criatura" ? `${c.j.definicion.temple ?? ""} ${c.j.definicion.nombre} ${c.j.definicion.descripcion}` : c.tipo === "pnj" ? c.n.temple ?? "" : c.p.condiciones.join(" ");
  if (SIN_NERVIOS.test(naturaleza)) return `🩺 ${c.nombre} no tiene nervios que golpear.`;
  const cd = 8 + competencia(p) + Math.max(mod(valor(p, "sab")), mod(valor(p, "des"))) + (r.resultado === "critico" ? 2 : 0);
  let resiste: boolean;
  let linea: string;
  if (c.tipo === "pj") {
    const s = salvacion(c.p, "con", cd);
    resiste = s.exito; linea = `${c.nombre}: ${s.texto}.`;
  } else {
    const con = c.tipo === "criatura" ? Number(/CON\s*(\d+)/i.exec(c.j.definicion.atributos)?.[1] ?? 10) : 10;
    const t = tirar(`1d20${signo(mod(con))}`);
    resiste = t.total >= cd; linea = `${c.nombre}: salvación de CON ${describir(t)} vs CD ${cd} → ${resiste ? "éxito" : "fallo"}.`;
  }
  if (resiste) return `🩺 Golpe al nervio (${e.nervio}): ${linea} Aguanta el entumecimiento.`;
  const cond = e.nervio === "brazo" ? "brazo entumecido (1 minuto)" : e.nervio === "pierna" ? "pierna entumecida (1 minuto)" : "paralizado (1 asalto)";
  const efecto = aplicarCondicion(partida, { objetivo: c.nombre, accion: "aplicar", condicion: cond }).split("\n")[0];
  return `🩺 Golpe al nervio (${e.nervio}): ${linea} ¡LO INCAPACITA! ${efecto}`;
}

// ------------------------------------------------------------------ diagnóstico

export function diagnosticar(partida: Partida, d: { quien: string; paciente: string; herida?: string }): string {
  const b = barbero(partida, d.quien);
  const p = paciente(partida, d.paciente);
  const hs = d.herida ? p.heridas.filter((x) => x.id.toLowerCase() === d.herida!.toLowerCase()) : p.heridas;
  if (!hs.length) throw new Error(`${p.nombre} no tiene ${d.herida ? `la herida ${d.herida}` : "heridas que examinar"}.`);
  const lineas = hs.map((h) => {
    const reg = REGLAS[h.gravedad];
    return `${resumenHerida(h)}\n   Diagnóstico de ${b.nombre}: tratarla CD ${reg.cdTratar}${h.podre ? " (+4, hay Podre)" : ""}${h.estado === "infectada" ? " (+2, infectada)" : ""}; riesgo de infección CD ${reg.cdInfeccion}; convalecencia ${reg.dias} días; ${h.zona_vital === "roja" ? "ZONA ROJA: cuenta atrás" : h.zona_vital === "ambar" ? "zona ámbar" : "zona verde"}${h.estructura ? `; estructura: ${h.estructura}` : ""}.`;
  });
  return `${b.nombre} examina a ${p.nombre}:\n${lineas.join("\n")}`;
}

// ------------------------------------------------------------------ amputación

export function amputar(partida: Partida, d: { quien: string; paciente: string; herida: string; anestesia?: boolean }): string {
  const b = barbero(partida, d.quien);
  exigirLibre(b, "Cirugía");
  const quieto = motivoNoActua(b);
  if (quieto) throw new Error(`${quieto}: no puede operar.`);
  const p = paciente(partida, d.paciente);
  const h = p.heridas.find((x) => x.id.toLowerCase() === d.herida.toLowerCase());
  if (!h) throw new Error(`${p.nombre} no tiene la herida ${d.herida}.`);
  if (p.secuelas.some((s) => s === `miembro amputado (${h.ubicacion})`)) throw new Error(`A ${p.nombre} ya le falta ${h.ubicacion}.`);
  if (!/brazo|pierna/.test(h.ubicacion)) throw new Error(`Solo se amputa un brazo o una pierna: la herida ${h.id} está en ${h.ubicacion}.`);
  if (h.gravedad === "leve") throw new Error(`La herida ${h.id} es leve: no hay que cortar nada.`);
  if (!b.inventario.some((x) => /sierra de huesos|herramientas de cirujano/i.test(x))) throw new Error(`${b.nombre} necesita su sierra de huesos o sus herramientas de cirujano.`);
  const anest = d.anestesia || (p.anestesia ?? 0) > 0;
  const cd = 15 + (anest ? 0 : 3);
  const r = resolverPrueba(partida, { quien: b.nombre, habilidad: "medicina", cd, motivo: `amputar ${h.ubicacion} de ${p.nombre}${anest ? " (con anestesia)" : ""}`, bono: 2 + (b.nivel >= nvl(2) ? 1 : 0) });
  p.anestesia = undefined;
  const lineas = [r.texto];
  if (!r.exito) {
    const dano = tirar("2d6").total;
    p.pv = Math.max(0, p.pv - dano);
    lineas.push(`La sierra se encalla: ${p.nombre} pierde ${dano} PV (PV ${p.pv}). Puede reintentarse.`);
    return lineas.join("\n");
  }
  const choque = tirar("2d6").total;
  p.pv = Math.max(0, p.pv - choque);
  p.heridas = p.heridas.filter((x) => x !== h);
  infligirSecuela(p, `miembro amputado (${h.ubicacion})`);
  lineas.push(`${b.nombre} corta ${h.ubicacion} de ${p.nombre}${h.podre ? " y la Podre se queda en el miembro cortado" : ""}: la herida desaparece. Choque: ${choque} PV (PV ${p.pv}). Le queda una secuela permanente.`);
  return lineas.join("\n");
}
