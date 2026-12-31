// Repaso de una partida real: un arco 179 turnos en el nudo (el recordatorio no bastaba) y la amenaza clavada a 6/6. Datos inventados.
import { ejecutar } from "../../src/herramientas.js";
import { nuevaPartida, type Partida } from "../../src/estado.js";
import { contarTurno, GIRO_FINAL, NUDO_MAXIMO, textoTrama, tramaVacia } from "../../src/narrativa.js";
import { pistasDeRepaso } from "../../src/repaso.js";
import { pistasFuertes } from "../../src/ahorro.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const haz = (p: Partida, d: unknown) => { const r = ejecutar("trama", d, p); if (r.error) throw new Error(r.contenido); return r; };
const N = "Las deudas";
const mesa = (turnos: number, nueva = true) => {
  const p = nuevaPartida();
  if (nueva) p.reglas_ataduras = 1 as never; else delete p.reglas_ataduras;
  p.trama = { ...tramaVacia(), objetivo: "Dar con el usurero", paso: "Ir al molino", amenaza: "El usurero compra las casas de la aldea", hilos: [N], arcos: [{ nombre: N, premisa: "Alguien compra deudas", fase: "nudo", hito: "Queman el molino", pnjs: [], turnos, turnos_fase: turnos }] };
  return p;
};
const arco = (p: Partida) => p.trama!.arcos![0]!;
const pistas = (p: Partida) => pistasFuertes(pistasDeRepaso(p, { texto: "Hablan.", llamadas: [] })).join("\n");

// 1. El giro tardío ya es el desenlace
{
  const p = mesa(GIRO_FINAL - 1); haz(p, { avanzar_arco: N, hito: "El notario confiesa" });
  t(arco(p).fase === "nudo", "a tiempo, un giro sigue en el nudo");
  const q = mesa(GIRO_FINAL); const r = haz(q, { avanzar_arco: N, hito: "El notario confiesa" });
  t(arco(q).fase === "desenlace" && arco(q).turnos_fase === 0 && /Arco al desenlace/.test(r.aviso ?? ""), "pasado de largo, lo lleva al desenlace y la mesa lo ve", r.aviso ?? "");
  const v = mesa(90, false); haz(v, { avanzar_arco: N, hito: "El notario confiesa" });
  t(arco(v).fase === "nudo", "una partida antigua no cambia");
}
// 2. Sin giros: lo pasa el programa, fuera de combate
{
  const p = mesa(NUDO_MAXIMO - 2);
  t(contarTurno(p).length === 0 && arco(p).fase === "nudo", "aún no");
  p.combate = { orden: [], pnj: {}, ronda: 1 } as never;
  t(contarTurno(p).length === 0 && arco(p).fase === "nudo", "en plena pelea, tampoco");
  delete p.combate; const a = contarTurno(p);
  t(a.join() === `📖 Arco al desenlace: ${N}` && arco(p).fase === "desenlace" && arco(p).turnos_fase === 0 && arco(p).hito === "Queman el molino", "acabada la pelea, pasa", a.join());
  t(contarTurno(p).length === 0, "una sola vez");
  t(/DESENLACE .*nada de eslabones/.test(textoTrama(p.trama!, true)) && !/nada de eslabones/.test(textoTrama(p.trama!)), "y el DM sabe qué toca");
  const v = mesa(150, false); t(contarTurno(v).length === 0 && arco(v).fase === "nudo", "una partida antigua no cambia");
}
// 3. El recordatorio deja de ser un «si acaso»
{
  t(/si ya se encamina/.test(pistas(mesa(7))), "al principio, pregunta", pistas(mesa(7)));
  t(/eso ya es el desenlace/.test(pistas(mesa(22))), "pasado de largo, lo dice claro", pistas(mesa(22)));
  t(/basta de intermediarios/.test(textoTrama(mesa(22).trama!, true)), "también al narrar");
}
// 4. La amenaza a 6/6
{
  const p = mesa(1); haz(p, { avanzar_amenaza: 6 });
  t(p.trama!.reloj === 6 && /GOLPEA: que ocurra/.test(textoTrama(p.trama!, true)), "a 6 golpea");
  for (let i = 0; i < 5; i++) contarTurno(p);
  t(/^La amenaza lleva 5 turnos a 6\/6/m.test(pistas(p)), "si se queda ahí, el repaso pide la siguiente", pistas(p));
  const q = structuredClone(p);
  haz(p, { amenaza: "El usurero huye con la caja al anochecer" });
  t(p.trama!.reloj === 0 && !p.trama!.seis_turnos, "la nueva empieza de cero");
  haz(q, { avanzar_amenaza: 1 }); t(q.trama!.reloj === 1, "y si solo avanza, el reloj vuelve a empezar", String(q.trama!.reloj));
  const v = mesa(1, false); v.trama!.reloj = 6; contarTurno(v); haz(v, { avanzar_amenaza: 1 }); t(v.trama!.reloj === 6, "partida antigua: como siempre");
}
console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
