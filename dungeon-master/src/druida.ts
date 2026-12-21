// Druida: invocador. Llama a espíritus elementales y a bestias de la tierra como PNJ aliados compactos (PnjCombate.invocado), que actúan por orden de su dueño con su acción
// adicional (el ataque lo resuelve combate.ts: ataqueInvocado). Se invoca con usar_recurso (cero herramientas nuevas) y se borran solos con terminar_combate.
// Datos y reglas puras en druida_base.ts; reglas de jugador y del DM en docs/DRUIDA.md.
import type { Partida, Personaje } from "./estado.js";
import type { PnjCombate } from "./combate.js";
import { tirar } from "./dados.js";
import { RECURSOS_CLASE, type DefRecurso } from "./recursos.js";
import { efectos } from "./condiciones.js";
import {
  AJUSTE, CLASE_DRUIDA, cdDruida, curaSavia, esDruida, estadisticas, FORMAS, formaDe, GRUPO_LLAMAR, maxActivos, MAX_MESA, R_BESTIA, R_ESPIRITU, R_SAVIA, usosLlamar, usosSavia, type TipoInvocacion,
} from "./druida_base.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const sinPoder = (p: Personaje): string | null => (p.pv <= 0 || p.condiciones.includes("muerto") ? `${p.nombre} está a 0 PV o muerto` : efectos(p.condiciones).incapacitado ? `${p.nombre} está incapacitado` : null);

/** Invocados en pie de un Druida (o de toda la mesa si no se dice dueño). */
export function invocadosDe(partida: Partida, dueno?: string): PnjCombate[] {
  return Object.values(partida.combate?.pnj ?? {}).filter((n) => n.invocado && (n.pv ?? 1) > 0 && (!dueno || norm(n.invocado.dueno) === norm(dueno)));
}

// ------------------------------------------------------------------ recursos con usos (usar_recurso)
const DEFS: DefRecurso[] = [
  { nombre: R_ESPIRITU, desde: 1, max: (p) => usosLlamar(p.nivel), recarga: "largo", grupo: GRUPO_LLAMAR, efecto: (p) => `${p.nombre} llama a un espíritu. Di el elemento: usar_recurso {recurso: «${R_ESPIRITU}», opcion: fuego | hielo | rayo | viento | agua | tierra}.` },
  { nombre: R_BESTIA, desde: 1, max: (p) => usosLlamar(p.nivel), recarga: "largo", grupo: GRUPO_LLAMAR, efecto: (p) => `${p.nombre} llama a una bestia. Di cuál: usar_recurso {recurso: «${R_BESTIA}», opcion: lobo | halcon | jabali | oso}.` },
  { nombre: R_SAVIA, desde: 1, max: (p) => usosSavia(p.nivel), recarga: "corto", adicional: true, efecto: (p) => `${p.nombre} teje savia. Di a qué invocado (objetivo).` },
];
RECURSOS_CLASE[CLASE_DRUIDA] = DEFS;

/** Gancho de usar_recurso para las llamadas y Tejer savia (lanza un Error, y por tanto no gasta el uso, si algo no vale). */
export function rasgoConObjetivoDruida(partida: Partida, p: Personaje, recurso: string, objetivo: string | undefined, opcion: string | undefined): string | undefined {
  if (!esDruida(p)) return undefined;
  if (recurso === R_ESPIRITU) return llamar(partida, p, "espiritu", opcion ?? objetivo);
  if (recurso === R_BESTIA) return llamar(partida, p, "bestia", opcion ?? objetivo);
  if (recurso === R_SAVIA) return tejerSavia(partida, p, objetivo);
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
  if (invocadosDe(partida).length >= MAX_MESA) throw new Error(`Ya hay ${MAX_MESA} invocados en la escena: es el tope de la mesa.`);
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
  return `🌿 ${p.nombre} llama a «${nombre}» (${f.tamano}${segundo ? ", segundo invocado: reducido" : ""}): ${st.pv} PV, CA ${st.ca}, ataque +${st.bono + 2}, ${f.ataque} ${st.dano} ${f.tipoDano}${f.inmune.length ? `, inmune a ${f.inmune.join(", ")}` : ""}${f.resiste.length ? `, resiste ${f.resiste.join(", ")}` : ""}. ${f.menor}. Gasta la acción de ${p.nombre} este turno. NO entra en la iniciativa: actúa cuando ${p.nombre} le da la orden (acción adicional, una por asalto) con atacar {atacante: «${nombre}», objetivo} (el programa pone bono, daño y tipo; ataca una vez por asalto). Colócalo junto a ${p.nombre} con plano. Dura hasta terminar_combate o hasta que caiga a 0 PV; Tejer savia lo cura.`;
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
