// Que al DM no se le olviden cosas ni deje de actualizarlas:
// 1) un LIBRO DE SUCESOS automático: el programa anota solo lo que el DM registra (lugares, PNJ, cambios de ficha, trama, experiencia, muertes), con la hora;
// 2) un REPASO tras cada turno: pistas deterministas de lo que la narración cuenta y el DM no registró, y el texto para que una segunda pasada,
//    corta y centrada en el registro, lo ponga al día con las mismas herramientas.
import type { Partida } from "./estado.js";
import { conQueAtar, reglasAtaduras } from "./ataduras.js";
import { textoReloj } from "./espacio.js";
import { constaMuerto, GIRO_FINAL, muertosSoloEnElRelato, RITMO } from "./narrativa.js";

import { fugasDeSaber } from "./saber.js";
const MAX_SUCESOS = 40; // el libro viaja en cada guardado de la partida: corto

const hora = (p: Partida) => (p.reloj ? textoReloj(p.reloj).replace(/ \(.*\)$/, "") : "");

/** Anota un suceso del libro (sin repetir el último). */
export function anotarSuceso(partida: Partida, texto: string): void {
  if (!texto) return;
  const l = (partida.sucesos ??= []);
  const linea = `${hora(partida)}: ${texto}`.replace(/^: /, "");
  if (l[l.length - 1] === linea) return;
  l.push(linea.slice(0, 220));
  while (l.length > MAX_SUCESOS) l.shift();
}

/** Lo que el DM acaba de registrar con una herramienta (ya validado), pasado al libro de sucesos. */
export function sucesoDeHerramienta(partida: Partida, nombre: string, entrada: unknown, contenido: string, aviso?: string): void {
  const e = (entrada ?? {}) as Record<string, unknown>;
  const primera = (aviso || contenido).split("\n")[0].replace(/^\S*\s{1,2}(?=\p{L})/u, "").slice(0, 160);
  switch (nombre) {
    case "ubicacion":
      if (e.viajando_hacia) anotarSuceso(partida, `🧭 de camino a ${e.viajando_hacia}`);
      else if (e.lugar) anotarSuceso(partida, `🗺 ${e.lugar}${e.region ? ` (${e.region})` : ""}`);
      break;
    case "pnj":
      anotarSuceso(partida, `👤 ${e.nombre}${e.rol ? `, ${e.rol}` : ""}${e.actitud ? ` · actitud: ${e.actitud}` : ""}${e.estado ? ` · ${e.estado}` : ""}${e.dijo ? ` · dijo: «${String(e.dijo).slice(0, 80)}»` : ""}`);
      break;
    case "trama":
      for (const l of contenido.split("\n")) if (/^(Arco (abierto|cerrado)|Pista revelada)/.test(l)) anotarSuceso(partida, `📖 ${l.slice(0, 160)}`);
      break;
    case "modificar_personaje":
      if (!aviso) break; // sin cambios a la vista no hay suceso (quedaban líneas «✎ actualizada:»)
      anotarSuceso(partida, `✎ ${primera}`);
      break;
    case "experiencia": case "subir_nivel": case "eleccion_nivel": case "detener_hemorragia": case "anotar_herida":
      anotarSuceso(partida, `✎ ${primera}`);
      break;
    case "buscados":
      if (["aceptar", "entregar", "capturar", "abandonar", "cartel"].includes(String(e.accion))) anotarSuceso(partida, `📜 ${primera}`);
      break;
    case "crear_objeto": case "behelit": case "regente":
      anotarSuceso(partida, `✎ ${nombre}: ${primera}`);
      break;
  }
}

export function textoSucesos(partida: Partida, n = 12): string {
  // Los 📖 (arcos y pistas) ya están en la trama; el resto, recortado: lo largo (diálogos, actitudes) vive en PNJ y secuencia.
  const l = (partida.sucesos ?? []).filter((x) => !/^📖|: 📖/.test(x)).slice(-n);
  // Lo dicho por un PNJ ya está en su ficha («Ya ha dicho»): el libro solo anota que se registró.
  const corto = (x: string) => { x = x.replace(/ · dijo: «[^»]*»?$/, ""); return x.length > 150 ? x.slice(0, 149).trimEnd() + "…" : x; };
  return l.length ? `## Libro de sucesos (lo que ya has registrado, en orden; los últimos ${l.length})\n${l.map((x) => `- ${corto(x)}`).join("\n")}` : "";
}

const sinMarca = (t: string) => t.split("<<secuencia")[0];
const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/** Lo que la narración cuenta y las herramientas del turno no reflejan (sugerencias para el repaso; pueden ser falsas alarmas). */
export function pistasDeRepaso(partida: Partida, d: { texto: string; llamadas: string[]; relojAntes?: number }): string[] {
  const t = sinMarca(d.texto);
  const usa = (...n: string[]) => d.llamadas.some((l) => n.includes(l));
  const pistas: string[] = [];
  if (partida.reloj && d.relojAntes !== undefined && partida.reloj.segundos - d.relojAntes <= 600 && /\b(amanece|anochece|atardece|al día siguiente|a la mañana siguiente|horas después|pasan? (varias |unas |dos |tres |media |una |un par de )?(horas?|días)|toda la noche|una hora (después|más tarde)|dormís|duermen|descansan hasta)\b/i.test(t))
    pistas.push("La narración hace pasar tiempo (horas, noche o días) pero el reloj apenas se movió: usa tiempo {avanzar} o descanso.");
  const pend = partida.botinPendiente;
  const hayPend = !!pend && (pend.oro > 0 || pend.objetos.length > 0);
  // generar_botin NO registra nada: el oro es siempre una sugerencia y los objetos solo quedan creados ([O#]); hay que pasarlos con modificar_personaje
  if (hayPend && !usa("modificar_personaje") && pend!.avisos < 2) {
    pend!.avisos++;
    pistas.push(`El botín generado sigue sin aplicar${pend!.oro ? `: ${pend!.oro} po sugeridas (modificar_personaje {oro_cambio})` : ""}${pend!.objetos.length ? `${pend!.oro ? " y " : ": "}objetos ${pend!.objetos.join(", ")} (modificar_personaje {agregar_objetos}, nombre exacto con su [O#])` : ""}. Regístralo a quien lo recogió; si nadie lo recogió, ignóralo. Sin doble conteo: lo ya registrado no se repite.`);
  }
  if (!hayPend && /\b\d+\s*(po|piezas? de oro|monedas?|platas?|cobres?|pc)\b/i.test(t) && !usa("modificar_personaje"))
    pistas.push("Se habla de dinero (cobros, pagos, botín) y no registraste cambios de oro: modificar_personaje {oro_cambio}.");
  if (!hayPend && /\b(recoge|recogen|coge|toma|se lleva|le entrega|te entrega|le da|te da|regala|compra|compran|vende|encuentra entre|saquea|se guarda)\b/i.test(t) && !usa("modificar_personaje", "crear_objeto"))
    pistas.push("Alguien gana, da, compra o pierde objetos y no registraste cambios de inventario: modificar_personaje {agregar_objetos|quitar_objetos}.");
  const conocidos = new Set([...Object.values(partida.personajes).flatMap((p) => [p.nombre, p.jugador ?? ""]), ...Object.keys(partida.pnjs ?? {}), ...Object.keys(partida.jefes ?? {})].filter(Boolean).map(norm));
  const nuevos = new Set<string>();
  for (const m of t.matchAll(/(?<![\wáéíóúñÁÉÍÓÚÑ])(?:llamad[oa]|se llama|responde al nombre de|conocid[oa] como|de nombre|[Mm]e llamo|[Mm]i nombre es|(?:[ÉEée]l|[Ee]lla|[ÉEée]ste?|[ÉEée]sta) es)\s+([A-ZÁÉÍÓÚÑ][\wáéíóúñ'-]+(?:\s+(?:de|del|la|el)?\s*[A-ZÁÉÍÓÚÑ][\wáéíóúñ'-]+)?)/g)) {
    const n = m[1].trim();
    if (!conocidos.has(norm(n)) && ![...conocidos].some((c) => c.includes(norm(n)) || norm(n).includes(c))) nuevos.add(n);
  }
  if (nuevos.size && !usa("pnj")) pistas.push(`Aparecen personajes con nombre que no están en la lista de PNJ: ${[...nuevos].join(", ")} (pnj {nombre, rol, actitud, quiere}).`);
  if (/\b([Ll]legan?|[Ee]ntran? en|[Ee]ntras en|[Aa]lcanzan?|[Cc]ruzan?|[Ss]alen? de|[Pp]arten? hacia|[Ss]e dirigen a)\s+(?:a |al |en |hacia )?(?:la |el |las |los )?[A-ZÁÉÍÓÚÑ]/.test(t) && !usa("ubicacion"))
    pistas.push("El grupo parece cambiar de lugar y no registraste la ubicación: ubicacion {lugar}.");
  else if (!usa("ubicacion", "viajar")) { const s = sitioNuevo(partida, t); if (s) pistas.push(s); }
  if (/\b(sangra|herid[oa]|se rompe|se fractura|cojea|queda inconsciente|cae inconsciente|envenenad[oa]|quemadur)/i.test(t) && !usa("anotar_herida", "condicion", "modificar_personaje", "atacar", "detener_hemorragia", "danar_criatura"))
    pistas.push("Alguien sale herido, envenenado o inconsciente y no registraste heridas, hemorragia ni condiciones (anotar_herida / condicion «hemorragia»).");
  if (/\b(promete|prometen|jura|juran|acuerdan|se compromete|queda en|te debe|le debe|deuda|trato hecho)\b/i.test(t) && !usa("anotar_mundo", "pnj", "trama"))
    pistas.push("Hay una promesa, una deuda o un trato en la escena que no está anotado: anotar_mundo o la trama (para que no se olvide).");
  for (const x of muertosSoloEnElRelato(partida, t)) pistas.push(`El motor tiene en pie a «${x.nombre}» (${x.pv} PV) y la narración lo da por muerto: si ha muerto, pnj {nombre: «${x.nombre}», estado: «muerto»}; si no, nada.`);
  pistas.push(...pistasDeAtraso(partida, t, d.llamadas));
  for (const x of fugasDeSaber(partida, t)) pistas.push(`La narración parece soltar un secreto de «${x.nombre}» que el mundo aún no sabe: si ya es público (lo contó un testigo, lo publicaron los jugadores) regístralo con saber {accion: revelar, tema: «${x.nombre}»}; si fue un desliz, que ningún PNJ lo repita.`);
  return pistas;
}

const SITIOS = "celdas|calabozos?|mazmorras?|cuartel|armeria|muelles?|embarcadero|barcaza|puerto|lonja|salazon|taberna|posada|mercado|plaza|templo|capilla|cripta|catacumbas|cementerio|alcantarillas?|canal|almacen|bodega|torre|castillo|mansion|biblioteca|herreria|forja|enfermeria|hospital|puente|mina|cueva|bosque|aldea|granja|molino|prision|palacio";
const LLEGAR = new RegExp(`\\b(?:llega[ns]?|llegais|entra[ns]?|entrais|baja[ns]?|bajais|sube[ns]?|alcanza[ns]?|cruza[ns]? la puerta|irrumpe[ns]?|desemboca[ns]?|se adentra[ns]?)\\s+(?:juntos\\s+)?(?:a|al|en|hasta|hacia|con [^.,;]{1,40}? (?:a|al|en|hasta))\\s*(?:el|la|las|los)?\\s*(?:pasillo de las |patio del |zona de )?(${SITIOS})\\b`);
/** Llegan a un sitio con nombre común («entran en las celdas», «llegan al embarcadero») que no es el del mapa (partida real: media tarde jugada en un canal que el mapa nunca supo). */
function sitioNuevo(partida: Partida, texto: string): string {
  const m = LLEGAR.exec(norm(texto)), aqui = partida.mapa?.lugares[partida.mapa.posicion ?? ""];
  if (!m || !aqui || partida.combate || norm(aqui.nombre).includes(m[1]!.replace(/s$/, ""))) return "";
  return `El mapa dice que el grupo está en «${aqui.nombre}» y la narración los lleva a otro sitio (${m[1]}): si ha llegado EL GRUPO (no solo un PNJ), ubicacion {lugar: nombre corto y propio del sitio, cerca_de: «${aqui.nombre}», direccion, tipo, descripcion, dentro}; reutiliza el nombre si ya está en el mapa. Si no, nada.`;
}

const PALABRA_VACIA = /^(casa|calle|camino|puerta|torre|gran|vieja|viejo|nueva|nuevo|sobre|entre|desde|hacia)$/;
/** Cada cuántos turnos sin avance se pide poner al día la trama. */
const TURNOS_TRAMA = 5;
/** Cada cuántos turnos sin ningún arco abierto se pide abrirlo (con la historia ya en marcha y fuera de combate). */
const TURNOS_SIN_ARCO = 3;
/** Una historia en marcha sin arco: sin él no hay inicio, nudo ni desenlace, ni experiencia al cerrarlo (pasó en partida real: 89 turnos en modo ahorro sin abrir ninguno). */
function avisoSinArco(partida: Partida): string {
  const tr = partida.trama, n = partida.secuencia?.total ?? 0;
  if (!tr || tr.arcos?.length || partida.combate || n < TURNOS_SIN_ARCO || n % TURNOS_SIN_ARCO || !(tr.objetivo || tr.situacion)) return "";
  const ata = conQueAtar(partida);
  return `No hay ningún arco abierto y la historia ya está en marcha: ábrelo ahora con lo que YA ha pasado, sin inventar personajes ni hechos: UNA acción trama {abrir_arco: nombre corto, premisa, quien, quiere, porque, si_nadie_lo_frena${ata ? ", ata" : ""}${(tr.amenaza ?? "").trim().length < 20 ? ", amenaza" : ", amenaza (nueva: la de ahora puede estar vieja), objetivo"}}, cada campo una frase concreta de más de 12 letras; quien = el rival que la mueve y sigue libre (nunca un personaje jugador ni alguien ya preso o muerto; si no tiene nombre, su papel), y quiere y porque son los SUYOS: un motivo humano (dinero, poder, miedo, venganza, familia).${ata ? ` ${ata}` : ""} Lo que hay: objetivo «${tr.objetivo}»${tr.situacion ? `; situación «${tr.situacion}»` : ""}${tr.amenaza ? `; amenaza «${tr.amenaza}»` : ""}. Es obligatorio en este repaso.`;
}
/** Un arco abierto que pasa de su ritmo sin moverse: ¿ya cambió de fase o se resolvió? (cada TURNOS_SIN_ARCO turnos). */
function avisoArcoParado(partida: Partida): string {
  if (partida.combate) return "";
  const a = partida.trama?.arcos?.find((x) => x.turnos_fase >= RITMO[x.fase] && (x.turnos_fase - RITMO[x.fase]) % TURNOS_SIN_ARCO === 0);
  if (!a) return "";
  const mover = a.fase === "inicio" ? "si ya hubo giro, coste o decisión difícil, trama {avanzar_arco, fase: nudo, hito: qué pasó}" : a.fase === "nudo" ? reglasAtaduras(partida) && a.turnos_fase >= GIRO_FINAL ? "si en este turno averiguaron, consiguieron o perdieron algo, eso ya es el desenlace: trama {avanzar_arco, fase: desenlace, hito: qué pasó}" : "si ya se encamina a su final, trama {avanzar_arco, fase: desenlace, hito: qué pasó}" : "si ya se resolvió, trama {cerrar_arco, conseguido, costo} con el nuevo objetivo y proximo_paso";
  return `El arco «${a.nombre}» lleva ${a.turnos_fase} turnos en su ${a.fase} (${a.premisa}${a.hito ? `; último hito: ${a.hito}` : ""}): ${mover}; solo con lo ya narrado. Si no ha pasado, nada.`;
}

/** De quién habla la amenaza, si consta muerto y nadie vivo en escena se llama igual («el vigía»). */
function muertoDeLaAmenaza(partida: Partida, amenaza: string): string {
  const pnjs = Object.values(partida.pnjs ?? {}), a = norm(amenaza), cabeza = (n: string) => norm(n).split(/[^a-zñ]+/).find((w) => w.length > 3) ?? "";
  return pnjs.find((x) => constaMuerto(x.estado) && cabeza(x.nombre) && new RegExp(`\\b${cabeza(x.nombre)}\\b`).test(a) && !pnjs.some((y) => y.en_escena && !constaMuerto(y.estado) && cabeza(y.nombre) === cabeza(x.nombre)))?.nombre ?? "";
}

/** Lo que se queda viejo en silencio: un viaje sin cerrar al llegar, la trama parada y una hemorragia que ya atienden. */
function pistasDeAtraso(partida: Partida, texto: string, llamadas: string[]): string[] {
  const usa = (n: string) => llamadas.includes(n), out: string[] = [], t = norm(texto);
  const destino = partida.mapa?.ruta && partida.mapa.lugares[partida.mapa.ruta.hasta];
  if (destino && !usa("ubicacion") && !usa("viajar")) {
    const claves = norm(destino.nombre).split(/[^a-zñ]+/).filter((x) => x.length > 4 && !PALABRA_VACIA.test(x));
    if (claves.some((x) => t.includes(x)) && /\b(llega\w*|entra\w*|cruza\w*|alcanza\w*|dentro|patio|verja|porton|umbral|ante (la|el))\b/.test(t))
      out.push(`El viaje a «${destino.nombre}» sigue abierto en el mapa: si el grupo ya ha llegado, ubicacion {lugar: «${destino.nombre}»} sin viajando_hacia; si aún va de camino, nada.`);
  }
  const tr = partida.trama;
  const parados = (tr?.sin_avance ?? 0) + 1;
  if (tr && (tr.objetivo || tr.situacion) && parados >= TURNOS_TRAMA && parados % TURNOS_TRAMA === 0 && !usa("trama"))
    out.push(`La trama lleva ${parados} turnos sin tocarse. Dice: objetivo «${tr.objetivo}»${tr.paso ? `; próximo paso «${tr.paso}»` : ""}${tr.situacion ? `; situación «${tr.situacion}»` : ""}${tr.amenaza ? `; amenaza «${tr.amenaza}»` : ""}. Si ya no es cierto, trama {objetivo?, proximo_paso?, situacion?, amenaza?} con lo de ahora; si sigue igual, nada.`);
  const seis = tr?.seis_turnos ?? 0;
  if (tr && seis >= TURNOS_TRAMA && seis % TURNOS_TRAMA === 0) out.push(`La amenaza lleva ${seis} turnos a 6/6 («${tr.amenaza}»): si ya golpeó, o la historia la dejó atrás, trama {amenaza: la de ahora, con quién, qué quiere y su plazo}; solo con lo ya narrado.`);
  const muerto = tr?.amenaza && !usa("trama") && (partida.secuencia?.total ?? 0) % TURNOS_SIN_ARCO === 0 ? muertoDeLaAmenaza(partida, tr.amenaza) : "";
  if (muerto) out.push(`La amenaza lleva el nombre de ${muerto}, que ya ha muerto («${tr!.amenaza}»): trama {amenaza: la de ahora, con quién, qué quiere y su plazo}; solo con lo ya narrado.`);
  const sinArco = avisoSinArco(partida);
  if (sinArco) out.push(sinArco);
  const parado = usa("trama") ? "" : avisoArcoParado(partida);
  if (parado) out.push(parado);
  if (!usa("detener_hemorragia") && /\b(cirujan|sanador|curander|medic[oa]|venda|sutur|cose|tapona|torniquete|cauteriz)/.test(t))
    for (const p of Object.values(partida.personajes)) if (p.condiciones.some((c) => /^hemorragia/i.test(c)))
      out.push(`${p.nombre} sigue con hemorragia y la narración cuenta que lo atienden: si ya le han cortado la sangre, detener_hemorragia {paciente: «${p.nombre}», sanador: quien lo atiende, metodo: «medicina», bono_medicina: 5 si es cirujano}; si solo empiezan, nada.`);
  return out;
}

/** El reloj avanza una sola vez por turno en los registros de después de narrar (el DM lo sumaba al decidir y otra vez al contarlo). */
export const relojYaMovido = (partida: Partida, accion: string, antes?: number): string | null =>
  accion === "tiempo" && antes !== undefined && partida.reloj && partida.reloj.segundos !== antes ? `El reloj ya avanzó en este turno (${textoReloj(partida.reloj)}): no se suma otra vez.` : null;

// ---- Defensas contra la «doble tirada» (una acción de un jugador que enseña dos tiradas 🎲/⚔ en pantalla)

/** Lo único que el REPASO puede ejecutar: registrar lo narrado (hora, lugar, PNJ, ficha, objetos, oro, heridas, condiciones, trama, notas).
 *  Todo lo que tira dados visibles, ataca, daña o resuelve el combate queda fuera: eso ya se resolvió en el turno. */
const REPASO_PERMITIDAS = new Set([
  "tiempo", "pasar_tiempo", "descanso", "sustento", "clima", "ubicacion", "plano", "pnj", "saber", "trama", "anotar_mundo", "crear_objeto", "examinar_objeto",
  "modificar_personaje", "guardar_personaje", "anotar_herida", "detener_hemorragia", "condicion", "experiencia", "subir_nivel", "eleccion_nivel",
  "buscados", "idioma", "dote", "montura", "empunar", "mascota", "estilo_combate", "papeles", "terminar_combate", "usar_recurso",
]);

/** Si el repaso no puede ejecutar esta acción, el mensaje que se le devuelve (null = vale). `modificar_personaje {tipo_dano}` tira la salvación del estado: tampoco. */
export function rechazoDeRepaso(accion: string, datos: unknown): string | null {
  const d = (datos ?? {}) as { tipo_dano?: unknown; objetivo?: unknown; objetivos?: unknown };
  const conTipoDano = accion === "modificar_personaje" && !!d.tipo_dano;
  // usar_recurso con objetivos (Aliento de ácido, Pulso, Destello) tira salvaciones y daño: eso se resuelve en el turno, no en el repaso.
  const conObjetivos = accion === "usar_recurso" && (!!d.objetivo || (Array.isArray(d.objetivos) && d.objetivos.length > 0));
  if (REPASO_PERMITIDAS.has(accion) && !conTipoDano && !conObjetivos) return null;
  return `El repaso no tira dados ni resuelve ataques, daño o combate (${accion}${conTipoDano ? " con tipo_dano" : conObjetivos ? " con objetivos" : ""}): lo que pasó ya se resolvió en el turno. Si algo narrado no quedó registrado, anótalo con las herramientas de registro (ficha, lugar, hora, PNJ, trama, notas); si no, responde «ok».`;
}

const PROVISION = /^(?:x?\d+\s*(?:x\s*)?)?(?:raci[oó]n|raciones|odres?|agua|cantimplora|provisi[oó]n|provisiones)\b/i;
/** El sustento ya gastó la comida y el agua del turno: el registro no las quita otra vez (pasó en partida real: una comida, tres raciones). Null = no queda nada que registrar. */
export function sinDoblarSustento(accion: string, datos: unknown, llamadas: string[]): unknown {
  const d = datos as { quitar_objetos?: unknown } | null;
  if (accion !== "modificar_personaje" || !llamadas.includes("sustento") || !d || !Array.isArray(d.quitar_objetos)) return datos;
  const quedan = d.quitar_objetos.filter((x) => !PROVISION.test(String(x).trim()));
  if (quedan.length === d.quitar_objetos.length) return datos;
  const { quitar_objetos: _, ...resto } = d as Record<string, unknown>;
  if (quedan.length) return { ...resto, quitar_objetos: quedan };
  return Object.keys(resto).some((k) => !["nombre", "motivo"].includes(k)) ? resto : null;
}

const REPETIBLES = new Set(["tirar_dados", "prueba", "atacar"]);
const forma = (v: unknown): unknown => typeof v === "string" ? v.trim().toLowerCase().replace(/\s+/g, " ") : Array.isArray(v) ? v.map(forma) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => [k, forma(x)])) : v;

/** Clave de una tirada que, repetida idéntica en el mismo turno, casi seguro es un duplicado del modelo (misma acción y mismos datos): tirar_dados, prueba y,
 *  fuera de combate, atacar (en combate la economía del asalto ya rechaza el ataque de más: los ataques múltiples son legítimos). Null = no se vigila:
 *  otras acciones, `repetir: true` (el DM pide expresamente otra) o datos que no son un objeto. Otro motivo, otro personaje u otra CD dan otra clave. */
export function claveDeTirada(accion: string, datos: unknown, enCombate: boolean): string | null {
  if (!REPETIBLES.has(accion) || !datos || typeof datos !== "object" || Array.isArray(datos)) return null;
  if (accion === "atacar" && enCombate) return null;
  const { repetir, ...resto } = datos as Record<string, unknown>;
  if (repetir === true) return null;
  return `${accion}|${JSON.stringify(forma(resto))}`;
}

/** La misma prueba de la misma persona en el turno aunque cambien el motivo, la CD o la ventaja («por la ventana» / «por el postigo»). Null = no se vigila. */
export function clavePrueba(accion: string, datos: unknown): string | null {
  if (accion !== "prueba" || !datos || typeof datos !== "object" || Array.isArray(datos)) return null;
  const d = datos as Record<string, unknown>;
  if (d.repetir === true || !d.quien || d.tipo === "salvacion") return null; // dos salvaciones en un turno son dos peligros
  return JSON.stringify(forma([d.quien, d.habilidad ?? d.atributo ?? "", d.objetivo ?? ""]));
}
/** Acciones que corrigen lo que cuenta en una prueba: tras ellas, pedir otra vez la misma prueba la RECALCULA con los mismos dados. */
export const CORRIGEN_PRUEBA = ["modificar_personaje", "empunar", "condicion"];
export const avisoPruebaHecha = (anterior: string): string =>
  `YA TIRADA en este turno esa prueba de esa persona: no se vuelve a tirar por cambiar el motivo o la CD. Usa este resultado: ${anterior}\nSolo si es OTRA acción distinta del jugador, repite la llamada con repetir: true. Si la ficha estaba mal, corrígela (modificar_personaje) y vuelve a pedir la prueba: se recalcula con los mismos dados.`;

/** Lo que recibe el DM cuando pide por segunda vez la misma tirada en el turno: el resultado anterior, sin tirar ni avisar en pantalla. */
export const avisoYaTirado = (anterior: string): string =>
  `YA TIRADO en este turno (misma acción y mismos datos): no se vuelve a tirar. Usa este resultado: ${anterior}\nSi de verdad quieres OTRA tirada idéntica (otro golpe del mismo tipo), repite la llamada con repetir: true.`;

/** El texto de la segunda pasada: solo registrar, sin narrar. */
/** Si el DM resolvió las tiradas pero terminó sin escribir la narración, se le pide una segunda vez, sin herramientas. */
export function promptNarrar(d: { acciones: string; resultados: string; estado: string }): string {
  return [
    "# NARRA AHORA (sin herramientas)",
    "En este turno ya resolviste las acciones de los jugadores con tus herramientas, pero terminaste SIN escribir la narración. Escríbela ahora, en español, como lo haría el Dungeon Master: 1 a 3 párrafos cortos (máximo ~120 palabras por jugador) que cuenten lo que ocurrió con los resultados de abajo (no repitas cifras ni tiradas, no cambies ningún resultado, no hagas tiradas nuevas; si algo que intentaron no tiene resultado abajo, aún no ha ocurrido: no cuentes si sale bien o mal, déjalo a punto de empezar) y termina con lo que ven y pueden hacer los personajes a continuación.",
    `\n## Acción de los jugadores\n${d.acciones}`,
    `\n## Lo que resolviste en este turno (resultados de tus herramientas)\n${d.resultados.slice(0, 6000) || "(nada registrado)"}`,
    `\n## Estado actual\n${d.estado}`,
  ].join("\n");
}

export function promptRepaso(d: { acciones: string; texto: string; llamadas: string[]; pistas: string[]; estado: string }): string {
  return [
    "# REPASO DE REGISTRO (no narres: solo registra)",
    "Acabas de narrar un turno de la partida. Esta segunda pasada es breve y solo sirve para que NADA se quede sin registrar ni se olvide. Compara lo narrado con el estado y, con las herramientas del motor, registra lo que falte:",
    "- hora y lugar (tiempo, ubicacion), personajes nuevos o que cambian de actitud/estado (pnj), objetos ganados, perdidos o gastados, oro, heridas, condiciones y PV (modificar_personaje, anotar_herida, condicion), trama (trama), y los detalles que deben recordarse siempre: nombres, precios, promesas, deudas, secretos descubiertos (anotar_mundo; corrige las notas que ya no sean ciertas).",
    "- No repitas lo que ya está registrado ni inventes nada que la narración no diga. No hagas tiradas nuevas ni cambies el resultado de lo narrado.",
    "- Si todo está registrado, responde solo «ok».",
    d.pistas.length ? `\n## Posibles omisiones (detectadas automáticamente; pueden ser falsas alarmas, compruébalas)\n${d.pistas.map((p) => `- ${p}`).join("\n")}` : "",
    `\n## Acción de los jugadores\n${d.acciones}`,
    `\n## Tu narración de este turno\n${sinMarca(d.texto).slice(0, 6000)}`,
    `\n## Herramientas que ya usaste en el turno\n${d.llamadas.length ? d.llamadas.join(", ") : "(ninguna)"}`,
    `\n## Estado actual\n${d.estado}`,
  ].filter(Boolean).join("\n");
}
