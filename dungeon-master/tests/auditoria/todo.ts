// TODAS las herramientas mezcladas al azar con datos verosímiles sacados de su propio esquema, sobre mesas vivas (combate, plano, viaje, agua, naves…), en partidas
// nuevas y en antiguas (sin interruptores). Tras cada llamada se comprueban invariantes: nada lanza, ningún texto roto, ningún número raro en todo el estado, una acción
// rechazada no cambia la partida, y ésta sobrevive a guardarse. Uso: npx tsx tests/auditoria/todo.ts [semilla] [mesas] [--usos] [--porques]
import { nuevaPartida, normalizarPartida, type Partida } from "../../src/estado.ts";
import { ejecutar, fijarAccionesDelTurno, herramientas } from "../../src/herramientas.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { CLASES, RAZAS } from "../../src/mundo.ts";
import { BESTIARIO } from "../../src/bestiario.ts";
import { HECHIZOS } from "../../src/magia.ts";
import { HECHIZOS_NUEVOS } from "../../src/hechizos_base.ts";
import { DOTES } from "../../src/dotes.ts";
import { ENFERMEDADES } from "../../src/enfermedades.ts";
import { CATALOGO } from "../../src/condiciones.ts";
import { IDIOMAS } from "../../src/idiomas.ts";
import { TIPOS_NAVE } from "../../src/naves.ts";
import { PLANOS } from "../../src/artificiero_base.ts";
import { RUNAS_FORJA } from "../../src/runas_forja_base.ts";
import { RUNAS_HAEMA } from "../../src/runas_haema_base.ts";
import { ESTILOS } from "../../src/estilos.ts";
import { ARMAS } from "../../src/armadura.ts";
import { VOTOS } from "../../src/juramento_base.ts";
import { INVOCACIONES, INVOCACIONES_NUEVAS } from "../../src/segador_base.ts";
import { GUARIDAS } from "../../src/guarida.ts";
import { activarCalendario } from "../../src/clima.ts";
import { recursosDe } from "../../src/recursos.ts";

let s = Number(process.argv[2] ?? 1) | 0; const mesas = Number(process.argv[3] ?? 40), semilla = s;
const azar = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
(globalThis.crypto as unknown as { getRandomValues: (b: Uint32Array) => Uint32Array }).getRandomValues = (b) => { b[0] = Math.floor(azar() * 4294967296); return b; };
const de = <T,>(a: readonly T[]): T => a[Math.floor(azar() * a.length)]!;
const ent = (a: number, b: number) => a + Math.floor(azar() * (b - a + 1));
type J = { type?: string; enum?: unknown[]; properties?: Record<string, J>; required?: string[]; items?: J; minimum?: number; maximum?: number; minItems?: number; description?: string; anyOf?: J[] };
const problemas = new Map<string, { n: number; x: string }>(), usos = new Map<string, [number, number]>(), porques = new Map<string, number>();
const nota = (k: string, x = "") => { const v = problemas.get(k); if (v) v.n++; else problemas.set(k, { n: 1, x: x.slice(0, 700) }); };
const MALO = /TypeError|Cannot read|is not a function|is not iterable|undefined|\bNaN\b|\bInfinity\b|call stack|\[object Object\]|RangeError/;
const TEXTOS = ["Algo que cuenta el grupo con sus palabras", "Recuperar el farol de la abadía antes del alba", "La viuda del molino quiere venganza por su hijo", "Un pasillo húmedo con dos puertas"];
const LUGARES = ["Aldea de Prueba", "Molino hundido", "Puerto Ceniza", "Cripta vieja"];
const clave = (h: string, e: Record<string, unknown>) => { const a = e.accion ?? e.tipo; return typeof a === "string" ? `${h}.${a}` : h; };

/** Números raros, en cualquier rincón del estado. */
function raros(o: unknown, r = "", out: string[] = []): string[] {
  if (typeof o === "number") { if (!Number.isFinite(o)) out.push(`${r}=${o}`); }
  else if (o && typeof o === "object") for (const k of Object.keys(o)) raros((o as Record<string, unknown>)[k], `${r}/${k}`, out);
  return out;
}

const ARMAS_MANO = ["Espada larga", "Daga", "Arco largo", "Ballesta ligera", "Escudo", "Martillo de guerra", "Gran hacha", "Cerbatana", "Explosivo (x3)"];
let llamadas = 0, rechazos = 0;
for (let m = 0; m < mesas; m++) {
  const p: Partida = nuevaPartida();
  const vieja = azar() < 0.3; if (vieja) for (const k of Object.keys(p)) if (k.startsWith("reglas_")) delete (p as unknown as Record<string, unknown>)[k];
  normalizarPartida(p); fijarAccionesDelTurno(null);
  const clases = [...CLASES].sort(() => azar() - 0.5).slice(0, ent(5, 8)).map((c) => c.nombre);
  const pjs = () => Object.keys(p.personajes), malos = () => Object.keys(p.jefes), gente = () => Object.keys(p.combate?.pnj ?? {});
  const alguien = () => de([...pjs(), ...pjs(), ...malos(), ...gente()]);
  const X = (n: string, e: Record<string, unknown>) => {
    llamadas++; const foto = () => JSON.stringify({ ...p, accionesUsadas: 0, situacionesVistas: 0 }), antes = foto(), reloj0 = p.reloj?.segundos, pelea0 = !!p.combate, k = clave(n, e), u = usos.get(k) ?? [0, 0]; usos.set(k, u);
    const ctx = JSON.stringify(e).slice(0, 260); let t = "", mal = false;
    try { const r = ejecutar(n, e, p); t = `${r.contenido}\n\u0001${r.aviso ?? ""}`; mal = !!r.error; } catch (x) { nota(`${n}: lanza ${(x as Error).message.slice(0, 70)}`, `${ctx} ${(x as Error).stack}`); mal = true; }
    u[mal ? 1 : 0]++;
    const f = MALO.exec(t); if (f) nota(`${k}: sale «${f[0]}»`, `${ctx} · ${t.slice(Math.max(0, f.index - 140), f.index + 120)}`);
    if (mal) { rechazos++; const q = `${k}: ${t.replace(/P\d/g, "P").replace(/\d+/g, "#").slice(0, 140)}`; porques.set(q, (porques.get(q) ?? 0) + 1); if (foto() !== antes) { const a = JSON.parse(antes), d: string[] = []; const ver = (x: any, y: any, r: string) => { if (JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === "object" && typeof y === "object") for (const c of new Set([...Object.keys(x), ...Object.keys(y)])) ver(x[c], y[c], `${r}/${c}`); else d.push(`${r}: ${JSON.stringify(x)?.slice(0, 50)} → ${JSON.stringify(y)?.slice(0, 50)}`); }; ver(a, JSON.parse(foto()), ""); if (d.length) nota(`${k}: rechazada, pero cambia ${d[0]!.split(":")[0]!.replace(/P\d|\/[A-ZÁÉÍ][^/]*/g, "·")}`, `${ctx} · ${t.slice(0, 160)} · ${d.slice(0, 4).join(" ; ")}`); } }
    const rr = raros(p); if (rr.length) nota(`${k}: número raro en el estado`, `${ctx} · ${rr.slice(0, 3).join(" ")}`);
    for (const x of Object.values(p.personajes)) {
      if (x.pv < 0 || !Number.isInteger(x.pv) || x.pv > x.pv_max) nota(`${k}: PV fuera de sitio`, `${ctx} · ${x.nombre} ${x.clase} ${x.pv}/${x.pv_max}`);
      if (x.oro < 0) nota(`${k}: oro negativo`, ctx);
      if (new Set(x.condiciones).size !== x.condiciones.length) nota(`${k}: condición repetida`, `${ctx} ${x.condiciones.join("|")}`);
      if (x.pv > 0 && !x.condiciones.includes("muerto") && x.condiciones.includes("moribundo")) nota(`${k}: moribundo en pie`, ctx);
      if (x.inventario.some((i) => typeof i !== "string" || !i.trim())) nota(`${k}: objeto vacío en el inventario`, ctx);
      if (Object.values(x.atributos).some((v) => v < 0 || v > 40)) nota(`${k}: atributo imposible`, `${ctx} ${JSON.stringify(x.atributos)}`);
    }
    // Lo que ven los jugadores: ni secretos ni palabras de dentro del programa.
    const av = t.slice(t.lastIndexOf("\u0001") + 1); { const g = /SECRETO|\(interno|no lo muestres|para el DM|\{|=true|\b(?!j\d|P\d)[a-záéíóú]{3,}_[a-z_]{3,}\b/.exec(av); if (!mal && g) nota(`${k}: aviso a los jugadores con «${g[0]}»`, `${ctx} · ${av.slice(Math.max(0, g.index - 120), g.index + 80)}`); }
    if (!mal) {
      if (pelea0 && p.combate && p.reloj && reloj0 !== undefined && p.reloj.segundos - reloj0 > 600 && p.combate.orden.some((o) => (p.personajes[o.nombre]?.pv ?? 0) > 0) && p.combate.orden.some((o) => (p.jefes[o.nombre]?.pv ?? 0) > 0)) nota(`${k}: ${Math.round((p.reloj.segundos - reloj0) / 60)} min de reloj en pleno combate`, ctx);
      if (n === "terminar_combate") { if (p.combate) nota(`${k}: el combate sigue abierto`, ctx); for (const x of Object.values(p.personajes)) { const q = x.condiciones.filter((c) => /^(derribado|agarrado|aturdido|cubiert|a cubierto|marcado por runas)/i.test(c)); if (q.length) nota(`${k}: ${q[0]} tras acabar la pelea`, `${ctx} ${x.nombre}: ${x.condiciones}`); } }
      if (p.combate) { const ns = p.combate.orden.map((o) => o.nombre); if (new Set(ns).size !== ns.length) nota(`${k}: alguien repetido en la iniciativa`, `${ctx} ${ns}`); for (const o of p.combate.orden) if (p.jefes[o.nombre] && p.jefes[o.nombre]!.pv <= 0) nota(`${k}: criatura muerta en la iniciativa`, `${ctx} ${o.nombre}`); }
      for (const x of Object.values(p.personajes)) { if (x.condiciones.includes("muerto") && x.pv > 0) nota(`${k}: muerto con ${x.pv > 0 ? "PV" : ""}`, `${ctx} ${x.nombre} ${x.pv}`); if (new Set(x.condiciones).size !== x.condiciones.length) nota(`${k}: condición repetida`, `${ctx} ${x.nombre} ${x.condiciones}`); if (x.pv > 0 && x.condiciones.includes("inconsciente") && x.muerte) nota(`${k}: con PV y muriéndose`, `${ctx} ${x.nombre} ${x.pv}`); }
      if (/(\p{Extended_Pictographic}\uFE0F?) +\1/u.test(av)) nota(`${k}: aviso con el símbolo repetido`, av.slice(0, 120));
      if (/(^|\s)##? /.test(av)) nota(`${k}: aviso con título de reglas`, `${ctx} · ${av.slice(0, 300)}`);
      for (const x of Object.values(p.personajes)) if (x.pv <= 0 && !x.condiciones.some((c) => /inconsciente|muerto/.test(c)) && !x.forma) nota(`${k}: a 0 PV y consciente`, `${ctx} ${x.nombre} ${x.condiciones}`);
      for (const o of p.combate?.orden ?? []) { const nn = (o as any).nombre ?? o; if (!p.personajes[nn] && !p.jefes[nn] && !p.combate!.pnj?.[nn] && !Object.values({ ...p.jefes, ...p.combate!.pnj, ...p.personajes }).some((c: any) => c.nombre === nn)) nota(`${k}: en la iniciativa hay quien no existe`, `${ctx} ${nn}`); }
      if (azar() < 0.15) { const q: Partida = JSON.parse(JSON.stringify(p)); normalizarPartida(q); const d: string[] = []; const ver = (x: any, y: any, r: string) => { if (d.length > 3 || JSON.stringify(x) === JSON.stringify(y)) return; if (x && y && typeof x === "object" && typeof y === "object") for (const c of new Set([...Object.keys(x), ...Object.keys(y)])) ver(x[c], y[c], `${r}/${c}`); else d.push(`${r}: ${JSON.stringify(x)?.slice(0, 60)} → ${JSON.stringify(y)?.slice(0, 60)}`); }; ver(JSON.parse(JSON.stringify(p)), JSON.parse(JSON.stringify(q)), ""); if (d.length) nota(`guardar y cargar cambia ${d[0]!.split(":")[0]!.replace(/\/P\d/g, "/·").replace(/(jefes|pnj|pnjs|objetos)\/[^/]+/, "$1/·").replace(/\d+/g, "#")}`, `${k} ${ctx} · ${d.join(" ; ")}`); }
    }
    for (const j of Object.values(p.jefes)) if (j.pv > j.pv_max || j.pv < 0) nota(`${k}: PV de criatura`, `${ctx} ${j.nombre} ${j.pv}/${j.pv_max}`);
    for (const g of Object.values(p.combate?.pnj ?? {})) if (g.pv !== undefined && g.pv < 0) nota(`${k}: PV de PNJ negativos`, ctx);
    return { t, mal };
  };
  /** Valor verosímil para un campo, por su nombre y su esquema. */
  const valor = (h: string, campo: string, e: J, quien?: string): unknown => {
    const pj = quien && p.personajes[quien] ? p.personajes[quien]! : p.personajes[de(pjs())];
    if (e.anyOf) e = de(e.anyOf);
    if (e.enum) return de(e.enum);
    if (e.type === "boolean") return azar() < 0.5;
    if (e.type === "integer" || e.type === "number") {
      const a = e.minimum ?? 1, b = Math.min(e.maximum ?? 20, campo === "nivel" ? 12 : a + 25);
      const v = azar() < 0.1 ? (e.maximum ?? b) : ent(Math.ceil(a), Math.max(Math.ceil(a), Math.floor(b))); return v;
    }
    if (e.type === "array") {
      if (/^(quienes|personajes|objetivos|participantes|protegidos|excluir|candidatos|sacrificados)$/.test(campo) && e.items?.type === "string") return [...new Set([campo === "objetivos" ? alguien() : de(pjs()), de(pjs()), ...(campo === "participantes" ? [...pjs(), ...malos()] : [])])];
      if (/(agregar|quitar)_objetos|inventario/.test(campo)) return [campo === "quitar_objetos" && pj?.inventario.length ? de(pj.inventario) : de([...ARMAS_MANO, "Cuerda", "Frasco de sal (x2)", "Raciones (5)", "Odre de agua (1)"])];
      if (/condiciones/.test(campo)) return [campo === "quitar_condiciones" && pj?.condiciones.length ? de(pj.condiciones) : de(CATALOGO).id];
      if (campo === "votos") return VOTOS.slice(0, 3).map((v) => v.nombre);
      return Array.from({ length: Math.max(e.minItems ?? 1, ent(1, 2)) }, () => valor(h, campo.replace(/s$/, ""), e.items ?? { type: "string" }, quien));
    }
    if (e.type === "object") { const o: Record<string, unknown> = {}; for (const [k, v] of Object.entries(e.properties ?? {})) if (e.required?.includes(k) || azar() < 0.4) o[k] = valor(h, k, v, quien); return o; }
    switch (campo) {
      case "quien": case "sanador": case "lanzador": case "jinete": case "portador": case "receptor": case "supervisa": case "pj": return de(pjs());
      case "atacante": case "objetivo": case "objetivo2": case "paciente": case "contra": case "victima": case "montura": case "por": case "ref": case "hacia": case "de": case "con": if (h === "montura") return "Caballo"; return alguien();
      case "criatura": return malos().length && azar() < 0.9 ? de(malos()) : de(BESTIARIO).nombre;
      case "nombre_accion": return de(Object.values(GUARIDAS)).acciones?.[0]?.nombre ?? "Temblor";
      case "nombre": case "plantilla":
        if (h === "aparecer_criatura") return de(BESTIARIO.filter((c) => c.peligro <= 4)).nombre;
        if (/danar|habilidad_criatura/.test(h)) return malos().length ? de(malos()) : "Nadie";
        if (/modificar_personaje|anotar_herida/.test(h)) return de(pjs());
        if (h === "invocacion") return de([...INVOCACIONES, ...INVOCACIONES_NUEVAS]);
        if (h === "liberar_alma" || h === "entregar_almas") return pj?.almas?.length ? de(pj.almas).nombre : "Nadie";
        if (h === "plano") return alguien();
        if (h === "trampa") return p.trampas?.length ? de(p.trampas).nombre : "Foso";
        return de(["Torvo", "Anela", "Foso", "La Gaviota", "Brasa nueva", "Sargento Iro"]);
      case "habilidad": { const j = p.jefes[malos()[0] ?? ""]; return j?.definicion.habilidades.length ? de(j.definicion.habilidades).nombre : "Zarpazo"; }
      case "expresion": case "dano": case "dados": return de(["1d6", "2d6+3", "1d8+2", "3d4", "1d10"]);
      case "recurso": { const l = pj ? recursosDe(pj) : []; return l.length ? de(l).def.nombre : "Furia"; }
      case "opcion": return de(["lobo", "fuego", "fue", "volver", "cinco", "atletismo", "Espada larga"]);
      case "hechizo": case "hechizos": return azar() < 0.6 && pj?.magia.hechizos.length ? de(pj.magia.hechizos) : de([...HECHIZOS, ...HECHIZOS_NUEVOS]).nombre;
      case "arma": case "principal": case "secundaria": return azar() < 0.5 ? de(ARMAS_MANO) : de(ARMAS).nombre;
      case "objeto": case "pergamino": case "catalizador": return pj?.inventario.length ? de(pj.inventario) : "Espada larga";
      case "condicion": return de(CATALOGO).id;
      case "dote": return de(DOTES).nombre;
      case "enfermedad": return de(ENFERMEDADES).nombre;
      case "idioma": return de(IDIOMAS).id;
      case "tipo": return h === "nave" ? de(Object.keys(TIPOS_NAVE)) : "fuego";
      case "tipo_dano": return de(["fuego", "cortante", "contundente", "perforante", "frio", "veneno", "necrotico", "sagrado", "rayo"]);
      case "plano": case "planos": return de(PLANOS).id;
      case "runa": return de([...RUNAS_FORJA, ...RUNAS_HAEMA]).nombre;
      case "arte": return de(ESTILOS).nombre;
      case "sustancia": return de(["Hiel de Víbora Gris", "Leche de Amapola Negra", "sal"]);
      case "id": case "reemplaza": case "olvidar": { const o = Object.keys((p as unknown as { objetos?: object }).objetos ?? {}); return h === "buscados" ? de(Object.keys(((p as unknown as { buscados?: { carteles?: object } }).buscados?.carteles) ?? { C1: 1 })) : o.length ? de(o) : "O1"; }
      case "lugar": case "cerca_de": case "viajando_hacia": case "destino_cerca_de": return de([...LUGARES, ...Object.keys((p as unknown as { mapa?: { lugares?: object } }).mapa?.lugares ?? {})]);
      case "jugador": return `j${ent(0, 4)}`;
      case "nave": return "La Gaviota";
      case "material": return de(["plata", "sal", "hierro"]);
      case "voto": return VOTOS[0]!.nombre;
      case "regente": return de(["Regente Mara", de(["Ysolde", "Juez Sin Ojos", "Khosrau I", "Madre de los Hambrientos"])]);
      case "cerrar_arco": case "avanzar_arco": case "arco": case "cerrar_hilo": return p.trama?.arcos?.length ? de(p.trama.arcos).nombre : "El farol perdido";
      case "cita": return "lo que el jugador ha escrito";
      default: return de(TEXTOS);
    }
  };
  clases.forEach((clase, i) => {
    const nivel = ent(1, 14), arma = de(ARMAS_MANO);
    const r = X("guardar_personaje", { don_arcano: clase === "Hechicero" && azar() < 0.5, nombre: `P${i}`, jugador: `j${i}`, linaje: de(["noble", "rico", "humilde"]), raza: de(RAZAS).nombre, clase, nivel, pv_max: 12 + nivel * 7, ca: 14, atributos: { fue: 15, des: 14, con: 14, int: 12, sab: 13, car: 12 }, oro: ent(0, 200), inventario: [arma, "Daga", "Frasco de sal (x3)", "Raciones (4)", "Odre de agua (2)", "Sangre de Santo (x2)", "Herramientas de ladrón"], ...(clase === "Hechicero" ? { escuelas_magia: ["elemental"], tipos_magia: ["fuego"] } : {}) });
    if (r.mal && !/Raza|raza|especie|clase/.test(r.t)) nota(`no se crea ${clase}`, r.t.slice(0, 300));
  });
  if (!pjs().length) continue;
  X("tiempo", { fijar: { dia: 1, hora: ent(0, 23) } }); X("ubicacion", azar() < 0.3 ? { lugar: "Pozo de Prueba", region: "Califato zhalsemenida", tipo: "ruina" } : { lugar: "Aldea de Prueba", region: "Aldenmar", tipo: "aldea" });
  if (azar() < 0.5) activarCalendario(p);
  if (azar() < 0.5) X("plano", { escena: "nave en ruinas", poner: pjs().map((n, i) => (i ? { nombre: n, ref: pjs()[0], direccion: de(["N", "S", "E", "O"]), metros: ent(1, 9) } : { nombre: n })) });
  /** Lo que pide cada acción para tener sentido: con esto se acepta la mayoría y se prueban de verdad. */
  const guiar = (h: string, e: Record<string, any>) => {
    const a = e.accion ?? e.tipo, q = p.personajes[e.quien] ?? p.personajes[de(pjs())]!, otro = de(pjs()), rival = malos().length ? de(malos()) : gente()[0] ?? otro;
    const solo = (...k: string[]) => { for (const c of Object.keys(e)) if (!k.includes(c) && !(herramientas as any[]).find((x) => x.name === h).input_schema.required?.includes(c)) delete e[c]; };
    switch (h) {
      case "prueba": if (e.tipo === "salvacion") { delete e.habilidad; e.atributo ??= "des"; } else { e.habilidad ??= "sigilo"; delete e.atributo; } break;
      case "atacar": for (const k of ["nervio", "yunque", "golpe_demoledor", "duelo", "castigo", "rasgo", "temerario", "dardo", "mano_secundaria", "legendaria", "en_cubierta", "desarmar", "reaccion"]) if (k in e && azar() < 0.8) delete e[k]; if (e.atacante === e.objetivo || !e.objetivo) e.objetivo = rival; if (e.cobertura === "total") delete e.cobertura; e.dano ??= "1d8+2"; break;
      case "lanzar_hechizo": { const m = Object.values(p.personajes).filter((x) => x.magia.hechizos.length && x.pv > 0); if (m.length) { const x = de(m); e.lanzador = x.nombre; e.hechizo = de(x.magia.hechizos); } e.objetivo ??= rival; delete e.hechizo_nuevo; break; }
      case "modificar_personaje": delete e.subclase; delete e.voto; delete e.elemento; delete e.nivel; delete e.agregar_hechizos; if (p.personajes[e.nombre]?.clase !== "Cantor de Pira") delete e.pericias; if (azar() < 0.9) delete e.maestria; break;
      case "detener_hemorragia": { const x = p.personajes[e.paciente] ?? q; e.paciente = x.nombre; if (!x.condiciones.some((c) => /^hemorragia/i.test(c))) X("modificar_personaje", { nombre: x.nombre, agregar_condiciones: ["hemorragia"] }); break; }
      case "salvacion_muerte": case "estabilizar": { const x = Object.values(p.personajes).find((c) => c.pv > 0 && !c.condiciones.includes("muerto")); if (x) { X("modificar_personaje", { nombre: x.nombre, pv_cambio: -x.pv, sin_estado: true }); e[h === "estabilizar" ? "objetivo" : "quien"] = x.nombre; if (h === "estabilizar") e.quien = otro; } break; }
      case "subir_nivel": if (azar() < 0.7) e.por_hito = true; delete e.aumento; delete e.dote; break;
      case "eleccion_nivel": e.aumento = { [de(["fue", "des", "con"])]: 2 }; delete e.dote; break;
      case "anotar_herida": e.texto ??= "Un corte en el brazo"; break;
      case "anotar_mundo": e.nota ??= "El puente está roto"; break;
      case "tiempo": if (!e.fijar) e.avanzar = { minutos: ent(1, 50) }; else if (p.reloj) { delete e.fijar; e.avanzar = { minutos: 10 }; } break;
      case "plano": if (!e.poner && !e.mover && !e.escena) e.mover = [{ nombre: de(pjs()), direccion: "N", metros: ent(1, 12) }]; break;
      case "dote": e.quien = q.nombre; if (e.accion === "elegir") e.dote ??= de(DOTES).nombre; break;
      case "arte_marcial": e.quien = q.nombre; e.arte ??= de(ESTILOS).nombre; break;
      case "comprender_magia": if (azar() < 0.5) { e.hechizo ??= "fuego"; e.visto = true; } else { const n = "Pergamino de fuego"; q.inventario.push(n); e.pergamino = n; delete e.hechizo; } break;
      case "maniobra": e.atacante = azar() < 0.7 ? otro : rival; e.objetivo = rival === e.atacante ? otro : rival; break;
      case "montura": if (a !== "montar" && !p.personajes[e.jinete]?.condiciones.some((c) => /montad/i.test(c))) { e.montura = "Caballo"; X("montura", { accion: "montar", jinete: e.jinete, montura: "Caballo" }); delete e.montura; } break;
      case "nave": { const nv = Object.keys(p.naves ?? {}); if (!nv.length && a !== "crear") X("nave", { accion: "crear", nave: "La Gaviota", tipo: de(Object.keys(TIPOS_NAVE)) }); e.nave = nv.length ? de(nv) : "La Gaviota"; if (a === "desembarcar" || a === "navegar") X("nave", { accion: "abordar", nave: e.nave, quienes: pjs() }); if (a === "crear") e.nave = `Nave ${ent(1, 9)}`; if (a === "danar") e.cantidad ??= 12; if (a === "navegar") { e.horas = ent(1, 5); e.viento = "normal"; } if (a === "abordaje") { e.otra = "La Rival"; X("nave", { accion: "crear", nave: "La Rival", tipo: de(Object.keys(TIPOS_NAVE)) }); } if (a === "reparar") e.tarea ??= "achicar"; e.quienes ??= [otro]; break; }
      case "trampa": { const t = (p.trampas ?? []) as { nombre: string }[]; if (a === "colocar" || !t.length) { const c = { accion: "colocar", ...(a === "abrir" ? { contiene: { peligro: 2, cantidad: 2 } } : {}), nombre: `Foso ${ent(1, 99)}`, lugar: "el pasillo", cd_detectar: 13, cd_desarmar: 12, efecto: { nombre: "Estacas", descripcion: "Salen del suelo", salvacion: "des", dano: "2d6", ...(azar() < 0.5 ? { cd: 13 } : {}) }, ...(azar() < 0.3 ? { contiene: { peligro: 2, cantidad: 2 } } : {}) }; if (a === "colocar") { solo(); Object.assign(e, c); break; } X("trampa", c); } e.nombre = ((p.trampas ?? []) as { nombre: string }[]).length ? de((p.trampas ?? []) as { nombre: string }[]).nombre : "Foso"; e.quienes = [otro]; if (a === "desarmar" || a === "detectar" || a === "abrir") e.quienes = [q.nombre]; break; }
      case "buscados": { const c = ["C" + ent(1, 12), ...(p.buscados ? Object.keys((p.buscados as any).estados ?? {}) : [])]; const t = /\b([A-Z]{1,3}-?\d+|[a-z_]+\d*)\b(?= [A-ZÁ])/.exec(X("buscados", { accion: "ver" }).t); void t; void c; e.id = de(["B02", "B03", "B04", "B07", "B11"]); e.quien = otro; delete e.datos; if (a === "capturar") e.estado = de(["vivo", "muerto"]); if (a === "cartel") { delete e.id; e.datos = { nombre: "Orsa la Zurda", descripcion: "Manca y alta", viva: 40, firma: "Sargento Iro", delito: "contrabando", peligro: ent(1, 3) }; } if (["pista", "capturar", "entregar", "abandonar"].includes(String(a))) X("buscados", { accion: "aceptar", id: e.id, quien: otro }); if (a === "entregar") X("buscados", { accion: "capturar", id: e.id, quien: otro, estado: "vivo" }); break; }
      case "clima": if (a === "anomalia") Object.assign(e, { nombre: "Helada negra", causa: "Un pacto roto en el norte", tipo: "intensa" }); if (a === "terminar_anomalia") { const l = p.calendario?.anomalias ?? []; if (l.length) e.id = (l[0] as any).id; } break;
      case "guarida": { const d = de(BESTIARIO.filter((c) => GUARIDAS[c.nombre])); if (!p.jefes[d.nombre]) X("aparecer_criatura", { nombre: d.nombre, repetir: true }); e.criatura = d.nombre; if (a !== "declarar") X("guarida", { accion: "declarar", criatura: d.nombre }); e.nombre_accion = de(GUARIDAS[d.nombre]!.acciones).nombre; delete e.objetivos; break; }
      case "presagio_criatura": { const d = de(BESTIARIO.filter((c) => c.presagios)); if (!p.jefes[d.nombre]) X("aparecer_criatura", { nombre: d.nombre, repetir: true }); e.criatura = d.nombre; e.valor = p.jefes[d.nombre]?.presagios[0]; break; }
      case "enfermedad": e.quienes = [q.nombre]; e.sanador = otro; if (a === "tratar" || a === "curar" || a === "aislar") { if (!q.enfermedades?.length) for (let i = 0; i < 4 && !q.enfermedades?.length; i++) X("enfermedad", { accion: "exponer", quienes: [q.nombre], enfermedad: de(ENFERMEDADES).nombre, cd: 25 }); e.enfermedad = (q.enfermedades?.[0] as any)?.id ?? e.enfermedad; e.metodo ??= "cuidados"; } else e.enfermedad ??= de(ENFERMEDADES).nombre; break;
      case "examinar_objeto": { if (!Object.keys(p.objetos ?? {}).length) X("crear_objeto", { nombre: "Anillo mate", calidad: "maldito", apariencia: "gris", verdad: "muerde" }); e.id = de(Object.keys(p.objetos ?? {})); break; }
      case "sal": { const x = p.personajes[e.quien]!; if (!x.inventario.some((i) => /sal/i.test(i))) x.inventario.push("Frasco de sal (x3)"); if (a === "lanzar") { const m = BESTIARIO.find((c) => /no-muerto/.test(c.temple ?? "") && c.peligro <= 3)!; if (!p.jefes[m.nombre]) X("aparecer_criatura", { nombre: m.nombre, repetir: true }); e.objetivo = m.nombre; } if (a === "cadaver") e.objetivo = "El vigía caído"; if (a === "romper") X("sal", { accion: "circulo", quien: e.quien }); delete e.protegidos; break; }
      case "idioma": e.quien = q.nombre; e.idioma ??= de(IDIOMAS).id; e.maestro = "el escriba"; break;
      case "regente": solo(); if (a === "jugada") Object.assign(e, { regente: de(["Ysolde", "Juez Sin Ojos", "Khosrau I", "Madre de los Hambrientos"]), tipo: "espiar", region: "Aldenmar", detalle: "manda ojos a la lonja" }); else if (a === "relacion") Object.assign(e, { regente: de(["Ysolde", "Juez Sin Ojos", "Khosrau I", "Madre de los Hambrientos"]), con: "Aldenmar", valor: 1, motivo: "un trato" }); else if (a === "caida") Object.assign(e, { regente: de(["Ysolde", "Juez Sin Ojos", "Khosrau I", "Madre de los Hambrientos"]), motivo: "traición" }); break;
      case "behelit": e.portador = q.nombre; break;
      case "papeles": { X("papeles", { quien: e.quien, accion: "escribir", cantidad: 3 }); e.objetivo = rival; e.escenario = "cerrado"; e.cantidad = 2; if (a === "recoger") X("papeles", { quien: e.quien, accion: "colocar", escenario: "cerrado", cantidad: 4 }); if (a === "marcar_sangre" || a === "clavar") X("papeles", { quien: e.quien, accion: "tomar_sangre", objetivo: rival }); break; }
      case "juramento": e.votos = a === "añadir_voto" ? [VOTOS[4]!.nombre] : VOTOS.slice(0, 3).map((v) => v.nombre); if (a !== "jurar") X("juramento", { quien: e.quien, accion: "jurar", votos: VOTOS.slice(0, 3).map((v) => v.nombre) }); if (a === "expiar") X("romper_juramento", { quien: e.quien, voto: VOTOS[0]!.nombre, motivo: "huyó de la pelea" }); break;
      case "romper_juramento": case "imposicion_manos": X("juramento", { quien: e.quien, accion: "jurar", votos: VOTOS.slice(0, 3).map((v) => v.nombre) }); if (h === "imposicion_manos") { e.objetivo = otro; e.pv = ent(1, 5); } else e.voto = VOTOS[ent(0, 2)]!.nombre; break;
      case "sellar_alma": case "descarga": case "invocacion": X("guadana", { quien: e.quien, accion: "invocar" }); e.objetivo = rival; if (h === "invocacion") { const x = p.personajes[e.quien]!; if (a === "usar") { const n = de([...INVOCACIONES, ...INVOCACIONES_NUEVAS]); X("invocacion", { quien: e.quien, accion: "elegir", nombre: n }); e.nombre = x.invocaciones?.length ? de(x.invocaciones) : n; } } break;
      case "liberar_alma": case "entregar_almas": { const x = p.personajes[e.quien]!; if (!x.almas?.length && malos().length) { X("danar_criatura", { nombre: rival, cantidad: Math.max(1, (p.jefes[rival]?.pv ?? 2) - 1) }); X("sellar_alma", { quien: e.quien, objetivo: rival }); } e.nombre = x.almas?.length ? de(x.almas).nombre : e.nombre; e.en_tumba = true; break; }
      case "hablar_con_muertos": e.objetivo = "El vigía caído"; break;
      case "cadenas": { const x = p.personajes[e.quien]!; if (!x.inventario.some((i) => /cadena/i.test(i))) x.inventario.push("Cadenas de hierro"); x.manos = { principal: "Cadenas de hierro" } as never; } if (a !== "atar") X("cadenas", { quien: e.quien, accion: "atar", objetivo: rival }); e.objetivo = rival; break;
      case "sangre_ajena": e.objetivo = rival; p.personajes[e.quien]!.nivel = ent(1, 3); break;
      case "condicion": { const x = p.personajes[e.objetivo]; if (a === "aplicar") e.condicion ??= de(CATALOGO).id; if (a === "quitar") { e.condicion = x?.condiciones[0] ?? "asustado"; if (x && !x.condiciones.length) X("condicion", { objetivo: x.nombre, accion: "aplicar", condicion: "asustado" }); } break; }
      case "usar_recurso": if (a === "terminar") { X("usar_recurso", { quien: q.nombre, recurso: "Furia" }); e.recurso = "Furia"; } else if (azar() < 0.2) { e.recurso = "Tormenta de arena"; e.opcion = ["cubrirse", "descubrirse", "refugio", "salir", "empieza", "empieza", "acaba", "ver"][ent(0, 7)]!; } else if (azar() < 0.35) { // demonios
        const OPS = ["larva", "favor", "huesped", "mascara", "pista", "oler", "exorcizar", "poseer", "desenmascarar", "mostrar", "nombrar", "segar", "coro"], d = p.demonios; e.recurso = azar() < 0.08 ? "Forma demoníaca" : "Demonios"; e.opcion = OPS[ent(0, OPS.length - 1)]!; const l = d?.larvas[0];
        if (l && azar() < 0.5 && !p.personajes[e.quien]!.inventario.includes(l.objeto)) p.personajes[e.quien]!.inventario.push(l.objeto);
        e.objetivo = ({ favor: l?.id, huesped: "Berta", oler: d?.mascara?.nombre ?? "Berta", exorcizar: azar() < 0.5 ? "Berta" : d?.mascara?.nombre, poseer: otro, mostrar: [d?.mascara?.nombre, "Berta", l?.id][ent(0, 2)], coro: ["nhazar", "velith", "orgoth", "tharn"][ent(0, 3)] } as Record<string, string | undefined>)[e.opcion];
        (e as Record<string, unknown>).demonio = { prueba: ["nombre", "sal", "vinculo"][ent(0, 2)], como: "su hermana lo llama por su mote", nombre: d?.mascara?.verdadero ?? "Azgar-Ath", ...(azar() < 0.6 ? { ante: "el consejo de la villa" } : {}) };
      } break;
      case "dardos": e.sustancia = de(["Hiel de Víbora Gris", "Leche de Amapola Negra"]); e.cantidad = ent(1, 3); e.usa_accion = true; { const x = p.personajes[e.quien]!; if (!x.inventario.some((i) => /hiel|amapola/i.test(i))) x.inventario.push(`${e.sustancia} (x3)`); } break;
      case "inventar_hechizo": Object.assign(e, { circulo: 1, nombre: `Brasa ${ent(1, 99)}`, efecto: "Una lengua de fuego lame a un enemigo a 9 metros", dano: "2d6", tipo_dano: "fuego", salvacion: "DES", cita: "lo que el jugador ha escrito" }); delete e.estado; fijarAccionesDelTurno(["j0: lo que el jugador ha escrito"]); break;
      case "aprender_tipo": case "viajar": case "pasar_tiempo": e.cita = "lo que el jugador ha escrito"; e.maestro = "el viejo Oren"; if (h !== "aprender_tipo") delete e.maestro; fijarAccionesDelTurno(["j0: lo que el jugador ha escrito"]); break;
      case "rastro_magico": Object.assign(e, { lanzador: "La bruja del molino", hechizo: "Descarga de fuego", escuela: "elemental", lugar: "el molino", victima: otro }); if (a === "rastrear" || a === "amarrar") X("rastro_magico", { quien: e.quien, accion: "registrar", lanzador: "La bruja del molino", hechizo: "Descarga de fuego", lugar: "el molino" }); break;
      case "artificiero": { const i = (t: string) => X("artificiero", { quien: e.quien, accion: "automata_crear", nombre: t }); if (/automata_|fusionar|separar/.test(String(a)) && a !== "automata_crear") i("Tuerca"); if (a === "separar") X("artificiero", { quien: e.quien, accion: "fusionar" }); if (a === "infundir" || a === "quitar") { const x = p.personajes[e.quien]!, pl = de(PLANOS).id; X("artificiero", { quien: e.quien, accion: "planos", planos: [pl] }); e.plano = pl; e.objeto = x.inventario[0]; if (a === "quitar") X("artificiero", { quien: e.quien, accion: "infundir", plano: pl, objeto: x.inventario[0] }); } e.objetivo = rival; if (a === "automata_arma") { const x = p.personajes[e.quien]!; if (!x.inventario.includes("Espada larga")) x.inventario.push("Espada larga"); e.objeto = "Espada larga"; } break; }
      case "grabar_runa": { const x = Object.values(p.personajes).find((c) => c.raza === "Enano de Karak-Dûm" || c.clase === "Flagelante"); if (x) { e.quien = x.nombre; const f = x.clase === "Flagelante"; e.runa = de(f ? RUNAS_HAEMA : RUNAS_FORJA).nombre; if (f) e.region = de(["pecho", "espalda", "brazo derecho"]); else { e.objeto = "Martillo de guerra"; if (!x.inventario.includes("Martillo de guerra")) x.inventario.push("Martillo de guerra"); } } break; }
      case "reaccion": e.objetivo = rival; if (a === "preparada") X("accion_combate", { quien: e.quien, accion: "preparar", disparador: "si abre la puerta", detalle: "le golpeo" }); break;
      case "accion_combate": if (a === "proteger" || a === "ayudar") { e.objetivo = otro; if (a === "proteger") { p.personajes[e.quien]!.manos = { principal: "Espada larga", secundaria: "Escudo" } as never; } } if (a === "preparar") { e.disparador = "si cruza"; e.detalle = "disparo"; } if (a === "cubrirse") { e.cobertura ??= "media"; e.detalle = "un tonel"; } break;
      case "coronar_leyenda": { const x = p.personajes[e.quien]!; if (azar() < 0.5) x.nivel = Math.max(x.nivel, 12); X("hazana", { quienes: [e.quien], descripcion: "venció al Juez", magnitud: 10, tono: "gloria" }); break; }
      case "concurso_compania": e.candidatos = [{ nombre: otro, clamor: 5, combate: 6, decision: 4, hazanas: 5 }, { nombre: "Anela", clamor: 3, combate: 4, decision: 6, hazanas: 4 }]; break;
      case "experiencia": if (a === "por_criatura") e.peligro ??= 2; if (a === "dar") e.px ??= 50; delete e.quienes; delete e.secuela; break;
      case "trama": solo(); Object.assign(e, de<object>([{ objetivo: TEXTOS[1] }, { situacion: "El alcalde vende grano podrido y la viuda lo sabe" }, { amenaza: "Serevane quiere el paso del norte y ya compra a los guardias del puente" }, { abrir_arco: `Arco ${ent(1, 9)}`, premisa: "Un farol robado", quien: "Serevane, regente", quiere: "quedarse con el paso del norte", porque: "le debe dinero a un banco de la costa", si_nadie_lo_frena: "cierra el puente y la aldea pasa hambre", amenaza: "Serevane quiere el paso del norte y ya compra a los guardias del puente", libre: true }, ...(p.trama?.arcos?.length ? [{ avanzar_arco: p.trama.arcos[0]!.nombre, hito: "hallan el farol" }, { avanzar_arco: p.trama.arcos[0]!.nombre, fase: "desenlace" }, { cerrar_arco: p.trama.arcos[0]!.nombre, conseguido: "el farol vuelve a la abadía", costo: "la viuda pierde la casa", desenlace: "el puente sigue abierto" }] : [])])); break;
      case "pnj": Object.assign(e, { voz: "ronca", quiere: "cobrar lo suyo" }); delete e.arco; break;
      case "generar_botin": e.cantidad = ent(1, 4); break;
      case "forzar_acceso": break;
      case "usar_vial": { const x = de(Object.values(p.personajes)); if (!x.inventario.some((i) => i.startsWith(String(e.vial)))) x.inventario.push(`${e.vial} (x2)`); e.portador = x.nombre; e.receptor ??= otro; delete e.objetivo_pnj; if (e.via === "arma") e.arma = "Daga"; break; }
      case "saber": if (a === "descubrir" || a === "revelar") { e.tema = "varg"; e.capa = "erudito"; e.texto = "Los varg huyen del fuego"; } break;
      case "reabrir_tiradas": break;
    }
  };
  const pesos = (h: string) => (/^(atacar|habilidad_criatura|lanzar_hechizo|usar_recurso|modificar_personaje|prueba)$/.test(h) ? 4 : /^(pasar_tiempo|terminar_combate|guardar_personaje|regente|behelit|reabrir_tiradas|coronar_leyenda)$/.test(h) ? 0.35 : 1);
  const bolsa = (herramientas as { name: string; input_schema: J }[]).map((h) => ({ h, w: pesos(h.name) })), total = bolsa.reduce((a, b) => a + b.w, 0);
  for (let k = 0; k < 160; k++) {
    // En turno de mesa, con contexto: la cita de «cita» vale y las guardas se ejercitan.
    if (azar() < 0.3) fijarAccionesDelTurno(azar() < 0.5 ? null : [`j0: lo que el jugador ha escrito`], azar() < 0.5 ? de(pjs()) : undefined);
    if (!malos().length && azar() < 0.3) X("aparecer_criatura", { nombre: de(BESTIARIO.filter((c) => c.peligro <= 3)).nombre, repetir: true });
    if (!p.combate && malos().length && azar() < 0.25) X("iniciativa", { participantes: [...pjs(), ...malos()], pnj: [{ nombre: "Matón", bono_ataque: 3, ca: 12, pv: 14 }, { nombre: "Guardia Lena", bono_ataque: 4, ca: 14, pv: 18, aliado: true }] });
    let r = azar() * total, h = bolsa[0]!.h; for (const b of bolsa) { if ((r -= b.w) <= 0) { h = b.h; break; } }
    const esq = h.input_schema, e: Record<string, unknown> = {}, dens = de([0.05, 0.2, 0.45]);
    const campos = Object.entries(esq.properties ?? {}).sort(([a], [b]) => Number(/^(quien|nombre|lanzador|atacante)$/.test(b)) - Number(/^(quien|nombre|lanzador|atacante)$/.test(a)));
    for (const [c, v] of campos) if (esq.required?.includes(c) || azar() < dens) e[c] = valor(h.name, c, v, (e.quien ?? e.nombre ?? e.lanzador ?? e.atacante) as string | undefined);
    // Herramientas de una clase: casi siempre, quien la tiene.
    const clasesDe: Record<string, string> = { guadana: "Segador", sellar_alma: "Segador", descarga: "Segador", liberar_alma: "Segador", entregar_almas: "Segador", hablar_con_muertos: "Segador", invocacion: "Segador", artificiero: "Artificiero", juramento: "Caballero Juramentado", romper_juramento: "Caballero Juramentado", imposicion_manos: "Caballero Juramentado", papeles: "Cazador de Brujas", rastro_magico: "Cazador de Brujas", mascota: "Cazador de Brujas", paso_elusivo: "Flagelante", estudiar_presa: "Degollador", dardos: "Degollador", forzar_acceso: "Degollador", cadenas: "Flagelante", sangre_ajena: "Flagelante", kit_sanador: "Barbero-Cirujano", aprender_tipo: "Hechicero", inventar_hechizo: "Hechicero", comprender_magia: "Hechicero" };
    const suyo = Object.values(p.personajes).find((x) => x.clase === clasesDe[h.name]);
    if (clasesDe[h.name] && !suyo && azar() < 0.95) continue;
    if (suyo && azar() < 0.9 && "quien" in e) e.quien = suyo.nombre;
    // Muertos en pie otra vez, y fuera de combate lo que pide calma: si no, media mesa pasa el rato sin poder hacer nada.
    if (azar() < 0.5) for (const x of Object.values(p.personajes)) if (x.condiciones.includes("muerto") || azar() < 0.1) { x.condiciones = []; x.pv = x.pv_max; delete x.muerte; delete x.negado; delete x.mermada; }
    if (/^(inventar_hechizo|grabar_runa|estudiar_presa|eleccion_nivel|subir_nivel|descanso|coronar_leyenda|comprender_magia|aprender_tipo|artificiero|viajar|dardos)$/.test(h.name) && azar() < 0.8 && p.combate) X("terminar_combate", {});
    if (/^(maniobra|sangre_ajena|cadenas|accion_combate|reaccion|sellar_alma|entregar_almas|liberar_alma)$/.test(h.name) && !p.combate) { if (!malos().length) X("aparecer_criatura", { nombre: de(BESTIARIO.filter((c) => c.peligro <= 2)).nombre, repetir: true }); X("iniciativa", { participantes: [...pjs(), ...malos()] }); }
    if (azar() < 0.85) guiar(h.name, e);
    X(h.name, e);
    if (k % 20 === 19) { const q: Partida = JSON.parse(JSON.stringify(p)); normalizarPartida(q); const t = estadoParaDM(q), f = MALO.exec(t); if (f) nota(`estado del DM: «${f[0]}»`, t.slice(Math.max(0, f.index - 160), f.index + 80)); for (const x of Object.values(p.personajes)) if (x.pv <= 0 && !x.condiciones.includes("muerto")) X("descanso", { tipo: "corto" }), x.pv = Math.max(1, x.pv), x.condiciones = x.condiciones.filter((c) => !/inconsciente|moribundo/.test(c)); }
  }
}
fijarAccionesDelTurno(null);
const nunca = [...usos].filter(([, [a]]) => !a).map(([k]) => k).sort();
console.log(`semilla ${semilla}: mesas ${mesas}, llamadas ${llamadas} (rechazadas ${rechazos}), acciones distintas ${usos.size}, nunca aceptadas ${nunca.length}; problemas: ${problemas.size}`);
if (process.argv.includes("--usos")) console.log("nunca: " + nunca.join(", "));
if (process.argv.includes("--porques")) for (const [k, v] of [...porques].sort((a, b) => b[1] - a[1]).slice(0, 150)) console.log(`${v} ${k}`);
for (const [k, v] of [...problemas].sort((a, b) => b[1].n - a[1].n)) console.log(`- [${v.n}] ${k}\n    ${v.x}`);
process.exit(problemas.size ? 1 : 0);
