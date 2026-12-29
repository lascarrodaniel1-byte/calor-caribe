// Las dos zonas nuevas: el Califato zhalsemenida (otro continente, desierto, monopolio de la sal; origen del oficio del Cazador de Brujas) y las
// Islas del norte, Skandia (archipiélago helado de inviernos larguísimos y ataques de wyrms; origen de los Berserkers). Todo el lore, los nombres de
// lugares, las coordenadas, la escala del mapa y los valores son PROPUESTAS a confirmar (docs/MUNDO.md). Cubre: regiones y lugares con coordenadas
// válidas (mapa 1439 × 1536, versión 4 y migración de la 3), viaje por mar, clima propio (estaciones de duración distinta, calor y calima, tormentas de
// arena, invierno larguísimo), encuentros regionales sin romper topes ni las demás regiones, tesoro y sal regional, lore de las clases (sin tocar la
// mecánica), `consultar_reglas` y lugar, partida antigua y el tope del prompt fijo.
import { readFileSync } from "node:fs";
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { ALTO, ANCHO, asegurarLugar, buscarRegion, KM_POR_PIXEL, LUGARES_FIJOS, mapaVacio, migrarMapa, moverGrupo, NOMBRES_REGIONES, REGIONES, rumboEntre, TIPOS_LUGAR, tierraDeRegion, travesia, VERSION_MAPA, VEL_CARRACA_KMH, textoMapa, type EstadoMapa } from "../../src/mapa.ts";
import { TIPOS_NAVE } from "../../src/naves.ts";
import * as C from "../../src/clima.ts";
import { BONUS_REGION, bonusDe, sortearEncuentro, TABLA, topePeligro } from "../../src/encuentros.ts";
import { buscarCriatura } from "../../src/bestiario.ts";
import { generarBotinDe } from "../../src/botin.ts";
import { TESORO } from "../../src/tesoro.ts";
import { AMBIENTACION, CLASES } from "../../src/mundo.ts";
import { REGLAS_CAZADOR } from "../../src/cazador.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { consultaDeEstado } from "../../src/navegador.ts";
import { TEMAS } from "../../src/saber.ts";
import { IDIOMAS_NOMBRES } from "../../src/idiomas_base.ts";
import { textoZona } from "../../src/zonas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const CAL = "Califato zhalsemenida", SKA = "Islas del norte (Skandia)";

// ---- 1. regiones
{
  t(REGIONES.length === 8 && REGIONES.filter((r) => !r.tierra).length === 6, "8 regiones: las 6 de Velmora y las 2 nuevas", String(REGIONES.length));
  t(!!REGIONES.find((r) => r.nombre === CAL && r.tierra === "Califato") && !!REGIONES.find((r) => r.nombre === SKA && r.tierra === "Skandia"), "el Califato y Skandia son masas de tierra aparte");
  t(NOMBRES_REGIONES.includes(CAL) && NOMBRES_REGIONES.includes(SKA), "las dos están en el catálogo de regiones de `ubicacion`");
  t(buscarRegion("Skandia")?.nombre === SKA && buscarRegion("islas del norte")?.nombre === SKA && buscarRegion("Califato")?.nombre === CAL && buscarRegion("zhalsemenida")?.nombre === CAL && buscarRegion("Mercado del Califato")?.nombre === CAL, "se encuentran por alias (Skandia, islas del norte, califato, zhalsemenida)");
  t(buscarRegion("Aldenmar")?.nombre === "Aldenmar" && buscarRegion("Las Ciénagas de Hollín")?.nombre === "Las Ciénagas de Hollín" && buscarRegion("Agujas")?.nombre === "Las Agujas de Vahl", "las seis regiones de siempre se siguen encontrando igual");
  t(tierraDeRegion("Aldenmar") === "Velmora" && tierraDeRegion(CAL) === "Califato" && tierraDeRegion(SKA) === "Skandia" && tierraDeRegion("nada") === "Velmora", "tierraDeRegion");
  t(ANCHO === 1439 && ALTO === 1536 && VERSION_MAPA === 4, "lienzo del mapa 1439 × 1536, versión de coordenadas 4");
  t(REGIONES.every((r) => r.x >= 60 && r.x <= ANCHO - 30 && r.y >= 40 && r.y <= ALTO - 50), "todos los centros de región caen en el lienzo");
  const al = REGIONES.find((r) => r.nombre === "Aldenmar")!, ca = REGIONES.find((r) => r.nombre === CAL)!, sk = REGIONES.find((r) => r.nombre === SKA)!;
  t(rumboEntre(al, ca).dir === "SO" && rumboEntre(al, sk).dir === "NO", "el Califato queda al suroeste de Aldenmar y Skandia al noroeste (como en la ilustración)", `${rumboEntre(al, ca).dir} ${rumboEntre(al, sk).dir}`);
  t(ca.x < 800 && sk.y < 300 && sk.x < 720, "el Califato está al oeste del continente de Velmora (x < 800) y Skandia al norte (y < 300)");
}

// ---- 2. lugares fijos
{
  const nombres = LUGARES_FIJOS.map((l) => l.nombre);
  t(new Set(nombres).size === nombres.length && LUGARES_FIJOS.length >= 10, "lugares fijos: nombres únicos", String(LUGARES_FIJOS.length));
  t(LUGARES_FIJOS.every((l) => l.x >= 60 && l.x <= ANCHO - 30 && l.y >= 40 && l.y <= ALTO - 50 && (TIPOS_LUGAR as readonly string[]).includes(l.tipo) && !!buscarRegion(l.region) && l.descripcion.length > 20), "coordenadas dentro del lienzo, tipo válido, región existente y descripción");
  t(LUGARES_FIJOS.filter((l) => l.region === CAL).every((l) => l.x < 800 && l.y > 560) && LUGARES_FIJOS.filter((l) => l.region === SKA).every((l) => l.x < 720 && l.y < 300), "los del Califato y de Skandia caen en su zona de la ilustración");
  t(LUGARES_FIJOS.filter((l) => l.tipo === "puerto").length === 4 && LUGARES_FIJOS.filter((l) => l.tipo === "puerto" && tierraDeRegion(l.region) === "Velmora").length === 2, "cuatro puertos: dos en Velmora (Aldenmar y Hollín) y uno en cada zona nueva");
  t(LUGARES_FIJOS.filter((l) => tierraDeRegion(l.region) === "Velmora").every((l) => l.x > 790), "los puertos de Velmora están en el continente de Velmora (x > 790)");
  const m = mapaVacio();
  const a = asegurarLugar(m, { nombre: "Dunas de huesos", cerca_de: "Aldenmar", direccion: "N", distancia: "lejos" });
  const f = LUGARES_FIJOS.find((l) => l.nombre === "Dunas de huesos")!;
  t(a.nuevo && a.lugar.x === f.x && a.lugar.y === f.y && a.lugar.region === CAL, "un lugar fijo se crea siempre en su sitio (se ignora el rumbo pedido)");
  const b = asegurarLugar(m, { nombre: "dunas de huesos" });
  t(!b.nuevo && b.lugar.id === a.lugar.id, "y no se duplica");
  const c = asegurarLugar(m, { nombre: "Mercado de las dunas", region: CAL, direccion: "S", distancia: "cerca" });
  t(c.lugar.region === CAL && c.lugar.y > REGIONES.find((r) => r.nombre === CAL)!.y, "un lugar inventado en el Califato se coloca respecto al centro de su región (al sur)");
  const d = asegurarLugar(m, { nombre: "Atalaya de hielo", region: "Skandia", direccion: "N", distancia: "cerca" });
  t(d.lugar.region === SKA && d.lugar.y < REGIONES.find((r) => r.nombre === SKA)!.y, "y uno en Skandia, al norte de su centro");
}

// ---- 3. viaje por mar
{
  t(VEL_CARRACA_KMH === TIPOS_NAVE.carraca.vel_kmh && KM_POR_PIXEL === 1, "la velocidad de la carraca del mapa es la de naves.ts; escala 1 km/píxel (propuesta)");
  const f = (n: string) => LUGARES_FIJOS.find((l) => l.nombre === n)!;
  const al = travesia(f("Puerto de Aldenmar"), f("Puerto de las Salinas"))!, ho = travesia(f("Embarcadero de Hollín"), f("Puerto de las Salinas"))!, sk = travesia(f("Puerto de Aldenmar"), f("Puerto de Skandia"))!;
  t(al.km === 330 && al.horas === 30 && ho.km === 100 && ho.horas === 9 && sk.km === 490 && sk.horas === 45, "travesías desde Aldenmar: 330 km al Califato (30 h en carraca), 100 km desde Hollín y 490 km a Skandia", `${al.km}/${al.horas} ${ho.km}/${ho.horas} ${sk.km}/${sk.horas}`);
  t(travesia(f("Puerto de Aldenmar"), f("Embarcadero de Hollín")) === null && travesia(f("Puerto de las Salinas"), f("Dunas de huesos")) === null, "dentro de la misma masa de tierra no hay travesía");
  const m = mapaVacio();
  const sinNave = moverGrupo(m, { nombre: "Puerto de Aldenmar", viajando_hacia: "Puerto de las Salinas", progreso: 0.1 }, false);
  t(/🌊 Travesía por mar de Velmora a Califato: unos 330 km/.test(sinNave) && /Aviso: .*nadie va a bordo de una nave/.test(sinNave), "viajando_hacia otra masa de tierra sin nave: travesía y aviso al DM", sinNave.split("\n").join(" | ").slice(0, 160));
  const m2 = mapaVacio();
  const conNave = moverGrupo(m2, { nombre: "Puerto de Aldenmar", viajando_hacia: "Puerto de las Salinas", progreso: 0.5 }, true);
  t(/Travesía por mar/.test(conNave) && !/Aviso: .*nadie va a bordo/.test(conNave) && m2.ruta?.progreso === 0.5, "con una nave a bordo: sin aviso y con el viaje en curso");
  const m3 = mapaVacio();
  const tierra = moverGrupo(m3, { nombre: "Puerto de Aldenmar", viajando_hacia: "Aldenmar", region: "Aldenmar", destino_region: "Aldenmar" }, false);
  t(!/Travesía|nadie va a bordo/.test(tierra), "dentro de Velmora no hay travesía ni aviso");
  moverGrupo(m2, { nombre: "Puerto de las Salinas" }, true);
  const llegada = moverGrupo(m2, { nombre: "Ciudad amurallada del Califato" }, true);
  t(/Han llegado por mar a Califato/.test(moverGrupo(mapaVacio(), { nombre: "Puerto de Aldenmar" })) === false && /📍 El grupo está en Ciudad amurallada del Califato/.test(llegada) && !/Han llegado por mar/.test(llegada), "moverse dentro del Califato no repite el mensaje de llegada");
  const m4 = mapaVacio(); moverGrupo(m4, { nombre: "Puerto de Aldenmar" });
  const arr = moverGrupo(m4, { nombre: "Puerto de las Salinas" });
  t(/Han llegado por mar a Califato/.test(arr), "al llegar a otra masa de tierra: «Han llegado por mar»");
  t(/otra masa de tierra/.test(textoMapa(m4)) && !/otra masa de tierra/.test(textoMapa(m3)), "el estado del DM avisa solo cuando el grupo está fuera de Velmora");
  // por la herramienta: con un personaje a bordo de una nave no hay aviso; sin nave, sí
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, x: object): any => ejecutar(n, x, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 3, pv_max: 30, ca: 12, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" });
  const r1 = E("ubicacion", { lugar: "Puerto de Aldenmar", viajando_hacia: "Puerto de Skandia", progreso: 0 });
  const t1 = typeof r1 === "string" ? r1 : (r1.contenido ?? JSON.stringify(r1));
  t(/Travesía por mar de Velmora a Skandia/.test(t1) && /Aviso: .*nadie va a bordo/.test(t1), "ubicacion por la herramienta: sin nave, aviso al DM", t1.slice(0, 120));
  E("nave", { accion: "crear", nave: "La Gaviota", tipo: "carraca" });
  E("nave", { accion: "abordar", nave: "La Gaviota", quienes: ["Aldo"] });
  const r2 = E("ubicacion", { lugar: "Puerto de Aldenmar", viajando_hacia: "Puerto de Skandia", progreso: 0.2 });
  const t2 = typeof r2 === "string" ? r2 : (r2.contenido ?? JSON.stringify(r2));
  t(/Travesía por mar/.test(t2) && !/nadie va a bordo/.test(t2), "con Aldo a bordo de La Gaviota: sin aviso", t2.slice(0, 120));
}

// ---- 4. clima
{
  const cal = { inicio: C.INICIO_DEFECTO, anomalias: [] } as any;
  const cuenta = (region: string) => { const n = [0, 0, 0, 0]; for (let d = 1; d <= 360; d++) n[C.fechaDe(cal, region, d).estacion]++; return n; };
  t(cuenta(SKA).join() === "30,30,40,260" && cuenta(SKA).reduce((a, b) => a + b) === 360, "Skandia: 30 días de primavera, 30 de verano, 40 de otoño y 260 de invierno", cuenta(SKA).join());
  t(cuenta(SKA)[3] / 360 > 0.7 && cuenta(SKA)[1] <= 30, "el invierno ocupa más del 70 % del año y casi no hay verano (30 días)");
  t(["Aldenmar", "Las Agujas de Vahl", "Karak-Dûm", "El Bosque de Velo Rojo", "Las Ciénagas de Hollín", "La Marca Hueca", CAL, C.BASE].every((r) => cuenta(r).join() === "90,90,90,90"), "las demás regiones siguen con 4 estaciones de 90 días");
  t(C.duracionEstacion(SKA, 3) === 260 && C.duracionEstacion("Aldenmar", 3) === 90, "duracionEstacion");
  // el día 1 de una partida nueva (inicio 225) cae en pleno invierno de Skandia, día 26
  t(C.fechaDe(cal, SKA, 1).estacion === 3 && C.fechaDe(cal, SKA, 1).diaEstacion === 26, "en una partida nueva, Skandia empieza en el día 26 de su invierno");
  // pasa por todas las estaciones en orden y el invierno se enlaza con la primavera del año siguiente
  const orden: number[] = []; for (let d = 1; d <= 360; d++) { const e = C.fechaDe(cal, SKA, d).estacion; if (orden[orden.length - 1] !== e) orden.push(e); }
  t(orden.join() === "3,0,1,2,3", "orden de las estaciones de Skandia: invierno, primavera, verano, otoño, invierno", orden.join());
  const inv = C.PERFILES[SKA][3], ver = C.PERFILES[SKA][1];
  const pesoInv = Object.values(inv.climas).reduce((a, b) => a + b, 0);
  t(inv.temperatura === "helada" && (inv.climas.ventisca + inv.climas.nieve) / pesoInv >= 0.55 && inv.climas.ventisca >= 4 && inv.nombreLocal === "el Largo Invierno", "invierno de Skandia: helada y con ventisca y nieve con más del 55 % del peso", JSON.stringify(inv.climas));
  t(inv.luz[1] - inv.luz[0] <= 5 && ver.luz[1] - ver.luz[0] >= 16 && C.PERFILES["Aldenmar"][3].luz[1] - C.PERFILES["Aldenmar"][3].luz[0] > 7, "luz corta en el invierno de Skandia (≤ 5 h) y larguísima en su verano (≥ 16 h)", `${inv.luz} ${ver.luz}`);
  t(C.PERFILES[SKA].every((e) => e.descripcion.length > 20) && C.PERFILES[SKA][0].temperatura === "fría" && C.PERFILES[SKA][2].temperatura === "fría" && C.PERFILES[SKA][1].temperatura === "fresca", "primavera y otoño fríos, verano fresco");
  // el Califato: calor, calima, tormentas de arena, noches frías y casi sin lluvia
  const dp = C.PERFILES[CAL];
  t(dp[1].temperatura === "tórrida" && dp[0].temperatura === "cálida" && dp[2].temperatura === "cálida" && dp[3].temperatura === "templada", "Califato: tórrido en verano, cálido en primavera y otoño, templado en invierno");
  t(dp.every((e) => (e.climas.calima ?? 0) > 0 && (e.climas.tormenta_arena ?? 0) > 0) && dp[1].climas.calima >= 4, "Califato: calima y tormenta de arena en todas las estaciones");
  t(dp.every((e) => !e.climas.nieve && !e.climas.ventisca && !e.climas.niebla && (e.climas.lluvia ?? 0) <= 0.5), "Califato: sin nieve ni niebla y casi sin lluvia");
  t(dp.some((e) => /Noches frías/i.test(e.notas ?? "")) && dp[1].luz[1] - dp[1].luz[0] >= 15, "noches frías anotadas y luz larga en verano");
  // frecuencia real de la lluvia y de la tormenta de arena a lo largo de un año
  const p = nuevaPartida(); normalizarPartida(p); p.calendario = { inicio: C.INICIO_DEFECTO, anomalias: [] }; p.reloj = { segundos: 0 } as any;
  const cont = (region: string) => { const c: Record<string, number> = {}; for (let d = 1; d <= 360; d++) { const k = C.climaDe(p, region, d)!.clima; c[k] = (c[k] ?? 0) + 1; } return c; };
  const cc = cont(CAL), cs = cont(SKA);
  t(((cc.lluvia ?? 0) + (cc.llovizna ?? 0)) <= 12 && (cc.tormenta_arena ?? 0) >= 20 && (cc.calima ?? 0) >= 60, "Califato a lo largo del año: ≤ 12 días de lluvia, ≥ 20 de tormenta de arena y ≥ 60 de calima", JSON.stringify(cc));
  t(((cs.ventisca ?? 0) + (cs.nieve ?? 0)) >= 150, "Skandia a lo largo del año: ≥ 150 días de ventisca o nieve", JSON.stringify(cs));
  t(C.climaDe(p, CAL, 77)!.clima === C.climaDe(p, CAL, 77)!.clima && C.climaDe(p, SKA, 5)!.etiqueta.length > 0, "el clima de cada día es determinista");
  // efectos
  const diaArena = [...Array(360).keys()].map((i) => i + 1).find((d) => C.climaDe(p, CAL, d)!.clima === "tormenta_arena")!;
  const ca = C.condicionesDe(p, CAL, diaArena)!;
  t(ca.etiqueta === "tormenta de arena" && ca.factorViaje === 0.6 && C.textoFactores(ca).some((x) => /tormenta de arena: el viaje rinde ×0,6/.test(x)), "tormenta de arena: viaje ×0,6 y aviso", C.textoFactores(ca).join("; "));
  const diaVerano = [...Array(360).keys()].map((i) => i + 1).find((d) => C.fechaDe(p.calendario!, CAL, d).estacion === 1)!;
  t(C.condicionesDe(p, CAL, diaVerano)!.factorSed >= 1.5, "verano del Califato: la sed corre ×1,5 o más");
  const diaInv = [...Array(360).keys()].map((i) => i + 1).find((d) => C.fechaDe(p.calendario!, SKA, d).estacion === 3 && C.climaDe(p, SKA, d)!.clima === "ventisca")!;
  const cv = C.condicionesDe(p, SKA, diaInv)!;
  t(cv.factorHambre === 1.25 && cv.factorViaje === 0.6 && cv.temperatura === "helada", "ventisca en el invierno de Skandia: hambre ×1,25 y viaje ×0,6", `${cv.factorHambre} ${cv.factorViaje}`);
  const ber: any = { clase: "Berserker de Ceniza", raza: "Humano del Faro", nombre: "B" }, hum: any = { clase: "Mercenario del Cuervo", raza: "Humano del Faro", nombre: "H" };
  t(C.factorHambreDe(cv, ber) === 1 && C.factorHambreDe(cv, hum) === 1.25, "el Berserker (inmune al frío) no pasa más hambre en el invierno de Skandia; un humano sí");
  const grupo = C.factorViajeGrupo(ca, [{ ...hum, nombre: "H", pv: 10 }, { ...ber, nombre: "B", pv: 10 }]);
  t(grupo.factor < 1 && grupo.factor >= 0.3, "la tormenta de arena frena al grupo por el eje del calor", String(grupo.factor));
  const ceniz: any = { clase: "Mercenario del Cuervo", raza: "Cenizo", nombre: "C" };
  t(C.factorViajeGrupo(ca, [ceniz]).factor === 1, "un Cenizo (inmune al calor) no se frena con la tormenta de arena");
  // textos del estado y panel
  const q = nuevaPartida(); normalizarPartida(q); q.calendario = { inicio: C.INICIO_DEFECTO, anomalias: [] }; q.reloj = { segundos: 11 * 3600 } as any;
  q.mapa.posicion = asegurarLugar(q.mapa, { nombre: "Puerto de Skandia" }).lugar.id;
  t(C.regionActual(q) === SKA && /el Largo Invierno/.test(C.textoEstacion(q)) && /día 26\/260/.test(C.textoEstacion(q)), "el estado del DM muestra «el Largo Invierno», día 26/260", C.textoEstacion(q).split("\n")[1] ?? "");
  t(C.textoPanel(q)!.texto.startsWith("❄️ Invierno"), "panel: «❄️ Invierno · …»", C.textoPanel(q)!.texto);
  t(/\(Skandia\) \[días por estación: 30\/30\/40\/260\]/.test(C.textoTablaRegiones()) && /Califato zhalsemenida/.test(C.textoTablaRegiones()) && /260 días de 360/.test(C.REGLAS_CLIMA), "la tabla de regiones y las reglas del clima lo recogen");
  // anomalía en Skandia: se alarga el invierno largo
  const an = ejecutar("clima", { accion: "anomalia", nombre: "El Gran Hielo", causa: "un wyrm de escarcha duerme bajo el fiordo y congela el mar", tipo: "ambas", extra_dias: 20, intensidad: 2, region: "Skandia", estacion: "Invierno", origen: "trama" }, q) as any;
  void an;
  t(!!q.calendario.anomalias?.length && q.calendario.anomalias[0].region === SKA && q.calendario.anomalias[0].fin - q.calendario.anomalias[0].desde <= 260, "una anomalía de Skandia se crea con la duración de su invierno", JSON.stringify(q.calendario.anomalias?.[0] ?? {}).slice(0, 120));
}

// ---- 5. encuentros
{
  const nuevas = TABLA.filter((x) => x.exclusiva && x.regiones.some((r) => r === "Califato" || r === "Skandia")); // las exclusivas de las Ciénagas (Falsa hidra, t-bestiario) son de otra región
  const deCal = nuevas.filter((x) => x.regiones.includes("Califato")), deSka = nuevas.filter((x) => x.regiones.includes("Skandia"));
  t(deCal.length === 12 && deSka.length === 14 && nuevas.length === 26, "26 plantillas regionales: 12 del Califato (4 de contrabando y bandidos de las vías y el Gusano de arena, t-rutas-zhal y t-bestiario) y 14 de Skandia (6 primeras y 8 de criaturas, t-skandia)", `${deCal.length}/${deSka.length}`);
  t(new Set(TABLA.map((x) => x.id)).size === TABLA.length && nuevas.every((x) => x.peso > 0 && x.cuantos[0] <= x.cuantos[1]), "ids únicos, pesos y cuantos válidos");
  t(nuevas.every((x) => !x.bestiario || (!!buscarCriatura(x.bestiario) && buscarCriatura(x.bestiario)!.peligro === x.peligro)), "las que llevan criatura usan una del bestiario existente y su peligro");
  t(!!TABLA.find((x) => x.id === "wyverno_skandia" && x.peligro === 3 && x.bestiario === "Wyverno") && !!TABLA.find((x) => x.id === "dragon_skandia" && x.peligro === 4 && x.bestiario === "Dragón joven de ceniza" && x.peso === 1 && x.estaciones?.join() === "Invierno"), "ataques de wyrm: Wyverno (peligro 3) y Dragón joven de ceniza (peligro 4, peso 1, invierno), sin criaturas nuevas");
  t(deCal.some((x) => x.id === "caravana_sal") && deCal.some((x) => x.id === "cazadores_brujas_califato") && deSka.some((x) => x.id === "berserkers_skandia") && deSka.some((x) => x.id === "lobos_skandia"), "caravanas de sal y cazadores de brujas en el Califato; berserkers y lobos en Skandia");
  t(!!bonusDe(CAL) && !!bonusDe(SKA) && bonusDe(CAL)!.clave === "Califato" && bonusDe(SKA)!.clave === "Skandia" && !!BONUS_REGION.Califato && !!BONUS_REGION.Skandia, "las dos regiones tienen su bonus de familias");
  const sondear = (region: string, nivel: number, dif?: "facil" | "media" | "dificil" | "mortal") => {
    const vistos = new Set<string>(); const malos: string[] = [];
    for (let v = 1; v <= 1000; v += 9) {
      const q = nuevaPartida(); normalizarPartida(q);
      for (let i = 0; i < 2; i++) ejecutar("guardar_personaje", { don_arcano: false, nombre: `P${i}`, jugador: `P${i}`, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 40, ca: 14, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" }, q);
      q.encuentros = [];
      iniciarRegistroDados([{ caras: 1000, valor: v }, { caras: 100, valor: 50 }, { caras: 100, valor: 50 }]);
      const o = sortearEncuentro(q, { sin_jefe: true, region, dificultad: dif });
      liberarDados();
      const nombre = /Qué es: (.+?) \((combate|peligro|social|hallazgo)/.exec(o)?.[1] ?? "";
      const pl = TABLA.find((x) => x.nombre === nombre);
      if (!pl) { malos.push(`sin plantilla: ${o.slice(0, 80)}`); continue; }
      vistos.add(pl.id);
      if (pl.peligro > topePeligro(nivel) + (dif === "mortal" ? 1 : dif === "facil" ? -1 : 0)) malos.push(`${pl.id} P${pl.peligro} nivel ${nivel}`);
    }
    return { vistos, malos };
  };
  for (const [reg, lista] of [[CAL, deCal], [SKA, deSka]] as const) {
    const n9 = sondear(reg, 9);
    t(n9.malos.length === 0 && lista.filter((x) => n9.vistos.has(x.id)).length >= 5, `${reg}: a nivel 9 salen al menos 5 de sus plantillas propias y ninguna rompe el tope`, `${[...n9.vistos].join()} ${n9.malos.join()}`);
    for (const nivel of [1, 3, 5]) { const r = sondear(reg, nivel); t(r.malos.length === 0, `${reg}: el tope de peligro por nivel se respeta (nivel ${nivel}: ≤ ${topePeligro(nivel)})`, r.malos.join(" | ")); }
    const m = sondear(reg, 3, "mortal"); t(m.malos.length === 0, `${reg}: con dificultad mortal solo sube un punto el tope`, m.malos.join(" | "));
  }
  // las plantillas de cada zona no salen en otras regiones: las tablas de las demás regiones no cambian
  const idsNuevos = new Set(nuevas.map((x) => x.id));
  for (const reg of ["Aldenmar", "Las Agujas de Vahl", "Karak-Dûm", "El Bosque de Velo Rojo", "Las Ciénagas de Hollín", "La Marca Hueca", ""]) {
    const r = sondear(reg, 9); t(![...r.vistos].some((id) => idsNuevos.has(id)), `${reg || "sin región"}: no sale ninguna plantilla del Califato ni de Skandia`, [...r.vistos].filter((id) => idsNuevos.has(id)).join());
  }
  t(!sondear(CAL, 9).vistos.has("lobos_skandia") && !sondear(SKA, 9).vistos.has("caravana_sal"), "ni cruzadas entre sí");
  // sin nivel ni peligro: el dragón es esporádico (peso 1 de ~60)
  const sk9 = (() => { let n = 0, tot = 0; for (let v = 1; v <= 1000; v += 1) { const q = nuevaPartida(); normalizarPartida(q); ejecutar("guardar_personaje", { don_arcano: false, nombre: "P", jugador: "P", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 9, pv_max: 40, ca: 14, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" }, q); iniciarRegistroDados([{ caras: 1000, valor: v }, { caras: 100, valor: 50 }, { caras: 100, valor: 50 }]); const o = sortearEncuentro(q, { sin_jefe: true, region: SKA }); liberarDados(); tot++; if (/Ataque de dragón/.test(o)) n++; } return n / tot; })();
  t(sk9 > 0 && sk9 < 0.12, "el ataque de dragón es esporádico en Skandia (menos del 12 % de los sorteos, con la tirada barrida de 1 a 1000)", sk9.toFixed(3));
}

// ---- 6. tesoro y sal
{
  const ex = TESORO.filter((x) => x.exclusiva);
  const cal = ex.filter((x) => x.regiones?.includes("Califato")), ska = ex.filter((x) => x.regiones?.includes("Skandia"));
  t(cal.length === 12 && ska.length === 5 && ex.every((x) => x.regiones?.length === 1 && x.valor_po > 0 && !x.criaturas), "catálogo: 12 entradas del Califato (6 de contrabando, t-rutas-zhal) y 5 de Skandia, cada una con su región");
  t(cal.some((x) => x.id === "sal_califato" && x.material === "sal" && x.valor_po > (TESORO.find((y) => y.id === "frasco_sal")!.valor_po * 2)) && cal.some((x) => x.id === "especias_califato") && cal.some((x) => x.categoria === "gema_arte") && ska.some((x) => x.id === "pieles_skandia") && ska.some((x) => x.material === "hierro frío"), "sal premium (más del doble que la corriente), especias, joyas, pieles y hierro frío");
  t(["sal", "mar"].every((k) => !!k) && !TESORO.some((x) => x.id !== "frasco_sal" && x.id !== "sal_califato" && x.id !== "sal_sin_tasar" && /\bsal\b/i.test(x.nombre)), "solo los frascos de sal (el corriente, el del Califato y la sal sin tasar de Zhal) disparan el regex de la sal");
  const ids = (region: string, origen: "saqueo" | "hallazgo" | "compra", n = 300): Set<string> => {
    const s = new Set<string>();
    for (let i = 0; i < n; i++) { const p = nuevaPartida(); normalizarPartida(p); const r = generarBotinDe(p, { origen, cantidad: 4, peligro: 3, region }); for (const x of ex) if (r.dm.includes(x.nombre)) s.add(x.id); }
    return s;
  };
  const enCal = ids("Califato", "hallazgo"), enSka = ids("Skandia", "compra");
  t(cal.filter((x) => enCal.has(x.id)).length >= 4 && ![...enCal].some((id) => ska.some((x) => x.id === id)), "botín en el Califato: salen sus objetos (sal premium, especias, joyas…) y ninguno de Skandia", [...enCal].join());
  t(ska.filter((x) => enSka.has(x.id)).length >= 3 && ![...enSka].some((id) => cal.some((x) => x.id === id)), "botín en Skandia: salen pieles, hierro frío… y ninguno del Califato", [...enSka].join());
  for (const reg of ["Aldenmar", "Ciénagas", "Karak", "Velo Rojo", "Marca Hueca", "Agujas", "mar", ""]) { const s = ids(reg, "saqueo", 120); t(s.size === 0, `botín en «${reg || "sin región"}»: ningún objeto del Califato ni de Skandia`, [...s].join()); }
  // la sal premium funciona como sal (mismo regex, misma mecánica)
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, x: object): any => ejecutar(n, x, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Cazador de Brujas", nivel: 3, pv_max: 30, ca: 12, atributos: { fue: 12, des: 14, con: 12, int: 10, sab: 14, car: 10 }, inventario: ["Frascos de sal del Califato (3)", "Daga"], dote: "Terco" });
  let msg = ""; try { const r = E("sal", { accion: "circulo", quien: "Aldo" }); msg = typeof r === "string" ? r : (r.contenido ?? ""); } catch (e) { msg = (e as Error).message; }
  t(/círculo de sal/.test(msg) && !/no tiene/.test(msg), "un Cazador traza un círculo de sal con «Frascos de sal del Califato»", msg.slice(0, 120));
  t(Object.values(p.personajes)[0].inventario.some((x) => /sal del Califato \(1\)/.test(x)), "y se gastan dos frascos, como cualquiera (partida nueva)", Object.values(p.personajes)[0].inventario.join(" | "));
}

// ---- 7. lore de las clases (sin cambiar mecánicas)
{
  const caz = CLASES.find((c) => c.nombre === "Cazador de Brujas")!, ber = CLASES.find((c) => c.nombre === "Berserker de Ceniza")!;
  t(caz.rasgos.some((r) => /^Origen: .*Califato zhalsemenida.*exiliados y mercenarios/.test(r)) && !caz.rasgos.some((r) => /paramilitar/.test(r)), "Cazador de Brujas: origen en el Califato (exiliados y mercenarios) y sin el cuerpo paramilitar de la Inquisición");
  t(caz.rasgos.some((r) => /Inquisición lo tolera/.test(r)) && caz.rasgos.some((r) => /Frascos de sal vienen del Califato/.test(r)), "sigue tolerado por la Inquisición y la sal viene del Califato");
  t(ber.rasgos.some((r) => /^Origen: Skandia, las Islas del norte/.test(r) && /wyrms y dragones/.test(r)) && ber.rasgos.some((r) => /Elegido de Æsir/.test(r)), "Berserker: origen en Skandia y el rasgo «Elegido de Æsir» intacto");
  t(caz.dadoGolpe === 10 && caz.principal === "DES y SAB" && caz.salvaciones === "FUE, DES" && caz.rasgos.length === 8 && caz.equipo.includes("Frascos de sal (5)"), "Cazador: dado, principal, salvaciones, rasgos (8) y equipo sin cambios");
  t(ber.dadoGolpe === 12 && ber.principal === "FUE" && ber.salvaciones === "FUE, CON" && ber.rasgos.length === 8 && ber.equipo === "Hacha a dos manos, 2 hachas de mano, pieles, 4 jabalinas, 5 po", "Berserker: dado, principal, salvaciones, rasgos (8) y equipo sin cambios");
  t(C.ADAPTACION_CLASE["Berserker de Ceniza"].frio === "inmune" && C.ADAPTACION_CLASE["Cazador de Brujas"].frio === "bien", "adaptación al frío del Berserker y del Cazador como siempre");
  t(/nació en el Califato/.test(REGLAS_CAZADOR) && !/paramilitar/.test(REGLAS_CAZADOR), "las reglas del Cazador (consultar_reglas clase) cuentan el origen del Califato");
  const rc = consultarReglas("razas_clases");
  t(/Califato zhalsemenida/.test(rc) && /Skandia/.test(rc), "consultar_reglas razas_clases trae los dos orígenes");
  t(/El Califato zhalsemenida/.test(AMBIENTACION) && /Las Islas del norte \(Skandia\)/.test(AMBIENTACION) && /monopolios de la sal/.test(AMBIENTACION) && /Llama Gris y la Inquisición dependen/.test(AMBIENTACION) && /vienen los Berserkers/.test(AMBIENTACION), "la ambientación cuenta las dos zonas y que la Llama Gris y la Inquisición dependen de su sal");
  t(/Skandia/.test(consultarReglas("ambientacion")) && /Califato/.test(consultarReglas("ambientacion")), "consultar_reglas ambientacion las trae");
  const cal = TEMAS.find((x) => x.id === "califato")!, ska = TEMAS.find((x) => x.id === "skandia")!, aes = TEMAS.find((x) => x.id === "aesir")!;
  t(!!cal && !!ska && !cal.secreto && !cal.restringido && !ska.secreto && !ska.restringido && /Skandia/.test(aes.publico ?? "") && !aes.delata!.test(aes.publico ?? ""), "saber: temas públicos del Califato y Skandia (sin capas secretas) y Æsir sigue sin delatarse");
  t(!Object.keys(IDIOMAS_NOMBRES).some((k) => /zhals|skand|califa/i.test(k)) && !Object.values(IDIOMAS_NOMBRES).some((v) => /zhals|skand/i.test(v)), "idiomas: no se crea ninguno nuevo (el zhalsemenida y el skandio quedan como propuesta documentada)");
}

// ---- 8. consultar_reglas y lugar
{
  const m = consultarReglas("mapa");
  t(/Califato zhalsemenida/.test(m) && /Islas del norte \(Skandia\)/.test(m) && /monopolios DE SAL/i.test(m) && /BERSERKERS/.test(m) && /Puerto de las Salinas/.test(m) && /330 km/.test(m) && /490 km/.test(m) && /PROPUESTA/.test(m), "consultar_reglas mapa: regiones, lore público, lugares fijos y travesías");
  t(/OTRAS TIERRAS \(solo por mar\)/.test(m) && /nave \{navegar\}|nave \{crear\/abordar\}/.test(m), "y la regla de que a las otras tierras solo se va por mar");
  t(!/Æsir|Ysolde|Dracone|Vaskar|Juez Sin Ojos \(secreto/.test(m.replace(/Juez Sin Ojos/g, "")), "sin secretos del DM en el lore de las zonas");
  const p = nuevaPartida(); normalizarPartida(p);
  const l1 = consultaDeEstado(p, "lugar", "Dunas de huesos");
  t(typeof l1 === "string" && /Dunas de huesos \(otro, Califato zhalsemenida\) \[x=600, y=752\]/.test(l1), "consultar_reglas lugar de un lugar fijo aún no visitado", String(l1).slice(0, 100));
  t(/Califato/.test(String(consultaDeEstado(p, "lugar", "califato"))) && /Skandia/.test(String(consultaDeEstado(p, "lugar", "Skandia"))), "y de las regiones por nombre");
  t(/Ysolde/.test(String(consultaDeEstado(p, "lugar", "el castillo de Vel Morhal"))) && /SECRETO/.test(String(consultaDeEstado(p, "lugar", "Vel Morhal"))), "la sede de un regente existe aunque no esté en el mapa del grupo");
  t(/No hay ningún lugar/.test(String(consultaDeEstado(p, "lugar", "Narnia"))), "un lugar desconocido sigue dando el aviso de siempre");
  ejecutar("ubicacion", { lugar: "El oasis del Califato" }, p);
  t(/El oasis del Califato \(otro, Califato zhalsemenida\)/.test(String(consultaDeEstado(p, "lugar", "oasis"))), "y una vez visitado, el del mapa de la partida");
  t(textoZona("Puerto de Skandia")!.includes("fiordo") && textoZona("xx") === null && textoZona("Aldenmar") === null, "textoZona");
}

// ---- 9. partida antigua
{
  // migración de la versión 3 (821 × 953): mismo mapa, 618 px a la derecha
  const viejo: EstadoMapa = { lugares: { L1: { id: "L1", nombre: "La Catedral", region: "Aldenmar", tipo: "templo", x: 515, y: 430, descripcion: "" }, L2: { id: "L2", nombre: "Vel Morhal", region: "La Marca Hueca", tipo: "fortaleza", x: 690, y: 790, descripcion: "" } }, posicion: "L1", rastro: ["L1"], v: 3 };
  migrarMapa(viejo);
  t(viejo.v === 4 && viejo.sitios === 1 && viejo.lugares.L1.x === 1133 && viejo.lugares.L1.y === 430 && viejo.lugares.L2.x === 1308 && viejo.lugares.L2.y === 790 && viejo.posicion === "L1" && viejo.rastro.join() === "L1", "versión 3 → 4: x + 618, y igual, posición y rastro intactos");
  migrarMapa(viejo);
  t(viejo.lugares.L1.x === 1133, "y es idempotente");
  const centro = REGIONES.find((r) => r.nombre === "Aldenmar")!;
  t(centro.x === 515 + 618 && centro.y === 430, "el centro de Aldenmar es el de siempre desplazado 618 px");
  // una partida guardada con el mapa de la versión 3 carga y juega
  const fixture = JSON.parse(readFileSync(new URL("../fixtures/partida-mesa.json", import.meta.url), "utf8"));
  const lugares0 = Object.values((fixture.mapa?.lugares ?? {}) as Record<string, { x: number; y: number; region: string }>).map((l) => [l.x, l.y]);
  const antes = JSON.stringify(fixture.calendario ?? null);
  const v0 = fixture.mapa?.v;
  normalizarPartida(fixture);
  const lugares1 = Object.values(fixture.mapa.lugares as Record<string, { x: number; y: number; region: string }>);
  t(fixture.mapa.v === 4 && lugares1.length === lugares0.length && (v0 !== 3 || lugares1.every((l, i) => l.x === Math.min(ANCHO - 30, lugares0[i][0] + 618) && l.y === lugares0[i][1])), "partida-mesa.json (mapa v3): carga, versión 4 y cada lugar desplazado 618 px", `v${v0}→${fixture.mapa.v}`);
  t(lugares1.every((l) => tierraDeRegion(l.region) === "Velmora" && l.x >= 60 && l.x <= ANCHO - 30 && l.y >= 40 && l.y <= ALTO - 50), "todos siguen en Velmora y dentro del lienzo");
  t(JSON.stringify(fixture.calendario ?? null) === antes, "el calendario de la partida no cambia (sin calendario no hay clima nuevo)");
  const sin = nuevaPartida(); normalizarPartida(sin);
  t(C.textoEstacion(sin) === "" && C.climaDe(sin, SKA, 3) === null && C.estacionDe(sin, SKA) === null, "sin calendario todo es neutro también en las zonas nuevas");
  t(mapaVacio().v === 4 && Object.values(nuevaPartida().mapa.lugares).every((l) => l.region === "Aldenmar"), "una partida nueva no guarda ningún lugar de las zonas nuevas (son datos de código)");
  t(JSON.stringify(Object.keys(nuevaPartida())).length > 0 && !("zonas" in nuevaPartida()) && !JSON.stringify(nuevaPartida()).includes("Califato"), "el estado guardado no incluye nada nuevo");
}

// ---- 10. prompt fijo
{
  const s = sistemaWeb();
  t(s.length <= 67600, "prompt fijo ≤ 67.600", String(s.length));
  t(/Califato zhalsemenida \(desierto, monopolio de la sal\) y Skandia \(islas heladas\)/.test(s), "una frase corta en la línea de regiones del prompt fijo");
  t(!/Dunas de huesos|Puerto de las Salinas|Puerto de Skandia|zhalsemenidas|jarls|OTRAS TIERRAS|Largo Invierno/.test(s), "ningún texto largo del lore de las zonas está en el prompt fijo");
  t(!s.includes("Califato zhalsemenida (otro continente"), "ni la descripción de la región");
}

console.log(`${ok} ok, ${mal} fallas`);
