// Furtivo y armadura (README 119; PROPUESTA A CONFIRMAR): el Degollador solo hace ataque furtivo (y estudiar a la presa, que lo lleva) con armadura LIGERA: cuero (CA 11) y
// cuero tachonado (CA 12). Escamas/Coraza (14, medias) y Cota de mallas/Placas (16/18, pesadas) lo bloquean; el escudo no cuenta; objetos de calidad/encantados se evalúan
// por su base; quitarse la armadura libera; partida antigua con presa estudiada y armadura pesada: sin ventaja ni furtivo y sin gastar la presa; ficha, formulario, equipo
// inicial ligero, otras clases sin cambios y prompt fijo ≤ 67.600.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { BASES } from "../../src/equipo.ts";
import { CLASES } from "../../src/mundo.ts";
import { armaduraBloqueaFurtivo, CA_MAX_FURTIVO } from "../../src/degollador_base.ts";
import { caBaseDeCatalogo } from "../../src/furia_base.ts";
import { avisoArmaduraFormulario, textoFicha, validarFicha, DATOS_FORMULARIO } from "../../src/formulario.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? r?.error ?? JSON.stringify(r));

function mk(inventario: string[], clase = "Degollador", extra: object = {}) {
  const p = nuevaPartida(); normalizarPartida(p); delete p.reglas_armadura; /* reglas de armadura ANTIGUAS: partida empezada antes de la reforma (la reforma: t-armadura-*.ts) */ const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("tirar_don_arcano", { jugador: "Ana" });
  E("guardar_personaje", { nombre: "Sil", jugador: "Ana", raza: "Humano del Faro", clase, nivel: 3, pv_max: 30, ca: 12, atributos: { fue: 10, des: 16, con: 12, int: 12, sab: 10, car: 10 }, inventario, don_arcano: false, dote: "Terco", ...extra });
  return { p, E, B: () => p.personajes["Sil"] };
}
const estudiar = (m: ReturnType<typeof mk>) => m.E("estudiar_presa", { quien: "Sil", objetivo: "el prestamista" });

// 1. Cada armadura del catálogo: ≤ 12 (ligera) permite; > 12 bloquea.
const armaduras = BASES.filter((b) => b.clase === "armadura" && b.nombre !== "Escudo");
t(armaduras.length === 6 && CA_MAX_FURTIVO === 12, "el catálogo tiene 6 armaduras y el tope del furtivo es CA 12");
for (const b of armaduras) {
  const ca = caBaseDeCatalogo(b.nombre)!; const debe = ca > 12; const m = mk([b.nombre]);
  const r = estudiar(m);
  t(!!armaduraBloqueaFurtivo(m.B()) === debe, `${b.nombre} (CA ${ca}): ${debe ? "bloquea" : "permite"} (función)`);
  t(debe ? !!r.error && !m.B().presa && (m.B().gastados?.["Estudiar a la presa"] ?? 0) === 0 : !r.error && !!m.B().presa, `${b.nombre}: estudiar a la presa ${debe ? "falla sin gastar el uso" : "funciona"}`, txt(r).slice(0, 110));
}
// 2. Mensaje claro.
{ const r = estudiar(mk(["Armadura de escamas"])); t(/Con Armadura de escamas \(CA 14, armadura media\) el Degollador no puede estudiar a su presa ni hacer ataque furtivo: solo con armadura ligera/.test(txt(r)), "mensaje claro (media)", txt(r));
  t(/armadura pesada/.test(txt(estudiar(mk(["Cota de mallas"])))), "mensaje claro (pesada)"); }
// 3. El escudo no cuenta.
t(!armaduraBloqueaFurtivo(mk(["Escudo", "Armadura de cuero"]).B()) && !estudiar(mk(["Escudo", "Cuero tachonado"])).error, "escudo + armadura ligera: no bloquea");
t(!armaduraBloqueaFurtivo(mk(["Escudo"]).B()), "solo escudo: no bloquea");
t(!!armaduraBloqueaFurtivo(mk(["Escudo", "Coraza"]).B()), "escudo + coraza: bloquea por la coraza");
// 4. Calidad / encantados por su base; armadura sin base reconocible no bloquea.
for (const n of ["Coraza de buena factura [O1]", "Cota de mallas ignífuga [O2]", "Armadura de placas del Turno del Hielo [O3]", "Armadura de escamas en mal estado [O4]"]) t(!!armaduraBloqueaFurtivo(mk([n]).B()), `${n}: bloquea por su base`);
for (const n of ["Armadura de cuero ignífuga [O1]", "Cuero tachonado de buena factura [O2]", "Armadura de huesos de Zhal"]) t(!armaduraBloqueaFurtivo(mk([n]).B()), `${n}: no bloquea`);
// 5. Piezas de la ficha y quitarse la armadura.
{ const m = mk(["Daga"]); m.E("modificar_personaje", { nombre: "Sil", armadura: ["cuero_endurecido"] }); t(!armaduraBloqueaFurtivo(m.B()), "piezas: cuero endurecido no bloquea");
  m.E("modificar_personaje", { nombre: "Sil", armadura: ["coraza"] }); t(armaduraBloqueaFurtivo(m.B())?.ca === 14, "piezas: coraza bloquea (CA 14)");
  m.E("modificar_personaje", { nombre: "Sil", armadura: [] }); t(!armaduraBloqueaFurtivo(m.B()) && !estudiar(m).error, "armadura: [] libera"); }
{ const m = mk(["Cota de mallas", "Daga"]); t(!!estudiar(m).error, "con la cota no estudia"); m.E("modificar_personaje", { nombre: "Sil", quitar_objetos: ["Cota de mallas"] }); t(!estudiar(m).error, "se quita la cota: estudia"); }
// 6. Ponerse armadura pesada: se permite (no se rechaza) y la ficha avisa.
{ const m = mk(["Daga"]); const r = m.E("modificar_personaje", { nombre: "Sil", agregar_objetos: ["Armadura de placas"] }); t(!r.error && /Ataque furtivo bloqueado por armadura pesada \(Armadura de placas, CA 18/.test(txt(r)), "se la puede poner y la ficha avisa", txt(r).split("\n").find((l) => /🚫/.test(l)) ?? txt(r).slice(0, 100)); }
// 7. Partida antigua: presa ya estudiada y armadura pesada → sin ventaja ni furtivo, y la presa NO se gasta; al quitarla, funciona.
{ const m2 = mk(["Cota de mallas", "Daga"]); m2.B().presa = { objetivo: "Hambriento", usada: false } as any; m2.E("aparecer_criatura", { nombre: "Hambriento" });
  const r2 = m2.E("atacar", { atacante: "Sil", objetivo: "Hambriento", arma: "Daga", dano: "1d4" });
  t(!m2.B().presa?.usada && /no aprovecha a su presa/.test(txt(r2)) && !/ataque furtivo \(\+/.test(txt(r2)), "ataque con presa antigua y cota: sin furtivo y la presa no se gasta", txt(r2).slice(0, 140));
  m2.E("modificar_personaje", { nombre: "Sil", quitar_objetos: ["Cota de mallas"] });
  const r3 = m2.E("atacar", { atacante: "Sil", objetivo: "Hambriento", arma: "Daga", dano: "1d4" });
  t(!!m2.B().presa?.usada && /ataque furtivo/.test(txt(r3)), "sin la cota: la presa vuelve a dar ventaja y furtivo", txt(r3).slice(0, 140)); }
// 8. Otras clases con armadura pesada: nada cambia.
for (const clase of ["Mercenario del Cuervo", "Caballero Juramentado", "Cazador de Brujas", "Berserker de Ceniza", "Flagelante"]) { const m = mk(["Armadura de placas"], clase); t(armaduraBloqueaFurtivo(m.B()) === null && !fichaTexto(m.B()).includes("Ataque furtivo bloqueado"), `${clase} con placas: sin aviso de furtivo`); }
// 9. Ficha del Degollador por defecto limpia.
const deg = CLASES.find((c) => c.nombre === "Degollador")!;
t(!armaduraBloqueaFurtivo({ clase: "Degollador", inventario: [deg.equipo], armadura: undefined }) && /Armadura de cuero/.test(deg.equipo), `el equipo inicial del Degollador es ligero («${deg.equipo.slice(0, 30)}…»)`);
t(!fichaTexto(mk([deg.equipo]).B()).includes("Ataque furtivo bloqueado"), "su ficha por defecto no avisa");
// 10. Formulario.
t(avisoArmaduraFormulario("Degollador", "") === "", "formulario: sin extra, sin aviso");
t(avisoArmaduraFormulario("Degollador", "Cuero tachonado, escudo") === "", "formulario: cuero tachonado y escudo no avisan");
{ const a = avisoArmaduraFormulario("Degollador", "Cota de mallas"); t(/Cota de mallas \(CA 16\)/.test(a) && /ataque furtivo/.test(a) && a.length < 220, "formulario: cota de mallas → aviso corto", a); }
t(/Coraza \(CA 14\)/.test(avisoArmaduraFormulario("Degollador", "Coraza")), "formulario: coraza → aviso");
t(/entrar en furia/.test(avisoArmaduraFormulario("Berserker de Ceniza", "Cota de mallas")), "el aviso de furia del Berserker sigue igual");
t(avisoArmaduraFormulario("Mercenario del Cuervo", "Armadura de placas") === "", "formulario: otra clase no avisa");
t(DATOS_FORMULARIO.clases.every((c) => avisoArmaduraFormulario(c.nombre, "") === ""), "ningún equipo inicial de ninguna clase avisa");
{ const f: any = { nombre: "Sil", jugador: "Ana", genero: "Femenino", raza: "Humano del Faro", clase: "Degollador", veterania: "curtido", personalidad: ["Valiente"], base: { fue: 8, des: 15, con: 13, int: 12, sab: 10, car: 14 }, metodo: "estandar", tipo: "", linaje: "", trasfondo: "Asesina a sueldo de Aldenmar que busca su cuenta.", extra: "Cota de mallas", dote: "Terco" };
  t(textoFicha(f).includes("le quitaría el ataque furtivo"), "el mensaje al DM recoge el aviso");
  t(!validarFicha(f).some((x) => /furtivo/i.test(x)), "no es un error de validación"); }
// 11. Reglas en consultar_reglas, prompt fijo ≤ 67.600.
{ const c = consultarReglas("clase", "Degollador"); t(/FURTIVO Y ARMADURA/.test(c) && /LIGERA/.test(c), "consultar_reglas {clase: Degollador} lleva la regla");
  const s = sistemaWeb(); t(s.length <= 67600 && !/FURTIVO Y ARMADURA/.test(s), "el prompt fijo sigue ≤ 67.600 y no lleva la regla larga", String(s.length)); }
console.log(`${ok} ok, ${mal} fallas`);
