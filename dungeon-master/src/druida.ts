// Druida: invocador. Llama a espíritus elementales y a bestias de la tierra como PNJ aliados compactos (PnjCombate.invocado), que actúan por orden de su dueño con su acción
// adicional (el ataque lo resuelve combate.ts: ataqueInvocado). Se invoca con usar_recurso (cero herramientas nuevas) y se borran solos con terminar_combate.
// Datos y reglas puras en druida_base.ts; reglas de jugador y del DM en docs/DRUIDA.md.
import type { Partida, Personaje } from "./estado.js";
import type { PnjCombate } from "./combate.js";
import { tirar } from "./dados.js";
import { RECURSOS_CLASE, RECURSOS_DINAMICOS, type DefRecurso } from "./recursos.js";
import { formaSalvaje } from "./forma.js";
import { NIVEL_FORMA, R_FORMA, R_FORMA_GRATIS, reglasForma } from "./forma_base.js";
import { efectos } from "./condiciones.js";
import {
  AJUSTE, CLASE_DRUIDA, cdDruida, COSTE_BESTIA, COSTE_ESPIRITU, curaSavia, esDruida, espaciosDru, espaciosExtraDru, estadisticas, FORMAS, formaDe, gastarEspaciosDru, maxActivos, MAX_MESA, NIVEL_DILUVIO, NIVEL_MAREA, nombreEspacio, R_BESTIA, R_DILUVIO, R_ESPIRITU, R_MAREA, R_SAVIA, usosSavia, type TipoInvocacion,
} from "./druida_base.js";
import { buscarHechizo, lanzar } from "./magia.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const sinPoder = (p: Personaje): string | null => (p.pv <= 0 || p.condiciones.includes("muerto") ? `${p.nombre} está a 0 PV o muerto` : efectos(p.condiciones).incapacitado ? `${p.nombre} está incapacitado` : null);

/** Invocados en pie de un Druida (o de toda la mesa si no se dice dueño). */
export function invocadosDe(partida: Partida, dueno?: string): PnjCombate[] {
  return Object.values(partida.combate?.pnj ?? {}).filter((n) => n.invocado && (n.pv ?? 1) > 0 && (!dueno || norm(n.invocado.dueno) === norm(dueno)));
}

// ------------------------------------------------------------------ recursos con usos (usar_recurso)
const ESPACIOS: DefRecurso[] = [1, 2, 3, 4].map((c) => ({
  nombre: nombreEspacio(c), desde: c === 1 ? 1 : c === 2 ? 2 : c === 3 ? 9 : 13, max: (p: Personaje) => espaciosDru(p.nivel, espaciosExtraDru(p))[c - 1] ?? 0, recarga: "largo" as const,
  automatico: "lanzar_hechizo (hechizo de círculo 1+) o con Llamar bestia / Llamar espíritu elemental", efecto: () => "",
}));
const DEFS: DefRecurso[] = [
  ...ESPACIOS,
  { nombre: R_ESPIRITU, desde: 1, max: () => 99, recarga: "largo", gastaEspacios: true, efecto: (p) => `${p.nombre} llama a un espíritu. Di el elemento: usar_recurso {recurso: «${R_ESPIRITU}», opcion: fuego | hielo | rayo | viento | agua | tierra}.` },
  { nombre: R_BESTIA, desde: 1, max: () => 99, recarga: "largo", gastaEspacios: true, efecto: (p) => `${p.nombre} llama a una bestia. Di cuál: usar_recurso {recurso: «${R_BESTIA}», opcion: lobo | halcon | jabali | oso}.` },
  { nombre: R_SAVIA, desde: 1, max: (p) => usosSavia(p.nivel), recarga: "corto", adicional: true, efecto: (p) => `${p.nombre} teje savia. Di a qué invocado (objetivo).` },
  { nombre: R_MAREA, desde: NIVEL_MAREA, max: () => 1, recarga: "largo", efecto: (p) => `${p.nombre} alza la marea.` },
  { nombre: R_DILUVIO, desde: NIVEL_DILUVIO, max: () => 1, recarga: "largo", efecto: (p) => `${p.nombre} llama al diluvio.` },
];
RECURSOS_CLASE[CLASE_DRUIDA] = DEFS;
// Forma salvaje (solo personajes de partidas con `reglas_forma`): sin reserva propia (gasta espacios) y una forma de explorar gratis por descanso.
RECURSOS_DINAMICOS.push((p) => (esDruida(p) && reglasForma(p) && p.nivel >= NIVEL_FORMA ? [
  { nombre: R_FORMA, desde: 1, max: () => 99, recarga: "largo", gastaEspacios: true, efecto: () => "" },
  { nombre: R_FORMA_GRATIS, desde: 1, max: () => 1, recarga: "corto", automatico: "Forma salvaje (rata, gato, cuervo o ciervo)", efecto: () => "" },
] : []));

/** Marea y Diluvio (rasgos de nivel alto): el mismo motor que el hechizo del catálogo, sin espacio, sin tirada de lanzamiento ni precio. */
function rasgoAgua(partida: Partida, p: Personaje, nombre: string): string {
  const no = sinPoder(p); if (no) throw new Error(`${no}: no puede usar ${nombre}.`);
  if (!buscarHechizo(nombre)) throw new Error(`No existe el hechizo ${nombre} en el catálogo.`);
  const r = lanzar(p, { hechizo: nombre, rasgo: true, partida });
  return `🌊 ${r.replace(/^[^\n]*\n?/, "") || r}\nEs un rasgo de clase (sin espacio de conjuro): 1 vez por descanso largo. Aplica el daño y el estado a quienes fallen la salvación.`;
}

/** Gancho de usar_recurso para las llamadas y Tejer savia (lanza un Error, y por tanto no gasta el uso, si algo no vale). */
export function rasgoConObjetivoDruida(partida: Partida, p: Personaje, recurso: string, objetivo: string | undefined, opcion: string | undefined): string | undefined {
  if (!esDruida(p)) return undefined;
  if (recurso === R_FORMA) return formaSalvaje(partida, p, opcion, objetivo);
  if (recurso === R_ESPIRITU) return llamar(partida, p, "espiritu", opcion ?? objetivo);
  if (recurso === R_BESTIA) return llamar(partida, p, "bestia", opcion ?? objetivo);
  if (recurso === R_SAVIA) return tejerSavia(partida, p, objetivo);
  if (recurso === R_MAREA || recurso === R_DILUVIO) return rasgoAgua(partida, p, recurso);
  return undefined;
}

function llamar(partida: Partida, p: Personaje, tipo: TipoInvocacion, opcion: string | undefined): string {
  const combate = partida.combate;
  if (!combate) throw new Error("Las llamadas del Druida se hacen en combate (empieza con iniciativa); fuera de él, el espíritu o la bestia son solo narración.");
  const no = sinPoder(p); if (no) throw new Error(`${no}: no puede llamar.`);
  const lista = FORMAS.filter((f) => f.tipo === tipo);
  const f = opcion ? formaDe(opcion) : undefined;
  if (!f || f.tipo !== tipo) throw new Error(`Di ${tipo === "espiritu" ? "el elemento" : "la bestia"} (opcion): ${lista.map((x) => x.id).join(", ")}.`);
  if (p.nivel < f.desde) throw new Error(`${f.nombre} (${f.tamano}) pide el nivel ${f.desde}: ${p.nombre} es de nivel ${p.nivel}.`);
  const propios = invocadosDe(partida, p.nombre);
  if (propios.length >= maxActivos(p.nivel)) throw new Error(`${p.nombre} ya sostiene ${propios.length} invocado(s) (${propios.map((n) => n.nombre).join(", ")}): el tope a nivel ${p.nivel} es ${maxActivos(p.nivel)} (2 desde el nivel 7, nunca 3). Espera a que caiga uno.`);
  if (invocadosDe(partida).filter((x) => !x.invocado!.sombra).length >= MAX_MESA) throw new Error(`Ya hay ${MAX_MESA} invocados en la escena: es el tope de la mesa.`);
  const coste = tipo === "espiritu" ? COSTE_ESPIRITU : COSTE_BESTIA;
  const gasto = gastarEspaciosDru(p, 1, coste, `llamar ${f.nombre.toLowerCase()}`); // último control: si no hay espacios, lanza Error y no se crea nada
  const segundo = propios.length >= 1;
  const st = estadisticas(p.nivel, f, segundo);
  let nombre = `${f.nombre} de ${p.nombre}`;
  if (combate.pnj[nombre] && (combate.pnj[nombre].pv ?? 1) > 0) nombre += " (2)";
  const n: PnjCombate = {
    nombre, bono_ataque: st.bono, ca: st.ca, ataques_por_asalto: 1, veterania: "veterano", temple: tipo === "espiritu" ? "elemental" : "bestia", aliado: true,
    pv: st.pv, pv_max: st.pv, ...(f.molde ? { criatura: f.molde } : {}), ...(f.resiste.length ? { resiste: [...f.resiste] } : {}), ...(f.inmune.length ? { inmune: [...f.inmune] } : {}),
    invocado: { dueno: p.nombre, forma: f.id, ataque: f.ataque, dano: st.dano, tipoDano: f.tipoDano, ...(f.distancia ? { distancia: true } : {}), ...(f.sinEstado ? { sinEstado: true } : {}), ...(segundo ? { segundo: true } : {}), cd: cdDruida(p) },
  };
  combate.pnj[nombre] = n;
  return `🌿 ${p.nombre} llama a «${nombre}» (${f.tamano}${segundo ? ", segundo invocado: reducido" : ""}): ${st.pv} PV, CA ${st.ca}, ataque +${st.bono + 2}, ${f.ataque} ${st.dano} ${f.tipoDano}${f.inmune.length ? `, inmune a ${f.inmune.join(", ")}` : ""}${f.resiste.length ? `, resiste ${f.resiste.join(", ")}` : ""}. ${f.menor}. Gasta la acción de ${p.nombre} este turno. NO entra en la iniciativa: actúa cuando ${p.nombre} le da la orden (acción adicional, una por asalto) con atacar {atacante: «${nombre}», objetivo} (el programa pone bono, daño y tipo; ataca una vez por asalto). Colócalo junto a ${p.nombre} con plano. Dura hasta terminar_combate o hasta que caiga a 0 PV; Tejer savia lo cura. Cuesta ${coste} espacio${coste > 1 ? "s" : ""} de conjuro de círculo ${gasto.circulo} (quedan ${gasto.quedan}).`;
}

function tejerSavia(partida: Partida, p: Personaje, objetivo: string | undefined): string {
  const no = sinPoder(p); if (no) throw new Error(`${no}: no puede tejer savia.`);
  const propios = invocadosDe(partida, p.nombre);
  if (!propios.length) throw new Error(`${p.nombre} no tiene ningún invocado en pie (los invocados caídos se desvanecen): Tejer savia solo cura a un invocado.`);
  const n = objetivo ? propios.find((x) => norm(x.nombre) === norm(objetivo)) ?? propios.find((x) => norm(x.nombre).includes(norm(objetivo))) : propios.length === 1 ? propios[0] : undefined;
  if (!n) throw new Error(`Di a qué invocado (objetivo): ${propios.map((x) => x.nombre).join(", ")}.`);
  const max = n.pv_max ?? n.pv ?? 0;
  if ((n.pv ?? 0) >= max) throw new Error(`${n.nombre} no está herido (${n.pv}/${max}): no se gasta el uso.`);
  const t = tirar(AJUSTE.savia), cura = curaSavia(p, t.total), antes = n.pv ?? 0;
  n.pv = Math.min(max, antes + cura);
  return `🌿 ${p.nombre} teje savia en ${n.nombre}: ${AJUSTE.savia} [${t.total}] + SAB → +${n.pv - antes} PV (${n.pv}/${max}). Es una acción adicional.`;
}
