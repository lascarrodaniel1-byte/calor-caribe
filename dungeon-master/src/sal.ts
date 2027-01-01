// La sal: en Velmora los muertos sin rito de sal y fuego se levantan. Los frascos de sal del Cazador de Brujas (y de quien los lleve)
// sirven para tres cosas: un círculo que frena a los no-muertos, lanzarla contra ellos y el rito del cadáver.
import { aplicarCondicion, localizar, type Combatiente } from "./combate.js";
import { tirar } from "./dados.js";
import type { Partida, Personaje } from "./estado.js";
import { competencia, mod, valor } from "./reglas.js";
import { cazadorNuevo } from "./marca_caza_base.js";
import { gastarUnidad } from "./sustento.js";

const ES_SAL = /\bsal\b/i;
const NO_MUERTO = /no-muerto|vampiro|espectro|ghul|hambriento|banshee|esqueleto|zombi|cad[aá]ver/i;
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

export interface CirculoSal {
  /** Quién queda dentro (los no-muertos deben cruzar la sal para tocarlos). */
  protegidos: string[];
  cd: number;
  por: string;
  /** Segundos del reloj hasta los que dura (una hora), si hay reloj. */
  hasta?: number;
  /** Quién ya intentó cruzar este asalto y si pasó. */
  intentos: Record<string, { ronda: number; paso: boolean }>;
}

function esNoMuerto(c: Combatiente): boolean {
  if (c.tipo === "criatura") {
    const d = c.j.definicion;
    return NO_MUERTO.test(`${d.temple ?? ""} ${d.nombre} ${d.descripcion}`);
  }
  if (c.tipo === "pnj") return NO_MUERTO.test(`${c.n.temple ?? ""} ${c.n.nombre}`);
  return false;
}

/** La sal frena el cuerpo a cuerpo de un no-muerto contra quien está dentro del círculo: si no supera la salvación, no puede atacar. */
export function bloqueoDeSal(partida: Partida, at: Combatiente, ob: Combatiente, distancia: boolean): string | null {
  const s = partida.sal;
  if (!s || distancia) return null;
  if (s.hasta !== undefined && partida.reloj && partida.reloj.segundos > s.hasta) { delete partida.sal; return null; }
  if (!esNoMuerto(at) || !s.protegidos.some((x) => norm(x) === norm(ob.nombre))) return null;
  const ronda = partida.combate?.ronda ?? 0;
  const previo = s.intentos[at.nombre];
  if (previo && previo.ronda === ronda) {
    return previo.paso ? null : `🧂 ${at.nombre} no logra cruzar la sal este asalto (ya lo intentó): no puede tocar a ${ob.nombre}.`;
  }
  const t = tirar("1d20");
  const paso = t.total >= s.cd;
  s.intentos[at.nombre] = { ronda, paso };
  return paso ? null : `🧂 ${at.nombre} intenta cruzar la línea de sal hacia ${ob.nombre} (salvación de SAB d20 = ${t.total} vs CD ${s.cd}) y no puede: el muerto se detiene ante la sal.`;
}

export interface DatosSal {
  accion: "circulo" | "lanzar" | "cadaver" | "romper";
  quien: string;
  /** circulo: quiénes quedan dentro (por defecto, todo el grupo). lanzar: el no-muerto. cadaver: a quién. */
  objetivo?: string;
  protegidos?: string[];
}

const vivos = (partida: Partida) => Object.values(partida.personajes).filter((p) => !p.condiciones.includes("muerto"));
function pj(partida: Partida, n: string): Personaje {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(n) || (x.jugador && norm(x.jugador) === norm(n)));
  if (!p) throw new Error(`No hay ningún personaje «${n}».`);
  return p;
}
function gastar(p: Personaje, n: number): void {
  for (let i = 0; i < n; i++) if (!gastarUnidad(p, ES_SAL)) throw new Error(`${p.nombre} no tiene ${n === 1 ? "sal" : `${n} frascos de sal`} (frascos de sal en el inventario).`);
}

type AtacarFn = (d: { atacante: string; objetivo: string; arma: string; dano: string; a_distancia: boolean; tipo_dano?: "ácido"; material?: string }) => { texto: string; aviso: string };

export function sal(partida: Partida, d: DatosSal, atacar: AtacarFn): { texto: string; publico: string | null } {
  const p = pj(partida, d.quien);
  if (p.pv <= 0 || p.condiciones.includes("muerto")) throw new Error(`${p.nombre} no puede usar la sal ahora.`);
  const cazador = p.clase === "Cazador de Brujas" && !cazadorNuevo(p); // en las partidas nuevas no tiene ventaja con la sal
  if (d.accion === "romper") { delete partida.sal; return { texto: "El círculo de sal se rompe.", publico: "🧂 Se rompe el círculo de sal." }; }
  if (d.accion === "circulo") {
    gastar(p, cazador ? 1 : 2);
    const protegidos = d.protegidos?.length ? d.protegidos.map((n) => pj(partida, n).nombre) : vivos(partida).map((x) => x.nombre);
    if (!protegidos.includes(p.nombre)) protegidos.push(p.nombre);
    const cd = 8 + competencia(p) + mod(valor(p, "sab")) + (cazador ? 1 : 0);
    partida.sal = { protegidos, cd, por: p.nombre, hasta: partida.reloj ? partida.reloj.segundos + 3600 : undefined, intentos: {} };
    return { texto: `${p.nombre} traza un círculo de sal (${cazador ? "1 frasco" : "2 frascos"}) alrededor de ${protegidos.join(", ")}: los no-muertos deben superar una salvación de SAB (CD ${cd}) cada asalto para atacarlos cuerpo a cuerpo. Dura una hora o hasta que alguien lo rompa (sal {romper}). No frena los ataques a distancia ni a los vivos.`, publico: `🧂 ${p.nombre} traza un círculo de sal.` };
  }
  if (d.accion === "lanzar") {
    if (!d.objetivo) throw new Error("lanzar: di el no-muerto (objetivo).");
    const ob = localizar(partida, d.objetivo);
    const teme = ob.tipo === "criatura" && !!ob.j.definicion.vulnerabilidades?.some((v) => v.soloMaterial === "sal"); // sirenas, hombres pez, Elemental de fuego
    if (!esNoMuerto(ob) && !teme) throw new Error(`${ob.nombre} no es un no-muerto ni teme la sal: la sal solo muerde a los muertos y a quien la teme.`);
    gastar(p, 1);
    const r = atacar({ atacante: p.nombre, objetivo: ob.nombre, arma: "frasco de sal", dano: "1d6", tipo_dano: "ácido", material: "sal", a_distancia: true });
    let extra = "";
    if (esNoMuerto(ob) && /→ (IMPACTO|¡?CRÍTICO)/.test(r.texto)) {
      extra = "\n" + aplicarCondicion(partida, { objetivo: ob.nombre, accion: "aplicar", condicion: "quemado por la sal", nota: "sin regeneración ni curación hasta el final del combate" }).split("\n")[0];
      extra += `\n🧂 La sal arde en su carne muerta: ${ob.nombre} no regenera ni se cura hasta que acabe el combate.`;
    }
    return { texto: r.texto + extra, publico: r.aviso };
  }
  // cadaver
  if (!d.objetivo) throw new Error("cadaver: di el muerto (objetivo).");
  const ajeno = Object.values(partida.personajes).some((x) => norm(x.nombre) === norm(d.objetivo!) || (x.jugador && norm(x.jugador) === norm(d.objetivo!))) ? null : d.objetivo.trim();
  if (ajeno) { // un PNJ o una criatura: el cuerpo de quien ya cayó
    const vivoAun = [...Object.values(partida.jefes), ...Object.values(partida.combate?.pnj ?? {})].find((x) => norm(x.nombre) === norm(ajeno) && (x.pv === undefined || x.pv > 0));
    if (vivoAun) throw new Error(`${vivoAun.nombre} no está muerto.`);
    gastar(p, 2);
    return { texto: `${p.nombre} cubre el cuerpo de ${ajeno} de sal (2 frascos) y le prende fuego: el rito de sal y fuego. Ya no se alzará.`, publico: `🧂 ${p.nombre} da a ${ajeno} el rito de sal y fuego: no se alzará.` };
  }
  const muerto = pj(partida, d.objetivo);
  if (!muerto.condiciones.includes("muerto")) throw new Error(`${muerto.nombre} no está muerto.`);
  if (muerto.salado) throw new Error(`${muerto.nombre} ya recibió el rito.`);
  gastar(p, 2);
  muerto.salado = true;
  return { texto: `${p.nombre} cubre el cuerpo de ${muerto.nombre} de sal (2 frascos) y le prende fuego: el rito de sal y fuego. ${muerto.nombre} descansa y no se alzará.`, publico: `🧂 ${p.nombre} da a ${muerto.nombre} el rito de sal y fuego: descansa.` };
}

export function textoSal(partida: Partida): string {
  const s = partida.sal;
  return s ? `## Círculo de sal\nProtege a ${s.protegidos.join(", ")} (lo trazó ${s.por}, CD ${s.cd}): los no-muertos necesitan superar SAB cada asalto para atacarlos cuerpo a cuerpo.` : "";
}

export const REGLAS_SAL = `- La sal (sal): los muertos sin rito de sal y fuego se levantan, y la sal los frena. El Cazador lleva 5 frascos («Frascos de sal (5)» en el inventario) y cualquiera con frascos puede usarlos. Círculo (1 frasco el Cazador, 2 el resto): los no-muertos deben superar SAB (CD 8 + competencia + SAB del que lo traza) cada asalto para atacar cuerpo a cuerpo a los de dentro; dura una hora; no frena ataques a distancia ni a los vivos. Lanzar (1 frasco): ataque a distancia contra un no-muerto; si impacta, hace 1d6 y no regenera ni se cura hasta el final del combate (sirve contra las regeneraciones). Rito del cadáver (2 frascos y fuego): el muerto descansa y no se alza.`;
