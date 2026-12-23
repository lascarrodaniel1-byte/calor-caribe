// Las dos zonas nuevas del mapa: el Califato zhalsemenida y las Islas del norte (Skandia). Lore PÚBLICO (lo que sabe cualquiera que haya
// oído hablar de ellas), servido bajo demanda con consultar_reglas {tema: "mapa"} / {tema: "lugar"}: nada de esto va en el prompt fijo.
// Los nombres de lugares, los gentilicios y las coordenadas son PROPUESTAS a confirmar por el dueño (docs/MUNDO.md); no hay regentes ni facciones
// nuevos con secretos: lo que se cuenta aquí es lo que todo el mundo sabe.
import { buscarRegion, DESEMBOCADURA, ENTRADA_KARAK, KM_POR_PIXEL, KM_RIO, LUGARES_FIJOS, REGIONES, travesia, travesiaCostera, VEL_CARRACA_KMH, VEL_REMONTE_KMH, type LugarFijo } from "./mapa.js";

export const CALIFATO = "Califato zhalsemenida";
/** El califa de Zhal (nombre propio; solo lore público). El normalizador de nombres quita los signos diacríticos: también se encuentra como «Salah ad-Din». */
export const CALIFA = "Ṣalāḥ ad-Dīn";
export const SKANDIA = "Islas del norte (Skandia)";

export const LORE_CALIFATO = `### ${CALIFATO}, «Zhal» (otro continente, al suroeste; solo se llega por mar; «Zhal» es su nombre corto)
- Tierra: desierto de dunas anaranjadas (las Dunas de huesos, sembradas de osamentas de caravanas y bestias), con un oasis a los pies de la capital, una ciudad amurallada de torres de piedra clara. De día, calor y calima; de noche, frío seco; casi nunca llueve.
- Gobierno y gente (solo lo público): Zhal es territorio del califa ${CALIFA}, que lo manda desde la capital (su corte, por confirmar). Sus gentes, los zhalsemenidas (gentilicio propuesto), son mercaderes, salineros, caravaneros, escribas y soldados de aduanas.
- Riqueza: son MUY ricos porque tienen los MONOPOLIOS DE SAL. Toda la sal de calidad del mundo sale de sus salinas (Las Salinas del Califato) y se reparte por caravanas hasta el Puerto de las Salinas y de ahí por mar. En Velmora la sal es vida: los muertos sin rito de sal y fuego se levantan, así que la Llama Gris y la Inquisición dependen de esa sal, y los Frascos de sal de los Cazadores de Brujas vienen de allí.
- El suelo de sal: en Zhal el suelo es tan rico en sal que los muertos NO se alzan. No hay Hambrientos (ni esqueletos, ghuls o gigantes de hueso alzados) y por eso allí no se hace el rito funerario de sal y fuego que en Velmora impide que los muertos se levanten. Los espectros y los liches, que no dependen del suelo, no quedan excluidos.
- Brujas y Cazadores de Brujas: como los muertos no se alzaban solos, acudieron a Zhal muchas BRUJAS a practicar NECROMANCIA, y para perseguirlas nació el oficio de los CAZADORES DE BRUJAS. Cadena: sal → sin hambrientos → sin ritos → brujas necromantes → cazadores. El oficio llegó a Velmora con exiliados y mercenarios zhalsemenidas; allí aún lo conocen bien (y el que vuelve con el oficio a cuestas despierta recelos o respeto).
- Vías, contrabando y esclavitud: como Zhal es relativamente más pacífica (sin Hambrientos que amenacen los caminos), ABUNDAN los BANDIDOS en las vías (caravanas, rutas de sal, caminos a las Salinas y al oasis) y hay MUCHO MERCADO NEGRO (sal sin tasar, salvoconductos y sellos falsos, mercancía robada) y un MERCADO DE ESCLAVOS: la esclavitud existe en Zhal como hecho de la ambientación, sin que casi nadie la nombre en voz alta. Las aduanas del califa Ṣalāḥ ad-Dīn persiguen el contrabando de sal; con la trata, unos miran a otro lado y otros no. Ganchos: liberar cautivos, rutas de contrabando, mercaderes sin escrúpulos y cazadores de recompensas. Tono sobrio de dark fantasy: sin escenas gráficas ni glorificación. La Llama Gris no manda en Zhal.
- Encuentros típicos: caravanas de sal y sus escoltas, bandidos y emboscadas en las rutas de la sal, caravanas de esclavistas, contrabandistas, un mercado negro entre las dunas, cazadores de brujas, tormentas de arena, bestias de las dunas y restos de caravanas que la sal ha conservado (un hallazgo: nunca se levantan).`;

export const LORE_SKANDIA = `### ${SKANDIA} (archipiélago al noroeste; solo se llega por mar)
- Tierra: islas de roca y turba bajo la nieve, con una isla mayor de montaña blanca, fiordos y fortalezas de piedra oscura. Frío extremo: los INVIERNOS son LARGUÍSIMOS (la mayor parte del año) y casi no hay verano; ventiscas, nieve profunda y días muy cortos en invierno.
- Gobierno y gente (solo lo público): clanes de gente dura, marinera y pescadora, con jarls que mandan cada poblado y fortaleza (los skandios; gentilicio y títulos propuestos). El mayor poblado es el Puerto de Skandia.
- Berserkers: de aquí son los BERSERKERS. La tradición de elegir y criar a los guerreros de furia nació en estas islas; en Velmora se los ve como mercenarios, exiliados o gente que huyó del hielo.
- Wyrms y dragones: a veces los atacan. Un wyrm o un dragón baja sobre un poblado o una fortaleza (esporádico, peligro alto) y la gente lo cuenta como una desgracia del invierno.
- EL INVIERNO EMPUJA: el invierno dura 260 de los 360 días. Cuando el grano y la pesca no alcanzan, el jarl decide quién se queda y quién se embarca.
- LA SALIDA: en el corto otoño de las islas (días 160 a 199 del año: el final del verano y el principio del otoño en Velmora), antes de que el mar se hiele, las naves parten al sur. Unas saquean la costa, otras se alquilan como mercenarios (muchos acaban en la Compañía del Cuervo) y otras comercian con pieles, ámbar y hierro frío.
- No es maldad: son bocas que alimentar. Quien vuelve sin nada pierde el honor; quien no vuelve deja una ración más a los suyos. Y en la costa de Velmora, que teme sus velas en otoño, los mismos señores que los maldicen los contratan.
- Criaturas propias: el oso blanco de los fiordos, el draugr de los túmulos, el trol de escarcha, el jötunn (un gigante de hielo que habla y cobra el paso) y, en el mar del norte, la hafgufa que parece una isla. En los inviernos de hambre también rondan el wendigo, los hombres lobo y los hombres oso.
- Encuentros típicos: lobos y osos blancos, berserkers, hielo y ventisca, túmulos, troles y gigantes, wyverno y dragón joven de ceniza (ataque de wyrm).`;

/** ¿Es Zhal (el Califato zhalsemenida)? Por el nombre de su región o por cualquiera de sus alias («Zhal», «Califato»…). */
export function enZhal(region?: string): boolean {
  return !!region?.trim() && buscarRegion(region)?.tierra === "Califato";
}
/** ¿Es un muerto que se alza solo, sin rito de sal y fuego (Hambrientos, ghuls, esqueletos alzados…)? Los espectros y los liches no lo son: no dependen del suelo. */
export function esAlzado(c: { nombre: string; alzado?: boolean; temple?: string }): boolean {
  return c.alzado ?? (/no-?muerto/i.test(c.temple ?? "") && /hambrient|zombi|esquelet|cad[aá]ver|ghul|alzad/i.test(c.nombre));
}
/** Aviso al DM (no un error: puede forzarlo con un motivo narrativo explícito) de que un muerto alzado no existe en Zhal. */
export function avisoAlzadoEnZhal(nombre: string, motivo?: string): string {
  return motivo
    ? `🧂 ${nombre} en Zhal, por un motivo narrativo explícito («${motivo}»): el suelo de sal impide que los muertos se alcen solos; debe haber una causa concreta (necromancia, un cuerpo traído de fuera…) y que se note.`
    : `⚠ Aviso: no hay hambrientos ni muertos alzados en Zhal (el Califato): el suelo es tan rico en sal que los muertos no se alzan (por eso allí no se hace el rito de sal y fuego). ${nombre} no debería estar aquí. Si la historia lo exige (un cuerpo traído de fuera, la necromancia de una bruja), repite la llamada con motivo narrativo explícito; si no, elige otra criatura (encuentro).`;
}

const km = (n: number) => `${n} km`;
/** Travesías entre los puertos fijos (en línea recta; escala 1 px ≈ ${KM_POR_PIXEL} km, PROPUESTA). */
export function textoRutasMaritimas(): string {
  const p = (n: string) => LUGARES_FIJOS.find((l) => l.nombre === n)!;
  const pares: [string, string][] = [["Puerto de Aldenmar", "Puerto de las Salinas"], ["Embarcadero de Hollín", "Puerto de las Salinas"], ["Puerto de Aldenmar", "Puerto de Skandia"], ["Puerto de Skandia", DESEMBOCADURA], ["Puerto de las Salinas", DESEMBOCADURA]];
  const mar = pares.map(([a, b]) => {
    const t = travesia(p(a), p(b))!;
    return `- ${a} ↔ ${b}: ${km(t.km)} (≈ ${t.horas} h en carraca con viento normal, ${VEL_CARRACA_KMH} km/h; con viento favorable, menos; el DM tira el mar con nave {mar} y encuentro).`;
  });
  const costa = ["Puerto de Aldenmar", "Embarcadero de Hollín"].map((a) => { const t = travesiaCostera(p(a), p(DESEMBOCADURA))!; return `- ${a} ↔ ${DESEMBOCADURA} (costera, dentro de Velmora): ${km(t.km)} (≈ ${t.horas} h en carraca).`; });
  return [...mar, ...costa, `- Las Agujas de Vahl NO tienen puerto: no hay travesía a ellas ni desde ellas. Por mar solo se llega a la ${DESEMBOCADURA}; de ahí, río y tierra (ver «Ruta fluvial»).`].join("\n");
}

/** La ruta explícita a las Agujas de Vahl: desembocadura → río (remonte) → entrada de Karak-Dûm → a pie (propuesta a confirmar). */
export function textoRutaFluvial(): string {
  const f = (n: string) => LUGARES_FIJOS.find((l) => l.nombre === n)!;
  const a = f(ENTRADA_KARAK), g = REGIONES.find((r) => r.nombre === "Las Agujas de Vahl")!;
  const pie = Math.round(Math.hypot(a.x - g.x, a.y - g.y) / 10) * 10;
  return [
    "Las Agujas de Vahl son escarpadas y de montaña: desembarcar en ellas es demasiado peligroso, NO hay puerto y desde ellas NO se zarpa. Una travesía por mar con destino a ellas se reencamina (aviso al DM: «no hay puerto ni desembarco seguro en las Agujas: la ruta es por el río hasta la entrada de Karak-Dûm»). Camino explícito:",
    `1. 🌊 Por mar (desde Skandia, Zhal o los puertos de Velmora) hasta la ${DESEMBOCADURA} (${f(DESEMBOCADURA).x}, ${f(DESEMBOCADURA).y}), donde el río de Karak se une al mar.`,
    `2. 🛶 Remonte del río hasta la ${ENTRADA_KARAK}: ${KM_RIO} km (≈ ${Math.round(KM_RIO / VEL_REMONTE_KMH)} h a remo o sirga, ${VEL_REMONTE_KMH} km/h; en bote o barca, o a pie por la orilla). La carraca y la galera no pasan por el río.`,
    `3. ⛰️ A pie desde la entrada hasta las Agujas de Vahl: unos ${pie} km en línea recta por la cordillera (terreno difícil; los pasos y encuentros, de la región).`,
    "Al revés: de las Agujas a pie hasta la entrada de Karak-Dûm, río abajo hasta la desembocadura y allí se embarca.",
  ].join("\n");
}

const lineaLugar = (l: LugarFijo) => `- ${l.nombre} (${l.tipo}, ${l.region}) [x=${l.x}, y=${l.y}]: ${l.descripcion}`;

/** Las regiones del mapa con su lore público y los lugares fijos de las zonas nuevas (consultar_reglas {tema: "mapa"}). */
export function textoRegiones(): string {
  return [
    `## Regiones del mapa (${REGIONES.length}) y las dos tierras de ultramar`,
    `Velmora (continente central): ${REGIONES.filter((r) => !r.tierra).map((r) => r.nombre).join(", ")}. Su lore: consultar_reglas {tema: "ambientacion"}.`,
    "Fuera de Velmora hay dos masas de tierra, solo alcanzables por mar. Todo lo siguiente (nombres de lugares, gentilicios, escala y coordenadas) es una PROPUESTA a confirmar.",
    LORE_CALIFATO,
    LORE_SKANDIA,
    "### Lugares fijos de ultramar y puertos de Velmora (si el DM los nombra con ubicacion, se crean en su sitio)",
    LUGARES_FIJOS.map(lineaLugar).join("\n"),
    `### Travesías por mar (escala ${KM_POR_PIXEL} km por píxel del mapa, propuesta)`,
    textoRutasMaritimas(),
    "### Ruta fluvial a las Agujas de Vahl (propuesta)",
    textoRutaFluvial(),
  ].join("\n");
}

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
/** Ficha de una región o de un lugar fijo por nombre (para consultar_reglas {tema: "lugar"} cuando el lugar aún no está en el mapa de la partida). */
export function textoZona(nombre: string): string | null {
  const n = norm(nombre);
  if (n.length < 3) return null;
  const exacto = LUGARES_FIJOS.find((l) => norm(l.nombre) === n);
  if (!exacto && REGIONES.some((r) => !r.tierra && (norm(r.nombre) === n || norm(r.nombre).replace(/^(las?|el) /, "") === n))) return null; // «Aldenmar» es una región de Velmora, no el puerto
  const fijo = exacto ?? LUGARES_FIJOS.find((l) => norm(l.nombre).includes(n));
  if (fijo) return `${lineaLugar(fijo).slice(2)}\n(Lugar fijo del mapa; propuesta a confirmar.)`;
  const r = REGIONES.find((x) => x.tierra && (norm(x.nombre) === n || x.alias?.some((a) => n.includes(a))));
  if (r) return r.tierra === "Califato" ? LORE_CALIFATO : LORE_SKANDIA;
  return null;
}
