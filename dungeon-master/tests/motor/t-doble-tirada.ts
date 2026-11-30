// «Doble tirada en una misma acción»: defensas del motor (las de la página, con el mock, están en tests/ui/doble-tirada.mjs).
//  · el repaso solo registra: `rechazoDeRepaso` deja pasar las herramientas de registro y rechaza dados, ataques, daño y combate (y `tipo_dano` en modificar_personaje);
//  · `claveDeTirada`: la misma tirada idéntica en un turno tiene la misma clave (insensible a mayúsculas, espacios y orden de campos) y otro motivo, otro personaje,
//    otra CD, `repetir: true`, un ataque en combate (ataques múltiples) u otras acciones no se vigilan;
//  · `avisoYaTirado` lleva el resultado anterior y cómo pedir otra tirada;
//  · lo que justifica las defensas: sin ellas `ejecutar` tira de nuevo cada vez, y los dados de un intento descartado vuelven a salir iguales al reutilizarlos.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar, herramientas } from "../../src/herramientas.ts";
import { avisoYaTirado, claveDeTirada, rechazoDeRepaso } from "../../src/repaso.ts";
import { iniciarRegistroDados, liberarDados, registroDados } from "../../src/dados.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

// ---- repaso: solo registrar
const nombres = herramientas.map((h) => h.name);
const permitidas = nombres.filter((n) => rechazoDeRepaso(n, {}) === null);
const REGISTRO = ["tiempo", "pasar_tiempo", "descanso", "ubicacion", "pnj", "saber", "trama", "anotar_mundo", "crear_objeto", "modificar_personaje", "infligir_herida", "condicion", "experiencia", "guardar_personaje", "terminar_combate"];
t(REGISTRO.every((n) => nombres.includes(n) && permitidas.includes(n)), "el repaso puede registrar: hora, lugar, PNJ, trama, notas, objetos, oro, heridas, condiciones, ficha", REGISTRO.filter((n) => !permitidas.includes(n)).join(","));
const TIRAN = ["tirar_dados", "prueba", "atacar", "lanzar_hechizo", "danar_criatura", "habilidad_criatura", "iniciativa", "siguiente_asalto", "avanzar_asaltos", "salvacion_muerte", "estabilizar", "tirar_don_arcano", "generar_botin", "encuentro", "aparecer_criatura", "trampa", "caida", "accion_combate", "reaccion", "maniobra", "usar_vial", "behelit", "reabrir_tiradas", "viajar"];
t(TIRAN.every((n) => nombres.includes(n) && rechazoDeRepaso(n, {}) !== null), "el repaso NO puede tirar dados, atacar, dañar ni resolver combate", TIRAN.filter((n) => rechazoDeRepaso(n, {}) === null).join(","));
t(/repaso no tira dados/i.test(rechazoDeRepaso("tirar_dados", {}) ?? "") && /ok/.test(rechazoDeRepaso("atacar", {}) ?? ""), "el rechazo dice «el repaso no tira dados» y qué hacer");
t(rechazoDeRepaso("modificar_personaje", { nombre: "Aldo", pv_cambio: -3, tipo_dano: "fuego" }) !== null && rechazoDeRepaso("modificar_personaje", { nombre: "Aldo", oro_cambio: 5 }) === null && rechazoDeRepaso("modificar_personaje", { nombre: "Aldo", pv_cambio: -3 }) === null, "modificar_personaje vale en el repaso salvo con tipo_dano (tira la salvación del estado)");
t(rechazoDeRepaso("accion_inexistente", {}) !== null && rechazoDeRepaso("tirar_dados", null) !== null, "lo desconocido o raro queda fuera por defecto");
console.log(`   (${permitidas.length} de ${nombres.length} herramientas valen en el repaso)`);

// ---- misma tirada, misma clave
const TD = { expresion: "1d8", motivo: "Daño del hacha" };
const k = (a: string, d: unknown, c = false) => claveDeTirada(a, d, c);
t(!!k("tirar_dados", TD) && k("tirar_dados", TD) === k("tirar_dados", { motivo: "  daño DEL hacha ", expresion: "1D8" }), "misma tirada = misma clave (mayúsculas, espacios y orden de campos no cuentan)");
t(k("tirar_dados", TD) !== k("tirar_dados", { ...TD, motivo: "Daño del hacha, segundo golpe" }) && k("tirar_dados", TD) !== k("tirar_dados", { ...TD, expresion: "1d10" }), "otro motivo u otra expresión = otra tirada (legítima)");
t(k("tirar_dados", { ...TD, repetir: true }) === null && k("tirar_dados", TD) !== null, "repetir: true pide otra tirada: no se vigila");
const PR = { quien: "Aldo", habilidad: "atletismo", cd: 12, motivo: "trepar" };
t(!!k("prueba", PR) && k("prueba", PR) === k("prueba", { ...PR }) && k("prueba", PR) !== k("prueba", { ...PR, quien: "Bruna" }) && k("prueba", PR) !== k("prueba", { ...PR, cd: 15 }) && k("prueba", PR) !== k("prueba", { ...PR, habilidad: "sigilo" }) && k("prueba", PR) !== k("prueba", { ...PR, ventaja: true }), "prueba: otro personaje, CD, habilidad o ventaja = otra prueba");
const AT = { atacante: "Aldo", objetivo: "Ogro", arma: "Espada larga" };
t(k("atacar", AT, true) === null && !!k("atacar", AT, false), "atacar: en combate no se vigila (ataques múltiples; la economía del asalto ya rechaza el de más); fuera de combate sí");
t(["pnj", "modificar_personaje", "ubicacion", "iniciativa", "siguiente_asalto", "lanzar_hechizo", "salvacion_muerte"].every((n) => k(n, { x: 1 }) === null) && k("tirar_dados", undefined) === null && k("tirar_dados", [1]) === null, "otras acciones y datos raros no se vigilan");
const y = avisoYaTirado('{"dados":[5]}');
t(/YA TIRADO/.test(y) && /\[5\]/.test(y) && /repetir: true/.test(y), "«ya tirado» devuelve el resultado anterior y dice cómo pedir otra");

// ---- por qué hacen falta: sin ellas, cada llamada tira
const p = nuevaPartida(); normalizarPartida(p);
const E = (n: string, d: object): any => ejecutar(n, d, p);
E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 30, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: ["Espada larga"] });
iniciarRegistroDados();
const a = E("tirar_dados", { expresion: "1d1000", motivo: "Azar del mercader" }), b = E("tirar_dados", { expresion: "1d1000", motivo: "Azar del mercader" });
const dos = registroDados().filter((d) => d.caras === 1000).length;
t(dos === 2 && !!a.aviso && !!b.aviso, "el motor, por sí solo, tira y avisa cada vez (por eso la página vigila la clave en el turno)", `${dos} dados`);
// un intento descartado: sus dados vuelven a salir iguales en la re-narración
const vistos = registroDados();
iniciarRegistroDados(vistos);
const c = E("tirar_dados", { expresion: "1d1000", motivo: "Azar del mercader" }), d = E("tirar_dados", { expresion: "1d1000", motivo: "Azar del mercader" });
t(JSON.parse(c.contenido).dados[0] === JSON.parse(a.contenido).dados[0] && JSON.parse(d.contenido).dados[0] === JSON.parse(b.contenido).dados[0], "con los dados del intento descartado, la re-narración repite las mismas tiradas, en orden");
liberarDados();
// el ataque de más en combate lo rechaza la economía del asalto
E("aparecer_criatura", { nombre: "Ogro", repetir: true });
const og = Object.values(p.jefes)[0].nombre;
E("iniciativa", { participantes: ["Aldo", og] });
E("plano", { escena: "sala", poner: [{ nombre: "Aldo" }] });
E("plano", { poner: [{ nombre: og, ref: "Aldo", direccion: "N", metros: 1.5 }] });
const a1 = E("atacar", { atacante: "Aldo", objetivo: og, arma: "Espada larga", dano: "1d8+3" }), a2 = E("atacar", { atacante: "Aldo", objetivo: og, arma: "Espada larga", dano: "1d8+3" });
t(!a1.error && !!a2.error && /ya hizo 1 ataque/.test(a2.contenido), "en combate, un segundo ataque idéntico del mismo asalto lo rechaza el propio motor", a2.contenido.slice(0, 60));
// el repaso tampoco resuelve usar_recurso con objetivos (Aliento de ácido, Pulso, Destello: tiran salvaciones y daño); sin objetivos (Furia, Segundo aliento) sigue valiendo
t(rechazoDeRepaso("usar_recurso", { quien: "Aldo", recurso: "Aliento de ácido", objetivos: ["Ogro"] })?.includes("con objetivos") === true, "repaso: usar_recurso con objetivos se rechaza");
t(rechazoDeRepaso("usar_recurso", { quien: "Aldo", recurso: "Destello", objetivo: "Ogro" }) !== null, "repaso: usar_recurso con objetivo (Destello) se rechaza");
t(rechazoDeRepaso("usar_recurso", { quien: "Aldo", recurso: "Furia" }) === null && rechazoDeRepaso("usar_recurso", { quien: "Aldo", recurso: "Furia", objetivos: [] }) === null, "repaso: usar_recurso sin objetivos (Furia) sigue permitido");
console.log(`${ok} ok, ${mal} fallas`);
