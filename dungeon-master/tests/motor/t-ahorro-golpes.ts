// Modo ahorro: el golpe que declara un jugador no se queda sin tirar aunque los enemigos ya hayan atacado, y las reacciones
// que son un ataque (de oportunidad, contragolpe, contraataque) se resuelven en el momento en que se abren.
import * as A from "../../src/ahorro.js";
import { ejecutar } from "../../src/herramientas.js";
import { nuevaPartida, type Partida } from "../../src/estado.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const haz = (p: Partida, a: string, d: unknown) => { const r = ejecutar(a, d, p); if (r.error) throw new Error(`${a}: ${r.contenido}`); return r.contenido; };
const pj = (nombre: string, jugador: string, raza: string, clase: string) => ({ nombre, jugador, raza, clase, nivel: 1, pv_max: 60, ca: 14, atributos: { fue: 16, des: 12, con: 14, int: 10, sab: 12, car: 8 }, inventario: ["Espada larga", "Escudo"] });
const mesa = () => {
  const p = nuevaPartida();
  for (const jugador of ["Ana", "Beto"]) haz(p, "tirar_don_arcano", { jugador });
  haz(p, "guardar_personaje", pj("Nerea Dos Mares", "Ana", "Tritón de las Mareas", "Mercenario del Cuervo"));
  haz(p, "guardar_personaje", pj("Aldo", "Beto", "Humano del Faro", "Berserker de Ceniza"));
  const n = p.personajes["Nerea Dos Mares"]!; n.subespecie = "tiburon"; n.pv = n.pv_max = 60;
  return p;
};
const p = mesa();
const m1 = "Matón gris", m2 = "Matón pardo";
const matones = [m1, m2].map((nombre) => ({ nombre, bono_ataque: 4, ca: 12, pv: 40 }));
haz(p, "iniciativa", { participantes: ["Nerea Dos Mares", "Aldo"], pnj: matones });
haz(p, "plano", { escena: "un muelle", poner: [{ nombre: "Nerea Dos Mares", tipo: "pj" }, { nombre: m1, tipo: "pnj", ref: "Nerea Dos Mares", direccion: "N", metros: 1.4 }, { nombre: m2, tipo: "pnj", ref: "Nerea Dos Mares", direccion: "S", metros: 1.4 }, { nombre: "Aldo", tipo: "pj", ref: "Nerea Dos Mares", direccion: "N", metros: 8 }] });

const dice = (texto: string, nombre = "Ana") => [{ nombre, texto }];
const enemigo = { accion: "atacar", datos: { atacante: m1, objetivo: "Nerea Dos Mares", dano: "1d6" }, resultado: "roce" };
const suyo = { accion: "atacar", datos: { atacante: "Nerea", objetivo: m1, arma: "Espada larga" }, resultado: "impacto" };
const boca = { accion: "atacar", datos: { atacante: "Nerea Dos Mares", objetivo: m2, arma: "Mordisco" }, resultado: "fallo" };
const orden = dice("Lanzar el espadazo al primero y con mi acción adicional lanzar un mordizo al otro");
const falta = (r: A.Resuelto[], a = orden) => A.golpesSinTirar(p, a, r).map((x) => `${x.pj}: ${x.que.join("+")}`).join(";");

// 1. Lo declarado y no tirado
t(falta([enemigo]) === "Nerea Dos Mares: su ataque+su mordisco", "atacó el enemigo, no el jugador: faltan el golpe y el mordisco", falta([enemigo]));
t(falta([enemigo, suyo]) === "Nerea Dos Mares: su mordisco", "tirado el golpe, falta el mordisco", falta([enemigo, suyo]));
t(falta([enemigo, suyo, boca]) === "", "con los dos tirados no falta nada", falta([enemigo, suyo, boca]));
t(falta([{ ...suyo, error: true }, boca]) === "Nerea Dos Mares: su ataque", "un ataque rechazado no cuenta como hecho", falta([{ ...suyo, error: true }, boca]));
t(falta([{ accion: "maniobra", datos: { atacante: "Nerea Dos Mares", tipo: "empujar" }, resultado: "x" }, boca]) === "", "una maniobra suya atiende el golpe");
t(falta([], dice("Le muerdo el brazo")) === "Nerea Dos Mares: su mordisco", "solo morder no pide además un ataque", falta([], dice("Le muerdo el brazo")));
t(falta([], dice("Muerdo al guardia", "Beto")) === "", "quien no tiene mordisco no lo debe");
for (const x of ["Me aparto y miro alrededor", "Le digo: \"te voy a atacar\"", "Hablo con el capitán", "Corro hacia la puerta"]) t(falta([], dice(x)) === "", `«${x}» no es un golpe`, falta([], dice(x)));
{
  const q = structuredClone(p); q.personajes["Nerea Dos Mares"]!.pv = 0;
  t(A.golpesSinTirar(q, orden, []).length === 0, "a 0 PV no debe nada");
  const s = structuredClone(p); delete s.combate;
  t(A.golpesSinTirar(s, orden, []).length === 0, "fuera de combate no se aplica");
  const u = structuredClone(p); (u.combate!.turnos ??= {})["Nerea Dos Mares"] = { ataques: 1 };
  const f = A.golpesSinTirar(u, orden, [enemigo]);
  t(f[0]!.yaAtaco && /siguiente_asalto/.test(A.textoSinTirar(f)), "si ya gastó el ataque del asalto, se cierra antes el asalto");
}
// 2. Quien narra sí puede pedir el golpe que falta, y nada más
{
  const f = A.golpesSinTirar(p, orden, [enemigo]);
  const ped = [suyo, enemigo, { accion: "siguiente_asalto", datos: {} }].map(({ accion, datos }) => ({ accion, datos: datos as Record<string, unknown> }));
  t(A.sinOtroAsalto(ped, [enemigo], f).length === 1 && A.sinOtroAsalto(ped, [enemigo]).length === 0, "pasa el golpe del jugador y no otro asalto");
  t(A.soloLoQueFalta(ped, f).length === 1, "la ronda extra tampoco repite a los enemigos");
}
// 3. Ataque de oportunidad de verdad, con el motor
{
  const datos = { mover: [{ nombre: m1, hacia: "Aldo", metros: 5 }] };
  const r = { accion: "plano", datos, resultado: haz(p, "plano", datos) };
  const ab = A.reaccionesAbiertas(p, r);
  t(ab.length === 1 && ab[0]!.quien === "Nerea Dos Mares" && ab[0]!.contra === m1, "al alejarse abre la reacción", r.resultado);
  t(/REACCIÓN AHORA/.test(A.textoReaccion(ab, [enemigo])) && A.textoReaccion(ab, [enemigo]).includes(m1), "se pide y se dice lo que queda pendiente");
  const g = A.soloReacciones([{ accion: "atacar", datos: { atacante: "Nerea", objetivo: m2, dano: "1d8+3" } }, { accion: "siguiente_asalto", datos: {} }], ab);
  t(g.length === 1 && g[0]!.datos.objetivo === m1 && g[0]!.datos.reaccion === true, "solo vale el ataque de quien reacciona, contra quien se va", JSON.stringify(g));
  const x = ejecutar("atacar", g[0]!.datos, p);
  t(!x.error && /reacci/i.test(`${x.aviso}`), "el motor lo tira aunque ya esté lejos", x.contenido);
  t(!!p.combate!.turnos!["Nerea Dos Mares"]!.reaccion && !p.combate!.turnos!["Nerea Dos Mares"]!.ataques, "gasta la reacción y no su ataque");
  t(A.soloReacciones([], ab).length === 0 && A.reaccionesAbiertas(p, { ...r, error: true }).length === 0, "se puede no usar; un movimiento rechazado no abre nada");
  p.combate!.pnj![m1]!.pv = 0;
  t(A.reaccionesAbiertas(p, r).length === 0, "contra un caído no hay reacción");
}
// 4. Contragolpe y contraataque
t(A.reaccionesAbiertas(p, { accion: "atacar", resultado: `Haz su ataque ya con atacar {atacante: «Aldo», objetivo: «${m2}», reaccion: true}.` })[0]?.quien === "Aldo", "el contragolpe también se resuelve");

// 5. Reacción que el jugador dejó escrita
{
  const q = mesa(), e = m1;
  haz(q, "iniciativa", { participantes: ["Nerea Dos Mares", "Aldo"], pnj: matones });
  const golpe = { accion: "atacar", datos: { atacante: e, objetivo: "Nerea", dano: "1d6" } as Record<string, unknown> };
  const con = (x: string, a = golpe) => A.reaccionPreparada(q, a, { Ana: x });
  const tipo = (x: string) => { const r = con(x); return r ? `${r.cubre ? "C" : ""}${r.devuelve ? "D" : ""}` : "-"; };
  for (const [x, y] of [["Parar el golpe con la hoja y devolver con una estocada", "CD"], ["Cubrirme con el escudo y contraatacar con él", "CD"], ["Si el ogro me ataca, me cubro con el escudo", "C"], ["Si me golpean, le devuelvo el golpe", "D"], ["Si el bandido huye, le ataco", "-"], ["Si atacan a mi compañero, me interpongo", "-"], ["Grito pidiendo ayuda", "-"]] as const) t(tipo(x) === y, `«${x}» → ${y}`, tipo(x));
  t(!con("Me cubro", { accion: "atacar", datos: { atacante: "Aldo", objetivo: "Nerea" } }) && !A.reaccionPreparada(q, golpe, { Beto: "Me cubro" }), "solo ante un enemigo y con la suya");
  const r = con("Parar el golpe y devolver con una estocada")!;
  t(A.contraataca(r, golpe, "vs CA 16\n→ TORPEZA: falla") && A.contraataca(r, golpe, "→ ROCE: mitad") && !A.contraataca(r, golpe, "→ IMPACTO") && !A.contraataca(r, golpe, "→ ¡CRÍTICO!"), "cubrirse y devolver: contraataca solo si el golpe no entra de lleno");
  t(A.contraataca(con("Le devuelvo el golpe")!, golpe, "→ impacto") && !A.contraataca(con("Le devuelvo el golpe")!, { ...golpe, datos: { ...golpe.datos, a_distancia: true } }, "→ impacto"), "devolver sin cubrirse sale siempre, salvo a distancia");
  haz(q, "reaccion", { quien: "Nerea Dos Mares", tipo: "otra", detalle: "parar" });
  t(con("Me cubro") === null, "una sola reacción por asalto");
  t(!ejecutar("atacar", { atacante: "Nerea Dos Mares", objetivo: e, arma: "Espada larga", dano: "1d8+3", reaccion: true }, q).error, "el contraataque que nace de esa reacción sí se puede tirar");
}

console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
