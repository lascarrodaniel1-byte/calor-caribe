import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { BESTIARIO, buscarCriatura, textoBestiario } from "../../src/bestiario.ts";
import { ataquesDeCriatura, legendariasDe } from "../../src/combate.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { TABLA, sortearEncuentro } from "../../src/encuentros.ts";
import { TEMPLES } from "../../src/combate.ts";
import { NOMBRES_PIEZAS, proteccion } from "../../src/armadura.ts";
import { reconocer } from "../../src/condiciones.ts";
import { buscarTema, textoSaber } from "../../src/saber.ts";
import { bestiarioGrupo, descubrirCodice } from "../../src/codice.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
const ejecutarCon = (p: any, n: string, d: object): any => ejecutar(n, d, p);
type Region = Parameters<typeof proteccion>[1];
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const nuevos = ["Ulfhedinn", "Hombre oso", "Gárgola", "Golem de piedra", "Golem de carne", "Elemental de fuego", "Elemental de agua", "Elemental de tierra", "Elemental de aire", "Djinn", "Duende", "Grifo", "Hidra", "Sirena", "Arpía", "Leshen", "Moira"];
t(nuevos.every((n) => BESTIARIO.some((c) => c.nombre === n)), `las ${nuevos.length} criaturas nuevas están en el bestiario`);
t(new Set(BESTIARIO.map((c) => c.nombre)).size === BESTIARIO.length, "sin nombres repetidos");
const malos: string[] = [];
for (const c of BESTIARIO) {
  if (c.temple && !TEMPLES[c.temple]) malos.push(`${c.nombre}: temple «${c.temple}»`);
  for (const b of c.blindaje ?? []) if (!(NOMBRES_PIEZAS as string[]).includes(b)) malos.push(`${c.nombre}: blindaje «${b}»`);
  if (!/^\d+(d\d+(\+\d+)?)?$/.test(c.pv)) malos.push(`${c.nombre}: pv «${c.pv}»`);
  for (const h of c.habilidades) { if (h.salvacion && !h.cd) malos.push(`${c.nombre}/${h.nombre}: salvación sin CD`); if (nuevos.includes(c.nombre) && h.condicion && !reconocer(h.condicion) && !/^agotamiento \d$/.test(h.condicion)) malos.push(`${c.nombre}/${h.nombre}: condición «${h.condicion}» no reconocida`); }
  if (!c.ataques.length || !c.descripcion || !c.region) malos.push(`${c.nombre}: ficha incompleta`);
}
t(malos.length === 0, "todas las fichas tienen temple, blindaje, PV, condiciones y salvaciones válidos", malos.join(" | "));
// cada criatura se puede invocar, golpear y usar sus habilidades sin error
const fallos: string[] = [];
for (const c of BESTIARIO) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("tirar_don_arcano", { jugador: "Ana" }); E("guardar_personaje", { nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 500, ca: 12, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], don_arcano: false, dote: "Terco" });
  const a = E("aparecer_criatura", { nombre: c.nombre }); if (a.error || !(p.jefes[c.nombre]?.pv_max > 0)) { fallos.push(`${c.nombre}: no aparece`); continue; }
  const r = E("atacar", { atacante: c.nombre, objetivo: "Aldo", dano: "1d6" }); if (r.error) fallos.push(`${c.nombre}: atacar → ${String(r.contenido).slice(0, 60)}`);
  for (const h of c.habilidades) { const u = E("habilidad_criatura", { criatura: c.nombre, habilidad: h.nombre, objetivos: ["Aldo"] }); if (u.error && !/recarga|no se ha recargado|no está agarrado|no está incapacitado, tragado ni muerto/i.test(String(u.contenido))) fallos.push(`${c.nombre}/${h.nombre}: ${String(u.contenido).slice(0, 60)}`); }
}
t(fallos.length === 0, "las 40+ criaturas se invocan, atacan y usan sus habilidades sin error", fallos.join(" | "));
const g = bestiarioGrupo(nuevaPartida() as any); t(nuevos.every((n) => g.entradas.some((e) => e.nombre === n)), "las nuevas salen en el bestiario del grupo");
// Ulfhedinn y hombre oso: berserkers que murieron en la furia sin rito
{ const u = BESTIARIO.find((c) => c.nombre === "Ulfhedinn")!, h = BESTIARIO.find((c) => c.nombre === "Hombre oso")!;
  t(u.temple === "no-muerto" && h.temple === "no-muerto" && [u, h].every((c) => c.rasgos.some((r) => /Berserker de Ceniza que murió durante su furia/.test(r)) && c.rasgos.some((r) => /rito de sal y fuego/.test(r))), "ambos son berserkers de Ceniza muertos en plena furia sin rito (no-muertos)");
  t(![u, h].some((c) => /berserker|murió|muerto/i.test(c.descripcion)), "su descripción pública solo cuenta cómo se ven, no su origen");
  const p = nuevaPartida(); normalizarPartida(p); const tm = buscarTema("Ulfhedinn")!; t(buscarTema("Hombre oso")?.id === "caidos" && tm.id === "caidos", "los dos comparten el tema de lore «berserkers caídos»");
  t(/leyenda dice/.test(textoSaber(p, tm, "vulgo")) && !/rito de sal y fuego/.test(textoSaber(p, tm, "vulgo")) && /rito de sal y fuego/.test(textoSaber(p, tm, "letrado")), "el vulgo conoce la leyenda como rumor; los eruditos confirman la verdad");
  const q = nuevaPartida(); normalizarPartida(q); const E = (n: string, d: object): any => ejecutar(n, d, q); E("aparecer_criatura", { nombre: "Ulfhedinn" }); E("danar_criatura", { nombre: "Ulfhedinn", cantidad: 9999 });
  const e = bestiarioGrupo(q).entradas.find((x) => x.nombre === "Ulfhedinn")!; const js = JSON.stringify(e);
  t(/leyenda dice/.test(js) && /rito de sal y fuego/.test(js) && !/Origen \(secreto/.test(js), "tras derrotarlo, su ficha del grupo muestra la leyenda y la verdad erudita, sin la nota secreta del DM"); }
{ const { buscarCriatura } = { buscarCriatura: (n: string) => BESTIARIO.find((c) => c.nombre.toLowerCase() === n.toLowerCase() || c.alias?.some((a) => a.toLowerCase() === n.toLowerCase())) };
  t(buscarCriatura("Hombre lobo")?.nombre === "Ulfhedinn", "«Hombre lobo» es otro nombre del Ulfhedinn");
  const p = nuevaPartida(); normalizarPartida(p); const r = ejecutarCon(p, "aparecer_criatura", { nombre: "Hombre lobo" }); t(!r.error && p.jefes["Hombre lobo"]?.definicion.nombre === "Ulfhedinn", "aparecer_criatura acepta «Hombre lobo»", String(r.contenido).slice(0, 50));
  const u = BESTIARIO.find((c) => c.nombre === "Ulfhedinn")!, h = BESTIARIO.find((c) => c.nombre === "Hombre oso")!;
  t([u, h].every((c) => c.rasgos.some((r) => /Piel fusionada/.test(r)) && c.rasgos.some((r) => /se le fundió con la carne/.test(r))) && /hombre lobo/i.test(u.descripcion) && /hombre oso/i.test(h.descripcion), "la piel se fusiona con ellos: son hombres lobo y hombres oso, no hombres con una piel");
  const { encuentrosDe } = { encuentrosDe: null as any }; void encuentrosDe; }
// Hombre oso con identidad propia (BALANCE §14): misma mecánica y mismo lore de fondo, pero ni descripción ni rasgos ni habilidades copiados del Ulfhedinn
{ const u = BESTIARIO.find((c) => c.nombre === "Ulfhedinn")!, h = BESTIARIO.find((c) => c.nombre === "Hombre oso")!;
  const pal = (x: string) => new Set(x.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length > 3));
  const jac = (a: string, b: string) => { const A = pal(a), B = pal(b); let i = 0; for (const w of A) if (B.has(w)) i++; return i / (A.size + B.size - i); };
  t(h.descripcion !== u.descripcion && jac(h.descripcion, u.descripcion) < 0.3, "Hombre oso: descripción propia, no copia de la del Ulfhedinn", jac(h.descripcion, u.descripcion).toFixed(2));
  t(!h.rasgos.some((r) => u.rasgos.includes(r)), "Hombre oso: ningún rasgo idéntico al del Ulfhedinn", h.rasgos.filter((r) => u.rasgos.includes(r)).join("|"));
  t(!/Furia sin fin|En trance/.test(h.rasgos.join("|")) && h.rasgos.some((r) => /^Furia de cubil/.test(r)) && h.rasgos.some((r) => /^Rabia ciega/.test(r)), "Hombre oso: «Furia de cubil» y «Rabia ciega» en lugar de los rasgos del Ulfhedinn");
  t(h.habilidades.every((x) => !u.habilidades.some((y) => y.descripcion === x.descripcion)), "Hombre oso: ninguna habilidad con la descripción del Ulfhedinn");
  t(h.region !== u.region && h.botin !== u.botin, "Hombre oso: región y botín propios");
  t(h.peligro === 4 && h.vd === "7" && h.pv === "18d10+72" && h.ca === 17 && h.temple === "no-muerto" && h.ataques.length === 3 && h.habilidades.length === 3 && h.habilidades.map((x) => x.nombre).join() === "Abrazo de oso,Rugido de furia,Ceniza de la furia", "Hombre oso: 18d10+72 PV y CA 17 (dureza de BALANCE §19), peligro 4 y VD 7 (§15), no-muerto, ataques y habilidades");
  // BALANCE §19: las cinco criaturas subidas a peligro 4 tienen la dureza real de un P4 (PV medios ≥ 100, CA ≥ 16, dos ataques por acción), sin cambiar peligro ni VD
  const media = (pv: string) => { const m = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(pv)!; return Number(m[1]) * (Number(m[2]) + 1) / 2 + Number(m[3] ?? 0); };
  for (const n of ["Hombre oso", "Elemental de fuego", "Elemental de aire", "Banshee del Velo", "Ulfhedinn"]) { const c = buscarCriatura(n)!; t(c.peligro === 4 && c.vd === "7" && media(c.pv) >= 100 && c.ca >= 16 && c.ataques.some((a) => /\(x2\)/.test(a)), `${n}: peligro 4, VD 7 y dureza de P4 (PV medios ${media(c.pv)}, CA ${c.ca}, ataque doble)`); }
  const cond = (c: typeof h, k: "resistencias" | "inmunidades" | "vulnerabilidades") => JSON.stringify(c[k]);
  t(cond(h, "resistencias") === cond(u, "resistencias") && cond(h, "inmunidades") === cond(u, "inmunidades") && cond(h, "vulnerabilidades") === cond(u, "vulnerabilidades"), "Hombre oso: sus resistencias, inmunidad y vulnerabilidad (datos) no cambian");
  t(h.rasgos.some((r) => /resistencia al daño de corte, punta y contundente no mágico/.test(r)) && h.rasgos.some((r) => /inmune al veneno/.test(r)) && h.rasgos.some((r) => /Llama Gris[^;]*vulnerable/.test(r)), "Hombre oso: la prosa sigue diciendo lo que dicen los datos");
  t(!/ojos de brasa|pelo gris ceniza/i.test(h.descripcion) && /oso/i.test(h.descripcion), "Hombre oso: la descripción pública no repite las frases del Ulfhedinn"); }
// El Juez lleva loriga, yelmo, brigantina y grebas: INTERMEDIO entre las placas completas (un 1d8+4 de espada dejaba pasar ~0,8 PV) y la loriga con yelmo (~3,6); el Djinn es de peligro 3
{ const juez = BESTIARIO.find((c) => c.nombre === "El Juez Sin Ojos")!; const pesos: [Region, number][] = [["cabeza", 1], ["cuello", 1], ["torso", 4], ["abdomen", 3], ["brazos", 4], ["piernas", 7]]; let medio = 0;
  for (const [r, w] of pesos) { const prot = proteccion(juez.blindaje ?? [], r, "corte").valor; let suma = 0; for (let d = 1; d <= 8; d++) suma += Math.max(0, d + 4 - prot); medio += (w / 20) * (suma / 8); }
  t(!(juez.blindaje ?? []).includes("placas_completas") && Math.abs(medio - 1.98) < 0.1, "el Juez intermedio: un 1d8+4 de espada le deja pasar ≈ 2 PV de media (entre ~0,8 de las placas y ~3,6 de loriga con yelmo)", medio.toFixed(2));
  t(juez.ca === 19 && juez.pv === "180" && juez.ataques.length === 1 && /\+11, 2d6\+5/.test(juez.ataques[0]), "el Juez conserva CA 19, 180 PV y su ataque (solo cambia el blindaje)");
  t(BESTIARIO.find((c) => c.nombre === "Djinn")!.peligro === 3 && BESTIARIO.find((c) => c.nombre === "Djinn")!.vd === "6", "Djinn: peligro 3, VD 6"); }
// Gorgon: bestia con forma de toro, aliento petrificante (retenido y luego petrificado) y embestida
{ const G = BESTIARIO.find((c) => c.nombre === "Gorgon")!;
  const buscar = (n: string) => BESTIARIO.find((c) => c.nombre.toLowerCase() === n.toLowerCase()) ?? BESTIARIO.find((c) => c.alias?.some((a) => a.toLowerCase() === n.toLowerCase()));
  t(!!G && G.categoria === "bestia" && G.temple === "bestia" && G.peligro === 3 && G.vd === "7" && BESTIARIO.length === 54, "el Gorgon es una bestia de peligro 3, VD 7 (54 criaturas)");
  t(buscar("Gorgona")?.nombre === "Gorgon" && buscar("Toro de hierro")?.nombre === "Gorgon" && buscarCriatura("Gorgona")?.nombre === "Gorgon", "«Gorgona» y «Toro de hierro» son alias del Gorgon");
  const alias = BESTIARIO.flatMap((c) => [c.nombre, ...(c.alias ?? [])].map((a) => a.toLowerCase())); t(new Set(alias).size === alias.length, "ningún nombre ni alias se repite entre criaturas");
  t((G.blindaje ?? []).length > 0 && G.blindaje!.every((b) => (NOMBRES_PIEZAS as string[]).includes(b)) && !G.blindaje!.includes("placas_completas"), "blindaje válido (escamas naturales), sin ser inmune");
  const pasa = proteccion(G.blindaje ?? [], "torso", "corte").valor; t(pasa > 0 && pasa < 8, "las escamas protegen del filo pero un golpe fuerte atraviesa", String(pasa));
  t(ataquesDeCriatura(G) === 1 && G.ataques.every((a) => !/\(x\d/i.test(a)) && legendariasDe(G) === 0, "economía: un solo ataque por asalto (sin multiataque) y sin acciones legendarias");
  t(G.habilidades.some((h) => h.nombre === "Aliento petrificante" && h.salvacion === "con" && h.recarga === 5 && reconocer(h.condicion ?? "")?.id === "retenido") && G.habilidades.some((h) => h.nombre === "Embestida" && h.salvacion === "fue" && h.cd === 16 && reconocer(h.condicion ?? "")?.id === "derribado"), "aliento (CON, retenido) y embestida (FUE, derribado) con condiciones del catálogo");
  t(!/propuesta|a confirmar/i.test(JSON.stringify(G)) && /hiel de gorgon/.test(G.botin ?? "") && G.rasgos.filter((r) => /^Origen \(secreto/.test(r)).length === 1 && G.rasgos.some((r) => /^Petrificación reversible:/.test(r)) && G.rasgos.some((r) => /^Territorial:/.test(r)), "la cura y el lore están confirmados (sin marcas de propuesta) y el origen conserva el prefijo «Origen (secreto»");
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("tirar_don_arcano", { jugador: "Ana" }); E("guardar_personaje", { nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 500, ca: 12, atributos: { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], don_arcano: false, dote: "Terco" });
  const a = E("aparecer_criatura", { nombre: "Gorgona" }); const pv = p.jefes["Gorgona"]?.pv_max ?? 0;
  t(!a.error && p.jefes["Gorgona"]?.definicion.nombre === "Gorgon" && pv >= 15 * 1 + 45 && pv <= 15 * 10 + 45, "aparecer_criatura crea al Gorgon (por alias) con sus PV", String(pv));
  iniciarRegistroDados(Array.from({ length: 50 }, () => ({ caras: 20, valor: 1 })));
  const r = E("habilidad_criatura", { criatura: "Gorgona", habilidad: "Aliento petrificante", objetivos: ["Aldo"] });
  t(!r.error && /retenido/.test(p.personajes["Aldo"].condiciones.join("|")) && !p.personajes["Aldo"].condiciones.some((c: string) => reconocer(c)?.id === "petrificado"), "el aliento (salvación de CON fallada) deja al personaje retenido, aún no petrificado", String(r.contenido).slice(-160));
  const q = E("condicion", { objetivo: "Aldo", accion: "aplicar", condicion: "petrificado" }); t(!q.error && p.personajes["Aldo"].condiciones.some((c: string) => /petrificado/.test(c)), "el DM resuelve la fase 2 con condicion aplicar «petrificado»", String(q.contenido).slice(0, 80));
  const w = E("condicion", { objetivo: "Aldo", accion: "quitar", condicion: "petrificado" }); t(!w.error && !p.personajes["Aldo"].condiciones.some((c: string) => reconocer(c)?.id === "petrificado"), "y la hiel (el DM) la quita con condicion quitar");
  iniciarRegistroDados(Array.from({ length: 50 }, () => ({ caras: 20, valor: 20 })));
  const ok2 = E("habilidad_criatura", { criatura: "Gorgona", habilidad: "Aliento petrificante", objetivos: ["Aldo"] }); t(/recarga|no se ha recargado/i.test(String(ok2.contenido)) || !ok2.error, "el aliento tiene recarga 5-6 (la segunda vez tira la recarga)");
  liberarDados();
  const q2 = nuevaPartida(); normalizarPartida(q2); const E2 = (n: string, d: object): any => ejecutar(n, d, q2);
  E2("tirar_don_arcano", { jugador: "Ana" }); E2("guardar_personaje", { nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 500, ca: 12, atributos: { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], don_arcano: false, dote: "Terco" });
  E2("aparecer_criatura", { nombre: "Gorgon" });
  iniciarRegistroDados([{ caras: 10, valor: 5 }, { caras: 10, valor: 5 }, { caras: 20, valor: 1 }]);
  const e = E2("habilidad_criatura", { criatura: "Gorgon", habilidad: "Embestida", objetivos: ["Aldo"] }); liberarDados();
  t(!e.error && q2.personajes["Aldo"].condiciones.some((c: string) => /derribado/.test(c)) && q2.personajes["Aldo"].pv === 500 - 15, "la embestida (dados fijos 5+5+5, salvación fallada) hace 15 de daño y derriba", `${q2.personajes["Aldo"].pv} ${q2.personajes["Aldo"].condiciones}`);
  // encuentro
  const enc = TABLA.find((x) => x.id === "gorgon"); t(!!enc && enc.familia === "fauna" && enc.bestiario === "Gorgon" && !!buscarCriatura(enc.bestiario) && enc.cuantos[0] === 1 && enc.cuantos[1] === 1 && enc.regiones.some((r) => /Marca Hueca/.test(r)) && enc.regiones.some((r) => /Agujas/.test(r)) && enc.regiones.some((r) => /Karak/.test(r)) && enc.peligro === G.peligro, "el encuentro «gorgon» (fauna, 1, Marca Hueca/Agujas/Karak) apunta a una plantilla válida");
  // códice del grupo
  const g0 = bestiarioGrupo(nuevaPartida() as any).entradas.find((x) => x.nombre === "Gorgon"); t(!!g0 && g0.secciones.some((s) => s.titulo === "Cómo ataca" && !!s.bloqueada) && g0.secciones.some((s) => s.titulo === "Rasgos y puntos débiles" && !!s.bloqueada), "el Gorgon sale en el bestiario del grupo con «Cómo ataca» y «Rasgos» bloqueados");
  const r3 = nuevaPartida(); normalizarPartida(r3); const E3 = (n: string, d: object): any => ejecutar(n, d, r3); E3("aparecer_criatura", { nombre: "Gorgon" }); E3("danar_criatura", { nombre: "Gorgon", cantidad: 9999 });
  const g1 = bestiarioGrupo(r3).entradas.find((x) => x.nombre === "Gorgon")!; const js = JSON.stringify(g1);
  t(g1.derrotadas === 1 && g1.secciones.every((s) => !s.bloqueada || s.titulo !== "Cómo ataca") && /Aliento petrificante|Cornada/.test(js) && !/Origen \(secreto/.test(js) && !/dioses de la tierra/.test(js) && /Petrificación reversible/.test(js), "al derrotarlo, el grupo ve cómo ataca y sus rasgos, sin la nota secreta del DM");
  const d = nuevaPartida(); normalizarPartida(d); const dd = descubrirCodice(d, { tema: "Gorgona", texto: "Teme al fuego grande" }); t(/Gorgon/.test(dd) && bestiarioGrupo(d).entradas.find((x) => x.nombre === "Gorgon")!.notas.length === 1, "descubrirCodice anota una nota del grupo sobre el Gorgon por alias");
  t(textoBestiario().includes("- Gorgon (peligro 3, VD 7"), "textoBestiario (consultar_reglas bestiario) lista al Gorgon"); }
// Bakunawa: serpiente-dragón marina (monstruo de peligro 5, VD 18), legendaria, con Eclipse, Aliento de marea y retirada al agua
{ const B = BESTIARIO.find((c) => c.nombre === "Bakunawa")!;
  t(!!B && B.categoria === "monstruo" && B.peligro === 5 && B.vd === "18" && B.temple === "bestia" && BESTIARIO.length === 54, "la Bakunawa es un monstruo de peligro 5, VD 18 (54 criaturas)");
  t(buscarCriatura("Devoralunas")?.nombre === "Bakunawa" && buscarCriatura("Serpiente de la luna")?.nombre === "Bakunawa", "«Devoralunas» y «Serpiente de la luna» son alias de la Bakunawa");
  const alias = BESTIARIO.flatMap((c) => [c.nombre, ...(c.alias ?? [])].map((a) => a.toLowerCase())); t(new Set(alias).size === alias.length, "ningún nombre ni alias se repite (con la Bakunawa)");
  t((B.blindaje ?? []).length > 0 && B.blindaje!.every((b) => (NOMBRES_PIEZAS as string[]).includes(b)) && !B.blindaje!.includes("placas_completas"), "blindaje válido (escamas naturales), sin ser inmune");
  const peor = BESTIARIO.filter((c) => c.categoria === "monstruo" && c.nombre !== "Bakunawa").map((c) => Number(c.vd)); t(Number(B.vd) > Math.max(...peor), "su VD supera al de todos los monstruos (es el jefe de campaña de su clase)");
  const k = BESTIARIO.find((c) => c.nombre.startsWith("Kharoth"))!; t(Number(B.vd) < Number(k.vd), "y queda por debajo del dragón antiguo Kharoth (VD 24)");
  t(ataquesDeCriatura(B) === 2 && legendariasDe(B) === 3 && B.rasgos.some((r) => /Resistencia legendaria \(2\/día\)/.test(r)) && B.rasgos.some((r) => /Resaca \(reacción/.test(r)), "economía: 2 ataques por asalto, 3 acciones legendarias, resistencia legendaria y reacción (Resaca)");
  t(/nadar 24 m/.test(B.velocidad) && !/volar/.test(B.velocidad), "nada a 24 m y no vuela");
  t(B.rasgos.some((r) => /^Eclipse del Bakunawa/.test(r) && /desventaja/.test(r)) && B.rasgos.some((r) => /Se sumerge para huir/.test(r) && /retirada/.test(r)), "rasgos únicos: Eclipse (desventaja a la vista) y retirada al agua");
  t(B.habilidades.some((h) => h.nombre === "Eclipse del Bakunawa" && !!h.condicion) && B.habilidades.some((h) => h.nombre === "Aliento de marea" && h.salvacion === "fue" && h.recarga === 5 && reconocer(h.condicion ?? "")?.id === "derribado") && B.habilidades.some((h) => h.nombre === "Tragar" && h.muerte_si_falla_por === undefined && h.salvacion === "fue" && h.cd === 19 && h.recarga === 5 && !h.dano && !!B.traga), "habilidades: Eclipse, Aliento de marea (FUE, derribado) y Tragar (FUE CD 19, estado tragado real: ver t-tragado)");
  t(B.habilidades.every((h) => h.muerte_si_falla_por === undefined) && !/muerte instant/i.test(JSON.stringify(B)), "sin muerte instantánea");
  t(B.habilidades.some((h) => /agua \{accion: sumergir/.test(h.descripcion)), "el Aliento de marea remite al sistema de agua (agua sumergir)");
  t(/PROPUESTA a confirmar/.test(B.botin ?? "") && B.rasgos.some((r) => /^Origen \(secreto/.test(r) && /PROPUESTA/.test(r)), "el origen y las perlas de luna están marcados como propuesta");
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("tirar_don_arcano", { jugador: "Ana" }); E("guardar_personaje", { nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 500, ca: 12, atributos: { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], don_arcano: false, dote: "Terco" });
  const a = E("aparecer_criatura", { nombre: "Devoralunas" }); const pv = p.jefes["Devoralunas"]?.pv_max ?? 0;
  t(!a.error && p.jefes["Devoralunas"]?.definicion.nombre === "Bakunawa" && pv >= 20 + 100 && pv <= 20 * 20 + 100, "aparecer_criatura crea a la Bakunawa (por alias) con sus PV", String(pv));
  iniciarRegistroDados(Array.from({ length: 50 }, () => ({ caras: 20, valor: 1 })));
  const r = E("habilidad_criatura", { criatura: "Devoralunas", habilidad: "Aliento de marea", objetivos: ["Aldo"] });
  t(!r.error && /derribado/.test(p.personajes["Aldo"].condiciones.join("|")) && p.personajes["Aldo"].pv < 500, "el Aliento de marea (salvación de FUE fallada) daña y derriba", String(r.contenido).slice(-120));
  const e = E("habilidad_criatura", { criatura: "Devoralunas", habilidad: "Eclipse del Bakunawa", objetivos: ["Aldo"] });
  t(!e.error && p.personajes["Aldo"].condiciones.some((c: string) => /eclipse/i.test(c)), "el Eclipse deja la condición «bajo el eclipse» sin salvación", String(e.contenido).slice(-120));
  const q = E("agua", { accion: "sumergir", quienes: ["Aldo"] }); t(!q.error && !!p.personajes["Aldo"].sumergido, "el DM lo arrastra al mar con agua sumergir (sistema de agua)");
  liberarDados();
  // encuentro
  const enc = TABLA.find((x) => x.id === "bakunawa"); t(!!enc && enc.familia === "monstruos" && enc.bestiario === "Bakunawa" && !!buscarCriatura(enc.bestiario) && enc.cuantos[0] === 1 && enc.cuantos[1] === 1 && enc.momento === "noche" && enc.mar === true && enc.regiones.length === 0 && enc.peligro === B.peligro, "el encuentro «bakunawa» (1, de noche, solo en el mar) apunta a una plantilla válida");
  // códice del grupo
  const g0 = bestiarioGrupo(nuevaPartida() as any).entradas.find((x) => x.nombre === "Bakunawa"); t(!!g0 && g0.secciones.some((s) => s.titulo === "Cómo ataca" && !!s.bloqueada) && g0.secciones.some((s) => s.titulo === "Rasgos y puntos débiles" && !!s.bloqueada), "la Bakunawa sale en el bestiario del grupo con «Cómo ataca» y «Rasgos» bloqueados");
  const r3 = nuevaPartida(); normalizarPartida(r3); const E3 = (n: string, d: object): any => ejecutar(n, d, r3); E3("aparecer_criatura", { nombre: "Bakunawa" }); E3("danar_criatura", { nombre: "Bakunawa", cantidad: 9999 });
  const g1 = bestiarioGrupo(r3).entradas.find((x) => x.nombre === "Bakunawa")!; const js = JSON.stringify(g1);
  t(g1.derrotadas === 1 && g1.secciones.every((s) => !s.bloqueada || s.titulo !== "Cómo ataca") && /Aliento de marea|Coletazo/.test(js) && !/Origen \(secreto/.test(js) && !/escupió medio muerta/.test(js), "al derrotarla, el grupo ve cómo ataca y sus rasgos, sin la nota secreta del DM");
  t(textoBestiario().includes("- Bakunawa (peligro 5, VD 18"), "textoBestiario (consultar_reglas bestiario) lista a la Bakunawa"); }
// Subir un punto el peligro de las criaturas que rinden por encima de su banda (BALANCE §15): peligro 4 y VD 7 (el mínimo que respeta que el VD no baje al subir el peligro)
{ const nuevos: [string, number, string, string | undefined][] = [["Hombre oso", 4, "7", "hombre_oso"], ["Elemental de fuego", 4, "7", undefined], ["Elemental de aire", 4, "7", undefined], ["Banshee del Velo", 4, "7", "banshee"], ["Ulfhedinn", 4, "7", "ulfhedinn"]];
  for (const [n, pel, vd, id] of nuevos) { const c = BESTIARIO.find((x) => x.nombre === n)!; t(c.peligro === pel && c.vd === vd, `${n}: peligro ${pel}, VD ${vd}`, `${c.peligro}/${c.vd}`); if (id) { const e = TABLA.find((x) => x.id === id)!; t(e.peligro === pel && e.bestiario === n && e.cuantos[0] === 1, `encuentro «${id}»: peligro ${pel} (el de su criatura)`); } }
  t(JSON.stringify(TABLA.find((x) => x.id === "ulfhedinn")!.cuantos) === "[1,2]" && TABLA.find((x) => x.id === "ulfhedinn")!.momento === "noche" && TABLA.find((x) => x.id === "banshee")!.familia === "no-muertos" && TABLA.find((x) => x.id === "hombre_oso")!.familia === "monstruos", "Ulfhedinn: de 1-3 a 1-2 (peligro 4); familia y momento sin cambios");
  // las criaturas que NO se tocan, igual: Elemental de agua P3/VD 6, Lich y Ysolde P5/VD 16
  t(BESTIARIO.find((x) => x.nombre === "Elemental de agua")!.peligro === 3 && BESTIARIO.find((x) => x.nombre === "Elemental de agua")!.vd === "6" && ["Lich", "Ysolde, la Reina Pálida"].every((n) => { const c = BESTIARIO.find((x) => x.nombre === n)!; return c.peligro === 5 && c.vd === "16"; }), "Elemental de agua (P3, VD 6), Lich e Ysolde (P5, VD 16): sin cambio");
  // regla de coherencia peligro ↔ VD: el VD nunca baja al subir el peligro (máximo VD de un peligro ≤ mínimo VD del siguiente)
  const num = (v: string) => (v.includes("/") ? Number(v.split("/")[0]) / Number(v.split("/")[1]) : Number(v)); const malos: string[] = [];
  for (let k = 1; k < 5; k++) { const a = BESTIARIO.filter((c) => c.peligro === k).map((c) => num(c.vd!)), b = BESTIARIO.filter((c) => c.peligro === k + 1).map((c) => num(c.vd!)); if (a.length && b.length && Math.max(...a) > Math.min(...b)) malos.push(`P${k} máx ${Math.max(...a)} > P${k + 1} mín ${Math.min(...b)}`); }
  t(malos.length === 0, "coherencia peligro ↔ VD: el VD no baja al subir el peligro (máx. de cada peligro ≤ mín. del siguiente)", malos.join(" | "));
  const rango = (k: number) => { const v = BESTIARIO.filter((c) => c.peligro === k).map((c) => num(c.vd!)); return `${Math.min(...v)}-${Math.max(...v)}`; };
  t([1, 2, 3, 4, 5].map(rango).join(" ") === "0.5-1 2-3 5-7 7-12 14-24", "rangos de VD por peligro hoy: 0,5-1 · 2-3 · 5-7 · 7-12 · 14-24", [1, 2, 3, 4, 5].map(rango).join(" "));
  // tablas por peligro: ninguna vacía ni de una sola criatura; el peligro 3 sigue con varias plantillas con criatura propia
  const porP = (k: number) => TABLA.filter((x) => x.peligro === k);
  t([1, 2, 3, 4, 5].every((k) => porP(k).length >= 1) && porP(3).filter((x) => x.bestiario).length >= 6 && porP(4).filter((x) => x.bestiario).length === 12, "plantillas por peligro: ninguna tabla vacía; el peligro 3 conserva 7 con criatura propia (más las del Califato y Skandia) y el 4 pasa de 3 a 6 (7 con el dragón de Skandia 8 con el Gusano de arena de Zhal y 12 con las cuatro de Skandia: jötunn, ulfhedinn, hombre oso y wendigo)", [1, 2, 3, 4, 5].map((k) => `${k}:${porP(k).length}`).join(" "));
  // toda plantilla con criatura en su banda: peligro de la plantilla = peligro de la criatura
  const fuera = TABLA.filter((x) => x.bestiario && buscarCriatura(x.bestiario)!.peligro !== x.peligro).map((x) => `${x.id} ${x.peligro}≠${buscarCriatura(x.bestiario!)!.peligro}`);
  t(fuera.length === 0, "toda plantilla de encuentro con criatura tiene el peligro de su criatura", fuera.join(" | "));
  // el sorteo (dados fijos): con el tope por nivel, los tres ya no salen en los niveles 3-4 y siguen saliendo desde el 5
  const salen = (nivel: number): Set<string> => { const r = new Set<string>(); for (let v = 1; v <= 1000; v += 7) { const q = nuevaPartida(); normalizarPartida(q); for (let i = 0; i < 2; i++) ejecutar("guardar_personaje", { don_arcano: false, nombre: `P${i}`, jugador: `P${i}`, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 40, ca: 14, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" }, q); q.encuentros = []; iniciarRegistroDados([{ caras: 1000, valor: v }, { caras: 100, valor: 50 }]); const o = sortearEncuentro(q, { sin_jefe: true, region: "Velo Rojo" }); liberarDados(); for (const id of ["banshee", "ulfhedinn", "hombre_oso"]) { const nombre = TABLA.find((x) => x.id === id)!.nombre; if (o.includes(`Qué es: ${nombre}`)) r.add(id); } } return r; };
  t(salen(3).size === 0 && salen(4).size === 0, "niveles 3-4: Banshee, Ulfhedinn y Hombre oso ya no salen en el sorteo (tope 3)", [...salen(3), ...salen(4)].join());
  t(salen(5).size === 3, "desde el nivel 5 (tope 4): salen los tres", [...salen(5)].join()); }
// Gusano de arena (Zhal): monstruo de las dunas, peligro 4, VD 10, Gargantuano, sin ojos; emboscada desde la arena; Tragar con vías de escape (t-tragado), sin muerte instantánea
{ const G = BESTIARIO.find((c) => c.nombre === "Gusano de arena")!;
  const media = (pv: string) => { const m = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(pv)!; return Number(m[1]) * (Number(m[2]) + 1) / 2 + Number(m[3] ?? 0); };
  t(!!G && G.categoria === "monstruo" && G.temple === "bestia" && G.peligro === 4 && G.vd === "10" && BESTIARIO.length === 54, "el Gusano de arena es un monstruo de peligro 4, VD 10 (54 criaturas)");
  t(buscarCriatura("Devoradunas")?.nombre === "Gusano de arena" && buscarCriatura("Gusano de las dunas")?.nombre === "Gusano de arena", "«Devoradunas» y «Gusano de las dunas» son alias");
  const alias = BESTIARIO.flatMap((c) => [c.nombre, ...(c.alias ?? [])].map((a) => a.toLowerCase())); t(new Set(alias).size === alias.length, "ningún nombre ni alias se repite (con el Gusano)");
  t((G.blindaje ?? []).every((b) => (NOMBRES_PIEZAS as string[]).includes(b)) && (G.blindaje ?? []).length > 0 && !G.blindaje!.includes("placas_completas"), "blindaje válido (escamas naturales), sin ser inmune");
  // datos ↔ prosa: sin ojos (cegado), veneno, fuego, trueno
  t(G.inmunidadesCondicion?.join() === "cegado" && G.inmunidades?.some((x) => x.tipo === "veneno") && G.resistencias?.some((x) => x.tipo === "fuego") && G.vulnerabilidades?.some((x) => x.tipo === "trueno") && G.rasgos.some((r) => /Inmune a la condición cegado/.test(r)) && G.rasgos.some((r) => /vulnerable al daño de trueno/.test(r) && /resistencia al fuego/.test(r) && /inmune al veneno/.test(r)), "defensas como datos estructurados (inmune a cegado y al veneno, resistencia al fuego, vulnerable al trueno) y la prosa lo dice igual");
  t(G.rasgos.some((r) => /^Gargantuano/.test(r)) && G.rasgos.some((r) => /Sin ojos, ve por vibraciones/.test(r) && /de día y de noche/.test(r)) && G.rasgos.some((r) => /^Emboscada de arena/.test(r) && /oculto bajo las dunas/.test(r)), "rasgos: Gargantuano, sin ojos (ve por vibraciones, de día y de noche) y emboscada oculto bajo las dunas");
  t(ataquesDeCriatura(G) === 2 && legendariasDe(G) === 0 && /excavar 9 m/.test(G.velocidad), "economía: 2 ataques por asalto, sin legendarias, excava 9 m");
  t(["Emboscada de arena", "Tragar", "Cola barredora", "Temblor"].every((n) => G.habilidades.some((h) => h.nombre === n)) && G.habilidades.every((h) => h.muerte_si_falla_por === undefined) && !/muerte instant/i.test(JSON.stringify(G)), "habilidades: Emboscada de arena, Tragar, Cola barredora y Temblor, sin muerte instantánea");
  t(G.habilidades.filter((h) => h.condicion).every((h) => reconocer(h.condicion!)?.id === "derribado") && G.habilidades.find((h) => h.nombre === "Tragar")!.salvacion === "fue" && !G.habilidades.find((h) => h.nombre === "Tragar")!.condicion, "Cola, Temblor y Emboscada derriban (condición del catálogo); Tragar usa el mecanismo de tragado.ts (sin condición libre)");
  t(G.traga?.max === 1 && G.traga.tipo_dano === "ácido" && G.traga.dano === "3d6" && G.traga.umbral_dentro === 20 && G.traga.cd_escape === 17 && G.rasgos.some((r) => /^TRAGADO/.test(r) && /NO mata por sí solo/.test(r) && /Atletismo o Acrobacias CD 17/.test(r)), "Tragar reutiliza `traga`: 3d6 ácido, máx. 1, vías de escape (20 desde dentro, 40 de fuera, CD 17), sin matar");
  // peligro y VD coherentes con su banda (peligro 4: VD 7-12) y dureza de un peligro 4
  t(Number(G.vd) >= 7 && Number(G.vd) <= 12 && media(G.pv) >= 150 && media(G.pv) <= 230 && G.ca >= 16 && G.ca <= 18, "VD 10 dentro de la banda del peligro 4 (7-12) y dureza de peligro 4 (PV medios 150-230, CA 16-18)", `${media(G.pv)} PV, CA ${G.ca}`);
  const hid = buscarCriatura("Hidra")!, gig = buscarCriatura("Gigante de hueso")!; t(G.vd === hid.vd && G.vd === gig.vd && media(G.pv) > media(gig.pv) * 0.9, "como la Hidra y el Gigante de hueso (VD 10), y de dureza parecida");
  t(/PROPUESTA a confirmar/.test(G.rasgos.join(" ")) && /Zhal/.test(G.region) && /nunca fuera/.test(G.region), "el origen está marcado como propuesta y la región es solo Zhal");
  t(/Dientes de gusano/.test(G.botin ?? "") && /placas de sílice/.test(G.botin ?? "") && /glándula de ácido/.test(G.botin ?? "") && G.botinItems!.map((i) => i.id).join() === "diente_gusano,placa_silice,glandula_acido", "botín: dientes, placas de sílice y glándula de ácido, con piezas propias");
  // encuentro: plantilla exclusiva de las dunas
  const enc = TABLA.find((x) => x.id === "gusano_arena");
  t(!!enc && enc.bestiario === "Gusano de arena" && enc.exclusiva === true && enc.regiones.join() === "Califato" && enc.peligro === 4 && enc.familia === "monstruos" && enc.cuantos.join() === "1,1" && enc.momento === undefined && /Emboscada|revienta el suelo/.test(enc.quienes), "plantilla «gusano_arena»: exclusiva de Zhal, peligro 4 (el de su criatura), 1 a la vez, de día y de noche");
  const mkp = (nivel: number) => { const q = nuevaPartida(); normalizarPartida(q); for (let i = 0; i < 2; i++) ejecutar("guardar_personaje", { don_arcano: false, nombre: `P${i}`, jugador: `P${i}`, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 40, ca: 14, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" }, q); return q; };
  const sale = (nivel: number, region: string | undefined, hora?: number, dif: "media" | "mortal" = "media") => { let n = 0; for (let v = 1; v <= 1000; v++) { const q = mkp(nivel); if (hora !== undefined) q.reloj = { segundos: hora * 3600 } as any; iniciarRegistroDados([{ caras: 1000, valor: v }, { caras: 100, valor: 90 }, { caras: 100, valor: 90 }, { caras: 100, valor: 90 }]); if (/Gusano de arena en las dunas/.test(sortearEncuentro(q, { sin_jefe: true, dificultad: dif, ...(region ? { region } : {}) }))) n++; liberarDados(); } return n; };
  const otras = ["Aldenmar", "Las Ciénagas de Hollín", "La Marca Hueca", "El Bosque de Velo Rojo", "Las Agujas de Vahl", "Karak-Dûm", "Islas del norte (Skandia)", "Mar abierto frente a la Ciudad-Faro", undefined];
  t(otras.every((r) => sale(9, r, undefined, "mortal") === 0), "NUNCA sale fuera de Zhal: 9 contextos × 1000 valores del d1000 a nivel 9, dificultad mortal");
  t(sale(9, "Zhal") > 0 && sale(9, "Califato zhalsemenida") > 0 && sale(9, "Zhal", 3) > 0 && sale(9, "Zhal", 14) > 0, "en Zhal sí (por alias y a las 03:00 y a las 14:00: de día y de noche)", `${sale(9, "Zhal")} ${sale(9, "Zhal", 3)} ${sale(9, "Zhal", 14)}`);
  t(sale(3, "Zhal") === 0 && sale(4, "Zhal") === 0 && sale(5, "Zhal") > 0, "topes por nivel: peligro 4 no sale en los niveles 3-4 (tope 3) y sí desde el 5 (tope 4)");
  t(sale(9, "Zhal") / 1000 < 0.1, "es esporádico: menos del 10 % de los encuentros de Zhal (peso 2)", String(sale(9, "Zhal") / 1000));
  // aparecer_criatura y ficha
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  const a = E("aparecer_criatura", { nombre: "Devoradunas" }); const pv = p.jefes["Devoradunas"]?.pv_max ?? 0;
  t(!a.error && p.jefes["Devoradunas"]?.definicion.nombre === "Gusano de arena" && pv >= 14 * 1 + 42 && pv <= 14 * 20 + 42, "aparecer_criatura lo crea (por alias) con sus PV", String(pv));
  const cg = E("condicion", { objetivo: "Devoradunas", accion: "aplicar", condicion: "cegado" });
  t(/inmune/i.test(JSON.stringify(cg)) && !p.jefes["Devoradunas"].condiciones.some((c: string) => /cegad/.test(c)), "no se le puede cegar (inmune a cegado)", JSON.stringify(cg).slice(0, 120));
  const f = consultarReglas("criatura", "Gusano de arena");
  t(/Gargantuano/.test(f) && /vibraciones/.test(f) && /TRAGADO/.test(f) && /Emboscada de arena/.test(f) && /Cola barredora/.test(f) && /Temblor/.test(f) && f.includes(G.descripcion), "consultar_reglas criatura: ficha completa con descripción, emboscada, tragado, cola y temblor");
  t(!/Gusano de arena|Devoradunas/.test(sistemaWeb()) && sistemaWeb().length <= 67600, "el bestiario va bajo demanda: el prompt fijo no lo menciona y sigue ≤ 67.600", String(sistemaWeb().length));
  // emboscada: derriba y daña (dados fijos)
  const q = nuevaPartida(); normalizarPartida(q); const Q = (n: string, d: object): any => ejecutar(n, d, q);
  Q("tirar_don_arcano", { jugador: "Ana" }); Q("guardar_personaje", { nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 200, ca: 12, atributos: { fue: 10, des: 10, con: 10, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], don_arcano: false, dote: "Terco" });
  Q("aparecer_criatura", { nombre: "Gusano de arena" }); iniciarRegistroDados(Array.from({ length: 30 }, () => ({ caras: 20, valor: 1 })));
  const em = Q("habilidad_criatura", { criatura: "Gusano de arena", habilidad: "Emboscada de arena", objetivos: ["Aldo"] }); liberarDados();
  t(!em.error && /derribado/.test(q.personajes["Aldo"].condiciones.join("|")) && q.personajes["Aldo"].pv < 200, "la Emboscada de arena (salvación de DES CD 17 fallada) daña y derriba", String(em.contenido).slice(-120));
  // códice del grupo
  const g0 = bestiarioGrupo(nuevaPartida() as any).entradas.find((x) => x.nombre === "Gusano de arena");
  t(!!g0 && g0.secciones.some((s) => s.titulo === "Cómo ataca" && !!s.bloqueada), "sale en el bestiario del grupo con «Cómo ataca» bloqueado hasta enfrentarlo");
  t(textoBestiario().includes("- Gusano de arena (peligro 4, VD 10"), "textoBestiario (consultar_reglas bestiario) lo lista"); }
// Falsa hidra (Ciénagas y ríos): monstruo multicéfalo de peligro 3, VD 5, que parece una Hidra y no lo es; cada cabeza cortada es un ataque menos, sin regeneración; aterradora
{ const F = BESTIARIO.find((c) => c.nombre === "Falsa hidra")!, H = BESTIARIO.find((c) => c.nombre === "Hidra")!;
  const media = (pv: string) => { const m = /^(\d+)d(\d+)(?:\+(\d+))?$/.exec(pv)!; return Number(m[1]) * (Number(m[2]) + 1) / 2 + Number(m[3] ?? 0); };
  const dpr = (c: typeof F) => ataquesDeCriatura(c) * Number(/d\d+\+(\d+)/.exec(c.ataques[0])![1]);
  t(!!F && F.categoria === "monstruo" && F.temple === "bestia" && F.peligro === 3 && F.vd === "5" && BESTIARIO.length === 54, "la Falsa hidra es un monstruo de peligro 3, VD 5 (54 criaturas)");
  t(buscarCriatura("Pseudohidra")?.nombre === "Falsa hidra" && buscarCriatura("Hidra")?.nombre === "Hidra" && buscarCriatura("falsa hidra")?.nombre === "Falsa hidra", "«Pseudohidra» es alias; «Hidra» sigue siendo la Hidra");
  const alias = BESTIARIO.flatMap((c) => [c.nombre, ...(c.alias ?? [])].map((a) => a.toLowerCase())); t(new Set(alias).size === alias.length, "ningún nombre ni alias se repite (con la Falsa hidra)");
  t((F.blindaje ?? []).every((b) => (NOMBRES_PIEZAS as string[]).includes(b)) && F.blindaje!.length > 0, "blindaje válido");
  t(!!F.resistencias?.some((x) => x.tipo === "veneno") && !!F.vulnerabilidades?.some((x) => x.tipo === "frío") && !F.inmunidades?.length && F.rasgos.some((r) => /Resistencia al veneno/.test(r) && /vulnerable al daño de frío/.test(r)), "defensas como datos (resiste el veneno, vulnerable al frío) y la prosa lo dice igual");
  t(F.rasgos.every((r) => !/regenera|Regeneración/i.test(r)) && F.rasgos.some((r) => /no le vuelven a crecer las cabezas cortadas/.test(r) && /no tiene aliento ni más magia que el canto/.test(r)) && !F.habilidades.some((h) => /aliento/i.test(h.nombre)), "sin regeneración, sin aliento ni magia (la prosa lo dice)");
  t(media(F.pv) < media(H.pv) * 0.6 && F.ca < H.ca && dpr(F) < dpr(H) && Number(F.vd) <= Number(H.vd) / 2 && F.peligro < H.peligro, "claramente por debajo de la Hidra: menos PV, CA y daño por asalto, VD 5 contra 10", `${media(F.pv)} PV vs ${media(H.pv)}; ${dpr(F)} vs ${dpr(H)}`);
  t(/^6 m/.test(F.velocidad) && /nadar 9 m/.test(F.velocidad) && /trepar 6 m/.test(F.velocidad) && F.rasgos.some((r) => /anfibia/.test(r) && /respira aire y agua/.test(r)), "más lenta que la Hidra en tierra (6 m), nada 9 m y trepa 6 m; anfibia");
  t(Number(F.vd) >= 5 && Number(F.vd) <= 7 && media(F.pv) >= 60 && media(F.pv) <= 110 && F.ca >= 12 && F.ca <= 15, "VD 5 dentro de la banda del peligro 3 (5-7) y dureza de peligro 3 (PV medios 60-110, CA 12-15)", `${media(F.pv)} PV, CA ${F.ca}`);
  t(ataquesDeCriatura(F) === 4 && ataquesDeCriatura(F, 3) === 3 && ataquesDeCriatura(F, 1) === 1 && ataquesDeCriatura(F, 0) === 0 && ataquesDeCriatura(F, 9) === 4 && ataquesDeCriatura(H) === 5 && ataquesDeCriatura(H, 2) === 5 && legendariasDe(F) === 0, "economía: x4 ataques, uno menos por cabeza perdida (nunca más que sus cabezas); la Hidra no se ve afectada");
  t(F.cabezas?.max === 4 && F.cabezas.umbral === 12 && H.cabezas === undefined && F.rasgos.some((r) => /^Cabezas cortables/.test(r) && /PARA SIEMPRE/.test(r) && /crítico/.test(r) && /12 o más de daño/.test(r) && /Con la última cabeza cortada ya no puede atacar/.test(r)), "datos de cabezas (4, umbral 12) y rasgo que las describe; la Hidra no las tiene");
  t(["Presencia aterradora", "Constricción", "Mordisco de cieno"].every((n) => F.habilidades.some((h) => h.nombre === n)) && F.habilidades.every((h) => h.muerte_si_falla_por === undefined) && F.habilidades.filter((h) => h.condicion).every((h) => !!reconocer(h.condicion!)), "habilidades: presencia aterradora, constricción (agarrado) y mordisco de cieno (veneno suave, envenenado), sin muerte instantánea y con condiciones del catálogo");
  const cieno = F.habilidades.find((h) => h.nombre === "Mordisco de cieno")!;
  t(cieno.tipo_dano === "veneno" && cieno.cd === 13 && reconocer(F.habilidades.find((h) => h.nombre === "Constricción")!.condicion!)?.id === "agarrado" && reconocer("envenenado")?.id === "envenenado", "veneno suave con CD 13 (daño de veneno ya existente) y constricción que agarra");
  t(/PROPUESTA a confirmar/.test(F.rasgos.join(" ")) && /Ciénagas/.test(F.region) && /ríos/.test(F.region) && /Hidra/.test(F.descripcion) && /los aldeanos/.test(F.descripcion), "origen marcado como propuesta; vive en las Ciénagas y los ríos; los aldeanos la confunden con la Hidra");
  t(F.botinItems!.map((i) => i.id).join() === "colmillo_falsa_hidra,piel_pantano,hiel_cabeza" && /olmillos de falsa hidra/.test(F.botin!) && /piel de pantano/.test(F.botin!) && /hiel de cabeza/.test(F.botin!), "botín propio: colmillo de falsa hidra, piel de pantano y hiel de cabeza");
  t(F.aterrador === true && F.peligro === 3 && BESTIARIO.filter((c) => c.aterrador).map((c) => c.nombre).includes("Falsa hidra") && F.rasgos.some((r) => /^Presencia aterradora/.test(r) && /rival terrible/.test(r) && /arrogante, temerario o fanático/.test(r)), "la Falsa hidra es «aterrador» (`true`, peligro 3) y su rasgo lo cuenta (la lista completa de marcados está en t-miedo)");
  const mkn = (personalidad: string[] | undefined, criatura: string) => { const q = nuevaPartida(); normalizarPartida(q); const Q = (n: string, d: object): any => ejecutar(n, d, q);
    Q("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 90, ca: 12, veterania: "recluta", ...(personalidad ? { personalidad } : {}), atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" });
    Q("aparecer_criatura", { nombre: criatura }); const j = Object.values(q.jefes)[0] as any; j.pv = j.pv_max = 900; Q("iniciativa", { participantes: ["Aldo", j.nombre] });
    iniciarRegistroDados([{ caras: 20, valor: 14 }, { caras: 4, valor: 2 }]); const r = JSON.stringify(Q("atacar", { atacante: "Aldo", objetivo: j.nombre, dano: "1d4", bono: 5 })); liberarDados(); return r; };
  t(/rival terrible/.test(mkn(undefined, "Falsa hidra")) && /rival terrible/.test(mkn(undefined, "Hidra")) && !/rival terrible/.test(mkn(undefined, "Troll de ciénaga")) && !/rival terrible/.test(mkn(undefined, "Ogro")), "nervios: la Falsa hidra cuenta como rival terrible (presión al atacarla) igual que la Hidra; el Troll (peligro 3) y el Ogro no");
  t(!/rival terrible/.test(mkn(["arrogante"], "Falsa hidra")) && !/rival terrible/.test(mkn(["temerario"], "Falsa hidra")) && !/rival terrible/.test(mkn(["fanatico"], "Falsa hidra")), "los de carácter arrogante, temerario y fanático (sinTerror) no se achantan ante ella");
  const mkq = () => { const q = nuevaPartida(); normalizarPartida(q); const Q = (n: string, d: object): any => ejecutar(n, d, q);
    Q("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 900, ca: 12, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" });
    Q("aparecer_criatura", { nombre: "Falsa hidra" }); const j = Object.values(q.jefes)[0] as any; j.pv = j.pv_max = 5000; return { q, Q, j }; };
  { const m = mkq(); iniciarRegistroDados(Array.from({ length: 6 }, () => ({ caras: 20, valor: 2 }))); const mal = m.Q("habilidad_criatura", { criatura: "Falsa hidra", habilidad: "Presencia aterradora", objetivos: ["Aldo"] }); liberarDados();
    t(!mal.error && /asustad/.test(m.q.personajes["Aldo"].condiciones.join("|")), "la salvación de SAB (CD 13) fallada deja asustado", String(mal.contenido).slice(-140));
    const n = mkq(); iniciarRegistroDados(Array.from({ length: 6 }, () => ({ caras: 20, valor: 20 }))); const bien = n.Q("habilidad_criatura", { criatura: "Falsa hidra", habilidad: "Presencia aterradora", objetivos: ["Aldo"] }); liberarDados();
    t(!bien.error && !/asustad/.test(n.q.personajes["Aldo"].condiciones.join("|")), "con la salvación superada no queda asustado"); }
  const golpe = (m: ReturnType<typeof mkq>, d20: number, dado: string, caras: number, valor: number, extra: object = {}) => { iniciarRegistroDados([{ caras: 20, valor: d20 }, ...Array.from({ length: 8 }, () => ({ caras, valor }))]); const r = String(m.Q("atacar", { atacante: "Aldo", objetivo: m.j.nombre, dano: dado, bono: 50, ...extra }).contenido); liberarDados(); return r; };
  { const m = mkq(); t(m.j.cabezas === 4 && ataquesDeCriatura(m.j.definicion, m.j.cabezas) === 4, "aparece con 4 cabezas y 4 ataques");
    const a = golpe(m, 15, "2d4", 4, 4, { apuntar: "cabeza" }); t(m.j.cabezas === 4 && !/pierde una cabeza/.test(a), "un golpe a la cabeza de menos de 12 de daño no la corta", a.slice(-160));
    const b = golpe(m, 15, "3d6", 6, 6, { apuntar: "cabeza" }); t(m.j.cabezas === 3 && /pierde una cabeza/.test(b) && /le quedan 3 de 4/.test(b) && ataquesDeCriatura(m.j.definicion, m.j.cabezas) === 3, "12 o más de daño de un solo golpe apuntado a la cabeza la corta: quedan 3 cabezas y 3 ataques", b.slice(-200));
    const c = golpe(m, 15, "3d6", 6, 6); t(m.j.cabezas === 3 && !/pierde una cabeza/.test(c), "12 o más sin apuntar a la cabeza no la corta");
    const d = golpe(m, 20, "1d4", 4, 2); t(m.j.cabezas === 2 && /crítico/.test(d) && ataquesDeCriatura(m.j.definicion, m.j.cabezas) === 2, "un crítico le corta otra cabeza: 2 cabezas y 2 ataques", d.slice(-200));
    for (let i = 0; i < 6; i++) golpe(m, 15, "1d4", 4, 1);
    t(m.j.cabezas === 2 && m.j.pv < m.j.pv_max && /2 de 4 cabezas/.test(JSON.stringify(m.Q("danar_criatura", { nombre: m.j.nombre, cantidad: 1 }))), "sin regeneración: las cabezas no vuelven aunque pasen los asaltos (y el estado las cuenta)");
    const e = golpe(m, 20, "1d4", 4, 2); const f2 = golpe(m, 20, "1d4", 4, 2); t(m.j.cabezas === 0 && /ya no puede atacar/.test(e + f2) && ataquesDeCriatura(m.j.definicion, 0) === 0, "con la última cabeza cortada ya no ataca"); }
  { const m = mkq(); const x = golpe(m, 20, "1d4", 4, 1, { apuntar: "cabeza" }); t(m.j.cabezas === 3 && (x.match(/pierde una cabeza/g) ?? []).length === 1, "un crítico apuntado a la cabeza corta una sola cabeza"); }
  { const m = mkq(); delete m.q.jefes[m.j.nombre]; m.Q("aparecer_criatura", { nombre: "Hidra" }); const h = Object.values(m.q.jefes)[0] as any; h.pv = h.pv_max = 5000;
    iniciarRegistroDados([{ caras: 20, valor: 20 }, ...Array.from({ length: 8 }, () => ({ caras: 6, valor: 6 }))]); const r = JSON.stringify(m.Q("atacar", { atacante: "Aldo", objetivo: h.nombre, dano: "3d6", bono: 50, apuntar: "cabeza" })); liberarDados();
    t(h.cabezas === undefined && !/pierde una cabeza/.test(r), "la Hidra verdadera no usa esta mecánica (sin cabezas contadas)"); }
  const enc = TABLA.find((x) => x.id === "falsa_hidra");
  t(!!enc && enc.bestiario === "Falsa hidra" && enc.exclusiva === true && enc.regiones.join() === "Ciénagas,Hollín,río" && enc.peligro === 3 && enc.familia === "monstruos" && enc.cuantos.join() === "1,1" && enc.momento === undefined && /Hidra/.test(enc.quienes) && /no regenera/.test(enc.quienes) && !!enc.botin, "plantilla «falsa_hidra»: exclusiva de las Ciénagas, Hollín y los ríos, peligro 3 (el de su criatura), 1 a la vez, de día y de noche, con botín");
  const res = TABLA.find((x) => x.id === "restos_hidra");
  t(!!res && res.tipo === "hallazgo" && res.familia === "hallazgo" && res.exclusiva === true && res.peligro === 1 && res.regiones.join() === "Ciénagas,Hollín" && !res.bestiario && /falsa hidra/.test(res.quienes), "hallazgo «restos_hidra»: una falsa hidra muerta que los aldeanos toman por la Hidra (peligro 1, solo en las Ciénagas)");
  const mkp = (nivel: number) => { const q = nuevaPartida(); normalizarPartida(q); for (let i = 0; i < 2; i++) ejecutar("guardar_personaje", { don_arcano: false, nombre: `P${i}`, jugador: `P${i}`, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 40, ca: 14, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" }, q); return q; };
  const sale = (nivel: number, region: string | undefined, dif: "media" | "mortal" = "media", nombre = "Falsa hidra en el agua") => { let n = 0; for (let v = 1; v <= 1000; v++) { const q = mkp(nivel); iniciarRegistroDados([{ caras: 1000, valor: v }, { caras: 100, valor: 90 }, { caras: 100, valor: 90 }, { caras: 100, valor: 90 }]); if (sortearEncuentro(q, { sin_jefe: true, dificultad: dif, ...(region ? { region } : {}) }).includes(nombre)) n++; liberarDados(); } return n; };
  const otras = ["Aldenmar", "La Marca Hueca", "El Bosque de Velo Rojo", "Las Agujas de Vahl", "Karak-Dûm", "Califato zhalsemenida", "Islas del norte (Skandia)", "Mar abierto frente a la Ciudad-Faro", undefined];
  t(otras.every((r) => sale(9, r, "mortal") === 0 && sale(9, r, "mortal", "Restos de una «hidra»") === 0), "NUNCA sale fuera de las Ciénagas y los ríos: 9 contextos × 1000 valores del d1000 a nivel 9, dificultad mortal");
  t(sale(9, "Las Ciénagas de Hollín") > 0 && sale(9, "Hollín") > 0 && sale(9, "río de Aldenmar") > 0 && sale(9, "Las Ciénagas de Hollín", "media", "Restos de una «hidra»") > 0, "en las Ciénagas, en Hollín y en un río sí (y los restos, en las Ciénagas)", `${sale(9, "Las Ciénagas de Hollín")} ${sale(9, "río de Aldenmar")}`);
  t(sale(1, "Las Ciénagas de Hollín") === 0 && sale(2, "Las Ciénagas de Hollín") === 0 && sale(3, "Las Ciénagas de Hollín") > 0, "topes por nivel: el peligro 3 no sale en los niveles 1-2 y sí desde el 3");
  t(sale(9, "Las Ciénagas de Hollín") / 1000 < 0.25, "no domina las Ciénagas: menos del 25 % de los encuentros (peso 3)", String(sale(9, "Las Ciénagas de Hollín") / 1000));
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  const a = E("aparecer_criatura", { nombre: "Pseudohidra" }); const pv = p.jefes["Pseudohidra"]?.pv_max ?? 0;
  t(!a.error && p.jefes["Pseudohidra"]?.definicion.nombre === "Falsa hidra" && pv >= 8 + 24 && pv <= 80 + 24, "aparecer_criatura la crea (por alias) con sus PV", String(pv));
  const f = consultarReglas("criatura", "Falsa hidra");
  t(/Cabezas cortables/.test(f) && /Presencia aterradora/.test(f) && /Constricción/.test(f) && /Mordisco de cieno/.test(f) && f.includes(F.descripcion) && /peligro 3\/5, VD 5/.test(f), "consultar_reglas criatura: ficha completa con descripción, cabezas, presencia, constricción y mordisco de cieno");
  t(!/Falsa hidra|Pseudohidra/.test(sistemaWeb()) && sistemaWeb().length <= 67600, "el bestiario va bajo demanda: el prompt fijo no la menciona y sigue ≤ 67.600", String(sistemaWeb().length));
  const g0 = bestiarioGrupo(nuevaPartida() as any).entradas.find((x) => x.nombre === "Falsa hidra");
  t(!!g0 && g0.secciones.some((s) => s.titulo === "Cómo ataca" && !!s.bloqueada), "sale en el bestiario del grupo con «Cómo ataca» bloqueado hasta enfrentarla");
  t(textoBestiario().includes("- Falsa hidra (peligro 3, VD 5"), "textoBestiario (consultar_reglas bestiario) la lista"); }
console.log(`${ok} ok, ${mal} fallas`);
