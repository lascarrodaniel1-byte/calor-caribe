// Repaso de una partida real: lo que ya pasó seguía contando (zumbido de oídos, heridas curadas) y varios fallos de combate. Datos inventados.
import * as A from "../../src/ahorro.js";
import { ejecutar, tiempoDeTurno } from "../../src/herramientas.js";
import { fichaCorta, nuevaPartida, type Partida } from "../../src/estado.js";
import { combateResuelto, pasarPalabra, type Jugador } from "../../src/turnos.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const haz = (p: Partida, a: string, d: unknown) => { const r = ejecutar(a, d, p); if (r.error) throw new Error(`${a}: ${r.contenido}`); return r; };
const pj = (nombre: string, jugador: string, clase: string) => ({ nombre, jugador, raza: "Humano del Faro", clase, nivel: 1, pv_max: 60, ca: 13, atributos: { fue: 12, des: 16, con: 14, int: 10, sab: 12, car: 10 }, inventario: ["Espada corta", "Daga", "Daga"] });
const mesa = () => {
  const p = nuevaPartida();
  for (const jugador of ["Ana", "Beto"]) haz(p, "tirar_don_arcano", { jugador });
  haz(p, "guardar_personaje", pj("Sil", "Ana", "Degollador"));
  haz(p, "guardar_personaje", pj("Aldo", "Beto", "Mercenario del Cuervo"));
  p.reloj ??= { segundos: 40000 } as never;
  return p;
};
const R = "Matón gris", rival = { nombre: R, bono_ataque: 4, ca: 1, pv: 400 };

// 1. Molestias de texto libre
{
  const p = mesa(), a = p.personajes.Aldo!;
  haz(p, "condicion", { objetivo: "Aldo", accion: "aplicar", condicion: "Oídos zumbando tras el estallido" });
  haz(p, "condicion", { objetivo: "Aldo", accion: "aplicar", condicion: "maldito por la bruja del pozo" });
  haz(p, "modificar_personaje", { nombre: "Sil", agregar_condiciones: ["ojos llorosos por el humo"] });
  t(a.condiciones.length === 2, "recién puestas, siguen", a.condiciones.join());
  p.reloj!.segundos += 1800; tiempoDeTurno(p);
  t(a.condiciones.length === 2, "a la media hora, siguen");
  p.reloj!.segundos += 1800; const av = tiempoDeTurno(p).join("\n");
  t(a.condiciones.join() === "maldito por la bruja del pozo" && !p.personajes.Sil!.condiciones.length, "a la hora se pasan; la maldición no", a.condiciones.join());
  t(/se le pasa «Oídos zumbando/.test(av) && !a.libres, "y se avisa a la mesa", av);
  a.condiciones.push("Oídos zumbando tras el estampido", "brazo entumecido (dislocado)", "apagado");
  haz(p, "iniciativa", { participantes: ["Sil", "Aldo"], pnj: [rival] });
  t(!a.condiciones.some((c) => /zumb/.test(c)) && a.condiciones.length === 3, "la que venía de antes sin fecha se da por pasada; lo del motor no se toca", a.condiciones.join());
}
// 2. Descanso largo: heridas de lectura y estados de un rato
{
  const p = mesa(), s = p.personajes.Sil!, a = p.personajes.Aldo!;
  for (const texto of ["Mordisco en el muslo, colmillos hasta el hueso", "Costilla rota"]) haz(p, "anotar_herida", { nombre: "Sil", texto });
  haz(p, "anotar_herida", { nombre: "Aldo", texto: "Tajo en el vientre" }); a.condiciones.push("hemorragia");
  haz(p, "condicion", { objetivo: "Sil", accion: "aplicar", condicion: "asustado" });
  haz(p, "descanso", { tipo: "corto" });
  t(s.heridas.length === 2 && s.condiciones.includes("asustado"), "el corto no cierra heridas");
  const r = haz(p, "descanso", { tipo: "largo" }).contenido;
  t(s.heridas.map((h) => h.texto).join() === "Costilla rota" && !s.condiciones.length, "el largo cierra la herida; el hueso roto sigue", JSON.stringify(s.heridas));
  t(/sus heridas se cierran/.test(r) && /Ya curado.*Mordisco en el muslo/.test(fichaCorta(s)), "el DM lee que ya está curado", fichaCorta(s));
  t(a.heridas.length === 1, "quien sangra no cierra nada");
  p.reloj!.segundos += 4 * 86400; haz(p, "descanso", { tipo: "largo", quienes: ["Sil"] });
  t(!s.curadas, "a los días se olvida");
}
// 3. La emboscada de uno no sorprende a su compañero
{
  for (let i = 0; i < 12; i++) {
    const p = mesa();
    haz(p, "iniciativa", { participantes: ["Sil", "Aldo"], pnj: [rival, { ...rival, nombre: "Amigo", aliado: true }], tactica: { bando: ["Sil"], emboscada: true, alerta: "dormidos" } });
    t(!p.combate!.sorprendidos!.some((n) => n === "Aldo" || n === "Amigo"), "ni el otro jugador ni un aliado quedan sorprendidos", p.combate!.sorprendidos!.join());
  }
  const p = mesa(); let otro = false;
  for (let i = 0; i < 30 && !otro; i++) { haz(p, "iniciativa", { participantes: ["Sil", "Aldo"], pnj: [rival], tactica: { bando: [R], emboscada: true, alerta: "dormidos" } }); otro = p.combate!.sorprendidos!.length === 2; }
  t(otro, "si embosca el enemigo, sí puede sorprender a los dos");
}
// 4. Quien se mete en la pelea entra en la iniciativa (con cualquier tirada: la primera, en medio o la última)
for (let i = 0; i < 25; i++) {
  const js = [{ id: "a", nombre: "Ana", visto: 1e6, orden: 1 }, { id: "b", nombre: "Beto", visto: 1e6, orden: 2 }] as unknown as Jugador[];
  const p = mesa(); haz(p, "iniciativa", { participantes: ["Aldo"], pnj: [rival] });
  const c = p.combate!;
  const r = haz(p, "maniobra", { atacante: "Sil", objetivo: R, tipo: "agarrar", bono_objetivo: 0 });
  t(c.orden.some((o) => o.nombre === "Sil") && /Sil entra en la pelea/.test(r.aviso ?? ""), "entra al agarrar", r.aviso ?? "");
  const tras = pasarPalabra(js, js[0]!, 1e6, undefined, p, ["Ana", "Beto"])!;
  t(tras.jugador.nombre === "Beto" && !tras.combate, "ese asalto ya lo jugó: ahora, Aldo");
  const dos = pasarPalabra(js, js[1]!, 1e6, undefined, p, ["Ana", "Beto"])!;
  t(!!dos.combate?.cierraAsalto, "y tras Aldo se cierra el asalto, sin repetir a Sil", JSON.stringify(dos.combate?.cierraAsalto));
  haz(p, "siguiente_asalto", {});
  t(pasarPalabra(js, js[1]!, 1e6, undefined, p, ["Ana", "Beto"])!.jugador.nombre === "Ana", "desde el siguiente, juega en su puesto");
  const q = mesa(); haz(q, "iniciativa", { participantes: ["Aldo"], pnj: [rival] });
  t(ejecutar("atacar", { atacante: "Sil", objetivo: R, arma: "Hacha que no tiene", dano: "basura" }, q).error === true && q.combate!.orden.length === 2, "un ataque rechazado no mete a nadie");
  haz(q, "atacar", { atacante: R, objetivo: "Sil", dano: "1d4" });
  t(q.combate!.orden.some((o) => o.nombre === "Sil") && !q.combate!.entraron?.Sil, "a quien atacan, también entra (y aún tiene su turno)");
}
// 5. Daño sin su modificador
{
  let visto = "";
  for (let i = 0; i < 60 && !/→ impacto/.test(visto); i++) { const p = mesa(); haz(p, "iniciativa", { participantes: ["Sil"], pnj: [rival] }); p.combate!.sorprendidos = []; haz(p, "empunar", { quien: "Sil", principal: "Daga" }); visto = haz(p, "atacar", { atacante: "Sil", objetivo: R, arma: "Daga", dano: "1d4" }).aviso ?? ""; }
  t(/daño 1d4\[\d\](?:\+1d6\[\d\])?\+3|daño 1d4\[\d\]\+3/.test(visto), "«1d4» se tira como 1d4+3", visto);
}
// 6. Rival noqueado: la pelea ha terminado, con su experiencia
{
  const p = mesa(); haz(p, "iniciativa", { participantes: ["Sil", "Aldo"], pnj: [{ ...rival, pv: 20 }] });
  p.combate!.pnj[R]!.pv = 3;
  t(!combateResuelto(p), "herido pero en pie, sigue");
  p.combate!.pnj[R]!.condiciones = ["dormido"]; t(!combateResuelto(p), "un sueño de asaltos no cierra la pelea");
  haz(p, "condicion", { objetivo: R, accion: "quitar", condicion: "dormido" });
  haz(p, "condicion", { objetivo: R, accion: "aplicar", condicion: "inconsciente", nota: "golpe en la sien" });
  t(combateResuelto(p), "noqueado, se cierra");
  t(/Experiencia|PX/.test(haz(p, "terminar_combate", {}).contenido), "y da su experiencia");
}
// 7. Lo declarado: agarres sí, amenazas no
{
  const p = mesa(); haz(p, "iniciativa", { participantes: ["Sil", "Aldo"], pnj: [rival] });
  const f = (texto: string, r: A.Resuelto[] = []) => A.golpesSinTirar(p, [{ nombre: "Ana", texto }], r).flatMap((x) => x.que).join("+");
  const nada = { accion: "prueba", datos: { quien: "Sil", habilidad: "Atletismo", motivo: "Nadar hasta el rival" }, resultado: "x" };
  for (const s of ["Lanzarme sobre el matón y agarrarle el brazo del cuchillo, con la otra mano estrangularlo", "Lo derribo", "Hacerle una llave y sacarle la daga"]) t(/^su agarre/.test(f(s, [nada])), `falta el agarre: «${s}»`, f(s, [nada]));
  t(f("Agarrarle el brazo", [{ accion: "maniobra", datos: { atacante: "Sil", objetivo: R, tipo: "agarrar" }, resultado: "x" }]) === "", "tirado, no falta");
  t(f("Torcerle el brazo y agarrarlo", [{ ...nada, datos: { ...nada.datos, motivo: "Torcer el brazo armado" } }]) === "", "resuelto con una prueba, tampoco");
  for (const s of ["Ponerle la daga cerca. rindete o quedas castrado, una patada mas y te desangras aqui", "Ríndete o te corto el cuello", "Agarrar un mendrugo de pan", "Agarro la antorcha", "Abro con la llave"]) t(f(s) === "", `no es un golpe: «${s}»`, f(s));
  t(f("Una patada y luego otro golpe") !== "" && f("Le doy una patada") !== "", "un golpe de verdad sigue contando");
  t(/su agarre no se ha tirado/.test(A.avisosSinHacer(p, [{ nombre: "Ana", texto: "Agarrarlo" }], []).join()), "y el aviso se lee bien", A.avisosSinHacer(p, [{ nombre: "Ana", texto: "Agarrarlo" }], []).join());
}
console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
