// Dos errores de nombres en el combate: el límite de velocidad no se aplicaba si se movía a alguien por su nombre corto, y `localizar`
// resolvía criaturas por subcadena («Lobo» daba a «Lobo alfa» o a «Lobo 2» sin avisar). Datos sintéticos; criaturas del bestiario público.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { localizar } from "../../src/combate.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const quien = (p: Partida, n: string): string => { try { return localizar(p, n).nombre; } catch (e) { return "ERROR: " + (e as Error).message; } };
const ATRS = { fue: 14, des: 14, con: 14, int: 10, sab: 14, car: 14 };
function mk(criaturas: string[] = [], plantilla = "Lobo de Ceniza") {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Ser Konrad Von Capom", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 60, ca: 16, atributos: ATRS, inventario: ["Espada larga"] });
  for (const c of criaturas) E("aparecer_criatura", { nombre: c, plantilla, repetir: true });
  return { p, E };
}

// ---- 1. Límite de velocidad con el nombre corto
for (const nombre of ["Konrad", "Ana", "Ser Konrad Von Capom"]) {
  const { p, E } = mk(["Lobo"]);
  E("iniciativa", { participantes: ["Ser Konrad Von Capom", "Lobo"] });
  E("plano", { escena: "patio", poner: [{ nombre: "Ser Konrad Von Capom" }] });
  E("plano", { poner: [{ nombre: "Lobo", ref: "Ser Konrad Von Capom", direccion: "S", metros: 3 }] });
  const r = txt(E("plano", { mover: [{ nombre, direccion: "N", metros: 40 }] }));
  t(/se queda corto/.test(r) && Math.abs(p.plano!.puntos["Ser Konrad Von Capom"].y + 9) < 0.11, `mover «${nombre}» aplica el límite de velocidad`, `y=${p.plano!.puntos["Ser Konrad Von Capom"].y}`);
}

// ---- 2. localizar: exacto primero, parcial solo si hay uno y no cambia el número
{ const { p } = mk(["Lobo alfa", "Lobo 2"]);
  const r = quien(p, "Lobo");
  t(/ERROR/.test(r) && /Lobo alfa/.test(r) && !/^Lobo/.test(r), "«Lobo» con «Lobo alfa» y «Lobo 2» no da a ninguno en silencio", r);
}
{ const { p } = mk(["Lobo alfa", "Lobo blanco"]);
  const r = quien(p, "Lobo");
  t(/ERROR/.test(r) && /varios/.test(r) && /Lobo alfa/.test(r) && /Lobo blanco/.test(r), "varios candidatos: error que los lista", r);
  t(quien(p, "lobo alfa") === "Lobo alfa" && quien(p, "blanco") === "Lobo blanco", "exacto y parcial único siguen valiendo");
  p.jefes["Lobo blanco"].pv = 0;
  t(quien(p, "Lobo") === "Lobo alfa", "con uno solo vivo, el parcial va al vivo");
  t(quien(p, "blanco") === "Lobo blanco", "el caído, si es el único que encaja, se sigue encontrando");
}
{ const { p } = mk(["Lobo 2"]);
  t(/ERROR/.test(quien(p, "Lobo")) && /Lobo 2/.test(quien(p, "Lobo")), "«Lobo» no se convierte en «Lobo 2»", quien(p, "Lobo"));
  t(/ERROR/.test(quien(p, "Lob")) && quien(p, "Lobo 2") === "Lobo 2", "un trozo de palabra no vale");
}
{ const { p } = mk(["Lobo 12"]);
  t(/ERROR/.test(quien(p, "Lobo 1")), "«Lobo 1» no es «Lobo 12»", quien(p, "Lobo 1"));
}
{ const { p, E } = mk(["Ogro del pantano"], "Ogro");
  t(quien(p, "Ogro") === "Ogro del pantano" && quien(p, "el pantano") !== "", "nombre corto de criatura, por palabras enteras");
  const r = txt(E("iniciativa", { participantes: ["Ser Konrad Von Capom", "Ogro"] }));
  t(p.combate!.orden.some((o) => o.nombre === "Ogro del pantano"), "la iniciativa guarda el nombre completo", r.slice(0, 80));
  E("montura", { jinete: "Ser Konrad Von Capom", accion: "montar", montura: "Ogro" });
  t(p.personajes["Ser Konrad Von Capom"].montura?.nombre === "Ogro del pantano", "la montura guarda el nombre completo");
}
{ const { p, E } = mk(["Lobo alfa", "Lobo blanco"]);
  const r = E("atacar", { atacante: "Ser Konrad Von Capom", objetivo: "Lobo", arma: "Espada larga", dano: "1d8+2" });
  t(!!r.error && /varios/.test(txt(r)) && p.jefes["Lobo alfa"].pv === p.jefes["Lobo alfa"].pv_max, "atacar un nombre ambiguo es un error y no daña a nadie", txt(r).slice(0, 120));
  const m = E("montura", { jinete: "Ser Konrad Von Capom", accion: "montar", montura: "Lobo" });
  t(!!m.error && !p.personajes["Ser Konrad Von Capom"].montura, "montar un nombre ambiguo es un error", txt(m).slice(0, 90));
  const q = E("danar_criatura", { nombre: "Lobo", cantidad: 5 });
  t(!!q.error && /varios/.test(txt(q)), "las órdenes sobre criaturas en escena tampoco eligen a ciegas", txt(q).slice(0, 90));
}

console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
