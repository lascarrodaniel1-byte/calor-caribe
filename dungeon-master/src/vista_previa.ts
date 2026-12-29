// Vista previa de raza y clase en el formulario de personaje. Arma, con lo que ya dicen mundo.ts, progresion.ts, razas_reglas.ts, formulario.ts y las
// subclases, lo que de verdad tendrá el personaje EN ESTA PARTIDA (sus interruptores `reglas_*`). Solo lee; las reglas no se copian aquí.
import { ADAPTACION_CLASE, ADAPTACION_RAZA } from "./clima.js";
import { armaduraDeClase, equipoInicialDe, notaDeClase } from "./formulario.js";
import { rasgosDeCazador } from "./marca_caza_base.js";
import { GUIA_CLASES, GUIA_RAZAS, GUIA_SUBCLASES_FLAGELANTE } from "./guia_textos.js";
import { CLASES, RAZAS } from "./mundo.js";
import { NIVELES_AUMENTO, rasgosNivelDe } from "./progresion.js";
import { atributosDeRaza, rasgosDeRaza } from "./razas_reglas.js";
import { segadorNuevo } from "./segador_base.js";
import { AYUDA_SUB_SEGADOR, NOMBRES_SUB_SEGADOR, RASGOS_SUB_SEGADOR, VERSION_SEGADOR_SUBCLASES, type IdSubSegador } from "./segador_subclases_base.js";
import { NIVEL_SUBCLASE, NOMBRES_SUBCLASE, reglasSubclasesNuevas, type IdSubclase } from "./subclases_flagelante_base.js";

/** Los interruptores de la partida que cambian lo que se ve. Sin ellos (partida antigua), todo como era. */
export interface Interruptores { reglas_razas?: number; reglas_armadura?: number; reglas_clases?: number; reglas_subclases?: number; reglas_segador?: number }

export interface Habilidad { nombre: string; breve: string; resto: string }
export interface Vista {
  nombre: string;
  linea: string;
  lore: string;
  destaca: string[];
  /** Lo que se ve siempre: atributos y velocidad, o dado de golpe y equipo. */
  datos: string[];
  /** Avisos y notas de la clase, también siempre a la vista. */
  notas: string[];
  habilidades: Habilidad[];
  /** Lo que gana después, un renglón por nivel. */
  niveles: { nivel: number; texto: string }[];
  /** Vacío donde no hay subclases (otra clase, o partida anterior a ellas). */
  subclases: { nombre: string; texto: string }[];
  /** Texto largo: ambientación completa, curación y clima. */
  mas: string[];
}

const HERRAMIENTAS = /^(guadana|descarga|cadenas|papeles|mascota|dardos|invocacion|atacar|usar|artificiero)$/i;
const INTERNO = /_|consultar|\bel DM puede\b/;
const SIN_CERRAR = /propuest|a confirmar|confirmado|pendiente de/i;

/** Quita de un paréntesis lo que es de máquina o de trabajo (nombres de herramienta, «propuesta a confirmar»…). */
function limpiarGrupo(dentro: string, antiguas: boolean): string {
  if (SIN_CERRAR.test(dentro)) return "";
  let t = dentro;
  if (/reforma de armaduras/i.test(t)) { if (antiguas) return ""; t = t.replace(/reforma de armaduras:?\s*/i, ""); }
  const trozos = t.split(/([;,])/);
  let out = "";
  for (let i = 0; i < trozos.length; i += 2) {
    const x = trozos[i].trim();
    if (!x || INTERNO.test(x) || HERRAMIENTAS.test(x)) continue;
    out += (out ? `${trozos[i - 1]} ` : "") + x;
  }
  return out;
}

/** El mismo texto, para jugadores: sin herramientas, llaves, secretos del DM ni notas de trabajo. */
export function paraJugadores(texto: string, antiguas = false): string {
  let t = texto.replace(/es un vestigio de la conexión con Æsir[^.]*\.\s*/g, "").replace(/Elegido de Æsir/g, "Elegido desde niño").replace(/\bopcion /g, "");
  // Una llamada a herramienta («atacar {reaccion: true}») se marca con «_»: dentro de un paréntesis cae ese trozo; fuera, solo la marca.
  t = t.replace(/\b[a-z_]+ \{[^{}]*\}/g, "_").replace(/\s*\{[^{}]*\}/g, "");
  // Paréntesis (también anidados): se recorre con una pila y cada grupo se limpia al cerrarse.
  const pila: string[] = [""];
  for (const c of t) {
    if (c === "(") pila.push("");
    else if (c === ")" && pila.length > 1) {
      const g = limpiarGrupo(pila.pop()!, antiguas);
      pila[pila.length - 1] += g ? `(${g})` : "";
    } else pila[pila.length - 1] += c;
  }
  return pila.join("(").replace(/,?( con)? *\b[a-z]*_[a-z_]*/g, "").replace(/[ \t]+([.,;:])/g, "$1").replace(/ {2,}/g, " ").replace(/: *\./g, ".").trim();
}

/** Posición del primer «:» o «. » fuera de paréntesis (−1 si no hay). */
function corte(t: string, marca: ":" | ". ", desde = 0): number {
  let hondo = 0;
  for (let i = 0; i < t.length; i++) {
    if (t[i] === "(") hondo++;
    else if (t[i] === ")") hondo--;
    else if (!hondo && i >= desde && t.startsWith(marca, i) && (marca === ":" || /[A-ZÁÉÍÓÚÑ¿¡]/.test(t[i + 2] ?? ""))) return i;
  }
  return -1;
}

const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** «Nombre: explicación» → nombre, primera frase y el resto. Un paréntesis largo detrás del nombre pasa a la explicación. */
function habilidad(texto: string): Habilidad {
  const i = corte(texto, ":");
  if (i < 0) return { nombre: texto, breve: "", resto: "" };
  let nombre = texto.slice(0, i).trim(), cuerpo = mayuscula(texto.slice(i + 1).trim());
  const par = /^([^(]{3,60}?) \((.*)\)$/.exec(nombre);
  if (par && nombre.length > 40) { nombre = par[1]; cuerpo = `${mayuscula(par[2])}. ${cuerpo}`; }
  if (nombre.length > 70) return { nombre: "", breve: texto, resto: "" };
  const j = cuerpo.length > 190 ? corte(cuerpo, ". ", 40) : -1;
  return { nombre, breve: j < 0 ? cuerpo : cuerpo.slice(0, j + 1), resto: j < 0 ? "" : cuerpo.slice(j + 2) };
}

/** En la tabla por nivel basta el nombre; si el renglón junta varias cosas o es una condición («Solo con…»), va entero. */
function deNivel(x: string): string {
  const j = corte(x, ":");
  const nombre = j < 0 ? x : x.slice(0, j);
  return nombre.includes("; ") || nombre.startsWith("Solo ") ? x : nombre;
}

/** En una partida anterior a la reforma de armaduras, la defensa sin armadura es la que dice el paréntesis de mundo.ts. */
function rasgoSegunArmadura(r: string, antiguas: boolean): string {
  const m = /\s*\(Partidas anteriores a la reforma de armaduras: (.*)\)\s*$/.exec(r);
  if (!m) return r;
  if (!antiguas) return r.slice(0, m.index);
  const viejo = m[1].replace(/, solo texto$/, "");
  const base = r.slice(0, m.index);
  return viejo.startsWith("CA ") ? `${base.slice(0, base.indexOf(":"))}: ${viejo}` : `${base.slice(0, corte(base, ". ") + 1 || base.length)} ${mayuscula(viejo)}`;
}

const metros = (n: number) => `${String(n).replace(".", ",")} m`;

function clima(a?: { frio?: string; calor?: string; humedad?: string; nota: string }): string {
  if (!a) return "";
  return `Clima: ${[a.frio ? `frío ${a.frio}` : "", a.calor ? `calor ${a.calor}` : "", a.humedad ? `humedad ${a.humedad}` : ""].filter(Boolean).join(", ")} (${a.nota}).`;
}

export function vistaRaza(nombre: string, i: Interruptores = {}): Vista | undefined {
  const r = RAZAS.find((x) => x.nombre === nombre);
  const g = GUIA_RAZAS[nombre];
  if (!r || !g) return undefined;
  const version = i.reglas_razas ?? 0;
  return {
    nombre, linea: g.linea, lore: g.lore, destaca: g.destaca,
    datos: [`Atributos: ${atributosDeRaza(r.nombre, r.atributos, version)}`, `Velocidad: ${metros(r.velocidad ?? 9)} por asalto${r.velocidadNado ? ` (nadando, ${metros(r.velocidadNado)})` : ""}`],
    notas: [],
    habilidades: rasgosDeRaza(r.nombre, r.rasgos, version).map((x) => habilidad(paraJugadores(x, !i.reglas_armadura))),
    niveles: [],
    subclases: [],
    mas: [r.descripcion, `Curación: ${r.notaCuracion}`, clima(ADAPTACION_RAZA[nombre])].filter(Boolean).map((x) => paraJugadores(x)),
  };
}

export function vistaClase(nombre: string, i: Interruptores = {}): Vista | undefined {
  const c = CLASES.find((x) => x.nombre === nombre);
  const g = GUIA_CLASES[nombre];
  if (!c || !g) return undefined;
  const antiguas = !i.reglas_armadura;
  const pj = { clase: nombre, reglas_segador: i.reglas_segador, reglas_clases: i.reglas_clases };
  const nuevoSegador = segadorNuevo(pj);
  const rasgos = rasgosDeCazador(c.rasgos, pj)
    .filter((r) => !(antiguas && r.startsWith("Armadura pesada (reforma de armaduras)")))
    .map((r) => (nuevoSegador && r.startsWith("Deuda de Neter") ? "Deuda de Neter: todo poder suma Deuda, que pesa el doble desde el nivel 7, y se paga con almas" : r))
    .map((r) => paraJugadores(rasgoSegunArmadura(r, antiguas), antiguas));
  const subclases: Vista["subclases"] = [];
  if (nombre === "Flagelante" && reglasSubclasesNuevas(i)) for (const id of Object.keys(NOMBRES_SUBCLASE) as IdSubclase[]) subclases.push({ nombre: NOMBRES_SUBCLASE[id], texto: GUIA_SUBCLASES_FLAGELANTE[id] });
  if (nombre === "Segador" && (i.reglas_segador ?? 0) >= VERSION_SEGADOR_SUBCLASES)
    for (const id of Object.keys(NOMBRES_SUB_SEGADOR) as IdSubSegador[]) subclases.push({ nombre: NOMBRES_SUB_SEGADOR[id], texto: `${AYUDA_SUB_SEGADOR[NOMBRES_SUB_SEGADOR[id]]} Rasgos: ${RASGOS_SUB_SEGADOR[id].join(", ")}.` });
  const tabla = rasgosNivelDe(pj);
  const niveles = Object.keys(tabla).map(Number).sort((a, b) => a - b)
    .map((nivel) => ({ nivel, texto: tabla[nivel].map((x) => paraJugadores(x, antiguas)).filter((x) => !x.startsWith("Subclase")).map(deNivel).join(" · ") }));
  if (subclases.length && !niveles.some((x) => x.nivel === NIVEL_SUBCLASE)) niveles.push({ nivel: NIVEL_SUBCLASE, texto: "" });
  for (const x of niveles) if (subclases.length && x.nivel === NIVEL_SUBCLASE) x.texto = ["Eliges tu subclase", x.texto].filter(Boolean).join(" · ");
  niveles.sort((a, b) => a.nivel - b.nivel);
  const esOficio = (r: string) => /^(Origen|Carácter del oficio|Devoto de Haema)\b/.test(r);
  return {
    nombre, linea: g.linea, lore: g.lore, destaca: g.destaca,
    datos: [`Dado de golpe d${c.dadoGolpe} · atributo principal ${c.principal} · salvaciones ${c.salvaciones}.`, `Equipo inicial: ${equipoInicialDe(nombre, !antiguas, i.reglas_clases)}.`],
    notas: [armaduraDeClase(nombre, !antiguas), notaDeClase(nombre, i)].filter(Boolean),
    habilidades: rasgos.filter((r) => !esOficio(r)).map(habilidad),
    niveles: niveles.filter((x) => x.texto),
    subclases,
    mas: [...rasgos.filter(esOficio), `En los niveles ${NIVELES_AUMENTO.slice(0, -1).join(", ")} y ${NIVELES_AUMENTO.at(-1)} eliges además subir tus atributos o una dote.`, clima(ADAPTACION_CLASE[nombre])].filter(Boolean),
  };
}
