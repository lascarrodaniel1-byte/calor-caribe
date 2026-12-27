// La Mano Vacía en el mundo (docs/MANO.md): el paso de los días (golpes, carteles, cazadores rivales), frenar un golpe y lo que ve el DM.
// Solo con `reglas_mano` >= 2. Los avisos devueltos los ven los jugadores; el resto es del DM.
import type { Partida } from "./estado.js";
import { tirar } from "./dados.js";
import { tierraDeRegion, type Tierra } from "./mapa.js";
import { nvl } from "./niveles.js";
import { anotarSuceso } from "./repaso.js";
import { buscadosVacio, estadoCartel, normalizarBuscados, tablonDe } from "./buscados.js";
import { CELULAS } from "./mano_base.js";
import { avanzarGrande, evitarGrande, grandeActivo, indicioGrande, lanzarGrande, lineasGrande, puedeGrande, textoGrande, tocaGrande } from "./mano_grande.js";
import {
  CARTELES_MANO, NIVEL_CARTEL, R_CALIFATO, R_SKANDIA, TIPOS_GOLPE, cartelMano, diaMundo, efectos, enElLugar, lugarActual, mundoVacio, nivelGrupo,
  normalizarMundo, reglasManoGrande, reglasManoMundo, sumaFuerza, textoEfecto, tierraAqui,
  type CartelMano, type EstadoMundo, type Previsto, type TipoGolpe,
} from "./mano_mundo_base.js";

// Un dado de una cara no existe.
const azar = (n: number) => (n < 2 ? 0 : tirar(`1d${n}`).total - 1);
const uno = <T>(l: readonly T[]): T => l[azar(l.length)]!;
/** Sin repetir lo último mientras haya otra cosa. */
const otro = <T>(l: readonly T[], ultimo: T | undefined): T => { const r = l.filter((x) => x !== ultimo); return uno(r.length ? r : l); };
const entre = (a: number, b: number) => a + azar(b - a + 1);
export function mundoDe(p: Partida): EstadoMundo {
  const h = p.mano!;
  h.mundo ??= mundoVacio();
  normalizarMundo(p);
  return h.mundo;
}
const activo = (p: Partida) => reglasManoMundo(p) && !!p.mano && !p.mano.vencida && Object.keys(p.personajes).length > 0;

// ---------------------------------------------------------------- el golpe

const LUGARES: Record<Tierra, { nombre: string; region: string }[]> = {
  Velmora: [
    { nombre: "Tres Hornos", region: "Aldenmar" }, { nombre: "Pozo Tizón", region: "La Marca Hueca" }, { nombre: "Paso de la Grulla", region: "El Bosque de Velo Rojo" },
    { nombre: "Junqueral de los Pilotes", region: "Las Ciénagas de Hollín" }, { nombre: "Cuervera de las Minas", region: "Karak-Dûm" },
  ],
  Califato: [{ nombre: "Pozo de Samra", region: R_CALIFATO }, { nombre: "Balsas de Qadir", region: R_CALIFATO }, { nombre: "Caravasar de Rim", region: R_CALIFATO }],
  Skandia: [{ nombre: "Hvitnes", region: R_SKANDIA }, { nombre: "Rada del Skarv", region: R_SKANDIA }, { nombre: "Salto de Eik", region: R_SKANDIA }],
};
const NOMBRE_TIPO: Record<TipoGolpe, string> = {
  pueblo: "Pueblo tomado", caravana: "Caravana secuestrada", sacerdotes: "Sacerdotes raptados", asesinatos: "Asesinatos", recurso: "Recurso ocupado",
};
const QUIEREN: Record<TipoGolpe, Record<Tierra, string[]>> = {
  pueblo: { Velmora: ["su grano y sus hornos", "su hierro y sus caballos"], Califato: ["su agua", "su sal"], Skandia: ["su brea y su madera", "su pesca salada"] },
  caravana: { Velmora: ["las reliquias que llevaba y un rescate", "las medicinas y a los arrieros de rehenes"], Califato: ["la sal de rito y un rescate", "los salvoconductos de la carga"], Skandia: ["el hierro y a los remeros de rehenes", "la plata de un tributo"] },
  sacerdotes: { Velmora: ["que no haya quien haga el rito", "que renieguen en la plaza"], Califato: [], Skandia: ["que ningún godi tome juramentos", "que renieguen de Æsir ante todos"] },
  asesinatos: { Velmora: ["que nadie se atreva a encender otra pira", "los registros de condenas"], Califato: ["que la sal deje de tener quien la guarde"], Skandia: ["que el jarl no pueda armar sus naves"] },
  recurso: { Velmora: ["la mina de plata, para pagar lo suyo", "los molinos, para dar de comer a quien quieren"], Califato: ["las salinas, para que ningún templo del norte reciba sal", "los pozos de la ruta"], Skandia: ["el astillero de brea", "los secaderos de pescado del invierno"] },
};
const VICTIMAS: Record<Tierra, string> = { Velmora: "miembros de la Llama Gris", Califato: "guardias del Califa", Skandia: "hirdmen del jarl" };
const CLERO: Record<Tierra, string> = { Velmora: "sacerdotes", Califato: "santones", Skandia: "godi" };
const SUCESOS: Record<TipoGolpe, (t: Tierra, l: string) => string[]> = {
  pueblo: (_, l) => [`cierran los accesos a ${l} y cobran por salir`, "apartan a quienes rezan en voz alta y queman la capilla", `${l} queda suyo: quien no quiso se ha ido o no habla`],
  caravana: () => ["piden rescate y mandan una oreja o una prenda", "reparten la carga: lo robado aparece en mercados lejanos"],
  sacerdotes: (t) => [`obligan a uno de los ${CLERO[t]} a renegar ante la gente`, "un muerto sin rito se levanta donde faltan", `los ${CLERO[t]} no vuelven`],
  asesinatos: (t) => [`cae otro de los ${VICTIMAS[t]}, con la palma en el pecho`, "responden con detenciones: pagan inocentes", "nadie quiere ya el puesto; la zona queda sin ley"],
  recurso: () => ["echan a los capataces y ponen guardia", "el primer cargamento sale para donde ellos quieren"],
};
const MANDA: Record<Tierra, string[]> = {
  Velmora: ["una viuda que habla bajo y paga las deudas de todos", "un antiguo sargento de cara quemada", "un maestro de escuela sin escuela"],
  Califato: ["una contable de caravanas que no alza la voz", "un viejo pocero al que todos saludan"],
  Skandia: ["un armador sin barco", "una mujer que fue escudera y ya no jura"],
};
const BUSCADOR: Record<Tierra, string> = { Velmora: "una cabo de la Llama Gris que perdió a su escuadra", Califato: "un agente de la sal al que van a castigar si no aparece la carga", Skandia: "la hija de un jarl que juró venganza y no tiene naves" };
const FORMAS: Record<string, (g: { tierra: Tierra; lugar: string }) => string> = {
  cartel: () => "un cartel nuevo clavado encima de los viejos, con nombre y precio",
  rumor: (g) => `en la taberna discuten sobre ${g.lugar}: uno teme a los de la palma, otro los defiende y un tercero los culpa hasta de la sequía`,
  camino: (g) => `en el camino, restos recientes y una palma de ceniza; las huellas van a ${g.lugar}`,
  refugiados: (g) => `llega gente huida de ${g.lugar} con lo puesto`,
  perseguidor: (g) => `${BUSCADOR[g.tierra]} pide ayuda, y no lo cuenta todo`,
  mercader: (g) => `un mercader arruinado ofrece lo que le queda por recuperar algo en ${g.lugar}`,
  defensor: (g) => `alguien decente los defiende: «en ${g.lugar} nadie más vino»`,
};
const DILEMA = "Dilema de verdad (no lo resuelvas tú): la gente come y ya no hay piras; si los echáis, vuelven los cobradores y los inquisidores. Que se vea antes de decidir.";

function sortearPrevisto(p: Partida, m: EstadoMundo): Previsto {
  const aqui = tierraAqui(p) ?? "Velmora";
  const tierra = uno<Tierra>([aqui, aqui, aqui, aqui, "Velmora", "Califato", "Skandia"]);
  const tipos = TIPOS_GOLPE.filter((t) => (t !== "pueblo" || nivelGrupo(p) >= nvl(3)) && QUIEREN[t][tierra].length);
  const tipo = otro(tipos, m.ultimo?.tipo);
  const enMapa = tipo === "pueblo"
    ? Object.values(p.mapa.lugares).filter((l) => l.tipo === "aldea" && tierraDeRegion(l.region) === tierra).map((l) => ({ nombre: l.nombre, region: l.region }))
    : [];
  const lista = [...LUGARES[tierra], ...enMapa.filter((x) => !LUGARES[tierra].some((y) => y.nombre === x.nombre))];
  const lugar = uno(lista.filter((x) => x.nombre !== m.ultimo?.lugar));
  return { tipo, tierra, lugar: lugar.nombre, region: lugar.region };
}

const publicables = (p: Partida, m: EstadoMundo, tierra: Tierra): CartelMano[] =>
  CARTELES_MANO.filter((x) => x.tierra === tierra && m.carteles[x.id] === undefined && nivelGrupo(p) >= NIVEL_CARTEL[x.peligro - 1]!);
function publicar(p: Partida, m: EstadoMundo, x: CartelMano): void {
  m.carteles[x.id] = diaMundo(p);
  p.buscados ??= buscadosVacio();
  normalizarBuscados(p);
}
/** Al mirar un tablón de una tierra sin carteles de la palma todavía, aparece el primero. */
export function publicarSiFalta(p: Partida): void {
  const tierra = tierraAqui(p);
  if (!activo(p) || !tierra) return;
  const m = mundoDe(p);
  if (CARTELES_MANO.some((x) => x.tierra === tierra && m.carteles[x.id] !== undefined)) return;
  const l = publicables(p, m, tierra);
  if (l.length) publicar(p, m, l.sort((a, b) => a.peligro - b.peligro)[0]!);
}

function lanzar(p: Partida, m: EstadoMundo): void {
  const v = m.previsto ?? sortearPrevisto(p, m);
  delete m.previsto;
  delete m.secuela;
  const hoy = diaMundo(p);
  const carteles = CARTELES_MANO.filter((x) => x.tierra === v.tierra && nivelGrupo(p) >= NIVEL_CARTEL[x.peligro - 1]! && ["activo", "tomado"].includes(estadoCartel(p, x.id)) && m.rival?.id !== x.id);
  let forma = otro(Object.keys(FORMAS), m.ultimaForma);
  const x = carteles.length && (forma === "cartel" || azar(2) === 0) ? uno(carteles) : undefined;
  if (forma === "cartel" && !x) forma = otro(Object.keys(FORMAS).filter((f) => f !== "cartel"), m.ultimaForma);
  if (x && m.carteles[x.id] === undefined) publicar(p, m, x);
  m.ultimaForma = forma;
  m.golpe = {
    ...v, quieren: uno(QUIEREN[v.tipo][v.tierra]), manda: x ? `${x.nombre} «${x.alias}» (cartel ${x.id})` : uno(MANDA[v.tierra]), ...(x ? { cartel: x.id } : {}),
    forma, entera: FORMAS[forma]!(v), sucesos: SUCESOS[v.tipo](v.tierra, v.lugar), paso: 0, vence: hoy + entre(4, 6),
    ...(v.tipo === "pueblo" && azar(2) === 0 ? { dilema: DILEMA } : {}),
  };
}

function cerrar(p: Partida, m: EstadoMundo): void {
  const g = m.golpe!;
  m.ultimo = { tipo: g.tipo, lugar: g.lugar };
  delete m.golpe;
  if (reglasManoGrande(p)) m.cerrados = (m.cerrados ?? 0) + 1;
  m.proximo = diaMundo(p) + entre(14, 21);
}
function frenado(p: Partida, m: EstadoMundo): void {
  const g = m.golpe!;
  cerrar(p, m);
  sumaFuerza(m, -1);
  m.represalia = diaMundo(p) + 20;
  anotarSuceso(p, `Se frenó un golpe de la palma de ceniza en ${g.lugar}`);
}

// ---------------------------------------------------------------- cazadores rivales

const CAZADORES = ["Oda la Cordelera", "Renzo Salvatierra", "los hermanos Valdés", "Mirela Cuatrodedos", "el viejo Anselmo y su perra", "Tahir el Cortés", "Yrsa Pie de Nieve"];
function rivales(p: Partida, m: EstadoMundo): string[] {
  const hoy = diaMundo(p);
  const libre = (id: string) => ["activo", "tomado"].includes(estadoCartel(p, id)) && m.golpe?.cartel !== id;
  const r = m.rival;
  if (!r) {
    const l = Object.entries(m.carteles).filter(([id, dia]) => hoy >= dia + 4 && libre(id) && !m.rivales.includes(id)).map(([id]) => id);
    if (l.length) {
      const id = uno(l);
      m.rival = { id, nombre: uno(CAZADORES), aliado: azar(3) === 0, dia: hoy + 10 + 3 * cartelMano(id)!.peligro };
      m.rivales.push(id);
    }
    return [];
  }
  if (!libre(r.id)) { delete m.rival; return []; }
  if (hoy < r.dia) return [];
  delete m.rival;
  const x = cartelMano(r.id)!, b = p.buscados!, contrato = b.contratos[r.id];
  if (r.aliado) {
    if ((b.pistas[r.id] ?? 0) >= x.pistas.length) return [];
    b.pistas[r.id] = (b.pistas[r.id] ?? 0) + 1;
    return [`🔎 ${r.nombre} comparte un dato sobre ${x.nombre}: ${x.pistas[b.pistas[r.id]! - 1]!.texto}`];
  }
  delete b.contratos[r.id];
  b.estados[r.id] = "entregado";
  return [`📜 ${r.nombre} se adelanta y cobra por ${x.nombre}${contrato ? `: el contrato de ${contrato.quien} queda sin pago` : ""}.`];
}

// ---------------------------------------------------------------- el paso de los días

/** Lo que pasa en el mundo al cambiar de día. Un salto grande avanza UN paso como mucho: no encadena golpes. Devuelve avisos públicos. */
export function avanzarMundo(p: Partida): string[] {
  if (!activo(p) || p.combate || !lugarActual(p)) return [];
  const m = mundoDe(p), hoy = diaMundo(p);
  if (tablonDe(p).hay) publicarSiFalta(p);
  if (m.visto !== undefined && hoy <= m.visto) return [];
  m.visto = hoy;
  if (m.proximo === undefined) { m.proximo = hoy + entre(4, 7); m.cartelDia = hoy + entre(1, 3); return []; }
  const g = m.golpe;
  const gordo = grandeActivo(p, m) ? avanzarGrande(p, m) : [];
  if (g && hoy >= g.vence) {
    g.paso++;
    g.vence = hoy + entre(4, 6);
    if (g.paso >= g.sucesos.length) {
      cerrar(p, m);
      sumaFuerza(m, 1);
      m.secuela = { tipo: g.tipo, tierra: g.tierra, region: g.region, lugar: g.lugar, hasta: m.proximo! };
    }
  } else if (!g && !m.grande && hoy >= m.proximo) (tocaGrande(p, m) ? lanzarGrande : lanzar)(p, m);
  if (m.cartelDia !== undefined && hoy >= m.cartelDia) {
    const aqui = tierraAqui(p)!;
    const l = publicables(p, m, aqui);
    if (l.length) publicar(p, m, uno(l));
    m.cartelDia = hoy + entre(6, 10);
  }
  return [...gordo, ...rivales(p, m)];
}

// ---------------------------------------------------------------- descanso y prisioneros

/** Pueblo tomado: a veces el descanso largo se queda en corto. */
export function descansoInseguro(p: Partida): string | null {
  const e = efectos(p).find((x) => x.tipo === "pueblo" && enElLugar(p, x.lugar));
  if (!e || tirar("1d6").total > 2) return null;
  return `🖐️ ${e.lugar} no es seguro: a media noche hay golpes en las puertas y antorchas. Solo da tiempo a un descanso corto.`;
}

const DATOS = ["rumor", "golpe", "celula"] as const;
/** Tras entregar un cartel de la palma: frena el golpe que mandaba y, si va vivo, suelta algo. Texto para el DM. */
export function alEntregar(p: Partida, id: string, vivo: boolean): string {
  if (!activo(p) || !cartelMano(id)) return "";
  const m = mundoDe(p);
  const out: string[] = [];
  if (m.golpe?.cartel === id) {
    out.push(`Mandaba en ${m.golpe.lugar}: sin esa cabeza el golpe se deshace y se levantan sus efectos.`);
    frenado(p, m);
  }
  if (vivo && grandeActivo(p, m) && m.grande!.indicios < 3) out.push(`El preso conoce el gran golpe. ${indicioGrande(p, m, "interrogan al preso entregado").texto}`);
  else if (vivo) {
    const h = p.mano!;
    const celulas = nivelGrupo(p) >= nvl(3) ? h.celulas.filter((c) => !h.rotas?.includes(c)) : [];
    const dato = otro(DATOS.filter((d) => (d !== "celula" || celulas.length) && (d !== "golpe" || (!m.golpe && !m.grande))), m.ultimoDato as (typeof DATOS)[number] | undefined);
    m.ultimoDato = dato;
    if (dato === "golpe") {
      m.previsto ??= sortearPrevisto(p, m);
      out.push(`El preso avisa del siguiente golpe: ${NOMBRE_TIPO[m.previsto.tipo].toLowerCase()} en ${m.previsto.lugar} (${m.previsto.tierra}). Todavía no ha pasado.`);
    } else if (dato === "celula") {
      const elegida = uno(celulas);
      const c = CELULAS.find((x) => x.id === elegida)!;
      out.push(`El preso señala a alguien, sin saber qué más es: ${c.dia} (célula «${c.id}»; no es una pista de la Sala ni la rompe).`);
    } else out.push("El preso solo sabe un rumor: «nos juntamos de cinco en cinco; al de arriba no le he visto la cara».");
  }
  return out.join("\n");
}

// ---------------------------------------------------------------- acciones del DM

const REGENTES = "Ante la palma: el Juez la combate quemando sin mirar mucho; el Califa solo si toca la sal o sus caravanas (si no, calla); Ysolde calla y la usa (cada golpe desgasta a la Inquisición); la Madre no la conoce y sus Devotos la celebran.";
const FORMAS_DE_FRENAR = ["fuerza", "negociar", "infiltrar", "rescatar"];

export function textoGolpe(p: Partida): string {
  const m = mundoDe(p), g = m.golpe;
  if (grandeActivo(p, m)) return `${textoGrande(p, m.grande!)}\n${REGENTES}`;
  if (!g) return `No hay ningún golpe en marcha${m.secuela && diaMundo(p) < m.secuela.hasta ? ` (quedó sin frenar lo de ${m.secuela.lugar}: ${textoEfecto(m.secuela.tipo)})` : ""}.`;
  return `${NOMBRE_TIPO[g.tipo]} en ${g.lugar} (${g.region}). Quieren ${g.quieren}. Manda: ${g.manda}.
Cómo se enteran: ${g.entera}.
Si nadie lo frena: ${g.sucesos.map((s, i) => `${i + 1}) ${s}${i < g.paso ? " [ya pasó]" : i === g.paso ? ` [día ${g.vence}]` : ""}`).join("; ")}.
Mientras dure: ${textoEfecto(g.tipo)}.${g.dilema ? `\n${g.dilema}` : ""}
Se puede por la fuerza, negociando, infiltrándose o rescatando gente: juégalo en escenas y, cuando lo consigan, opcion «frenar» (objetivo y mano.como).
${REGENTES}`;
}

export function frenarGolpe(p: Partida, objetivo: string | undefined, como: string | undefined): { texto: string; aviso: string } {
  const m = mundoDe(p), g = m.golpe;
  const x = grandeActivo(p, m) ?? g;
  if (!x) throw new Error("No hay ningún golpe en marcha que frenar.");
  const forma = (objetivo ?? "").trim().toLowerCase();
  if (!FORMAS_DE_FRENAR.includes(forma)) throw new Error(`Di cómo se frena (objetivo: ${FORMAS_DE_FRENAR.join(", ")}).`);
  if (!como || como.trim().length < 12) throw new Error("Di qué han hecho en la escena (mano: {como: …}): no se frena solo.");
  if (tierraAqui(p) && tierraAqui(p) !== x.tierra) throw new Error(`El grupo no está en ${x.tierra}: desde aquí no puede frenar lo de ${x.lugar}.`);
  if (!g || m.grande) return evitarGrande(p, m, forma);
  frenado(p, m);
  return {
    texto: `Frenado el golpe de ${g.lugar} (${forma}). Se levantan sus efectos. Los de la palma lo saben: en las próximas semanas pueden ir a por el grupo (el sorteo de encuentro lo tiene en cuenta). El siguiente golpe tardará.${g.dilema ? " Cuenta qué pasa con la gente que vivía mejor con ellos." : ""}`,
    aviso: `🖐️ ${g.lugar}: el golpe de la palma de ceniza queda frenado.`,
  };
}

// ---------------------------------------------------------------- estado del DM y guía

/** Lo esencial del golpe (o de su secuela) para el estado del DM; "" si no hay nada vivo. `corto`: hay otro bloque largo, va en una línea. */
export function lineasGolpe(p: Partida, corto: boolean): string {
  if (!activo(p)) return "";
  const m = p.mano!.mundo;
  if (!m) return "";
  const grande = lineasGrande(p, m, corto);
  if (grande && (m.grande || !m.golpe)) return grande; // la secuela del grande no tapa un golpe nuevo
  const titulo = "## La palma de ceniza (golpe; nadie sabe quién hay detrás)\n";
  const g = m.golpe;
  if (!g) {
    const s = m.secuela;
    return s && diaMundo(p) < s.hasta && lugarActual(p)?.region === s.region ? `${titulo}Nadie frenó lo de ${s.lugar}: ${textoEfecto(s.tipo)}.` : "";
  }
  if (p.combate) return "";
  const resumen = `${NOMBRE_TIPO[g.tipo]} en ${g.lugar} (${g.region})`;
  if (corto) return `${titulo}${resumen}; detalle: usar_recurso «Mano Vacía» opcion golpe.`;
  if (tierraAqui(p) !== g.tierra) return `${titulo}Lejos: ${resumen.charAt(0).toLowerCase()}${resumen.slice(1)}. Puede llegar como noticia: ${g.entera}.`;
  return `${titulo}${resumen}: quieren ${g.quieren}. Manda ${g.manda}. Que se enteren así: ${g.entera}.
Si nadie lo frena, el día ${g.vence} ${g.sucesos[g.paso]}. Mientras, ${textoEfecto(g.tipo)}.${g.dilema ? ` ${g.dilema}` : ""}
Si lo frenan: usar_recurso {recurso: "Mano Vacía", opcion: "frenar", objetivo: "fuerza|negociar|infiltrar|rescatar", mano: {como}}.${puedeGrande(p, m) ? ` Si la historia pide algo mucho mayor: opcion "gran_golpe", objetivo: la ciudad o tierra (mano.como: tu plan).` : ""}`;
}

export const guiaMundo = (p: Partida): string => `## En el mundo (público: la gente conoce la palma de ceniza y la teme, la admira o la culpa de todo)
${textoGolpe(p)}
Perseguidores, que chocan entre sí: la Llama (detiene inocentes), agentes del Califa (la sal), jarls (venganza por Æsir), mercaderes con escolta y recompensa propia, cazarrecompensas rivales${mundoDe(p).rival ? ` (ahora ${mundoDe(p).rival!.nombre}, ${mundoDe(p).rival!.aliado ? "buscará pactar" : "va a adelantarse"}, tras ${mundoDe(p).rival!.id})` : ""}. Carteles: herramienta buscados.
${reglasManoGrande(p) ? `Gran golpe: cuando la historia lo pida (un enemigo lo anuncia, los golpes van a más, la mesa lo busca), opcion «gran_golpe» {objetivo: ciudad o tierra; mano.como: tu propio plan, si quieres uno distinto}: ataque mayor con cuenta atrás en Aldenmar, el Califato o Skandia; la misión es evitarlo. Si no lo usas, llega solo tras varios golpes. No es el Centenario.\n` : ""}Fuerza de la Mano: ${mundoDe(p).fuerza} (−4 a +4; frenar la baja, ignorar la sube y la Primera Mano aguanta más).`;
