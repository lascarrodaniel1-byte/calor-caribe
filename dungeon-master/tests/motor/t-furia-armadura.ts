// Furia y armadura (README 114; PROPUESTA A CONFIRMAR): el Berserker de Ceniza no puede entrar en furia con una armadura de CA base > 14 (Cota de mallas 16,
// Armadura de placas 18). Cada armadura del catálogo (≤ 14 permite, > 14 bloquea), el escudo no cuenta, los objetos de calidad/encantados/reliquias se evalúan por
// su base, quitarse la armadura libera, si ya está en furia y se la pone termina, otras clases no se ven afectadas, la ficha avisa, el formulario y el equipo inicial
// por defecto no bloquean, mensaje claro y el prompt fijo sigue ≤ 67.600 (con una frase vigilada). Dados fijos donde importa.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { BASES } from "../../src/equipo.ts";
import { CLASES } from "../../src/mundo.ts";
import { armaduraBloqueaFuria, CA_MAX_FURIA, caBaseDeCatalogo } from "../../src/furia_base.ts";
import { pasarAsaltoFuria } from "../../src/furia.ts";
import { avisoFuriaFormulario, textoFicha, validarFicha, DATOS_FORMULARIO } from "../../src/formulario.ts";
import { consultaDeEstado } from "../../src/navegador.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const dados = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));

function mk(inventario: string[], clase = "Berserker de Ceniza", extra: object = {}) {
  const p = nuevaPartida(); normalizarPartida(p); delete p.reglas_armadura; /* reglas de armadura ANTIGUAS: partida empezada antes de la reforma (la reforma: t-armadura-*.ts) */ const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("tirar_don_arcano", { jugador: "Ana" });
  E("guardar_personaje", { nombre: "Brun", jugador: "Ana", raza: "Humano del Faro", clase, nivel: 5, pv_max: 60, ca: 12, atributos: { fue: 16, des: 12, con: 14, int: 10, sab: 10, car: 10 }, inventario, don_arcano: false, dote: "Terco", ...extra });
  return { p, E, B: () => p.personajes["Brun"] };
}
const furia = (m: ReturnType<typeof mk>) => m.E("usar_recurso", { quien: "Brun", recurso: "Furia" });

// 1. Cada armadura del catálogo: ≤ 14 permite, > 14 bloquea (por el número del catálogo).
const armaduras = BASES.filter((b) => b.clase === "armadura" && b.nombre !== "Escudo");
t(armaduras.length === 6 && CA_MAX_FURIA === 14, "el catálogo tiene 6 armaduras y el tope es CA 14");
for (const b of armaduras) {
  const ca = caBaseDeCatalogo(b.nombre)!; const debeBloquear = ca > 14;
  const m = mk([b.nombre]);
  const bloq = armaduraBloqueaFuria(m.B());
  const r = furia(m);
  t(!!bloq === debeBloquear, `${b.nombre} (CA ${ca}): ${debeBloquear ? "bloquea" : "permite"} (función)`, JSON.stringify(bloq));
  t(debeBloquear ? !!r.error && !m.B().furia?.activa : !r.error && !!m.B().furia?.activa, `${b.nombre}: ${debeBloquear ? "la furia falla" : "la furia se activa"}`, txt(r).slice(0, 120));
  if (debeBloquear) t((m.B().gastados?.Furia ?? 0) === 0, `${b.nombre}: el uso de Furia no se gasta`);
}
t(caBaseDeCatalogo("Cota de mallas") === 16 && caBaseDeCatalogo("Armadura de placas") === 18 && caBaseDeCatalogo("Coraza") === 14 && caBaseDeCatalogo("Armadura de escamas") === 14, "CA del catálogo: mallas 16, placas 18, coraza 14, escamas 14");

// 2. Mensaje claro.
{ const m = mk(["Cota de mallas"]); const r = furia(m);
  t(txt(r).includes("Con Cota de mallas (CA 16) el Berserker no puede entrar en furia: solo con armadura de CA 14 o menos."), "mensaje claro de bloqueo", txt(r));
  const m2 = mk(["Armadura de placas"]); t(txt(furia(m2)).includes("Armadura de placas (CA 18)"), "el mensaje nombra la armadura de placas y su CA"); }

// 3. El escudo no cuenta (ni solo ni con armadura ligera).
{ const m = mk(["Escudo", "Armadura de cuero"]); t(!armaduraBloqueaFuria(m.B()) && !furia(m).error, "escudo + cuero: no bloquea"); }
{ const m = mk(["Escudo de Aldren el Fiel", "Escudo"]); t(!armaduraBloqueaFuria(m.B()), "solo escudos: no bloquea"); }
{ const m = mk(["Escudo", "Cota de mallas"]); t(!!armaduraBloqueaFuria(m.B()), "escudo + cota de mallas: bloquea por la cota"); }

// 4. Objetos de calidad, encantados y reliquias se evalúan por su base (el nombre lleva el encantamiento).
for (const n of ["Cota de mallas ignífuga [O1]", "Armadura de placas de buena factura [O2]", "Cota de mallas en mal estado [O3]", "Armadura de placas del Turno del Hielo [O4]", "Cota de mallas ignífuga y de pararrayos, reliquia de un dios muerto [O5]"]) {
  const m = mk([n]); t(!!armaduraBloqueaFuria(m.B()) && !!furia(m).error, `${n}: bloquea por su base`);
}
for (const n of ["Armadura de cuero ignífuga [O1]", "Coraza de buena factura [O2]", "Armadura de escamas del lodo negro [O3]", "Cuero tachonado en mal estado [O4]"]) {
  const m = mk([n]); t(!armaduraBloqueaFuria(m.B()) && !furia(m).error, `${n}: no bloquea (base ≤ 14)`);
}
// Una armadura fuera del catálogo y sin nombre reconocible no bloquea (propuesta).
{ const m = mk(["Armadura de huesos de Zhal"]); t(!armaduraBloqueaFuria(m.B()) && !furia(m).error, "armadura inventada sin base reconocible: no bloquea"); }
// Por piezas de la ficha (armadura: [...]): cota_malla y placas_completas bloquean; el resto, no.
{ const m = mk(["Espada larga"]); m.E("modificar_personaje", { nombre: "Brun", armadura: ["gambeson", "cota_malla"] }); t(!!armaduraBloqueaFuria(m.B()), "piezas de la ficha: cota_malla bloquea");
  m.E("modificar_personaje", { nombre: "Brun", armadura: ["placas_completas"] }); t(armaduraBloqueaFuria(m.B())?.ca === 18, "piezas de la ficha: placas_completas, CA 18");
  m.E("modificar_personaje", { nombre: "Brun", armadura: ["coraza", "yelmo"] }); t(!armaduraBloqueaFuria(m.B()), "piezas: coraza + yelmo no bloquea"); }

// 5. Quitarse la armadura la libera (inventario o armadura: []).
{ const m = mk(["Cota de mallas", "Hacha"]); t(!!furia(m).error, "con la cota no entra en furia");
  m.E("modificar_personaje", { nombre: "Brun", quitar_objetos: ["Cota de mallas"] }); const r = furia(m); t(!r.error && !!m.B().furia?.activa, "se quita la cota: ya puede entrar en furia", txt(r).slice(0, 80)); }
{ const m = mk(["Armadura de placas"]); m.E("modificar_personaje", { nombre: "Brun", armadura: [] }); t(!armaduraBloqueaFuria(m.B()) && !furia(m).error, "armadura: [] (se la quita): puede entrar en furia"); }

// 6. Furia activa y se pone armadura pesada: termina (modificar_personaje, al instante; y con aviso al pasar el asalto en partidas antiguas).
{ const m = mk(["Hacha"]); furia(m); t(!!m.B().furia?.activa, "en furia con el hacha");
  iniciarRegistroDados(dados(20, 15)); const r = m.E("modificar_personaje", { nombre: "Brun", agregar_objetos: ["Armadura de placas"] }); liberarDados();
  t(!m.B().furia?.activa && /no puede mantener la furia/.test(txt(r)) && /CA 18/.test(txt(r)), "se pone placas en plena furia: la furia termina con aviso", txt(r).slice(-200)); }
{ const m = mk(["Hacha"]); furia(m); m.E("modificar_personaje", { nombre: "Brun", agregar_objetos: ["Escudo", "Armadura de escamas"] }); t(!!m.B().furia?.activa, "escudo + escamas en plena furia: la furia sigue"); }
{ // Partida antigua: carga con furia activa y cota de mallas; nada se rompe y el siguiente asalto la apaga con aviso.
  const m = mk(["Cota de mallas"]); m.B().furia = { activa: true, asaltos: 8 } as any;
  t(fichaTexto(m.B()).length > 0, "la partida antigua se muestra sin errores");
  iniciarRegistroDados(dados(20, 15)); const out = pasarAsaltoFuria(m.p); liberarDados();
  t(!m.B().furia && out.length === 1 && /no puede mantener la furia/.test(out[0]) && /CA 16/.test(out[0]), "siguiente asalto: la furia antigua se apaga con aviso", out.join(" | ").slice(0, 160)); }
{ const m = mk(["Hacha"]); furia(m); const a = m.B().furia!.asaltos; const out = pasarAsaltoFuria(m.p); t(m.B().furia?.asaltos === a - 1 && out.length === 0, "sin armadura pesada la furia sigue contando asaltos igual"); }
// Por el combate real (siguiente_asalto).
{ const m = mk(["Cota de mallas"]); m.B().furia = { activa: true, asaltos: 8 } as any;
  m.E("aparecer_criatura", { nombre: "Hambriento" }); m.E("iniciativa", { participantes: ["Brun", "Hambriento"] }); iniciarRegistroDados(dados(20, 15, 15, 15, 15, 15, 15)); const r = m.E("siguiente_asalto", {}); liberarDados();
  t(!m.B().furia?.activa && /no puede mantener la furia/.test(txt(r)), "siguiente_asalto en combate: apaga la furia antigua con aviso", txt(r).slice(0, 120)); }

// 7. Otras clases con armadura pesada no se ven afectadas.
for (const clase of ["Mercenario del Cuervo", "Caballero Juramentado", "Cazador de Brujas", "Degollador", "Flagelante"]) {
  const m = mk(["Armadura de placas", "Cota de mallas"], clase); t(armaduraBloqueaFuria(m.B()) === null && !fichaTexto(m.B()).includes("Furia bloqueada"), `${clase} con placas y mallas: nada bloqueado`);
}
{ const m = mk(["Armadura de placas"], "Mercenario del Cuervo"); const r = m.E("usar_recurso", { quien: "Brun", recurso: "Segundo aliento" }); t(!r.error, "el Mercenario con placas usa su Segundo aliento", txt(r).slice(0, 80)); }

// 8. La ficha avisa.
{ const m = mk(["Cota de mallas"]); const f = fichaTexto(m.B()); t(/🚫 Furia bloqueada por armadura pesada \(Cota de mallas, CA 16; máximo 14\)/.test(f), "la ficha avisa «🚫 Furia bloqueada por armadura pesada»", f.split("\n").find((l) => /🚫/.test(l)) ?? "");
  t(/Furia bloqueada/.test(consultaDeEstado(m.p, "ficha", "Brun") ?? ""), "consultar_reglas ficha lo muestra"); }
{ const m = mk(["Armadura de cuero", "Escudo"]); t(!fichaTexto(m.B()).includes("Furia bloqueada"), "la ficha de un Berserker con cuero y escudo no avisa"); }

// 9. Formulario y equipo inicial por defecto.
const berserker = CLASES.find((c) => c.nombre === "Berserker de Ceniza")!;
t(!armaduraBloqueaFuria({ clase: berserker.nombre, inventario: [berserker.equipo], armadura: undefined }), `el equipo inicial del Berserker no está bloqueado («${berserker.equipo}»)`);
t(avisoFuriaFormulario("Berserker de Ceniza", "") === "", "formulario: sin equipo extra, sin aviso");
t(/Cota de mallas \(CA 16\)/.test(avisoFuriaFormulario("Berserker de Ceniza", "Cota de mallas")) && /CA 14 o menos/.test(avisoFuriaFormulario("Berserker de Ceniza", "Cota de mallas")), "formulario: Berserker + cota de mallas extra → aviso corto", avisoFuriaFormulario("Berserker de Ceniza", "Cota de mallas"));
t(avisoFuriaFormulario("Berserker de Ceniza", "Armadura de placas").length < 200, "el aviso es corto");
t(avisoFuriaFormulario("Berserker de Ceniza", "Coraza, escudo") === "", "formulario: coraza y escudo no avisan");
t(avisoFuriaFormulario("Mercenario del Cuervo", "Armadura de placas") === "", "formulario: otra clase no avisa");
t(DATOS_FORMULARIO.clases.filter((c) => c.nombre !== "Berserker de Ceniza").every((c) => avisoFuriaFormulario(c.nombre, "") === ""), "ningún equipo inicial de otra clase avisa");
{ const f: any = { nombre: "Brun", jugador: "Ana", genero: "Masculino", raza: "Humano del Faro", clase: "Berserker de Ceniza", veterania: "curtido", personalidad: ["Valiente"], base: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, metodo: "estandar", tipo: "", linaje: "", trasfondo: "Hijo del hielo de Skandia que busca a su clan.", extra: "Cota de mallas", dote: "Terco" };
  t(textoFicha(f).includes("le impediría entrar en furia"), "el mensaje al DM recoge el aviso de furia", "");
  f.extra = ""; t(!textoFicha(f).includes("entrar en furia"), "sin armadura pesada, el mensaje al DM no lo menciona");
  t(!validarFicha({ ...f, extra: "Cota de mallas" }).some((x) => /furia/i.test(x)), "el aviso no es un error de validación: se puede enviar"); }

// 10. Texto largo en consultar_reglas, prompt fijo ≤ 67.600 y sin la regla larga.
{ const c = consultarReglas("clase", "Berserker de Ceniza"); t(/FURIA Y ARMADURA/.test(c) && /mayor de 14/.test(c), "consultar_reglas {clase: Berserker} lleva la regla de furia y armadura");
  const s = sistemaWeb(); t(s.length <= 67600 && !/FURIA Y ARMADURA/.test(s), "el prompt fijo sigue ≤ 67.600 y no lleva la regla larga", String(s.length)); }

console.log(`${ok} ok, ${mal} fallas`);
