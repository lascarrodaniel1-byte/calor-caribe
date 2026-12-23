// Revisión de Skandia: caer al agua por una habilidad es como entrar en ella, y el fin del combate avisa de quién sigue dentro.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { bestiarioGrupo } from "../../src/codice.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
for (const [n, raza] of [["Aldo", "Humano del Faro"], ["Brea", "Tritón de las Mareas"]]) E("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza, clase: "Mercenario del Cuervo", nivel: 9, pv_max: 90, ca: 10, atributos: { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" });
E("aparecer_criatura", { nombre: "Oso blanco de los fiordos" });
E("iniciativa", { participantes: ["Aldo", "Brea", "Oso blanco de los fiordos"] });
const aldo = p.personajes.Aldo, brea = p.personajes.Brea;
aldo.condiciones.push("quemado");
const romper = (quien: string) => { iniciarRegistroDados(Array.from({ length: 20 }, () => ({ caras: 20, valor: 1 }))); const r = E("habilidad_criatura", { criatura: "Oso blanco de los fiordos", habilidad: "Rompehielos", objetivos: [quien] }); liberarDados(); p.jefes["Oso blanco de los fiordos"].gastadas = []; E("siguiente_asalto", {}); return String(r.contenido); };
const r1 = romper("Aldo");
t(aldo.condiciones.includes("en el agua") && !aldo.condiciones.includes("quemado"), "Rompehielos: al agua, y el agua apaga a quien ardía", r1.slice(-200));
romper("Brea");
t(brea.condiciones.includes("en el agua (nadador)"), "un Tritón arrojado al agua no la sufre", brea.condiciones.join("|"));
const fin = String(E("terminar_combate", {}).contenido);
t(/Siguen en el agua: Aldo, Brea/.test(fin), "al cerrar el combate se avisa de quién sigue en el agua", fin);
E("agua", { accion: "salir", quienes: ["Aldo", "Brea"] });
t(![...aldo.condiciones, ...brea.condiciones].some((c) => /^en el agua/.test(c)), "se sale con agua {accion: salir}");
// El bestiario que ven los jugadores no enseña las notas para quien dirige ni la sintaxis de las herramientas.
for (const nombre of ["Oso blanco de los fiordos", "Draugr", "Trol de escarcha", "Jötunn", "Hafgufa"]) {
  const q = nuevaPartida(); normalizarPartida(q);
  ejecutar("aparecer_criatura", { nombre }, q); ejecutar("saber", { accion: "descubrir", tema: nombre, capa: "secreto" }, q); ejecutar("danar_criatura", { nombre, cantidad: 2000, magico: true, tipo_dano: "psíquico" }, q);
  const rasgos = bestiarioGrupo(q).entradas.find((e) => e.nombre === nombre)!.secciones.find((x) => x.titulo === "Rasgos y puntos débiles")!.texto ?? "";
  t(rasgos.length > 0 && !/para ti|aplicas tú|lo aplica el programa|\{/.test(rasgos), `${nombre}: rasgos sin notas para quien dirige`, rasgos.slice(0, 80));
}
console.log(`\n${ok} ok, ${mal} fallas`);
