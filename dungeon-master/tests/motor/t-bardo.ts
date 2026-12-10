// Cantor de Pira (Bardo; docs/BARDO.md): clase mínima (paso 1: ficha, +1 CAR, tope 22, Draconiano, armas ligeras, instrumentos, prompt).
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { CLASES, RAZAS } from "../../src/mundo.ts";
import { COMPETENCIAS_CLASE } from "../../src/pruebas.ts";
import { ESTILO_CLASE } from "../../src/combate.ts";
import { CON_ATAQUE_ADICIONAL } from "../../src/rasgos.ts";
import { RASGOS_NIVEL } from "../../src/progresion.ts";
import { propiedades } from "../../src/manos.ts";
import { BASES } from "../../src/equipo.ts";
import { TESORO } from "../../src/tesoro.ts";
import { tomarDote } from "../../src/dotes.ts";
import { finales, validarFicha, DATOS_FORMULARIO, textoFicha, type DatosFicha } from "../../src/formulario.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
import { INSTRUMENTOS, TOPE_CAR_CANTOR, periciasDe, maxPericias } from "../../src/bardo_base.ts";
import { tienePericia } from "../../src/pruebas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const lanza = (f: () => any): string => { try { const r = f(); return typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const CAN = "Cantor de Pira";
const ATRS = { fue: 10, des: 14, con: 12, int: 10, sab: 12, car: 17 };
function mk(o: { raza?: string; nivel?: number; inventario?: string[]; car?: number } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  const r = lanza(() => E("guardar_personaje", { don_arcano: false, nombre: "Lira", jugador: "Ana", raza: o.raza ?? "Humano del Faro", clase: CAN, nivel: o.nivel ?? 1, pv_max: 20, ca: 13, atributos: { ...ATRS, car: o.car ?? 17 }, inventario: o.inventario ?? ["Armadura de cuero", "Espada corta", "Flauta de hueso"], dote: "lengua_de_plata", opcion_dote: "persuasion" }));
  return { p, E, r, v: () => p.personajes.Lira as any };
}
const ficha = (o: Partial<DatosFicha> = {}): DatosFicha => ({ nombre: "Lira", jugador: "Ana", genero: "Femenino", raza: "Elfo Marchito", clase: CAN, veterania: "curtido", personalidad: ["sereno"], base: { fue: 8, des: 14, con: 13, int: 10, sab: 12, car: 15 }, metodo: "estandar", tipo: "", linaje: "", trasfondo: "Cantaba junto a las piras de la Marca Hueca.", extra: "", instrumento: "Zanfona", pericias: ["persuasion", "engano"], ...o });

// ---- 1. La clase existe con sus datos
{
  const c = CLASES.find((x) => x.nombre === CAN)!;
  t(!!c && c.base === "Bardo" && c.dadoGolpe === 8 && c.principal === "CAR y DES" && c.salvaciones === "DES, CAR", "clase Cantor de Pira: Bardo, d8, CAR y DES, salvaciones DES y CAR");
  t(c.bonoAtributo?.car === 1, "+1 CAR de clase en los datos");
  t(/Armadura de cuero/.test(c.equipo) && !/escudo|mallas|placas/i.test(c.equipo), "equipo inicial: cuero y sin escudo ni armadura pesada", c.equipo);
  t(/Instrumento de oficio/.test(c.rasgos.join(" ")) && c.rasgos.length >= 4, "rasgos explicados en la clase");
  t((COMPETENCIAS_CLASE[CAN] ?? []).length === 7 && ["persuasion", "engano", "percepcion", "sigilo", "interpretacion"].every((h) => COMPETENCIAS_CLASE[CAN].includes(h)), "7 habilidades competentes de oficio");
  t(!CON_ATAQUE_ADICIONAL.has(CAN), "sin Ataque adicional");
  t(Object.values(ESTILO_CLASE[CAN]).slice(0, 4).every((x) => x === 0), "estilo de combate neutro");
  t(!!RASGOS_NIVEL[CAN], "tiene rasgos por nivel");
  t(RAZAS.length > 0 && !!RASGOS_NIVEL[CAN]?.[nvl(2)], "Canto de 3 usos en el nivel 4 (nvl 2)");
}

// ---- 2. +1 CAR de clase, tope 22
{
  const f = ficha(); const fin = finales(f); const sin = finales(ficha({ clase: "Mercenario del Cuervo" }));
  t(fin.car === sin.car + 1 && fin.des === sin.des, "el formulario suma +1 CAR de clase (y solo CAR)", `${fin.car} vs ${sin.car}`);
  t(DATOS_FORMULARIO.clases.find((c) => c.nombre === CAN)!.valores.car === 1 && DATOS_FORMULARIO.clases.find((c) => c.nombre === "Hechicero")!.valores.car === 0, "los datos del formulario llevan el bono de clase");
  t(/\+1 CAR del Cantor/.test(textoFicha(f)) && /CAR 16 \(\+3\)/.test(textoFicha(f)), "el mensaje al DM dice que el +1 CAR ya está sumado", textoFicha(f).split("\n").find((l) => /Atributos/.test(l)));
  t(validarFicha(f).length === 0, "una ficha de Cantor es válida");
  const m = mk({ car: 21 });
  t(m.v().atributos.car === 22, "CAR 21 + la dote gratis del Humano (+1 CAR) llega a 22 (el tope del Cantor)");
  const n = mk({ car: 20 });
  t(n.v().atributos.car === 21 && TOPE_CAR_CANTOR === 22, "CAR 20 + dote: pasa del 20 de los demás (21)");
  n.v().dotes = []; n.v().atributos.car = 22; n.v().nivel = 4;
  const d2 = lanza(() => tomarDote(n.v(), "lengua_de_plata", "persuasion"));
  t(n.v().atributos.car === 22 && !/CAR \+1/.test(d2), "una dote con +1 CAR no pasa de 22", d2.slice(0, 70));
  const otro = nuevaPartida(); normalizarPartida(otro);
  ejecutar("guardar_personaje", { don_arcano: false, nombre: "Rex", jugador: "Rex", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 4, pv_max: 30, ca: 15, atributos: { ...ATRS, car: 20 }, inventario: [], dote: "lengua_de_plata", opcion_dote: "persuasion" }, otro);
  t((otro.personajes.Rex as any).atributos.car === 20, "las demás clases siguen con tope 20");
}

// ---- 3. Draconiano: no puede ser Cantor
{
  const e = validarFicha(ficha({ raza: "Draconiano de Hollín" }));
  t(e.some((x) => /no puede ser Cantor de Pira/.test(x) && /magia arcana/.test(x)), "el formulario rechaza Draconiano + Cantor con mensaje claro", e.join(" | ").slice(0, 100));
  t(!validarFicha(ficha({ raza: "Humano del Faro", dote: "lengua_de_plata", opcion_dote: "persuasion", base: { fue: 8, des: 14, con: 13, int: 10, sab: 12, car: 15 } })).some((x) => /Cantor/.test(x)), "otras razas sí pueden");
  const m = mk({ raza: "Draconiano de Hollín" });
  t(/no puede ser Cantor de Pira/.test(m.r) && !m.p.personajes.Lira, "guardar_personaje lo rechaza y no crea la ficha", m.r.slice(0, 90));
  t(/Elige otra clase/.test(m.r), "el mensaje dice qué hacer");
  const ok1 = mk();
  t(!!ok1.v(), "un Humano del Faro Cantor se guarda", ok1.r.slice(0, 60));
}

// ---- 4. Armas muy ligeras, instrumentos
{
  for (const a of ["daga", "espada corta", "sable de abordaje", "kunai", "honda"]) t(propiedades(a)?.ligera === true, `${a}: arma ligera`);
  t(propiedades("Honda")?.municion === true && !propiedades("honda")?.dosManos, "la honda es de munición y de una mano");
  t(propiedades("estoque")?.ligera !== true && propiedades("ballesta ligera")?.ligera !== true, "estoque y ballesta no son ligeras (fuera de la clase)");
  const h = BASES.find((b) => b.nombre === "Honda");
  t(!!h && h.clase === "arma" && /1d4 contundente/.test(h.detalle) && h.precio === 1, "la honda está en el catálogo de armas", h?.detalle);
  const ins = INSTRUMENTOS.map((n) => TESORO.find((x) => x.nombre === n));
  t(INSTRUMENTOS.length === 6 && ins.every((x) => !!x && x.categoria === "herramienta" && (x.uso ?? "").length <= 120), "6 instrumentos en el tesoro, categoría herramienta", INSTRUMENTOS.join(","));
  const m = mk({ inventario: ["Armadura de cuero", "Zanfona"] });
  t(/Aprendiz de mucho · instrumento: Zanfona/.test(fichaTexto(m.v())), "la ficha enseña el instrumento", fichaTexto(m.v()).split("\n").find((l) => /🎵/.test(l)));
  const s = mk({ inventario: ["Armadura de cuero"] });
  t(/sin instrumento/.test(fichaTexto(s.v())), "sin instrumento lo dice");
}

// ---- 5. Prompt
{
  const completo = sistemaWeb(), tipico = sistemaWeb(["Mercenario del Cuervo"]), conCantor = sistemaWeb([CAN]);
  t(completo.length <= 67600, "prompt fijo ≤ 67.600", String(completo.length));
  t(/- Cantor de Pira \(Bardo, d8, CAR y DES\)/.test(completo), "la lista corta de clases lo nombra");
  t(!completo.includes("Inspiración (usar_recurso") && /consultar_reglas \{tema: "clase", nombre: "Cantor de Pira"\}/.test(completo), "sin mesa conocida va solo una línea de la clase");
  t(conCantor.includes("## Cantor de Pira (juglar de las piras del rito de sal y fuego") && !tipico.includes("juglar de las piras del rito"), "con un Cantor en la mesa va su regla; sin él, no");
  t(/Cantor de Pira/.test(tipico) && /no están en la mesa/.test(tipico), "sin Cantor aparece entre las clases ausentes (consultable)");
  t(consultarReglas("clase", "Cantor de Pira").includes("Draconiano de Hollín: no puede ser Cantor"), "consultar_reglas clase devuelve la regla");
  t(tipico.length <= 49880, "el prompt típico sigue bajo el umbral", String(tipico.length));
}

// ---- 5b. Formulario: instrumento y pericias (paso 3)
{
  t(validarFicha(ficha({ instrumento: undefined })).some((x) => /elige su instrumento/.test(x)), "sin instrumento el formulario no valida");
  t(validarFicha(ficha({ instrumento: "Kazoo" })).some((x) => /elige su instrumento/.test(x)), "un instrumento fuera de la lista no valida");
  for (const pericias of [[], ["persuasion"], ["persuasion", "persuasion"], ["persuasion", "atletismo"], ["persuasion", "engano", "sigilo"], undefined]) t(validarFicha(ficha({ pericias })).some((x) => /dos habilidades distintas/.test(x)), `pericias inválidas (${JSON.stringify(pericias)}) no validan`);
  t(validarFicha(ficha({ pericias: ["interpretacion", "historia"] })).length === 0 && validarFicha(ficha()).length === 0, "dos pericias distintas de oficio sí valen");
  const otra = validarFicha({ ...ficha({ clase: "Mercenario del Cuervo", instrumento: undefined, pericias: undefined }) });
  t(!otra.some((x) => /instrumento|Pericia/.test(x)), "otras clases no piden instrumento ni pericias");
  const tx = textoFicha(ficha({ instrumento: "Arpa de tripa", pericias: ["percepcion", "sigilo"] }));
  t(/Instrumento: Arpa de tripa/.test(tx) && /Pericias: Percepción y Sigilo/.test(tx) && /pericias: \[«percepcion», «sigilo»\]/.test(tx), "el mensaje al DM lleva instrumento y pericias con el modo de guardarlas", tx.split("\n").find((l) => /Instrumento/.test(l))?.slice(0, 100));
  t(!/Instrumento:/.test(textoFicha(ficha({ clase: "Mercenario del Cuervo" }))), "el de otras clases no lo lleva");
  t(DATOS_FORMULARIO.cantor.instrumentos.length === 6 && DATOS_FORMULARIO.cantor.pericias.length === 7 && DATOS_FORMULARIO.cantor.periciasPorDefecto.join() === "persuasion,engano", "los datos del formulario ofrecen 6 instrumentos y 7 pericias");
  t(/\+1 CAR de clase/.test(DATOS_FORMULARIO.clases.find((c) => c.nombre === CAN)!.nota) && DATOS_FORMULARIO.clases.find((c) => c.nombre === "Hechicero")!.nota === "", "la ayuda de la clase (nota) dice +1 CAR; las otras clases no tienen nota");
}

// ---- 6. Pericia y Aprendiz de mucho (paso 2)
{
  const prueba = (m: any, hab: string, extra: object = {}) => { iniciarRegistroDados([{ caras: 20, valor: 10 }, { caras: 20, valor: 10 }]); // dos dados: la Lengua de plata del Humano da ventaja en Persuasión
   const r = lanza(() => m.E("prueba", { quien: "Lira", habilidad: hab, cd: 15, motivo: "una prueba", ...extra })); liberarDados(); return r; };
  const m = mk(); // nivel 1, CAR 17+1 (dote) = 18 (+4), competencia +2
  const car = m.v().atributos.car, mc = Math.floor((car - 10) / 2);
  t(periciasDe(m.v()).join() === "persuasion,engano" && tienePericia(m.v(), "persuasion") && !tienePericia(m.v(), "percepcion"), "por defecto: Pericia en Persuasión y Engaño", periciasDe(m.v()).join());
  const a = prueba(m, "persuasion");
  t(new RegExp(`CAR \\+${mc}, competencia \\+4 \\(pericia\\)`).test(a) && new RegExp(`${10 + mc + 4}`).test(a), "Persuasión con Pericia: competencia doble (+4)", a.slice(0, 120));
  const b = prueba(m, "interpretacion");
  t(/competencia \+2(?! \()/.test(b) && !/pericia/.test(b), "Interpretación (competente, sin Pericia): competencia +2", b.slice(0, 110));
  const c = prueba(m, "atletismo");
  t(/competencia \+1 \(aprendiz de mucho\)/.test(c) && !/sin competencia/.test(c), "Atletismo (sin competencia): Aprendiz de mucho +1 (la mitad de +2)", c.slice(0, 120));
  m.v().nivel = 5; const d = prueba(m, "atletismo");
  t(/competencia \+1 \(aprendiz/.test(d), "nivel 5 (competencia +3): la mitad redondeando abajo = +1", d.slice(0, 100));
  m.v().nivel = 9; const e9 = prueba(m, "atletismo");
  t(/competencia \+2 \(aprendiz/.test(e9), "nivel 9 (competencia +4): +2", e9.slice(0, 100));
  const s = lanza(() => { iniciarRegistroDados([{ caras: 20, valor: 10 }]); const r = m.E("prueba", { quien: "Lira", atributo: "fue", tipo: "salvacion", cd: 12, motivo: "un empujón" }); liberarDados(); return r; });
  t(!/aprendiz/.test(s), "Aprendiz de mucho no se aplica a las salvaciones", s.slice(0, 90));
  const sa = lanza(() => { iniciarRegistroDados([{ caras: 20, valor: 10 }]); const r = m.E("prueba", { quien: "Lira", atributo: "fue", cd: 12, motivo: "fuerza bruta" }); liberarDados(); return r; });
  t(!/aprendiz/.test(sa), "ni a las pruebas de característica sin habilidad", sa.slice(0, 90));
  const otro = nuevaPartida(); normalizarPartida(otro);
  ejecutar("guardar_personaje", { don_arcano: false, nombre: "Rex", jugador: "Rex", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 30, ca: 15, atributos: ATRS, inventario: [], dote: "lengua_de_plata", opcion_dote: "persuasion" }, otro);
  iniciarRegistroDados([{ caras: 20, valor: 10 }]); const rx = lanza(() => ejecutar("prueba", { quien: "Rex", habilidad: "sigilo", cd: 12, motivo: "sigilo" }, otro)); liberarDados();
  t(/sin competencia/.test(rx) && !/aprendiz/.test(rx), "otras clases: sin competencia, sin Aprendiz", rx.slice(0, 100));
  t(tienePericia({ clase: "Barbero-Cirujano", nivel: 1 } as any, "medicina") && !tienePericia({ clase: "Barbero-Cirujano", nivel: 1 } as any, "persuasion") && !tienePericia({ clase: "Mercenario del Cuervo", nivel: 1 } as any, "persuasion"), "el Barbero conserva su Pericia en Medicina (migrada); otras clases no la tienen");
  // elegir pericias
  const x = mk({ nivel: 1 }); x.E("modificar_personaje", { nombre: "Lira", pericias: ["interpretacion", "perspicacia"] });
  t(periciasDe(x.v()).join() === "interpretacion,perspicacia" && tienePericia(x.v(), "interpretacion") && !tienePericia(x.v(), "persuasion"), "modificar_personaje {pericias} elige las dos", periciasDe(x.v()).join());
  t(/competencia \+4 \(pericia\)/.test(prueba(x, "interpretacion")) && /competencia \+2(?! \()/.test(prueba(x, "persuasion")), "la Pericia elegida cuenta doble y la no elegida, simple");
  t(/no repitas|como mucho/.test(lanza(() => x.E("modificar_personaje", { nombre: "Lira", pericias: ["persuasion", "engano", "sigilo"] }))), "a nivel 1, máximo 2 pericias");
  t(/no repitas/i.test(lanza(() => x.E("modificar_personaje", { nombre: "Lira", pericias: ["sigilo", "sigilo"] }))), "no se repiten");
  x.v().nivel = 7; // nvl(5)
  t(maxPericias(7) === 4 && maxPericias(6) === 2 && periciasDe(x.v()).join() === "interpretacion,perspicacia,percepcion,sigilo", "desde el nivel 7: 4 pericias (se completan con Percepción y Sigilo)", periciasDe(x.v()).join());
  const y = mk(); const cr = lanza(() => y.E("guardar_personaje", { don_arcano: false, nombre: "Zeta", jugador: "Zeta", raza: "Humano del Faro", clase: CAN, nivel: 1, pv_max: 20, ca: 13, atributos: ATRS, inventario: [], pericias: ["sigilo", "historia"], dote: "lengua_de_plata", opcion_dote: "persuasion" }));
  t(periciasDe(y.p.personajes.Zeta as any).join() === "sigilo,historia", "guardar_personaje {pericias} las guarda", periciasDe(y.p.personajes.Zeta as any).join() + cr.slice(0, 30));
  t(/Solo el Cantor/.test(lanza(() => y.E("guardar_personaje", { don_arcano: false, nombre: "Zorro", jugador: "Zorro", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 13, atributos: ATRS, inventario: [], pericias: ["sigilo"], dote: "lengua_de_plata", opcion_dote: "persuasion" }))), "otra clase no puede elegir pericias");
  y.E("guardar_personaje", { don_arcano: false, nombre: "Zeta", jugador: "Zeta", raza: "Humano del Faro", clase: CAN, nivel: 1, pv_max: 20, ca: 13, atributos: ATRS, inventario: [] });
  t(periciasDe(y.p.personajes.Zeta as any).join() === "sigilo,historia", "volver a guardar la ficha conserva las pericias");
  t(/Pericia: Persuasión, Engaño · Aprendiz de mucho/.test(fichaTexto(mk().v())), "la ficha enseña la Pericia y Aprendiz de mucho", fichaTexto(m.v()).split("\n").find((l) => /🎵/.test(l)));
  t(/Pericia \(competencia doble\)/.test(consultarReglas("clase", "Cantor de Pira")), "la regla de la clase explica la Pericia");
}

console.log(`${ok} ok, ${mal} fallas`);
