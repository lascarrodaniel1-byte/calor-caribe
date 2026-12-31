// Fallos hallados al repasar una partida real: furtivo que no sumaba, segunda arma que restaba dos veces, combate que no se cerraba solo,
// palabra al empezar la pelea, reloj avanzado dos veces y lo que se queda viejo en silencio (viaje, trama, hemorragia). Datos inventados.
import { ejecutar } from "../../src/herramientas.js";
import { nuevaPartida, type Partida } from "../../src/estado.js";
import { abrirCombate, anunciarApertura, bloqueTurnos, combateResuelto, type InfoTurno, type Jugador } from "../../src/turnos.js";
import { pistasDeRepaso, relojYaMovido } from "../../src/repaso.js";
import { pistasFuertes } from "../../src/ahorro.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const haz = (p: Partida, a: string, d: unknown) => { const r = ejecutar(a, d, p); if (r.error) throw new Error(`${a}: ${r.contenido}`); return r; };
const pj = (nombre: string, jugador: string, clase: string, armadura: string) => ({ nombre, jugador, raza: "Humano del Faro", clase, nivel: 1, pv_max: 60, ca: 13, atributos: { fue: 12, des: 16, con: 14, int: 10, sab: 12, car: 10 }, inventario: ["Espada corta", "Daga", "Espada larga", armadura], don_arcano: false });
const R = "Matón gris";
const mesa = (armadura = "Armadura de cuero", plano = true) => {
  const p = nuevaPartida();
  for (const jugador of ["Ana", "Beto"]) haz(p, "tirar_don_arcano", { jugador });
  haz(p, "guardar_personaje", pj("Sil", "Ana", "Degollador", armadura));
  haz(p, "guardar_personaje", pj("Aldo", "Beto", "Mercenario del Cuervo", "Armadura de cuero"));
  haz(p, "iniciativa", { participantes: ["Sil", "Aldo"], pnj: [{ nombre: R, bono_ataque: 4, ca: 1, pv: 400 }] });
  p.combate!.sorprendidos = []; delete p.combate!.plan;
  if (plano) haz(p, "plano", { escena: "un muelle", poner: [{ nombre: "Sil", tipo: "pj" }, { nombre: R, tipo: "pnj", ref: "Sil", direccion: "N", metros: 1.4 }, { nombre: "Aldo", tipo: "pj", ref: R, direccion: "N", metros: 1.4 }] });
  haz(p, "empunar", { quien: "Sil", principal: "Espada corta", secundaria: "Daga" });
  return p;
};
const F = /Ataque furtivo: \+1d6/;
/** Repite hasta que el golpe entre (una pifia no enseña el daño). */
const golpe = (hacer: () => Partida, d: object, previo?: (p: Partida) => void) => {
  for (let i = 0; i < 60; i++) { const p = hacer(); previo?.(p); const r = haz(p, "atacar", { atacante: "Sil", objetivo: R, arma: "Espada corta", dano: "1d6+3", ...d }); if (/→ impacto/.test(r.aviso ?? "")) return { p, r }; }
  throw new Error("ningún golpe entró");
};

// 1. Furtivo
{
  const { p, r } = golpe(mesa, {});
  t(F.test(r.aviso ?? "") && /Aldo lo tiene ocupado/.test(r.aviso ?? ""), "con un aliado pegado al objetivo suma el furtivo y se ve", r.aviso ?? "");
  const r2 = haz(p, "atacar", { atacante: "Sil", objetivo: R, dano: "1d4", mano_secundaria: true });
  t(!F.test(`${r2.aviso}${r2.contenido}`), "solo una vez por asalto");
  t(!/1d4-3/.test(r2.contenido), "la segunda arma sin modificador no se resta otra vez", r2.contenido.slice(0, 200));
  haz(p, "siguiente_asalto", {});
  t(!p.combate!.turnos!["Sil"]!.furtivo, "el asalto nuevo lo devuelve");
}
{
  const lejos = (p: Partida) => { haz(p, "plano", { mover: [{ nombre: "Aldo", direccion: "N", metros: 9 }] }); };
  t(!F.test(golpe(mesa, {}, lejos).r.contenido), "sin aliado cerca ni ventaja, no");
  t(/ataca con ventaja/.test(golpe(mesa, { ventaja: true }, lejos).r.contenido), "con ventaja, sí");
  t(!F.test(golpe(mesa, { desventaja: true }).r.contenido), "con desventaja, no");
  t(!F.test(golpe(mesa, {}, (p) => { p.personajes["Sil"]!.inventario.push("Armadura de escamas"); p.personajes["Sil"]!.armadura = ["escamas"]; }).r.contenido), "con armadura media, no");
  t(!F.test(golpe(mesa, { dano: "1d6+1d6+3" }).r.contenido), "si el DM ya puso los dados, no se doblan");
  t(!F.test(golpe(mesa, { arma: "Espada larga", dano: "1d8+1" }, (p) => { p.personajes["Sil"]!.manos = { principal: "Espada larga" }; }).r.contenido), "con un arma que no es sutil, no");
  t(!F.test(golpe(() => mesa("Armadura de cuero", false), {}).r.contenido), "sin plano y sin que nadie se haya trabado, no");
  t(F.test(golpe(() => mesa("Armadura de cuero", false), {}, (p) => { haz(p, "atacar", { atacante: "Aldo", objetivo: R, arma: "Espada corta", dano: "1d6" }); }).r.contenido), "sin plano, vale quien ya está trabado con el objetivo");
}
{
  const p = mesa(); haz(p, "terminar_combate", {});
  haz(p, "estudiar_presa", { quien: "Sil", objetivo: R });
  haz(p, "iniciativa", { participantes: ["Sil", "Aldo"], pnj: [{ nombre: R, bono_ataque: 4, ca: 1, pv: 400 }] }); p.combate!.sorprendidos = [];
  const r = haz(p, "atacar", { atacante: "Sil", objetivo: R, arma: "Espada corta", dano: "1d6+3" });
  t(/Presa estudiada/.test(r.contenido) && !F.test(r.contenido), "la presa estudiada ya lleva el suyo: no se suma dos veces", r.contenido.slice(0, 300));
}
// 2. Segunda arma: lo que sí trae el modificador se sigue quitando
{
  const p = mesa(); haz(p, "atacar", { atacante: "Sil", objetivo: R, arma: "Espada corta", dano: "1d6+3" });
  const r = haz(p, "atacar", { atacante: "Sil", objetivo: R, dano: "1d4+3", mano_secundaria: true });
  t(/\(daño 1d4\)/.test(r.contenido), "«1d4+3» queda en 1d4", r.contenido.slice(0, 200));
}
// 3. Fin del combate
{
  const p = mesa();
  t(!combateResuelto(p), "con un rival en pie, sigue");
  p.combate!.pnj![R]!.pv = 0;
  t(combateResuelto(p), "caído el último, se acabó");
  p.personajes["Aldo"]!.pv = 0;
  t(!combateResuelto(p), "con un personaje a 0 PV sigue abierto: faltan sus salvaciones");
  const w = nuevaPartida();
  haz(w, "tirar_don_arcano", { jugador: "Ana" }); haz(w, "guardar_personaje", pj("Sil", "Ana", "Degollador", "Armadura de cuero"));
  haz(w, "aparecer_criatura", { nombre: "Ogro" }); haz(w, "iniciativa", { participantes: ["Sil", "Ogro"] });
  t(!combateResuelto(w), "con una criatura en pie, sigue");
  haz(w, "danar_criatura", { nombre: "Ogro", cantidad: 900 });
  t(combateResuelto(w), "la criatura caída sale de la escena y también cuenta");
  const q = nuevaPartida(); t(!combateResuelto(q), "sin combate, nada que cerrar");
}
// 4. Quién abre
{
  const js: Jugador[] = [{ id: "a", nombre: "Ana", entrada: 1, visto: 1000 }, { id: "b", nombre: "Beto", entrada: 2, visto: 1000 }];
  const p = mesa(), o = p.combate!.orden, de = (n: string) => o.find((x) => x.nombre === n)!;
  p.combate!.orden = [de("Sil"), de(R), de("Aldo")];
  const abre = () => abrirCombate(js, js[0]!, 1000, undefined, p, ["Ana", "Beto"])?.jugador.nombre;
  t(abre() === "Ana", "abre quien ganó la iniciativa aunque acabara de actuar", abre());
  (p.combate!.turnos ??= {})["Sil"] = { ataques: 1 };
  t(abre() === "Beto", "si ya gastó su ataque al empezarla, sigue el siguiente", abre());
  // Emboscada real: abre y golpea quien va primero; los demás, sorprendidos → el asalto se cierra y vuelve a él con la acción nueva.
  p.combate!.sorprendidos = ["Aldo", R];
  const info = { actuante: "Ana", orden: ["Ana", "Beto"], ronda: 3, siguiente: "Beto", cierraRonda: false } as InfoTurno;
  const paso = abrirCombate(js, js[0]!, 1000, undefined, p, ["Ana", "Beto"])!, dicho = anunciarApertura(info, paso);
  t(paso.jugador.nombre === "Ana" && paso.combate?.cierraAsalto === true, "todos sorprendidos: vuelve a él, pero en otro asalto", paso.combate);
  t(info.siguiente === "Ana" && /da la palabra a Ana|la palabra a Ana/.test(bloqueTurnos(info)) && !/Resuelve ahora/.test(dicho), "y el DM sabe a quién nombrar", dicho);
  p.combate!.sorprendidos = []; t(new RegExp(`Resuelve ahora el turno de: ${R}`).test(anunciarApertura(info, abrirCombate(js, js[0]!, 1000, undefined, p, ["Ana", "Beto"])!)), "un enemigo despierto actúa antes de pasar la palabra");
  p.combate!.turnos!["Sil"] = {}; const conjuro = [{ accion: "iniciativa" }, { accion: "lanzar_hechizo", datos: { lanzador: "Sil" } }];
  t(abrirCombate(js, js[0]!, 1000, undefined, p, ["Ana", "Beto"], {}, conjuro)?.jugador.nombre === "Beto" && abre() === "Ana", "abrir con un conjuro también gasta el turno");
  delete p.combate; t(abrirCombate(js, js[0]!, 1000, undefined, p, ["Ana", "Beto"]) === null, "sin combate, la rueda normal");
}
// 5. Reloj y lo que se queda viejo
{
  const p = mesa(); haz(p, "terminar_combate", {});
  haz(p, "tiempo", { fijar: { dia: 1, hora: 9, minuto: 0 } });
  const antes = p.reloj!.segundos;
  t(relojYaMovido(p, "tiempo", antes) === null, "si no se ha movido, el registro puede moverlo");
  p.reloj!.segundos += 600;
  t(!!relojYaMovido(p, "tiempo", antes) && relojYaMovido(p, "pnj", antes) === null, "ya movido, no se suma otra vez; lo demás sí se registra");
  haz(p, "ubicacion", { lugar: "Muelle Bajo", viajando_hacia: "Fortín de Sal", progreso: 0.3 });
  const pis = (texto: string, llamadas: string[] = []) => pistasFuertes(pistasDeRepaso(p, { texto, llamadas })).join("\n");
  t(/El viaje a «Fortín de Sal»/.test(pis("La verja del fortín se abre y entran al patio.")), "llegar sin cerrar el viaje avisa", pis("La verja del fortín se abre y entran al patio."));
  t(!/El viaje/.test(pis("Caminan bajo la lluvia, sin hablar.")) && !/El viaje/.test(pis("Entran en el fortín.", ["ubicacion"])), "de camino, o ya registrado, no");
  p.trama = { ...p.trama!, objetivo: "Vigilar el muelle", situacion: "Esperan", sin_avance: 4 };
  t(/La trama lleva 5 turnos/.test(pis("Hablan.")), "cinco turnos sin tocar la trama", pis("Hablan."));
  p.trama.sin_avance = 5; t(!/La trama lleva/.test(pis("Hablan.")), "y no en cada turno");
  p.personajes["Sil"]!.condiciones.push("hemorragia");
  t(/Sil sigue con hemorragia/.test(pis("El cirujano le venda el muslo a Sil.")) && !/hemorragia/.test(pis("Sil mira el mar.")), "la atienden y sigue sangrando: avisa", pis("El cirujano le venda el muslo a Sil."));
}
// 6. Una historia en marcha sin ningún arco (89 turnos en partida real)
{
  const p = mesa(); haz(p, "terminar_combate", {});
  const pis = (texto = "Hablan.") => pistasFuertes(pistasDeRepaso(p, { texto, llamadas: [] })).filter((x) => /ningún arco/.test(x)).join("\n");
  p.trama = { ...p.trama!, arcos: [], hilos: [], objetivo: "Recuperar los toneles", situacion: "El carro sale de la salazón con la carga", amenaza: "" };
  p.secuencia = { ...(p.secuencia ?? {}), pasos: [], pendientes: [], total: 89 } as never; t(pis() === "", "no se pide en cada turno");
  p.secuencia!.total = 90; t(/ábrelo ahora/.test(pis()) && /, amenaza\}/.test(pis()), "se pide el arco, y la amenaza si falta", pis());
  p.reglas_ataduras = 1 as never; t(/ata: \[\{pj, tipo: suyo/.test(pis()) && /Aldo/.test(pis()), "con ataduras, dice a quién atar", pis());
  haz(p, "trama", { abrir_arco: "El carro sin enseña", premisa: "Se llevan cautivos en toneles", quien: "El comprador de la salazón", quiere: "sacar la carga antes de la noche", porque: "dinero: cobra por cabeza", si_nadie_lo_frena: "los cautivos se venden y nadie vuelve a verlos", amenaza: "El comprador carga el carro y lo saca de la ciudad esta noche", ata: [{ pj: "Aldo", tipo: "deuda", pierde: "su palabra dada a su hermano Ivo de volver por él" }] });
  t(p.trama.arcos!.length === 1 && pis() === "", "abierto el arco, deja de pedirse");
  const fuertes = (llamadas: string[] = []) => pistasFuertes(pistasDeRepaso(p, { texto: "Hablan.", llamadas })).filter((x) => /^El arco «/.test(x)).join("\n");
  const a = p.trama.arcos![0]; t(fuertes() === "", "arco recién abierto: sin prisa");
  a.turnos_fase = 3; t(/fase: nudo/.test(fuertes()) && fuertes(["trama"]) === "", "tres turnos en el inicio: ¿ya hay nudo?", fuertes());
  a.turnos_fase = 4; t(fuertes() === "", "y no en cada turno");
  a.fase = "desenlace"; a.turnos_fase = 6; t(/cerrar_arco, conseguido, costo/.test(fuertes()), "en el desenlace: ¿se cierra?");
  p.trama.arcos = []; p.combate = { orden: [] } as never; t(pis() === "", "en combate, no");
}
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
