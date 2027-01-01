// Los avisos que ven los jugadores, sin la jerga del programa: los textos del motor sirven al DM (que necesita saber qué herramienta
// toca) y a la mesa (que no). Aquí se quitan las llamadas («comprender_magia con visto=true», «dote {accion: lista}») y queda lo que pasa.

/** Herramientas que se nombran a mitad de una frase: lo que significan. */
const EN_PALABRAS: [RegExp, string][] = [[/\bal próximo detener_hemorragia\b/g, "al próximo intento de cortar la hemorragia"], [/\btíralo con tirar_dados\b/g, "se tira aparte"]];
/** Frases enteras que son instrucciones para el DM. */
const INSTRUCCIONES = [/ ?Aplica tú el efecto con esa tirada:[^.\n]*\./g, / ?prueba, atacar y lanzar ya la aplican: no la sumes a mano\./g, / ?Pregunta al jugador cuál quiere[^.\n]*\./g, / ?\bUsa [a-z_]+ \{[^{}]*\}[^.\n]*\.?/g];
const MARCA = "§";

/** Un paréntesis: caen los trozos que nombran herramientas o parámetros y se queda el resto. */
function grupo(g: string): string {
  if (!g.includes(MARCA) && !/=(?:true|false)\b/.test(g)) return `(${g})`;
  const quedan = g.split(/;\s*/).filter((x) => !/=(?:true|false)\b/.test(x)).map((x) => (x.includes(MARCA) ? x.split(/,\s+|:\s+/).filter((y) => !y.includes(MARCA)).join(", ") : x)).filter((x) => x.trim());
  return quedan.length ? `(${quedan.join("; ")})` : "";
}

/** El aviso tal como lo lee la mesa. `herramientas`: los nombres de las acciones del programa. */
export function avisoLegible(texto: string, herramientas: ReadonlySet<string>): string {
  let t = texto.replace(/:\s*$/, ".").replace(/(\p{Extended_Pictographic}\uFE0F?)(?:\s+\1)+/gu, "$1").replace(/^#{2,3} ([^\n:]{1,40})\n(?=\S)/gm, "$1: ").replace(/(^|[^\S\n])#{2,3} [^\n]*/gm, ""); // la primera línea de una lista que solo ve el DM
  if (!/_|\{|=(?:true|false)\b/.test(t)) return t;
  for (const [de, a] of EN_PALABRAS) t = t.replace(de, a);
  for (const r of INSTRUCCIONES) t = t.replace(r, "");
  while (/\{[^{}\n]*\{[^{}\n]*\}/.test(t)) t = t.replace(/(\{[^{}\n]*)\{[^{}\n]*\}/g, "$1"); // llaves dentro de llaves
  t = t.replace(/\b[a-z_]+ \{[^{}\n]*\}/g, MARCA).replace(/ ?\{[^{}\n]*\}/g, "").replace(/(?<![\p{L}\d_])[a-z]+(?:_[a-z]+)+(?![\p{L}\d_])/gu, (x) => (herramientas.has(x) ? MARCA : x));
  t = t.replace(/ \(([^()\n]*)\)/g, (_, g: string) => { const x = grupo(g); return x && ` ${x}`; }).replace(/\(([^()\n]*)\)/g, (_, g: string) => grupo(g));
  t = t.replace(/,? (?:con|usa|pasa) §/g, "").replace(/ ?§/g, "");
  t = t.replace(/(?<=\p{L})_(?=\p{L})/gu, " ");
  return t.split("\n").map((l) => l.replace(/(\S) {2,}/g, "$1 ").replace(/ +([.,;)])/g, "$1").trimEnd()).filter((l, i, todo) => l || (i > 0 && todo[i - 1] !== "")).join("\n").trim();
}
