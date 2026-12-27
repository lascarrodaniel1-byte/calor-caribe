// Forma salvaje del Druida: transformarse, volver, recordar quién es y lo que pasa con el tiempo y el daño.
import type { Partida, Personaje } from "./estado.js";
import { localizar, turnoDe } from "./combate.js";
import { COSTE_BESTIA, estadisticas, FORMAS, gastarEspaciosDru } from "./druida_base.js";
import { invocadosDe } from "./druida.js";
import { caida } from "./maniobras.js";
import {
  BESTIA_DE_REGION, FORMAS_ANIMALES, formaAnimal, olvido, OLVIDO_1, R_FORMA_GRATIS, TEXTO_OLVIDO, type FormaActiva, type FormaAnimal,
} from "./forma_base.js";

/** Sobre una bestia llamada de su nivel: aguanta y pega algo más, porque el Druida deja de actuar por sí mismo mientras la lleva (BALANCE §60). */
export const AJUSTE_FORMA = { pv: 1.5, extra: "1d8+1" };

export function cifrasDeForma(nivel: number, f: FormaAnimal, region?: string): FormaActiva {
  const nombre = f.id === "tierra" ? BESTIA_DE_REGION[region ?? ""] ?? "Oso pardo" : f.nombre;
  const base = { id: f.id, nombre, vel: f.vel, ...(f.vuela ? { vuela: true } : {}) };
  if (f.explorar) return { ...base, pv: f.explorar.pv, pv_max: f.explorar.pv, ca: f.explorar.ca };
  const c = f.combate!;
  const lobo = FORMAS.find((x) => x.id === "lobo")!; // el molde de una bestia llamada de su nivel
  const st = estadisticas(nivel, { ...lobo, pv: c.pv, ca: c.ca, dano: c.dano }, false);
  const pv = Math.round(st.pv * AJUSTE_FORMA.pv);
  return { ...base, pv, pv_max: pv, ca: st.ca, ataque: c.ataque, bono: st.bono + 2, dano: AJUSTE_FORMA.extra ? `${st.dano}+${AJUSTE_FORMA.extra}` : st.dano, tipoDano: c.tipoDano };
}

/** Vuelve a ser él. `cae`: si volaba, se estrella (9 m); si no, se posa. */
export function volver(partida: Partida, p: Personaje, motivo: string, cae: boolean): string[] {
  const f = p.forma;
  if (!f) return [];
  delete p.forma;
  const out = [`🐾 ${p.nombre} deja de ser ${f.nombre.toLowerCase()} (${motivo}): vuelve a ser ${p.nombre}, con ${p.pv}/${p.pv_max} PV.`];
  if (f.vuela) out.push(cae ? caida(partida, { quien: p.nombre, metros: 9 }) : `${p.nombre} se posa antes de cambiar.`);
  return out;
}

export function formaSalvaje(partida: Partida, p: Personaje, opcion: string | undefined, objetivo: string | undefined): string {
  const x = (opcion ?? objetivo ?? "").trim();
  if (/^volver|^dejar|^soltar/i.test(x)) {
    if (!p.forma) throw new Error(`${p.nombre} no está transformado.`);
    return volver(partida, p, "por decisión suya", false).join("\n");
  }
  if (/^recordar/i.test(x)) {
    if (!objetivo || objetivo.toLowerCase() === p.nombre.toLowerCase()) throw new Error("Recordar: di quién le dice su nombre (objetivo: otro personaje o un PNJ). Nadie puede recordárselo solo.");
    const quien = Object.values(partida.personajes).find((q) => q.nombre.toLowerCase() === objetivo.toLowerCase())?.nombre
      ?? Object.values(partida.pnjs ?? {}).find((q) => q.nombre.toLowerCase() === objetivo.toLowerCase())?.nombre
      ?? localizar(partida, objetivo).nombre;
    if (!p.forma_seg) throw new Error(`${p.nombre} sabe perfectamente quién es.`);
    delete p.forma_seg;
    return `🕯 ${quien} dice su nombre: «${p.nombre}». ${p.nombre} recuerda quién es.`;
  }
  const lista = FORMAS_ANIMALES.filter((f) => p.nivel >= f.desde);
  const f = x ? formaAnimal(x) : undefined;
  if (!f) throw new Error(`Di la forma (opcion): ${lista.map((y) => y.id).join(", ")}, «volver» o «recordar».`);
  if (p.nivel < f.desde) throw new Error(`${f.nombre} pide el nivel ${f.desde}: ${p.nombre} es de nivel ${p.nivel}.`);
  if (p.forma) throw new Error(`${p.nombre} ya es ${p.forma.nombre.toLowerCase()}: primero «volver».`);
  if (invocadosDe(partida, p.nombre).length) throw new Error(`${p.nombre} sostiene a ${invocadosDe(partida, p.nombre).map((n) => n.nombre).join(", ")}: no puede transformarse con un invocado en pie.`);
  const turno = partida.combate ? turnoDe(partida, p.nombre) : undefined;
  if (turno?.ataques) throw new Error(`${p.nombre} ya usó su acción este asalto: transformarse la gasta.`);
  let pago = "";
  if (f.explorar && !p.gastados?.[R_FORMA_GRATIS]) { (p.gastados ??= {})[R_FORMA_GRATIS] = 1; pago = "Gratis (vuelve con un descanso)."; }
  else { const g = gastarEspaciosDru(p, 1, COSTE_BESTIA, `tomar la forma de ${f.nombre.toLowerCase()}`); pago = `Gasta un espacio de conjuro de círculo ${g.circulo} (quedan ${g.quedan}).`; }
  if (turno) turno.ataques = 1;
  const lugar = partida.mapa.posicion ? partida.mapa.lugares[partida.mapa.posicion] : undefined;
  p.forma = cifrasDeForma(p.nivel, f, lugar?.region);
  const c = p.forma;
  return `🐾 ${p.nombre} se convierte en ${c.nombre.toLowerCase()}: ${c.pv} PV propios, CA ${c.ca}, ${c.vel} m${c.vuela ? " volando" : ""}${c.ataque ? `, ${c.ataque} +${c.bono} ${c.dano} ${c.tipoDano}` : ", no pelea"} (${f.nota}). ${pago} No habla ni lanza hechizos; su equipo se funde con la forma.`;
}

/** Tras cada herramienta (partidas con `reglas_forma`): se agotan los PV de la forma, pasa el tiempo (olvido) y el descanso devuelve. */
export function revisarFormas(partida: Partida, segundos: number, descansa: { largo: boolean; quienes?: string[] } | undefined): string[] {
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) {
    const participa = !!descansa && (!descansa.quienes?.length || descansa.quienes.some((q) => q.toLowerCase() === p.nombre.toLowerCase()));
    if (p.forma && participa) out.push(...volver(partida, p, "descansa", false));
    else if (p.forma) {
      const antes = olvido(p);
      p.forma_seg = (p.forma_seg ?? 0) + segundos;
      const ahora = olvido(p);
      if (ahora > antes) out.push(`🕯 ${p.nombre} lleva demasiado tiempo como animal: ${TEXTO_OLVIDO[ahora]}. Que alguien le diga su nombre (opcion «recordar»).`);
      if (p.forma.pv <= 0) out.push(...volver(partida, p, "la forma no aguanta más", true));
      else if (p.pv <= 0 || p.condiciones.includes("muerto")) out.push(...volver(partida, p, "cae", true));
    }
    if (participa && descansa!.largo && p.forma_seg) { p.forma_seg -= OLVIDO_1; if (p.forma_seg <= 0) delete p.forma_seg; }
  }
  return out;
}
