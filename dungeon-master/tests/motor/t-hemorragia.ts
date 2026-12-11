// Hemorragia (sustituye al sistema de heridas): los ataques solo quitan PV; las heridas son notas de lectura; la hemorragia
// quita 1 PV por asalto hasta que se detiene (Medicina, vendaje o curación mágica). Partidas antiguas: las heridas pasan a notas.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { readFileSync } from "node:fs";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const fijar = (...v: [number, number][]) => iniciarRegistroDados(v.map(([caras, valor]) => ({ caras, valor })));
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const ATRS = { fue: 14, des: 14, con: 14, int: 10, sab: 10, car: 10 };
function mesa(clase = "Mercenario del Cuervo", extra: object = {}) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Tez", jugador: "Tez", raza: "Humano del Faro", clase, nivel: 3, pv_max: 30, ca: 12, atributos: ATRS, inventario: ["Espada larga", "Vendas"], dote: "Cicatrizado", ...extra });
  E("guardar_personaje", { don_arcano: false, nombre: "Doc", jugador: "Doc", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 30, ca: 12, atributos: ATRS, inventario: ["Vendas"], dote: "Cicatrizado" });
  return { p, E, tez: p.personajes.Tez as any };
}
const sangra = (x: any) => x.condiciones.includes("hemorragia");

// 1. Ataques: solo PV. Un crítico contundente no abre nada; uno cortante abre hemorragia (y no reduce el máximo).
{ const { p, E, tez } = mesa();
  E("aparecer_criatura", { nombre: "Hambriento", repetir: true }); E("iniciativa", { participantes: ["Tez", "Hambriento"] });
  E("plano", { escena: "sala", poner: [{ nombre: "Tez" }] }); E("plano", { poner: [{ nombre: "Hambriento", ref: "Tez", direccion: "N", metros: 1.5 }] });
  fijar([20, 20], [20, 20], [20, 20], [4, 4], [4, 4], [4, 4], [100, 50], [100, 50]);
  E("atacar", { atacante: "Hambriento", objetivo: "Tez", dano: "1d4", bono: 50, tipo_dano: "contundente" }); liberarDados();
  t(tez.heridas.length === 0 && !sangra(tez) && tez.pv < 30, "crítico contundente: solo daño (sin herida ni hemorragia)", `${tez.pv} ${tez.condiciones}`);
  t(tez.pv_max === 30, "el máximo de PV no baja");
  const q = nuevaPartida(); normalizarPartida(q); void p; void q; }
{ const { E, tez } = mesa();
  E("aparecer_criatura", { nombre: "Hambriento", repetir: true }); E("iniciativa", { participantes: ["Tez", "Hambriento"] });
  E("plano", { escena: "sala", poner: [{ nombre: "Tez" }] }); E("plano", { poner: [{ nombre: "Hambriento", ref: "Tez", direccion: "N", metros: 1.5 }] });
  fijar([20, 20], [20, 20], [20, 20], [4, 4], [4, 4], [4, 4]);
  E("atacar", { atacante: "Hambriento", objetivo: "Tez", dano: "1d4", bono: 50, tipo_dano: "cortante" }); liberarDados();
  t(sangra(tez) && tez.heridas.length === 0 && tez.pv_max === 30, "crítico cortante: hemorragia, sin heridas y sin bajar el máximo", `${tez.condiciones}`); }

// 2. −1 PV por asalto; avanzar_asaltos; a 0 PV cuenta como golpe en el suelo.
{ const { E, tez } = mesa();
  E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] });
  t(sangra(tez), "la condición hemorragia se puede poner con modificar_personaje");
  const r = E("avanzar_asaltos", { asaltos: 3 });
  t(tez.pv === 27 && /−3 PV/.test(txt(r)), "avanzar_asaltos: −1 PV por asalto", `${tez.pv}`);
  tez.pv = 1; E("avanzar_asaltos", { asaltos: 2 });
  t(tez.pv === 0 && tez.condiciones.includes("inconsciente"), "a 0 PV cae inconsciente y sigue desangrándose", `${tez.pv} ${tez.condiciones}`);
  t(tez.pv_max === 30, "el máximo no cambia"); }

// 3. Se detiene: vendaje, Medicina, magia curativa.
{ const { E, tez } = mesa(); E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] });
  const r = lanza(() => E("detener_hemorragia", { paciente: "Tez", sanador: "Doc", metodo: "vendaje" }));
  t(!sangra(tez) && !/ERROR/.test(r), "vendaje: la hemorragia se detiene sin tirada", r.slice(0, 100)); }
{ const { E, tez } = mesa(); E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] });
  fijar([20, 15]); const r = lanza(() => E("detener_hemorragia", { paciente: "Tez", sanador: "Doc", metodo: "medicina", bono_medicina: 3 })); liberarDados();
  t(!sangra(tez), "Medicina con éxito (15+3 ≥ CD 10): se detiene", r.slice(0, 100));
  E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] });
  fijar([20, 2]); const r2 = lanza(() => E("detener_hemorragia", { paciente: "Tez", sanador: "Doc", metodo: "medicina", bono_medicina: 0 })); liberarDados();
  t(sangra(tez), "Medicina con fallo: sigue sangrando", r2.slice(0, 100)); }
{ const { E, tez } = mesa(); E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] }); tez.pv = 10;
  E("modificar_personaje", { nombre: "Tez", pv: 15, agregar_condiciones: [] });
  const r = lanza(() => E("detener_hemorragia", { paciente: "Tez", sanador: "Doc", metodo: "vendaje" }));
  t(!sangra(tez), "tras detenerla, ya no sangra", r.slice(0, 60)); }

// 3b. Anestesia del paciente: suma a la tirada de Medicina y se consume una sola vez; el vendaje no la gasta.
{ const { E, tez } = mesa(); E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] }); tez.anestesia = 4;
  fijar([20, 8]); const r = lanza(() => E("detener_hemorragia", { paciente: "Tez", sanador: "Doc", metodo: "medicina", bono_medicina: 0 })); liberarDados();
  t(!sangra(tez) && /anestesia \+4/.test(r), "con anestesia +4: 8+4 ≥ CD 10 detiene la hemorragia", r.slice(0, 120));
  t(!tez.anestesia, "la anestesia se consume");
  E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] });
  fijar([20, 8]); const r2 = lanza(() => E("detener_hemorragia", { paciente: "Tez", sanador: "Doc", metodo: "medicina", bono_medicina: 0 })); liberarDados();
  t(sangra(tez) && !/anestesia/.test(r2), "sin anestesia: 8 < CD 10 falla, como antes", r2.slice(0, 100)); }
{ const { E, tez } = mesa(); E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] }); tez.anestesia = 2;
  E("detener_hemorragia", { paciente: "Tez", sanador: "Doc", metodo: "vendaje" });
  t(!sangra(tez) && tez.anestesia === 2, "el vendaje sin tirada no gasta la anestesia"); }

// 4. Notas de herida: solo lectura.
{ const { E, tez } = mesa();
  E("anotar_herida", { nombre: "Tez", texto: "cicatriz en el antebrazo izquierdo" });
  t(tez.heridas.length === 1 && /antebrazo/.test(tez.heridas[0].texto), "anotar_herida: guarda la nota");
  const pv = tez.pv; E("avanzar_asaltos", { asaltos: 5 });
  t(tez.pv === pv && !sangra(tez), "la nota no tiene efecto mecánico");
  E("anotar_herida", { nombre: "Tez", quitar: tez.heridas[0].id });
  t(tez.heridas.length === 0, "se puede borrar la nota"); }

// 5. Partida antigua: las heridas pasan a notas y las que sangraban activan la hemorragia.
{ const raw = JSON.parse(readFileSync(new URL("../fixtures/partida-mesa.json", import.meta.url), "utf8"));
  raw.personajes.Aldo.heridas = [{ id: "H1", gravedad: "grave", ubicacion: "muslo derecho", descripcion: "tajo", sangrando: true, zona_vital: "ambar" }, { id: "H2", gravedad: "leve", ubicacion: "brazo", descripcion: "roce" }];
  raw.personajes.Aldo.anemia = 3; raw.personajes.Aldo.sangrado = 2; raw.personajes.Aldo.pv = 40; raw.personajes.Aldo.condiciones = ["inconsciente (anemia)"];
  normalizarPartida(raw); const a = raw.personajes.Aldo;
  t(a.heridas.length === 2 && typeof a.heridas[0].texto === "string" && /grave muslo derecho/.test(a.heridas[0].texto), "heridas antiguas → notas de texto", JSON.stringify(a.heridas[0]));
  t(sangra(a), "la herida que sangraba activa la hemorragia");
  t(!("anemia" in a) && !("sangrado" in a) && !a.condiciones.some((c: string) => /anemia/.test(c)), "se retiran anemia y sangrado antiguos"); }

// 6. Flagelante (Sangre fría) y Barbero (sutura de campo) siguen funcionando.
{ const { E, tez } = mesa("Flagelante", { nivel: 5 }); tez.pv = 20; E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] });
  E("avanzar_asaltos", { asaltos: 3 });
  t(tez.pv === 20 && sangra(tez), "Flagelante con Sangre fría: la hemorragia no le quita PV", `${tez.pv}`); }
{ const { E, tez } = mesa(); tez.pv = 20; E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] });
  E("avanzar_asaltos", { asaltos: 3 });
  t(tez.pv === 17, "otra clase: sangra normalmente", `${tez.pv}`); }
{ const { E, p } = mesa(); E("guardar_personaje", { don_arcano: false, nombre: "Bar", jugador: "Bar", raza: "Humano del Faro", clase: "Barbero-Cirujano", nivel: 3, pv_max: 24, ca: 12, atributos: ATRS, inventario: ["Kit de sanador"], dote: "Cicatrizado" });
  const tez = p.personajes.Tez; tez.pv = 10; E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] });
  const r = lanza(() => E("detener_hemorragia", { paciente: "Tez", sanador: "Bar", metodo: "vendaje" }));
  t(!sangra(tez) && !/ERROR/.test(r), "Barbero detiene la hemorragia con su kit", r.slice(0, 120)); }

// 7. En combate sangra sola al cambiar de asalto.
{ const { E, tez } = mesa();
  E("aparecer_criatura", { nombre: "Hambriento", repetir: true }); E("iniciativa", { participantes: ["Tez", "Hambriento"] });
  E("modificar_personaje", { nombre: "Tez", agregar_condiciones: ["hemorragia"] }); const pv = tez.pv;
  E("siguiente_asalto", {});
  t(tez.pv === pv - 1, "siguiente_asalto: −1 PV por la hemorragia", `${pv} → ${tez.pv}`); }

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
