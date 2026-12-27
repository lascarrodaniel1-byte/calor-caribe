// Medidas de Acelerar, Convertir en bestia y Silencio sagrado (docs/BALANCE.md). Uso: npx tsx tests/balance/hechizos.ts
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { HECHIZOS_NUEVOS } from "../../src/hechizos_base.ts";
import { BESTIARIO } from "../../src/bestiario.ts";

let s = 12345;
const azar = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return (x ^ (x >>> 14)) >>> 0; };
crypto.getRandomValues = ((b: Uint32Array) => { b[0] = azar(); return b; }) as typeof crypto.getRandomValues;

function mk() {
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza; delete p.reglas_dureza;
  const E = (n: string, d: object) => { const r = ejecutar(n, d as never, p); return { ...r, t: String(r.contenido) }; };
  for (const [nombre, clase] of [["Mago", "Hechicero"], ["Durin", "Mercenario del Cuervo"]]) {
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: `j${nombre}`, raza: "Humano del Faro", clase, nivel: 9, pv_max: 600, ca: 14, atributos: { fue: 16, des: 12, con: 14, int: 16, sab: 12, car: 10 }, inventario: ["Espada larga"], ...(clase === "Hechicero" ? { tipos_magia: ["mente"], linaje: "noble" } : {}) });
    if (r.error) throw new Error(r.t);
  }
  Object.assign(p.personajes["Mago"]!.magia!, { maestria: "maestro", don: true, escuelas: ["elemental", "curacion", "mente", "proteccion"], hechizos: HECHIZOS_NUEVOS.map((h) => h.nombre) });
  E("aparecer_criatura", { nombre: "Ogro", plantilla: "Ogro" });
  E("iniciativa", { participantes: ["Durin", "Mago", "Ogro"], pnj: [] });
  return { p, E };
}

const N = 600;
// Acelerar: daño de un Mercenario de nivel 9 a un Ogro en 1, 3, 5 y 10 asaltos (el último, perdido si el conjuro acaba dentro).
for (const asaltos of [3, 5, 10]) {
  const media = [false, true].map((acel) => {
    let total = 0;
    for (let i = 0; i < N; i++) {
      const { p, E } = mk();
      if (acel) E("lanzar_hechizo", { lanzador: "Mago", hechizo: "Acelerar", objetivo: "Durin" });
      for (let a = 0; a <= asaltos; a++) { // el asalto de más: el que se pierde al acabar
        if (acel && a === asaltos) E("lanzar_hechizo", { lanzador: "Mago", hechizo: "Soltar" });
        for (let k = 0; k < 3; k++) { const o = p.jefes["Ogro"]!; o.pv = o.pv_max = 10000; const antes = o.pv; E("atacar", { atacante: "Durin", objetivo: "Ogro", dano: "1d8+3" }); total += antes - p.jefes["Ogro"]!.pv; }
        E("siguiente_asalto", {});
      }
    }
    return total / N;
  });
  console.log(`Acelerar ${asaltos} asaltos + 1: sin ${media[0]!.toFixed(1)}, con ${media[1]!.toFixed(1)} (${(100 * (media[1]! / media[0]! - 1)).toFixed(0)} %)`);
}
// Convertir en bestia: a cuántos deja fuera según su salvación.
for (const nombre of ["Ogro", "Ghul", "Lobo de Ceniza"]) {
  let fuera = 0, hecho = 0;
  for (let i = 0; i < N; i++) {
    const { p, E } = mk();
    p.personajes["Mago"]!.magia!.maestria = "archimago";
    if (nombre !== "Ogro") E("aparecer_criatura", { nombre, plantilla: nombre });
    const r = E("lanzar_hechizo", { lanzador: "Mago", hechizo: "Convertir en bestia", objetivo: nombre });
    if (/ÉXITO/.test(r.t)) hecho++;
    if (/animal inofensivo/.test((p.jefes[nombre]?.condiciones ?? []).join())) fuera++;
  }
  console.log(`Convertir en bestia sobre ${nombre}: lanza ${(100 * hecho / N).toFixed(0)} %, queda fuera ${(100 * fuera / N).toFixed(0)} %`);
}
// Silencio sagrado: criaturas del bestiario a las que un silencio les quitaría algo (rasgos o habilidades de conjuro).
const conjuran = BESTIARIO.filter((c) => c.habilidades.some((h) => /conjur|hechiz|magia/i.test(`${h.nombre} ${h.descripcion}`)));
console.log(`Bestiario con habilidades que nombran magia: ${conjuran.length} de ${BESTIARIO.length}`);
