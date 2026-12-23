// Subclases del Segador (src/segador_subclases*.ts, docs/SEGADOR_SUBCLASES.md): elección única, niveles 3/6/10/14, cada rasgo, sin cadenas de golpes, partidas sin interruptor
// y con la versión 1, ida y vuelta por JSON. Datos sintéticos; criatura del bestiario público.
import { nuevaPartida, normalizarPartida, fichaTexto, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
import { recursosDe } from "../../src/recursos.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { ayuda, fichaClicable } from "../../src/ayuda.ts";
import { consultaDeEstado } from "../../src/navegador.ts";
import { caEfectiva } from "../../src/manos.ts";
import { bonoDeudaAfilada, RASGOS_SUB_SEGADOR, rangoSeg } from "../../src/segador_subclases_base.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
/** Muchos d20 de `v` (los demás dados salen al azar). */
const d20 = (v: number, n = 30) => iniciarRegistroDados(Array.from({ length: n }, () => ({ caras: 20, valor: v })));
const N3 = 3, N6 = nvl(4), N10 = nvl(8), N14 = nvl(12);

interface Op { nivel?: number; sub?: string; version?: number; lobos?: number; pv?: number; lejos?: boolean; armadura?: string; combate?: boolean }
function mk(o: Op = {}) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (o.version === 0) delete p.reglas_segador; else if (o.version) p.reglas_segador = o.version;
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Nix", jugador: "Ana", raza: "Humano del Faro", clase: "Segador", nivel: o.nivel ?? 5, pv_max: 60, ca: 12, dote: "Alerta", atributos: { fue: 10, des: 12, con: 14, int: 10, sab: 12, car: 18 }, inventario: [o.armadura ?? "Armadura de cuero"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Bea", raza: "Humano del Faro", clase: "Berserker de Ceniza", nivel: o.nivel ?? 5, pv_max: 40, ca: 14, atributos: { fue: 16, des: 12, con: 14, int: 10, sab: 10, car: 8 }, inventario: ["Espada larga"] });
  const lobos: string[] = [];
  for (let i = 0; i < (o.lobos ?? 2); i++) { E("aparecer_criatura", { nombre: i ? `Lobo ${i + 1}` : "Lobo", plantilla: "Lobo de Ceniza", repetir: true }); lobos.push(i ? `Lobo ${i + 1}` : "Lobo"); }
  for (const l of lobos) { const j = p.jefes[l]; if (j) { j.pv_max = 500; j.pv = o.pv ?? 500; } }
  if (o.combate !== false) {
    E("iniciativa", { participantes: ["Nix", "Aldo", ...lobos] });
    E("plano", { escena: "sala", poner: [{ nombre: "Nix" }] });
    E("plano", { poner: [{ nombre: "Aldo", ref: "Nix", direccion: "O", metros: o.lejos ? 12 : 2 }, ...lobos.map((l, i) => ({ nombre: l, ref: "Nix", direccion: ["N", "E", "S", "NE"][i % 4], metros: 1.5 }))] });
  }
  const nix = () => p.personajes["Nix"], aldo = () => p.personajes["Aldo"];
  const lobo = (n = "Lobo") => p.jefes[n];
  if (o.sub) E("modificar_personaje", { nombre: "Nix", subclase: o.sub });
  E("guadana", { quien: "Nix", accion: "invocar" });
  if (o.combate !== false) E("siguiente_asalto", {}); // invocarla gastó la acción adicional
  const golpe = (obj = "Lobo", extra: object = {}) => E("atacar", { atacante: "Nix", objetivo: obj, arma: "Guadaña de Neter", dano: "1d10+4", ...extra });
  const usa = (recurso: string, extra: object = {}) => E("usar_recurso", { quien: "Nix", recurso, ...extra });
  const asalto = () => E("siguiente_asalto", {});
  const ataques = (r: any) => (txt(r).match(/Nix \(?[^)\n]*\)? ?ataca a|Nix [^\n]*ataca a/g)?.length ?? 0);
  return { p, E, nix, aldo, lobo, golpe, usa, asalto, ataques };
}
const golpes = (r: any) => txt(r).split("\n").filter((l) => /^Nix\b.*ataca a .* con Guadaña/.test(l)).length;

// ---- interruptor y versiones
{ const m = mk();
  t(m.p.reglas_segador === 4 && m.nix().reglas_segador === 4, "partida nueva: reglas_segador 4");
  for (const v of [0, 1]) {
    const x = mk({ version: v, nivel: N14 });
    const r = x.E("modificar_personaje", { nombre: "Nix", subclase: "Filo de la siega" });
    t(r.error && /antes de las subclases/.test(txt(r)) && !x.nix().subclase, `versión ${v}: no hay subclase`, txt(r).slice(0, 90));
    t(!/Subclase/.test(fichaTexto(x.nix())), `versión ${v}: la ficha no habla de subclases`);
    const ida = normalizarPartida(JSON.parse(JSON.stringify(x.p)));
    t((ida.reglas_segador ?? 0) === v && (ida.personajes["Nix"].reglas_segador ?? 0) === v, `versión ${v}: normalizarPartida no la sube tras JSON`);
    x.nix().subclase = "filo"; // aunque alguien la escriba a mano, sin versión 2 no hace nada
    t(!recursosDe(x.nix()).some((q) => q.def.nombre === "Cosecha total") && golpes(x.golpe()) === 1, `versión ${v}: una subclase escrita a mano no activa nada`);
  }
}

// ---- elección: nivel 3, una sola vez, no se cambia
{ const m = mk({ nivel: 2 });
  t(/nivel 3/.test(txt(m.E("modificar_personaje", { nombre: "Nix", subclase: "Sembrador" }))) && !m.nix().subclase, "antes del nivel 3 no");
  const n = mk({ nivel: N3 });
  t(/aún sin elegir \(Filo de la siega, Sembrador, Pastor de sombras, Acreedor\)/.test(fichaTexto(n.nix())), "aviso en la ficha desde el nivel 3");
  t(!n.E("modificar_personaje", { nombre: "Nix", subclase: "Pastor de sombras" }).error && n.nix().subclase === "pastor", "se elige");
  const r = n.E("modificar_personaje", { nombre: "Nix", subclase: "Acreedor" });
  t(r.error && /ya eligió la subclase Pastor de sombras: no se cambia\.$/m.test(txt(r)) && !/magia|rito/.test(txt(r)) && n.nix().subclase === "pastor", "no se cambia y el mensaje lo dice", txt(r));
  t(n.E("modificar_personaje", { nombre: "Nix", subclase: "Nigromante" }).error, "subclase desconocida");
  n.E("guardar_personaje", { nombre: "Nix", jugador: "Ana", raza: "Humano del Faro", clase: "Segador", nivel: N3, pv_max: 60, ca: 12, atributos: { fue: 10, des: 12, con: 14, int: 10, sab: 12, car: 18 } });
  t(n.nix().subclase === "pastor" && n.nix().reglas_segador === 4, "volver a guardar la ficha la conserva");
  const ida = normalizarPartida(JSON.parse(JSON.stringify(n.p)));
  t(ida.personajes["Nix"].subclase === "pastor" && ida.reglas_segador === 4, "ida y vuelta por JSON");
}

// ---- rangos, ficha pulsable, ayuda
for (const [id, nombre] of [["filo", "Filo de la siega"], ["sembrador", "Sembrador"], ["pastor", "Pastor de sombras"], ["acreedor", "Acreedor"]] as const) {
  for (const [nivel, rango] of [[N3, 1], [N6 - 1, 1], [N6, 2], [N10 - 1, 2], [N10, 3], [N14 - 1, 3], [N14, 4]] as const) {
    const m = mk({ nivel, sub: nombre, combate: false });
    if (rangoSeg(m.nix()) !== rango) t(false, `${nombre} nivel ${nivel}: rango ${rango}`, String(rangoSeg(m.nix())));
  }
  const m = mk({ nivel: N14, sub: nombre });
  const f = fichaTexto(m.nix());
  t(RASGOS_SUB_SEGADOR[id].every((r) => f.includes(r)) && f.includes(`Subclase ${nombre} (rango 4/4)`), `${nombre}: la ficha enseña los cuatro rasgos`);
  const k = fichaClicable(m.nix()).flat().filter((s) => s.k).map((s) => s.t);
  t([nombre, ...RASGOS_SUB_SEGADOR[id]].every((r) => k.includes(r)), `${nombre}: subclase y rasgos pulsables`, k.join("|"));
  t(RASGOS_SUB_SEGADOR[id].every((r) => ayuda(m.p, "Nix", "rasgo", r)!.cuerpo.join(" ").length > 30), `${nombre}: cada rasgo tiene ayuda`);
}
t(N3 === 3 && N6 === 6 && N10 === 10 && N14 === 14, "niveles reales 3, 6, 10 y 14", `${N6} ${N10} ${N14}`);

// ---- FILO: golpe extra al matar, una vez por asalto, sin cadena
{ const m = mk({ nivel: N3, sub: "Filo", lobos: 4, pv: 1 });
  d20(18); const r = m.golpe(); liberarDados();
  t(golpes(r) === 2 && /Segada sin pausa/.test(txt(r)) && Object.keys(m.p.jefes).length === 2, "mata y golpea otra vez; el golpe extra que mata no encadena", `${golpes(r)} ${Object.keys(m.p.jefes)}`);
  const vivo = Object.keys(m.p.jefes)[0];
  m.asalto(); d20(18); const r2 = m.golpe(vivo); liberarDados();
  t(golpes(r2) === 2 && Object.keys(m.p.jefes).length === 0, "al asalto siguiente vuelve a tenerlo");
  const s = mk({ nivel: N3, sub: "Sembrador", lobos: 3, pv: 1 }); d20(18); t(golpes(s.golpe()) === 1, "otra subclase no golpea dos veces"); liberarDados(); }
// ---- FILO: CA
{ const a = mk({ nivel: N6, sub: "Filo" }), b = mk({ nivel: N6, sub: "Sembrador" }), c = mk({ nivel: N6 - 1, sub: "Filo" });
  t(caEfectiva(a.nix()) === caEfectiva(b.nix()) + 1 && caEfectiva(c.nix()) === caEfectiva(b.nix()), "+1 CA con la guadaña desde el nivel 6");
  a.E("guadana", { quien: "Nix", accion: "despedir" }); b.E("guadana", { quien: "Nix", accion: "despedir" });
  t(caEfectiva(a.nix()) === caEfectiva(b.nix()), "sin guadaña, no");
  const e = mk({ nivel: N6, sub: "Filo", armadura: "Armadura de escamas" }), f = mk({ nivel: N6, sub: "Sembrador", armadura: "Armadura de escamas" });
  t(caEfectiva(e.nix()) === caEfectiva(f.nix()), "con armadura media, no"); }
// ---- FILO: crítico 19-20 contra heridos
{ const m = mk({ nivel: N10, sub: "Filo" }); m.lobo().pv = 200; d20(19); t(/CRÍTICO/i.test(txt(m.golpe())), "19 es crítico contra un herido"); liberarDados();
  const n = mk({ nivel: N10, sub: "Filo" }); d20(19); t(!/→ (¡)?CRÍTICO/i.test(txt(n.golpe())), "no contra quien está entero"); liberarDados();
  const s = mk({ nivel: N10, sub: "Sembrador" }); s.lobo().pv = 200; d20(19); t(!/→ (¡)?CRÍTICO/i.test(txt(s.golpe())), "ni para otra subclase"); liberarDados(); }
// ---- FILO: Cosecha total y Avatar
{ const m = mk({ nivel: N14, sub: "Filo", lobos: 3 });
  d20(15); const r = m.usa("Cosecha total"); liberarDados();
  t(!r.error && golpes(r) === 3 && [1, 2, 3].every((i) => m.lobo(i === 1 ? "Lobo" : `Lobo ${i}`).pv < 500), "un golpe a cada enemigo al alcance", txt(r).slice(0, 150));
  t(m.golpe().error, "ocupa la acción de atacar");
  m.asalto(); t(/ya gastó/.test(txt(m.usa("Cosecha total"))), "1 por descanso largo");
  t(!mk({ nivel: N14 - 1, sub: "Filo" }).nix().gastados && !recursosDe(mk({ nivel: N14 - 1, sub: "Filo" }).nix()).some((x) => x.def.nombre === "Cosecha total"), "antes del nivel 14 no existe");
  const a = mk({ nivel: nvl(15), sub: "Filo", lobos: 2 });
  d20(15); const ra = a.usa("Avatar de la cosecha"); liberarDados();
  t(!ra.error && golpes(ra) === 2 && !a.nix().gastados?.["Cosecha total"], "al entrar en el Avatar golpea a todos sin gastar el uso", txt(ra).slice(0, 150));
  d20(15); t(!a.golpe().error, "y le queda la acción de atacar"); liberarDados(); }
// ---- FILO: sin cadenas infinitas con todo junto (Siega ancha + Ataque adicional + Avatar + golpe extra)
{ let max = 0, total = 0;
  for (const pv of [1, 500]) {
    const m = mk({ nivel: nvl(15), sub: "Filo", lobos: 4, pv });
    m.nix().invocaciones = ["Siega ancha"]; m.E("invocacion", { quien: "Nix", accion: "usar", nombre: "Siega ancha" });
    d20(18); const r = [m.usa("Avatar de la cosecha"), m.golpe(), m.golpe(), m.golpe()]; liberarDados();
    total = r.reduce((s, x) => s + golpes(x), 0); max = Math.max(max, total);
  }
  t(max <= 4 + 2 + 1 + 1, "como mucho: los de la Cosecha, los dos de la acción, uno de la Siega y uno extra", String(max)); }

// ---- SEMBRADOR: raíces
{ const m = mk({ nivel: N3, sub: "Sembrador", lobos: 2 }); m.lobo().pv = 1;
  d20(10, 1); iniciarRegistroDados([{ caras: 20, valor: 18 }, { caras: 20, valor: 1 }, { caras: 20, valor: 1 }, { caras: 20, valor: 1 }]); const r = txt(m.golpe()); liberarDados();
  t(/Raíces de Neter brotan.*\(3 m/.test(r) && (m.lobo("Lobo 2").condiciones ?? []).some((c) => /retenido/.test(c)) && m.aldo().condiciones.some((c) => /retenido/.test(c)) && !m.nix().condiciones.some((c) => /retenido/.test(c)), "raíces de 3 m: atrapan a enemigos y aliados, no al Segador", r.slice(-300));
  m.asalto(); m.asalto(); t(!(m.lobo("Lobo 2").condiciones ?? []).some((c) => /retenido/.test(c)), "el retenido acaba solo");
  const c = mk({ nivel: N10, sub: "Sembrador", lobos: 2 }); c.lobo().pv = 1;
  iniciarRegistroDados([{ caras: 20, valor: 18 }, { caras: 20, valor: 1 }, { caras: 20, valor: 1 }]); const rc = txt(c.golpe()); liberarDados();
  t(/\(6 m/.test(rc) && (c.lobo("Lobo 2").condiciones ?? []).some((x) => /retenido/.test(x)) && !c.aldo().condiciones.some((x) => /retenido/.test(x)), "nivel 10: 6 m y sin tocar aliados");
  const d = mk({ nivel: N3, sub: "Sembrador", lobos: 3 }); d.lobo().pv = 1; d20(18); t(/Raíces/.test(txt(d.E("descarga", { quien: "Nix", objetivo: "Lobo" }))), "también con la Descarga"); liberarDados(); }
{ const m = mk({ nivel: N10 - 1, sub: "Sembrador", lobos: 2 }); m.lobo().pv = 1; // hasta el nivel 10 las raíces también atrapan a los aliados (decisión del usuario)
  iniciarRegistroDados([{ caras: 20, valor: 18 }, { caras: 20, valor: 1 }, { caras: 20, valor: 1 }]); m.golpe(); liberarDados();
  t(m.aldo().condiciones.some((c) => /retenido/.test(c)), "nivel 9: las raíces aún atrapan a los aliados"); }
// ---- SEMBRADOR: Savia compartida
{ const m = mk({ nivel: N6, sub: "Sembrador" });
  t(recursosDe(m.nix()).some((x) => x.def.nombre === "Quemar un alma"), "quema almas desde el nivel 6");
  m.nix().almas = [{ nombre: "X", habilidad: "—", valor: 2, segada: true }]; m.nix().pv = 20; m.aldo().pv = 10;
  t(/solo puede quemar un alma para curar/.test(txt(m.usa("Quemar un alma", { opcion: "golpe" }))) && m.nix().almas!.length === 1, "en el 6 solo para curar");
  const r = txt(m.usa("Quemar un alma", { opcion: "curar", objetivos: ["Aldo"] }));
  const cura = m.nix().pv - 20;
  t(/Savia compartida/.test(r) && cura > 0 && m.aldo().pv - 10 === cura, "el aliado recupera lo mismo", `${cura} ${m.aldo().pv - 10}`);
  const n = mk({ nivel: N6, sub: "Filo" }); t(!recursosDe(n.nix()).some((x) => x.def.nombre === "Quemar un alma"), "las demás, desde el 7"); }
// ---- SEMBRADOR: Raíz de vida
{ const m = mk({ nivel: N14, sub: "Sembrador" }); m.aldo().pv = 5;
  m.E("modificar_personaje", { nombre: "Aldo", pv_cambio: -9 });
  t(m.aldo().pv === 1 && !m.aldo().muerte, "un aliado que cae queda en 1");
  m.E("modificar_personaje", { nombre: "Aldo", pv_cambio: -9 }); t(m.aldo().pv === 0, "solo una vez por descanso largo");
  const n = mk({ nivel: N14 - 1, sub: "Sembrador" }); n.aldo().pv = 5; n.E("modificar_personaje", { nombre: "Aldo", pv_cambio: -9 }); t(n.aldo().pv === 0, "antes del nivel 14 no"); }

// ---- PASTOR
{ const m = mk({ nivel: N3, sub: "Pastor" });
  const r = txt(m.usa("Sombra del caído"));
  const s = () => m.p.combate!.pnj["Sombra de Nix"];
  t(!!s()?.aliado && s().pv === 7 && s().invocado?.dano === "1d4" && !!m.p.plano!.puntos["Sombra de Nix"] && !!m.p.plano!.puntos["Nix"], "la sombra aparece como PNJ aliado débil junto a él", r);
  t(m.p.combate!.orden.every((o) => o.nombre !== "Sombra de Nix"), "no entra en la iniciativa");
  t(m.E("atacar", { atacante: "Sombra de Nix", objetivo: "Lobo" }).error, "en el mismo asalto la llamada ya usó la acción adicional");
  t(/una sombra a la vez/.test(txt(m.asalto() && m.usa("Sombra del caído"))), "solo una a la vez");
  m.E("plano", { poner: [{ nombre: "Sombra de Nix", ref: "Lobo", direccion: "O", metros: 1.5 }] });
  m.asalto(); d20(18); const a = m.E("atacar", { atacante: "Sombra de Nix", objetivo: "Lobo" }); liberarDados();
  t(!a.error && m.lobo().pv < 500 && !!m.p.combate!.turnos!["Nix"].adicional, "ataca por orden suya (acción adicional)", txt(a).slice(0, 120));
  s().pv = 0; m.asalto(); t(/ya cayó/.test(txt(m.usa("Sombra del caído"))), "caída, no vuelve a llamarse");
  m.E("terminar_combate", {}); t(!m.p.combate, "se borra al terminar el combate"); }
{ const m = mk({ nivel: N6, sub: "Pastor" }); m.usa("Sombra del caído");
  const r = m.usa("Sombra que distrae", { objetivo: "Aldo" });
  t(!r.error && m.p.combate!.turnos!["Aldo"].ayuda?.por === "Sombra de Nix", "distrae: ventaja al siguiente ataque del aliado", txt(r));
  t(/ya distrajo/.test(txt(m.usa("Sombra que distrae", { objetivo: "Aldo" }))), "una vez por asalto");
  t(m.usa("Sombra que distrae", { objetivo: "Nix" }).error && m.usa("Ojos de la sombra").error, "no a sí mismo; los ojos son del nivel 10");
  const o = mk({ nivel: N10, sub: "Pastor", combate: false }); t(/hasta 100 m/.test(txt(o.usa("Ojos de la sombra", { objetivo: "la torre" }))), "ve por la sombra fuera de combate"); }
{ const m = mk({ nivel: N14, sub: "Pastor" }); m.usa("Sombra del caído"); const s = m.p.combate!.pnj["Sombra de Nix"]; s.pv = 0;
  m.asalto(); m.nix().almas = [{ nombre: "X", habilidad: "—", valor: 2, segada: true }];
  t(/vuelve a alzarse/.test(txt(m.usa("Quemar un alma", { opcion: "curar" }))) && s.pv === s.pv_max, "al quemar un alma vuelve con todos sus PV");
  const n = mk({ nivel: N14 - 1, sub: "Pastor" }); n.usa("Sombra del caído"); n.p.combate!.pnj["Sombra de Nix"].pv = 0; n.nix().almas = [{ nombre: "X", habilidad: "—", valor: 2, segada: true }]; n.usa("Quemar un alma", { opcion: "curar" });
  t(n.p.combate!.pnj["Sombra de Nix"].pv === 0, "antes del nivel 14 no"); }

// ---- ACREEDOR
{ const m = mk({ nivel: N3, sub: "Acreedor" }); const peligro = m.lobo().definicion.peligro;
  m.nix().deuda = 8; t(!m.usa("Marca del acreedor", { objetivo: "Lobo" }).error && m.nix().marca?.nombre === "Lobo", "marca (acción adicional)");
  m.asalto(); m.usa("Marca del acreedor", { objetivo: "Lobo 2" }); t(m.nix().marca?.nombre === "Lobo 2", "una a la vez");
  m.asalto(); m.usa("Marca del acreedor", { objetivo: "Lobo" });
  m.lobo().pv = 1; d20(18); const r = txt(m.golpe()); liberarDados();
  t(m.nix().deuda === 8 - 2 * peligro && !m.nix().marca && /el doble/.test(r), "matada con su guadaña paga el doble", `${m.nix().deuda}`);
  m.asalto(); m.usa("Marca del acreedor", { objetivo: "Lobo 2" }); m.E("danar_criatura", { nombre: "Lobo 2", cantidad: 600 });
  t(m.nix().deuda === Math.max(0, 8 - 4 * peligro) && !m.nix().marca, "muera como muera, paga el doble", `${m.nix().deuda}`); }
for (const [version, tope] of [[undefined, 3], [2, 6]] as const) { // el tope de traspaso depende de la versión de la partida
  const m = mk({ nivel: N6, sub: "Acreedor", ...(version ? { version } : {}) }); m.nix().deuda = 14; m.usa("Marca del acreedor", { objetivo: "Lobo" });
  const r = txt(m.usa("Traspasar la deuda"));
  t(m.nix().deuda === 11 && m.lobo().pv === 497 && r.includes(`3/${tope}`), `versión ${version ?? 4}: traspasa 3 y la marca sufre 3`, r);
  t(/este asalto/.test(txt(m.usa("Traspasar la deuda"))), "una vez por asalto");
  if (tope === 6) { m.asalto(); m.usa("Traspasar la deuda"); }
  m.asalto();
  t(m.nix().deuda === 14 - tope && /tope/.test(txt(m.usa("Traspasar la deuda"))) && m.lobo().pv === 500 - tope, `tope de ${tope} por combate`);
  const texto = JSON.stringify(ayuda(m.p, "Nix", "rasgo", "Traspasar la deuda"));
  t(texto.includes(`Hasta ${tope} por combate`), `la ayuda dice ${tope}`, texto.slice(0, 200));
  const reglas = consultaDeEstado(m.p, "clase", "Segador") ?? consultarReglas("clase", "Segador");
  t(reglas.includes(`${tope} puntos por combate`), `consultar_reglas dice ${tope}`); }
{ t(bonoDeudaAfilada({ clase: "Segador", nivel: N10, reglas_segador: 2, subclase: "acreedor", deuda: 4 }) === 0 && [5, 10, 13].every((d, i) => bonoDeudaAfilada({ clase: "Segador", nivel: N10, reglas_segador: 2, subclase: "acreedor", deuda: d }) === i + 1) && bonoDeudaAfilada({ clase: "Segador", nivel: N10 - 1, reglas_segador: 2, subclase: "acreedor", deuda: 14 }) === 0, "Deuda afilada: +1/+2/+3 con 5/10/13, desde el nivel 10");
  const m = mk({ nivel: N10, sub: "Acreedor" }); m.nix().deuda = 10; d20(15); t(/Deuda afilada: \+2/.test(txt(m.golpe())), "se suma al golpe de guadaña"); liberarDados(); }
{ const m = mk({ nivel: N14, sub: "Acreedor" }); m.usa("Marca del acreedor", { objetivo: "Lobo" }); m.nix().deuda = 14; const pv = m.nix().pv;
  const r = txt(m.E("hablar_con_muertos", { quien: "Nix", objetivo: "un cadáver" }));
  t(!/NETER COBRA/.test(r) && /paga la marca|recae en Lobo/.test(r) && m.lobo().pv < 500 && m.nix().pv === pv && m.nix().deuda === 11, "al cobrar, paga la marca", r);
  m.nix().deuda = 14; t(/NETER COBRA/.test(txt(m.E("hablar_con_muertos", { quien: "Nix", objetivo: "un cadáver" }))), "solo una vez por descanso largo"); }

// ---- daño a la marca según la versión (BALANCE §53): las partidas de la 2 y la 3 conservan 4d6, también tras JSON
for (const [version, dado] of [[2, "4d6"], [3, "4d6"], [4, "1d6"]] as const) {
  const m = mk({ nivel: N14, sub: "Acreedor", version }); m.usa("Marca del acreedor", { objetivo: "Lobo" }); m.nix().deuda = 14;
  const p = normalizarPartida(JSON.parse(JSON.stringify(m.p)));
  const r = txt(ejecutar("hablar_con_muertos", { quien: "Nix", objetivo: "un cadáver" }, p));
  t(p.reglas_segador === version && p.personajes["Nix"].reglas_segador === version && r.includes(`(${dado} [`) && p.personajes["Nix"].deuda === 11, `versión ${version}: la marca paga ${dado} y la Deuda baja a 11`, r);
  t(JSON.stringify(ayuda(p, "Nix", "rasgo", "Que pague la marca")).includes(`(${dado} necrótico)`), `versión ${version}: la ayuda dice ${dado}`);
  t((consultaDeEstado(p, "clase", "Segador") ?? consultarReglas("clase", "Segador")).includes(`(${dado} necrótico`), `versión ${version}: consultar_reglas dice ${dado}`);
}

// ---- reglas y prompt
{ const r = txt(consultarReglas("clase", "Segador"));
  t(/Subclases del Segador/.test(r) && /FILO DE LA SIEGA/.test(r) && /ACREEDOR/.test(r), "consultar_reglas trae el detalle");
  t(sistemaWeb().length === 59454, "el prompt fijo sigue en 59.454 caracteres", String(sistemaWeb().length)); }

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
