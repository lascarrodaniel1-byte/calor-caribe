// Cambiarse de armadura cambia lo puesto y la CA, no solo el inventario (partida real: «sin armadura de escamas» y el Sigilo salía con su desventaja).
import { ejecutar, fijarAccionesDelTurno } from "../../src/herramientas.js";
import { nuevaPartida, type Partida } from "../../src/estado.js";
import { caEfectiva } from "../../src/manos.js";
import { avisoVestirse, hablaDeVestirse } from "../../src/vestir.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const haz = (p: Partida, a: string, d: unknown) => { const r = ejecutar(a, d, p); if (r.error) throw new Error(`${a}: ${r.contenido}`); return `${r.contenido}\n${r.aviso ?? ""}`; };
const mesa = (clase = "Mercenario del Cuervo", armadura: string[] | undefined = ["escamas"], ca = 18, inventario = ["Espada larga", "Escudo"]) => {
  const p = nuevaPartida(); haz(p, "tirar_don_arcano", { jugador: "Ana" });
  haz(p, "guardar_personaje", { nombre: "Nerea", jugador: "Ana", raza: "Humano del Faro", clase, nivel: 1, pv_max: 12, ca, atributos: { fue: 16, des: 16, con: 14, int: 10, sab: 12, car: 8 }, inventario, armadura });
  const n = p.personajes["Nerea"]!; n.ca = ca; if (armadura) n.armadura = armadura; else delete n.armadura; n.inventario = [...inventario]; delete n.manos;
  return { p, n };
};
const sigilo = (p: Partida) => /Sigilo\)?.*escamas|escamas: desventaja/i.test(haz(p, "prueba", { quien: "Nerea", habilidad: "sigilo", cd: 10, motivo: "colarse" }));

// 1. Lo que pasó: jubón prestado, el jugador lo dice, el DM solo toca el inventario
{
  const { p, n } = mesa();
  t(sigilo(p), "con escamas, desventaja");
  fijarAccionesDelTurno(["Ana: Equiparme al jubón y la capa sin cuervo. Gracias sargento."]);
  t(/lleva puesto: escamas|lleva puesto: armadura de escamas/i.test(avisoVestirse(p, ["Ana: Equiparme al jubón y la capa sin cuervo."])), "el DM recibe el aviso con lo que lleva");
  const r = haz(p, "modificar_personaje", { nombre: "Nerea", agregar_objetos: ["Jubón acolchado (prestado)", "Capa sin cuervo (prestada)"] });
  fijarAccionesDelTurno(null);
  t(n.armadura!.join() === "gambeson" && !sigilo(p), "se pone el jubón: ya no hay desventaja en Sigilo", n.armadura!.join());
  t(n.ca === 16 && caEfectiva(n) === 16 && /CA 18 → 16/.test(r), "la CA baja a 11 + DES + escudo", String(n.ca));
  haz(p, "modificar_personaje", { nombre: "Nerea", quitar_objetos: ["Jubón acolchado (prestado)"], agregar_objetos: ["Armadura de escamas"] });
  t(n.armadura!.includes("escamas") && n.ca === 18 && sigilo(p), "al recuperar las escamas vuelve todo", `${n.armadura} ${n.ca}`);
}
// 2. Basta la nota de la ficha, o el campo armadura
{
  const { p, n } = mesa();
  haz(p, "modificar_personaje", { nombre: "Nerea", agregar_objetos: ["Jubón acolchado"], notas: "Cambia la armadura de escamas por un jubón acolchado prestado." });
  t(n.armadura!.join() === "gambeson", "lo dice la nota");
  haz(p, "modificar_personaje", { nombre: "Nerea", armadura: [] });
  t(n.armadura!.length === 0 && n.ca === 15, "se la quita: 10 + DES + escudo", String(n.ca));
  haz(p, "modificar_personaje", { nombre: "Nerea", armadura: ["escamas"] });
  t(n.ca === 18, "y al ponérsela, 18", String(n.ca));
}
// 3. Un botín no se viste solo, y tocar otra cosa no cambia nada
{
  const { p, n } = mesa();
  haz(p, "modificar_personaje", { nombre: "Nerea", agregar_objetos: ["Armadura de cuero", "Yelmo"], oro_cambio: 3 });
  t(n.armadura!.join() === "escamas" && n.ca === 18, "una armadura saqueada va a la bolsa", `${n.armadura} ${n.ca}`);
  n.ca = 19;
  haz(p, "modificar_personaje", { nombre: "Nerea", armadura: ["gambeson"] });
  t(n.ca === 17, "el +1 que tuviera de otra cosa se conserva", String(n.ca));
  const m = mesa("Mercenario del Cuervo", ["escamas"], 16);
  haz(m.p, "modificar_personaje", { nombre: "Nerea", armadura: ["escamas"], notas: "x" });
  t(m.n.ca === 16, "si no cambia lo puesto, la CA no se toca", String(m.n.ca));
}
// 4. Vender la que se lleva la quita; otra clase
{
  const { p, n } = mesa("Degollador", ["cuero"], 14, ["Armadura de cuero", "Daga"]);
  haz(p, "modificar_personaje", { nombre: "Nerea", quitar_objetos: ["Armadura de cuero"], oro_cambio: 5 });
  t(n.armadura!.length === 0 && n.ca === 13, "vendida, ya no protege", `${n.armadura} ${n.ca}`);
}
// 5. Cuándo se habla de vestirse
for (const x of ["No está teniendo en cuenta que ya no tengo la armadura de escamas", "Me quito la armadura", "Equiparme al jubón y la capa", "Dejo las escamas en el arcón", "Me pongo la cota de malla", "Recuperar mi armadura del sargento"]) t(hablaDeVestirse(x), `«${x}» sí`);
for (const x of ["Entrar sin hacer ruido por el postigo", "Le quito la espada al guardia", "Pregunto por la armadura del capitán", "Clavarle la daga entre las placas", "Dejar pasar a la carreta"]) t(!hablaDeVestirse(x), `«${x}» no`);
t(avisoVestirse(mesa().p, ["Ana: Entro por el postigo"]) === "" && avisoVestirse(mesa().p, ["Beto: Me quito la armadura"]) === "", "sin aviso si no viene al caso");

console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
