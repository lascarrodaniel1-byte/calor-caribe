// Fuerza mermada versión 2 (docs/FUERZA.md): toda pérdida va LIGADA a un estado visible y vuelve ENTERA al quitarse ese estado, por la vía
// que sea; drenaje de Fuerza de cuatro criaturas; y un fuzz que comprueba que nunca queda merma sin su estado. Datos sintéticos.
import { fichaTexto, normalizarPartida, nuevaPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { valor } from "../../src/reglas.ts";
import { causasMerma, mermaFue, SIN_FUERZAS } from "../../src/fuerza_base.ts";
import { fichaCriatura, buscarCriatura } from "../../src/bestiario.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { consultaDeEstado, estadoParaDM } from "../../src/navegador.ts";
import { ayuda } from "../../src/ayuda.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const ATRS = { fue: 16, des: 12, con: 14, int: 10, sab: 10, car: 10 };
const dados = (...v: [number, number][]) => iniciarRegistroDados(v.map(([caras, valor]) => ({ caras, valor })));
const DRENADA = "fuerza drenada";
const INV = ["Espada larga", "Vendas", "Raciones de viaje (50)", "Odre de agua (50)", "Esencia Clara", "Sangre de Santo"];

function mk(o: { fue?: number; version?: number | null } = {}) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (o.version === null) delete p.reglas_fuerza; else if (o.version) p.reglas_fuerza = o.version;
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  const g = (nombre: string, clase = "Mercenario del Cuervo", fue = 16, extra: object = {}) => E("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase, nivel: 5, pv_max: 90, ca: 12, dote: "Cicatrizado", atributos: { ...ATRS, fue }, inventario: [...INV], ...extra });
  g("Tez", "Mercenario del Cuervo", o.fue ?? 16); g("Sol", "Barbero-Cirujano");
  const tez = () => p.personajes.Tez;
  const fue = () => valor(tez(), "fue");
  const poner = (c: string) => E("modificar_personaje", { nombre: "Tez", agregar_condiciones: [c] });
  const quitar = (c: string) => E("modificar_personaje", { nombre: "Tez", quitar_condiciones: [c] });
  const sangrar = (n: number) => E("avanzar_asaltos", { asaltos: n });
  const tiene = (re: RegExp) => tez().condiciones.some((c) => re.test(c));
  const caido = () => tez().condiciones.includes(SIN_FUERZAS);
  const criatura = (n: string, plantilla: string) => { E("aparecer_criatura", { nombre: n, plantilla }); };
  /** Un golpe de criatura que acierta (15 en el d20), con la salvación de CON a `salv` y el dado de drenaje a `d4`. */
  const golpe = (n: string, arma: string, salv = 1, d4 = 3) => { dados([20, 15], [20, 11], [20, salv], [4, 1], [4, d4], [8, 1], [8, 1], [8, 1], [6, 1], [6, 1], [6, 1]); const r = E("atacar", { atacante: n, objetivo: "Tez", arma, dano: "1d4", sin_estado: true }); liberarDados(); return r; };
  return { p, E, g, tez, fue, poner, quitar, sangrar, tiene, caido, criatura, golpe };
}
type S = ReturnType<typeof mk>;

t(nuevaPartida().reglas_fuerza === 2, "las partidas nuevas traen reglas_fuerza 2");

// ------------------------------------------------------------------ una causa × cada vía que quita su estado
/** `preparar` deja a Tez (FUE base 5) sin fuerzas por esa causa; cada vía quita el estado y tiene que volver la Fuerza entera y despertar. */
function causa(nombre: string, preparar: (s: S) => void, estado: RegExp, vias: Record<string, (s: S) => void>) {
  for (const [via, quitar] of Object.entries(vias)) {
    const s = mk({ fue: 5 }); preparar(s);
    const antes = { fue: s.fue(), caido: s.caido(), estado: s.tiene(estado) };
    quitar(s);
    t(antes.estado && antes.caido && antes.fue <= 3 && !s.tiene(estado) && s.fue() === 5 && !mermaFue(s.tez()) && !s.tez().mermada && !s.caido() && !s.tez().condiciones.includes("muerto"),
      `${nombre} · ${via}: vuelve entera y despierta`, `${JSON.stringify(antes)} → FUE ${s.fue()} [${s.tez().condiciones}] ${JSON.stringify(s.tez().mermada)}`);
  }
}
const condicionQuitar = (c: string) => (s: S) => { s.E("condicion", { objetivo: "Tez", accion: "quitar", condicion: c }); };
const comunes = (c: string): Record<string, (s: S) => void> => ({
  "condicion quitar": condicionQuitar(c),
  "modificar_personaje quitar": (s) => { s.quitar(c); },
  "corrección a mano + importación": (s) => { const q = s.tez(); q.condiciones = q.condiciones.filter((x) => !x.startsWith(c)); normalizarPartida(s.p); },
});

// hemorragia: 6 asaltos → −2 (FUE 3)
causa("hemorragia", (s) => { s.poner("hemorragia"); s.sangrar(6); }, /^hemorragia/i, {
  ...comunes("hemorragia"),
  vendaje: (s) => { s.E("detener_hemorragia", { paciente: "Tez", sanador: "Sol", metodo: "vendaje" }); },
  Medicina: (s) => { dados([20, 19]); s.E("detener_hemorragia", { paciente: "Tez", sanador: "Sol", metodo: "medicina", bono_medicina: 5 }); liberarDados(); },
  "Sangre de Santo (curación)": (s) => { s.E("usar_vial", { vial: "Sangre de Santo", receptor: "Tez", portador: "Sol" }); },
});
// debilitado: FUE base 4 − 1 = 3 → caído
{ const prep = (s: S) => { s.tez().atributos.fue = 4; s.poner("debilitado (necrótico: 3 asaltos)"); };
  for (const [via, quitar] of Object.entries({
    ...comunes("debilitado"),
    "Esencia Clara": (s: S) => { s.E("usar_vial", { vial: "Esencia Clara", receptor: "Tez", portador: "Sol" }); },
    "Cuidados de estado": (s: S) => { s.E("usar_recurso", { quien: "Sol", recurso: "Cuidados de estado", objetivo: "Tez" }); },
  })) { const s = mk(); prep(s); const antes = s.caido() && s.fue() === 3; quitar(s);
    t(antes && !s.tiene(/^debilitad/i) && s.fue() === 4 && !s.caido(), `debilitado · ${via}: vuelve entera y despierta`, `${s.fue()} ${s.tez().condiciones}`); } }
// debilitado de un golpe: registro con plazo (fin de duración, fin del combate, descansos)
for (const [via, quitar, combate] of [
  ["fin de su duración en asaltos", (s: S) => { for (let i = 0; i < 4; i++) s.E("siguiente_asalto", {}); }, true],
  ["limpieza al terminar el combate", (s: S) => { s.E("terminar_combate", {}); }, true],
  ["fin de su duración por reloj", (s: S) => { s.E("tiempo", { avanzar: { horas: 1 } }); }, false],
  ["descanso corto", (s: S) => { s.E("descanso", { tipo: "corto" }); }, false],
  ["descanso largo", (s: S) => { s.E("descanso", { tipo: "largo" }); }, false],
] as [string, (s: S) => void, boolean][]) {
  const s = mk({ fue: 4 }); s.criatura("B", "Banshee del Velo"); if (combate) s.E("iniciativa", { participantes: ["Tez", "Sol", "B"] });
  dados([20, 15], [20, 11], [20, 20], [20, 1], [4, 1]); s.E("atacar", { atacante: "B", objetivo: "Tez", arma: "Toque marchito", dano: "1d4", tipo_dano: "necrótico" }); liberarDados(); // supera el drenaje y falla la salvación del estado
  const antes = s.tiene(/^debilitad/i) && s.fue() === 3 && s.caido(); quitar(s);
  t(antes && !s.tiene(/^debilitad/i) && s.fue() === 4 && !s.caido(), `debilitado · ${via}: vuelve entera y despierta`, `${antes} ${s.fue()} ${s.tez().condiciones}`);
}
{ const s = mk(); s.poner("debilitado"); s.poner("debilitado (otra vez)"); s.E("iniciativa", { participantes: ["Tez"] }); s.E("siguiente_asalto", {}); s.poner("debilitado (renovado)");
  t(s.fue() === 15 && causasMerma(s.tez()).length === 1, "renovar o cambiar el texto de debilitado no duplica ni pierde la merma", `${s.fue()} ${s.tez().condiciones}`); }
{ const s = mk({ fue: 5 }); s.poner("hemorragia"); s.sangrar(6); s.tez().condiciones = s.tez().condiciones.map((c) => (c === "hemorragia" ? "hemorragia (herida honda)" : c)); s.E("modificar_personaje", { nombre: "Tez", oro_cambio: 1 });
  t(s.fue() === 3 && s.caido(), "cambiar el texto de la hemorragia conserva su merma", `${s.fue()} ${s.tez().condiciones}`);
  s.quitar("hemorragia"); s.poner("hemorragia"); s.sangrar(2); t(s.fue() === 5, "una hemorragia nueva empieza de cero (contador incluido)", `${s.fue()}`); }

// famélico y deshidratado: 1 por día; salir del estado lo devuelve todo
const pasarHambre = (s: S, que: "comida" | "agua") => {
  s.E("tiempo", { fijar: { dia: 1, hora: 8 } });
  for (let i = 0; i < 30 && s.fue() > 3; i++) { s.E("tiempo", { avanzar: { horas: 10 } }); s.E("sustento", { accion: que === "comida" ? "beber" : "comer", libre: true }); if (que === "comida") s.tez().condiciones = s.tez().condiciones.filter((c) => !/^agotamiento/.test(c)); }
};
for (const [nombre, que, estado, accion] of [["famélico", "comida", /^famélico/, "comer"], ["deshidratado", "agua", /^deshidratado/, "beber"]] as const) {
  const vias: Record<string, (s: S) => void> = {
    [accion]: (s) => { s.E("sustento", { accion, libre: true }); },
    [`${accion} del inventario`]: (s) => { s.E("sustento", { accion, quienes: ["Tez"] }); },
    "corrección a mano + importación": (s) => { const q = s.tez(); q.condiciones = q.condiciones.filter((x) => !estado.test(x)); normalizarPartida(s.p); },
  };
  for (const [via, quitar] of Object.entries(vias)) {
    const s = mk({ fue: 5 }); pasarHambre(s, que);
    const antes = s.tiene(estado) && s.fue() <= 3 && s.caido(); quitar(s);
    t(antes && !s.tiene(estado) && s.fue() === 5 && !s.tez().mermada && !s.caido(), `${nombre} · ${via}: vuelve entera y despierta`, `${antes} ${s.fue()} ${s.tez().condiciones} ${JSON.stringify(s.tez().mermada)}`);
  }
  const s = mk({ fue: 8 }); pasarHambre(s, que); const f = s.fue();
  s.E("condicion", { objetivo: "Tez", accion: "quitar", condicion: que === "comida" ? "famélico" : "deshidratado" });
  t(s.tiene(estado) ? s.fue() === f : s.fue() === 8, `${nombre} · condicion quitar sin ${accion}: la Fuerza sigue a la condición (si el reloj la repone, la merma sigue)`, `${f} → ${s.fue()} ${s.tez().condiciones}`);
  s.E("descanso", { tipo: "largo" }); t(!s.tiene(estado) || s.fue() < 8, `${nombre} · el descanso largo no la devuelve si el estado sigue`, `${s.fue()}`);
}
// enfermedad grave y crítica
causa("enfermedad grave", (s) => { s.poner("enfermedad grave: Peste de las ratas (bubones)"); }, /^enfermedad grave/i, comunes("enfermedad grave"));
causa("enfermedad crítica", (s) => { s.poner("enfermedad crítica: Peste de las ratas (gangrena)"); }, /^enfermedad cr/i, comunes("enfermedad crítica"));
{ const s = mk({ fue: 5 }); dados([20, 1], [20, 1]); s.E("enfermedad", { accion: "exponer", enfermedad: "peste_ratas", quienes: ["Tez"] }); liberarDados();
  for (let i = 0; i < 40 && !s.tiene(/^enfermedad (grave|cr)/i) && !s.tiene(/^muerto/); i++) { dados([20, 1], [20, 1], [20, 1], [20, 1]); s.E("tiempo", { avanzar: { horas: 24 } }); liberarDados(); s.E("sustento", { accion: "comer", libre: true }); s.E("sustento", { accion: "beber", libre: true }); }
  const antes = s.caido() && mermaFue(s.tez()) > 0; s.E("enfermedad", { accion: "curar", enfermedad: "peste_ratas", quienes: ["Tez"] });
  t(antes && !s.tiene(/^enfermedad/i) && s.fue() === 5 && !s.caido(), "curar la enfermedad (herramienta enfermedad) la devuelve y despierta", `${antes} ${s.fue()} ${s.tez().condiciones}`); }

// drenaje: cada vía que quita «fuerza drenada»
const drenado = (s: S) => { s.criatura("B", "Banshee del Velo"); s.golpe("B", "Toque marchito", 1, 4); }; // 5 → 1
causa("fuerza drenada", drenado, /^fuerza drenada/i, {
  ...comunes(DRENADA),
  "Esencia Clara": (s) => { s.E("usar_vial", { vial: "Esencia Clara", receptor: "Tez", portador: "Sol" }); },
  "Cuidados de estado": (s) => { s.E("usar_recurso", { quien: "Sol", recurso: "Cuidados de estado", objetivo: "Tez" }); },
  "descanso largo": (s) => { s.E("descanso", { tipo: "largo" }); },
  "pasar_tiempo en reposo": (s) => { s.E("pasar_tiempo", { dias: 1, calidad: "reposo" }); },
  "pasar_tiempo en enfermería": (s) => { s.E("pasar_tiempo", { dias: 1, calidad: "enfermeria" }); },
});
{ const s = mk({ fue: 5 }); drenado(s); t(s.fue() === 1, "la FUE nunca baja de 1", `${s.fue()}`);
  s.E("descanso", { tipo: "corto" }); t(s.fue() === 2 && s.tiene(/^fuerza drenada/) && s.caido(), "descanso corto: +1 mientras el estado siga", `${s.fue()} ${s.tez().condiciones}`);
  s.E("descanso", { tipo: "corto" }); s.E("descanso", { tipo: "corto" }); t(s.fue() === 4 && !s.caido() && s.tiene(/^fuerza drenada/), "y despierta al pasar de 3", `${s.fue()}`);
  s.E("descanso", { tipo: "corto" }); t(s.fue() === 5 && !s.tiene(/^fuerza drenada/) && !s.tez().mermada, "al devolver el último punto se va el estado", s.tez().condiciones.join()); }
{ const s = mk({ fue: 5 }); drenado(s); s.E("pasar_tiempo", { dias: 2, calidad: "precario" }); t(s.tez().mermada?.drenaje === 2, "pasar_tiempo en precario: +1 por día", `${JSON.stringify(s.tez().mermada)}`); }
{ const s = mk(); s.criatura("B", "Banshee del Velo"); s.E("iniciativa", { participantes: ["Tez", "B"] }); s.golpe("B", "Toque marchito", 1, 2); s.E("terminar_combate", {});
  t(s.fue() === 14 && s.tiene(/^fuerza drenada/), "terminar el combate no quita el drenaje"); }
{ const s = mk({ fue: 5 }); drenado(s); s.poner("inconsciente"); s.quitar(DRENADA);
  t(s.fue() === 5 && !s.caido() && s.tez().condiciones.includes("inconsciente"), "quitar el estado no borra otras causas de inconsciencia", s.tez().condiciones.join()); }
// sin estado no hay merma, aunque el guardado la traiga
{ const s = mk(); s.tez().mermada = { hemorragia: 3, drenaje: 2, hambre: 1, sed: 1, debilitado: 1 };
  t(s.fue() === 16 && !causasMerma(s.tez()).length, "cifra guardada sin su estado: no cuenta");
  const copia: Partida = JSON.parse(JSON.stringify(s.p)); normalizarPartida(copia);
  t(!copia.personajes.Tez.mermada, "y la importación la borra"); }
// ida y vuelta por JSON a mitad de la merma, y volver a guardar la ficha
{ const s = mk(); s.poner("hemorragia"); s.sangrar(5); s.criatura("B", "Banshee del Velo"); s.golpe("B", "Toque marchito", 1, 2); s.poner("debilitado");
  const f = s.fue(), copia: Partida = JSON.parse(JSON.stringify(s.p)); normalizarPartida(copia); const q = copia.personajes.Tez;
  t(f === 16 - 1 - 2 - 1 && valor(q, "fue") === f && q.sangre_asaltos === 2 && causasMerma(q).length === 3, "ida y vuelta por JSON a mitad de la merma", `${f} ${valor(q, "fue")} ${q.sangre_asaltos}`);
  ejecutar("avanzar_asaltos", { asaltos: 1 }, copia); t(valor(copia.personajes.Tez, "fue") === f - 1, "y el contador de la hemorragia sigue donde iba");
  s.g("Tez", "Mercenario del Cuervo", f); t(s.tez().atributos.fue === 16 && s.fue() === f, "volver a guardar la ficha conserva la merma y no toca la base", `${s.tez().atributos.fue} ${s.fue()}`); }

// ------------------------------------------------------------------ las cuatro criaturas
for (const [plantilla, arma, cd, puntos, otra] of [["Banshee del Velo", "Toque marchito", 13, 3, undefined], ["Lich", "Toque gélido", 17, 3, "Bastón de hueso"], ["Wendigo", "Mordisco", 15, 3, "Garras"], ["Ghul de las fosas", "Mordisco", 10, 1, "Garras"]] as [string, string, number, number, string | undefined][]) {
  const s = mk(); s.criatura("M", plantilla); s.E("iniciativa", { participantes: ["Tez", "M"] });
  let r = s.golpe("M", arma, 20);
  t(!r.error && s.fue() === 16 && !s.tiene(/^fuerza drenada/) && new RegExp(`resiste el drenaje.*CD ${cd}`).test(r.contenido), `${plantilla}: salvación superada (CD ${cd}), sin drenaje`, r.contenido.split("\n").find((l: string) => /drena/.test(l)) ?? r.contenido.slice(0, 120));
  r = s.golpe("M", arma, 1); t(s.fue() === 16 && !s.tiene(/^fuerza drenada/), `${plantilla}: una salvación por asalto y víctima`);
  s.E("siguiente_asalto", {}); r = s.golpe("M", arma, 1);
  t(s.fue() === 16 - puntos && s.tiene(/^fuerza drenada/) && /fuerza drenada/.test(r.aviso ?? ""), `${plantilla}: salvación fallada, −${puntos} y «fuerza drenada»`, `${s.fue()} ${r.aviso}`);
  r = s.golpe("M", arma, 1); t(s.fue() === 16 - puntos, `${plantilla}: el segundo golpe del mismo asalto no drena más`, `${s.fue()}`);
  s.E("siguiente_asalto", {}); s.golpe("M", arma, 1);
  t(s.fue() === 16 - 2 * puntos && s.tez().condiciones.filter((c) => /^fuerza drenada/.test(c)).length === 1, `${plantilla}: se acumula en puntos, no en condiciones`, `${s.fue()} ${s.tez().condiciones}`);
  if (otra) { const u = mk(); u.criatura("M", plantilla); u.golpe("M", otra, 1); t(u.fue() === 16, `${plantilla}: «${otra}» no drena`); }
  { const u = mk(); u.criatura("M", plantilla); dados([20, 1]); u.E("atacar", { atacante: "M", objetivo: "Tez", arma, dano: "1d4", sin_estado: true }); liberarDados(); t(u.fue() === 16, `${plantilla}: fallar el ataque no drena`); }
  for (const version of [1, null]) { const u = mk({ version }); u.criatura("M", plantilla); const x = u.golpe("M", arma, 1);
    t(u.fue() === 16 && !u.tiene(/^fuerza drenada/) && !u.tez().mermada && !u.tez().drena_marca && !/drena/i.test(x.contenido + x.aviso), `${plantilla}: ${version ? "versión 1" : "sin regla"}, nada`); }
  const c = buscarCriatura(plantilla)!;
  t(!/drena/i.test(fichaCriatura(c)) && /Drenaje de Fuerza/.test(fichaCriatura(c, true, false, false, true)), `${plantilla}: la ficha solo lo menciona si se pide`);
  t(/Drenaje de Fuerza/.test(consultaDeEstado(mk().p, "criatura", plantilla) ?? "") && consultaDeEstado(mk({ version: 1 }).p, "criatura", plantilla) === null, `${plantilla}: consultar_reglas lo menciona solo en partidas con la regla`);
  for (const version of [2, 1]) { const u = mk({ version }); u.criatura("M", plantilla); t(/Drenaje de Fuerza/.test(estadoParaDM(u.p)) === (version === 2), `${plantilla}: el estado del DM, versión ${version}`); }
}

// ------------------------------------------------------------------ textos
{ const v2 = mk(), v1 = mk({ version: 1 });
  t(/ligada a un estado/.test(consultarReglas("descansos")) && consultaDeEstado(v2.p, "estados") === null, "consultar_reglas: regla nueva");
  t(/cortar la hemorragia no devuelve nada/.test(consultaDeEstado(v1.p, "estados") ?? "") && !/ligada a un estado/.test(consultaDeEstado(v1.p, "descansos") ?? ""), "consultar_reglas: la versión 1 conserva su texto");
  drenado(v2);
  t(/vuelve entera en cuanto ese estado/.test(ayuda(v2.p, "Tez", "fuerza", "").cuerpo.join(" ")) && /arrancado la fuerza/.test(ayuda(v2.p, "Tez", "condicion", DRENADA).cuerpo.join(" ")), "ayuda de la Fuerza y del estado");
  t(/FUE 16 → 12 \(drenaje\)/.test(fichaTexto(v2.tez())), "la ficha enseña la causa", fichaTexto(v2.tez()).split("\n").find((l) => /FUE/.test(l))); }
t(sistemaWeb().length === 59454, "sistemaWeb sigue en 59.454", `${sistemaWeb().length}`);

// ------------------------------------------------------------------ fuzz: ninguna merma sin su estado
const ESTADO = { hemorragia: /^hemorragia/i, debilitado: /^debilitad/i, drenaje: /^fuerza drenada/i, hambre: /^famélico/i, sed: /^deshidratado/i, enfermedad: /^enfermedad (grave|cr)/i };
let estadoAzar = 1;
const mulberry = (): number => { estadoAzar = (estadoAzar + 0x6d2b79f5) | 0; let x = Math.imul(estadoAzar ^ (estadoAzar >>> 15), 1 | estadoAzar); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return (x ^ (x >>> 14)) >>> 0; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b) => { b[0] = mulberry(); return b; };
let pasos = 0, fallos: string[] = [], conMerma = 0, desmayos = 0;
for (let semilla = 0; semilla < 80; semilla++) {
  estadoAzar = 1000 + semilla;
  const azar = <T>(a: T[]): T => a[Math.floor((mulberry() / 0x100000000) * a.length)];
  const s = mk({ fue: 6 + (semilla % 8) });
  for (const [n, c] of [["B", "Banshee del Velo"], ["L", "Lich"], ["W", "Wendigo"], ["G", "Ghul de las fosas"]]) s.criatura(n, c);
  const CONDS = ["hemorragia", "debilitado", DRENADA, "famélico", "deshidratado", "enfermedad grave: x (y)", "enfermedad crítica: x (y)", "inconsciente", "envenenado"];
  const acciones: (() => void)[] = [
    () => s.poner(azar(CONDS)), () => s.quitar(azar(CONDS)), () => s.E("condicion", { objetivo: "Tez", accion: "quitar", condicion: azar(CONDS) }),
    () => s.sangrar(1 + (mulberry() % 9)), () => s.E("detener_hemorragia", { paciente: "Tez", sanador: "Sol", metodo: "vendaje" }),
    () => s.E("tiempo", { avanzar: { horas: 1 + (mulberry() % 80) } }), () => s.E("sustento", { accion: "comer", libre: true }), () => s.E("sustento", { accion: "beber", libre: true }),
    () => s.E("descanso", { tipo: azar(["corto", "largo"]) }), () => s.E("pasar_tiempo", { dias: 1, calidad: azar(["precario", "reposo", "esfuerzo"]) }),
    () => s.E("atacar", { atacante: azar(["B", "L", "W", "G"]), objetivo: "Tez", dano: "1d4" }), () => s.E("atacar", { atacante: "W", objetivo: "Tez", arma: "Mordisco", dano: "1d4" }),
    () => s.E("iniciativa", { participantes: ["Tez", "Sol", "B"] }), () => s.E("siguiente_asalto", {}), () => s.E("terminar_combate", {}),
    () => { s.tez().inventario.push("Esencia Clara"); s.E("usar_vial", { vial: "Esencia Clara", receptor: "Tez", portador: "Sol" }); },
    () => { const copia = JSON.parse(JSON.stringify(s.p)); normalizarPartida(copia); Object.assign(s.p, copia); },
    () => s.E("modificar_personaje", { nombre: "Tez", pv_cambio: 60 }),
  ];
  for (let i = 0; i < 250; i++) {
    azar(acciones)(); pasos++;
    const q = s.tez(); if (q.condiciones.includes("muerto")) break;
    const causas = causasMerma(q);
    if (causas.length) conMerma++; if (s.caido()) desmayos++;
    const huerfana = [...causas.map(([k]) => k), ...Object.keys(q.mermada ?? {})].find((k) => !s.tiene(ESTADO[k as keyof typeof ESTADO]));
    if (huerfana) fallos.push(`${semilla}/${i}: merma «${huerfana}» sin estado [${q.condiciones}] ${JSON.stringify(q.mermada)}`);
    if (s.fue() < 1) fallos.push(`${semilla}/${i}: FUE ${s.fue()}`);
    if (s.caido() !== (mermaFue(q) > 0 && s.fue() <= 3)) fallos.push(`${semilla}/${i}: desmayo incoherente FUE ${s.fue()} merma ${mermaFue(q)} [${q.condiciones}]`);
    if (fallos.length) break;
  }
}
t(!fallos.length && pasos > 3000 && conMerma > 500 && desmayos > 20, `fuzz: ${pasos} acciones, ${conMerma} con merma, ${desmayos} con desmayo, ninguna merma sin estado`, fallos.slice(0, 3).join(" | "));

console.log(`\n${ok} ok, ${mal} fallas`); process.exit(mal ? 1 : 0);
