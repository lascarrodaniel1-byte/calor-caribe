// Estado del DM compacto (optimización 8): PNJ que no están en escena, notas y lugares antiguos, sucesos, secuencia y trama sin duplicados.
// Lo que el turno necesita (escena, objetivo y próximo paso, arcos abiertos, PV y condiciones, lugar y hora) SIGUE presente; lo recortado se pide con consultar_reglas.
// Partidas SINTÉTICAS (tests/fixtures/generadores/mk-larga.ts), nunca datos de una mesa real.
import { estadoParaDM, consultaDeEstado, normalizarPartida, nuevaPartida } from "../../src/navegador.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { registrarPaso, tablero, textoSecuencia } from "../../src/secuencia.ts";
import { textoSucesos, anotarSuceso } from "../../src/repaso.ts";
import { textoBloquePnj, pnjActivo, PNJ_QUIETO } from "../../src/narrativa.ts";
import { partidaLarga } from "../fixtures/generadores/mk-larga.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

// ---- la partida larga pesa claramente menos que antes (54.900 caracteres medidos con el código anterior; la misma semilla)
const L = partidaLarga(100);
const pjs = Object.values(L.personajes);
const e = estadoParaDM(L, pjs[0].jugador, [], null);
t(e.length < 37000, "partida sintética de 100 turnos: el estado ya no pasa de 37.000 caracteres (antes 54.900)", String(e.length));

// ---- la información clave del turno sigue ahí
for (const x of pjs) t(e.includes(x.nombre) && e.includes(`PV ${x.pv}/${x.pv_max}`.replace("PV ", "")) || e.includes(`${x.pv}/${x.pv_max}`), `${x.nombre}: PV en el estado`);
t(/Objetivo del grupo: \S/.test(e) && /Próximo paso concreto: \S/.test(e), "objetivo y próximo paso presentes");
for (const a of L.trama!.arcos!) t(e.includes(`«${a.nombre}»`) && e.includes(a.premisa.slice(0, 40)), `arco abierto «${a.nombre.slice(0, 20)}…» con su premisa`);
t(/AHORA: Día \d+, \d\d:\d\d/.test(e), "hora del mundo presente (tablero)");
const lugarActual = L.mapa.lugares[L.mapa.posicion!];
t(e.includes(`En ${lugarActual.nombre}`) && e.includes(lugarActual.descripcion), "lugar actual con su descripción entera");

// ---- PNJ: los tocados hace poco, enteros; el resto, en una línea con su rol; el detalle, bajo demanda
const pn = Object.values(L.pnjs!);
const activos = pn.filter((x) => x.en_escena && pnjActivo(L, x));
const quietos = pn.filter((x) => x.en_escena && !pnjActivo(L, x));
t(activos.length > 0 && quietos.length > 5, "hay PNJ activos y PNJ marcados en escena que llevan tiempo sin aparecer", `${activos.length}/${quietos.length}`);
const bPnj = textoBloquePnj(L);
for (const x of activos) t(bPnj.includes(`- ${x.nombre} — `) && bPnj.includes("Voz:") && bPnj.includes(`Quiere: ${x.quiere}`), `${x.nombre} (activo): voz y deseo completos`);
const q = quietos[0];
t(bPnj.includes(q.nombre) && !bPnj.includes(`- ${q.nombre} — `) && bPnj.includes(q.rol.slice(0, 30)), `${q.nombre} (quieto): una línea con su rol, sin la ficha entera`);
t(consultaDeEstado(L, "pnj", q.nombre)!.includes(`Voz: ${q.voz}`), "consultar_reglas pnj devuelve su ficha entera");
t(consultaDeEstado(L, "pnj", q.nombre.toUpperCase())!.includes(q.voz), "…aunque se escriba en mayúsculas");
t(/No hay ningún PNJ "Zzz"/.test(consultaDeEstado(L, "pnj", "Zzz")!), "PNJ inexistente: error con la lista");
// al hablar de nuevo con él se vuelve a detallar (pnj lo toca)
{
  const p2 = JSON.parse(JSON.stringify(L)); normalizarPartida(p2);
  ejecutar("pnj", { nombre: q.nombre, dijo: "Algo nuevo y breve." }, p2);
  const b2 = textoBloquePnj(p2);
  t(b2.includes(`- ${q.nombre} — `) && b2.includes("Algo nuevo y breve."), "un PNJ quieto vuelve a salir entero en cuanto el DM lo toca (pnj)");
  t(pnjActivo(p2, p2.pnjs![q.nombre]), "…y cuenta como activo");
}
// en el plano o en el combate: siempre entero, aunque lleve tiempo sin tocarse
{
  const p2 = JSON.parse(JSON.stringify(L)); normalizarPartida(p2);
  p2.plano = { escena: "Calle", puntos: { [q.nombre]: { x: 1, y: 1, tipo: "pnj" } } } as any;
  t(pnjActivo(p2, p2.pnjs![q.nombre]), "un PNJ en el plano de la escena es activo");
  t(textoBloquePnj(p2).includes(`- ${q.nombre} — `), "…y sale entero");
}
// partida antigua (sin `visto`) y con el nombre en la situación reciente: activo; sin nada: resumido
{
  const p = nuevaPartida(); normalizarPartida(p);
  p.pnjs = {
    "Maese Orvek": { nombre: "Maese Orvek", rol: "Contratista", voz: "Seca", quiere: "Plata", actitud: "Cortés", en_escena: true, dicho: ["Hola.", "Adiós."] },
    "Mendigo": { nombre: "Mendigo", rol: "Pordiosero", voz: "Ronca", quiere: "Pan", actitud: "Servil", en_escena: true, dicho: [] },
  };
  p.secuencia = { pasos: [], pendientes: [], situacion: { "Maese Orvek": { ahora: "en la plaza", paso: 10 } }, total: 12 };
  const b = textoBloquePnj(p);
  t(b.includes("- Maese Orvek — Contratista") && b.includes("Voz: Seca"), "legado: con situación reciente, entero");
  t(!b.includes("- Mendigo — ") && b.includes("Mendigo (Pordiosero)") && b.includes("quiere: Pan"), "legado: sin rastro reciente, resumido con rol y deseo");
  p.secuencia.total = 12 + PNJ_QUIETO + 1;
  t(!textoBloquePnj(p).includes("- Maese Orvek — "), "la situación antigua ya no lo mantiene entero");
  // un PNJ muerto en escena sigue visible (el cadáver está ahí)
  p.pnjs["Mendigo"].estado = "muerto en el suelo"; p.pnjs["Mendigo"].en_escena = true;
  t(textoBloquePnj(p).includes("Mendigo (Pordiosero, muerto en el suelo)"), "un PNJ muerto en escena sigue nombrado con su estado");
  // Lo dicho: solo las 4 últimas frases en el detalle
  const q2: any = p.pnjs["Maese Orvek"]; q2.dicho = ["a1", "a2", "a3", "a4", "a5", "a6"]; p.secuencia.total = 12; p.secuencia.situacion!["Maese Orvek"].paso = 12;
  const b3 = textoBloquePnj(p);
  t(b3.includes("«a6»") && b3.includes("«a3»") && !b3.includes("«a2»"), "en el estado solo las 4 últimas frases dichas (se guardan 8)");
}
// los fuera de escena sin agenda y mucho tiempo parados, en una línea
{
  const p = nuevaPartida(); normalizarPartida(p);
  p.pnjs = {
    "Ana la Vieja": { nombre: "Ana la Vieja", rol: "Tendera", voz: "x", quiere: "y", actitud: "z", en_escena: false, fuera_turnos: 30, dicho: [] },
    "Rolo": { nombre: "Rolo", rol: "Espía", voz: "x", quiere: "y", actitud: "z", en_escena: false, fuera_turnos: 30, agenda: "Vigila el puerto", dicho: [] },
  };
  const b = textoBloquePnj(p);
  t(b.includes("Sin moverse desde hace tiempo y sin agenda") && b.includes("Ana la Vieja (Tendera)"), "fuera de escena sin agenda y parado: una línea");
  t(b.includes("hace/hará: Vigila el puerto") && b.includes("turnos fuera"), "fuera de escena con agenda: conserva su eco y aviso");
}

// ---- notas: las 20 últimas enteras, las anteriores recortadas; todas con consultar_reglas {tema: notas}
{
  const n = L.notas_mundo;
  t(n.length >= 40, "la partida sintética tiene 40 o más notas", String(n.length));
  const ult = n[n.length - 1], vieja = n[0];
  t(e.includes(`- ${ult}`), "la última nota entera");
  t(!e.includes(`- ${vieja}`) && e.includes(vieja.slice(0, 80)), "la más antigua, recortada (empieza igual)");
  t(/más antiguas van recortadas: el texto entero, con consultar_reglas \{tema: "notas"\}/.test(e), "avisa de cómo ver las notas enteras");
  t(consultaDeEstado(L, "notas")!.includes(vieja), "consultar_reglas notas devuelve la nota antigua entera");
  const p2 = nuevaPartida(); normalizarPartida(p2); p2.notas_mundo = ["Una nota corta.", "Otra."];
  t(estadoParaDM(p2).includes("- Una nota corta.\n- Otra.") && !estadoParaDM(p2).includes("más antiguas"), "con pocas notas, todo igual que antes");
}

// ---- mapa: el lugar actual y los 5 últimos con descripción entera; los anteriores, recortados; consultar_reglas lugar
{
  const ls = Object.values(L.mapa.lugares);
  const primero = ls[0], ultimo = ls[ls.length - 1];
  t(primero.descripcion.length > 60 && !e.includes(primero.descripcion) && e.includes(primero.descripcion.slice(0, 40)), "un lugar antiguo sale con la descripción recortada");
  t(e.includes(ultimo.descripcion), "el último lugar, entero");
  t(consultaDeEstado(L, "lugar", primero.nombre)!.includes(primero.descripcion), "consultar_reglas lugar devuelve la descripción entera");
  t(/No hay ningún lugar "Nada"/.test(consultaDeEstado(L, "lugar", "Nada")!), "lugar inexistente: error con la lista");
  t(consultaDeEstado(L, "ficha", pjs[0].nombre)!.includes(pjs[0].nombre) && consultaDeEstado(L, "descansos") === null, "ficha sigue funcionando y los demás temas no se tocan (null)");
}

// ---- sucesos: 12, sin los 📖 (ya están en la trama) y recortados
{
  const p = nuevaPartida(); normalizarPartida(p);
  for (let i = 0; i < 30; i++) anotarSuceso(p, i % 5 === 0 ? `📖 Arco cerrado: A${i} → fin` : `✎ suceso ${i} ${"x".repeat(200)}`);
  const s = textoSucesos(p);
  t(!s.includes("📖") && (s.match(/\n- /g) ?? []).length === 12, "12 sucesos, sin los 📖");
  t(s.split("\n").slice(1).every((l) => l.length <= 153), "cada suceso, recortado a 150");
  t(s.includes("suceso 29"), "el último suceso está");
}

// ---- secuencia: 8 pasos (los 4 últimos enteros) y el tablero recortado
{
  const p = nuevaPartida(); normalizarPartida(p);
  ejecutar("guardar_personaje", { nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 2, pv_max: 20, ca: 12, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: [], don_arcano: false }, p);
  for (let i = 1; i <= 15; i++) registrarPaso(p, { ronda: i, jugador: "Ana", accion: `acción ${i} ${"a".repeat(120)}`, narracion: "", marca: { limpio: "", resultado: `resultado ${i} ${"r".repeat(300)}`, pendientes: ["uno"] } });
  const s = textoSecuencia(p.secuencia);
  const lineas = s.split("\n").filter((l) => /^\d+\. /.test(l));
  t(lineas.length === 8, "se ven 8 pasos", String(lineas.length));
  t(lineas.slice(-4).every((l) => l.includes("r".repeat(300))) && lineas.slice(0, 4).every((l) => !l.includes("r".repeat(300)) && l.includes("…")), "los 4 últimos, enteros; los anteriores, recortados");
  t(/resultado 15 /.test(s) && /Asuntos pendientes.*uno/.test(s), "el último paso y los pendientes presentes");
  const tb = tablero(p);
  t(tb.includes("ACABA DE: acción 15") && tb.includes("resultado 15") && !tb.includes("r".repeat(250)), "el tablero conserva el último paso, recortado a 200");
}

// ---- trama: sin duplicar el desenlace de los arcos cerrados en «Ya revelado»; solo los 2 últimos con desenlace
{
  const p = nuevaPartida(); normalizarPartida(p);
  for (let i = 1; i <= 5; i++) { ejecutar("trama", { amenaza: "Orlo quiere el astillero y ya compra las deudas del puerto", abrir_arco: `Arco${i}`, premisa: `premisa ${i}`, quien: "El prestamista Orlo", quiere: "quedarse con el astillero", porque: "venganza: lo arruinaron", si_nadie_lo_frena: "40 familias pierden el trabajo" }, p); ejecutar("trama", { cerrar_arco: `Arco${i}`, conseguido: `Fin${i} ${"d".repeat(40)}`, costo: "un precio pagado", importancia: "menor" }, p); }
  ejecutar("trama", { revelar_pista: "Una pista suelta importante" }, p);
  ejecutar("trama", { objetivo: "Hallar la verdad", proximo_paso: "Ir a la cripta" }, p);
  const tr = estadoParaDM(p).split("## Trama\n")[1];
  t((tr.match(/Fin5 /g) ?? []).length === 1 && (tr.match(/Fin4 /g) ?? []).length === 1, "el desenlace de los 2 últimos arcos aparece una sola vez (antes, dos)");
  t(/antes: Arco1, Arco2, Arco3 \| Arco4 → Fin4/.test(tr) && (tr.match(/Fin1 /g) ?? []).length === 1, "los arcos anteriores, solo por el nombre en «resueltos» (su desenlace sigue una vez en «Ya revelado»)");
  t(tr.includes("Una pista suelta importante") && /Fin3 /.test(tr), "las pistas no duplicadas siguen, y el desenlace de un arco antiguo sigue en «Ya revelado»");
  t(tr.includes("Objetivo del grupo: Hallar la verdad") && tr.includes("Próximo paso concreto: Ir a la cripta"), "objetivo y próximo paso intactos");
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
