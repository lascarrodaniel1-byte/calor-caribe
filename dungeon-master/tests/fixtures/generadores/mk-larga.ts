// Partida SINTÉTICA de muchos turnos (nada de datos reales): sirve para medir cuánto pesa el estado del DM cuando la mesa lleva tiempo jugando.
// Los textos se arman con una lista de palabras y una semilla fija; las longitudes imitan lo que escribe el DM (notas de ~230 car., PNJ con voz, lugares con una línea, etc.).
// Uso: tsx tests/fixtures/generadores/mk-larga.ts <salida.json> [turnos]   (también se importa desde tests/motor/t-estado-compacto.ts)
import { writeFileSync } from "node:fs";
import { nuevaPartida, normalizarPartida, type Partida } from "../../../src/estado.ts";
import { ejecutar } from "../../../src/herramientas.ts";
import { registrarPaso } from "../../../src/secuencia.ts";
import { anotarSuceso } from "../../../src/repaso.ts";

const PAL = "ceniza faro llama vela sebo hueso diente colmillo cera ceniza puerta calle plaza lavadero osario tablón mendigo alguacil boticaria contratista cirujano mercenario fuego sombra rumor deuda promesa encargo moneda plata cuerda frasco jarabe venda daga ballesta muralla puente barrio mercado taberna cripta torre campana ronda guardia sospecha secreto traición pacto rito sello".split(" ");

export function partidaLarga(turnos = 100, semilla = 7): Partida {
  let s = semilla;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const pal = () => PAL[Math.floor(rnd() * PAL.length)];
  const frase = (n: number) => { const w: string[] = []; while (w.join(" ").length < n) w.push(pal()); const t = w.join(" "); return t[0].toUpperCase() + t.slice(1, n); };
  const SIL = ["or", "vek", "mar", "tal", "bren", "ka", "lis", "dor", "han", "sel", "ur", "gan"];
  const nombrePropio = (n: number) => { const f = (k: number) => { const t = SIL[k % 12] + SIL[Math.floor(k / 12) % 12] + SIL[(k * 5 + 1) % 12]; return t[0].toUpperCase() + t.slice(1); }; return `${f(n)} ${f(n * 7 + 5)}`; };
  const p = nuevaPartida(); normalizarPartida(p);
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  for (const [n, j, c, r] of [["Aldo", "Ana", "Barbero-Cirujano", "Humano del Faro"], ["Bruna", "Beto", "Mercenario del Cuervo", "Humano del Faro"], ["Cato", "Carla", "Cazador de Brujas", "Humano del Faro"]]) {
    E("tirar_don_arcano", { jugador: j });
    E("guardar_personaje", { nombre: n, jugador: j, raza: r, clase: c, nivel: 4, pv_max: 38, ca: 14, atributos: { fue: 12, des: 14, con: 14, int: 10, sab: 12, car: 10 }, inventario: Array.from({ length: 14 }, () => `${frase(14)} (${1 + Math.floor(rnd() * 3)})`), don_arcano: false, dote: "Terco" });
  }
  E("tiempo", { fijar: { dia: 1, hora: 8, minuto: 0 } });
  E("trama", { objetivo: frase(180), proximo_paso: frase(150) });
  // Lugares: uno nuevo cada ~4 turnos, con su línea de descripción.
  const REG = ["Aldenmar", "La Marca Hueca"] as const;
  let ant = "";
  for (let i = 0; i < Math.floor(turnos / 4); i++) {
    const nombre = `${frase(12)} ${i}`;
    E("ubicacion", { lugar: nombre, region: REG[i % 2], tipo: "otro", descripcion: frase(120 + Math.floor(rnd() * 60)), ...(ant ? { cerca_de: ant, direccion: ["N", "E", "S", "O"][i % 4], distancia: "cerca" } : {}) });
    ant = nombre;
  }
  // PNJ: uno nuevo cada ~3 turnos (40 como máximo); casi todos «en escena» (el DM rara vez los saca), unos pocos con agenda.
  const arcos: string[] = [];
  for (let t = 1; t <= turnos; t++) {
    const jug = ["Ana", "Beto", "Carla"][t % 3];
    registrarPaso(p, { ronda: t, jugador: jug, accion: frase(90), narracion: "", marca: { limpio: "", resultado: frase(230), pendientes: [frase(40), frase(40), frase(40)], escena: frase(200), personajes: { [["Aldo", "Bruna", "Cato"][t % 3]]: `${frase(70)} → ${frase(50)}` } } });
    if (t % 3 === 0 && Object.keys(p.pnjs ?? {}).length < 40) E("pnj", { nombre: nombrePropio(t), rol: frase(55), voz: frase(110), quiere: frase(70), actitud: frase(70), dijo: frase(90), saber: "vulgo", ...(t % 9 === 0 ? { agenda: frase(90) } : {}) });
    else if (t % 3 === 1 && Object.keys(p.pnjs ?? {}).length > 0) { const k = Object.keys(p.pnjs!); E("pnj", { nombre: k[t % k.length], dijo: frase(90), actitud: frase(60) }); }
    if (t % 2 === 0) E("anotar_mundo", { nota: `Día ${1 + Math.floor(t / 6)}: ${frase(200 + Math.floor(rnd() * 80))}` });
    if (t % 10 === 5) { const a = `${frase(14)} ${t}`; arcos.push(a); E("trama", { amenaza: frase(70), abrir_arco: a, premisa: frase(160), quien: frase(30), quiere: frase(40), porque: frase(40), si_nadie_lo_frena: frase(60), situacion: frase(120), final_previsto: frase(90) }); }
    if (t % 10 === 9 && arcos.length) E("trama", { cerrar_arco: arcos.shift()!, conseguido: frase(120), costo: frase(100), desenlace: frase(100), importancia: "menor" });
    if (t % 7 === 0) E("trama", { revelar_pista: frase(180) });
    anotarSuceso(p, `👤 ${frase(14)} · actitud: ${frase(70)} · dijo: «${frase(70)}»`);
    anotarSuceso(p, `✎ ${frase(100)}`);
  }
  return p;
}

if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ partida: partidaLarga(Number(process.argv[3] ?? 100)) }));
