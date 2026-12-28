// El mapa funcional: dentro y fuera de la ciudad, tierra y agua de la ilustración, puertos en la orilla y rutas por donde toca.
import { asegurarLugar, buscarLugar, DESEMBOCADURA, dondeQueda, kmEntre, LUGARES_FIJOS, mapaVacio, migrarMapa, moverGrupo, puntoDelGrupo, rumboEntre, textoMapa, TIPOS_LUGAR, trazoRuta, type EstadoMapa } from "../../src/mapa.ts";
import { esAgua, porAgua } from "../../src/mapa_agua.ts";
import { faltaViajar } from "../../src/ahorro.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x: unknown = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const orilla = (p: { x: number; y: number }) => !esAgua(p.x, p.y) && [-8, 0, 8].some((a) => [-8, 0, 8].some((b) => esAgua(p.x + a, p.y + b)));
/** Dentro del dibujo de Aldenmar. */
const elipse = (p: { x: number; y: number }) => ((p.x - 1155) / 142) ** 2 + ((p.y - 425) / 106) ** 2;
// Margen de redondeo solo para lo que debe estar dentro: a un píxel por fuera del borde ya es «fuera».
const enAldenmar = (p: { x: number; y: number }) => elipse(p) <= 1.001, fueraDeAldenmar = (p: { x: number; y: number }) => elipse(p) > 1;
const aqui = (m: EstadoMapa) => m.lugares[m.posicion!];
const VECES = 25;

// ---- 1. agua y tierra
t(esAgua(960, 412) && esAgua(1030, 448) && esAgua(1240, 452) && esAgua(1370, 515), "el brazo de mar cruza Aldenmar de oeste a este");
t(!esAgua(1155, 380) && !esAgua(1150, 600) && !esAgua(508, 870) && !esAgua(548, 950) && esAgua(300, 1400), "la ciudad, los campos y el oasis son tierra; el océano, agua");
const mojados = LUGARES_FIJOS.filter((l) => esAgua(l.x, l.y)).map((l) => l.nombre);
t(mojados.join() === DESEMBOCADURA, "ningún lugar fijo en el agua (salvo la desembocadura, que es agua)", mojados);
t(LUGARES_FIJOS.filter((l) => l.tipo === "puerto" && l.nombre !== "Puerto de Skandia").every(orilla), "los puertos fijos, en la orilla");
t(enAldenmar(LUGARES_FIJOS.find((l) => l.nombre === "Puerto de Aldenmar")!), "el Puerto de Aldenmar está en Aldenmar, no a 60 km");

// ---- 2. dentro y fuera
for (let i = 0; i < VECES; i++) {
  const m = mapaVacio();
  moverGrupo(m, { nombre: "Lonja de Aldenmar", region: "Aldenmar" });
  const dentro: [string, object][] = [["Mansión de la Casa Llamabrillante", { direccion: "N", distancia: "cerca" }], ["Torrecilla de la verja, cuartel del Cuervo", { direccion: "O", distancia: "muy_lejos" }], ["Callejón trasero del cuartel del Cuervo", { tipo: "camino", cerca_de: "Torrecilla de la verja, cuartel del Cuervo", direccion: "S" }], ["Salazón vieja", { direccion: "E", distancia: "muy_lejos" }], ["Camino al cuartel del Cuervo", { tipo: "camino", cerca_de: "Salazón vieja" }], ["Muelle Bajo", { tipo: "puerto", direccion: "S" }], ["Posada El Ancla Sorda", { tipo: "posada" }]];
  for (const [nombre, d] of dentro) moverGrupo(m, { nombre, region: "Aldenmar", ...d });
  const malos = Object.values(m.lugares).filter((l) => l.ciudad !== "Aldenmar" || !enAldenmar(l) || esAgua(l.x, l.y));
  const secos = Object.values(m.lugares).filter((l) => /Lonja|Salazón|Muelle/.test(l.nombre) && !orilla(l));
  const fuera = ["Afueras de Aldenmar", "Granja al norte de Aldenmar", "Camino del sur", "Molino quemado", "Bosque de los Ahorcados", "Vado Hueco"];
  const quietos: string[] = [];
  for (const nombre of fuera) { moverGrupo(m, { nombre, region: "Aldenmar", tipo: nombre === "Vado Hueco" ? "aldea" : undefined, ...(i % 2 ? { direccion: "S", distancia: "pegado" } : {}) }); if (aqui(m).nombre !== nombre || aqui(m).ciudad || !fueraDeAldenmar(aqui(m)) || esAgua(aqui(m).x, aqui(m).y)) quietos.push(nombre); }
  if (i === 0 || malos.length || secos.length || quietos.length) t(!malos.length && !secos.length && !quietos.length, "lo de la ciudad, dentro; muelles, lonja y salazón en la orilla; lo de fuera, fuera", [malos, secos, quietos].map((x) => JSON.stringify(x)).join(" "));
}
{
  const m = mapaVacio();
  moverGrupo(m, { nombre: "Aldenmar", region: "Aldenmar" });
  t(aqui(m).x === 1133 && aqui(m).y === 430 && aqui(m).ciudad === "Aldenmar", "Aldenmar, en su centro de siempre");
  moverGrupo(m, { nombre: "Lonja de Aldenmar", region: "Aldenmar" });
  t(buscarLugar(m, "Afueras de Aldenmar") === undefined && buscarLugar(m, "Lonja")?.nombre === "Lonja de Aldenmar" && buscarLugar(m, "Aldenmar")?.nombre === "Aldenmar", "«Afueras de Aldenmar» no es Aldenmar");
  const s = moverGrupo(m, { nombre: "Afueras de Aldenmar", region: "Aldenmar" });
  t(/fuera de la ciudad/.test(s) && /fuera de la ciudad/.test(textoMapa(m)) && dondeQueda(m.lugares.L2) === "dentro de Aldenmar", "el DM y los jugadores leen si están dentro o fuera");
  const volver = moverGrupo(m, { nombre: "Aldenmar" });
  t(/está en Aldenmar /.test(volver), "volver a Aldenmar no los manda a la Lonja");
  // lo expreso manda, y corrige
  const x = asegurarLugar(m, { nombre: "Casa del Relojero", region: "Aldenmar", dentro: false }).lugar;
  t(!x.ciudad && !enAldenmar(x), "dentro: false → fuera");
  asegurarLugar(m, { nombre: "Casa del Relojero", dentro: true });
  t(x.ciudad === "Aldenmar" && enAldenmar(x), "dentro: true lo devuelve a la ciudad");
  const p = asegurarLugar(m, { nombre: "Puerto de Aldenmar", direccion: "N", distancia: "lejos" }).lugar, q = asegurarLugar(m, { nombre: "Puerto de Aldenmar", direccion: "N", distancia: "lejos" }).lugar;
  t(q.x === 1036 && q.y === 424 && p === q, "un puerto fijo no se mueve de sitio");
  asegurarLugar(m, { nombre: "Lonja de Aldenmar", tipo: "otro" }); asegurarLugar(m, { nombre: "Lonja de Aldenmar", tipo: "camino" });
  t(m.lugares.L2.tipo === "otro", "salir de un sitio no lo convierte en camino");
}
// población sin dibujo propio
{
  const m = mapaVacio();
  const v = asegurarLugar(m, { nombre: "Vado Gris", region: "La Marca Hueca", tipo: "aldea", direccion: "N" }).lugar;
  const ta = asegurarLugar(m, { nombre: "Taberna de Vado Gris" }).lugar;
  t(ta.id !== v.id && ta.ciudad === "Vado Gris" && Math.hypot(ta.x - v.x, ta.y - v.y) < 40 && kmEntre(v, ta) < 1, "la taberna de una aldea queda en la aldea", [ta.x - v.x, ta.y - v.y]);
  const lejos = asegurarLugar(m, { nombre: "Granja al sur de Vado Gris", cerca_de: "Vado Gris", direccion: "S" }).lugar;
  t(!lejos.ciudad && lejos.y > v.y + 20, "la granja de al lado, no");
}
// puertos inventados y sitios de tierra que caerían en el mar, en las tres tierras
for (const [region, dir] of [["Aldenmar", "O"], ["La Marca Hueca", "S"], ["Califato zhalsemenida", "S"], ["Islas del norte (Skandia)", "SO"], ["Las Ciénagas de Hollín", "O"]] as const) {
  const m = mapaVacio();
  const p = asegurarLugar(m, { nombre: "Embarcadero de los Mudos", region, tipo: "puerto", direccion: dir, distancia: "muy_lejos" }).lugar;
  const g = asegurarLugar(m, { nombre: "Atalaya partida", region, tipo: "ruina", direccion: dir, distancia: "muy_lejos" }).lugar;
  t(orilla(p) && !esAgua(g.x, g.y), `${region}: el puerto, en la orilla; la atalaya, en tierra`, `${p.x},${p.y} ${g.x},${g.y}`);
}
{ const m = mapaVacio(); const i = asegurarLugar(m, { nombre: "Isla del Faro Muerto", region: "Aldenmar", direccion: "O", distancia: "muy_lejos" }).lugar; t(esAgua(i.x, i.y), "una isla inventada sí puede estar en el mar", `${i.x},${i.y}`); }

// ---- 3. distancias
{
  const m = mapaVacio();
  moverGrupo(m, { nombre: "Salazón vieja", region: "Aldenmar", direccion: "E", distancia: "muy_lejos" });
  const a = aqui(m), b = asegurarLugar(m, { nombre: "Cuartel del Cuervo", region: "Aldenmar", direccion: "O", distancia: "muy_lejos" }).lugar, g = asegurarLugar(m, { nombre: "Granja quemada", region: "Aldenmar", direccion: "S", distancia: "cerca" }).lugar;
  t(kmEntre(a, b) > 1 && kmEntre(a, b) < 6 && /en la misma ciudad/.test(rumboEntre(a, b).texto), "de punta a punta de la ciudad, unos pocos km (antes, más de 200)", kmEntre(a, b));
  t(kmEntre(a, g) < 200 && kmEntre(a, g) > 5, "a una granja, desde las últimas casas", kmEntre(a, g));
  const p: any = { mapa: m };
  t(faltaViajar(p, [{ accion: "ubicacion", datos: { lugar: "Cuartel del Cuervo" } }], []) === null && !!faltaViajar(p, [{ accion: "ubicacion", datos: { lugar: "Granja quemada" } }], []), "en ahorro, por la ciudad no hace falta viajar; al campo sí");
  // el sello sale de la ciudad al salir el grupo
  moverGrupo(m, { nombre: "Cuartel del Cuervo", viajando_hacia: "Granja quemada", progreso: 0.05 });
  const q = puntoDelGrupo(m)!;
  t(!enAldenmar({ x: q.x, y: q.y + 3 }), "de camino al 5 %: el sello ya está fuera de la ciudad", q);
  moverGrupo(m, { nombre: "Cuartel del Cuervo", viajando_hacia: "Granja quemada", progreso: 0 });
  t(puntoDelGrupo(m)!.x === b.x, "al 0 %, todavía en el cuartel");
}
// ---- 4. las naves van por el agua
{
  const m = mapaVacio();
  for (const [a, b] of [["Puerto de Aldenmar", "Puerto de las Salinas"], ["Puerto de Aldenmar", "Puerto de Skandia"], ["Embarcadero de Hollín", "Puerto de las Salinas"], ["Puerto de Aldenmar", "Embarcadero de Hollín"]]) {
    moverGrupo(m, { nombre: a, viajando_hacia: b, progreso: 0.5 }, true);
    const r = trazoRuta(m), medio = puntoDelGrupo(m)!;
    let seco = 0; for (let i = 2; i < r.length - 1; i++) for (let s = 0; s <= 1; s += 0.1) if (!esAgua(r[i - 1].x + (r[i].x - r[i - 1].x) * s, r[i - 1].y + (r[i].y - r[i - 1].y) * s)) seco++;
    t(r.length > 2 && seco <= 1 && esAgua(medio.x, medio.y), `${a} → ${b}: por el agua (un roce en la esquina de una casilla, como mucho)`, `${r.length} puntos, seco ${seco}`);
  }
  const t0 = performance.now(); for (let i = 0; i < 20; i++) porAgua({ x: 1040, y: 424 }, { x: 583, y: 225 }); const ms = (performance.now() - t0) / 20;
  t(ms < 60, "y calcularlo es rápido", `${ms.toFixed(1)} ms`);
}
// ---- 5. partidas guardadas: lo que estaba repartido por el continente vuelve a la ciudad
{
  const L = (id: string, nombre: string, tipo: string, x: number, y: number) => ({ id, nombre, region: "Aldenmar", tipo, x, y, descripcion: "" });
  const m = { v: 4, posicion: "L3", rastro: ["L2", "L3"], lugares: { L1: L("L1", "Mansión alta", "otro", 1160, 392), L2: L("L2", "Lonja de Aldenmar", "otro", 1133, 430), L3: L("L3", "Torrecilla, cuartel del Cuervo", "fortaleza", 913, 430), L4: L("L4", "Callejón trasero", "camino", 1204, 575), L5: L("L5", "Salazón vieja", "camino", 1317, 476), L6: L("L6", "Camino al cuartel del Cuervo", "camino", 1065, 598), L7: L("L7", "Granja de Ode", "otro", 1105, 480), L8: L("L8", "Puerto de Aldenmar", "puerto", 975, 410), L9: L("L9", "Vieja ermita", "templo", 1000, 600) } } as unknown as EstadoMapa;
  migrarMapa(m);
  const urb = ["L1", "L2", "L3", "L4", "L5", "L6", "L8"].map((k) => m.lugares[k]);
  t(urb.every((l) => enAldenmar(l) && l.ciudad === "Aldenmar" && !esAgua(l.x, l.y)), "barrios, cuartel, lonja y salazón, en Aldenmar", urb.map((l) => `${l.x},${l.y}`).join(" "));
  t(!enAldenmar(m.lugares.L7) && !m.lugares.L7.ciudad && m.lugares.L9.x === 1000 && m.lugares.L9.y === 600, "la granja sale de la ciudad y lo que estaba bien no se toca");
  t(m.posicion === "L3" && m.rastro.join() === "L2,L3" && new Set(urb.map((l) => `${l.x},${l.y}`)).size === urb.length, "posición y rastro intactos, sin dos sitios encima");
  const foto = JSON.stringify(m); migrarMapa(m); t(JSON.stringify(m) === foto, "y no se repite");
}
t(TIPOS_LUGAR.length === 13, "los tipos de lugar son los de siempre");
console.log(`\n${ok} ok, ${mal} fallas`); if (mal) process.exit(1);
