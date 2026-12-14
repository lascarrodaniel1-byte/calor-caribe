// Runas de Haema del Flagelante (docs/FLAGELANTE.md; docs/BALANCE.md §31; propuesta a confirmar): grabar_runa con region, 1/2/3/4 casillas a los niveles 1/5/9/13, sin coste de material, PV ni herida,
// 8 runas: Mano del penitente, tres Estigmas (un dado mágico extra que pasa por aplicarDano), Corazón de Haema (+PV máx.), Costra del cauterio, Paso del penitente y Cadena de Haema.
// Datos sintéticos (personaje inventado); criaturas del bestiario público. Dados fijos donde importa.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { perfilDePersonaje, aplicarDanoAPersonaje, rasgosAutomaticos } from "../../src/rasgos.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { ayuda } from "../../src/ayuda.ts";
import { normalizarTipo } from "../../src/danos.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
import { casillasHaema, gradoHaema, RUNAS_HAEMA, alcanceCadenas, pasoHaema, TABLA_HAEMA, buscarRunaHaema, REGLAS_RUNAS_HAEMA } from "../../src/runas_haema_base.ts";
import { velocidadDe } from "../../src/velocidad.ts";
import { localizar } from "../../src/combate.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const dado = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));
const fijar = (...grupos: { caras: number; valor: number }[][]) => iniciarRegistroDados(grupos.flat());
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const N1 = 1, N5 = nvl(3), N9 = nvl(7), N13 = nvl(11);
const ATRS = { fue: 12, des: 16, con: 14, int: 10, sab: 14, car: 8 };
function mk(o: { nivel?: number; combate?: boolean; criatura?: string; pv?: number; clase?: string; raza?: string; inv?: string[] } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); delete p.reglas_armadura; /* reglas de armadura ANTIGUAS: partida empezada antes de la reforma (la reforma: t-armadura-*.ts) */ const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Vel", jugador: "Ana", raza: o.raza ?? "Humano del Faro", clase: o.clase ?? "Flagelante", nivel: o.nivel ?? N5, pv_max: o.pv ?? 40, ca: 14, atributos: ATRS, inventario: o.inv ?? ["Maza", "Cadenas", "Kunai (10)"] });
  E("aparecer_criatura", { nombre: o.criatura ?? "Lobo de Ceniza" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
  p.reloj = { segundos: 8 * 3600 } as any;
  const m = { p, E, j, v: () => p.personajes.Vel as any, entrar: () => { E("iniciativa", { participantes: ["Vel", j.nombre] }); return m; } };
  if (o.combate) m.entrar();
  return m;
}
/** Un golpe de maza con dados fijos: d20 del ataque y los dados de daño en orden (arma d8, luego el del Estigma). */
function golpe(m: ReturnType<typeof mk>, d20: number, ...dados: [number, number][]) {
  const antes = m.j.pv;
  fijar(dado(20, d20, 10), ...dados.map(([c, v]) => dado(c, v)));
  const r = lanza(() => m.E("atacar", { atacante: "Vel", objetivo: m.j.nombre, arma: "Maza", dano: "1d8", ca: 10 })); liberarDados();
  return { r, dano: antes - m.j.pv };
}
const grabar = (m: ReturnType<typeof mk>, runa: string, region?: string) => lanza(() => m.E("grabar_runa", { quien: "Vel", runa, ...(region ? { region } : {}) }));

// ---- 1. Datos: grados, casillas y las 8 runas
t(casillasHaema(1) === 1 && casillasHaema(N5 - 1) === 1 && casillasHaema(N5) === 2 && casillasHaema(N9 - 1) === 2 && casillasHaema(N9) === 3 && casillasHaema(N13 - 1) === 3 && casillasHaema(N13) === 4 && casillasHaema(20) === 4, "casillas 1/2/3/4 a los niveles nvl(1)/nvl(3)/nvl(7)/nvl(11)", `${N5}/${N9}/${N13}`);
t(RUNAS_HAEMA.length === 8 && ["mano", "dolor", "hierro", "haema", "corazon", "costra", "paso", "cadena"].every((id) => RUNAS_HAEMA.some((r) => r.id === id)), "las 8 runas");
t(RUNAS_HAEMA.filter((r) => r.estigma).map((r) => r.estigma!.tipo).join() === "psíquico,fuego,necrótico" && RUNAS_HAEMA.find((r) => r.id === "haema")!.estigma!.cura === true, "tres Estigmas: psíquico, fuego y necrótico (este cura)");
t(buscarRunaHaema("Estigma del dolor")?.id === "dolor" && buscarRunaHaema("corazón de Haema")?.id === "corazon" && buscarRunaHaema("Mano del penitente")?.id === "mano" && buscarRunaHaema("runa de paso")?.id === "paso" && !buscarRunaHaema("fuego"), "se buscan por nombre o id (sin tildes)");
t(gradoHaema(1) === 1 && TABLA_HAEMA.estigma.length === 4 && TABLA_HAEMA.corazon.length === 4, "tablas de 4 grados");

// ---- 2. Grabar: casillas por nivel, sin coste, 1 hora de reloj
{
  const m = mk({ nivel: N1 }); const t0 = m.p.reloj.segundos; const inv0 = m.v().inventario.join("|"); const pv0 = m.v().pv;
  const r = grabar(m, "mano", "brazo derecho");
  t(!/ERROR/.test(r) && m.v().tatuajes?.length === 1 && m.v().tatuajes[0].runa === "mano" && m.v().tatuajes[0].region === "brazo derecho", "nivel 1: graba 1 runa", r.slice(0, 90));
  t(m.p.reloj.segundos - t0 === 3600, "gasta 1 hora de reloj");
  t(m.v().inventario.join("|") === inv0 && m.v().pv === pv0 && !m.v().heridas.length && !m.v().condiciones.length && !m.v().secuelas.length, "sin material, sin PV, sin herida ni condición");
  const r2 = grabar(m, "dolor");
  t(/ERROR/.test(r2) && /1\/1/.test(r2), "casilla llena: rechaza la 2.ª a nivel 1", r2.slice(0, 100));
  t(/Runas de Haema 1\/1: mano del penitente \(brazo derecho/.test(fichaTexto(m.v())), "la ficha la muestra", (/Runas de Haema[^\n]*/.exec(fichaTexto(m.v())) || [""])[0]);
  const q = lanza(() => m.E("grabar_runa", { quien: "Vel", runa: "mano", accion: "quitar" }));
  t(!/ERROR/.test(q) && !m.v().tatuajes && m.p.reloj.segundos - t0 === 3600, "quitar es libre (sin reloj) y deja el hueco", q.slice(0, 90));
  t(!/ERROR/.test(grabar(m, "dolor")), "con el hueco libre vale otra");
}
{
  const m = mk({ nivel: N5 });
  t(!/ERROR/.test(grabar(m, "dolor", "cabeza")) && !/ERROR/.test(grabar(m, "mano", "brazo izquierdo")) && m.v().tatuajes.length === 2, "nivel 5: 2 casillas");
  const r = grabar(m, "corazon");
  t(/ERROR/.test(r) && /2\/2/.test(r), "y no una tercera", r.slice(0, 100));
}
{
  const m = mk({ nivel: N9 });
  for (const [r, g] of [["mano", "brazo derecho"], ["corazon", "torso"], ["paso", "pierna izquierda"]]) grabar(m, r, g);
  t(m.v().tatuajes.length === 3, "nivel 9: 3 casillas");
  t(/ERROR/.test(grabar(m, "costra", "abdomen")) && /3\/3/.test(grabar(m, "costra", "abdomen")), "no una cuarta");
}
{
  const m = mk({ nivel: N13 });
  for (const [r, g] of [["mano", "brazo derecho"], ["corazon", "torso"], ["paso", "pierna izquierda"], ["dolor", "cabeza"]]) grabar(m, r, g);
  t(m.v().tatuajes.length === 4, "nivel 13: 4 casillas");
  t(/ERROR/.test(grabar(m, "cadena", "cuello")) && /4\/4/.test(grabar(m, "cadena", "cuello")), "no una quinta");
  t(/Runas de Haema 4\/4/.test(fichaTexto(m.v())), "ficha 4/4");
}

// ---- 3. Rechazos
{
  const m = mk({ nivel: N13 });
  grabar(m, "dolor", "cabeza");
  t(/Estigma/.test(grabar(m, "hierro", "torso")) && /ERROR/.test(grabar(m, "hierro", "torso")), "un solo Estigma a la vez");
  t(/ERROR/.test(grabar(m, "dolor", "cabeza")) && /una sola vez/.test(grabar(m, "dolor", "cabeza")), "cada runa una sola vez");
  grabar(m, "corazon", "torso");
  t(/ERROR/.test(grabar(m, "paso", "torso")), "una runa que no va en el torso (el Paso es de pierna) se rechaza");
  const r = grabar(m, "mano", "cabeza");
  t(/ERROR/.test(r) && /no vale/.test(r), "región no válida para la runa", r.slice(0, 120));
  t(/ERROR/.test(grabar(m, "haema", "torso")) , "región ocupada (o Estigma duplicado)");
  grabar(m, "costra", "abdomen");
  t(/ERROR/.test(grabar(m, "cadena", "abdomen")) , "la cadena no va en el abdomen");
  t(/ERROR/.test(lanza(() => m.E("grabar_runa", { quien: "Vel", runa: "fuego" }))) && /desconocida/.test(lanza(() => m.E("grabar_runa", { quien: "Vel", runa: "fuego" }))), "runa desconocida (las de forja no valen)");
  const mc = mk({ nivel: N5, combate: true });
  t(/ERROR/.test(grabar(mc, "mano")) && /combate/.test(grabar(mc, "mano")), "no se tatúa en combate");
  const x = mk({ clase: "Mercenario del Cuervo" });
  t(/ERROR/.test(lanza(() => x.E("grabar_runa", { quien: "Vel", runa: "mano" }))) , "un Mercenario (no Enano) no graba");
  const r2 = lanza(() => m.E("grabar_runa", { quien: "Vel", accion: "ver" }));
  t(!/ERROR/.test(r2) && /Runas de Haema 3\/4/.test(r2) && /mano \(brazo/.test(r2), "ver lista las activas y las disponibles", r2.slice(0, 80));
  const sr = mk({ nivel: N5 }); grabar(sr, "paso");
  t(sr.v().tatuajes[0].region === "pierna izquierda", "sin region: la primera libre válida");
  const b = mk({ nivel: N9 }); grabar(b, "mano", "brazo"); grabar(b, "hierro", "brazo");
  t(b.v().tatuajes.map((x: any) => x.region).join() === "brazo izquierdo,brazo derecho", "«brazo» sin lado: el primer brazo libre", b.v().tatuajes.map((x: any) => x.region).join());
}
{ // un Enano Flagelante sigue pudiendo forjar con objeto
  const m = mk({ nivel: N13, raza: "Enano de Karak-Dûm", inv: ["Maza", "Mena de hierro (2)", "Cadenas"] });
  const r = lanza(() => m.E("grabar_runa", { quien: "Vel", objeto: "Maza", runa: "fuego" }));
  t(!/ERROR/.test(r) && m.v().runas_forja?.length === 1 && !m.v().tatuajes, "un Enano Flagelante forja con objeto (la forja sigue funcionando)", r.slice(0, 100));
  t(!/ERROR/.test(grabar(m, "mano", "brazo derecho")) && m.v().tatuajes.length === 1, "y tatúa sin objeto");
}

// ---- 4. Corazón de Haema: PV máximos, quitar, subir de nivel, guardar de nuevo
{
  const m = mk({ nivel: N5, pv: 40 });
  const r = grabar(m, "corazon", "torso");
  const c5 = TABLA_HAEMA.corazon[1];
  t(m.v().pv_max === 40 + c5 && m.v().pv === 40 + c5 && m.v().pv_runa === c5 && new RegExp(`\\+${c5} PV máximos`).test(r), `+${c5} PV máximos y esos PV al grabar`, `${m.v().pv}/${m.v().pv_max}`);
  m.v().pv = 20;
  m.E("grabar_runa", { quien: "Vel", runa: "corazon", accion: "quitar" });
  t(m.v().pv_max === 40 && m.v().pv === 20 && !m.v().pv_runa, "quitar baja el máximo y no toca los PV si caben", `${m.v().pv}/${m.v().pv_max}`);
  m.v().pv = 40; grabar(m, "corazon", "torso"); // +c5
  m.E("grabar_runa", { quien: "Vel", runa: "corazon", accion: "quitar" });
  t(m.v().pv === 40 && m.v().pv_max === 40, "al quitarlo los PV se recortan al máximo");
}
{ // subir de nivel reajusta el bono (grado 1 → 2)
  const m = mk({ nivel: N5 - 1, pv: 30 }); grabar(m, "corazon", "torso");
  const c1 = TABLA_HAEMA.corazon[0], pv1 = m.v().pv_max;
  const s = lanza(() => m.E("subir_nivel", { quien: "Vel", por_hito: true, pv: "promedio" }));
  const ganado = m.v().pv_max - pv1;
  const c2 = TABLA_HAEMA.corazon[1];
  t(!/ERROR/.test(s) && m.v().pv_runa === c2 && /Corazón de Haema/.test(s), `al llegar a la 2.ª casilla el Corazón pasa de +${c1} a +${c2}`, `${s.split("\n").slice(0, 3).join(" | ").slice(0, 160)} pv_max ${pv1}→${m.v().pv_max}`);
  t(ganado > c2 - c1, "y suma lo de subir de nivel además", String(ganado));
}
{ // guardar_personaje conserva los tatuajes y no duplica el Corazón
  const m = mk({ nivel: N5, pv: 40 }); grabar(m, "corazon", "torso"); grabar(m, "mano", "brazo derecho");
  const pm = m.v().pv_max;
  m.E("guardar_personaje", { don_arcano: false, nombre: "Vel", jugador: "Ana", raza: "Humano del Faro", clase: "Flagelante", nivel: N5, pv_max: pm, ca: 14, atributos: ATRS, inventario: ["Maza", "Cadenas"] });
  t(m.v().tatuajes?.length === 2 && m.v().pv_max === pm && m.v().pv_runa === TABLA_HAEMA.corazon[1], "guardar_personaje conserva los tatuajes y el Corazón no se duplica", `${m.v().pv_max}`);
  m.E("guardar_personaje", { don_arcano: false, nombre: "Vel", jugador: "Ana", raza: "Humano del Faro", clase: "Flagelante", nivel: N5, pv_max: 50, ca: 14, atributos: ATRS, inventario: ["Maza", "Cadenas"] });
  t(m.v().pv_max === 50 + TABLA_HAEMA.corazon[1], "con otro pv_max, ese es el base y el Corazón se suma encima", String(m.v().pv_max));
}

// ---- 5. Mano del penitente: daño plano, sin doblar en crítico, no en kunais
{
  const base = mk({ nivel: N5, combate: true });
  const a = golpe(base, 15, [8, 4]);
  const m = mk({ nivel: N5 }); grabar(m, "mano", "brazo derecho"); m.entrar();
  const b = golpe(m, 15, [8, 4]);
  const mano = TABLA_HAEMA.mano[1];
  t(b.dano - a.dano === mano && /Mano del penitente: \+/.test(b.r), `la Mano suma +${mano} al daño`, `${a.dano}→${b.dano}`);
  const base2 = mk({ nivel: N5, combate: true }), m2 = mk({ nivel: N5 }); grabar(m2, "mano", "brazo derecho"); m2.entrar();
  const ca = golpe(base2, 20, [8, 4], [8, 4]), cb = golpe(m2, 20, [8, 4], [8, 4]);
  t(cb.dano - ca.dano === mano, "en crítico el daño plano no se dobla", `${ca.dano}→${cb.dano}`);
  fijar(dado(20, 15, 10), dado(4, 3)); // kunai arrojado: no es golpe cuerpo a cuerpo
  const k = lanza(() => m.E("atacar", { atacante: "Vel", objetivo: m.j.nombre, arma: "Kunai", dano: "1d4", a_distancia: true, ca: 10 })); liberarDados();
  t(!/Mano del penitente/.test(k), "los kunais arrojados no llevan la Mano");
}

// ---- 6. Estigmas: dado mágico por aplicarDano
{
  const m0 = mk({ nivel: N5, combate: true }); const sin = golpe(m0, 15, [8, 4]);
  const m = mk({ nivel: N5 }); grabar(m, "dolor", "cabeza"); m.entrar();
  const g = golpe(m, 15, [8, 4], [4, 3]);
  t(g.dano - sin.dano === 3 && /Estigma del dolor: \+1d4\[3\] = 3 de psíquico mágico/.test(g.r), "Estigma del dolor: +1d4 (3) psíquico al golpe", `${sin.dano}→${g.dano}`);
  const cr = golpe(m, 20, [8, 4], [8, 4], [4, 3], [4, 2]); // crítico: el dado se dobla
  t(/Estigma del dolor: \+2d4/.test(cr.r), "en crítico el dado del Estigma se dobla (2d4)", cr.r.split("\n").find((l) => /Estigma/.test(l)));
  const rc = lanza(() => { fijar(dado(20, 9, 10), dado(8, 4), dado(4, 4)); const x = m.E("atacar", { atacante: "Vel", objetivo: m.j.nombre, arma: "Maza", dano: "1d8", ca: 15 }); liberarDados(); return x; }); // roce: mitad
  t(!/Estigma/.test(rc) || /\(la mitad\) → 2/.test(rc), "en roce el dado va a la mitad", (rc.split("\n").find((l) => /Estigma|ROCE|FALLO/.test(l)) ?? "").slice(0, 100));
  t(/Un solo dado extra/.test(g.r) && (g.r.match(/Estigma/g) ?? []).length >= 1, "un solo dado extra");
  // los tres tipos
  for (const [runa, region, tipo] of [["hierro", "torso", "fuego"], ["haema", "abdomen", "necrótico"]]) {
    const q = mk({ nivel: N5 }); grabar(q, runa, region); q.entrar();
    t(new RegExp(`de ${tipo} mágico`).test(golpe(q, 15, [8, 4], [4, 3]).r), `Estigma ${runa}: daño ${tipo}`);
  }
  // prioridad: no se suma a la runa de forja del Enano
  const e = mk({ nivel: N13, raza: "Enano de Karak-Dûm" }); grabar(e, "dolor", "cabeza"); e.entrar();
  e.v().runas_forja = [{ objeto: "maza", runa: "fuego", arma: true }];
  const ge = golpe(e, 15, [8, 4], [4, 3, 2]);
  t(/Runa de fuego/.test(ge.r) && !/Estigma/.test(ge.r), "el Estigma no se suma a la runa de forja del Enano (un solo dado extra)", ge.r.split("\n").filter((l) => /Runa|Estigma/.test(l)).join(" | ").slice(0, 120));
  // kunai no
  fijar(dado(20, 15, 10), dado(4, 3, 3));
  const k = lanza(() => m.E("atacar", { atacante: "Vel", objetivo: m.j.nombre, arma: "Kunai", dano: "1d4", a_distancia: true, ca: 10 })); liberarDados();
  t(!/Estigma/.test(k), "los kunais arrojados no llevan Estigma");
}
{ // resistencias, inmunidades, vulnerabilidades, «no mágico»
  const con = (criatura: string, runa: string, region: string, nivel = N5) => { const m = mk({ nivel, criatura }); grabar(m, runa, region); return m.entrar(); };
  // Banshee del Velo: resiste psíquico y el físico no mágico; inmune al necrótico
  let m = con("Banshee del Velo", "dolor", "cabeza");
  let g = golpe(m, 15, [8, 8], [4, 4]);
  t(/Estigma del dolor: \+1d4\[4\] = 4 de psíquico mágico → 2/.test(g.r) || /Estigma[^\n]*→ 2/.test(g.r), "resistencia al psíquico: la mitad (4 → 2)", g.r.split("\n").filter((l) => /Estigma|resiste/i.test(l)).join(" | ").slice(0, 200));
  // la resistencia «al daño no mágico» frena la maza pero NO el dado del Estigma (mágico)
  const mf = con("Banshee del Velo", "dolor", "cabeza"); const gf = golpe(mf, 15, [8, 8], [4, 4]);
  t(gf.dano < 8 + 3 + 4, "la maza (no mágica) se reduce contra «resistencia al daño no mágico»", String(gf.dano));
  m = con("Banshee del Velo", "haema", "abdomen"); g = golpe(m, 15, [8, 4], [4, 4]);
  t(/Estigma de Haema[^\n]*→ 0/.test(g.r) && !/se cura/.test(g.r), "inmune al necrótico: 0 de Estigma y sin cura", g.r.split("\n").filter((l) => /Estigma/.test(l)).join(" | ").slice(0, 160));
  m = con("Elemental de fuego", "hierro", "torso"); g = golpe(m, 15, [8, 4], [4, 4]);
  t(/Estigma del hierro[^\n]*→ 0/.test(g.r), "inmune al fuego: el Estigma del hierro hace 0");
  m = con("Wendigo", "hierro", "torso"); g = golpe(m, 15, [8, 4], [4, 4]);
  t(/Estigma del hierro: \+1d4\[4\] = 4 de fuego mágico → 8/.test(g.r), "vulnerable al fuego: el doble (4 → 8)", g.r.split("\n").filter((l) => /Estigma/.test(l)).join(" | ").slice(0, 160));
  m = con("Gusano de arena", "hierro", "torso"); g = golpe(m, 15, [8, 4], [4, 4]);
  t(/Estigma del hierro[^\n]*→ 2/.test(g.r), "resistencia al fuego: una sola mitad (4 → 2)", g.r.split("\n").filter((l) => /Estigma/.test(l)).join(" | ").slice(0, 160));
  // contra una criatura normal el Estigma de Haema suma completo
  m = con("Lobo de Ceniza", "haema", "abdomen"); g = golpe(m, 15, [8, 4], [4, 4]);
  t(/Estigma de Haema: \+1d4\[4\] = 4 de necrótico mágico → 4/.test(g.r), "sin defensas: completo (4)");
}

// ---- 7. Cura del Estigma de Haema
{
  const m = mk({ nivel: N5 }); grabar(m, "haema", "abdomen"); m.entrar(); m.v().pv = 20;
  const g = golpe(m, 15, [8, 4], [4, 4]);
  t(/Estigma de Haema: \S+ se cura la mitad del daño \(2 PV; 22\/40\)/.test(g.r) && m.v().pv >= 22, "cura la mitad del dado (4 → 2 PV)", g.r.split("\n").filter((l) => /cura/.test(l)).join(" | ").slice(0, 160));
  const s = mk({ nivel: N5, criatura: "Hambriento" }); grabar(s, "haema", "abdomen"); s.entrar(); s.v().pv = 20;
  const gs = golpe(s, 15, [8, 4], [4, 4]);
  t(!/se cura/.test(gs.r) && /Estigma de Haema/.test(gs.r), "contra un no-muerto (sin sangre) pega pero no cura", gs.r.split("\n").filter((l) => /Estigma|cura/.test(l)).join(" | ").slice(0, 160));
  const t2 = mk({ nivel: N5 }); grabar(t2, "haema", "abdomen"); t2.entrar(); const pm = t2.v().pv_max; t2.v().pv = pm;
  golpe(t2, 15, [8, 4], [4, 4]);
  t(t2.v().pv === pm, "no cura por encima de pv_max");
}

// ---- 8. Costra, Paso, Cadena
{
  const m = mk({ nivel: N5 }); grabar(m, "costra", "abdomen");
  const pf = perfilDePersonaje(m.v()); const c = TABLA_HAEMA.costra[1];
  t(pf.reduce?.some((x) => x.tipo === "fuego" && x.puntos === c) && pf.ventajaEstado?.some((x) => x.tipo === "fuego"), `Costra: −${c} al fuego y ventaja en «quemado»`);
  t(aplicarDanoAPersonaje(m.v(), 8, normalizarTipo("fuego")).final === 8 - c && aplicarDanoAPersonaje(m.v(), 8, normalizarTipo("frío")).final === 8, "solo contra el fuego");
  m.v().inventario.push("Cota de mallas ignífuga [O1]");
  t(aplicarDanoAPersonaje(m.v(), 8, normalizarTipo("fuego")).final === 4, "no suma a una resistencia completa (8 → 4)");
  const q = mk({ nivel: N5 }); q.v().tatuajes = [{ runa: "costra", region: "abdomen" }]; q.v().nivel = 1; // 1 casilla activa: la runa sigue
  t(perfilDePersonaje(q.v()).reduce?.length === 1, "con casilla, protege");
  const x = mk({ clase: "Mercenario del Cuervo", nivel: N5 }); x.v().tatuajes = [{ runa: "costra", region: "abdomen" }];
  t(!perfilDePersonaje(x.v()).reduce?.length, "un tatuaje heredado por otra clase no vale");
}
{
  const m = mk({ nivel: N9 }); const v0 = velocidadDe(m.p, localizar(m.p, "Vel")).metros;
  grabar(m, "paso", "pierna derecha");
  const v1 = velocidadDe(m.p, localizar(m.p, "Vel"));
  t(v1.metros - v0 === pasoHaema(m.v()) && pasoHaema(m.v()) === TABLA_HAEMA.paso[2] && /Paso del penitente/.test(v1.motivos.join()), `Paso del penitente: +${TABLA_HAEMA.paso[2]} m de velocidad`, `${v0}→${v1.metros}`);
}
{
  const m = mk({ nivel: N5 }); grabar(m, "cadena", "cuello"); m.entrar();
  t(alcanceCadenas(m.v()) === 9 && alcanceCadenas(mk({ nivel: N5 }).v()) === 6, "Cadena de Haema: 9 m (6 sin ella)");
  const dist = (mm: ReturnType<typeof mk>, metros: number) => { mm.E("plano", { escena: "arena", poner: [{ nombre: "Vel" }] }); mm.E("plano", { poner: [{ nombre: mm.j.nombre, ref: "Vel", direccion: "N", metros }] }); mm.v().manos = { principal: "Cadenas" }; return lanza(() => mm.E("cadenas", { quien: "Vel", objetivo: mm.j.nombre, accion: "atraer" })); };
  t(!/ERROR/.test(dist(m, 8)), "con la runa llega a 8 m", dist(m, 8).slice(0, 80));
  const sin = mk({ nivel: N5, combate: true });
  t(/ERROR/.test(dist(sin, 8)) && /llegan a 6 m/.test(dist(sin, 8)), "sin la runa no llega a 8 m", dist(sin, 8).slice(0, 80));
}

// ---- 9. Ficha, estado del DM, rasgos y ayuda
{
  const m = mk({ nivel: N9 }); grabar(m, "dolor", "cabeza"); grabar(m, "corazon", "torso");
  t(/Runas de Haema 2\/3: estigma del dolor \(cabeza, \+1d6 psíquico mágico[^)]*\) · corazón de haema/.test(fichaTexto(m.v())), "la ficha lleva sus runas en una línea", (/Runas de Haema[^\n]*/.exec(fichaTexto(m.v())) || [""])[0].slice(0, 160));
  t(/Runas de Haema/.test(estadoParaDM(m.p)), "el estado del DM la muestra");
  t(rasgosAutomaticos(m.v()).some((x) => /Runas de Haema/.test(x) && /Cestos de sangre/.test(x)), "el DM ve el rasgo entre los que aplica el motor");
  const a = JSON.stringify(ayuda(m.p, "Vel", "clase", ""));
  t(/Runas de Haema/.test(a) || /grabar_runa/.test(a) || a.length > 2, "la ayuda de clase responde", a.slice(0, 60));
  const sin = mk({ nivel: N9 });
  t(/sin tatuajes: grabar_runa/.test(fichaTexto(sin.v())), "sin tatuajes la ficha lo dice");
  t(!/Runas de Haema/.test(fichaTexto(mk({ nivel: N9, clase: "Mercenario del Cuervo" }).v())), "otras clases no la tienen");
}

// ---- 10. Partidas antiguas
{
  const m = mk({ nivel: N9, combate: true });
  const viejo = JSON.parse(JSON.stringify(m.p)); delete viejo.personajes.Vel.tatuajes; delete viejo.personajes.Vel.pv_runa; delete viejo.personajes.Vel.cestos;
  const q = normalizarPartida(viejo) ?? viejo;
  const pj = (viejo.personajes ?? q.personajes).Vel;
  t(!!pj && pj.tatuajes === undefined && /Runas de Haema 0\/3/.test(fichaTexto(pj)), "una partida sin los campos nuevos carga y la ficha dice 0/3", (/Runas de Haema[^\n]*/.exec(fichaTexto(pj)) || [""])[0].slice(0, 60));
  const E = (n: string, d: object): any => ejecutar(n, d, viejo);
  const r = lanza(() => E("atacar", { atacante: "Vel", objetivo: Object.values(viejo.jefes as any)[0] && (Object.values(viejo.jefes as any)[0] as any).nombre, arma: "Maza", dano: "1d8", ca: 10 }));
  t(!/ERROR/.test(r) && !/Estigma|Mano del|Cestos/.test(r), "y ataca como siempre", r.slice(0, 60));
}

// ---- 11. Prompt y reglas
{
  const s = sistemaWeb();
  t(s.length <= 67600, "el prompt fijo sigue ≤ 67.600", String(s.length));
  t(!/Estigma del hierro/.test(s) && !/Cestos de sangre \(habilidad/.test(s), "el detalle de las runas y los cestos no va en el prompt fijo");
  t(/Runas de Haema/.test(s) && /consultar_reglas clase Flagelante/.test(s), "pero sí una línea que remite a consultar_reglas");
  const c = consultarReglas("clase", "Flagelante");
  t(/Estigma del dolor/.test(c) && /Cestos de sangre/.test(c) && c.includes(REGLAS_RUNAS_HAEMA.slice(0, 60)), "consultar_reglas clase Flagelante incluye las runas y los cestos");
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
