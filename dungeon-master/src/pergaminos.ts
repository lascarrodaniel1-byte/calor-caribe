// Pergaminos y grimorios de hechizo (docs/PERGAMINOS.md; BALANCE §49): botín que ENSEÑA un hechizo del catálogo de magia.ts.
//
//  · Botín: «Pergamino de <hechizo>» (círculos 0-2; se gasta al aprenderlo) y «Grimorio de <hechizo>» (círculos 3-4; no se gasta). Salen en saqueos, hallazgos y jefes,
//    nunca en tiendas, con más suerte cuanto más peligro y siempre de círculo acorde al peligro (los círculos altos, rarísimos). Objetos registrados ([O#]) con su precio.
//  · Aprender (`comprender_magia {quien, pergamino}`): solo el Hechicero y el Druida. Por ESTUDIO (1 h de reloj por círculo, mínimo 1; prueba de Arcanos —Hechicero— o de
//    Naturaleza —Druida— contra CD 10 + 2 × círculo); con el don arcano MÁGICO, solo con leerlo (sin tiempo ni prueba). El Artificiero y el Cantor de Pira no: sus listas son cerradas
//    y se aprenden con su oficio (planos, secretos), no de un papel.
//  · Hechicero sin don: lo que su grimorio ya cubre (sus tipos de magia, hasta su círculo) no necesita pergamino; el pergamino da un hechizo SUELTO de otro tipo (`magia.sueltos`, máximo 2 y 3 desde
//    archimago), que lanza sin dominar el tipo. El Druida: solo su lista elemental, círculo hasta el de sus espacios y dentro de su cupo (2/3/4; si está lleno, `sustituir`).
//  · INTERRUPTOR POR PARTIDA: todo depende de `reglas_pergaminos` (solo `nuevaPartida` lo escribe). Sin él, ningún generador saca pergaminos ni el estudio funciona.
import { gastarEn } from "./sustento.js";
import { tirar } from "./dados.js";
import { crearObjeto, type Origen } from "./equipo.js";
import type { Partida } from "./estado.js";
import { avanzarSiHay } from "./espacio.js";
import { motivoNoActua } from "./condiciones.js";
import { HECHIZOS, buscarTipo, tipoDe, tiposDeEscuelas, type Hechizo } from "./magia.js";
import { resolverPrueba } from "./pruebas.js";
import { HECHIZOS_NUEVOS, reglasHechizos } from "./hechizos_base.js";
import { CLASE_DRUIDA, ajustarMagiaDruida, circuloMaxDru, hechizoDru, hechizosMaxDru, hechizosSabidosDru } from "./druida_base.js";
import { tieneDonMagico } from "./reglas_clases_base.js";
import { cdEstudio, horasEstudio, leerPergamino, reglasPergaminosNuevas, sueltosMax } from "./pergaminos_base.js";

const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

// ---------------------------------------------------------------- botín
/** Círculos que salen de botín (el 5 es prohibido y no se encuentra en un papel). */
const PESO_CIRCULO = [30, 30, 20, 12, 6];
/** Precio de venta por círculo (po). */
const PRECIO_PERGAMINO = [20, 50, 120, 300, 800];
/** Círculo más alto que puede salir según el peligro del botín (1-5). */
const CIRCULO_POR_PELIGRO: Record<number, number> = { 1: 1, 2: 2, 3: 2, 4: 3, 5: 4 };
/** Probabilidad (%) de que cada intento saque un pergamino, por origen; se multiplica por 0,6 + 0,2 × peligro (peligro 2 = ×1). Nunca en tiendas. */
const PROB_PERGAMINO: Record<Origen, number> = { compra: 0, saqueo: 2, hallazgo: 8, jefe: 25 };

/** Nombre del objeto para un hechizo: pergamino hasta el círculo 2, grimorio desde el 3 (un libro, que no se gasta). */
const nombrePergamino = (h: Pick<Hechizo, "nombre" | "circulo">): string => `${h.circulo >= 3 ? "Grimorio" : "Pergamino"} de ${h.nombre}`;

/** Hechizos del catálogo que pueden salir en un papel (círculos 0-4). */
const candidatos = (partida: Partida): Hechizo[] => [...HECHIZOS, ...(reglasHechizos(partida) ? HECHIZOS_NUEVOS : [])].filter((h) => h.circulo <= 4);

/**
 * Un intento de pergamino por cada dos objetos pedidos (mínimo uno). Sin el interruptor, tiradas ni nada: no hace NADA (los generadores existentes quedan idénticos).
 * `solo_documentos`: la petición limita las categorías y «documento» no está (no sale); con solo documentos, se duplica la probabilidad.
 */
export function extrasPergamino(partida: Partida, b: { origen: Origen; cantidad: number }, peligro: number, dm: string[], jug: string[], categorias?: readonly string[]): void {
  if (!reglasPergaminosNuevas(partida) || b.origen === "compra") return;
  if (categorias?.length && !categorias.includes("documento")) return;
  const doble = categorias?.length === 1 && categorias[0] === "documento" ? 2 : 1;
  const p = Math.min(5, Math.max(1, Math.round(peligro)));
  const prob = PROB_PERGAMINO[b.origen] * (0.6 + 0.2 * p) * doble;
  for (let i = 0; i < Math.max(1, Math.ceil(b.cantidad / 2)); i++) {
    if (tirar("1d1000").total > prob * 10) continue;
    const tope = CIRCULO_POR_PELIGRO[p];
    const pesos = candidatos(partida).filter((h) => h.circulo <= tope);
    let r = (tirar("1d1000").total - 0.5) / 1000 * pesos.reduce((s, h) => s + PESO_CIRCULO[h.circulo], 0);
    let h = pesos[pesos.length - 1];
    for (const x of pesos) { r -= PESO_CIRCULO[x.circulo]; if (r <= 0) { h = x; break; } }
    const negra = h.escuela === "sombra" || h.escuela === "necromancia";
    const precio = PRECIO_PERGAMINO[h.circulo];
    const o = crearObjeto(partida, {
      nombre: nombrePergamino(h), calidad: h.circulo >= 3 ? "encantado" : "normal", precio,
      apariencia: `${h.circulo >= 3 ? "Un libro pequeño de tapas gastadas" : "Un rollo de pergamino"} cubierto de una letra apretada y diagramas de canalización`,
      verdad: `Enseña ${h.nombre} (${tipoDe(h)}, círculo ${h.circulo}${negra ? ", magia negra" : ""}). Lo aprende el Hechicero o el Druida con comprender_magia {quien, pergamino}.`,
    });
    dm.push(`- ${o.nombre} — ${precio} po: enseña ${h.nombre} (${tipoDe(h)}, círculo ${h.circulo}${negra ? "; magia negra: la Inquisición persigue a quien lo lleve" : ""}). Lo aprenden solo el Hechicero y el Druida (comprender_magia {quien, pergamino}: estudio de ${Math.max(1, h.circulo)} h con Arcanos/Naturaleza CD ${cdEstudio(h.circulo)}; con el don arcano mágico, solo leerlo)${h.circulo >= 3 ? "; el libro no se gasta" : "; se gasta al aprenderlo"}`);
    jug.push(`- ${o.nombre}: ${o.apariencia}`);
  }
}

// ---------------------------------------------------------------- aprender
/** Círculo máximo por maestría (como hechicero.ts). */
const CIRCULO_MAESTRIA: Record<string, number> = { profano: -1, iniciado: 1, adepto: 2, maestro: 3, archimago: 4, ascendido: 5 };


export interface DatosEstudioPergamino { quien: string; pergamino: string; sustituir?: string }

/**
 * Aprende el hechizo de un pergamino o grimorio del inventario (ver cabecera). Todas las comprobaciones van ANTES de gastar reloj, prueba o papel;
 * después, el reloj corre las horas de estudio (con éxito o sin él), un fallo no gasta el pergamino (salvo por 5 o más: la tinta se corre) y el éxito aprende el hechizo.
 */
export function estudiarPergamino(partida: Partida, d: DatosEstudioPergamino): string {
  if (!reglasPergaminosNuevas(partida)) throw new Error("Esta partida no usa pergaminos de aprendizaje (solo las partidas nuevas): el papel es un objeto de sabor y el hechizo se aprende como siempre.");
  const p = Object.values(partida.personajes).find((x) => norm(x.nombre) === norm(d.quien) || (x.jugador && norm(x.jugador) === norm(d.quien)));
  if (!p) throw new Error(`No hay ningún personaje llamado «${d.quien}».`);
  const druida = p.clase === CLASE_DRUIDA, hechicero = p.clase === "Hechicero";
  if (!druida && !hechicero) throw new Error(`${p.nombre} es ${p.clase}: solo el Hechicero y el Druida aprenden hechizos de un pergamino (el Artificiero aprende sus planos y el Cantor de Pira sus secretos con su oficio, no de un papel).`);
  const m = p.magia;
  if (!m) throw new Error(`${p.nombre} no tiene magia: guarda su ficha antes.`);
  if (partida.combate) throw new Error(`${p.nombre} no puede estudiar en pleno combate: que lo pida cuando acabe la pelea.`);
  const quieto = motivoNoActua(p);
  if (quieto) throw new Error(`${quieto}: no puede estudiar.`);

  // El papel, en SU inventario
  const quiere = norm(d.pergamino);
  const en = p.inventario.map((x, i) => ({ x, i, l: leerPergamino(x) })).filter((y) => y.l && (norm(y.x) === quiere || norm(y.x).includes(quiere) || norm(y.l.hechizo) === quiere));
  if (!en.length) throw new Error(`${p.nombre} no lleva ningún pergamino o grimorio que se llame «${d.pergamino}» (en su inventario: ${p.inventario.filter((x) => leerPergamino(x)).join(", ") || "ninguno"}).`);
  if (en.length > 1) throw new Error(`«${d.pergamino}» vale para varios papeles de ${p.nombre}: ${en.map((y) => y.x).join(", ")}. Pasa el nombre completo con su [O#].`);
  const { x: linea, i: indice, l } = en[0] as { x: string; i: number; l: { hechizo: string; libro: boolean } };
  const h = candidatos(partida).find((y) => norm(y.nombre) === norm(l.hechizo));
  if (!h) throw new Error(`«${linea}» no enseña ningún hechizo que se pueda aprender: la letra es ilegible o el hechizo no existe.`);
  const gasta = !l.libro;
  const cd = cdEstudio(h.circulo);
  const motivo = `estudiar ${linea.replace(/ \[O\d+\]$/, "")}`;

  // Quién puede y dentro de qué límites (Error sin tocar nada)
  let olvida: string | undefined; // el hechizo que deja si está en el cupo
  let nuevoTipo: string | undefined;
  let suelto = false;
  if (druida) {
    const hd = hechizoDru(h.nombre, p);
    if (!hd) throw new Error(`${h.nombre} no es de la lista del Druida: solo aprende hechizos elementales de fuego, rayo, hielo, viento, agua y tierra de su lista cerrada (consultar_reglas {tema: «clase», nombre: «Druida»}).`);
    if (hd.circulo > circuloMaxDru(p.nivel)) throw new Error(`${p.nombre} (nivel ${p.nivel}) aún no llega al círculo ${hd.circulo} de ${hd.nombre}: sus espacios de conjuro alcanzan el círculo ${circuloMaxDru(p.nivel)}. Guarda el papel hasta que crezca.`);
    const sabidos = hechizosSabidosDru(p);
    if (sabidos.some((s) => norm(s) === norm(hd.nombre))) throw new Error(`${p.nombre} ya sabe ${hd.nombre}: el papel no le enseña nada.`);
    if (sabidos.length >= hechizosMaxDru(p.nivel)) {
      if (!d.sustituir) throw new Error(`${p.nombre} ya sabe ${sabidos.length} hechizos elementales (el cupo de su nivel es ${hechizosMaxDru(p.nivel)}): ${sabidos.join(", ")}. Para aprender ${hd.nombre} tiene que olvidar uno: pasa sustituir con el nombre del que deja.`);
      olvida = sabidos.find((s) => norm(s) === norm(d.sustituir!));
      if (!olvida) throw new Error(`${p.nombre} no sabe «${d.sustituir}» para sustituirlo (sabe: ${sabidos.join(", ")}).`);
    } else if (d.sustituir) throw new Error(`${p.nombre} aún tiene hueco en su cupo (${sabidos.length}/${hechizosMaxDru(p.nivel)}): no hace falta sustituir ninguno. Quita «sustituir».`);
  } else {
    const tope = CIRCULO_MAESTRIA[m.maestria] ?? 2;
    if (h.circulo > tope) throw new Error(`${p.nombre} es ${m.maestria}: su magia alcanza el círculo ${tope} y ${h.nombre} es de círculo ${h.circulo}. Guarda el papel hasta que crezca.`);
    if (m.hechizos.some((s) => norm(s) === norm(h.nombre))) throw new Error(`${p.nombre} ya sabe ${h.nombre}: el papel no le enseña nada.`);
    const tipos = m.tipos ?? tiposDeEscuelas(m.escuelas);
    if (!tieneDonMagico(p) && !tipos.includes(tipoDe(h))) {
      suelto = true;
      const sueltos = m.sueltos ?? [];
      if (sueltos.length >= sueltosMax(p.nivel)) {
        if (!d.sustituir) throw new Error(`${p.nombre} ya tiene ${sueltos.length} hechizos sueltos de pergamino (máximo ${sueltosMax(p.nivel)} a su nivel): ${sueltos.join(", ")}. Para aprender ${h.nombre} tiene que olvidar uno: pasa sustituir.`);
        olvida = sueltos.find((s) => norm(s) === norm(d.sustituir!));
        if (!olvida) throw new Error(`${p.nombre} no tiene suelto «${d.sustituir}» para sustituirlo (sueltos: ${sueltos.join(", ")}).`);
      } else if (d.sustituir) throw new Error(`${p.nombre} aún tiene hueco para hechizos sueltos (${sueltos.length}/${sueltosMax(p.nivel)}): no hace falta sustituir. Quita «sustituir».`);
    } else if (d.sustituir) throw new Error(`${h.nombre} entra en el grimorio de ${p.nombre} sin sustituir nada. Quita «sustituir».`);
    if (tieneDonMagico(p) && !tipos.includes(tipoDe(h))) nuevoTipo = tipoDe(h);
  }

  // Leer o estudiar
  const lineas: string[] = [];
  const don = tieneDonMagico(p);
  let aprende = true;
  let estropeado = false;
  if (don) lineas.push(`${p.nombre}, con el don arcano mágico, lee ${linea} y entiende cómo se canaliza ${h.nombre} sin más: no hace falta tiempo ni prueba.`);
  else {
    const horas = horasEstudio(h.circulo);
    avanzarSiHay(partida, horas * 3600);
    const r = resolverPrueba(partida, { quien: p.nombre, habilidad: druida ? "naturaleza" : "arcanos", cd, motivo });
    lineas.push(`${p.nombre} estudia ${linea} durante ${horas} h. ${r.texto}`);
    aprende = r.exito;
    if (!aprende) {
      estropeado = gasta && (r.margen ?? 0) <= -5;
      lineas.push(estropeado ? `No lo descifra y, al forzar la lectura, la tinta se corre: el pergamino queda inservible.` : `No lo descifra: el papel sigue intacto y puede volver a intentarlo (otras ${horas} h).`);
    }
  }

  if (aprende) {
    if (olvida) {
      m.hechizos = m.hechizos.filter((s) => norm(s) !== norm(olvida!));
      if (!druida) m.sueltos = (m.sueltos ?? []).filter((s) => norm(s) !== norm(olvida!));
    }
    m.hechizos.push(h.nombre);
    if (suelto) (m.sueltos ??= []).push(h.nombre);
    if (nuevoTipo && m.tipos && !m.tipos.includes(nuevoTipo)) m.tipos.push(nuevoTipo);
    if (druida) ajustarMagiaDruida(p);
    lineas.push(`Aprende ${h.nombre} (${tipoDe(h)}, círculo ${h.circulo})${olvida ? ` y olvida ${olvida}` : ""}${suelto ? `: queda como hechizo suelto (${m.sueltos!.length}/${sueltosMax(p.nivel)}); lo lanza con lanzar_hechizo aunque no domine ese tipo` : ""}. ${druida ? "Gasta espacios de conjuro como los demás hechizos." : "Lo lanza con las mismas reglas y precios que cualquier hechizo."}`);
    const negra = buscarTipo(tipoDe(h)) && !buscarTipo(tipoDe(h))!.licenciado;
    if (negra) lineas.push(`⚠ (solo DM) ${h.nombre} es magia negra (nadie la licencia): la Inquisición persigue a quien la practica o la lleva encima.`);
  }
  if ((aprende && gasta) || estropeado) { gastarEn(p, indice); lineas.push(aprende ? `El pergamino se deshace: ya no hace falta.` : ""); }
  else if (aprende && !gasta) lineas.push("El grimorio no se gasta: sigue en su inventario (se puede vender o prestar).");
  return lineas.filter(Boolean).join(" ");
}
