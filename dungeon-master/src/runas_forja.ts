// Acción `grabar_runa` del Enano de Karak-Dûm (datos y reglas en runas_forja_base.ts; BALANCE §25). Cobra 1 hora de reloj y 1 «Mena de hierro»; no se graba en combate.
import type { Partida, Personaje } from "./estado.js";
import { reconocerArma } from "./armadura.js";
import { gastarUnidad } from "./sustento.js";
import { avanzarSiHay } from "./espacio.js";
import { buscarRuna, esObjetoArmadura, HORAS_RUNA, limpiaNombre, MATERIAL_RUNA, runasActivas, runasMax, RUNAS_FORJA, NIVEL_RUNA_1, type RunaGrabada } from "./runas_forja_base.js";
import { nvl } from "./niveles.js";
import { grabarRunaHaema } from "./runas_haema.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
export function grabarRuna(partida: Partida, d: { quien: string; objeto?: string; runa?: string; region?: string; accion?: "grabar" | "quitar" | "ver" }): string {
  const n = norm(d.quien);
  const p: Personaje | undefined = Object.values(partida.personajes).find((x) => norm(x.nombre) === n || (x.jugador && norm(x.jugador) === n));
  if (!p) throw new Error(`No hay ningún personaje llamado «${d.quien}».`);
  if (p.clase === "Flagelante" && !(p.raza === "Enano de Karak-Dûm" && (d.objeto || ["fuego", "frio", "rayo", "piedra"].includes(norm(d.runa ?? ""))))) return grabarRunaHaema(partida, p, d); // runas de Haema (tatuajes): runas_haema.ts
  if (p.raza !== "Enano de Karak-Dûm") throw new Error(`Solo el Enano de Karak-Dûm graba runas de forja y el Flagelante, runas de Haema; ${p.nombre} es ${p.raza} ${p.clase}.`);
  if (p.nivel < nvl(NIVEL_RUNA_1)) throw new Error(`${p.nombre} aún no sabe grabar runas de forja: llegan en el nivel ${nvl(NIVEL_RUNA_1)} (tiene el ${p.nivel}).`);
  const activas = runasActivas(p);
  const max = runasMax(p.nivel);
  if (d.accion === "ver" || (!d.objeto && !d.runa)) return `${p.nombre}: ${activas.length}/${max} runas activas${activas.length ? ` — ${activas.map((x) => `${buscarRuna(x.runa)?.nombre} en ${x.objeto} (${x.arma ? "arma" : "armadura"})`).join("; ")}` : ""}. Runas: ${RUNAS_FORJA.map((r) => `${r.id} (${r.tipo})`).join(", ")}. Grabar cuesta ${HORAS_RUNA} h y 1 «${MATERIAL_RUNA}».`;
  if (!d.objeto) throw new Error("Di en qué objeto (arma o armadura del inventario).");
  const obj = norm(d.objeto).replace(/\[o\d+\]/g, "").trim();
  if (d.accion === "quitar") {
    const i = (p.runas_forja ?? []).findIndex((r) => r.objeto.includes(obj) || obj.includes(r.objeto));
    if (i < 0) throw new Error(`${p.nombre} no tiene ninguna runa en «${d.objeto}».`);
    const [q] = p.runas_forja!.splice(i, 1);
    if (!p.runas_forja!.length) delete p.runas_forja;
    return `${p.nombre} borra la runa de ${q.objeto}: queda un hueco libre (${runasActivas(p).length}/${max}).`;
  }
  if (partida.combate) throw new Error("No se graba una runa en pleno combate: hace falta 1 hora de trabajo.");
  const r = buscarRuna(d.runa);
  if (!r) throw new Error(`Runa desconocida: elige ${RUNAS_FORJA.map((x) => x.id).join(", ")}.`);
  const item = p.inventario.find((x) => limpiaNombre(x).includes(obj) || obj.includes(limpiaNombre(x)));
  if (!item) throw new Error(`${p.nombre} no lleva «${d.objeto}» en el inventario.`);
  const arma = !!reconocerArma(item) && !esObjetoArmadura(item);
  if (!arma && !esObjetoArmadura(item)) throw new Error(`«${item}» no es un arma ni una armadura reconocibles: solo se graba en armas y armaduras.`);
  if (!arma && !r.protege) throw new Error(`La ${r.nombre.toLowerCase()} no protege una armadura: elige fuego, frío o rayo.`);
  const nombre = limpiaNombre(item);
  if ((p.runas_forja ?? []).some((x) => x.objeto === nombre)) throw new Error(`«${item}» ya lleva una runa: quítala antes (accion: quitar).`);
  if (activas.length >= max) throw new Error(`${p.nombre} ya tiene ${activas.length}/${max} runas activas: quita una (accion: quitar) antes de grabar otra.`);
  if (!gastarUnidad(p, new RegExp(MATERIAL_RUNA.toLowerCase().replace(/[()]/g, ""), "i"))) throw new Error(`Falta material: grabar una runa gasta 1 «${MATERIAL_RUNA}» (4 po, abunda en Karak-Dûm).`);
  (p.runas_forja ??= []).push({ objeto: nombre, runa: r.id, arma } as RunaGrabada);
  avanzarSiHay(partida, HORAS_RUNA * 3600);
  return `${p.nombre} graba la ${r.nombre.toLowerCase()} en ${item} (${HORAS_RUNA} h de forja, gasta 1 ${MATERIAL_RUNA}). ${arma ? `Cada golpe con esa arma suma +1d4 de ${r.tipo}${r.id === "piedra" ? " (derribo posible)" : ` y puede dejar ${r.estado.split(" (")[0]}`}; solo un dado extra por golpe.` : `Protección leve contra ${r.protege}: −2 por golpe y ventaja en la salvación del estado.`} Runas activas: ${activas.length + 1}/${max}.`;
}
