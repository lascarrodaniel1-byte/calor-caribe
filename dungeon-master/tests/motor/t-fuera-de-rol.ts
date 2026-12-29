// El DM no cierra sus turnos con «Fuera de rol: …» si nadie habló fuera de rol (se copiaba a sí mismo del historial).
import { armarHistorial, avisoAparte, pideAparte, sinAparte } from "../../src/secuencia.ts";
let ok = 0, mal = 0;
const t = (c: unknown, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const a = (texto: string) => [{ nombre: "Ana", texto }];
for (const s of ["Fuera de rol: ¿cuánta vida tengo?", "Pruebo la capucha.\n\nFuera de rol, ahora si dime.", "( fuera de rol Empuñar la daga)", "((¿tengo línea de visión?))", "No quiero pelear. Fuera de rol, ¿subo de nivel?", "fuera de personaje: una duda", "OOC: una duda", "que examine la daga a ver si es útil para el combate (fuera de rol, quita una daga de la ficha)", "Salgo sin prisa (fuera de rol, ¿me ven?)"]) t(pideAparte(a(s)), "sí lo pide", s);
for (const s of ["Abro la puerta.", 'No es necesario que respondas todo con "Fuera de rol"\n\n"Me hartaste."', "Deja de contestar con fuera de rol", "Salgo fuera de la posada", "Quita eso de fuera de rol", ""]) t(!pideAparte(a(s)), "no lo pide", s);
const R = "Dario aprieta el hierro.\n\n—Habla.", N = `${R}\n\n**Fuera de rol:** el miedo ha pesado más que su silencio.`;
t(sinAparte(N, a("Le amenazo")) === R, "se quita la nota final");
t(sinAparte(N, a("Fuera de rol: ¿qué ha pasado?")) === N, "si lo piden, se queda");
t(sinAparte(R, a("x")) === R && sinAparte("Fuera de la posada llueve.", a("x")) === "Fuera de la posada llueve.", "el relato normal, idéntico");
t(sinAparte(`${R}\n\nFuera de personaje:\n\n- CA 14\n- PV 20\n\nLa lluvia arrecia.`, a("x")) === `${R}\n\nLa lluvia arrecia.`, "con su lista, y lo que siga se queda");
t(sinAparte("**Fuera de rol:** te quedan 7 po.", a("x")) === "te quedan 7 po.", "un turno nunca sale vacío");
for (let i = R.length + 6; i <= N.length; i++) t(sinAparte(N.slice(0, i), a("x"), true).trimEnd() === R, "mientras llega a trozos tampoco se ve", N.slice(0, i).slice(-20));
t(avisoAparte(a("Abro")) && !avisoAparte(a("Fuera de rol: ¿puedo?")), "el recordatorio al DM, solo si nadie lo pidió");
const h = JSON.stringify(armarHistorial([{ ts: 5, acciones: a("Le amenazo"), texto: N }, { ts: 6, acciones: a("Fuera de rol: ¿PV?"), texto: "**Fuera de rol:** 20 PV." }], { compactadoHasta: 0, instrucciones: "i", textoAcciones: (x) => x.map((y) => y.texto).join(), final: "f" }));
t(!h.includes("el miedo ha pesado") && h.includes("20 PV"), "el historial tampoco lo lleva (y conserva lo que se preguntó)");
console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
