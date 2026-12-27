// Lo que el cuerpo de cada raza puede viaja SIEMPRE al DM: en modo normal, al decidir y al narrar en ahorro, y aunque actúe otro jugador.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import * as A from "../../src/ahorro.ts";
let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const p: Partida = nuevaPartida(); normalizarPartida(p);
const E = (n: string, d: object) => { const r = ejecutar(n, d as never, p); if (r.error) console.log("FALLA", n, r.contenido); return String(r.contenido); };
for (const [nombre, jugador, raza] of [["Marea", "Ana", "Tritón de las Mareas"], ["Hal", "Beto", "Humano del Faro"], ["Brasa", "Caro", "Cenizo"]])
  E("guardar_personaje", { don_arcano: false, nombre, jugador, raza, clase: "Mercenario del Cuervo", nivel: 1, pv_max: 12, ca: 14, atributos: { fue: 14, des: 12, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"], dote: "Alerta" });
E("ubicacion", { lugar: "Muelle", region: "Aldenmar", tipo: "puerto" });
const mandado = (jugador: string, texto: string) => {
  const e = A.escenaDe(p, [{ nombre: jugador, texto }], { actuante: jugador }); const r = A.partidaRelevante(p, e); const b = estadoParaDM(r.partida, jugador);
  return { normal: estadoParaDM(p, jugador), decidir: A.estadoDecidir(b, p, e, r), narrar: A.estadoNarrar(b, p, e, r), acciones: A.accionesDeEscena(p, e) };
};
for (const quien of ["Ana", "Beto"]) { const m = mandado(quien, "Espero junto al muelle") as Record<string, unknown>;
  for (const k of ["normal", "decidir", "narrar"]) t(/- Marea: RESPIRA BAJO EL AGUA/.test(String(m[k])) && /- Brasa: no se quema/.test(String(m[k])) && !/- Hal: RESPIRA/.test(String(m[k])), `${k}, actúa ${quien}: el cuerpo de todos viaja`); }
for (const f of ["Tomar la caja y lanzarme al agua. Sumergirme para perderme.", "Tomar el cajón y sumergirme", "Bajar por el agua, sumergido", "Me zambullo", "Voy nadando", "Yo entraré por el portón, bajo el agua"]) t(mandado("Ana", f).acciones.includes("agua"), `«${f}» trae la acción de agua`);
t(!mandado("Ana", "No hago nada y miro la puerta").acciones.includes("agua"), "«nada» suelto no la trae");
const s = E("agua", { accion: "sumergir", quienes: ["Marea", "Hal"] });
t(/Marea se sumerge: es un Tritón, respira/.test(s) && /Hal se hunde/.test(s), "el motor distingue", s);
E("agua", { accion: "nadar", minutos: 1 });
t(p.personajes.Marea!.pv === p.personajes.Marea!.pv_max && !p.personajes.Marea!.sumergido!.aire, "el Tritón no gasta aire");
p.personajes.Hal!.respira_conjuro = true;
t(/- Hal: respira bajo el agua/.test(estadoParaDM(p)) && /Hal: AHORA RESPIRA BAJO EL AGUA \(conjuro\)/.test(mandado("Ana", "Sigo").narrar), "con el conjuro, también lo sabe quien narra");
console.log(`${ok} ok, ${mal} fallas`); if (mal) process.exit(1);
