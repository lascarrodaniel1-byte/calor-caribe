// Degollador: asesino a sueldo. Estudia a su presa (su primer ataque contra ella tiene ventaja y furtivo), sopla dardos
// impregnados con viales por la cerbatana (la víctima los resiste con CON, como los viales), y abre puertas, ventanas,
// cerraduras y ataduras para entrar y escapar de cualquier sitio.
import { esVenenoCorriente, golpeUntado, HIEL, puestoDelVial } from "./veneno.js";
import { gastarEn } from "./sustento.js";
import type { Partida, Personaje } from "./estado.js";
import { danarConTipo, conPerfilPnj, perfilDePnj } from "./bestiario.js";
import { aplicarDano } from "./danos.js";
import { aplicarCondicion, localizar, type DatosAtaque, type ResultadoAtaque } from "./combate.js";
import { describir, tirar } from "./dados.js";
import { armaduraBloqueaFurtivo, textoBloqueoFurtivo, CD_ACCESO_SEGURO, dardosDe, DARDOS_POR_VIAL, esDegollador, furtivoDados, MAX_DARDOS, rotularDardos, SUSTANCIAS, totalDardos } from "./degollador_base.js";
import { resolverPrueba } from "./pruebas.js";
import { ALDESCANSAR, RECURSOS_CLASE, usarRecurso } from "./recursos.js";
import { mod, signo } from "./reglas.js";
import { usarVial, type NombreVial } from "./viales.js";
import { exigirLibre, selloDe } from "./segador_base.js";
import { motivoNoActua } from "./condiciones.js";

import { nvl } from "./niveles.js";
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

function degollador(partida: Partida, quien: string): Personaje {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(quien) || (x.jugador && norm(x.jugador) === norm(quien)));
  if (!p) throw new Error(`No hay ningún personaje llamado «${quien}».`);
  if (!esDegollador(p)) throw new Error(`${p.nombre} no es un Degollador.`);
  return p;
}

/** Turno del personaje en el combate (para la acción adicional). */
function turnoDe(partida: Partida, p: Personaje): { adicional?: string } | undefined {
  if (!partida.combate) return undefined;
  partida.combate.turnos ??= {};
  const clave = Object.keys(partida.combate.turnos).find((k) => norm(k) === norm(p.nombre)) ?? p.nombre;
  return (partida.combate.turnos[clave] ??= {});
}

// ------------------------------------------------------------------ estudiar a la presa

let estudiando = false;
RECURSOS_CLASE["Degollador"] = [
  {
    nombre: "Estudiar a la presa",
    desde: 1,
    max: () => 1,
    recarga: "corto",
    efecto: (p) => {
      if (!estudiando || !p.presa) throw new Error("Estudiar a la presa se usa con estudiar_presa, diciendo a quién.");
      const pesada = armaduraBloqueaFurtivo(p);
      if (pesada) throw new Error(textoBloqueoFurtivo(pesada)); // no se gasta el uso: el error corta antes (y estudiarPresa restaura la presa)
      return `${p.nombre} estudia a ${p.presa.objetivo}: aprende su rutina, sus descuidos y por dónde entrarle. Su primer ataque contra ${p.presa.objetivo} tendrá ventaja y sumará ${furtivoDados(p.nivel)}d6 de ataque furtivo (lo aplica el programa).`;
    },
  },
];
ALDESCANSAR.push((p, tipo) => { if (tipo === "largo" && p.presa) delete p.presa; });

export function estudiarPresa(partida: Partida, d: { quien: string; objetivo: string }): string {
  const p = degollador(partida, d.quien);
  if (partida.combate) throw new Error("Estudiar a la presa lleva un rato (al menos un minuto de observación): no se hace en pleno combate.");
  if (!d.objetivo.trim()) throw new Error("Di a quién estudia.");
  const antes = p.presa;
  p.presa = { objetivo: d.objetivo.trim(), usada: false };
  estudiando = true;
  try {
    return usarRecurso(partida, { quien: p.nombre, recurso: "Estudiar a la presa" });
  } catch (e) {
    p.presa = antes;
    throw e;
  } finally {
    estudiando = false;
  }
}

/** Antes de atacar: si el objetivo es su presa estudiada, el primer ataque tiene ventaja y suma el furtivo. */
export function aplicarPresa(partida: Partida, e: DatosAtaque): { e: DatosAtaque; nota?: string; confirmar: () => void; deshacer: () => void } {
  const nada = { e, confirmar: () => {}, deshacer: () => {} };
  if (e.reaccion) return nada;
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p || !esDegollador(p) || !p.presa || p.presa.usada) return nada;
  const a = norm(p.presa.objetivo), b = norm(e.objetivo);
  if (!(a === b || a.includes(b) || b.includes(a))) return nada;
  const pesada = armaduraBloqueaFurtivo(p); // partida antigua: ya tenía presa estudiada y lleva armadura media o pesada → sin ventaja ni furtivo, y la presa no se gasta
  if (pesada) return { ...nada, nota: `🚫 ${p.nombre} no aprovecha a su presa: con ${pesada.nombre} (CA ${pesada.ca}) el Degollador no hace ataque furtivo (solo con armadura ligera).` };
  const dados = furtivoDados(p.nivel);
  const presa = p.presa;
  presa.usada = true;
  return {
    e: { ...e, ventaja: true, con_furtivo: true, dano: e.dano && !selloDe(p.sellos, "Ataque furtivo") ? `${e.dano}+${dados}d6` : e.dano },
    nota: `🎯 Presa estudiada: ${p.nombre} golpea a ${presa.objetivo} sabiendo por dónde entrarle — ventaja${e.dano && !selloDe(p.sellos, "Ataque furtivo") ? ` y ataque furtivo (+${dados}d6)` : ""}.`,
    confirmar: () => {},
    deshacer: () => { presa.usada = false; },
  };
}

// ------------------------------------------------------------------ dardos de la cerbatana

export function dardos(partida: Partida, d: { quien: string; accion: "ver" | "impregnar" | "reponer"; sustancia?: string; cantidad?: number; usa_accion?: boolean }): string {
  const p = degollador(partida, d.quien);
  const D = dardosDe(p);
  const resumen = () => `${p.nombre}: ${D.sanos} dardo(s) sano(s)${D.impregnados.filter((x) => x.n > 0).map((x) => `, ${x.n} con ${x.sustancia}`).join("")}.`;
  if (d.accion === "ver") return resumen();
  if (d.accion === "reponer") {
    const n = Math.max(1, d.cantidad ?? 10);
    if (totalDardos(D) + n > MAX_DARDOS) throw new Error(`No le caben tantos dardos: lleva ${totalDardos(D)} y el máximo es ${MAX_DARDOS}.`);
    D.sanos += n;
    rotularDardos(p);
    return `${p.nombre} repone ${n} dardo(s). ${resumen()}`;
  }
  if (!d.sustancia) throw new Error(`Di con qué sustancia: ${SUSTANCIAS.join(" o ")}.`);
  const sus = esVenenoCorriente(d.sustancia) ? HIEL : SUSTANCIAS.find((s) => norm(s).includes(norm(d.sustancia!)) || norm(d.sustancia!).includes(norm(s)));
  if (!sus) throw new Error(`«${d.sustancia}» no sirve para impregnar dardos: solo ${SUSTANCIAS.join(" y ")}.`);
  const i = puestoDelVial(p, sus);
  if (i < 0) throw new Error(`${p.nombre} no lleva ${sus} en el inventario.`);
  if (D.sanos < 1) throw new Error(`${p.nombre} no tiene dardos sanos que impregnar.`);
  if (partida.combate && !d.usa_accion) throw new Error("Impregnar dardos en pleno combate cuesta una acción: confírmalo con usa_accion=true.");
  const n = Math.min(DARDOS_POR_VIAL, D.sanos);
  gastarEn(p, i);
  D.sanos -= n;
  const ya = D.impregnados.find((x) => x.sustancia === sus);
  if (ya) ya.n += n; else D.impregnados.push({ sustancia: sus, n });
  return `${p.nombre} impregna ${n} dardo(s) con ${sus} (el vial se gasta${partida.combate ? "; gasta su acción" : ""}). ${resumen()}`;
}

const PIDE: [string, RegExp][] = [["Hiel de Víbora Gris", /\b(hiel|vibora)\b/], ["Leche de Amapola Negra", /\b(amapola|dormir\w*|duerm\w*|adormec\w*|sueno|somnifero|narcotic[oa]s?|sedante)\b/]];
/** Qué sustancia nombra el jugador (o el DM) para el dardo. «De veneno», «para matarlo» es la hiel, pero solo como preferencia; dos nombradas a la vez no deciden. */
export function sustanciaPedida(texto: string): { sustancia: string; expresa: boolean } | null {
  const t = norm(texto).replace(/\b(?:no|sin|en vez de|en lugar de|guard\w*|reserv\w*)\s+(?:(?:usar?|con|de|del|el|la|los|las|un|una|dardos?|sea|para|quier[eo]|queremos)\s+)*(?:hiel|vibora|amapola|dormir\w*|matar\w*)\b/g, " ");
  const n = PIDE.filter(([, r]) => r.test(t));
  if (n.length === 1) return { sustancia: n[0][0], expresa: true };
  return !n.length && /\b(venenos[oa]s?|veneno|envenenad[oa]s?|matar\w*)\b/.test(t) ? { sustancia: PIDE[0][0], expresa: false } : null;
}

/** Antes de soplar: que haya cerbatana en la mano y dardos. Devuelve qué dardo saldrá. */
export function prepararSoplo(partida: Partida, e: DatosAtaque, dicho = ""): { e: DatosAtaque; dardo: "sano" | "impregnado"; sustancia?: string } | null {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p) return null; // un PNJ o una criatura: sin cuenta de dardos
  const m = p.manos;
  if (m && !/cerbatana/i.test(`${m.principal ?? ""} ${m.secundaria ?? ""}`)) throw new Error(`${p.nombre} no empuña la cerbatana: lleva ${m.principal ?? "nada"}${m.secundaria ? ` y ${m.secundaria}` : ""}. Usa empuñar antes.`);
  const D = dardosDe(p);
  if (totalDardos(D) < 1) throw new Error(`${p.nombre} no tiene dardos para la cerbatana.`);
  // Con dos sustancias en la bolsa manda lo que pidió el jugador; antes salía siempre la primera (partida real: pidió víbora y gastó amapola).
  const porDatos = e.dardo === "hiel" || e.dardo === "amapola" ? sustanciaPedida(e.dardo) : null;
  const deTexto = e.dardo === "sano" && !sustanciaPedida(dicho)?.expresa ? null : sustanciaPedida(dicho);
  const pide = deTexto?.expresa ? deTexto : porDatos ?? deTexto;
  const hay = D.impregnados.filter((x) => x.n > 0), suya = pide && hay.find((x) => x.sustancia === pide.sustancia);
  if (pide?.expresa && !suya) throw new Error(`${p.nombre} no tiene dardos con ${pide.sustancia}: le quedan ${[`${D.sanos} sin untar`, ...hay.map((x) => `${x.n} con ${x.sustancia}`)].join(", ")}. No lo cambies por otro sin que el jugador lo diga.`);
  const imp = suya || hay[0];
  const dardo = pide && suya ? "impregnado" : e.dardo === "sano" || e.dardo === "impregnado" ? e.dardo : (imp ? "impregnado" : "sano");
  if (dardo === "impregnado" && !imp) throw new Error(`${p.nombre} no tiene dardos impregnados.`);
  if (dardo === "sano" && D.sanos < 1) throw new Error(`${p.nombre} solo tiene dardos impregnados: indica dardo: impregnado.`);
  return { e: { ...e, a_distancia: true, dano: e.dano ?? "1", atributo: e.atributo ?? "des" }, dardo, sustancia: dardo === "impregnado" ? imp!.sustancia : undefined };
}

const INMUNES = /no-muerto|no muerto|ghul|espectro|vampiro|aut[oó]mata|constructo/i;

/** Efecto de la sustancia sobre quien recibe el dardo o el filo untado: salvación de CON, igual que con los viales. */
function efectoSustancia(partida: Partida, objetivo: string, sustancia: string, que = "el dardo"): { texto: string; muerto?: string } {
  const c = localizar(partida, objetivo);
  if (c.tipo === "pj") {
    return { texto: `${c.p.nombre} recibe ${que} con ${sustancia}:\n${usarVial({ vial: sustancia as NombreVial, receptor: c.p, via: "arma", dosis: 1, partida })}` };
  }
  const naturaleza = c.tipo === "criatura" ? `${c.j.definicion.temple ?? ""} ${c.j.definicion.nombre} ${c.j.definicion.descripcion}` : c.n.temple ?? "";
  if (INMUNES.test(naturaleza)) return { texto: `${c.nombre} recibe ${que} con ${sustancia}, pero su naturaleza no siente venenos ni sueños: sin efecto.` };
  const con = c.tipo === "criatura" ? Number(/CON\s*(\d+)/i.exec(c.j.definicion.atributos)?.[1] ?? 10) : 10;
  const hiel = sustancia === "Hiel de Víbora Gris";
  const cd = hiel ? 13 : 12;
  const t = tirar(`1d20${signo(mod(con))}`);
  const exito = t.total >= cd;
  const margen = t.total - cd;
  const lineas = [`${c.nombre} recibe ${que} con ${sustancia}: salvación de CON ${describir(t)} vs CD ${cd} → ${exito ? "éxito" : "fallo"}.`];
  let muerto: string | undefined;
  if (hiel) {
    const dano = tirar("4d6").total;
    const final = exito ? Math.floor(dano / 2) : dano;
    const ef = [`${final} de daño de veneno`];
    if (c.tipo === "criatura") { danarConTipo(c.j, final, "veneno", undefined, partida.combate?.ronda ?? 0); if (c.j.pv <= 0) muerto = c.j.nombre; } // un no-muerto es inmune al veneno
    else if (c.n.pv !== undefined) c.n.pv = Math.max(0, c.n.pv - (conPerfilPnj(c.n) ? aplicarDano({ objetivo: perfilDePnj(c.n), cantidad: final, tipo: "veneno" }).final : final));
    if (!exito) { aplicarCondicion(partida, { objetivo: c.nombre, accion: "aplicar", condicion: "envenenado (1 hora)" }); ef.push("envenenado 1 hora"); }
    if (!exito && margen <= -5) { aplicarCondicion(partida, { objetivo: c.nombre, accion: "aplicar", condicion: "paralizado (1 minuto)" }); ef.push("paralizado 1 minuto"); }
    lineas.push(`Hiel de Víbora Gris: ${ef.join("; ")}.`);
  } else if (exito) lineas.push("Leche de Amapola Negra: se resiste; queda adormilado (desventaja en pruebas de SAB 1 hora).");
  else {
    aplicarCondicion(partida, { objetivo: c.nombre, accion: "aplicar", condicion: "dormido (1d4 horas; despierta si lo hieren o lo sacuden)" });
    lineas.push(`Leche de Amapola Negra: cae dormido ${tirar("1d4").total} hora(s); despierta si lo hieren o lo sacuden con fuerza.`);
  }
  return { texto: lineas.join("\n"), muerto };
}

/** Tras soplar: gasta el dardo y, si era impregnado y llegó a la carne, aplica la sustancia. */
export function resolverSoplo(partida: Partida, e: DatosAtaque, r: ResultadoAtaque, previo: { dardo: "sano" | "impregnado"; sustancia?: string }): { texto: string; muerto?: string } {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante))!;
  const D = dardosDe(p);
  if (previo.dardo === "sano") { D.sanos--; rotularDardos(p); return { texto: "" }; }
  const x = D.impregnados.find((s) => s.sustancia === previo.sustancia)!;
  x.n--;
  D.impregnados = D.impregnados.filter((s) => s.n > 0);
  rotularDardos(p);
  if ((r.resultado === "impacto" || r.resultado === "critico") && (r.dano ?? 0) > 0) {
    const ef = efectoSustancia(partida, e.objetivo, previo.sustancia!);
    return { texto: `🧪 ${ef.texto}`, muerto: ef.muerto };
  }
  const motivo = r.resultado === "impacto" || r.resultado === "critico" ? "la armadura frena el dardo antes de llegar a la carne" : "el dardo no da en el blanco";
  return { texto: `🧪 El dardo con ${previo.sustancia} se pierde: ${motivo}; la sustancia no hace efecto.` };
}

/** Tras herir con un arma untada: un golpe menos de veneno y su salvación, si la víctima sigue en pie. */
export function resolverUntada(partida: Partida, e: DatosAtaque, r: ResultadoAtaque): { texto: string; muerto?: string } {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(e.atacante));
  if (!p?.untadas?.length || !(r.resultado === "impacto" || r.resultado === "critico") || !((r.dano ?? 0) > 0)) return { texto: "" };
  const g = golpeUntado(p, e.arma);
  if (!g) return { texto: "" };
  const queda = g.quedan ? `A ${g.arma} le queda veneno para ${g.quedan} golpe${g.quedan === 1 ? "" : "s"}.` : `A ${g.arma} ya no le queda veneno.`;
  const c = (() => { try { return localizar(partida, e.objetivo); } catch { return null; } })();
  if (r.muerto || !c || (c.tipo === "criatura" && c.j.pv <= 0) || (c.tipo === "pnj" && c.n.pv !== undefined && c.n.pv <= 0)) return { texto: `🧪 ${queda}` };
  const ef = efectoSustancia(partida, e.objetivo, HIEL, "el filo");
  return { texto: `🧪 ${ef.texto}\n${queda}`, muerto: ef.muerto };
}

// ------------------------------------------------------------------ entrar y salir

const OBSTACULOS = {
  ventana: { cd: 10, herramientas: false, nombre: "una ventana" },
  puerta_atrancada: { cd: 12, herramientas: false, nombre: "una puerta atrancada" },
  cerradura_simple: { cd: 10, herramientas: true, nombre: "una cerradura sencilla" },
  cerradura_buena: { cd: 15, herramientas: true, nombre: "una buena cerradura" },
  cerradura_maestra: { cd: 20, herramientas: true, nombre: "una cerradura maestra" },
  reja: { cd: 15, herramientas: true, nombre: "una reja" },
  ataduras: { cd: 12, herramientas: false, nombre: "unas ataduras" },
  cadenas: { cd: 15, herramientas: true, nombre: "unas cadenas" },
} as const;
export const NOMBRES_OBSTACULOS = Object.keys(OBSTACULOS) as [keyof typeof OBSTACULOS, ...(keyof typeof OBSTACULOS)[]];

export function forzarAcceso(partida: Partida, d: { quien: string; obstaculo: keyof typeof OBSTACULOS; cd?: number; sellado_magico?: boolean }): string {
  const p = degollador(partida, d.quien);
  exigirLibre(p, "Entrar y salir");
  const quieto = motivoNoActua(p);
  if (quieto) throw new Error(`${quieto}: no puede forzar nada.`);
  const o = OBSTACULOS[d.obstaculo];
  if (d.sellado_magico) throw new Error(`${o.nombre[0].toUpperCase() + o.nombre.slice(1)} está sellado por magia: ni la maña ni las ganzúas lo abren.`);
  if (o.herramientas && !p.inventario.some((x) => /herramientas? de ladr[oó]n|ganz[uú]a/i.test(x))) throw new Error(`${p.nombre} necesita sus herramientas de ladrón para ${o.nombre}.`);
  const cd = d.cd ?? o.cd;
  const lineas: string[] = [];
  // En combate: la acción; desde el nivel 4, acción adicional (Acción astuta).
  const t = turnoDe(partida, p);
  if (t) {
    if (p.nivel >= nvl(2)) {
      if (t.adicional) throw new Error(`${p.nombre} ya usó su acción adicional este asalto (${t.adicional}).`);
      t.adicional = "forzar un acceso";
      lineas.push("Lo hace como acción adicional.");
    } else lineas.push("En combate gasta su acción.");
  }
  let exito: boolean;
  if (p.nivel >= nvl(3) && cd <= CD_ACCESO_SEGURO) {
    exito = true;
    lineas.push(`Entrar y salir: con su oficio, ${o.nombre} (CD ${cd}) no se le resiste; no hace falta tirar.`);
  } else {
    const r = resolverPrueba(partida, { quien: p.nombre, habilidad: "juego_de_manos", cd, ventaja: true, motivo: `forzar ${o.nombre} (Entrar y salir: ventaja)` });
    exito = r.exito;
    lineas.push(r.texto);
  }
  if (exito) {
    if (d.obstaculo === "ataduras" || d.obstaculo === "cadenas") {
      // Se libera de lo que lo ata: retenido y agarrado por cadenas.
      p.condiciones = p.condiciones.filter((c) => !(/retenid|inmovilizad|enredad/i.test(c) || (/agarrad/i.test(c) && /cadenas de/i.test(c))));
      lineas.push(`${p.nombre} se libera de ${o.nombre}.`);
    } else lineas.push(`${p.nombre} abre ${o.nombre} sin ruido: puede entrar o salir.`);
  } else lineas.push(`${o.nombre[0].toUpperCase() + o.nombre.slice(1)} no cede. Puede reintentarlo (cada intento lleva cerca de un minuto y se puede oír).`);
  return lineas.join("\n");
}
