// Lo que el DM escribe casi bien no se tira a la basura: antes de validar, se traduce lo que tiene una sola lectura («mercado» → otro,
// «unas 15 po» → 15, «coraza de escamas» → escamas). Sale de registros rechazados en una partida real, que perdían el dato entero.
import { deducirPiezas, NOMBRES_PIEZAS } from "./armadura.js";
import type { Partida } from "./estado.js";
import { TIPOS_LUGAR, type TipoLugar } from "./mapa.js";
import { pnjConocido } from "./narrativa.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const LUGARES: [RegExp, TipoLugar][] = [
  [/capital|urbe|ciudadela/, "ciudad"], [/pueblo|villa|caserio/, "aldea"], [/taberna|meson|hostal|hosteria/, "posada"],
  [/cuartel|castillo|torre|fortin|bastion|prision|carcel/, "fortaleza"], [/ruinas/, "ruina"], [/cripta|catacumba|calabozo|alcantarilla|laberinto/, "mazmorra"],
  [/gruta|caverna|mina/, "cueva"], [/iglesia|capilla|santuario|monasterio|abadia|convento/, "templo"], [/selva|arboleda/, "bosque"],
  [/campo de batalla/, "otro"], [/acampada/, "campamento"], [/calzada|sendero|ruta|paso de/, "camino"], [/muelle|embarcadero|darsena|atraque/, "puerto"],
];
const tipoLugar = (v: unknown): unknown => {
  if (typeof v !== "string") return v;
  const t = norm(v);
  return (TIPOS_LUGAR as readonly string[]).includes(t) ? t : LUGARES.find(([re]) => re.test(t))?.[1] ?? "otro";
};
const piezas = (v: unknown): unknown => {
  if (!Array.isArray(v)) return v;
  return [...new Set(v.flatMap((x) => {
    if (typeof x !== "string") return [x];
    const clave = norm(x).replace(/\s+/g, "_");
    if (NOMBRES_PIEZAS.includes(clave)) return [clave];
    const suyas = deducirPiezas(x, true).filter((k) => k !== "gambeson" || /gambes|acolchad|perpunte/i.test(x)); // el acolchado de debajo se deduce del inventario, no de una lista explícita
    return suyas.length ? suyas : [x]; // sin lectura clara, que lo diga la validación
  }))];
};

/** La misma entrada, con lo que tiene una sola lectura ya traducido. No toca nada más. */
export function tolerar(nombre: string, entrada: unknown): unknown {
  if (!entrada || typeof entrada !== "object") return entrada;
  const d = entrada as Record<string, unknown>;
  if (nombre === "ubicacion" && (d.tipo !== undefined || d.destino_tipo !== undefined))
    return { ...d, ...(d.tipo !== undefined ? { tipo: tipoLugar(d.tipo) } : {}), ...(d.destino_tipo !== undefined ? { destino_tipo: tipoLugar(d.destino_tipo) } : {}) };
  if (nombre === "crear_objeto" && typeof d.precio === "string") {
    const n = /\d+/.exec(d.precio)?.[0], { precio: _p, ...resto } = d;
    return n ? { ...resto, precio: Number(n) } : resto;
  }
  if (nombre === "modificar_personaje" && d.armadura !== undefined) return { ...d, armadura: piezas(d.armadura) };
  return entrada;
}

export const POR_DEFINIR = "por definir: dáselo la próxima vez que aparezca";
/**
 * Lo que la narración registra al final (modo ahorro) no tiene otra vuelta para corregirse: un PNJ nuevo sin voz o sin lo que quiere entra igual,
 * con el hueco marcado para que el DM lo rellene, y una nota vacía no se manda.
 */
export function prepararRegistro<A extends { accion: string; datos: Record<string, unknown> }>(partida: Partida, registro: A[]): A[] {
  const vistos = new Set<string>();
  return registro.filter((a) => a.accion !== "anotar_mundo" || a.datos?.nota || a.datos?.olvidar).map((a) => {
    const nombre = a.accion === "pnj" && typeof a.datos?.nombre === "string" ? a.datos.nombre : "";
    if (!nombre || pnjConocido(partida, nombre) || vistos.has(norm(nombre))) return a;
    vistos.add(norm(nombre));
    const hueco = (k: string) => (typeof a.datos[k] === "string" && (a.datos[k] as string).trim() ? {} : { [k]: POR_DEFINIR });
    return { ...a, datos: { ...a.datos, ...hueco("voz"), ...hueco("quiere") } };
  });
}
