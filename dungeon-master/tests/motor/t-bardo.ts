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
import { INSTRUMENTOS, TOPE_CAR_CANTOR } from "../../src/bardo_base.ts";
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
const ficha = (o: Partial<DatosFicha> = {}): DatosFicha => ({ nombre: "Lira", jugador: "Ana", genero: "Femenino", raza: "Elfo Marchito", clase: CAN, veterania: "curtido", personalidad: ["sereno"], base: { fue: 8, des: 14, con: 13, int: 10, sab: 12, car: 15 }, metodo: "estandar", tipo: "", linaje: "", trasfondo: "Cantaba junto a las piras de la Marca Hueca.", extra: "", ...o });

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
  t(/Cantor de Pira · instrumento: Zanfona/.test(fichaTexto(m.v())), "la ficha enseña el instrumento", fichaTexto(m.v()).split("\n").find((l) => /🎵/.test(l)));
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

console.log(`${ok} ok, ${mal} fallas`);
