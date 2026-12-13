import { writeFileSync } from "node:fs";
import { nuevaPartida, normalizarPartida } from "../../../src/estado.ts";
import { ejecutar } from "../../../src/herramientas.ts";
const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
E("aparecer_criatura", { nombre: "Wendigo" }); E("danar_criatura", { nombre: "Wendigo", cantidad: 9999 });
E("aparecer_criatura", { nombre: "Ghul de las fosas" });
E("aparecer_criatura", { nombre: "Ysolde" });
E("saber", { accion: "descubrir", tema: "Lich", texto: "Un erudito de Aldenmar asegura que su relicario es un hueso de dios." });
// Seres fuera del catálogo que han caído (datos sintéticos): una criatura ad hoc y un PNJ de la trama dado por muerto.
E("aparecer_criatura", { nombre: "Centinela de sal", definicion: { nombre: "Centinela de sal", categoria: "jefe", peligro: 3, region: "Salinas sintéticas", descripcion: "Una figura de sal con ojos de vidrio.", ca: 14, pv: "30", velocidad: "9 m", atributos: "FUE 14", ataques: ["Puño de sal: +4, 1d8 contundente"], rasgos: ["Se deshace con agua dulce"], habilidades: [] } });
E("danar_criatura", { nombre: "Centinela de sal", cantidad: 9999 });
E("pnj", { nombre: "Maese Orvo", rol: "Cambista de la lonja", voz: "seca", quiere: "cobrar una deuda" });
E("pnj", { nombre: "Maese Orvo", estado: "muerto a manos del grupo" });
writeFileSync(process.argv[2], JSON.stringify(p));
