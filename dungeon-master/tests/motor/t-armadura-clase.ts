// Reforma de armaduras, pasos 1-3 (docs/ARMADURAS.md): quién lleva qué («la armadura no cuenta»), armaduras especiales del Berserker y del Flagelante, CA, protección por regiones,
// resistencias del equipo, avisos de ficha y formulario, kits iniciales (Mercenario con escamas) e INTERRUPTOR POR PARTIDA: una partida sin `reglas_armadura` (empezada antes) se comporta
// exactamente como antes; una nueva aplica las reglas nuevas. Todo con fichas sintéticas.
import { nuevaPartida, normalizarPartida, fichaTexto, fichaCorta, type Personaje, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { BASES, ARMADURAS_ESPECIALES, generarUno } from "../../src/equipo.ts";
import { PIEZAS, armaduraDe, deducirPiezas, proteccion } from "../../src/armadura.ts";
import { CLASES } from "../../src/mundo.ts";
import { caEfectiva } from "../../src/manos.ts";
import { perfilDePersonaje } from "../../src/rasgos.ts";
import { aplicarDanoAPersonaje } from "../../src/rasgos.ts";
import { armaduraBloqueaFuria } from "../../src/furia_base.ts";
import { armaduraBloqueaFurtivo } from "../../src/degollador_base.ts";
import { ARMADURAS_CATALOGO } from "../../src/armaduras_catalogo.ts";
import {
  ESPECIAL_DE, VERSION_REGLAS_ARMADURA, armaduraPuesta, categoriaDePieza, cicatricesDe, inventarioQueCuenta, puedeLlevar, reglasArmaduraNuevas, avisoFormularioArmaduraClase,
} from "../../src/armadura_clase_base.ts";
import { avisoArmaduraFormulario, textoFicha, equipoInicialDe, DATOS_FORMULARIO } from "../../src/formulario.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { sistemaWeb } from "../../src/prompt-web.ts";
import { consultaDeEstado } from "../../src/navegador.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? r?.error ?? JSON.stringify(r));

/** Partida con un personaje. `antigua`: simula una partida guardada antes de la reforma (sin el interruptor). */
function mk(clase: string, inventario: string[], o: { antigua?: boolean; nivel?: number; des?: number; extra?: object } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); if (o.antigua) delete p.reglas_armadura;
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("tirar_don_arcano", { jugador: "Ana" });
  const r = E("guardar_personaje", { nombre: "Sil", jugador: "Ana", raza: "Humano del Faro", clase, nivel: o.nivel ?? 1, pv_max: 40, ca: 18, atributos: { fue: 15, des: o.des ?? 12, con: 14, int: 10, sab: 14, car: 10 }, inventario, don_arcano: false, dote: "Terco", ...o.extra });
  return { p, E, B: (): Personaje => p.personajes["Sil"], r };
}
const CLASES_TODAS = CLASES.map((c) => c.nombre);

// ---------------------------------------------------------------- 1. clasificación y permisos (módulo puro)
for (const k of Object.keys(PIEZAS)) t(!!categoriaDePieza(k), `pieza «${k}» con categoría`);
const cat = (k: string) => categoriaDePieza(k);
t(["gambeson", "cuero", "cuero_endurecido", "pieles"].every((k) => cat(k) === "ligera") && ["escamas", "coraza", "brigantina"].every((k) => cat(k) === "media")
  && ["cota_malla", "loriga", "placas_completas", "brazales", "grebas", "gorjal"].every((k) => cat(k) === "pesada") && ["yelmo", "almofar"].every((k) => cat(k) === "complemento")
  && ["pellejo", "piedra", "hueso", "escamas_naturales"].every((k) => cat(k) === "natural"), "categorías: ligera, media, pesada, complementos y naturales");
t(Object.keys(ESPECIAL_DE).every((k) => k in PIEZAS) && ARMADURAS_ESPECIALES.every((a) => a.pieza in PIEZAS && ESPECIAL_DE[a.pieza] === a.para), "toda armadura especial del catálogo tiene su pieza por regiones y su clase");
t(ARMADURAS_ESPECIALES.length === 6 && ARMADURAS_ESPECIALES.filter((a) => a.para === "Berserker de Ceniza").length === 3 && ARMADURAS_ESPECIALES.filter((a) => a.para === "Flagelante").length === 3, "3 piezas especiales del Berserker y 3 del Flagelante");
for (const a of ARMADURAS_ESPECIALES) {
  t(JSON.stringify(deducirPiezas(a.nombre, true)) === JSON.stringify([a.pieza]), `«${a.nombre}» se reconoce como ${a.pieza} y nada más`, JSON.stringify(deducirPiezas(a.nombre, true)));
  t(JSON.stringify(deducirPiezas(`${a.nombre} de buena factura [O3]`, true)) === JSON.stringify([a.pieza]), `«${a.nombre} de buena factura [O3]» también`);
  t(deducirPiezas(a.nombre, false).every((k) => k === "pieles" || k === "yelmo") === true && !deducirPiezas(a.nombre, false).includes(a.pieza), `partida antigua: «${a.nombre}» no es una armadura especial`, JSON.stringify(deducirPiezas(a.nombre, false)));
  const pz = PIEZAS[a.pieza];
  t(!pz.metal && pz.prot.corte < 8 && pz.prot.punta < 6 && !/desventaja en Sigilo/i.test(a.detalle), `«${a.nombre}»: sin metal, protección modesta (menos que coraza 8/6/3) y sin desventaja de Sigilo`);
  t(!BASES.some((b) => b.nombre === a.nombre) && a.precio > 0 && ["común", "poco común", "rara"].includes(a.rareza), `«${a.nombre}»: catálogo aparte (no cambia el reparto de las partidas antiguas), precio y rareza`);
}
t(ARMADURAS_CATALOGO.length === 7 && BASES.filter((b) => b.clase === "armadura").length === 7, "el catálogo general sigue con sus 7 armaduras");
// quién cuenta qué
const CUENTA = (clase: string, k: string) => puedeLlevar(clase, k).cuenta;
for (const c of CLASES_TODAS) {
  const esCab = c === "Caballero Juramentado", esFla = c === "Flagelante", esBer = c === "Berserker de Ceniza", esDru = c === "Druida";
  for (const k of ["cota_malla", "loriga", "placas_completas", "brazales", "grebas", "gorjal"]) t(CUENTA(c, k) === esCab, `${c}: pesada «${k}» ${esCab ? "cuenta" : "no cuenta"}`);
  for (const k of ["escamas", "coraza", "brigantina"]) t(CUENTA(c, k) === !(esFla || esBer || esDru), `${c}: media «${k}» ${esFla || esBer || esDru ? "no cuenta" : "cuenta"}`);
  for (const k of ["cuero", "cuero_endurecido", "gambeson", "pieles", "yelmo", "almofar"]) t(CUENTA(c, k) === !esFla, `${c}: «${k}» ${esFla ? "no cuenta" : "cuenta"}`);
  for (const k of Object.keys(ESPECIAL_DE).filter((x) => !x.startsWith("cicatrices"))) t(CUENTA(c, k) === (ESPECIAL_DE[k] === c), `${c}: especial «${k}» ${ESPECIAL_DE[k] === c ? "cuenta (es suya)" : "es ropa sin efecto"}`);
}
t(!puedeLlevar("Mercenario del Cuervo", "cota_malla").cuenta && /Caballero/.test(puedeLlevar("Mercenario del Cuervo", "cota_malla").motivo ?? ""), "el motivo de la pesada nombra al Caballero");
t(/pieles y cuero/.test(puedeLlevar("Berserker de Ceniza", "escamas").motivo ?? ""), "el motivo del Berserker: solo pieles y cuero");
t(cicatricesDe(1) === "cicatrices" && cicatricesDe(8) === "cicatrices" && cicatricesDe(9) === "cicatrices_2" && cicatricesDe(12) === "cicatrices_2" && cicatricesDe(13) === "cicatrices_3" && cicatricesDe(20) === "cicatrices_3", "cicatrices: 2 hasta el nivel 8, 3 del 9 al 12, 4 desde el 13");
t(PIEZAS.cicatrices.prot.corte === 2 && PIEZAS.cicatrices_2.prot.punta === 3 && PIEZAS.cicatrices_3.prot.contundente === 4 && Object.values(PIEZAS).every((p) => p.nombre !== "x") && [PIEZAS.cicatrices, PIEZAS.cicatrices_2, PIEZAS.cicatrices_3].every((p) => !p.metal && p.regiones.length === 6), "cicatrices 2 / 3 / 4 en las seis regiones y sin metal");

// ---------------------------------------------------------------- 2. interruptor por partida
{
  const nueva = nuevaPartida(), vieja = nuevaPartida(); delete vieja.reglas_armadura;
  t(nueva.reglas_armadura === VERSION_REGLAS_ARMADURA && reglasArmaduraNuevas(nueva), "nuevaPartida() trae el interruptor");
  const json = JSON.parse(JSON.stringify(vieja)) as Partida; normalizarPartida(json);
  t(json.reglas_armadura === undefined && !reglasArmaduraNuevas(json), "normalizarPartida NO activa el interruptor en una partida antigua");
  const a = mk("Mercenario del Cuervo", ["Cota de mallas"], { antigua: true });
  t(a.B().reglas_armadura === undefined && !reglasArmaduraNuevas(a.B()), "personaje creado en partida antigua: sin interruptor");
  const n = mk("Mercenario del Cuervo", ["Cota de mallas"]);
  t(n.B().reglas_armadura === VERSION_REGLAS_ARMADURA && n.p.reglas_armadura === VERSION_REGLAS_ARMADURA, "personaje creado en partida nueva: hereda el interruptor");
  // guardar de nuevo la ficha en la antigua tampoco lo activa; ni cargar el JSON y normalizar
  a.E("guardar_personaje", { nombre: "Sil", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 2, pv_max: 40, ca: 18, atributos: { fue: 15, des: 12, con: 14, int: 10, sab: 14, car: 10 }, inventario: ["Cota de mallas"] });
  t(a.B().reglas_armadura === undefined, "volver a guardar la ficha en una partida antigua no lo activa");
  const rt = normalizarPartida(JSON.parse(JSON.stringify(a.p)) as Partida);
  t(rt.reglas_armadura === undefined && rt.personajes["Sil"].reglas_armadura === undefined, "partida antigua: guardar a JSON y cargar no lo activa");
  const rn = normalizarPartida(JSON.parse(JSON.stringify(n.p)) as Partida);
  t(rn.reglas_armadura === 1 && rn.personajes["Sil"].reglas_armadura === 1, "partida nueva: sobrevive al JSON");
  // personaje sin sello dentro de una partida nueva (p. ej. importado): normalizarPartida se lo da
  delete rn.personajes["Sil"].reglas_armadura; normalizarPartida(rn);
  t(rn.personajes["Sil"].reglas_armadura === 1, "partida nueva: normalizarPartida sella a los personajes sin interruptor");
}

// ---------------------------------------------------------------- 3. LA PRUEBA DEL INTERRUPTOR: la misma ficha en partida antigua = exactamente lo de antes
{
  const casos: [string, string[], object?][] = [
    ["Mercenario del Cuervo", ["Cota de mallas", "Escudo", "Espada larga"]], ["Mercenario del Cuervo", ["Armadura de placas", "Yelmo", "Grebas"]],
    ["Flagelante", ["Cota de mallas ignífuga [O1]", "Escudo", "Maza"]], ["Berserker de Ceniza", ["Armadura de escamas", "Coraza", "Pieles"]], ["Degollador", ["Armadura de cuero", "Loriga"]],
    ["Hechicero", ["Cota de mallas", "Bastón"], { extra: { tipos_magia: ["fuego"], linaje: "noble" } }], ["Cazador de Brujas", ["Armadura de placas", "Brigantina"]], ["Caballero Juramentado", ["Armadura de placas", "Escudo"]],
  ];
  for (const [clase, inv, extra] of casos) {
    const m = mk(clase, inv, { antigua: true, ...(extra ?? {}) }); const p = m.B();
    t(caEfectiva(p) === 18, `ANTIGUA ${clase} [${inv[0]}]: CA efectiva = la de la ficha (18)`, String(caEfectiva(p)));
    t(JSON.stringify(armaduraPuesta(p).piezas) === JSON.stringify(armaduraDe(p).piezas) && armaduraPuesta(p).descartadas.length === 0 && !armaduraPuesta(p).escudoDescartado, `ANTIGUA ${clase}: armaduraPuesta = armaduraDe (nada se descarta)`);
    t(inventarioQueCuenta(p) === p.inventario, `ANTIGUA ${clase}: todo el inventario cuenta para las resistencias`);
    t(!txt(m.r).includes("no cuenta") && !fichaTexto(p).includes("🚫 Armadura que no cuenta") && !fichaCorta(p).includes("no cuenta"), `ANTIGUA ${clase}: la ficha no avisa de nada`);
    t(perfilDePersonaje(p).vulnerable === undefined, `ANTIGUA ${clase}: sin vulnerabilidades por armadura`);
    t(JSON.stringify(armaduraPuesta(p).piezas) === JSON.stringify(deducirPiezas(p.inventario.join(" | "), false)), `ANTIGUA ${clase}: las piezas son las deducidas con las reglas de siempre`);
  }
  const f = mk("Flagelante", ["Cota de mallas ignífuga [O1]", "Escudo", "Maza"], { antigua: true });
  const d1 = aplicarDanoAPersonaje(f.B(), 10, "fuego");
  t(d1.final === 5, "ANTIGUA Flagelante con cota ignífuga: SIGUE resistiendo el fuego (10 → 5)", String(d1.final));
  // protección por regiones, mismos números que antes: cota 5/3/0 sobre gambesón 4/2/2 en el torso → 5 + 2 = 7 contra corte
  const prot = proteccion(armaduraPuesta(mk("Mercenario del Cuervo", ["Cota de mallas"], { antigua: true }).B()).piezas, "torso", "corte");
  t(prot.valor === 7, "ANTIGUA Mercenario con cota: el torso frena 7 contra corte (como siempre)", String(prot.valor));
  t(!!armaduraBloqueaFuria(mk("Berserker de Ceniza", ["Cota de mallas"], { antigua: true }).B()), "ANTIGUA Berserker con cota: SIGUE sin poder entrar en furia");
  t(!!armaduraBloqueaFurtivo(mk("Degollador", ["Armadura de escamas"], { antigua: true }).B()), "ANTIGUA Degollador con escamas: sigue sin furtivo");
  t(!armaduraBloqueaFuria(mk("Berserker de Ceniza", ["Loriga"], { antigua: true }).B()), "ANTIGUA Berserker con loriga: no bloquea (armadura sin base, como siempre)");
}

// ---------------------------------------------------------------- 4. partida NUEVA: la armadura no cuenta
{
  const m = mk("Mercenario del Cuervo", ["Cota de mallas", "Escudo", "Espada larga"]); const p = m.B();
  const ap = armaduraPuesta(p);
  t(!ap.piezas.includes("cota_malla") && ap.descartadas.some((d) => d.pieza === "cota_malla" && /Caballero/.test(d.motivo)), "Mercenario con cota: la cota no cuenta y el motivo es claro", JSON.stringify(ap.descartadas));
  t(caEfectiva(p) === 13, "Mercenario con cota y escudo (ficha CA 18, DES +1): sin la cota queda 10 + DES + escudo 2 = 13", String(caEfectiva(p)));
  t(/🚫 Armadura que no cuenta: cota de malla/.test(fichaTexto(p)) && /CA de la ficha 18 → /.test(fichaTexto(p)), "la ficha avisa con la CA de antes y la de ahora", fichaTexto(p).split("\n").find((l) => /🚫/.test(l)));
  t(/🚫 no cuenta: cota de malla/.test(fichaCorta(p)), "el estado compacto también", fichaCorta(p));
  t(/Armadura: ninguna/.test(fichaTexto(p)) || !/Armadura: cota/.test(fichaTexto(p)), "la línea «Armadura» ya no la cuenta");
  t(/🚫 Armadura que no cuenta/.test(txt(m.r)), "guardar_personaje devuelve la ficha con el aviso (nunca rechaza)");
  t(!m.r.error, "guardar con armadura que no cuenta no se rechaza");
  const v = m.E("modificar_personaje", { nombre: "Sil", agregar_objetos: ["Armadura de placas"] });
  t(!v.error && /Armadura que no cuenta: armadura de placas completa/.test(txt(v)), "modificar_personaje: llevar más pesada tampoco se rechaza y se avisa (las placas mandan sobre la cota)", txt(v).split("\n").find((l) => /🚫/.test(l)));
  const q = m.E("modificar_personaje", { nombre: "Sil", quitar_objetos: ["Cota de mallas", "Armadura de placas"] });
  t(!q.error && !/Armadura que no cuenta/.test(txt(q)), "vender la armadura (quitar_objetos) funciona y el aviso desaparece");
}
{ // CA: mejor alternativa permitida
  const m = mk("Mercenario del Cuervo", ["Cota de mallas", "Armadura de escamas", "Escudo"], { des: 12 }); // des 12 → +1: escamas 15, + escudo 2 = 17; la cota (16) excede en 1 sobre las escamas
  t(caEfectiva(m.B()) === 17, "cota + escamas: la CA de la ficha (18 = cota + escudo) baja a 17 (escamas + escudo)", String(caEfectiva(m.B())));
  const c = mk("Caballero Juramentado", ["Cota de mallas", "Escudo"]); t(caEfectiva(c.B()) === 18 && !/no cuenta/.test(fichaTexto(c.B())), "Caballero con cota: cuenta entera (CA 18) y la ficha no avisa");
  const d = mk("Degollador", ["Armadura de placas"], { des: 16 }); t(caEfectiva(d.B()) < 18 && caEfectiva(d.B()) >= 13, "Degollador con placas: la CA baja hasta lo que da su base sin armadura", String(caEfectiva(d.B())));
  t(!armaduraBloqueaFurtivo(d.B()), "y como la placa no cuenta, tampoco le quita el furtivo");
  const e = mk("Degollador", ["Armadura de escamas"], { des: 16 }); t(!!armaduraBloqueaFurtivo(e.B()) && caEfectiva(e.B()) === 18, "Degollador con escamas (media, sí cuenta): CA igual y sin furtivo (como antes)");
  const h = mk("Hechicero", ["Armadura de placas", "Bastón"], { extra: { tipos_magia: ["fuego"], linaje: "noble" } }); t(caEfectiva(h.B()) <= 13, "Hechicero con placas: la placa no da CA", String(caEfectiva(h.B())));
}
{ // Defensa sin armadura del Berserker (10 + DES + CON, con escudo) y escudo; media y pesada no cuentan y no quitan la furia
  const b = mk("Berserker de Ceniza", ["Pieles de ceniza", "Hacha a dos manos"], { des: 14, extra: { ca: 10 } }); // 10 + 2 + 2 = 14
  t(caEfectiva(b.B()) === 14, "Berserker con pieles de ceniza y ficha con CA 10: Defensa sin armadura = 10 + DES + CON = 14", String(caEfectiva(b.B())));
  const bs = mk("Berserker de Ceniza", ["Pieles de ceniza", "Escudo"], { des: 14, extra: { ca: 10 } }); t(caEfectiva(bs.B()) === 16, "con escudo: 14 + 2 = 16", String(caEfectiva(bs.B())));
  const bc = mk("Berserker de Ceniza", ["Cota de mallas", "Armadura de placas", "Hacha a dos manos"], { des: 14 }); // ficha CA 18 con la cota; no cuenta
  t(caEfectiva(bc.B()) === 14 && /no cuenta: armadura de placas completa/.test(fichaCorta(bc.B())), "Berserker con cota y placas: no cuentan (CA 18 → 14 por Defensa sin armadura)", String(caEfectiva(bc.B())));
  t(!armaduraBloqueaFuria(bc.B()) && !/Furia bloqueada/.test(fichaTexto(bc.B())), "y no pierde la furia (la armadura que no cuenta no la bloquea)");
  const be = mk("Berserker de Ceniza", ["Armadura de escamas", "Coraza", "Hacha"], { des: 14 }); t(!armaduraPuesta(be.B()).piezas.includes("escamas") && !armaduraPuesta(be.B()).piezas.includes("coraza"), "Berserker con escamas y coraza (medias): no cuentan");
  const bl = mk("Berserker de Ceniza", ["Armadura de cuero", "Escudo"], { des: 14, extra: { ca: 15 } }); t(armaduraPuesta(bl.B()).piezas.includes("cuero") && caEfectiva(bl.B()) === 15, "Berserker con cuero (ligera): cuenta, su CA es la de la ficha");
  const bo = mk("Berserker de Ceniza", ["Pieles de ceniza", "Capucha de trofeo de caza", "Calzas de cuero ceniciento"]); const pp = armaduraPuesta(bo.B()).piezas;
  t(["pieles_ceniza", "capucha_trofeo", "calzas_ceniza"].every((k) => pp.includes(k)) && !pp.includes("pieles"), "sus tres piezas especiales cuentan (sin duplicar «pieles»)", JSON.stringify(pp));
  t(proteccion(pp, "torso", "corte").valor === 3 && proteccion(pp, "cabeza", "punta").valor === 3 && proteccion(pp, "piernas", "contundente").valor === 3 && proteccion(pp, "cabeza", "corte").valor === 3, "protección por región de las piezas del Berserker", JSON.stringify([proteccion(pp, "torso", "corte"), proteccion(pp, "piernas", "punta")]));
  const ot = mk("Mercenario del Cuervo", ["Pieles de ceniza", "Capucha de trofeo de caza", "Hábito de penitente"]); const po = armaduraPuesta(ot.B());
  t(po.piezas.length === 0 && po.descartadas.length === 3 && caEfectiva(ot.B()) === 18, "las especiales de otra clase son ropa: sin protección (y no suben ni bajan la CA)", JSON.stringify(po.piezas));
}
{ // Flagelante: ninguna armadura del catálogo ni escudo; sí la suya; cicatrices
  const f = mk("Flagelante", ["Cota de mallas", "Escudo", "Maza", "Yelmo"], { des: 14, nivel: 1 }); const ap = armaduraPuesta(f.B());
  t(JSON.stringify(ap.piezas) === JSON.stringify(["cicatrices"]) && ap.escudoDescartado && ap.descartadas.some((d) => d.pieza === "yelmo"), "Flagelante: ni cota, ni escudo, ni yelmo; solo sus cicatrices", JSON.stringify(ap));
  t(caEfectiva(f.B()) === 10 + 2 + 2 + 1, "Flagelante: CA 10 + DES + SAB + 1 (ficha 18 con cota y escudo → 15)", String(caEfectiva(f.B())));
  const f2 = mk("Flagelante", ["Maza"], { des: 14, extra: { ca: 12 } }); t(caEfectiva(f2.B()) === 15, "Flagelante sin armadura con ficha de CA 12: sube a 15 (Defensa sin armadura calculada)", String(caEfectiva(f2.B())));
  const f3 = mk("Flagelante", ["Maza", "Hábito de penitente", "Vendajes de sangre", "Cilicio de Haema"], { des: 14, extra: { ca: 12 } }); const q = armaduraPuesta(f3.B()).piezas;
  t(["habito_penitente", "vendajes_sangre", "cilicio_haema", "cicatrices"].every((k) => q.includes(k)) && armaduraPuesta(f3.B()).descartadas.length === 0 && caEfectiva(f3.B()) === 15, "su armadura especial cuenta, no anula la Defensa y no suma CA (15)", `${JSON.stringify(q)} CA ${caEfectiva(f3.B())}`);
  const lv = (n: number) => armaduraPuesta(mk("Flagelante", ["Maza"], { nivel: n }).B()).piezas[0];
  t(lv(1) === "cicatrices" && lv(8) === "cicatrices" && lv(9) === "cicatrices_2" && lv(13) === "cicatrices_3", "las cicatrices suben con el nivel (2 / 3 / 4)");
  const f4 = mk("Flagelante", ["Maza"], { des: 14, nivel: 1, extra: { armadura: ["cota_malla", "cicatrices_3"] } }); t(JSON.stringify(armaduraPuesta(f4.B()).piezas) === JSON.stringify(["cicatrices"]), "una pieza «cicatrices» declarada en la ficha no se puede inflar: manda el nivel", JSON.stringify(armaduraPuesta(f4.B()).piezas));
  t(/Flagelante/.test(avisoFormularioArmaduraClase("Flagelante", equipoInicialDe("Flagelante", true), "Cota de mallas, escudo")) && avisoFormularioArmaduraClase("Flagelante", equipoInicialDe("Flagelante", true), "") === "", "formulario del Flagelante: avisa con cota o escudo extra, no con el kit");
}
// ---------------------------------------------------------------- 5. regiones y resistencias del equipo, de punta a punta
function golpe(m: ReturnType<typeof mk>, region: string, arma = "espada") {
  m.E("aparecer_criatura", { nombre: "Hambriento", repetir: true }); m.E("iniciativa", { participantes: ["Sil", "Hambriento"] });
  iniciarRegistroDados(Array.from({ length: 12 }, () => ({ caras: 20, valor: 12 }))); // sin pifias (1-2 naturales) ni críticos
  try { return txt(m.E("atacar", { atacante: "Hambriento", objetivo: "Sil", arma, dano: "1d4", bono: 50, apuntar: region })); } finally { liberarDados(); }
}
{
  const nuevo = golpe(mk("Mercenario del Cuervo", ["Cota de mallas", "Maza"]), "torso");
  t(!/cota de malla/.test(nuevo) && /gambesón \(4 contra corte\)/.test(nuevo), "NUEVA: el golpe al torso de un Mercenario con cota no encuentra la cota (solo su gambesón)", nuevo.split("\n").find((l) => /Cae en/.test(l)));
  const viejo = golpe(mk("Mercenario del Cuervo", ["Cota de mallas", "Maza"], { antigua: true }), "torso");
  t(/cota de malla/.test(viejo) && /7 contra corte/.test(viejo), "ANTIGUA: el mismo golpe lo frena la cota (7 contra corte)", viejo.split("\n").find((l) => /Cae en/.test(l)));
  const cab = golpe(mk("Caballero Juramentado", ["Cota de mallas", "Maza"]), "torso");
  t(/cota de malla/.test(cab) && /7 contra corte/.test(cab), "NUEVA: el Caballero sí la lleva (7 contra corte)", cab.split("\n").find((l) => /Cae en/.test(l)));
  const fla = golpe(mk("Flagelante", ["Cota de mallas", "Maza"]), "cabeza");
  t(/cicatrices de la penitencia \(2 contra corte\)/.test(fla), "NUEVA: el Flagelante tiene sus cicatrices (2) en la cabeza y no la cota", fla.split("\n").find((l) => /Cae en/.test(l)));
  const hueco = golpe(mk("Flagelante", ["Maza"]), "hueco");
  t(/cicatrices/.test(hueco), "un golpe «al hueco» no anula las cicatrices (no son metálicas)", hueco.split("\n").find((l) => /Cae en/.test(l)));
}
{ // resistencias del encantamiento
  const m = mk("Mercenario del Cuervo", ["Cota de mallas ignífuga [O1]"]); t(aplicarDanoAPersonaje(m.B(), 10, "fuego").final === 10, "NUEVA: la cota ignífuga de un Mercenario no resiste el fuego (no cuenta)");
  const c = mk("Caballero Juramentado", ["Cota de mallas ignífuga [O1]"]); t(aplicarDanoAPersonaje(c.B(), 10, "fuego").final === 5, "NUEVA: la del Caballero sí (10 → 5)");
  const f = mk("Flagelante", ["Escudo ignífugo [O2]", "Maza"]); t(aplicarDanoAPersonaje(f.B(), 10, "fuego").final === 10 && !/Resiste por equipo/.test(fichaTexto(f.B())), "NUEVA: el escudo ignífugo del Flagelante no resiste ni aparece en «Resiste por equipo»");
  const e = mk("Mercenario del Cuervo", ["Armadura de escamas ignífuga [O3]"]); t(aplicarDanoAPersonaje(e.B(), 10, "fuego").final === 5, "NUEVA: la media ignífuga de un Mercenario sí cuenta");
}
// ---------------------------------------------------------------- 6. kits, formulario y consultar_reglas
{
  const kit = (n: string) => CLASES.find((c) => c.nombre === n)!;
  t(/Armadura de escamas/.test(kit("Mercenario del Cuervo").equipoNuevo!) && /escudo/.test(kit("Mercenario del Cuervo").equipoNuevo!) && !/mallas/.test(kit("Mercenario del Cuervo").equipoNuevo!), "kit nuevo del Mercenario: escamas y escudo, sin cota");
  t(/Cota de mallas/.test(kit("Mercenario del Cuervo").equipo), "kit antiguo del Mercenario: intacto (cota de mallas)");
  t(!/competencia con todas las armaduras/i.test(kit("Mercenario del Cuervo").rasgos.join(" ")) && /armaduras ligeras y medias/.test(kit("Mercenario del Cuervo").rasgos.join(" ")), "el rasgo del Mercenario ya no promete todas las armaduras");
  t(kit("Berserker de Ceniza").equipo === "Hacha a dos manos, 2 hachas de mano, pieles, 4 jabalinas, 5 po" && /Pieles de ceniza/.test(kit("Berserker de Ceniza").equipoNuevo!), "Berserker: kit antiguo intacto; el nuevo trae Pieles de ceniza");
  t(/hábito raído/.test(kit("Flagelante").equipo) && /Hábito de penitente/.test(kit("Flagelante").equipoNuevo!), "Flagelante: kit antiguo intacto; el nuevo trae Hábito de penitente");
  for (const c of CLASES) { const e = c.equipoNuevo ?? c.equipo; t(avisoFormularioArmaduraClase(c.nombre, e, "") === "", `${c.nombre}: su kit inicial nuevo no avisa de nada (todo cuenta)`, e); }
  t(armaduraPuesta({ clase: "Mercenario del Cuervo", inventario: [equipoInicialDe("Mercenario del Cuervo", true)], armadura: undefined, nivel: 1, reglas_armadura: 1 }).piezas.includes("escamas"), "el kit nuevo del Mercenario deduce Armadura de escamas");
  t(equipoInicialDe("Mercenario del Cuervo") === kit("Mercenario del Cuervo").equipo && equipoInicialDe("Mercenario del Cuervo", true) === kit("Mercenario del Cuervo").equipoNuevo, "equipoInicialDe(clase, nuevas)");
  t(/cota de malla/.test(avisoArmaduraFormulario("Mercenario del Cuervo", "Cota de mallas", true)) && /Caballero/.test(avisoArmaduraFormulario("Mercenario del Cuervo", "Cota de mallas", true)), "formulario nuevo: Mercenario + cota extra → avisa que no cuenta", avisoArmaduraFormulario("Mercenario del Cuervo", "Cota de mallas", true));
  t(avisoArmaduraFormulario("Mercenario del Cuervo", "Cota de mallas") === "", "formulario antiguo: Mercenario + cota no avisa (como siempre)");
  t(avisoArmaduraFormulario("Caballero Juramentado", "Armadura de placas", true) === "", "formulario nuevo: el Caballero con placas no avisa");
  t(/furia/.test(avisoArmaduraFormulario("Berserker de Ceniza", "Cota de mallas")) && !/furia/.test(avisoArmaduraFormulario("Berserker de Ceniza", "Cota de mallas", true)) && /no te dará CA/.test(avisoArmaduraFormulario("Berserker de Ceniza", "Cota de mallas", true)), "Berserker + cota: antiguo avisa de la furia; nuevo, de que no cuenta");
  t(/ataque furtivo/.test(avisoArmaduraFormulario("Degollador", "Armadura de escamas", true)), "Degollador + escamas (media): el aviso del furtivo sigue en las partidas nuevas");
  const f = { nombre: "Sil", genero: "Femenino", raza: "Humano del Faro", clase: "Mercenario del Cuervo", veterania: "recluta", personalidad: ["prudente"], base: { fue: 15, des: 14, con: 13, int: 8, sab: 12, car: 10 }, metodo: "estandar", tipo: "", linaje: "", trasfondo: "Un mercenario con una historia lo bastante larga.", extra: "Cota de mallas", dote: "Terco", jugador: "Ana" } as any;
  t(/Armadura de escamas/.test(textoFicha(f, true)) && /no te dará CA/.test(textoFicha(f, true)) && /Cota de mallas, espada larga/.test(textoFicha(f, false)) && !/no te dará CA/.test(textoFicha(f, false)), "textoFicha: con las reglas nuevas, el kit de escamas y el aviso; sin ellas, lo de siempre");
  t(DATOS_FORMULARIO.clases.every((c: any) => typeof c.equipoNuevo === "string" && typeof c.armaduraNueva === "string"), "los datos del formulario llevan el equipo y la nota de armadura de las partidas nuevas");
}
{ // consultar_reglas
  const m = mk("Mercenario del Cuervo", ["Armadura de escamas"]);
  const eq = consultaDeEstado(m.p, "equipo"); t(!!eq && /LA ARMADURA NO CUENTA/.test(eq) && /ARMADURAS ESPECIALES/.test(eq), "consultar_reglas equipo (partida nueva) añade las reglas de armadura por clase");
  const old = mk("Mercenario del Cuervo", ["Armadura de escamas"], { antigua: true });
  const eqv = consultaDeEstado(old.p, "equipo"); t(eqv === null || !/LA ARMADURA NO CUENTA/.test(eqv), "partida antigua: consultar_reglas equipo no las añade");
  t(/Armadura de escamas y escudo/.test(consultaDeEstado(m.p, "clase", "Mercenario") ?? ""), "consultar_reglas clase Mercenario (partida nueva): su armadura");
  const ber = consultaDeEstado(m.p, "clase", "Berserker de Ceniza") ?? ""; t(/Pieles de ceniza/.test(ber) && !/no puede entrar en furia con una armadura/.test(ber), "clase Berserker (nueva): habla de sus pieles y quita la regla antigua de la furia");
  t(/Cicatrices/.test(consultaDeEstado(m.p, "clase", "Flagelante") ?? "") && /Imposición|imposición|Juramento/.test(consultaDeEstado(m.p, "clase", "Caballero Juramentado") ?? "") , "clase Flagelante y Caballero (nueva) añaden lo suyo");
  t(consultaDeEstado(old.p, "clase", "Berserker de Ceniza") === null, "partida antigua: la clase se sirve como siempre (consultarReglas)");
}
// ---------------------------------------------------------------- 7. botín y tiendas
{
  const nueva = nuevaPartida(); normalizarPartida(nueva); const vieja = nuevaPartida(); delete vieja.reglas_armadura;
  let esp = 0; for (let i = 0; i < 400; i++) { const o = generarUno(nueva, "compra", "armadura", "normal"); if (ARMADURAS_ESPECIALES.some((a) => o.nombre.startsWith(a.nombre))) esp++; }
  t(esp > 20 && esp < 300, "partida nueva: las tiendas venden armaduras especiales (también entre las demás)", String(esp));
  let espV = 0; for (let i = 0; i < 400; i++) { const o = generarUno(vieja, "compra", "armadura", "normal"); if (ARMADURAS_ESPECIALES.some((a) => o.nombre.startsWith(a.nombre))) espV++; }
  t(espV === 0, "partida antigua: el reparto del botín no cambia (ninguna armadura especial)");
  let rara = 0; for (let i = 0; i < 600; i++) { if (generarUno(nueva, "saqueo", "armadura", "normal").nombre.startsWith("Cilicio de Haema")) rara++; } t(rara === 0, "la pieza rara (cilicio) no sale de un saqueo común");
  let raraH = 0; for (let i = 0; i < 600; i++) { if (generarUno(nueva, "hallazgo", "armadura", "normal").nombre.startsWith("Cilicio de Haema")) raraH++; } t(raraH > 0, "…pero sí en un hallazgo");
  const o = generarUno(nueva, "compra", "armadura", "normal"); void o;
}
// ---------------------------------------------------------------- 8. prompt fijo
{ const n = sistemaWeb().length; t(n <= 67600 && n <= 59346 + 150, `el prompt fijo no crece más de 150 caracteres (59.346 → ${n}; tope 67.600)`, String(n)); }
console.log(`${ok} ok, ${mal} fallas`);
