// Los demonios (docs/DEMONIOS.md): reliquias que mienten, poseídos, la Máscara, los señores del Coro, el exorcismo y la forma demoníaca del Apóstol.
// Todo por `usar_recurso {recurso: "Demonios", opcion, objetivo, demonio: {...}}` (sin herramientas nuevas) y solo con `reglas_demonios`.
// SECRETO DEL DM: `texto` es para el DM; `aviso` lo ven los jugadores y solo lleva lo que ven en escena.
import type { Partida, Personaje } from "./estado.js";
import { aparecer, devolverRobos, type Criatura, type EstadoJefe } from "./bestiario.js";
import { puedeActuar, turnoDe } from "./combate.js";
import { agregarCondicion } from "./condiciones.js";
import { ataquesPorAccion } from "./rasgos.js";
import { resolverPrueba } from "./pruebas.js";
import { anotarSuceso } from "./repaso.js";
import { salvacion } from "./reglas.js";
import { claseReal } from "./negador_base.js";
import { pagarDeuda } from "./segador.js";
import type { Tierra } from "./mapa.js";
import {
  CARGOS, CORO, DANO_APOSTOL, ES_APOSTOL, PISTAS, REGENERA_APOSTOL, cargoDe, demoniosVacio, diaDe, enFormaDemoniaca, mismo, nombreVerdadero, reglasDemonios, senor, tierraDelGrupo,
  type Cargo, type ClaseMascara, type EstadoDemonios, type Exorcismo, type Huesped, type Larva, type Mascara, type SenorCoro,
} from "./demonios_base.js";

export interface ExtraDemonio { prueba?: string; como?: string; ante?: string; nombre?: string; grupo?: number }
export interface DatosDemonio { quien: string; recurso?: string; opcion?: string; objetivo?: string; demonio?: ExtraDemonio }
interface Salida { texto: string; aviso: string | null }

export const esAccionDeDemonios = (r: string | undefined): boolean => /^\s*(los )?demonios?\b/i.test(r ?? "");
export const esFormaDemoniaca = (r: string | undefined): boolean => /^\s*forma (demon[ií]aca|de ap[oó]stol)/i.test(r ?? "");

// Los sorteos son secretos y no gastan los dados de la mesa.
const azar = (n: number) => Math.floor(Math.random() * n);
const uno = <T>(l: readonly T[]): T => l[azar(l.length)]!;
const entre = (a: number, b: number) => a + azar(b - a + 1);
const vivos = (p: Partida) => Object.values(p.personajes).filter((x) => !x.condiciones.includes("muerto"));
const nivelGrupo = (p: Partida) => { const l = vivos(p); return l.length ? Math.round(l.reduce((s, x) => s + x.nivel, 0) / l.length) : 1; };
export const demoniosDe = (p: Partida): EstadoDemonios => (p.demonios ??= demoniosVacio());

export const NIVEL_MASCARA = 3, NIVEL_CORO = 13, ALMAS_PLENA = 7;
const DIAS_ENTRE = { larva: 12, huesped: 10 } as const;
const CD_EXORCISMO = 14, PRUEBAS = ["nombre", "sal", "vinculo"] as const;

function pj(partida: Partida, nombre: string | undefined): Personaje {
  const p = Object.values(partida.personajes).find((x) => mismo(x.nombre, nombre ?? "") || (!!x.jugador && mismo(x.jugador, nombre ?? "")));
  if (!p) throw new Error(`No hay ningún personaje llamado «${nombre ?? ""}».`);
  return p;
}
function capaz(p: Personaje): void {
  const no = puedeActuar({ tipo: "pj", nombre: p.nombre, p });
  if (no) throw new Error(`${no}.`);
}
/** En combate, cuesta toda la acción. */
function gastarAccion(partida: Partida, p: Personaje): void {
  capaz(p);
  if (!partida.combate) return;
  const t = turnoDe(partida, p.nombre), por = ataquesPorAccion(p), max = por * (t.subita ? 2 : 1);
  if ((t.ataques ?? 0) > max - por) throw new Error(`${p.nombre} ya gastó su acción este asalto.`);
  t.ataques = (t.ataques ?? 0) + por;
}

// ---------------------------------------------------------------- fichas

const DEFENSAS = { resistencias: [{ tipo: "necrótico" as const }, { tipo: "frío" as const }], inmunidades: [{ tipo: "veneno" as const }], vulnerabilidades: [{ tipo: "radiante" as const }], inmunidadesCondicion: ["asustado" as const, "envenenado" as const] };
const CA_NOMBRE = 2;
const RASGO_NOMBRE = "Nombre verdadero: si alguien lo pronuncia (usar_recurso Demonios, opcion nombrar), pierde sus resistencias, su regeneración y 2 de CA hasta el final del combate";
const RASGO_REGENERA = (n: number) => `Regeneración ${n} por asalto salvo fuego o armas de plata (la aplica el programa)`;

const larvaCriatura = (l: Larva, nivel: number): Criatura => ({
  nombre: "Larva de reliquia", demonio: `larva:${l.id}`, categoria: "monstruo", peligro: 2, region: "Dentro de una reliquia falsa", ...DEFENSAS,
  descripcion: "Algo pálido y sin huesos que se desenrolla de un relicario demasiado pequeño para contenerlo. Tiene la voz con la que uno reza.",
  ca: 14, pv: `${7 + Math.min(4, l.favores)}d8+${14 + nivel}`, velocidad: "12 m (repta por paredes)", atributos: "FUE 10 DES 18 CON 14 INT 12 SAB 14 CAR 17",
  ataques: ["Zarcillos: +6, 2d8+3 necrótico"],
  rasgos: ["Cada favor que concedió la engordó (ya está en sus PV)", "Al morir devuelve lo que cobró"],
  habilidades: [{ nombre: "Un último favor", descripcion: "Le promete a uno lo que más quiere, al oído.", salvacion: "sab", cd: 13, condicion: "hechizado (hasta el fin de su siguiente turno)", recarga: 5 }],
});
const huespedCriatura = (h: Exorcismo & { nombre: string }, n: number): Criatura => ({
  nombre: "Huésped", demonio: `huesped:${h.nombre}`, categoria: "monstruo", peligro: 3, region: "Dentro de una persona", ...DEFENSAS,
  descripcion: "La persona que conocías, con las articulaciones dobladas al revés y otra cara empujando desde debajo de la suya.",
  ca: n < 5 ? 14 : 15, pv: `${Math.min(14, 4 + n)}d10+${Math.min(36, 6 + 3 * n)}`, velocidad: "12 m", atributos: "FUE 18 DES 16 CON 16 INT 13 SAB 13 CAR 18",
  ataques: [n < 5 ? "Garras (x2): +5, 1d8+3 cortante" : "Garras (x2): +7, 2d8+4 cortante"],
  rasgos: [RASGO_NOMBRE, "Si muere sin exorcismo, muere también la persona que lo lleva dentro"],
  habilidades: [{ nombre: "Voz de la casa", descripcion: "Habla con la voz de alguien a quien el objetivo quiere y le pide que pare.", salvacion: "sab", cd: 14, condicion: "aturdido (hasta el fin de su siguiente turno)", recarga: 6 }],
});

/** PV por jugador y nivel de los dos jefes (BALANCE §64). */
export const AJUSTE_DEMONIOS = { mascara: { base: 4, porNivel: 6, trio: 1, grupo: 1.1 }, coro: { base: 20, porNivel: 7, trio: 1, grupo: 1.1 }, porAlma: 0.04 };
const pvDe = (a: { base: number; porNivel: number; trio: number; grupo: number }, g: number, n: number, f = 1) => String(Math.round(g * (a.base + a.porNivel * n) * (g >= 4 ? a.grupo : a.trio) * f));
const acotar = (g: number) => Math.max(1, Math.min(6, Math.round(g)));
/** La Máscara sin máscara, medida para el grupo; cada alma la hace más fuerte. */
export function mascaraCriatura(m: Mascara, grupo: number, nivel: number): Criatura {
  const g = acotar(grupo), n = Math.max(NIVEL_MASCARA, nivel), apostol = m.clase === "apostol", almas = Math.min(ALMAS_PLENA, m.almas);
  const bono = 5 + Math.ceil(n / 3), cd = 12 + Math.floor(n / 4), dados = n >= 9 ? 3 : n >= 5 ? 2 : 1, regen = n >= 9 ? 10 : 5;
  return {
    nombre: apostol ? "Apóstol entronizado" : "Demonio entronizado", demonio: "mascara", categoria: "jefe", peligro: n >= 15 ? 5 : n >= 7 ? 4 : 3, region: "En el lugar más alto de la mesa", ...DEFENSAS, regenera: regen,
    descripcion: apostol ? "El cargo le queda pequeño en un segundo: la ropa se rasga y sale carne, asta y dientes del tamaño de una casa. Sigue hablando con su voz de siempre." : "Se quita la cara como quien se quita un guante. Debajo hay otras, las de todos los que se ha comido, y todas abren los ojos.",
    ca: 14 + Math.floor(n / 4), pv: pvDe(AJUSTE_DEMONIOS.mascara, g, n, 1 + almas * AJUSTE_DEMONIOS.porAlma), velocidad: "12 m", atributos: "FUE 20 DES 14 CON 20 INT 17 SAB 15 CAR 20",
    ataques: [`${apostol ? "Zarpa" : "Mano de muchas manos"} (x${g <= 2 ? 1 : g === 3 || n < 5 ? 2 : 3}): +${bono}, ${dados}d8+${Math.ceil(n / 3) + (n >= 13 ? (g >= 4 ? 3 : 4) : 1)} ${apostol ? "cortante" : "necrótico"}`],
    rasgos: [RASGO_REGENERA(regen), RASGO_NOMBRE, `Almas devoradas: ${m.almas} (ya están en sus PV; un Segador puede arrancárselas: opcion segar)`, ...(apostol ? ["La marca del sacrificio sangra en su presencia"] : [])],
    habilidades: [
      { nombre: "Coro de devorados", descripcion: "Todos los que se comió gritan a la vez (hasta 9 m).", salvacion: "sab", cd, dano: `${dados}d8`, tipo_dano: "psíquico", mitad_si_exito: true, recarga: 5 },
      { nombre: "Orden de quien manda", descripcion: "Le da una orden a uno con toda la autoridad del cargo.", salvacion: "sab", cd, condicion: "hechizado (hasta el fin de su siguiente turno)", recarga: 6 },
    ],
    botin: "El sello de su cargo, sus cuentas (con los nombres de los que faltan) y lo que escondía bajo llave.",
  };
}
const PODER: Record<SenorCoro["id"], (cd: number, d: number) => Criatura["habilidades"][number]> = {
  nhazar: (cd, d) => ({ nombre: "Letanía hueca", descripcion: "Reza al revés; a quien la oye (18 m) se le vacía lo que cree.", salvacion: "sab", cd, dano: `${d}d8`, tipo_dano: "psíquico", mitad_si_exito: true, condicion: "asustado (hasta el fin de su siguiente turno)", recarga: 5 }),
  velith: (cd) => ({ nombre: "La cara que echas de menos", descripcion: "Es alguien a quien uno de ellos perdió, y le pide que no pelee.", salvacion: "sab", cd, condicion: "hechizado (hasta el fin de su siguiente turno)", recarga: 4 }),
  orgoth: (cd, d) => ({ nombre: "Abrir el vientre", descripcion: "Se abre y todo lo cercano (9 m) cae hacia dentro.", salvacion: "con", cd, dano: `${d}d10`, tipo_dano: "necrótico", mitad_si_exito: true, sangrante: true, recarga: 5 }),
  tharn: (cd, d) => ({ nombre: "Leer la cuenta", descripcion: "Lee en voz alta lo que uno debe (un objetivo) y lo cobra.", salvacion: "car", cd, dano: `${d + 3}d10`, tipo_dano: "necrótico", mitad_si_exito: true, recarga: 5 }),
};
export function senorCriatura(s: SenorCoro, grupo: number, nivel: number): Criatura {
  const g = acotar(grupo), n = Math.max(NIVEL_CORO, nivel), cd = n >= 17 ? 19 : 17, regen = s.id === "orgoth" ? 15 : 10, f = s.id === "velith" ? 1.25 : s.id === "tharn" ? (g >= 4 ? 1.15 : 1.08) : s.id === "orgoth" ? 0.95 : 1;
  return {
    nombre: s.nombre, demonio: `coro:${s.id}`, categoria: "jefe", peligro: 5, region: "Fuera del mundo, y donde se abra un behelit", ...DEFENSAS, regenera: regen, descripcion: s.descripcion,
    ca: n >= 17 ? 20 : 19, pv: pvDe(AJUSTE_DEMONIOS.coro, g, n, f), velocidad: "15 m", atributos: "FUE 24 DES 16 CON 24 INT 22 SAB 20 CAR 26",
    ataques: [`Lo que tiene por manos (x${(g <= 3 ? 2 : 3) + (s.id === "velith" ? 1 : 0)}): +${n >= 17 ? 13 : 11}, 2d8+${n >= 17 && s.id !== "velith" ? 10 : 8} necrótico`],
    rasgos: [RASGO_REGENERA(regen), RASGO_NOMBRE, "Resistencia legendaria (2/día)", "Si cae, su asiento en el Coro queda vacío y los behelits despiertan peor"],
    habilidades: [PODER[s.id](cd, 3), { nombre: "El peso del Coro", descripcion: "Los otros asientos miran a la vez (todos).", salvacion: "car", cd: cd - 2, condicion: "derribado", recarga: 6 }],
    botin: "Un fragmento de su asiento: hueso de dios, tibio.",
  };
}

// ---------------------------------------------------------------- la Máscara

export function sortearMascara(partida: Partida): Mascara {
  const d = demoniosDe(partida), aqui = tierraDelGrupo(partida) ?? "Velmora";
  const tierra = uno<Tierra>([aqui, aqui, aqui, "Velmora", "Califato", "Skandia"]);
  const libres = CARGOS[tierra].filter((c) => !d.usados?.includes(c.id));
  const c: Cargo = uno(libres.length ? libres : CARGOS[tierra]);
  (d.usados ??= []).push(c.id);
  const nombre = uno(c.nombres.filter((n) => !partida.pnjs?.[n] && !almas(d, n)).length ? c.nombres.filter((n) => !partida.pnjs?.[n] && !almas(d, n)) : c.nombres);
  return { tierra, cargo: c.id, nombre, clase: uno<ClaseMascara>(["suplanta", "posee", "apostol"]), sirve: uno(CORO).id, verdadero: nombreVerdadero(azar), pruebas: [], fallos: 0, pistas: 0, almas: entre(1, 2), sospecha: 0 };
}
const almas = (d: EstadoDemonios, n: string) => d.almas.some((a) => mismo(a.nombre, n));
const cadaCuanto = (m: Mascara) => 7 - cargoDe(m).rango;
const QUE_ES: Record<ClaseMascara, string> = {
  suplanta: "un DEMONIO que mató a esa persona y ocupa su sitio (no hay a quién salvar)",
  posee: "un DEMONIO que POSEE a esa persona, que sigue dentro: se la puede salvar con exorcizar",
  apostol: "un APÓSTOL: es la persona de verdad, que sacrificó a los suyos con un behelit (no hay a quién salvar)",
};
const listaPistas = (m: Mascara) => PISTAS[m.clase === "apostol" ? "apostol" : "demonio"];
function fichaMascara(partida: Partida, m: Mascara): string {
  const c = cargoDe(m);
  return `### La Máscara: ${m.nombre}, ${c.cargo} (${m.tierra})${m.saciada ? " — SACIADA: ya no se esconde" : ""}
- Es ${QUE_ES[m.clase]}. Sirve a ${senor(m.sirve)!.nombre}. Nombre verdadero: ${m.verdadero} (el grupo lo sabe con la tercera pista).
- Cómo come: ${c.metodo}; lo explica con ${c.excusa}. Almas: ${m.almas}/${ALMAS_PLENA}${m.vence ? `; la siguiente, el día ${m.vence} (hoy es ${diaDe(partida)})` : ""}.
- Pistas (van ${m.pistas}/3): ${listaPistas(m).map((x, i) => `${i + 1}) ${x.dm}${i < m.pistas ? " [ya la tienen]" : ""}`).join("; ")}.
- Con las tres se desenmascara ante ${c.ante}. Tiene guardias, leyes y gente leal; sospecha ${m.sospecha}/5: con 2 compra testigos, con 3 acusa al grupo, con 4 los invita a cenar, con 5 manda matarlos.`;
}
function laMascara(d: EstadoDemonios): Mascara { if (!d.mascara) throw new Error("Ahora mismo no hay ninguna Máscara en esta partida."); return d.mascara; }

function pista(partida: Partida, d: EstadoDemonios): Salida {
  const m = laMascara(d);
  if (m.vista) throw new Error("Ya la han visto sin máscara: no hacen falta más pistas.");
  if (tierraDelGrupo(partida) && tierraDelGrupo(partida) !== m.tierra) throw new Error(`La Máscara está en ${m.tierra}: desde aquí no se le encuentran pistas.`);
  if (m.pistas >= 3) throw new Error("Ya tienen las tres pistas: falta mostrarlas ante alguien que pese (desenmascarar).");
  const x = listaPistas(m)[m.pistas++]!;
  return { texto: `Pista ${m.pistas}/3 sobre ${m.nombre}: ${x.dm}.${m.pistas === 3 ? ` Aquí sale su nombre verdadero: ${m.verdadero}. Ya se le puede desenmascarar ante ${cargoDe(m).ante}.` : ""}`, aviso: `🕯 ${x.publico}${m.pistas === 3 ? ` En un margen, un nombre que no es de nadie: ${m.verdadero}.` : ""}` };
}
/** Sale a escena con su forma. */
function surgir(partida: Partida, c: Criatura, nombre: string, parte = 1): string {
  let n = nombre;
  for (let i = 2; partida.jefes[n]; i++) n = `${nombre} ${i}`;
  const t = aparecer(partida, c, n), j = partida.jefes[n]!;
  if (parte < 1) j.pv = Math.max(1, Math.round(j.pv_max * parte));
  return `${t}${parte < 1 ? `\n(Sale debilitado por el exorcismo: ${j.pv}/${j.pv_max} PV.)` : ""}\nAbre la iniciativa si van a pelear.`;
}
const grupoDe = (partida: Partida, x: ExtraDemonio) => x.grupo ?? vivos(partida).length;
function mostrarMascara(partida: Partida, d: EstadoDemonios, x: ExtraDemonio, parte = 1): string {
  const m = laMascara(d);
  if (m.vista && Object.values(partida.jefes).some((j) => j.definicion.demonio === "mascara")) throw new Error(`${m.nombre} ya está en escena con su forma.`);
  m.vista = true;
  return surgir(partida, mascaraCriatura(m, grupoDe(partida, x), nivelGrupo(partida)), m.nombre, parte);
}
function desenmascarar(partida: Partida, d: EstadoDemonios, quien: Personaje, x: ExtraDemonio): Salida {
  const m = laMascara(d), c = cargoDe(m);
  if (m.vista) throw new Error("Ya la han visto sin máscara.");
  if (tierraDelGrupo(partida) && tierraDelGrupo(partida) !== m.tierra) throw new Error(`La Máscara está en ${m.tierra}.`);
  const sal = /sal|fuego/i.test(x.prueba ?? "");
  if (!sal && (x.ante ?? "").trim().length < 4) throw new Error(`Di ante quién la acusan (demonio: {ante}): ${c.ante}. O fuérzala con {prueba: "sal"}.`);
  if (sal) {
    if (m.pistas < 1) throw new Error("Sin una sola pista nadie le deja acercarle sal y fuego: que investiguen antes.");
    gastarAccion(partida, quien);
    const r = resolverPrueba(partida, { quien: quien.nombre, habilidad: "religion", cd: 12 + cargoDe(m).rango, ventaja: m.pistas >= 2, motivo: "obligarla a mostrarse con sal y fuego" });
    if (!r.exito) { m.sospecha = Math.min(5, m.sospecha + 1); return { texto: `${r.texto}\nAguanta el dolor sin cambiar la cara y lo convierte en un ultraje. Sospecha ${m.sospecha}/5.`, aviso: "🧂 La sal cae. No pasa nada que nadie pueda jurar haber visto." }; }
    return { texto: `${r.texto}\nLa sal le abre la piel y el fuego no lo quema: se muestra.\n${mostrarMascara(partida, d, x)}`, aviso: `🧂 La sal le humea en la piel. ${m.nombre} deja de fingir.` };
  }
  if (m.pistas < 3) {
    m.sospecha = Math.min(5, m.sospecha + 2);
    d.proscrito = { tierra: m.tierra, hasta: diaDe(partida) + 30 };
    return { texto: `Solo tienen ${m.pistas}/3 pistas: no les creen y el poderoso se hace la víctima. El grupo queda PROSCRITO en ${m.tierra} 30 días (inquisidores, guardias y cazadores salen el triple); que aparezca un cartel con su descripción. Sospecha ${m.sospecha}/5. Pueden limpiar su nombre consiguiendo las pistas que faltan.`, aviso: "⚖ Nadie les cree. Y ahora los que mandan saben sus nombres." };
  }
  delete d.proscrito;
  anotarSuceso(partida, `${m.nombre} queda al descubierto ante ${x.ante}`);
  return { texto: `Con las tres pruebas delante de ${x.ante}, ya no puede negarlo: los suyos dudan, los guardias no obedecen.\n${mostrarMascara(partida, d, x)}`, aviso: `🎭 ${m.nombre} se queda sin palabras. Después, sin cara.` };
}

// ---------------------------------------------------------------- reliquias que mienten

const RELIQUIAS = ["Falange de santa envuelta en seda", "Lágrima de Ka'i en un relicario de cobre", "Astilla del trono vacío", "Diente de mártir engastado en plata vieja", "Vela que no se acaba", "Medallón con un ojo que parece húmedo"];
const DIA_LIBRE = (p: Partida, ultimo: number | undefined, dias: number) => ultimo === undefined || diaDe(p) >= ultimo + dias;
/** Crea la reliquia falsa. `suelta`: la deja un atentado de la Mano, sin contar el descanso entre una y otra. */
export function crearLarva(partida: Partida, nombre?: string, suelta = false): Salida {
  const d = demoniosDe(partida);
  if (d.larvas.length >= 2) throw new Error("Ya hay dos reliquias falsas por el mundo: que jueguen esas antes.");
  if (!suelta && !DIA_LIBRE(partida, d.ultima?.larva, DIAS_ENTRE.larva)) throw new Error(`La última reliquia falsa es muy reciente: espera al día ${d.ultima!.larva! + DIAS_ENTRE.larva}.`);
  (d.ultima ??= {}).larva = diaDe(partida);
  let k = Object.keys(partida.objetos).length + 1; while (partida.objetos[`O${k}`]) k++;
  const id = `O${k}`, base = nombre?.trim().slice(0, 60) || uno(RELIQUIAS), objeto = `${base} [${id}]`;
  partida.objetos[id] = { id, nombre: objeto, calidad: "reliquia", apariencia: "vieja, hermosa y siempre tibia; quien la sostiene siente que lo escuchan", verdad: "DEMONIO: una larva vive dentro. Concede favores de verdad y cobra un trozo de alma por cada uno (usar_recurso Demonios, opcion favor).", precio: 0, identificado: false };
  d.larvas.push({ id, objeto, nombre: nombreVerdadero(azar), favores: 0, robos: [] });
  return { texto: `«${objeto}» existe ya en el mundo: un altar, un buhonero, la mano de un muerto. Si alguien la coge, ponla en su inventario con ese nombre exacto. Parece una reliquia auténtica. Cuando alguien le pida algo: opcion favor (quien: el que pide; objetivo: ${id}). Señales que puedes dejar caer: está tibia, susurra de noche, la sal se ennegrece a su lado.`, aviso: null };
}
function laLarva(d: EstadoDemonios, ref: string | undefined): Larva {
  const l = ref ? d.larvas.find((x) => x.id.toLowerCase() === ref.trim().toLowerCase() || mismo(x.objeto, ref) || mismo(x.objeto.replace(/ \[O\d+\]$/, ""), ref)) : d.larvas.length === 1 ? d.larvas[0] : undefined;
  if (!l) throw new Error(d.larvas.length ? `Di cuál (objetivo): ${d.larvas.map((x) => x.objeto).join(", ")}.` : "No hay ninguna reliquia falsa en juego.");
  return l;
}
function favor(partida: Partida, d: EstadoDemonios, q: Personaje, ref: string | undefined): Salida {
  const l = laLarva(d, ref);
  if (!q.inventario.some((x) => x.includes(`[${l.id}]`))) throw new Error(`${q.nombre} no lleva «${l.objeto}».`);
  if (l.vista) throw new Error("La larva ya salió de la reliquia: no concede nada más.");
  if (q.atributos.sab - (q.robado.sab ?? 0) <= 3) throw new Error(`A ${q.nombre} ya no le queda casi nada que cobrar.`);
  if (q.condiciones.includes("muerto")) throw new Error(`${q.nombre} está muerto.`);
  gastarAccion(partida, q);
  const antes = q.pv; q.pv = Math.min(q.pv_max, q.pv + Math.ceil(q.pv_max / 2));
  q.robado.sab = (q.robado.sab ?? 0) + 1;
  l.robos.push({ personaje: q.nombre, atributo: "sab", cantidad: 1, raza: q.raza, clase: q.clase });
  l.favores++;
  const harta = l.favores >= 3;
  return { texto: `La reliquia responde de verdad: ${q.nombre} recupera ${q.pv - antes} PV (${q.pv}/${q.pv_max}). Cobra 1 de SAB (un trozo de alma: se la devuelve al morir la larva). Van ${l.favores} favor(es).${harta ? ` Ya está gorda: a partir de ahora puede intentar poseerlo (opcion poseer, objetivo ${q.nombre}) o salir (opcion mostrar, objetivo ${l.id}).` : ""} No expliques el precio si no lo descubren: que note un hueco, un nombre que no le sale.`, aviso: `✨ ${q.nombre} aprieta la reliquia y el dolor se va: +${q.pv - antes} PV. Algo pequeño se va también (−1 SAB).` };
}

// ---------------------------------------------------------------- poseídos y exorcismo

function poseido(d: EstadoDemonios, ref: string | undefined): Exorcismo & { nombre: string; vista?: boolean } {
  const h = d.huespedes.find((x) => mismo(x.nombre, ref ?? ""));
  if (h) return h;
  const m = d.mascara;
  if (m && mismo(m.nombre, ref ?? "") && m.clase === "posee") return m;
  throw new Error(`En «${ref ?? ""}» no hay ningún demonio que expulsar${m && mismo(m.nombre, ref ?? "") ? " de un vivo: no posee a nadie, es él quien manda" : ""}.`);
}
function huesped(partida: Partida, d: EstadoDemonios, nombre: string | undefined): Salida {
  const n = nombre?.trim();
  if (!n) throw new Error("Di a quién posee (objetivo: un PNJ).");
  if (Object.values(partida.personajes).some((x) => mismo(x.nombre, n))) throw new Error("A un personaje de un jugador se le toca con la opcion poseer, que avisa antes.");
  if (d.huespedes.some((h) => mismo(h.nombre, n))) throw new Error(`${n} ya está poseído.`);
  if (d.mascara && mismo(d.mascara.nombre, n)) throw new Error(`${n} es la Máscara: ya lleva lo suyo.`);
  if (d.huespedes.length >= 3) throw new Error("Ya hay tres poseídos: que resuelvan alguno antes.");
  if (!DIA_LIBRE(partida, d.ultima?.huesped, DIAS_ENTRE.huesped)) throw new Error(`El último poseído es muy reciente: espera al día ${d.ultima!.huesped! + DIAS_ENTRE.huesped}.`);
  (d.ultima ??= {}).huesped = diaDe(partida);
  const h: Huesped = { nombre: n, verdadero: nombreVerdadero(azar), pruebas: [], fallos: 0 };
  d.huespedes.push(h);
  return { texto: `${n} lleva un demonio dentro (nombre verdadero, secreto: ${h.verdadero}). Sigue con su vida; la persona está dentro y a veces asoma. Señales: come sin hambre, no sueña, evita la sal, tarda un segundo en reconocer a los suyos. Se expulsa con exorcizar; si se ve acorralado, mostrar.`, aviso: null };
}
const CON_ARTE = (p: Personaje) => claseReal(p) === "Caballero Juramentado" || p.raza === "Cenizo";
const HABILIDAD: Record<(typeof PRUEBAS)[number], string> = { nombre: "arcanos", sal: "religion", vinculo: "persuasion" };
function exorcizar(partida: Partida, d: EstadoDemonios, q: Personaje, ref: string | undefined, x: ExtraDemonio): Salida {
  const h = poseido(d, ref), dicho = (x.prueba ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const prueba = PRUEBAS.find((k) => dicho.startsWith(k));
  if (!prueba) throw new Error('Di qué prueba (demonio: {prueba}): "nombre" (arrancarle su nombre verdadero, Arcanos), "sal" (sal y fuego, Religión) o "vinculo" (alguien que lo quiere lo llama, Persuasión).');
  if (h.pruebas.includes(prueba)) throw new Error(`La prueba de ${prueba} ya está superada: falta ${PRUEBAS.filter((k) => !h.pruebas.includes(k)).join(" y ")}.`);
  if (prueba === "vinculo" && (x.como ?? "").trim().length < 8) throw new Error("Di quién lo llama y qué le dice (demonio: {como}): sin alguien que lo quiera no hay vínculo.");
  const ronda = partida.combate?.ronda;
  if (ronda !== undefined && h.rondas?.[q.nombre] === ronda) throw new Error(`${q.nombre} ya lo ha intentado este asalto.`);
  const sal = prueba === "sal" ? q.inventario.findIndex((i) => /\bsal\b/i.test(i) && !/aguador|salchich/i.test(i)) : 0;
  if (sal < 0) throw new Error(`${q.nombre} no lleva sal.`);
  gastarAccion(partida, q);
  if (ronda !== undefined) (h.rondas ??= {})[q.nombre] = ronda;
  const sabe = prueba === "nombre" && "pistas" in h && (h as unknown as Mascara).pistas >= 3;
  const r = sabe ? { texto: "Ya conocen su nombre verdadero: no hace falta tirar.", exito: true } : resolverPrueba(partida, { quien: q.nombre, habilidad: HABILIDAD[prueba], cd: CD_EXORCISMO, ventaja: CON_ARTE(q), motivo: `exorcismo de ${h.nombre} (${prueba})` });
  const arte = !sabe && CON_ARTE(q) ? ` (${claseReal(q) === "Caballero Juramentado" ? "su juramento" : "su brasa"} le da ventaja)` : "";
  if (!r.exito) {
    h.fallos++;
    if (h.fallos < 3) return { texto: `${r.texto}${arte}\nNo cede (${h.pruebas.length}/3 superadas, ${h.fallos}/3 fallos).`, aviso: `✝ ${h.nombre} se ríe con una voz que no es suya.` };
    const sale = h.vista ? "Ya está fuera: la persona solo se salva si lo dejan a 0 PV después de completar el exorcismo." : sacarPoseido(partida, d, h, x);
    h.fallos = 0;
    return { texto: `${r.texto}${arte}\nTres fallos: el demonio toma el cuerpo entero. Las pruebas superadas siguen valiendo y pueden acabar el exorcismo peleando.\n${sale}`, aviso: `✝ ${h.nombre} deja de fingir.` };
  }
  h.pruebas.push(prueba);
  const nombre = prueba === "nombre" ? ` Le arrancan su nombre verdadero: ${h.verdadero}.` : "";
  if (h.pruebas.length < 3) return { texto: `${r.texto}${arte}\nSuperada (${h.pruebas.length}/3).${nombre} Falta: ${PRUEBAS.filter((k) => !h.pruebas.includes(k)).join(" y ")}.`, aviso: `✝ El exorcismo avanza (${h.pruebas.length}/3).${nombre}` };
  return expulsar(partida, d, h, x, `${r.texto}${arte}${nombre}`);
}
const jefeDe = (partida: Partida, marca: string): EstadoJefe | undefined => Object.values(partida.jefes).find((j) => j.definicion.demonio === marca);
const marcaDe = (d: EstadoDemonios, h: { nombre: string }) => (d.mascara && mismo(d.mascara.nombre, h.nombre) ? "mascara" : `huesped:${h.nombre}`);
function sacarPoseido(partida: Partida, d: EstadoDemonios, h: Exorcismo & { nombre: string; vista?: boolean }, x: ExtraDemonio): string {
  if (marcaDe(d, h) === "mascara") return mostrarMascara(partida, d, x);
  h.vista = true;
  return surgir(partida, huespedCriatura(h, nivelGrupo(partida)), h.nombre);
}
/** Exorcismo completo: la persona se salva y el demonio queda fuera, a la mitad. */
function expulsar(partida: Partida, d: EstadoDemonios, h: Exorcismo & { nombre: string; vista?: boolean }, x: ExtraDemonio, tiradas: string): Salida {
  const marca = marcaDe(d, h), fuera = jefeDe(partida, marca);
  let texto: string;
  if (fuera) { fuera.pv = Math.min(fuera.pv, Math.max(1, Math.round(fuera.pv_max / 2))); texto = `El demonio se queda sin cuerpo: ${fuera.nombre} baja a ${fuera.pv}/${fuera.pv_max} PV como mucho y sigue peleando por su cuenta.`; }
  else if (marca === "mascara") texto = mostrarMascara(partida, d, x, 0.5);
  else { h.vista = true; texto = surgir(partida, huespedCriatura(h, nivelGrupo(partida)), `Demonio de ${h.nombre}`, 0.5); }
  h.pruebas = [...PRUEBAS];
  anotarSuceso(partida, `${h.nombre} queda libre del demonio`);
  return { texto: `${tiradas}\n${h.nombre} está LIBRE: cae agotado, vivo, y recuerda a ratos lo que hizo. Ya no puede morir por lo que le hagan al demonio.\n${texto}`, aviso: `✝ Algo sale de ${h.nombre} con un grito. Quien cae al suelo vuelve a ser quien era.` };
}

// ---------------------------------------------------------------- posesión de un personaje

export const POSEIDO = "poseído (su próximo turno lo dicta el demonio)";
function poseer(partida: Partida, d: EstadoDemonios, objetivo: string | undefined): Salida {
  const p = pj(partida, objetivo);
  if (p.condiciones.includes("muerto") || p.pv <= 0) throw new Error(`${p.nombre} no está en pie: no hay nada que poseer.`);
  const otra = d.posesion;
  if (otra && !mismo(otra.pj, p.nombre)) throw new Error(`El demonio ya está con ${otra.pj}: uno a la vez.`);
  if (otra?.paso === 2) throw new Error(`${p.nombre} ya está poseído: es un turno, no se alarga.`);
  if (!otra && d.tocados?.[p.nombre] === diaDe(partida)) throw new Error(`Hoy ya lo intentó con ${p.nombre}: hasta mañana, no.`);
  const fuente = Object.values(partida.jefes).some((j) => j.definicion.demonio && j.pv > 0) || d.larvas.some((l) => l.favores >= 3 && p.inventario.some((x) => x.includes(`[${l.id}]`)));
  if (!fuente) throw new Error("Hace falta un demonio en escena, o que lleve una reliquia falsa a la que ya le haya pedido tres favores.");
  const cd = 12 + Math.floor(nivelGrupo(partida) / 4), s = salvacion(p, "sab", cd, { contra: "posesión: un demonio en la mente" });
  if (!otra) (d.tocados ??= {})[p.nombre] = diaDe(partida);
  if (s.exito) { delete d.posesion; return { texto: `${s.texto}\n${p.nombre} lo echa: hoy no puede volver a intentarlo.`, aviso: `👁 ${p.nombre} cierra la puerta por dentro. Lo que llamaba se va.` }; }
  if (!otra) {
    d.posesion = { pj: p.nombre, paso: 1, cd };
    return { texto: `${s.texto}\nPRIMER AVISO: todavía manda ${p.nombre}. Cuéntale lo que nota y deja que él y los demás reaccionen (echarle sal, llamarlo por su nombre: dale la escena). Si nadie lo impide, en el próximo asalto o escena repite poseer: salva otra vez y, si falla, el demonio tiene un solo turno suyo.`, aviso: `👁 ${p.nombre} oye su propia voz decir algo que no ha pensado. Todavía manda él.` };
  }
  d.posesion = { pj: p.nombre, paso: 2, cd, ...(partida.combate ? { ronda: partida.combate.ronda } : {}), ...(partida.reloj ? { seg: partida.reloj.segundos } : {}) };
  agregarCondicion(p.condiciones, POSEIDO);
  return { texto: `${s.texto}\n${p.nombre} queda POSEÍDO durante UN turno suyo, el próximo, y nada más. Lo dictas tú: se mueve, habla o hace UN ataque normal. Nunca gasta usos limitados, ni consumibles, ni remata a un caído, ni se hace daño. Luego vuelve solo (lo quita el programa) y el jugador recupera su personaje.`, aviso: `👁 Los ojos de ${p.nombre} miran desde otro sitio. Un solo turno.` };
}

// ---------------------------------------------------------------- oler, nombrar, segar, mostrar, el Coro

function oler(partida: Partida, d: EstadoDemonios, q: Personaje, ref: string | undefined): Salida {
  if (claseReal(q) !== "Cazador de Brujas") throw new Error("Solo el Cazador de Brujas distingue ese olor.");
  capaz(q);
  const n = ref?.trim();
  if (!n) throw new Error("Di a quién o qué (objetivo).");
  const hoy = diaDe(partida), clave = `olfato:${q.nombre}`;
  if (d.tocados?.[clave] === hoy) throw new Error(`${q.nombre} ya ha usado hoy ese olfato: una vez al día.`);
  (d.tocados ??= {})[clave] = hoy;
  const m = d.mascara && mismo(d.mascara.nombre, n) ? d.mascara : undefined;
  const si = !!m || d.huespedes.some((h) => mismo(h.nombre, n)) || d.larvas.some((l) => mismo(l.objeto, n) || mismo(l.objeto.replace(/ \[O\d+\]$/, ""), n) || l.id.toLowerCase() === n.toLowerCase());
  let extra = "";
  if (m && !m.olida) { m.olida = true; if (m.pistas < 3) { m.pistas++; extra = ` Cuenta como la pista ${m.pistas}/3: ${listaPistas(m)[m.pistas - 1]!.dm}.`; } }
  return { texto: si ? `SÍ: ${n} lleva un demonio (o lo es).${extra} ${q.nombre} lo sabe; los demás solo tienen su palabra.` : `No: en ${n} no hay ningún demonio.`, aviso: si ? `🐾 ${q.nombre} lo huele: cera vieja, hierro y algo que lleva muerto más que los dioses. Ahí hay un demonio.` : `🐾 ${q.nombre} no huele nada que no sea de este mundo.` };
}
function demonioEnEscena(partida: Partida, ref: string | undefined): EstadoJefe {
  const l = Object.values(partida.jefes).filter((j) => j.definicion.demonio && j.pv > 0), j = ref ? l.find((x) => mismo(x.nombre, ref)) : l.length === 1 ? l[0] : undefined;
  if (!j) throw new Error(l.length ? `Di cuál (objetivo): ${l.map((x) => x.nombre).join(", ")}.` : "No hay ningún demonio en escena con su forma.");
  return j;
}
function verdaderoDe(d: EstadoDemonios, j: EstadoJefe): string {
  const [tipo, id] = j.definicion.demonio!.split(/:(.*)/);
  return (tipo === "mascara" ? d.mascara?.verdadero : tipo === "coro" ? senor(id!)?.verdadero : tipo === "huesped" ? d.huespedes.find((h) => h.nombre === id)?.verdadero : d.larvas.find((l) => l.id === id)?.nombre) ?? "";
}
function nombrar(partida: Partida, d: EstadoDemonios, q: Personaje, ref: string | undefined, x: ExtraDemonio): Salida {
  const j = demonioEnEscena(partida, ref), v = verdaderoDe(d, j);
  if (!v) throw new Error(`${j.nombre} no tiene nombre verdadero: fue una persona.`);
  if (!x.nombre?.trim()) throw new Error("Di el nombre que pronuncia (demonio: {nombre}).");
  if (j.nombrado) throw new Error(`${j.nombre} ya ha oído su nombre.`);
  gastarAccion(partida, q);
  if (!mismo(x.nombre, v)) return { texto: `«${x.nombre}» no es su nombre verdadero: no pasa nada y ${q.nombre} ha gastado su acción. (El de verdad es ${v}: secreto.)`, aviso: `🗣 ${q.nombre} grita un nombre. No es el suyo.` };
  j.nombrado = true;
  j.definicion = { ...j.definicion, resistencias: [], regenera: undefined, ca: j.definicion.ca - CA_NOMBRE, rasgos: j.definicion.rasgos.filter((r) => r !== RASGO_NOMBRE && !/^Regeneraci/.test(r)) };
  return { texto: `${q.nombre} pronuncia «${v}»: ${j.nombre} pierde sus resistencias, su regeneración y ${CA_NOMBRE} de CA (ahora ${j.definicion.ca}) hasta el final.`, aviso: `🗣 «${v}». ${j.nombre} se encoge como si le hubieran cerrado una puerta encima: ya no se cura y deja huecos.` };
}
function segar(partida: Partida, d: EstadoDemonios, q: Personaje, ref: string | undefined): Salida {
  if (claseReal(q) !== "Segador") throw new Error("Solo un Segador arranca almas a un demonio.");
  const j = demonioEnEscena(partida, ref), m = j.definicion.demonio === "mascara" ? d.mascara : undefined;
  const suyas = d.almas.filter((a) => mismo(a.de, j.nombre));
  const quedan = (m ? Math.min(ALMAS_PLENA, m.almas) : suyas.length) - (j.segadas ?? 0);
  if (quedan <= 0) throw new Error(`A ${j.nombre} ya no le queda ninguna alma que arrancar.`);
  gastarAccion(partida, q);
  const cd = 11 + j.definicion.peligro, r = resolverPrueba(partida, { quien: q.nombre, atributo: "sab", competente: true, cd, motivo: `arrancarle un alma a ${j.nombre}` });
  if (!r.exito) return { texto: `${r.texto}\nEl demonio aprieta los dientes y no la suelta.`, aviso: `🌾 ${q.nombre} tira del alma, pero no sale.` };
  j.segadas = (j.segadas ?? 0) + 1;
  const quita = Math.min(j.pv - 1, Math.round(j.pv_max * AJUSTE_DEMONIOS.porAlma));
  j.pv -= Math.max(0, quita);
  const libre = suyas[0]; if (libre) d.almas = d.almas.filter((a) => a !== libre);
  return { texto: `${r.texto}\nArranca un alma${libre ? ` (la de ${libre.nombre}, que queda libre)` : ""}: ${j.nombre} pierde ${quita} PV (${j.pv}/${j.pv_max}). Le quedan ${quedan - 1}.\n${pagarDeuda(q, 1, "alma devuelta")}`, aviso: `🌾 ${q.nombre} arranca un alma del demonio${libre ? `: ${libre.nombre}` : ""}. ${j.nombre} mengua.` };
}
function mostrar(partida: Partida, d: EstadoDemonios, ref: string | undefined, x: ExtraDemonio): Salida {
  const m = d.mascara;
  if (m && (!ref || mismo(ref, m.nombre))) { const t = mostrarMascara(partida, d, x); return { texto: t, aviso: `🎭 ${m.nombre} se quita la cara.` }; }
  const h = d.huespedes.find((y) => mismo(y.nombre, ref ?? ""));
  if (h) { if (jefeDe(partida, `huesped:${h.nombre}`)) throw new Error("Ya está en escena."); return { texto: sacarPoseido(partida, d, h, x), aviso: `👁 ${h.nombre} sonríe con demasiados dientes.` }; }
  const l = laLarva(d, ref);
  if (jefeDe(partida, `larva:${l.id}`)) throw new Error("Ya está en escena.");
  l.vista = true;
  return { texto: surgir(partida, larvaCriatura(l, nivelGrupo(partida)), "Larva de reliquia"), aviso: "✨ La reliquia se abre. Dentro hay algo, y no cabe." };
}
function coro(partida: Partida, d: EstadoDemonios, ref: string | undefined, x: ExtraDemonio): Salida {
  const s = CORO.find((c) => c.id === ref?.trim().toLowerCase() || (!!ref && mismo(c.nombre, ref)));
  if (!s) throw new Error(`Di cuál (objetivo): ${CORO.map((c) => c.id).join(", ")}.`);
  if (d.coro.includes(s.id)) throw new Error(`${s.nombre} ya cayó: su asiento está vacío.`);
  if (jefeDe(partida, `coro:${s.id}`)) throw new Error(`${s.nombre} ya está en escena.`);
  if (nivelGrupo(partida) < NIVEL_CORO) throw new Error(`Los señores del Coro no pelean con el grupo hasta el nivel ${NIVEL_CORO}: antes, solo voces y mensajeros.`);
  return { texto: `${surgir(partida, senorCriatura(s, grupoDe(partida, x), nivelGrupo(partida)), s.nombre)}\nSu nombre verdadero (secreto; que lo encuentren): ${s.verdadero}.`, aviso: `🕳 ${s.descripcion}` };
}

// ---------------------------------------------------------------- forma demoníaca del Apóstol

export function formaDemoniaca(partida: Partida, quien: string, accion?: string): Salida {
  const p = pj(partida, quien);
  if (!p.secuelas.some((x) => ES_APOSTOL.test(x))) throw new Error(`${p.nombre} no es un Apóstol.`);
  if (p.forma_demoniaca) {
    if (accion !== "terminar") throw new Error(`${p.nombre} ya está en su forma demoníaca (accion terminar para volver).`);
    delete p.forma_demoniaca;
    return { texto: `${p.nombre} vuelve a su forma humana.`, aviso: `🩸 ${p.nombre} vuelve a parecer humano.` };
  }
  if (accion === "terminar") throw new Error(`${p.nombre} no está en su forma demoníaca.`);
  capaz(p);
  if (partida.combate) { const t = turnoDe(partida, p.nombre); if (t.adicional) throw new Error(`${p.nombre} ya usó su acción adicional este asalto (${t.adicional}).`); t.adicional = "Forma demoníaca"; }
  p.forma_demoniaca = true;
  return { texto: `${p.nombre} adopta su forma demoníaca (acción adicional; tamaño Enorme): cada golpe cuerpo a cuerpo suma ${DANO_APOSTOL}, recupera ${REGENERA_APOSTOL} PV al abrirse cada asalto, y es inmune al miedo y al veneno. Lo aplica el programa. Quien lo vea huirá o avisará a la Inquisición. Vuelve con accion terminar, o solo si cae.`, aviso: `🩸 ${p.nombre} deja de contenerse: la carne se abre y crece.` };
}
/** Al abrirse el asalto. */
export function regenerarApostoles(partida: Partida): string[] {
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) {
    if (!enFormaDemoniaca(p) || p.pv >= p.pv_max) continue;
    const antes = p.pv; p.pv = Math.min(p.pv_max, p.pv + REGENERA_APOSTOL);
    out.push(`🩸 ${p.nombre}: la carne se le cierra sola (+${p.pv - antes} PV, ${p.pv}/${p.pv_max}).`);
  }
  return out;
}

// ---------------------------------------------------------------- el paso del tiempo y las caídas

function soltarAlmas(d: EstadoDemonios, de: string): string {
  const l = d.almas.filter((a) => mismo(a.de, de));
  d.almas = d.almas.filter((a) => !l.includes(a));
  return l.length ? ` Las almas de ${l.map((a) => a.nombre).join(", ")} quedan libres.` : "";
}
function atenderCaida(partida: Partida, d: EstadoDemonios, marca: string): { texto: string; aviso: string } | undefined {
  const [tipo, id] = marca.split(/:(.*)/);
  if (tipo === "larva") {
    const l = d.larvas.find((x) => x.id === id);
    if (!l) return undefined;
    d.larvas = d.larvas.filter((x) => x !== l);
    const dev = devolverRobos(partida, { robos: l.robos } as unknown as EstadoJefe);
    for (const p of Object.values(partida.personajes)) p.inventario = p.inventario.filter((x) => !x.includes(`[${l.id}]`));
    return { texto: `La larva muere: «${l.objeto}» queda en polvo.${dev.length ? ` ${dev.join(" ")}` : ""}`, aviso: `✨ La reliquia se deshace en polvo.${dev.length ? " Lo que cobró vuelve a sus dueños." : ""}` };
  }
  if (tipo === "huesped") {
    const h = d.huespedes.find((x) => x.nombre === id);
    if (!h) return undefined;
    d.huespedes = d.huespedes.filter((x) => x !== h);
    const salvo = h.pruebas.length >= 3, libres = soltarAlmas(d, h.nombre), pnj = Object.values(partida.pnjs ?? {}).find((x) => mismo(x.nombre, h.nombre));
    if (!salvo && pnj) pnj.estado = "muerto";
    return salvo ? { texto: `El demonio de ${h.nombre} muere; ${h.nombre} vive.${libres}`, aviso: `✝ El demonio se deshace. ${h.nombre} respira.${libres}` } : { texto: `Muere el demonio y muere ${h.nombre}, que seguía dentro: era inocente. Que pese.${libres}`, aviso: `☠ El cuerpo que queda en el suelo vuelve a ser el de ${h.nombre}.${libres}` };
  }
  if (tipo === "coro") {
    const s = senor(id!);
    if (!s || d.coro.includes(s.id)) return undefined;
    d.coro.push(s.id);
    const libres = soltarAlmas(d, s.nombre), fin = d.coro.length >= CORO.length;
    anotarSuceso(partida, `Cae ${s.nombre}, del Coro`);
    return { texto: `${s.nombre} cae: su asiento queda vacío (${d.coro.length}/4). ${fin ? "No queda nadie que oiga a los behelits comunes: ya no despiertan." : "Los behelits comunes despiertan peor (−15 puntos por asiento vacío)."}${libres}`, aviso: `🕳 ${s.nombre} deja de cantar. ${fin ? "El Coro se ha quedado en silencio." : "En alguna parte, un huevo de piedra se enfría."}${libres}` };
  }
  const m = d.mascara;
  if (tipo !== "mascara" || !m) return undefined;
  const c = cargoDe(m), salvo = m.clase === "posee" && m.pruebas.length >= 3, libres = soltarAlmas(d, m.nombre), pnj = Object.values(partida.pnjs ?? {}).find((x) => mismo(x.nombre, m.nombre));
  delete d.mascara;
  delete d.proscrito;
  d.proxima = diaDe(partida) + entre(30, 45);
  if (pnj && !salvo) pnj.estado = "muerto";
  anotarSuceso(partida, `Cae ${m.nombre}, la Máscara de ${m.tierra}`);
  return { texto: `${salvo ? `Muere el demonio y ${m.nombre} vive, con el cargo roto y todo el pueblo mirándolo.` : `${m.nombre} muere.`}${m.clase === "apostol" ? " Su alma va al Coro." : ""} Las ${m.almas} almas que se comió quedan libres.${libres} HUECO DE PODER: el cargo de ${c.cargo} queda vacío. Presenta a dos o tres candidatos con lo bueno y lo malo de cada uno y deja que el grupo influya. Servía a ${senor(m.sirve)!.nombre}: deja una huella que lleve hasta el Coro (${senor(m.sirve)!.toca}).`,
    aviso: `🎭 Cae quien se hacía pasar por ${c.cargo}. Las almas que se comió se van, por fin.${libres} El cargo queda vacío.` };
}

/** Después de cada herramienta: caídas, almas de los personajes que mueren ante un demonio, posesiones que acaban y el paso de los días. */
export function revisarDemonios(partida: Partida, antes: Record<string, { muerto: boolean }>, asalto: boolean): { dm: string[]; publico: string[] } {
  const dm: string[] = [], publico: string[] = [];
  if (!reglasDemonios(partida) || !Object.keys(partida.personajes).length) return { dm, publico };
  const d = demoniosDe(partida);
  const ambos = (x: { texto: string; aviso: string } | undefined) => { if (x) { dm.push(x.texto); publico.push(x.aviso); } };
  for (const p of Object.values(partida.personajes)) {
    if (p.forma_demoniaca && p.pv <= 0) { delete p.forma_demoniaca; ambos({ texto: `${p.nombre} cae y pierde su forma demoníaca.`, aviso: `🩸 ${p.nombre} vuelve a parecer humano.` }); }
    if (p.condiciones.includes("muerto") && antes[p.nombre] && !antes[p.nombre]!.muerto) {
      const j = Object.values(partida.jefes).find((x) => x.definicion.demonio && x.pv > 0);
      if (j && !almas(d, p.nombre)) {
        d.almas.push({ nombre: p.nombre, de: j.nombre });
        ambos({ texto: `${j.nombre} devora el alma de ${p.nombre}: no se le puede revivir ni hablar con su espíritu hasta que ese demonio caiga.`, aviso: `🕳 ${j.nombre} se inclina sobre ${p.nombre} y respira hondo. Ya no queda nadie dentro.` });
      }
    }
  }
  const cola = d.cola ?? []; delete d.cola;
  for (const x of cola) ambos(atenderCaida(partida, d, x));
  const x = d.posesion;
  if (x) {
    const p = partida.personajes[x.pj], c = partida.combate;
    const suelta = () => { delete d.posesion; if (p) p.condiciones = p.condiciones.filter((y) => y !== POSEIDO); };
    if (!p || p.pv <= 0 || p.condiciones.includes("muerto")) suelta();
    else if (x.paso === 2 && ((c && x.ronda !== undefined && asalto && c.ronda > x.ronda + 1) || ((!c || x.ronda === undefined) && partida.reloj && partida.reloj.segundos - (x.seg ?? 0) >= 12))) {
      suelta(); ambos({ texto: `⏱ ${p.nombre} ya no está poseído: vuelve a ser dueño de sí.`, aviso: `👁 ${p.nombre} vuelve. Las manos son suyas otra vez.` });
    } else if (x.paso === 1 && !Object.values(partida.jefes).some((j) => j.definicion.demonio && j.pv > 0) && !d.larvas.length) suelta();
  }
  // los días
  if (!partida.reloj || partida.combate || nivelGrupo(partida) < NIVEL_MASCARA || !partida.mapa.posicion) return { dm, publico };
  const hoy = diaDe(partida);
  if (!d.mascara) {
    d.proxima ??= hoy + entre(3, 8);
    if (hoy >= d.proxima) { d.mascara = sortearMascara(partida); d.mascara.vence = hoy + cadaCuanto(d.mascara); delete d.proxima; }
    return { dm, publico };
  }
  const m = d.mascara;
  if (m.saciada || m.vista) return { dm, publico };
  m.vence ??= hoy + cadaCuanto(m);
  for (let i = 0; i < 20 && hoy >= m.vence && m.almas < ALMAS_PLENA; i++) { m.almas++; m.vence += cadaCuanto(m); }
  if (m.almas >= ALMAS_PLENA) {
    m.saciada = true; delete m.vence;
    const aqui = tierraDelGrupo(partida) === m.tierra;
    dm.push(`[Demonios, secreto] ${m.nombre} (${cargoDe(m).cargo}, ${m.tierra}) ha llegado a ${ALMAS_PLENA} almas: ya no se esconde. El lugar que gobierna queda medio vacío. ${aqui ? "Que la noticia les llegue hoy." : "Que la noticia les llegue cuando puedan oírla."}`);
    if (aqui) publico.push("🕳 Corre la noticia: un lugar entero ha amanecido casi vacío, con las mesas puestas. Quien lo gobierna sigue allí y ya no finge.");
  }
  return { dm, publico };
}

// ---------------------------------------------------------------- lo que ve el DM

/** Unas líneas para el estado del DM, solo cuando viene al caso. */
export function estadoDemoniosDM(partida: Partida): string {
  const d = partida.demonios;
  if (!reglasDemonios(partida) || !d || !Object.keys(partida.personajes).length) return "";
  const l: string[] = [];
  const fuera = Object.values(partida.jefes).filter((j) => j.definicion.demonio && j.pv > 0);
  if (d.posesion) l.push(d.posesion.paso === 2 ? `${d.posesion.pj} está POSEÍDO en su próximo turno: lo dictas tú (moverse, hablar o un ataque normal; sin usos limitados, sin rematar). Luego vuelve solo.` : `Un demonio ronda a ${d.posesion.pj} (primer aviso dado): si nadie lo impide, opcion poseer otra vez.`);
  for (const j of fuera) if (j.definicion.demonio !== "apostol") l.push(`${j.nombre} (demonio)${j.nombrado ? ": ya oyó su nombre verdadero" : `: su nombre verdadero es ${verdaderoDe(d, j)} (secreto)`}. Si un personaje muere delante, le come el alma.`);
  if (!partida.combate) {
    const m = d.mascara;
    if (m && !fuera.length && tierraDelGrupo(partida) === m.tierra) l.push(m.saciada ? `${m.nombre}, ${cargoDe(m).cargo}, ya no se esconde: un lugar casi vacío, y espera (opcion mostrar).` : `${m.nombre}, ${cargoDe(m).cargo}, es ${m.clase === "apostol" ? "un Apóstol" : "un demonio"} que devora almas: ${cargoDe(m).metodo}. Nadie lo sabe. Van ${m.almas}/${ALMAS_PLENA} almas y ${m.pistas}/3 pistas. Que se note de pasada que falta gente; si investigan, opcion pista.`);
    for (const h of d.huespedes) if (partida.pnjs && Object.values(partida.pnjs).some((x) => x.en_escena && mismo(x.nombre, h.nombre)) && !h.vista) l.push(`${h.nombre} lleva un demonio dentro (exorcismo ${h.pruebas.length}/3): no sueña, evita la sal, tarda en reconocer a los suyos.`);
    for (const x of d.larvas) if (!x.vista && Object.values(partida.personajes).some((p) => p.inventario.some((i) => i.includes(`[${x.id}]`)))) l.push(`«${x.objeto}» es una reliquia FALSA con una larva dentro (${x.favores} favores): si le piden algo, opcion favor.`);
  }
  if (d.proscrito && diaDe(partida) <= d.proscrito.hasta && tierraDelGrupo(partida) === d.proscrito.tierra) l.push(`El grupo está proscrito aquí hasta el día ${d.proscrito.hasta}.`);
  return l.length ? `## Demonios (secreto del DM)\n- ${l.join("\n- ")}\nAntes de actuar: consultar_reglas {tema: "demonios"}.` : "";
}
export function guiaDemonios(partida: Partida): string {
  const d = demoniosDe(partida);
  return `## Demonios (SECRETO del DM)
Cuando murieron los dioses, las almas que guardaban quedaron sueltas, y de los cadáveres nació algo que se las come. Eso son los demonios: quieren devorar las almas de los vivos. Nadie sabe si tuvieron que ver con la muerte de los dioses; si preguntan, que unos digan que sí y otros que no (la respuesta de esta partida está en consultar_reglas mano). El pueblo solo conoce cuentos: no uses «demonio» como algo probado hasta que vean uno.
Los señores del Coro dan el poder a los behelits; los Apóstoles son suyos. La Mano Vacía es su mejor culto y NO LO SABE: cree que libera al mundo, los demonios les susurran, y al romper reliquias a veces sueltan una larva. Solo si alguien se lo demuestra a una célula, ese miembro duda de verdad.
Ritmo: una cosa a la vez. Una reliquia falsa cada ${DIAS_ENTRE.larva} días como mucho, un poseído cada ${DIAS_ENTRE.huesped}, una Máscara en marcha.
Acciones: usar_recurso {quien: un PJ, recurso: "Demonios", opcion, objetivo, demonio: {...}}:
- larva (objetivo: nombre de la reliquia, si quieres el tuyo) · favor (quien la lleva; objetivo: la reliquia): cura la mitad de los PV y cobra 1 SAB hasta que muera la larva.
- huesped (objetivo: un PNJ) · exorcizar (objetivo; demonio.prueba: nombre, sal o vinculo; demonio.como: quién lo llama): tres pruebas, CD ${CD_EXORCISMO}; tres fallos y toma el cuerpo. Juramentados y Cenizos, con ventaja. Completo: la persona vive y el demonio sale a la mitad. Matarlo antes mata a la persona.
- poseer (objetivo: un PJ): con aviso, SAB dos veces, y como mucho UN turno. Uno a la vez y una vez al día por personaje. Nunca lo uses para matar a alguien ni para quitarle una decisión importante.
- mascara: su ficha · pista · desenmascarar (demonio.ante: ante quién, con las tres pistas; o demonio.prueba: sal, con una) · mostrar (objetivo: la Máscara, un poseído o una reliquia). Acusar sin pruebas proscribe al grupo 30 días.
- oler (quien: Cazador de Brujas; objetivo): sabe si ahí hay un demonio, una vez al día · nombrar (demonio.nombre): su nombre verdadero le quita resistencias, regeneración y 2 de CA · segar (quien: Segador): le arranca un alma.
- coro (objetivo: ${CORO.map((c) => c.id).join(", ")}): desde el nivel ${NIVEL_CORO}.
Almas devoradas: si un personaje muere ante un demonio, no puede revivir ni hablar hasta que ese demonio caiga. Con un PNJ, cuéntalo igual.${d.almas.length ? ` Ahora: ${d.almas.map((a) => `${a.nombre} (${a.de})`).join(", ")}.` : ""}
Un Apóstol jugador usa usar_recurso {recurso: "Forma demoníaca"} (accion terminar para volver).

${d.mascara ? fichaMascara(partida, d.mascara) : `### La Máscara\nAhora no hay ninguna${d.proxima ? ` (la siguiente, hacia el día ${d.proxima})` : " (desde el nivel 3)"}.`}
Los cuatro regentes no son Máscaras; alguien de su círculo sí puede serlo.${d.huespedes.length ? `\n\n### Poseídos\n${d.huespedes.map((h) => `- ${h.nombre}: nombre verdadero ${h.verdadero}; exorcismo ${h.pruebas.length}/3, fallos ${h.fallos}/3.`).join("\n")}` : ""}${d.larvas.length ? `\n\n### Reliquias falsas\n${d.larvas.map((l) => `- ${l.objeto}: ${l.favores} favores; nombre verdadero ${l.nombre}.`).join("\n")}` : ""}

### El Coro (cuatro asientos ocupados; el quinto, vacío, es el del Behelit Carmesí${partida.behelit.quinto ? `: ahora lo ocupa ${partida.behelit.quinto.nombre}` : ""})
${CORO.map((c) => `- ${c.nombre} [${c.id}]${d.coro.includes(c.id) ? " — CAÍDO" : ""}: ${c.quien}. Lo suyo: ${c.toca}. Nombre verdadero: ${c.verdadero}.`).join("\n")}`;
}

// ---------------------------------------------------------------- entrada

export function accionDemonios(partida: Partida, e: DatosDemonio): Salida {
  const q = pj(partida, e.quien), d = demoniosDe(partida), x = e.demonio ?? {};
  switch ((e.opcion ?? "").trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")) {
    case "larva": case "reliquia": return crearLarva(partida, e.objetivo);
    case "favor": return favor(partida, d, q, e.objetivo);
    case "huesped": return huesped(partida, d, e.objetivo);
    case "mascara": return { texto: fichaMascara(partida, laMascara(d)), aviso: null };
    case "pista": return pista(partida, d);
    case "oler": return oler(partida, d, q, e.objetivo);
    case "exorcizar": return exorcizar(partida, d, q, e.objetivo, x);
    case "poseer": return poseer(partida, d, e.objetivo);
    case "desenmascarar": return desenmascarar(partida, d, q, x);
    case "mostrar": return mostrar(partida, d, e.objetivo, x);
    case "nombrar": return nombrar(partida, d, q, e.objetivo, x);
    case "segar": return segar(partida, d, q, e.objetivo);
    case "coro": return coro(partida, d, e.objetivo, x);
  }
  throw new Error("Opción de demonios no válida: larva, favor, huesped, mascara, pista, oler, exorcizar, poseer, desenmascarar, mostrar, nombrar, segar o coro (consultar_reglas demonios).");
}
