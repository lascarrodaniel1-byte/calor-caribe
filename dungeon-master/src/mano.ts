// La Mano Vacía (docs/MANO.md): acciones, la Primera Mano, la Sala Sin Cielo, la guía del DM y la línea del estado.
// Todo por `usar_recurso {recurso: "Mano Vacía", opcion, objetivo, mano: {...}}` (sin herramientas nuevas) y solo con `reglas_mano`.
// SECRETO DEL DM: `texto` es para el DM; `aviso` lo ven los jugadores y solo lleva la palma, el rumor y lo que ven en escena.
import type { Partida, Personaje } from "./estado.js";
import { aparecer, type Criatura } from "./bestiario.js";
import { tirar } from "./dados.js";
import { agregarCondicion } from "./condiciones.js";
import { distanciaPlano } from "./espacio.js";
import { turnoDe, puedeActuar } from "./combate.js";
import { salvacion } from "./reglas.js";
import { nvl } from "./niveles.js";
import { restarPV } from "./segador_base.js";
import { terminarFuria } from "./furia.js";
import { anotarSuceso } from "./repaso.js";
import { reglasDemonios } from "./demonios_base.js";
import { crearLarva } from "./demonios.js";
import {
  CELULAS, DIA_CENTENARIO, LOS_CINCO, PLAZO_APAGON, RECUERDOS, RESPUESTAS, RUMOR, SALAS, SIGNO, etapaPlazo, reglasCinco, reglasMano, sortearMano, tramoDeNivel,
  type Celula, type EstadoMano, type TierraMano,
} from "./mano_base.js";
import { PV_POR_FUERZA, reglasManoGrande, reglasManoMundo } from "./mano_mundo_base.js";
import { cirujano, GUIA_CIRUJANO, NIVEL_CIRUJANO, NOMBRE_CIRUJANO } from "./negador.js";
import { indicioGrande, organizarGrande } from "./mano_grande.js";
import { frenarGolpe, guiaMundo, lineasGolpe, mundoDe, textoGolpe } from "./mano_mundo.js";

export interface ExtraMano { celula?: string; como?: string; confirmar?: boolean; cita?: string; grupo?: number }
export interface DatosMano { quien: string; recurso?: string; opcion?: string; objetivo?: string; mano?: ExtraMano }
export interface CtxMano { exigirCita: (cita: string | undefined) => void }
interface Salida { texto: string; aviso: string | null }

export const esAccionDeMano = (recurso: string | undefined): boolean => /^\s*(la )?(mano vac[ií]a|devolver el fuego)/i.test(recurso ?? "");

/** La fuerza permanente que queda al devolver el fuego (BALANCE §61). */
export const FUERZA_DE_AESIR = 2;
/** El golpe de Æsir: parte de los PV máximos de la jefa; nunca la mata (BALANCE §61). */
export const GOLPE_AESIR = 0.2;
export const NOMBRE_JEFA = "La Primera Mano";
const igual = (a: string, b: string) => a.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim() === b.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const azar = (n: number) => (n < 2 ? 0 : tirar(`1d${n}`).total - 1); // un dado de una cara no existe
export const estadoMano = (p: Partida): EstadoMano => (p.mano ??= sortearMano(azar));
const dia = (p: Partida) => (p.reloj ? Math.floor(p.reloj.segundos / 86400) + 1 : 1);
const nivelGrupo = (p: Partida) => { const l = Object.values(p.personajes); return l.length ? Math.round(l.reduce((s, x) => s + x.nivel, 0) / l.length) : 1; };
const celula = (id: string): Celula => CELULAS.find((c) => c.id === id)!;
const respuesta = (h: EstadoMano) => RESPUESTAS.find((r) => r.id === h.respuesta)!;
const sala = (h: EstadoMano) => SALAS.find((s) => s.id === h.sala)!;
const jefa = (p: Partida) => Object.entries(p.jefes).find(([, j]) => j.definicion.nombre === NOMBRE_JEFA);
function pj(partida: Partida, nombre: string): Personaje {
  const p = Object.values(partida.personajes).find((x) => igual(x.nombre, nombre) || (!!x.jugador && igual(x.jugador, nombre)));
  if (!p) throw new Error(`No hay ningún personaje llamado «${nombre}».`);
  return p;
}
const palma = `🖐️ ${SIGNO[0]!.toUpperCase()}${SIGNO.slice(1)}.`;

// ---------------------------------------------------------------- señales y atentados

const SENALES = [
  `Rumor: «${RUMOR}» Una palma en la puerta de un templo cerrado; el sacristán la borra con prisa.`,
  "Alguien de la célula ayuda al grupo de verdad (pan fiado, una cura, un aviso de redada) y al irse se limpia ceniza de la mano.",
  "Una Palma los observa y les hace llegar una propuesta: les cuenta algo cierto y doloroso sobre la Inquisición y pide un favor pequeño.",
  "Uno de los Cinco pide verlos cara a cara, sin armas. Argumenta bien; no miente en nada de lo que dice, pero calla lo del año cien.",
  "La Sala los llama: ceniza tibia en las botas de alguien que vuelve de abajo. Queda poco.",
];
/** Atentados: solo consecuencias. */
const ATENTADOS: Record<TierraMano, string[]> = {
  Velmora: ["Un templo pequeño aún humea. No hay muertos; el viejo que lo cuidaba llora sobre una reliquia quebrada. En el muro, la palma.", "La procesión del disco se rompió: carros volcados, gente pisoteada, un niño que busca a su madre. Los inquisidores ya señalan a las brujas del barrio."],
  Califato: ["La sal de rito de un barrio entero no sirve: esta noche un muerto que se veló como siempre se ha removido. Pánico y nadie duerme. En el almacén, la palma.", "Un santón apareció muerto en su estera, sin lucha. Sus discípulos quieren sangre de quien sea."],
  Skandia: ["La casa del juramento ardió de noche: el jarl no puede jurar y las naves no salen. En una viga sin quemar, la palma.", "El altar de la casa larga está arrasado y el escalda que cantaba a los dioses, desaparecido. Culpan a la aldea vecina."],
};
export function tierraDe(region: string | undefined): TierraMano {
  return /califato/i.test(region ?? "") ? "Califato" : /skandia/i.test(region ?? "") ? "Skandia" : "Velmora";
}
const regionAqui = (p: Partida) => (p.mapa.posicion ? p.mapa.lugares[p.mapa.posicion]?.region : undefined);

function marcarSenal(partida: Partida, h: EstadoMano) {
  const t = String(tramoDeNivel(nivelGrupo(partida)));
  if (h.senales?.[t] !== undefined) throw new Error("Ya hubo una señal de la Mano en este tramo de niveles (una como mucho): sigue con lo que la mesa tenga entre manos.");
  (h.senales ??= {})[t] = dia(partida);
}
/** Ganchos y ataduras de los PJ, para que la señal toque a alguien. */
function ganchos(partida: Partida): string[] {
  return [
    ...(partida.trama?.arcos ?? []).flatMap((a) => (a.ata ?? []).map((x) => `${x.pj}: ${x.pierde}`)),
    ...Object.values(partida.personajes).flatMap((p) => (p.ganchos ?? []).map((g) => `${p.nombre}: ${g.texto}`)),
  ].slice(0, 6);
}
function senal(partida: Partida, h: EstadoMano): Salida {
  marcarSenal(partida, h);
  const t = tramoDeNivel(nivelGrupo(partida));
  const g = ganchos(partida);
  return { texto: `Señal de este tramo (nárrala de pasada, sin pedir nada): ${SENALES[t - 1]}${g.length ? `\nSi puedes, que toque a alguien: ${g[azar(g.length)]}` : ""}`, aviso: t === 1 ? `${palma} ${RUMOR}` : null };
}
function atentado(partida: Partida, h: EstadoMano): Salida {
  marcarSenal(partida, h);
  const l = ATENTADOS[tierraDe(regionAqui(partida))];
  let suelta = "";
  if (reglasDemonios(partida) && azar(3) === 0) try { suelta = `\nAl romper las reliquias soltaron algo, y no lo saben: ${crearLarva(partida, undefined, true).texto}`; } catch { /* ya hay dos */ }
  return { texto: `Cuenta solo las consecuencias, nunca cómo se hizo: ${l[azar(l.length)]} Deja que investiguen, ayuden o sigan su camino.${suelta}`, aviso: palma };
}

// ---------------------------------------------------------------- células, pistas, los Cinco

function fichaCelula(h: EstadoMano, c: Celula): string {
  const inf = h.infiltrados?.[c.id];
  return `### ${c.nombre}${inf ? ` = ${inf}` : ""} [${c.id}] (${c.tierra})${h.rotas?.includes(c.id) ? " — YA ROTA" : ""}
- De día: ${c.dia}. Perdió ${c.perdio}.
- Para la Mano: ${c.hace}. Guarda: ${c.guarda}.
- Se rompe: ${c.rompe}.`;
}
function laCelula(h: EstadoMano, partida: Partida, ref: string | undefined): Celula {
  const libre = h.celulas.map(celula).filter((c) => !h.rotas?.includes(c.id));
  if (ref) {
    const c = h.celulas.map(celula).find((x) => igual(x.id, ref) || igual(x.nombre, ref) || Object.entries(h.infiltrados ?? {}).some(([id, n]) => id === x.id && igual(n, ref)));
    if (!c) throw new Error(`Esa célula no existe en esta partida. Las de esta: ${h.celulas.join(", ")}.`);
    return c;
  }
  const t = tierraDe(regionAqui(partida));
  return libre.find((c) => c.tierra === t) ?? libre[0] ?? celula(h.celulas[0]!);
}
function infiltrar(partida: Partida, h: EstadoMano, objetivo: string | undefined, ref: string | undefined): Salida {
  const n = Object.values(partida.pnjs ?? {}).find((x) => igual(x.nombre, objetivo ?? ""));
  if (!n) throw new Error("Di qué PNJ ya conocido resulta ser de la Mano (objetivo: su nombre tal como está guardado con pnj).");
  const c = laCelula(h, partida, ref);
  (h.infiltrados ??= {})[c.id] = n.nombre;
  return { texto: `${n.nombre} es quien en la ficha se llama ${c.nombre}: conserva su nombre, su voz y lo que el grupo ya sabe; hereda la pérdida, la tarea y la forma de romperse. No lo escribas en su rol ni en nada que vea el grupo. Que se descubra jugando.\n${fichaCelula(h, c)}`, aviso: null };
}
function romper(partida: Partida, h: EstadoMano, objetivo: string | undefined, como: string | undefined): Salida {
  if (nivelGrupo(partida) < nvl(3)) throw new Error("Con el grupo por debajo del nivel 5 las células aún no se abren: deja que sospechen.");
  if (!como || como.trim().length < 12) throw new Error("Di cómo lo han conseguido en la escena (mano: {como: …}): no se rompe solo.");
  const c = laCelula(h, partida, objetivo);
  if (h.rotas?.includes(c.id)) throw new Error(`${c.nombre} ya contó lo que sabía.`);
  (h.rotas ??= []).push(c.id);
  const n = h.rotas.length, s = sala(h);
  const trozo = n <= 3 ? s.trozos[n - 1]! : "nada nuevo sobre el camino";
  return { texto: `${c.nombre} se rompe. Entrega: ${c.guarda}. Camino a la Sala (${Math.min(n, 3)}/3): ${trozo}.${n >= 3 ? `\nYa tienen las tres: la Sala Sin Cielo está ${s.donde}. Se entra con usar_recurso mano opcion «sala».` : ""}`, aviso: null };
}
function pista(h: EstadoMano): Salida {
  const i = h.pistas ?? 0, r = respuesta(h);
  if (i >= 3) throw new Error("Ya encontraron las tres pistas sobre la Caída.");
  h.pistas = i + 1;
  return { texto: `Pista ${i + 1}/3 sobre quién mató a los dioses (preséntala como un hallazgo, sin explicarla): ${r.pistas[i]}`, aviso: null };
}
/** De los Cinco, los que ya no la sostienen: convencidos o muertos. */
const perdidos = (h: EstadoMano): number => new Set([...(h.convencidos ?? []), ...(h.caidos ?? [])]).size;
/** Saca a combatir a uno de los Cinco (de momento, El Cirujano). */
function sacarCinco(partida: Partida, h: EstadoMano, objetivo: string | undefined, grupo: number | undefined): Salida {
  const c = LOS_CINCO.find((x) => igual(x.id, objetivo ?? "") || igual(x.nombre, objetivo ?? ""));
  if (c?.id !== "cirujano") throw new Error("De los Cinco, el que tiene ficha de combate es El Cirujano (objetivo: cirujano). Los demás se hablan, se convencen o huyen.");
  if (h.caidos?.includes(c.id)) throw new Error(`${c.nombre} ya murió.`);
  if (h.convencidos?.includes(c.id)) throw new Error(`${c.nombre} ya no la sostiene: no pelea contra el grupo.`);
  if (partida.jefes[NOMBRE_CIRUJANO]) throw new Error(`${c.nombre} ya está en escena.`);
  if (nivelGrupo(partida) < NIVEL_CIRUJANO) throw new Error(`Con el grupo por debajo del nivel ${NIVEL_CIRUJANO}, El Cirujano no se deja encontrar.`);
  const t = aparecer(partida, cirujano(grupo ?? Object.keys(partida.personajes).length, nivelGrupo(partida)), NOMBRE_CIRUJANO);
  return { texto: `${t}\nHabla poco y con respeto; no disfruta. Cede ante ${c.dobla}. Que el agua esté a la vista en la escena (cubos, un pozo, lluvia): es su debilidad y tienen que poder descubrirla.`, aviso: "Un hombre con delantal de cuero limpia una hoja corta, sin prisa, y os mira las manos." };
}
function convencer(h: EstadoMano, objetivo: string | undefined, como: string | undefined): Salida {
  const c = LOS_CINCO.find((x) => igual(x.id, objetivo ?? "") || igual(x.nombre, objetivo ?? ""));
  if (!c) throw new Error(`Di a quién de los Cinco (objetivo: ${LOS_CINCO.map((x) => x.id).join(", ")}).`);
  if (!como || como.trim().length < 12) throw new Error("Di con qué lo han convencido (mano: {como: …}); antes pide la prueba que toque.");
  if (!(h.convencidos ??= []).includes(c.id)) h.convencidos.push(c.id);
  const n = perdidos(h);
  return { texto: `${c.nombre} (${c.quien}) deja de sostenerla. ${n >= 3 ? "Tres de los Cinco: la cúpula se parte. En la Sala ella está sola, sin escolta." : `Van ${n} de los 3 que parten la cúpula.`}`, aviso: null };
}

// ---------------------------------------------------------------- la Sala y la jefa

function entrar(partida: Partida, h: EstadoMano): Salida {
  if ((h.rotas?.length ?? 0) < 3) throw new Error(`Para hallar la Sala hacen falta tres pistas de tres células distintas (van ${h.rotas?.length ?? 0}). Ningún hechizo ni rito la encuentra.`);
  for (const p of Object.values(partida.personajes)) p.en_sala = true;
  const b = Object.values(partida.personajes).filter((p) => p.clase === "Berserker de Ceniza" && !p.sin_furia);
  return { texto: `El grupo entra en la Sala Sin Cielo (${sala(h).donde}), dentro del cadáver de Æsir. Aquí no hay magia divina: imposición, castigo, poderes del Segador y astillas no responden (el programa los rechaza).${b.length ? `\n${b.map((p) => p.nombre).join(" y ")}: el fuego de Æsir lo reconoce. La furia sale más fácil (+2 usos) y pega más (+1d6), pero cuesta apagarla. El cuerpo tira de su fuego: quiere que vuelva. Si quiere devolverlo, que lo diga él: nunca lo empujes.` : "\nSin Berserker en el grupo: si quieres esa baza, un PNJ Berserker puede llevarla (opcion «devolver», objetivo: su nombre)."}\nSi se descubre aquí: el fuego de los Berserkers es el de Æsir.`,
    aviso: "🕳 El aire está tibio y no hay eco. Aquí ninguna plegaria contesta." };
}
function salir(partida: Partida): Salida {
  for (const p of Object.values(partida.personajes)) delete p.en_sala;
  return { texto: "Salen de la Sala: la magia divina vuelve y la furia es la de siempre.", aviso: "🕳 Vuelve a haber eco." };
}

/** PV por [3 PJ, 4 PJ] y nivel (BALANCE §61). */
export const AJUSTE_JEFA = { pv15: [260, 455] as [number, number], pv17: [265, 440] as [number, number] };
/** La jefa, medida para su grupo (BALANCE §61): PV y golpes según cuántos son y su nivel. */
export function primeraMano(grupo: number, nivel: number): Criatura & { mano_vacia: true } {
  const alto = nivel >= nvl(15);
  const g = Math.max(3, Math.min(6, grupo)), pocos = g === 3;
  const pv = (alto ? AJUSTE_JEFA.pv17 : AJUSTE_JEFA.pv15)[pocos ? 0 : 1] + Math.max(0, g - 4) * 110;
  const veces = pocos ? 2 : 3, legendarias = pocos ? 1 : 2;
  return {
    nombre: NOMBRE_JEFA, mano_vacia: true, categoria: "jefe", peligro: 5, region: "La Sala Sin Cielo",
    descripcion: "Una anciana menuda, de manos desnudas. Donde apoya los dedos, las cosas dejan de brillar.",
    ca: alto ? 19 : 18, pv: String(pv), velocidad: "9 m", atributos: "FUE 14 DES 18 CON 20 INT 18 SAB 22 CAR 20",
    ataques: [`Mano desnuda (x${veces}): +${alto ? 13 : 12}, 2d8+${alto ? 8 : 6} necrótico`],
    rasgos: [`${legendarias} acciones legendarias por ronda (Otra mano)`, "Resistencia legendaria (3/día)", "Lo divino que toca se apaga (usar_recurso Mano Vacía, opcion «apagar»; gasta un recuerdo)", "Solo alcanza lo que toca: nada a distancia", "Fuera de la Sala se consume: pierde PV cada asalto y muere en una hora"],
    habilidades: [
      { nombre: "Nadie vino", descripcion: "Cuenta, en voz baja, a quién dejaron morir los dioses. Quien la oiga a 9 m duda de lo que defiende.", salvacion: "sab", cd: alto ? 19 : 17, condicion: "asustado (hasta el fin de su siguiente turno)", recarga: 5 },
      { nombre: "Otra mano", descripcion: "Acción legendaria (1). Un golpe más: atacar {legendaria: true} con Mano desnuda." },
    ],
    botin: "Nada: lo que llevaba encima se le ha ido olvidando.",
  };
}
function sacarJefa(partida: Partida, h: EstadoMano, grupo: number | undefined): Salida {
  if (h.vencida) throw new Error("La Primera Mano ya cayó.");
  if (jefa(partida)) throw new Error("La Primera Mano ya está en escena.");
  const pjs = Object.values(partida.personajes);
  if (!pjs.some((p) => p.en_sala)) throw new Error("Solo se la encuentra en la Sala Sin Cielo (opcion «sala»).");
  const def = primeraMano(grupo ?? pjs.length, nivelGrupo(partida));
  h.recuerdos ??= RECUERDOS;
  const f = reglasManoMundo(partida) ? h.mundo?.fuerza ?? 0 : 0;
  if (f) def.pv = String(Math.round(Number(def.pv) * (1 + f * PV_POR_FUERZA)));
  const t = aparecer(partida, def, NOMBRE_JEFA);
  const solos = perdidos(h) >= 3;
  return { texto: `${t}\n${solos ? "Los Cinco la han dejado o han caído: no hay escolta." : "La escolta que quede son dos o tres Palmas (PNJ): gente conocida, que puede soltar el arma."}\nHabla antes de pelear y escucha. Su mentira: ${respuesta(h).mentira}`, aviso: "Una anciana menuda os mira desde el fondo de la Sala, con las manos desnudas." };
}
const OLVIDOS = ["no recuerda el nombre de su madre", "no recuerda cómo se llama el muchacho al que crio", "pregunta qué día es, y de qué año", "no sabe por qué odia a los sacerdotes", "ya no recuerda quién mató a los dioses: lo que protegía se ha perdido"];
const divino = (p: Personaje) => !!(p.juramento || p.clase === "Segador" || p.clase === "Caballero Juramentado" || (p.ceniza ?? 0) > 0 || (p.deuda ?? 0) > 0 || p.hueso?.length || p.inventario.some((x) => /astilla|reliquia|hueso/i.test(x)));
function apagar(partida: Partida, h: EstadoMano, objetivo: string | undefined): Salida {
  const j = jefa(partida);
  if (!j || j[1].pv <= 0) throw new Error("La Primera Mano no está en pie en escena.");
  if (h.duda) throw new Error("Duda: ya no apaga a nadie.");
  if ((h.recuerdos ?? 0) <= 0) throw new Error("No le quedan recuerdos que gastar: ya no puede apagar. Pega con la mano como cualquiera.");
  const p = pj(partida, objetivo ?? "");
  const d = distanciaPlano(partida, j[0], p.nombre);
  if (d && d.metros > 2.2) throw new Error(`Solo apaga lo que toca: está a ${d.metros} m de ${p.nombre} (muévela antes).`);
  if (partida.combate) {
    const t = turnoDe(partida, j[0]);
    if (t.habilidad) throw new Error("Ya usó su habilidad este asalto.");
    t.habilidad = true;
  }
  const algo = divino(p);
  const s = salvacion(p, "con", nivelGrupo(partida) >= nvl(15) ? 20 : 18);
  const dados = tirar(algo ? "10d8" : "5d8").total;
  const dano = s.exito ? Math.floor(dados / 2) : dados;
  const resto = restarPV(p, dano).texto;
  if (!s.exito && algo) { p.ceniza = 0; delete p.ceniza_fija; if (p.deuda) p.deuda = 0; agregarCondicion(p.condiciones, "apagado"); }
  const olvido = OLVIDOS[RECUERDOS - h.recuerdos!]!;
  h.recuerdos!--;
  const t = `🖐️ La anciana toca a ${p.nombre}: ${s.texto}. ${dano} de daño${s.exito ? "" : algo ? "; lo divino que lleva se apaga (votos, reliquias, Deuda y Ceniza), hasta un descanso largo" : ""}. ${resto}`.trim();
  return { texto: `${t}\nLe cuesta un recuerdo (quedan ${h.recuerdos}): ${olvido}. Que se le note.`, aviso: t };
}
function sacar(partida: Partida, h: EstadoMano, como: string | undefined): Salida {
  const j = jefa(partida);
  if (!j || j[1].pv <= 0) throw new Error("La Primera Mano no está en pie en escena.");
  if (h.fuera !== undefined) throw new Error("Ya está fuera. Si consigue volver a entrar: opcion «regresa».");
  if (!como || como.trim().length < 12) throw new Error("Sacarla cuesta: pide maniobras (agarrar, empujar) o un plan que funcione, asalto a asalto hasta la puerta, y di cómo lo han logrado (mano: {como: …}).");
  h.fuera = 0;
  return { texto: "La han sacado de la Sala: desde ahora, cada asalto pierde fuerza (el programa lo aplica en siguiente_asalto) y en una hora muere. Hará lo que sea por volver a entrar: tienen que cerrarle el paso. Si lo consigue: opcion «regresa».", aviso: "Al cruzar la puerta, a la anciana se le echan encima los años." };
}
function regresa(partida: Partida, h: EstadoMano): Salida {
  if (h.fuera === undefined || !jefa(partida)) throw new Error("No está fuera de la Sala.");
  delete h.fuera;
  return { texto: "Vuelve a estar dentro: deja de consumirse (lo perdido no lo recupera).", aviso: "La anciana cruza la puerta de vuelta y respira." };
}
/** Cada asalto fuera de la Sala. */
export function consumirJefa(partida: Partida): string[] {
  const h = partida.mano;
  const j = h?.fuera !== undefined ? jefa(partida) : undefined;
  if (!h || !j || j[1].pv <= 0) return [];
  h.fuera = h.fuera! + 1;
  const pierde = Math.ceil(j[1].pv_max * 0.04);
  j[1].pv = Math.max(0, j[1].pv - pierde);
  return [`Los años alcanzan a ${j[0]}: pierde ${pierde} PV (${j[1].pv}/${j[1].pv_max}).`];
}
function dudar(partida: Partida, h: EstadoMano, como: string | undefined): Salida {
  if ((h.pistas ?? 0) < 2) throw new Error("Para que dude de su mentira hay que ponerle delante al menos dos pistas sobre la Caída.");
  if ((h.recuerdos ?? RECUERDOS) <= 0) throw new Error("Ya no recuerda la mentira: no hay de qué hacerla dudar.");
  if (!como || como.trim().length < 12) throw new Error("Di qué le han puesto delante (mano: {como: …}) y pide una prueba difícil antes.");
  h.duda = true;
  return { texto: `Duda. La verdad: ${respuesta(h).verdad}\nDeja de apagar a nadie; puede rendirse, contarlo o pedir que la saquen. Que decida el grupo qué hacer con ella.`, aviso: "La anciana baja las manos." };
}

function devolver(partida: Partida, h: EstadoMano, d: DatosMano, ctx: CtxMano): Salida {
  const x = d.mano ?? {};
  const esPnj = !!d.objetivo && !Object.values(partida.personajes).some((p) => igual(p.nombre, d.objetivo!));
  const p = pj(partida, esPnj ? d.quien : d.objetivo ?? d.quien);
  if (!esPnj && p.clase !== "Berserker de Ceniza") throw new Error("Solo quien lleva el fuego de Æsir puede devolverlo: un Berserker de Ceniza.");
  if (!esPnj && p.sin_furia) throw new Error(`${p.nombre} ya devolvió el fuego.`);
  const j = jefa(partida);
  if (!j || j[1].pv <= 0 || !p.en_sala) throw new Error("El fuego solo vuelve dentro de la Sala, con la Primera Mano delante y en pie.");
  const quien = esPnj ? d.objetivo! : p.nombre;
  if (esPnj) {
    if (!Object.values(partida.pnjs ?? {}).some((x) => igual(x.nombre, quien))) throw new Error(`«${quien}» no es un PNJ guardado: solo puede ser un Berserker que la mesa ya conozca (guárdalo con pnj).`);
    if (h.pnj_fuego) throw new Error(`${h.pnj_fuego} ya devolvió el suyo: solo un PNJ puede hacerlo.`);
    h.pnj_fuego = quien;
  }
  if (!esPnj) {
    const no = puedeActuar({ tipo: "pj", nombre: p.nombre, p });
    if (no) throw new Error(`${no}.`);
    if (!x.confirmar || h.pendiente?.quien !== p.nombre) {
      h.pendiente = { quien: p.nombre };
      return { texto: `⏸ Todavía NO ha pasado nada. Dile a quien juega a ${p.nombre}, tal cual: perderá la furia PARA SIEMPRE; a cambio Æsir despierta un instante y golpea a la anciana (no la mata por sí solo) y le queda una fuerza permanente. Puede negarse. Si lo confirma, repite la llamada con mano: {confirmar: true, cita: sus palabras}.`,
        aviso: `🔥 El cuerpo tira del fuego de ${p.nombre}. Devolverlo es perder la furia para siempre. ¿Seguro?` };
    }
    ctx.exigirCita(x.cita);
    terminarFuria(p, "vuelve a su dueño");
    p.sin_furia = true;
    p.atributos.fue = Math.min(24, p.atributos.fue + FUERZA_DE_AESIR);
    delete h.pendiente;
    anotarSuceso(partida, `${p.nombre} devolvió el fuego`);
  }
  const golpe = Math.round(j[1].pv_max * GOLPE_AESIR);
  j[1].pv = Math.max(1, j[1].pv - golpe);
  const t = `🔥 ${quien} devuelve el fuego. Algo inmenso abre los ojos un instante y golpea a la anciana: ${golpe} de daño.`;
  return { texto: `${t} (${j[1].pv}/${j[1].pv_max} PV. Sigue en pie: el combate lo termina el grupo.)${esPnj ? "" : `\n${quien} ya no tiene furia. Le queda la fuerza de Æsir: FUE ${p.atributos.fue}, +2 al daño cuerpo a cuerpo y la piel que no cede (resistencia a contundente, cortante y perforante).`}`, aviso: `${t}${esPnj ? "" : ` ${quien} ya no tiene furia, pero la fuerza se queda.`}` };
}

function fin(partida: Partida, h: EstadoMano, como: string | undefined): Salida {
  if (!como || como.trim().length < 12) throw new Error("Di cómo ha acabado (mano: {como: …}).");
  h.vencida = true;
  delete h.fuera;
  for (const p of Object.values(partida.personajes)) delete p.en_sala;
  anotarSuceso(partida, "Se detuvo a la Mano Vacía");
  return { texto: "La Mano Vacía queda deshecha como orden: no habrá Centenario ni más apagones (si los hubo, se van levantando). Quedan personas sueltas con sus razones: que el mundo decida qué hace con ellas. La partida sigue.", aviso: "🖐️ No volverán a pintar palmas. Los ritos prenden otra vez." };
}

// ---------------------------------------------------------------- guía del DM y estado

const APAGADAS: TierraMano[] = ["Califato", "Skandia", "Velmora"];
function textoPlazo(partida: Partida): string {
  const e = etapaPlazo(dia(partida));
  if (e === 0) return `El Centenario de la Caída cae en el día ${DIA_CENTENARIO} de la campaña (hoy ${dia(partida)}). Aún no se nota.`;
  if (e === 1) return "Faltan menos de noventa días para el Centenario: procesiones, mercaderes de reliquias, miedo. Que se oiga hablar de la fecha.";
  if (e === 2) return "Falta un mes: la Inquisición quema más, la Mano se arriesga, el disco del sol amanece un poco más pálido.";
  const tierras = APAGADAS.slice(0, e - 2);
  return `El Centenario pasó sin que la detuvieran: primer apagón. En ${tierras.join(" y ")} el rito de sal y fuego ya no prende (los muertos sin enterrar se alzan) y la magia divina llega a ratos. Se extiende cada ${PLAZO_APAGON} días. No es el final: deteniendo a la Primera Mano vuelve a prender.`;
}

export function guiaMano(partida: Partida): string {
  const h = estadoMano(partida);
  h.plazo_visto = etapaPlazo(dia(partida));
  const g = ganchos(partida);
  if (h.vencida) return "## La Mano Vacía\nDeshecha. Quedan personas sueltas con sus razones.";
  const mundo = reglasManoMundo(partida) ? `\n\n${guiaMundo(partida)}` : "";
  return `## La Mano Vacía (SECRETO del DM salvo la palma de ceniza y el rumor)
Creen que los dioses eran amos y su muerte una liberación; todo resto divino (reliquias, huesos, votos, fe) es una cadena. Aciertan en parte: la Inquisición quema inocentes y muchos de ellos perdieron a alguien. Son personas: que tengan razones, miedo y gente a la que quieren. Atentan contra templos, procesiones, sal de rito y sacerdotes; narra solo las consecuencias. Firma: ${SIGNO}. Células de cinco que no se conocen; rangos Dedo, Palma y los Cinco.
El plan (solo la cúpula): en el Centenario, apagar con el cuerpo de Æsir lo último de los dioses. Se llevaría la magia divina y el rito: todos los muertos se alzarían.
${textoPlazo(partida)}
No escribas el plan, lo de Æsir ni quién es de la Mano en premisas, objetivos, roles de PNJ ni nada que vea la mesa hasta que lo hayan oído en escena.
Ritmo: como mucho una señal por tramo (niveles 1-4, 5-8, 9-12, 13-14, 15+). No compite con arcos ni huesos. Se puede combatir, infiltrarse, dividirlos contando el plan o unirse. Chocan con la Inquisición, los Juramentados, los Segadores y quien busque el Hueso Mayor (quieren destruirlo).
Acciones (usar_recurso {quien, recurso: "Mano Vacía", opcion, objetivo, mano}): senal, atentado, celula (objetivo: id), infiltrar (objetivo: PNJ querido; mano.celula), romper (objetivo: id; mano.como), pista, convencer (objetivo: ${LOS_CINCO.map((c) => c.id).join("/")}; mano.como), sala, salir, jefa, apagar (objetivo: PJ), sacar (mano.como: exige maniobras), regresa, dudar (mano.como), devolver (objetivo: Berserker; mano.confirmar y cita), fin (mano.como).${reglasDemonios(partida) ? "\nLo que no saben: los demonios les susurran y se alimentan de lo que rompen (consultar_reglas demonios). Creen de buena fe que liberan al mundo; si se lo demuestran a uno, duda de verdad." : ""}

## Quién mató a los dioses, ESTA partida (no lo digas; que las pistas lleven)
${respuesta(h).verdad}
La mentira de la Primera Mano: ${respuesta(h).mentira}

## La Sala Sin Cielo
${sala(h).donde}, dentro del cadáver de Æsir. Sin magia divina ni para hallarla. Tres células, tres trozos (van ${h.rotas?.length ?? 0}/3). Hilo erudito: ¿por qué el cuerpo del dios de Skandia acabó tan lejos?

## La Primera Mano
De niña tocó a un dios que moría y se le quedó dentro su muerte: lo divino que toca se apaga. No lo ha hecho todo ella porque fuera de la Sala la alcanzan sus 99 años (muere en una hora), porque solo apaga lo que toca, y porque cada vez olvida algo: si gasta demasiado olvida lo que protege (recuerdos: ${h.recuerdos ?? RECUERDOS}/${RECUERDOS}). Por eso necesita manos ajenas y el cuerpo de Æsir. Se gana peleando, sacándola, haciéndole gastar recuerdos, con la duda o volviendo a los Cinco contra ella.
Berserkers: la Mano los teme y los caza (son restos de un dios que andan). Pista temprana: Berserkers desaparecidos en Skandia.

## Los Cinco${h.convencidos?.length ? ` (convencidos: ${h.convencidos.join(", ")})` : ""}${h.caidos?.length ? ` (muertos: ${h.caidos.join(", ")})` : ""}
${LOS_CINCO.map((c) => `- ${c.nombre} [${c.id}]: ${c.quien}. Quiere ${c.quiere}. Cede ante ${c.dobla}.`).join("\n")}${reglasCinco(partida) ? `\n${GUIA_CIRUJANO}` : ""}

## Células de esta partida
${h.celulas.map((id) => fichaCelula(h, celula(id))).join("\n")}${g.length ? `\n\n## A quién puede tocar (ataduras y ganchos de los PJ)\n- ${g.join("\n- ")}` : ""}${mundo}`;
}

/** Unas líneas (≤300; con un PNJ infiltrado, lo suyo) para el estado del DM, solo cuando viene al caso. `huesos`: la línea de huesos de este turno (no competir). */
export function estadoManoDM(partida: Partida, huesos = ""): string {
  const secreto = secretoManoDM(partida, huesos);
  if (!reglasManoMundo(partida) || Object.values(partida.personajes).some((p) => p.en_sala)) return secreto;
  const invita = secreto.includes('opcion: "senal"');
  // Nunca dos bloques largos: con un secreto largo (infiltrados, una pieza de hueso) el golpe va en una línea; el golpe desplaza a la invitación a una señal.
  const golpe = lineasGolpe(partida, !invita && (secreto.length > 200 || (!!huesos && !/rumor/i.test(huesos))));
  return [golpe && invita ? "" : secreto, golpe].filter(Boolean).join("\n\n");
}
function secretoManoDM(partida: Partida, huesos: string): string {
  const h = partida.mano;
  if (!reglasMano(partida) || !h || h.vencida || !Object.keys(partida.personajes).length) return "";
  const linea = (t: string) => `## Mano Vacía (secreto del DM)\n${t}`.slice(0, 200);
  if (Object.values(partida.personajes).some((p) => p.en_sala)) return linea("En la Sala Sin Cielo: sin magia divina (al irse: opcion «salir»). Antes de narrar: consultar_reglas mano.");
  // Quien ya es de la Mano: sin esto el DM no lo sabría al sacarlo a escena y le inventaría otra historia.
  // Lo esencial va aquí mismo: con solo «consulta la guía», el DM de verdad no la abría y contaba otra cosa.
  const dentro = Object.entries(h.infiltrados ?? {}).filter(([id]) => !h.rotas?.includes(id));
  if (dentro.length) return `## Mano Vacía (secreto del DM: esto MANDA sobre cualquier otra explicación)\n${dentro.map(([id, n]) => {
    const c = celula(id);
    return `- ${n} es de la Mano Vacía, el grupo secreto que ataca lo que queda de los dioses y firma con ${SIGNO}; el grupo no lo sabe. Perdió ${c.perdio}. Para ellos ${c.hace}. Si lo descubren, que mienta, tema o lo cuente según eso; se rompe así: ${c.rompe}.`;
  }).join("\n")}\nMás: consultar_reglas mano.`;
  const e = etapaPlazo(dia(partida));
  if (h.senales && e > (h.plazo_visto ?? 0)) return linea(e >= 3 ? "Pasó el Centenario: hay apagón. consultar_reglas mano y que se note." : "Se acerca el Centenario: consultar_reglas mano y que se oiga.");
  // Los huesos van primero; la invitación a soltar su rumor solo manda en los primeros niveles (si no, taparía a la Mano para siempre).
  const hayOtra = !!huesos && (tramoDeNivel(nivelGrupo(partida)) === 1 || !/rumor/i.test(huesos));
  if (hayOtra || partida.combate || nivelGrupo(partida) < 2 || h.senales?.[String(tramoDeNivel(nivelGrupo(partida)))] !== undefined) return "";
  return `## Mano Vacía (secreto del DM)\nSi sale un templo, un rito, sal o un incendio, puede ser cosa suya: que quede ${SIGNO} en un muro, sin explicarla. Regístralo con usar_recurso {recurso: "Mano Vacía", opcion: "senal"} o "atentado" (una sola vez en este tramo).`;
}

// ---------------------------------------------------------------- entrada

export function accionMano(partida: Partida, d: DatosMano, ctx: CtxMano): Salida {
  pj(partida, d.quien);
  const h = estadoMano(partida);
  const op = (/devolver el fuego/i.test(d.recurso ?? "") ? "devolver" : d.opcion ?? "").trim().toLowerCase().replace("señal", "senal");
  const x = d.mano ?? {};
  if (h.vencida && op !== "salir") throw new Error("La Mano Vacía ya está deshecha.");
  if (reglasManoMundo(partida)) {
    if (op === "golpe") return { texto: textoGolpe(partida), aviso: null };
    if (reglasManoGrande(partida)) {
      if (/^gran.?golpe$/.test(op)) return { texto: organizarGrande(partida, mundoDe(partida), d.objetivo, x.como), aviso: null };
      if (op === "indicio") return indicioGrande(partida, mundoDe(partida), x.como);
    }
    if (op === "frenar") return frenarGolpe(partida, d.objetivo, x.como);
  }
  switch (op) {
    case "senal": return senal(partida, h);
    case "atentado": return atentado(partida, h);
    case "celula": case "célula": return { texto: fichaCelula(h, laCelula(h, partida, d.objetivo)), aviso: null };
    case "infiltrar": return infiltrar(partida, h, d.objetivo, x.celula);
    case "romper": return romper(partida, h, d.objetivo, x.como);
    case "pista": return pista(h);
    case "convencer": return convencer(h, d.objetivo, x.como);
    case "cinco": if (!reglasCinco(partida)) break; return sacarCinco(partida, h, d.objetivo, x.grupo);
    case "sala": return entrar(partida, h);
    case "salir": return salir(partida);
    case "jefa": return sacarJefa(partida, h, x.grupo);
    case "apagar": return apagar(partida, h, d.objetivo);
    case "sacar": return sacar(partida, h, x.como);
    case "regresa": return regresa(partida, h);
    case "dudar": return dudar(partida, h, x.como);
    case "devolver": return devolver(partida, h, d, ctx);
    case "fin": return fin(partida, h, x.como);
  }
  throw new Error("Opción de la Mano no válida: senal, atentado, celula, infiltrar, romper, pista, convencer, sala, salir, jefa, apagar, sacar, regresa, dudar, devolver o fin (consultar_reglas mano).");
}
