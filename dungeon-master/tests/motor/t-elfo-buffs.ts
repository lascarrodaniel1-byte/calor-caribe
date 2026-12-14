// Elfo Marchito (docs/BALANCE.md §25.2; propuesta a confirmar): Memoria larguísima (ventaja en Historia y saber del pasado; una vez por arco la capa erudito sin tirada),
// Savia marchita (resistencia al daño necrótico, sin acumular) y Disparo certero (+1 con arco y ventaja en el primer ataque a distancia de cada combate).
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { aplicarDanoAPersonaje, perfilDePersonaje, rasgosAutomaticos } from "../../src/rasgos.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { ayuda } from "../../src/ayuda.ts";
import { normalizarTipo } from "../../src/danos.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { RAZAS } from "../../src/mundo.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const dado = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));
const fijar = (...grupos: { caras: number; valor: number }[][]) => iniciarRegistroDados(grupos.flat());
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const ELFO = "Elfo Marchito";
const ATRS = { fue: 12, des: 16, con: 12, int: 14, sab: 12, car: 10 };
function mk(o: { combate?: boolean; inv?: string[] } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); delete p.reglas_armadura; /* reglas de armadura ANTIGUAS: partida empezada antes de la reforma (la reforma: t-armadura-*.ts) */ const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Elwen", jugador: "Ana", raza: ELFO, clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: o.inv ?? ["Arco largo", "Espada corta", "Flechas (20)"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Arco largo"], dote: "Terco" });
  E("aparecer_criatura", { nombre: "Lobo de Ceniza" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
  if (o.combate) E("iniciativa", { participantes: ["Elwen", "Hugo", j.nombre] });
  return { p, E, j, e: () => p.personajes.Elwen as any };
}

// ---- 1. Memoria larguísima: ventaja
{
  const m = mk();
  const pr = (q: string, h: string, motivo: string) => { fijar(dado(20, 10, 10)); const r = lanza(() => m.E("prueba", { quien: q, habilidad: h, cd: 12, motivo })); liberarDados(); return r; };
  t(/ventaja: Memoria larguísima/.test(pr("Elwen", "historia", "quién fue el rey")), "ventaja en Historia");
  t(/ventaja: Memoria larguísima/.test(pr("Elwen", "arcanos", "recordar el ritual antiguo de la Caída")), "ventaja en una prueba de saber si el motivo habla de recordar lo antiguo");
  t(!/ventaja/.test(pr("Elwen", "arcanos", "identificar el hechizo que lanza")), "no en un saber que no es del pasado");
  t(!/ventaja/.test(pr("Elwen", "percepcion", "recordar algo")), "no en una habilidad que no es de saber");
  t(!/ventaja/.test(pr("Hugo", "historia", "quién fue el rey")), "no en otra raza");
}

// ---- 2. Memoria larguísima: una vez por arco
{
  const m = mk();
  const r1 = lanza(() => m.E("saber", { accion: "memoria", tema: "Juez Sin Ojos", quien: "Elwen" }));
  t(!/ERROR/.test(r1) && /Memoria larguísima/.test(r1) && /Primer Inquisidor/.test(r1) && /archivos/i.test(r1), "una pista erudita sin tirada", r1.slice(0, 120));
  t(/ERROR/.test(lanza(() => m.E("saber", { accion: "memoria", tema: "Ysolde", quien: "Elwen" }))), "solo una vez por arco");
  t(/ERROR/.test(lanza(() => m.E("saber", { accion: "memoria", tema: "Ysolde", quien: "Hugo" }))), "solo el Elfo Marchito");
  t(typeof m.e().erudito_arco === "string", "se anota en el personaje");
  m.E("trama", { arco: "Los lobos", accion: "abrir" });
  const antes = m.e().erudito_arco;
  m.p.trama.cerrados = [...(m.p.trama.cerrados ?? []), { nombre: "Los lobos", desenlace: "cerrado" }];
  const r2 = lanza(() => m.E("saber", { accion: "memoria", tema: "Ysolde", quien: "Elwen" }));
  t(!/ERROR/.test(r2) && m.e().erudito_arco !== antes, "al cerrarse el arco, vuelve a poder usarla", r2.slice(0, 80));
  const q = mk(); delete (q.p.personajes.Elwen as any).erudito_arco;
  t(!/ERROR/.test(lanza(() => q.E("saber", { accion: "memoria", tema: "Juez", quien: "Ana" }))), "también por el nombre del jugador, y una partida sin el campo funciona");
}

// ---- 3. Savia marchita
{
  const m = mk();
  const r = aplicarDanoAPersonaje(m.e(), 10, normalizarTipo("necrótico"));
  t(r.final === 5 && r.detalle.some((x) => /Savia marchita/.test(x)), "resiste el daño necrótico (mitad) con el aviso", r.detalle.join("; "));
  t(aplicarDanoAPersonaje(m.e(), 10, normalizarTipo("fuego")).final === 10, "no resiste otros tipos");
  t(aplicarDanoAPersonaje(m.p.personajes.Hugo, 10, normalizarTipo("necrótico")).final === 10, "los demás no");
  m.e().inventario.push("Cota de mallas de los vivos [O1]");
  t(aplicarDanoAPersonaje(m.e(), 10, normalizarTipo("necrótico")).final === 5, "con otra resistencia al necrótico no se acumula (sigue la mitad)");
  t(perfilDePersonaje(m.e()).resiste.filter((x) => x.tipo === "necrótico").length >= 1, "es un dato del perfil con tipo canónico");
  const mod = lanza(() => m.E("modificar_personaje", { nombre: "Elwen", pv_cambio: -10, tipo_dano: "necrótico", sin_estado: true }));
  t(m.e().pv === 35 && /necr/.test(mod), "modificar_personaje con tipo necrótico: 10 → 5", `${m.e().pv}`);
}

// ---- 4. Disparo certero
{
  const tira = (m: any, quien: string, extra: object = {}) => { fijar(dado(20, 10, 10, 10, 18, 5, 5)); const r = lanza(() => m.E("atacar", { atacante: quien, objetivo: m.j.nombre, arma: "Arco largo", a_distancia: true, dano: "1d8+3", ca: 14, ...extra })); liberarDados(); return r; };
  const m = mk({ combate: true });
  const a1 = tira(m, "Elwen"), h1 = tira(m, "Hugo"); m.E("siguiente_asalto", {}); const a2 = tira(m, "Elwen");
  t(/Disparo certero \+1/.test(a1) && /ventaja: Disparo certero/.test(a1), "primer ataque con arco: +1 y ventaja", a1.slice(0, 160));
  t(/Disparo certero \+1/.test(a2) && !/ventaja: Disparo certero/.test(a2), "el segundo ataque conserva el +1 pero no la ventaja");
  t(!/Disparo certero/.test(h1), "otra raza: nada");
  // sin arco (arma arrojadiza a distancia): ventaja en el primero, sin +1
  const m2 = mk({ combate: true, inv: ["Hacha de mano"] });
  const b1 = tira(m2, "Elwen", { arma: "Hacha de mano" });
  t(/ventaja: Disparo certero/.test(b1) && !/Disparo certero \+1/.test(b1), "un ataque a distancia sin arco: ventaja la primera vez, sin +1");
  // cuerpo a cuerpo: nada
  const m3 = mk({ combate: true });
  fijar(dado(20, 10, 10, 10)); const c1 = lanza(() => m3.E("atacar", { atacante: "Elwen", objetivo: m3.j.nombre, arma: "Espada corta", dano: "1d6+3", ca: 14 })); liberarDados();
  t(!/Disparo certero/.test(c1) && !(m3.p.combate!.certero ?? []).length, "el cuerpo a cuerpo no gasta la ventaja");
  // se limpia al terminar el combate y vuelve en el siguiente
  t((m.p.combate!.certero ?? []).includes("Elwen"), "el estado vive en el combate");
  m.E("terminar_combate", {});
  t(!m.p.combate, "terminar_combate lo limpia con el combate");
  m.E("iniciativa", { participantes: ["Elwen", m.j.nombre] });
  t(/ventaja: Disparo certero/.test(tira(m, "Elwen")), "en el combate siguiente vuelve la ventaja");
}

// ---- 5. Ficha, ayuda, partida antigua
{
  const m = mk();
  const auto = rasgosAutomaticos(m.e()).join(" | ");
  t(/Memoria larguísima/.test(auto) && /Savia marchita/.test(auto) && /Disparo certero/.test(auto), "rasgos automáticos del DM");
  t(/Memoria larguísima/.test(estadoParaDM(m.p)), "el estado del DM los trae");
  const rz = RAZAS.find((r) => r.nombre === ELFO)!.rasgos.join("|");
  t(/Memoria larguísima/.test(rz) && /Savia marchita/.test(rz) && /Disparo certero/.test(rz), "descripción de la raza");
  t(/Savia marchita/.test(ayuda(m.p, "Elwen", "raza", ELFO).cuerpo.join(" ")), "ayuda de la raza");
  const vieja = JSON.parse(JSON.stringify(m.p)); normalizarPartida(vieja);
  t(vieja.personajes.Elwen.erudito_arco === undefined && !vieja.combate, "partida antigua sin los campos nuevos intacta");
}
console.log(`${ok} ok, ${mal} fallas`);
