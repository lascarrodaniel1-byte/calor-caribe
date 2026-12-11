// Purga del «Mediano de Hollín» (el dueño comprobó que ninguna partida activa tiene Medianos): la raza ya no existe en el catálogo, el formulario, el prompt ni la ayuda,
// su idioma, su clima, sus rasgos (Afortunado, Sigilo natural, Valiente) ni sus reglas (armas pesadas). Una partida antigua con «raza: "Mediano de Hollín"» no revienta:
// cae a un comportamiento neutro (sin rasgos de raza). Dados fijos donde importa.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { RAZAS, NOMBRES_RAZAS, raza as buscarRaza, textoRazasYClases } from "../../src/mundo.ts";
import { DATOS_FORMULARIO, validarFicha, finales, pvIniciales, type DatosFicha } from "../../src/formulario.ts";
import { sistemaWeb, consultarReglas } from "../../src/prompt-web.ts";
import { comando } from "../../src/mesa.ts";
import { ayuda } from "../../src/ayuda.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { aplicarDanoAPersonaje, rasgosAutomaticos, ventajaRacial } from "../../src/rasgos.ts";
import { adaptacionDe, ADAPTACION_RAZA } from "../../src/clima.ts";
import { TEMPLES } from "../../src/combate.ts";
import { AFINIDAD } from "../../src/magia.ts";
import { idiomasIniciales } from "../../src/idiomas_base.ts";
import { velocidadDe } from "../../src/velocidad.ts";
import { localizar } from "../../src/combate.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const VIEJA = "Mediano de Hollín";

// ---- 1. Ya no existe en ningún catálogo
t(!RAZAS.some((r) => /mediano/i.test(r.nombre)) && !(NOMBRES_RAZAS as string[]).some((n) => /mediano/i.test(n)) && buscarRaza(VIEJA) === undefined, "RAZAS y NOMBRES_RAZAS no tienen ningún Mediano", NOMBRES_RAZAS.join(", "));
t(!RAZAS.some((r) => /mediano|afortunado|sigilo natural|valiente/i.test(JSON.stringify(r))), "ninguna raza conserva rasgos del Mediano (Afortunado, Sigilo natural, Valiente) ni lo nombra");
t(!(VIEJA in TEMPLES) && !(VIEJA in AFINIDAD) && !(VIEJA in ADAPTACION_RAZA), "sin temple, afinidad mágica ni adaptación al clima");
const completo = sistemaWeb(), tipico = sistemaWeb(["Mercenario del Cuervo"]);
t(!/mediano/i.test(completo) && !/mediano/i.test(tipico), "el prompt del DM (completo y típico) no menciona medianos");
t(!/mediano/i.test(textoRazasYClases()) && !/mediano/i.test(consultarReglas("razas_clases")) && !/mediano/i.test(consultarReglas("clima")) && !/mediano/i.test(consultarReglas("combate")), "textoRazasYClases y consultar_reglas (razas_clases, clima, combate) tampoco");
t(!/mediano/i.test(comando(nuevaPartida(), "/razas")?.texto ?? ""), "/razas ya no lo lista");
t(!DATOS_FORMULARIO.razas.some((r) => /mediano/i.test(r.nombre + r.descripcion)), "el formulario de la página no lo ofrece");
t(!/mediano/i.test(JSON.stringify(DATOS_FORMULARIO)), "ni en ningún otro dato del formulario");
const f: DatosFicha = { jugador: "Ana", nombre: "Pip", genero: "Femenino", raza: VIEJA, clase: "Mercenario del Cuervo", veterania: "recluta", personalidad: ["valiente"], metodo: "estandar", base: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, linaje: "", trasfondo: "Una barquera de las ciénagas que busca a su hermano.", extra: "" } as any;
t(validarFicha(f).some((e) => /Elige una raza/.test(e)), "el formulario rechaza la raza vieja (Elige una raza)", validarFicha(f).join(" | "));
t(JSON.stringify(finales(f)) === JSON.stringify({ fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }) && pvIniciales(f) > 0, "finales y PV con la raza vieja no revientan: sin bono", JSON.stringify(finales(f)));
{
  const P = nuevaPartida(); normalizarPartida(P);
  let msg = ""; try { const r0: any = ejecutar("guardar_personaje", { don_arcano: false, nombre: "Pip", jugador: "Ana", raza: VIEJA, clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: { fue: 14, des: 12, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"] }, P); if (r0?.error) msg = txt(r0); } catch (e) { msg = (e as Error).message; }
  t(msg.length > 0 && !P.personajes.Pip, "guardar_personaje ya no acepta la raza (esquema cerrado)", msg.slice(0, 80));
}
t(idiomasIniciales({ raza: VIEJA, clase: "Mercenario del Cuervo", atributos: { int: 10 } }).idiomas.join() === "comun,cuervo", "una raza desconocida solo da Común y el de la clase");

// ---- 2. Partida antigua con un Mediano: no revienta y es neutral
{
  const P = nuevaPartida(); normalizarPartida(P);
  ejecutar("guardar_personaje", { don_arcano: false, nombre: "Pip", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 28, ca: 13, atributos: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, inventario: ["Espada larga", "Hacha de guerra"], dote: "Terco" }, P);
  ejecutar("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 28, ca: 13, atributos: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, inventario: ["Espada larga"], dote: "Terco" }, P);
  P.personajes.Pip.raza = VIEJA; delete (P.personajes.Pip as any).dote; // como vendría de un archivo antiguo
  const copia = JSON.parse(JSON.stringify(P));
  let err = ""; try { normalizarPartida(copia); } catch (e) { err = (e as Error).message; }
  t(err === "" && copia.personajes.Pip.raza === VIEJA, "normalizarPartida no lanza con «raza: Mediano de Hollín» y la conserva tal cual", err);
  const pip = copia.personajes.Pip, E = (n: string, d: object): any => ejecutar(n, d, copia);
  const intenta = (nombre: string, f: () => unknown) => { try { f(); return ""; } catch (e) { return `${nombre}: ${(e as Error).message}`; } };
  const fallos = [
    intenta("ficha", () => fichaTexto(pip)), intenta("estado DM", () => estadoParaDM(copia)), intenta("rasgos", () => rasgosAutomaticos(pip)),
    intenta("ayuda raza", () => ayuda(copia, "Pip", "raza", VIEJA)), intenta("clima", () => adaptacionDe(pip)), intenta("perfil daño", () => aplicarDanoAPersonaje(pip, 10, "fuego")),
    intenta("ventaja miedo", () => ventajaRacial(pip, "miedo")), intenta("velocidad", () => velocidadDe(copia, localizar(copia, "Pip"))),
    intenta("prueba", () => E("prueba", { quien: "Pip", habilidad: "sigilo", cd: 12, motivo: "se esconde tras un ogro grande" })),
    intenta("salvacion", () => E("prueba", { quien: "Pip", salvacion: "sab", cd: 12, motivo: "miedo: asustado por el ogro" })),
    intenta("empunar", () => E("empunar", { quien: "Pip", principal: "Hacha de guerra", a_dos_manos: true })),
    intenta("descanso", () => E("descanso", { tipo: "corto" })), intenta("recursos", () => E("usar_recurso", { quien: "Pip", accion: "ver" })),
    intenta("idiomas", () => E("idioma", { accion: "ver", quien: "Pip" })), intenta("curacion", () => E("detener_hemorragia", { quien: "Pip", herida: 1 })),
  ].filter(Boolean).filter((x) => !/detener_hemorragia|herida/i.test(x)); // detener_hemorragia sin hemorragia puede avisar: no es lo que se prueba
  t(fallos.length === 0, "ficha, estado del DM, rasgos, ayuda, clima, daño, velocidad, pruebas, empuñar, descanso, recursos e idiomas funcionan", fallos.join(" / ").slice(0, 300));
  t(rasgosAutomaticos(pip).length === rasgosAutomaticos(copia.personajes.Hugo).length - 1 || !rasgosAutomaticos(pip).some((x) => /Valiente|Sigilo natural|Afortunado|Obstinación/.test(x)), "sin rasgos de raza: ni Valiente, ni Sigilo natural, ni Afortunado, ni Obstinación");
  t(ventajaRacial(pip, "miedo") === null && adaptacionDe(pip).frio === undefined && adaptacionDe(pip).humedad === undefined, "sin ventaja contra el miedo y neutral al clima");
  t(velocidadDe(copia, localizar(copia, "Pip")).metros === 9, "velocidad neutra de 9 m (ya no 7,5 m)", String(velocidadDe(copia, localizar(copia, "Pip")).metros));
  // Armas pesadas: ya no hay talla pequeña que sufra desventaja
  E("aparecer_criatura", { nombre: "Lobo de Ceniza" }); const j = Object.values(copia.jefes)[0] as any; j.pv = j.pv_max = 100;
  E("iniciativa", { participantes: ["Pip", j.nombre] });
  iniciarRegistroDados([{ caras: 20, valor: 15 }, { caras: 20, valor: 10 }, { caras: 12, valor: 6 }]);
  let r = ""; try { r = txt(E("atacar", { atacante: "Pip", objetivo: j.nombre, arma: "Hacha de guerra", dano: "1d12+2", ca: 10 })); } catch (e) { r = "ERROR " + (e as Error).message; } liberarDados();
  t(!/ERROR/.test(r) && !/talla pequeña|desventaja con un arma pesada/i.test(r), "atacar con un arma pesada: sin la desventaja de «talla pequeña»", r.slice(0, 120));
  // el 1 natural ya no se repite por la raza (Afortunado)
  const E2 = (n: string, d: object): any => ejecutar(n, d, copia);
  E2("siguiente_asalto", {});
  iniciarRegistroDados([{ caras: 20, valor: 1 }, { caras: 20, valor: 20 }, { caras: 20, valor: 10 }]);
  let r2 = ""; try { r2 = txt(E2("atacar", { atacante: "Pip", objetivo: j.nombre, arma: "Hacha de guerra", dano: "1d12+2", ca: 10 })); } catch (e) { r2 = "ERROR " + (e as Error).message; } liberarDados();
  t(/torpeza|FALLO|fallo|falla/i.test(r2) && !/repite el 1|↻/.test(r2), "un 1 natural ya no se repite por la raza", r2.slice(0, 140));
}
console.log(`${ok} ok, ${mal} fallas`);
