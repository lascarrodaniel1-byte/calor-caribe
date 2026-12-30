// Estados por tipo de daño (docs/DANOS.md, «Estados por tipo de daño»; BALANCE §18): un golpe elemental que causa daño FINAL > 0 puede dejar un estado
// (fuego → quemado, eléctrico → paralizado…), con SALVACIÓN contra una CD fija derivada del atacante. Todo el mapa es PROPUESTA A CONFIRMAR.
// Usa el catálogo de condiciones (condiciones.ts): no inventa efectos que el motor no sepa aplicar.
import { bonoCobertura, coberturaFrente } from "./cobertura.js";
import { restarPV } from "./segador_base.js";
import { esHemorragia, sangra, sangrar } from "./heridas.js";
import { describir, tirar } from "./dados.js";
import { condicionInmune, mismaCondicion, reconocer } from "./condiciones.js";
import { esFisico, ventajaDeEstado, type FuenteDano, type PerfilDano, type TipoDano } from "./danos.js";
import { aplicarCondicion, condsDe, localizar, retirarCaido, turnoDe, type Combatiente } from "./combate.js";
import { danar, danarConTipo, inmunidadesCondicionDe, perfilDeJefe, conPerfilPnj, perfilDePnj, type EstadoJefe, type Habilidad } from "./bestiario.js";
import { aplicarDanoAPersonaje, perfilDePersonaje } from "./rasgos.js";
import { ventajaRacial } from "./rasgos.js";
import { competencia, mod, salvacion, signo, valor, type Atributo } from "./reglas.js";
import { danoEnSuelo, muerteInstantanea } from "./muerte.js";
import { aplicarDano, notaDano } from "./danos.js";
import type { Partida, Personaje } from "./estado.js";
import { segDeAsaltos, type EstadoDano } from "./estados_base.js";
import { drenarFuerza, FUERZA_DRENADA, ligaEstado } from "./fuerza_base.js";
import { distanciaPlano } from "./espacio.js";
import { BONO_CAUTERIO, RAZA_CENIZO } from "./razas_buffs.js";
import { ALCANCE_DESTELLO, ALCANCE_PULSO, objetivosPulso } from "./subespecies.js";
import { dadosAliento, LARGO_ALIENTO } from "./draconiano.js";

/** Cuánto dura un estado: N asaltos, «breve» (hasta el final de su siguiente turno) o «descanso» (hasta el próximo descanso). */
type Duracion = number | "breve" | "descanso";
interface Paso { condicion: string; duracion: Duracion }
export interface DefEstado {
  emoji: string;
  /** Salvación del objetivo. */
  salva: Atributo;
  /** Fallo normal. */
  normal: Paso[];
  /** Fallo por 5 o más, o golpe crítico del atacante. Sin él, vale el normal. */
  fuerte?: Paso[];
}

/** PROPUESTA A CONFIRMAR: tipo de daño → estado. Los tipos físicos no dan estado. */
export const ESTADOS_POR_DANO: Partial<Record<TipoDano, DefEstado>> = {
  fuego: { emoji: "🔥", salva: "des", normal: [{ condicion: "quemado", duracion: 3 }] },
  eléctrico: { emoji: "⚡", salva: "con", normal: [{ condicion: "paralizado", duracion: "breve" }] },
  frío: { emoji: "🥶", salva: "con", normal: [{ condicion: "ralentizado", duracion: 3 }], fuerte: [{ condicion: "paralizado", duracion: "breve" }] },
  ácido: { emoji: "🧪", salva: "des", normal: [{ condicion: "corroído", duracion: "descanso" }] },
  veneno: { emoji: "🤒", salva: "con", normal: [{ condicion: "envenenado", duracion: 3 }] },
  necrótico: { emoji: "💀", salva: "con", normal: [{ condicion: "debilitado", duracion: 3 }] },
  radiante: { emoji: "☀", salva: "con", normal: [{ condicion: "cegado", duracion: "breve" }] },
  trueno: { emoji: "🔔", salva: "con", normal: [{ condicion: "ensordecido", duracion: 3 }], fuerte: [{ condicion: "ensordecido", duracion: 3 }, { condicion: "derribado", duracion: 1 }] },
  psíquico: { emoji: "🧠", salva: "sab", normal: [{ condicion: "asustado", duracion: 2 }], fuerte: [{ condicion: "aturdido", duracion: "breve" }] },
  fuerza: { emoji: "💫", salva: "fue", normal: [{ condicion: "derribado", duracion: 1 }] },
};
/** La Descarga de la Anguila (BALANCE §23, atenuada): como el frío, fallo normal → ralentizado; fallo por 5 o más o golpe crítico → paralizado breve. */
export const ESTADO_DESCARGA: DefEstado = { emoji: "⚡", salva: "con", normal: [{ condicion: "ralentizado", duracion: 3 }], fuerte: [{ condicion: "paralizado", duracion: "breve" }] };
/** Frío de quirófano contra un enemigo (BALANCE §25.4, propuesta a confirmar): salvación de CON; fallo → ralentizado 2 asaltos (sin fallo grave). */
export const ESTADO_FRIO_QUIROFANO: DefEstado = { emoji: "🥶", salva: "con", normal: [{ condicion: "ralentizado", duracion: 2 }] };
/** La Chispa divina del Cenizo (BALANCE §25.3): la Llama sagrada es daño radiante, pero NO deja el «cegado» del mapa de estados; solo «quemado» (salvación de DES), y únicamente con un fallo GRAVE (por 5 o más o crítico: `soloGrave`). */
export const ESTADO_LLAMA: DefEstado = { emoji: "🔥", salva: "des", normal: [{ condicion: "quemado", duracion: 1 }], fuerte: [{ condicion: "quemado", duracion: 1 }] };
/** Estados de las runas de forja del Enano (BALANCE §25, ATENUADOS tras medirlos: solo un fallo grave —por 5 o más o crítico— los deja; ver `soloGrave`). El normal y el fuerte son el mismo estado. */
export const ESTADO_PIEDRA: DefEstado = { emoji: "🪨", salva: "fue", normal: [{ condicion: "derribado", duracion: 1 }], fuerte: [{ condicion: "derribado", duracion: 1 }] };
export const ESTADOS_RUNA: Record<string, DefEstado> = {
  fuego: { emoji: "🔥", salva: "des", normal: [{ condicion: "quemado", duracion: 1 }], fuerte: [{ condicion: "quemado", duracion: 1 }] },
  frio: { emoji: "🥶", salva: "con", normal: [{ condicion: "ralentizado", duracion: 2 }], fuerte: [{ condicion: "ralentizado", duracion: 2 }] },
  rayo: { emoji: "⚡", salva: "con", normal: [{ condicion: "ralentizado", duracion: 2 }], fuerte: [{ condicion: "paralizado", duracion: "breve" }] },
  piedra: ESTADO_PIEDRA,
};
/** El Pulso de ecolocalización de la Orca (BALANCE §23, PROPUESTA A CONFIRMAR): salvación de CON; fallo → aturdido hasta el final de su siguiente turno (sin fallo grave). */
export const ESTADO_PULSO: DefEstado = { emoji: "🔊", salva: "con", normal: [{ condicion: "aturdido", duracion: "breve" }] };
/** La Disonancia del Cantor de Pira (BALANCE §30): salvación de SAB; fallo → asustado hasta el final de su siguiente turno (sin fallo grave). */
export const ESTADO_DISONANCIA: DefEstado = { emoji: "🎻", salva: "sab", normal: [{ condicion: "asustado", duracion: "breve" }] };
/** Condiciones de control fuerte: si ya las sufre, otro golpe NO las alarga (el resto solo se renueva). */
const CONTROL = new Set(["paralizado", "aturdido", "cegado"]);

const registro = (partida: Partida): EstadoDano[] => (partida.estadosDano ??= []);
const ronda = (partida: Partida): number => partida.combate?.ronda ?? 0;

// ------------------------------------------------------------------ CD del atacante

const PROF_PELIGRO: Record<number, number> = { 1: 2, 2: 2, 3: 3, 4: 4, 5: 5 };
const modTexto = (atributos: string, a: string): number => mod(Number(new RegExp(`${a}\\s+(\\d+)`, "i").exec(atributos)?.[1] ?? 10));

/** CD fija del estado: la del atacante. PJ: 8 + competencia + mod (de lanzamiento si ataca con INT/SAB/CAR, si no el mejor de FUE/DES); criatura: la CD de sus habilidades o 8 + competencia + su mejor mod; PNJ: 12; sin atacante: 13. */
export function cdDeEstado(atacante: Combatiente | undefined, atributo?: string): number {
  if (!atacante) return 13;
  if (atacante.tipo === "pj") {
    const p = atacante.p;
    const m = atributo && ["int", "sab", "car"].includes(atributo) ? mod(valor(p, atributo as Atributo)) : Math.max(mod(valor(p, "fue")), mod(valor(p, "des")));
    return 8 + competencia(p) + m;
  }
  if (atacante.tipo === "criatura") {
    const d = atacante.j.definicion;
    const cds = d.habilidades.filter((h) => !h.presencia).map((h) => h.cd).filter((x): x is number => typeof x === "number").sort((a, b) => a - b); // el miedo de la presencia no fija la CD de sus estados
    if (cds.length) return cds[Math.floor((cds.length - 1) / 2)];
    return 8 + (PROF_PELIGRO[d.peligro] ?? 3) + Math.max(...["FUE", "DES", "CON", "INT", "SAB", "CAR"].map((a) => modTexto(d.atributos, a)));
  }
  return 12;
}

// ------------------------------------------------------------------ aplicación

/** Defensas por tipo de un combatiente (personaje, criatura o PNJ con ficha). */
export const perfilDe = (partida: Partida, c: Combatiente): PerfilDano => (c.tipo === "pj" ? perfilDePersonaje(c.p) : c.tipo === "criatura" ? perfilDeJefe(c.j, ronda(partida)) : perfilDePnj(c.n));
const vivo = (c: Combatiente): boolean => (c.tipo === "pj" ? c.p.pv > 0 && !c.p.condiciones.includes("muerto") : c.tipo === "criatura" ? c.j.pv > 0 : c.n.pv === undefined || c.n.pv > 0);

/** Salvación del estado. `motivo`: por qué hay ventaja (resiste el tipo…); `contra`: contra qué es (miedo, veneno, hechizo…) para las ventajas raciales. El texto dice siempre de dónde viene la ventaja. */
export function salvar(c: Combatiente, atr: Atributo, cd: number, o: { motivo?: string; contra?: string; extra?: number } = {}): { exito: boolean; margen: number; texto: string } {
  if (c.tipo === "pj") {
    const racial = ventajaRacial(c.p, o.contra);
    const cauterio = c.p.clase === "Barbero-Cirujano" && /quemad|envenenad/i.test(o.contra ?? ""); // Cauterio y quemaduras (BALANCE §25.4): ventaja y +2 contra quemado y envenenado
    const s = salvacion(c.p, atr, cd, { ventaja: !!o.motivo || cauterio, contra: o.contra, extra: (o.extra ?? 0) + (cauterio ? BONO_CAUTERIO : 0) });
    const razon = o.motivo ?? racial ?? (cauterio ? `Cauterio y quemaduras, +${BONO_CAUTERIO}` : undefined);
    const texto = razon ? s.texto.replace(/\(ventaja(?:: [^)]*)?\)/, `(ventaja: ${razon})`) : s.texto;
    return { exito: s.exito, margen: s.margen, texto };
  }
  const ventaja = !!o.motivo;
  const m = (o.extra ?? 0) + (c.tipo === "criatura" ? modTexto(c.j.definicion.atributos, atr) : atr === "des" && c.n.des ? mod(c.n.des) : atr === "sab" && c.n.sab ? mod(c.n.sab) : 0);
  const t = tirar(`1d20${signo(m)}`, ventaja ? "ventaja" : "normal");
  const exito = t.total >= cd;
  return { exito, margen: t.total - cd, texto: `salvación de ${atr.toUpperCase()} ${describir(t)}${ventaja ? ` (ventaja: ${o.motivo})` : ""} vs CD ${cd} → ${exito ? "éxito" : "fallo"}` };
}

/** Hasta qué asalto vale. «breve» = hasta el final de SU siguiente turno: este asalto si aún no ha actuado (el atacante va antes), el siguiente si ya actuó. */
function hastaDe(partida: Partida, d: Duracion, atacante: Combatiente | undefined, objetivo: Combatiente): number | undefined {
  const r = ronda(partida);
  if (!partida.combate || d === "descanso") return undefined;
  if (d === "breve") {
    const orden = partida.combate.orden;
    const ia = atacante ? orden.findIndex((o) => o.nombre.toLowerCase() === atacante.nombre.toLowerCase()) : -1;
    const ib = orden.findIndex((o) => o.nombre.toLowerCase() === objetivo.nombre.toLowerCase());
    return ia >= 0 && ib >= 0 && ia < ib ? r : r + 1;
  }
  return r + d - 1;
}

/** Segundos de reloj de una duración fuera de combate: «breve» = 1 asalto (6 s), N asaltos = 6·N s; «descanso» no caduca por reloj. */
function segDe(partida: Partida, d: Duracion): number | undefined {
  if (partida.combate || d === "descanso") return undefined;
  return segDeAsaltos(d === "breve" ? 1 : d);
}

const textoDuracion = (d: Duracion): string => (d === "breve" ? "hasta el final de su siguiente turno" : d === "descanso" ? "hasta el descanso" : d === 1 ? "1 asalto" : `${d} asaltos`);
const ETIQUETA_CORTA = (p: Paso): string => (p.duracion === "breve" ? `${p.condicion} (1 turno)` : p.duracion === "descanso" ? `${p.condicion} (CA −1)` : `${p.condicion} (${textoDuracion(p.duracion)})`);

export interface DatosEstadoDano {
  partida: Partida;
  objetivo: Combatiente;
  atacante?: Combatiente;
  tipo?: TipoDano;
  /** Daño FINAL (tras armadura, resistencias e inmunidades). */
  final: number;
  fuente?: FuenteDano;
  /** CD fija; si no, la del atacante. */
  cd?: number;
  /** Atributo del ataque (si es de lanzamiento: int, sab, car). */
  atributo?: string;
  /** Golpe crítico: cuenta como fallo por 5 o más. */
  critico?: boolean;
  /** true: este golpe no da estado. Un texto: da ESE estado (condición del catálogo) en lugar del de siempre. */
  sin?: boolean | string;
  /** Efecto SIN daño (el Destello del Pez linterna): no hace falta daño final > 0 y el texto dice «por {efecto}» en lugar de «por el daño de {tipo}». El tipo da el estado y la salvación (radiante → cegado, con CON). */
  efecto?: string;
  /** Otro mapa de estado en lugar del del tipo (la Descarga de la Anguila). */
  def?: DefEstado;
  /** true: solo deja el estado un fallo GRAVE (por 5 o más o golpe crítico); un fallo normal lo resiste (atenuación de las runas de forja, BALANCE §25). */
  soloGrave?: boolean;
  /** Con `efecto`: el adjetivo del estado en la anotación («deslumbrado» por defecto; el Pulso de la Orca dice «por el pulso»). */
  etiqueta?: string;
}
export interface ResultadoEstado { lineas: string[]; aviso: string | null }

/** Si el golpe deja un estado: comprueba las reglas, tira la salvación y aplica la condición (con su duración). Devuelve líneas para el DM y el aviso compacto. */
export function estadoPorDano(d: DatosEstadoDano): ResultadoEstado {
  const nada: ResultadoEstado = { lineas: [], aviso: null };
  const def = d.def ?? (d.tipo ? ESTADOS_POR_DANO[d.tipo] : undefined);
  if (!d.tipo || esFisico(d.tipo) || !def || (d.final <= 0 && !d.efecto) || d.sin === true || !vivo(d.objetivo)) return nada;
  const { partida, objetivo: ob } = d;
  const nombre = ob.nombre;
  const tipo = d.tipo;
  const sobre = typeof d.sin === "string" ? d.sin : undefined;
  const pasos = (sobre ? [{ condicion: sobre, duracion: def.normal[0].duracion }] : def.normal);
  const lista = condsDe(ob);
  // Un inmune a esa condición no la sufre (aviso claro); quien ya la tiene, solo la renueva; quien acaba de recuperarse, es inmune este asalto.
  const inmunes = ob.tipo === "criatura" ? inmunidadesCondicionDe(ob.j) : ob.tipo === "pnj" ? inmunidadesCondicionDe(ob.n) : [];
  const primero = pasos[0];
  const inmune = condicionInmune(inmunes, primero.condicion);
  if (inmune) return { lineas: [`${def.emoji} ${nombre} es inmune a la condición ${inmune} (su ficha): el golpe de ${tipo} no le deja estado.`], aviso: null };
  if (ob.tipo === "pj" && ob.p.raza === RAZA_CENIZO && /quemad/i.test(primero.condicion)) return { lineas: [`${def.emoji} ${nombre} es Cenizo: su Corazón de brasa lo hace INMUNE a «quemado» (el fuego no le deja estado; el daño de fuego lo sigue resistiendo a la mitad). No lo narres como efecto.`], aviso: null };
  const idPrimero = reconocer(primero.condicion)?.id ?? primero.condicion;
  const reg = registro(partida);
  const previo = reg.find((x) => x.nombre === nombre && x.id === idPrimero);
  if (previo?.inmuneHasta !== undefined && previo.inmuneHasta >= ronda(partida)) return { lineas: [`${def.emoji} ${nombre} acaba de recuperarse de ${primero.condicion}: este asalto es inmune a ese estado.`], aviso: null };
  if (lista.some((x) => mismaCondicion(x, primero.condicion))) {
    if (ob.tipo === "pj" && idPrimero === "debilitado") delete ob.p.debil_activo; // Fuerza mermada: «se sufre de nuevo» (la revisión de tras la herramienta lo cobra, una vez por instante)
    if (previo && !CONTROL.has(idPrimero) && primero.duracion !== "descanso") { // renueva: solo alarga el que ya se tenía por este medio
      const nuevo = hastaDe(partida, primero.duracion, d.atacante, ob);
      if (nuevo !== undefined && (previo.hasta ?? 0) < nuevo) previo.hasta = nuevo;
      const ns = segDe(partida, primero.duracion);
      if (ns !== undefined && previo.seg !== undefined && previo.seg < ns) previo.seg = ns;
      return { lineas: [`${def.emoji} ${nombre} ya está ${primero.condicion}: se renueva (no se acumula).`], aviso: null };
    }
    return { lineas: [`${def.emoji} ${nombre} ya está ${primero.condicion}: no se acumula.`], aviso: null };
  }
  // Salvación contra la CD fija; resistir el tipo da ventaja.
  const cd = d.cd ?? cdDeEstado(d.atacante, d.atributo);
  const motivo = d.efecto ? undefined : ventajaDeEstado(perfilDe(partida, ob), tipo, d.fuente); // resistir el tipo o la protección leve del equipo: ventaja (una sola vez)
  const s = salvar(ob, def.salva, cd, { motivo, contra: primero.condicion });
  if (s.exito) return { lineas: [`${def.emoji} ${nombre} aguanta ${d.efecto ? d.efecto : `el efecto de ${tipo}`}: ${s.texto}.`], aviso: null };
  const fuerte = !!def.fuerte && !sobre && (s.margen <= -5 || !!d.critico);
  if (d.soloGrave && !fuerte) return { lineas: [`${def.emoji} ${nombre} resiste a medias ${d.efecto ? d.efecto : `el efecto de ${tipo}`} (el fallo no es grave): ${s.texto}.`], aviso: null };
  const aplicar = fuerte ? def.fuerte! : pasos;
  const lineas: string[] = [`${def.emoji} ${nombre} sufre un estado por ${d.efecto ?? `el daño de ${tipo}`}: ${s.texto}${fuerte ? " (fallo grave: efecto mayor)" : ""}.`];
  const puestos: Paso[] = [];
  for (const paso of aplicar) {
    const id = reconocer(paso.condicion)?.id ?? paso.condicion;
    const yaEsta = lista.some((x) => mismaCondicion(x, paso.condicion));
    const prev = reg.find((x) => x.nombre === nombre && x.id === id);
    if (yaEsta || (prev?.inmuneHasta !== undefined && prev.inmuneHasta >= ronda(partida)) || condicionInmune(inmunes, paso.condicion)) continue;
    const hasta = hastaDe(partida, paso.duracion, d.atacante, ob);
    const seg = segDe(partida, paso.duracion);
    const texto = `${paso.condicion} (${d.efecto ? (d.etiqueta ?? "deslumbrado") : tipo}: ${textoDuracion(paso.duracion)})`;
    const r = aplicarCondicion(partida, { objetivo: nombre, accion: "aplicar", condicion: texto });
    if (/es inmune a la condición/.test(r)) continue;
    const i = reg.findIndex((x) => x.nombre === nombre && x.id === id);
    if (i >= 0) reg.splice(i, 1);
    reg.push({ nombre, id, texto, tipo, ...(hasta !== undefined ? { hasta } : {}), ...(seg !== undefined ? { seg } : {}) });
    puestos.push(paso);
    lineas.push(`  ${r.split("\n").join("\n  ")}`);
  }
  if (!puestos.length) return { lineas, aviso: null };
  lineas.push(`  (Estado por tipo de daño: la salvación fue contra CD ${cd}; no lo apliques tú otra vez. Termina solo; si se aplica de nuevo antes, solo se renueva.)`);
  return { lineas, aviso: `${def.emoji} ${nombre}: ${puestos.map(ETIQUETA_CORTA).join(" + ")}` };
}

// ------------------------------------------------------------------ drenaje de Fuerza (docs/FUERZA.md)

/** Tras HERIR a un PJ con el ataque que drena: salvación de CON o «fuerza drenada». Una sola salvación por asalto y víctima. Solo `reglas_fuerza` 2. */
export function drenajeDeAtaque(partida: Partida, quien: string, dr: { ataque: string; dados: string; cd: number } | undefined, linea: string, p: Personaje): ResultadoEstado {
  const nada: ResultadoEstado = { lineas: [], aviso: null };
  if (!dr || !ligaEstado(p) || p.condiciones.includes("muerto") || !linea.toLowerCase().startsWith(dr.ataque.toLowerCase())) return nada;
  const marca = `${partida.reloj?.segundos ?? 0}:${partida.combate?.ronda ?? "-"}`;
  if (p.drena_marca === marca) return nada;
  p.drena_marca = marca;
  const s = salvar({ tipo: "pj", nombre: p.nombre, p }, "con", dr.cd, { contra: FUERZA_DRENADA });
  if (s.exito) return { lineas: [`🩶 ${p.nombre} resiste el drenaje de ${quien}: ${s.texto}.`], aviso: null };
  const x = drenarFuerza(p, /d/i.test(dr.dados) ? tirar(dr.dados).total : Number(dr.dados));
  if (!x) return { lineas: [`🩶 ${quien} no encuentra más fuerza que arrancarle a ${p.nombre}: ${s.texto}.`], aviso: null };
  return { lineas: [`🩶 ${quien} drena ${x} de Fuerza a ${p.nombre}: ${s.texto}. Queda «${FUERZA_DRENADA}» (el programa ya lo ha aplicado).`], aviso: `🩶 ${p.nombre}: ${FUERZA_DRENADA} (−${x} FUE)` };
}

// ------------------------------------------------------------------ Destello del Pez linterna

/** Destello: deslumbra a un enemigo a 9 m que lo vea; salvación de CON contra `cd` (8 + competencia + CON de quien lo lanza) o «cegado» hasta el final de su siguiente turno (el estado de la luz). Sin daño. */
export function destello(partida: Partida, p: Personaje, objetivo: string | undefined, cd: number): string {
  if (!objetivo) throw new Error("Destello: di a quién deslumbra (objetivo): un enemigo a 9 m que lo vea.");
  const ob = localizar(partida, objetivo);
  if (ob.nombre === p.nombre) throw new Error(`${p.nombre} no puede deslumbrarse a sí mismo: elige a un enemigo.`);
  if (!vivo(ob)) throw new Error(`${ob.nombre} ya no está en pie: no hay nadie a quien deslumbrar.`);
  const dist = distanciaPlano(partida, p.nombre, ob.nombre);
  if (dist && dist.metros > ALCANCE_DESTELLO + 0.05) throw new Error(`${ob.nombre} está a ${Math.round(dist.metros * 10) / 10} m de ${p.nombre}: el Destello llega a ${ALCANCE_DESTELLO} m.`);
  const e = estadoPorDano({ partida, objetivo: ob, atacante: { tipo: "pj", nombre: p.nombre, p }, tipo: "radiante", final: 0, cd, efecto: `el Destello de ${p.nombre}` });
  return `💡 Destello de ${p.nombre} sobre ${ob.nombre} (CON, CD ${cd}):\n${e.lineas.join("\n") || `${ob.nombre} no sufre efecto.`}`;
}

// ------------------------------------------------------------------ Pulso de ecolocalización de la Orca

/** Pulso: a un enemigo a 9 m (hasta 1 / 2 / 3 según el nivel; ver `objetivosPulso`) salvación de CON contra `cd` o «aturdido» hasta el final de su siguiente turno. Sin daño. Valida a todos ANTES de tirar:
 *  si alguien no vale (no está, es ella misma, no está en pie o cae a más de 9 m con plano) no se gasta nada. Los inmunes (condición paralizado/aturdido de su ficha) no lo sufren y quien acaba de salir de un
 *  aturdimiento es inmune ese asalto (nunca encadena dos turnos). */
export function pulso(partida: Partida, p: Personaje, objetivos: string[] | undefined, cd: number): string {
  const nombres = [...new Set((objetivos ?? []).map((x) => x.trim()).filter(Boolean))];
  const max = objetivosPulso(p.nivel);
  if (!nombres.length) throw new Error(`Pulso: di a quién alcanza (objetivos: [nombres]): hasta ${max} enemigo${max > 1 ? "s" : ""} a ${ALCANCE_PULSO} m.`);
  if (nombres.length > max) throw new Error(`Pulso: a su nivel (${p.nivel}) ${p.nombre} alcanza hasta ${max} objetivo${max > 1 ? "s" : ""}, no ${nombres.length}.`);
  const yo = localizar(partida, p.nombre);
  const blancos: Combatiente[] = [];
  for (const n of nombres) {
    const c = localizar(partida, n);
    if (c.nombre === p.nombre) throw new Error(`${p.nombre} no puede aturdirse a sí mismo: elige a enemigos.`);
    if (!vivo(c)) throw new Error(`${c.nombre} ya no está en pie: no hay nadie a quien aturdir.`);
    const dist = distanciaPlano(partida, p.nombre, c.nombre);
    if (dist && dist.metros > ALCANCE_PULSO + 0.05) throw new Error(`${c.nombre} está a ${Math.round(dist.metros * 10) / 10} m de ${p.nombre}: el Pulso llega a ${ALCANCE_PULSO} m.`);
    blancos.push(c);
  }
  const log: string[] = [`🔊 Pulso de ecolocalización de ${p.nombre} (CON, CD ${cd}):`];
  for (const c of blancos) {
    const e = estadoPorDano({ partida, objetivo: c, atacante: yo, tipo: "trueno", final: 0, cd, efecto: `el Pulso de ${p.nombre}`, etiqueta: "pulso", def: ESTADO_PULSO });
    log.push(...(e.lineas.length ? e.lineas : [`${c.nombre} no sufre efecto.`]));
  }
  return log.join("\n");
}

// ------------------------------------------------------------------ Aliento de ácido del Draconiano de Hollín

/** Aliento de ácido (BALANCE §24, PROPUESTA A CONFIRMAR): línea de 4,5 m; cada víctima salva DES contra `cd` (8 + competencia + CON). Una sola tirada de 2d6 de ácido (3d6 al nivel 5,
 *  4d6 al 9, 5d6 al 13, todo con `nvl()`) para todos: mitad si supera la salvación; luego resistencia o vulnerabilidad al ácido de cada ficha. Quien falla y sigue en pie sufre el estado del ácido
 *  (corroído, con su propia salvación). Valida a todos ANTES de tirar: si alguien no vale (no está, cae fuera de 4,5 m con plano, ya no está en pie), no se gasta nada. */
export function alientoDeAcido(partida: Partida, p: Personaje, objetivos: string[] | undefined, cd: number): string {
  const nombres = [...new Set((objetivos ?? []).map((x) => x.trim()).filter(Boolean))];
  if (!nombres.length) throw new Error(`Aliento de ácido: di a quiénes alcanza (objetivos: [nombres]): los que están en su línea de 4,5 m.`);
  const yo = localizar(partida, p.nombre);
  const largo = String(LARGO_ALIENTO).replace(".", ",");
  const blancos: Combatiente[] = [];
  for (const n of nombres) {
    const c = localizar(partida, n);
    if (c.nombre === p.nombre) throw new Error(`${p.nombre} no puede alcanzarse con su propio aliento: elige a los demás.`);
    if (!vivo(c)) throw new Error(`${c.nombre} ya no está en pie: el aliento no lo alcanza.`);
    const dist = distanciaPlano(partida, p.nombre, c.nombre);
    if (dist && dist.metros > LARGO_ALIENTO + 0.05) throw new Error(`${c.nombre} está a ${Math.round(dist.metros * 10) / 10} m de ${p.nombre}: la línea del Aliento de ácido llega a ${largo} m.`);
    blancos.push(c);
  }
  const dados = dadosAliento(p.nivel);
  const t = tirar(`${dados}d6`);
  const log: string[] = [`🧪 Aliento de ácido de ${p.nombre}: línea de ${largo} m (salvación de DES, CD ${cd}). Daño: ${describir(t)} de ácido.`];
  for (const c of blancos) {
    const esquiva = !!partida.combate && !!turnoDe(partida, c.nombre).esquiva;
    const s = salvar(c, "des", cd, { motivo: esquiva ? "esquiva" : undefined, contra: "aliento de ácido", extra: bonoCobertura(coberturaFrente(partida, c.nombre, p.nombre)) });
    const falla = !s.exito;
    log.push(`· ${c.nombre}: ${s.texto}${falla ? "" : " (mitad de daño)"}`);
    let final = 0;
    if (c.tipo === "pj") {
      const q = c.p, suelo = q.pv <= 0, antes = q.pv;
      const res = aplicarDanoAPersonaje(q, t.total, "ácido", { mitadSalvacion: !falla });
      final = res.final; const { resto, texto } = restarPV(q, final);
      if (res.detalle.length) log.push(`  ${notaDano(res.detalle).trim()}`);
      if (texto) log.push(`  ${texto}`);
      if (suelo && resto > 0) { const x = danoEnSuelo(q, resto, false); if (x) log.push(`  ${x}`); } else { const mi = muerteInstantanea(q, antes, resto); if (mi) log.push(`  ${mi}`); }
      log.push(`  Recibe ${final} de daño (PV ${q.pv}/${q.pv_max}).${q.pv === 0 ? " ¡Cae a 0 PV!" : ""}`);
    } else if (c.tipo === "criatura") {
      const dt = danarConTipo(c.j, falla ? t.total : Math.floor(t.total / 2), "ácido", undefined, ronda(partida));
      final = dt.final; log.push(`  ${dt.texto}`);
      if (c.j.pv <= 0) { const dev = retirarCaido(partida, c.j); if (dev.length) log.push(`  Al morir, lo robado vuelve a sus dueños: ${dev.join(" ")}`); }
    } else {
      const res = aplicarDano({ objetivo: perfilDePnj(c.n), cantidad: t.total, tipo: "ácido", mitadSalvacion: !falla });
      final = res.final;
      if (c.n.pv !== undefined) { c.n.pv = Math.max(0, c.n.pv - final); log.push(`  ${c.nombre}: −${final} PV → ${c.n.pv}/${c.n.pv_max ?? "?"}${c.n.pv === 0 ? " — CAE." : ""}`); }
      else log.push(`  ${c.nombre} recibe ${final} de daño (lleva tú sus PV).`);
    }
    if (falla && final > 0 && vivo(c) && !(c.tipo === "criatura" && c.j.definicion.sinEstados)) {
      const e = estadoPorDano({ partida, objetivo: c, atacante: yo, tipo: "ácido", final, cd });
      for (const l of e.lineas) log.push(`  ${l.split("\n").join("\n  ")}`);
    }
  }
  return log.join("\n");
}

// ------------------------------------------------------------------ gancho para habilidades y trampas (usarHabilidad)

/** El gancho que `usarHabilidad` llama tras dañar a un personaje con una habilidad o trampa. Sin estado si la habilidad lleva `estado: false`, ya trae su propia condición o la criatura no da estados. */
export function ganchoEstados(partida: Partida, e: EstadoJefe | undefined, h: Habilidad): (p: Personaje, info: { tipo: TipoDano; final: number; falla: boolean }, log: string[]) => void {
  return (p, info, log) => {
    if (h.estado === false || (e?.definicion.sinEstados) || (h.condicion && h.estado === undefined) || !info.falla) return; // quien superó la salvación de la habilidad no sufre además el estado
    let atacante: Combatiente | undefined;
    if (e) { try { atacante = localizar(partida, e.nombre); } catch { atacante = undefined; } }
    let ob: Combatiente;
    try { ob = localizar(partida, p.nombre); } catch { return; }
    const r = estadoPorDano({ partida, objetivo: ob, atacante, tipo: info.tipo, final: info.final, cd: h.cd, sin: typeof h.estado === "string" ? h.estado : undefined });
    for (const l of r.lineas) log.push(`  ${l.split("\n").join("\n  ")}`);
  };
}

// ------------------------------------------------------------------ paso del tiempo

function danarArde(partida: Partida, c: Combatiente): string | null {
  const t = tirar("1d4");
  if (c.tipo === "pj") {
    const p = c.p;
    const res = aplicarDanoAPersonaje(p, t.total, "fuego");
    const suelo = p.pv <= 0;
    const { resto, texto } = restarPV(p, res.final);
    let s = `🔥 ${p.nombre} arde: ${describir(t)} de fuego${res.final !== t.total ? ` → ${res.final}` : ""} (PV ${p.pv}/${p.pv_max}).${texto ? ` ${texto}` : ""}`;
    if (suelo && resto > 0) { const x = danoEnSuelo(p, resto, false); if (x) s += ` ${x}`; }
    return s;
  }
  if (c.tipo === "criatura") {
    const r = danarConTipo(c.j, t.total, "fuego", undefined, ronda(partida));
    const s = `🔥 ${c.nombre} arde: ${describir(t)} de fuego. ${r.texto}`;
    if (c.j.pv <= 0) retirarCaido(partida, c.j);
    return s;
  }
  if (c.n.pv === undefined) return `🔥 ${c.nombre} arde: ${describir(t)} de fuego (lleva tú sus PV).`;
  const fin = conPerfilPnj(c.n) ? aplicarDano({ objetivo: perfilDePnj(c.n), cantidad: t.total, tipo: "fuego" }).final : t.total;
  c.n.pv = Math.max(0, c.n.pv - fin);
  return `🔥 ${c.nombre} arde: ${describir(t)} de fuego → ${c.n.pv}/${c.n.pv_max ?? "?"} PV${c.n.pv === 0 ? " — CAE." : ""}`;
}

/** Un personaje a 0 PV que aún no ha muerto: el fuego que lo sigue quemando le cuenta como daño en el suelo (fallo de salvación contra muerte). */
const enElSuelo = (c: Combatiente): boolean => c.tipo === "pj" && c.p.pv <= 0 && !c.p.condiciones.includes("muerto");

/** Quita la condición de quien la sufre (personaje, criatura en escena o PNJ del combate); sin él, no hace nada. */
function quitarCondicion(partida: Partida, e: EstadoDano): void {
  let l: string[] | undefined;
  try { l = condsDe(localizar(partida, e.nombre, true)); } catch { l = undefined; }
  if (l) { const resto = l.filter((x) => x !== e.texto); l.splice(0, l.length, ...resto); }
}

/** Fuera de combate los estados caducan por RELOJ: resta `segundos` a los que tienen `seg` y quita los vencidos (con aviso). Lo llama `ejecutar` cuando el reloj avanza (pasar_tiempo, tiempo, asaltos…). */
export function caducarEstadosFuera(partida: Partida, segundos: number): string[] {
  const reg = partida.estadosDano;
  if (!reg?.length || !(segundos > 0)) return [];
  const out: string[] = [];
  for (const e of [...reg]) {
    if (e.seg === undefined) continue;
    e.seg -= segundos;
    if (e.seg > 0) continue;
    reg.splice(reg.indexOf(e), 1);
    quitarCondicion(partida, e);
    out.push(`⏱ ${e.nombre} ya no está ${e.id}${e.tipo ? ` (el estado de ${e.tipo} termina)` : ""}.`);
  }
  if (!reg.length) delete partida.estadosDano;
  return out;
}

/** Al empezar un combate se purgan los estados que venían de fuera y no tienen plazo en asaltos (los de reloj y los sin plazo), salvo «corroído» (hasta el descanso) y los que persisten (Hiel…). */
export function purgarEstadosHeredados(partida: Partida): string[] {
  const reg = partida.estadosDano;
  if (!reg?.length) return [];
  const out: string[] = [];
  partida.estadosDano = reg.filter((e) => {
    if (e.hasta !== undefined || e.inmuneHasta !== undefined || e.id === "corroido" || e.persiste) return true;
    quitarCondicion(partida, e);
    out.push(`⏱ ${e.nombre} ya no está ${e.id}: el estado de ${e.tipo} venía de antes del combate y se da por pasado.`);
    return false;
  });
  if (!partida.estadosDano.length) delete partida.estadosDano;
  return out;
}

/** Hemorragia de criaturas y PNJ del combate (los cestos de sangre del Flagelante la dejan): −1 PV al abrirse cada asalto; la de una criatura acaba con el combate. Sin PV registrados, solo se avisa. */
function sangrarEnemigos(partida: Partida): string[] {
  const out: string[] = [];
  for (const j of Object.values(partida.jefes)) {
    if (j.pv <= 0 || !(j.condiciones ?? []).some(esHemorragia)) continue;
    danar(j, 1);
    out.push(`🩸 ${j.nombre} sangra: −1 PV (${j.pv}/${j.pv_max}).${j.pv <= 0 ? ` ${j.nombre} cae desangrado.` : ""}`);
    if (j.pv <= 0) retirarCaido(partida, j);
  }
  for (const n of Object.values(partida.combate?.pnj ?? {})) {
    if (!(n.condiciones ?? []).some(esHemorragia)) continue;
    if (n.pv === undefined) { out.push(`🩸 ${n.nombre} sangra (lleva tú sus PV): −1 PV.`); continue; }
    if (n.pv <= 0) continue;
    n.pv = Math.max(0, n.pv - 1);
    out.push(`🩸 ${n.nombre} sangra: −1 PV (${n.pv}/${n.pv_max ?? "?"})${n.pv === 0 ? " — CAE." : ""}.`);
  }
  return out;
}

/** Al abrirse cada asalto (tras `siguienteAsalto`): arde quien está quemado y acaban los estados cuyo plazo venció; quien se recupera es inmune a él un asalto. */
export function pasarAsaltoEstados(partida: Partida): string[] {
  const r = ronda(partida);
  const reg = partida.estadosDano;
  if (!partida.combate) return [];
  const out: string[] = [];
  // Hemorragia: 1 PV por asalto a cada PJ que sangra (la persona que la sufre sigue en pie; a 0 PV cuenta como golpe en el suelo).
  for (const p of Object.values(partida.personajes)) if (sangra(p) && !p.condiciones.includes("muerto")) { const x = sangrar(p, 1); if (x) out.push(x); }
  out.push(...sangrarEnemigos(partida));
  if (!reg?.length) return out;
  for (const e of [...reg]) {
    let c: Combatiente;
    try { c = localizar(partida, e.nombre, true); } catch { reg.splice(reg.indexOf(e), 1); continue; } // ya no está en escena
    if (e.inmuneHasta !== undefined) { if (e.inmuneHasta < r) reg.splice(reg.indexOf(e), 1); continue; }
    if (e.hasta !== undefined && e.hasta < r) {
      const l = condsDe(c);
      const resto = l.filter((x) => x !== e.texto);
      l.splice(0, l.length, ...resto);
      e.inmuneHasta = r;
      out.push(`⏱ ${e.nombre} ya no está ${e.id} (el estado de ${e.tipo} termina): este asalto es inmune a él.`);
      continue;
    }
    if (e.id === "quemado" && (vivo(c) || enElSuelo(c))) { const x = danarArde(partida, c); if (x) out.push(x); }
  }
  return out;
}

/** Texto de la regla para consultar_reglas (bajo demanda): el mapa y sus reglas. */
export const REGLAS_ESTADOS = `## Estados por tipo de daño (propuesta a confirmar)
Un golpe elemental (no físico) que causa daño FINAL > 0 puede dejar un estado, con una salvación del objetivo contra una CD fija del atacante (criatura: la de sus habilidades o 8 + competencia + mod; PJ: 8 + competencia + FUE/DES, o su atributo de lanzamiento; trampa: su CD). Resistir el tipo da ventaja en la salvación; el inmune no sufre nada. Lo aplica el programa en atacar, habilidad_criatura, trampa, danar_criatura {tipo_dano} y modificar_personaje {pv_cambio negativo, tipo_dano} (daño elemental que narras sobre un PJ: mismos parámetros cd_estado, atributo y sin_estado, igual que sobre una criatura): no lo apliques tú «de palabra». La salvación cuenta las ventajas raciales contra miedo, veneno y hechizo (asustado, envenenado…) y la tirada dice de dónde viene la ventaja.
${Object.entries(ESTADOS_POR_DANO).map(([t, d]) => `- ${t} → ${d!.normal.map((p) => `${p.condicion} (${textoDuracion(p.duracion)})`).join(" + ")} (salvación de ${d!.salva.toUpperCase()})${d!.fuerte ? `; fallo por 5 o más o crítico: ${d!.fuerte.map((p) => `${p.condicion} (${textoDuracion(p.duracion)})`).join(" + ")}` : ""}`).join("\n")}
- Opt-out: atacar/danar_criatura {sin_estado: true}; en la ficha, estado: false en una habilidad (o sinEstados en la criatura). El daño físico no da estado.
- No se acumula: quien ya lo sufre solo lo renueva (los de control —paralizado, aturdido, cegado— no se alargan). Al terminar, el objetivo es inmune a ese estado un asalto. Acaban solos al cambiar de asalto (siguiente_asalto), al acabar el combate y al descansar (corroído, hasta el descanso).
- Quemado: 1d4 de fuego al empezar cada asalto; se apaga con accion_combate {accion: apagarse} (una acción) o con agua (agua sumergir/entrar lo quita; sumergido resiste el fuego). Si lo pones a mano con condicion o agregar_condiciones también arde y caduca igual (3 asaltos). Un PJ a 0 PV que sigue quemado sufre ese fuego como daño en el suelo (un fallo de salvación contra muerte por asalto).
- Equipo: una resistencia completa al tipo (encantamiento, racial…) o un material rudimentario (pieles de bárbaro: frío…) da ventaja en la salvación del estado (una sola vez) y la tirada dice cuál (consultar_reglas equipo).
- Esencia Clara (vial, 50 po; nombre propuesto): quita TODOS los estados temporales (quemado, paralizado, ralentizado, envenenado, ensordecido, cegado, aturdido, corroído, debilitado), también los de la Hiel y los puestos a mano, sin dejar asalto de inmunidad. No toca maldiciones, enfermedades, heridas ni agotamiento. Pide receptor; si está incapacitado, otro debe dársela (portador distinto).
- Duración: en combate, por asaltos. Fuera de combate, por RELOJ («breve» = 1 asalto = 6 s; N asaltos = 6·N s): caducan cuando el reloj avanza (pasar_tiempo, tiempo avanzar); no arden fuera de combate. Al iniciar un combate se purgan los que venían de fuera (menos corroído, hasta el descanso). La Hiel de Víbora Gris deja envenenado 1 h y paralizado 1 min por reloj (sobreviven al combate). Ralentizado: velocidad a la mitad y desventaja en salvaciones de DES. Corroído: CA −1. Debilitado: desventaja en pruebas.
- Hemorragia: 1 PV por asalto (PJ) hasta detener_hemorragia o curación mágica; en combate sangra sola al cambiar de asalto.
- Tragado: el daño de dentro (eléctrico, ácido) no da estado.`;
