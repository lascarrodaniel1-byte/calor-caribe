// Una acción rechazada no deja nada a medias. Muchas herramientas comprueban cosas cuando ya han aplicado parte (PV, oro, objetos…): si el DM repetía
// la acción corregida, lo primero contaba dos veces. Se guarda una foto antes y, si se rechaza, todo vuelve a como estaba.
type Nodo = Record<string, unknown>;
const esNodo = (x: unknown): x is Nodo => !!x && typeof x === "object";

/** Devuelve `vivo` a lo que dice `foto`, sin cambiar los objetos por otros (hay quien guarda la referencia del combate o de una ficha). */
function volver(vivo: Nodo, foto: Nodo): void {
  if (Array.isArray(vivo) && Array.isArray(foto)) vivo.length = foto.length;
  for (const k of Object.keys(vivo)) if (!(k in foto)) delete vivo[k];
  for (const k of Object.keys(foto)) {
    const a = vivo[k], b = foto[k];
    if (esNodo(a) && esNodo(b) && Array.isArray(a) === Array.isArray(b)) volver(a, b);
    else if (a !== b) vivo[k] = b;
  }
}

/** Hace la foto y devuelve cómo volver a ella. */
export function fotoDe(o: object): () => void {
  const antes = JSON.stringify(o);
  return () => { if (JSON.stringify(o) !== antes) volver(o as Nodo, JSON.parse(antes) as Nodo); };
}
