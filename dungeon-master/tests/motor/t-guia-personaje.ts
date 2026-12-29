// Vista previa del formulario de personaje (src/guia_textos.ts y src/vista_previa.ts): todas las razas y clases tienen línea corta, lore y «Destaca en» dentro del
// largo; lo que se enseña es para jugadores (sin herramientas, secretos ni notas de trabajo), no pierde rasgos y respeta los interruptores de la partida.
import { rasgosDeCazador } from "../../src/marca_caza_base.js";
import { nuevaPartida } from "../../src/estado.ts";
import { CLASES, RAZAS } from "../../src/mundo.ts";
import { GUIA_CLASES, GUIA_RAZAS, GUIA_SUBCLASES_FLAGELANTE, type TextoGuia } from "../../src/guia_textos.ts";
import { vistaClase, vistaRaza, type Vista } from "../../src/vista_previa.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

// Largos máximos (y mínimo de la línea) de los textos del formulario
const LARGO_GUIA = { lineaMin: 60, lineaMax: 90, lore: 240, etiqueta: 24 } as const;
const revisar = (que: string, catalogo: { nombre: string }[], guia: Record<string, TextoGuia>) => {
  const faltan = catalogo.filter((x) => !guia[x.nombre]).map((x) => x.nombre);
  const sobran = Object.keys(guia).filter((n) => !catalogo.some((x) => x.nombre === n));
  t(!faltan.length && !sobran.length, `${que}: hay un texto para cada una y ninguno de más`, [...faltan, ...sobran].join(", "));
  for (const [n, g] of Object.entries(guia)) {
    const largos = [
      g.linea.length < LARGO_GUIA.lineaMin || g.linea.length > LARGO_GUIA.lineaMax || /\n/.test(g.linea) ? `línea ${g.linea.length}` : "",
      g.lore.length > LARGO_GUIA.lore || !g.lore || g.lore.split(/[.!?](?:\s|$)/).filter(Boolean).length > 2 ? `lore ${g.lore.length}` : "",
      g.destaca.length < 2 || g.destaca.length > 4 || g.destaca.some((e) => e.length > LARGO_GUIA.etiqueta) ? "destaca" : "",
    ].filter(Boolean);
    t(!largos.length, `${n}: línea, lore y «Destaca en» dentro del largo`, largos.join(", "));
  }
};
revisar("Razas", RAZAS, GUIA_RAZAS);
revisar("Clases", CLASES, GUIA_CLASES);
t(Object.values(GUIA_SUBCLASES_FLAGELANTE).every((x) => x.length > 30 && x.length <= 110), "cada subclase del Flagelante tiene su frase");

const nueva = nuevaPartida(), antigua = {};
const textos = (v: Vista) => [v.linea, v.lore, ...v.destaca, ...v.datos, ...v.notas, ...v.habilidades.flatMap((h) => [h.nombre, h.breve, h.resto]), ...v.niveles.map((n) => n.texto), ...v.subclases.flatMap((s) => [s.nombre, s.texto]), ...v.mas].join("\n");
const MALO = /_|[{}]|consultar|propuest|a confirmar|confirmado|pendiente de|\bsecreto\b|Æsir|Vaskar|Ysolde|\(\)|undefined/i;
for (const [etiqueta, i] of [["nueva", nueva], ["antigua", antigua]] as const) {
  const todas = [...RAZAS.map((r) => vistaRaza(r.nombre, i)), ...CLASES.map((c) => vistaClase(c.nombre, i))];
  t(todas.every((v) => v && v.habilidades.length >= 2 && v.datos.length === 2), `partida ${etiqueta}: hay vista previa de todas las razas y clases, con sus datos y habilidades`);
  const sucios = todas.flatMap((v) => (MALO.exec(textos(v!)) ? [`${v!.nombre}: «${textos(v!).slice(Math.max(0, MALO.exec(textos(v!))!.index - 30), MALO.exec(textos(v!))!.index + 30)}»`] : []));
  t(!sucios.length, `partida ${etiqueta}: nada de herramientas, secretos ni notas de trabajo`, sucios.join(" | ").slice(0, 300));
}
// Nada se pierde: cada rasgo de mundo.ts sale (su nombre) en la partida nueva
const perdidos = CLASES.flatMap((c) => { const v = textos(vistaClase(c.nombre, nueva)!); return rasgosDeCazador(c.rasgos, { clase: c.nombre, reglas_clases: nueva.reglas_clases }).filter((r) => !v.includes(r.split(/[:(,]/)[0].trim().replace("Elegido de Æsir", "Elegido desde niño"))).map((r) => `${c.nombre}: ${r.slice(0, 40)}`); });
t(!perdidos.length, "ningún rasgo de clase se queda sin mostrar", perdidos.join(" | "));

const raza = (n: string, i: object) => textos(vistaRaza(n, i)!);
t(/\+2 FUE, \+1 SAB/.test(raza("Enano de Karak-Dûm", nueva)) && /\+2 CON, \+1 FUE/.test(raza("Enano de Karak-Dûm", antigua)), "Enano: atributos nuevos o de siempre según la partida");
t(/\+2 DES, \+1 INT/.test(raza("Elfo Marchito", nueva)) && /\+2 DES, \+1 SAB/.test(raza("Elfo Marchito", antigua)), "Elfo: igual");
t(/Lamer heridas/.test(raza("Varg", nueva)) && !/Lamer heridas|Pelaje/.test(raza("Varg", antigua)), "Varg antiguo sin los rasgos nuevos");
const sn = vistaClase("Segador", nueva)!, sa = vistaClase("Segador", antigua)!, s1 = vistaClase("Segador", { reglas_segador: 1 })!;
t(sn.subclases.length === 4 && !sa.subclases.length && !s1.subclases.length, "Segador: subclases solo desde reglas_segador 2");
t(!/Quemar|subclase|Guadaña hambrienta/i.test(textos(sa)) && /×3 desde el 11/.test(textos(sa)), "Segador antiguo: el de siempre", textos(sa).slice(0, 80));
const fn = vistaClase("Flagelante", nueva)!, fa = vistaClase("Flagelante", antigua)!;
t(fn.subclases.length === 4 && !fa.subclases.length && !/subclase/i.test(textos(fa)) && /hábito raído/.test(textos(fa)) && !/\+ SAB \+ 1|Cicatrices/.test(textos(fa)), "Flagelante antiguo: sin subclases y con su defensa de siempre");
t(/no puede entrar en furia/.test(textos(vistaClase("Berserker de Ceniza", antigua)!)) && !/Pieles de ceniza/.test(vistaClase("Berserker de Ceniza", antigua)!.datos.join()), "Berserker antiguo: equipo y regla de furia de siempre");
t(CLASES.filter((c) => !["Flagelante", "Segador"].includes(c.nombre)).every((c) => !vistaClase(c.nombre, nueva)!.subclases.length), "las demás clases no ofrecen subclases");
console.log(`${ok} ok, ${mal} fallas`);
