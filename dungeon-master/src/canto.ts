// El canto de la Falsa hidra: un canto sobrenatural que confunde y borra la memoria de quien lo OYE. Quien falla la salvación queda «bajo el canto»:
// no la percibe ni sabe que existe, aunque la tenga delante (el DM no la menciona, no se le puede designar como objetivo, no le da miedo). Si ella
// devora a alguien, los que estaban bajo el canto olvidan que esa persona existió (`partida.olvidos`, que el estado del DM muestra para que NO la
// mencione). Solo calla (Silencio del festín) para alimentarse o cazar: entonces todos ven lo que pasa y llega el terror. Tapar los oídos, la sordera,
// alejarse o romper el canto dan una salvación con ventaja para recuperar la conciencia y la memoria.
import type { Partida, Personaje } from "./estado.js";
import type { EstadoJefe, Habilidad } from "./bestiario.js";
import { salvacion, marcarMuerto } from "./reglas.js";
import { agregarCondicion } from "./condiciones.js";

/** Lo que alguien olvidó: una persona devorada o algo vivido durante el silencio, y quiénes lo olvidan. */
export interface Olvido { victima?: string; suceso?: string; por: string; quienes: string[] }

export const ALCANCE_CANTO = 36;
const BAJO = /^bajo el canto/i;
const SIN_OIR = /ensordecid|sord[oa]\b|^o[ií]dos tapados/i;
const SIN_TERROR = ["arrogante", "temerario", "fanatico", "fanático"];

export const bajoElCanto = (p: Personaje): boolean => p.condiciones.some((c) => BAJO.test(c));
/** ¿Oye? No oye quien está ensordecido o lleva los oídos tapados (cera, tela). */
export const oye = (p: Personaje): boolean => !p.condiciones.some((c) => SIN_OIR.test(c));
const distancia = (partida: Partida, a: string, b: string): number | null => {
  const pa = partida.plano?.puntos?.[a], pb = partida.plano?.puntos?.[b];
  return pa && pb ? Math.hypot(pa.x - pb.x, pa.y - pb.y) : null;
};
const cdDe = (j: EstadoJefe): number => j.definicion.habilidades.find((h) => h.nombre === "Canto de olvido")?.cd ?? 13;

/** CD del canto de la criatura que canta ahora (13 si no hay ninguna en escena). */
export function cdCanto(partida: Partida): number {
  const cantor = Object.values(partida.jefes).find((j) => j.definicion.canto && j.pv > 0);
  return cantor ? cdDe(cantor) : 13;
}

/** ¿Esta habilidad es del canto o lo que lo rodea? */
export const esDelCanto = (nombre: string): boolean => /^(Canto de olvido|Silencio del festín|Devorar)$/.test(nombre);

/** Filtra a quién alcanza una habilidad: el canto solo a quien lo oye y está a su alcance; la presencia, a quien la percibe (no a los que están bajo el canto). */
export function filtrarObjetivos(partida: Partida, j: EstadoJefe, h: Habilidad, objetivos: Personaje[]): { validos: Personaje[]; avisos: string[] } {
  const avisos: string[] = [];
  if (!j.definicion.canto) return { validos: objetivos, avisos };
  if (h.nombre === "Presencia aterradora") {
    const validos = objetivos.filter((p) => { if (bajoElCanto(p)) { avisos.push(`· ${p.nombre} está bajo el canto: no la percibe, no se asusta (no lo narres).`); return false; } return true; });
    return { validos, avisos };
  }
  if (h.nombre !== "Canto de olvido") return { validos: objetivos, avisos };
  const validos = objetivos.filter((p) => {
    if (!oye(p)) { avisos.push(`· ${p.nombre} no oye (sordo u oídos tapados): el canto no le afecta.`); return false; }
    const d = distancia(partida, p.nombre, j.nombre);
    if (d !== null && d > ALCANCE_CANTO) { avisos.push(`· ${p.nombre} está a ${Math.round(d)} m, fuera del alcance del canto (${ALCANCE_CANTO} m).`); return false; }
    if (bajoElCanto(p)) { avisos.push(`· ${p.nombre} ya está bajo el canto.`); return false; }
    return true;
  });
  return { validos, avisos };
}

/** Quien falló el canto: si despertó durante un silencio, lo vivido queda en el olvido. */
export function alFallarElCanto(partida: Partida, j: EstadoJefe, p: Personaje, log: string[]): void {
  const c = (partida.canto ??= { despertados: [] });
  log.push(`  ${p.nombre} queda bajo el canto: no percibe a ${j.nombre} ni sabe que existe (no la menciones al narrarle; si ya la había visto, ahora la olvida).`);
  if (c.despertados.includes(p.nombre)) {
    c.despertados = c.despertados.filter((n) => n !== p.nombre);
    registrar(partida, { suceso: `lo vivido cuando ${j.nombre} calló`, por: j.nombre, quienes: [p.nombre] });
    log.push(`  Olvida lo que vio mientras ella callaba (olvidos).`);
  }
}

function registrar(partida: Partida, o: Olvido): void {
  const l = (partida.olvidos ??= []);
  const previo = l.find((x) => x.por === o.por && x.victima === o.victima && x.suceso === o.suceso);
  if (previo) for (const q of o.quienes) { if (!previo.quienes.includes(q)) previo.quienes.push(q); }
  else l.push(o);
}

/** Devorar: la víctima (incapacitada, tragada o muerta) desaparece de la memoria de los que están bajo el canto. */
export function devorar(partida: Partida, j: EstadoJefe, victima: string, p?: Personaje): string {
  if (p) {
    const apto = p.pv <= 0 || p.condiciones.some((c) => /incapacitad|inconsciente|paralizad|petrificad|aturdid|^tragad|muert/i.test(c));
    if (!apto) throw new Error(`${p.nombre} no está incapacitado, tragado ni muerto: Devorar solo vale contra quien ya no puede resistirse. Primero mórdelo, constríñelo o trágalo.`);
    if (!p.condiciones.includes("muerto")) marcarMuerto(p);
  }
  const quienes = Object.values(partida.personajes).filter((q) => bajoElCanto(q) && q.nombre !== victima).map((q) => q.nombre);
  const resto = Object.values(partida.personajes).filter((q) => !bajoElCanto(q) && q.nombre !== victima && !q.condiciones.includes("muerto")).map((q) => q.nombre);
  registrar(partida, { victima, por: j.nombre, quienes });
  return [`🍽️ ${j.nombre} devora a ${victima}.`,
    quienes.length ? `OLVIDO: ${quienes.join(", ")} (bajo el canto) ya no recuerdan que ${victima} existió: no la menciones, ni su relación con ellos; en sus fichas ya no cuenta (ver «OLVIDOS» del estado).` : "Nadie bajo el canto lo olvida (nadie lo oía).",
    resto.length ? `${resto.join(", ")} sí lo recuerdan (no estaban bajo el canto): ¡lo han visto!` : ""].filter(Boolean).join("\n");
}

/** Silencio del festín: calla. Quien estaba bajo el canto despierta de golpe y ve lo que pasa: salvación de SAB o asustado (los de carácter sin terror, con ventaja). */
export function silencio(partida: Partida, j: EstadoJefe): string {
  const c = (partida.canto ??= { despertados: [] });
  const cd = j.definicion.habilidades.find((h) => h.nombre === "Presencia aterradora")?.cd ?? 13;
  const out = [`🤫 ${j.nombre} calla (1-2 asaltos): quien estaba bajo el canto despierta de golpe y VE lo que está pasando. Ahora muerde, constriñe o devora con ventaja y emboscada. Es el momento del terror: descríbelo.`];
  for (const p of Object.values(partida.personajes)) {
    if (!bajoElCanto(p) || p.condiciones.includes("muerto")) continue;
    p.condiciones = p.condiciones.filter((x) => !BAJO.test(x));
    if (!c.despertados.includes(p.nombre)) c.despertados.push(p.nombre);
    const vent = (p.personalidad ?? []).some((x) => SIN_TERROR.includes(x));
    const s = salvacion(p, "sab", cd, { ventaja: vent, contra: "miedo aterrador" });
    out.push(`· ${p.nombre} despierta: ${s.texto}${vent ? " (con ventaja: no se achanta)" : ""}${s.exito ? " → aguanta el terror" : " → ¡asustado 1 minuto!"}`);
    if (!s.exito) agregarCondicion(p.condiciones, "asustado 1 minuto");
  }
  return out.join("\n");
}

/** Recupera conciencia y memoria: quita el canto y restituye lo olvidado. */
export function recordar(partida: Partida, p: Personaje): string {
  p.condiciones = p.condiciones.filter((x) => !BAJO.test(x));
  const vuelven: string[] = [];
  for (const o of partida.olvidos ?? []) if (o.quienes.includes(p.nombre)) { o.quienes = o.quienes.filter((n) => n !== p.nombre); vuelven.push(o.victima ?? o.suceso ?? ""); }
  partida.olvidos = (partida.olvidos ?? []).filter((o) => o.quienes.length);
  if (partida.canto) partida.canto.despertados = partida.canto.despertados.filter((n) => n !== p.nombre);
  return `🧠 ${p.nombre} recupera la conciencia: ya la percibe, y recuerda${vuelven.length ? ` lo que había olvidado: ${vuelven.join(", ")}. Narra el horror de recordar` : ""}.`;
}

/** Nueva salvación (con ventaja) de quien está bajo el canto: sorda, con los oídos tapados o ya fuera de alcance. Devuelve las líneas. */
export function intentarRecuperar(partida: Partida, p: Personaje, cd: number, motivo: string): string[] {
  if (!bajoElCanto(p)) return [];
  const s = salvacion(p, "sab", cd, { ventaja: true, contra: "hechizo canto" });
  return [`${p.nombre} (${motivo}): ${s.texto}`, s.exito ? recordar(partida, p) : "  Sigue bajo el canto."];
}

/** Al empezar un asalto: quien está bajo el canto y ya no oye (ensordecido, oídos tapados) lo intenta de nuevo con ventaja. */
export function recuperacionesDelAsalto(partida: Partida): string[] {
  const cd = cdCanto(partida);
  const out: string[] = [];
  for (const p of Object.values(partida.personajes)) if (bajoElCanto(p) && !oye(p)) out.push(...intentarRecuperar(partida, p, cd, "ya no oye el canto"));
  return out;
}

/** Líneas del estado del DM: quién olvidó a quién y quién está bajo el canto. */
export function textoOlvidos(partida: Partida): string {
  const bajo = Object.values(partida.personajes).filter(bajoElCanto).map((p) => p.nombre);
  const ol = partida.olvidos ?? [];
  if (!bajo.length && !ol.length) return "";
  return ["## EL CANTO (solo para el DM; NO lo reveles)",
    bajo.length ? `Bajo el canto (no perciben a la criatura ni saben que existe; no la menciones al narrarles, no la pueden designar ni les da miedo): ${bajo.join(", ")}.` : "",
    ...ol.map((o) => `OLVIDADO: ${o.victima ? `${o.victima} (devorada por ${o.por}): ya no existe para ${o.quienes.join(", ")}; NO la menciones ni su relación con ellos` : `${o.suceso}: ${o.quienes.join(", ")} no lo recuerdan`}. Se recupera con oídos tapados, sordera, alejarse o romper el canto (condicion quitar «bajo el canto»).`),
  ].filter(Boolean).join("\n");
}
