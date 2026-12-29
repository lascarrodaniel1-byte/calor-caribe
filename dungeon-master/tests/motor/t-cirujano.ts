// El Cirujano, uno de los Cinco (reglas_mano 4): toma sangre al herir, niega los poderes de cada clase, se lava con agua, y sus demás artes.
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { consultaDeEstado, estadoParaDM } from "../../src/navegador.ts";
import { ataquesPorAccion } from "../../src/rasgos.ts";
import { caEfectiva } from "../../src/manos.ts";
import { salvacion, salvacionCompetente } from "../../src/reglas.ts";
import { cirujano, FROTAR, NOMBRE_CIRUJANO, SIN_RASTRO } from "../../src/negador.ts";
import { CLASES } from "../../src/mundo.ts";

let ok = 0, mal = 0;
const t = (c: unknown, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const original = crypto.getRandomValues.bind(crypto);
/** Todos los dados sacan `v` (o su máximo). null: azar de verdad. */
const fijos = (v: number | null) => { crypto.getRandomValues = (v === null ? original : ((b: Uint32Array) => { b[0] = v - 1; return b; })) as typeof crypto.getRandomValues; };
const C = NOMBRE_CIRUJANO;
const ARMA: Record<string, string> = { Segador: "Guadaña de Neter", Degollador: "Daga", "Cazador de Brujas": "Shotel", Flagelante: "Bastón" };
function mk(clases: string[], nivel = 17, version = 4) {
  fijos(null);
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza; p.reglas_mano = version;
  const E = (n: string, d: object) => { const r = ejecutar(n, d as never, p); return { ...r, t: String(r.contenido) }; };
  clases.forEach((clase, i) => {
    const r = E("guardar_personaje", { don_arcano: false, nombre: `P${i}`, jugador: `j${i}`, raza: "Humano del Faro", clase, nivel, pv_max: 200, ca: 14, atributos: { fue: 16, des: 16, con: 14, int: 16, sab: 16, car: 16 }, inventario: [ARMA[clase] ?? "Espada larga", "Arco largo"], dote: "Duro de pelar", linaje: "noble" });
    if (r.error) throw new Error(r.t);
    p.personajes[`P${i}`]!.manos = { principal: ARMA[clase] ?? "Espada larga" } as never;
  });
  const M = (opcion: string, objetivo?: string) => E("usar_recurso", { quien: "P0", recurso: "Mano Vacía", opcion, objetivo });
  const pelea = () => { const r = M("cinco", "cirujano"); if (r.error) throw new Error(r.t); p.jefes[C]!.pv = p.jefes[C]!.pv_max = 5000; const i = E("iniciativa", { participantes: [C, ...Object.keys(p.personajes)] }); if (i.error) throw new Error(i.t);
    p.combate!.orden = [C, ...Object.keys(p.personajes)].map((nombre) => p.combate!.orden.find((o) => o.nombre === nombre)!); p.combate!.sorprendidos = []; return p.jefes[C]!; };
  /** Hiere y se frota: la salvación falla (dado 1) salvo que se diga. */
  const negar = (n = "P0", dado = 1) => { delete p.jefes[C]!.mojado; p.jefes[C]!.sangre = [n]; p.combate!.turnos = {}; fijos(dado); const r = E("habilidad_criatura", { criatura: C, habilidad: FROTAR, objetivos: [n] }); fijos(null); return r; };
  const limpio = () => { if (p.combate) p.combate.turnos = {}; };
  return { p, E, M, pelea, negar, limpio, pj: (n = "P0") => p.personajes[n]! };
}
const DE_CLASE = /Furia:|furtivo|Presa marcada|Filos de cazador|Castigo|⛓|Estigma|Comuni[oó]n|Cestos|Filo de brasa|Arma de ceniza|Sangre drac|hambrienta|Avatar|asombrosa|Desviar|Paso elusivo|anatom[ií]a|temerario|clase \+|Marca del cazador/i;

{ // cuándo y cómo aparece
  t(nuevaPartida().reglas_mano === 4, "las partidas nuevas lo traen");
  t(mk(["Hechicero"], 8).M("cinco", "cirujano").error, "antes del nivel 9 no se deja encontrar");
  t(mk(["Hechicero"], 12, 3).M("cinco", "cirujano").error && !consultaDeEstado(mk(["Hechicero"], 12, 3).p, "mano")!.includes("«Frotarse"), "en las partidas empezadas no existe");
  const m = mk(["Hechicero", "Druida", "Segador"], 9);
  t(m.M("cinco", "viuda").error, "los otros cuatro aún no pelean");
  const r = m.M("cinco", "cirujano"); t(!r.error && m.p.jefes[C] && !/Mano Vac|Cinco/.test(r.aviso ?? ""), "entra sin delatar a la Mano", r.aviso);
  t(m.M("cinco", "cirujano").error, "no entra dos veces"); t(!m.M("jefa").error === false, "la jefa sigue pidiendo la Sala");
  t(consultaDeEstado(m.p, "mano")!.includes("«Frotarse la sangre»"), "la guía lo cuenta");
  t(Number(cirujano(4, 13).pv) > Number(cirujano(3, 9).pv), "crece con el grupo");
}
{ // la sangre
  const m = mk(["Mercenario del Cuervo", "Hechicero"]), j = m.pelea();
  t(m.E("habilidad_criatura", { criatura: C, habilidad: FROTAR, objetivos: ["P0"] }).error, "sin sangre no hay negación");
  fijos(19); const g = m.E("atacar", { atacante: C, objetivo: "P0", arma: "Cuchilla de amputar", dano: "2d6+7", tipo_dano: "cortante" }); fijos(null);
  t(/guarda sangre de P0/.test(g.t) && j.sangre?.join() === "P0", "al herir la toma", g.t);
  const s = m.negar("P0", 20); t(/aguanta/.test(s.t) && !m.pj().negado && !j.sangre?.length, "si la salva, nada, y la muestra se gasta", s.t);
  const n = m.negar(); t(/NEGADO/.test(n.t) && m.pj().negado && m.pj().condiciones.includes("negado"), "si falla, negado", n.t);
  t(/negado/.test(estadoParaDM(m.p)), "el DM lo ve en su ficha");
  j.sangre = ["P1"]; m.limpio(); t(/a la vez/.test(m.E("habilidad_criatura", { criatura: C, habilidad: FROTAR, objetivos: ["P1"] }).t), "uno a la vez");
  j.pv = 2000; t(!m.negar("P1").error && m.pj("P1").negado, "por debajo de la mitad, dos");
}
for (const clase of CLASES.map((c) => c.nombre)) { // cada clase: pierde lo suyo y conserva el cuerpo
  const m = mk([clase, "Mercenario del Cuervo"]); const p = m.pj(); m.pelea();
  if (clase === "Berserker de Ceniza") m.E("usar_recurso", { quien: "P0", recurso: "Furia" });
  if (clase === "Cazador de Brujas") { p.marca_caza = { objetivo: C, ronda: 1 }; p.tactica = "guardia"; }
  if (clase === "Flagelante") p.tatuajes = [{ runa: "estigma_haema", region: "brazos" }] as never;
  if (clase === "Segador") p.avatar = 10 as never;
  p.veterania = "curtido"; // el oficio (críticos de leyenda) no es de clase: aquí solo se mira la clase
  p.pv = 90; const antes = { ca: caEfectiva(p), ataques: ataquesPorAccion(p) };
  if (["Berserker de Ceniza", "Degollador", "Cazador de Brujas", "Flagelante", "Segador", "Mercenario del Cuervo"].includes(clase)) { // control: sin negar, sus rasgos sí salen
    fijos(clase === "Mercenario del Cuervo" ? 19 : 15); const r = m.E("atacar", { atacante: "P0", objetivo: C, arma: ARMA[clase] ?? "Espada larga", dano: "1d8+3", ...(clase === "Degollador" ? { ventaja: true } : {}) }); fijos(null);
    t(clase === "Mercenario del Cuervo" ? /CRÍTICO/.test(r.t) : DE_CLASE.test(r.t), `${clase}: control sin negar`, r.t); m.limpio(); p.pv = 90;
  }
  const n = m.negar(); t(p.negado, `${clase}: queda negado`, n.t);
  t(!p.furia && caEfectiva(p) === antes.ca && ataquesPorAccion(p) === antes.ataques, `${clase}: conserva armadura y ataques, y la furia se apaga`);
  const arma = ARMA[clase] ?? "Espada larga", golpes: string[] = [];
  for (let i = 0; i < antes.ataques; i++) { fijos(15); const r = m.E("atacar", { atacante: "P0", objetivo: C, arma, dano: "1d8+3" }); fijos(null); if (r.error) t(false, `${clase}: ataca cuerpo a cuerpo`, r.t); golpes.push(r.t); }
  t(golpes.every((x) => /IMPACTO/.test(x) && !DE_CLASE.test(x)), `${clase}: golpea sin rasgos`, golpes.join("\n").match(DE_CLASE) ?? golpes[0]);
  m.limpio(); fijos(15); const rec = m.E("atacar", { atacante: C, objetivo: "P0", arma: "Cuchilla de amputar", dano: "2d6+7", tipo_dano: "cortante" }); fijos(null); t(!rec.error && !DE_CLASE.test(rec.t), `${clase}: tampoco se defiende con ellos`, rec.t.match(DE_CLASE));
  if (clase === "Mercenario del Cuervo") { m.limpio(); fijos(19); t(!/CRÍTICO/.test(m.E("atacar", { atacante: "P0", objetivo: C, arma, dano: "1d8+3" }).t), "Mercenario: sin crítico de veterano"); fijos(null); }
  if (clase === "Degollador") { m.limpio(); fijos(15); t(!/furtivo/i.test(m.E("atacar", { atacante: "P0", objetivo: C, arma, dano: "1d8+3", ventaja: true }).t), "Degollador: sin furtivo ni con ventaja"); fijos(null); }
  t(p.clase === clase && JSON.stringify(p.marca_caza?.objetivo) === (clase === "Cazador de Brujas" ? `"${C}"` : undefined), `${clase}: sigue siendo quien es`);
  m.limpio(); t(/está negado/.test(m.E("atacar", { atacante: "P0", objetivo: C, arma: "Arco largo", a_distancia: true, dano: "1d8" }).t), `${clase}: no dispara`);
  const ACC: [string, object][] = [["lanzar_hechizo", { lanzador: "P0", quien: "P0", hechizo: "Rayo de ceniza" }], ["papeles", { quien: "P0", accion: "colocar" }], ["artificiero", { quien: "P0", accion: "automata_atacar" }], ["sangre_ajena", { quien: "P0", objetivo: C }], ["descarga", { quien: "P0", objetivo: C }]];
  for (const [a, d] of ACC) { const r = m.E(a, d); t(r.error && (/está negado/.test(r.t) || /no válidos/.test(r.t)), `${clase}: ${a}`, r.t); }
  t(salvacionCompetente(p, "con") === salvacionCompetente(m.pj("P0"), "con") && !/ventaja/.test(salvacion(p, "des", 12).texto) && !/ventaja/.test(salvacion(p, "con", 12).texto), `${clase}: salva sin las ventajas de su clase`);
  p.pv = 90;
  const usos = m.E("usar_recurso", { quien: "P0", accion: "ver" }).t; const rec1 = /Usos: ([^/]+?) \d/.exec(usos)?.[1];
  if (rec1) t(/está negado|no se gasta con usar_recurso/.test(m.E("usar_recurso", { quien: "P0", recurso: rec1 }).t), `${clase}: ${rec1} no responde`, m.E("usar_recurso", { quien: "P0", recurso: rec1 }).t);
  // el otro lo lava
  m.limpio(); const l = m.E("usar_recurso", { quien: "P1", recurso: "Lavar la sangre" }); t(!l.error && !p.negado && !p.condiciones.includes("negado") && /recupera sus poderes/.test(l.t), `${clase}: el agua se lo devuelve`, l.t);
}
{ // lavar: acción, distancia y otras aguas
  const m = mk(["Hechicero", "Mercenario del Cuervo", "Hechicero"]), j = m.pelea();
  t(m.E("usar_recurso", { quien: "P1", recurso: "Lavar la sangre" }).error, "sin sangre frotada no hay qué lavar");
  m.negar(); m.limpio(); for (let i = 0; i < ataquesPorAccion(m.pj("P1")); i++) m.E("atacar", { atacante: "P1", objetivo: C, dano: "1d8" }); t(/gastó su acción/.test(m.E("usar_recurso", { quien: "P1", recurso: "Lavar la sangre" }).t), "tras atacar no queda acción");
  m.limpio(); j.sangre = ["P1"]; m.E("usar_recurso", { quien: "P1", recurso: "Lavar la sangre" }); t(m.p.combate!.turnos!.P1!.ataques === 1 && !j.sangre?.length, "lavar cuesta un ataque y le quita las muestras");
  j.sangre = ["P0"]; m.limpio(); t(/empapado/.test(m.E("habilidad_criatura", { criatura: C, habilidad: FROTAR, objetivos: ["P0"] }).t), "empapado no puede frotarse otra"); m.p.combate!.ronda += 2; fijos(1); t(!m.E("habilidad_criatura", { criatura: C, habilidad: FROTAR, objetivos: ["P0"] }).error, "dos asaltos después, sí"); fijos(null); m.limpio(); m.E("usar_recurso", { quien: "P1", recurso: "Lavar la sangre" });
  m.negar(); m.E("plano", { escena: "sala", poner: [{ nombre: "P1" }] }); m.E("plano", { poner: [{ nombre: C, ref: "P1", direccion: "N", metros: 8 }] }); m.limpio(); t(/como mucho/.test(m.E("usar_recurso", { quien: "P1", recurso: "Lavar la sangre" }).t), "hay que acercarse"); delete m.p.plano;
  j.condiciones = ["en el agua"]; const r = m.E("tirar_dados", { expresion: "1d4", motivo: "nada" }); t(!m.pj().negado && /arrastra la sangre/.test(r.t), "caer al agua también la lava", r.t); j.condiciones = [];
  m.negar(); m.limpio(); let w = { t: "", error: true as boolean | undefined }; m.pj("P2").magia!.tipos!.push("agua"); for (let i = 0; i < 40 && m.pj().negado; i++) { m.pj("P2").gastados = {}; m.limpio(); w = m.E("lanzar_hechizo", { lanzador: "P2", hechizo: "Conjurar agua", objetivo: C }) as never; }
  t(!m.pj().negado, "Conjurar agua también", w.t);
}
{ // cuánto dura
  const m = mk(["Hechicero"]); m.pelea(); m.negar();
  fijos(20); const r = m.E("siguiente_asalto", {}); fijos(null); t(!m.pj().negado && /Recupera sus poderes/.test(r.t), "al superar la salvación del asalto", r.t);
  m.negar(); m.p.combate!.orden.reverse(); fijos(20); m.E("siguiente_asalto", {}); t(m.pj().negado, "si aún no ha tenido turno, no la repite"); m.E("siguiente_asalto", {}); fijos(null); t(!m.pj().negado, "al siguiente, sí");
  m.negar(); fijos(1); for (let i = 0; i < 10; i++) m.E("siguiente_asalto", {}); fijos(null); t(!m.pj().negado, "un minuto como mucho");
  m.negar(); m.p.jefes[C]!.pv = 1; m.limpio(); const f = m.E("danar_criatura", { nombre: C, cantidad: 50 }); t(!m.pj().negado && m.p.mano!.caidos?.join() === "cirujano", "si cae, todo vuelve, y son uno menos", f.t);
  t(/ya murió/.test(m.M("cinco", "cirujano").t), "no vuelve de la muerte");
  const q = mk(["Berserker de Ceniza"]); q.pelea(); q.negar(); q.E("terminar_combate", { resultado: "huida" }); t(!q.pj().negado, "acaba con el combate");
}
{ // volver a guardar la ficha a media negación no se la quita
  const m = mk(["Degollador"]); m.pelea(); m.negar(); const x = m.pj();
  const r = m.E("guardar_personaje", { nombre: "P0", jugador: "j0", raza: x.raza, clase: x.clase, nivel: x.nivel, pv_max: x.pv_max, ca: x.ca, atributos: x.atributos, inventario: x.inventario, condiciones: x.condiciones });
  t(!r.error && m.pj().negado && m.pj().condiciones.includes("negado"), "guardar la ficha conserva la negación", r.t.slice(0, 200));
}
{ // sus otras artes
  const m = mk(["Hechicero", "Druida"]), j = m.pelea();
  m.E("plano", { escena: "sala", poner: [{ nombre: "P0" }] }); m.E("plano", { poner: [{ nombre: C, ref: "P0", direccion: "N", metros: 20 }] });
  t(m.E("habilidad_criatura", { criatura: C, habilidad: SIN_RASTRO, objetivos: ["P0"] }).error, "sin rastro pide sangre"); j.sangre = ["P0"];
  const r = m.E("habilidad_criatura", { criatura: C, habilidad: SIN_RASTRO, objetivos: ["P0"] }); const a = m.p.plano!.puntos.P0!, b = m.p.plano!.puntos[C]!;
  t(!r.error && Math.hypot(a.x - b.x, a.y - b.y) <= 1.6 && j.condiciones?.some((x) => /invisible/.test(x)), "vuelve a su lado, sin que se le vea", r.t);
  const g = m.E("atacar", { atacante: C, objetivo: "P0", arma: "Cuchilla de amputar", dano: "2d6+7" }); t(/ventaja/.test(g.t) && !j.condiciones?.some((x) => /invisible/.test(x)), "ataca con ventaja y se deja ver", g.t);
  m.limpio(); t(/una vez por combate/.test(m.E("habilidad_criatura", { criatura: C, habilidad: SIN_RASTRO, objetivos: ["P0"] }).t), "una por combate");
  m.limpio(); fijos(1); const c = m.E("habilidad_criatura", { criatura: C, habilidad: "Ceniza a los ojos", objetivos: ["P0", "P1"] }); fijos(null); t(m.pj().condiciones.some((x) => /cegado/.test(x)), "la ceniza ciega", c.t);
}
{ // guardar y volver a abrir a media negación
  const m = mk(["Berserker de Ceniza"]); m.pelea(); m.negar(); const q: Partida = JSON.parse(JSON.stringify(m.p)); normalizarPartida(q);
  t(q.personajes.P0!.negado && q.personajes.P0!.clase === "Berserker de Ceniza" && ejecutar("usar_recurso", { quien: "P0", recurso: "Furia" }, q).error, "sigue negado al volver");
}
{ // un hechizo de ataque puede nombrar a su enemigo (antes: «No existe el personaje»)
  const m = mk(["Hechicero", "Mercenario del Cuervo"], 12), g = m.pj().magia!; m.pelea(); g.tipos = ["fuego"] as never; g.escuelas = ["elemental"] as never;
  const L = (objetivo: string) => { m.limpio(); fijos(20); const r = m.E("lanzar_hechizo", { lanzador: "P0", hechizo: "Bola de fuego", objetivo }); fijos(null); return r; };
  const r = L(C); t(!r.error && /Tirada del hechizo/.test(r.t) && /Objetivo: El Cirujano\. Aplica/.test(r.t), "contra una criatura", r.t);
  t(/Objetivo: El Cirujano, P1/.test(L("El Cirujano, P1").t), "contra varios"); t(!/Aplica tú/.test(L("P1").t), "sobre un personaje, como siempre");
  t(/No existe el personaje/.test(L("Nadie").t), "a quien no existe, no");
}
console.log(`${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
