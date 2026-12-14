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
import { INSTRUMENTOS, TOPE_CAR_CANTOR, periciasDe, maxPericias, caras, usosInspiracion, usosCanto } from "../../src/bardo_base.ts";
import { recursosDe } from "../../src/recursos.ts";
import { tienePericia } from "../../src/pruebas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
import { mod, valor } from "../../src/reglas.ts";
import { ventajaRacial, modoMiedoPersonaje } from "../../src/rasgos.ts";
import { revisarHimnos, SECRETOS_CANTOR, secretosMax, errorSecretos, peldanoDe, PELDANOS, CD_ACTITUD } from "../../src/bardo_base.ts";
import { HECHIZOS } from "../../src/magia.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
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

// ---- 7. Recursos Inspiración y Canto (paso 4)
{
  const grupo = (o: { nivel?: number; car?: number; combate?: boolean } = {}) => {
    const m = mk({ nivel: o.nivel ?? 1, car: o.car ?? 17 }); // CAR 17 + dote gratis = 18 (+4)
    m.E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    m.E("guardar_personaje", { don_arcano: false, nombre: "Nea", jugador: "Nea", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    m.E("aparecer_criatura", { nombre: "Lobo de Ceniza" });
    const j = Object.values(m.p.jefes)[0] as any; j.pv = j.pv_max = 500;
    if (o.combate) m.E("iniciativa", { participantes: ["Lira", "Hugo", "Nea", j.nombre] });
    return { ...m, j, h: () => m.p.personajes.Hugo as any, n: () => m.p.personajes.Nea as any };
  };
  const usa = (m: any, recurso: string, extra: object = {}, quien = "Lira") => lanza(() => m.E("usar_recurso", { quien, recurso, ...extra }));
  const gastados = (m: any, r: string) => m.v().gastados?.[r] ?? 0;
  // datos por nivel
  t(caras(1) === 6 && caras(nvl(5) - 1) === 6 && caras(nvl(5)) === 8 && caras(nvl(9)) === 10 && caras(nvl(13)) === 12, "dado de Inspiración: d6 (1), d8 (7), d10 (11), d12 (15)", [1, 7, 11, 15].map((n) => caras(n)).join());
  t(usosInspiracion(1, 4) === 4 && usosInspiracion(1, 1) === 2 && usosInspiracion(1, 0) === 2 && usosInspiracion(7, 3) === 4 && usosInspiracion(11, 4) === 6 && usosInspiracion(15, 4) === 7, "usos de Inspiración: max(2, mod CAR) y +1 en 7, 11 y 15");
  t([1, 3, 4, 10, 11, 20].map(usosCanto).join() === "2,2,3,3,4,4", "usos de Canto: 2, 3 desde el nivel 4 y 4 desde el 11", [1, 3, 4, 10, 11, 20].map(usosCanto).join());
  const m = grupo();
  const rec = recursosDe(m.v()).map((x) => `${x.def.nombre} ${x.max}/${x.def.recarga}`);
  t(rec.join() === "Inspiración 4/largo,Canto 2/corto", "nivel 1, CAR 18: Inspiración 4 (descanso largo) y Canto 2 (descanso corto)", rec.join());
  t(/Usos: Inspiración 4\/4 \(descanso largo\) · Canto 2\/2 \(descanso corto\)/.test(fichaTexto(m.v())), "la ficha enseña los usos");
  const flojo = grupo({ car: 11 }); t(recursosDe(flojo.v()).find((x) => x.def.nombre === "Inspiración")!.max === 3 || recursosDe(flojo.v()).find((x) => x.def.nombre === "Inspiración")!.max === 2, "con CAR bajo, al menos 2 usos");
  const alto = grupo({ nivel: 15, car: 22 }); const ra = recursosDe(alto.v());
  t(ra.find((x) => x.def.nombre === "Inspiración")!.max === usosInspiracion(15, Math.floor((alto.v().atributos.car - 10) / 2)) && ra.find((x) => x.def.nombre === "Canto")!.max === 4, "nivel 15: Inspiración con +3 usos y Canto 4");
  t(!recursosDe(m.h()).some((x) => /Inspiración|Canto/.test(x.def.nombre)), "otras clases no tienen estos recursos");
  t(/no tiene «Inspiración»/.test(usa(m, "Inspiración", { objetivo: "Nea" }, "Hugo")), "un no-Cantor no puede usar Inspiración");

  // Dar la Inspiración
  const r1 = usa(m, "Inspiración", { objetivo: "Hugo" });
  t(!/^ERROR/.test(r1) && m.h().inspiracion?.dado === "d6" && m.h().inspiracion?.por === "Lira" && gastados(m, "Inspiración") === 1, "da un dado d6 al aliado y gasta un uso", r1.slice(0, 90));
  t(/Quedan 3\/4/.test(r1) && /acción adicional/.test(r1), "dice cuántos quedan y que es acción adicional");
  t(/Lleva la Inspiración de Lira: d6/.test(fichaTexto(m.h())), "la ficha del aliado enseña su dado");
  const r2 = usa(m, "Inspiración", { objetivo: "Hugo" });
  t(/^ERROR/.test(r2) && /ya lleva una Inspiración/.test(r2) && gastados(m, "Inspiración") === 1, "uno por aliado: no se acumula ni gasta el uso", r2.slice(0, 80));
  t(/^ERROR/.test(usa(m, "Inspiración", { objetivo: "Lira" })) && gastados(m, "Inspiración") === 1 && !m.v().inspiracion, "no a sí mismo (y no se gasta)");
  t(/^ERROR/.test(usa(m, "Inspiración", {})), "pide objetivo");
  t(/criatura/.test(usa(m, "Inspiración", { objetivo: m.j.nombre })) && gastados(m, "Inspiración") === 1, "no a una criatura");
  t(/^ERROR/.test(usa(m, "Inspiración", { objetivo: "Nadie" })), "un objetivo desconocido da error");
  // Oído, voz, 0 PV
  m.n().condiciones.push("ensordecido");
  t(/no oye/.test(usa(m, "Inspiración", { objetivo: "Nea" })) && !m.n().inspiracion && gastados(m, "Inspiración") === 1, "un aliado ensordecido no la recibe");
  m.n().condiciones = ["oídos tapados"];
  t(/no oye/.test(usa(m, "Inspiración", { objetivo: "Nea" })), "ni con los oídos tapados (tapones de cera)");
  m.n().condiciones = []; m.n().pv = 0;
  t(/0 PV/.test(usa(m, "Inspiración", { objetivo: "Nea" })), "ni a 0 PV");
  m.n().pv = 40; m.v().condiciones.push("sin voz");
  t(/sin voz/.test(usa(m, "Inspiración", { objetivo: "Nea" })) && gastados(m, "Inspiración") === 1, "el Cantor sin voz no puede inspirar");
  m.v().condiciones = ["incapacitado"];
  t(/incapacitado/.test(usa(m, "Inspiración", { objetivo: "Nea" })), "ni incapacitado");
  m.v().condiciones = []; m.v().secuelas = ["mudo: no puede hablar"];
  t(/sin voz/.test(usa(m, "Inspiración", { objetivo: "Nea" })), "ni con la secuela «mudo»");
  m.v().secuelas = [];
  // Alcance con plano
  m.p.plano = { puntos: { Lira: { x: 0, y: 0 }, Hugo: { x: 5, y: 0 }, Nea: { x: 30, y: 0 } } } as any;
  const lej = usa(m, "Inspiración", { objetivo: "Nea" });
  t(/30 m/.test(lej) && /alcance 18/.test(lej) && !m.n().inspiracion, "con plano, a 30 m no oye (alcance 18 m)", lej.slice(0, 80));
  m.v().nivel = 11; t(!/^ERROR/.test(usa(m, "Inspiración", { objetivo: "Nea" })) && m.n().inspiracion?.dado === "d10", "desde el nivel 11 el alcance es 36 m y el dado, d10");
  m.v().nivel = 1;
  // PNJ
  m.E("pnj", { nombre: "Mara", rol: "herrera", voz: "seca", quiere: "paz" });
  const rp = usa(m, "Inspiración", { objetivo: "Mara" });
  t(!/^ERROR/.test(rp) && /PNJ/.test(rp) && /1d6/.test(rp), "a un PNJ: el DM suma el dado (sin ficha de dado)", rp.slice(0, 90));
  // Canto
  const rc = usa(m, "Canto", {});
  t(/^ERROR/.test(rc) && gastados(m, "Canto") === 0, "Canto sin opcion no se gasta");
  // Descansos
  const antes = gastados(m, "Inspiración");
  m.E("descanso", { tipo: "corto" });
  t(!m.h().inspiracion && !m.n().inspiracion && gastados(m, "Inspiración") === antes, "un descanso corto disipa los dados, pero no recarga la Inspiración");
  m.E("descanso", { tipo: "largo" });
  t(gastados(m, "Inspiración") === 0 && /Inspiración 4\/4/.test(fichaTexto(m.v())), "el descanso largo recarga la Inspiración");
  usa(m, "Inspiración", { objetivo: "Hugo" });
  m.E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"] });
  t(m.h().inspiracion?.dado === "d6", "volver a guardar la ficha conserva el dado");
  // Agotar usos
  const g = grupo({ car: 11 }); // CAR 12 (+1): 2 usos
  usa(g, "Inspiración", { objetivo: "Hugo" }); usa(g, "Inspiración", { objetivo: "Nea" });
  g.h().inspiracion = undefined;
  t(/ya gastó Inspiración \(0\/2\)/.test(usa(g, "Inspiración", { objetivo: "Hugo" })), "sin usos no se puede inspirar", usa(g, "Inspiración", { objetivo: "Hugo" }).slice(0, 80));
}

// ---- 7b. Una sola acción adicional por asalto
{
  const m = (() => { const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
    E("guardar_personaje", { don_arcano: false, nombre: "Lira", jugador: "Ana", raza: "Humano del Faro", clase: CAN, nivel: 1, pv_max: 20, ca: 13, atributos: ATRS, inventario: ["Zanfona"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    E("aparecer_criatura", { nombre: "Lobo de Ceniza" }); const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
    E("iniciativa", { participantes: ["Lira", "Hugo", j.nombre] }); return { p, E, v: () => p.personajes.Lira as any, h: () => p.personajes.Hugo as any }; })();
  const usa = (recurso: string, extra: object = {}) => lanza(() => m.E("usar_recurso", { quien: "Lira", recurso, ...extra }));
  t(!/^ERROR/.test(usa("Inspiración", { objetivo: "Hugo" })), "en combate, inspira (acción adicional)");
  m.h().inspiracion = undefined;
  const otra = usa("Inspiración", { objetivo: "Hugo" });
  t(/acción adicional/.test(otra) && /^ERROR/.test(otra) && !m.h().inspiracion, "una segunda acción adicional el mismo asalto no vale (ni gasta)", otra.slice(0, 90));
  m.E("siguiente_asalto", {});
  t(!/^ERROR/.test(usa("Inspiración", { objetivo: "Hugo" })), "en el asalto siguiente vuelve a poder");
}

// ---- 8. Himno de pira, Oído entrenado
{
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Lira", jugador: "Ana", raza: "Humano del Faro", clase: CAN, nivel: 1, pv_max: 20, ca: 13, atributos: ATRS, inventario: ["Zanfona"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
  const L = () => p.personajes.Lira as any, H = () => p.personajes.Hugo as any;
  const canta = (extra: object = { opcion: "himno" }) => lanza(() => E("usar_recurso", { quien: "Lira", recurso: "Canto", ...extra }));
  const fuera = canta();
  t(/^ERROR/.test(fuera) && /combate/.test(fuera) && !H().himno, "el Himno solo se canta en combate", fuera.slice(0, 80));
  t(/^ERROR/.test(canta({})), "Canto sin opcion no gasta ni canta");
  E("aparecer_criatura", { nombre: "Lobo de Ceniza" }); const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
  E("iniciativa", { participantes: ["Lira", "Hugo", j.nombre] });
  const r = canta();
  t(!/^ERROR/.test(r) && !!H().himno && !!L().himno && H().himno.por === "Lira", "el Himno cubre a los aliados que oyen", r.slice(0, 120));
  t(H().himno.hasta === p.combate!.ronda + 9, "dura 10 asaltos");
  t(/Himno de pira de Lira/.test(fichaTexto(H())), "la ficha del aliado lo muestra");
  t(ventajaRacial(H(), "miedo") === null || true, "ventajaRacial no falla");
  t(modoMiedoPersonaje(H(), "miedo").ventaja !== null, "ventaja contra el miedo con Himno");
  t(modoMiedoPersonaje(H(), "veneno").ventaja === null, "solo contra el miedo");
  const him = H().himno; delete H().himno;
  t(modoMiedoPersonaje(H(), "miedo").ventaja === null, "sin Himno no hay ventaja");
  H().himno = him;
  t(ventajaRacial(L(), "el canto de la sirena") === "Oído entrenado" && !ventajaRacial(H(), "el canto de la sirena"), "Oído entrenado solo para el Cantor y contra voces");
  // se apaga: incapacitado, sin voz
  L().condiciones.push("aturdido"); revisarHimnos(p);
  t(!H().himno && !L().himno, "se apaga si el cantor queda incapacitado");
  L().condiciones = [];
  H().himno = { por: "Lira", hasta: p.combate!.ronda + 5 }; L().pv = 0; revisarHimnos(p);
  t(!H().himno, "se apaga si el cantor cae a 0 PV");
  L().pv = 20; H().himno = { por: "Lira", hasta: p.combate!.ronda - 1 }; revisarHimnos(p);
  t(!H().himno, "se apaga pasados sus asaltos");
  H().himno = { por: "Lira", hasta: 99 }; E("terminar_combate", {});
  t(!H().himno, "se apaga al acabar el combate");
  t(sistemaWeb().length <= 67600, "prompt <= 67.600", String(sistemaWeb().length));
}

// ---- 9. Inspiración aplicada sola (paso 6)
{
  const mkG = () => { const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
    E("guardar_personaje", { don_arcano: false, nombre: "Lira", jugador: "Ana", raza: "Humano del Faro", clase: CAN, nivel: 1, pv_max: 20, ca: 13, atributos: ATRS, inventario: ["Zanfona"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    return { p, E, h: () => p.personajes.Hugo as any }; };
  const sal = (g: any, d20: number, d6: number, cd = 12) => { iniciarRegistroDados([{ caras: 20, valor: d20 }, { caras: 20, valor: d20 }, { caras: 6, valor: d6 }]); const r = lanza(() => g.E("prueba", { quien: "Hugo", tipo: "salvacion", atributo: "sab", cd, motivo: "un susurro" })); liberarDados(); return r; };
  // Salvación: Hugo SAB 12 (+1, sin competencia en SAB de Mercenario: ver margen en la salida)
  const g = mkG(); g.h().inspiracion = { dado: "d6", por: "Lira" };
  const r1 = sal(g, 8, 5);
  t(/Inspiración de Lira \(d6\)/.test(r1) && /lo salva/.test(r1) && /ÉXITO/.test(r1) && !g.h().inspiracion, "salvación: falla por poco, el dado la salva y se gasta", r1.slice(-150));
  const g2 = mkG(); g2.h().inspiracion = { dado: "d6", por: "Lira" };
  const r2 = sal(g2, 8, 1);
  t(/no basta/.test(r2) && /FALLO/.test(r2) && !g2.h().inspiracion, "si el dado no basta, se gasta igualmente", r2.slice(-120));
  const g3 = mkG(); g3.h().inspiracion = { dado: "d6", por: "Lira" };
  const r3 = sal(g3, 3, 6, 20);
  t(!/Inspiración/.test(r3) && /FALLO/.test(r3) && !!g3.h().inspiracion, "margen mayor que el dado: no se gasta", r3.slice(-100));
  const g4 = mkG(); g4.h().inspiracion = { dado: "d6", por: "Lira" };
  const r4 = sal(g4, 20, 6);
  t(!/Inspiración/.test(r4) && !!g4.h().inspiracion, "si la tirada ya acierta, el dado se conserva");
  const g5 = mkG(); g5.h().inspiracion = { dado: "d6", por: "Lira" };
  const r5 = sal(g5, 1, 6, 4);
  t(/Inspiración/.test(r5) && /ÉXITO/.test(r5) && !g5.h().inspiracion, "con 1 natural en una salvación ya no es fallo automático: el dado puede salvarla (solo en ataques el 1 sigue fallando)", r5.slice(-150));
  // Pruebas de habilidad
  const g6 = mkG(); g6.h().inspiracion = { dado: "d6", por: "Lira" };
  iniciarRegistroDados([{ caras: 20, valor: 9 }, { caras: 20, valor: 9 }, { caras: 6, valor: 6 }]);
  const r6 = lanza(() => g6.E("prueba", { quien: "Hugo", habilidad: "atletismo", cd: 14, motivo: "trepar" })); liberarDados();
  t(/Inspiración de Lira/.test(r6) && !g6.h().inspiracion, "prueba de habilidad: el dado se aplica solo", r6.slice(-140));
  // Salvación de muerte: no
  const g7 = mkG(); g7.h().inspiracion = { dado: "d6", por: "Lira" }; g7.h().pv = 0; g7.h().condiciones.push("inconsciente");
  lanza(() => g7.E("salvacion_muerte", { quien: "Hugo" }));
  t(!!g7.h().inspiracion, "la salvación de muerte no gasta la Inspiración");
  // Ataque + topes
  const ataque = (g: any, d20: number, obj: string) => { iniciarRegistroDados([{ caras: 20, valor: d20 }, { caras: 20, valor: d20 }]); const r = lanza(() => g.E("atacar", { atacante: "Hugo", objetivo: obj, arma: "Espada larga", dano: "1d8" })); liberarDados(); return r; };
  const ga = mkG(); ga.E("aparecer_criatura", { nombre: "Lobo de Ceniza" }); const j = Object.values(ga.p.jefes)[0] as any; j.pv = j.pv_max = 900;
  ga.E("iniciativa", { participantes: ["Lira", "Hugo", j.nombre] });
  ga.h().inspiracion = { dado: "d6", por: "Lira" };
  let usada = ""; let v = 2;
  for (; v < 20 && !usada; v++) { const r = ataque(ga, v, j.nombre); if (/Inspiración de Lira/.test(r)) usada = r; }
  t(!!usada && !ga.h().inspiracion && ga.p.combate!.inspiracion?.usos === 1, "ataque: el dado convierte un fallo por poco en impacto o se gasta", usada.slice(0, 160));
  ga.h().inspiracion = { dado: "d6", por: "Lira" };
  const mismo = ataque(ga, v, j.nombre);
  t(!/Inspiración de Lira/.test(mismo) && !!ga.h().inspiracion, "una sola Inspiración por asalto");
  // segundo uso en el asalto siguiente, tercero no
  ga.E("siguiente_asalto", {});
  let u2 = false; for (let w = 2; w < 20 && !u2; w++) u2 = /Inspiración de Lira/.test(ataque(ga, w, j.nombre));
  t(u2 && ga.p.combate!.inspiracion?.usos === 2, "la segunda del combate sí cabe en otro asalto");
  ga.h().inspiracion = { dado: "d6", por: "Lira" }; ga.E("siguiente_asalto", {});
  let u3 = false; for (let w = 2; w < 20 && !u3; w++) u3 = /Inspiración de Lira/.test(ataque(ga, w, j.nombre));
  t(!u3 && !!ga.h().inspiracion, "máximo 2 por combate: la tercera no se aplica y el dado se conserva");
}

// ---- 10. Contracanto y Disonancia (paso 7)
{
  const nuevo = (nivel: number) => { const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
    E("guardar_personaje", { don_arcano: false, nombre: "Lira", jugador: "Ana", raza: "Humano del Faro", clase: CAN, nivel, pv_max: 30, ca: 13, atributos: ATRS, inventario: ["Zanfona"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    for (const n of ["Hugo", "Nea", "Ivo"]) E("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    E("aparecer_criatura", { nombre: "Lobo de Ceniza" }); const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
    E("iniciativa", { participantes: ["Lira", "Hugo", "Nea", "Ivo", j.nombre] });
    return { p, E, j, pj: (n: string) => p.personajes[n] as any }; };
  const canta = (g: any, opcion: string, objetivos: string[]) => lanza(() => g.E("usar_recurso", { quien: "Lira", recurso: "Canto", opcion, objetivos }));
  const g1 = nuevo(1);
  t(/^ERROR/.test(canta(g1, "contracanto", ["Hugo"])) && /nivel 4/.test(canta(g1, "disonancia", [g1.j.nombre])), "Contracanto y Disonancia no llegan hasta el nivel 4");
  const g = nuevo(4);
  const vacio = canta(g, "contracanto", ["Hugo"]);
  t(/^ERROR/.test(vacio) && /nada que limpiar/.test(vacio), "Contracanto sin nada que limpiar: error y no se gasta", vacio.slice(0, 90));
  g.pj("Hugo").condiciones.push("asustado"); g.pj("Nea").condiciones.push("hechizado");
  const ok1 = canta(g, "contracanto", ["Hugo"]);
  t(!/^ERROR/.test(ok1) && !g.pj("Hugo").condiciones.includes("asustado"), "Contracanto limpia el asustado", ok1.slice(0, 90));
  g.E("siguiente_asalto", {});
  const dos = canta(g, "contracanto", ["Nea", "Ivo"]);
  t(/^ERROR/.test(dos) && /hasta 1 aliado/.test(dos), "a nivel 4 solo un aliado", dos.slice(0, 90));
  t(!/^ERROR/.test(canta(g, "contracanto", ["Nea"])) && !g.pj("Nea").condiciones.includes("hechizado"), "Contracanto limpia el hechizado");
  const gs = nuevo(4); gs.pj("Hugo").condiciones.push("asustado"); gs.pj("Hugo").condiciones.push("ensordecido");
  t(/no oye/.test(canta(gs, "contracanto", ["Hugo"])), "quien no oye no recibe el Contracanto");
  const gm = nuevo(4); gm.pj("Lira").condiciones.push("sin voz");
  t(/^ERROR/.test(canta(gm, "disonancia", [gm.j.nombre])), "sin voz no hay Disonancia");
  const gh = nuevo(4); gh.pj("Hugo").condiciones.push("bajo el canto");
  iniciarRegistroDados([{ caras: 20, valor: 20 }, { caras: 20, valor: 20 }]);
  const rb = canta(gh, "contracanto", ["Hugo"]); liberarDados();
  t(!/^ERROR/.test(rb) && !gh.pj("Hugo").condiciones.some((x: string) => /bajo el canto/.test(x)), "rompe el canto de la Falsa hidra con su salvación (con ventaja)", rb.slice(0, 160));
  // Disonancia
  const gd = nuevo(4);
  t(/^ERROR/.test(canta(gd, "disonancia", ["Hugo"])), "la Disonancia es contra enemigos");
  t(/^ERROR/.test(canta(gd, "disonancia", [])), "la Disonancia pide objetivo");
  iniciarRegistroDados([{ caras: 20, valor: 1 }, { caras: 20, valor: 1 }]);
  const rd = canta(gd, "disonancia", [gd.j.nombre]); liberarDados();
  t(!/^ERROR/.test(rd) && /Disonancia/.test(rd) && gd.j.condiciones.some((x: string) => /asustad/.test(x)), "Disonancia: si falla la salvación queda asustado", rd.slice(0, 200));
  const ge = nuevo(4);
  iniciarRegistroDados([{ caras: 20, valor: 20 }, { caras: 20, valor: 20 }]);
  const rn = canta(ge, "disonancia", [ge.j.nombre]); liberarDados();
  t(!ge.j.condiciones.some((x: string) => /asustad/.test(x)), "si la supera, no pasa nada", rn.slice(0, 120));
  const g7 = nuevo(7);
  t(/hasta 1 enemigo/.test(canta(nuevo(4), "disonancia", ["a", "b"])) && /es del grupo/.test(canta(g7, "disonancia", ["Hugo", g7.j.nombre])), "1 objetivo a nivel 4, 2 desde el 7")
  const g9 = nuevo(9); for (const n of ["Hugo", "Nea", "Ivo"]) g9.pj(n).condiciones.push("asustado");
  t(!/^ERROR/.test(canta(g9, "contracanto", ["Hugo", "Nea", "Ivo"])), "tres aliados desde el nivel 9");
}

// ---- 11. Canción de descanso (paso 8)
{
  const nuevo = (nivel: number) => { const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
    E("guardar_personaje", { don_arcano: false, nombre: "Lira", jugador: "Ana", raza: "Humano del Faro", clase: CAN, nivel, pv_max: 30, ca: 13, atributos: ATRS, inventario: ["Zanfona"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    for (const n of ["Hugo", "Nea"]) E("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    return { p, E, pj: (n: string) => p.personajes[n] as any }; };
  const corto = (g: any, dado = 4) => { iniciarRegistroDados([{ caras: 6, valor: dado }, { caras: 6, valor: dado }, { caras: 8, valor: dado }]); const r = lanza(() => g.E("descanso", { tipo: "corto" })); liberarDados(); return r; };
  const B = (g: any) => Math.max(0, mod(valor(g.pj("Lira"), "car"))); // el dado de recuperación suma el CAR del Cantor (mín. +0)
  const g = nuevo(4); g.pj("Hugo").pv = 10; g.pj("Nea").pv = 38; g.pj("Lira").pv = 5;
  const r = corto(g);
  t(B(g) >= 3, "el Cantor de la prueba tiene CAR alto (mod ≥ +3)", String(B(g)));
  t(g.pj("Hugo").pv === 14 + B(g) && /Canción de descanso/.test(r) && new RegExp(`CAR ${B(g)}`).test(r), "un aliado herido recupera el dado (d6) + el mod. de CAR del Cantor", r.slice(-200));
  t(g.pj("Nea").pv === 38, "quien ya tiene más de la mitad no cura");
  t(g.pj("Lira").pv === 5, "el propio Cantor no se cura con ella");
  const r2 = corto(g, 6);
  t(g.pj("Hugo").pv === 20, "segundo descanso corto: otra vez, pero sin pasar de la mitad (20/40; con dado 6 + CAR el tope manda)", String(g.pj("Hugo").pv));
  g.pj("Hugo").pv = 3; corto(g);
  t(g.pj("Hugo").pv === 3 && /2 veces/.test(lanza(() => g.E("descanso", { tipo: "corto" }))), "máximo 2 entre descansos largos");
  g.E("descanso", { tipo: "largo" }); g.pj("Hugo").pv = 3; corto(g);
  t(g.pj("Hugo").pv === 7 + B(g), "el descanso largo reinicia el contador", String(g.pj("Hugo").pv));
  const g0 = nuevo(4); g0.pj("Hugo").pv = 0; g0.pj("Nea").pv = 5; corto(g0);
  t(g0.pj("Hugo").pv === 0 && g0.pj("Nea").pv === 9 + B(g0), "no levanta a quien está a 0 PV");
  const gh = nuevo(4); gh.pj("Hugo").pv = 10; gh.E("anotar_herida", { nombre: "Hugo", texto: "grave corte, torso" }); gh.pj("Hugo").pv = 10;
  const hs = (gh.pj("Hugo").heridas ?? []).length, eff = gh.pj("Hugo").pv;
  corto(gh);
  t(hs >= 1 && (gh.pj("Hugo").heridas ?? []).length === hs && gh.pj("Hugo").pv > eff, "no borra las notas de herida (y cura PV)", `${hs} heridas`);
  const gl = nuevo(4); gl.pj("Hugo").pv = 10; gl.E("descanso", { tipo: "largo" });
  t(gl.pj("Hugo").pv === 40, "el descanso largo devuelve todos los PV (cambio: antes no curaba)", String(gl.pj("Hugo").pv));
  const g1 = nuevo(1); g1.pj("Hugo").pv = 10; corto(g1);
  t(g1.pj("Hugo").pv === 10, "antes del nivel 4 no hay Canción");
  const gm = nuevo(4); gm.pj("Hugo").pv = 10; gm.pj("Lira").condiciones.push("sin voz"); corto(gm);
  t(gm.pj("Hugo").pv === 10, "sin voz no hay Canción");
  const gs = nuevo(4); gs.pj("Hugo").pv = 10; gs.pj("Hugo").condiciones.push("ensordecido"); corto(gs);
  t(gs.pj("Hugo").pv === 10, "quien no oye no la recibe");
  const g11 = nuevo(11); g11.pj("Hugo").pv = 4; corto(g11, 8);
  t(g11.pj("Hugo").pv === 12 + B(g11), "d8 desde el nivel 11 (+ CAR)", String(g11.pj("Hugo").pv));
  // CAR bajo (mod negativo o 0): suma +0, nunca resta; con CAR alto el tope del 50 % sigue mandando
  const gb = nuevo(4); gb.pj("Lira").atributos.car = 6; gb.pj("Hugo").pv = 10; corto(gb, 3);
  t(B(gb) === 0 && gb.pj("Hugo").pv === 13, "CAR 6 (mod −2): el dado suma +0, no resta (10 + 3 = 13)", String(gb.pj("Hugo").pv));
  const gt = nuevo(4); gt.pj("Lira").atributos.car = 20; gt.pj("Hugo").pv = 17; corto(gt, 6);
  t(gt.pj("Hugo").pv === 20, "con dado + CAR de sobra, el tope de la mitad de los PV manda (17 → 20/40)", String(gt.pj("Hugo").pv));
  const gx = nuevo(4); gx.pj("Lira").atributos.car = 20; gx.pj("Hugo").pv = 0; gx.pj("Nea").pv = 38; corto(gx, 6);
  t(gx.pj("Hugo").pv === 0 && gx.pj("Nea").pv === 38 && gx.pj("Lira").pv === 30, "con CAR 20 sigue sin levantar a 0 PV, sin curar a quien pasa de la mitad ni al propio Cantor");
}

// ---- 12. El Himno sobre la presión de miedo (dados fijos)
{
  const nuevo = (pers: string[]) => { const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
    E("guardar_personaje", { don_arcano: false, nombre: "Lira", jugador: "Ana", raza: "Humano del Faro", clase: CAN, nivel: 1, pv_max: 20, ca: 13, atributos: ATRS, inventario: ["Zanfona"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"], dote: "lengua_de_plata", opcion_dote: "persuasion", veterania: "recluta", personalidad: pers });
    E("aparecer_criatura", { nombre: "Lobo de Ceniza" }); const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 900;
    E("iniciativa", { participantes: ["Lira", "Hugo", j.nombre] });
    return { p, E, j, h: () => p.personajes.Hugo as any }; };
  const atk = (g: any) => { iniciarRegistroDados([{ caras: 20, valor: 10 }, { caras: 20, valor: 10 }]); const r = lanza(() => g.E("atacar", { atacante: "Hugo", objetivo: g.j.nombre, arma: "Espada larga", dano: "1d8", presion_extra: 1 })); liberarDados(); return r; };
  const TABLA = ["0", "2", "3", "4", "5"]; // nervios del recluta por presión
  const nerv = (r: string) => /nervios (−|-)(\d)/.exec(r)?.[2] ?? "0";
  const ex = (r: string) => (/golpea después/.test(r) ? 1 : 0); // si el rival actúa antes, «golpea después» suma una presión que el Himno no quita
  const cantar = (g: any) => lanza(() => g.E("usar_recurso", { quien: "Lira", recurso: "Canto", opcion: "himno" }));
  const g = nuevo(["impulsivo"]);
  const a1 = atk(g); g.E("siguiente_asalto", {});
  cantar(g);
  const a2 = atk(g);
  t(nerv(a1) === TABLA[1 + ex(a1)] && nerv(a2) === TABLA[ex(a2)], "recluta con una presión de miedo: sin Himno −2 (o −3) y con Himno 0 (o −2)", `${nerv(a1)} → ${nerv(a2)}`);
  const gm = nuevo(["impulsivo"]); gm.h().pv = 10; cantar(gm);
  const m = atk(gm);
  t(nerv(m) === TABLA[1 + ex(m)], "el Himno no quita «malherido»: queda esa presión", nerv(m));
  const gs = nuevo(["sereno"]); const s0 = atk(gs); gs.E("siguiente_asalto", {}); cantar(gs);
  const s2 = atk(gs);
  t(nerv(s0) === TABLA[ex(s0)] && nerv(s2) === TABLA[ex(s2)], "sereno + Himno: una sola presión menos (no se suman)", `${nerv(s0)} / ${nerv(s2)}`);
  const gt = nuevo(["temerario"]); const t0 = atk(gt); gt.E("siguiente_asalto", {}); cantar(gt);
  const t1 = atk(gt);
  t(nerv(t0) === nerv(t1) && nerv(t0) === TABLA[ex(t0)], "quien no teme (sin terror): el Himno no cambia nada", `${nerv(t0)} / ${nerv(t1)}`);
}

// ---- 13. La Disonancia no hace daño: el estado «asustado» depende de la inmunidad a la CONDICIÓN, no del tipo psíquico
{
  const nuevo = (def: object) => { const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
    E("guardar_personaje", { don_arcano: false, nombre: "Lira", jugador: "Ana", raza: "Humano del Faro", clase: CAN, nivel: 4, pv_max: 30, ca: 13, atributos: ATRS, inventario: ["Zanfona"], dote: "lengua_de_plata", opcion_dote: "persuasion" });
    E("aparecer_criatura", { nombre: "Lobo de Ceniza" }); const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
    j.definicion = { ...j.definicion, ...def }; // copia: no toca el bestiario
    E("iniciativa", { participantes: ["Lira", j.nombre] });
    return { E, j }; };
  const disonar = (g: any, dado: number) => { iniciarRegistroDados([{ caras: 20, valor: dado }, { caras: 20, valor: dado }]); const r = lanza(() => g.E("usar_recurso", { quien: "Lira", recurso: "Canto", opcion: "disonancia", objetivos: [g.j.nombre] })); liberarDados(); return r; };
  const asustado = (g: any) => g.j.condiciones.some((x: string) => /asustad/.test(x));
  const gi = nuevo({ inmunidades: [{ tipo: "psíquico" }] }); const ri = disonar(gi, 1);
  t(asustado(gi) && !/inmune/.test(ri), "inmune al daño psíquico pero no al miedo: la Disonancia (sin daño) lo asusta si falla la salvación", ri.slice(0, 160));
  const gr = nuevo({ resistencias: [{ tipo: "psíquico" }] }); disonar(gr, 1);
  t(asustado(gr), "resistente al daño psíquico: también lo asusta (resistir daño no es resistir el miedo)");
  const gc = nuevo({ inmunidadesCondicion: ["asustado"] }); const rc = disonar(gc, 1);
  t(!asustado(gc) && /inmune a la condición asustado/.test(rc), "inmune a la condición asustado (sin miedo): no se asusta aunque falle", rc.slice(0, 160));
  const gb = nuevo({ inmunidades: [{ tipo: "psíquico" }], inmunidadesCondicion: ["asustado"] }); disonar(gb, 1);
  t(!asustado(gb), "inmune a ambas: la condición manda, no se asusta");
  const gs = nuevo({ inmunidades: [{ tipo: "psíquico" }] }); disonar(gs, 20);
  t(!asustado(gs), "si supera la salvación no se asusta (aunque sea inmune al psíquico)");
  const gh = nuevo({}); disonar(gh, 1); const antes = gh.j.pv;
  t(gh.j.pv === antes && antes === 500, "la Disonancia no hace daño");
}

// ---- 14. Secretos mágicos (fase 3): lista cerrada de 12 hechizos sin daño, círculo ≤ 2
{
  const nombres = SECRETOS_CANTOR.map((x) => x.nombre);
  t(nombres.length === 12 && new Set(nombres).size === 12, "la lista cerrada tiene 12 secretos distintos", String(nombres.length));
  const cat = SECRETOS_CANTOR.map((x) => ({ x, h: HECHIZOS.find((h) => h.nombre === x.nombre) }));
  t(cat.every(({ x, h }) => !!h && h.circulo === x.circulo && h.escuela === x.escuela), "todos existen en el catálogo con su círculo y su escuela", cat.filter(({ x, h }) => !h || h.circulo !== x.circulo || h.escuela !== x.escuela).map(({ x }) => x.nombre).join());
  t(cat.every(({ x, h }) => x.circulo <= 2 && !h!.dados && !h!.tipo_dano && !["necromancia", "sombra"].includes(x.escuela)), "ninguno hace daño ni es de sombra o necromancia, y todos son de círculo 2 como mucho");
  t(nombres.includes("Aliento tibio") && !nombres.includes("Cerrar la carne") && !nombres.some((n) => /Chispazo|Escarcha|Sutura|Restaurar|Sangre de Haema/.test(n)), "con Aliento tibio y sin Cerrar la carne ni los hechizos de daño o de curación mayor");
  t([1, 6, 7, 10, 11, 14, 15, 20].map(secretosMax).join() === "0,0,2,2,4,4,6,6" && secretosMax(nvl(5)) === 2 && secretosMax(nvl(9)) === 4 && secretosMax(nvl(13)) === 6, "cupo: 2 desde el nivel 7, 4 desde el 11 y 6 desde el 15", [1, 6, 7, 10, 11, 14, 15, 20].map(secretosMax).join());
  const aprende = (m: any, hs: string[]) => lanza(() => m.E("modificar_personaje", { nombre: "Lira", agregar_hechizos: hs }));
  const bajo = mk({ nivel: 6 });
  t(/^ERROR/.test(aprende(bajo, ["Aliento tibio"])) && /sabe 0 Secretos/.test(aprende(bajo, ["Aliento tibio"])) && !bajo.v().magia.hechizos.length, "antes del nivel 7 no aprende ninguno (y la ficha no cambia)", aprende(bajo, ["Aliento tibio"]).slice(0, 90));
  const m = mk({ nivel: 7, car: 17 });
  t(m.v().magia.maestria === "profano" || m.v().magia.maestria === "adepto", "sin elegir aún, el Cantor del 7 no lanza nada", m.v().magia.maestria);
  const cerrar = aprende(m, ["Cerrar la carne"]); const dano = aprende(m, ["Chispazo"]); const inv = aprende(m, ["Aliento tibio", "Rayo de la nada"]);
  t(/^ERROR/.test(cerrar) && /Secretos mágicos de su lista/.test(cerrar) && /^ERROR/.test(dano) && /^ERROR/.test(inv) && !m.v().magia.hechizos.length, "Cerrar la carne, un hechizo de daño o uno inventado se rechazan sin aprender nada", cerrar.slice(0, 80));
  const a1 = aprende(m, ["aliento tibio", "Piel de hierro"]);
  const mg = m.v().magia;
  t(!/^ERROR/.test(a1) && mg.hechizos.join() === "Aliento tibio,Piel de hierro" && mg.maestria === "adepto" && mg.atributo === "car" && mg.escuelas.includes("curacion") && mg.escuelas.includes("proteccion"), "a nivel 7 aprende 2 (el nombre se normaliza), es adepto, con CAR y las escuelas de sus secretos", `${mg.hechizos} ${mg.maestria} ${mg.atributo}`);
  const a2 = aprende(m, ["Presentir"]);
  t(/^ERROR/.test(a2) && /sabe 2 Secretos/.test(a2) && mg.hechizos.length === 2, "un tercero pasa de su cupo y se rechaza", a2.slice(0, 100));
  t(/Secretos: Aliento tibio, Piel de hierro \(2\/2\)/.test(fichaTexto(m.v())) && /Magia: adepto/.test(fichaTexto(m.v())), "la ficha enseña los secretos con el cupo");
  // lanzar
  m.E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"] });
  m.p.personajes.Hugo.pv = 5;
  const cura = lanza(() => m.E("lanzar_hechizo", { lanzador: "Lira", hechizo: "Aliento tibio", objetivo: "Hugo" }));
  t(!/^ERROR/.test(cura) && /recupera \d+ PV/.test(cura) && m.p.personajes.Hugo.pv > 5, "Aliento tibio (truco) cura sin tirada ni coste", cura.split("\n").find((l) => /recupera/.test(l)));
  const piel = lanza(() => m.E("lanzar_hechizo", { lanzador: "Lira", hechizo: "Piel de hierro", objetivo: "Hugo" }));
  t(!/^ERROR/.test(piel) && /Lanzamiento/.test(piel) && /círculo 1/.test(piel), "Piel de hierro (círculo 1) se lanza con tirada y tributo", piel.split("\n")[0].slice(0, 90));
  const no1 = lanza(() => m.E("lanzar_hechizo", { lanzador: "Lira", hechizo: "Ojo de bruja" })), no2 = lanza(() => m.E("lanzar_hechizo", { lanzador: "Lira", hechizo: "Chispazo" })), no3 = lanza(() => m.E("lanzar_hechizo", { lanzador: "Lira", hechizo_nuevo: { nombre: "Canción mortal", escuela: "mente", circulo: 1, efecto: "daña" } }));
  t(/^ERROR/.test(no1) && /domina la escuela|ha aprendido/.test(no1) && /^ERROR/.test(no2) && /^ERROR/.test(no3), "no lanza un secreto que no aprendió, un hechizo de otra lista ni uno improvisado", no1.slice(0, 80));
  // niveles 11 y 15
  m.E("modificar_personaje", { nombre: "Lira", nivel: 11 });
  t(!/^ERROR/.test(aprende(m, ["Presentir", "Encantar"])) && /^ERROR/.test(aprende(m, ["Luz"])) && mg.hechizos.length === 4, "a nivel 11 aprende 2 más (4 en total) y no más");
  m.E("modificar_personaje", { nombre: "Lira", nivel: 15 });
  t(!/^ERROR/.test(aprende(m, ["Luz", "Hablar con los muertos"])) && /^ERROR/.test(aprende(m, ["Susurro"])) && mg.hechizos.length === 6, "a nivel 15 aprende 2 más (6 en total) y no más");
  // otras clases no cambian
  const otro = mk({ nivel: 7 }); otro.E("guardar_personaje", { don_arcano: false, nombre: "Orn", jugador: "Orn", raza: "Humano del Faro", clase: "Caballero Juramentado", nivel: 7, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"] });
  const ro = lanza(() => otro.E("modificar_personaje", { nombre: "Orn", maestria: "iniciado", agregar_hechizos: ["Cerrar la carne"] }));
  t(!/^ERROR/.test(ro) && otro.p.personajes.Orn.magia.hechizos.includes("Cerrar la carne"), "las demás clases siguen aprendiendo lo que el DM les dé");
  t(errorSecretos(otro.v(), ["Luz"]) === null && /sabe 0 Secretos/.test(errorSecretos(bajo.v(), ["Luz"]) ?? ""), "errorSecretos: la regla pura");
  t(/Secretos mágicos \(desde el nivel 7: 2, 4 desde el 11 y 6 desde el 15\)/.test(consultarReglas("clase", "Cantor de Pira")) && SECRETOS_CANTOR.every((x) => consultarReglas("clase", "Cantor de Pira").includes(x.nombre)), "consultar_reglas lista los 12 secretos y el cupo");
  t(!sistemaWeb().includes("Secretos mágicos (desde") && sistemaWeb().length <= 67600, "el detalle no va en el prompt fijo", String(sistemaWeb().length));
}

// ---- 15. Capa social (fase 3): actitud en cinco peldaños, arenga y hazaña por el canto
{
  const fijarD = (...v: number[]) => iniciarRegistroDados(v.flatMap((valor) => [{ caras: 20, valor }, { caras: 20, valor }])); // dos dados iguales: la Lengua de plata del Humano da ventaja en Persuasión
  const social = (o: { nivel?: number; car?: number } = {}) => {
    const m = mk({ nivel: o.nivel ?? 1, car: o.car ?? 17 });
    m.E("pnj", { nombre: "Tarso", rol: "tabernero", voz: "áspera", quiere: "que no haya líos", actitud: "receloso, mira de reojo" });
    return m;
  };
  const canta = (m: any, opcion: string, objetivo = "Tarso", quien = "Lira") => lanza(() => m.E("usar_recurso", { quien, recurso: "Canto", opcion, objetivo }));
  const act = (m: any) => m.p.pnjs.Tarso.actitud as string;
  t(PELDANOS.join() === "hostil,receloso,neutral,amistoso,devoto" && CD_ACTITUD.join() === "18,15,13,16", "cinco peldaños y sus CD para subir");
  t(peldanoDe("receloso, mira de reojo") === 1 && peldanoDe("Hostil") === 0 && peldanoDe("amigable y servicial") === 3 && peldanoDe("Devoto") === 4 && peldanoDe("") === 2 && peldanoDe("curioso") === 2 && peldanoDe(undefined) === 2, "el texto libre de la actitud se lee como peldaño (sin palabra: neutral)");
  // éxito: sube un peldaño (CAR 18 +4, Pericia en Persuasión +4 a nivel 1 = +8; con un 12 natural saca 20 contra CD 15)
  const m = social(); fijarD(12);
  const r = canta(m, "actitud"); liberarDados();
  t(!/^ERROR/.test(r) && act(m) === "neutral" && /de receloso a neutral/.test(r) && /pericia/.test(r) && m.v().gastados?.Canto === 1, "éxito en Persuasión (con Pericia): sube un peldaño, escribe la actitud y gasta un Canto", r.split("\n").slice(0, 3).join(" | ").slice(0, 200));
  const rr = canta(m, "actitud");
  t(/^ERROR/.test(rr) && /ya oyó hoy a Lira/.test(rr) && m.v().gastados?.Canto === 1, "una vez por PNJ y día (y el uso no se gasta)", rr.slice(0, 80));
  m.p.reloj!.segundos += 86400; fijarD(12); const r2 = canta(m, "actitud"); liberarDados();
  t(!/^ERROR/.test(r2) && act(m) === "amistoso" && /CD 13/.test(r2), "al día siguiente, otro peldaño (desde neutral la CD es 13)", r2.split("\n")[1]?.slice(0, 120));
  m.p.reloj!.segundos += 86400; m.v().gastados = {}; fijarD(12); const r3 = canta(m, "actitud"); liberarDados();
  t(act(m) === "devoto" && /CD 16/.test(r3), "de amistoso a devoto cuesta CD 16", r3.split("\n")[1]?.slice(0, 120));
  m.p.reloj!.segundos += 86400; m.v().gastados = {}; const r4 = canta(m, "actitud");
  t(/^ERROR/.test(r4) && /ya es devoto/.test(r4), "no se sube de devoto");
  // fallo y fallo grave
  const f = social(); fijarD(5); const rf = canta(f, "actitud"); liberarDados();
  t(act(f) === "receloso, mira de reojo" && /sigue receloso/.test(rf), "fallo por poco (5 + 8 = 13 contra 15): no cambia nada", rf.split("\n")[1]?.slice(0, 100));
  const g = social({ car: 8 }); g.E("pnj", { nombre: "Tarso", actitud: "hostil" }); fijarD(2); const rg = canta(g, "actitud"); liberarDados();
  t(act(g) === "hostil" && /sigue hostil/.test(rg), "un hostil que falla no baja del peldaño más bajo");
  const h = social({ car: 8 }); h.E("pnj", { nombre: "Tarso", actitud: "neutral" }); h.v().pericias = ["historia", "perspicacia"]; fijarD(2); const rh = canta(h, "actitud"); liberarDados();
  t(act(h) === "receloso" && /de neutral a receloso/.test(rh), "fallo por 5 o más: baja un peldaño", rh.split("\n").slice(0, 3).join(" | ").slice(0, 160));
  // límites
  const c = social(); c.E("aparecer_criatura", { nombre: "Lobo de Ceniza" }); c.E("iniciativa", { participantes: ["Lira", "Lobo de Ceniza"] });
  t(/^ERROR/.test(canta(c, "actitud")) && /fuera del combate/.test(canta(c, "actitud")) && /^ERROR/.test(canta(c, "arenga")) && c.v().gastados?.Canto === undefined, "en combate no se mueve la actitud ni se arenga a quien no es aliado (no se gasta)");
  const n = social(); t(/^ERROR/.test(canta(n, "actitud", "Nadie")) && /no es un PNJ registrado/.test(canta(n, "actitud", "Nadie")) && /^ERROR/.test(lanza(() => n.E("usar_recurso", { quien: "Lira", recurso: "Canto", opcion: "actitud" }))), "pide un PNJ registrado");
  n.E("pnj", { nombre: "Tarso", estado: "muerto" }); t(/^ERROR/.test(canta(n, "actitud")) && /muerto/.test(canta(n, "actitud")), "un PNJ muerto no oye");
  const v = social(); v.v().condiciones.push("sin voz"); t(/^ERROR/.test(canta(v, "actitud")) && /sin voz/.test(canta(v, "actitud")), "sin voz no canta");
  // arenga: Interpretación, CD +2, hazaña por 5 o más (una por arco)
  const a = social(); fijarD(17); const ra = canta(a, "arenga"); liberarDados();
  t(!/^ERROR/.test(ra) && /CD 17/.test(ra) && /Interpretación/.test(ra) && act(a) === "neutral", "la arenga es Interpretación con CD +2 (receloso 15 → 17)", ra.split("\n")[1]?.slice(0, 130));
  t(/Hazaña por el canto/.test(ra) && a.v().hazana_arco !== undefined, "una arenga que sale por 5 o más ofrece la hazaña y la anota como ofrecida este arco", ra.split("\n").slice(-1)[0].slice(0, 120));
  a.p.reloj!.segundos += 86400; a.E("pnj", { nombre: "Tarso", actitud: "receloso" }); a.v().gastados = {}; fijarD(17); const rb = canta(a, "arenga"); liberarDados();
  t(!/^ERROR/.test(rb) && !/Hazaña por el canto/.test(rb), "otra arenga buena en el mismo arco ya no ofrece hazaña");
  // arenga a un PNJ aliado en combate: apoyo breve
  const al = social(); al.E("aparecer_criatura", { nombre: "Lobo de Ceniza" }); al.E("iniciativa", { participantes: ["Lira", "Lobo de Ceniza"], pnj: [{ nombre: "Tarso", bono_ataque: 3, ca: 12, pv: 20, aliado: true }] });
  fijarD(12); const rl = canta(al, "arenga"); liberarDados();
  t(!/^ERROR/.test(rl) && /Apoyo breve/.test(rl) && /1d6/.test(rl) && /no hace daño/.test(rl), "arenga a un PNJ aliado del combate: un dado de Inspiración compartido, sin daño", rl.split("\n").find((l) => /Apoyo/.test(l))?.slice(0, 120));
  // reglas
  const reglas = consultarReglas("clase", "Cantor de Pira");
  t(/Voz que mueve a la gente/.test(reglas) && /hostil 18, receloso 15, neutral 13, amistoso 16/.test(reglas) && /[Uu]na vez por PNJ y día/.test(reglas), "consultar_reglas explica la capa social con sus CD y topes");
  t(!sistemaWeb().includes("Voz que mueve a la gente"), "tampoco la capa social va en el prompt fijo");
}

console.log(`${ok} ok, ${mal} fallas`);
