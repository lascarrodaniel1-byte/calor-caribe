// Visión en la oscuridad racial: aviso fijo en la ficha del DM (razaParaElDM), 36 m del Pez linterna, Ojos de gato del Degollador (máximo, sin acumular) y nota en pruebas a oscuras.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { razaParaElDM } from "../../src/rasgos.ts";
import { visionEnOscuridad, avisoVisionOscuridad } from "../../src/degollador_base.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { nvl } from "../../src/niveles.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const ATRS = { fue: 12, des: 14, con: 14, int: 10, sab: 14, car: 10 };
const p = nuevaPartida(); normalizarPartida(p);
const crea = (nombre: string, raza: string, o: { sub?: string; clase?: string; nivel?: number } = {}) => {
  ejecutar("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza, clase: o.clase ?? "Mercenario del Cuervo", nivel: o.nivel ?? 1, pv_max: 30, ca: 12, atributos: ATRS, inventario: ["Espada larga"], ...(o.sub ? { subespecie: o.sub } : {}) }, p);
  return p.personajes[nombre] as any;
};
const AVISO = /Ve en la oscuridad a (\d+) m.*sin desventaja de vista por noche ni por oscuridad no mágica; la oscuridad MÁGICA sí la sufre salvo Pez linterna/;
const aviso = (x: any) => avisoVisionOscuridad(x);
for (const r of ["Tritón de las Mareas", "Enano de Karak-Dûm", "Elfo Marchito", "Nacido Pálido", "Cenizo"]) {
  const x = crea("P" + r.length + r[0], r);
  const a = aviso(x);
  t(a.length === 1 && AVISO.test(a[0]) && a[0].includes(`a ${visionEnOscuridad(x)} m`) && visionEnOscuridad(x) === 18, `${r}: aviso de visión (18 m)`, a[0]?.slice(0, 40));
  t((r === "Tritón de las Mareas") === /aguas turbias/.test(a[0] ?? ""), `${r}: «aguas turbias» solo el Tritón`);
}
t(!razaParaElDM(p.personajes["P6C"] as any).some((r) => /visión en la oscuridad de 18 m/.test(r)) && razaParaElDM(p.personajes["P6C"] as any).some((r) => /Ojos de brasa/.test(r)), "Cenizo: su aviso propio ya no repite los metros");
const pez = crea("Pez", "Tritón de las Mareas", { sub: "pez_linterna" });
const orca = crea("Orca", "Tritón de las Mareas", { sub: "orca" });
t(visionEnOscuridad(pez) === 36 && /a 36 m/.test(aviso(pez)[0]), "Pez linterna: 36 m");
t(visionEnOscuridad(orca) === 18, "otra subespecie: 18 m");
const hum = crea("Hum", "Humano del Faro");
t(visionEnOscuridad(hum) === 0 && avisoVisionOscuridad(hum).length === 0 && !estadoParaDM(p).includes("- Hum: Ve en la oscuridad"), "sin visión: sin aviso");
const gatoHum = crea("Gato", "Humano del Faro", { clase: "Degollador", nivel: nvl(4) });
const gatoEnano = crea("GatoE", "Enano de Karak-Dûm", { clase: "Degollador", nivel: nvl(4) });
const gatoPez = crea("GatoP", "Tritón de las Mareas", { clase: "Degollador", nivel: nvl(4), sub: "pez_linterna" });
const gatoBajo = crea("GatoB", "Humano del Faro", { clase: "Degollador", nivel: 1 });
t(visionEnOscuridad(gatoHum) === 18, "Degollador humano con Ojos de gato: 18 m");
t(visionEnOscuridad(gatoEnano) === 36, "Degollador enano con Ojos de gato: el doble (36 m)");
t(visionEnOscuridad(gatoPez) === 36, "Degollador Pez linterna: máximo, 36 m (no 72)");
t(visionEnOscuridad(gatoBajo) === 0, "Degollador sin Ojos de gato aún: 0");
t(/Ve en la oscuridad a 18 m/.test(aviso(gatoHum)[0]), "el aviso de ficha cubre también Ojos de gato");
t(/- P8T: Ve en la oscuridad a 18 m/.test(estadoParaDM(p).replace(/- Pt:/g, "")) || /Rasgos de raza que decides[\s\S]*Ve en la oscuridad a 18 m/.test(estadoParaDM(p)), "el estado del DM trae el aviso en «Rasgos de raza»");
const prueba = (quien: string, motivo: string) => ejecutar("prueba", { quien, habilidad: "percepcion", cd: 10, motivo }, p) as any;
const tx = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
t(/Nota: Pez ve en la oscuridad a 36 m/.test(tx(prueba("Pez", "buscar en la cueva a oscuras"))), "prueba a oscuras: nota de visión");
t(!/Nota:/.test(tx(prueba("Pez", "mirar el paisaje"))), "prueba normal: sin nota");
t(!/Nota:/.test(tx(prueba("Hum", "buscar de noche"))), "sin visión: sin nota");
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
