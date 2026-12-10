// Rasgos de clase con usos limitados (Segundo aliento, Acción súbita…): el programa lleva cuántos usos quedan y
// los recupera con los descansos. El descanso corto dura una hora; el largo, ocho. Ninguno cura heridas: eso sigue
// siendo cosa del sistema de heridas (pasar_tiempo).
import { nvl } from "./niveles.js";
import { tirar } from "./dados.js";
import type { Partida, Personaje } from "./estado.js";
import { descansar as descansarMagia } from "./magia.js";
import { pvMaxEfectivo } from "./heridas.js";
import { efectos } from "./condiciones.js";
import { recuperarAgotamiento } from "./sustento.js";
import { selloDe } from "./segador_base.js";
import { agregarCondicion } from "./condiciones.js";
import { limpiarEstados } from "./estados_base.js";
import { ALCANCE_PULSO, NIVEL_PULSO, objetivosPulso, subespecieDe, USO_AGUIJON, USO_DESCARGA, USO_DESTELLO, USO_PULSO, usosPulso } from "./subespecies.js";
import { USO_ALIENTO } from "./draconiano.js";
import { USO_BRASA_CORTA } from "./razas_buffs.js";

export interface DefRecurso {
  nombre: string;
  /** Nivel desde el que lo tiene. */
  desde: number;
  max: (p: Personaje) => number;
  recarga: "corto" | "largo";
  /** Qué ocurre al usarlo (además de gastar el uso). */
  efecto: (p: Personaje, partida?: Partida) => string;
  /** Se usa con una acción adicional: solo una por asalto en combate. */
  adicional?: boolean;
  /** Lo gasta el motor al usarlo en su sitio (atacar, tratar_herida): usar_recurso no lo gasta. */
  automatico?: string;
}

// Otros módulos (furia.ts) añaden aquí los suyos al cargarse, para no crear ciclos de importación.
/** Ganchos de otros módulos al descansar (p. ej. rellenar la reserva de imposición de manos). */
/** Ganchos del descanso que miran a todo el grupo a la vez (la Canción de descanso del Cantor): devuelven líneas para el DM. */
export const ALDESCANSAR_GRUPO: ((partida: Partida, descansan: Personaje[], tipo: "corto" | "largo") => string[])[] = [];
export const ALDESCANSAR: ((p: Personaje, tipo: "corto" | "largo") => void)[] = [];

export const RECURSOS_CLASE: Record<string, DefRecurso[]> = {
  "Mercenario del Cuervo": [
    {
      nombre: "Segundo aliento",
      adicional: true,
      desde: 1,
      max: () => 1,
      recarga: "corto",
      efecto: (p) => {
        const t = tirar("1d10");
        const max = pvMaxEfectivo(p);
        const antes = p.pv;
        p.pv = Math.min(max, p.pv + t.total + p.nivel);
        return `Segundo aliento: 1d10 [${t.total}] + nivel ${p.nivel} → recupera ${p.pv - antes} PV (${p.pv}/${max}). Es una acción adicional y no cierra heridas.`;
      },
    },
    {
      nombre: "Acción súbita",
      desde: 2,
      max: () => 1,
      recarga: "corto",
      efecto: (p, partida) => {
        const turnos = partida?.combate?.turnos;
        if (turnos) { const k = Object.keys(turnos).find((x) => norm(x) === norm(p.nombre)) ?? p.nombre; (turnos[k] ??= {}).subita = true; }
        return `${p.nombre} se lanza a la acción: puede hacer UNA acción más en este turno (además de su acción normal). No concede un segundo ataque adicional si su rasgo de Ataque adicional no lo permite.`;
      },
    },
  ],
};

/** Aliento de ácido del Draconiano: 1 por descanso corto, desde el nivel 1 (BALANCE §24). Lo resuelve `usar_recurso` con `objetivos` (estados.ts: alientoDeAcido). */
const ALIENTO_ACIDO: DefRecurso = { nombre: USO_ALIENTO, desde: 1, max: () => 1, recarga: "corto", efecto: (p) => `${p.nombre} toma aire y expulsa ácido. Di a quiénes alcanza con usar_recurso {recurso: «${USO_ALIENTO}», objetivos: [...]}.` };
/** Rasgos raciales con usos limitados. */
export const RECURSOS_RAZA: Record<string, DefRecurso[]> = {
  Varg: [{
    nombre: "Furia de la luna", desde: 1, max: () => 1, recarga: "largo",
    efecto: (p) => { p.luna = 10; return `${p.nombre} aúlla a la luna: +2 al daño de sus ataques cuerpo a cuerpo durante 1 minuto (10 asaltos). El programa lo aplica solo.`; },
  }],
  "Draconiano de Hollín": [ALIENTO_ACIDO],
  "Nacido Pálido": [
    { nombre: "Mordisco vampírico", desde: 1, max: () => 1, recarga: "corto", automatico: "atacar {arma: «Mordisco vampírico»}", efecto: (p) => `${p.nombre} muestra los colmillos. No hace falta gastarlo aquí: ataca con atacar {arma: «Mordisco vampírico»}; el programa gasta el uso, tira 1d4 + CON y le devuelve los PV que hiera.` },
    { nombre: "Andar de araña", desde: 1, max: () => 1, recarga: "largo", efecto: (p) => { agregarCondicion(p.condiciones, "andar de araña"); return `${p.nombre} trepa por paredes y techos sin pruebas durante 1 minuto (condición «andar de araña»; se retira al descansar).`; } },
  ],
  Cenizo: [{
    nombre: USO_BRASA_CORTA, desde: 1, max: () => 1, recarga: "corto", automatico: "tratar_herida {metodo: cauterizar}",
    efecto: (p) => `${p.nombre} reúne la brasa (uso de descanso corto): cauteriza la herida de un aliado, o la suya, con la mano sin daño adicional. Hazlo con tratar_herida {método: cauterizar}: es esa herramienta la que gasta el uso.`,
  }, {
    nombre: "Brasa interior", desde: 1, max: () => 1, recarga: "largo", automatico: "tratar_herida {metodo: cauterizar}",
    efecto: (p) => `${p.nombre} reúne la brasa: cauteriza una herida con la mano sin sufrir daño. Hazlo con tratar_herida {método: cauterizar}: es esa herramienta la que gasta el uso, no esta.`,
  }],
};
/** Rasgos de subespecie del Tritón con usos por descanso corto (por id de subespecie). Aguijón y Descarga los gasta el motor al impactar con atacar; el Destello se usa aquí. */
export const RECURSOS_SUBESPECIE: Record<string, DefRecurso[]> = {
  raya: [{ nombre: USO_AGUIJON, desde: 1, max: () => 1, recarga: "corto", automatico: "atacar {arma: «Aguijón de cola»}", efecto: (p) => `${p.nombre} alza la cola. No hace falta gastarlo aquí: ataca con atacar {arma: «Aguijón de cola»}; el programa gasta el uso al impactar, tira 1d4 + FUE de veneno y la salvación de CON del envenenado.` }],
  anguila: [{ nombre: USO_DESCARGA, desde: 1, max: () => 1, recarga: "corto", automatico: "atacar {rasgo: «descarga»}", efecto: (p) => `${p.nombre} carga la piel. No hace falta gastarlo aquí: en un ataque cuerpo a cuerpo usa atacar {rasgo: «descarga»}; el programa gasta el uso al impactar y suma 1d6 eléctrico con la salvación de CON (ralentizado; paralizado si falla por 5 o más).` }],
  orca: [{ nombre: USO_PULSO, desde: NIVEL_PULSO, max: (p) => usosPulso(p.nivel), recarga: "corto", efecto: (p) => `${p.nombre} lanza un pulso de ecolocalización. Di a quiénes alcanza (a ${ALCANCE_PULSO} m, hasta ${objetivosPulso(p.nivel)}) con usar_recurso {recurso: «${USO_PULSO}», objetivos: [...]}.` }],
  pez_linterna: [{ nombre: USO_DESTELLO, desde: 1, max: () => 1, recarga: "corto", efecto: (p) => `${p.nombre} enciende el bulbo de la frente de golpe (acción o reacción).` }],
};

ALDESCANSAR.push((p) => { delete p.luna; const i = p.condiciones.indexOf("andar de araña"); if (i >= 0) p.condiciones.splice(i, 1); });

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

const ALIENTO_LEYENDA: DefRecurso = {
  nombre: "Aliento de leyenda",
  desde: 1,
  max: () => 1,
  recarga: "largo",
  efecto: (p) => `${p.nombre} invoca su leyenda: la tirada de ataque, prueba o salvación que acaba de fallar cuenta como ÉXITO (en un ataque, como un impacto normal). Narra cómo su nombre pesa.`,
};

export function recursosDe(p: Personaje): { def: DefRecurso; max: number; gastados: number }[] {
  return [...(RECURSOS_CLASE[p.clase] ?? []), ...(RECURSOS_RAZA[p.raza] ?? []), ...(RECURSOS_SUBESPECIE[subespecieDe(p)?.id ?? ""] ?? []), ...(p.leyenda?.coronada ? [ALIENTO_LEYENDA] : [])]
    .filter((d) => p.nivel >= nvl(d.desde))
    .map((def) => ({ def, max: def.max(p), gastados: Math.min(def.max(p), p.gastados?.[def.nombre] ?? 0) }));
}

export function textoRecursos(p: Personaje): string {
  const r = recursosDe(p);
  if (!r.length) return "";
  return `  Usos: ${r.map((x) => `${x.def.nombre} ${x.max - x.gastados}/${x.max} (${x.def.recarga === "corto" ? "descanso corto" : "descanso largo"})${selloDe(p.sellos, x.def.nombre) ? " 🔒 SELLADO" : ""}`).join(" · ")}`;
}

function personaje(partida: Partida, quien: string): Personaje {
  const n = norm(quien);
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === n || (x.jugador && norm(x.jugador) === n));
  if (!p) throw new Error(`No hay ningún personaje llamado «${quien}».`);
  return p;
}

export function usarRecurso(partida: Partida, d: { quien: string; recurso: string; accion?: "usar" | "ver" | "terminar"; objetivo?: string; objetivos?: string[]; /** Elección del rasgo (el estado que limpia, el tipo de daño del ungüento…). */ opcion?: string; alTerminar?: (p: Personaje) => string; /** Efecto con objetivo(s) que vive fuera de este módulo (Destello, Aliento de ácido): si falla, no se gasta el uso. */ conObjetivo?: (p: Personaje, recurso: string, objetivo?: string, objetivos?: string[], opcion?: string) => string | undefined }): string {
  const p = personaje(partida, d.quien);
  const lista = recursosDe(p);
  if (d.accion === "terminar") {
    const t = d.alTerminar?.(p) ?? "";
    if (!t) throw new Error(`${p.nombre} no tiene nada en curso que terminar.`);
    return t;
  }
  if (d.accion === "ver" || !d.recurso) return lista.length ? textoRecursos(p).trim() : `${p.nombre} no tiene rasgos con usos limitados.`;
  const r = lista.find((x) => norm(x.def.nombre) === norm(d.recurso)) ?? lista.find((x) => norm(x.def.nombre).includes(norm(d.recurso)));
  if (!r) throw new Error(`${p.nombre} no tiene «${d.recurso}». Tiene: ${lista.map((x) => x.def.nombre).join(", ") || "ningún rasgo con usos"}.`);
  if (p.condiciones.includes("muerto") || p.pv <= 0) throw new Error(`${p.nombre} está a 0 PV o muerto: no puede usar ${r.def.nombre}.`);
  const sello = selloDe(p.sellos, r.def.nombre);
  if (sello) throw new Error(`${p.nombre} tiene sellada su ${r.def.nombre} (su alma está en manos de ${sello.por}): no puede usarla hasta que la liberen.`);
  if (efectos(p.condiciones).incapacitado) throw new Error(`${p.nombre} está incapacitado: no puede usar ${r.def.nombre}.`);
  if (r.def.automatico) throw new Error(`${r.def.nombre} no se gasta con usar_recurso: el programa lo gasta solo al usarlo con ${r.def.automatico}.`);
  if (r.gastados >= r.max) throw new Error(`${p.nombre} ya gastó ${r.def.nombre} (0/${r.max}); lo recupera con un ${r.def.recarga === "corto" ? "descanso corto o largo" : "descanso largo"}.`);
  // Acción adicional: solo una por asalto en combate.
  let turno: { adicional?: string } | undefined;
  if (r.def.adicional && partida.combate) {
    partida.combate.turnos ??= {};
    const clave = Object.keys(partida.combate.turnos).find((k) => norm(k) === norm(p.nombre)) ?? p.nombre;
    turno = partida.combate.turnos[clave] ??= {};
    if (turno.adicional) throw new Error(`${p.nombre} ya usó su acción adicional este asalto (${turno.adicional}): ${r.def.nombre} es una acción adicional.`);
  }
  const extra = d.conObjetivo?.(p, r.def.nombre, d.objetivo, d.objetivos, d.opcion);
  const efecto = extra ?? r.def.efecto(p, partida);
  if (turno) turno.adicional = r.def.nombre; // si falla (p. ej. ya está en furia), no se gasta el uso
  (p.gastados ??= {})[r.def.nombre] = r.gastados + 1;
  return `${efecto} Quedan ${r.max - r.gastados - 1}/${r.max}.`;
}

export function descanso(partida: Partida, d: { tipo: "corto" | "largo"; quienes?: string[] }): string {
  const pjs = d.quienes?.length ? d.quienes.map((q) => personaje(partida, q)) : Object.values(partida.personajes).filter((p) => !p.condiciones.includes("muerto"));
  if (!pjs.length) throw new Error("No hay personajes que descansen.");
  limpiarEstados(partida, { descanso: pjs.map((p) => p.nombre) }); // los estados por tipo de daño (también corroído) acaban al descansar
  const horas = d.tipo === "corto" ? 1 : 8;
  if (partida.reloj) partida.reloj.segundos += horas * 3600;
  const lineas: string[] = [];
  for (const g of ALDESCANSAR_GRUPO) lineas.push(...g(partida, pjs, d.tipo)); // antes de que el descanso devuelva la voz o el aliento: canta quien podía cantar al sentarse
  for (const p of pjs) {
    if (p.pv <= 0) { lineas.push(`${p.nombre}: está a 0 PV; no descansa (necesita ser estabilizado y atendido).`); continue; }
    const rec = recursosDe(p).filter((x) => d.tipo === "largo" || x.def.recarga === "corto");
    for (const x of rec) if (x.gastados) delete p.gastados![x.def.nombre];
    for (const g of ALDESCANSAR) g(p, d.tipo);
    descansarMagia(p, 0, "normal"); // el calor y el aliento bajan con la calma
    if (d.tipo === "largo") { const ag = recuperarAgotamiento(partida, p); if (ag) lineas.push(ag); }
    lineas.push(`${p.nombre}: ${rec.filter((x) => x.gastados).map((x) => x.def.nombre).join(", ") || "sin usos que recuperar"} recuperado${rec.some((x) => x.gastados) ? "s" : ""}; calor y aliento a cero.`);
  }
  return `Descanso ${d.tipo} (${horas} h${partida.reloj ? ", el reloj avanza" : ""}). No cura heridas ni PV por sí solo (salvo la Canción de descanso de un Cantor): para la convalecencia usa pasar_tiempo.\n${lineas.join("\n")}`;
}

export const REGLAS_RECURSOS = `## Rasgos con usos limitados y descansos
- Los rasgos de clase con usos (Segundo aliento y Acción súbita del Mercenario…) los lleva el programa: se gastan con usar_recurso (en la ficha verás «Usos: … 1/1») y se recuperan con descanso (corto: 1 hora; largo: 8 horas). No los apliques ni los cuentes tú. Segundo aliento y Acción súbita son acciones adicionales.
- Un descanso no cura heridas ni devuelve PV: eso sigue siendo pasar_tiempo y tratar_herida.`;
