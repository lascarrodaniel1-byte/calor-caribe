// Cestos de sangre del Flagelante (docs/FLAGELANTE.md; docs/BALANCE.md §31; interpretación propia, a confirmar): usar_recurso (acción adicional), usos por descanso corto, duración en asaltos,
// +ataque y +daño cuerpo a cuerpo, hemorragia en el objetivo con sangre y cura al portador con tope por asalto. Datos sintéticos; criaturas del bestiario público.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
import { TABLA_CESTOS, NOMBRE_CESTOS, usosCestos, asaltosCestos, topeCuraCestos, REGLAS_CESTOS } from "../../src/runas_haema_base.ts";
import { consultarReglas } from "../../src/prompt-web.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const dado = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));
const fijar = (...grupos: { caras: number; valor: number }[][]) => iniciarRegistroDados(grupos.flat());
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const ATRS = { fue: 12, des: 16, con: 14, int: 10, sab: 14, car: 8 };
const N5 = nvl(3), N9 = nvl(7), N13 = nvl(11);
function mk(o: { nivel?: number; combate?: boolean; criatura?: string; pv?: number; clase?: string } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Vel", jugador: "Ana", raza: "Humano del Faro", clase: o.clase ?? "Flagelante", nivel: o.nivel ?? N5, pv_max: o.pv ?? 40, ca: 14, atributos: ATRS, inventario: ["Maza", "Cadenas", "Kunai (10)"] });
  E("aparecer_criatura", { nombre: o.criatura ?? "Lobo de Ceniza" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
  p.reloj = { segundos: 8 * 3600 } as any;
  if (o.combate !== false) E("iniciativa", { participantes: ["Vel", j.nombre] });
  return { p, E, j, v: () => p.personajes.Vel as any };
}
type M = ReturnType<typeof mk>;
const conjura = (m: M) => lanza(() => m.E("usar_recurso", { quien: "Vel", recurso: NOMBRE_CESTOS }));
/** Un golpe de maza. d20 fijo y dados de daño fijos (arma d8). */
function golpe(m: M, d20: number, d8 = 4, dano = "1d8", objetivo?: string) {
  const antes = m.j.pv;
  fijar(dado(20, d20, 10), dado(8, d8, d8, d8));
  const r = lanza(() => m.E("atacar", { atacante: "Vel", objetivo: objetivo ?? m.j.nombre, arma: "Maza", dano, ca: 10 })); liberarDados();
  return { r, dano: antes - m.j.pv };
}
const g = (n: 1 | 2 | 3 | 4) => n - 1;

// ---- 1. Datos y activación
t(TABLA_CESTOS.usos.length === 4 && TABLA_CESTOS.asaltos.length === 4 && TABLA_CESTOS.ataque.length === 4 && TABLA_CESTOS.dano.length === 4 && TABLA_CESTOS.topeCura.length === 4, "tablas de 4 grados");
{
  const m = mk();
  const r = conjura(m);
  t(!/ERROR/.test(r) && m.v().cestos?.asaltos === asaltosCestos(m.v()), "usar_recurso activa los cestos con su duración", r.slice(0, 100));
  t(m.v().gastados?.[NOMBRE_CESTOS] === 1 || JSON.stringify(m.v().gastados ?? {}).includes(NOMBRE_CESTOS), "gasta un uso", JSON.stringify(m.v().gastados));
  const r2 = conjura(m);
  t(/ERROR/.test(r2), "no se puede activar de nuevo en el mismo turno (acción adicional) ni con uno activo", r2.slice(0, 100));
  t(/Cestos de sangre/.test(fichaTexto(m.v())) && /Cestos de sangre/.test(estadoParaDM(m.p)), "ficha y estado del DM los muestran");
  const f0 = fichaTexto(mk().v());
  t(!/🩸 Cestos de sangre:/.test(f0), "sin cestos la ficha no los muestra");
  const fuera = mk({ combate: false });
  t(/ERROR/.test(conjura(fuera)) && !fuera.v().cestos, "fuera de combate no se conjuran", conjura(fuera).slice(0, 90));
  t(JSON.stringify(fuera.v().gastados ?? {}).includes(NOMBRE_CESTOS) === false, "y no se gasta el uso");
  const otro = mk({ clase: "Mercenario del Cuervo" });
  t(/ERROR/.test(conjura(otro)), "otra clase no los tiene");
}

// ---- 2. Usos por descanso y duración por grado
{
  const m = mk({ nivel: 1 });
  t(usosCestos(m.v()) === TABLA_CESTOS.usos[0], "nivel 1: usos de la tabla", String(usosCestos(m.v())));
  conjura(m);
  m.E("siguiente_asalto", {}); m.E("siguiente_asalto", {}); m.E("siguiente_asalto", {});
  t(!m.v().cestos, `a los ${TABLA_CESTOS.asaltos[0]} asaltos se disipan`, JSON.stringify(m.v().cestos));
  const r = conjura(m);
  if (TABLA_CESTOS.usos[0] === 1) t(/ERROR/.test(r), "sin usos no hay segunda activación", r.slice(0, 100));
  else t(!/ERROR/.test(r), "queda otro uso");
  m.E("terminar_combate", {}); m.E("descanso", { tipo: "corto" });
  t(m.v().gastados?.[NOMBRE_CESTOS] === undefined || m.v().gastados[NOMBRE_CESTOS] === 0 || !JSON.stringify(m.v().gastados).includes(NOMBRE_CESTOS), "el descanso corto recarga los usos", JSON.stringify(m.v().gastados));
  t(!m.v().cestos, "y apaga los cestos");
}
for (const [n, nivel] of [[2, N5], [3, N9], [4, N13]] as const) {
  const m = mk({ nivel });
  t(usosCestos(m.v()) === TABLA_CESTOS.usos[g(n)] && asaltosCestos(m.v()) === TABLA_CESTOS.asaltos[g(n)] && topeCuraCestos(m.v()) === TABLA_CESTOS.topeCura[g(n)], `grado ${n}: usos ${TABLA_CESTOS.usos[g(n)]}, ${TABLA_CESTOS.asaltos[g(n)]} asaltos, tope ${TABLA_CESTOS.topeCura[g(n)]}`);
  let activaciones = 0;
  for (let i = 0; i < 6; i++) { if (!/ERROR/.test(conjura(m))) activaciones++; delete m.v().cestos; m.E("siguiente_asalto", {}); }
  t(activaciones === TABLA_CESTOS.usos[g(n)], `grado ${n}: ${TABLA_CESTOS.usos[g(n)]} activaciones por descanso`, String(activaciones));
}
{
  const m = mk({ nivel: N5 }); conjura(m);
  const d = asaltosCestos(m.v());
  for (let i = 0; i < d - 1; i++) m.E("siguiente_asalto", {});
  t(m.v().cestos?.asaltos === 1, "queda 1 asalto antes del último", JSON.stringify(m.v().cestos));
  const r = txt(m.E("siguiente_asalto", {}));
  t(!m.v().cestos && /se disipan/.test(r), "se disipan al agotarse", r.slice(0, 120));
}

// ---- 3. +ataque, +daño
{
  const a = mk({ nivel: N5 }), b = mk({ nivel: N5 }); conjura(b);
  const ga = golpe(a, 15), gb = golpe(b, 15);
  t(gb.dano - ga.dano >= TABLA_CESTOS.dano[1] && /Cestos de sangre \+1/.test(gb.r) && !/Cestos de sangre \+1/.test(ga.r), `+${TABLA_CESTOS.ataque[1]} al ataque (en el desglose) y +${TABLA_CESTOS.dano[1]} al daño`, `${ga.dano}→${gb.dano}`);
  // el bono total del ataque sube justo el de los cestos (la iniciativa al azar mueve «nervios», por eso se compara el bono y no el acierto)
  const bono = (r: string) => Number(/1d20\+(\d+)/.exec(r)?.[1]);
  const c = mk({ nivel: N5 }), d = mk({ nivel: N5 }); conjura(d);
  const gc = golpe(c, 12), gd = golpe(d, 12);
  const nerv = (r: string) => (/nervios -1/.test(r) ? 1 : 0);
  t(bono(gd.r) - bono(gc.r) === TABLA_CESTOS.ataque[1] + nerv(gc.r) - nerv(gd.r), `el bono de ataque sube +${TABLA_CESTOS.ataque[1]}`, `${bono(gc.r)}→${bono(gd.r)}`);
  // crítico: el plano no se dobla
  const e = mk({ nivel: N5 }), f = mk({ nivel: N5 }); conjura(f);
  t(golpe(f, 20).dano - golpe(e, 20).dano === TABLA_CESTOS.dano[1], "en crítico el +daño no se dobla");
  // a distancia (kunai): sin cestos
  const h = mk({ nivel: N5 }); conjura(h);
  fijar(dado(20, 15, 10), dado(4, 3, 3)); const k = lanza(() => h.E("atacar", { atacante: "Vel", objetivo: h.j.nombre, arma: "Kunai", dano: "1d4", a_distancia: true, ca: 10 })); liberarDados();
  t(!/Cestos de sangre/.test(k) && !h.j.condiciones.some((x: string) => /hemorragia/.test(x)), "los kunais arrojados no llevan cestos ni sangran");
}

// ---- 4. Hemorragia en el objetivo y cura
{
  const m = mk({ nivel: N5, pv: 40 }); m.v().pv = 10; conjura(m);
  const r = golpe(m, 15, 4);
  t(m.j.condiciones.some((x: string) => /^hemorragia \(cestos de Vel\)/.test(x)), "la criatura con sangre queda con hemorragia", m.j.condiciones.join("|"));
  t(m.v().cestos.curado > 0 && m.v().pv > 10 && /recupera/.test(r.r), "y el portador se cura", `${m.v().pv}; curado ${m.v().cestos.curado}`);
    t(m.v().cestos.curado === Math.min(Math.max(1, Math.floor(r.dano * TABLA_CESTOS.cura)), topeCuraCestos(m.v())), "cura la mitad del daño del golpe (mín. 1)", String(m.v().cestos.curado));
  const pv = m.j.pv; const s = txt(m.E("siguiente_asalto", {}));
  t(m.j.pv === pv - 1 && /sangra: −1 PV/.test(s), "−1 PV por asalto a la criatura (el tick del motor)", `${pv}→${m.j.pv}`);
  t(m.v().cestos.curado === 0, "y la cura por asalto se reinicia");
  for (let i = 0; i < 3; i++) m.E("siguiente_asalto", {});
  t(m.j.pv <= pv - 1 - 1, "sigue sangrando mientras dura el combate", String(m.j.pv));
}
{ // tope por asalto
  const m = mk({ nivel: N5, pv: 60 }); m.v().pv = 5; conjura(m);
  const tope = topeCuraCestos(m.v()); m.v().cestos.curado = tope - 1;
  const r = golpe(m, 15, 8, "1d8+10");
  t(m.v().cestos.curado === tope && /tope del asalto/.test(r.r) , `tope de ${tope} PV por asalto`, `${m.v().pv} (${m.v().cestos.curado})`);
  const r2 = golpe(m, 15, 8, "1d8+10");
  t(m.v().cestos.curado === tope && !/recupera/.test(r2.r.split("\n").filter((l) => /Cestos de sangre:/.test(l)).join("")), "no pasa del tope");
}
{ // sin pasar de pv_max
  const m = mk({ nivel: N5, pv: 40 }); conjura(m);
  golpe(m, 15, 8, "1d8+10");
  t(m.v().pv <= m.v().pv_max, "no cura por encima de pv_max");
}
{ // el golpe que mata cura; la hemorragia no se pone a un muerto
  const m = mk({ nivel: N5, pv: 40 }); m.v().pv = 10; conjura(m); m.j.pv = 1;
  golpe(m, 15, 8, "1d8+10");
  t(m.j.pv <= 0 && m.v().pv > 10, "el golpe que remata cura al portador");
  t(!m.j.condiciones.some((x: string) => /hemorragia/.test(x)), "y no deja hemorragia a quien cae");
}
{ // PNJ
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Vel", jugador: "Ana", raza: "Humano del Faro", clase: "Flagelante", nivel: N5, pv_max: 40, ca: 14, atributos: ATRS, inventario: ["Maza"] });
  p.reloj = { segundos: 8 * 3600 } as any;
  E("iniciativa", { participantes: ["Vel"], pnj: [{ nombre: "Guardia de prueba", bono_ataque: 3, ca: 10, pv: 30 }] });
  const pj = p.personajes.Vel as any; pj.pv = 10;
  E("usar_recurso", { quien: "Vel", recurso: NOMBRE_CESTOS });
  fijar(dado(20, 15, 10), dado(8, 4, 4)); lanza(() => E("atacar", { atacante: "Vel", objetivo: "Guardia de prueba", arma: "Maza", dano: "1d8", ca: 10 })); liberarDados();
  const n = p.combate!.pnj["Guardia de prueba"] as any;
  t(n.condiciones?.some((x: string) => /hemorragia/.test(x)) && pj.pv > 10, "un PNJ con sangre también sangra y cura al portador", `${n.pv} ${n.condiciones}`);
  const pv = n.pv; E("siguiente_asalto", {});
  t(n.pv === pv - 1, "−1 PV por asalto al PNJ", `${pv}→${n.pv}`);
  n.pv = 1; E("siguiente_asalto", {});
  t(n.pv === 0, "a 0 PV cae desangrado");
}
{ // un PJ objetivo (Flagelante contra aliado, p. ej. sparring) sangra por iniciarHemorragia
  const m = mk({ nivel: N5 }); m.E("guardar_personaje", { don_arcano: false, nombre: "Doc", jugador: "Doc", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: N5, pv_max: 30, ca: 5, atributos: ATRS, inventario: [] });
  m.E("agregar_combatientes", { participantes: ["Doc"] }); conjura(m);
  golpe(m, 15, 4, "1d8", "Doc");
  t(m.p.personajes.Doc.condiciones.includes("hemorragia") || m.p.personajes.Doc.condiciones.some((x: string) => /hemorragia/.test(x)), "un PJ con sangre herido por los cestos sangra", m.p.personajes.Doc.condiciones.join("|"));
}

// ---- 5. Sin sangre
{
  for (const c of ["Banshee del Velo", "Elemental de fuego", "Hambriento"]) {
    const m = mk({ nivel: N5, criatura: c, pv: 40 }); m.v().pv = 10; conjura(m);
    golpe(m, 15, 4, "1d8+5");
    t(!m.j.condiciones.some((x: string) => /hemorragia/.test(x)) && m.v().pv === 10 && m.v().cestos.curado === 0, `${c}: sin sangre, sin hemorragia ni cura`, `${m.j.condiciones} ${m.v().pv}`);
  }
  const m = mk({ nivel: N5, criatura: "Wendigo", pv: 40 }); m.v().pv = 10; conjura(m); golpe(m, 15, 4);
  t(m.j.condiciones.some((x: string) => /hemorragia/.test(x)) && m.v().pv > 10, "Wendigo (con sangre): hemorragia y cura");
}
{ // un golpe que no hiere no sangra: fallo
  const m = mk({ nivel: N5 }); m.v().pv = 10; conjura(m);
  const r = golpe(m, 1);
  t(m.j.pv === 500 && !m.j.condiciones.some((x: string) => /hemorragia/.test(x)) && m.v().pv === 10, "un fallo no deja hemorragia ni cura", r.r.split("\n")[0].slice(0, 60));
}

// ---- 6. Disipación
{
  const m = mk({ nivel: N5 }); conjura(m);
  m.v().pv = 0; m.E("siguiente_asalto", {});
  t(!m.v().cestos, "a 0 PV se disipan");
  const n = mk({ nivel: N5 }); conjura(n);
  n.E("terminar_combate", {});
  t(!n.v().cestos, "al acabar el combate se disipan");
  const q = mk({ nivel: N5 }); conjura(q); q.E("terminar_combate", {}); q.E("descanso", { tipo: "largo" });
  t(!q.v().cestos, "y con un descanso");
  const r = mk({ nivel: N5 }); conjura(r); const dest = r.j; dest.pv = 0;
  t(!!r.v().cestos, "la caída del enemigo no los apaga");
}
{ // el sangrado de la criatura acaba con el combate
  const m = mk({ nivel: N5 }); conjura(m); golpe(m, 15, 4);
  const antes = m.j.condiciones.length; m.E("terminar_combate", {});
  t(antes > 0 && !(m.j.condiciones ?? []).some((x: string) => /hemorragia/.test(x)), "la hemorragia de la criatura acaba con el combate", m.j.condiciones.join("|"));
}

// ---- 7. Partidas antiguas y reglas
{
  const m = mk({ nivel: N5 });
  const viejo = JSON.parse(JSON.stringify(m.p)); delete viejo.personajes.Vel.cestos; delete viejo.personajes.Vel.tatuajes; delete viejo.personajes.Vel.pv_runa;
  normalizarPartida(viejo);
  const E = (n: string, d: object): any => ejecutar(n, d, viejo);
  const r = lanza(() => E("usar_recurso", { quien: "Vel", recurso: NOMBRE_CESTOS }));
  t(!/ERROR/.test(r) && viejo.personajes.Vel.cestos?.asaltos > 0, "una partida sin los campos nuevos puede conjurarlos", r.slice(0, 60));
  const l = lanza(() => E("usar_recurso", { quien: "Vel", accion: "ver" }));
  t(/Cestos de sangre/.test(l), "y aparecen en la lista de recursos", l.slice(0, 120));
}
{
  const c = consultarReglas("clase", "Flagelante");
  t(c.includes(REGLAS_CESTOS.slice(0, 60)) && /hemorragia/i.test(c), "consultar_reglas clase Flagelante explica los cestos");
  const o = consultarReglas("clase", "Mercenario del Cuervo");
  t(!/Cestos de sangre/.test(o), "otras clases no");
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
