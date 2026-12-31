// Agua y tierra de la ilustración del mapa (web/mapa-velmora.jpg): una rejilla de casillas de 8 px leída del propio dibujo (1 = mar, río o canal
// unido al mar). Con ella ningún sitio de tierra cae en el agua, los muelles quedan en la orilla y las naves no cruzan por tierra.
// El oasis, las ciénagas y las nubes cuentan como tierra. Si cambia la ilustración, hay que volver a leerla.
export const CASILLA = 8;
const COLS = 180, FILAS = 192;
const BITS = Uint8Array.from(atob([
  "///////////////gAAB////gAAAAAA///////////////gAAA////gAAAAAA///////////////gAAA////gAAAAAA///////////////wAAA////gAAAAAA///////////////gAAB////gAAAAAA////////v/",
  "/////wAAA//+AgAAAAAA///////vDh/8f//wAAAH/4AAAAAAAA///////iDgP4P//gAAAD/wAAAAAAAA///////4BgD4H//AAAAB/wAAAAAAAB///////4BgB+H/+AAAAB/wAAAAAAAf///////4BgAf3/+AAAAA",
  "/gAAAAAAD////////4BwAP//+AAAAA/AAAAAAAH////////8R4AB//8AAAAA+AAAAAAAf//////////4AA//8AAAAAOAAAAAAAf//////////4AA//8AAAAAGAAAAAAA/////////+j8AAf/+AAAAAOAAAAAAAf/",
  "///////8B+AAP/8AAAAAeAAAAAAAP////////8B/AAH/8AAAAAcAAAAAAAP////////+A/gAMj8AAAAAYAAAAAAAP/////////A/4AOA/AAAAAwAAAAAAAH/////////g/8APgHgAAABOAADgAAAH/////////x/",
  "+AHgHgAAAAeAADAAAAP//////////j/AHhHgAAAAMAADAAAAP//////////gfgHj3wAAAAIAAHgAAAP//////////gfwD3/gAAAAAAADwAAAH//////////gPwD//AAAAAAAMfwAAAD//////////wH4B/+AAAAA",
  "AAf/gAAAD//////////4H4B/+AAAAAAH7+AAAAD//////////+H8B/+AAAAAB/4AAAAAD//////////+H+A/8AAAAAB/wAAAAAD//////////+P+B/8AAAAAA4AAAAAAB///////////v/j/8AAAAABAAAAAAAB/",
  "//////////v/fqoAAAAAHAAAAAAAB///////////tfeSuAAAAAIAAAAAAAB////////////////AAAAA4AAAAAAAB////////////////AAAABwAAAAAAAB////////////v+//AAAABwAAAAAAAB///////////",
  "/ygv/wAAAB4AAAAAAAA//////////////3/wAAAD4AAAAAAAA////////////////wAAAD4AAAAAAAA////////////////wMAAH4AAAAAAAB////////////////8OAAP4AAAAAAAB/////////////////fgA/",
  "4AAAAAAAB//////////////////4B/wAAAAAAAAf/////////////////8D/gAAAAAAAAf//////////////////n/AAAAAAAAA////////////////////+AAAAAAAAA////////////////////8AAAAAAAAA/",
  "///////////////////+AAAAAAAAA/////////////////////AAAAAAAAA/////////////////////8AAAAAAAAf///////////////////P+AAAAAAAAf//////////////////+E+ACAAAAAAf//////////",
  "////////+AHiCAAAAAAf//////////////////8AD3+AAAAAAf//////////////////4AA+GAADAAAP//////////////////AAAcAAAfgAAH//////////////////AAAIAAAcwAAH//////////////////AA",
  "AAAAAAYAAH/////////////////+AAAAAAAAMAAH/////////////////8AAAAAAAAGAAH/////////////////4AAAAAAAAHgAH/////////////////wAAAAAAAAD4gH/////////////////wAAAAAAAADP/H",
  "/////////////////gAAAAAAAAAH///////////////////gAAAAAAAAAGf//////////////////gAAAAAAAAAABn///////////////8/wAAAAAAAAAAAj///////////////4/wAAAAAAAAAAAH//////////",
  "/////w/wAAAAAAAAAAAD////////+H/////A/wAAAAAAAAAAAD////////8D////8ADgAAAAAAAAAAAD////////EAP///AAHgAAAAAAAAAAAB///////+AAH//+AAPgAAAAAAAAAAAB///////8AAH//8AAPgAA",
  "AAAAAAAAAB///////wAAD//wAAHgAAAAAAAAAAAD///////gAAB//gAAPgAAAAAAAAAAAD///////gAAAf4AAAPgAAAAAAAAAAAB///////gAAAEAAAAHAAAAAAAAAAAAB///////wAAAAAAAADAAAAAAAAAAAAB",
  "///////4AAAAAAAADAAAAAAAAAAAAB///////8AAAAAAAADAAAAAAAAAAAAD///////+AAAAAAAADAAAAAAAAAAAAD///////4AAAAAAAACAAAAAAAAAAAAD///////wAAAAAAAACAAAAAAAAAAAAB///////gAA",
  "AAAAAACAAAAAAAAAAAAB///////gAAAAAAAAGAAAAAAAAAAAAA///////gAAAAAAAAGAAAAAAAAAAAAA//////+AAAAAAAAAGAAAAAAAAAAAAA//////8AAAAAAAAAOAAAAAAAAAAAAA//////4AAAAAAAAAYAAA",
  "AAAAAAAAAA/////+AAAAAAAAAAYAAAAAAAAAAAAA/////AAAAAAAAAAAYAAAAAAAAAAAAA/+e/4AAAAAAAAAAAYAAAAAAAAAAAAA/8AHwAAAAAAAAAAAYAAAAAAAAAAAAA/wAHgAAAAAAAAAAA4AAAAAAAAAAAAA",
  "/wAAAAAAAAAAAAAAwAAAAAAAAAAAAA/gAAAAAAAAAAAAAAwAAAAAAAAAAAAA/gAAAAAAAAAAAAAB4AAAAAAAAAAAAA/gAAAAAAAAAAAAABwAAAAAAAAAAAAB/gAAAAAAAAAAAAADwAAAAAAAAAAAAB/AAAAAAAAA",
  "AAAAAH4AAAAAAAAAAAAB/AAAAAAAAAAAAAAH4AAAAAAAAAAAAD/gAAAAAAAAAAAAAD8AAAAAAAAAAAAP/8AAAAAAAAAAAAAD+AAAAAAAAAAAAf/8AAPAAAAAAAAAAH/4AAAAAAAAAAAf/+MP/gAAAAAAAAAH/8AA",
  "AAAAAAAAA///+f/wAAAAAAAAAH/+AAAAAAAAAAA//////wAAAAAAAAAH/+AAAAAAAAAAA//////4AAAAAAAAAH/+AAAAAAAAAAd///////AAAAAAAAAf//wAAAAAAAAA////////gAAAAAAAAf//wAAAAAAAAB//",
  "//////+AAAAAAAAP//+AAAAAAAAP/////////gAAAAAAAP///9/HwAAAAP/////////gAAAAAAAP/////vwAAAAP/////////wAAAAAAAP//////wgAAAf/////////4AAAAAAAP///////wAA///////////8AA",
  "AAAAAD///////42J///////////8AAAAAAAD/////////////////////8YAAAAAAB//////////////////////8AAAAAAAf/////////////////////+AAAAAAAP/////////////////////+AAAAAAAH///",
  "///////////////////AAAAAAAH//////////////////////wCAAAAAH//////////////////////wGAAAAAH//////////////////////wMAAAAAH///////////////////////0AAAAAH/////////////",
  "/////////+QAAAAAH//////////////////////4AAAAAAH//////////////////////4AAAAAAH//////////////////////4AAAAAAP//////////////////////4AAAAAAf//////////////////////8",
  "AAAAAAD//////////////////////8AAAAAAB//////////////////////+AAAAAAB///////////////////////AAAAAAB//////////////////////+AAAAAAB//////////////////////+AAAAAAA///",
  "///////////////////8AAAAAAA//////////////////////+AAAAAAA///////////////////////AAAAAAA///////////////////////AAAAAAD///////////////////////AAAAAAH/////////////",
  "//////////gAAAAAP///////////////////////gAAAAAP///////////////////////gAAAAH////////////////////////gAAAAf////////////////////////gAAAAf////////////////////////",
  "wAAAA//////////////////////////AAAH//////////////////////////wAAH//////////////////////////wAAP//////////////////////////wACf//////////////////////////4AH//////",
  "/////////////////////4AP///////////////////////////+P///////////////////////////////////////////////////////////////////////////////////////////////////////////",
  "////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////",
  "////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////",
  "////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////",
  "////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////",
  "////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////",
  "////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////",
].join("")), (c) => c.charCodeAt(0));

type XY = { x: number; y: number };
const agua = (c: number, f: number): boolean => c >= 0 && f >= 0 && c < COLS && f < FILAS && !!(BITS[(f * COLS + c) >> 3] & (128 >> ((f * COLS + c) & 7)));
export const esAgua = (x: number, y: number): boolean => agua(Math.floor(x / CASILLA), Math.floor(y / CASILLA));
const enCasilla = (c: number, f: number): XY => ({ x: c * CASILLA + 4, y: f * CASILLA + 4 });

/** La casilla más cercana que cumple `vale` (el propio punto, si ya vale); el punto sin tocar si no hay ninguna a menos de `radio` px. */
function masCercana(p: XY, vale: (c: number, f: number, q: XY) => boolean, radio: number): XY {
  const c0 = Math.floor(p.x / CASILLA), f0 = Math.floor(p.y / CASILLA), n = Math.ceil(radio / CASILLA);
  if (vale(c0, f0, p)) return p;
  let mejor: XY | null = null, dist = radio;
  for (let f = Math.max(0, f0 - n); f <= Math.min(FILAS - 1, f0 + n); f++) for (let c = Math.max(0, c0 - n); c <= Math.min(COLS - 1, c0 + n); c++) {
    const q = enCasilla(c, f), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < dist && vale(c, f, q)) { mejor = q; dist = d; }
  }
  return mejor ?? p;
}
const VECINAS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** El punto de tierra más cercano que cumpla `y` (misma masa de tierra, dentro de la ciudad…). */
export const aTierra = (p: XY, y: (q: XY) => boolean = () => true, radio = 260): XY => masCercana(p, (c, f, q) => !agua(c, f) && y(q), radio);
/** El punto de mar más cercano que cumpla `y`. */
export const alMar = (p: XY, y: (q: XY) => boolean = () => true, radio = 400): XY => masCercana(p, (c, f, q) => agua(c, f) && y(q), radio);
/** El punto de la orilla (tierra pegada al agua) más cercano que cumpla `y`. */
export const aOrilla = (p: XY, y: (q: XY) => boolean = () => true, radio = 260): XY => masCercana(p, (c, f, q) => !agua(c, f) && VECINAS.some(([a, b]) => agua(c + a, f + b)) && y(q), radio);

/** Camino por el agua entre dos puntos de la orilla (o del mar), en puntos del mapa; null si no se llega navegando. */
export function porAgua(a: XY, b: XY): XY[] | null {
  const mojado = (p: XY) => masCercana(p, (c, f) => agua(c, f), 60);
  const A = mojado(a), B = mojado(b);
  if (!esAgua(A.x, A.y) || !esAgua(B.x, B.y)) return null;
  const i = (p: XY) => Math.floor(p.y / CASILLA) * COLS + Math.floor(p.x / CASILLA);
  const ini = i(A), fin = i(B), coste = new Float64Array(COLS * FILAS).fill(Infinity), previo = new Int32Array(COLS * FILAS).fill(-1);
  // Dijkstra por cubos de distancia (pasos de 10 y 14): la rejilla es pequeña.
  const cubos: number[][] = [[ini]];
  coste[ini] = 0;
  for (let d = 0; d < cubos.length; d++) for (const n of cubos[d] ?? []) {
    if (coste[n] !== d) continue;
    if (n === fin) { cubos.length = 0; break; }
    const c = n % COLS, f = (n - c) / COLS;
    for (const [dc, df] of VECINAS) {
      if (!agua(c + dc, f + df)) continue;
      const m = (f + df) * COLS + c + dc, k = d + (dc && df ? 14 : 10);
      if (k < coste[m]) { coste[m] = k; previo[m] = n; (cubos[k] ??= []).push(m); }
    }
  }
  if (coste[fin] === Infinity) return null;
  const casillas: XY[] = [];
  for (let n = fin; n >= 0; n = previo[n]) casillas.unshift(enCasilla(n % COLS, Math.floor(n / COLS)));
  // Tramos rectos mientras la recta no toque tierra: el trazo no va en escalera.
  const limpio = (p: XY, q: XY) => { const pasos = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / 4); for (let s = 1; s < pasos; s++) if (!esAgua(p.x + ((q.x - p.x) * s) / pasos, p.y + ((q.y - p.y) * s) / pasos)) return false; return true; };
  const out: XY[] = [{ x: a.x, y: a.y }, casillas[0]];
  for (let k = 0; k < casillas.length - 1;) { let j = casillas.length - 1; while (j > k + 1 && !limpio(casillas[k], casillas[j])) j--; out.push(casillas[j]); k = j; }
  out.push({ x: b.x, y: b.y });
  return out;
}
