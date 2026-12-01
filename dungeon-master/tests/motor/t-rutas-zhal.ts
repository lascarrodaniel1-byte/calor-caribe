// Rutas de las Agujas de Vahl (por el río) y Zhal (el Califato, territorio del califa Ṣalāḥ ad-Dīn). Todo el lore nuevo, los nombres de lugares, las coordenadas
// y las velocidades son PROPUESTAS a confirmar (docs/MUNDO.md).
// Bloque 1, rutas: NO se viaja por mar directamente a las Agujas ni desde ellas (escarpadas, sin puerto ni desembarco seguro). Desde el mar se desembarca en la
// desembocadura del río de Karak, se remonta el río (4 km/h) hasta la entrada de Karak-Dûm y desde allí se entra a pie. Skandia, Zhal y los puertos de Velmora
// conectan con la desembocadura por mar. El viaje directo se reencamina con un «Aviso:» solo para el DM.
// Bloque 2, Zhal: ver más abajo.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { asegurarLugar, buscarRegion, DESEMBOCADURA, ENTRADA_KARAK, KM_RIO, LUGARES_FIJOS, mapaVacio, moverGrupo, REGION_AGUJAS, REGLAS_MAPA, tierraDeRegion, travesia, travesiaCostera, VEL_REMONTE_KMH, type EstadoMapa } from "../../src/mapa.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { textoRutaFluvial, textoRutasMaritimas } from "../../src/zonas.ts";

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

console.log(`${ok} ok, ${mal} fallas`);
