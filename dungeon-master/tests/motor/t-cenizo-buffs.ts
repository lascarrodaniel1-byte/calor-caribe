// Cenizo (docs/BALANCE.md §25.3; propuesta a confirmar): Corazón de brasa (inmune a «quemado»), Ojos de brasa (visión en la oscuridad 18 m; humo y ceniza no lo ciegan),
// Chispa divina (Llama sagrada radiante que escala en nvl(5), nvl(9) y nvl(13) y deja «quemado» solo con un fallo grave) y Brasa interior ampliada (1 por descanso corto además del largo).
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { aplicarDanoAPersonaje, rasgosAutomaticos, razaParaElDM } from "../../src/rasgos.ts";
import { recursosDe } from "../../src/recursos.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { ayuda } from "../../src/ayuda.ts";
import { normalizarTipo } from "../../src/danos.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { dadosLlama, USO_BRASA_CORTA } from "../../src/razas_buffs.ts";
import { nvl } from "../../src/niveles.ts";
import { RAZAS } from "../../src/mundo.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const dado = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));
const fijar = (...grupos: { caras: number; valor: number }[][]) => iniciarRegistroDados(grupos.flat());
const lanza = (f: () => any): string => { try { const r = f(); return r?.error ? "ERROR: " + txt(r) : txt(r); } catch (e) { return "ERROR: " + (e as Error).message; } };
const CEN = "Cenizo";
const ATRS = { fue: 12, des: 14, con: 14, int: 10, sab: 16, car: 10 }; // SAB +3, competencia +2 (nivel 3) → CD 13
function mk(o: { nivel?: number; combate?: boolean } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Cin", jugador: "Ana", raza: CEN, clase: "Mercenario del Cuervo", nivel: o.nivel ?? 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"] });
  E("guardar_personaje", { don_arcano: false, nombre: "Hugo", jugador: "Hugo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: ["Espada larga"], dote: "Terco" });
  E("aparecer_criatura", { nombre: "Lobo de Ceniza" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 500;
  if (o.combate !== false) E("iniciativa", { participantes: ["Cin", "Hugo", j.nombre] });
  return { p, E, j, c: () => p.personajes.Cin as any, h: () => p.personajes.Hugo as any };
}

// ---- 1. Corazón de brasa: inmune a «quemado»
{
  const m = mk();
  const a = lanza(() => m.E("condicion", { objetivo: "Cin", accion: "aplicar", condicion: "quemado" }));
  t(/INMUNE a «quemado»/.test(a) && !m.c().condiciones.some((x: string) => /quemad/.test(x)), "aplicar «quemado» a un Cenizo se rechaza con aviso", a.slice(0, 90));
  const h = lanza(() => m.E("condicion", { objetivo: "Hugo", accion: "aplicar", condicion: "quemado" }));
  t(m.h().condiciones.some((x: string) => /quemad/.test(x)) && !/INMUNE/.test(h), "a otro personaje sí se le aplica");
  // un golpe de fuego de una criatura: daño a la mitad y ningún estado
  fijar(dado(20, 10, 10, 1));
  const r = lanza(() => m.E("modificar_personaje", { nombre: "Cin", pv_cambio: -10, tipo_dano: "fuego" })); liberarDados();
  t(m.c().pv === 35 && !m.c().condiciones.some((x: string) => /quemad/.test(x)) && /inmune|INMUNE/.test(r), "el daño de fuego sigue a la mitad y no deja estado (con aviso)", `${m.c().pv} ${r.slice(0, 120)}`);
  t(aplicarDanoAPersonaje(m.c(), 10, normalizarTipo("fuego")).final === 5, "resistencia al fuego conservada");
}

// ---- 2. Ojos de brasa
{
  const m = mk();
  t(/humo|ceniza/.test(razaParaElDM(m.c()).join(" ")) && /Ojos de brasa/.test(RAZAS.find((r) => r.nombre === CEN)!.rasgos.join("|")), "el DM los narra (descripción y lista del DM)");
  const a = lanza(() => m.E("condicion", { objetivo: "Cin", accion: "aplicar", condicion: "cegado por el humo", nota: "ceniza espesa" }));
  t(/Ojos de brasa/.test(a) && !m.c().condiciones.some((x: string) => /cegad/.test(x)), "una ceguera por humo o ceniza no se aplica al Cenizo", a.slice(0, 100));
  const b = lanza(() => m.E("condicion", { objetivo: "Cin", accion: "aplicar", condicion: "cegado", nota: "destello de luz" }));
  t(m.c().condiciones.some((x: string) => /cegad/.test(x)) && !/Ojos de brasa/.test(b), "otra ceguera sí se aplica");
  m.E("condicion", { objetivo: "Hugo", accion: "aplicar", condicion: "cegado por el humo" });
  t(m.h().condiciones.some((x: string) => /cegad/.test(x)), "a un humano el humo sí lo ciega");
}

// ---- 3. Chispa divina: Llama sagrada escalada, radiante y quemado con fallo grave
{
  t(dadosLlama(1) === 1 && dadosLlama(nvl(5) - 1) === 1 && dadosLlama(nvl(5)) === 2 && dadosLlama(nvl(9)) === 3 && dadosLlama(nvl(13)) === 4, "dados: 1, +1 en nvl(5), nvl(9) y nvl(13)", `${nvl(5)}/${nvl(9)}/${nvl(13)}`);
  const llama = (nivel: number, d20: number[], d8: number[]) => { const m = mk({ nivel }); fijar(dado(20, ...d20), dado(8, ...d8)); const r = lanza(() => m.E("atacar", { atacante: "Cin", objetivo: m.j.nombre, arma: "Llama sagrada", ca: 10 })); liberarDados(); return { m, r }; };
  const l1 = llama(3, [15, 10, 20], [4]);
  t(/Daño: 1d8/.test(l1.r) && /radiante/.test(l1.r + JSON.stringify(l1.m.j.condiciones)) || /Daño: 1d8/.test(l1.r), "nivel 3: 1d8", (/Daño:[^\n]*/.exec(l1.r) || [""])[0]);
  t(/Daño: 2d8/.test(llama(nvl(5), [15, 10, 20], [4, 4]).r), "nivel nvl(5): 2d8");
  t(/Daño: 3d8/.test(llama(nvl(9), [15, 10, 20], [4, 4, 4]).r), "nivel nvl(9): 3d8");
  t(/Daño: 4d8/.test(llama(nvl(13), [15, 10, 20], [4, 4, 4, 4]).r), "nivel nvl(13): 4d8");
  t(!/La armadura aguanta|Sin tipo de daño/.test(l1.r), "es daño radiante (no pide tipo y no lo frena la armadura)");
  // salvación de DES (CD 8 + 2 + 3 = 13): fallo grave → quemado; fallo normal → nada (y nunca «cegado»)
  const grave = llama(3, [15, 10, 2], [4]);
  t(grave.m.j.condiciones.some((x: string) => /quemad/.test(x)) && !grave.m.j.condiciones.some((x: string) => /cegad/.test(x)), "fallo grave de la salvación: «quemado» (y no «cegado»)", grave.m.j.condiciones.join("|"));
  const normal = llama(3, [15, 10, 9], [4]);
  t(!normal.m.j.condiciones.some((x: string) => /quemad|cegad/.test(x)) && /resiste a medias/.test(normal.r), "fallo normal: ningún estado", normal.m.j.condiciones.join("|"));
  const sup = llama(3, [15, 10, 18], [4]);
  t(!sup.m.j.condiciones.length, "salvación superada: nada");
  const crit = llama(3, [20, 10, 9], [4, 4]);
  t(crit.m.j.condiciones.some((x: string) => /quemad/.test(x)), "golpe crítico con fallo normal: cuenta como grave y deja «quemado»", crit.m.j.condiciones.join("|"));
  // un Cenizo atacado con Llama por otro Cenizo: inmune a quemado
  const dos = mk(); dos.E("guardar_personaje", { don_arcano: false, nombre: "Ash", jugador: "Ash", raza: CEN, clase: "Mercenario del Cuervo", nivel: 3, pv_max: 40, ca: 13, atributos: ATRS, inventario: [] });
  dos.E("iniciativa", { participantes: ["Cin", "Ash"], sumar: true });
  fijar(dado(20, 15, 10, 2), dado(8, 4)); const ra = lanza(() => dos.E("atacar", { atacante: "Cin", objetivo: "Ash", arma: "Llama sagrada", ca: 10 })); liberarDados();
  t(!dos.p.personajes.Ash.condiciones.some((x: string) => /quemad/.test(x)), "contra otro Cenizo no deja «quemado»", ra.slice(-120));
}

// ---- 4. Brasa interior ampliada
{
  const m = mk({ combate: false });
  const rec = recursosDe(m.c()).map((x) => x.def.nombre);
  t(rec.includes("Brasa interior") && rec.includes(USO_BRASA_CORTA), "dos usos: largo y corto", rec.join("|"));
  m.E("infligir_herida", { nombre: "Hugo", causa: "menor", tipo: "corte", gravedad: "leve", ubicacion: "brazo derecho" });
  m.E("infligir_herida", { nombre: "Hugo", causa: "menor", tipo: "corte", gravedad: "leve", ubicacion: "brazo izquierdo" });
  m.E("infligir_herida", { nombre: "Hugo", causa: "menor", tipo: "corte", gravedad: "leve", ubicacion: "pierna derecha" });
  const ids = (m.h().heridas as any[]).map((x) => x.id);
  const cau = (id: string) => lanza(() => m.E("tratar_herida", { paciente: "Hugo", herida: id, metodo: "cauterizar", sanador: "Cin", bono_medicina: 2, recursos: [], entorno: "refugio" }));
  const pv0 = m.h().pv;
  const c1 = cau(ids[0]);
  t(!/ERROR/.test(c1) && /Brasa interior/.test(c1) && m.c().gastados?.["Brasa interior"] === 1 && m.h().pv === pv0, "1.º cauterio a un aliado: gasta el de descanso largo, sin daño adicional", c1.slice(0, 100));
  const c2 = cau(ids[1]);
  t(!/ERROR/.test(c2) && m.c().gastados?.[USO_BRASA_CORTA] === 1 && m.h().pv === pv0, "2.º: gasta el de descanso corto, sin daño adicional", c2.slice(0, 100));
  const c3 = cau(ids[2]);
  t(/ERROR|ya gastó/.test(c3) && /1 por descanso largo y 1 por descanso corto/.test(c3), "3.º: sin usos", c3.slice(0, 120));
  m.E("descanso", { tipo: "corto" });
  t(!m.c().gastados?.[USO_BRASA_CORTA] && m.c().gastados?.["Brasa interior"] === 1, "el descanso corto devuelve solo el corto");
  const c4 = cau(ids[2]);
  t(!/ERROR/.test(c4) && /Brasa interior/.test(c4), "tras el descanso corto vuelve a poder cauterizar");
  m.E("descanso", { tipo: "largo" });
  t(!m.c().gastados?.["Brasa interior"] && !m.c().gastados?.[USO_BRASA_CORTA], "el descanso largo los devuelve los dos");
  t(/Brasa interior 1\/1/.test(fichaTexto(m.c())) && /Brasa interior \(corta\) 1\/1/.test(fichaTexto(m.c())), "la ficha enseña los dos usos", (/Usos:[^\n]*/.exec(fichaTexto(m.c())) || [""])[0]);
}

// ---- 5. Ficha, ayuda, partida antigua
{
  const m = mk();
  const auto = rasgosAutomaticos(m.c()).join(" | ");
  t(/Corazón de brasa/.test(auto) && /Chispa divina/.test(auto) && /Brasa interior ampliada/.test(auto), "rasgos automáticos del DM");
  t(/Ojos de brasa/.test(estadoParaDM(m.p)), "el estado del DM trae lo que narra él (Ojos de brasa)");
  t(/Corazón de brasa/.test(ayuda(m.p, "Cin", "raza", CEN).cuerpo.join(" ")), "ayuda de la raza");
  const vieja = JSON.parse(JSON.stringify(m.p)); vieja.personajes.Cin.gastados = { "Brasa interior": 1 }; normalizarPartida(vieja);
  t(recursosDe(vieja.personajes.Cin).find((x) => x.def.nombre === "Brasa interior")!.gastados === 1 && recursosDe(vieja.personajes.Cin).find((x) => x.def.nombre === USO_BRASA_CORTA)!.gastados === 0, "partida antigua: el largo gastado sigue y el corto aparece libre");
}
console.log(`${ok} ok, ${mal} fallas`);
