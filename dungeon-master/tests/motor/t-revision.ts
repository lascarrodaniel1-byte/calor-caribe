// Fallos entre sistemas encontrados al revisar Segador, Fuerza mermada y nombres. Datos sintéticos; criaturas del bestiario público.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any): string => r?.contenido ?? String(r);
const d20 = (v: number) => iniciarRegistroDados(Array.from({ length: 30 }, () => ({ caras: 20, valor: v })));

function mk(o: { version?: number } = {}) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (o.version) p.reglas_fuerza = o.version;
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Nix", jugador: "Ana", raza: "Humano del Faro", clase: "Segador", nivel: nvl(12), pv_max: 60, ca: 12, dote: "Alerta", atributos: { fue: 10, des: 12, con: 14, int: 10, sab: 12, car: 18 }, inventario: ["Armadura de cuero"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Bea", raza: "Humano del Faro", clase: "Berserker de Ceniza", nivel: 5, pv_max: 60, ca: 14, atributos: { fue: 16, des: 12, con: 10, int: 10, sab: 10, car: 8 }, inventario: ["Espada larga"] });
  const nix = () => p.personajes["Nix"], aldo = () => p.personajes["Aldo"];
  return { p, E, nix, aldo };
}
const ALUD = { nombre: "Alud", descripcion: "Todo se viene abajo.", salvacion: "des", cd: 30, dano: "20d6", tipo_dano: "contundente" };

// ---- PV temporales: el daño que sobra al llegar a 0 no desaparece
{ const m = mk();
  m.E("aparecer_criatura", { nombre: "Lobo", plantilla: "Lobo de Ceniza" });
  m.nix().pv = 5; m.nix().pv_temp = 8;
  d20(1); const r = m.E("habilidad_criatura", { criatura: "Lobo", habilidad_nueva: ALUD, objetivos: ["Nix"] }); liberarDados();
  t(m.nix().pv === 0 && !m.nix().pv_temp, "20d6 contra 5 PV y 8 temporales: cae a 0 (antes se quedaba en 5)", `PV ${m.nix().pv}`);
  t(/PV temporales de Nix: absorben 8/.test(txt(r)), "el aviso dice cuánto absorben");
}
{ const m = mk();
  m.nix().pv = 3; m.nix().pv_temp = 4; m.nix().condiciones.push("hemorragia");
  m.E("avanzar_asaltos", { asaltos: 10 });
  t(m.nix().pv === 0, "hemorragia: 10 asaltos se comen los 4 temporales y los 3 PV", `PV ${m.nix().pv} temp ${m.nix().pv_temp}`);
}
{ const m = mk();
  m.nix().pv = 40; m.nix().pv_temp = 8;
  m.E("modificar_personaje", { nombre: "Nix", pv_cambio: -10 });
  t(m.nix().pv === 38 && !m.nix().pv_temp, "modificar_personaje sigue descontando los temporales una sola vez", `PV ${m.nix().pv}`);
}

// ---- PNJ con la ficha de una criatura que drena
for (const version of [0, 1]) {
  const m = mk({ version });
  m.E("iniciativa", { participantes: ["Nix", "Aldo"], pnj: [{ nombre: "La Viuda", bono_ataque: 12, ca: 12, pv: 40, criatura: "Banshee del Velo" }] });
  iniciarRegistroDados(Array.from({ length: 30 }, (_, i) => ({ caras: 20, valor: i < 2 ? 15 : 1 })));
  const r = m.E("atacar", { atacante: "La Viuda", objetivo: "Aldo", arma: "Toque marchito", dano: "1d4", tipo_dano: "necrótico" }); liberarDados();
  const drenado = m.aldo().condiciones.includes("fuerza drenada");
  if (!version) t(drenado && !!m.aldo().mermada?.drenaje, "el PNJ con ficha de Banshee drena como ella", txt(r).slice(0, 80));
  else t(!drenado, "con reglas_fuerza 1 no drena nadie");
}

// ---- nombres sin tildes
{ const m = mk();
  m.E("iniciativa", { participantes: ["Nix", "Aldo"], pnj: [{ nombre: "Tomás", bono_ataque: 3, ca: 12, pv: 20 }, { nombre: "Capitán Ruiz", bono_ataque: 3, ca: 12, pv: 20 }] });
  t(!m.E("atacar", { atacante: "Aldo", objetivo: "tomas", dano: "1d8+3" }).error, "«tomas» ataca a Tomás");
  t(!m.E("atacar", { atacante: "Aldo", objetivo: "Capitan Ruiz", dano: "1d8+3" }).error, "«Capitan Ruiz» ataca al Capitán Ruiz");
}

// ---- Siega ancha con el nombre corto del segundo enemigo, sin plano
{ const m = mk();
  m.E("aparecer_criatura", { nombre: "Lobo", plantilla: "Lobo de Ceniza" });
  m.E("aparecer_criatura", { nombre: "Ghul de las fosas" });
  m.E("iniciativa", { participantes: ["Nix", "Aldo", "Lobo", "Ghul de las fosas"] });
  m.E("guadana", { quien: "Nix", accion: "invocar" });
  m.E("invocacion", { quien: "Nix", accion: "elegir", nombre: "Siega ancha" });
  m.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Siega ancha", objetivo: "ghul" });
  t(m.nix().siega === "Ghul de las fosas", "la siega guarda el nombre completo", String(m.nix().siega));
  d20(18); const r = m.E("atacar", { atacante: "Nix", objetivo: "Lobo", arma: "Guadaña de Neter", dano: "1d10+4" }); liberarDados();
  t(/Siega ancha: el golpe sigue hasta Ghul de las fosas/.test(txt(r)) && m.nix().siega === undefined, "el golpe alcanza al segundo");
}

console.log(`\n${ok} ok, ${mal} fallas`);
