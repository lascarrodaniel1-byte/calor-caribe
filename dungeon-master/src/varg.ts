// Mordisco con hemorragia del Varg (docs/RAZAS.md, BALANCE §42; solo con `reglas_razas`): si el Mordisco impacta y hiere, el objetivo con sangre hace salvación de CON contra
// 8 + competencia + mod. FUE o queda con el estado «hemorragia» de siempre (−1 PV por asalto; lo cuentan `pasarAsaltoEstados` y `sangrarEnemigos`).
import type { Partida } from "./estado.js";
import { condsDe, localizar, type DatosAtaque, type ResultadoAtaque } from "./combate.js";
import { salvar } from "./estados.js";
import { esHemorragia, iniciarHemorragia } from "./heridas.js";
import { competencia, mod, valor } from "./reglas.js";
import { conSangre, sangreViva } from "./runas_haema_base.js";
import { ARMA_MORDISCO_VARG, RAZA_VARG, reglasRazasNuevas } from "./razas_reglas.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/** Tras un Mordisco del Varg que hiere: la salvación de CON del objetivo y, si falla, la hemorragia. Devuelve las líneas para el DM ("" si no aplica). */
export function mordiscoSangrante(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): string {
  if (!ARMA_MORDISCO_VARG.test(norm(e.arma ?? "")) || e.a_distancia) return "";
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p || p.raza !== RAZA_VARG || !reglasRazasNuevas(p)) return "";
  if (!((r.dano ?? 0) > 0) || (r.resultado !== "impacto" && r.resultado !== "critico")) return "";
  let c: ReturnType<typeof localizar>;
  try { c = localizar(partida, e.objetivo); } catch { return ""; }
  if (c.nombre === p.nombre || !conSangre(c)) return "";
  if (condsDe(c).some(esHemorragia)) return `🩸 ${c.nombre} ya sangra: el Mordisco no abre otra hemorragia.`;
  if (!sangreViva(c)) return "";
  const cd = 8 + competencia(p) + mod(valor(p, "fue"));
  const s = salvar(c, "con", cd, { contra: "hemorragia" });
  if (s.exito) return `🐺 Mordisco de ${p.nombre}: ${c.nombre} aguanta la mordedura (${s.texto}); no sangra.`;
  const causa = `mordisco de ${p.nombre}`;
  if (c.tipo === "pj") { const h = iniciarHemorragia(c.p, causa); return `🐺 Mordisco de ${p.nombre}: ${c.nombre} falla ${s.texto}.${h ? `\n${h}` : ""}`; }
  condsDe(c).push(`hemorragia (${causa})`);
  return `🐺 Mordisco de ${p.nombre}: ${c.nombre} falla ${s.texto}.\n🩸 ${c.nombre} sangra: hemorragia, 1 PV por asalto hasta que acabe el combate o la detengan.`;
}
