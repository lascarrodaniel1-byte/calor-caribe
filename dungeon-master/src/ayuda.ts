// Ayuda de la ficha: cada raza, clase, objeto, hechizo, dote, recurso, condición o herida de un personaje se puede pulsar
// y enseña para qué sirve en un pequeño pop-up. `fichaClicable` parte el texto de la ficha en trozos pulsables.
import { ADAPTACION_CLASE, ADAPTACION_RAZA, type Adaptacion } from "./clima.js";
import { reconocerArma, PIEZAS } from "./armadura.js";
import { CATALOGO, reconocer, REGLA_AGOTAMIENTO } from "./condiciones.js";
import { buscarDote, DOTES } from "./dotes.js";
import { rotuloDote } from "./dotes_base.js";
import { ARMADURAS_ESPECIALES, BASES } from "./equipo.js";
import { fichaTexto, type Partida, type Personaje } from "./estado.js";
import { hechizoNuevo, reglasHechizos } from "./hechizos_base.js";
import { buscarHechizo } from "./magia.js";
import { propiedades } from "./manos.js";
import { sustentoVisible } from "./sustento.js";
import { causasMerma, FUE_DESMAYO, ligaEstado, NOMBRE_CAUSA, rotuloFuerza, SIN_FUERZAS } from "./fuerza_base.js";
import { valor } from "./reglas.js";
import { AYUDA_CAZADOR, AYUDA_MARCA, cazadorNuevo, MARCA, RASGO_TACTICA, rasgosDeCazador, TACTICA } from "./marca_caza_base.js";
import { CLASES, RAZAS } from "./mundo.js";
import { atributosDeRaza, rasgosDeRaza, versionRazas } from "./razas_reglas.js";
import { textoRunasHaema } from "./runas_haema_base.js";
import { NIVELES_AUMENTO, NIVEL_MAX, PX_NIVEL, pxActual, pxSiguiente, rangoCompania, rasgosNivelDe } from "./progresion.js";
import { recursosDe } from "./recursos.js";
import { ENFERMEDADES } from "./enfermedades.js";
import { IDIOMAS } from "./idiomas.js";
import { IDIOMAS_NOMBRES } from "./idiomas_base.js";
import { artesDe, ESTILOS, maestria, NOMBRE_MAESTRIA } from "./estilos.js";
import { nvl } from "./niveles.js";
import { AYUDA_FORMA, R_FORMA, R_FORMA_GRATIS } from "./forma_base.js";
import { AYUDA_DRUIDA, esDruida } from "./druida_base.js";
import { AYUDA_ARTIFICIERO, esArtificiero } from "./artificiero_base.js";
import { ayudaSegador, segadorNuevo } from "./segador_base.js";
import { PERSONALIDADES } from "./personalidades.js";
import { ayudaVoto, nombreVoto, votosDe } from "./votos_base.js";
import { razaConSubespecie, subespecieDe, textoSubespecie } from "./subespecies.js";

export type TipoAyuda = "raza" | "clase" | "objeto" | "hechizo" | "dote" | "recurso" | "condicion" | "herida" | "don" | "rasgos" | "idioma" | "nivel" | "sustento" | "estilo" | "personalidad" | "rasgo" | "fuerza";
export interface Segmento { t: string; k?: { tipo: TipoAyuda; nombre: string } }
export interface Tabla { cabecera: string[]; filas: string[][]; /** Fila (0 = la primera) que se resalta: el nivel actual. */ resaltar?: number }
export interface Ayuda { titulo: string; cuerpo: string[]; tabla?: Tabla }

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/** La ficha en líneas de trozos; los pulsables llevan `k` (qué son). */
export function fichaClicable(p: Personaje): Segmento[][] {
  const fichas: { texto: string; k: Segmento["k"] }[] = [];
  const poner = (texto: string, tipo: TipoAyuda, nombre = texto) => { if (texto && texto.length > 1) fichas.push({ texto, k: { tipo, nombre } }); };
  poner(razaConSubespecie(p), "raza", p.raza); poner(p.clase, "clase"); // «Tritón de las Mareas (Tiburón)»: un solo trozo, con la ayuda de la raza y de la subespecie
  for (const o of p.inventario) poner(o, "objeto");
  for (const h of p.magia?.hechizos ?? []) poner(h, "hechizo");
  for (const d of p.dotes ?? []) poner(rotuloDote(d), "dote", d.split(":")[0]);
  for (const r of recursosDe(p)) poner(r.def.nombre, "recurso");
  for (const x of p.personalidad ?? []) poner(x, "personalidad");
  for (const c of p.condiciones) poner(c, "condicion");
  for (const h of p.heridas) poner(h.id, "herida");
  for (const i of p.idiomas ?? []) poner(IDIOMAS_NOMBRES[i] ?? i, "idioma", i);
  poner(p.don === "fisico" ? "Don arcano FÍSICO" : p.don === "magico" ? "Don arcano MÁGICO" : "", "don");
  for (const id of artesDe(p)) { const e = ESTILOS.find((x) => x.id === id); if (e) poner(`${e.nombre} (${NOMBRE_MAESTRIA[maestria(p)]})`, "estilo", id); }
  for (const v of votosDe(p)) { const n = nombreVoto(v); if (n) poner(n, "rasgo"); } // voto vinculante: pulsar enseña beneficio, carga y maldición
  for (const k of Object.keys(ayudaPropia(p))) poner(k, "rasgo"); // rasgos propios del Druida, el Artificiero y el Segador (partidas nuevas), con su texto breve
  poner(rotuloFuerza(p, valor(p, "fue")), "fuerza");
  poner("Rasgos de nivel", "rasgos");
  poner(`nv. ${p.nivel}`, "nivel");
  poner(`Experiencia: ${pxActual(p)}`, "nivel");
  fichas.sort((a, b) => b.texto.length - a.texto.length);
  return fichaTexto(p).split("\n").map((linea) => {
    const trozos: Segmento[] = [];
    let resto = linea;
    while (resto) {
      let mejor: { i: number; f: (typeof fichas)[number] } | undefined;
      for (const f of fichas) {
        const i = resto.indexOf(f.texto);
        if (i < 0) continue;
        // palabra completa para los ids cortos de herida (H1 no dentro de H10)
        if (f.k!.tipo === "herida" && /[0-9A-Za-z]/.test(resto[i + f.texto.length] ?? "")) continue;
        if (!mejor || i < mejor.i || (i === mejor.i && f.texto.length > mejor.f.texto.length)) mejor = { i, f };
      }
      if (!mejor) { trozos.push({ t: resto }); break; }
      if (mejor.i > 0) trozos.push({ t: resto.slice(0, mejor.i) });
      trozos.push({ t: mejor.f.texto, k: mejor.f.k });
      resto = resto.slice(mejor.i + mejor.f.texto.length);
    }
    return trozos;
  });
}

/** Textos breves de los rasgos propios de la clase de este personaje. */
const ayudaPropia = (p: Personaje): Record<string, string> => (esDruida(p) ? AYUDA_DRUIDA : esArtificiero(p) ? AYUDA_ARTIFICIERO : segadorNuevo(p) ? ayudaSegador(p) : cazadorNuevo(p) ? AYUDA_CAZADOR : {});

const COMUNES: [RegExp, string][] = [
  [/raci[oó]n|raciones|provisi/i, "Comida para un día. Sin comer 3 + mod. de CON días, el hambre pasa factura (con hambre, famélico y luego agotamiento). Se come con la herramienta de sustento."],
  [/odre|cantimplora|agua/i, "Agua para un día. Sin beber más de un día entero, la sed da desventajas y agotamiento. Un odre vacío se rellena en un río o un pozo."],
  [/\bsal\b/i, "Los muertos sin rito de sal y fuego se levantan. Un frasco frena a los no-muertos (círculo), se lanza contra ellos, o da el rito al cadáver. "],
  [/hierbas/i, "Sirven para cuidar a un enfermo: +2 a sus salvaciones contra la enfermedad (junto a los cuidados)."],
  [/kit de sanador/i, "Vendas, hilo y ungüentos: con él se venda una hemorragia (detener_hemorragia con metodo vendaje) sin tirar."],
  [/herramientas de cirujano/i, "Instrumental de cirujano: bisturíes, agujas e hilo."],
  [/alcohol/i, "Desinfecta una herida y calma el dolor."],
  [/estaca/i, "Sirve para clavar papeles de runas (Cazador de Brujas) y, con la madera, para matar a los vampiros."],
  [/papel|hoja.*runa/i, "Hojas de runas del Cazador de Brujas: se escriben, se clavan con estacas alrededor de la pelea o sobre un rival. Qué hacen lo dice su rasgo «Papeles de runas»."],
  [/antorcha|yesca|aceite/i, "Luz y fuego: para ver en la oscuridad, cauterizar o prender el rito de sal y fuego."],
  [/cuerda|garfio/i, "Para trepar, atar o abordar. Con un garfio se une una nave a otra."],
  [/escudo|rodela|adarga/i, "Escudo: +2 a la CA mientras lo empuñas. Quien tiene Maestro del escudo suma +1 y empuja con él."],
  [/vial|poci[oó]n|elixir/i, "Un vial: su efecto está en la descripción que da el DM. Se usa con la herramienta de viales."],
];

function ayudaObjeto(partida: Partida, p: Personaje, nombre: string): Ayuda {
  const cuerpo: string[] = [];
  const n = norm(nombre);
  const reg = Object.values(partida.objetos ?? {}).find((o) => norm(o.nombre) === n);
  if (reg) {
    cuerpo.push(reg.apariencia);
    if (reg.identificado) cuerpo.push(`Identificado: ${reg.verdad}`);
    else cuerpo.push("Aún no lo has identificado: puede esconder algo más.");
  }
  const base = [...BASES, ...ARMADURAS_ESPECIALES].find((b) => norm(nombre).includes(norm(b.nombre)) || norm(b.nombre).includes(norm(nombre)));
  if (base) cuerpo.push(`${base.nombre}: ${base.detalle}.`);
  const arma = reconocerArma(nombre);
  if (arma) cuerpo.push(`Arma (${arma.tipo}): ${arma.penetracion > 0 ? `penetra ${arma.penetracion} de armadura` : arma.penetracion < 0 ? "ligera contra el metal" : "no atraviesa más armadura que otras"}${"brutal" in arma && (arma as { brutal?: number }).brutal ? `, brutal (+${(arma as { brutal?: number }).brutal} contra heridas)` : ""}.`);
  const pr = propiedades(nombre);
  if (pr) cuerpo.push(`Propiedades: ${[pr.ligera && "ligera", pr.pesada && "pesada", pr.sutil && "sutil (usa DES)", pr.versatil && `versátil (${pr.versatil} a dos manos)`, pr.dosManos && "a dos manos", pr.arrojadiza && "arrojadiza", pr.alcance && "alcance 3 m", pr.municion && "usa munición"].filter(Boolean).join(", ") || "ninguna especial"}.`);
  const pieza = Object.values(PIEZAS).find((x) => norm(nombre).includes(norm(x.nombre)) || norm(x.nombre).includes(norm(nombre)));
  if (pieza) cuerpo.push(`Armadura: ${pieza.nombre} cubre ${pieza.regiones.join(", ")}; protege ${pieza.prot.corte} contra corte, ${pieza.prot.punta} contra punta y ${pieza.prot.contundente} contra contundente${pieza.metal ? " (metal: se salta por las juntas)" : ""}.`);
  for (const [re, txt] of COMUNES) if (re.test(nombre)) { cuerpo.push(txt); break; }
  if (p.manos?.principal && norm(p.manos.principal) === n) cuerpo.push("Lo empuñas en la mano principal.");
  if (p.manos?.secundaria && norm(p.manos.secundaria) === n) cuerpo.push("Lo llevas en la mano secundaria.");
  if (segadorNuevo(p) && ayudaSegador(p)[nombre]) cuerpo.push(ayudaSegador(p)[nombre]); // la Guadaña de Neter
  if (!cuerpo.length) cuerpo.push("No hay nada especial anotado de este objeto. Pregunta al DM qué sabes de él.");
  return { titulo: nombre, cuerpo };
}

/** «Clima: …» (con estaciones activas) de una raza o clase. */
function textoAdaptacion(a?: Adaptacion): string {
  if (!a) return "";
  return `Clima (con estaciones): ${[a.frio ? `frío ${a.frio}` : "", a.calor ? `calor ${a.calor}` : "", a.humedad ? `humedad ${a.humedad}` : ""].filter(Boolean).join(", ")} (${a.nota}).`;
}

function ayudaClase(p: Personaje): Ayuda {
  const c = CLASES.find((x) => x.nombre === p.clase);
  if (!c) return { titulo: p.clase, cuerpo: ["Clase sin descripción."] };
  const rasgos = segadorNuevo(p) ? c.rasgos.map((r) => (r.startsWith("Deuda de Neter") ? "Deuda de Neter: todo poder suma Deuda (×2 desde el nivel 7) y se paga con almas" : r)) : rasgosDeCazador(c.rasgos, p);
  const cuerpo = [`Dado de golpe d${c.dadoGolpe} · atributo principal ${c.principal} · salvaciones ${c.salvaciones}.`, ...rasgos.map((r) => `· ${r}`), textoAdaptacion(ADAPTACION_CLASE[c.nombre])].filter(Boolean);
  const porNivel = rasgosNivelDe(p);
  const tuyos = Object.entries(porNivel).filter(([n]) => Number(n) <= p.nivel).sort((a, b) => Number(a[0]) - Number(b[0]));
  if (tuyos.length) cuerpo.push("Lo que ya tienes por nivel:", ...tuyos.flatMap(([n, r]) => r.map((x) => `· Nv. ${n}: ${x}`)));
  const siguiente = Object.entries(porNivel).filter(([n]) => Number(n) > p.nivel).sort((a, b) => Number(a[0]) - Number(b[0]))[0];
  if (siguiente) cuerpo.push(`Lo próximo (nv. ${siguiente[0]}): ${siguiente[1].join("; ")}`);
  const rec = recursosDe(p);
  const tat = textoRunasHaema(p).trim();
  if (tat) cuerpo.push(`${tat}. Se tatúan con grabar_runa (1 hora, sin coste, fuera de combate).`);
  if (rec.length) cuerpo.push("Usos limitados: " + rec.map((r) => `${r.def.nombre} (${r.max - r.gastados}/${r.max}, se recupera con descanso ${r.def.recarga})`).join("; ") + ".");
  return { titulo: `${c.nombre} (nivel ${p.nivel})`, cuerpo };
}

/** La tablita de niveles: PX, competencia y qué da cada uno a la clase del personaje. */
function ayudaNiveles(p: Personaje): Ayuda {
  const c = CLASES.find((x) => x.nombre === p.clase);
  const rasgos = rasgosNivelDe(p);
  const filas: string[][] = [];
  for (let n = 1; n <= NIVEL_MAX; n++) {
    const da: string[] = [];
    for (const r of rasgos[n] ?? []) da.push(r.split(":")[0].replace(/\s*\(.*$/, ""));
    if (NIVELES_AUMENTO.includes(n)) da.push("Aumento de característica (+2 a una o +1 a dos) o una dote");
    if (p.clase === "Mercenario del Cuervo" && rangoCompania(n).rango !== rangoCompania(n - 1).rango && n > 1) da.push(`Ascenso: ${rangoCompania(n).rango}`);
    da.push(n === 1 ? `PV iniciales (d${c?.dadoGolpe ?? 8})` : `+PV (d${c?.dadoGolpe ?? 8}: promedio ${Math.floor((c?.dadoGolpe ?? 8) / 2) + 1} + CON)`);
    filas.push([String(n), String(PX_NIVEL[n - 1]), `+${2 + Math.floor((n - 1) / 4) + (p.don === "fisico" ? 1 : 0)}`, da.join(" · ")]);
  }
  const sig = pxSiguiente(p);
  return {
    titulo: `Niveles de ${p.clase}`,
    cuerpo: [`Estás en el nivel ${p.nivel} con ${pxActual(p)} PX${sig !== null ? `; el nivel ${p.nivel + 1} llega a los ${sig} PX (te faltan ${Math.max(0, sig - pxActual(p))})` : " (nivel máximo)"}. Subes solo al reunir los PX.${p.eleccion_pendiente?.length ? ` Tienes pendiente elegir un aumento o una dote del nivel ${p.eleccion_pendiente[0]}.` : ""}`],
    tabla: { cabecera: ["Nv.", "PX", "Comp.", "Qué te da"], filas, resaltar: p.nivel - 1 },
  };
}

/** Un estilo de artes marciales: centro, principio y las tres técnicas con las que ya tiene y las que llegan. */
function ayudaEstilo(p: Personaje, id: string): Ayuda {
  const e = ESTILOS.find((x) => x.id === id || x.nombre === id);
  if (!e) return { titulo: id, cuerpo: ["Estilo sin descripción."] };
  const m = maestria(p);
  const llegan = [nvl(1), nvl(3), nvl(7)];
  return {
    titulo: `${e.nombre} (${NOMBRE_MAESTRIA[m]})`,
    cuerpo: [
      `Centro del estilo: ${e.centro}.`,
      `Principio: ${e.principio}`,
      ...e.tecnicas.map((t, i) => i < m
        ? `✔ ${NOMBRE_MAESTRIA[i + 1]}, ya la tienes: ${t.nombre} — ${t.efecto}.`
        : `🔒 ${NOMBRE_MAESTRIA[i + 1]}, llega en el nivel ${llegan[i]}: ${t.nombre} — ${t.efecto}.`),
      `Lo enseñan: ${e.ensena}.`,
    ],
  };
}

const AYUDA_SIN_ESTILO = ["Un estilo de artes marciales da un principio pasivo y tres técnicas que se desbloquean con el nivel (Iniciado, Practicante y Maestro).", "Se aprende de tres maneras: por tu clase (si la clase ofrece uno), con un maestro del estilo (pasando tiempo con él) o por la historia, si la ficción lo justifica. Escribe /artes para ver el catálogo."];

export function ayuda(partida: Partida, pj: string, tipo: TipoAyuda, nombre: string): Ayuda {
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(pj));
  if (!p) throw new Error(`No hay ningún personaje «${pj}».`);
  switch (tipo) {
    case "clase": return ayudaClase(p);
    case "raza": {
      const r = RAZAS.find((x) => x.nombre === nombre);
      const sub = r && r.nombre === p.raza ? subespecieDe(p) : undefined;
      return r ? { titulo: sub ? `${r.nombre} (${sub.nombre})` : r.nombre, cuerpo: [r.descripcion, `Atributos: ${atributosDeRaza(r.nombre, r.atributos, versionRazas(p))}.`, ...rasgosDeRaza(r.nombre, r.rasgos, versionRazas(p)).map((x) => `· ${x}`), ...(sub ? [`Tu subespecie: ${textoSubespecie(sub)}`] : []), r.notaCuracion, textoAdaptacion(ADAPTACION_RAZA[r.nombre])] } : { titulo: nombre, cuerpo: ["Raza sin descripción."] };
    }
    case "objeto": return ayudaObjeto(partida, p, nombre);
    case "hechizo": {
      const h = (reglasHechizos(p) ? hechizoNuevo(nombre) : undefined) ?? buscarHechizo(nombre);
      return h ? { titulo: h.nombre, cuerpo: [`Círculo ${h.circulo} · ${h.escuela}${h.tema ? ` (${h.tema})` : ""}${h.tributo ? ` · paga con ${h.tributo}` : ""}.`, h.efecto] } : { titulo: nombre, cuerpo: ["Hechizo sin descripción."] };
    }
    case "dote": {
      const d = buscarDote(nombre) ?? DOTES.find((x) => x.id === nombre);
      return d ? { titulo: d.nombre, cuerpo: [d.efecto + ".", `Requisito: ${d.requisito.atributos.map((a) => a.toUpperCase()).join(" o ")} ${d.requisito.minimo}${d.requisito.clase ? `, solo ${d.requisito.clase}` : ""}.`] } : { titulo: nombre, cuerpo: ["Dote sin descripción."] };
    }
    case "recurso": {
      if (nombre === R_FORMA || nombre === R_FORMA_GRATIS) return { titulo: nombre, cuerpo: [AYUDA_FORMA, p.gastados?.[R_FORMA_GRATIS] ? "La forma de explorar gratis ya está gastada hasta que descanses." : "Tienes una forma de explorar gratis."] };
      const r = recursosDe(p).find((x) => x.def.nombre === nombre);
      return r ? { titulo: r.def.nombre, cuerpo: [...(segadorNuevo(p) && ayudaSegador(p)[nombre] ? [ayudaSegador(p)[nombre]] : []), ...(nombre === MARCA ? [AYUDA_MARCA] : nombre === TACTICA ? [`${RASGO_TACTICA}.`] : []), `Te quedan ${r.max - r.gastados} de ${r.max} usos; se recuperan con un descanso ${r.def.recarga}.`, `${r.def.adicional ? "Es una acción adicional. " : ""}Pídele al DM que lo use por ti con el recurso «${r.def.nombre}».`] } : { titulo: nombre, cuerpo: ["Rasgo con usos limitados."] };
    }
    case "condicion": {
      const m = /^agotamiento\s*(\d)/i.exec(nombre);
      if (m) return { titulo: nombre, cuerpo: REGLA_AGOTAMIENTO.slice(0, Number(m[1])).map((x) => `· ${x}`) };
      const c = reconocer(nombre) ?? CATALOGO.find((x) => nombre.toLowerCase().includes(x.nombre));
      if (nombre === SIN_FUERZAS) return { titulo: nombre, cuerpo: [`Te has quedado sin fuerzas (FUE ${valor(p, "fue")}): inconsciente, pero no mueres ni haces salvaciones contra muerte. Despiertas al pasar de ${FUE_DESMAYO}.`] };
      if (c) return { titulo: nombre, cuerpo: [c.regla + "."] };
      const e = ENFERMEDADES.find((x) => nombre.toLowerCase().includes(x.nombre.toLowerCase()));
      if (e) return { titulo: nombre, cuerpo: [`${e.nombre}: ${e.cura}.`] };
      return { titulo: nombre, cuerpo: ["Una condición narrativa: pregunta al DM qué efecto tiene."] };
    }
    case "herida": {
      const h = p.heridas.find((x) => x.id === nombre);
      if (!h) return { titulo: nombre, cuerpo: ["Herida ya borrada."] };
      return { titulo: `${h.id}: herida de lectura`, cuerpo: [h.texto + (h.fecha ? ` (${h.fecha})` : ""), "Es una nota narrativa: no cambia los PV ni resta nada. Lo que sangra es la condición «hemorragia»."] };
    }
    case "don": return { titulo: p.don === "fisico" ? "Don arcano físico" : "Don arcano mágico", cuerpo: [p.don === "fisico" ? "Naciste con un cuerpo prodigioso: competencia +1 y FUE, DES y CON pueden llegar a 28." : "Naciste con talento para la magia: si eres Hechicero dominas todos los tipos; si no, la magia de tu estilo despierta con el tiempo."] };
    case "idioma": {
      const i = IDIOMAS.find((x) => x.id === nombre || x.nombre === nombre);
      return i ? { titulo: i.nombre, cuerpo: [i.nota, `Lo hablan: ${i.quienes}.`, "Quien no lo habla no entiende a quien lo usa: solo capta el tono y los gestos. Se aprende con un maestro y unos 30 días."] } : { titulo: nombre, cuerpo: ["Idioma sin descripción."] };
    }
    case "nivel": return ayudaNiveles(p);
    case "personalidad": {
      const x = PERSONALIDADES[norm(nombre)];
      return x ? { titulo: nombre[0].toUpperCase() + nombre.slice(1), cuerpo: [x.nota[0].toUpperCase() + x.nota.slice(1) + ".", "El carácter pesa en notar emboscadas y leer planes, en la iniciativa, en los nervios (presión) y en las salvaciones contra el miedo. Tabla completa: consultar_reglas {tema: combate}."] } : { titulo: nombre, cuerpo: ["Un rasgo de carácter."] };
    }
    case "estilo": return nombre === "ninguno" ? { titulo: "Sin estilo marcial", cuerpo: AYUDA_SIN_ESTILO } : ayudaEstilo(p, nombre);
    case "sustento": {
      const v = sustentoVisible(partida, p);
      if (!v) return { titulo: "Hambre y sed", cuerpo: ["El tiempo de la partida aún no corre."] };
      const hambre = nombre === "hambre";
      const m = hambre ? v.hambre : v.sed;
      return hambre
        ? { titulo: "Hambre", cuerpo: [`Llevas ${m.horas} h sin comer. Sin comer aguantas 3 + tu mod. de CON días (mínimo 1): a la mitad de ese plazo tienes hambre (desventaja en pruebas), al cumplirlo estás famélico (también en ataques) y a las ${m.limite} h el agotamiento sube un nivel por día. Comer lo quita.`, "Come con las raciones del inventario (se lo pides al DM) o en una posada, de la caza o del camino."] }
        : { titulo: "Sed", cuerpo: [`Llevas ${m.horas} h sin beber. A las 12 h tienes sed (desventaja en pruebas), a las 24 h estás deshidratado (también en ataques) y a las ${m.limite} h el agotamiento sube un nivel por día. Beber lo quita.`, "Bebe del agua de tu odre (se lo pides al DM) o de un río, un pozo o una fuente."] };
    }
    case "rasgo": { const vv = votosDe(p).find((v) => nombreVoto(v) === nombre); if (vv) return { titulo: nombre, cuerpo: ayudaVoto(p, vv) }; const t = ayudaPropia(p)[nombre]; return { titulo: nombre, cuerpo: [t ?? "Rasgo de clase sin descripción."] }; }
    case "rasgos": return ayudaClase(p);
    case "fuerza": return { titulo: "Fuerza mermada", cuerpo: [
      `${rotuloFuerza(p, valor(p, "fue")) || "No has perdido Fuerza."} Es temporal: tu puntuación de Fuerza no cambia.`,
      ...causasMerma(p).map(([k, v]) => `· ${NOMBRE_CAUSA[k]}: −${v}`),
      `Todo lo que use Fuerza (atacar, daño, Atletismo, salvaciones) va con la cifra de la derecha. Con ${FUE_DESMAYO} o menos caes inconsciente, sin morir, y despiertas al pasar de ${FUE_DESMAYO}.`,
      ligaEstado(p)
        ? "Cada pérdida va con un estado de tu ficha y vuelve entera en cuanto ese estado se quita: vendar la hemorragia, comer, beber, curar la enfermedad, limpiar el debilitado o la fuerza drenada. La fuerza drenada acaba con un descanso largo (un descanso corto te devuelve 1 punto)."
        : "Se recupera 1 punto con un descanso corto y todo con uno largo, salvo lo que cause un hambre o una sed que sigan; la de una enfermedad, al curarte. Sangrando no se recupera, y la magia curativa no la devuelve.",
    ] };
  }
}
