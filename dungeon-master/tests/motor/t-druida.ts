// Druida invocador (docs/DRUIDA.md; docs/BALANCE.md §44; propuesta a confirmar): ficha y rasgos por nivel, invocar espíritus y bestias con topes 1/2/nunca 3, mando por acción adicional,
// terminar_combate los borra, usos y descanso, Tejer savia, magia elemental con cupo y los hechizos nuevos del catálogo, nervios con aliados, armadura, competencias, equipo y prompt.
// Datos sintéticos; solo lore público.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar, herramientas } from "../../src/herramientas.ts";
import { nvl } from "../../src/niveles.ts";
import { clase } from "../../src/mundo.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
import { usosLlamar, usosSavia, maxActivos, hechizosMaxDru, circuloMaxDru, estadisticas, formaDe, FORMAS, HECHIZOS_DRUIDA, tramoDe } from "../../src/druida_base.ts";
import { RASGOS_NIVEL } from "../../src/progresion.ts";
import { buscarHechizo as BUSCAR_HECHIZO_PARA_PRUEBA } from "../../src/magia.ts";
import { recursosDe } from "../../src/recursos.ts";
import { puedeLlevar } from "../../src/armadura_clase_base.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const fijar = (...v: number[]) => iniciarRegistroDados(v.map((valor) => ({ caras: 20, valor })));
const N7 = nvl(5), N11 = nvl(9), N15 = nvl(13);
const ATRS = { fue: 10, des: 14, con: 14, int: 12, sab: 16, car: 8 };
function mk(nivel = 1) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Brisa", jugador: "Ana", raza: "Humano del Faro", clase: "Druida", nivel, pv_max: 30, ca: 13, atributos: ATRS, inventario: ["Armadura de cuero", "Rodela", "Bastón", "Honda"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Tomé", jugador: "Beto", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 40, ca: 16, atributos: { ...ATRS, fue: 16 }, inventario: ["Espada larga", "Escudo", "Armadura de escamas"] });
  return { p, E, d: () => p.personajes.Brisa as any, o: () => p.personajes.Tomé as any };
}
/** Un combate con un enemigo corpulento (para que nadie lo mate). */
function combate(nivel = 1) {
  const m = mk(nivel);
  m.E("aparecer_criatura", { nombre: "Hambriento", repetir: true }); const j = Object.values(m.p.jefes)[0] as any; j.pv = j.pv_max = 300;
  m.E("iniciativa", { participantes: ["Brisa", "Tomé", j.nombre] });
  return { ...m, j: j.nombre as string };
}
const llama = (m: ReturnType<typeof mk>, rec: string, opcion: string) => lanza(() => m.E("usar_recurso", { quien: "Brisa", recurso: rec, opcion }));
const ESP = "Llamar espíritu elemental", BES = "Llamar bestia", SAVIA = "Tejer savia";

// ---- 1. Clase y ficha
{ const c = clase("Druida");
  t(!!c && c.dadoGolpe === 8 && /SAB/.test(c.principal) && /INT, SAB/.test(c.salvaciones), "la clase existe (d8, SAB, salvaciones INT y SAB)", c?.principal);
  t(/rodela/i.test(c?.equipo ?? "") && /bastón/i.test(c?.equipo ?? "") && /honda/i.test(c?.equipo ?? "") && !/escudo de metal|cota|escamas/i.test(c?.equipo ?? ""), "equipo inicial: cuero, rodela, bastón y honda, sin metal", c?.equipo);
  const m = mk(1); t(/Druida/.test(fichaTexto(m.d())) && /invoca hasta 1/.test(fichaTexto(m.d())), "la ficha lo muestra");
  t(!lanza(() => m.E("guardar_personaje", { don_arcano: false, nombre: "Ok", jugador: "Z", raza: "Humano del Faro", clase: "Druida", nivel: 3, pv_max: 20, ca: 12, atributos: ATRS, inventario: [] })).startsWith("ERROR"), "se puede crear a cualquier nivel");
  t(!/Ataque adicional/.test(JSON.stringify(RASGOS_NIVEL.Druida)), "sin Ataque adicional (clase de apoyo)"); }

// ---- 2. Cifras por nivel (tablas con nvl)
t(usosLlamar(1) === 1 && usosLlamar(nvl(2)) === 3 && usosLlamar(N7) === 4 && usosLlamar(N11) === 5, "llamadas 1/3/4/5", [1, nvl(2), N7, N11].map(usosLlamar).join());
t(usosSavia(1) === 3 && usosSavia(N7) === 4, "Tejer savia 3 → 4");
t(maxActivos(1) === 1 && maxActivos(N7 - 1) === 1 && maxActivos(N7) === 2 && maxActivos(20) === 2, "1 invocado hasta el nivel 6, 2 desde el 7, nunca más");
t(hechizosMaxDru(1) === 2 && hechizosMaxDru(N7) === 3 && hechizosMaxDru(N11) === 4 && circuloMaxDru(1) === 2 && circuloMaxDru(N11) === 3 && circuloMaxDru(N15) === 4, "magia: 2/3/4 hechizos y círculo 2 (3 en el 11, 4 en el 15)");
{ const r = RASGOS_NIVEL.Druida; t(!!r[nvl(2)] && !!r[N7] && !!r[N11] && !!r[N15] && /Segundo invocado/.test(r[N7].join()), "la tabla de progresión usa nvl(): rasgos en los niveles 4, 7, 11 y 15", Object.keys(r).join()); }
{ const a = estadisticas(1, formaDe("fuego")!, false), b = estadisticas(N11, formaDe("fuego")!, false), c = estadisticas(N7, formaDe("fuego")!, true), d = estadisticas(N7, formaDe("fuego")!, false);
  t(a.pv < b.pv && a.ca <= b.ca && a.bono < b.bono, "el invocado escala con el nivel", `${a.pv}→${b.pv} PV`);
  t(c.pv < d.pv, "el segundo invocado es reducido (menos PV)", `${c.pv} < ${d.pv}`);
  t(tramoDe(1).pv < 12 && FORMAS.length === 10 && FORMAS.filter((f) => f.tipo === "espiritu").length === 6, "diez formas: 6 espíritus y 4 bestias"); }

// ---- 3. Invocar un espíritu elemental
{ const m = combate(1);
  const r = llama(m, ESP, "fuego");
  const n = m.p.combate.pnj["Espíritu de fuego de Brisa"];
  t(!r.startsWith("ERROR") && !!n && n.aliado && n.invocado?.dueno === "Brisa" && n.pv === n.pv_max && n.pv > 0, "llama a un espíritu de fuego: PNJ aliado con PV y dueño", r.slice(0, 120));
  t(n.inmune?.includes("fuego") && n.temple === "elemental", "inmune a su elemento y sin nervios (temple elemental)");
  t(!m.p.combate.orden.some((o: any) => /Espíritu/.test(o.nombre)), "no entra en la iniciativa");
  t(m.d().gastados?.["Llamar (reserva compartida)"] === 1 && /0\/1/.test(txt(m.E("usar_recurso", { quien: "Brisa", accion: "ver" }))), "gasta una llamada de la reserva (0/1)");
  t(llama(m, ESP, "oso").startsWith("ERROR") && llama(m, ESP, "lobo").startsWith("ERROR"), "una bestia no se llama como espíritu y viceversa (elección inválida)");
  t(/Di el elemento/.test(llama(m, ESP, "")) || llama(m, ESP, "").startsWith("ERROR"), "sin elemento, error y no gasta");
  t(/en combate/.test(lanza(() => mk(1).E("usar_recurso", { quien: "Brisa", recurso: ESP, opcion: "agua" }))), "fuera de combate no se llama");
  // resistencia aplicada por el motor
  const pv0 = n.pv; m.E("danar_criatura", { criatura: "Espíritu de fuego de Brisa", cantidad: 5, tipo_dano: "fuego" });
  fijar(18, 18); const eres = lanza(() => m.E("atacar", { atacante: m.j, objetivo: "Espíritu de fuego de Brisa", arma: "Garra", dano: "1d6+10", tipo_dano: "fuego", bono: 30 })); liberarDados();
  t(!eres.startsWith("ERROR") && n.pv >= pv0 - 0 && /inmune/i.test(eres), "el fuego no le hace nada (inmunidad aplicada por el motor)", eres.slice(0, 160)); }

// ---- 4. Bestias
{ const m = combate(1);
  t(!llama(m, BES, "lobo").startsWith("ERROR") && m.p.combate.pnj["Lobo de Brisa"].criatura === "Lobo de Ceniza", "llama a un lobo (con el molde del Lobo de Ceniza)");
  const m2 = combate(1); t(/pide el nivel 7/.test(llama(m2, BES, "oso")), "el oso (grande) no sale antes del nivel 7");
  const m3 = combate(N7); t(!llama(m3, BES, "oso").startsWith("ERROR") && m3.p.combate.pnj["Oso de Brisa"].pv > m3.p.combate.pnj["Oso de Brisa"].ca, "el oso llega en el nivel 7"); }

// ---- 5. Topes: 1 / 2 / nunca 3
{ const m = combate(nvl(2));
  m.E("usar_recurso", { quien: "Brisa", recurso: ESP, opcion: "fuego" });
  const seg = llama(m, BES, "lobo");
  t(/tope/.test(seg) && Object.keys(m.p.combate.pnj).length === 1, "a nivel 1, un segundo invocado se rechaza", seg.slice(0, 120));
  t(m.d().gastados["Llamar (reserva compartida)"] === 1, "el rechazo no gasta la llamada"); }
{ const m = combate(N7);
  const a = llama(m, ESP, "agua"), b = llama(m, BES, "lobo"), c = llama(m, ESP, "tierra");
  const n1 = m.p.combate.pnj["Espíritu de agua de Brisa"], n2 = m.p.combate.pnj["Lobo de Brisa"];
  t(!a.startsWith("ERROR") && !b.startsWith("ERROR") && c.startsWith("ERROR") && /nunca 3/.test(c), "a nivel 7: dos sí, tres nunca", c.slice(0, 100));
  t(n2.invocado.segundo && n2.pv < estadisticas(N7, formaDe("lobo")!, false).pv && !n1.invocado.segundo, "el segundo, reducido");
  // cae uno: se puede volver a llamar
  n2.pv = 0; t(!llama(m, BES, "jabali").startsWith("ERROR"), "cuando cae uno, se puede llamar a otro"); }

// ---- 6. Mando por acción adicional
{ const m = combate(1);
  m.E("usar_recurso", { quien: "Brisa", recurso: ESP, opcion: "fuego" });
  const nombre = "Espíritu de fuego de Brisa";
  const r = lanza(() => m.E("atacar", { atacante: nombre, objetivo: m.j }));
  t(!r.startsWith("ERROR") && m.p.combate.turnos?.Brisa?.adicional === "Ordenar a sus invocados", "atacar {atacante: invocado} gasta la acción adicional del Druida", r.slice(0, 160));
  t(/ya actuó/.test(lanza(() => m.E("atacar", { atacante: nombre, objetivo: m.j }))), "el invocado ataca una vez por asalto");
  t(/acción adicional/.test(lanza(() => m.E("usar_recurso", { quien: "Brisa", recurso: SAVIA }))), "con la acción adicional gastada, Tejer savia espera");
  m.E("siguiente_asalto", {});
  t(!lanza(() => m.E("atacar", { atacante: nombre, objetivo: m.j })).startsWith("ERROR"), "el asalto siguiente vuelve a obedecer");
  t(m.p.combate.turnos.Brisa.adicional === "Ordenar a sus invocados", "(una orden por asalto)"); }
{ const m = combate(1);
  m.E("usar_recurso", { quien: "Brisa", recurso: BES, opcion: "lobo" });
  m.p.combate.pnj["Lobo de Brisa"].pv = 2; m.p.combate.pnj["Lobo de Brisa"].pv_max = 9;
  const s = lanza(() => m.E("usar_recurso", { quien: "Brisa", recurso: SAVIA, objetivo: "Lobo de Brisa" }));
  t(!s.startsWith("ERROR") && m.p.combate.pnj["Lobo de Brisa"].pv > 2, "Tejer savia cura al invocado (1d8 + SAB)", s.slice(0, 120));
  t(/acción adicional/.test(lanza(() => m.E("atacar", { atacante: "Lobo de Brisa", objetivo: m.j }))), "tras Tejer savia no hay orden este asalto (misma acción adicional)");
  m.p.combate.pnj["Lobo de Brisa"].pv = m.p.combate.pnj["Lobo de Brisa"].pv_max; m.E("siguiente_asalto", {});
  const sinHeridas = lanza(() => m.E("usar_recurso", { quien: "Brisa", recurso: SAVIA, objetivo: "Lobo de Brisa" })); t(/no está herido/.test(sinHeridas) && m.d().gastados?.[SAVIA] === 1, "sin heridas no se gasta Tejer savia", sinHeridas.slice(0, 80)); }
{ const m = combate(1); m.o().pv = 0; m.E("usar_recurso", { quien: "Brisa", recurso: ESP, opcion: "rayo" });
  m.d().pv = 0; t(/0 PV|no puede ordenar/.test(lanza(() => m.E("atacar", { atacante: "Espíritu de rayo de Brisa", objetivo: m.j }))), "un Druida caído no manda"); }

// ---- 7. Fin del combate, usos y descanso
{ const m = combate(1);
  m.E("usar_recurso", { quien: "Brisa", recurso: ESP, opcion: "viento" });
  const pxAntes = JSON.stringify(m.p.combate.pnj);
  m.E("terminar_combate", {});
  t(!m.p.combate && !Object.values(m.p.personajes).some((q: any) => q.invocados), "terminar_combate borra a los invocados");
  t(m.d().gastados["Llamar (reserva compartida)"] === 1, "la llamada gastada sigue gastada");
  m.E("usar_recurso", { quien: "Brisa", recurso: ESP, opcion: "viento" }); void pxAntes; }
{ const m = mk(nvl(2)); m.E("iniciativa", { participantes: ["Brisa", "Tomé"] });
  t(!llama(m, ESP, "hielo").startsWith("ERROR"), "1.ª llamada");
  m.E("terminar_combate", {}); m.E("iniciativa", { participantes: ["Brisa", "Tomé"] });
  t(!llama(m, BES, "halcon").startsWith("ERROR"), "2.ª llamada (la otra rama comparte la reserva)");
  m.E("terminar_combate", {}); m.E("iniciativa", { participantes: ["Brisa", "Tomé"] });
  t(!llama(m, ESP, "viento").startsWith("ERROR"), "3.ª llamada (3 a nivel 4)");
  m.E("terminar_combate", {}); m.E("iniciativa", { participantes: ["Brisa", "Tomé"] });
  t(/ya gastó/.test(llama(m, ESP, "fuego")), "4.ª: reserva agotada (3 a nivel 4)");
  m.E("descanso", { tipo: "corto" }); t(/ya gastó/.test(llama(m, ESP, "fuego")), "el descanso corto no devuelve las llamadas");
  m.E("descanso", { tipo: "largo" }); t(!llama(m, ESP, "fuego").startsWith("ERROR"), "el descanso largo las devuelve"); }
t(recursosDe(mk(1).d()).map((x) => x.def.nombre).join() === `${ESP},${BES},${SAVIA}`, "recursos del Druida: dos llamadas y Tejer savia");

// ---- 8. Magia elemental media
{ const m = mk(1);
  const ag = (h: string[]) => lanza(() => m.E("modificar_personaje", { nombre: "Brisa", agregar_hechizos: h }));
  t(/solo aprende hechizos elementales/.test(ag(["Cerrar la carne"])) && /solo aprende hechizos elementales/.test(ag(["Bola de fuego"])), "solo su lista cerrada (ni curación ni Bola de fuego)");
  t(/aún no llega al círculo/.test(ag(["Ola"])), "el círculo 3 no llega antes del nivel 11");
  t(!ag(["Chispa", "Aguas curativas"]).startsWith("ERROR") && m.d().magia.hechizos.length === 2 && m.d().magia.atributo === "sab" && m.d().magia.escuelas.join() === "elemental", "aprende 2 (SAB, escuela elemental)");
  t(/como mucho/.test(ag(["Escarcha"])), "no más que el cupo (2 a nivel 1)");
  fijar(18, 18, 18); const cura = lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Aguas curativas", objetivo: "Tomé" })); liberarDados();
  t(!cura.startsWith("ERROR"), "lanza Aguas curativas con el catálogo normal", cura.slice(0, 140));
  t(/solo lanza los hechizos elementales que ha aprendido/.test(lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Escarcha" }))), "lo no aprendido no se lanza"); }
{ const m = mk(N11); const ag = (h: string[]) => lanza(() => m.E("modificar_personaje", { nombre: "Brisa", agregar_hechizos: h }));
  t(!ag(["Ola", "Llamarada", "Chorro a presión", "Piel de roca"]).startsWith("ERROR") && m.d().magia.maestria === "maestro", "nivel 11: 4 hechizos y círculo 3 (maestro)");
  t(/aún no llega al círculo/.test(lanza(() => m.E("modificar_personaje", { nombre: "Brisa", agregar_hechizos: ["Cárcel de agua"] }))), "Cárcel de agua (círculo 4) pide el nivel 15");
  const n = mk(N15); t(!lanza(() => n.E("modificar_personaje", { nombre: "Brisa", agregar_hechizos: ["Cárcel de agua"] })).startsWith("ERROR") && n.d().magia.maestria === "archimago", "nivel 15: círculo 4, archimago"); }
{ const nuevos: [string, number, string, string, string?][] = [["Aguas curativas", 2, "agua", "2d8"], ["Chorro a presión", 2, "agua", "4d8"], ["Cárcel de agua", 4, "agua", "6d6"], ["Piel de roca", 2, "tierra", ""], ["Cuchilla de viento", 2, "viento", "3d8"], ["Llamarada", 3, "fuego", "6d6"]];
  for (const [nombre, circulo, tema, dados] of nuevos) { const h = BUSCAR_HECHIZO_PARA_PRUEBA(nombre);
    t(!!h && h.escuela === "elemental" && h.tema === tema && h.circulo === circulo && (h.dados ?? h.cura ?? "") === dados, `hechizo nuevo ${nombre}: elemental/${tema}, círculo ${circulo}, ${dados || "efecto"}`, JSON.stringify(h)?.slice(0, 80)); }
  t(BUSCAR_HECHIZO_PARA_PRUEBA("Aguas curativas")?.detiene_hemorragia === true && BUSCAR_HECHIZO_PARA_PRUEBA("Chorro a presión")?.tributo === "aliento" && BUSCAR_HECHIZO_PARA_PRUEBA("Cuchilla de viento")?.tributo === "aliento", "Aguas curativas cierra hemorragias; agua y viento cobran aliento");
  t(HECHIZOS_DRUIDA.every((x) => { const h = BUSCAR_HECHIZO_PARA_PRUEBA(x.nombre); return !!h && h.escuela === "elemental" && h.circulo === x.circulo && h.tema === x.tema && ["fuego", "rayo", "hielo", "viento", "agua", "tierra"].includes(x.tema); }), "toda la lista del Druida existe en el catálogo, solo de fuego, rayo, hielo, viento, agua y tierra"); }
{ // otro lanzador elemental (Hechicero de agua) los puede conocer y lanzar sin tocar nada más
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Maga", jugador: "Lu", raza: "Humano del Faro", clase: "Hechicero", nivel: 5, pv_max: 20, ca: 11, atributos: { ...ATRS, int: 17 }, tipos_magia: ["agua"], linaje: "noble", inventario: ["Bastón"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Herido", jugador: "Pe", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 40, ca: 14, atributos: ATRS, inventario: [] });
  p.personajes.Herido.pv = 10; p.personajes.Maga.magia.hechizos.push("Aguas curativas");
  fijar(18, 18, 18); const r = lanza(() => E("lanzar_hechizo", { lanzador: "Maga", hechizo: "Aguas curativas", objetivo: "Herido" })); liberarDados();
  t(!r.startsWith("ERROR") && p.personajes.Herido.pv > 10, "una Hechicera de agua cura con Aguas curativas (el motor aplica la curación)", `${p.personajes.Herido.pv} PV · ${r.slice(-200)}`); }
t(/Aguas curativas/.test(consultarReglas("magia")) , "consultar_reglas magia lista los hechizos nuevos");

// ---- 9. Nervios: un PNJ aliado no es un rival (bug previo, con y sin Druida)
{ const nervios = (aliado: boolean) => {
    const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
    E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "H", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 14, atributos: { ...ATRS, fue: 16 }, inventario: ["Espada larga"], veterania: "recluta" });
    const foes = [1, 2, 3].map((i) => ({ nombre: `Bandido ${i}`, bono_ataque: 2, ca: 11, pv: 20, veterania: "curtido" as const }));
    E("iniciativa", { participantes: ["Hugo"], pnj: [...foes, ...(aliado ? [{ nombre: "Guardia", bono_ataque: 2, ca: 11, pv: 20, aliado: true }] : [])] });
    fijar(15, 15, 15, 15); const r = lanza(() => E("atacar", { atacante: "Hugo", objetivo: "Bandido 1", arma: "Espada larga", dano: "1d8+3" })); liberarDados(); return r; };
  t(/inferioridad numérica/.test(nervios(false)), "control: 1 PJ contra 3 rivales sí cuenta «inferioridad numérica»");
  t(!/inferioridad numérica/.test(nervios(true)), "con un PNJ aliado en el orden, 3 rivales ya no la provocan (el aliado no cuenta como rival)"); }
{ const m = combate(1); m.E("usar_recurso", { quien: "Brisa", recurso: ESP, opcion: "fuego" });
  fijar(15, 15, 15, 15); const r = lanza(() => m.E("atacar", { atacante: "Tomé", objetivo: m.j, arma: "Espada larga", dano: "1d8+3" })); liberarDados();
  t(!/inferioridad numérica/.test(r), "un invocado en escena no empeora los nervios de nadie"); }

// ---- 10. Armadura, competencias y equipo
t(puedeLlevar("Druida", "cuero").cuenta && puedeLlevar("Druida", "pieles").cuenta && !puedeLlevar("Druida", "escamas").cuenta && !puedeLlevar("Druida", "cota_malla").cuenta && puedeLlevar("Mercenario del Cuervo", "escamas").cuenta, "armadura: cuero y pieles cuentan; la media y la pesada no (otras clases, igual que antes)");
{ const m = mk(1); const pr = (hab: string, motivo: string, q = "Brisa") => { fijar(10, 10); const r = lanza(() => m.E("prueba", { quien: q, habilidad: hab, cd: 15, motivo })); liberarDados(); return r; };
  t(/ventaja/i.test(pr("supervivencia", "seguir el rastro de unos bandidos")), "ventaja: Rastreo al seguir un rastro");
  t(/ventaja/i.test(pr("naturaleza", "reconocer una hierba medicinal")), "ventaja: saber del páramo (hierbas)");
  t(/ventaja/i.test(pr("trato_con_animales", "calmar a un lobo asustado")), "ventaja: oficio de bestias");
  t(!/ventaja/i.test(pr("supervivencia", "encender una hoguera")), "sin ventaja si el motivo no encaja");
  t(!/ventaja/i.test(pr("supervivencia", "seguir el rastro de unos bandidos", "Tomé")), "otras clases no la tienen");
  t(/Rastro fresco/.test(consultarReglas("clase", "Druida")), "la nota «Rastro fresco» está en las reglas de la clase"); }

// ---- 11. Prompt y herramientas
{ const s = sistemaWeb(); t(s.length <= 67600 && s.length - 59346 < 250, "el prompt fijo crece menos de 250 caracteres y sigue bajo el tope", String(s.length));
  const c = consultarReglas("clase", "Druida"); const ct = typeof c === "string" ? c : txt(c);
  t(/Llamar espíritu elemental/.test(ct) && /Tejer savia/.test(ct) && /nunca 3/.test(ct) && /Cárcel de agua/.test(ct), "consultar_reglas clase Druida trae el detalle (llamadas, topes, savia, magia)", String(ct.length));
  t(sistemaWeb(["Druida"]).includes("Mando (acción adicional"), "con un Druida en mesa, las reglas de la clase van enteras");
  t(herramientas.length === 89, "sigue habiendo 89 herramientas (ninguna nueva)", String(herramientas.length)); }

console.log(`\n${ok} ok, ${mal} fallas`); process.exit(mal ? 1 : 0);
