// Miedo y nervios (BALANCE §28): la Obstinación del Humano ante cualquier condición de miedo, la personalidad ante «asustado»,
// la marca `aterrador` generalizada, las fuentes de presión de nivel bajo y el rebalanceo de personalidades. Dados fijos.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { BESTIARIO, buscarCriatura, nivelAterrador, fichaCriatura } from "../../src/bestiario.ts";
import { cdDeEstado } from "../../src/estados.ts";
import { localizar } from "../../src/combate.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
import { PERSONALIDADES, NOMBRES_PERSONALIDADES, modoMiedoDe } from "../../src/personalidades.ts";
import { ayuda, fichaClicable } from "../../src/ayuda.ts";
import { DATOS_FORMULARIO } from "../../src/formulario.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const d20 = (...v: number[]) => iniciarRegistroDados([...v, ...Array.from({ length: 12 }, () => v[v.length - 1])].map((valor) => ({ caras: 20, valor })));

function mk(raza = "Humano del Faro", extra: object = {}) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, x: object): any => ejecutar(n, x, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Aldo", raza, clase: "Mercenario del Cuervo", nivel: 5, pv_max: 40, ca: 12, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], ...(raza === "Humano del Faro" ? { dote: "Terco" } : {}), ...extra });
  const cond = () => (p.personajes["Aldo"].condiciones as string[]);
  return { p, E, cond };
}
const aullar = (m: ReturnType<typeof mk>, ...dados: number[]) => { m.E("aparecer_criatura", { nombre: "Wendigo" }); d20(...dados); const r = m.E("habilidad_criatura", { criatura: "Wendigo", habilidad: "Aullido de hambruna", objetivos: ["Aldo"] }); liberarDados(); return txt(r); };

// ---- 1. Obstinación ante cualquier condición de miedo (el texto del Aullido no dice «miedo» ni «asustado»: lo dice la condición)
{ const h = mk(); const r = aullar(h, 2, 3);
  t(/ventaja: Obstinación/.test(r), "el Humano del Faro tiene ventaja (Obstinación) contra el Aullido de hambruna, cuyo texto no nombra el miedo", r.slice(0, 220));
  const e = mk("Enano de Karak-Dûm"); const r2 = aullar(e, 2, 3);
  t(!/ventaja/.test(r2.split("\n").find((l) => /salvación/.test(l)) ?? ""), "un Enano no recibe esa ventaja", r2.slice(0, 160)); }

// ---- 2. el carácter ante «asustado»: ventaja (sin terror, sereno, fanático), desventaja (cobarde), nada (el resto) y anulación
{ const linea = (pers: string[] | undefined) => { const m = mk("Enano de Karak-Dûm", pers ? { personalidad: pers } : {}); return aullar(m, 2, 3).split("\n").find((l) => /salvación de SAB/.test(l)) ?? ""; };
  for (const [pers, quiere] of [[["arrogante"], "ventaja"], [["temerario"], "ventaja"], [["fanatico"], "ventaja"], [["sereno"], "ventaja"], [["cobarde"], "desventaja"], [["cobarde", "sereno"], "normal"], [["prudente"], "normal"], [undefined, "normal"]] as [string[] | undefined, string][]) {
    const l = linea(pers); const modo = /\(ventaja/.test(l) ? "ventaja" : /\(desventaja/.test(l) ? "desventaja" : "normal";
    t(modo === quiere, `${pers?.join("+") ?? "sin carácter"}: ${quiere} en la salvación contra «asustado»`, l.slice(0, 110)); }
  const m = mk("Enano de Karak-Dûm", { personalidad: ["cobarde"] }); m.E("aparecer_criatura", { nombre: "Gigante de hueso" });
  d20(2, 3); const r = txt(m.E("prueba", { quien: "Aldo", tipo: "salvacion", atributo: "sab", cd: 12, motivo: "una voz que paraliza de terror" })); liberarDados();
  t(/desventaja: carácter cobarde/.test(r), "la herramienta salvacion también aplica el carácter ante un motivo de miedo", r.slice(0, 160));
  d20(2, 3); const r2 = txt(m.E("prueba", { quien: "Aldo", tipo: "salvacion", atributo: "sab", cd: 12, motivo: "un hechizo de sueño" })); liberarDados();
  t(!/carácter/.test(r2), "…y no ante otros motivos (sueño)", r2.slice(0, 120)); }

// ---- 3. la marca `aterrador` (BALANCE §28.3): 1 = rival terrible, 2 = rival terrible y horror; true (Falsa hidra) = 1
const MARCADAS: Record<string, number> = { "Falsa hidra": 1, "Gusano de arena": 1, "Gorgon": 1, "Basilisco": 1, "Mantícora": 1, "Banshee del Velo": 2, "Wendigo": 2, "Dragón joven de ceniza": 2, "Bakunawa": 2, "Kharoth, Dragón Antiguo del Sol Herido": 2 };
{ const lista = BESTIARIO.filter((c) => c.aterrador).map((c) => c.nombre).sort().join("|");
  t(lista === Object.keys(MARCADAS).sort().join("|"), "marcadas «aterrador»: Gusano de arena, Gorgon, Basilisco, Mantícora, Banshee, Wendigo, Dragón joven, Bakunawa, Kharoth y la Falsa hidra", lista);
  t(Object.entries(MARCADAS).every(([n, v]) => nivelAterrador(buscarCriatura(n)!) === v) && buscarCriatura("Falsa hidra")!.aterrador === true && nivelAterrador(buscarCriatura("Ogro")!) === 0, "niveles de terror: 1 (y `true` de la Falsa hidra) o 2; el Ogro, ninguno");
  const atacando = (criatura: string, personalidad?: string[]) => { const m = mk("Humano del Faro", { veterania: "recluta", nivel: 5, ...(personalidad ? { personalidad } : {}) }); m.E("aparecer_criatura", { nombre: criatura }); const j = Object.values(m.p.jefes)[0] as any; j.pv = j.pv_max = 900; m.E("iniciativa", { participantes: ["Aldo", j.nombre] });
    d20(14); const r = txt(m.E("atacar", { atacante: "Aldo", objetivo: j.nombre, dano: "1d4" })); liberarDados(); return r.split("\n").find((l) => /nervios/.test(l)) ?? ""; };
  t(/rival terrible/.test(atacando("Basilisco")) && !/horror/.test(atacando("Basilisco")) && /rival terrible/.test(atacando("Gorgon")) && /rival terrible/.test(atacando("Mantícora")), "peligro 3 con marca 1 (Basilisco, Gorgon, Mantícora): rival terrible, sin horror");
  const w = atacando("Wendigo"), b = atacando("Bakunawa");
  t(/rival terrible, horror/.test(w) && /rival terrible, horror/.test(b), "marca 2 (Wendigo, Bakunawa): rival terrible y horror (una presión más)", w.slice(-120));
  t(!/horror/.test(atacando("Gusano de arena")) && /rival terrible/.test(atacando("Gusano de arena")), "Gusano de arena (peligro 4, marca 1): terrible por el peligro, sin horror (la marca 1 en un peligro 4+ no suma)");
  for (const pers of ["arrogante", "temerario", "fanatico"]) t(!/rival terrible|horror/.test(atacando("Wendigo", [pers])), `${pers} (sinTerror) no sufre ni el rival terrible ni el horror`);
  t(!/rival terrible|horror/.test(atacando("Ogro")), "una criatura sin marca ni peligro 4+ no pesa (Ogro)");
  const f = fichaCriatura(buscarCriatura("Wendigo")!), g = fichaCriatura(buscarCriatura("Ogro")!);
  t(/Terror \(lo aplica el programa/.test(f) && /horror/.test(f) && !/Terror \(lo aplica/.test(g), "la ficha de la criatura dice su terror al DM; la del Ogro no"); }

// ---- 4. el miedo ya codificado, ahora como datos: Dragón joven, Kharoth y Bakunawa
{ const pres = (n: string) => buscarCriatura(n)!.habilidades.filter((h) => h.presencia);
  const d = pres("Dragón joven de ceniza"), k = pres("Kharoth, Dragón Antiguo del Sol Herido"), b = pres("Bakunawa");
  t(d.length === 1 && d[0].nombre === "Presencia terrible" && d[0].salvacion === "sab" && d[0].cd === 16 && /^asustado/.test(d[0].condicion!), "Dragón joven: Presencia terrible como habilidad (SAB CD 16, asustado 1 minuto)");
  t(k.length === 1 && k[0].cd === 21 && /^asustado/.test(k[0].condicion!), "Kharoth: Presencia terrible (SAB CD 21)");
  t(b.length === 1 && b[0].nombre === "Rugido de la luna" && b[0].cd === 19 && /^asustado hasta el final de su siguiente turno/.test(b[0].condicion!), "Bakunawa: Rugido de la luna (SAB CD 19, asustado hasta el final de su siguiente turno)");
  const m = mk("Enano de Karak-Dûm"); m.E("aparecer_criatura", { nombre: "Dragón joven de ceniza" }); d20(2);
  const r = txt(m.E("habilidad_criatura", { criatura: "Dragón joven de ceniza", habilidad: "Presencia terrible", objetivos: ["Aldo"] })); liberarDados();
  t(m.cond().some((c) => /asustad/.test(c)) && /CD 16/.test(r), "se usa con habilidad_criatura y deja asustado a quien falla", r.slice(-150));
  const dr = mk(); dr.E("aparecer_criatura", { nombre: "Dragón joven de ceniza" }); const j = Object.values(dr.p.jefes)[0] as any;
  t(cdDeEstado(localizar(dr.p, j.nombre)) === 17, "la presencia no cambia la CD de los estados por daño de la criatura (sigue en 17)");
  t(sistemaWeb().length <= 67600, "el prompt fijo no pasa de 67.600", String(sistemaWeb().length)); }

// ---- 5. nuevas fuentes de presión de miedo (BALANCE §28.4): inferioridad numérica, aliado caído, oscuridad y presion_extra
{ const grupo = (n: number, enemigos: number, opc: { vet?: string; hora?: number; inv?: string[]; raza?: string; pers?: string[] } = {}) => {
    const p = nuevaPartida(); normalizarPartida(p); const E = (a: string, x: object): any => ejecutar(a, x, p);
    const noms = ["Aldo", "Brisa", "Cala", "Dara"].slice(0, n);
    for (const nom of noms) E("guardar_personaje", { don_arcano: false, nombre: nom, jugador: nom, raza: opc.raza ?? "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 40, ca: 12, veterania: opc.vet ?? "recluta", ...(opc.pers ? { personalidad: opc.pers } : {}), atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: opc.inv ?? ["Daga"], dote: opc.raza && opc.raza !== "Humano del Faro" ? undefined : "Terco" });
    if (opc.hora !== undefined) E("tiempo", { fijar: { hora: opc.hora } });
    const cr: string[] = [];
    for (let i = 0; i < enemigos; i++) { const r = E("aparecer_criatura", { nombre: `Hambriento ${i + 1}`, plantilla: "Hambriento", repetir: true }); void r; cr.push(`Hambriento ${i + 1}`); Object.values(p.jefes)[i]!.pv = 900; (Object.values(p.jefes)[i] as any).pv_max = 900; }
    E("iniciativa", { participantes: [...noms, ...cr] });
    const ataca = (quien = "Aldo", extra: object = {}) => { d20(14); const r = txt(E("atacar", { atacante: quien, objetivo: cr[0], dano: "1d4", ...extra })); liberarDados(); return r.split("\n").find((l) => /nervios/.test(l)) ?? "(sin nervios)"; };
    return { p, E, noms, cr, ataca };
  };
  // cada comprobación con un grupo nuevo (un PJ solo ataca una vez por asalto)
  type Op = Parameters<typeof grupo>[2];
  const L = (n: number, e: number, opc: Op = {}, extra: object = {}, antes?: (g: ReturnType<typeof grupo>) => void) => { const g = grupo(n, e, opc); antes?.(g); return g.ataca("Aldo", extra); };
  const cae = (...nombres: string[]) => (g: ReturnType<typeof grupo>) => { for (const n of nombres) (g.p.personajes[n] as any).pv = 0; };
  t(/inferioridad numérica/.test(L(1, 3)), "inferioridad numérica: 1 PJ contra 3 rivales (diferencia de 2 y mitad más)", L(1, 3));
  t(!/inferioridad/.test(L(4, 6)), "4 PJ contra 6 no es inferioridad (4 PJ: desde 7)");
  t(/inferioridad numérica/.test(L(4, 7)), "4 PJ contra 7 sí");
  t(/aliado caído/.test(L(2, 1, {}, {}, cae("Brisa"))), "aliado caído: con 2 PJ, uno a 0 PV", L(2, 1, {}, {}, cae("Brisa")));
  t(!/aliado caído/.test(L(4, 1, {}, {}, cae("Brisa"))), "con 4 PJ, uno caído no basta (la mitad del grupo)");
  t(/aliado caído/.test(L(4, 1, {}, {}, cae("Brisa", "Cala"))), "…con dos caídos sí (la mitad)");
  t(/oscuridad/.test(L(1, 1, { hora: 23 })), "oscuridad: de noche (23:00) y sin luz", L(1, 1, { hora: 23 }));
  t(!/oscuridad/.test(L(1, 1, { hora: 12 })), "de día no hay oscuridad…");
  t(/oscuridad/.test(L(1, 1, { hora: 12 }, { oscuridad: true })), "…salvo con oscuridad: true (cueva sin luz)");
  t(!/oscuridad/.test(L(1, 1, { hora: 23, inv: ["Daga", "Antorcha"] })), "con una antorcha en el grupo no hay oscuridad");
  t(!/oscuridad/.test(L(1, 1, { hora: 23 }, { oscuridad: false })), "oscuridad: false (hay hoguera) la quita aunque sea de noche");
  t(!/oscuridad/.test(L(1, 1, { hora: 23, raza: "Elfo Marchito" })), "con visión en la oscuridad (Elfo Marchito) no cuenta", L(1, 1, { hora: 23, raza: "Elfo Marchito" }));
  t(/presión del DM/.test(L(1, 1, {}, { presion_extra: 1 })) && !/presión del DM/.test(L(1, 1)), "presion_extra: 1 suma una presión, solo en ese ataque", L(1, 1, {}, { presion_extra: 1 }));
  t(/presión del DM, presión del DM \(otra\)/.test(L(1, 1, {}, { presion_extra: 2 })), "presion_extra: 2 suma dos", L(1, 1, {}, { presion_extra: 2 }));
  { const v = L(3, 6, { vet: "veterano", hora: 23 }, { presion_extra: 2, oscuridad: true }, (g) => { cae("Brisa", "Cala")(g); (g.p.personajes["Aldo"] as any).pv = 10; }); t(!/inferioridad|aliado|oscuridad/.test(v) && /presión del DM/.test(v), "el veterano no sufre inferioridad, aliado caído ni oscuridad (sí la presión del DM, que pone el DM)", v); }
  for (const pers of ["arrogante", "temerario", "fanatico"]) t(!/inferioridad|oscuridad|presión del DM/.test(L(1, 3, { hora: 23, pers: [pers] }, { presion_extra: 2 })), `${pers} (sinTerror) no sufre inferioridad, oscuridad ni presión del DM`);
  // un PNJ con aliado: true cuenta a favor del grupo, nunca como rival (regresión: antes sumaba un rival y un recluta contra 2 lobos pasaba a inferioridad)
  { const conAliados = (n: number, e: number, aliados: { caido?: boolean; aliado?: boolean }[], antes?: (g: ReturnType<typeof grupo>) => void) => {
      const g = grupo(n, e, {}); antes?.(g);
      const pnj = aliados.map((a, i) => ({ nombre: `Guardia ${i + 1}`, bono_ataque: 3, ca: 12, pv: 15, pv_max: 15, ...(a.aliado === false ? {} : { aliado: true }) }));
      g.E("iniciativa", { participantes: [...g.noms, ...g.cr], pnj });
      aliados.forEach((a, i) => { if (a.caido) (g.p.combate!.pnj[`Guardia ${i + 1}`] as any).pv = 0; }); // el esquema exige pv ≥ 1: se hace caer después
      return g.ataca("Aldo"); };
    t(!/inferioridad/.test(conAliados(1, 2, [{}])) , "1 PJ + 1 PNJ aliado contra 2 rivales: sin inferioridad (el aliado no es un rival)", conAliados(1, 2, [{}]));
    t(!/inferioridad/.test(conAliados(1, 3, [{}, {}])), "1 PJ + 2 aliados contra 3: sin inferioridad", conAliados(1, 3, [{}, {}]));
    t(/inferioridad/.test(conAliados(1, 4, [{}])), "1 PJ + 1 aliado contra 4: sí (4 ≥ 2+2 y 8 > 6)", conAliados(1, 4, [{}]));
    t(/inferioridad/.test(conAliados(1, 3, [{ aliado: false }])), "un PNJ sin aliado: true sigue siendo rival (1 PJ contra 3 rivales + 1)");
    const caido = conAliados(1, 3, [{ caido: true }]); t(/inferioridad/.test(caido) && /aliado caído/.test(caido), "un aliado PNJ a 0 PV no cuenta a favor y cuenta como aliado caído", caido);
    t(/aliado caído/.test(conAliados(1, 1, [{ caido: true }])) && !/aliado caído/.test(conAliados(1, 1, [{}])), "aliado caído: el PNJ aliado a 0 PV sí, en pie no");
    t(!/aliado caído/.test(conAliados(2, 1, [{}, {}], cae("Brisa"))), "con 2 PJ (uno caído) y 2 aliados en pie, no es la mitad del grupo"); }
  // las criaturas nunca sufren nervios
  const cn = grupo(2, 1, { hora: 23 }); (cn.p.personajes["Brisa"] as any).pv = 0; d20(14);
  const rc = txt(cn.E("atacar", { atacante: cn.cr[0], objetivo: "Aldo", dano: "1d4", bono: 5, presion_extra: 2 })); liberarDados();
  t(!/nervios/.test(rc) && /ataca/.test(rc), "una criatura nunca sufre nervios (ni con aliado caído, oscuridad ni presion_extra)", rc.slice(0, 120));
  t(!/inferioridad|aliado|oscuridad/.test(L(1, 1)), "sin ninguna de las tres, ninguna aparece"); }

// ---- 6. el rebalanceo de personalidades (BALANCE §28.5)
{ const N = [...NOMBRES_PERSONALIDADES];
  t(N.length === 12 && ["valiente", "supersticioso"].every((n) => N.includes(n)), "12 personalidades, con las nuevas «valiente» y «supersticioso»", N.join());
  const v = (x: (typeof PERSONALIDADES)[string]) => [x.deteccion, x.lectura, x.iniciativa, -x.presion, x.sinTerror ? 1 : 0, x.sinTerror ? 1 : (x.miedo ?? 0), -(x.torpeza ?? 0), -(x.torpezaDespues ?? 0)];
  const dominadas: string[] = [];
  for (const a of N) for (const b of N) if (a !== b) { const x = v(PERSONALIDADES[a]), y = v(PERSONALIDADES[b]); if (x.every((q, i) => q <= y[i]) && x.some((q, i) => q < y[i])) dominadas.push(`${a}<${b}`); }
  t(dominadas.length === 0, "ninguna personalidad es estrictamente peor que otra en todo (antes: arrogante<fanático, confiado<sereno, confiado<fanático, cobarde<paranoico)", dominadas.join());
  t(N.every((n) => PERSONALIDADES[n].nota.length > 20 && PERSONALIDADES[n].nota.length < 400) && DATOS_FORMULARIO.personalidades.length === 12 && DATOS_FORMULARIO.personalidades.every((x) => x.nota === PERSONALIDADES[x.nombre].nota), "el formulario ofrece las 12 con su nota");
  const mm = (...n: string[]) => modoMiedoDe(n);
  t(mm("valiente").ventaja === "carácter valiente" && mm("supersticioso").desventaja === "carácter supersticioso" && mm("cobarde", "valiente").ventaja === null && mm("cobarde", "valiente").desventaja === null && mm("temerario", "supersticioso").ventaja === null, "valiente (ventaja) y supersticioso (desventaja) contra el miedo; ventaja y desventaja se anulan");
  // temerario: torpezaDespues solo si golpea después (antes torpeza 2 siempre: 6 criaturas)
  const torpeza = (primero: boolean, pers: string[]) => { const m = mk("Humano del Faro", { veterania: "recluta", nivel: 1, personalidad: pers }); m.E("aparecer_criatura", { nombre: "Hambriento 1", plantilla: "Hambriento", repetir: true });
    iniciarRegistroDados((primero ? [20, 1] : [1, 20]).map((valor) => ({ caras: 20, valor })).concat(Array.from({ length: 10 }, () => ({ caras: 20, valor: 14 })))); m.E("iniciativa", { participantes: ["Aldo", "Hambriento 1"] });
    const r = txt(m.E("atacar", { atacante: "Aldo", objetivo: "Hambriento 1", dano: "1d4" })); liberarDados(); return r; };
  t(/Torpeza con 1-4 natural/.test(torpeza(false, ["temerario"])) && !/Torpeza con/.test(torpeza(true, ["temerario"])) && /no se enreda/.test(torpeza(true, ["temerario"])), "temerario (recluta): golpeando después, torpeza 1-4 (2 + 2); actuando antes, ninguna extra");
  t(PERSONALIDADES.temerario.torpeza === undefined && PERSONALIDADES.temerario.torpezaDespues === 2, "el temerario ya no tiene torpeza fija (sus 6 criaturas dejaban de tener torpeza 2 siempre)");
  const crTemerarias = BESTIARIO.filter((c) => c.personalidad?.includes("temerario")).length;
  t(crTemerarias === 6, "hay 6 criaturas temerarias en el bestiario", String(crTemerarias));
  // el carácter tenso solo amplifica el miedo; sereno y confiado quitan una presión de miedo (no «golpea después» ni «malherido»)
  const nerv = (pers: string[], extra: object, hora?: number) => { const g = (() => { const q = nuevaPartida(); normalizarPartida(q); const E = (a: string, x: object): any => ejecutar(a, x, q);
      E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Aldo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 40, ca: 12, veterania: "recluta", personalidad: pers, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" });
      if (hora !== undefined) E("tiempo", { fijar: { hora } });
      E("aparecer_criatura", { nombre: "Hambriento 1", plantilla: "Hambriento", repetir: true }); iniciarRegistroDados([1, 20].map((valor) => ({ caras: 20, valor })).concat(Array.from({ length: 10 }, () => ({ caras: 20, valor: 14 })))); E("iniciativa", { participantes: ["Aldo", "Hambriento 1"] });
      return E; })();
    const r = txt(g("atacar", { atacante: "Aldo", objetivo: "Hambriento 1", dano: "1d4", ...extra })); liberarDados(); return (r.split("\n").find((l) => /1d20/.test(l)) ?? "").replace(/^.*\[FUE/, "[FUE"); };
  const sin = nerv(["prudente"], {}), pa = nerv(["paranoico"], {}), pa2 = nerv(["paranoico"], { presion_extra: 1 });
  t(/nervios -2 \(golpea después\)/.test(sin) && !/carácter tenso/.test(pa) && /nervios -2 \(golpea después\)/.test(pa), "paranoico: sin ningún miedo presente no suma «carácter tenso» (solo «golpea después»)", pa);
  t(/nervios -4 \(golpea después, presión del DM, carácter tenso\)/.test(pa2) && /nervios -3 \(golpea después, presión del DM\)/.test(nerv(["prudente"], { presion_extra: 1 })), "paranoico con un miedo presente: una presión más (−4 contra −3)", pa2);
  const se = nerv(["sereno"], { presion_extra: 1 }), co = nerv(["confiado"], { presion_extra: 1 }), se0 = nerv(["sereno"], {});
  t(/nervios -2 \(golpea después, presión del DM\)/.test(se) && /nervios -2 \(golpea después, presión del DM\)/.test(co), "sereno y confiado: quitan una presión de miedo (−2 en vez de −3)", se);
  t(/nervios -2 \(golpea después\)/.test(se0), "…pero no quitan «golpea después» (sigue −2 sin miedo)", se0);
  // ayuda de la ficha
  const ay = mk("Humano del Faro", { personalidad: ["sereno", "valiente"] });
  t(fichaClicable(ay.p.personajes["Aldo"]).flat().filter((x) => x.k?.tipo === "personalidad").map((x) => x.t).join() === "sereno,valiente", "la ficha ofrece pulsar cada personalidad");
  const a1 = ayuda(ay.p, "Aldo", "personalidad", "sereno");
  t(a1.titulo === "Sereno" && /ventaja contra el miedo/.test(a1.cuerpo.join(" ")), "la ayuda de «sereno» dice qué hace", a1.cuerpo[0].slice(0, 80));
  t(sistemaWeb().length <= 67600, "el prompt fijo sigue ≤ 67.600", String(sistemaWeb().length)); }

console.log(`${ok} ok, ${mal} fallas`);
