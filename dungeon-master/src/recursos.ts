// Rasgos de clase con usos limitados (Segundo aliento, Acción súbita…): el programa lleva cuántos usos quedan y
// los recupera con los descansos. El descanso corto dura una hora; el largo, ocho. El LARGO devuelve todos los PV y la mitad de los dados de golpe;
// en el CORTO se gastan dados de golpe (dadosgolpe.ts). Ninguno detiene una hemorragia ni cura heridas de lectura; el reposo por días es pasar_tiempo.
import { errorNegado } from "./negador_base.js";
import { INDOMITO, usarIndomito, usosIndomito, usosSubita } from "./indomito_base.js";
import { resolverPrueba } from "./pruebas.js";
import { R_FORMA } from "./forma_base.js";
import { nvl } from "./niveles.js";
import { tirar } from "./dados.js";
import type { Partida, Personaje } from "./estado.js";
import { descansar as descansarMagia } from "./magia.js";
import { efectos } from "./condiciones.js";
import { recuperarAgotamiento } from "./sustento.js";
import { caraDeGolpe, dadosDelLargo, dgRestantes, gastarDados, recuperarDados } from "./dadosgolpe.js";
import { selloDe } from "./segador_base.js";
import { agregarCondicion } from "./condiciones.js";
import { limpiarEstados } from "./estados_base.js";
import { cerrarLoPasado } from "./pasado.js";
import { ALCANCE_PULSO, NIVEL_PULSO, objetivosPulso, subespecieDe, USO_AGUIJON, USO_DESCARGA, USO_DESTELLO, USO_PULSO, usosPulso } from "./subespecies.js";
import { USO_ALIENTO } from "./draconiano.js";
import { USO_BRASA_CORTA } from "./razas_buffs.js";
import { bonoFuriaLuna, curaLamerFija, DADO_LAMER, NOMBRE_FURIA_LUNA, NOMBRE_LAMER, RAZA_VARG, reglasRazasNuevas, usosFuriaLuna } from "./razas_reglas.js";
import { cortarHemorragia, sangra } from "./heridas.js";
import { recuperarFuerza } from "./fuerza_base.js";
import { mod, valor } from "./reglas.js";
import { ecoVoto, tributoVoto } from "./votos_base.js";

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
  /** Lo gasta el motor al usarlo en su sitio (atacar): usar_recurso no lo gasta. */
  automatico?: string;
  /** Varios rasgos que comparten la misma reserva de usos (Llamar del Druida): el nombre del grupo en lugar del propio. */
  grupo?: string;
  /** Sin reserva propia: el gancho del rasgo gasta espacios de conjuro (Llamar del Druida); no cuenta usos ni se muestra en «Usos». */
  gastaEspacios?: boolean;
}

// Otros módulos (furia.ts) añaden aquí los suyos al cargarse, para no crear ciclos de importación.
/** Ganchos de otros módulos al descansar (p. ej. rellenar la reserva de imposición de manos). */
/** Ganchos del descanso que miran a todo el grupo a la vez (la Canción de descanso del Cantor): devuelven líneas para el DM. */
export const ALDESCANSAR_GRUPO: ((partida: Partida, descansan: Personaje[], tipo: "corto" | "largo") => string[])[] = [];
export const ALDESCANSAR: ((p: Personaje, tipo: "corto" | "largo") => void)[] = [];
/** Rasgos con usos que dependen de algo del personaje (la subclase del Flagelante): cada gancho devuelve los que tiene ahora (con `desde: 1`; ya filtrados por nivel). */
export const RECURSOS_DINAMICOS: ((p: Personaje) => DefRecurso[])[] = [];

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
        const max = p.pv_max;
        const antes = p.pv;
        p.pv = Math.min(max, p.pv + t.total + p.nivel);
        return `Segundo aliento: 1d10 [${t.total}] + nivel ${p.nivel} → recupera ${p.pv - antes} PV (${p.pv}/${max}). Es una acción adicional y no detiene hemorragias.`;
      },
    },
    {
      nombre: "Acción súbita",
      desde: 2,
      max: usosSubita,
      recarga: "corto",
      efecto: (p, partida) => {
        const turnos = partida?.combate?.turnos;
        if (turnos) { const k = Object.keys(turnos).find((x) => norm(x) === norm(p.nombre)) ?? p.nombre; if (turnos[k]?.subita) throw new Error(`${p.nombre} ya usó Acción súbita en este turno: solo una por turno.`); (turnos[k] ??= {}).subita = true; }
        return `${p.nombre} se lanza a la acción: puede hacer UNA acción más en este turno (además de su acción normal). No concede un segundo ataque adicional si su rasgo de Ataque adicional no lo permite.`;
      },
    },
  ],
};

/** Aliento de ácido del Draconiano: 1 por descanso corto, desde el nivel 1 (BALANCE §24). Lo resuelve `usar_recurso` con `objetivos` (estados.ts: alientoDeAcido). */
const ALIENTO_ACIDO: DefRecurso = { nombre: USO_ALIENTO, desde: 1, max: () => 1, recarga: "corto", efecto: (p) => `${p.nombre} toma aire y expulsa ácido. Di a quiénes alcanza con usar_recurso {recurso: «${USO_ALIENTO}», objetivos: [...]}.` };
/** Rasgos del Varg con las reglas nuevas (`reglas_razas`): la Furia de la luna escala (+2/+3/+4; 2 usos desde el nivel 5) y Lamer heridas (acción adicional, 1 por descanso corto). Sustituyen a los de siempre. */
const RECURSOS_VARG_NUEVO: DefRecurso[] = [
  {
    nombre: NOMBRE_FURIA_LUNA, desde: 1, max: (p) => usosFuriaLuna(p), recarga: "largo",
    efecto: (p) => { p.luna = 10; return `${p.nombre} aúlla a la luna: +${bonoFuriaLuna(p)} al daño de sus ataques cuerpo a cuerpo durante 1 minuto (10 asaltos). El programa lo aplica solo.`; },
  },
  {
    nombre: NOMBRE_LAMER, desde: 1, max: () => 1, recarga: "corto", adicional: true,
    efecto: (p) => {
      const sangraba = sangra(p);
      if (p.pv >= p.pv_max && !sangraba) throw new Error(`${p.nombre} no tiene heridas que lamer (todos sus PV y sin hemorragia): no se gasta el uso.`);
      const t = tirar(DADO_LAMER), fija = curaLamerFija(p, mod(valor(p, "con")));
      const cura = Math.max(1, t.total + fija), antes = p.pv;
      p.pv = Math.min(p.pv_max, p.pv + cura);
      const cerrada = sangraba && cortarHemorragia(p);
      return `🐺 ${p.nombre} lame sus heridas: ${DADO_LAMER} [${t.total}] ${fija >= 0 ? "+" : "−"} ${Math.abs(fija)} (CON y mitad del nivel) → recupera ${p.pv - antes} PV (${p.pv}/${p.pv_max})${cerrada ? " y su hemorragia se cierra" : ""}. Es una acción adicional (1 por descanso corto).`;
    },
  },
];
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
    nombre: USO_BRASA_CORTA, desde: 1, max: () => 1, recarga: "corto",
    efecto: (p) => `${p.nombre} reúne la brasa (uso de descanso corto): cauteriza con la mano la hemorragia de un aliado, o la suya, sin daño adicional (objetivo en usar_recurso).`,
  }, {
    nombre: "Brasa interior", desde: 1, max: () => 1, recarga: "largo",
    efecto: (p) => `${p.nombre} reúne la brasa: cauteriza una hemorragia con la mano sin sufrir daño (objetivo en usar_recurso).`,
  }],
};
/** Rasgos de subespecie del Tritón con usos por descanso corto (por id de subespecie). Aguijón y Descarga los gasta el motor al impactar con atacar; el Destello se usa aquí. */
export const RECURSOS_SUBESPECIE: Record<string, DefRecurso[]> = {
  raya: [{ nombre: USO_AGUIJON, desde: 1, max: () => 1, recarga: "corto", automatico: "atacar {arma: «Aguijón de cola»}", efecto: (p) => `${p.nombre} alza la cola. No hace falta gastarlo aquí: ataca con atacar {arma: «Aguijón de cola»}; el programa gasta el uso al impactar, tira 1d4 + FUE de veneno y la salvación de CON del envenenado.` }],
  anguila: [{ nombre: USO_DESCARGA, desde: 1, max: () => 1, recarga: "corto", automatico: "atacar {rasgo: «descarga»}", efecto: (p) => `${p.nombre} carga la piel. No hace falta gastarlo aquí: en un ataque cuerpo a cuerpo usa atacar {rasgo: «descarga»}; el programa gasta el uso al impactar y suma 1d6 eléctrico con la salvación de CON (ralentizado; paralizado si falla por 5 o más).` }],
  orca: [{ nombre: USO_PULSO, desde: NIVEL_PULSO, max: (p) => usosPulso(p.nivel), recarga: "corto", efecto: (p) => `${p.nombre} lanza un pulso de ecolocalización. Di a quiénes alcanza (a ${ALCANCE_PULSO} m, hasta ${objetivosPulso(p.nivel)}) con usar_recurso {recurso: «${USO_PULSO}», objetivos: [...]}.` }],
  pez_linterna: [{ nombre: USO_DESTELLO, desde: 1, max: () => 1, recarga: "corto", efecto: (p) => `${p.nombre} enciende el bulbo de la frente de golpe (acción o reacción).` }],
};

ALDESCANSAR.push((p, tipo) => { if (tipo === "largo") { const a = p.condiciones.indexOf("apagado"); if (a >= 0) p.condiciones.splice(a, 1); } });
ALDESCANSAR.push((p) => { delete p.luna; const i = p.condiciones.indexOf("andar de araña"); if (i >= 0) p.condiciones.splice(i, 1); });

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

const ALIENTO_LEYENDA: DefRecurso = {
  nombre: "Aliento de leyenda",
  desde: 1,
  max: () => 1,
  recarga: "largo",
  efecto: (p) => `${p.nombre} invoca su leyenda: la tirada de ataque, prueba o salvación que acaba de fallar cuenta como ÉXITO (en un ataque, como un impacto normal). Narra cómo su nombre pesa.`,
};

/** Indómito: lo resuelve usarRecurso (repite la tirada fallada o queda preparado) y cuenta sus propios usos. */
const RECURSO_INDOMITO: DefRecurso = { nombre: INDOMITO, desde: 1, max: usosIndomito, recarga: "largo", efecto: () => "" };
export function recursosDe(p: Personaje): { def: DefRecurso; max: number; gastados: number }[] {
  return [...(RECURSOS_CLASE[p.clase] ?? []), ...(usosIndomito(p) ? [RECURSO_INDOMITO] : []), ...((p.raza === RAZA_VARG && reglasRazasNuevas(p) ? RECURSOS_VARG_NUEVO : RECURSOS_RAZA[p.raza]) ?? []), ...(RECURSOS_SUBESPECIE[subespecieDe(p)?.id ?? ""] ?? []), ...RECURSOS_DINAMICOS.flatMap((f) => f(p)), ...(p.leyenda?.coronada ? [ALIENTO_LEYENDA] : [])]
    .filter((d) => p.nivel >= nvl(d.desde) && !(p.sin_furia && d.nombre === "Furia"))
    .map((def) => ({ def, max: def.max(p), gastados: Math.min(def.max(p), p.gastados?.[def.grupo ?? def.nombre] ?? 0) }));
}

const esDeRaza = (p: Personaje, d: DefRecurso): boolean => [...RECURSOS_VARG_NUEVO, ...(RECURSOS_RAZA[p.raza] ?? []), ...(RECURSOS_SUBESPECIE[subespecieDe(p)?.id ?? ""] ?? [])].includes(d);

export function textoRecursos(p: Personaje): string {
  const r = recursosDe(p);
  if (!r.length) return "";
  return `  Usos: ${r.filter((x) => !x.def.gastaEspacios).map((x) => `${x.def.nombre} ${x.max - x.gastados}/${x.max} (${x.def.recarga === "corto" ? "descanso corto" : "descanso largo"}${x.def === RECURSO_INDOMITO && p.indomito_listo ? "; PREPARADO" : ""})${selloDe(p.sellos, x.def.nombre) ? " 🔒 SELLADO" : ""}`).join(" · ")}`;
}

/** Lo que viene de los dioses (se apaga en la Sala Sin Cielo o al toque de la Primera Mano). */
export const esDivino = (p: Personaje): boolean => p.clase === "Caballero Juramentado" || p.clase === "Segador";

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
    if (d.recurso && norm(INDOMITO).includes(norm(d.recurso)) && p.indomito_listo) { delete p.indomito_listo; return `${p.nombre} guarda ${INDOMITO}: ya no está preparado (sin gastar).`; }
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
  if (p.negado && !esDeRaza(p, r.def) && r.def !== ALIENTO_LEYENDA) throw errorNegado(p, `${r.def.nombre} no responde`);
  if (r.def === RECURSO_INDOMITO) { // no es una acción: vale también aturdido o paralizado
    if (r.gastados >= r.max) throw new Error(`${p.nombre} ya gastó ${INDOMITO} (0/${r.max}); lo recupera con un descanso largo.`);
    return usarIndomito(partida, p, (datos) => resolverPrueba(partida, datos));
  }
  if (efectos(p.condiciones).incapacitado) throw new Error(`${p.nombre} está incapacitado: no puede usar ${r.def.nombre}.`);
  if (p.forma && r.def.nombre !== R_FORMA) throw new Error(`${p.nombre} es ${p.forma.nombre.toLowerCase()}: transformado no usa ${r.def.nombre}.`);
  if ((p.en_sala || p.condiciones.includes("apagado")) && esDivino(p)) throw new Error(`${r.def.nombre} de ${p.nombre} no responde: ${p.en_sala ? "en la Sala Sin Cielo no hay magia divina" : "la Primera Mano le apagó lo divino (hasta un descanso largo)"}.`);
  if (r.def.automatico) throw new Error(`${r.def.nombre} no se gasta con usar_recurso: el programa lo gasta solo al usarlo con ${r.def.automatico}.`);
  if (!r.def.gastaEspacios && r.gastados >= r.max) throw new Error(`${p.nombre} ya gastó ${r.def.nombre} (0/${r.max}); lo recupera con un ${r.def.recarga === "corto" ? "descanso corto o largo" : "descanso largo"}.`);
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
  if (r.def.gastaEspacios) return efecto; // ya gastó los espacios de conjuro en el gancho
  (p.gastados ??= {})[r.def.grupo ?? r.def.nombre] = r.gastados + 1;
  return `${efecto} Quedan ${r.max - r.gastados - 1}/${r.max}.`;
}

export function descanso(partida: Partida, d: { tipo: "corto" | "largo"; quienes?: string[]; /** Solo en el corto: dados de golpe que gasta cada personaje. */ dados?: { quien: string; cantidad: number }[] }): string {
  const pjs = d.quienes?.length ? d.quienes.map((q) => personaje(partida, q)) : Object.values(partida.personajes).filter((p) => !p.condiciones.includes("muerto"));
  if (!pjs.length) throw new Error("No hay personajes que descansen.");
  limpiarEstados(partida, { descanso: pjs.map((p) => p.nombre) }); // los estados por tipo de daño (también corroído) acaban al descansar
  if (d.dados?.length && d.tipo !== "corto") throw new Error("Los dados de golpe se gastan en un descanso CORTO (el largo devuelve todos los PV).");
  const gasto = (d.dados ?? []).map((x) => ({ p: personaje(partida, x.quien), n: x.cantidad }));
  for (const g of gasto) if (!pjs.includes(g.p)) throw new Error(`${g.p.nombre} no participa en este descanso: no puede gastar dados de golpe.`);
  const horas = d.tipo === "corto" ? 1 : 8;
  if (partida.reloj) partida.reloj.segundos += horas * 3600;
  const lineas: string[] = [];
  for (const g of ALDESCANSAR_GRUPO) lineas.push(...g(partida, pjs, d.tipo)); // antes de que el descanso devuelva la voz o el aliento: canta quien podía cantar al sentarse
  for (const p of pjs) {
    if (p.pv <= 0) { lineas.push(`${p.nombre}: está a 0 PV; no descansa (necesita ser estabilizado y atendido).`); continue; }
    const rec = recursosDe(p).filter((x) => d.tipo === "largo" || x.def.recarga === "corto");
    for (const x of rec) if (x.gastados) delete p.gastados![x.def.grupo ?? x.def.nombre];
    for (const g of ALDESCANSAR) g(p, d.tipo);
    descansarMagia(p, 0, "normal"); // el calor y el aliento bajan con la calma
    recuperarFuerza(p, d.tipo); // Fuerza mermada (docs/FUERZA.md); sangrando, nada
    lineas.push(...cerrarLoPasado(partida, p, d.tipo === "largo"));
    if (d.tipo === "largo") {
      if (partida.reloj) p.largo_dia = Math.floor(partida.reloj.segundos / 86400);
      if (sangra(p)) lineas.push(`${p.nombre}: sangra; un descanso no detiene la hemorragia (detener_hemorragia primero): no recupera PV ni dados de golpe.`);
      else {
        const antes = p.pv;
        p.pv = p.pv_max;
        const dg = recuperarDados(p, dadosDelLargo(p));
        lineas.push(`${p.nombre}: descanso largo → +${p.pv - antes} PV (${p.pv}/${p.pv_max})${dg ? ` y recupera ${dg} dado(s) de golpe` : ""}.`);
        const tr = tributoVoto(p); // voto de Sangre: el tributo se cobra al empezar el día
        if (tr) { p.pv = Math.max(1, p.pv - tr); lineas.push(`⛓ Voto de Sangre: el tributo le cuesta ${tr} PV (${p.pv}/${p.pv_max}).`); }
        lineas.push(...ecoVoto(p, { tipo: "descanso", largo: true }));
      }
      const ag = recuperarAgotamiento(partida, p); if (ag) lineas.push(ag);
    }
    lineas.push(`${p.nombre}: ${rec.filter((x) => x.gastados).map((x) => x.def.nombre).join(", ") || "sin usos que recuperar"} recuperado${rec.some((x) => x.gastados) ? "s" : ""}; calor y aliento a cero.`);
  }
  for (const g of gasto) {
    if (sangra(g.p)) { lineas.push(`${g.p.nombre}: sangra; no gasta dados de golpe hasta detener la hemorragia.`); continue; }
    lineas.push(`🎲 ${gastarDados(g.p, g.n)}`); // se gastan tras la Canción de descanso; ambos respetan pv_max
  }
  // Partida real: descansaron una hora heridos, el DM no pasó dados y nadie recuperó nada, aunque el aviso decía que se gastaban.
  if (d.tipo === "corto" && !gasto.length) {
    const pueden = pjs.filter((p) => p.pv > 0 && p.pv < p.pv_max && dgRestantes(p) > 0 && !sangra(p));
    if (pueden.length) lineas.push(`Nadie ha gastado dados de golpe, así que nadie recupera PV. Pueden hacerlo: ${pueden.map((p) => `${p.nombre} (${p.pv}/${p.pv_max} PV, ${dgRestantes(p)} d${caraDeGolpe(p)})`).join(", ")}. No narres curación: diles que pueden gastarlos si lo piden.`);
  }
  return `Descanso ${d.tipo} (${horas} h${partida.reloj ? ", el reloj avanza" : ""}). ${d.tipo === "largo" ? "Devuelve todos los PV y la mitad de los dados de golpe" : "Se gastan dados de golpe (dados) para curar; la Canción de descanso del Cantor se suma"}; no detiene hemorragias.\n${lineas.join("\n")}`;
}

export const REGLAS_RECURSOS = `## Rasgos con usos limitados y descansos
- Los rasgos de clase con usos (Segundo aliento y Acción súbita del Mercenario…) los lleva el programa: se gastan con usar_recurso (en la ficha verás «Usos: … 1/1») y se recuperan con descanso (corto: 1 hora; largo: 8 horas). No los apliques ni los cuentes tú. Segundo aliento y Acción súbita son acciones adicionales.
- Descanso largo: todos los PV y la mitad de los dados de golpe; corto: dados de golpe a petición (descanso {dados}). Detalle: consultar_reglas descansos.`;

/** Detalle de los descansos (consultar_reglas {tema: «descansos»}); en el prompt fijo solo va una línea. */
export const REGLAS_DESCANSOS = `## Descansos, dados de golpe y curación (PHB 2014)
- Dados de golpe: uno por nivel, del dado de la clase (ficha: «Dados de golpe: n/N»). Solo personajes jugadores; los PNJ y las criaturas los lleva el DM (sin dados de golpe). Una partida antigua sin el campo tiene todos.
- DESCANSO LARGO (descanso {tipo: largo}, 8 h): todos los PV, la mitad de los dados de golpe totales (mínimo 1) y los usos de rasgos; el agotamiento baja un nivel solo si comió y bebió en el último día. A 0 PV no descansa (estabilízalo antes). Con una hemorragia sin detener no cura ni recupera dados: detener_hemorragia primero.
- DESCANSO CORTO (descanso {tipo: corto, dados: [{quien, cantidad}]}, 1 h): cada jugador decide cuántos dados gasta; el programa tira cada uno (dado de clase + mod. CON, mínimo 1 por dado), suma los PV sin pasar de pv_max y no gasta un dado si ya está al máximo. Pide los dados solo si el jugador los pide. No se gastan en combate ni en el largo.
- Conviven así: la Canción de descanso del Cantor es del descanso corto y va antes que los dados (se suma; ambas respetan el tope: la Canción, la mitad de los PV máximos; los dados, pv_max). Viales, Esencia Clara, imposición de manos, la curación pasiva del Flagelante (Sangre ajena, runas) y los hechizos de curar siguen igual y también se topan en pv_max.
- Reposo por días: pasar_tiempo sigue siendo la convalecencia de varios días (nivel + mod. CON por día; mitad en precario; ×2 en enfermería; nada en esfuerzo). El día en que hubo un descanso largo completo no cura otra vez; con reposo o enfermería cada día devuelve además la mitad de los dados (mín. 1). Quien sangra sigue muriendo con pasar_tiempo.`;
