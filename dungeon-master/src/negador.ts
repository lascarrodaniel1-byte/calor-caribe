// El Cirujano (partidas con `reglas_mano` 4): la sangre que toma al herir, frotársela para negar a un personaje, lavarla y sus demás artes. Parte pura en negador_base.ts.
import type { Criatura, EstadoJefe } from "./bestiario.js";
import { actuaAntes, localizar, puedeActuar, turnoDe } from "./combate.js";
import { agregarCondicion } from "./condiciones.js";
import { distanciaPlano } from "./espacio.js";
import type { Partida, Personaje } from "./estado.js";
import { volver } from "./forma.js";
import { terminarFuria } from "./furia.js";
import { CONDICION_NEGADO } from "./negador_base.js";
import { conSangre } from "./runas_haema_base.js";
import { ataquesPorAccion } from "./rasgos.js";
import { salvacion } from "./reglas.js";
import { soltarTodo } from "./hechizos.js";

export const NOMBRE_CIRUJANO = "El Cirujano";
/** Nivel REAL desde el que se le puede encontrar. */
export const NIVEL_CIRUJANO = 9;
const ASALTOS_NEGADO = 10, ALCANCE_CUBO = 3;
export const FROTAR = "Frotarse la sangre", SIN_RASTRO = "Sin rastro";
const INVISIBLE = "invisible (sin rastro)";
const igual = (a: string, b: string) => a.toLowerCase().trim() === b.toLowerCase().trim();

/** PV por jugador y nivel (BALANCE §63). */
export const AJUSTE_CIRUJANO = { base: 46, porNivel: 5.3, trio: 1.1, grupo: 1.15 };
/** Su ficha, medida para el grupo: cuántos son y su nivel. */
export function cirujano(grupo: number, nivel: number): Criatura {
  const g = Math.max(2, Math.min(6, grupo)), n = Math.max(NIVEL_CIRUJANO, nivel), alto = n >= 13;
  const cd = alto ? 17 : 15, dados = n >= 17 ? 4 : 3;
  return {
    nombre: NOMBRE_CIRUJANO, mano_vacia: true, negador: true, categoria: "jefe", peligro: alto ? 5 : 4, region: "Donde haya enfermos y nadie pregunte",
    descripcion: "Un hombre flaco con delantal de cuero y manos impecables. Trabaja en silencio, con una hoja corta de amputar, y se unta los antebrazos con lo que corta.",
    ca: alto ? 18 : 17, pv: String(Math.round(g * (AJUSTE_CIRUJANO.base + AJUSTE_CIRUJANO.porNivel * n) * (g >= 4 ? AJUSTE_CIRUJANO.grupo : AJUSTE_CIRUJANO.trio))), velocidad: "9 m", atributos: "FUE 14 DES 20 CON 16 INT 20 SAB 16 CAR 12",
    ataques: [`Cuchilla de amputar (x${g <= 3 ? 2 : 4}): +${alto ? 12 : 10}, ${dados}d6+${alto ? 8 : 5} cortante`],
    rasgos: [
      "Toma sangre: cada personaje al que hiere con la cuchilla le deja una muestra (lo anota el programa)",
      "Negados: solo pelean cuerpo a cuerpo. Uno a la vez; dos cuando está por debajo de la mitad de sus PV. Repiten la salvación de CON al acabar cada asalto",
      `La sangre se lava: agua encima (un cubo a ${ALCANCE_CUBO} m, Conjurar agua o caer al agua) corta toda negación, le quita las muestras y, empapado, no puede frotarse otra hasta que pase el asalto siguiente. Un personaje lo hace en lugar de uno de sus ataques (o con su acción): usar_recurso {quien, recurso: "Lavar la sangre"}`,
      "Resistencia legendaria (1/día)",
    ],
    habilidades: [
      { nombre: FROTAR, descripcion: `Acción adicional. Gasta la muestra de un personaje y se la extiende por la piel: si falla, queda negado (sin rasgos de clase, magia ni disparos) hasta 1 minuto.`, salvacion: "con", cd },
      { nombre: "Ceniza a los ojos", descripcion: "Un puñado de ceniza a quienes tiene a 3 m.", salvacion: "con", cd, condicion: "cegado (hasta el fin de su siguiente turno)", recarga: 5 },
      { nombre: "Estacas de sutura", descripcion: "Pisan donde él quería: puntas unidas con hilo de suturar los clavan al suelo (hasta dos a 9 m; se sueltan con su acción y FUE CD 13).", salvacion: "des", cd, dano: alto ? "4d6" : "3d6", tipo_dano: "perforante", mitad_si_exito: true, condicion: "retenido (estacas de sutura)", recarga: 6 },
      { nombre: SIN_RASTRO, descripcion: "Una vez por combate: desaparece y vuelve junto a alguien de quien guarda sangre, sin que se le vea hasta que ataca." },
    ],
    botin: "Su estuche de amputar (herramientas de calidad) y un cuaderno con los nombres de todos los que no pudo salvar.",
  };
}

/** Tras un ataque suyo que hiere: se queda con la sangre. Atacar lo delata. */
export function tomarSangre(partida: Partida, atacante: string, objetivo: string, dano: number): string {
  const j = Object.values(partida.jefes).find((x) => igual(x.nombre, atacante));
  if (!j?.definicion.negador) return "";
  j.condiciones = j.condiciones?.filter((x) => x !== INVISIBLE);
  const p = Object.values(partida.personajes).find((x) => igual(x.nombre, objetivo));
  if (!p || dano <= 0 || !conSangre({ tipo: "pj", nombre: p.nombre, p })) return "";
  if (j.sangre?.includes(p.nombre)) return "";
  (j.sangre ??= []).push(p.nombre);
  return `🩸 La cuchilla sale manchada: ${j.nombre} guarda sangre de ${p.nombre}.`;
}
const negadosPor = (partida: Partida, j: EstadoJefe) => Object.values(partida.personajes).filter((p) => p.negado && igual(p.negado.por, j.nombre));

/** Sus dos artes que no son una habilidad corriente. undefined: que siga el camino normal. */
export function arteDelNegador(partida: Partida, j: EstadoJefe, habilidad: string, objetivo: Personaje | undefined): string | undefined {
  if (!j.definicion.negador || (habilidad !== FROTAR && habilidad !== SIN_RASTRO)) return undefined;
  const no = puedeActuar({ tipo: "criatura", nombre: j.nombre, j });
  if (no) throw new Error(`${no}.`);
  if (!partida.combate) throw new Error("Solo en combate: abre la iniciativa antes.");
  if (!objetivo) throw new Error("Di de quién es la sangre (objetivos: [un personaje]).");
  const tiene = j.sangre?.includes(objetivo.nombre);
  const t = turnoDe(partida, j.nombre);
  if (habilidad === SIN_RASTRO) {
    if (j.gastadas.includes(SIN_RASTRO)) throw new Error("Sin rastro es una vez por combate y ya la usó.");
    if (!tiene && !objetivo.negado) throw new Error(`No guarda sangre de ${objetivo.nombre}: antes tiene que herirlo con la cuchilla.`);
    if (t.habilidad) throw new Error(`${j.nombre} ya usó una habilidad este asalto.`);
    const d = distanciaPlano(partida, j.nombre, objetivo.nombre);
    if (d && partida.plano && d.metros > 1.5) {
      const yo = partida.plano.puntos[d.de]!, ref = partida.plano.puntos[d.a]!, f = 1.5 / d.metros;
      yo.x = Math.round((ref.x + (yo.x - ref.x) * f) * 10) / 10; yo.y = Math.round((ref.y + (yo.y - ref.y) * f) * 10) / 10;
    }
    t.habilidad = true; j.gastadas.push(SIN_RASTRO);
    agregarCondicion((j.condiciones ??= []), INVISIBLE);
    return `🌫 ${j.nombre} deja de estar donde estaba. La sangre lo lleva junto a ${objetivo.nombre}, y nadie lo ve hasta que ataca.`;
  }
  if (objetivo.condiciones.includes("muerto") || objetivo.pv <= 0) throw new Error(`${objetivo.nombre} ha caído: no hay nada que negarle.`);
  if (objetivo.negado) throw new Error(`${objetivo.nombre} ya está negado.`);
  if (!tiene) throw new Error(`No guarda sangre de ${objetivo.nombre}: antes tiene que herirlo con la cuchilla. Tiene de: ${j.sangre?.join(", ") || "nadie"}.`);
  if (t.adicional) throw new Error(`${j.nombre} ya usó su acción adicional este asalto (${t.adicional}).`);
  if (j.mojado !== undefined && partida.combate.ronda <= j.mojado + 1) throw new Error(`${j.nombre} está empapado: la sangre no le agarra en la piel hasta el asalto ${j.mojado + 2}.`);
  const max = j.pv < j.pv_max / 2 ? 2 : 1, ahora = negadosPor(partida, j);
  if (ahora.length >= max) throw new Error(`Ya sostiene ${ahora.length} negación (${ahora.map((p) => p.nombre).join(", ")}): ${max === 1 ? "una a la vez hasta que baje de la mitad de sus PV" : "dos como mucho"}.`);
  t.adicional = FROTAR;
  j.sangre = j.sangre!.filter((x) => x !== objetivo.nombre);
  const s = salvacion(objetivo, "con", cdDe(j), { de: j.nombre, contra: "negación" });
  const cab = `🩸 ${j.nombre} se frota en los antebrazos la sangre de ${objetivo.nombre}: ${s.texto}.`;
  if (s.exito) return `${cab} ${objetivo.nombre} aguanta: sus poderes siguen siendo suyos.`;
  const extra = [terminarFuria(objetivo, "se apaga de golpe"), ...volver(partida, objetivo, "negado", true), ...soltarTodo(partida, objetivo)].filter(Boolean);
  objetivo.negado = { por: j.nombre, ronda: partida.combate.ronda, clase: objetivo.clase };
  delete objetivo.furia;
  agregarCondicion(objetivo.condiciones, CONDICION_NEGADO);
  return [`${cab} ${objetivo.nombre} queda NEGADO: sin rasgos de clase, sin magia y sin disparar; le queda pelear cuerpo a cuerpo.`, ...extra].join("\n");
}
const cdDe = (j: EstadoJefe) => j.definicion.habilidades.find((h) => h.nombre === FROTAR)?.cd ?? 15;

function liberar(p: Personaje): void {
  delete p.negado;
  p.condiciones = p.condiciones.filter((x) => x !== CONDICION_NEGADO);
}
/** El agua le borra la sangre de la piel y de la cuchilla: acaba toda negación suya pierde las muestras y, empapado, no puede frotarse otra hasta que pase el asalto siguiente. */
export function lavado(partida: Partida, j: EstadoJefe): string[] {
  const l = j.definicion.negador ? negadosPor(partida, j) : [];
  l.forEach(liberar);
  if (l.length) { delete j.sangre; j.mojado = partida.combate?.ronda ?? 0; }
  return l.length ? [`💧 El agua arrastra la sangre de los brazos de ${j.nombre}: ${l.map((p) => p.nombre).join(" y ")} ${l.length > 1 ? "recuperan sus poderes" : "recupera sus poderes"}.`] : [];
}
export const esLavar = (recurso: string | undefined): boolean => /^\s*lavar/i.test(recurso ?? "");
/** usar_recurso {quien, recurso: "Lavar la sangre"}: un personaje con agua a mano, en lugar de uno de sus ataques. */
export function lavarSangre(partida: Partida, quien: string): string {
  const c = localizar(partida, quien);
  const j = Object.values(partida.jefes).find((x) => x.definicion.negador && x.pv > 0);
  if (!j) throw new Error("No hay en escena nadie que lleve encima la sangre de otro.");
  if (c.tipo === "criatura") throw new Error("Lo lava alguien del grupo.");
  const no = puedeActuar(c);
  if (no) throw new Error(`${no}.`);
  if (!negadosPor(partida, j).length) throw new Error(`${j.nombre} no lleva ahora mismo sangre de nadie en la piel.`);
  const d = distanciaPlano(partida, c.nombre, j.nombre);
  if (d && d.metros > ALCANCE_CUBO) throw new Error(`${j.nombre} está a ${d.metros} m: hay que echarle el agua a ${ALCANCE_CUBO} m como mucho.`);
  if (c.tipo === "pj" && partida.combate) {
    const t = turnoDe(partida, c.nombre), max = ataquesPorAccion(c.p) * (t.subita ? 2 : 1);
    if ((t.ataques ?? 0) >= max) throw new Error(`${c.nombre} ya gastó su acción este asalto.`);
    t.ataques = (t.ataques ?? 0) + 1; // cuesta uno de sus ataques: con toda la acción, lavarlo salía peor que aguantar negado (BALANCE §63)
  }
  return `${c.nombre} le echa el agua encima a ${j.nombre} (en lugar de uno de sus ataques).\n${lavado(partida, j).join("\n")}`;
}

/** Tras cada herramienta: la negación acaba si él cae o se va, si termina el combate, al minuto, si cae al agua o al superar la salvación de cada asalto. */
export function revisarNegados(partida: Partida, asalto: boolean): string[] {
  const out: string[] = [], c = partida.combate;
  for (const j of Object.values(partida.jefes)) {
    if (!j.definicion.negador) continue;
    if (!c) delete j.mojado;
    if (!c && (j.gastadas.includes(SIN_RASTRO) || j.condiciones?.includes(INVISIBLE))) { j.gastadas = j.gastadas.filter((x) => x !== SIN_RASTRO); j.condiciones = j.condiciones?.filter((x) => x !== INVISIBLE); }
    if (j.condiciones?.some((x) => /^(en el agua|sumergido)/i.test(x))) out.push(...lavado(partida, j));
  }
  for (const p of Object.values(partida.personajes)) {
    const n = p.negado;
    if (!n) continue;
    const j = Object.values(partida.jefes).find((x) => igual(x.nombre, n.por) && x.pv > 0);
    if (!j || !c || !p.condiciones.includes(CONDICION_NEGADO) || p.condiciones.includes("muerto") || c.ronda - n.ronda >= ASALTOS_NEGADO) { liberar(p); out.push(`🩸 La negación de ${p.nombre} se rompe: recupera sus poderes.`); continue; }
    if (!asalto || p.pv <= 0) continue;
    // Repite la salvación al final de SU turno: si actúa antes que él, el asalto en que lo negó aún no ha tenido ninguno.
    if (c.ronda - n.ronda === 1 && actuaAntes(partida, p.nombre, j.nombre)) continue;
    const s = salvacion(p, "con", cdDe(j), { de: j.nombre, contra: "negación" });
    if (s.exito) liberar(p);
    out.push(`🩸 ${p.nombre} pelea por lo suyo: ${s.texto}. ${s.exito ? "Recupera sus poderes." : "Sigue negado."}`);
  }
  return out;
}

export const GUIA_CIRUJANO = `Se le puede combatir desde el nivel ${NIVEL_CIRUJANO}: usar_recurso {recurso: "Mano Vacía", opcion: "cinco", objetivo: "cirujano"}. Corta, guarda la sangre y se la frota para negar a su dueño (habilidad_criatura «${FROTAR}», acción adicional): sin rasgos de clase, magia ni disparos. El agua se la quita de encima. Antes de pelear, que se vean pistas: enfermos que ya no recuerdan su oficio, paños lavados al sol, su costumbre de no tocar el agua con los brazos untados.`;
