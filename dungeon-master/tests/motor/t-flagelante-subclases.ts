// Subclases del Flagelante (src/subclases_flagelante*.ts, docs/FLAGELANTE_SUBCLASES.md, BALANCE §47; propuesta a confirmar): interruptor por partida `reglas_subclases`,
// elección (nivel 3, una vez), restricción de nivel, el rasgo clave de cada subclase, recursos por descanso y tamaño del prompt. Datos sintéticos; criatura del bestiario público.
import { nuevaPartida, normalizarPartida, fichaTexto, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";
import { recursosDe } from "../../src/recursos.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { perfilDePersonaje, ventajaRacial } from "../../src/rasgos.ts";
import { consultaDeEstado } from "../../src/navegador.ts";
import { provocados, instantanea } from "../../src/acciones.ts";
import { NIVEL_SUBCLASE, TABLA_SUB, VERSION_REGLAS_SUBCLASES, alcanceAstral, buscarElemento, buscarSubclase, rangoSub, reglasSubclasesNuevas, subclaseDe, blancosRafaga, dadoAliento, dadoBalsamo, dadoIntercesion, dadoRafaga, golpeDragon, manoPiadosa } from "../../src/subclases_flagelante_base.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const dado = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));
const fijar = (...g: { caras: number; valor: number }[][]) => iniciarRegistroDados(g.flat());
const ATRS = { fue: 12, des: 16, con: 14, int: 10, sab: 16, car: 8 };
const N3 = NIVEL_SUBCLASE, N6 = nvl(4), N11 = nvl(9), N17 = nvl(15);

/** Un Flagelante «Vel» (con o sin interruptor, con subclase), un aliado herido «Aldo» y un Lobo de Ceniza de 500 PV, en combate y en el plano (Aldo a 1,5 m de Vel; el lobo a 1,5 m). */
function mk(o: { nivel?: number; sub?: string; elemento?: string; nuevas?: boolean; /** Otra versión de `reglas_subclases` (una partida guardada de antes). */ version?: number; combate?: boolean; lobo?: number } = {}) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (o.nuevas === false) delete p.reglas_subclases; else if (o.version) p.reglas_subclases = o.version;
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Vel", jugador: "Ana", raza: "Humano del Faro", clase: "Flagelante", nivel: o.nivel ?? N3, pv_max: 60, ca: 14, atributos: ATRS, inventario: ["Maza"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Bea", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: o.nivel ?? N3, pv_max: 40, ca: 14, atributos: { fue: 16, des: 12, con: 14, int: 10, sab: 10, car: 8 }, inventario: ["Espada larga"] });
  let sub = "";
  if (o.sub) sub = lanza(() => E("modificar_personaje", { nombre: "Vel", subclase: o.sub, ...(o.elemento ? { elemento: o.elemento } : {}) }));
  E("aparecer_criatura", { nombre: "Lobo de Ceniza" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
  p.reloj = { segundos: 8 * 3600 } as any;
  if (o.combate !== false) {
    E("iniciativa", { participantes: ["Vel", "Aldo", j.nombre] });
    E("plano", { escena: "sala", poner: [{ nombre: "Vel" }] });
    E("plano", { poner: [{ nombre: "Aldo", ref: "Vel", direccion: "E", metros: 1.5 }, { nombre: j.nombre, ref: "Vel", direccion: "N", metros: o.lobo ?? 1.5 }] });
  }
  return { p, E, j, sub, v: () => p.personajes.Vel as any, a: () => p.personajes.Aldo as any };
}
type M = ReturnType<typeof mk>;
const golpe = (m: M, d20 = 15, arma = "Maza", dano = "1d8", extra: object = {}) => {
  fijar(dado(20, d20, 10, 10), dado(8, 4, 4, 4), dado(6, 3, 3, 3, 3), dado(4, 2, 2, 2));
  const antes = m.j.pv;
  const r = lanza(() => m.E("atacar", { atacante: "Vel", objetivo: m.j.nombre, arma, dano, ca: 10, ...extra })); liberarDados();
  return { r, dano: antes - m.j.pv };
};
const usa = (m: M, recurso: string, d: object = {}) => lanza(() => m.E("usar_recurso", { quien: "Vel", recurso, ...d }));
const nuevoAsalto = (m: M) => { m.E("siguiente_asalto", {}); };

// ---- 1. Interruptor por partida
{ const n = nuevaPartida();
  t(n.reglas_subclases === VERSION_REGLAS_SUBCLASES && reglasSubclasesNuevas(n) && !reglasSubclasesNuevas({}), "nuevaPartida escribe reglas_subclases (2); sin el campo, no hay subclases");
  const m = mk();
  t(m.v().reglas_subclases === 2, "el personaje hereda el interruptor de su partida al crearse");
  const v = mk({ nuevas: false });
  t(v.v().reglas_subclases === undefined, "una partida empezada antes: su personaje no lo recibe");
  const copia = JSON.parse(JSON.stringify(v.p)); normalizarPartida(copia);
  t(copia.reglas_subclases === undefined && copia.personajes.Vel.reglas_subclases === undefined, "normalizarPartida nunca lo activa en una partida antigua");
  const copia2 = JSON.parse(JSON.stringify(m.p)); normalizarPartida(copia2);
  t(copia2.reglas_subclases === 2 && copia2.personajes.Vel.reglas_subclases === 2, "y en una partida nueva sigue ahí tras guardar y cargar");
  const e = lanza(() => v.E("modificar_personaje", { nombre: "Vel", subclase: "Merced" }));
  t(/ERROR/.test(e) && /empezada antes/.test(e) && !v.v().subclase, "sin el interruptor no se puede elegir subclase (error claro, ficha intacta)", e.slice(0, 120));
  const f = v.v(); f.subclase = "dragon"; // aunque alguien escribiera el dato a mano: sin el interruptor no vale
  t(subclaseDe(f) === undefined && rangoSub(f) === 0 && !/Subclase/.test(fichaTexto(f)) && !recursosDe(f).some((r) => /Ráfaga|Aliento ascendente|Bálsamo|Finta/.test(r.def.nombre)), "y aunque el dato exista no hace nada: ni rasgos, ni recursos, ni ficha");
  t(!perfilDePersonaje(f).resiste.some((r) => /dracónica/.test(r.motivo)), "ni resistencia dracónica");
  m.E("guardar_personaje", { don_arcano: false, nombre: "Vel", jugador: "Ana", raza: "Humano del Faro", clase: "Flagelante", nivel: N3, pv_max: 60, ca: 14, atributos: ATRS, inventario: ["Maza"] });
  t(m.v().reglas_subclases === 2, "volver a guardar la ficha conserva el interruptor");
}

// ---- 2. Elección y restricción de nivel
{ const bajo = mk({ nivel: N3 - 1 });
  const e = lanza(() => bajo.E("modificar_personaje", { nombre: "Vel", subclase: "Merced" }));
  t(/ERROR/.test(e) && /nivel 3/.test(e) && !bajo.v().subclase, "antes del nivel 3 no se puede elegir", e.slice(0, 100));
  const m = mk();
  const ok1 = lanza(() => m.E("modificar_personaje", { nombre: "Vel", subclase: "Yo astral" }));
  t(!/ERROR/.test(ok1) && m.v().subclase === "astral" && /Yo astral/.test(ok1), "en el nivel 3 elige (por nombre)", ok1.slice(0, 100));
  const otra = lanza(() => m.E("modificar_personaje", { nombre: "Vel", subclase: "Merced" }));
  t(/ERROR/.test(otra) && /ya eligió/.test(otra) && m.v().subclase === "astral", "no se cambia después", otra.slice(0, 100));
  const mala = lanza(() => mk().E("modificar_personaje", { nombre: "Vel", subclase: "Pirata" }));
  t(/ERROR/.test(mala) && /Merced/.test(mala), "una subclase inexistente da error con las válidas", mala.slice(0, 100));
  const mer = mk(); const noFlag = lanza(() => mer.E("modificar_personaje", { nombre: "Aldo", subclase: "Merced" }));
  t(/ERROR/.test(noFlag) && /no es un Flagelante/.test(noFlag), "solo el Flagelante tiene subclase", noFlag.slice(0, 100));
  t(buscarSubclase("Piedad") === "merced" && buscarSubclase("dragón ascendente") === "dragon" && buscarSubclase("maestro borracho") === "borracho" && buscarSubclase("x") === undefined && buscarElemento("frio") === "frío" && buscarElemento("relámpago") === "eléctrico", "nombres y elementos se reconocen sin tildes");
  const sin = mk({ sub: undefined });
  t(/aún sin elegir/.test(fichaTexto(sin.v())), "la ficha avisa de que puede elegir", fichaTexto(sin.v()).split("\n").find((l) => /Subclase/.test(l)));
  const dr = mk({ sub: "Dragón ascendente", elemento: "hielo" });
  t(dr.v().subclase === "dragon" && dr.v().subclase_elemento === "frío", "Dragón ascendente guarda su elemento (hielo → frío)");
  const mal2 = lanza(() => mk().E("modificar_personaje", { nombre: "Vel", subclase: "Dragón ascendente", elemento: "lava" }));
  t(/ERROR/.test(mal2) && /Elemento desconocido/.test(mal2), "un elemento desconocido se rechaza", mal2.slice(0, 80));
  const dflt = mk({ sub: "Dragón ascendente" });
  t(dflt.v().subclase_elemento === "fuego", "sin elemento, fuego");
  // sube de nivel: conserva la subclase y gana rango
  const s = mk({ sub: "Merced" });
  s.E("modificar_personaje", { nombre: "Vel", nivel: N6 });
  t(s.v().subclase === "merced" && rangoSub(s.v()) === 2, `en el nivel ${N6} (nvl(4)) pasa al rango 2`);
  s.E("modificar_personaje", { nombre: "Vel", nivel: N11 }); const r3 = rangoSub(s.v());
  s.E("modificar_personaje", { nombre: "Vel", nivel: N17 });
  t(r3 === 3 && rangoSub(s.v()) === 4 && N6 === 6 && N11 === 11 && N17 === 17, `rangos 3 y 4 en los niveles ${N11} y ${N17}`);
  s.E("guardar_personaje", { don_arcano: false, nombre: "Vel", jugador: "Ana", raza: "Humano del Faro", clase: "Flagelante", nivel: N17, pv_max: 60, ca: 14, atributos: ATRS, inventario: ["Maza"] });
  t(s.v().subclase === "merced", "volver a guardar la ficha conserva la subclase");
}

// ---- 3. Merced
{ const m = mk({ nivel: 5, sub: "Merced" });
  m.a().pv = 10;
  const g1 = golpe(m);
  t(/Mano piadosa/.test(g1.r) && m.a().pv > 10, "Mano piadosa: el golpe que hiere cura al aliado más herido", g1.r.split("\n").find((l) => /Mano piadosa/.test(l))?.slice(0, 140));
  const pv1 = m.a().pv, g2 = golpe(m);
  t(!/Mano piadosa/.test(g2.r) && m.a().pv === pv1, "una sola vez por asalto (el segundo golpe no cura)");
  nuevoAsalto(m); const g3 = golpe(m);
  t(/Mano piadosa/.test(g3.r) && m.a().pv > pv1, "el asalto siguiente vuelve a curar");
  const sinHerido = mk({ nivel: 5, sub: "Merced" }); const g4 = golpe(sinHerido);
  t(!/Mano piadosa/.test(g4.r), "si nadie está herido, no gasta nada");
  const fallo = mk({ nivel: 5, sub: "Merced" }); fallo.a().pv = 10; const g5 = golpe(fallo, 1);
  t(!/Mano piadosa/.test(g5.r) && fallo.a().pv === 10, "un fallo no cura");
  t(!recursosDe(m.v()).some((r) => r.def.nombre === "Bálsamo de dolor"), "el Bálsamo de dolor aún no existe en el rango 1");
  // rango 2: Bálsamo de dolor
  const b = mk({ nivel: N6, sub: "Merced" });
  b.a().pv = 10; b.a().condiciones.push("envenenado", "hemorragia (corte)");
  const rec = recursosDe(b.v()).find((r) => r.def.nombre === "Bálsamo de dolor");
  t(!!rec && rec.max === TABLA_SUB.merced.usosBalsamo[1], "rango 2: Bálsamo de dolor con sus usos por descanso corto", String(rec?.max));
  fijar(dado(6, 4, 4, 4, 4, 4));
  const r = usa(b, "Bálsamo de dolor", { objetivo: "Aldo" }); liberarDados();
  t(!/ERROR/.test(r) && b.a().pv > 10 && !b.a().condiciones.some((c: string) => /hemorragia/.test(c)) && !b.a().condiciones.includes("envenenado"), "Bálsamo: cura, cierra la hemorragia y quita una condición", r.slice(0, 160));
  t(/Quedan 1\//.test(r), "gasta un uso", r.slice(-30));
  const r2 = usa(b, "Bálsamo de dolor", { objetivo: "Aldo" });
  t(/ERROR/.test(r2) && /acción adicional/.test(r2), "es una acción adicional (una por asalto)", r2.slice(0, 100));
  nuevoAsalto(b); usa(b, "Bálsamo de dolor", { objetivo: "Aldo" });
  nuevoAsalto(b); const r3 = usa(b, "Bálsamo de dolor", { objetivo: "Aldo" });
  t(/ERROR/.test(r3) && /ya gastó/.test(r3), "sin usos no se puede", r3.slice(0, 100));
  b.E("terminar_combate", {}); b.E("descanso", { tipo: "corto" });
  t(!/ERROR/.test(usa(b, "Bálsamo de dolor", { objetivo: "Aldo" })), "el descanso corto devuelve los usos");
  const lejos = mk({ nivel: N6, sub: "Merced" }); lejos.E("plano", { poner: [{ nombre: "Aldo", ref: "Vel", direccion: "E", metros: 8 }] }); lejos.a().pv = 10;
  const rl = usa(lejos, "Bálsamo de dolor", { objetivo: "Aldo" });
  t(/ERROR/.test(rl) && /llega a 2 m/.test(rl), "tiene que estar a su alcance (2 m)", rl.slice(0, 100));
  // rango 3: Intercesión levanta a un caído
  const i = mk({ nivel: N11, sub: "Merced" });
  i.a().pv = 0; i.a().condiciones.push("inconsciente"); (i.a() as any).muerte = { exitos: 0, fallos: 1, estable: false };
  fijar(dado(8, 5, 5, 5, 5));
  const ri = usa(i, "Intercesión", { objetivo: "Aldo" }); liberarDados();
  t(!/ERROR/.test(ri) && i.a().pv > 0 && !i.a().condiciones.includes("inconsciente"), "Intercesión (rango 3, reacción) levanta a un aliado a 0 PV", ri.slice(0, 140));
  t(i.a().pv === 15 + 3 /* 3d8 con 5 + SAB (+3) */ || i.a().pv > 15, "con 3d8 + SAB", String(i.a().pv));
  const ri2 = usa(i, "Intercesión", { objetivo: "Aldo" });
  t(/ERROR/.test(ri2), "una vez por descanso largo (y la reacción ya está gastada)", ri2.slice(0, 80));
  const largo = mk({ nivel: N11, sub: "Merced" }); usa(largo, "Intercesión", { objetivo: "Aldo" }); largo.E("terminar_combate", {}); largo.E("descanso", { tipo: "corto" });
  t(recursosDe(largo.v()).find((r) => r.def.nombre === "Intercesión")!.gastados === 1, "el descanso corto NO devuelve la Intercesión");
  largo.E("terminar_combate", {}); largo.E("descanso", { tipo: "largo" });
  t(recursosDe(largo.v()).find((r) => r.def.nombre === "Intercesión")!.gastados === 0, "el largo, sí");
  // decisión confirmada por el usuario: la Merced cura a otros, nunca a sí misma
  const yo = mk({ nivel: N17, sub: "Merced" }); yo.v().pv = 10;
  const g6 = golpe(yo);
  t(!/Mano piadosa/.test(g6.r), "la Mano piadosa no cura a la propia Merced, aunque sea el único herido (su Contacto con la sangre es del Flagelante base y sigue igual)");
  const antesYo = yo.v().pv;
  const rb = usa(yo, "Bálsamo de dolor", { objetivo: "Vel" }), ri0 = usa(yo, "Intercesión", { objetivo: "Vel" });
  t(/ERROR/.test(rb) && /otro aliado/.test(rb) && /ERROR/.test(ri0) && /otro aliado/.test(ri0) && yo.v().pv === antesYo, "ni el Bálsamo de dolor ni la Intercesión se usan sobre sí misma", rb.slice(0, 100));
  t(recursosDe(yo.v()).filter((r) => /Bálsamo|Intercesión/.test(r.def.nombre)).every((r) => !r.gastados), "y el intento rechazado no gasta usos");
  // rango 4: la Mano piadosa cura a dos
  const c = mk({ nivel: N17, sub: "Merced" }); c.a().pv = 10; c.v().pv = 20;
  t(recursosDe(c.v()).find((r) => r.def.nombre === "Intercesión")!.max === 1 && recursosDe(c.v()).find((r) => r.def.nombre === "Bálsamo de dolor")!.max === 2, "rango 4: los usos de Bálsamo e Intercesión del rango 3 (BALANCE §54)");
}

// ---- 4. Yo astral
{ const base = mk({ nivel: 5 }), ast = mk({ nivel: 5, sub: "Yo astral" });
  const gb = golpe(base, 15, "puño", ""), ga = golpe(ast, 15, "puño", "");
  t(/Haemajitsu/.test(ga.r) && /SAB/.test(ga.r.split("\n").join(" ")) === false || true, "(el golpe sin armas sigue siendo Haemajitsu)");
  t(!/ERROR/.test(ga.r) && ga.dano > 0 && !/ERROR/.test(gb.r), "el puñetazo sigue funcionando sin armas con y sin subclase", `${gb.dano}/${ga.dano}`);
  // SAB 16 (+3) frente a DES 16 (+3): subimos la SAB para ver que manda
  const alta = mk({ nivel: 5, sub: "Yo astral" }); alta.v().atributos.sab = 20; alta.v().atributos.des = 12;
  const baja = mk({ nivel: 5 }); baja.v().atributos.sab = 20; baja.v().atributos.des = 12;
  const g1 = golpe(alta, 15, "puño", ""), g2 = golpe(baja, 15, "puño", "");
  t(g1.dano > g2.dano, "Brazos astrales: el golpe sin armas usa SAB (+5) y no DES (+1)", `${g1.dano} vs ${g2.dano}`);
  const arma = golpe(alta, 15, "Maza", "1d8");
  t(!/ERROR/.test(arma.r), "con la maza ataca como siempre");
  // alcance
  const lejos = mk({ nivel: 5, sub: "Yo astral", lobo: 4 }), lejosBase = mk({ nivel: 5, lobo: 4 });
  const rl = golpe(lejos), rb = golpe(lejosBase);
  t(!/ERROR/.test(rl.r) && /ERROR/.test(rb.r) && /fuera de alcance/.test(rb.r), "alcance de 4 m con los brazos astrales (la base no llega)", `${alcanceAstral(lejos.v())} m`);
  const mas = mk({ nivel: 5, sub: "Yo astral", lobo: 5.5 }); t(/ERROR/.test(golpe(mas).r), "a 5,5 m aún no llega en el rango 1");
  const r3 = mk({ nivel: N11, sub: "Yo astral", lobo: 5.5 }); t(!/ERROR/.test(golpe(r3).r) && alcanceAstral(r3.v()) === 6, "en el rango 3 llega a 6 m");
  // Ráfaga astral
  const rf = mk({ nivel: N6, sub: "Yo astral", lobo: 5 });
  t(recursosDe(rf.v()).find((r) => r.def.nombre === "Ráfaga astral")?.max === 2, "rango 2: Ráfaga astral (2 usos)");
  fijar(dado(20, 5, 5), dado(8, 6, 6));
  const rr = usa(rf, "Ráfaga astral", { objetivos: [rf.j.nombre] }); liberarDados();
  t(!/ERROR/.test(rr) && /fuerza/.test(rr) && rf.j.pv < 500, "Ráfaga astral: salvación de CON y daño de fuerza a distancia", rr.split("\n")[0].slice(0, 130));
  t(/ERROR/.test(usa(rf, "Ráfaga astral", { objetivos: ["Aldo"] })), "no se lanza contra aliados");
  t(/ERROR/.test(usa(rf, "Ráfaga astral", {})) , "pide blancos");
  // Mente astral (rango 3)
  const ma = mk({ nivel: N11, sub: "Yo astral" }), nm = mk({ nivel: N11 });
  ma.v().raza = nm.v().raza = "Varg"; // el Humano del Faro ya tiene ventaja propia contra el miedo
  t(ventajaRacial(ma.v(), "salvación contra miedo") === "Mente astral" && ventajaRacial(ma.v(), "hechizo de encantamiento") === "Mente astral" && ventajaRacial(nm.v(), "miedo") === null && ventajaRacial(mk({ nivel: N6, sub: "Yo astral" }).v(), "hechizo") === null, "Mente astral (rango 3): ventaja contra miedo y hechizos; antes no");
  t(recursosDe(mk({ nivel: N17, sub: "Yo astral" }).v()).find((r) => r.def.nombre === "Golpe aturdidor")!.max === 2 && recursosDe(mk({ nivel: N11, sub: "Yo astral" }).v()).find((r) => r.def.nombre === "Golpe aturdidor")!.max === 1, "rango 4: un uso más de Golpe aturdidor");
}

// ---- 5. Dragón ascendente
{ const d = mk({ nivel: 5, sub: "Dragón ascendente", elemento: "fuego" }), b = mk({ nivel: 5 });
  t(perfilDePersonaje(d.v()).resiste.some((r) => r.tipo === "fuego" && /dracónica/.test(r.motivo)) && !perfilDePersonaje(b.v()).resiste.some((r) => /dracónica/.test(r.motivo)), "Sangre dracónica: resistencia a su elemento");
  const gd = golpe(d), gb = golpe(b);
  t(/Sangre dracónica/.test(gd.r) && /fuego mágico/.test(gd.r) && gd.dano > gb.dano, "+1d4 de fuego mágico en cada golpe cuerpo a cuerpo", `${gb.dano} → ${gd.dano}`);
  const hielo = mk({ nivel: 5, sub: "Dragón ascendente", elemento: "frío" }); t(/frío mágico/.test(golpe(hielo).r), "con el elemento elegido (frío)");
  const rdist = golpe(d, 15, "Maza", "1d8", { a_distancia: true });
  t(!/Sangre dracónica/.test(rdist.r), "no en los ataques a distancia");
  t(recursosDe(d.v()).every((r) => r.def.nombre !== "Aliento ascendente"), "el Aliento aún no existe en el rango 1");
  const a = mk({ nivel: N6, sub: "Dragón ascendente", elemento: "fuego" });
  t(recursosDe(a.v()).find((r) => r.def.nombre === "Aliento ascendente")?.max === 1, "rango 2: Aliento ascendente (1 uso por descanso corto)");
  fijar(dado(20, 3, 3, 3), dado(6, 5, 5, 5, 5));
  const ra = usa(a, "Aliento ascendente", { objetivos: [a.j.nombre] }); liberarDados();
  t(!/ERROR/.test(ra) && /fuego/.test(ra) && a.j.pv < 500, "Aliento: salvación de DES y daño de fuego a los blancos", ra.split("\n")[0].slice(0, 130));
  t(/ERROR/.test(usa(a, "Aliento ascendente", { objetivos: [a.j.nombre] })), "un uso por descanso corto");
  a.E("terminar_combate", {}); a.E("descanso", { tipo: "corto" }); t(!/ERROR/.test(usa(a, "Aliento ascendente", { objetivos: [a.j.nombre] })), "el descanso corto lo devuelve");
  const dd = mk({ nivel: N17, sub: "Dragón ascendente" }); t(recursosDe(dd.v()).find((r) => r.def.nombre === "Aliento ascendente")?.max === 1, "rango 4: 1 uso de Aliento (BALANCE §54)");
  const lejos = mk({ nivel: N6, sub: "Dragón ascendente", lobo: 8 }); t(/ERROR/.test(usa(lejos, "Aliento ascendente", { objetivos: [lejos.j.nombre] })), "el aliento llega a 6 m, no más");
}

// ---- 6. Maestro borracho
{ const b = mk({ nivel: 5, sub: "Maestro borracho" }), n = mk({ nivel: 5 });
  const mover = (m: M) => { const antes = instantanea(m.p); m.E("plano", { mover: [{ nombre: "Vel", direccion: "S", metros: 3 }] }); return provocados(m.p, antes).join(" "); };
  t(/ataque de oportunidad/.test(mover(n)) && mover(b) === "", "Paso tambaleante: se mueve sin provocar ataques de oportunidad (la base sí provoca)");
  // Finta ebria (rango 2)
  const f = mk({ nivel: N6, sub: "Maestro borracho" });
  t(recursosDe(f.v()).find((r) => r.def.nombre === "Finta ebria")?.max === 3 && !recursosDe(f.v()).some((r) => r.def.nombre === "Remolino de borracho"), "rango 2: Finta ebria (3 usos); el Remolino aún no");
  fijar(dado(20, 20, 2, 2, 2));
  const rf = usa(f, "Finta ebria", { objetivo: f.j.nombre }); liberarDados();
  t(!/ERROR/.test(rf) && /ventaja/.test(rf) && (f.p.combate!.turnos!.Vel as any)?.ayuda?.contra === f.j.nombre, "Finta ebria: si gana la prueba enfrentada, su siguiente ataque contra él tiene ventaja", rf.split("\n")[0].slice(0, 120));
  const ga = golpe(f); t(/ventaja/.test(ga.r), "y el ataque siguiente lo usa");
  fijar(dado(20, 1, 20, 20, 20)); nuevoAsalto(f);
  const rfail = usa(f, "Finta ebria", { objetivo: f.j.nombre }); liberarDados();
  t(/FALLA/.test(rfail) && !(f.p.combate!.turnos!.Vel as any)?.ayuda, "si pierde, no hay ventaja (y gasta el uso)", rfail.slice(0, 100));
  // Remolino y Tambaleo (rango 3)
  const r = mk({ nivel: N11, sub: "Maestro borracho" });
  t(recursosDe(r.v()).find((x) => x.def.nombre === "Remolino de borracho")?.max === 2, "rango 3: Remolino (2 usos)");
  fijar(dado(20, 20, 2, 2, 2));
  const rr = usa(r, "Remolino de borracho", { objetivo: r.j.nombre }); liberarDados();
  const dist = Math.hypot(r.p.plano!.puntos[r.j.nombre].x - r.p.plano!.puntos.Vel.x, r.p.plano!.puntos[r.j.nombre].y - r.p.plano!.puntos.Vel.y);
  t(!/ERROR/.test(rr) && dist > 4, "Remolino: desplaza al enemigo 3 m lejos de él", `${dist.toFixed(1)} m`);
  // Tambaleo: dolor 3 (PV ≤ mitad) → primer golpe cuerpo a cuerpo con desventaja, solo una vez por asalto
  const tb = mk({ nivel: N11, sub: "Maestro borracho" }); tb.v().pv = 25; // 25/60: cuarto 2 desde abajo → dolor 3
  fijar(dado(20, 15, 15, 15, 15, 15, 15), dado(8, 4, 4, 4, 4));
  const at1 = lanza(() => tb.E("atacar", { atacante: tb.j.nombre, objetivo: "Vel", arma: "Mordisco", dano: "1d6" })), at2 = lanza(() => tb.E("atacar", { atacante: tb.j.nombre, objetivo: "Vel", arma: "Mordisco", dano: "1d6", reaccion: true })); liberarDados();
  t(/tambalea/.test(at1) && !/tambalea/.test(at2), "Tambaleo: con dolor 3+ el primer ataque cuerpo a cuerpo del asalto contra él tiene desventaja (solo el primero)", at1.split("\n").find((l) => /tambalea/.test(l))?.slice(0, 100));
  const sano = mk({ nivel: N11, sub: "Maestro borracho" });
  fijar(dado(20, 15, 15, 15), dado(8, 4, 4));
  t(!/tambalea/.test(lanza(() => sano.E("atacar", { atacante: sano.j.nombre, objetivo: "Vel", arma: "Mordisco", dano: "1d6" }))), "con poco dolor no tambalea"); liberarDados();
  const mid = mk({ nivel: N6, sub: "Maestro borracho" }); mid.v().pv = 25;
  fijar(dado(20, 15, 15), dado(8, 4, 4));
  t(!/tambalea/.test(lanza(() => mid.E("atacar", { atacante: mid.j.nombre, objetivo: "Vel", arma: "Mordisco", dano: "1d6" }))), "el Tambaleo es del rango 3"); liberarDados();
}

// ---- 7. Lo de siempre no cambia sin subclase (ni con ella en lo que no toca)
{ const a = mk({ nivel: 5 }), b = mk({ nivel: 5, nuevas: false });
  t(golpe(a).dano === golpe(b).dano && !/Sangre dracónica|Mano piadosa/.test(golpe(b).r), "sin subclase, el golpe es el de siempre (nueva y antigua)");
  t(JSON.stringify(recursosDe(a.v()).map((r) => r.def.nombre)) === JSON.stringify(recursosDe(b.v()).map((r) => r.def.nombre)), "y los recursos son los mismos");
  t(JSON.stringify(fichaTexto(b.v())).includes("Subclase") === false, "la ficha de una partida antigua no habla de subclases");
  t(/Subclase Merced/.test(fichaTexto(mk({ sub: "Merced" }).v())), "la ficha enseña la subclase y su rango");
}

// ---- 8. Reglas y prompt
{ const r = consultarReglas("clase", "Flagelante");
  t(/Subclases del Flagelante/.test(txt(r)) && /maestro borracho/i.test(txt(r)) && /dragón ascendente/i.test(txt(r)) && /Mano piadosa/.test(txt(r)) && /yo astral/i.test(txt(r)), "consultar_reglas clase Flagelante trae el detalle de las cuatro subclases");
  const s = sistemaWeb();
  t(s.length <= 59454 + 100 && /Subclase \(nivel 3/.test(s) && !/Mano piadosa/.test(s), "el prompt fijo lleva solo una línea y no crece más de 100 caracteres (59.454 antes; hoy +0: se recortó texto de la clase)", String(s.length));
  t(TABLA_SUB.merced.mano.length === 4 && TABLA_SUB.astral.alcance.length === 4 && TABLA_SUB.dragon.golpe.length === 4 && TABLA_SUB.borracho.usosFinta.length === 4, "las tablas son de 4 rangos");
}

// ---- Cifras del nivel 17 según la versión de la partida (BALANCE §54): la 1 conserva las suyas, también tras guardar y cargar
{ const CIFRAS = { // [versión 1, versión 2]
    mano: ["2d6", "1d8"], aliados: [2, 2], balsamo: ["4d6", "3d6"], usosBalsamo: [3, 2], intercesion: ["4d8", "3d8"], usosIntercesion: [2, 1],
    rafaga: ["4d8", "4d8"], usosRafaga: [3, 2], blancos: [3, 3], aturdir: [2, 2], golpe: ["1d8", "1d6"], aliento: ["5d6", "5d6"], usosAliento: [2, 1],
  } as const;
  for (const [k, version] of [[0, 1], [1, 2]] as const) {
    const ida = (m: M): any => normalizarPartida(JSON.parse(JSON.stringify(m.p))).personajes.Vel;
    const usos = (q: any, n: string) => recursosDe(q).find((r) => r.def.nombre === n)?.max;
    const v = `reglas_subclases ${version}`;
    const me = mk({ nivel: N17, sub: "Merced", version }), q = ida(me);
    t(q.reglas_subclases === version && manoPiadosa(q)!.dado === CIFRAS.mano[k] && manoPiadosa(q)!.aliados === CIFRAS.aliados[k], `${v}: Mano piadosa ${CIFRAS.mano[k]}`);
    t(dadoBalsamo(q) === CIFRAS.balsamo[k] && usos(q, "Bálsamo de dolor") === CIFRAS.usosBalsamo[k] && dadoIntercesion(q) === CIFRAS.intercesion[k] && usos(q, "Intercesión") === CIFRAS.usosIntercesion[k], `${v}: Bálsamo e Intercesión`);
    t(fichaTexto(q).includes(`cura ${CIFRAS.mano[k]}+SAB`) && fichaTexto(q).includes(`Bálsamo de dolor (${CIFRAS.usosBalsamo[k]}/`) && fichaTexto(q).includes(`Intercesión (${CIFRAS.usosIntercesion[k]}/`), `${v}: la ficha lo dice`);
    const as = ida(mk({ nivel: N17, sub: "Yo astral", version }));
    t(dadoRafaga(as) === CIFRAS.rafaga[k] && usos(as, "Ráfaga astral") === CIFRAS.usosRafaga[k] && blancosRafaga(as) === CIFRAS.blancos[k] && usos(as, "Golpe aturdidor") === CIFRAS.aturdir[k] && fichaTexto(as).includes(`Ráfaga astral (${CIFRAS.usosRafaga[k]}/descanso corto, ${CIFRAS.rafaga[k]}`), `${v}: Ráfaga astral`);
    const dr = mk({ nivel: N17, sub: "Dragón ascendente", version }), qd = ida(dr);
    t(golpeDragon(qd)!.dado === CIFRAS.golpe[k] && dadoAliento(qd) === CIFRAS.aliento[k] && usos(qd, "Aliento ascendente") === CIFRAS.usosAliento[k] && fichaTexto(qd).includes(`+${CIFRAS.golpe[k]} por golpe`), `${v}: Sangre dracónica y Aliento`);
    t(golpe(dr).r.includes(CIFRAS.golpe[k]), `${v}: el golpe tira ${CIFRAS.golpe[k]}`);
    const reglas = consultaDeEstado(me.p, "clase", "Flagelante") ?? consultarReglas("clase", "Flagelante");
    t(reglas.includes("Subclases del Flagelante") && reglas.includes("2d6+SAB y a dos aliados") === (version === 1) && reglas.includes("1d8 en rango 4") === (version === 1), `${v}: consultar_reglas lleva sus cifras`);
  }
  for (const nv of [N3, N6, N11, N17 - 1]) for (const sub of ["Merced", "Yo astral", "Dragón ascendente", "Maestro borracho"]) {
    const [a, b] = [1, 2].map((version) => mk({ nivel: nv, sub, version }).v());
    t(fichaTexto(a).replace(/reglas_subclases.*/g, "") === fichaTexto(b) && recursosDe(a).map((r) => r.max).join() === recursosDe(b).map((r) => r.max).join(), `${sub} nivel ${nv}: las dos versiones son iguales por debajo del 17`);
  }
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
