// Draconiano de Hollín (src/draconiano.ts, docs/BALANCE.md §24; lo marcado «propuesta» está a confirmar): +2 CAR, +1 DES, talla mediana (9 m), cuernos (Cabezazo), cola
// (ventaja para no ser derribado y Golpe de cola como acción adicional), Aliento de ácido (1 por descanso corto, línea de 4,5 m, salvación de DES, mitad), resistencia al ácido,
// Palabra de dragón (ventaja al negociar), clima (bien con calor y frío, mal con humedad), sin resistencia a fuego ni a frío, idioma de Hollín. Dados fijos donde importa.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { RAZAS, raza as buscarRaza } from "../../src/mundo.ts";
import { DATOS_FORMULARIO, bonosDeRaza, finales, pvIniciales, textoFicha, validarFicha, type DatosFicha } from "../../src/formulario.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
import { comando } from "../../src/mesa.ts";
import { ayuda, fichaClicable } from "../../src/ayuda.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { aplicarDanoAPersonaje, perfilDePersonaje, rasgosAutomaticos, ventajaRacial } from "../../src/rasgos.ts";
import { normalizarTipo, notaDano } from "../../src/danos.ts";
import { recursosDe } from "../../src/recursos.ts";
import { localizar, turnoDe } from "../../src/combate.ts";
import { velocidadDe } from "../../src/velocidad.ts";
import { idiomasIniciales, IDIOMAS_NOMBRES } from "../../src/idiomas_base.ts";
import { dadosAliento, RAZA_DRACONIANO } from "../../src/draconiano.ts";
import { nvl } from "../../src/niveles.ts";
import { revisarSustento, sustentoVisible } from "../../src/sustento.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import * as C from "../../src/clima.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const dado = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));
const fijar = (...grupos: { caras: number; valor: number }[][]) => iniciarRegistroDados(grupos.flat());
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r) + (r?.aviso ? "\n" + r.aviso : ""); } catch (e) { return "ERROR: " + (e as Error).message; } };
const DRA = "Draconiano de Hollín";
const CIE = "Las Ciénagas de Hollín", ALD = "Aldenmar", AGU = "Las Agujas de Vahl";
const danoCon = (p: any, dano: number, tipo?: string) => { const r = aplicarDanoAPersonaje(p, dano, normalizarTipo(tipo)); return { dano: r.final, nota: notaDano(r.detalle) }; };

// FUE +3, DES +2, CON +2, CAR +2 (con el bono ya sumado); competencia +2 → CD del aliento 12
const ATRS = { fue: 16, des: 14, con: 14, int: 10, sab: 10, car: 12 };
function mk(o: { nivel?: number; criaturas?: number; combate?: boolean; pnj?: boolean } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Drako", jugador: "Ana", raza: DRA, clase: "Mercenario del Cuervo", nivel: o.nivel ?? 1, pv_max: 30, ca: 12, atributos: ATRS, inventario: ["Espada larga"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 30, ca: 12, atributos: { fue: 14, des: 12, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"], dote: "Terco" });
  E("aparecer_criatura", { nombre: "Lobo de Ceniza" });
  for (let i = 2; i <= (o.criaturas ?? 1); i++) E("aparecer_criatura", { plantilla: "Lobo de Ceniza", nombre: `Lobo ${i}`, repetir: true });
  const js = Object.values(p.jefes) as any[]; for (const j of js) j.pv = j.pv_max = 500;
  if (o.combate !== false) E("iniciativa", { participantes: ["Drako", "Hugo", ...js.map((j) => j.nombre)], ...(o.pnj ? { pnj: [{ nombre: "Guardia", bono_ataque: 3, ca: 12, des: 10, pv: 40, veterania: "recluta" }] } : {}) });
  return { p, E, js, j: js[0], drako: () => p.personajes.Drako as any, hugo: () => p.personajes.Hugo as any };
}

// ---- 1. La raza y sus datos
const R = buscarRaza(DRA)!;
t(!!R && RAZAS.some((r) => r.nombre === DRA) && RAZA_DRACONIANO === DRA, "la raza existe en el catálogo");
t(R.atributos === "+2 CAR, +1 DES", "atributos +2 CAR, +1 DES", R.atributos);
{
  const b = bonosDeRaza(R.atributos);
  t(b.car === 2 && b.des === 1 && b.fue === 0 && b.con === 0 && b.int === 0 && b.sab === 0, "bonosDeRaza lee «+2 CAR, +1 DES»", JSON.stringify(b));
  const f: DatosFicha = { jugador: "Ana", nombre: "Drako", genero: "Masculino", raza: DRA, clase: "Mercenario del Cuervo", veterania: "recluta", personalidad: ["valiente"], metodo: "estandar", base: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, linaje: "", trasfondo: "Un negociante de las fumarolas de Hollín que busca a su clan.", extra: "" } as any;
  const fin = finales(f);
  t(fin.car === 10 && fin.des === 15 && fin.fue === 15 && fin.con === 13 && pvIniciales(f) === 10 + 1, "creación con la serie estándar: CAR 8 → 10, DES 14 → 15 y el resto igual", JSON.stringify(fin));
  t(validarFicha(f).filter((e) => !/personalidad/i.test(e)).length === 0 && !validarFicha(f).some((e) => /subespecie/i.test(e)), "el formulario lo acepta y no pide subespecie", validarFicha(f).join(" | "));
  t(/Raza: Draconiano de Hollín \(\+2 CAR, \+1 DES\)/.test(textoFicha(f)) && /CAR 10 \(\+0\)/.test(textoFicha(f)) && /DES 15 \(\+2\)/.test(textoFicha(f)), "el mensaje de la ficha lleva el bono y los valores finales");
  const df = DATOS_FORMULARIO.razas.find((x) => x.nombre === DRA)!;
  t(!!df && df.bonos === "+2 CAR, +1 DES" && df.valores.car === 2 && df.valores.des === 1 && /cuernos/.test(df.descripcion) && /cola/.test(df.descripcion) && /escamas/.test(df.descripcion), "el formulario de la página recibe el bono, los valores y la descripción");
}
t(/talla mediana/i.test(R.descripcion + R.rasgos.join(" ")) && /hollín/i.test(R.descripcion) && /kobold/i.test(R.descripcion) && /Ciénagas de Hollín/.test(R.descripcion) && /negociador/i.test(R.descripcion) && /palabra de dragón/i.test(R.descripcion), "descripción: mediano, escamas de hollín, cuernos y cola como los kobolds, Ciénagas de Hollín, negociadores y palabra de dragón");
t(!/regente|Llama Gris|Corte Pálida|Hambrientos|Juez|Ysolde|Madre/.test(R.descripcion), "lore sobrio: sin facciones ni regentes nuevos");
t(R.velocidad === 10.5 && R.rasgos.some((x) => /velocidad 10,5 m/i.test(x)), "velocidad 10,5 m (talla mediana)");
t(JSON.stringify(R.curacion) === JSON.stringify(buscarRaza("Humano del Faro")!.curacion) && /sin extras/.test(R.notaCuracion), "curación normal sin extras");
t(!R.rasgos.some((x) => /(?<!sin )resistencia al daño de (fuego|frío)/i.test(x)) && R.rasgos.some((x) => /Resistencia al daño de ácido/i.test(x)) && R.rasgos.some((x) => /sin resistencia al daño de fuego ni de frío/i.test(x)), "los rasgos: ácido sí; fuego y frío, no");

// ---- 2. Crear: idioma, ficha, velocidad
{
  const m = mk({ combate: false });
  t(/Draconiano de Hollín Mercenario/.test(fichaTexto(m.drako())) && m.drako().atributos.car === 12, "la ficha lo muestra");
  t(m.drako().idiomas?.includes("hollin") && m.drako().idiomas.includes("comun") && m.drako().idiomas.includes("cuervo"), "idioma: Común, el de Hollín y el de su clase", JSON.stringify(m.drako().idiomas));
  t(idiomasIniciales({ raza: DRA, clase: "Degollador", atributos: { int: 10 } }).idiomas.join() === "comun,hollin,bajos" && IDIOMAS_NOMBRES.hollin === "Jerga de Hollín", "idiomasIniciales: Común + Jerga de Hollín + clase");
  t(idiomasIniciales({ raza: "Humano del Faro", clase: "Degollador", atributos: { int: 10 } }).idiomas.every((i) => i !== "hollin"), "la Jerga de Hollín ya no es de ninguna otra raza");
  const v = velocidadDe(m.p, localizar(m.p, "Drako")); t(v.metros === 10.5, "velocidad 10,5 m", String(v.metros));
  const sub = lanza(() => m.E("guardar_personaje", { don_arcano: false, nombre: "Otra", jugador: "O", raza: DRA, subespecie: "raya", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: ATRS, inventario: [] }));
  t(/ERROR|no tiene subespecie|solo/i.test(sub) || !m.p.personajes.Otra?.subespecie, "no admite subespecie del Tritón", sub.slice(0, 80));
}

// ---- 3. Cabezazo (cuernos): ataque natural 1d6 + FUE contundente, sin arma, cuenta como ataque
{
  const m = mk();
  fijar(dado(20, 15, 10, 5), dado(6, 4));
  const r = lanza(() => m.E("atacar", { atacante: "Drako", objetivo: m.j.nombre, arma: "Cabezazo", ca: 10 })); liberarDados();
  t(/IMPACTO/.test(r) && /1d6\[4\] \+ 3 = 7/.test(r) && /contundente/.test(r), "Cabezazo: 1d6 + FUE contundente", r.split("\n").find((l) => /Daño/.test(l)) ?? r.slice(0, 140));
  t(m.j.pv === 500 - 7 || m.j.pv < 500, "el daño se aplica a la criatura", String(m.j.pv));
  t(!(m.drako().gastados ?? {})["Cabezazo"] && !turnoDe(m.p, "Drako").adicional, "no gasta usos ni la acción adicional");
  const r2 = lanza(() => m.E("atacar", { atacante: "Drako", objetivo: m.j.nombre, arma: "Cabezazo", ca: 10 }));
  t(/ERROR|ya hizo/.test(r2), "cuenta como ataque de la acción de Atacar: sin Ataque adicional, solo uno por asalto", r2.slice(0, 100));
  const h = mk(); const rh = lanza(() => h.E("atacar", { atacante: "Hugo", objetivo: h.j.nombre, arma: "Cabezazo", ca: 10 }));
  t(/ERROR/.test(rh) && /Draconiano/.test(rh), "solo el Draconiano lo tiene", rh.slice(0, 90));
  const c = mk(); fijar(dado(20, 15, 10), dado(6, 4)); const rc = lanza(() => c.E("atacar", { atacante: "Drako", objetivo: c.j.nombre, arma: "Cabezazo", ca: 10, dano: "1d6+3" })); liberarDados();
  t(!/ERROR/.test(rc), "con dano explícito también funciona (el DM manda)", rc.slice(0, 60));
}

// ---- 4. Golpe de cola: 1d4 contundente (sin FUE), acción adicional, una vez por asalto
{
  const m = mk();
  fijar(dado(20, 15, 10, 5), dado(4, 3));
  const r = lanza(() => m.E("atacar", { atacante: "Drako", objetivo: m.j.nombre, arma: "Golpe de cola", ca: 10 })); liberarDados();
  t(/IMPACTO/.test(r) && /1d4\[3\] = 3/.test(r) && !/1d4\[3\] \+/.test(r) && /contundente/.test(r) && /acción adicional/.test(r), "Golpe de cola: 1d4 contundente SIN sumar FUE, marcado como acción adicional", r.split("\n").find((l) => /Daño/.test(l)) ?? r.slice(0, 140));
  t(turnoDe(m.p, "Drako").adicional === "Golpe de cola", "gasta la acción adicional del asalto");
  const r2 = lanza(() => m.E("atacar", { atacante: "Drako", objetivo: m.j.nombre, arma: "cola", ca: 10 }));
  t(/ERROR/.test(r2) && /acción adicional/.test(r2), "no hay un segundo golpe de cola en el mismo asalto", r2.slice(0, 120));
  fijar(dado(20, 15, 10, 5), dado(6, 2)); const r3 = lanza(() => m.E("atacar", { atacante: "Drako", objetivo: m.j.nombre, arma: "Cabezazo", ca: 10 })); liberarDados();
  t(/IMPACTO/.test(r3), "la cola no cuenta como ataque de la acción de Atacar: el Cabezazo sigue disponible", r3.slice(0, 80));
  m.E("siguiente_asalto", {});
  fijar(dado(20, 15, 10, 5), dado(4, 2)); const r4 = lanza(() => m.E("atacar", { atacante: "Drako", objetivo: m.j.nombre, arma: "Golpe de cola", ca: 10 })); liberarDados();
  t(/IMPACTO/.test(r4), "al asalto siguiente vuelve a estar disponible", r4.slice(0, 80));
  const o = mk(); o.E("accion", { quien: "Drako", accion: "esquivar" }); // otra acción adicional ya gastada: no se puede
  const turno = turnoDe(o.p, "Drako"); turno.adicional = "Segundo aliento";
  const r5 = lanza(() => o.E("atacar", { atacante: "Drako", objetivo: o.j.nombre, arma: "Golpe de cola", ca: 10 }));
  t(/ERROR/.test(r5) && /Segundo aliento/.test(r5), "si ya gastó su acción adicional en otra cosa, no hay cola", r5.slice(0, 120));
  const h = mk(); const rh = lanza(() => h.E("atacar", { atacante: "Hugo", objetivo: h.j.nombre, arma: "Golpe de cola", ca: 10 }));
  t(/ERROR/.test(rh) && /Draconiano/.test(rh), "solo el Draconiano tiene cola", rh.slice(0, 90));
}

// ---- 5. Cola: ventaja para no ser derribado (salvaciones, pruebas y maniobras)
{
  const m = mk({ combate: false });
  const prueba = (quien: string, hab: string, motivo: string) => lanza(() => m.E("prueba", { quien, habilidad: hab, cd: 12, motivo }));
  const salva = (quien: string, motivo: string) => lanza(() => m.E("prueba", { quien, tipo: "salvacion", atributo: "fue", cd: 12, motivo }));
  t(/ventaja: Cola/.test(salva("Drako", "no ser derribado por el golpe del ogro")), "salvación de FUE contra ser derribado: ventaja (Cola)");
  t(!/ventaja/.test(salva("Drako", "resistir el frío del pozo")) && !/ventaja/.test(salva("Hugo", "no ser derribado por el golpe del ogro")), "otra salvación o un Humano: tirada normal");
  t(/ventaja: Cola/.test(prueba("Drako", "atletismo", "se mantiene en pie para no caer derribado en el barro")) && /ventaja: Cola/.test(prueba("Drako", "acrobacias", "evita la zancadilla")), "pruebas de Atletismo o Acrobacias para no ser derribado: ventaja");
  t(!/ventaja/.test(prueba("Drako", "atletismo", "trepa el muro")), "trepar no es derribo");
  t(ventajaRacial(m.drako(), "no ser derribado") === "Cola" && ventajaRacial(m.hugo(), "no ser derribado") === null, "ventajaRacial: Cola solo en el Draconiano");
  const c = mk();
  const dr = lanza(() => c.E("maniobra", { atacante: c.j.nombre, objetivo: "Drako", tipo: "empujar", efecto: "derribar", bono_atacante: 20, bono_objetivo: 0 }));
  t(/Drako \(.*ventaja: Cola/.test(dr), "maniobra empujar para derribar al Draconiano: él tira con ventaja (Cola)", dr.slice(0, 160));
  const al = lanza(() => c.E("maniobra", { atacante: c.j.nombre, objetivo: "Drako", tipo: "empujar", efecto: "alejar", bono_atacante: 20, bono_objetivo: 0 }));
  t(!/ventaja: Cola/.test(al), "apartarlo no es derribarlo: sin ventaja", al.slice(0, 160));
  const hg = lanza(() => c.E("maniobra", { atacante: c.j.nombre, objetivo: "Hugo", tipo: "empujar", efecto: "derribar", bono_atacante: 20, bono_objetivo: 0 }));
  t(!/ventaja: Cola/.test(hg), "a un Humano no le da ventaja", hg.slice(0, 120));
}

// ---- 6. Aliento de ácido
t(dadosAliento(1) === 2 && dadosAliento(nvl(5)) === 3 && dadosAliento(nvl(9)) === 4 && dadosAliento(nvl(13)) === 5 && dadosAliento(nvl(5) - 1) === 2 && dadosAliento(20) === 5, "dados: 2d6, 3d6 (nivel 5), 4d6 (9), 5d6 (13), con nvl()", [1, nvl(5), nvl(9), nvl(13)].map((n) => dadosAliento(n)).join());
{
  const m = mk({ criaturas: 2, pnj: true });
  const [a, b] = m.js;
  const hug = m.hugo(); hug.pv = 30;
  t(recursosDe(m.drako()).some((x) => x.def.nombre === "Aliento de ácido" && x.max === 1 && x.def.recarga === "corto") && /Aliento de ácido 1\/1 \(descanso corto\)/.test(fichaTexto(m.drako())), "la ficha muestra «Aliento de ácido 1/1 (descanso corto)»");
  t(!recursosDe(hug).some((x) => /Aliento/.test(x.def.nombre)), "un Humano no lo tiene");
  const sin = lanza(() => m.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido" }));
  t(/ERROR/.test(sin) && /objetivos/.test(sin) && !(m.drako().gastados ?? {})["Aliento de ácido"], "sin objetivos no se gasta el uso y dice qué falta", sin.slice(0, 120));
  // 2d6 = 3 + 4 = 7. d20: A salva 5 (falla, CD 12) y su estado (corroído) 4 (falla); Hugo salva 18 (éxito → mitad); Guardia salva 3 (falla) y su estado 2 (falla)
  fijar(dado(6, 3, 4), dado(20, 5, 4, 18, 3, 2));
  const r = lanza(() => m.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: [a.nombre, "Hugo", "Guardia"] })); liberarDados();
  t(/Aliento de ácido de Drako/.test(r) && /línea de 4,5 m/.test(r) && /CD 12/.test(r) && /2d6\[3,\s?4\]|2d6.*7/.test(r) && /ácido/.test(r), "tira 2d6 de ácido contra CD 8 + competencia + CON = 12", r.split("\n")[0]);
  t(a.pv === 500 - 7, "una criatura que falla recibe el daño completo (7)", String(a.pv));
  t(hug.pv === 30 - 3 && /mitad de daño/.test(r), "quien supera la salvación recibe la mitad (7 → 3) y lo dice", `${hug.pv}`);
  const guardia = Object.values((m.p.combate as any).pnj ?? {}).find((x: any) => x?.nombre === "Guardia") as any ?? (m.p as any).pnjCombate?.Guardia;
  t(!guardia || guardia.pv === 40 - 7, "un PNJ con PV que falla recibe 7", String(guardia?.pv));
  t(a.condiciones.some((x: string) => /^corroído/i.test(x)) && /corroído/.test(r), "quien falla y recibe daño queda «corroído» por el sistema de estados del ácido", a.condiciones.join("|"));
  t(!hug.condiciones.some((x: string) => /corro/i.test(x)), "quien supera la salvación no sufre estado");
  t((m.drako().gastados ?? {})["Aliento de ácido"] === 1 && /0\/1/.test(fichaTexto(m.drako())), "gasta el uso (ficha 0/1)");
  t(b.pv === 500, "la otra criatura, fuera de la línea, no recibe nada");
  const r2 = lanza(() => m.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: [b.nombre] }));
  t(/ERROR/.test(r2) && /ya gastó/.test(r2), "no se puede usar dos veces", r2.slice(0, 100));
  m.E("terminar_combate", {}); m.E("descanso", { tipo: "corto" });
  t((m.drako().gastados ?? {})["Aliento de ácido"] === undefined && /1\/1/.test(fichaTexto(m.drako())), "el descanso corto lo devuelve");
}
{ // un PNJ de combate: con PV recibe el daño; con la criatura de su ficha, también su resistencia (Elemental de fuego no resiste ácido; un Golem de piedra sí lo ignora según ficha)
  const m = mk({ pnj: true, criaturas: 1 });
  const g = (m.p.combate as any).pnj.Guardia;
  fijar(dado(6, 3, 4), dado(20, 5, 4));
  const r = lanza(() => m.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: ["Guardia"] })); liberarDados();
  t(g.pv === 40 - 7 && /Guardia: −7 PV/.test(r) && /corroído/.test(r) && (g.condiciones ?? []).some((x: string) => /^corroído/i.test(x)), "un PNJ que falla recibe 7 y queda corroído", `${g.pv} | ${(g.condiciones ?? []).join("|")}`);
}
{ // una criatura que cae con el aliento sale de la escena (su experiencia se registra) y un PJ a 0 PV sigue las reglas del suelo
  const m = mk({ criaturas: 1 }); m.j.pv = 3; const nombre = m.j.nombre;
  fijar(dado(6, 6, 6), dado(20, 2, 2));
  const r = lanza(() => m.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: [nombre] })); liberarDados();
  t(!m.p.jefes[nombre] && !(m.p.combate?.orden ?? []).some((o: any) => o.nombre === nombre), "la criatura que cae con el aliento sale de la escena y del orden de combate", r.split("\n").slice(-2).join(" | ").slice(0, 120));
  const h = mk({ criaturas: 1 }); h.hugo().pv = 2;
  fijar(dado(6, 6, 6), dado(20, 2, 2)); const rh = lanza(() => h.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: ["Hugo"] })); liberarDados();
  const h2 = mk({ criaturas: 1 }); h2.hugo().dotes = []; h2.hugo().pv = 2; fijar(dado(6, 6, 6), dado(20, 2)); const rh3 = lanza(() => h2.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: ["Hugo"] })); liberarDados();
  t(h2.hugo().pv === 0 && /Cae a 0 PV/.test(rh3) && /inconsciente/.test(rh3), "un PJ (sin Terco) que cae a 0 PV con el aliento lo dice y queda inconsciente", rh3.slice(-120));
  t(h.hugo().pv === 1, "con Terco queda en 1 PV (la dote también vale con el aliento)", `${h.hugo().pv} | ${rh.slice(-100)}`);
}
{ // el daño sube con el nivel y mitad redondeada hacia abajo; resistencia del Draconiano al ácido ajeno
  const m = mk({ nivel: nvl(5) });
  fijar(dado(6, 6, 5, 4), dado(20, 18));
  const r = lanza(() => m.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: ["Hugo"] })); liberarDados();
  t(/3d6/.test(r) && m.hugo().pv === 30 - 7, "nivel 5 (con nvl): 3d6 = 15, mitad 7", `${r.split("\n")[0]} | PV ${m.hugo().pv}`);
  const m2 = mk({ nivel: nvl(13) }); fijar(dado(6, 6, 6, 6, 6, 6), dado(20, 1, 1)); const r2 = lanza(() => m2.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: [m2.j.nombre] })); liberarDados();
  t(/5d6/.test(r2) && m2.j.pv === 500 - 30, "nivel 13 (con nvl): 5d6", r2.split("\n")[0]);
}
{ // línea de 4,5 m con plano: quien está más lejos no vale y no se gasta nada
  const m = mk({ criaturas: 2 }); const [a, b] = m.js;
  m.E("plano", { escena: "orilla", poner: [{ nombre: "Drako" }] });
  m.E("plano", { poner: [{ nombre: a.nombre, ref: "Drako", direccion: "N", metros: 4 }, { nombre: b.nombre, ref: "Drako", direccion: "N", metros: 8 }, { nombre: "Hugo", ref: "Drako", direccion: "E", metros: 3 }] });
  const lejos = lanza(() => m.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: [a.nombre, b.nombre] }));
  t(/ERROR/.test(lejos) && /llega a 4,5 m/.test(lejos) && !(m.drako().gastados ?? {})["Aliento de ácido"] && a.pv === 500, "a 8 m no llega: error, sin gastar el uso ni dañar a nadie", lejos.slice(0, 140));
  fijar(dado(6, 1, 1), dado(20, 20, 20)); const cerca = lanza(() => m.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: [a.nombre, "Hugo"] })); liberarDados();
  t(!/ERROR/.test(cerca) && a.pv === 500 - 1, "a 4 m y a 3 m sí (un 20 natural supera la salvación: mitad de 2 = 1)", cerca.slice(0, 100));
  const yo = lanza(() => m.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: ["Drako"] }));
  t(/ERROR/.test(yo) || /ya gastó/.test(yo), "no se alcanza a sí mismo", yo.slice(0, 80));
}
{ // quien esquiva salva con ventaja; un Draconiano alcanzado resiste el ácido
  const m = mk({ combate: true }); m.hugo().pv = 30; turnoDe(m.p, "Hugo").esquiva = true;
  fijar(dado(6, 6, 6), dado(20, 2, 3));
  const r = lanza(() => m.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: ["Hugo"] })); liberarDados();
  t(/ventaja: esquiva|\(ventaja/.test(r), "quien esquiva tira la salvación de DES con ventaja", r.split("\n").find((l) => /Hugo/.test(l)) ?? r.slice(0, 120));
  const d = mk({ combate: true });
  d.E("guardar_personaje", { don_arcano: false, nombre: "Escama", jugador: "E", raza: DRA, clase: "Mercenario del Cuervo", nivel: 1, pv_max: 30, ca: 12, atributos: ATRS, inventario: [] });
  fijar(dado(6, 6, 6), dado(20, 2, 2)); const rd = lanza(() => d.E("usar_recurso", { quien: "Drako", recurso: "Aliento de ácido", objetivos: ["Escama"] })); liberarDados();
  t(d.p.personajes.Escama.pv === 30 - 6 && /Escamas de hollín/.test(rd), "otro Draconiano alcanzado: 12 de ácido, resistencia → 6, y lo dice", `${d.p.personajes.Escama.pv} | ${rd.slice(-160)}`);
}

// ---- 7. Escamas: resistencia al ácido y SIN resistencia a fuego ni a frío
{
  const m = mk({ combate: false }); const d = m.drako(), h = m.hugo();
  const a = danoCon(d, 10, "ácido");
  t(a.dano === 5 && /Escamas de hollín/.test(a.nota) && /ácido/.test(a.nota), "resiste el ácido (10 → 5) y el aviso nombra el rasgo y el tipo canónico", JSON.stringify(a));
  t(danoCon(d, 10, "acido").dano === 5 && danoCon(d, 10, "Ácido").dano === 5, "el alias sin tilde o con mayúscula también");
  t(danoCon(h, 10, "ácido").dano === 10, "un Humano no resiste el ácido");
  t(danoCon(d, 10, "fuego").dano === 10 && danoCon(d, 10, "frío").dano === 10 && danoCon(d, 10, "frio").dano === 10, "SIN resistencia al daño de fuego ni de frío (solo clima)");
  t(perfilDePersonaje(d).resiste.map((r) => r.tipo).join() === "ácido", "el perfil de daño solo resiste ácido", JSON.stringify(perfilDePersonaje(d).resiste.map((r) => r.tipo)));
  const r = lanza(() => m.E("modificar_personaje", { nombre: "Drako", pv_cambio: -10, tipo_dano: "ácido" }));
  t(d.pv === 25 && /Escamas de hollín/.test(r), "modificar_personaje con tipo_dano ácido aplica la mitad y avisa", `${d.pv} | ${r.slice(0, 120)}`);
  m.E("modificar_personaje", { nombre: "Drako", pv_cambio: -10, tipo_dano: "fuego" });
  t(d.pv === 15, "con fuego, el daño completo", String(d.pv));
}

// ---- 8. Palabra de dragón: ventaja al negociar
{
  const m = mk({ combate: false });
  const pers = (quien: string, motivo: string, hab = "persuasion") => lanza(() => m.E("prueba", { quien, habilidad: hab, cd: 13, motivo }));
  for (const mot of ["negocia el precio del pasaje", "regatea con el mercader", "cierra un trato con los barqueros", "negociar la tarifa del puente", "rebaja el contrato de escolta"])
    t(/ventaja: Palabra de dragón/.test(pers("Drako", mot)), `ventaja al negociar: «${mot}»`);
  t(!/ventaja/.test(pers("Drako", "convence al guardia de que lo deje pasar")) && !/ventaja/.test(pers("Drako", "implora clemencia al juez")), "sin negociación (convencer, suplicar), tirada normal");
  t(!/ventaja/.test(pers("Drako", "negocia el precio", "intimidacion")) && !/ventaja/.test(pers("Drako", "regatea el precio", "engano")), "solo Persuasión (no Intimidación ni Engaño)");
  t(!/ventaja/.test(pers("Hugo", "negocia el precio del pasaje")), "un Humano no la tiene");
  t(/ventaja/.test(pers("Drako", "Negociar un TRATO justo")) && /ventaja: Palabra de dragón/.test(pers("Drako", "pacta un acuerdo de paz")), "mayúsculas, tildes y sinónimos (trato, pacto, acuerdo)");
}

// ---- 9. Clima: bien con calor y frío, mal con humedad (solo clima)
{
  const A = C.ADAPTACION_RAZA[DRA];
  t(A.frio === "bien" && A.calor === "bien" && A.humedad === "bien" && !A.frio?.includes("inmune"), "ADAPTACION_RAZA: frío bien, calor bien, humedad bien (sin debilidad climática)", JSON.stringify(A));
  const gel = (() => { const { p } = clima([["Ana", DRA, "Mercenario del Cuervo"]], { region: AGU }); return buscar(p, AGU, (c) => c.temperatura === "helada"); })();
  const tor = (() => { const { p } = clima([["Ana", DRA, "Mercenario del Cuervo"]], { region: CIE }); return buscar(p, CIE, (c) => c.temperatura === "tórrida" && c.clima !== "calima" && !C.CLIMAS_AGUA.includes(c.clima)); })();
  const grupo: [string, string, string][] = [["Hum", "Humano del Faro", "Mercenario del Cuervo"], ["Dra", DRA, "Mercenario del Cuervo"], ["Ene", "Enano de Karak-Dûm", "Mercenario del Cuervo"], ["Ber", "Humano del Faro", "Berserker de Ceniza"]];
  let m = clima(grupo, { region: AGU, dia: gel });
  revisarSustento(m.p); m.p.reloj.segundos += 12 * 3600; revisarSustento(m.p);
  const hh = (n: string) => sustentoVisible(m.p, m.p.personajes[n])!.hambre.horas;
  t(hh("Hum") === 15 && hh("Dra") === 13 && hh("Dra") === hh("Ene") && hh("Ber") === 12, "frío (invierno helado): Draconiano «bien» como el Enano (13 h; Humano 15; Berserker inmune 12)", `${hh("Hum")}/${hh("Dra")}/${hh("Ene")}/${hh("Ber")}`);
  m = clima(grupo, { region: CIE, dia: tor });
  revisarSustento(m.p); m.p.reloj.segundos += 12 * 3600; revisarSustento(m.p);
  const ss = (n: string) => sustentoVisible(m.p, m.p.personajes[n])!.sed.horas;
  t(ss("Hum") === 18 && ss("Dra") > ss("Hum") === false && ss("Dra") < 18 && ss("Dra") >= 12 && ss("Ene") > ss("Hum"), "calor (verano tórrido): Draconiano «bien» (sed más lenta que el Humano; el Enano, que lo lleva mal, peor)", `${ss("Hum")}/${ss("Dra")}/${ss("Ene")}`);
  const dn = buscar(m.p, AGU, (c) => c.clima === "nieve");
  const cNieve = C.condicionesDe(m.p, AGU, dn)!;
  const FV = (...ps: any[]) => C.factorViajeGrupo(cNieve, ps).factor;
  t(FV(m.p.personajes.Dra) === 0.88 && FV(m.p.personajes.Dra) > FV(m.p.personajes.Hum), "nieve: el Draconiano frena menos que el Humano (frío bien)", String(FV(m.p.personajes.Dra)));
  const dt = buscar(m.p, CIE, (c) => c.clima === "tormenta");
  const cT = C.condicionesDe(m.p, CIE, dt)!;
  const FT = (...ps: any[]) => C.factorViajeGrupo(cT, ps).factor;
  t(cT.factorViaje === 0.6 && FT(m.p.personajes.Hum) === 0.6 && FT(m.p.personajes.Dra) === 1, "tormenta en la ciénaga: humedad «bien»: el Draconiano no se frena (1) frente al 0,6 del Humano", `${FT(m.p.personajes.Hum)}/${FT(m.p.personajes.Dra)}`);
  t(FT(m.p.personajes.Hum, m.p.personajes.Dra) === 0.6, "el grupo con un Draconiano viaja igual en la humedad (ya no frena)");
  const caz = clima([["Caz", "Humano del Faro", "Cazador de Brujas"], ["Dra", DRA, "Mercenario del Cuervo"]]);
  t(C.factorViajeGrupo(cT, [caz.p.personajes.Dra, caz.p.personajes.Caz]).factor === 1, "el Draconiano con un Cazador de Brujas viaja sin freno en la tormenta (1)");
  const dc = clima([["DrC", DRA, "Cazador de Brujas"]]); const ad = C.adaptacionDe(dc.p.personajes.DrC);
  t(ad.humedad === "bien" && ad.frio === "bien" && ad.calor === "bien" && ad.fuentes.humedad === "Cazador de Brujas", "raza y clase se combinan: un Draconiano Cazador de Brujas es «bien» también con la humedad", JSON.stringify(ad));
  const ber = clima([["DrB", DRA, "Berserker de Ceniza"]]); const ab = C.adaptacionDe(ber.p.personajes.DrB);
  t(ab.frio === "inmune" && ab.calor === "bien" && ab.humedad === "bien", "Draconiano Berserker: frío inmune por la clase, calor y humedad bien por la raza", JSON.stringify(ab));
  t(/Clima: bien con el frío \(Draconiano de Hollín\), bien con el calor \(Draconiano de Hollín\), bien con la humedad \(Draconiano de Hollín\)/.test(C.lineaClimaFicha(m.p.personajes.Dra, m.p)), "línea de clima de la ficha del DM", C.lineaClimaFicha(m.p.personajes.Dra, m.p));
  t(!C.lineaClimaFicha(m.p.personajes.Dra, { ...m.p, calendario: undefined } as any), "sin calendario, nada cambia");
  t(/Draconiano de Hollín: frío bien, calor bien, humedad bien/.test(consultarReglas("clima")), "consultar_reglas clima lista la adaptación");
}

// ---- 10. Catálogo visible, ayuda, prompt y estado del DM
{
  const m = mk({ combate: false });
  const rz = comando(m.p, "/razas")!;
  t(!rz.publico && /Draconiano de Hollín/.test(rz.texto) && /Aliento de ácido/.test(rz.texto) && /Palabra de dragón/.test(rz.texto) && /Escamas de hollín/.test(rz.texto) && /Cabezazo/.test(rz.texto), "/razas lo lista con sus rasgos (cuernos, cola, aliento, escamas, palabra)");
  const cr = consultarReglas("razas_clases"); t(/Draconiano de Hollín/.test(cr) && /\+2 CAR, \+1 DES/.test(cr), "consultar_reglas razas_clases lo incluye");
  const p1 = sistemaWeb(), p2 = sistemaWeb(["Mercenario del Cuervo"]);
  t(/- Draconiano de Hollín \(\+2 CAR, \+1 DES\)/.test(p1) && /- Draconiano de Hollín \(\+2 CAR, \+1 DES\)/.test(p2) && /pantanos, draconianos, contrabando/.test(p1), "el prompt fijo lo lista (con su bono) y no crece con descripciones");
  t(p1.length <= 67600, "el prompt completo sigue ≤ 67.600 (la ronda de bonos del Barbero añadió una sola línea fija: 67.260 → 67.465)", String(p1.length));
  const ay = ayuda(m.p, "Drako", "raza", DRA);
  const cuerpo = ay.cuerpo.join(" ");
  t(ay.titulo === DRA && /\+2 CAR, \+1 DES/.test(cuerpo) && /Aliento de ácido/.test(cuerpo) && /Escamas/.test(cuerpo) && /Palabra de dragón/.test(cuerpo) && /frío bien/.test(cuerpo) && /calor bien/.test(cuerpo) && /humedad bien/.test(cuerpo) && /Debilidad a la magia/.test(cuerpo), "ayuda de la raza (pulsable): bono, aliento, escamas, palabra y clima", cuerpo.slice(0, 100));
  const chips = fichaClicable(m.drako()).flat();
  t(chips.some((x: any) => x.k?.tipo === "raza" && /Draconiano de Hollín/.test(x.t)) && chips.some((x: any) => x.k?.tipo === "recurso" && /Aliento de ácido/.test(x.t)), "en la ficha pulsable, la raza y el Aliento de ácido son botones con su ayuda");
  const ar = ayuda(m.p, "Drako", "recurso", "Aliento de ácido"); t(/1 de 1 usos/.test(ar.cuerpo.join(" ")), "el recurso también tiene su ayuda", ar.cuerpo.join(" ").slice(0, 100));
  const est = estadoParaDM(m.p);
  const auto = rasgosAutomaticos(m.drako()).join(" | ");
  t(/Cabezazo/.test(auto) && /Golpe de cola/.test(auto) && /Aliento de ácido/.test(auto) && /Escamas de hollín/.test(auto) && /Palabra de dragón/.test(auto) && /Cola: ventaja/.test(auto) && /sin resistencia al daño de fuego ni de frío/.test(auto), "el DM sabe lo que es automático");
  t(/Rasgos que el MOTOR aplica solo/.test(est) && /Cabezazo/.test(est), "el estado del DM trae los rasgos automáticos");
  t(/Rasgos de raza que decides y narras tú/.test(est) && /línea de 4,5 m lo decide el DM/.test(est) && /negociación/.test(est), "y lo que decide y narra él (línea del aliento, qué es negociar, aspecto)");
  t(!/Rasgos de raza que decides/.test(estadoParaDM(mk({ combate: false }).p.personajes.Hugo ? (() => { const h = nuevaPartida(); normalizarPartida(h); ejecutar("guardar_personaje", { don_arcano: false, nombre: "Solo", jugador: "S", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: ATRS, inventario: [], dote: "Terco" }, h); return h; })() : m.p)), "sin Draconianos en la mesa, el bloque no sale");
  t(!rasgosAutomaticos(m.hugo()).some((x) => /Cabezazo|Aliento|Palabra de dragón/.test(x)), "los demás no lo reciben");
}

// ---- Bloque 0: debilidad a la magia y sin don mágico (el físico sí; sin don mágico no hay Hechicero)
{
  const m = mk({ combate: false });
  const pr = (quien: string, motivo: string, d20: number) => { fijar(dado(20, d20, d20)); const r = lanza(() => m.E("prueba", { quien, tipo: "salvacion", atributo: "sab", cd: 5, motivo })); liberarDados(); return r; };
  const a = pr("Drako", "resistir el hechizo Sueño profundo", 10), b = pr("Drako", "esquivar la caída de un árbol", 10), c = pr("Hugo", "resistir el hechizo Sueño profundo", 10);
  t(/desventaja: Debilidad a la magia/.test(a), "salvación contra un hechizo del catálogo y la palabra «hechizo»: desventaja (Debilidad a la magia)", a.slice(0, 160));
  t(!/desventaja/.test(b) && !/desventaja/.test(c), "sin motivo mágico, o en otra raza, nada cambia");
  for (const mot of ["un conjuro de la bruja", "magia negra", "efecto mágico del amuleto", "Eclipse del Bakunawa"]) t(/desventaja: Debilidad a la magia/.test(pr("Drako", mot, 10)), `«${mot}» también cuenta`);
  t(/Debilidad a la magia/.test(estadoParaDM(m.p)) && /Debilidad a la magia/.test(rasgosAutomaticos(m.drako()).join("|")), "el DM la ve entre los rasgos automáticos");
  t(/Debilidad a la magia/.test(R.rasgos.join("|")) && /Debilidad/.test(ayuda(m.p, "Drako", "raza", DRA).cuerpo.join(" ")), "descripción y ayuda de la raza la dicen");
  // Don: el 20 se convierte en «sin don» con motivo; el 19 da el físico
  const q = nuevaPartida(); normalizarPartida(q); const Q = (n: string, d: object): any => ejecutar(n, d, q);
  fijar(dado(20, 20)); const t20 = lanza(() => Q("tirar_don_arcano", { jugador: "Ana", raza: DRA })); liberarDados();
  t(/SIN DON MÁGICO/.test(t20) && q.tiradas_don![0].tipo === "ninguno", "tirar_don_arcano con raza Draconiano: el 20 da «sin don» y dice el motivo", t20.slice(0, 120));
  fijar(dado(20, 19)); const t19 = lanza(() => Q("tirar_don_arcano", { jugador: "Bea", raza: DRA })); liberarDados();
  t(q.tiradas_don![1].tipo === "fisico", "el 19 le da el don físico", t19.slice(0, 80));
  fijar(dado(20, 20)); Q("tirar_don_arcano", { jugador: "Cai" }); liberarDados();
  const base = { jugador: "Cai", nombre: "Cai", raza: DRA, clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: ATRS, inventario: [] };
  const g = lanza(() => Q("guardar_personaje", base));
  t(!q.personajes.Cai.don && /SIN don|no puede recibir el don arcano MÁGICO/.test(g) && /⚠/.test(g), "tirada de don mágico sin raza y ficha de Draconiano: queda sin don y el DM lo ve", g.split("\n").slice(-2).join(" ").slice(0, 120));
  t(/ERROR/.test(lanza(() => Q("guardar_personaje", { ...base, nombre: "Dan", jugador: "Dan", don_arcano: "magico" }))), "guardar_personaje rechaza don_arcano mágico en un Draconiano");
  t(/ERROR/.test(lanza(() => Q("guardar_personaje", { ...base, nombre: "Eva", jugador: "Eva", don_arcano: true }))), "…y también don_arcano: true");
  Q("guardar_personaje", { ...base, nombre: "Fil", jugador: "Fil", don_arcano: "fisico" });
  t(q.personajes.Fil.don === "fisico", "el físico sí lo acepta");
  const h = lanza(() => Q("guardar_personaje", { ...base, nombre: "Gus", jugador: "Gus", clase: "Hechicero", tipos_magia: ["fuego"], linaje: "noble", don_arcano: false }));
  t(/ERROR/.test(h) && /no puede ser Hechicero/.test(h), "un Draconiano no puede ser Hechicero (ni con linaje noble)", h.slice(0, 100));
  t(!!validarFicha({ nombre: "Gus", jugador: "G", genero: "Masculino", raza: DRA, clase: "Hechicero", veterania: "curtido", personalidad: ["Prudente"], base: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, metodo: "estandar", tipo: "fuego", linaje: "noble", trasfondo: "Un negociante de las ciénagas que busca a su clan perdido.", extra: "" } as DatosFicha).some((x) => /no puede ser Hechicero/.test(x)), "el formulario también lo rechaza");
  t(/Debilidad a la magia/.test(DATOS_FORMULARIO.avisoDraconiano.texto) && /MÁGICO/.test(DATOS_FORMULARIO.avisoDraconiano.texto), "el formulario trae el aviso del Draconiano");
  // partida antigua: un Draconiano ya guardado sigue cargando y salvando igual
  const antiguo = JSON.parse(JSON.stringify(m.p)); normalizarPartida(antiguo);
  t(antiguo.personajes.Drako.raza === DRA, "una partida guardada sigue cargando");
}

// ---- helpers de clima (como t-clima)
function clima(pjs: [string, string, string][], o: { region?: string; dia?: number; hora?: number } = {}) {
  const p = nuevaPartida(); normalizarPartida(p);
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  for (const [n, raza, clase] of pjs) E("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza, clase, nivel: 3, pv_max: 40, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"] });
  E("ubicacion", { lugar: "Sitio de prueba", region: o.region ?? ALD, tipo: "aldea" });
  p.reloj = { segundos: ((o.dia ?? 1) - 1) * 86400 + (o.hora ?? 8) * 3600 };
  for (const x of Object.values(p.personajes)) delete (x as any).sustento;
  p.calendario = { inicio: C.INICIO_DEFECTO, anomalias: [] };
  return { p, E };
}
function buscar(p: any, region: string, f: (c: C.Condiciones) => boolean, desde = 1, hasta = 400): number {
  for (let d = desde; d <= hasta; d++) { const c = C.condicionesDe(p, region, d); if (c && f(c)) return d; }
  throw new Error("no hay un día así en " + region);
}

console.log(`${ok} ok, ${mal} fallas`);
