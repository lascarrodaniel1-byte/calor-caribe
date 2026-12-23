// Rutas de las Agujas de Vahl (por el río) y Zhal (el Califato, territorio del califa Ṣalāḥ ad-Dīn). Todo el lore nuevo, los nombres de lugares, las coordenadas
// y las velocidades son PROPUESTAS a confirmar (docs/MUNDO.md).
// Bloque 1, rutas: NO se viaja por mar directamente a las Agujas ni desde ellas (escarpadas, sin puerto ni desembarco seguro). Desde el mar se desembarca en la
// desembocadura del río de Karak, se remonta el río (4 km/h) hasta la entrada de Karak-Dûm y desde allí se entra a pie. Skandia, Zhal y los puertos de Velmora
// conectan con la desembocadura por mar. El viaje directo se reencamina con un «Aviso:» solo para el DM.
// Bloque 2, Zhal: nombre corto del Califato (alias en regiones y lugares), territorio del califa Ṣalāḥ ad-Dīn. El suelo es tan rico en sal que los muertos no se alzan:
// NO hay Hambrientos (ni los muertos alzados sin rito: ghuls, gigantes de hueso, esqueletos, hombres lobo y oso alzados, la Madre) en los encuentros, el botín de
// criatura y el estado del DM; `aparecer_criatura` avisa (no es un error: se fuerza con `motivo`). Por eso no se hacen ritos funerarios, había brujas necromantes y
// nacieron los Cazadores de Brujas (cadena causal en el lore de Zhal y del Cazador). Espectros y liches no se excluyen.
// Bloque 3, bandidos y mercados: Zhal, más pacífica sin Hambrientos, tiene MÁS BANDIDOS EN LAS VÍAS y mucho mercado negro y de esclavos (trasfondo sobrio de dark
// fantasy; la esclavitud es un hecho de la ambientación con ganchos de juego): más peso a los bandidos, plantillas regionales nuevas, lugar fijo y tesoro de contrabando.
// Bloque 4 (en t-bestiario y t-tragado): el Gusano de arena.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { asegurarLugar, buscarRegion, DESEMBOCADURA, ENTRADA_KARAK, KM_RIO, LUGARES_FIJOS, mapaVacio, moverGrupo, REGION_AGUJAS, REGLAS_MAPA, tierraDeRegion, travesia, travesiaCostera, VEL_REMONTE_KMH, type EstadoMapa } from "../../src/mapa.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { CALIFA, enZhal, esAlzado, LORE_CALIFATO, textoRutaFluvial, textoRutasMaritimas, textoZona } from "../../src/zonas.ts";
import { BESTIARIO, buscarCriatura } from "../../src/bestiario.ts";
import { BONUS_REGION, JEFES_FUERA, sortearEncuentro, TABLA } from "../../src/encuentros.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { AMBIENTACION, CLASES } from "../../src/mundo.ts";
import { REGLAS_CAZADOR } from "../../src/cazador.ts";
import { buscarTema, TEMAS } from "../../src/saber.ts";
import { consultaDeEstado } from "../../src/navegador.ts";
import { textoMapa } from "../../src/mapa.ts";
import { readFileSync } from "node:fs";
import { TESORO } from "../../src/tesoro.ts";
import { generarBotinDe } from "../../src/botin.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const fijo = (n: string) => LUGARES_FIJOS.find((l) => l.nombre === n)!;

// ---- 1. los lugares fijos nuevos y el río
{
  const des = fijo(DESEMBOCADURA), ent = fijo(ENTRADA_KARAK);
  t(!!des && !!ent && des.region === "Karak-Dûm" && ent.region === "Karak-Dûm" && tierraDeRegion(des.region) === "Velmora", "lugares fijos nuevos: desembocadura del río de Karak y entrada de Karak-Dûm (Velmora)");
  t(des.nombre === "Desembocadura del río de Karak" && ent.nombre === "Entrada de Karak-Dûm", "nombres sobrios (propuesta a confirmar)");
  t(des.x >= 960 && des.x <= 1010 && des.y >= 240 && des.y <= 285, "la desembocadura está donde el río toca el mar, al pie de la cordillera (≈ 987, 263 en la ilustración)", `${des.x},${des.y}`);
  t(ent.x >= 1150 && ent.x <= 1200 && ent.y >= 100 && ent.y <= 140, "la entrada de Karak-Dûm está en la puerta de la ilustración (≈ 1177, 120)", `${ent.x},${ent.y}`);
  t(KM_RIO === 330 && VEL_REMONTE_KMH === 4 && VEL_REMONTE_KMH < 11, "el río mide 330 km (por su curso) y se remonta a 4 km/h, más lento que la carraca (11 km/h)", String(KM_RIO));
  t(LUGARES_FIJOS.filter((l) => l.tipo === "puerto").length === 4 && !LUGARES_FIJOS.some((l) => l.region === REGION_AGUJAS), "no hay puerto en las Agujas ni lugares fijos suyos: los cuatro puertos de siempre");
  t(!LUGARES_FIJOS.some((l) => l.nombre === DESEMBOCADURA && l.tipo === "puerto"), "la desembocadura es un desembarco, no un puerto");
  const m = mapaVacio();
  const a = asegurarLugar(m, { nombre: DESEMBOCADURA, cerca_de: "Aldenmar", direccion: "S" });
  t(a.nuevo && a.lugar.x === des.x && a.lugar.y === des.y, "se crea siempre en su sitio");
  const k = asegurarLugar(m, { nombre: "Karak-Dûm", region: "Karak-Dûm" });
  const e = asegurarLugar(m, { nombre: ENTRADA_KARAK });
  t(e.nuevo && e.lugar.id !== k.lugar.id && e.lugar.nombre === ENTRADA_KARAK, "«Entrada de Karak-Dûm» no se confunde con un lugar llamado «Karak-Dûm»");
  const al = asegurarLugar(m, { nombre: "Aldenmar", region: "Aldenmar" }), pa = asegurarLugar(m, { nombre: "Puerto de Aldenmar" });
  t(pa.nuevo && pa.lugar.id !== al.lugar.id && pa.lugar.x === fijo("Puerto de Aldenmar").x, "ni «Puerto de Aldenmar» con «Aldenmar»");
  t(buscarRegion("Las Agujas de Vahl")?.nombre === REGION_AGUJAS, "la región de las Agujas sigue encontrándose");
}

// ---- 2. por mar a las Agujas: se reencamina a la desembocadura y se avisa al DM
{
  for (const [origen, tierra] of [["Puerto de Skandia", "Skandia"], ["Puerto de las Salinas", "Califato"]] as const) {
    const m = mapaVacio();
    const r = moverGrupo(m, { nombre: origen, viajando_hacia: "Las Agujas de Vahl", destino_region: "Las Agujas de Vahl" }, true);
    const hasta = m.lugares[m.ruta!.hasta];
    t(hasta.nombre === DESEMBOCADURA, `${origen} → Agujas: el viaje en curso NO va a las Agujas, va a la desembocadura`, hasta.nombre);
    t(/Aviso: no hay puerto ni desembarco seguro en las Agujas: la ruta es por el río hasta la entrada de Karak-Dûm/.test(r), "aviso al DM con la frase pedida");
    t(new RegExp(`🌊 Travesía por mar de ${tierra} a Velmora: unos \\d+ km`).test(r) && /🛶 Remonte del río de Karak: 330 km/.test(r) && /⛰️ A pie por la cordillera de Entrada de Karak-Dûm a Las Agujas de Vahl: unos 350 km/.test(r), "la ruta completa: 🌊 mar, 🛶 río y ⛰️ a pie, con distancias");
    t(!/Aviso:.*nadie va a bordo/.test(r) && /≈ 83 h a remo o sirga, 4 km/.test(r), "con nave a bordo no hay aviso de nave; el remonte son ≈ 83 h a 4 km/h");
    t(m.posicion !== undefined && m.lugares[m.posicion].nombre === origen, "el grupo sigue en su puerto hasta que avance el viaje");
  }
  // sin nave a bordo: avisa de la nave y de la ruta
  const m2 = mapaVacio();
  const sin = moverGrupo(m2, { nombre: "Puerto de Skandia", viajando_hacia: "Las Agujas de Vahl", destino_region: "Las Agujas de Vahl" }, false);
  t(/nadie va a bordo de una nave/.test(sin) && /no hay puerto ni desembarco seguro/.test(sin), "sin nave: los dos avisos al DM");
  // Karak-Dûm (la región) desde el mar tampoco tiene puerto: por el río
  const m3 = mapaVacio();
  moverGrupo(m3, { nombre: "Puerto de Skandia", viajando_hacia: ENTRADA_KARAK }, true);
  t(m3.lugares[m3.ruta!.hasta].nombre === DESEMBOCADURA, "por mar a la Entrada de Karak-Dûm: también primero la desembocadura");
  // un lugar nuevo dentro de las Agujas
  const m4 = mapaVacio();
  moverGrupo(m4, { nombre: "Puerto de Aldenmar", viajando_hacia: "Monasterio del Dolor", destino_region: "Las Agujas de Vahl", destino_direccion: "N", destino_distancia: "cerca" }, true);
  t(m4.lugares[m4.ruta!.hasta].nombre === DESEMBOCADURA, "desde Aldenmar a un lugar inventado en las Agujas (a bordo): sin desembarco, va a la desembocadura");
}

// ---- 3. ruta explícita por el río, paso a paso
{
  const m = mapaVacio();
  // 3.1 por mar hasta la desembocadura (el destino reencaminado)
  moverGrupo(m, { nombre: "Puerto de Skandia", viajando_hacia: "Las Agujas de Vahl", destino_region: "Las Agujas de Vahl" }, true);
  const llegada = moverGrupo(m, { nombre: DESEMBOCADURA }, true);
  t(/📍 El grupo está en Desembocadura del río de Karak/.test(llegada) && /🌊 Han llegado por mar a Velmora/.test(llegada), "llegan por mar a la desembocadura");
  // 3.2 de la desembocadura a las Agujas: el tramo es el río, no a pie directo
  const rio = moverGrupo(m, { nombre: DESEMBOCADURA, viajando_hacia: "Las Agujas de Vahl", destino_region: "Las Agujas de Vahl" }, true);
  t(m.lugares[m.ruta!.hasta].nombre === ENTRADA_KARAK, "de la desembocadura a las Agujas: el viaje va a la entrada de Karak-Dûm (por el río)");
  t(/🛶 Remonte del río de Karak: 330 km desde la Desembocadura del río de Karak hasta la Entrada de Karak-Dûm \(≈ 83 h a remo o sirga, 4 km\/h/.test(rio) && /Una carraca o una galera no pasan/.test(rio), "🛶 remonte: 330 km, ≈ 83 h a 4 km/h, solo bote o barca (o a pie por la orilla)");
  t(/las Agujas de Vahl se entran por tierra desde la Entrada de Karak-Dûm/.test(rio.split("\n").filter((l) => /^Aviso:/.test(l)).join(" ")), "con aviso al DM de que las Agujas se entran por la entrada");
  // 3.3 de la entrada a las Agujas, a pie: sin avisos ni reencaminar
  const pie = moverGrupo(m, { nombre: ENTRADA_KARAK, viajando_hacia: "Las Agujas de Vahl", destino_region: "Las Agujas de Vahl" }, false);
  t(m.lugares[m.ruta!.hasta].region === REGION_AGUJAS && !/Aviso:/.test(pie) && !/🌊/.test(pie), "de la entrada a las Agujas se va a pie: destino las Agujas, sin avisos ni travesía");
  const fin = moverGrupo(m, { nombre: "Las Agujas de Vahl" }, false);
  t(/📍 El grupo está en Las Agujas de Vahl/.test(fin) && !/Aviso:/.test(fin) && !/Han llegado por mar/.test(fin), "y llegan a las Agujas");
  // 3.4 el mismo camino con la herramienta: los avisos solo van al DM
  const p = nuevaPartida(); normalizarPartida(p);
  const r1: any = ejecutar("ubicacion", { lugar: "Puerto de Skandia", viajando_hacia: "Las Agujas de Vahl", destino_region: "Las Agujas de Vahl" }, p);
  t(!r1.error && /Aviso: no hay puerto ni desembarco seguro en las Agujas/.test(r1.contenido) && !/Aviso:/.test(r1.aviso ?? "") && /🌊 Travesía por mar/.test(r1.aviso ?? ""), "ubicacion: el aviso va al DM y los jugadores ven solo 🌊/🛶/⛰️", String(r1.aviso).slice(0, 80));
}

// ---- 4. desde las Agujas no se zarpa
{
  const m = mapaVacio();
  const r = moverGrupo(m, { nombre: "Las Agujas de Vahl", region: "Las Agujas de Vahl", viajando_hacia: "Puerto de Skandia" }, true);
  t(m.lugares[m.ruta!.hasta].nombre === ENTRADA_KARAK, "de las Agujas a Skandia: el viaje va a pie a la entrada de Karak-Dûm, NO a Skandia", m.lugares[m.ruta!.hasta].nombre);
  const av = r.split("\n").filter((l) => /^Aviso:/.test(l)).join(" ");
  t(/no hay puerto en las Agujas de Vahl: desde Las Agujas de Vahl no se zarpa hacia Puerto de Skandia/.test(av), "aviso al DM: desde las Agujas no se zarpa");
  t(/⛰️ A pie por la cordillera de Las Agujas de Vahl a Entrada de Karak-Dûm: unos 350 km/.test(r) && /🛶 Descenso del río de Karak: 330 km/.test(r) && /🌊 Después, por mar de la Desembocadura del río de Karak a Puerto de Skandia: unos 410 km/.test(r), "ruta de vuelta: ⛰️ a pie, 🛶 río abajo y 🌊 mar");
  // a Zhal y a un puerto de Velmora, igual
  const m2 = mapaVacio();
  moverGrupo(m2, { nombre: "Las Agujas de Vahl", region: "Las Agujas de Vahl", viajando_hacia: "Puerto de las Salinas" }, true);
  t(m2.lugares[m2.ruta!.hasta].nombre === ENTRADA_KARAK, "y de las Agujas a Zhal (el Califato): igual");
  // por tierra a otro sitio de Velmora no hay restricción
  const m3 = mapaVacio();
  const tierra = moverGrupo(m3, { nombre: "Las Agujas de Vahl", region: "Las Agujas de Vahl", viajando_hacia: "Aldenmar", destino_region: "Aldenmar" }, false);
  t(m3.lugares[m3.ruta!.hasta].nombre === "Aldenmar" && !/no hay puerto|no se zarpa|🌊|🛶/.test(tierra), "de las Agujas a Aldenmar por tierra: sin restricción ni avisos de ruta");
  // un salto sin viaje (ubicacion sin viajando_hacia) tampoco cruza el mar
  const m4 = mapaVacio();
  moverGrupo(m4, { nombre: "Las Agujas de Vahl", region: "Las Agujas de Vahl" });
  const salto = moverGrupo(m4, { nombre: "Puerto de Skandia" });
  t(m4.lugares[m4.posicion!].nombre === ENTRADA_KARAK && /no se zarpa/.test(salto) && !/Han llegado por mar a Skandia/.test(salto), "ubicacion directa de las Agujas a Skandia: el grupo queda en la entrada de Karak-Dûm");
  const m5 = mapaVacio();
  moverGrupo(m5, { nombre: "Puerto de Skandia" });
  const salto2 = moverGrupo(m5, { nombre: "Las Agujas de Vahl", region: "Las Agujas de Vahl" });
  t(m5.lugares[m5.posicion!].nombre === DESEMBOCADURA && /no hay puerto ni desembarco seguro/.test(salto2) && /🌊 Han llegado por mar a Velmora/.test(salto2), "ubicacion directa de Skandia a las Agujas: el grupo desembarca en la desembocadura");
}

// ---- 5. Skandia ↔ desembocadura ↔ Zhal ↔ Aldenmar por mar
{
  const m = mapaVacio();
  const a = moverGrupo(m, { nombre: "Puerto de Skandia", viajando_hacia: DESEMBOCADURA }, true);
  t(m.lugares[m.ruta!.hasta].nombre === DESEMBOCADURA && /🌊 Travesía por mar de Skandia a Velmora: unos 410 km/.test(a) && /≈ 37 h/.test(a) && !/Aviso:/.test(a), "Skandia → desembocadura por mar: 410 km, ≈ 37 h, sin avisos");
  const b = moverGrupo(m, { nombre: DESEMBOCADURA, viajando_hacia: "Puerto de Skandia" }, true);
  t(m.lugares[m.ruta!.hasta].nombre === "Puerto de Skandia" && /🌊 Travesía por mar de Velmora a Skandia: unos 410 km/.test(b) && !/Aviso:/.test(b), "desembocadura → Skandia por mar (la vuelta): sin avisos");
  const c = moverGrupo(m, { nombre: "Puerto de las Salinas", viajando_hacia: DESEMBOCADURA }, true);
  const km = Math.round(Math.hypot(fijo("Puerto de las Salinas").x - fijo(DESEMBOCADURA).x, fijo("Puerto de las Salinas").y - fijo(DESEMBOCADURA).y) / 10) * 10;
  t(m.lugares[m.ruta!.hasta].nombre === DESEMBOCADURA && new RegExp(`🌊 Travesía por mar de Califato a Velmora: unos ${km} km`).test(c) && !/Aviso:/.test(c), `Zhal (Puerto de las Salinas) → desembocadura por mar: ${km} km`);
  const d = moverGrupo(m, { nombre: "Puerto de Aldenmar", viajando_hacia: DESEMBOCADURA }, true);
  t(/🌊 Navegación costera de Puerto de Aldenmar a Desembocadura del río de Karak: unos 150 km \(≈ 14 h/.test(d) && !/Aviso:/.test(d) && m.lugares[m.ruta!.hasta].nombre === DESEMBOCADURA, "Aldenmar → desembocadura: navegación costera de 150 km (≈ 14 h)");
  const tc = travesiaCostera(fijo("Embarcadero de Hollín"), fijo(DESEMBOCADURA));
  t(!!tc && tc.km > 0 && travesiaCostera(fijo("Puerto de Aldenmar"), fijo("Embarcadero de Hollín")) === null && travesia(fijo("Puerto de Aldenmar"), fijo("Embarcadero de Hollín")) === null, "costera solo entre un puerto y la desembocadura; entre dos puertos de Velmora sigue sin haber travesía");
  // sin nave: aviso de nave y de nada más
  const m2 = mapaVacio();
  const sn = moverGrupo(m2, { nombre: "Puerto de Skandia", viajando_hacia: DESEMBOCADURA }, false);
  t(/Aviso: .*nadie va a bordo de una nave/.test(sn) && !/no hay puerto/.test(sn), "sin nave: solo el aviso de la nave");
  // ninguna ruta marítima directa Skandia → Agujas en ningún camino
  const todos = ["Puerto de Skandia", "Fortaleza de la isla oeste", "Cumbre de la isla mayor", "Puerto de las Salinas", "Ciudad amurallada del Califato"];
  const malos = todos.filter((o) => { const mm = mapaVacio(); moverGrupo(mm, { nombre: o, viajando_hacia: "Las Agujas de Vahl", destino_region: "Las Agujas de Vahl" }, true); return mm.lugares[mm.ruta!.hasta].region === REGION_AGUJAS; });
  t(malos.length === 0, "ningún origen de Skandia ni de Zhal tiene ruta marítima directa a las Agujas", malos.join());
  // viaje en curso guardado y recargado
  const guardado: EstadoMapa = JSON.parse(JSON.stringify(m));
  t(guardado.ruta?.hasta === m.ruta?.hasta && Object.values(guardado.lugares).every((l) => !("alzado" in l)), "el mapa sigue siendo el de siempre (ruta, lugares y rastro): sin campos nuevos");
}

// ---- 6. textos: consultar_reglas mapa, estado del DM y prompt fijo
{
  const mapa = consultarReglas("mapa");
  t(/### Ruta fluvial a las Agujas de Vahl/.test(mapa) && /Desembocadura del río de Karak/.test(mapa) && /Entrada de Karak-Dûm/.test(mapa) && /330 km/.test(mapa) && /4 km\/h/.test(mapa) && /NO hay puerto/.test(mapa), "consultar_reglas mapa: ruta fluvial, sin puerto, 330 km a 4 km/h");
  t(/LAS AGUJAS DE VAHL: no hay puerto ni desembarco seguro/.test(REGLAS_MAPA) && /desde ellas no se zarpa/.test(REGLAS_MAPA), "REGLAS_MAPA: la regla en una línea");
  const rutas = textoRutasMaritimas();
  t(/Puerto de Skandia ↔ Desembocadura del río de Karak: 410 km/.test(rutas) && /Puerto de las Salinas ↔ Desembocadura del río de Karak: \d+ km/.test(rutas) && /Puerto de Aldenmar ↔ Desembocadura del río de Karak \(costera/.test(rutas) && /Las Agujas de Vahl NO tienen puerto/.test(rutas), "textoRutasMaritimas: Skandia, Zhal y Aldenmar con la desembocadura, y las Agujas sin travesía");
  t(/Al revés/.test(textoRutaFluvial()) && /1\. 🌊/.test(textoRutaFluvial()) && /2\. 🛶/.test(textoRutaFluvial()) && /3\. ⛰️/.test(textoRutaFluvial()), "textoRutaFluvial: los tres tramos y la vuelta");
  t(!/Desembocadura del río de Karak|Entrada de Karak|Ruta fluvial/.test(sistemaWeb()), "el lore de la ruta NO está en el prompt fijo");
}

// ---- 7. Zhal: alias, califa y lore
{
  t(buscarRegion("Zhal")?.nombre === "Califato zhalsemenida" && buscarRegion("zhal")?.tierra === "Califato" && buscarRegion("el Califato")?.nombre === "Califato zhalsemenida" && tierraDeRegion("Califato zhalsemenida") === "Califato", "«Zhal» es alias del Califato en el catálogo de regiones");
  t(enZhal("Zhal") && enZhal("Califato zhalsemenida") && enZhal("califato") && !enZhal("Aldenmar") && !enZhal("") && !enZhal(undefined) && !enZhal("Mar abierto frente a la Ciudad-Faro"), "enZhal: por alias y sin falsos positivos");
  const z = textoZona("Zhal"), l = consultaDeEstado(nuevaPartida(), "lugar", "zhal");
  t(!!z && /Califato zhalsemenida, «Zhal»/.test(z) && /Zhal/.test(String(l)), "el lugar «Zhal» devuelve el lore del Califato (textoZona y consultar_reglas lugar)");
  t(CALIFA === "Ṣalāḥ ad-Dīn" && CALIFA.normalize("NFC") === CALIFA && [...CALIFA.normalize("NFD")].some((c) => c === "\u0323") && [...CALIFA.normalize("NFD")].some((c) => c === "\u0304"), "el nombre del califa lleva los signos diacríticos exactos (Ṣ con punto, ā con macron, ḥ con punto, ī con macron)");
  t(/Zhal es territorio del califa Ṣalāḥ ad-Dīn/.test(LORE_CALIFATO) && !/lo manda un califa desde la capital \(su nombre/.test(LORE_CALIFATO) && /\bZhal\b/.test(LORE_CALIFATO), "lore de Zhal: territorio del califa Ṣalāḥ ad-Dīn (ya no hay «califa» sin nombre)");
  t(/Ṣalāḥ ad-Dīn/.test(consultarReglas("mapa")) && /Ṣalāḥ ad-Dīn/.test(AMBIENTACION) && /Ṣalāḥ ad-Dīn/.test(TEMAS.find((x) => x.id === "califato")!.publico ?? ""), "y en consultar_reglas mapa, la ambientación y el saber (capa pública)");
  t(buscarTema("Salah ad-Din")?.id === "califato" && buscarTema("SALAH AD-DIN")?.id === "califato", "búsqueda sin tildes: «Salah ad-Din» encuentra el tema del Califato");
  t(buscarTema("Ṣalāḥ ad-Dīn")?.id === "califato" && buscarTema("Zhal")?.id === "califato", "y con los signos exactos, y «Zhal»");
  t(textoZona("Salah ad-Din")?.includes("Ṣalāḥ ad-Dīn") === true && buscarRegion("Salah ad-Din")?.tierra === "Califato", "textoZona y buscarRegion lo encuentran como «Salah ad-Din»");
  const p = nuevaPartida(); normalizarPartida(p);
  ejecutar("pnj", { nombre: "Ṣalāḥ ad-Dīn", rol: "califa de Zhal", voz: "sereno y mesurado", quiere: "que la sal siga fluyendo" } as any, p);
  const r2: any = ejecutar("pnj", { nombre: "Salah ad-Din", actitud: "cauto" } as any, p);
  t(!r2.error && Object.keys(p.pnjs ?? {}).filter((k) => /Sal|Ṣal/.test(k)).length === 1 && Object.keys(p.pnjs!).includes("Ṣalāḥ ad-Dīn") && !Object.keys(p.pnjs!).includes("Salah ad-Din"), "el registro de PNJ lo encuentra como «Salah ad-Din» (sin duplicar)", JSON.stringify(Object.keys(p.pnjs ?? {})));
  t(!/Ysolde|Dracone|Vaskar|Æsir|secreto del DM/i.test(LORE_CALIFATO) && !/agenda|plan secreto|secreto/i.test(TEMAS.find((x) => x.id === "califato")!.publico ?? ""), "solo lore público: ni secretos ni agendas nuevas");
  const cal = TEMAS.find((x) => x.id === "califato")!;
  t(!cal.secreto && !cal.restringido, "el tema del Califato sigue sin capas secretas ni restringidas");
}

// ---- 8. la cadena causal: sal → sin hambrientos → sin ritos → brujas necromantes → cazadores
{
  const orden = (s: string, ...res: RegExp[]) => { let i = -1; for (const re of res) { const m = re.exec(s.slice(i + 1)); if (!m) return false; i = i + 1 + m.index; } return true; };
  const cad = [/suelo es tan rico en sal/i, /NO se alzan|no se alzan/, /Hambrientos/, /rito funerario|ritos funerarios/, /BRUJAS|brujas/, /NECROMANCIA|necromancia/, /CAZADORES DE BRUJAS|Cazadores de Brujas/];
  t(orden(LORE_CALIFATO, ...cad) && /Cadena: sal → sin hambrientos → sin ritos → brujas necromantes → cazadores/.test(LORE_CALIFATO), "lore de Zhal: la cadena causal completa, en orden");
  const caz = CLASES.find((c) => c.nombre === "Cazador de Brujas")!;
  const origen = caz.rasgos.find((r) => /^Origen:/.test(r))!;
  t(!!origen && orden(origen, ...cad) && /Zhal/.test(origen) && /Ṣalāḥ ad-Dīn/.test(origen) && /la Inquisición lo tolera/.test(origen), "lore del Cazador de Brujas (rasgo Origen): la misma cadena causal y el califa");
  t(/nació en el Califato para cazar a las brujas necromantes de Zhal/.test(REGLAS_CAZADOR) && /la Inquisición lo tolera/.test(REGLAS_CAZADOR) && !/paramilitar/.test(REGLAS_CAZADOR), "reglas del Cazador (prompt cuando hay uno en la mesa): nació para cazar a las brujas necromantes de Zhal");
  t(orden(AMBIENTACION.slice(AMBIENTACION.indexOf("El Califato zhalsemenida")), /suelo es tan rico en sal/, /muertos no se alzan/, /Hambrientos/, /ritos funerarios/, /necromancia/, /Cazadores de Brujas/), "ambientación (consultar_reglas ambientacion): la cadena");
  const sa = TEMAS.find((x) => x.id === "califato")!.publico ?? "";
  t(/suelo es tan rico en sal que los muertos no se alzan/.test(sa) && /necromancia/.test(sa) && /Cazadores de Brujas/.test(sa), "saber público del Califato: la cadena en una frase");
  t(caz.rasgos.length === 8 && caz.dadoGolpe === 10 && caz.equipo.includes("Frascos de sal (5)") && /Frascos de sal vienen del Califato/.test(caz.rasgos.join(" ")), "el Cazador sigue igual en mecánica (8 rasgos, dado 10, Frascos de sal)");
  const docs = readFileSync(new URL("../../docs/MUNDO.md", import.meta.url), "utf8");
  t(/sal → sin hambrientos → sin ritos → brujas necromantes → cazadores/.test(docs) && /Ṣalāḥ ad-Dīn/.test(docs) && /Zhal/.test(docs), "docs/MUNDO.md documenta la cadena, el califa y Zhal");
}

// ---- 9. qué criaturas son «alzadas»
{
  const alzadas = BESTIARIO.filter((c) => c.alzado).map((c) => c.nombre).sort();
  t(alzadas.join("|") === ["Draugr", "Gigante de hueso", "Ghul de las fosas", "Hambriento", "Hombre oso", "La Madre de los Hambrientos", "Ulfhedinn"].sort().join("|"), "alzadas: Hambriento, Ghul de las fosas, Gigante de hueso, Ulfhedinn, Hombre oso la Madre de los Hambrientos y el Draugr", alzadas.join());
  const noMuertoTemple = BESTIARIO.filter((c) => /no-muerto/.test(c.temple ?? "") && !c.alzado).map((c) => c.nombre);
  t(noMuertoTemple.join() === "Lich" && !buscarCriatura("Banshee del Velo")!.alzado && !buscarCriatura("Lich")!.alzado, "el resto de no-muertos por temple (Lich) y los espectros (Banshee del Velo) NO se excluyen: no dependen del suelo", noMuertoTemple.join());
  t(BESTIARIO.every((c) => esAlzado(c) === !!c.alzado), "esAlzado coincide con la marca del bestiario en las 50 criaturas");
  t(esAlzado({ nombre: "Zombi del cementerio", temple: "no-muerto torpe" }) && esAlzado({ nombre: "Esqueleto", temple: "no-muerto" }) && !esAlzado({ nombre: "Espectro", temple: "espectro" }) && !esAlzado({ nombre: "Lobo", temple: "bestia" }) && !esAlzado({ nombre: "Hambriento", alzado: false }), "esAlzado con criaturas inventadas por el DM (zombi, esqueleto) y con la marca explícita");
}

// ---- 10. encuentros: Zhal sin Hambrientos
{
  const RX0 = /Manada de Hambrientos|«(Hambriento|Ghul de las fosas|Gigante de hueso|Ulfhedinn|Hombre oso)|Ghul de las fosas|Esqueletos de|Ulfhedinn|Hombre oso en|Madre de los Hambrientos|Gigante de hueso/;
  const RX = { test: (x: string) => RX0.test(x.split("\n").filter((l) => !/^Bonus de la región/.test(l)).join("\n")) }; // la nota del bonus de la región dice «sin Hambrientos»
  const mk = (lugar?: string) => { const p = nuevaPartida(); normalizarPartida(p); ejecutar("tirar_don_arcano", { jugador: "Ana" }, p); ejecutar("guardar_personaje", { nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 9, pv_max: 100, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"], don_arcano: false, dote: "Terco" }, p); if (lugar) ejecutar("ubicacion", { lugar }, p); return p; };
  const sorteos = (p: any, d: object, n: number) => { const out: string[] = []; for (let i = 0; i < n; i++) { p.encuentros = []; out.push(sortearEncuentro(p, d)); } return out; };
  const fijos = (p: any, d: object) => { const out: string[] = []; for (let v = 1; v <= 1000; v++) { p.encuentros = []; iniciarRegistroDados([{ caras: 1000, valor: v }, { caras: 100, valor: 90 }, { caras: 100, valor: 90 }, { caras: 100, valor: 90 }]); out.push(sortearEncuentro(p, d)); } liberarDados(); return out; };
  const zhal = mk("Ciudad amurallada del Califato");
  t(zhal.mapa.lugares[zhal.mapa.posicion!].region === "Califato zhalsemenida", "el grupo está en Zhal (Ciudad amurallada del Califato)");
  const r1 = sorteos(zhal, { sin_jefe: true }, 1000);
  t(r1.length === 1000 && r1.every((x) => !RX.test(x)), "1000 sorteos en Zhal (dados reales): ni un Hambriento, ghul, esqueleto, gigante de hueso, hombre lobo/oso ni la Madre", String(r1.filter((x) => RX.test(x)).length));
  const r2 = fijos(zhal, { sin_jefe: true, dificultad: "mortal" });
  t(r2.every((x) => !RX.test(x)) && new Set(r2.map((x) => /Qué es: (.+?) \(/.exec(x)?.[1])).size >= 8, "los 1000 valores posibles del d1000 (dificultad mortal): ninguno es un muerto alzado, y hay variedad (≥ 8 encuentros distintos)", String(new Set(r2.map((x) => /Qué es: (.+?) \(/.exec(x)?.[1])).size));
  const r3 = sorteos(zhal, { sin_jefe: true, region: "Zhal" }, 300), r4 = sorteos(mk(), { sin_jefe: true, region: "Zhal" }, 300);
  t(r3.every((x) => !RX.test(x)) && r4.every((x) => !RX.test(x) && /Califato zhalsemenida/.test(x)), "forzando la región «Zhal» (alias) también: sin alzados y es la región del Califato");
  const r5 = sorteos(zhal, { tipo: "combate", dificultad: "dificil" }, 400);
  t(r5.every((x) => !RX.test(x)), "con jefes fuera de zona permitidos (400 sorteos de combate): tampoco sale la Madre ni sus crías");
  let jefes = 0, madre = 0, hambrientosJefe = 0;
  for (let i = 0; i < 400; i++) { zhal.encuentros = []; const x = sortearEncuentro(zhal, { jefe: "azar" }); if (/JEFE FUERA DE SU ZONA/.test(x)) { jefes++; if (/La Madre de los Hambrientos/.test(x.split("\n")[1] ?? "")) madre++; if (/plantilla «Hambriento»|Hambrientos \(\d|Ghuls de las fosas|Gigante de hueso/.test(x)) hambrientosJefe++; } }
  t(jefes > 300 && madre === 0 && hambrientosJefe === 0, "jefe fuera de su zona forzado 400 veces en Zhal: nunca la Madre de los Hambrientos ni servidores Hambrientos", `${jefes}/${madre}/${hambrientosJefe}`);
  // contraste: en Velmora SÍ salen
  const vel = mk(); const marca = fijos(vel, { sin_jefe: true, region: "La Marca Hueca", dificultad: "mortal" });
  t(marca.some((x) => /Manada de Hambrientos/.test(x)) && marca.some((x) => /Esqueletos de un campo de batalla/.test(x)) && fijos(vel, { sin_jefe: true, region: "Aldenmar", dificultad: "mortal" }).some((x) => /Ghul de las fosas/.test(x)), "contraste: en la Marca Hueca y Aldenmar los mismos 1000 valores SÍ dan Hambrientos, esqueletos y ghuls");
  const cien = sorteos(mk(), { sin_jefe: true, region: "Las Ciénagas de Hollín" }, 400);
  t(cien.some((x) => /Hambriento/.test(x)), "y en las Ciénagas salen Hambrientos como siempre");
  // los espectros no se excluyen (la Banshee del Velo, región de otra zona, pesa 0,25 en Zhal)
  const ban = fijos(zhal, { sin_jefe: true, tipo: "peligro", dificultad: "mortal" }).filter((x) => /Banshee/.test(x)).length;
  t(ban > 0, "los espectros no están vetados en Zhal (la Banshee puede salir: tipo peligro, 0,25 de peso de región ajena)", String(ban));
  // plantillas
  const alz = TABLA.filter((x) => x.alzados || (x.bestiario && buscarCriatura(x.bestiario)?.alzado)).map((x) => x.id).sort();
  t(alz.join() === "draugr_skandia,ghul,hambrientos,hombre_oso,hombre_oso_skandia,huesos,ulfhedinn,ulfhedinn_skandia", "plantillas de muertos alzados: hambrientos, ghul, huesos, ulfhedinn y hombre oso (más el draugr y las de Skandia)", alz.join());
  const hc = TABLA.find((x) => x.id === "huesos_caravana")!;
  t(hc.familia === "hallazgo" && hc.tipo === "hallazgo" && !hc.bestiario && !hc.alzados && hc.regiones.join() === "Califato" && hc.exclusiva === true && /no se alzan/.test(hc.quienes), "«Osamentas de una caravana» pasa a hallazgo conservado por la sal: ya no se levanta");
  t(!("no-muertos" in BONUS_REGION.Califato.familias) && /sin Hambrientos/.test(BONUS_REGION.Califato.nota), "el bonus del Califato ya no empuja a los no-muertos");
  t(TABLA.filter((x) => x.regiones.includes("Califato")).every((x) => x.familia !== "no-muertos"), "ninguna plantilla del Califato es de no-muertos");
  t(JEFES_FUERA.some((j) => buscarCriatura(j.bestiario)?.alzado), "(la Madre sigue en la tabla de jefes de Velmora)");
}

// ---- 11. aparecer_criatura y botín de criatura en Zhal
{
  const mk = (lugar: string) => { const p = nuevaPartida(); normalizarPartida(p); ejecutar("ubicacion", { lugar }, p); return p; };
  const zh = mk("Ciudad amurallada del Califato");
  const r: any = ejecutar("aparecer_criatura", { nombre: "Hambriento 1", plantilla: "Hambriento" }, zh);
  t(!r.error && /Aviso: no hay hambrientos ni muertos alzados en Zhal/.test(r.contenido) && /sal/.test(r.contenido) && /motivo narrativo explícito/.test(r.contenido), "aparecer_criatura Hambriento en Zhal: avisa al DM de que no hay hambrientos por la sal del suelo", String(r.contenido).slice(-160));
  t(!!zh.jefes["Hambriento 1"] || Object.keys(zh.jefes).length > 0, "y NO es un error duro: la criatura entra en escena");
  const r2: any = ejecutar("aparecer_criatura", { nombre: "Hambriento 2", plantilla: "Hambriento", motivo: "una bruja necromante lo alzó con un rito prohibido" }, zh);
  t(!r2.error && /por un motivo narrativo explícito \(«una bruja necromante lo alzó con un rito prohibido»\)/.test(r2.contenido) && !/Aviso: no hay hambrientos/.test(r2.contenido), "con motivo narrativo explícito: se permite y queda anotado (sin el aviso largo)");
  for (const n of ["Ghul de las fosas", "Gigante de hueso", "Ulfhedinn"]) { const z = mk("Ciudad amurallada del Califato"); const x: any = ejecutar("aparecer_criatura", { nombre: n }, z); t(!x.error && /no hay hambrientos ni muertos alzados en Zhal/.test(x.contenido), `${n} en Zhal: también avisa`); }
  for (const n of ["Banshee del Velo", "Lich", "Lobo de Ceniza", "Mantícora"]) { const z = mk("Ciudad amurallada del Califato"); const x: any = ejecutar("aparecer_criatura", { nombre: n }, z); t(!x.error && !/hambrientos|muertos alzados/.test(x.contenido), `${n} en Zhal: sin aviso (espectro, lich o no es un muerto alzado)`); }
  const al = mk("Aldenmar"); const x1: any = ejecutar("aparecer_criatura", { nombre: "Hambriento 1", plantilla: "Hambriento" }, al);
  t(!x1.error && !/Zhal|muertos alzados/.test(x1.contenido), "en Aldenmar un Hambriento no avisa de nada");
  const sin = nuevaPartida(); normalizarPartida(sin); const x2: any = ejecutar("aparecer_criatura", { nombre: "Hambriento 1", plantilla: "Hambriento" }, sin);
  t(!x2.error && !/Zhal/.test(x2.contenido), "y sin ubicación tampoco");
  // botín de criatura
  const b1: any = ejecutar("generar_botin", { origen: "saqueo", criatura: "Hambriento", region: "Zhal", cantidad: 1 } as any, mk("Aldenmar"));
  t(!b1.error && /no hay hambrientos ni muertos alzados en Zhal/.test(b1.contenido), "generar_botin de un Hambriento con región Zhal: aviso (el botín se genera igual)", String(b1.contenido).slice(0, 80));
  const b2: any = ejecutar("generar_botin", { origen: "saqueo", criatura: "Ghul de las fosas", cantidad: 1 } as any, zh);
  t(!b2.error && /no hay hambrientos ni muertos alzados en Zhal/.test(b2.contenido), "y por la posición del grupo (en Zhal) sin pasar región");
  const b3: any = ejecutar("generar_botin", { origen: "saqueo", criatura: "Hambriento", region: "La Marca Hueca", cantidad: 1 } as any, zh), b4: any = ejecutar("generar_botin", { origen: "saqueo", criatura: "Mantícora", region: "Califato", cantidad: 1 } as any, zh);
  t(!b3.error && !b4.error && !/muertos alzados en Zhal/.test(String(b3.contenido)) && !/muertos alzados en Zhal/.test(String(b4.contenido)), "ni un Hambriento con región de Velmora forzada ni una criatura que no es un muerto alzado avisan", String(b4.contenido).slice(0, 60));
  // estado del DM
  const est = textoMapa(zh.mapa), estV = textoMapa(mk("Aldenmar").mapa);
  t(/En Zhal \(el Califato\) el suelo es tan rico en sal que los muertos no se alzan: NO hay Hambrientos/.test(est) && !/NO hay Hambrientos/.test(estV), "estado del DM: en Zhal recuerda que no hay Hambrientos; en Velmora no lo dice");
}

// ---- 12. partidas existentes, prompt fijo y datos
{
  const fixture = JSON.parse(readFileSync(new URL("../fixtures/partida-mesa.json", import.meta.url), "utf8"));
  normalizarPartida(fixture);
  t(fixture.mapa.v === 4 && Object.values(fixture.mapa.lugares as Record<string, { region: string }>).every((l) => !enZhal(l.region)), "una partida guardada carga igual (mapa v4, sin lugares nuevos ni cambios de coordenadas)");
  const n = nuevaPartida(); normalizarPartida(n);
  t(Object.values(n.mapa.lugares).every((l) => l.region === "Aldenmar") && !JSON.stringify(n).includes("Ṣalāḥ") && !JSON.stringify(n).includes("alzado"), "el estado guardado no incluye nada nuevo: los lugares y el lore son datos de código");
  t(REGIONES_ALIAS_OK(), "regiones: «Zhal» y «Salah ad-Din» como alias del Califato");
  const s = sistemaWeb();
  t(s.length <= 67600, "prompt fijo ≤ 67.600", String(s.length));
  t(!/Ṣalāḥ|NECROMANCIA|Cadena: sal|Zhal es territorio|gigantes de hueso alzados|Salah ad-Din/.test(s), "el lore largo de Zhal (califa, cadena, suelo de sal) NO está en el prompt fijo");
  t(!/Dunas de huesos|Puerto de las Salinas|zhalsemenidas|OTRAS TIERRAS|Ruta fluvial/.test(s), "ni lo demás del lore de las zonas");
}
function REGIONES_ALIAS_OK(): boolean { const r = buscarRegion("Zhal"); return !!r && r === buscarRegion("Salah ad-Din") && r.alias!.includes("zhal"); }

// ---- 13. bandidos en las vías, contrabando y mercados de Zhal
{
  const ID = ["emboscada_ruta_sal", "esclavistas_caravana", "contrabandistas_sal", "mercado_negro"];
  const nuevas = ID.map((i) => TABLA.find((x) => x.id === i)!);
  t(nuevas.every((x) => !!x && x.exclusiva === true && x.regiones.join() === "Califato" && x.peligro <= 2 && !x.bestiario && !x.alzados), "4 plantillas nuevas: emboscada en la ruta de la sal, caravana de esclavistas, contrabandistas de sal y mercado negro (exclusivas de Zhal, peligro ≤ 2)");
  t(nuevas.find((x) => x.id === "esclavistas_caravana")!.tipo === "social" && nuevas.find((x) => x.id === "mercado_negro")!.tipo === "hallazgo" && nuevas.find((x) => x.id === "emboscada_ruta_sal")!.tipo === "combate" && /sin escenas gráficas/.test(nuevas.find((x) => x.id === "esclavistas_caravana")!.salida) && /Liberar a los cautivos/.test(nuevas.find((x) => x.id === "esclavistas_caravana")!.salida), "los esclavistas son un encuentro social con ganchos (liberar cautivos) y tono sobrio; el mercado, un hallazgo; la emboscada, un combate");
  t(TABLA.find((x) => x.id === "bandidos_dunas")!.peso === 9 && BONUS_REGION.Califato.familias.humanos === 2 && BONUS_REGION.Califato.familias.humanos > BONUS_REGION.Aldenmar.familias.humanos, "más peso a los bandidos: bandidos de las dunas de 6 a 9 y bonus de humanos 1,6 → 2 (el mayor de todas las regiones)");
  const mk = () => { const p = nuevaPartida(); normalizarPartida(p); ejecutar("tirar_don_arcano", { jugador: "Ana" }, p); ejecutar("guardar_personaje", { nombre: "Aldo", jugador: "Ana", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 100, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"], don_arcano: false, dote: "Terco" }, p); return p; };
  const nom = (x: string) => /Qué es: (.+?) \(/.exec(x)?.[1] ?? "";
  const fijos = (p: any, d: object) => { const out: string[] = []; for (let v = 1; v <= 1000; v++) { p.encuentros = []; iniciarRegistroDados([{ caras: 1000, valor: v }, { caras: 100, valor: 90 }, { caras: 100, valor: 90 }, { caras: 100, valor: 90 }]); out.push(sortearEncuentro(p, d)); } liberarDados(); return out; };
  const z = fijos(mk(), { sin_jefe: true, region: "Zhal" });
  const cuenta = (ls: string[], re: RegExp) => ls.filter((x) => re.test(nom(x))).length;
  const nBand = cuenta(z, /Bandidos de las dunas|Emboscada en la ruta de la sal/), nCar = cuenta(z, /Caravana de sal/);
  t(ID.every((i, k) => cuenta(z, new RegExp(nuevas[k].nombre.slice(0, 18))) > 0) && nBand / 1000 >= 0.2 && nBand > nCar, "en Zhal (1000 valores del d1000) salen las 4 nuevas y las emboscadas y bandidos son ≥ 20 % de los encuentros y más que las caravanas de sal", `${nBand}/${nCar}`);
  const fuera = ["Aldenmar", "Las Ciénagas de Hollín", "La Marca Hueca", "El Bosque de Velo Rojo", "Las Agujas de Vahl", "Karak-Dûm", "Islas del norte (Skandia)", "Mar abierto frente a la Ciudad-Faro", ""];
  const malas = fuera.filter((r) => fijos(mk(), { sin_jefe: true, dificultad: "mortal", ...(r ? { region: r } : {}) }).some((x) => nuevas.some((n) => nom(x) === n.nombre)));
  t(malas.length === 0, "las 4 plantillas NO salen en ninguna otra región (9 contextos × 1000 valores, dificultad mortal)", malas.join());
  // topes por nivel: a nivel 1-2 (tope 2) pueden salir; ninguna sube el peligro
  const n1 = mk(); n1.personajes["Aldo"].nivel = 1; const z1 = fijos(n1, { sin_jefe: true, region: "Zhal" });
  t(z1.every((x) => { const t0 = TABLA.find((p) => p.nombre === nom(x)); return !t0 || t0.peligro <= 2; }) && cuenta(z1, /Emboscada en la ruta de la sal|Caravana de esclavistas/) > 0, "topes por nivel intactos: a nivel 1 en Zhal solo salen encuentros de peligro ≤ 2 (y las nuevas, de peligro 2, sí)");
  // contrabando en el tesoro
  const T = ["sal_sin_tasar", "mercancia_robada", "salvoconducto_aduana_falso", "sellos_falsos", "grilletes_esclavista", "llave_grilletes"].map((i) => TESORO.find((x) => x.id === i)!);
  t(T.every((x) => !!x && x.exclusiva === true && x.regiones!.join() === "Califato" && x.valor_po > 0 && !x.criaturas) && new Set(T.map((x) => x.categoria)).size >= 4 && T.find((x) => x.id === "sal_sin_tasar")!.material === "sal", "tesoro de contrabando: 6 entradas solo del Califato (sal sin tasar, mercancía robada, salvoconducto y sellos falsos, grilletes y su llave) en categorías existentes");
  const vistos = new Set<string>(); for (let i = 0; i < 300; i++) { const r = generarBotinDe(mk(), { origen: "saqueo", cantidad: 5, peligro: 2, region: "Califato" }); for (const x of T) if (r.dm.includes(x.nombre)) vistos.add(x.id); }
  t(vistos.size >= 4, "en un saqueo en Zhal salen los objetos de contrabando", [...vistos].join());
  const alien = new Set<string>(); for (const reg of ["Aldenmar", "Ciénagas", "Marca Hueca"]) for (let i = 0; i < 100; i++) { const r = generarBotinDe(mk(), { origen: "saqueo", cantidad: 5, peligro: 3, region: reg }); for (const x of T) if (r.dm.includes(x.nombre)) alien.add(x.id); }
  t(alien.size === 0, "y no salen en Aldenmar, las Ciénagas ni la Marca Hueca");
  // lugar y lore
  const mn = LUGARES_FIJOS.find((l) => l.nombre === "Mercado negro del Califato")!;
  t(!!mn && mn.region === "Califato zhalsemenida" && mn.x < 800 && mn.y > 560 && /esclavos/.test(mn.descripcion) && textoZona("Mercado negro del Califato")!.includes("esclavos"), "lugar fijo «Mercado negro del Califato» (en su sitio, con su descripción sobria) y consultable");
  t(/ABUNDAN los BANDIDOS en las vías/.test(LORE_CALIFATO) && /MERCADO NEGRO/.test(LORE_CALIFATO) && /MERCADO DE ESCLAVOS/.test(LORE_CALIFATO) && /hecho de la ambientación/.test(LORE_CALIFATO) && /sin escenas gráficas ni glorificación/.test(LORE_CALIFATO) && /liberar cautivos, rutas de contrabando, mercaderes sin escrúpulos y cazadores de recompensas/.test(LORE_CALIFATO), "lore de Zhal: bandidos en las vías, mercado negro y de esclavos como hecho de ambientación, ganchos de juego y tono sobrio");
  t(/Llama Gris no manda en Zhal/.test(LORE_CALIFATO) && /califa Ṣalāḥ ad-Dīn persiguen el contrabando de sal/.test(LORE_CALIFATO), "la Llama no manda en Zhal; las aduanas del califa persiguen el contrabando de sal");
  t(/bandidos y los mercados sin licencia/.test(TEMAS.find((x) => x.id === "califato")!.rumor ?? "") && !TEMAS.find((x) => x.id === "califato")!.secreto, "saber: rumor del Califato con bandidos y mercados (sin secretos)");
  const mapa = consultarReglas("mapa");
  t(/MERCADO DE ESCLAVOS/.test(mapa) && /Mercado negro del Califato/.test(mapa), "consultar_reglas mapa trae el lore y el lugar");
  const doc = readFileSync(new URL("../../docs/MUNDO.md", import.meta.url), "utf8");
  t(/emboscada_ruta_sal/.test(doc) && /mercado negro/i.test(doc) && /esclavos/.test(doc), "docs/MUNDO.md documenta bandidos, mercado negro y esclavos");
  const sw = sistemaWeb();
  t(!/esclav|mercado negro|MERCADO DE ESCLAVOS|contrabandistas de sal|Mercado negro del Califato|ruta de la sal/i.test(sw) && sw.length <= 67600, "nada de esto está en el prompt fijo (y sigue ≤ 67.600)", String(sw.length));
  // el tablón de buscados de la Llama no cambia: sin cartel propio en Zhal
  const b = nuevaPartida(); normalizarPartida(b);
  t(!JSON.stringify(b).includes("esclav") && !JSON.stringify(b).includes("contrabando de sal"), "el estado guardado no incluye nada nuevo (todo son datos de código)");
}

console.log(`${ok} ok, ${mal} fallas`);
