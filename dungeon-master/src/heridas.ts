// Heridas de lectura y hemorragia. Los ataques solo quitan PV: las heridas son notas narrativas sin efecto mecánico
// (lugar o descripción y, si se quiere, una fecha) y lo único que sangra de verdad es el ESTADO «hemorragia»
// (condición del catálogo): 1 PV por asalto hasta detenerla. Toda la aleatoriedad pasa por dados.ts.
import { restarPV } from "./segador_base.js";
import { tiene as tieneDote } from "./dotes_base.js";
import { describir, tirar } from "./dados.js";
import type { Personaje } from "./estado.js";
import { sangreFria } from "./flagelante_base.js";
import { danoEnSuelo } from "./muerte.js";
import { dadosDelLargo, recuperarDados } from "./dadosgolpe.js";
import { nvl } from "./niveles.js";
import { marcarMuerto, valor } from "./reglas.js";
import { contarSangrado, recuperarFuerza, reiniciarSangrado } from "./fuerza_base.js";

/** Una herida de LECTURA: texto libre («costilla rota», «tajo en el antebrazo») y, si se quiere, cuándo ocurrió. Sin efecto mecánico. */
export interface Herida {
  id: string;
  texto: string;
  fecha?: string;
}

export const ENTORNOS = { "en combate": -4, intemperie: -2, refugio: 0, enfermeria: 2 } as const;
export const CALIDADES = ["esfuerzo", "precario", "reposo", "enfermeria"] as const;
export type Entorno = keyof typeof ENTORNOS;
export type Calidad = (typeof CALIDADES)[number];

/** CD de detener una hemorragia con Medicina (la del antiguo «detener hemorragia» de una herida sangrante normal). */
export const CD_HEMORRAGIA = 10;

const signo = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
const MOD_CON = (p: Personaje) => Math.floor((valor(p, "con") - 10) / 2);

export function infligirSecuela(p: Personaje, texto: string) {
  p.secuelas.push(texto);
}

// ---------------------------------------------------------------- notas de lectura

export function resumenHerida(h: Herida): string {
  return `[${h.id}] ${h.texto}${h.fecha ? ` (${h.fecha})` : ""}`;
}

/** Anota una herida de lectura (no cambia PV, ni máximos, ni nada). Devuelve la nota. */
export function anotarNota(p: Personaje, texto: string, fecha?: string): Herida {
  const n = Math.max(0, ...p.heridas.map((h) => Number(h.id.slice(1)) || 0)) + 1;
  const h: Herida = { id: `H${n}`, texto: texto.trim().slice(0, 200), ...(fecha?.trim() ? { fecha: fecha.trim().slice(0, 40) } : {}) };
  p.heridas.push(h);
  return h;
}

/** Quita una nota por su id (con o sin la «H»). Devuelve la nota quitada. */
export function quitarNota(p: Personaje, id: string): Herida | undefined {
  const clave = id.trim().toLowerCase().replace(/^h?/, "h");
  const h = p.heridas.find((x) => x.id.toLowerCase() === clave);
  if (h) p.heridas = p.heridas.filter((x) => x !== h);
  return h;
}

// ---------------------------------------------------------------- hemorragia (estado)

export const esHemorragia = (c: string): boolean => /^hemorragia/i.test(c);
export const sangra = (p: Personaje): boolean => p.condiciones.some(esHemorragia);

/** Abre una hemorragia (la condición «hemorragia»). Devuelve el aviso, o "" si ya sangraba o está muerto. */
export function iniciarHemorragia(p: Personaje, causa?: string): string {
  if (p.condiciones.includes("muerto") || sangra(p)) return "";
  p.condiciones.push("hemorragia");
  reiniciarSangrado(p);
  return `🩸 ${p.nombre} sangra${causa ? ` (${causa})` : ""}: hemorragia, 1 PV por asalto hasta detenerla (detener_hemorragia, un vendaje o cualquier curación mágica).`;
}

/** Detiene la hemorragia. Devuelve true si sangraba. */
export function cortarHemorragia(p: Personaje): boolean {
  const antes = p.condiciones.length;
  p.condiciones = p.condiciones.filter((c) => !esHemorragia(c));
  if (p.condiciones.length < antes) reiniciarSangrado(p);
  return p.condiciones.length < antes;
}

/** Pierde 1 PV por asalto mientras sangra. A 0 PV, cada asalto es un fallo contra la muerte. Devuelve el aviso ("" si no sangra). */
export function sangrar(p: Personaje, asaltos: number): string {
  if (!sangra(p) || p.condiciones.includes("muerto")) return "";
  if (p.furia?.activa && p.nivel >= nvl(5)) return `🔥 La furia de ${p.nombre} contiene su hemorragia mientras dura (sigue sangrando al terminar).`;
  if (sangreFria(p)) return `🩸 ${p.nombre} sangra, pero su sangre fría le deja la hemorragia en nada: no pierde PV.`;
  const lineas: string[] = [];
  let perdidos = 0, temporales = 0;
  for (let i = 0; i < asaltos && !p.condiciones.includes("muerto"); i++) {
    contarSangrado(p);
    if (p.pv > 0) { if (restarPV(p, 1).resto) perdidos++; else temporales++; continue; }
    const t = danoEnSuelo(p, 1, false);
    if (t) lineas.push(t);
    if (p.condiciones.includes("muerto")) break;
  }
  const cabeza = `🩸 ${p.nombre} sangra${asaltos > 1 ? ` ${asaltos} asalto(s)` : ""}: −${perdidos} PV (PV ${p.pv}/${p.pv_max}).${temporales ? ` 🦴 Sus PV temporales absorben ${temporales}.` : ""}`;
  return [cabeza, ...(p.pv === 0 && !p.condiciones.includes("muerto") ? ["¡A 0 PV y desangrándose: cada asalto es un fallo contra la muerte!"] : []), ...lineas].join("\n");
}

export interface DatosDetener {
  /** «medicina»: tirada de Medicina contra la CD · «vendaje»: con un kit de sanador o vendas, sin tirar. */
  metodo: "medicina" | "vendaje";
  sanador?: Personaje;
  nombre_sanador: string;
  bono_medicina?: number;
  entorno?: Entorno;
  cd?: number;
  barbero?: boolean;
  usar_mano_firme?: boolean;
  /** Gasta un uso de Mano firme: devuelve un mensaje si ya no le quedan (null = bien). */
  gastar_mano_firme?: () => string | null;
}

/** Intenta detener la hemorragia de `p`. Devuelve { texto, hecho }: `hecho` = se detuvo (o no hacía falta). */
export function detenerHemorragia(p: Personaje, d: DatosDetener): { texto: string; hecho: boolean } {
  if (!sangra(p)) return { texto: `${p.nombre} no sangra.`, hecho: false };
  if (d.metodo === "vendaje") {
    cortarHemorragia(p);
    return { texto: `${d.nombre_sanador} venda a ${p.nombre}: la hemorragia se detiene (sin tirada).${d.barbero ? sutura(p, d.sanador) : ""}`, hecho: true };
  }
  const mods: string[] = [];
  let bono = d.bono_medicina ?? 0;
  mods.push(`Medicina ${signo(bono)}`);
  if (tieneDote(d.sanador, "manos_de_cirujano")) { bono += 2; mods.push("Manos de cirujano +2"); }
  const ent = d.entorno ? ENTORNOS[d.entorno] : 0;
  if (d.entorno) { bono += ent; mods.push(`${d.entorno} ${signo(ent)}`); }
  if (d.barbero) {
    const mano = 2 + ((d.sanador?.nivel ?? 1) >= nvl(4) ? 1 : 0);
    bono += mano; mods.push(`Barbero-Cirujano +${mano}`);
    if (d.entorno === "en combate") { bono += 2; mods.push("Triaje +2 (el combate le pesa la mitad)"); }
  }
  if (p.anestesia && p.anestesia > 0) { bono += p.anestesia; mods.push(`anestesia +${p.anestesia}`); p.anestesia = undefined; } // se consume con la tirada (una sola vez)
  const cd = d.cd ?? CD_HEMORRAGIA;
  let t = tirar(`1d20${signo(bono)}`);
  const log = [`${d.nombre_sanador} intenta detener la hemorragia de ${p.nombre}: ${describir(t)} vs CD ${cd} [${mods.join(", ")}]`];
  if (t.total < cd && d.usar_mano_firme && d.barbero) {
    const sin = d.gastar_mano_firme?.() ?? null;
    if (sin) log.push(sin);
    else { t = tirar(`1d20${signo(bono)}`); log.push(`Mano firme, repite: ${describir(t)}`); }
  }
  if (t.total >= cd) {
    cortarHemorragia(p);
    log.push(`Hemorragia detenida.${d.barbero ? sutura(p, d.sanador) : ""}`);
    return { texto: log.join("\n"), hecho: true };
  }
  log.push("Fallo: la sangre sigue brotando. Puede reintentarse (con vendas o un kit de sanador se detiene sin tirar).");
  return { texto: log.join("\n"), hecho: false };
}

/** Sutura de campo (Barbero-Cirujano): al detener una hemorragia, cierra además la carne y devuelve tantos PV como su nivel. */
function sutura(p: Personaje, b?: Personaje): string {
  if (!b || p.condiciones.includes("muerto") || p.pv >= p.pv_max) return "";
  const antes = p.pv;
  p.pv = Math.min(p.pv_max, p.pv + b.nivel);
  return ` Sutura de campo: +${p.pv - antes} PV (${p.pv}/${p.pv_max}).`;
}

// ---------------------------------------------------------------- tiempo

/**
 * Días de reposo: recupera PV según la calidad y quita las condiciones pasajeras. Una hemorragia sin detener mata
 * (un día entero dura mucho más que lo que aguanta nadie). Las heridas de lectura no cambian.
 */
export function pasarTiempo(p: Personaje, dias: number, calidad: Calidad, diasSinCura = 0): string {
  p.dosis = { curacion: 0, sueno: 0 };
  if (p.condiciones.includes("muerto")) return `${p.nombre} está muerto.`;
  if (sangra(p)) {
    marcarMuerto(p);
    p.pv = 0;
    return `☠ ${p.nombre} muere desangrado: nadie detuvo su hemorragia.`;
  }
  // Las condiciones pasajeras (sueño, veneno, aturdimiento, delirio…) no duran días.
  const PASAJERAS = /^(dormido|envenenado|paralizado|aturdido|asustado|hechizado|derribado|apresado|delirante|petrificándose)/;
  p.condiciones = p.condiciones.filter((c) => !PASAJERAS.test(c));
  const base = Math.max(1, p.nivel + MOD_CON(p));
  const pvDia = { esfuerzo: 0, precario: Math.max(1, Math.floor(base / 2)), reposo: base, enfermeria: base * 2 }[calidad];
  const diasCura = Math.max(0, dias - diasSinCura); // el día en que ya hubo un descanso largo completo no cura dos veces
  p.pv = Math.min(p.pv_max, p.pv + pvDia * diasCura);
  // Con reposo o enfermería cada día equivale a un descanso largo para los dados de golpe (mitad de los totales, mín. 1).
  const dg = calidad === "reposo" || calidad === "enfermeria" ? recuperarDados(p, dadosDelLargo(p) * diasCura) : 0;
  // Fuerza mermada: con reposo o enfermería cada día es un descanso largo; en precario, uno corto.
  if (diasCura > 0 && (calidad === "reposo" || calidad === "enfermeria")) recuperarFuerza(p, "largo");
  else if (calidad === "precario") for (let i = 0; i < Math.min(diasCura, 30); i++) recuperarFuerza(p, "corto");
  return `Tras ${dias} día(s) (${calidad}): PV ${p.pv}/${p.pv_max}${diasSinCura && diasCura < dias ? " (el día del descanso largo no cura otra vez)" : ""}${dg ? `; recupera ${dg} dado(s) de golpe` : ""}.`;
}
