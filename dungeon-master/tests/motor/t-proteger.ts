// Cubrir a otro con el escudo (proteger.ts): desventaja a un ataque contra el compañero, a cambio de la reacción; y lo que escribe el jugador.
import * as A from "../../src/ahorro.js";
import { proteccionDicha } from "../../src/proteger.js";
import { estadoParaDM } from "../../src/navegador.js";
import { ejecutar } from "../../src/herramientas.js";
import { nuevaPartida, type Partida } from "../../src/estado.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const haz = (p: Partida, a: string, d: unknown) => { const r = ejecutar(a, d, p); if (r.error) throw new Error(`${a}: ${r.contenido}`); return r; };
const mesa = (metros = 1.4) => {
  const p = nuevaPartida();
  for (const jugador of ["Ana", "Beto"]) haz(p, "tirar_don_arcano", { jugador });
  const f = { raza: "Humano del Faro", nivel: 2, pv_max: 60, ca: 14, atributos: { fue: 14, des: 14, con: 14, int: 10, sab: 12, car: 10 }, personalidad: ["valiente"], veterania: "curtido" };
  haz(p, "guardar_personaje", { ...f, nombre: "Dora Luz", jugador: "Ana", clase: "Degollador", inventario: ["Daga"] });
  haz(p, "guardar_personaje", { ...f, nombre: "Aldo", jugador: "Beto", clase: "Mercenario del Cuervo", inventario: ["Espada larga", "Escudo"] });
  for (const x of Object.values(p.personajes)) x.pv = x.pv_max = 900;
  p.personajes.Aldo!.manos = { principal: "Espada larga", secundaria: "Escudo" };
  haz(p, "iniciativa", { participantes: ["Dora Luz", "Aldo"], pnj: ["Matón", "Matona"].map((nombre) => ({ nombre, bono_ataque: 4, ca: 12, pv: 900, ataques_por_asalto: 4 })) });
  p.combate!.sorprendidos = [];
  haz(p, "plano", { escena: "patio", poner: [{ nombre: "Dora Luz", tipo: "pj" }, { nombre: "Aldo", tipo: "pj", ref: "Dora Luz", direccion: "E", metros }, { nombre: "Matón", tipo: "pnj", ref: "Dora Luz", direccion: "N", metros: 1.4 }, { nombre: "Matona", tipo: "pnj", ref: "Dora Luz", direccion: "S", metros: 1.4 }] });
  return p;
};
const golpe = (p: Partida, x: object = {}) => ejecutar("atacar", { atacante: "Matón", objetivo: "Dora Luz", dano: "1d4", ...x }, p).aviso ?? "";
const cubre = (p: Partida) => haz(p, "accion_combate", { quien: "Aldo", accion: "proteger", objetivo: "Dora Luz" });
const turno = (p: Partida) => p.combate!.turnos!.Aldo!;
{
  const p = mesa(), r = cubre(p);
  t(/🛡 Aldo cubre a Dora Luz/.test(r.aviso ?? "") && !turno(p).reaccion && !turno(p).adicional, "se avisa y aún no gasta nada", r.aviso);
  t(/cubre con el escudo a Dora Luz/.test(estadoParaDM(p)), "el DM lo ve en el estado");
  t(!ejecutar("atacar", { atacante: "Aldo", objetivo: "Matón", arma: "Espada larga", dano: "1d8+2" }, p).error && !!turno(p).protege, "y puede atacar en el mismo turno");
  const uno = golpe(p), dos = golpe(p);
  t(/desventaja/.test(uno) && /cruza el escudo/.test(uno) && turno(p).reaccion === true, "el primer golpe va con desventaja y gasta la reacción", uno);
  t(!/desventaja|cruza/.test(dos), "el segundo ya no", dos);
  haz(p, "siguiente_asalto", {});
  t(/cruza el escudo/.test(golpe(p)), "dura hasta su próximo turno");
  haz(p, "siguiente_asalto", {});
  t(!/cruza/.test(golpe(p)), "y luego caduca aunque no haga nada");
}
{
  const p = mesa(); cubre(p); haz(p, "siguiente_asalto", {});
  haz(p, "atacar", { atacante: "Aldo", objetivo: "Matón", arma: "Espada larga", dano: "1d8+2" });
  t(!turno(p).protege, "si en su turno hace otra cosa sin volver a decirlo, deja de cubrir");
  cubre(p); golpe(p, { desventaja: true });
  t(!turno(p).reaccion, "si el golpe ya iba con desventaja no malgasta la reacción");
  haz(p, "atacar", { atacante: "Matón", objetivo: "Aldo", dano: "1d4" });
  t(!turno(p).reaccion, "a sí mismo no se cubre con esto");
  const lejos = mesa(6), r = cubre(lejos), g = golpe(lejos);
  t(/OJO: está a 6 m/.test(r.contenido) && /no llega a cubrir/.test(g) && !/desventaja/.test(g) && !turno(lejos).reaccion, "lejos no llega, y se dice", g);
  const sin = mesa(); sin.personajes.Aldo!.manos = { principal: "Espada larga" };
  t(/no lleva un escudo/.test(ejecutar("accion_combate", { quien: "Aldo", accion: "proteger", objetivo: "Dora Luz" }, sin).contenido), "sin escudo en la mano no puede");
  t(!ejecutar("accion_combate", { quien: "Aldo", accion: "cubrir", objetivo: "Dora Luz" }, mesa()).error, "«cubrir» a alguien se entiende");
}
{
  const D = [{ nombre: "Dora Luz", formas: ["dora luz", "dora", "ana"] }], dos = [...D, { nombre: "Nilo", formas: ["nilo"] }];
  for (const x of ["lanzar un tajo y cubrir a dora con el escudo", "cubro a ana", "protejo a mi companera", "me interpongo entre el maton y dora", "le doy y cubro la espalda de dora luz", "si atacan a dora, la cubro con el escudo", "me pongo delante de dora con el escudo", "si van a por dora cubrirla"])
    t(proteccionDicha(x, D) === "Dora Luz", `«${x}»`);
  for (const x of ["me cubro con el escudo", "ataco a dora", "me pongo a cubierto tras la mesa", "no cubro a dora", "me pongo delante de dora", "le doy la daga a dora", "cubro mi flanco", "cubro la puerta"])
    t(proteccionDicha(x, D) === null, `no es cubrir a otro: «${x}»`, proteccionDicha(x, D));
  t(proteccionDicha("protejo a mi amigo", dos) === null && proteccionDicha("cubro a nilo", dos) === "Nilo", "con dos compañeros hace falta el nombre");
}
{
  const p = mesa(), acc = [{ nombre: "Beto", texto: "Lanzo un tajo al matón y cubro a Dora con el escudo" }];
  const suyo = { accion: "atacar", datos: { atacante: "Aldo", objetivo: "Matón" } }, ajeno = { accion: "atacar", datos: { atacante: "Matón", objetivo: "Dora" } };
  const orden = (l: A.AccionPedida[]) => l.map((a) => (a.accion === "atacar" ? a.datos.atacante : a.datos.accion ?? a.accion)).join(",");
  t(orden(A.protegerATiempo(p, acc, [suyo, ajeno])) === "Aldo,proteger,Matón", "se añade antes del golpe contra ella");
  t(orden(A.protegerATiempo(p, acc, [suyo])) === "Aldo,proteger", "aunque nadie la ataque aún");
  t(A.protegerATiempo(p, acc, [ajeno], [{ accion: "accion_combate", datos: { quien: "Aldo", accion: "proteger" }, resultado: "" }]).length === 1, "una sola vez por turno");
  t(A.golpesSinTirar(p, acc, [{ accion: "accion_combate", datos: { quien: "Aldo", accion: "proteger" }, resultado: "" }]).length === 1, "cubrir no hace pasar por tirado su tajo");
  const escrita = { Beto: "Si atacan a Dora, la cubro con el escudo" };
  t(orden(A.protegerATiempo(p, [], [ajeno], [], escrita)) === "proteger,Matón", "también desde la reacción preparada");
  t(A.reaccionPreparada(p, { accion: "atacar", datos: { atacante: "Matón", objetivo: "Aldo" } }, escrita) === null, "y esa reacción no se gasta en cubrirse a sí mismo");
  t(!!A.reaccionPreparada(p, { accion: "atacar", datos: { atacante: "Matón", objetivo: "Aldo" } }, { Beto: "Me cubro con el escudo" }), "«me cubro» sigue siendo para él");
  t(/Aldo a Dora Luz/.test(A.textoCubrirse(p, acc)), "en el modo normal se le recuerda al DM");
  p.personajes.Aldo!.manos = { principal: "Espada larga" };
  t(A.protegerATiempo(p, acc, [suyo, ajeno]).length === 2 && A.avisosSinHacer(p, acc, [{ ...suyo, resultado: "" }]).some((x) => /no puede cubrir a Dora Luz/.test(x)), "sin escudo no se pide y la mesa sabe por qué");
  t(orden(A.protegerATiempo(p, acc, [{ accion: "empunar", datos: { quien: "Aldo" } }, ajeno])) === "empunar,proteger,Matón", "si se lo pone ese turno, después");
}
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
