// Pruebas de característica, de habilidad y salvaciones: cada habilidad usa SU característica, y el programa lo
// comprueba (no vale una tirada de Carisma para algo que no es de Carisma). Suma la competencia solo si la clase
// o el trasfondo del personaje la justifican.
import { bonoCobertura, coberturaFrente } from "./cobertura.js";
import { anotarSalvacion, INDOMITO, quedanIndomito, usosIndomito } from "./indomito_base.js";
import { olvidoEnPrueba } from "./forma_base.js";
import { ventajaConjuro } from "./hechizos_base.js";
import { oyeVoces, PENA_VOCES } from "./huesos_base.js";
import { esRastreo, NOTA_RASTRO_FRESCO, RAZA_VARG, rastreaPorSupervivencia, reglasRazasNuevas } from "./razas_reglas.js";
import { opcionDe, tiene } from "./dotes_base.js";
import { desventajaSigilo } from "./segador_base.js";
import { esCantor, inspiracionAlFallar, PERICIAS_POSIBLES, periciasDe } from "./bardo_base.js";
import { COMPETENCIAS_DRUIDA, ventajaDruida } from "./druida_base.js";
import { COMPETENCIAS_FIJAS, competenciasArtificiero, lenteDeVigia, periciasArtificiero, ventajaArtificiero } from "./artificiero_base.js";
import { describir, tirar } from "./dados.js";
import type { Partida, Personaje } from "./estado.js";
import { efectos, reconocer } from "./condiciones.js";
import { distanciaPlano } from "./espacio.js";
import { bonoClima } from "./clima.js";
import { competencia, mod, salvacion, signo, valor, type Atributo } from "./reglas.js";
import { estaEnAgua, estaSumergido } from "./agua.js";
import { desventajaPorArmadura } from "./armadura_clase_base.js";
import { ventajaPrueba, type ContextoPrueba } from "./subespecies.js";
import { ventajaPruebaDraconiana } from "./draconiano.js";
import { ventajaPruebaRacial } from "./razas_buffs.js";
import { visionEnOscuridad } from "./degollador_base.js";
import { bonoVoto, ecoVoto } from "./votos_base.js";

export const HABILIDADES: Record<string, { nombre: string; atributo: Atributo }> = {
  atletismo: { nombre: "Atletismo", atributo: "fue" },
  acrobacias: { nombre: "Acrobacias", atributo: "des" },
  juego_de_manos: { nombre: "Juego de manos", atributo: "des" },
  sigilo: { nombre: "Sigilo", atributo: "des" },
  arcanos: { nombre: "Arcanos", atributo: "int" },
  historia: { nombre: "Historia", atributo: "int" },
  investigacion: { nombre: "Investigación", atributo: "int" },
  naturaleza: { nombre: "Naturaleza", atributo: "int" },
  religion: { nombre: "Religión", atributo: "int" },
  medicina: { nombre: "Medicina", atributo: "sab" },
  percepcion: { nombre: "Percepción", atributo: "sab" },
  perspicacia: { nombre: "Perspicacia", atributo: "sab" },
  supervivencia: { nombre: "Supervivencia", atributo: "sab" },
  trato_con_animales: { nombre: "Trato con animales", atributo: "sab" },
  engano: { nombre: "Engaño", atributo: "car" },
  intimidacion: { nombre: "Intimidación", atributo: "car" },
  interpretacion: { nombre: "Interpretación", atributo: "car" },
  persuasion: { nombre: "Persuasión", atributo: "car" },
};
export const NOMBRES_HABILIDADES = Object.keys(HABILIDADES) as [string, ...string[]];

export const NOMBRE_ATRIBUTO: Record<Atributo, string> = { fue: "la Fuerza", des: "la Destreza", con: "la Constitución", int: "la Inteligencia", sab: "la Sabiduría", car: "el Carisma" };
const ATR_CORTO: Record<Atributo, string> = { fue: "FUE", des: "DES", con: "CON", int: "INT", sab: "SAB", car: "CAR" };

/** Habilidades en las que cada clase es competente de salida (las demás, solo si el trasfondo del personaje lo justifica). */
export const COMPETENCIAS_CLASE: Record<string, string[]> = {
  "Mercenario del Cuervo": ["atletismo", "intimidacion", "percepcion", "supervivencia"],
  "Berserker de Ceniza": ["atletismo", "supervivencia", "intimidacion", "trato_con_animales"],
  "Caballero Juramentado": ["atletismo", "persuasion", "historia", "religion"],
  "Cazador de Brujas": ["investigacion", "percepcion", "supervivencia", "arcanos", "intimidacion"],
  Degollador: ["sigilo", "engano", "juego_de_manos", "acrobacias", "percepcion", "perspicacia"],
  Flagelante: ["atletismo", "religion", "intimidacion", "perspicacia"],
  Segador: ["religion", "intimidacion", "percepcion", "medicina"],
  Hechicero: ["arcanos", "historia", "investigacion", "perspicacia", "religion"],
  "Barbero-Cirujano": ["medicina", "percepcion", "perspicacia", "investigacion", "supervivencia"],
  "Cantor de Pira": [...PERICIAS_POSIBLES],
  Druida: [...COMPETENCIAS_DRUIDA], // naturaleza, supervivencia, trato con animales, medicina y percepción (druida_base.ts)
  Artificiero: [...COMPETENCIAS_FIJAS], // más 2-3 a su elección (competencias_art; artificiero_base.ts)
};

/** Habilidades competentes por su clase. El Cazador de Brujas suma Trato con animales (por su mascota) con `reglas_clases` 2: solo partidas nuevas. */
export const competenciasDe = (p: Pick<Personaje, "clase" | "reglas_clases">): string[] =>
  [...(COMPETENCIAS_CLASE[p.clase] ?? []), ...(p.clase === "Cazador de Brujas" && (p.reglas_clases ?? 0) >= 2 ? ["trato_con_animales"] : [])];

/** ¿Tiene Pericia (competencia doble) en esta habilidad? El Barbero-Cirujano en Medicina; el Cantor de Pira, en las que eligió. */
export const tienePericia = (p: Personaje, hab?: string): boolean => !!hab && ((p.clase === "Barbero-Cirujano" && hab === "medicina") || periciasDe(p).includes(hab) || periciasArtificiero(p).includes(hab));

const sinTildes = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

export interface DatosPrueba {
  quien: string;
  habilidad?: string;
  atributo?: Atributo;
  tipo?: "habilidad" | "salvacion";
  cd: number;
  competente?: boolean;
  ventaja?: boolean;
  desventaja?: boolean;
  /** PNJ o ajuste de situación: bonificador total (PNJ) o extra (PJ). */
  bono?: number;
  /** Salvación de DES a cubierto: +2 (media) o +5 (tres cuartos). */
  cobertura?: "media" | "tres_cuartos" | "ninguna";
  /** Quien oye conoce el nombre del personaje: una leyenda tiene ventaja social (Persuasión si es de gloria, Intimidación si es de infamia). */
  conoce_su_nombre?: boolean;
  /** Pruebas de percepción o rastreo sobre alguien concreto (Olfato de sangre del Tiburón, Ecolocalización de la Orca): si es una ficha del juego, se leen sus condiciones, heridas y PV, y con plano, la distancia. */
  objetivo?: string;
  motivo: string;
}

/** Condiciones que NO cuentan como «estado alterado» para el Olfato de sangre (no cambian cómo huele quien las sufre). */
const NEUTRAS = new Set(["enagua", "sumergido", "varada", "invisible"]);
/** ¿Alguna condición es un estado alterado (hambre, sed, agotamiento, enfermedad, veneno, herida o sangrado…)? */
export const tieneEstadoAlterado = (conds: string[]): boolean => conds.some((c) => /agotamiento|sangr|herid|enfermedad|envenen/i.test(c) || (() => { const r = reconocer(c); return !!r && !NEUTRAS.has(r.id); })());
/** Lo que el motor sabe de un objetivo con ficha (personaje, criatura o PNJ del combate): ¿tiene un estado alterado?, ¿herido?; y a cuántos metros está en el plano. */
function contextoObjetivo(partida: Partida, desde: Personaje, nombre: string | undefined): ContextoPrueba {
  if (!nombre) return {};
  const n = sinTildes(nombre);
  const pj = Object.values(partida.personajes).find((x) => sinTildes(x.nombre) === n);
  const j = Object.values(partida.jefes).find((x) => sinTildes(x.nombre) === n);
  const pnj = Object.values(partida.combate?.pnj ?? {}).find((x) => sinTildes(x.nombre) === n);
  const conds = pj?.condiciones ?? j?.condiciones ?? pnj?.condiciones ?? [];
  const herido = pj ? pj.pv < pj.pv_max || pj.heridas.length > 0 || !!pj.enfermedades?.some((e) => e.etapa !== "incubando") : j ? j.pv < j.pv_max : pnj?.pv !== undefined && pnj.pv_max !== undefined ? pnj.pv < pnj.pv_max : false;
  const d = distanciaPlano(partida, desde.nombre, (pj ?? j ?? pnj)?.nombre ?? nombre);
  return { alterado: herido || tieneEstadoAlterado(conds), ...(d ? { metros: d.metros } : {}) };
}

export function clave(h: string): string {
  const n = sinTildes(h).replace(/\s+/g, "_");
  const k = Object.keys(HABILIDADES).find((x) => x === n || sinTildes(HABILIDADES[x].nombre).replace(/\s+/g, "_") === n);
  if (!k) throw new Error(`"${h}" no es una habilidad de este juego. Habilidades: ${Object.values(HABILIDADES).map((x) => `${x.nombre} (${ATR_CORTO[x.atributo]})`).join(", ")}.`);
  return k;
}
/** La competencia extra del Humano del Faro. Escrita de una forma que no existe (fichas de antes), no cuenta, pero tampoco rompe la ficha. */
function extraDe(p: Personaje): string | undefined {
  if (p.raza !== "Humano del Faro" || !p.habilidad_extra) return undefined;
  try { return clave(p.habilidad_extra); } catch { return undefined; }
}

/** El personaje en pie que mejor hace una habilidad (característica, competencia y pericia). */
export function mejorEn(partida: Partida, habilidad: string): string | undefined {
  const h = clave(habilidad);
  const nota = (p: Personaje) => mod(valor(p, HABILIDADES[h]!.atributo)) + (competenciasDe(p).includes(h) || extraDe(p) === h ? competencia(p) * (tienePericia(p, h) ? 2 : 1) : 0);
  return Object.values(partida.personajes).filter((p) => p.pv > 0 && !p.condiciones.some((c) => /^(muerto|inconsciente)/i.test(c))).sort((a, b) => nota(b) - nota(a))[0]?.nombre;
}

export function resolverPrueba(partida: Partida, d: DatosPrueba): { texto: string; exito: boolean; margen?: number; automatico?: boolean } {
  const n = sinTildes(d.quien);
  const pj = Object.values(partida.personajes).find((p) => sinTildes(p.nombre) === n || (p.jugador && sinTildes(p.jugador) === n));
  const salv = d.tipo === "salvacion";
  let attr: Atributo | undefined = d.atributo;
  let nombrePrueba: string;
  let hab: string | undefined;
  if (salv) {
    if (!attr) throw new Error("Una salvación necesita su característica (atributo).");
    nombrePrueba = `salvación de ${ATR_CORTO[attr]}`;
  } else if (d.habilidad) {
    hab = clave(d.habilidad);
    const h = HABILIDADES[hab];
    if (attr && attr !== h.atributo)
      throw new Error(`${NOMBRE_ATRIBUTO[attr][0].toUpperCase() + NOMBRE_ATRIBUTO[attr].slice(1)} no influye en ${h.nombre}: esa habilidad usa ${NOMBRE_ATRIBUTO[h.atributo]} (${ATR_CORTO[h.atributo]}). Si el jugador propuso otra característica, díselo («${NOMBRE_ATRIBUTO[attr]} no influye en esta habilidad») y tira con ${ATR_CORTO[h.atributo]}.`);
    attr = h.atributo;
    nombrePrueba = h.nombre;
  } else {
    if (!attr) throw new Error("Di la habilidad (p. ej. persuasion) o, si es una prueba pura de característica, el atributo.");
    nombrePrueba = `prueba de ${ATR_CORTO[attr]}`;
  }
  const modo = d.ventaja && !d.desventaja ? "ventaja" : d.desventaja && !d.ventaja ? "desventaja" : "normal";

  if (!pj) {
    // PNJ o criatura: el DM da el bonificador total.
    const bono = d.bono ?? 0;
    const t = tirar(`1d20${signo(bono)}`, modo);
    const exito = t.total >= d.cd;
    return { texto: `🎲 ${nombrePrueba} de ${d.quien} (PNJ, bono ${signo(bono)}) vs CD ${d.cd} — ${d.motivo} → ${describir(t)}${modo !== "normal" ? ` (${modo})` : ""} → ${exito ? "ÉXITO" : "FALLO"} (${t.total - d.cd >= 0 ? "+" : ""}${t.total - d.cd})`, exito, margen: t.total - d.cd };
  }
  if (pj.pv <= 0 || pj.condiciones.includes("inconsciente") || pj.condiciones.includes("muerto"))
    throw new Error(`${pj.nombre} está ${pj.condiciones.includes("muerto") ? "muerto" : "inconsciente o a 0 PV"}: no puede intentar ${salv ? "esa salvación" : "una prueba"} (en una salvación contra muerte usa salvacion_muerte, no esta herramienta).`);

  if (salv) {
    const esquiva = attr === "des" && !!partida.combate?.turnos && Object.entries(partida.combate.turnos).some(([k, t]) => t.esquiva && k.toLowerCase() === pj.nombre.toLowerCase());
    const bcS = bonoClima(partida, pj);
    const s = salvacion(pj, attr!, d.cd, { extra: (d.bono ?? 0) + bcS.bono + (attr === "des" ? bonoCobertura(d.cobertura ?? coberturaFrente(partida, pj.nombre)) : 0), ventaja: d.ventaja || esquiva, desventaja: d.desventaja, contra: d.motivo });
    anotarSalvacion(partida, pj, d, !s.exito && !s.repetida); // Indómito: la última fallada se puede repetir
    return { texto: `🎲 ${pj.nombre}: ${s.texto}${bcS.bono ? ` [${bcS.texto}]` : ""} — ${d.motivo} (${s.exito ? "ÉXITO" : "FALLO"}, ${s.margen >= 0 ? "+" : ""}${s.margen})${pj.salv_fallida ? ` · 🛡 Puede repetirla con ${INDOMITO} si lo pide (${quedanIndomito(pj)}/${usosIndomito(pj)}).` : ""}`, exito: s.exito, ...(s.margen === -99 ? { automatico: true } : {}) };
  }
  const efP = efectos(pj.condiciones);
  const hayD = olvidoEnPrueba(pj, attr) || !!d.desventaja || efP.pruebas === "desventaja" || (hab === "sigilo" && desventajaSigilo(pj)) || !!desventajaPorArmadura(pj, hab, attr); // huesos que crujen (Segador, Deuda 5+)
  const ley = pj.leyenda?.coronada && d.conoce_su_nombre && ((hab === "persuasion" && pj.leyenda.tono !== "infamia") || (hab === "intimidacion" && pj.leyenda.tono !== "gloria"));
  const motivoT = sinTildes(d.motivo ?? "");
  const razasNuevas = pj.raza === RAZA_VARG && reglasRazasNuevas(pj);
  const rastreoVarg = razasNuevas && rastreaPorSupervivencia(hab, motivoT); // rastreo del Varg (reglas nuevas): ventaja en Supervivencia al seguir un rastro
  const ventajaRaza = (hab === "percepcion" && pj.raza === "Varg" && /olor|olfat|huel|rastro|husme/.test(motivoT)) || rastreoVarg; // Olfato de lobo
  const ventajaSub = ventajaPrueba(pj, hab, motivoT, estaEnAgua(pj.condiciones) || estaSumergido(pj.condiciones), contextoObjetivo(partida, pj, d.objetivo)) ?? ventajaPruebaDraconiana(pj, hab, motivoT); // subespecie del Tritón (Olfato de sangre, Aplanarse, Ecolocalización) y Draconiano (Palabra de dragón, Cola)
  const ventajaRacialP = ventajaPruebaRacial(pj, hab, motivoT);
  const ventajaArt = ventajaArtificiero(pj, hab, motivoT) ?? (lenteDeVigia(pj, hab, motivoT) ? "Lente de vigía (infusión)" : null); // oficio de ingeniero de reliquias y lente infundida
  const ventajaDru = ventajaDruida(pj, hab, motivoT); // oficio del páramo: rastrear, hierbas y animales
  if (pj.forma && ["persuasion", "engano", "interpretacion"].includes(hab ?? "")) throw new Error(`${pj.nombre} es ${pj.forma.nombre.toLowerCase()}: un animal no habla.`);
  const ventajaForma = pj.forma && ((hab === "sigilo" && ["rata", "gato"].includes(pj.forma.id)) || (hab === "percepcion" && pj.forma.id === "cuervo")) ? `Forma de ${pj.forma.nombre.toLowerCase()}` : null;
  const ventajaConj = ventajaForma ?? ventajaConjuro(partida, pj, hab, attr === "fue", motivoT);
  const ventajaDote = !!ventajaConj || ventajaRaza || !!ventajaArt || !!ventajaDru || !!ventajaRacialP || !!ventajaSub || (hab === "sigilo" && tiene(pj, "pasos_de_gato")) || (!!hab && opcionDe(pj, "lengua_de_plata") === hab);
  const modoP = (d.ventaja || ley || ventajaDote) && !hayD ? "ventaja" : hayD && !(d.ventaja || ley || ventajaDote) ? "desventaja" : "normal";
  const m = mod(valor(pj, attr!));
  const comp = competencia(pj);
  const deClase = hab ? competenciasDe(pj).includes(hab) || competenciasArtificiero(pj).includes(hab) || extraDe(pj) === hab : false; // el Humano suma una competencia de habilidad a la elección
  const competente = d.competente ?? deClase;
  const pericia = tienePericia(pj, hab);
  const aprendiz = !!hab && !competente && esCantor(pj); // Aprendiz de mucho (Cantor de Pira): la mitad de la competencia en las pruebas de habilidad sin competencia
  const bonoComp = hab && competente ? comp * (pericia ? 2 : 1) : aprendiz ? Math.floor(comp / 2) : 0;
  const bc = bonoClima(partida, pj);
  const extra = d.bono ?? 0;
  const bv = bonoVoto(pj, "hab", hab); // el voto vigente (Verdad, Vigilia, Camino, Pobreza…)
  const voces = hab === "percepcion" && oyeVoces(pj) ? PENA_VOCES : 0; // huesos
  const bono = m + bonoComp + extra + bc.bono + bv - voces;
  const t = tirar(`1d20${signo(bono)}`, modoP);
  let exito = t.total >= d.cd; // sin 20/1 automáticos en pruebas (solo en ataques y salvaciones de muerte)
  let insp = "";
  if (!exito) { const ins = inspiracionAlFallar(pj, d.cd - t.total); if (ins) { exito = ins.exito; insp = ` ${ins.texto}`; } } // el dado de un Cantor, solo si puede cambiar la prueba
  const desglose = [`${ATR_CORTO[attr!]} ${signo(m)}`, bonoComp ? `competencia ${signo(bonoComp)}${pericia && competente ? " (pericia)" : ""}${aprendiz ? " (aprendiz de mucho)" : ""}` : hab ? "sin competencia" : "", extra ? `ajuste ${signo(extra)}` : "", bc.bono ? bc.texto : "", bv ? `voto ${signo(bv)}` : "", voces ? `voces del hueso −${voces}` : ""].filter(Boolean).join(", ");
  const notaRastro = razasNuevas && exito && esRastreo(hab, motivoT) ? ` 🐺 ${NOTA_RASTRO_FRESCO}` : ""; // Rastro fresco: pista concreta sin tirada extra si pasó hace menos de un día
  const notaVision = /oscurid|a oscuras|sin luz|noche|nocturn/.test(motivoT) && visionEnOscuridad(pj) > 0 ? ` 👁 Nota: ${pj.nombre} ve en la oscuridad a ${visionEnOscuridad(pj)} m (no cambia la tirada; la oscuridad MÁGICA sí la sufre salvo Pez linterna).` : "";
  return { texto: `🎲 ${nombrePrueba} de ${pj.nombre} (${desglose}) vs CD ${d.cd} — ${d.motivo} → ${describir(t)}${modoP !== "normal" ? ` (${modoP}${(ventajaSub || ventajaRacialP || ventajaArt) && modoP === "ventaja" ? `: ${ventajaSub ?? ventajaRacialP ?? ventajaArt}` : modoP === "desventaja" && desventajaPorArmadura(pj, hab, attr) ? `: ${desventajaPorArmadura(pj, hab, attr)}` : ""})` : ""}${insp} → ${exito ? "ÉXITO" : "FALLO"} (${t.total - d.cd >= 0 ? "+" : ""}${t.total - d.cd})${notaVision}${notaRastro}${ecoVoto(pj, { tipo: "prueba", habilidad: hab }).map((x) => `\n${x}`).join("")}`, exito, margen: t.total - d.cd };
}

/** La competencia del personaje, con su desglose, para que el DM no la calcule a mano (el don arcano físico y la leyenda ya van incluidos). */
export function textoCompetencia(p: Personaje): string {
  const base = 2 + Math.floor((p.nivel - 1) / 4);
  const partes = [`nivel ${p.nivel} ${signo(base)}`, p.don === "fisico" ? "don arcano físico +1" : "", p.leyenda?.coronada ? "leyenda +1" : ""].filter(Boolean).join(", ");
  const hab = [...competenciasDe(p), ...(extraDe(p) ? [extraDe(p)!] : [])];
  return `  Competencia ${signo(competencia(p))} (${partes}): la suman sus ataques, salvaciones de clase, CD y las habilidades en que es competente${hab.length ? ` (${[...new Set(hab)].join(", ")})` : ""}. prueba, atacar y lanzar ya la aplican: no la sumes a mano.`;
}

/** ¿La tirada genérica parece una prueba de característica de un PJ? (para dirigirla a la herramienta `prueba`) */
export function pareceUnaPrueba(partida: Partida, expresion: string, motivo: string): boolean {
  if (!/^\s*\d*d20/i.test(expresion)) return false;
  const m = sinTildes(motivo);
  if (/(ataque|iniciativa|contra muerte|salvacion de muerte|dano|daño|hechizo|lanzamiento)/.test(m)) return false;
  const habilidades = Object.values(HABILIDADES).map((h) => sinTildes(h.nombre)).concat(["fuerza", "destreza", "constitucion", "inteligencia", "sabiduria", "carisma"]);
  const dicePrueba = /\b(prueba|tirada|chequeo|salvacion|control)\b/.test(m) || habilidades.some((h) => m.includes(h));
  if (!dicePrueba) return false;
  const nombres = Object.values(partida.personajes).flatMap((p) => [p.nombre, p.jugador].filter(Boolean) as string[]).map(sinTildes);
  return nombres.some((nombre) => nombre.length > 1 && m.includes(nombre));
}

export const REGLAS_PRUEBAS = `## Pruebas y límites (sé estricto con lo que se puede y no se puede hacer)
- COMPETENCIA: la de cada personaje está en su ficha («Competencia +N»), ya con el don arcano FÍSICO (+1) y la leyenda. Todo lo que lleva competencia (habilidades en que es competente, salvaciones de clase, ataques, CD de hechizos y de rasgos) pásalo SIEMPRE por prueba, atacar o lanzar, que la aplican solas; nunca sumes tú un +2 «de memoria» ni uses tirar_dados para eso. Si un personaje con el don físico dice que su bono es mayor, es porque su competencia es mayor.
- Cada prueba usa SU característica, y se hace con la herramienta prueba (habilidad, quien, cd, motivo); no uses tirar_dados para pruebas, habilidades o salvaciones de un PJ. Fuerza: Atletismo. Destreza: Acrobacias, Juego de manos, Sigilo. Inteligencia: Arcanos, Historia, Investigación, Naturaleza, Religión. Sabiduría: Medicina, Percepción, Perspicacia, Supervivencia, Trato con animales. Carisma: Engaño, Intimidación, Interpretación, Persuasión. Las pruebas puras de característica (derribar una puerta = FUE) y las salvaciones (tipo salvacion + atributo) también van con prueba.
- Si un jugador propone otra característica («uso mi inteligencia para convencerle»), díselo claro: «la Inteligencia no influye en Persuasión; es de Carisma» (la herramienta lo comprueba y te lo recuerda), y tira con la correcta. Lo mismo si pide una habilidad que no sirve para lo que quiere (no se fuerza una cerradura con Persuasión).
- Antes de resolver cualquier acción comprueba que se PUEDE hacer: ¿lo tiene (objeto en el inventario, hechizo conocido, munición)? ¿está al alcance (plano de la escena: distancia real)? ¿lo permite su estado (inconsciente, atado, sin manos, a 0 PV) y su turno? Si no se puede, dilo sin rodeos («no lo tienes», «está a 12 m: fuera de alcance», «estás inconsciente») y ofrece qué sí puede hacer. Nada de dejarlo pasar por simpatía.
- 20 y 1 naturales: automáticos solo en ataques y salvaciones de muerte, no en pruebas ni salvaciones.
- No pidas tirada si no hay incertidumbre ni coste (éxito automático) ni si es imposible (se niega y se explica). Antes de cada prueba di la característica, la habilidad y la CD. La competencia solo cuenta si su clase o su trasfondo (ficha) la justifican (competente: true/false lo fijas tú con criterio).`;
