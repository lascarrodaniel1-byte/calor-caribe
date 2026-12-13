import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { bestiarioGrupo } from "../../src/codice.ts";
import { BESTIARIO } from "../../src/bestiario.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
const ver = (n: string) => bestiarioGrupo(p).entradas.find((e) => e.nombre.startsWith(n));
const g0 = bestiarioGrupo(p);
const jefes = BESTIARIO.filter((c) => c.categoria === "jefe").length;
t(g0.entradas.length + g0.ocultos === BESTIARIO.length && g0.ocultos === jefes - 3, "al empezar: todos los monstruos y solo los jefes públicos (Juez, Hugin, Munin); el resto está por descubrir", `${g0.entradas.length} visibles, ${g0.ocultos} ocultos`);
t(!!ver("Wendigo") && !!ver("Lich") && !!ver("Hambriento") && !ver("Ysolde") && !ver("La Madre") && !ver("Vaskar"), "Ysolde, la Madre y Vaskar no aparecen todavía");
const j = JSON.stringify(ver("El Juez")); t(!/ka'?i/i.test(j) && !/arranc/i.test(j) && /Primer Inquisidor/.test(j), "la entrada pública del Juez no filtra su origen", "");
const w0 = ver("Wendigo")!; t(w0.secciones.find((s) => s.titulo === "Cómo ataca")?.bloqueada !== undefined && w0.secciones.find((s) => s.titulo === "Rasgos y puntos débiles")?.bloqueada !== undefined && w0.secciones[0].texto!.length > 20, "un monstruo sin visto: descripción abierta, ataque y rasgos bloqueados");
// ver y derrotar
E("aparecer_criatura", { nombre: "Wendigo" });
const w1 = ver("Wendigo")!; t(w1.vistas === 1 && !w1.secciones.find((s) => s.titulo === "Cómo ataca")!.bloqueada && w1.version > w0.version, "enfrentarse a una criatura desbloquea cómo ataca y sube la versión", `v${w0.version}→v${w1.version}`);
E("danar_criatura", { nombre: "Wendigo", cantidad: 9999 });
const w2 = ver("Wendigo")!; t(w2.derrotadas === 1 && !w2.secciones.find((s) => s.titulo === "Rasgos y puntos débiles")!.bloqueada, "derrotarla desbloquea sus rasgos y puntos débiles", `derrotadas ${w2.derrotadas}`);
E("aparecer_criatura", { nombre: "Wendigo", nombre_instancia: "Otro" });
// jefes: aparecer los descubre
E("aparecer_criatura", { nombre: "Ysolde" }); const y = ver("Ysolde"); t(!!y && /Corte Pálida/.test(JSON.stringify(y)) && !/Dracone|mat[oó]/i.test(JSON.stringify(y)), "un jefe encontrado aparece, con lo público de su tema y sin su secreto", "");
// descubrir
const d1 = E("saber", { accion: "descubrir", tema: "Lich", texto: "Un erudito dice que se esconde en una cripta de la Marca" }); const l1 = ver("Lich")!;
t(!d1.error && l1.notas.length === 1 && l1.vistas === 0, "descubrir añade una nota al bestiario", txt(d1).slice(0, 70));
E("saber", { accion: "descubrir", tema: "El Juez", capa: "secreto" }); const j2 = JSON.stringify(ver("El Juez")); t(/ka'?i/i.test(j2) && /La verdad/.test(j2), "descubrir la capa secreta muestra la verdad del jefe al grupo");
t(!!E("saber", { accion: "descubrir", tema: "Quimera inexistente" }).error, "descubrir exige una criatura del bestiario");
const k = E("saber", { accion: "descubrir", tema: "Kuru" }); t(!k.error && !!ver("Kuru"), "descubrir a un jefe lo hace aparecer", txt(k).slice(0, 60));

// --- Todo ser derrotado o dado por muerto entra en el bestiario del grupo (criaturas ad hoc, PNJ nombrados, combatientes sin ficha)
{
  const q = nuevaPartida(); normalizarPartida(q); const Q = (n: string, d: object): any => ejecutar(n, d, q);
  const ent = (n: string) => bestiarioGrupo(q).entradas.find((e) => e.nombre === n);
  const n0 = bestiarioGrupo(q).entradas.length;
  const sint = { nombre: "Centinela de sal", categoria: "jefe", peligro: 3, region: "Salinas sintéticas", descripcion: "Una figura de sal con ojos de vidrio.", ca: 14, pv: "30", velocidad: "9 m", atributos: "FUE 14", ataques: ["Puño de sal: +4, 1d8 contundente"], rasgos: ["Se deshace con agua dulce", "Origen (secreto): inventado"], habilidades: [] };
  Q("aparecer_criatura", { nombre: "Centinela de sal", definicion: sint });
  t(!ent("Centinela de sal"), "una criatura ad hoc que solo se ve aún no entra en el bestiario (solo derrotados)");
  Q("danar_criatura", { nombre: "Centinela de sal", cantidad: 9999 });
  const c1 = ent("Centinela de sal"); const cj = JSON.stringify(c1);
  t(!!c1 && c1.derrotadas === 1 && c1.vistas >= 1 && c1.peligro === 3 && /ojos de vidrio/.test(cj) && /Puño de sal/.test(cj) && /Se deshace con agua/.test(cj) && !/inventado/.test(cj) && c1.version > 0, "criatura ad hoc derrotada: entrada con descripción, peligro, ataques y rasgos (sin el origen secreto)", String(cj).slice(0, 100));
  // PNJ nombrado que muere por «pnj estado muerto» (fuera del catálogo)
  Q("pnj", { nombre: "Maese Orvo", rol: "Cambista de la lonja", voz: "seca", quiere: "cobrar una deuda" });
  t(!ent("Maese Orvo"), "un PNJ vivo no está en el bestiario");
  Q("pnj", { nombre: "Maese Orvo", estado: "muerto a manos del grupo" });
  const o = ent("Maese Orvo"); t(!!o && o.derrotadas === 1 && o.categoria === "pnj" && /Cambista/.test(JSON.stringify(o)) && !/seca|deuda/.test(JSON.stringify(o)) && o.version > 0, "PNJ nombrado muerto: entrada con su rol, sin voz ni motivos del DM");
  Q("pnj", { nombre: "Maese Orvo", estado: "muerto, enterrado" });
  t(ent("Maese Orvo")!.derrotadas === 1, "volver a anotar su muerte no la cuenta dos veces");
  Q("pnj", { nombre: "Dama Rue", rol: "Boticaria", voz: "suave", quiere: "curar", estado: "herida, no muerta" });
  t(!ent("Dama Rue"), "«no muerta» no es estar muerta");
  // PNJ que es una criatura del catálogo (El Juez Sin Ojos): la muerte cuenta en su ficha, aunque no esté en jefes
  const j0 = ent("El Juez Sin Ojos")!;
  Q("pnj", { nombre: "Juez sin ojos", rol: "Primer Inquisidor", voz: "grave", quiere: "juzgar" });
  Q("pnj", { nombre: "Juez sin ojos", estado: "muerto" });
  const j1 = ent("El Juez Sin Ojos")!; const jj = JSON.stringify(j1);
  t(j1.derrotadas === 1 && j1.version > j0.version && !ent("Juez sin ojos") && !/ka'?i/i.test(jj) && !j1.secciones.find((s) => s.titulo === "Rasgos y puntos débiles")!.bloqueada, "el Juez, PNJ de la trama, muerto: se registra en SU ficha del catálogo, sin filtrar su secreto", `v${j0.version}→v${j1.version}`);
  // Combatiente sin ficha (PNJ de combate) que cae y combate que se cierra
  Q("guardar_personaje", { don_arcano: false, nombre: "Ana", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: { fue: 14, des: 12, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"] });
  Q("iniciativa", { participantes: ["Ana"], pnj: [{ nombre: "Capitán Veyo", bono_ataque: 4, ca: 13, pv: 20 }, { nombre: "Escolta fiel", bono_ataque: 3, ca: 12, pv: 10, aliado: true }] });
  (q.combate!.pnj["Capitán Veyo"] as any).pv = 0; (q.combate!.pnj["Escolta fiel"] as any).pv = 0;
  Q("terminar_combate", {});
  t(ent("Capitán Veyo")?.derrotadas === 1 && !ent("Escolta fiel"), "un combatiente sin ficha derrotado entra con su nombre (un aliado caído no)");
  t(bestiarioGrupo(q).entradas.length === n0 + 3 && bestiarioGrupo(q).ocultos === g0.ocultos, "solo se añaden las entradas derrotadas; los jefes ocultos siguen igual");
  // Criatura del catálogo derrotada (ya funcionaba): sigue igual
  Q("aparecer_criatura", { nombre: "Wendigo" }); Q("danar_criatura", { nombre: "Wendigo", cantidad: 9999 });
  t(ent("Wendigo")?.derrotadas === 1, "criatura del catálogo derrotada: sin cambios");
}
console.log(`${ok} ok, ${mal} fallas`);
