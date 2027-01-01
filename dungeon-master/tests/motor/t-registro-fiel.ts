// Partida real en modo ahorro: lo que la ficha, el mapa y la trama decían no era lo que había pasado.
import { conSuEtiqueta } from "../../src/equipo.js";
import { normalizarPartida, nuevaPartida } from "../../src/estado.js";
import { pistasFuertes } from "../../src/ahorro.js";
import { ejecutar } from "../../src/navegador.js";
import { pistasDeRepaso } from "../../src/repaso.js";
import { resolverSoplo } from "../../src/degollador.js";
let ok = 0, mal = 0;
const t = (c: unknown, n: string, x?: unknown) => { if (c) ok++; else { mal++; console.log("FALLA", n, x ?? ""); } };
const p = nuevaPartida();
const at = { fue: 12, des: 14, con: 12, int: 10, sab: 10, car: 10 };
const pj = (nombre: string, clase: string, inventario: string[]) => (p.personajes[nombre] = { nombre, clase, raza: "Humano del Faro", nivel: 2, atributos: at, inventario, condiciones: [], heridas: [], oro: 10, pv: 6, pv_max: 12 } as never);
pj("Aldo", "Mercenario del Cuervo", ["Espada larga"]);
pj("Sil", "Degollador", ["Daga", "Cerbatana", "Dardos (20)"]);
normalizarPartida(p); // fichas completas: con una a medias, la acción se rechaza y no deja nada
const sil = p.personajes.Sil!;
const ej = (n: string, d: unknown) => ejecutar(n, d as never, p);
const total = (n: number) => { p.secuencia = { ...(p.secuencia ?? {}), pasos: p.secuencia?.pasos ?? [], pendientes: [], situacion: {}, total: n } as never; };

// dardos
sil.dardos = { sanos: 18, impregnados: [] };
resolverSoplo(p, { atacante: "Sil", objetivo: "x" } as never, { resultado: "fallo" } as never, { dardo: "sano" });
t(sil.inventario.includes("Dardos (17)") && sil.inventario.length === 3, "el inventario dice los dardos que quedan", sil.inventario);
ej("dardos", { quien: "Sil", accion: "reponer", cantidad: 3 });
t(sil.inventario.includes("Dardos (20)"), "y sube al reponer", sil.inventario);

// objetos con su [O#]
ej("modificar_personaje", { nombre: "Sil", agregar_objetos: ["Daga corta de buena factura"] });
const r = ej("crear_objeto", { nombre: "Daga corta de buena factura", apariencia: "hoja fina", calidad: "de calidad" });
const id = Object.keys(p.objetos)[0];
t(!r.error && sil.inventario.includes(`Daga corta de buena factura [${id}]`) && !sil.inventario.includes("Daga corta de buena factura") && /Ya lo llevaba Sil/.test(r.contenido), "añadido antes de registrarlo: es el mismo", [r.contenido, sil.inventario]);
ej("crear_objeto", { nombre: "Espada larga", apariencia: "otra espada", calidad: "encantado" });
t(p.personajes.Aldo!.inventario[0] === "Espada larga", "lo corriente de su clase no se convierte en lo encantado", p.personajes.Aldo!.inventario);
ej("crear_objeto", { nombre: "Llave de latón torcida", apariencia: "llave", calidad: "normal" });
ej("modificar_personaje", { nombre: "Aldo", agregar_objetos: ["llave de latón torcida"] });
t(p.personajes.Aldo!.inventario.some((x) => /^Llave de latón torcida \[O\d+\]$/.test(x)), "registrado antes de darlo: también", p.personajes.Aldo!.inventario);
t(conSuEtiqueta(p, "Llave de latón torcida") === "Llave de latón torcida" && conSuEtiqueta(p, "Cuerda") === "Cuerda", "si ya la lleva alguien o no existe, tal cual");

// descanso corto
const d = ej("descanso", { tipo: "corto" });
t(/Nadie ha gastado dados.*Aldo \(6\/12 PV, 2 d\d+\).*Sil/.test(d.contenido) && /nadie gasta dados/.test(d.aviso ?? "") && sil.pv === 6, "descanso sin dados: lo dice", [d.contenido, d.aviso]);
const d2 = ej("descanso", { tipo: "corto", dados: [{ quien: "Sil", cantidad: 1 }] });
t(/se gastan dados/.test(d2.aviso ?? "") && sil.pv > 6 && !/Nadie ha gastado/.test(d2.contenido), "con dados, cura", d2.contenido);

// trama con booleano
const tr = ej("trama", { objetivo: "Hallar al dueño de los pagarés", amenaza: "El patrón de la lonja quiere borrar las pruebas antes del alba" });
const reloj = p.trama!.reloj;
const tr2 = ej("trama", { proximo_paso: "Interrogar al comprador", avanzar_amenaza: true });
t(!tr.error && !tr2.error && p.trama!.reloj === reloj + 1 && p.trama!.paso === "Interrogar al comprador", "avanzar_amenaza: true vale 1", tr2.contenido);
t(!!ej("trama", { avanzar_amenaza: 9 }).error, "y lo absurdo se sigue rechazando");

// sucesos
const n = (p.sucesos ?? []).length;
ej("modificar_personaje", { nombre: "Aldo", notas: "Debe tres monedas" });
t((p.sucesos ?? []).length === n && !(p.sucesos ?? []).some((x) => /actualizada:/.test(x)), "sin líneas vacías en el libro", p.sucesos);

// lugar y PNJ
total(10);
ej("ubicacion", { lugar: "Armería del cuartel", region: "Aldenmar" });
ej("pnj", { nombre: "Calder", rol: "marinero", voz: "ronca", quiere: "agua" });
total(30);
ej("pnj", { nombre: "Sargento Brel", rol: "sargento", voz: "seca", quiere: "orden" });
const pistas = pistasDeRepaso(p, { texto: "Bajan en fila y entran en las celdas, donde huele a humedad.", llamadas: ["pnj"] });
t(pistasFuertes(pistas).some((x) => /«Armería del cuartel».*\(celdas\)/.test(x)), "entrar en un sitio común avisa también en ahorro", pistas);
const no = (texto: string, llamadas: string[] = []) => !pistasDeRepaso(p, { texto, llamadas }).some((x) => /El mapa dice/.test(x));
t(no("Entran en la armería y dejan las lanzas.") && no("Entran en las celdas.", ["ubicacion"]) && no("El sargento habla de las celdas y del canal."), "ni el mismo sitio, ni ya registrado, ni nombrarlo");
const u = ej("ubicacion", { lugar: "Celdas del cuartel", region: "Aldenmar", cerca_de: "Armería del cuartel", direccion: "S" });
t(!p.pnjs!["Calder"]!.en_escena && p.pnjs!["Sargento Brel"]!.en_escena && /Se quedan atrás.*Calder/.test(u.contenido) && !/Calder/.test(u.aviso ?? ""), "al cambiar de sitio, el que no aparecía se queda atrás", u);
ej("pnj", { nombre: "Calder", dijo: "Agua, por favor." });
t(p.pnjs!["Calder"]!.en_escena, "y vuelve si habla");

// plano
ej("plano", { escena: "Pasillo", poner: [{ nombre: "Reja" }, { nombre: "Aldo", ref: "Reja", direccion: "N", metros: 1 }] });
const m = ej("plano", { mover: [{ nombre: "Aldo", hacia: "Reja", metros: 3 }] });
t(!m.error && !m.aviso, "avanzar 0 m no se enseña", [m.contenido, m.aviso]);

// botín viejo
p.botinPendiente = { oro: 0, objetos: ["Lanza [O90]"], avisos: 2 };
ej("generar_botin", { origen: "saqueo", cantidad: 1 });
t(!p.botinPendiente?.objetos.includes("Lanza [O90]"), "lo que nadie recogió no vuelve", p.botinPendiente);
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
