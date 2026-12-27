// El panteón (docs/DIOSES.md) y las astillas de nueve dioses (reglas_huesos 2): capas de saber, nada secreto en público y cada efecto real en juego.
import { readFileSync } from "node:fs";
import { nuevaPartida, normalizarPartida, fichaTexto, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { DIOSES, FUEGO_DE_AESIR, OLVIDADO, costumbreDelLugar, guiaDioses } from "../../src/dioses_base.ts";
import { fugasDeSaber, saberDe, buscarTema, TEMAS, TEMAS_DIOSES } from "../../src/saber.ts";
import { DIOS_HUESO, type Dios } from "../../src/huesos_base.ts";
import { DIOSES_ASTILLA } from "../../src/huesos.ts";
import { adaptacionDe } from "../../src/clima.ts";
import { gastarDados } from "../../src/dadosgolpe.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const original = crypto.getRandomValues.bind(crypto);
/** Cada dado saca v (acotado a sus caras); null = azar. */
const fijos = (v: number | null) => { crypto.getRandomValues = (v === null ? original : ((b: Uint32Array) => { b[0] = v - 1; return b; })) as typeof crypto.getRandomValues; };

// ---------- el lore y sus capas
{
  t(DIOSES.length === 10 && DIOSES.every((d) => d.costumbres.length >= 1 && d.costumbres.length <= 2 && !!d.muerte === (d.id !== "aesir") && d.dominio), "diez dioses con dominio, muerte y 1-2 costumbres");
  const p = nuevaPartida();
  const general = buscarTema("dioses")!, aesir = buscarTema("Æsir")!;
  const publico = [aesir, ...TEMAS_DIOSES].map((x) => x.publico).join(" ");
  const erudito = TEMAS_DIOSES.map((x) => x.erudito).join(" ");
  const secretos = /el Olvidado|D[eé]cimo|deseos|promesas|amante/i;
  t(!secretos.test(publico) && !aesir.delata!.test(publico), "nada secreto en lo público (el fuego de Æsir tampoco)", publico.match(secretos));
  t(!secretos.test(erudito), "nada secreto en lo erudito", erudito.match(secretos));
  t(!/\b(solo|sólo|eran) (diez|nueve|10|9)\b|los (diez|nueve) dioses/i.test(publico + erudito + guiaDioses()), "ningún texto cierra el número de dioses");
  const vulgo = saberDe(p, general, "vulgo"), letrado = saberDe(p, general, "letrado"), alto = saberDe(p, general, "alto");
  t(vulgo.cierto.length === 1 && /Sehra/.test(vulgo.cierto[0]!.texto) && !/esposos|votos de los/.test(vulgo.cierto[0]!.texto), "el vulgo: nombres y dominios, sin muertes ni relaciones");
  t(letrado.cierto.some((c) => /esposos/.test(c.texto)) && !letrado.cierto.concat(alto.cierto).some((c) => c.capa === "secreto"), "el letrado sabe las relaciones; ni el alto sabe lo del Décimo");
  const velia = buscarTema("Velia")!;
  t(saberDe(p, velia, "letrado").cierto.some((c) => c.texto.includes(OLVIDADO.pista)) && !saberDe(p, velia, "vulgo").cierto.some((c) => c.texto.includes(OLVIDADO.pista)), "la pista del Décimo es erudita");
  const txt = String(ejecutar("saber", { accion: "consultar", tema: "Sehra", rango: "letrado" } as never, p).contenido);
  t(/esposos/.test(txt) && !/Olvidado/.test(txt), "saber consultar un dios", txt);
  t(fugasDeSaber(p, "Era el Olvidado, dios de los deseos.").some((x) => x.id === "dioses") && !fugasDeSaber(p, "El camino olvidado; Velia recuerda.").some((x) => x.id === "dioses"), "se avisa de la fuga del Décimo, sin falsos positivos");
  t(aesir.id === "aesir" && /Skandia/.test(aesir.publico!) && !saberDe(p, aesir, "alto").cierto.some((c) => c.texto.includes(FUEGO_DE_AESIR)) && !fugasDeSaber(p, "El jarl jura ante Æsir.").length && fugasDeSaber(p, "La furia del berserker es el fuego de Æsir.").length === 1, "Æsir público; lo de los Berserkers, secreto");
  t(buscarTema("zhal")!.id === "califato" && buscarTema("kashi")!.id === "lobo" && buscarTema("dioses")!.secreto === OLVIDADO.secreto && !TEMAS.some((x) => x.id.startsWith("dios-") || !!x.secreto?.includes("Olvidado")), "los temas de antes mandan");
  const g = consultarReglas("dioses");
  t(DIOSES.every((d) => g.includes(d.nombre)) && g.includes(OLVIDADO.secreto) && g.includes(FUEGO_DE_AESIR), "consultar_reglas dioses: todo para el DM");
  t(/Sehra/.test(consultarReglas("dioses", "sehra")) && !consultarReglas("dioses", "sehra").includes("Olvidado"), "con nombre, solo ese dios");
  const vieja = nuevaPartida(); delete vieja.reglas_huesos; delete vieja.huesos; normalizarPartida(vieja);
  t(!ejecutar("saber", { accion: "consultar", tema: "Durn" } as never, vieja).error, "el lore vale en todas las partidas");
  t(!/Olvidado,|el Olvidado|deseo/i.test(DIOS_HUESO), "en público el dueño del hueso sigue sin nombre");
  const html = readFileSync(new URL("../../web/artifact.template.html", import.meta.url), "utf8");
  const guia = html.slice(html.indexOf('id="guia-dioses"'), html.indexOf("</li>", html.indexOf('id="guia-dioses"')));
  t(DIOSES.every((d) => guia.includes(d.nombre.split(",")[0]!.replace("'", "’")) || guia.includes(d.nombre.split(",")[0]!)) && !/el Olvidado|deseo|amante|Berserker|Hueso Mayor|disco gris|esposos/i.test(guia), "guía del jugador: solo lo público", guia.slice(0, 80));
  t(sistemaWeb().length === 59454, "el prompt fijo no cambia", sistemaWeb().length);
}

// ---------- astillas: qué dios sale
function mk(version = 2) {
  const p: Partida = nuevaPartida(); normalizarPartida(p); delete p.reglas_fuerza;
  p.reglas_huesos = version;
  const E = (n: string, d: object) => ejecutar(n, d as never, p);
  const txt = (r: { contenido: unknown }) => String(r.contenido);
  for (const [nombre, clase] of [["Ana", "Mercenario del Cuervo"], ["Bruno", "Artificiero"]]) {
    const r = E("guardar_personaje", { don_arcano: false, nombre, jugador: `j${nombre}`, raza: "Humano del Faro", clase, nivel: 5, pv_max: 44, ca: 16, atributos: { fue: 16, des: 12, con: 14, int: 12, sab: 12, car: 10 }, inventario: ["Espada larga", "Cota de malla", "Astilla de hueso de dios (9)"] });
    if (r.error) throw new Error(txt(r));
  }
  const ana = p.personajes["Ana"]!, bruno = p.personajes["Bruno"]!;
  const H = (quien: string, opcion: string, mas: object = {}) => E("usar_recurso", { quien, recurso: "Astilla", opcion, ...mas });
  const con = (dios: Dios) => { ana.hueso = dios === "nombre" ? [] : [{ objeto: "espada larga", dios }]; };
  return { p, E, H, txt, ana, bruno, con };
}
const salidas = (version: number) => {
  const c = new Map<string, number>();
  for (let i = 0; i < 1500; i++) { const { H, bruno } = mk(version); H("Bruno", "examinar"); const o = bruno.hueso_origen!; c.set(o.dios, (c.get(o.dios) ?? 0) + 1); if (o.efecto) c.set(`e${o.efecto}`, 1); }
  return c;
};
{
  const v2 = salidas(2), v1 = salidas(1);
  t(DIOSES_ASTILLA.every((d) => (v2.get(d) ?? 0) > 80), "versión 2: salen los diez y «sin nombre», parecido", [...v2]);
  t([...v1.keys()].filter((k) => !/^e/.test(k)).sort().join() === "luna,nombre,sol", "versión 1: solo sol, luna o sin nombre", [...v1.keys()]);
  t(!v2.has("e5") && !v2.has("e6") && !v1.has("e5") && !v1.has("e6"), "el Artificiero nunca saca un efecto malo");
  const { H, ana, p, txt } = mk();
  fijos(6); H("Bruno", "engarzar", { objetivo: "Espada larga", hueso: { monta: "Bruno" } }); fijos(null);
  const r = H("Ana", "engarzar", { objetivo: "Cota de malla", hueso: { monta: "herrero" } });
  t(!r.error && ana.hueso!.length === 1 && /🦴 Huesos:/.test(fichaTexto(ana, p)), "engarzar: la ficha lo dice", txt(r));
}

// ---------- cada efecto, en juego
{
  // Zhal y Durn: un golpe recibido.
  const golpe = (dios: Dios, criatura: string, pv = 20) => {
    const { E, ana, con, p, txt } = mk();
    con(dios); E("aparecer_criatura", { nombre: "X", plantilla: criatura }); E("iniciativa", { participantes: ["Ana", "X"] }); ana.pv = pv;
    fijos(4); const antes = ana.pv; const r = E("atacar", { atacante: "X", objetivo: "Ana", arma: "Garras", dano: "1d8+6", tipo: "cortante", bono: 30, sin_contar: true }); fijos(null);
    return { d: antes - ana.pv, r: txt(r), p };
  };
  const base = golpe("nombre", "Ghul"), zhal = golpe("zhal", "Ghul"), durn = golpe("durn", "Ghul"), vivo = golpe("nombre", "Lobo de Ceniza"), entero = golpe("durn", "Ghul", 44), zvivo = golpe("zhal", "Lobo de Ceniza");
  t(base.d > 3, "el golpe de prueba hace daño", base.r);
  t(zhal.d === base.d - 2 && /Astilla de Zhal/.test(zhal.r), "Zhal: −2 a los golpes de no-muertos", [base.d, zhal.d, zhal.r]);
  t(zvivo.d === vivo.d && !/Zhal/.test(zvivo.r), "Zhal no protege de los vivos", [vivo.d, zvivo.d]);
  t(durn.d === base.d - 1 && /Durn/.test(durn.r), "Durn: −1 al daño físico, malherido", [base.d, durn.d, durn.r]);
  t(!/Durn/.test(entero.r), "Durn: nada con la vida alta", entero.r);
}
{
  // Æsir (cuerpo a cuerpo) y Haema (solo herida).
  const pega = (dios: Dios, pv: number, suyos = 500) => {
    const { E, ana, con, p, txt } = mk();
    con(dios); E("aparecer_criatura", { nombre: "X", plantilla: "Lobo de Ceniza" }); p.jefes["X"]!.pv = p.jefes["X"]!.pv_max = suyos; E("iniciativa", { participantes: ["Ana", "X"] });
    ana.pv = pv; fijos(15); const r = E("atacar", { atacante: "Ana", objetivo: "X", arma: "Espada larga", dano: "1d8+3", bono: 30, sin_contar: true }); fijos(null);
    return { d: suyos - p.jefes["X"]!.pv, r: txt(r) };
  };
  const e = pega("aesir", 40), e0 = pega("nombre", 40);
  t(e.d > e0.d && /Astilla de Æsir/.test(e.r), "Æsir: +1 contra uno más grande", [e0.d, e.d, e.r]);
  t(!/Æsir/.test(pega("aesir", 40, 30).r), "Æsir: nada contra uno menor");
  const a = pega("nombre", 10), b = pega("haema", 10), c = pega("haema", 40);
  t(b.d > a.d && /Astilla de Haema/.test(b.r), "Haema: +1d4 por debajo de la mitad", [a.d, b.d, b.r]);
  t(!/Haema/.test(c.r), "Haema: nada con la vida alta", c.r);
}
{
  const { ana, con } = mk();
  ana.pv = 1; con("nombre"); fijos(3); gastarDados(ana, 2); const sin = ana.pv - 1;
  ana.pv = 1; ana.dg_gastados = 0; con("neter"); const txt = gastarDados(ana, 2); fijos(null);
  t(ana.pv - 1 === sin + 4 && /Neter/.test(txt), "Neter: +2 por dado de golpe", [sin, ana.pv - 1, txt]);
  con("yorr");
  t(adaptacionDe(ana).frio === "bien" && adaptacionDe(ana).fuentes.frio === "Astilla de Yorr", "Yorr: aguanta el frío");
  con("nombre"); t(adaptacionDe(ana).frio === undefined, "sin Yorr, no");
}
{
  // Yorr (daño de frío), Sehra (contra la muerte) y Velia (la mente).
  const frio = (dios: Dios) => { const { E, ana, con } = mk(); con(dios); const a = ana.pv; E("modificar_personaje", { nombre: "Ana", pv_cambio: -10, tipo_dano: "frío", sin_estado: true }); return a - ana.pv; };
  t(frio("yorr") === frio("nombre") - 2, "Yorr: −2 al daño de frío", [frio("nombre"), frio("yorr")]);
  const muerte = (dios: Dios) => { const { E, ana, con, txt } = mk(); con(dios); ana.pv = 0; return txt(E("salvacion_muerte", { quien: "Ana" })); };
  const s = muerte("sehra"), sn = muerte("nombre");
  t(/ventaja|descartado/i.test(s) && !/ventaja|descartado/i.test(sn), "Sehra: ventaja contra la muerte", [s, sn]); // con un 20 natural el texto no dice «ventaja», solo el dado descartado
  const mente = (dios: Dios, motivo: string) => { const { E, con, txt } = mk(); con(dios); return txt(E("prueba", { quien: "Ana", tipo: "salvacion", atributo: "sab", cd: 12, motivo })); };
  t(/Astilla de Velia/.test(mente("velia", "resistir el hechizo que hechiza")) && /Astilla de Velia/.test(mente("velia", "no caer dormida por el sueño")), "Velia: ventaja contra lo que entra en la cabeza", mente("velia", "no caer dormida por el sueño"));
  t(!/Velia/.test(mente("velia", "saltar el foso")) && !/Velia/.test(mente("nombre", "resistir un hechizo")), "Velia: solo contra la mente y solo con ella");
}

{
  // Al llegar a un sitio, una costumbre pública de la región: solo para el DM, y solo al llegar.
  const p = nuevaPartida(); normalizarPartida(p);
  const ir = (lugar: string, region: string) => ejecutar("ubicacion", { lugar, region, tipo: "aldea" } as never, p) as { contenido: string; aviso: string | null };
  const a = ir("La Ballena Tuerta", "Islas del norte (Skandia)");
  t(/Costumbre de aquí/.test(a.contenido) && !/Costumbre de aquí/.test(a.aviso ?? ""), "al llegar, una costumbre para el DM y no en el aviso", a);
  t(!/Costumbre de aquí/.test(ir("La Ballena Tuerta", "Islas del norte (Skandia)").contenido), "si el grupo no se mueve, no se repite");
  const regiones = ["Las Agujas de Vahl", "Karak-Dûm", "El Bosque de Velo Rojo", "Aldenmar", "Las Ciénagas de Hollín", "La Marca Hueca", "Califato zhalsemenida", "Islas del norte (Skandia)"];
  t(regiones.every((r) => ["a", "b", "c", "d", "e"].every((l) => { const c = costumbreDelLugar(l, r); return c && !OLVIDADO.delata.test(c) && !/berserker/i.test(c); })), "todas las regiones tienen costumbres y ninguna cuenta secretos");
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
