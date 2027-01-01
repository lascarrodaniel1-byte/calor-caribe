// Acciones que solo valen al final de una cadena (agarrar → lanzar → palanca → sumisión, crear el autómata → armarlo → atacar…): en la mezcla al azar
// (tests/auditoria/todo.ts) casi nunca llegaban a completarse. Aquí se montan enteras, con los datos que pide cada una.
import { ejecutar } from "../../src/herramientas.js";
import { nuevaPartida, type Partida, type Personaje } from "../../src/estado.js";
import { iniciarRegistroDados, dadosFijados, liberarDados } from "../../src/dados.js";
import { activarCalendario } from "../../src/clima.js";
import { avisoLegible } from "../../src/legible.js";
import { plazoDe } from "../../src/plazos.js";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
type D = Record<string, unknown>;
const mesa = (...fs: [string, string, number, D?][]) => {
  const p: Partida = nuevaPartida();
  const E = (n: string, d: D) => { const r = ejecutar(n, d, p); return { e: !!r.error, t: r.contenido, a: r.aviso ?? "" }; };
  const bien = (n: string, d: D, m = `${n} ${String(d.accion ?? d.tipo ?? "")}`) => { const r = E(n, d); t(!r.e, m, r.t.slice(0, 300)); return r; };
  for (const [nombre, clase, nivel, x] of fs) bien("guardar_personaje", { nombre, jugador: `${nombre}j`, don_arcano: false, linaje: "noble", raza: "Humano del Faro", clase, nivel, pv_max: 90, ca: 15, atributos: { fue: 18, des: 14, con: 14, int: 18, sab: 14, car: 16 }, oro: 900, inventario: ["Daga"], ...x }, `ficha de ${clase}`);
  bien("ubicacion", { lugar: "Aldea", region: "Aldenmar", tipo: "aldea" }, "aldea");
  bien("tiempo", { fijar: { dia: 1, hora: 9 } }, "reloj");
  return { p, E, bien, pj: (n: string) => p.personajes[n] as Personaje };
};
const tiene = (l: string[] | undefined, re: RegExp) => !!l?.some((c) => re.test(c));
/** Repite hasta que salga (los dados mandan). */
const hasta = (n: number, f: () => boolean) => { for (let i = 0; i < n; i++) if (f()) return true; return false; };

{ // lucha: agarrar, lanzar de las tres maneras, palanca, sumisión, soltarse y la arena en los ojos, que se pasa sola
  const m = mesa(["Mer", "Mercenario del Cuervo", 9], ["Deg", "Degollador", 9]);
  for (const [quien, arte] of [["Mer", "Presa de Hollín"], ["Deg", "Callejón de Aldenmar"]]) for (let i = 0; i < 3; i++) m.E("arte_marcial", { accion: "aprender", quien, arte, maestro: "Oren", motivo: "entrena" });
  m.bien("iniciativa", { participantes: ["Mer", "Deg"], pnj: ["Matón", "Bruto"].map((nombre) => ({ nombre, bono_ataque: 3, ca: 12, pv: 400 })) });
  const pnj = () => m.p.combate!.pnj!, maton = () => pnj()["Matón"].condiciones, sig = () => m.E("siguiente_asalto", {});
  const agarra = () => hasta(40, () => { if (!tiene(maton(), /agarrad/)) { m.E("maniobra", { atacante: "Mer", objetivo: "Matón", tipo: "agarrar", bono_objetivo: -5 }); sig(); } return tiene(maton(), /agarrad/); });
  for (const lance of ["cadera", "hombro", "molino"]) {
    t(agarra(), `agarrado para el lance de ${lance}`);
    const r = m.bien("maniobra", { atacante: "Mer", objetivo: "Matón", tipo: "lanzar", lance, bono_objetivo: -5, ...(lance === "hombro" ? { contra: "Bruto" } : {}) }, `lance de ${lance}`);
    t(/Matón/.test(r.a), `y la mesa lo ve (${lance})`, r.a); sig();
  }
  t(hasta(40, () => { agarra(); m.E("maniobra", { atacante: "Mer", objetivo: "Matón", tipo: "palanca", bono_objetivo: -5 }); sig(); return tiene(maton(), /brazo entumecido/); }), "palanca: brazo dislocado", maton());
  t(hasta(40, () => { agarra(); m.E("maniobra", { atacante: "Mer", objetivo: "Matón", tipo: "sumision", bono_objetivo: -5 }); sig(); return tiene(maton(), /sometid/); }), "sumisión", maton());
  t(hasta(40, () => { m.E("maniobra", { atacante: "Matón", objetivo: "Mer", tipo: "escapar", bono_atacante: 30 }); sig(); return !tiene(maton(), /agarrad|sometid/); }), "y se suelta", maton());
  t(hasta(60, () => { m.E("maniobra", { atacante: "Deg", objetivo: "Bruto", tipo: "sucio" }); if (tiene(pnj().Bruto.condiciones, /cegad/)) return true; sig(); return false; }), "arena en los ojos");
  sig(); const tras = sig();
  t(!tiene(pnj().Bruto.condiciones, /cegad/), "la arena se pasa: no queda ciego todo el combate", [pnj().Bruto.condiciones, tras.t]);
}
{ // lo que dice cuánto dura, dura eso
  t(JSON.stringify(["asustado 1 minuto", "aturdido (2 asaltos)", "cegado (hasta el fin de su siguiente turno)", "cegado (hasta el fin del siguiente turno del Juez)", "envenenado (1 hora)", "aplastado contra el suelo (no se mueve hasta su siguiente turno)"].map(plazoDe))
    === JSON.stringify([{ seg: 60 }, { asaltos: 2, propio: true }, { asaltos: 1, propio: true }, { asaltos: 1, propio: false }, { seg: 3600 }, { asaltos: 1, propio: true }]), "plazos leídos");
  for (const c of ["agarrado (por Mer)", "tragado: 6d6 ácido por turno; sale si causa 30 de daño desde dentro en un turno", "dormido (1d4 horas; despierta si lo hieren)", "condenado por la profecía (Cumplimiento al final del 3.er asalto)", "maldito", "retenido (petrificándose: al final de su siguiente turno repite la salvación de CON o se vuelve estatua)", "enterrado (asfixia en CON asaltos)"]) t(plazoDe(c) === undefined, `sin plazo que contar: ${c}`, plazoDe(c));
  const m = mesa(["Mer", "Mercenario del Cuervo", 9], ["Bar", "Barbero-Cirujano", 9]);
  m.bien("iniciativa", { participantes: ["Mer", "Bar"], pnj: [{ nombre: "Matón", bono_ataque: 3, ca: 12, pv: 90 }] });
  m.bien("condicion", { objetivo: "Mer", accion: "aplicar", condicion: "asustado", nota: "2 asaltos" }); m.bien("condicion", { objetivo: "Matón", accion: "aplicar", condicion: "paralizado 1 minuto" });
  m.bien("condicion", { objetivo: "Bar", accion: "aplicar", condicion: "maldito" });
  m.E("siguiente_asalto", {}); t(tiene(m.pj("Mer").condiciones, /asustad/), "a los dos asaltos aún no");
  let r = m.E("siguiente_asalto", {}); r = { ...r, t: r.t + m.E("siguiente_asalto", {}).t };
  t(!tiene(m.pj("Mer").condiciones, /asustad/) && /Mer ya no está asustado/.test(r.t), "dos asaltos y se acaba", r.t);
  t(tiene(m.p.combate!.pnj!["Matón"].condiciones, /paraliz/), "el minuto sigue"); for (let i = 0; i < 9; i++) m.E("siguiente_asalto", {});
  t(!tiene(m.p.combate!.pnj!["Matón"].condiciones, /paraliz/) && tiene(m.pj("Bar").condiciones, /maldito/), "a los diez asaltos se pasa; lo que no dice plazo se queda", m.p.plazos);
  m.bien("terminar_combate", {}); m.bien("condicion", { objetivo: "Mer", accion: "aplicar", condicion: "envenenado (1 hora)" });
  m.E("tiempo", { avanzar: { minutos: 30 } }); t(tiene(m.pj("Mer").condiciones, /envenen/), "media hora: sigue");
  m.E("tiempo", { avanzar: { minutos: 31 } }); t(!tiene(m.pj("Mer").condiciones, /envenen/) && !m.p.plazos, "la hora: se va", m.pj("Mer").condiciones);
}
{ // autómata: del plano al golpe con arma
  const m = mesa(["Art", "Artificiero", 12, { inventario: ["Espada larga", "Herramientas de artificiero"] }]), a = () => (m.pj("Art") as unknown as { automata?: { nombre: string; arma?: string } }).automata;
  t(!m.E("artificiero", { quien: "Art", accion: "automata_crear", nombre: "Tuerca" }).e && !!a(), "autómata creado");
  m.bien("artificiero", { quien: "Art", accion: "automata_arma", objeto: "Espada larga" });
  m.bien("iniciativa", { participantes: ["Art"], pnj: [{ nombre: "Matón", bono_ataque: 3, ca: 5, pv: 400 }] });
  const r = m.bien("artificiero", { quien: "Art", accion: "automata_atacar", objetivo: "Matón" });
  t((r.t.match(/1d20/g) ?? []).length === 2 && /Golpe adicional/.test(r.t) && !/ya no está en pie/.test(r.t), "con arma golpea dos veces", r.t);
  t(/vs CA 5/.test(r.a) && /Golpe adicional/.test(r.a), "y la mesa ve las tiradas", r.a);
  t(m.E("artificiero", { quien: "Art", accion: "automata_atacar", objetivo: "Matón" }).e, "una orden por asalto");
  m.E("siguiente_asalto", {}); m.p.combate!.pnj!["Matón"].pv = 1;
  let caido = false; for (let i = 0; i < 20 && !caido; i++) { const x = m.E("artificiero", { quien: "Art", accion: "automata_atacar", objetivo: "Matón" }); caido = (m.p.combate?.pnj?.["Matón"]?.pv ?? 0) <= 0; if (caido) t(!x.e, "derribarlo no rompe el segundo golpe", x.t); else m.E("siguiente_asalto", {}); }
  t(caido, "cae", [m.p.combate?.pnj, m.E("artificiero", { quien: "Art", accion: "automata_atacar", objetivo: "Matón" }).t]); m.E("terminar_combate", {});
  m.bien("artificiero", { quien: "Art", accion: "automata_desarmar" }); t(m.pj("Art").inventario.includes("Espada larga"), "recupera la espada");
}
{ // varios días seguidos no son un ayuno
  const m = mesa(["Mer", "Mercenario del Cuervo", 9], ["Tri", "Druida", 9, { raza: "Tritón de las Mareas" }]), sanos = () => ["Mer", "Tri"].every((n) => !tiene(m.pj(n).condiciones, /agotamiento|sed|hambre|famél|deshidr|reseca|muerto/));
  let r = m.bien("pasar_tiempo", { dias: 30, calidad: "reposo" }, "un mes en la aldea");
  t(sanos() && /comen y beben en Aldea/.test(r.t), "nadie se muere de hambre en una aldea", [m.pj("Mer").condiciones, m.pj("Tri").condiciones]);
  t(/Mer: Tras 30/.test(r.a) && /Tri: Tras 30/.test(r.a) && !/##/.test(r.a), "el aviso dice de quién es cada línea", r.a);
  m.bien("idioma", { accion: "aprender", quien: "Mer", idioma: "bajos", dias: 30, maestro: "el escriba" }); t(sanos(), "ni aprendiendo un idioma", m.pj("Mer").condiciones);
  m.bien("ubicacion", { lugar: "Bosque hondo", region: "Aldenmar", tipo: "bosque" });
  const antes = m.p.reloj!.segundos; r = m.E("pasar_tiempo", { dias: 9, calidad: "reposo" });
  t(r.e && /provisiones/.test(r.t) && m.p.reloj!.segundos === antes && sanos(), "fuera y sin comida, el salto mortal no se hace y se dice por qué", r.t);
  for (const n of ["Mer", "Tri"]) m.pj(n).inventario.push("Raciones de viaje (10)", "Odre de agua (10)", "Agua bendita");
  r = m.bien("pasar_tiempo", { dias: 9, calidad: "reposo" }, "con provisiones, sí");
  t(m.pj("Mer").inventario.includes("Raciones de viaje (1)") && m.pj("Mer").inventario.includes("Odre de agua (1)") && m.pj("Mer").inventario.includes("Agua bendita") && !tiene(m.pj("Mer").condiciones, /agot|sed|hambre/), "gasta una de cada al día y no el agua bendita", m.pj("Mer").inventario);
  t(!m.E("tiempo", { fijar: { dia: 300, hora: 8 } }).e && !tiene(m.pj("Mer").condiciones, /muerto|agot/), "corregir la fecha no mata a nadie");
}
{ // sal para un muerto que no es del grupo
  const m = mesa(["Bar", "Barbero-Cirujano", 9, { inventario: ["Frascos de sal (4)"] }]);
  const r = m.bien("sal", { quien: "Bar", accion: "cadaver", objetivo: "el vigía caído" }); t(/no se alzará/.test(r.a) && m.pj("Bar").inventario.includes("Frascos de sal (2)"), "gasta dos frascos", m.pj("Bar").inventario);
  m.bien("aparecer_criatura", { nombre: "Ogro" }); t(m.E("sal", { quien: "Bar", accion: "cadaver", objetivo: "Ogro" }).e, "a un vivo, no");
}
{ // enfermedad de principio a fin, clima y behelit
  const m = mesa(["Jur", "Caballero Juramentado", 9], ["Bar", "Barbero-Cirujano", 9], ["Mer", "Mercenario del Cuervo", 9]);
  t(hasta(40, () => { m.E("enfermedad", { accion: "exponer", quienes: ["Jur"], enfermedad: "peste_ratas", cd: 25 }); return !!m.pj("Jur").enfermedades?.length; }), "contagiado");
  t(m.E("enfermedad", { accion: "tratar", quienes: ["Jur"], sanador: "Bar", enfermedad: "peste_ratas", metodo: "cuidados" }).e, "sin síntomas nadie lo trata");
  t(hasta(12, () => /empieza a notar/.test(m.E("pasar_tiempo", { dias: 1, calidad: "reposo" }).t)), "da la cara"); for (const accion of ["comer", "beber"]) m.E("sustento", { accion, libre: true });
  m.bien("enfermedad", { accion: "tratar", quienes: ["Jur"], sanador: "Bar", enfermedad: "peste_ratas", metodo: "cuidados" });
  m.bien("enfermedad", { accion: "curar", quienes: ["Jur"], sanador: "Bar", enfermedad: "peste_ratas", metodo: "magia_divina" }); t(!m.pj("Jur").enfermedades?.length, "y se cura");
  activarCalendario(m.p);
  m.bien("clima", { accion: "anomalia", nombre: "Helada negra", causa: "Un pacto roto con el norte heló el valle", tipo: "intensa", region: "Aldenmar", dias: 5 });
  m.bien("clima", { accion: "terminar_anomalia", id: m.p.calendario?.anomalias?.[0]?.id ?? "A1" });
  const razones = ["al borde de la muerte", "traicionado por alguien de confianza"], abre = () => hasta(60, () => /El behelit despierta/.test(m.E("behelit", { accion: "despertar", portador: "Mer", razones }).t));
  t(m.E("behelit", { accion: "despertar", portador: "Mer", razones }).e, "sin behelit no hay voces"); m.pj("Mer").inventario.push("Behelit");
  t(abre(), "el behelit despierta"); m.bien("behelit", { accion: "rechazar", portador: "Mer" });
  if (abre()) t(m.E("behelit", { accion: "aceptar", portador: "Mer" }).e, "aceptar pide a quién");
}
{ // votos: jurar, curar, romper, callar y expiar
  const m = mesa(["Jur", "Caballero Juramentado", 9], ["Mer", "Mercenario del Cuervo", 9]); m.pj("Mer").pv = 40;
  m.bien("juramento", { quien: "Jur", accion: "jurar", votos: ["Verdad", "Amparo"] }); m.bien("imposicion_manos", { quien: "Jur", objetivo: "Mer", pv: 5 }); t(m.pj("Mer").pv === 45, "cura cinco");
  m.bien("romper_juramento", { quien: "Jur", voto: "Verdad", motivo: "mintió al preboste" }); m.pj("Jur").pv = Math.max(20, m.pj("Jur").pv);
  t(m.E("imposicion_manos", { quien: "Jur", objetivo: "Mer", pv: 5 }).e, "roto: los poderes callan");
  m.bien("juramento", { quien: "Jur", accion: "expiar", por: "mision", motivo: "devolvió la reliquia" }); m.bien("descanso", { tipo: "largo" }); m.pj("Mer").pv = 40;
  m.bien("imposicion_manos", { quien: "Jur", objetivo: "Mer", pv: 5 }, "tras expiar y dormir, vuelve");
}
{ // trampa que salta y su cofre; cerradura; papeles con sangre; dardos; cadenas; sangre ajena; descarga
  const m = mesa(["Deg", "Degollador", 9, { inventario: ["Cerbatana", "Herramientas de ladrón", "Leche de Amapola Negra (2)"] }], ["Caz", "Cazador de Brujas", 9], ["Fla", "Flagelante", 4], ["Fle", "Flagelante", 9, { inventario: ["Cadenas"] }], ["Seg", "Segador", 9]);
  m.bien("trampa", { accion: "colocar", nombre: "Arcón", lugar: "sala", cd_detectar: 5, cd_desarmar: 5, efecto: { nombre: "Dardo", descripcion: "salta", salvacion: "des", cd: 12, dano: "1d4" }, contiene: { peligro: 2 } });
  if (!Object.keys(m.p.jefes).length) { const r = m.E("trampa", { accion: "disparar", nombre: "Arcón", quienes: ["Caz"] }); if (!r.e) { for (const n of Object.keys(m.p.jefes)) m.E("danar_criatura", { nombre: n, cantidad: 900 }); const c = m.E("trampa", { accion: "abrir", nombre: "Arcón" }); t(!c.e, "saltó, y el cofre se abre", c.t); } }
  for (const n of Object.keys(m.p.jefes)) m.E("danar_criatura", { nombre: n, cantidad: 900 }); // pudo ser un mímico
  m.bien("forzar_acceso", { quien: "Deg", obstaculo: "cerradura_simple" });
  m.bien("iniciativa", { participantes: ["Deg", "Caz", "Fla", "Fle", "Seg"], pnj: [{ nombre: "Matón", bono_ataque: 3, ca: 5, pv: 800 }] });
  m.bien("dardos", { quien: "Deg", accion: "impregnar", sustancia: "Leche de Amapola Negra", usa_accion: true });
  t(hasta(20, () => { m.E("atacar", { atacante: "Caz", objetivo: "Matón", dano: "1d4+2" }); const r = m.E("papeles", { quien: "Caz", accion: "tomar_sangre", objetivo: "Matón" }); if (r.e) m.E("siguiente_asalto", {}); return !r.e; }), "toma su sangre");
  m.bien("papeles", { quien: "Caz", accion: "marcar_sangre", objetivo: "Matón" }); t(tiene(m.p.combate!.pnj!["Matón"].condiciones, /marcado/), "y lo marca de lejos");
  t(hasta(40, () => { const r = m.E("cadenas", { quien: "Fle", objetivo: "Matón", accion: "atar" }); if (tiene(m.p.combate!.pnj!["Matón"].condiciones, /cadenas de Fle/)) return true; if (r.e) m.E("descanso", { tipo: "corto" }); m.E("siguiente_asalto", {}); return false; }), "atado con cadenas", m.p.combate!.pnj!["Matón"].condiciones);
  m.E("siguiente_asalto", {}); m.bien("cadenas", { quien: "Fle", objetivo: "Matón", accion: "soltar" });
  m.pj("Fla").pv = 30; m.bien("sangre_ajena", { quien: "Fla", objetivo: "Matón" }); const r = m.bien("descarga", { quien: "Seg", objetivo: "Matón" }); t(/Seg/.test(r.a), "descarga a la vista", r.a);
}
{ // mar, tablón y dados fijados de un turno corregido
  const m = mesa(["Mer", "Mercenario del Cuervo", 9]);
  m.bien("nave", { accion: "crear", nave: "La Gaviota" }); m.bien("nave", { accion: "abordar", nave: "La Gaviota", quienes: ["Mer"] }); m.bien("nave", { accion: "mar", mar: "picado" }); m.bien("nave", { accion: "navegar", nave: "La Gaviota", horas: 3, viento: "favorable" });
  m.bien("agua", { accion: "entrar", quienes: ["Mer"] }); m.bien("agua", { accion: "nadar", quienes: ["Mer"], minutos: 1 }); m.bien("agua", { accion: "salir", quienes: ["Mer"] });
  const id = /B\d\d/.exec(m.bien("buscados", { accion: "ver" }).t)?.[0] ?? "B01"; for (const d of [{ accion: "aceptar" }, { accion: "capturar", estado: "vivo" }, { accion: "entregar", estado: "vivo" }]) m.bien("buscados", { id, quien: "Mer", ...d });
  t(m.E("reabrir_tiradas", { motivo: "la armadura que llevaba era otra" }).e, "sin tiradas fijadas no hay nada que reabrir"); iniciarRegistroDados([{ caras: 20, valor: 5 }]);
  m.bien("reabrir_tiradas", { motivo: "la armadura que llevaba era otra" }); t(!dadosFijados(), "libera los dados"); liberarDados();
}
{ // aceptar la oferta del behelit, hasta el final
  const razones = ["al borde de la muerte", "traicionado por alguien de confianza", "perdió a un ser querido"], trio: [string, string, number][] = [["Mer", "Mercenario del Cuervo", 9], ["Bar", "Barbero-Cirujano", 9], ["Jur", "Caballero Juramentado", 9]];
  let m = mesa(...trio); const acepta = (sacrificados: D[], x: D = { portador: "Mer" }) => m.E("behelit", { accion: "aceptar", ...x, sacrificados });
  const abre = (x: D) => t(hasta(80, () => { m.E("behelit", { accion: "despertar", razones, ...x }); return !!m.p.behelit.oferta; }), "oferta abierta");
  m.pj("Mer").inventario.push("Behelit"); m.E("modificar_personaje", { nombre: "Mer", pv_cambio: -90 }); abre({ portador: "Mer" });
  for (const [s, por] of [[[], "a nadie"], [[{ nombre: "su hermana" }], "a quien no es compañero"], [[{ nombre: "Bar" }, { nombre: "Mer" }], "a sí mismo"]] as [D[], string][]) t(acepta(s).e && !!m.p.behelit.oferta, `no vale sacrificar ${por}`);
  let r = acepta([{ nombre: "Bar", circunstancias: ["un aliado lo cubre"] }, { nombre: "su hermana", bono_pnj: 2 }]); const mer = m.pj("Mer");
  t(!r.e && mer.atributos.fue === 22 && mer.atributos.con === 18 && mer.ceniza === 5 && tiene(mer.secuelas, /^Apóstol/) && !mer.inventario.includes("Behelit") && !m.p.behelit.oferta, "renace como Apóstol", r.t);
  t(mer.pv_max === 90 + 2 * 9 && mer.pv === mer.pv_max && !mer.condiciones.includes("inconsciente") && !mer.muerte, "y se alza con la CON nueva", [mer.pv, mer.pv_max, mer.condiciones]);
  t(tiene(m.pj("Bar").secuelas, /marca del sacrificio/) && /(ESCAPA|ATRAPADO)/.test(r.t) && !m.pj("Jur").secuelas.length, "Bar queda marcado; Jur, no");
  t(acepta([{ nombre: "Bar" }]).e, "la oferta se contesta una vez");

  m = mesa(...trio); m.bien("behelit", { accion: "crear_carmesi", destinado: "Mer" }); const huevo = Object.values(m.p.objetos).at(-1)!.nombre; m.pj("Mer").inventario.push(huevo);
  t(/falta/.test(m.E("behelit", { accion: "despertar", portador: "Mer", carmesi: true, razones }).t) && !m.p.behelit.oferta, "el carmesí pide ambición"); m.bien("behelit", { accion: "despertar", portador: "Mer", carmesi: true, razones, ambicion: "fundar un reino" });
  m.bien("iniciativa", { participantes: ["Mer", "Bar", "Jur"], pnj: [{ nombre: "Matón", bono_ataque: 1, ca: 9, pv: 90 }] });
  t(/falta Jur/.test(acepta([{ nombre: "Bar" }]).t), "el Eclipse los pide a todos"); r = acepta([{ nombre: "Bar", circunstancias: ["fuera del horizonte"] }, { nombre: "Jur" }]);
  t(!r.e && !m.p.personajes.Mer && m.p.behelit.quinto?.nombre === "Mer" && /Quinto/.test(m.p.pnjs?.Mer?.rol ?? "") && !m.p.combate!.orden.some((o) => o.nombre === "Mer"), "asciende: deja el grupo y queda como antagonista", r.t);
  t(!m.pj("Bar").secuelas.length && tiene(m.pj("Jur").secuelas, /marca/), "fuera del horizonte, a salvo"); t(!m.E("siguiente_asalto", {}).e && !/Mer/.test(m.bien("experiencia", { accion: "dar", px: 20 }).t), "el combate sigue y ya no reparte con él");
  if (!m.pj("Jur").condiciones.includes("muerto") && tiene(m.pj("Jur").condiciones, /atrapado/)) { m.E("modificar_personaje", { nombre: "Jur", pv_cambio: -90 }); t(m.pj("Jur").condiciones.includes("muerto"), "caer atrapado es morir"); }

  m = mesa(...trio); abre({ portador_pnj: { nombre: "Sir Aldo" } }); m.pj("Jur").condiciones.push("muerto"); t(acepta([{ nombre: "Jur" }], { portador_pnj: { nombre: "Sir Aldo" } }).e, "a un muerto no se le sacrifica");
  t(!acepta([{ nombre: "Mer" }], { portador_pnj: { nombre: "Sir Aldo" } }).e && Object.keys(m.p.jefes).some((n) => /Sir Aldo/.test(n)), "un PNJ también, y sale como criatura");
}
{ // subir solo y elegir después
  const m = mesa(["Mer", "Mercenario del Cuervo", 3]), mer = () => m.pj("Mer"), E = (d: D) => m.E("eleccion_nivel", { quien: "Mer", ...d });
  m.bien("experiencia", { accion: "dar", px: 64000 }); t(mer().nivel === 10 && JSON.stringify(mer().eleccion_pendiente) === "[4,8]", "sube solo y deja dos elecciones", [mer().nivel, mer().eleccion_pendiente]);
  for (const d of [{}, { aumento: { des: 2 }, dote: "Terco" }, { aumento: { suerte: 2 } }, { aumento: { fue: 1 } }, { aumento: { fue: 3 } }, { dote: "Ninguna" }, { dote: "Lengua de plata" }]) t(E(d).e && mer().eleccion_pendiente?.length === 2, `no vale: ${JSON.stringify(d)}`);
  const max = mer().pv_max, pv = mer().pv; let r = E({ aumento: { con: 2 } });
  t(!r.e && mer().atributos.con === 16 && mer().pv_max === max + 10 && mer().pv === pv + 10 && JSON.stringify(mer().eleccion_pendiente) === "[8]" && /nivel 8/.test(r.a), "CON +2: un PV por nivel", r.t);
  r = E({ dote: "Lengua de plata", opcion: "persuasion" }); t(!r.e && !mer().eleccion_pendiente && mer().atributos.car === 17 && !/\.\./.test(r.a), "y una dote con la otra", r.a); t(E({ aumento: { des: 2 } }).e, "no queda ninguna");
}
t(avisoLegible("⏳ 1 día(s)\n## Ana\nTras 1 día: PV 9/9.\n\n## Leo\nTras 1 día: PV 8/8.", new Set()).includes("Ana: Tras 1 día") , "títulos con nombre: se quedan", avisoLegible("## Ana\nTras", new Set()));
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
