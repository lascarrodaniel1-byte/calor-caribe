// Propuestas de trasfondo «la Salida de Skandia» del formulario (src/guia_textos.ts): tres textos en primera persona, del largo pedido, públicos, sin género ni
// nombres inventados, y que dejan una ficha válida. No tocan reglas.
import "../../src/estado.ts";
import { DATOS_FORMULARIO, textoFicha } from "../../src/formulario.ts";
import { ORIGEN_SALIDA } from "../../src/guia_textos.ts";
import { CLASES } from "../../src/mundo.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

const { clases, textos } = ORIGEN_SALIDA;
t(DATOS_FORMULARIO.salida === ORIGEN_SALIDA, "el formulario recibe las propuestas");
t(clases.length === 2 && clases.every((n) => CLASES.some((c) => c.nombre === n)), "son de dos clases que existen", clases.join(", "));
t(textos.length === 3 && new Set(textos).size === 3, "hay tres propuestas distintas");
textos.forEach((x, i) => {
  t(x.length >= 250 && x.length <= 450, `propuesta ${i + 1}: entre 250 y 450 caracteres`, String(x.length));
  t(/(embarqué|Zarpé|Llegué)/.test(x) && /\b(me|mi|mis)\b/.test(x), `propuesta ${i + 1}: en primera persona`);
  t(/jarl/.test(x), `propuesta ${i + 1}: ata con el jarl`);
  t(!/Nací|\b(solo|sola|desertor|desertora|obligad[oa]|elegid[oa]|herid[oa]|vivo|viva)\b/i.test(x), `propuesta ${i + 1}: sin marcar género ni nacimiento en las islas`);
  t(!/_|[{}]|consultar|propuest|a confirmar|\bsecreto\b|Vaskar|Ysolde|Ṣalāḥ|Haema/i.test(x), `propuesta ${i + 1}: nada del DM`);
});
t(/nave/.test(textos[0]) && /saquear/.test(textos[0]) && /debo una parte/.test(textos[1]) && /sobraba una boca/.test(textos[2]), "en orden: naufragio, mercenario con deuda y boca de sobra");
const base = { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 };
t(textos.every((x) => textoFicha({ nombre: "Ulla", jugador: "Ana", genero: "Femenino", raza: "Humano del Faro", clase: clases[0], veterania: "Novato", personalidad: [], base, metodo: "estandar", tipo: "", linaje: "", trasfondo: x, extra: "" }).includes(x)), "cada propuesta viaja entera en la ficha");
console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
