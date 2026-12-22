// Druida invocador (docs/DRUIDA.md; docs/BALANCE.md §44; propuesta a confirmar): ficha y rasgos por nivel, invocar espíritus y bestias con topes 1/2/nunca 3, mando por acción adicional,
// terminar_combate los borra, ESPACIOS DE CONJURO (hechizos e invocaciones; el espíritu cuesta el doble), descanso largo, Tejer savia, magia elemental con cupo, Marea y Diluvio como rasgos de nivel alto,
// los hechizos nuevos del catálogo, nervios con aliados, armadura, competencias, equipo y prompt.
// Datos sintéticos; solo lore público.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar, herramientas } from "../../src/herramientas.ts";
import { nvl } from "../../src/niveles.ts";
import { clase } from "../../src/mundo.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
import { espaciosDru, espaciosLibresDru, nombreEspacio, COSTE_BESTIA, COSTE_ESPIRITU, usosSavia, maxActivos, hechizosMaxDru, circuloMaxDru, estadisticas, formaDe, FORMAS, HECHIZOS_DRUIDA, tramoDe } from "../../src/druida_base.ts";
import { RASGOS_NIVEL } from "../../src/progresion.ts";
import { buscarHechizo as BUSCAR_HECHIZO_PARA_PRUEBA } from "../../src/magia.ts";
import { recursosDe } from "../../src/recursos.ts";
import { puedeLlevar } from "../../src/armadura_clase_base.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { ayuda as ayudaDe, fichaClicable } from "../../src/ayuda.ts";
import { DATOS_FORMULARIO, textoFicha, validarFicha } from "../../src/formulario.ts";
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
t([1, nvl(2), N7, N11, N15].map((n) => espaciosDru(n).join("-")).join() === "2,3-1,3-2,3-2-1,3-3-2-1", "espacios de conjuro por nivel: c1 2 → círculo 2 en el nivel 4, 3 en el 11 y 4 en el 15", [1, nvl(2), N7, N11, N15].map((n) => espaciosDru(n).join("-")).join());
t(COSTE_BESTIA === 1 && COSTE_ESPIRITU === 2 * COSTE_BESTIA, "el espíritu elemental cuesta el doble que la bestia (2 espacios frente a 1)");
t(usosSavia(1) === 3 && usosSavia(N7) === 4, "Tejer savia 3 → 4");
t(maxActivos(1) === 1 && maxActivos(N7 - 1) === 1 && maxActivos(N7) === 2 && maxActivos(20) === 2, "1 invocado hasta el nivel 6, 2 desde el 7, nunca más");
t(hechizosMaxDru(1) === 2 && hechizosMaxDru(N7) === 3 && hechizosMaxDru(N11) === 4 && circuloMaxDru(1) === 1 && circuloMaxDru(nvl(2)) === 2 && circuloMaxDru(N11) === 3 && circuloMaxDru(N15) === 4, "magia: 2/3/4 hechizos y círculo 1 (2 en el 4, 3 en el 11, 4 en el 15)");
{ const r = RASGOS_NIVEL.Druida; t(!!r[nvl(2)] && !!r[N7] && !!r[N11] && !!r[N15] && /Segundo invocado/.test(r[N7].join()), "la tabla de progresión usa nvl(): rasgos en los niveles 4, 7, 11 y 15", Object.keys(r).join());
  t(/Marea/.test(r[N15].join()) && /Diluvio/.test(r[nvl(17)]?.join() ?? "") && nvl(17) === 19 && /Espacios de conjuro/.test(r[nvl(2)].join()), "Marea en el 15 y Diluvio en el 19 (nvl) y los espacios en la tabla"); }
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
  t(m.d().gastados?.[nombreEspacio(1)] === 2 && espaciosLibresDru(m.d()).join() === "0" && /círculo 1\) 0\/2/.test(txt(m.E("usar_recurso", { quien: "Brisa", accion: "ver" }))) && !/Llamar/.test(txt(m.E("usar_recurso", { quien: "Brisa", accion: "ver" }))), "el espíritu gasta 2 espacios de círculo 1 (0/2) y la ficha ya no lleva reserva de llamadas");
  t(llama(m, ESP, "oso").startsWith("ERROR") && llama(m, ESP, "lobo").startsWith("ERROR"), "una bestia no se llama como espíritu y viceversa (elección inválida)");
  t(/Di el elemento/.test(llama(m, ESP, "")) || llama(m, ESP, "").startsWith("ERROR"), "sin elemento, error y no gasta");
  t(/en combate/.test(lanza(() => mk(1).E("usar_recurso", { quien: "Brisa", recurso: ESP, opcion: "agua" }))), "fuera de combate no se llama");
  // resistencia aplicada por el motor
  const pv0 = n.pv; m.E("danar_criatura", { criatura: "Espíritu de fuego de Brisa", cantidad: 5, tipo_dano: "fuego" });
  fijar(18, 18); const eres = lanza(() => m.E("atacar", { atacante: m.j, objetivo: "Espíritu de fuego de Brisa", arma: "Garra", dano: "1d6+10", tipo_dano: "fuego", bono: 30 })); liberarDados();
  t(!eres.startsWith("ERROR") && n.pv >= pv0 - 0 && /inmune/i.test(eres), "el fuego no le hace nada (inmunidad aplicada por el motor)", eres.slice(0, 160)); }

// ---- 4. Bestias
{ const m = combate(1);
  t(!llama(m, BES, "lobo").startsWith("ERROR") && m.p.combate.pnj["Lobo de Brisa"].criatura === "Lobo de Ceniza" && m.d().gastados[nombreEspacio(1)] === 1, "llama a un lobo (con el molde del Lobo de Ceniza) y cuesta 1 espacio");
  const m2 = combate(1); t(/pide el nivel 7/.test(llama(m2, BES, "oso")), "el oso (grande) no sale antes del nivel 7");
  const m3 = combate(N7); t(!llama(m3, BES, "oso").startsWith("ERROR") && m3.p.combate.pnj["Oso de Brisa"].pv > m3.p.combate.pnj["Oso de Brisa"].ca, "el oso llega en el nivel 7"); }

// ---- 5. Topes: 1 / 2 / nunca 3
{ const m = combate(nvl(2));
  m.E("usar_recurso", { quien: "Brisa", recurso: ESP, opcion: "fuego" });
  const seg = llama(m, BES, "lobo");
  t(/tope/.test(seg) && Object.keys(m.p.combate.pnj).length === 1, "a nivel 1, un segundo invocado se rechaza", seg.slice(0, 120));
  t(m.d().gastados[nombreEspacio(1)] === 2, "el rechazo no gasta espacios (solo los 2 del espíritu)"); }
{ const m = combate(N7);
  const a = llama(m, ESP, "agua"), b = llama(m, BES, "lobo"), c = llama(m, ESP, "tierra");
  const n1 = m.p.combate.pnj["Espíritu de agua de Brisa"], n2 = m.p.combate.pnj["Lobo de Brisa"];
  t(!a.startsWith("ERROR") && !b.startsWith("ERROR") && c.startsWith("ERROR") && /nunca 3/.test(c), "a nivel 7: dos sí, tres nunca", c.slice(0, 100));
  t(n2.invocado.segundo && n2.pv < estadisticas(N7, formaDe("lobo")!, false).pv && !n1.invocado.segundo, "el segundo, reducido");
  // cae uno: se puede volver a llamar
  t(m.d().gastados[nombreEspacio(1)] === 3 && !m.d().gastados[nombreEspacio(2)], "dos invocados a nivel 7: espíritu 2 + bestia 1 = los 3 espacios de círculo 1");
  n2.pv = 0; t(!llama(m, BES, "jabali").startsWith("ERROR") && m.d().gastados[nombreEspacio(2)] === 1, "cuando cae uno, se puede llamar a otro (con un espacio de círculo 2, pues el 1 está agotado)"); }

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
  t(m.d().gastados[nombreEspacio(1)] === 2, "los espacios gastados siguen gastados al acabar el combate");
  m.E("usar_recurso", { quien: "Brisa", recurso: ESP, opcion: "viento" }); void pxAntes; }
{ const m = mk(nvl(2)); m.E("iniciativa", { participantes: ["Brisa", "Tomé"] }); // nivel 4: 3 de c1 y 1 de c2
  const fin = () => { m.E("terminar_combate", {}); m.E("iniciativa", { participantes: ["Brisa", "Tomé"] }); };
  t(!llama(m, ESP, "hielo").startsWith("ERROR") && espaciosLibresDru(m.d()).join() === "1,1", "1.ª llamada: un espíritu gasta 2 de círculo 1 (quedan 1 y 1)"); fin();
  t(!llama(m, BES, "halcon").startsWith("ERROR") && espaciosLibresDru(m.d()).join() === "0,1", "2.ª llamada: una bestia gasta 1 (los mismos espacios que los de los hechizos)"); fin();
  t(/no tiene 2 espacios de conjuro del mismo círculo/.test(llama(m, ESP, "viento")), "un espíritu pide 2 del MISMO círculo: no vale 1 de c2 y ninguno de c1"); fin();
  t(!llama(m, BES, "lobo").startsWith("ERROR") && espaciosLibresDru(m.d()).join() === "0,0", "la bestia sí cabe con el espacio de círculo 2"); fin();
  t(/no tiene un espacio/.test(llama(m, BES, "jabali")), "agotados los espacios, no se llama");
  m.E("descanso", { tipo: "corto" }); t(/no tiene un espacio/.test(llama(m, BES, "jabali")), "el descanso corto no devuelve los espacios");
  m.E("descanso", { tipo: "largo" }); t(espaciosLibresDru(m.d()).join() === "3,1" && !llama(m, ESP, "fuego").startsWith("ERROR"), "el descanso largo los devuelve todos"); }
t(recursosDe(mk(1).d()).map((x) => x.def.nombre).join() === `${nombreEspacio(1)},${ESP},${BES},${SAVIA}`, "recursos del Druida: espacios de conjuro, las dos llamadas (sin reserva propia) y Tejer savia");
t(recursosDe(mk(N15 - 1).d()).every((x) => x.def.nombre !== "Marea") && recursosDe(mk(N15).d()).some((x) => x.def.nombre === "Marea") && !recursosDe(mk(N15).d()).some((x) => x.def.nombre === "Diluvio") && recursosDe(mk(19).d()).some((x) => x.def.nombre === "Diluvio"), "Marea desde el nivel 15 y Diluvio desde el 19");
{ const m = mk(nvl(2)); t(/Espacio de conjuro \(círculo 1\) 3\/3.*\(círculo 2\) 1\/1/.test(fichaTexto(m.d())) && /espacios c1 3\/3 c2 1\/1/.test(fichaTexto(m.d())), "la ficha muestra los espacios por círculo"); }
t(/no se gasta con usar_recurso/.test(lanza(() => mk(1).E("usar_recurso", { quien: "Brisa", recurso: "Espacio de conjuro (círculo 1)" }))), "los espacios no se gastan a mano con usar_recurso");

// ---- 7b. Marea y Diluvio: rasgos de nivel alto (mismo motor que el catálogo; 1 por descanso largo; sin espacios)
{ const m = mk(N15); const E2 = (r: string) => lanza(() => m.E("usar_recurso", { quien: "Brisa", recurso: r }));
  const r = E2("Marea");
  t(!r.startsWith("ERROR") && /10d8/.test(r) && /salvación de FUE/.test(r) && /rasgo de clase/i.test(r) && !/Precio|aliento/.test(r) && !m.d().gastados?.[nombreEspacio(1)] && m.d().magia.aliento === 0, "Marea: 10d8 con salvación de FUE, sin espacio, sin tirada de lanzamiento y sin tributo", r.slice(0, 200));
  t(/ya gastó/.test(E2("Marea")) && /no tiene/.test(E2("Diluvio")), "una vez por descanso largo; el Diluvio aún no es suyo (nivel 19)");
  m.E("descanso", { tipo: "corto" }); t(/ya gastó/.test(E2("Marea")), "el descanso corto no la devuelve");
  m.E("descanso", { tipo: "largo" }); t(!E2("Marea").startsWith("ERROR"), "el descanso largo la devuelve");
  t(/no es uno de ellos/.test(lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Marea" }))), "no se puede lanzar como hechizo normal (sigue fuera de la lista)");
  const n = mk(19); const d = lanza(() => n.E("usar_recurso", { quien: "Brisa", recurso: "Diluvio" }));
  t(!d.startsWith("ERROR") && /10d6/.test(d) && /salvación de FUE/.test(d) && /rasgo de clase/i.test(d), "Diluvio (nivel 19): 10d6 por asalto, salvación de FUE", d.slice(0, 160)); }

// ---- 8. Magia elemental media con espacios de conjuro
{ const m = mk(1);
  const ag = (h: string[]) => lanza(() => m.E("modificar_personaje", { nombre: "Brisa", agregar_hechizos: h }));
  t(/solo aprende hechizos elementales/.test(ag(["Cerrar la carne"])) && /solo aprende hechizos elementales/.test(ag(["Bola de fuego"])), "solo su lista cerrada (ni curación ni Bola de fuego)");
  t(/aún no llega al círculo/.test(ag(["Ola"])) && /aún no llega al círculo/.test(ag(["Aguas curativas"])), "a nivel 1 solo círculo 1 (sus espacios): ni Ola ni los de círculo 2");
  t(!ag(["Chispa", "Látigo de agua"]).startsWith("ERROR") && m.d().magia.hechizos.length === 2 && m.d().magia.atributo === "sab" && m.d().magia.escuelas.join() === "elemental", "aprende 2 (SAB, escuela elemental)");
  t(/como mucho/.test(ag(["Escarcha"])), "no más que el cupo (2 a nivel 1)");
  const truco = lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Chispa" }));
  t(!truco.startsWith("ERROR") && !m.d().gastados?.[nombreEspacio(1)], "un truco es gratis (no gasta espacio)", truco.slice(0, 120));
  fijar(18, 18, 18); const l1 = lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Látigo de agua" })); liberarDados();
  t(!l1.startsWith("ERROR") && /Gasta un espacio de conjuro de círculo 1 \(quedan 1\)/.test(l1) && m.d().gastados[nombreEspacio(1)] === 1 && m.d().magia.aliento === 0 && m.d().magia.calor === 0, "un hechizo de círculo 1 gasta un espacio (quedan 1) y NO paga tributo de aliento", l1.slice(0, 200));
  fijar(18, 18, 18); lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Látigo de agua" })); liberarDados();
  const l3 = lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Látigo de agua" }));
  t(/no tiene un espacio de conjuro/.test(l3) && m.d().gastados[nombreEspacio(1)] === 2, "sin espacios no se lanza, y el rechazo no gasta nada", l3.slice(0, 140));
  t(/no fuerza/.test(lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Látigo de agua", circulo: 3, forzar: true }))), "el Druida no fuerza hechizos por encima de sus espacios");
  m.E("descanso", { tipo: "largo" }); t(espaciosLibresDru(m.d()).join() === "2", "el descanso largo devuelve los espacios");
  t(/solo lanza los hechizos elementales que ha aprendido/.test(lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Escarcha" }))), "lo no aprendido no se lanza"); }
{ const m = mk(nvl(2)); // nivel 4: 3 de c1 y 1 de c2
  m.E("modificar_personaje", { nombre: "Brisa", agregar_hechizos: ["Aguas curativas", "Látigo de agua"] });
  m.o().pv = 10; fijar(18, 18, 18); const cura = lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Aguas curativas", objetivo: "Tomé" })); liberarDados();
  t(!cura.startsWith("ERROR") && m.o().pv > 10 && espaciosLibresDru(m.d()).join() === "3,0" && m.d().magia.aliento === 0, "Aguas curativas (círculo 2) gasta el espacio de c2, cura y no cobra aliento", cura.slice(0, 160));
  fijar(18, 18, 18); const alto = lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Aguas curativas", objetivo: "Tomé" })); liberarDados();
  t(/no tiene un espacio de conjuro de círculo 2 o superior/.test(alto), "un hechizo de círculo 2 sin espacio de c2 no se lanza con uno de c1", alto.slice(0, 140));
  fijar(18, 18, 18); const bajo = lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Látigo de agua" })); liberarDados();
  t(!bajo.startsWith("ERROR") && espaciosLibresDru(m.d()).join() === "2,0", "uno de círculo 1 usa el de círculo 1", bajo.slice(0, 100)); }
{ const m = mk(N11); const ag = (h: string[]) => lanza(() => m.E("modificar_personaje", { nombre: "Brisa", agregar_hechizos: h }));
  t(!ag(["Ola", "Llamarada", "Chorro a presión", "Piel de roca"]).startsWith("ERROR") && m.d().magia.maestria === "maestro", "nivel 11: 4 hechizos y círculo 3 (maestro)");
  fijar(18, 18, 18); const ola = lanza(() => m.E("lanzar_hechizo", { lanzador: "Brisa", hechizo: "Ola" })); liberarDados();
  t(!ola.startsWith("ERROR") && espaciosLibresDru(m.d()).join() === "3,2,0" && /8d6/.test(ola), "Ola (círculo 3) gasta el único espacio de c3", ola.slice(0, 100));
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
{ const s = sistemaWeb(); t(s.length <= 59454 + 100, "el prompt fijo (59.454 antes de los espacios) no crece más de 100 caracteres con los espacios y los rasgos de agua", String(s.length));
  const c = consultarReglas("clase", "Druida"); const ct = typeof c === "string" ? c : txt(c);
  t(/Llamar espíritu elemental/.test(ct) && /Tejer savia/.test(ct) && /nunca 3/.test(ct) && /Cárcel de agua/.test(ct) && /ESPACIOS DE CONJURO/.test(ct) && /el DOBLE/.test(ct) && /MAREA Y DILUVIO/.test(ct), "consultar_reglas clase Druida trae el detalle (espacios, doble coste del espíritu, topes, savia, magia, Marea y Diluvio)", String(ct.length));
  t(sistemaWeb(["Druida"]).includes("Mando (acción adicional"), "con un Druida en mesa, las reglas de la clase van enteras");
  t(herramientas.length === 89, "sigue habiendo 89 herramientas (ninguna nueva)", String(herramientas.length)); }

// ---- Partidas nuevas (reglas_clases): hechizos elegidos al crear, don arcano mágico (+2 espacios de círculo 1), ficha con rasgos y pop-ups
{ const crea = (antigua: boolean, don: boolean, nivel = 1, extra: object = {}) => {
    const p = nuevaPartida(); normalizarPartida(p); if (antigua) delete (p as any).reglas_clases;
    const E = (n: string, d: object): any => ejecutar(n, d, p);
    const r = lanza(() => E("guardar_personaje", { don_arcano: don, nombre: "Brisa", jugador: "Ana", raza: "Humano del Faro", clase: "Druida", nivel, pv_max: 30, ca: 13, atributos: ATRS, inventario: ["Bastón", "Honda"], ...extra }));
    return { p, E, d: () => p.personajes.Brisa as any, r };
  };
  const a = crea(false, false, 1, { hechizos: ["Rayo", "Chispa"] });
  t(JSON.stringify(a.d().magia.hechizos) === JSON.stringify(["Rayo", "Chispa"]) && a.d().reglas_clases === 1, "el Druida de partida nueva guarda al crear los 2 hechizos que eligió en el formulario", a.r.slice(0, 120));
  t(/Hechizos elementales conocidos: Rayo \(c1\), Chispa \(truco\)/.test(fichaTexto(a.d())), "la ficha los lista con su círculo");
  const mal = crea(false, true, 1, { hechizos: ["Cárcel de agua", "Chispa"] });
  t(mal.r.startsWith("ERROR") && /no se ha guardado/.test(mal.r) && !mal.p.personajes.Brisa, "un hechizo de círculo que aún no tiene se rechaza y no se guarda la ficha", mal.r.slice(0, 160));
  t(/Too big|hechizos/.test(crea(false, false, 1, { hechizos: ["Rayo", "Chispa", "Escarcha"] }).r) , "más de dos hechizos se rechazan");
  const raro = crea(false, false, 1, { hechizos: ["Bola de fuego", "Chispa"] });
  t(raro.r.startsWith("ERROR") && /lista/.test(raro.r), "un hechizo que no es de su lista elemental se rechaza", raro.r.slice(0, 120));
  const v = crea(true, false, 1, { hechizos: ["Rayo", "Chispa"] });
  t(v.d().magia.hechizos.length === 0 && v.d().reglas_clases === undefined, "en una partida antigua «hechizos» se ignora: los guarda el DM después, como siempre");
  // el don no se gasta si la ficha se rechaza
  const pm = nuevaPartida(); normalizarPartida(pm); ejecutar("tirar_don_arcano", { jugador: "Ana" }, pm);
  const pend = ((pm as any).tiradas_don ?? []).filter((x: any) => x.estado !== "usada").length;
  t(lanza(() => ejecutar("guardar_personaje", { nombre: "Brisa", jugador: "Ana", raza: "Humano del Faro", clase: "Druida", nivel: 1, pv_max: 30, ca: 13, atributos: ATRS, inventario: ["Bastón"], hechizos: ["Rayo", "Rayo"] }, pm)).startsWith("ERROR") && ((pm as any).tiradas_don ?? []).filter((x: any) => x.estado !== "usada").length === pend, "una ficha rechazada no gasta la tirada del don arcano");
  // don arcano mágico: +2 espacios de círculo 1
  const d1 = crea(false, true, 1, { hechizos: ["Rayo", "Chispa"] }), s1 = crea(false, false, 1), d5 = crea(false, true, nvl(3)), s5 = crea(false, false, nvl(3)), dv = crea(true, true, 1);
  const lib = (m: any) => espaciosLibresDru(m.d());
  t(lib(d1)[0] === 2 && lib(s1)[0] === 2, "en el nivel 1 el don no añade espacios (el Druida ya rinde +7,5 en el simulador)", String(lib(d1)));
  const d4 = crea(false, true, nvl(2)), s4 = crea(false, false, nvl(2));
  t(lib(d4)[0] === lib(s4)[0] + 2 && lib(d4)[0] === 5 && lib(d4)[1] === lib(s4)[1], "desde el nivel 4, el don arcano mágico da 2 espacios de círculo 1 más (5 en lugar de 3) y el resto de círculos no cambia", `${lib(d4)} vs ${lib(s4)}`);
  t(lib(d5)[0] === lib(s5)[0] + 2, "el nivel 5 también", `${lib(d5)} vs ${lib(s5)}`);
  t(lib(dv)[0] === 2 && !/Don arcano \(\+2 espacios\)/.test(fichaTexto(dv.d())), "en una partida antigua el don arcano mágico no da espacios");
  t(/Espacio de conjuro \(círculo 1\) 5\/5/.test(fichaTexto(d4.d())) && /espacios c1 5\/5/.test(fichaTexto(d4.d())) && /Don arcano \(\+2 espacios\)/.test(fichaTexto(d4.d())), "la ficha y los recursos muestran los 5 espacios y el rasgo");
  d4.E("aparecer_criatura", { nombre: "Hambriento", repetir: true }); const jj = Object.values(d4.p.jefes)[0] as any; jj.pv = jj.pv_max = 300;
  d4.E("iniciativa", { participantes: ["Brisa", jj.nombre] });
  const l1 = lanza(() => d4.E("usar_recurso", { quien: "Brisa", recurso: "Llamar espíritu elemental", opcion: "fuego" }));
  t(!l1.startsWith("ERROR") && lib(d4)[0] === 3, "con 5 espacios llama un espíritu elemental (2) y le quedan 3", String(lib(d4)) + " " + l1.slice(0, 80));
  // ficha y pop-ups
  const f = fichaTexto(a.d());
  t(/Rasgos: Llamar espíritu elemental \(2 espacios\) · Llamar bestia \(1\) · Mando de invocados · Tejer savia · Espacios de conjuro · Magia elemental/.test(f), "la ficha lista los rasgos con su coste", f.split("\n").find((x: string) => /Rasgos:/.test(x)));
  t(["Mando de invocados", "Espacios de conjuro", "Magia elemental"].every((k) => fichaClicable(a.d()).flat().some((x: any) => x.k?.tipo === "rasgo" && x.k.nombre === k) && ayudaDe(a.p, "Brisa", "rasgo", k).cuerpo[0].length > 40), "cada rasgo es pulsable y su pop-up lo explica");
  t(ayudaDe(a.p, "Brisa", "recurso", "Llamar espíritu elemental").cuerpo.join(" ").length > 40, "las llamadas se explican como recursos");
  // formulario
  const ft = textoFicha({ nombre: "Brisa", jugador: "Ana", genero: "Femenino", raza: "Humano del Faro", clase: "Druida", veterania: "recluta", personalidad: ["valiente"], base: { fue: 8, des: 13, con: 14, int: 12, sab: 15, car: 10 }, metodo: "estandar", tipo: "", linaje: "", trasfondo: "Creció entre pastores del páramo y escuchó al viento.", extra: "", hechizos: ["Rayo", "Chispa"] }, true, 0, false, true);
  t(/guardar_personaje como hechizos: \[«Rayo», «Chispa»\]/.test(ft) && !/modificar_personaje \{agregar_hechizos/.test(ft), "el formulario manda al DM guardar los hechizos elegidos con guardar_personaje {hechizos}");
  t(validarFicha({ ...({ nombre: "Brisa", jugador: "Ana", genero: "Femenino", raza: "Humano del Faro", clase: "Druida", veterania: "recluta", personalidad: ["valiente"], base: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, metodo: "estandar", tipo: "", linaje: "", trasfondo: "Creció entre pastores del páramo y escuchó al viento.", extra: "", dote: "terco" } as any), hechizos: ["Rayo", "Rayo"] }).some((x) => /elige 2 hechizos elementales/.test(x)), "el formulario valida: dos hechizos distintos de la lista");
  t(DATOS_FORMULARIO.druida.hechizos.every((h) => h.efecto.length > 10 && h.circulo <= 1) && DATOS_FORMULARIO.druida.hechizos.length >= 6 && DATOS_FORMULARIO.druida.max === 2, "el formulario ofrece los hechizos elementales de círculo permitido con su efecto, máximo 2");
  t(herramientas.length === 89, "sigue habiendo 89 herramientas", String(herramientas.length)); }

console.log(`\n${ok} ok, ${mal} fallas`); process.exit(mal ? 1 : 0);
