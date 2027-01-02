// Huesos de dioses (docs/HUESOS.md): quemar y engarzar astillas, el Hueso Mayor (tres piezas, un deseo), sus guardianes y el rastro.
// Todo cuelga de `usar_recurso {recurso: "Astilla" | "Hueso mayor", opcion, objetivo, hueso: {...}}` (sin herramientas nuevas) y solo con `reglas_huesos`.
// SECRETO DEL DM: lo que sale de aquí en `texto` es para el DM; `aviso` lo ven los jugadores y no lleva custodios, sitios, guardianes ni rival.
import type { Partida, Personaje } from "./estado.js";
import { BESTIARIO, aparecer, buscarCriatura, type Criatura } from "./bestiario.js";
import { tirar } from "./dados.js";
import { localizar, puedeActuar, turnoDe, type DatosAtaque, type ResultadoAtaque } from "./combate.js";
import { resolverPrueba } from "./pruebas.js";
import { gastarUnidad } from "./sustento.js";
import { ataquesPorAccion } from "./rasgos.js";
import { levantarse } from "./muerte.js";
import { exigirAlma } from "./demonios_base.js";
import { pvPorCon } from "./reglas.js";
import { avanzarSiHay, distanciaPlano } from "./espacio.js";
import { reconocerArma } from "./armadura.js";
import { registrarHazana } from "./leyenda.js";
import { anotarSuceso } from "./repaso.js";
import { tierraDeRegion } from "./mapa.js";
import {
  ASTILLA, astillasDeNueve, TEXTO_DIOS, PATRON_ASTILLA, CUSTODIOS, DIOS_HUESO, EFECTOS_SIN_NOMBRE, HORAS_ENGASTE, HORAS_ENGASTE_HERRERO, MAX_ENGASTES, NIVEL_MINIMO_GUARDIAN, NOMBRE_DIOS, PROB_BESTIA_SUELTA,
  TIERRAS, custodio, engastes, etapaRival, itemPieza, limpiaObjeto, nivelGrupo, oyeVoces, piezaDelRival, rastroActual, reglasHuesos, rival, sortearHuesos, sumarRastro, textoEngaste, tierraDe,
  type Custodio, type Dios, type EstadoHuesos, type TierraHueso,
} from "./huesos_base.js";
import { OLVIDADO } from "./dioses_base.js";

export interface ExtraHueso { monta?: string; tipo?: string; deseo?: string; sobre?: string; atributo?: string; confirmar?: boolean; cita?: string }
export interface DatosHuesos { quien: string; recurso?: string; opcion?: string; objetivo?: string; hueso?: ExtraHueso }
export interface CtxHuesos { atacar: (d: DatosAtaque) => ResultadoAtaque; /** Lanza si la cita no son palabras del jugador en este turno. */ exigirCita: (cita: string | undefined) => void }
interface Salida { texto: string; aviso: string | null }

export const esAccionDeHuesos = (recurso: string | undefined): boolean => /^\s*(astilla|hueso mayor|hueso de dios)/i.test(recurso ?? "");

const azar = (n: number) => (n < 2 ? 0 : tirar(`1d${n}`).total - 1);
export const estadoHuesos = (p: Partida): EstadoHuesos => (p.huesos ??= sortearHuesos(azar));
const dia = (p: Partida) => Math.floor((p.reloj?.segundos ?? 0) / 86400);
const aqui = (p: Partida) => (p.mapa.posicion ? p.mapa.lugares[p.mapa.posicion] : undefined);
const estaEn = (p: Partida, c: Custodio) => { const l = aqui(p); return !!l && (l.nombre === c.lugar || l.region === c.lugar); };

function pj(partida: Partida, nombre: string): Personaje {
  const n = nombre.trim().toLowerCase();
  const p = Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === n || x.jugador?.toLowerCase() === n);
  if (!p) throw new Error(`No hay ningún personaje llamado «${nombre}».`);
  return p;
}
function exigirPuede(p: Personaje) {
  const no = puedeActuar({ tipo: "pj", nombre: p.nombre, p });
  if (no) throw new Error(`${no}.`);
}
const tieneAstilla = (p: Personaje) => p.inventario.some((x) => PATRON_ASTILLA.test(x));

// ---------------------------------------------------------------- quemar

/** Recuerda la última tirada propia fallada (para repetirla con una astilla); un éxito la borra. La llama herramientas.ts tras `prueba` y `atacar`. */
export function anotarTirada(partida: Partida, quien: string, tipo: "prueba" | "atacar", datos: object, fallo: boolean): void {
  const p = Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === quien.toLowerCase());
  if (!p) return;
  if (!fallo) { delete p.hueso_repetir; return; }
  p.hueso_repetir = { tipo, datos: { ...datos } as never, ronda: partida.combate?.ronda ?? 0, reloj: partida.reloj?.segundos ?? 0 };
}

function exigirQuemar(partida: Partida, p: Personaje) {
  if (!tieneAstilla(p)) throw new Error(`${p.nombre} no lleva ninguna «${ASTILLA}».`);
  if (partida.combate?.hueso_quemado?.includes(p.nombre)) throw new Error(`${p.nombre} ya quemó una astilla en este combate (máximo una por persona y combate).`);
}
function gastarAstilla(partida: Partida, p: Personaje) {
  gastarUnidad(p, PATRON_ASTILLA);
  if (partida.combate) (partida.combate.hueso_quemado ??= []).push(p.nombre);
  sumarRastro(partida, 2);
}

function repetir(partida: Partida, p: Personaje, ctx: CtxHuesos): Salida {
  const r = p.hueso_repetir;
  if (!r || r.ronda !== (partida.combate?.ronda ?? 0) || (partida.reloj?.segundos ?? 0) - r.reloj > 600) throw new Error(`${p.nombre} no tiene ninguna tirada recién fallada que repetir (prueba, salvación o ataque propio de este momento).`);
  exigirQuemar(partida, p);
  let texto: string;
  if (r.tipo === "prueba") {
    exigirPuede(p);
    texto = resolverPrueba(partida, r.datos as never).texto;
  } else texto = ctx.atacar({ ...(r.datos as DatosAtaque), sin_contar: true }).texto;
  gastarAstilla(partida, p);
  delete p.hueso_repetir;
  const cab = `🦴 ${p.nombre} quema una astilla de hueso de dios y repite la tirada.`;
  return { texto: `${cab}\n${texto}\n(La nueva tirada sustituye a la fallada.)`, aviso: `${cab}\n${texto}` };
}

function golpe(partida: Partida, p: Personaje): Salida {
  exigirQuemar(partida, p);
  exigirPuede(p);
  if (p.hueso_golpe) throw new Error(`${p.nombre} ya lleva una astilla encendida: falta que acierte.`);
  p.hueso_golpe = true;
  if (partida.combate) (partida.combate.hueso_quemado ??= []).push(p.nombre);
  const t = `🦴 ${p.nombre} quema una astilla: su próximo golpe que acierte será mágico y sumará 2d6 radiante.`;
  return { texto: `${t} El motor lo aplica solo al resolver atacar (sin gastar acción); si no llega a acertar antes de acabar el combate, la astilla no se pierde.`, aviso: t };
}

function levantar(partida: Partida, p: Personaje, objetivo: string | undefined): Salida {
  if (!objetivo) throw new Error("Di a quién levanta (objetivo).");
  exigirPuede(p);
  exigirQuemar(partida, p);
  const c = localizar(partida, objetivo);
  const caido = c.tipo === "pj" ? c.p.pv <= 0 && !c.p.condiciones.includes("muerto") : c.tipo === "pnj" && c.n.aliado && (c.n.pv ?? 1) <= 0;
  if (!caido || c.nombre === p.nombre) throw new Error(`${c.nombre} no está caído a 0 PV (un muerto no se levanta así).`);
  const d = distanciaPlano(partida, p.nombre, c.nombre);
  if (d && d.metros > 2.2) throw new Error(`${p.nombre} está a ${d.metros} m de ${c.nombre}: tiene que estar a su lado (muévelo antes con plano).`);
  if (partida.combate) {
    const t = turnoDe(partida, p.nombre);
    if ((t.ataques ?? 0) > 0) throw new Error(`${p.nombre} ya usó su acción este asalto.`);
    t.ataques = ataquesPorAccion(p); // levantar es la acción del asalto
  }
  gastarAstilla(partida, p);
  let extra = "";
  if (c.tipo === "pj") { c.p.pv = 1; extra = levantarse(c.p, "vuelve en sí"); }
  else if (c.tipo === "pnj") c.n.pv = 1;
  const t = `🦴 ${p.nombre} rompe una astilla sobre ${c.nombre}: recupera 1 PV. ${extra}`.trim();
  return { texto: `${t}${partida.combate ? ` Era la acción de ${p.nombre}.` : ""}`, aviso: t };
}

// ---------------------------------------------------------------- engarzar

const AMULETO = /amuleto|medall|colgante|talism|collar|anillo|reliquia/i;
const ARMADURA = /armadura|cota|coraza|loriga|placas|cuero|pieles|escudo|yelmo|brigantina|peto|tunica|túnica/i;
const esArtificiero = (p: Personaje) => p.clase === "Artificiero";

/** Versión 2: 1d11, a partes iguales los diez dioses y «sin nombre». La 1 sigue con su 1d100. */
export const DIOSES_ASTILLA: readonly Dios[] = ["sol", "luna", "aesir", "haema", "neter", "sehra", "zhal", "yorr", "durn", "velia", "nombre"];
function sortearOrigen(partida: Partida, sinMalo: boolean): { dios: Dios; efecto?: number } {
  let dios: Dios;
  if (astillasDeNueve(partida)) dios = DIOSES_ASTILLA[tirar("1d11").total - 1]!;
  else { const d = tirar("1d100").total; dios = d <= 35 ? "sol" : d <= 70 ? "luna" : "nombre"; }
  if (dios !== "nombre") return { dios };
  const filas = EFECTOS_SIN_NOMBRE.map((e, i) => ({ e, n: i + 1 })).filter((x) => !sinMalo || !x.e.malo);
  return { dios, efecto: filas[azar(filas.length)]!.n };
}
const origenTexto = (o: { dios: Dios; efecto?: number }) => `${NOMBRE_DIOS[o.dios]}${o.efecto ? ` (${EFECTOS_SIN_NOMBRE[o.efecto - 1]!.nombre}: ${EFECTOS_SIN_NOMBRE[o.efecto - 1]!.texto})` : ""}`;

function examinar(partida: Partida, p: Personaje): Salida {
  if (!tieneAstilla(p)) throw new Error(`${p.nombre} no lleva ninguna «${ASTILLA}».`);
  if (p.hueso_origen) return { texto: `${p.nombre} ya sabe que su astilla es ${origenTexto(p.hueso_origen)}.`, aviso: null };
  let prueba = "";
  if (!esArtificiero(p)) {
    const r = resolverPrueba(partida, { quien: p.nombre, habilidad: "arcanos", cd: 13, motivo: "reconocer de qué dios es la astilla" } as never);
    prueba = `${r.texto}\n`;
    if (!r.exito) return { texto: `${prueba}No sabe de qué dios es (puede saberlo al engarzarla).`, aviso: `${prueba}${p.nombre} no logra saber de qué dios es la astilla.` };
  }
  p.hueso_origen = sortearOrigen(partida, esArtificiero(p));
  const t = `🦴 ${p.nombre} reconoce la astilla: es ${origenTexto(p.hueso_origen)}.`;
  return { texto: `${prueba}${t}`, aviso: `${prueba}${t}` };
}

function engarzar(partida: Partida, p: Personaje, objetivo: string | undefined, monta: string | undefined): Salida {
  if (partida.combate) throw new Error("No se engarza en mitad de un combate.");
  if (!objetivo) throw new Error("Di en qué objeto del inventario se monta (objetivo): un arma, una armadura o un amuleto.");
  if (!monta) throw new Error('Di quién la monta: hueso: {monta: "nombre de un Artificiero o un Enano del grupo"} o {monta: "herrero"}.');
  if (!tieneAstilla(p)) throw new Error(`${p.nombre} no lleva ninguna «${ASTILLA}».`);
  const quien = Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === monta.trim().toLowerCase());
  if (quien) {
    if (!esArtificiero(quien) && quien.raza !== "Enano de Karak-Dûm") throw new Error(`${quien.nombre} no sabe engarzar huesos: hace falta un Artificiero, un Enano de Karak-Dûm o un herrero.`);
    exigirPuede(quien);
  } else if (!/herrer|forja|orfebre|joyer|artificier|enano|enana/i.test(monta)) throw new Error(`«${monta}» no puede montarla: hace falta un Artificiero, un Enano de Karak-Dûm o un herrero.`);
  const obj = p.inventario.find((x) => limpiaObjeto(x) === limpiaObjeto(objetivo)) ?? p.inventario.find((x) => limpiaObjeto(x).includes(limpiaObjeto(objetivo)));
  if (!obj || PATRON_ASTILLA.test(obj)) throw new Error(`${p.nombre} no lleva «${objetivo}». Inventario: ${p.inventario.join(", ")}.`);
  if (!reconocerArma(obj) && !ARMADURA.test(obj) && !AMULETO.test(obj)) throw new Error(`«${obj}» no es un arma, una armadura ni un amuleto.`);
  const ya = engastes(p);
  if (ya.length >= MAX_ENGASTES) throw new Error(`${p.nombre} ya lleva ${MAX_ENGASTES} astillas engarzadas: no le cabe otra.`);
  if (ya.some((e) => e.objeto === limpiaObjeto(obj))) throw new Error(`«${obj}» ya lleva una astilla.`);
  const sabe = esArtificiero(p) || (!!quien && esArtificiero(quien));
  let o = p.hueso_origen ?? sortearOrigen(partida, sabe);
  if (sabe && o.efecto && EFECTOS_SIN_NOMBRE[o.efecto - 1]!.malo) o = { dios: "nombre", efecto: 1 + azar(4) }; // el Artificiero nunca saca el malo
  delete p.hueso_origen;
  gastarUnidad(p, PATRON_ASTILLA);
  const e = { objeto: limpiaObjeto(obj), ...o };
  (p.hueso ??= []).push(e);
  const horas = quien ? HORAS_ENGASTE : HORAS_ENGASTE_HERRERO;
  avanzarSiHay(partida, horas * 3600);
  sumarRastro(partida, 1);
  const t = `🦴 ${quien?.nombre ?? monta} engarza una astilla en «${obj}» de ${p.nombre} (${horas} h). ${textoEngaste(e)}.${oyeVoces(p) ? ` Con dos encima, ${p.nombre} empieza a oír cosas que no son suyas (−2 a salvaciones de SAB y a Percepción hasta quitarse una).` : ""}`;
  return { texto: `${t}${quien ? "" : " (El precio del herrero lo pones tú; cóbralo con modificar_personaje.)"}`, aviso: t };
}

function quitar(partida: Partida, p: Personaje, objetivo: string | undefined): Salida {
  if (partida.combate) throw new Error("No se desengarza en mitad de un combate.");
  const i = (p.hueso ?? []).findIndex((e) => !objetivo || e.objeto.includes(limpiaObjeto(objetivo)));
  if (i < 0) throw new Error(`${p.nombre} no lleva ninguna astilla en «${objetivo ?? "nada"}».`);
  const [e] = p.hueso!.splice(i, 1);
  avanzarSiHay(partida, 3600);
  const t = `🦴 ${p.nombre} arranca la astilla de «${e!.objeto}»: se deshace en polvo.`;
  return { texto: t, aviso: t };
}

// ---------------------------------------------------------------- guardianes

/** Los números de un guardián a solas contra 4 personajes, por nivel del grupo (medidos: docs/BALANCE.md §58). Nunca por debajo del nivel 5. */
export const TABLA_GUARDIAN: { desde: number; pv: number; atq: number; golpe: string; ataques: number; cd: number; habilidad: string }[] = [
  { desde: 1, pv: 270, atq: 7, golpe: "4d8+10", ataques: 2, cd: 14, habilidad: "3d6" },
  { desde: 7, pv: 340, atq: 8, golpe: "4d10+11", ataques: 2, cd: 15, habilidad: "4d6" },
  { desde: 9, pv: 375, atq: 10, golpe: "3d10+12", ataques: 3, cd: 16, habilidad: "5d6" },
  { desde: 13, pv: 440, atq: 11, golpe: "4d10+13", ataques: 3, cd: 17, habilidad: "7d6" },
  { desde: 17, pv: 520, atq: 12, golpe: "6d10+14", ataques: 3, cd: 18, habilidad: "8d6" },
];

type Rasgo = { visible: string; habilidad: Criatura["habilidades"][number] };
const RASGO_TIERRA: Record<TierraHueso, (cd: number, dano: string) => Rasgo> = {
  Velmora: (cd, dano) => ({ visible: "Tocada por el hueso: una luz blanca le late bajo la piel y ciega a quien la mira de cerca",
    habilidad: { nombre: "Destello bajo la piel", descripcion: "La luz le estalla por las grietas de la piel.", salvacion: "con", cd, dano, tipo_dano: "radiante", condicion: "cegado", mitad_si_exito: true, recarga: 5 } }),
  Califato: (cd, dano) => ({ visible: "Tocada por el hueso: a su alrededor el aire quema y la arena se levanta sola",
    habilidad: { nombre: "Arena que se levanta", descripcion: "Un remolino de arena ardiente sale de la nada.", salvacion: "des", cd, dano, tipo_dano: "fuego", condicion: "derribado", mitad_si_exito: true, recarga: 5 } }),
  Skandia: (cd, dano) => ({ visible: "Tocada por el hueso: la cubre una escarcha que no se funde",
    habilidad: { nombre: "Escarcha que no se funde", descripcion: "El hielo corre por el suelo y atrapa los pies.", salvacion: "con", cd, dano, tipo_dano: "frío", condicion: "retenido", mitad_si_exito: true, recarga: 5 } }),
};

const nacido = (nombre: string, region: string, descripcion: string, velocidad: string, atributos: string, ataque: string, rasgos: string[], habilidad: Criatura["habilidades"][number], extra: Partial<Criatura> = {}): Criatura => ({
  nombre, categoria: "monstruo", peligro: 4, region, descripcion, ca: 14, pv: "12d10+36", velocidad, atributos, ataques: [`${ataque.split("|")[0]}: +6, 2d8+4 ${ataque.split("|")[1]}`], rasgos, habilidades: [habilidad], ...extra,
});
/** Monstruos que no existirían sin el hueso. No están en BESTIARIO: el catálogo y las partidas de antes no los conocen. */
export const NACIDOS: Record<string, Criatura> = {
  "La Cosida": nacido("La Cosida", "El lazareto de las Ciénagas",
    "Un bulto del alto de dos hombres hecho de brazos y piernas amputados, cosidos entre sí con hilo de cirujano. Las manos buscan a tientas; por las puntadas asoma una luz blanca.",
    "6 m", "FUE 18 DES 8 CON 18 INT 3 SAB 10 CAR 4", "Manotazos|contundente",
    ["Muchas manos: quien la golpea cuerpo a cuerpo puede quedar sujeto (indicación para ti)", "No ataca a quien lleva un enfermo en brazos; el canto de Sabel la calma (indicación para ti)", "Las puntadas arden: vulnerable al fuego"],
    { nombre: "Abrazo de suturas", descripcion: "Lanza hilo y manos para coser a la presa contra sí.", salvacion: "fue", cd: 14, dano: "3d6", tipo_dano: "contundente", condicion: "retenido", recarga: 5 }, { vulnerabilidades: [{ tipo: "fuego" }] }),
  "El Aguador de Sal": nacido("El Aguador de Sal", "El pozo viejo del oasis",
    "Una figura de aguador hecha de las ofrendas del pozo: cintas podridas, monedas verdes, huesos de dátil y costra de sal, con dos odres que no se vacían nunca.",
    "9 m", "FUE 17 DES 12 CON 16 INT 5 SAB 14 CAR 8", "Golpe de odre|contundente",
    ["Se detiene ante quien ofrece agua de su propio odre y ante una aguadora (indicación para ti)", "Hecho de sal y trapo: resiste el filo y la punta", "Junto al brocal se rehace; alejarlo del pozo lo debilita (indicación para ti)"],
    { nombre: "Chorro de salmuera", descripcion: "Vacía un odre de salmuera hirviente a la cara.", salvacion: "des", cd: 14, dano: "3d6", tipo_dano: "ácido", condicion: "cegado", mitad_si_exito: true, recarga: 5 }, { resistencias: [{ tipo: "cortante" }, { tipo: "perforante" }] }),
  "El Mascarón": nacido("El Mascarón", "La proa de la nave de Signy",
    "El mascarón de proa arrancado de su nave: una mujer de roble negro, sin piernas, que se arrastra con los brazos y muerde con dientes de hierro. Le gotea agua de mar de las vetas.",
    "9 m, nadar 12 m", "FUE 20 DES 9 CON 18 INT 6 SAB 12 CAR 12", "Brazos de roble|contundente",
    ["A una orden de la capitana vuelve a ser madera (indicación para ti)", "Madera embreada: vulnerable al fuego", "No se hunde ni se ahoga"],
    { nombre: "Embate de proa", descripcion: "Se lanza como una nave contra un muelle.", salvacion: "fue", cd: 14, dano: "3d6", tipo_dano: "contundente", condicion: "derribado", mitad_si_exito: true, recarga: 5 }, { vulnerabilidades: [{ tipo: "fuego" }] }),
};

/** La plantilla «tocada por el hueso» sobre una ficha que ya existe: mismos rasgos, habilidades y defensas; PV, CA y ataques según el nivel del grupo, y el rasgo visible de la tierra. */
export function tocada(base: Criatura, tierra: TierraHueso, nivel: number, custodioId?: string): Criatura {
  let t = TABLA_GUARDIAN[0]!;
  for (const x of TABLA_GUARDIAN) if (nivel >= x.desde) t = x;
  const rasgo = RASGO_TIERRA[tierra](t.cd, t.habilidad);
  const linea = base.ataques[0] ?? "Golpe: +5, 1d8 contundente";
  const tipoGolpe = /(cortante|perforante|contundente|fuego|frío|ácido|necrótico|radiante)/i.exec(linea)?.[1] ?? "contundente";
  const duro = (base.resistencias ?? []).some((r) => /cortante|perforante|contundente/.test(r.tipo)) ? 0.6 : 1; // con un arma corriente pega la mitad
  const pv = Math.round(t.pv * duro * (CUSTODIOS.find((c) => c.id === custodioId)?.guardian?.aguante ?? 1));
  return {
    ...base,
    nombre: base.nombre,
    peligro: 5,
    ca: Math.max(14, Math.min(16, base.ca + 1)),
    pv: String(pv),
    ataques: [`${linea.split(":")[0]!.replace(/\s*\(x\s*\d+\)/i, "")} (x${t.ataques}): +${t.atq}, ${t.golpe} ${tipoGolpe}`],
    rasgos: [rasgo.visible, ...base.rasgos.filter((r) => !/ataque m[uú]ltiple|multiataque|regenera/i.test(r))],
    habilidades: [rasgo.habilidad, ...base.habilidades],
    ...(tierra === "Skandia" ? { inmunidades: [...(base.inmunidades ?? []).filter((r) => r.tipo !== "frío"), { tipo: "frío" as const }] } : {}),
    tocada: custodioId ?? "suelta", // exenta de la dureza (ya escala aquí) y marca para retirar la plantilla
  };
}

const basePorNombre = (n: string): Criatura => NACIDOS[n] ?? buscarCriatura(n)!;

function sacarGuardian(partida: Partida, objetivo: string | undefined): Salida {
  const h = estadoHuesos(partida);
  const nivel = nivelGrupo(partida);
  const pieza = h.piezas.find((x) => tierraDe(x).toLowerCase() === (objetivo ?? "").toLowerCase()) ?? h.piezas.find((x) => estaEn(partida, custodio(x.custodio)));
  if (!pieza) throw new Error("Di de qué tierra es el guardián (objetivo: Velmora, Califato o Skandia).");
  const c = custodio(pieza.custodio);
  if (pieza.tomada) throw new Error("Esa pieza ya salió de allí: su guardián perdió lo que el hueso le dio.");
  if (!c.guardian?.criatura) return { texto: c.guardian ? `No hay criatura que sacar: el sitio mismo es el peligro. ${c.guardian.texto}` : `${c.quien} no tiene guardián: el asunto es entre personas.`, aviso: null };
  const def = tocada(basePorNombre(c.guardian.criatura), tierraDe(pieza), Math.max(NIVEL_MINIMO_GUARDIAN, nivel), c.id);
  const nombre = `${def.nombre}${partida.jefes[def.nombre] ? " (hueso)" : ""}`;
  const texto = aparecer(partida, def, nombre);
  const aviso = nivel < NIVEL_MINIMO_GUARDIAN ? `\n⚠ El grupo (nivel ${nivel}) NO puede con esto de frente: que se note y deja huir. Se puede volver más tarde o resolverlo sin pelear.` : "";
  return { texto: `${texto}\n${c.guardian.texto}${aviso}\nUsa habilidad_criatura con «${def.habilidades[0]!.nombre}» cuando recargue.`, aviso: `⚠️  ${nombre}: ${def.rasgos[0]!.replace(/^Tocada por el hueso: /, "")}.` };
}

/** Bestias que pueden aparecer sueltas, tocadas y con una astilla dentro. */
const SUELTAS: Record<TierraHueso, string[]> = { Velmora: ["Mantícora", "Ogro", "Wyverno"], Califato: ["Mantícora", "Basilisco"], Skandia: ["Oso blanco de los fiordos", "Trol de escarcha"] };

/** Muy de vez en cuando, el encuentro aleatorio es una bestia tocada (solo grupos de nivel 5+). Devuelve el texto para el DM o null. */
export function bestiaSuelta(partida: Partida, d: { tipo?: string; jefe?: unknown }): string | null {
  if (!reglasHuesos(partida) || d.jefe !== undefined || (d.tipo && d.tipo !== "combate") || nivelGrupo(partida) < NIVEL_MINIMO_GUARDIAN || tirar("1d100").total > PROB_BESTIA_SUELTA) return null;
  const lista = SUELTAS[tierraDeRegion(aqui(partida)?.region ?? "")];
  const n = lista[azar(lista.length)]!;
  return `🎲 ENCUENTRO raro: ${n} tocada por el hueso (lleva años con una astilla dentro). Sácala con usar_recurso {quien: cualquiera, recurso: "Hueso mayor", opcion: "bestia", objetivo: "${n}"}. Al saquearla (generar_botin {origen: "saqueo", criatura: "${n}"}) sale su astilla.`;
}
function sacarBestia(partida: Partida, objetivo: string | undefined): Salida {
  const tierra = tierraDeRegion(aqui(partida)?.region ?? "");
  const base = objetivo ? buscarCriatura(objetivo) : undefined;
  if (!base || base.categoria === "jefe") throw new Error("Di qué bestia del bestiario (objetivo); los jefes no se tocan.");
  const def = tocada(base, tierra, Math.max(NIVEL_MINIMO_GUARDIAN, nivelGrupo(partida)));
  return { texto: `${aparecer(partida, def, def.nombre)}\nLleva una astilla dentro (sale en generar_botin con criatura).`, aviso: `⚠️  ${def.nombre}: ${def.rasgos[0]!.replace(/^Tocada por el hueso: /, "")}.` };
}

/** Sacada la pieza, el guardián pierde la plantilla (la bestia) o muere en paz (lo nacido del hueso). */
export function retirarPlantilla(partida: Partida, custodioId: string): string[] {
  const out: string[] = [];
  for (const [k, j] of Object.entries(partida.jefes)) {
    if (j.definicion.tocada !== custodioId) continue;
    const base = BESTIARIO.find((c) => c.nombre === j.definicion.nombre);
    if (!base) { delete partida.jefes[k]; out.push(`${k} muere en paz: sin el hueso no hay nada que lo sostenga.`); continue; }
    const max = /d/.test(base.pv) ? tirar(base.pv).total : Number(base.pv);
    j.pv = Math.max(j.pv > 0 ? 1 : 0, Math.round((j.pv / j.pv_max) * max));
    j.pv_max = max;
    j.definicion = base;
    out.push(`${k} pierde poco a poco lo que el hueso le dio: vuelve a ser ${base.nombre}.`);
  }
  return out;
}

// ---------------------------------------------------------------- el hueso mayor

function rumor(partida: Partida): Salida {
  const h = estadoHuesos(partida);
  h.rumor ??= dia(partida);
  const c = custodio(h.piezas[0]!.custodio);
  const t = `Se cuenta que ${DIOS_HUESO} dejó un hueso partido en tres, una parte en cada tierra, y que quien las junte puede pedir una cosa.`;
  return { texto: `Cuéntalo como rumor, sin obligar a nadie: «${t}» Primera pista pública (${c.tierra}): «${c.pista}»`, aviso: `🗣️ Rumor: ${t}` };
}

function quienLleva(partida: Partida, t: TierraHueso): Personaje | undefined {
  return Object.values(partida.personajes).find((p) => p.inventario.includes(itemPieza(t)));
}

function pista(partida: Partida, p: Personaje): Salida {
  const h = estadoHuesos(partida);
  const i = h.piezas.findIndex((x) => p.inventario.includes(itemPieza(tierraDe(x))));
  if (i < 0) throw new Error(`${p.nombre} no lleva ninguna pieza.`);
  const sig = [1, 2].map((k) => h.piezas[(i + k) % 3]!).find((x) => !quienLleva(partida, tierraDe(x)));
  if (!sig) return { texto: "Las tres piezas están juntas: ya se puede pedir el deseo.", aviso: "🦴 Las tres piezas se quedan quietas, como si esperaran." };
  const como = ["tira hacia", "vibra cuando apunta hacia", "se enfría mirando hacia"][i]!;
  const rumbo: Record<TierraHueso, string> = { Velmora: "Velmora", Califato: "el Califato", Skandia: "Skandia" };
  const t = `🦴 La pieza de ${p.nombre} ${como} ${rumbo[tierraDe(sig)]}. No dice el sitio.`;
  return { texto: `${t} (Secreto: la tiene ${custodio(sig.custodio).quien}. Pista pública que puedes dejar caer: «${custodio(sig.custodio).pista}»)`, aviso: t };
}

function tomar(partida: Partida, p: Personaje, objetivo: string | undefined): Salida {
  const h = estadoHuesos(partida);
  const i = h.piezas.findIndex((x) => tierraDe(x).toLowerCase() === (objetivo ?? "").toLowerCase());
  const pieza = h.piezas[i];
  if (!pieza) throw new Error("Di qué pieza (objetivo: Velmora, Califato o Skandia).");
  if (pieza.tomada) throw new Error(`Esa pieza ya salió de su sitio${quienLleva(partida, tierraDe(pieza)) ? `: la lleva ${quienLleva(partida, tierraDe(pieza))!.nombre}` : " (añádela con modificar_personaje si la recuperan)"}.`);
  const c = custodio(pieza.custodio);
  const delRival = etapaRival(partida) >= 3 && piezaDelRival(h) === i;
  if (!delRival && !estaEn(partida, c)) throw new Error(`El grupo no está donde se guarda esa pieza (${c.lugar}). Muévelo primero con ubicacion. No se compra ni aparece en botín.`);
  pieza.tomada = true;
  h.rumor ??= dia(partida);
  p.inventario.push(itemPieza(tierraDe(pieza)));
  sumarRastro(partida, 2);
  const cambios = retirarPlantilla(partida, c.id);
  const sig = pista(partida, p);
  const t = `🦴 ${p.nombre} tiene la ${itemPieza(tierraDe(pieza))}.`;
  return { texto: `${t}${delRival ? " Se la han quitado al rival." : ` Consecuencia: ${c.si} (salvo que el grupo lo haya resuelto por uno de sus caminos).`}${cambios.length ? `\n${cambios.join("\n")}` : ""}\n${sig.texto}`, aviso: `${t}\n${sig.aviso}` };
}

const TIPOS_DESEO = ["revivir", "curar", "juramento", "pueblo", "caracteristica", "objeto"] as const;
const PROHIBIDO: [RegExp, string][] = [
  [/(resucit|reviv|devolv\w* la vida|vuelva a la vida)[^.]*\b(dios|diosa|dioses|ka'?i|kashi|neter)\b/i, "resucitar a un dios"],
  [/(encend|devolv|vuelva a brillar|reaviv)[^.]*\bel sol\b|\bsol\b[^.]*(vuelva|encend)/i, "encender el sol"],
  [/qui[eé]n[^.]*(mat[oó]|asesin)[^.]*dios/i, "saber quién mató a los dioses"],
  [/(m[aá]s|otros?|nuevos?|infinitos?|tres) deseos?/i, "pedir más deseos"],
];
const MATAR = /\b(mat\w+|muera|muerte de|asesin\w+|desaparezc\w+|elimin\w+|destru\w+)/i;
const REGENTES = /\b(regente|la madre de|el juez|papisa|visir|califa|rey\b|reina\b)/i;
function prohibido(texto: string, tipo: string): string | null {
  for (const [re, que] of PROHIBIDO) if (re.test(texto)) return que;
  if (tipo === "revivir" || !MATAR.test(texto)) return null; // «deshacer la muerte de mi padre, el rey» no es matar a nadie
  const t = limpiaObjeto(texto);
  if (REGENTES.test(texto) || BESTIARIO.some((c) => (c.categoria === "jefe" || c.regente) && t.includes(limpiaObjeto(c.nombre)))) return "matar a un regente o a un jefe con nombre";
  return null;
}

function deseo(partida: Partida, p: Personaje, d: ExtraHueso, ctx: CtxHuesos): Salida {
  const h = estadoHuesos(partida);
  if (h.deseo) throw new Error(`El deseo ya se pidió (${h.deseo.quien}: «${h.deseo.texto}»). El hueso es ceniza y no hay otro.`);
  const faltan = TIERRAS.filter((t) => !quienLleva(partida, t));
  if (faltan.length) throw new Error(`Faltan piezas: ${faltan.join(", ")}.`);
  const tipo = (d.tipo ?? "") as (typeof TIPOS_DESEO)[number];
  const texto = (d.deseo ?? "").trim();
  if (!TIPOS_DESEO.includes(tipo) || texto.length < 8) throw new Error(`El deseo necesita hueso: {tipo: ${TIPOS_DESEO.join("|")}, deseo: "lo que pide, con sus palabras", sobre?: a quién o qué, atributo?: para caracteristica}.`);
  const no = prohibido(texto, tipo);
  if (no) return { texto: `✋ El hueso no puede ${no}. NO se ha gastado: díselo al jugador antes de que siga, y que pida otra cosa.`, aviso: `🦴 Las piezas no responden: el hueso no puede ${no}. No se ha gastado nada.` };
  const sobre = d.sobre ? Object.values(partida.personajes).find((x) => x.nombre.toLowerCase() === d.sobre!.toLowerCase()) : undefined;
  const atr = d.atributo?.toLowerCase().slice(0, 3) as keyof Personaje["atributos"] | undefined;
  if (tipo === "caracteristica") {
    const q = sobre ?? p;
    if (!atr || q.atributos[atr] === undefined) throw new Error("Di qué característica sube (atributo: fue, des, con, int, sab o car).");
    if (q.atributos[atr] >= 20) throw new Error(`${q.nombre} ya tiene ${atr.toUpperCase()} ${q.atributos[atr]}: está en el tope. El hueso no se ha gastado.`);
  }
  if (tipo === "revivir") exigirAlma(partida, sobre?.nombre ?? d.sobre, "devolver");
  if (tipo === "revivir" && sobre && !sobre.condiciones.includes("muerto")) throw new Error(`${sobre.nombre} no está muerto. El hueso no se ha gastado.`);
  if (tipo === "juramento" && sobre && !sobre.juramento) throw new Error(`${sobre.nombre} no tiene juramento que romper. El hueso no se ha gastado.`);
  const pend = h.pendiente;
  if (!d.confirmar || !pend || pend.quien !== p.nombre || pend.tipo !== tipo) {
    h.pendiente = { quien: p.nombre, tipo, texto, sobre: d.sobre };
    return { texto: `⏸ Todavía NO se ha gastado. Repítele a quien juega ${p.nombre} lo que va a pasar («${texto}») y que es el ÚNICO deseo de la partida. Si lo confirma, repite la llamada con hueso: {..., confirmar: true, cita: sus palabras}. Cumple lo que quiso decir, sin trampas.`,
      aviso: `🦴 Las tres piezas esperan. ${p.nombre} va a pedir: «${texto}». Es el único deseo: ¿seguro?` };
  }
  ctx.exigirCita(d.cita);
  const q = sobre ?? p;
  let efecto = "Cúmplelo en la historia, entero y sin trampa: nárralo y deja consecuencias de que el mundo se ha enterado.";
  if (tipo === "revivir" && sobre) { sobre.condiciones = sobre.condiciones.filter((x) => x !== "muerto"); delete sobre.muerte; levantarse(sobre); sobre.pv = sobre.pv_max; efecto = `${sobre.nombre} vuelve a la vida con todos sus PV.`; }
  else if (tipo === "curar" && sobre) { sobre.heridas = []; sobre.enfermedades = []; sobre.robado = {}; efecto = `${sobre.nombre} queda sin heridas, mutilaciones, enfermedades ni esencia robada. Cualquier maldición contada en la historia, rota.`; }
  else if (tipo === "juramento" && sobre) { delete sobre.juramento; efecto = `El juramento de ${sobre.nombre} queda roto sin castigo.`; }
  else if (tipo === "caracteristica") { const antes = q.atributos[atr!]; q.atributos[atr!] = Math.max(antes, Math.min(20, antes + 2)); if (atr === "con") pvPorCon(q, antes); efecto = `${q.nombre}: ${atr!.toUpperCase()} ${antes} → ${q.atributos[atr!]}.`; }
  else if (tipo === "objeto") { p.inventario.push(d.sobre?.trim() || "Objeto legendario del deseo"); efecto = `${p.nombre} tiene ahora «${p.inventario.at(-1)}».`; }
  for (const t of TIERRAS) { const x = quienLleva(partida, t)!; x.inventario.splice(x.inventario.indexOf(itemPieza(t)), 1); }
  h.deseo = { quien: p.nombre, tipo, texto, dia: dia(partida), resultado: efecto };
  delete h.pendiente;
  anotarSuceso(partida, `${p.nombre} pidió el deseo del Hueso Mayor: ${texto}`);
  const fama = registrarHazana(partida, { quienes: Object.values(partida.personajes).map((x) => x.nombre), descripcion: `Juntaron el Hueso Mayor y pidieron un deseo: ${texto}`.slice(0, 200), magnitud: 4, tono: "gloria" });
  const t = `🦴 ${p.nombre} pide: «${texto}». Las tres piezas se vuelven ceniza.`;
  return { texto: `${t}\n${efecto}\n${fama}\nNo cuesta nada y no hay otro.`, aviso: `${t}${tipo === "pueblo" ? "" : ` ${efecto.startsWith("Cúmplelo") ? "" : efecto}`}`.trim() };
}

// ---------------------------------------------------------------- guía del DM

export function guiaHuesos(partida: Partida): string {
  const h = estadoHuesos(partida);
  const etapa = etapaRival(partida);
  const r = rival(h.rival.id);
  const i = piezaDelRival(h);
  if (h.rumor !== undefined) h.rival.visto = etapa;
  const piezas = h.piezas.map((x) => {
    const c = custodio(x.custodio);
    if (x.tomada) return `### ${c.tierra}: YA TOMADA${quienLleva(partida, c.tierra) ? ` (la lleva ${quienLleva(partida, c.tierra)!.nombre})` : ""}`;
    return `### ${c.tierra}: ${c.quien} — ${c.lugar}, ${c.sitio}
- Cree que es: ${c.cree} No la suelta porque: ${c.porque}
- Si se la llevan: ${c.si}
- Caminos: ${c.caminos.join(" / ")}
- Pista pública: ${c.pista}${c.guardian ? `\n- El hueso (${c.guardian.clase === "sitio" ? "tuerce el sitio" : c.guardian.criatura}): ${c.guardian.texto}` : "\n- Sin guardián: es un asunto entre personas."}`;
  }).join("\n");
  const perdidas = [
    ...(partida.trama?.arcos ?? []).flatMap((a) => (a.ata ?? []).map((x) => `${x.pj}: ${x.pierde}`)),
    ...Object.values(partida.personajes).flatMap((p) => (p.ganchos ?? []).map((g) => `${p.nombre}: ${g.texto}`)),
    ...Object.values(partida.personajes).filter((p) => p.condiciones.includes("muerto")).map((p) => `${p.nombre}: está muerto`),
    ...Object.values(partida.personajes).filter((p) => p.juramento).map((p) => `${p.nombre}: atado por un juramento`),
  ].slice(0, 8);
  return `## Huesos de dioses
Los huesos guardan poder. Todo va por usar_recurso {quien, recurso, opcion, objetivo, hueso}.
- recurso "Astilla" (la «${ASTILLA}»): opcion "repetir" (la tirada propia recién fallada), "golpe" (su próximo acierto es mágico, +2d6 radiante), "levantar" (objetivo: un caído a su lado, 1 PV, gasta la acción). Una por persona y combate. "examinar" (de qué dios), "engarzar" (objetivo: arma, armadura o amuleto; hueso: {monta: "Artificiero/Enano del grupo" o "herrero"}), "quitar".
- Rastro: ahora ${Math.round(rastroActual(partida))}. Usar y llevar huesos atrae a quien los busca (encuentro ya lo pesa); los días lo borran.
- Las astillas salen del botín y de bestias tocadas; no las regales. Las «de la luna»${astillasDeNueve(partida) ? " y las «de Neter»" : ""} son esquirlas que la gente les atribuye: la única reliquia de Kashi sigue siendo la Falange.${astillasDeNueve(partida) ? `\n- Engarzada, según de quién sea: ${Object.entries(TEXTO_DIOS).map(([d, t]) => `${NOMBRE_DIOS[d as Dios]}: ${t}`).join(" · ")} · sin nombre: un efecto al azar (puede ser malo).` : ""}

## El Hueso Mayor (SECRETO del DM: ni lo confirmes ni lo cuentes; que lo descubran jugando)
Un hueso de ${DIOS_HUESO}, partido en tres, una pieza en cada tierra. Juntas conceden UN deseo, sin precio y sin trampa.
${OLVIDADO.secreto}
- recurso "Hueso mayor": "rumor" (soltarlo, sin obligar), "guardian" (objetivo: tierra; saca su criatura a escena), "tomar" (objetivo: tierra; cuando se la ganen, allí), "pista" (una pieza señala la tierra de otra), "deseo" (hueso: {tipo: ${TIPOS_DESEO.join("|")}, deseo, sobre, atributo, confirmar, cita}).
- No puede: resucitar a un dios, encender el sol, matar a un regente o a un jefe con nombre, decir quién mató a los dioses ni dar más deseos. Si pide demasiado, avisa ANTES.
${h.deseo ? `EL DESEO YA SE PIDIÓ (${h.deseo.quien}: ${h.deseo.texto}). No hay más.` : `${piezas}
### Rival: ${r.nombre}
Quiere ${r.quiere}. ${r.trato} Ahora: ${h.rumor === undefined ? "todavía no se mueve" : etapa === 0 ? "aún no ha dado señales" : r.pasos[etapa - 1]}${etapa >= 3 ? ` (tiene la pieza de ${tierraDe(h.piezas[i]!)}: se la pueden quitar o negociar con «tomar»)` : ""}
${perdidas.length ? `### Lo que un deseo podría arreglar (que pese; no se lo ofrezcas tú)\n- ${perdidas.join("\n- ")}` : ""}`}`;
}

/** Una línea (≤200 caracteres) para el estado del DM, solo cuando viene al caso. */
export function estadoHuesosDM(partida: Partida): string {
  const h = partida.huesos;
  if (!reglasHuesos(partida) || !h || h.deseo || !Object.keys(partida.personajes).length) return "";
  const linea = (t: string) => `## Hueso mayor (secreto del DM)\n${t}`.slice(0, 200);
  if (TIERRAS.every((t) => quienLleva(partida, t))) return linea("Tienen las tres piezas: pueden pedir UN deseo (consultar_reglas huesos).");
  if (h.rumor === undefined) return nivelGrupo(partida) >= h.nivelRumor ? linea("Cuando venga bien, suelta el rumor: usar_recurso {recurso: \"Hueso mayor\", opcion: \"rumor\"}. Sin obligar.") : "";
  const cerca = h.piezas.find((x) => !x.tomada && estaEn(partida, custodio(x.custodio)));
  if (cerca) return linea(`Aquí hay una pieza (${custodio(cerca.custodio).quien}). Antes de narrarlo: consultar_reglas huesos.`);
  return etapaRival(partida) > (h.rival.visto ?? 0) ? linea("Tu rival ha avanzado: consultar_reglas huesos y que se note.") : "";
}

// ---------------------------------------------------------------- entrada

export function accionHuesos(partida: Partida, d: DatosHuesos, ctx: CtxHuesos): Salida {
  const p = pj(partida, d.quien);
  const op = (d.opcion ?? "").trim().toLowerCase();
  const x = d.hueso ?? {};
  const mayor = /mayor/i.test(d.recurso ?? "");
  if (p.en_sala || p.condiciones.includes("apagado")) throw new Error(`Los huesos de ${p.nombre} no responden: ${p.en_sala ? "en la Sala Sin Cielo no hay magia divina" : "la Primera Mano le apagó lo divino"}.`);
  if (!mayor && p.forma) throw new Error(`${p.nombre} es ${p.forma.nombre.toLowerCase()}: su equipo, astillas incluidas, está fundido con la forma. Que vuelva antes.`);
  if (mayor) {
    if (op === "rumor") return rumor(partida);
    if (op === "guardian" || op === "guardián") return sacarGuardian(partida, d.objetivo);
    if (op === "bestia") return sacarBestia(partida, d.objetivo);
    if (op === "tomar") return tomar(partida, p, d.objetivo);
    if (op === "pista") return pista(partida, p);
    if (op === "deseo") return deseo(partida, p, x, ctx);
  } else {
    if (op === "repetir") return repetir(partida, p, ctx);
    if (op === "golpe") return golpe(partida, p);
    if (op === "levantar") return levantar(partida, p, d.objetivo);
    if (op === "examinar") return examinar(partida, p);
    if (op === "engarzar") return engarzar(partida, p, d.objetivo, x.monta);
    if (op === "quitar") return quitar(partida, p, d.objetivo);
  }
  throw new Error(`Opción de huesos no válida: usa opcion ${mayor ? "rumor, guardian, tomar, pista, bestia o deseo" : "repetir, golpe, levantar, examinar, engarzar o quitar"} (consultar_reglas huesos).`);
}
