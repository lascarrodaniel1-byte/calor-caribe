// Magia del Hechicero (docs/MAGIA_HECHICERO.md): inventar hechizos de su primer tipo (maestro y archimago) y estudiar el segundo y el tercer tipo
// sin maestro (8 h de reloj, con cita). Niveles reales: maestro = nvl(5) = 7, archimago = nvl(9) = 11.
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar, fijarAccionesDelTurno } from "../../src/herramientas.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { ajustarMaestriaHechicero, tiposMax } from "../../src/magia.ts";
import { catalogoCompacto, consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { nvl } from "../../src/niveles.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, c ? "" : x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const base = { nombre: "Mag", jugador: "Mag", raza: "Humano del Faro", clase: "Hechicero", nivel: 7, pv_max: 30, ca: 12, atributos: { fue: 8, des: 14, con: 14, int: 18, sab: 10, car: 10 }, inventario: ["Bastón"], dote: "Terco", tipos_magia: ["fuego"], linaje: "noble", don_arcano: false };

function mesa(nivel = 7, extra: object = {}, nombre = "Mag") {
  const P = nuevaPartida(); normalizarPartida(P);
  const E = (n: string, d: object): any => ejecutar(n, d, P);
  E("guardar_personaje", { ...base, nombre, jugador: nombre, nivel, ...extra });
  E("tiempo", { fijar: { dia: 1, hora: 9 } });
  fijarAccionesDelTurno(null);
  return { P, E, p: P.personajes[nombre] };
}
const sube = (p: any, nivel: number) => { p.nivel = nivel; ajustarMaestriaHechicero(p); };
const inv = (E: any, o: object) => E("inventar_hechizo", { quien: "Mag", nombre: "Lengua de brasa", circulo: 3, efecto: "Un látigo de brasas azota a un objetivo a 12 m y le deja la piel humeante", cita: "Mag pide inventar un hechizo", ...o });
const fijos20 = () => iniciarRegistroDados(Array.from({ length: 60 }, () => ({ caras: 20, valor: 20 })));

// ---- niveles reales de los rangos
t(nvl(5) === 7 && nvl(9) === 11, "maestro = nivel real 7 y archimago = nivel real 11 (nvl(5) y nvl(9))", `${nvl(5)} ${nvl(9)}`);
{ const { p } = mesa(7); t(p.magia.maestria === "maestro", "un Hechicero de nivel 7 es maestro"); const { p: q } = mesa(11); t(q.magia.maestria === "archimago", "uno de nivel 11 es archimago"); const { p: r } = mesa(6); t(r.magia.maestria === "adepto", "uno de nivel 6 sigue de adepto"); }

// ---- A) inventar: rango y círculos
{ const { E, p } = mesa(6);
  let r = inv(E, { circulo: 1 });
  t(!!r.error && /maestro/.test(txt(r)) && !p.magia.inventados?.length, "adepto (nivel 6): no inventa", txt(r).slice(0, 150)); }
{ const { E, p } = mesa(7);
  let r = inv(E, { circulo: 4, dano: "4d8", tipo_dano: "fuego" });
  t(!!r.error && /hasta el círculo 3/.test(txt(r)) && !p.magia.inventados?.length, "maestro: el círculo 4 se rechaza (rango, máximo 3)", txt(r).slice(0, 150));
  r = inv(E, { circulo: 5 });
  t(!!r.error, "maestro: el círculo 5 se rechaza", txt(r).slice(0, 100));
  r = inv(E, { circulo: 3, dano: "8d6", tipo_dano: "fuego", salvacion: "DES", estado: "quemado", duracion: 3 });
  const h = p.magia.inventados?.[0];
  t(!r.error && h?.nombre === "Lengua de brasa" && h.circulo === 3 && h.dados === "8d6" && h.tipo_dano === "fuego" && h.estado === "quemado" && h.inventado === true, "maestro: inventa uno de círculo 3 (el máximo de su rango)", txt(r).slice(0, 200));
  t(p.magia.hechizos.includes("Lengua de brasa"), "queda en el grimorio (magia.hechizos)");
  t(h.escuela === "elemental" && h.tema === "fuego", "es de su primer tipo (fuego)");
  r = inv(E, { nombre: "Otro fuego", circulo: 1 });
  t(!!r.error && /archimago/.test(txt(r)) && p.magia.inventados.length === 1, "maestro: solo una invención; la segunda llega en archimago", txt(r).slice(0, 150));
  sube(p, 11);
  r = inv(E, { nombre: "Pilar de brasa", circulo: 4, dano: "10d8", tipo_dano: "fuego", salvacion: "DES" });
  t(!r.error && p.magia.inventados.length === 2 && p.magia.inventados[1].circulo === 4, "archimago: la segunda, de círculo 4", txt(r).slice(0, 200));
  r = inv(E, { nombre: "Tercera llama", circulo: 1 });
  t(!!r.error && /ya inventó sus 2/.test(txt(r)) && p.magia.inventados.length === 2, "máximo 2 invenciones por personaje", txt(r).slice(0, 150));
  sube(p, 15);
  r = inv(E, { nombre: "Cuarta llama", circulo: 0 });
  t(!!r.error && p.magia.inventados.length === 2, "ni siquiera ascendido pasa de 2");
}
{ const { E, p } = mesa(11);
  const r = inv(E, { circulo: 4, dano: "10d8", tipo_dano: "fuego" });
  t(!r.error && p.magia.inventados.length === 1, "archimago que aún no inventó nada: puede inventar de círculo 4", txt(r).slice(0, 120));
  const q = inv(E, { nombre: "Chispa fría", circulo: 0, dano: "1d6", tipo_dano: "frío" });
  t(!q.error && p.magia.inventados.length === 2, "el círculo 0 también vale (truco)", txt(q).slice(0, 120));
}
{ const { E } = mesa(11);
  const s = inv(E, { nombre: "X", circulo: 2 });
  t(!!s.error && /3-40 letras/.test(txt(s)), "nombre de una letra: error", txt(s).slice(0, 100));
}

// ---- solo el PRIMER tipo
{ const { E, p } = mesa(11, { tipos_magia: ["hielo"] });
  E("aprender_tipo", { quien: "Mag", tipo: "fuego" });
  t(p.magia.tipos.join() === "hielo,fuego", "domina hielo (primero) y fuego (segundo)", p.magia.tipos.join());
  const r = inv(E, { nombre: "Cárcel blanca", circulo: 3, dano: "8d6", tipo_dano: "frío" });
  const h = p.magia.inventados?.[0];
  t(!r.error && h?.tema === "hielo" && h.escuela === "elemental", "el hechizo es del PRIMER tipo (hielo), no del segundo", txt(r).slice(0, 120));
}
{ const { E, p } = mesa(11, { tipos_magia: ["proteccion"] });
  const r = inv(E, { nombre: "Coraza de ceniza", circulo: 2, efecto: "Una coraza invisible endurece el aire en torno a un aliado durante 1 minuto" });
  t(!r.error && p.magia.inventados?.[0].escuela === "proteccion", "primer tipo de otra escuela (protección)", txt(r).slice(0, 100));
}
// no domina el tipo: no hay forma de pedir uno ajeno (la herramienta no tiene parámetro «tipo»)
t(!/"tipo"/.test(JSON.stringify((await import("../../src/herramientas.ts")).herramientas.find((h) => h.name === "inventar_hechizo")!.input_schema)), "inventar_hechizo no admite elegir un tipo que no domina (no hay parámetro tipo)");
{ const { E, P } = mesa(7);
  P.personajes.Mag.magia.tipos = [];
  const r = inv(E, { circulo: 1 });
  t(!!r.error && /primer tipo/.test(txt(r)), "sin primer tipo de magia: no inventa", txt(r).slice(0, 100)); }
{ const { P, E } = mesa(7); E("guardar_personaje", { ...base, nombre: "Ana", jugador: "Ana", clase: "Mercenario del Cuervo", tipos_magia: undefined, linaje: undefined, don_arcano: false });
  const r = E("inventar_hechizo", { quien: "Ana", nombre: "Truco", circulo: 1, efecto: "Un truco cualquiera de un guerrero sin magia", cita: "Ana intenta inventar un hechizo" });
  t(!!r.error && /no es un Hechicero/.test(txt(r)), "un no Hechicero no inventa", txt(r).slice(0, 100)); }

// ---- cita
{ const { E, p } = mesa(7);
  fijarAccionesDelTurno(["Mag: Quiero inventar un hechizo nuevo, un látigo de brasas"]);
  let r = E("inventar_hechizo", { quien: "Mag", nombre: "Lengua de brasa", circulo: 2, efecto: "Un látigo de brasas azota a un objetivo y le deja la piel humeante" });
  t(!!r.error && !p.magia.inventados?.length, "sin cita: error de esquema y no se guarda", txt(r).slice(0, 120));
  r = inv(E, { circulo: 2, cita: "Mag escribe algo que no dijo nadie" });
  t(!!r.error && /No inventes hechizos por tu cuenta/.test(txt(r)) && /Quiero inventar un hechizo nuevo/.test(txt(r)) && !p.magia.inventados?.length, "cita que no es literal: error con las acciones del turno", txt(r).slice(0, 160));
  r = inv(E, { circulo: 2, cita: "inventar un hechizo nuevo, un látigo" });
  t(!r.error && p.magia.inventados?.length === 1, "cita literal: se inventa", txt(r).slice(0, 120));
  fijarAccionesDelTurno(null);
}
{ const { E } = mesa(7);
  const r = E("inventar_hechizo", { quien: "Mag", nombre: "Lengua de brasa", circulo: 2, efecto: "Un látigo de brasas azota a un objetivo y le deja la piel humeante" });
  t(!!r.error, "la cita es obligatoria siempre (campo requerido del esquema)", txt(r).slice(0, 100)); }

// ---- tabla de daño por círculo
{ const casos: [number, string, boolean, string][] = [
    [0, "1d6", true, ""], [0, "2d6", false, "1d6"], [1, "2d10", true, ""], [1, "3d10", false, "2d10"], [1, "3d6", true, ""],
    [2, "4d8", true, ""], [2, "5d8", false, "4d8"], [2, "3d12", false, "4d8"], [3, "8d6", true, ""], [3, "9d6", false, "8d6"], [3, "5d10", true, ""], [3, "6d10", false, "8d6"],
    [4, "10d8", true, ""], [4, "11d8", false, "10d8"], [4, "20d12", false, "10d8"]];
  for (const [c, d, bien, max] of casos) {
    const { E, p } = mesa(11);
    const r = inv(E, { nombre: "Prueba ardiente", circulo: c, dano: d, tipo_dano: "fuego" });
    t(bien ? !r.error && p.magia.inventados?.[0]?.dados === d : !!r.error && new RegExp(`máximo es ${max}`).test(txt(r)) && !p.magia.inventados?.length, `daño en círculo ${c}: ${d} ${bien ? "pasa" : `se rechaza con el máximo ${max}`}`, txt(r).slice(0, 140));
  }
  let { E, p } = mesa(11);
  let r = inv(E, { circulo: 3, dano: "8d6" });
  t(!!r.error && /tipo_dano/.test(txt(r)), "dano sin tipo_dano: error", txt(r).slice(0, 100));
  r = inv(E, { circulo: 3, dano: "8d6", tipo_dano: "mágico" });
  t(!!r.error && /tipo_dano/.test(txt(r)), "tipo_dano «mágico» no es un tipo de daño", txt(r).slice(0, 100));
  r = inv(E, { circulo: 3, dano: "8d6", tipo_dano: "Hielo" });
  t(!r.error && p.magia.inventados[0].tipo_dano === "frío", "el tipo de daño se normaliza con el catálogo de danos.ts (Hielo → frío)", String(p.magia.inventados?.[0]?.tipo_dano));
  ({ E, p } = mesa(11));
  r = inv(E, { circulo: 3, tipo_dano: "fuego" });
  t(!!r.error, "tipo_dano sin dano: error", txt(r).slice(0, 100));
  r = inv(E, { circulo: 3, dano: "ocho dados", tipo_dano: "fuego" });
  t(!!r.error, "dano que no es NdM: error", txt(r).slice(0, 100));
  r = inv(E, { circulo: 3, efecto: "Un látigo de brasas que hace 12d6 de daño a todos los que alcanza" });
  t(!!r.error && /dados en el efecto/.test(txt(r)), "dados escondidos en el texto del efecto: error", txt(r).slice(0, 100));
  r = inv(E, { circulo: 3, efecto: "Un látigo de brasas que mata en el acto a quien toque" });
  t(!!r.error && /círculo 5/.test(txt(r)), "efecto de muerte: error", txt(r).slice(0, 100));
  r = inv(E, { circulo: 3, efecto: "Corto" });
  t(!!r.error, "efecto demasiado corto: error");
  r = inv(E, { circulo: 3, efecto: "x".repeat(241) });
  t(!!r.error, "efecto de más de 240 caracteres: error");
  r = inv(E, { circulo: 3, salvacion: "SUERTE" });
  t(!!r.error, "salvación inválida: error de esquema");
}
// ---- estados y duraciones
{ const caso = (c: number, estado: string, dur: number | undefined, salv: string | undefined, bien: boolean, re: RegExp | null = null) => {
    const { E, p } = mesa(11);
    const r = inv(E, { circulo: c, estado, ...(dur !== undefined ? { duracion: dur } : {}), ...(salv ? { salvacion: salv } : {}) });
    t(bien ? !r.error && p.magia.inventados?.[0]?.estado === estado.toLowerCase() : !!r.error && (!re || re.test(txt(r))) && !p.magia.inventados?.length, `estado ${estado} en círculo ${c}${dur ? `, ${dur} asaltos` : ""}${salv ? "" : ", sin salvación"}: ${bien ? "pasa" : "se rechaza"}`, txt(r).slice(0, 150));
  };
  caso(1, "cegado", 3, "CON", true); caso(1, "cegado", 4, "CON", false, /como mucho 3/); caso(2, "cegado", 5, "CON", true); caso(3, "cegado", 10, "CON", true); caso(3, "cegado", 11, "CON", false);
  caso(2, "retenido", 3, "FUE", true); caso(2, "retenido", 4, "FUE", false, /como mucho 3/); caso(1, "retenido", 1, "FUE", false, /círculo 2 o más/);
  caso(3, "aturdido", 3, "CON", true); caso(3, "aturdido", 4, "CON", false, /como mucho 3/); caso(4, "aturdido", 5, "CON", true); caso(2, "aturdido", 1, "CON", false, /círculo 3 o más/);
  caso(4, "paralizado", 5, "CON", true); caso(4, "paralizado", 6, "CON", false);
  caso(3, "petrificado", 1, "CON", false, /no se puede inventar/); caso(4, "inconsciente", 1, "CON", false); caso(4, "dormido", 1, "CON", false);
  caso(3, "cegado", 3, undefined, false, /exige salvacion/);
  caso(3, "Aturdido", undefined, "CON", true);
  const { E, p } = mesa(11); const r = inv(E, { circulo: 3, estado: "aturdido", salvacion: "CON" });
  t(!r.error && p.magia.inventados[0].duracion === 3, "sin duración: se guarda el máximo del círculo (3 asaltos)", String(p.magia.inventados?.[0]?.duracion));
  const q = inv(E, { circulo: 3, duracion: 2 }); t(!!q.error, "duración sin estado: error (o sobra invención)");
}

// ---- nombre único
{ const { E, p } = mesa(11);
  let r = inv(E, { nombre: "Bola de fuego", circulo: 3 });
  t(!!r.error && /catálogo/.test(txt(r)), "el nombre no puede chocar con el catálogo (Bola de fuego)", txt(r).slice(0, 100));
  r = inv(E, { nombre: "rayo", circulo: 1 });
  t(!!r.error && /catálogo/.test(txt(r)), "ni con parte de un nombre del catálogo (rayo)", txt(r).slice(0, 100));
  r = inv(E, { nombre: "L3ngua", circulo: 1 });
  t(!!r.error && /letras/.test(txt(r)), "nombre con cifras: error");
  r = inv(E, { nombre: "Lengua de brasa" });
  t(!r.error, "un nombre nuevo sí pasa");
  r = inv(E, { nombre: "LENGUA DE BRASA", circulo: 1 });
  t(!!r.error && /único/.test(txt(r)) && p.magia.inventados.length === 1, "nombre repetido (otras mayúsculas): error", txt(r).slice(0, 100));
  r = inv(E, { nombre: "Léngua dé brasa", circulo: 1 });
  t(!!r.error && /único/.test(txt(r)), "nombre repetido (con tildes distintas): error", txt(r).slice(0, 100));
}
{ const { P, E } = mesa(11);
  E("guardar_personaje", { ...base, nombre: "Zen", jugador: "Zen", nivel: 11, tipos_magia: ["hielo"] });
  inv(E, {});
  const r = E("inventar_hechizo", { quien: "Zen", nombre: "Lengua de brasa", circulo: 1, efecto: "Un hechizo parecido de otro hechicero distinto", cita: "Zen quiere inventar" });
  t(!!r.error && /único/.test(txt(r)) && !(P.personajes.Zen.magia.inventados?.length), "el nombre es único en toda la partida (otro Hechicero no lo repite)", txt(r).slice(0, 100)); }

// ---- guardado permanente: exportar/importar, ficha y estado del DM
{ const { P, E, p } = mesa(11);
  inv(E, { circulo: 3, dano: "8d6", tipo_dano: "fuego", salvacion: "DES", estado: "quemado", duracion: 3 });
  const copia = JSON.parse(JSON.stringify(P)); normalizarPartida(copia);
  const h = copia.personajes.Mag.magia.inventados?.[0];
  t(h?.nombre === "Lengua de brasa" && h.dados === "8d6" && h.estado === "quemado" && copia.personajes.Mag.magia.hechizos.includes("Lengua de brasa"), "se guarda y persiste tras exportar/importar la partida");
  t(/Hechizos inventados \(1\/2\): Lengua de brasa \(círculo 3\)/.test(fichaTexto(p)), "aparece en su ficha", fichaTexto(p).split("\n").filter((l) => /inventad/.test(l)).join("|"));
  t(/Lengua de brasa/.test(estadoParaDM(P)), "aparece en el estado del DM");
  ajustarMaestriaHechicero(p); sube(p, 7); sube(p, 11);
  t(p.magia.inventados.length === 1, "bajar y subir el nivel no borra lo inventado (permanente)");
  const r = E("comprender_magia", { quien: "Mag", hechizo: "Lengua de brasa" });
  t(!r.error && /Ya lo sabe lanzar/.test(txt(r)), "comprender_magia lo reconoce como suyo", txt(r).slice(0, 160));
}

// ---- lanzar el hechizo inventado y su coste
{ const { E, p } = mesa(7);
  inv(E, { circulo: 3, dano: "8d6", tipo_dano: "fuego", salvacion: "DES", estado: "quemado", duracion: 3 });
  fijos20();
  const r = E("lanzar_hechizo", { lanzador: "Mag", hechizo: "Lengua de brasa" });
  t(!r.error && /ÉXITO/.test(txt(r)) && /Tirada del hechizo/.test(txt(r)) && /de fuego/.test(txt(r)) && /Salvación|salvación de DES/.test(txt(r)), "se lanza con lanzar_hechizo: tirada, tipo de daño y salvación", txt(r).slice(0, 400));
  t(/queda quemado hasta 3 asalto/.test(txt(r)), "avisa del estado y su duración");
  t(!/improvisado/.test(txt(r)), "lo conoce: no es improvisado (sin −2)");
  t(p.magia.calor === 3, "cuesta calor como un hechizo normal de círculo 3 (3)", `calor ${p.magia.calor}`);
  liberarDados();
}
{ const { E, p } = mesa(7);
  inv(E, { nombre: "Lengua tenue", circulo: 2, dano: "4d8", tipo_dano: "fuego" });
  fijos20(); E("lanzar_hechizo", { lanzador: "Mag", hechizo: "lengua tenue" });
  t(p.magia.calor === 1, "círculo 2 en maestro: un círculo por debajo de su máximo, mitad de coste (1 de calor, mismas reglas que el catálogo)", `calor ${p.magia.calor}`);
  liberarDados();
}
{ const { E, p } = mesa(11);
  inv(E, { nombre: "Lengua menor", circulo: 1, dano: "2d10", tipo_dano: "fuego" });
  fijos20(); E("lanzar_hechizo", { lanzador: "Mag", hechizo: "Lengua menor" });
  t(p.magia.calor === 0, "círculo 1 en archimago: dos por debajo, gratis (dominio de lo menor)", `calor ${p.magia.calor}`);
  liberarDados();
}
{ const { E, p } = mesa(7, { tipos_magia: ["proteccion"] });
  inv(E, { nombre: "Coraza de ceniza", circulo: 3, efecto: "Una coraza invisible endurece el aire en torno a un aliado durante 1 minuto" });
  fijos20(); const r = E("lanzar_hechizo", { lanzador: "Mag", hechizo: "Coraza de ceniza" });
  t(!r.error && p.magia.aliento === 3 && p.magia.calor === 0, "de protección: cuesta aliento (3), no calor", `aliento ${p.magia.aliento} calor ${p.magia.calor}`);
  liberarDados();
}
{ const { E } = mesa(7);
  const r = E("lanzar_hechizo", { lanzador: "Mag", hechizo: "Lengua de brasa" });
  t(!!r.error, "sin inventarlo, el hechizo no existe", txt(r).slice(0, 80));
  inv(E, { circulo: 3 });
  const s = E("lanzar_hechizo", { lanzador: "Mag", hechizo: "Bola de fuego" });
  t(!s.error || /Bola de fuego/.test(txt(s)), "el catálogo sigue funcionando junto a lo inventado");
}

// ---- B) aprender_tipo sin maestro: 8 horas de reloj y cita
const seg = (P: any) => P.reloj.segundos;
{ const { P, E, p } = mesa(7);
  t(/Capítulos por estudiar/.test(fichaTexto(p)) && /hielo/.test(fichaTexto(p).split("Capítulos por estudiar")[1] ?? "") && /magia negra, sin licencia: sombra, necromancia/.test(fichaTexto(p)), "nivel 7 con un tipo: el grimorio lista los capítulos por estudiar (con la magia negra aparte)", fichaTexto(p).split("\n").filter((l) => /Capítulos/.test(l)).join("|"));
  t(!/fuego/.test((fichaTexto(p).split("Capítulos por estudiar")[1] ?? "").split("\n")[0]), "no lista el tipo que ya domina (fuego)");
  t(/Capítulos por estudiar/.test(estadoParaDM(P)), "el estado del DM también lista los capítulos");
  const antes = seg(P);
  fijarAccionesDelTurno(["Mag: Me encierro a estudiar el capítulo de hielo del grimorio"]);
  let r = E("aprender_tipo", { quien: "Mag", tipo: "hielo" });
  t(!!r.error && /No avances el reloj por tu cuenta/.test(txt(r)) && seg(P) === antes && p.magia.tipos.length === 1, "sin cita: error, ni reloj ni tipo cambian", txt(r).slice(0, 140));
  r = E("aprender_tipo", { quien: "Mag", tipo: "hielo", cita: "algo que nadie dijo" });
  t(!!r.error && seg(P) === antes && p.magia.tipos.length === 1, "cita falsa: error, nada cambia");
  r = E("aprender_tipo", { quien: "Mag", tipo: "hielo", cita: "encierro a estudiar el capítulo de hielo" });
  t(!r.error && p.magia.tipos.join() === "fuego,hielo", "con cita: estudia el segundo tipo (sin maestro)", txt(r).slice(0, 200));
  t(seg(P) === antes + 8 * 3600, "el reloj avanza exactamente 8 horas", String(seg(P) - antes));
  t(/8 horas/.test(txt(r)) && /comer y beber corren/.test(txt(r)), "el texto dice las 8 horas y recuerda el sustento");
  t(p.magia.licencias?.includes("hielo") && /licencia de la Inquisición/.test(txt(r)), "hielo, licenciado: la escuela le da su licencia (sabor)");
  t(p.magia.hechizos.includes("Escarcha") && p.magia.hechizos.includes("Lanza de hielo"), "el grimorio gana los hechizos del tipo nuevo");
  t(!/Capítulos por estudiar/.test(fichaTexto(p)), "sin hueco, ya no hay capítulos pendientes en la ficha");
  r = E("aprender_tipo", { quien: "Mag", tipo: "hielo", cita: "encierro a estudiar el capítulo de hielo" });
  t(!!r.error && /ya domina/.test(txt(r)) && seg(P) === antes + 8 * 3600, "un tipo que ya domina no se estudia otra vez (ni gasta reloj)", txt(r).slice(0, 100));
  r = E("aprender_tipo", { quien: "Mag", tipo: "luz", cita: "encierro a estudiar el capítulo de hielo" });
  t(!!r.error && /no tiene hueco/.test(txt(r)) && p.magia.tipos.length === 2 && seg(P) === antes + 8 * 3600, "sin hueco de tipo (nivel 7: dos): rechazo y el reloj no se mueve", txt(r).slice(0, 160));
  fijarAccionesDelTurno(null);
}
{ const { P, E, p } = mesa(6);
  t(!/Capítulos por estudiar/.test(fichaTexto(p)), "nivel 6 (un solo hueco, ya ocupado): no hay capítulos pendientes");
  const antes = seg(P);
  const r = E("aprender_tipo", { quien: "Mag", tipo: "hielo" });
  t(!!r.error && /nivel 7/.test(txt(r)) && seg(P) === antes && p.magia.tipos.length === 1, "nivel 6: el segundo tipo aún no llega (rechazo, sin reloj)", txt(r).slice(0, 140));
  sube(p, 7);
  t(/Capítulos por estudiar/.test(fichaTexto(p)), "al subir al nivel 7 aparece el capítulo en el grimorio");
}
{ const { P, E, p } = mesa(7);
  const antes = seg(P);
  const r = E("aprender_tipo", { quien: "Mag", tipo: "sombra", maestro: "una bruja del páramo" });
  t(!r.error && /ignora/.test(txt(r)) && p.magia.tipos.includes("sombra") && seg(P) === antes + 8 * 3600, "llamada antigua con «maestro» y sin cita (sin contexto de turno): funciona, avisa de que se ignora y gasta 8 h", txt(r).slice(0, 220));
  t(/magia negra/.test(txt(r)) && !(p.magia.licencias ?? []).includes("sombra"), "la magia negra no tiene licencia (aviso, no requisito)");
}
{ const { P, E, p } = mesa(11);
  const antes = seg(P);
  t(/Capítulos por estudiar \(hueco de tipo 1\/3/.test(fichaTexto(p)), "nivel 11 con un tipo: hueco 1/3", fichaTexto(p).split("\n").filter((l) => /Capítulos/.test(l)).join("|").slice(0, 120));
  E("aprender_tipo", { quien: "Mag", tipo: "rayo" });
  t(p.magia.tipos.length === 2 && /Capítulos por estudiar \(hueco de tipo 2\/3/.test(fichaTexto(p)), "el segundo deja el tercer capítulo pendiente", fichaTexto(p).split("\n").filter((l) => /Capítulos/.test(l)).join("|").slice(0, 120));
  fijarAccionesDelTurno(["Mag: Estudio el tercer capítulo, el de viento"]);
  const r = E("aprender_tipo", { quien: "Mag", tipo: "viento", cita: "Estudio el tercer capítulo" });
  t(!r.error && p.magia.tipos.join() === "fuego,rayo,viento" && seg(P) === antes + 16 * 3600, "el tercer tipo también sin maestro (otras 8 h: 16 h en total)", txt(r).slice(0, 160));
  fijarAccionesDelTurno(null);
  t(!/Capítulos por estudiar/.test(fichaTexto(p)), "con tres tipos no quedan capítulos");
  const s = E("aprender_tipo", { quien: "Mag", tipo: "luz" });
  t(!!s.error && /no tiene hueco/.test(txt(s)) && p.magia.tipos.length === 3 && seg(P) === antes + 16 * 3600, "un cuarto tipo: rechazo");
}
{ const { P, E, p } = mesa(7, { don_arcano: "magico" });
  const antes = seg(P);
  fijarAccionesDelTurno(["Mag: Descanso un rato"]);
  const r = E("aprender_tipo", { quien: "Mag", tipo: "hielo" });
  t(!r.error && /ya domina todos los tipos/.test(txt(r)) && seg(P) === antes, "el don arcano ya los domina todos: ni cita ni reloj", txt(r).slice(0, 120));
  t(!/Capítulos por estudiar/.test(fichaTexto(p)), "el del don no tiene capítulos pendientes");
  fijarAccionesDelTurno(null);
}
{ const { P, E, p } = mesa(7, { dote: "Discípulo de escuela", atributos: { fue: 8, des: 14, con: 14, int: 15, sab: 10, car: 10 } });
  p.dotes = [...(p.dotes ?? []), "discipulo_de_escuela"];
  t(tiposMax(6, false, 1) === 2 && tiposMax(7, false, 1) === 3, "tiposMax con Discípulo de escuela suma un hueco");
  const hecho = (p.dotes ?? []).some((d: any) => (typeof d === "string" ? d : d.id) === "discipulo_de_escuela");
  E("aprender_tipo", { quien: "Mag", tipo: "rayo" }); const r = E("aprender_tipo", { quien: "Mag", tipo: "luz" });
  t(hecho && !r.error && p.magia.tipos.length === 3 && !/Capítulos/.test(fichaTexto(p)), "con Discípulo de escuela, el nivel 7 tiene hueco para un tercer tipo", txt(r).slice(0, 140)); void P;
}

// ---- partida antigua intacta
{ const { P, E, p } = mesa(7);
  const vieja = JSON.parse(JSON.stringify(P)); delete vieja.personajes.Mag.magia.inventados; normalizarPartida(vieja);
  const q = vieja.personajes.Mag;
  t(q.magia.inventados === undefined && !/inventados/.test(fichaTexto(q)), "partida antigua: sin inventados, la ficha no cambia");
  const ficha = fichaTexto(p).split("\n").filter((l) => !/Capítulos/.test(l)).join("\n");
  t(fichaTexto(q).split("\n").filter((l) => !/Capítulos/.test(l)).join("\n") === ficha, "la ficha de un Hechicero sin invenciones es idéntica salvo los capítulos pendientes");
  const E2 = (n: string, d: object): any => ejecutar(n, d, vieja);
  fijos20(); const r = E2("lanzar_hechizo", { lanzador: "Mag", hechizo: "Bola de fuego" });
  t(!r.error && /ÉXITO/.test(txt(r)) && q.magia.calor === 3, "partida antigua: lanzar un hechizo del catálogo igual que antes", txt(r).slice(0, 120));
  liberarDados();
  void E;
}

// ---- documentación para el DM y tamaño del prompt
{ const reglas = consultarReglas("magia");
  t(/inventar_hechizo/.test(reglas) && /1d6/.test(reglas) && /2d10/.test(reglas) && /4d8/.test(reglas) && /8d6/.test(reglas) && /10d8/.test(reglas) && /Capítulos por estudiar/.test(reglas) && /sin maestro/.test(reglas), "consultar_reglas magia describe la invención, la tabla por círculo y el estudio sin maestro");
  t(/- inventar_hechizo\(/.test(catalogoCompacto()) && /- inventar_hechizo\(/.test(catalogoCompacto(["Mercenario del Cuervo"])), "el catálogo compacto anuncia la herramienta (con y sin Hechicero en la mesa)");
  t(!sistemaWeb().includes("inventar_hechizo(") && !sistemaWeb().includes("## Acciones del motor"), "la firma de la herramienta no va en sistemaWeb (solo una alusión en la regla del Hechicero)");
  const s = sistemaWeb();
  t(s.length <= 67600, "prompt fijo ≤ 67.600", String(s.length));
  t(!/con un maestro o una escuela/.test(s) && /sin maestro/.test(s), "la regla fija ya no pide maestro");
}
// ---- no se inventa un hechizo en pleno combate (como estudiar un tipo: es trabajo de grimorio)
{ const { P, E, p } = mesa(7);
  E("iniciativa", { participantes: ["Mag"], pnj: [{ nombre: "Orco", bono_ataque: 4, ca: 12, pv: 20 }] });
  t(!!P.combate, "hay un combate en curso");
  let r = inv(E, { circulo: 1 });
  t(!!r.error && /pleno combate/.test(txt(r)) && !p.magia.inventados?.length && !p.magia.hechizos.includes("Lengua de brasa"), "inventar_hechizo en combate: se rechaza y no se toca el grimorio", txt(r).slice(0, 150));
  E("terminar_combate", {});
  r = inv(E, { circulo: 1 });
  t(!r.error && p.magia.inventados?.length === 1, "acabado el combate, sí se inventa (la invención no se gastó)", txt(r).slice(0, 150)); }

console.log(`${ok} ok, ${mal} fallas`);
