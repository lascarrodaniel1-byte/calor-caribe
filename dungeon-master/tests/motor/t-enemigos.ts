// Enemigos y aliados con raza y clase (src/enemigos.ts, docs/ENEMIGOS.md): interruptor `reglas_enemigos`. Cada clase, raza y rango, con y sin él.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar, herramientas } from "../../src/herramientas.ts";
import { estadoParaDM, consultaDeEstado, mesaParaPrompt } from "../../src/navegador.ts";
import { catalogoCompacto, sistemaWeb } from "../../src/prompt-web.ts";
import { OFICIOS, RASGO_RAZA, HABILIDADES, RANGOS, composicion, VERSION_REGLAS_ENEMIGOS } from "../../src/enemigos_base.ts";
import { sortearEncuentro } from "../../src/encuentros.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, c ? "" : x); c ? ok++ : mal++; };
const ATRS = { fue: 14, des: 12, con: 14, int: 10, sab: 12, car: 10 };

function mk(nuevas = true, nivel = 5) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (!nuevas) delete p.reglas_enemigos;
  const avisos: string[] = [];
  const E = (n: string, d: object): { txt: string; error: boolean } => {
    try {
      const r: any = ejecutar(n, d as any, p);
      if (r.aviso) avisos.push(r.aviso);
      return { txt: String(r.contenido), error: !!r.error };
    } catch (e) { return { txt: (e as Error).message, error: true }; }
  };
  for (const [n, clase] of [["Ayla", "Mercenario del Cuervo"], ["Bruno", "Hechicero"], ["Cira", "Degollador"]])
    { const g = E("guardar_personaje", { don_arcano: true, nombre: n, jugador: `J-${n}`, raza: "Humano del Faro", clase, nivel, pv_max: 40, ca: 14, atributos: ATRS, inventario: ["Espada corta"], dote: "Alerta" }); if (g.error) throw new Error(g.txt); }
  const ini = (pnj: object[], extra: object = {}) => E("iniciativa", { participantes: ["Ayla", "Bruno", "Cira"], pnj, ...extra });
  const n = (nombre: string) => p.combate!.pnj[nombre];
  const turnoLibre = () => { p.combate!.turnos = {}; };
  return { p, E, ini, n, avisos, turnoLibre };
}
const SECRETO = /Mercenario|Berserker|Juramentado|Cazador de Brujas|Degollador|Flagelante|Segador|Hechicero|Barbero|Cantor|Artificiero|Druida|profesional|rival|tropa|Segundo aliento|Furia|Protección|Castigo|Presa marcada/;

// ---- interruptor y partida antigua
{
  t(nuevaPartida().reglas_enemigos === VERSION_REGLAS_ENEMIGOS, "nuevaPartida escribe reglas_enemigos");
  const v = mk(false);
  const c = JSON.parse(JSON.stringify(v.p)); normalizarPartida(c);
  t(c.reglas_enemigos === undefined, "normalizarPartida no lo activa");
  const sin = v.ini([{ nombre: "Matón", clase: "Berserker de Ceniza", rango: "profesional" }]);
  t(sin.error && !v.p.combate, "sin interruptor, sin ataque ni CA se rechaza", sin.txt);
  const viejo = v.ini([{ nombre: "Matón", bono_ataque: 3, ca: 12, pv: 9, clase: "Berserker de Ceniza", rango: "rival" }]);
  t(!viejo.error && !!v.p.combate && !v.n("Matón").ficha && v.n("Matón").bono_ataque === 3 && v.n("Matón").pv === 9 && !/SOLO PARA TI/.test(viejo.txt), "sin interruptor, clase y rango se ignoran", viejo.txt);
  t(!estadoParaDM(v.p).includes("↳"), "sin interruptor, el estado no lleva líneas de oficio");
  const cat = catalogoCompacto(undefined, mesaParaPrompt(v.p, false).mesa), nuevo = mk();
  const catN = catalogoCompacto(undefined, mesaParaPrompt(nuevo.p, false).mesa);
  const linea = (x: string) => x.split("\n").find((l) => l.startsWith("- iniciativa("))!;
  t(/pnj\?: \[\{nombre, bono_ataque, ca, des\?/.test(linea(cat)) && !/clase\?|raza\?|rango/.test(linea(cat)), "firma de siempre sin interruptor", linea(cat));
  t(/bono_ataque\?, ca\?/.test(linea(catN)) && /clase\?, raza\?, rango\?/.test(linea(catN)), "firma nueva con interruptor", linea(catN));
  t(catN.length - cat.length <= 250, "coste del catálogo ≤ 250", String(catN.length - cat.length));
  t(sistemaWeb().length === 59454 && herramientas.length === 89, "prompt fijo y número de herramientas intactos", `${sistemaWeb().length} ${herramientas.length}`);
  t(!/"clase"|rango/.test(consultaDeEstado(v.p, "accion", "iniciativa") ?? "") , "consultar_reglas sin interruptor no enseña los campos");
  t(/"rango"/.test(consultaDeEstado(nuevo.p, "accion", "iniciativa")!) && /raza y clase/.test(consultaDeEstado(nuevo.p, "combate")!), "con interruptor, sí");
}

// ---- cada clase y cada rango
for (const clase of Object.keys(OFICIOS)) for (const rango of RANGOS) {
  const m = mk();
  const r = m.ini([{ nombre: "Uno", clase, rango }]);
  const f = m.n("Uno")?.ficha, tag = `${clase} ${rango}`;
  if (r.error || !f) { t(false, tag, r.txt); continue; }
  const bien = rango === "tropa" ? !f.clase && !f.habilidades.length : f.clase === clase && f.habilidades.length >= (rango === "rival" ? OFICIOS[clase].pro.length + OFICIOS[clase].rival.length : 1) && f.habilidades.every((h) => HABILIDADES[h]);
  t(bien && m.n("Uno").pv! > 0 && m.n("Uno").ca > 8, `ficha de ${tag}`, JSON.stringify(f));
  t(!SECRETO.test(m.avisos.at(-1)!), `aviso público sin clase (${tag})`, m.avisos.at(-1)!);
  const lin = estadoParaDM(m.p).split("\n").filter((l) => l.startsWith("↳"));
  t(rango === "tropa" ? !lin.length : lin.length === 1 && lin[0].length <= 110, `estado de ${tag}`, lin.join("|"));
  // atacar sin arma ni daño: los pone la ficha
  m.turnoLibre(); m.p.combate!.sorprendidos = [];
  const a = m.E("atacar", { atacante: "Uno", objetivo: "Ayla" });
  t(!a.error, `atacar con la ficha (${tag})`, a.txt);
  // cada activa se puede usar y se agota
  for (const h of Object.keys(f.usos)) {
    if (h === "castigo") continue;
    let usos = 0, ultimo = "";
    f.usos[h] = HABILIDADES[h].usos![rango === "rival" ? 1 : 0]; delete f.furia;
    for (let i = 0; i < 6; i++) {
      m.turnoLibre(); m.p.combate!.ronda = 2 + i;
      for (const pj of Object.values(m.p.personajes)) { pj.pv = pj.pv_max; pj.condiciones = []; }
      m.n("Uno").pv = 1; m.n("Uno").condiciones = [];
      const u = m.E("usar_recurso", { quien: "Uno", recurso: HABILIDADES[h].nombre, objetivo: HABILIDADES[h].a === "suyo" ? "Uno" : "Ayla", objetivos: ["Ayla", "Bruno"] });
      if (u.error) { ultimo = u.txt; break; }
      usos++;
      t(!SECRETO.test(m.avisos.at(-1)!), `aviso de ${h} (${tag}) sin clase`, m.avisos.at(-1)!);
    }
    t(usos >= 1 && usos <= 4 && /ya gastó/.test(ultimo), `${h} (${tag}): ${usos} usos y se agota`, ultimo);
  }
}

// ---- la furia se enciende sola al atacar
{
  const m = mk();
  m.ini([{ nombre: "Uno", clase: "Berserker de Ceniza" }]);
  m.p.combate!.sorprendidos = [];
  const a = m.E("atacar", { atacante: "Uno", objetivo: "Ayla" });
  t(!a.error && /entra en furia/.test(a.txt) && m.n("Uno").ficha!.usos.furia === 0, "entra en furia al atacar", a.txt);
  t(!/furia|Berserker/i.test(m.avisos.at(-1)!), "el aviso del golpe no nombra la regla", m.avisos.at(-1)!);
}

// ---- cada raza
for (const raza of Object.keys(RASGO_RAZA)) {
  const m = mk();
  const r = m.ini([{ nombre: "Uno", raza, rango: "tropa" }]);
  const n = m.n("Uno");
  t(!r.error && n.temple === raza && n.ficha?.raza === raza && (!RASGO_RAZA[raza].resiste || n.resiste!.includes(RASGO_RAZA[raza].resiste!)), `raza ${raza}`, r.txt);
}
{
  const m = mk();
  m.ini([{ nombre: "Sabueso", raza: "Varg", rango: "tropa" }], { tactica: { bando: ["Cira"], emboscada: true } });
  t(!m.p.combate!.sorprendidos!.includes("Sabueso"), "el varg huele la emboscada");
}

// ---- límites, refuerzos, listas y aliados
{
  const m = mk();
  const r = m.ini([1, 2, 3, 4, 5].map((i) => ({ nombre: `E${i}`, clase: "Degollador", rango: i < 3 ? "rival" : "profesional" })));
  const fichas = Object.values(m.p.combate!.pnj).map((x) => x.ficha!);
  t(fichas.filter((f) => f.rango === "rival").length === 1 && fichas.filter((f) => f.clase).length <= 4, "un rival y tres con clase", r.txt);
  const s = m.E("iniciativa", { participantes: [], sumar: true, pnj: [{ nombre: "Refuerzo", clase: "Segador" }] });
  t(!s.error && !m.n("Refuerzo").ficha!.clase && m.p.combate!.orden.some((o) => o.nombre === "Refuerzo"), "refuerzo: respeta el tope", s.txt);
  const a = mk();
  a.E("iniciativa", { participantes: ["Ayla", "Guardia"], pnj: [{ nombre: "Guardia", clase: "Caballero Juramentado", aliado: true }, { nombre: "Malo", clase: "Degollador" }] });
  t(a.p.combate!.orden.filter((o) => o.nombre === "Guardia").length === 1 && a.n("Guardia").ficha!.clase === "Caballero Juramentado", "en las dos listas entra una vez; aliado con clase");
  // exportar e importar a mitad de combate
  const copia = JSON.parse(JSON.stringify(a.p)) as Partida; normalizarPartida(copia);
  t(JSON.stringify(copia.combate) === JSON.stringify(a.p.combate), "exportar e importar conserva las fichas");
}
// ---- el barbero levanta sin duplicar, una vez cada uno
{
  const m = mk();
  m.ini([{ nombre: "Cirujano", clase: "Barbero-Cirujano" }, { nombre: "Caído", rango: "tropa" }]);
  m.p.combate!.ronda = 2; m.n("Caído").pv = 0;
  const r = m.E("usar_recurso", { quien: "Cirujano", recurso: "Curar", objetivo: "Caído" });
  t(!r.error && m.n("Caído").pv! > 0 && m.p.combate!.orden.filter((o) => o.nombre === "Caído").length === 1, "levanta al caído sin duplicarlo", r.txt);
  const d = m.E("usar_recurso", { quien: "Cirujano", recurso: "Curar", objetivo: "Caído" });
  t(d.error, "segunda vez en el mismo asalto: sin acción", d.txt);
  m.turnoLibre(); m.n("Caído").pv = 1;
  const h = m.E("habilidad_criatura", { criatura: "Cirujano", habilidad: "Curar", objetivos: ["Caído"] });
  t(!h.error && m.n("Caído").pv! > 1, "pedida por habilidad_criatura, es lo mismo", h.txt);
  m.turnoLibre(); m.n("Caído").pv = 0;
  t(m.E("usar_recurso", { quien: "Cirujano", recurso: "Curar", objetivo: "Caído" }).error, "no levanta dos veces al mismo");
}
// ---- un golpe no mata a quien está entero; primer asalto; papeles
{
  const m = mk(true, 1);
  m.ini([{ nombre: "Bruto", clase: "Berserker de Ceniza", rango: "rival" }]);
  let muertos = 0;
  for (let i = 0; i < 60; i++) {
    m.turnoLibre(); const p = m.p.personajes.Ayla ?? Object.values(m.p.personajes)[0]; p.pv = p.pv_max; p.condiciones = [];
    m.E("atacar", { atacante: "Bruto", objetivo: p.nombre, dano: "50d10" });
    if (p.condiciones.includes("muerto")) muertos++;
  }
  t(muertos === 0, "nadie muere de un golpe estando entero", String(muertos));
  const x = mk();
  x.ini([{ nombre: "Cazador", clase: "Cazador de Brujas" }, { nombre: "Mago", clase: "Hechicero" }]);
  x.p.combate!.sorprendidos = [];
  const a = x.E("usar_recurso", { quien: "Mago", recurso: "Rayo", objetivo: "Ayla" });
  const b = x.E("usar_recurso", { quien: "Cazador", recurso: "Papeles de runas", objetivo: "Bruno" });
  t(!a.error && b.error && /primer asalto/.test(b.txt), "en el primer asalto solo uno gasta recursos", b.txt);
  x.E("siguiente_asalto", {});
  let voz = false;
  for (let i = 0; i < 2 && !voz; i++) { x.turnoLibre(); x.E("usar_recurso", { quien: "Cazador", recurso: "Papeles de runas", objetivo: "Bruno" }); voz = Object.values(x.p.personajes).some((p) => p.condiciones.some((c) => /^sin voz/.test(c))); }
  x.E("terminar_combate", {});
  t(!Object.values(x.p.personajes).some((p) => p.condiciones.some((c) => /^sin voz/.test(c))), "al acabar el combate se quitan las condiciones puestas");
}
// ---- composición y encuentros
{
  for (const bando of ["bandidos", "cuervo", "inquisicion", "skandia", "culto", "corte_palida", "califato"]) for (const n of [1, 2, 4, 6, 10]) {
    const g = composicion(bando, n, Math.random, 3);
    const con = g.filter((x) => x.clase).length;
    t(g.length >= 1 && g.length <= n && con <= 4 && g.filter((x) => x.rango === "rival").length <= 1 && new Set(g.map((x) => x.nombre)).size === g.length, `composición ${bando} ${n}`, JSON.stringify(g));
  }
  const m = mk(), v = mk(false);
  const nuevo = sortearEncuentro(m.p, { tipo: "combate", region: "Aldenmar", sin_jefe: true, excluir: ["no-muertos", "fauna", "monstruos"] });
  const viejo = sortearEncuentro(v.p, { tipo: "combate", region: "Aldenmar", sin_jefe: true, excluir: ["no-muertos", "fauna", "monstruos"] });
  t(/iniciativa con pnj=\[/.test(nuevo), "encuentro de gente con composición", nuevo);
  t(!/pnj=\[/.test(viejo), "partida antigua: encuentro de siempre");
}

// ---- la clase puesta a la tropa de un grupo cuenta hasta dos
{
  const m = mk();
  const r = m.ini([{ nombre: "Jefe", clase: "Berserker de Ceniza" }, { nombre: "A", clase: "Berserker de Ceniza", rango: "tropa" }, { nombre: "B", clase: "Berserker de Ceniza", rango: "tropa" }]);
  t(m.n("A").ficha!.rango === "profesional" && !!m.n("A").ficha!.clase && m.n("B").ficha!.rango === "tropa" && /grupo organizado/.test(r.txt), "grupo organizado: dos con oficio", r.txt);
  m.p.combate!.sorprendidos = [];
  const u = m.E("usar_recurso", { quien: "Jefe", recurso: "Furia" });
  t(!u.error && /👁 Nárralo: Jefe aúlla/.test(u.txt), "la furia pedida también trae lo que se ve", u.txt);
}
// ---- apoyo: efecto real en combate
{
  const m = mk();
  m.ini([{ nombre: "Tambor", clase: "Cantor de Pira" }, { nombre: "Filo", clase: "Degollador" }]);
  m.p.combate!.sorprendidos = []; m.p.combate!.ronda = 2;
  const con = m.E("atacar", { atacante: "Filo", objetivo: "Ayla" });
  t(/himno \+1/.test(con.txt), "Himno: +1 al ataque del compañero", con.txt);
  m.n("Tambor").pv = 0; m.turnoLibre();
  const sin = m.E("atacar", { atacante: "Filo", objetivo: "Ayla" });
  t(!sin.error && !/himno/.test(sin.txt), "Himno: se apaga si el cantor cae", sin.txt);
}
{
  const m = mk();
  m.ini([{ nombre: "Matasanos", clase: "Barbero-Cirujano" }]);
  m.p.combate!.sorprendidos = [];
  let txt = "";
  for (let i = 0; i < 40 && !/Anatomía/.test(txt); i++) { m.turnoLibre(); const a = m.p.personajes.Ayla ?? Object.values(m.p.personajes)[0]; a.pv = a.pv_max; txt = m.E("atacar", { atacante: "Matasanos", objetivo: a.nombre }).txt; }
  t(/Anatomía: \+1d6/.test(txt), "Anatomía: dados extra en el golpe", txt);
}
{
  // Papeles de runas y Disonancia: se repite hasta que falle la salvación.
  const prueba = (clase: string, recurso: string, condicion: RegExp, efecto: (m: ReturnType<typeof mk>) => { txt: string; error: boolean }, vale: (r: { txt: string; error: boolean }) => boolean) => {
    for (let i = 0; i < 40; i++) {
      const m = mk();
      m.ini([{ nombre: "Uno", clase }]);
      m.p.combate!.sorprendidos = []; m.p.combate!.ronda = 2;
      m.E("usar_recurso", { quien: "Uno", recurso, objetivo: "Bruno" });
      if (!Object.values(m.p.personajes).some((p) => p.nombre === "Bruno" && p.condiciones.some((c) => condicion.test(c)))) continue;
      const r = efecto(m);
      return t(vale(r), `${recurso}: efecto real`, r.txt);
    }
    t(false, `${recurso}: nunca se aplicó`);
  };
  prueba("Cazador de Brujas", "Papeles de runas", /^sin voz/, (m) => m.E("lanzar_hechizo", { lanzador: "Bruno", hechizo: "Saeta de fuego", objetivos: ["Uno"] }), (r) => r.error && /sin voz/.test(r.txt));
  prueba("Cantor de Pira", "Disonancia", /^asustado/, (m) => m.E("atacar", { atacante: "Bruno", objetivo: "Uno", arma: "Espada corta", dano: "1d6+1" }), (r) => /desventaja/i.test(r.txt) && /asustado/i.test(r.txt));
}
// ---- el tritón con ficha está en su elemento bajo el agua
{
  const m = mk();
  m.ini([{ nombre: "Branquias", raza: "Tritón de las Mareas", rango: "tropa" }, { nombre: "Seco", raza: "Cenizo", rango: "tropa" }]);
  const r = m.E("agua", { accion: "sumergir", quienes: ["Branquias", "Seco"] });
  t(/Branquias está en su elemento/.test(r.txt) && /Seco está bajo el agua/.test(r.txt), "tritón PNJ sin penalizaciones bajo el agua", r.txt);
}
// ---- lo que se ve: una frase por pasiva y enemigo, sin nombrar reglas
{
  const m = mk();
  m.ini([{ nombre: "Uno", clase: "Mercenario del Cuervo" }, { nombre: "Dos", clase: "Mercenario del Cuervo" }]);
  m.p.combate!.sorprendidos = [];
  const a = m.E("atacar", { atacante: "Uno", objetivo: "Ayla" }); m.turnoLibre();
  const b = m.E("atacar", { atacante: "Uno", objetivo: "Ayla" });
  t(/👁 Nárralo: Uno cierra el hombro/.test(a.txt) && !/👁 Nárralo: Uno/.test(b.txt), "formación: se cuenta una vez", `${a.txt}\n---\n${b.txt}`);
  t(!/👁|hombro/.test(m.avisos.join("\n")), "la frase no va al aviso público");
  t(a.txt.split("\n").filter((l) => l.startsWith("👁")).every((l) => !SECRETO.test(l)), "la frase no nombra clase ni regla", a.txt);
}
// ---- el aviso de grupo organizado y el error de las partidas antiguas
{
  const m = mk();
  const r = m.ini([{ nombre: "Sargento", clase: "Cazador de Brujas" }, { nombre: "A", rango: "tropa" }, { nombre: "B", rango: "tropa" }]);
  t(/lleva 2-3 con clase/.test(r.txt), "recuerda que un grupo organizado lleva 2-3", r.txt);
  const v = mk(false).ini([{ nombre: "Matón", clase: "x" }]);
  t(v.txt === "Argumentos no válidos: ✖ Invalid input: expected number, received undefined\n  → at pnj[0].bono_ataque\n✖ Invalid input: expected number, received undefined\n  → at pnj[0].ca", "partida antigua: el mismo error de siempre, byte a byte", JSON.stringify(v.txt));
  const nuevo = consultaDeEstado(mk().p, "accion", "Iniciativa") ?? "";
  t(["clase", "raza", "rango", "nivel"].every((k) => nuevo.includes(`"${k}"`)), "el DM que consulta la acción ve los campos", nuevo);
}

// ---- nadie remata a quien acaba de caer: el grupo tiene ese asalto para socorrerlo
{
  const m = mk(); m.ini([{ nombre: "Uno", clase: "Flagelante", rango: "profesional" }, { nombre: "Dos", clase: "Hechicero", rango: "profesional" }]);
  m.p.personajes.Ayla.pv = 0;
  const pega = () => { m.turnoLibre(); return m.E("atacar", { atacante: "Uno", objetivo: "Ayla", dano: "1d4" }); };
  const r = pega();
  t(r.error && /acaba de caer/.test(r.txt) && !m.p.personajes.Ayla.condiciones.includes("muerto"), "en el asalto en que cae, no se la remata", r.txt);
  m.turnoLibre();
  const h = m.E("usar_recurso", { quien: "Dos", recurso: "Saeta de fuego", objetivo: "Ayla" });
  t(h.error && m.n("Dos").ficha!.usos.saeta > 0, "tampoco con un conjuro, y no gasta el uso", h.txt);
  m.E("siguiente_asalto", {});
  t(!/acaba de caer/.test(pega().txt), "desde el asalto siguiente, el DM decide");
  const v = mk(false); v.ini([{ nombre: "Uno", bono_ataque: 5, ca: 12, pv: 20 }]); v.p.personajes.Ayla.pv = 0;
  t(!/acaba de caer/.test(v.E("atacar", { atacante: "Uno", objetivo: "Ayla", dano: "1d4" }).txt), "partida antigua: como siempre");
  v.E("siguiente_asalto", {}); t(v.p.combate!.en_suelo === undefined, "partida antigua: sin campo nuevo");
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
