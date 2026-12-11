// Revisión «a veces no cuenta bien las heridas»: el recuento de heridas y de PV frente al máximo efectivo (PV máx. − lo que restan las heridas abiertas).
// Partidas SINTÉTICAS. Cada bloque falla con el motor anterior (ver docs/DANOS.md «Recuento de heridas»).
import { nuevaPartida, normalizarPartida, fichaTexto } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { pvMaxEfectivo, REGLAS } from "../../src/heridas.ts";
import { terminarFuria } from "../../src/furia.ts";
import { sangreFria } from "../../src/flagelante_base.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const d = (caras: number, ...v: number[]) => v.map((valor) => ({ caras, valor }));

function mk(extra: object = {}, armadura: string[] = []) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, x: object): any => ejecutar(n, x, p);
  E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Aldo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 60, ca: 8, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: ["Espada larga"], armadura, ...extra });
  E("aparecer_criatura", { nombre: "Hambriento", repetir: true });
  const j = Object.values<any>(p.jefes)[0].nombre as string;
  E("iniciativa", { participantes: ["Aldo", j] });
  return { p, E, A: p.personajes.Aldo as any, j };
}
// La estructura va fijada (músculo, zona verde) para que la gravedad no suba por una zona ámbar o roja: así el recuento es exacto.
const herir = (E: any, gravedad: string, extra: object = {}) => E("infligir_herida", { nombre: "Aldo", causa: "menor", gravedad, tipo: "contusion", ubicacion: "torso", estructura: "músculo pectoral o dorsal", ...extra });
/** Un golpe del Hambriento: d20 fijado (ataque), daño fijado. `armadura` hace que el 1d4 no pase. */
const golpe = (m: ReturnType<typeof mk>, d20: number, dano: string, dados: { caras: number; valor: number }[], extra: object = {}) => {
  iniciarRegistroDados([...d(20, d20, d20), ...dados]);
  const r = txt(m.E("atacar", { atacante: m.j, objetivo: "Aldo", dano, tipo_dano: "contundente", arma: "maza", ventaja: true, apuntar: "torso", ...extra }));
  liberarDados(); m.E("siguiente_asalto", {});
  return r;
};

// ---- 1. curar con modificar_personaje no pasa del máximo EFECTIVO (antes llegaba al PV máx. y la ficha decía «60/54»)
{
  const { E, A } = mk();
  herir(E, "grave"); // −6 PV máx.
  A.pv = 10;
  const r = E("modificar_personaje", { nombre: "Aldo", pv_cambio: 100 });
  t(pvMaxEfectivo(A) === 54 && A.pv === 54, "curar +100 con una herida grave: PV 54 (máximo efectivo), no 60", String(A.pv));
  t(/\(54\/54\)/.test(r.aviso ?? "") && /PV 54\/54/.test(txt(r)), "el aviso y la ficha dicen 54/54", String(r.aviso));
  E("modificar_personaje", { nombre: "Aldo", pv_max: 40 });
  t(A.pv === 34 && pvMaxEfectivo(A) === 34, "bajar pv_max a 40 con la herida (−6): los PV bajan a 34", String(A.pv));
}

// ---- 2. una herida que se agrava (ámbar sangrante → roja) recorta los PV actuales al nuevo máximo
{
  const { E, A, p } = mk();
  herir(E, "moderada", { ubicacion: "brazo derecho", estructura: "arteria braquial" });
  const h = A.heridas[0];
  t(h.zona_vital === "ambar" && h.sangrando && REGLAS[h.gravedad as keyof typeof REGLAS].penalPV === 3, "arranque: arteria braquial, ámbar, sangra (−3 PV máx.)", `${h.zona_vital} ${h.gravedad}`);
  h.escalada = 1; A.pv = pvMaxEfectivo(A);
  E("avanzar_asaltos", { asaltos: 1 });
  t(h.zona_vital === "roja" && h.gravedad === "critica", "tras 1 asalto sin comprimir, la herida es roja y crítica (−10 PV máx.)", `${h.zona_vital} ${h.gravedad}`);
  t(pvMaxEfectivo(A) === 50 && A.pv <= 50, "los PV actuales no pasan del nuevo máximo efectivo (50)", `${A.pv}/${pvMaxEfectivo(A)}`);
  t(fichaTexto(A).includes(`PV ${A.pv}/50`), "la ficha lo cuenta igual", fichaTexto(A).split("\n")[1]);
  void p;
}

// ---- 3. terminar la furia agravando una herida moderada: los PV se recortan DESPUÉS de agravarla
{
  const { E, A } = mk();
  herir(E, "moderada");
  A.furia = { activa: true, asaltos: 5 };
  A.pv = 60; // en furia las heridas no restan: 60/60
  iniciarRegistroDados(d(20, 1)); // la salvación de CON al terminar falla
  terminarFuria(A);
  liberarDados();
  const h = A.heridas[0];
  t(h.gravedad === "grave", "la herida moderada sin tratar se agrava a grave al terminar la furia", h.gravedad);
  t(pvMaxEfectivo(A) === 54 && A.pv === 54, "PV 54/54 (grave resta 6), no 57", String(A.pv));
}

// ---- 4. golpe a un PJ que ya está a 0 PV: nada de «cero_pv» por cada golpe, y un golpe que la armadura anula entero no abre herida
{
  const m = mk({}, ["placas_completas"]);
  m.A.pv = 0; m.A.condiciones.push("inconsciente"); m.A.muerte = { exitos: 0, fallos: 0, estable: false };
  // crítico (20 natural) de 1d4 contra placas: el daño final es 0 («la armadura aguanta»)
  const r = golpe(m, 20, "1d4", d(4, 1, 1), { tipo_dano: "cortante", arma: "garras" });
  t(/armadura aguanta/i.test(r) && !/Herida \(/.test(r) && m.A.heridas.length === 0, "a 0 PV, un golpe que la armadura anula (daño 0) no abre herida", r.slice(-160));
  t((m.A.muerte?.fallos ?? 0) === 0, "y tampoco cuenta como fallo contra la muerte (no hubo daño)");
}
{
  const m = mk(); // sin armadura; a distancia (cuerpo a cuerpo, un golpe a quien está inconsciente es crítico y sí abre herida «critico»)
  m.A.pv = 0; m.A.condiciones.push("inconsciente"); m.A.muerte = { exitos: 0, fallos: 0, estable: false };
  const r = golpe(m, 15, "1d4", d(4, 3, 3), { a_distancia: true, arma: "arco corto", tipo_dano: "perforante" });
  t(m.A.heridas.length === 0 && !/Herida \(cero_pv\)/.test(r), "a 0 PV, un golpe normal NO abre otra herida «cero_pv» (no cae: ya estaba caído)", r.slice(-160));
  t(m.A.muerte?.fallos === 1, "pero sí es un fallo contra la muerte", String(m.A.muerte?.fallos));
}
{
  const m = mk(); // caer a 0 PV: UNA herida cero_pv
  m.A.pv = 3;
  const r = golpe(m, 15, "1d4", d(4, 4, 4, 4, 4, 4, 4), { dano: "1d4+2" });
  t(m.A.pv === 0 && m.A.heridas.length === 1 && /Herida \(cero_pv\)/.test(r), "pasar de 3 PV a 0: exactamente una herida «cero_pv»", `${m.A.heridas.length} · ${r.slice(-120)}`);
}
{
  const m = mk(); // un golpe masivo a quien ya está en el suelo sí es una herida (golpe_masivo), pero solo una
  m.A.pv = 0; m.A.condiciones.push("inconsciente"); m.A.muerte = { exitos: 0, fallos: 0, estable: false };
  const r = golpe(m, 15, "4d8", d(8, 8, 8, 8, 8), { a_distancia: true, arma: "arco corto", tipo_dano: "perforante" });
  t(m.A.condiciones.includes("muerto") || (m.A.heridas.length === 1 && /Herida \(golpe_masivo\)/.test(r)), "a 0 PV, un golpe de la mitad de los PV máx. o más: una herida «golpe_masivo» (o muerte instantánea), nunca «cero_pv»", r.slice(-160));
}

// ---- 5. la tirada de daño enseña el máximo efectivo, no el PV máx. sin heridas
{
  const m = mk(); herir(m.E, "grave"); m.A.pv = 54;
  const r = golpe(m, 15, "1d4", d(4, 2, 2));
  const efectivos = pvMaxEfectivo(m.A);
  t(new RegExp(`→ \\d+/${efectivos}\\.`).test(r) && !/→ \d+\/60\./.test(r), `el parte del golpe dice «/${efectivos}» (con la herida) y no «/60»`, r.split("\n").filter((x) => /PV →/.test(x)).join("|"));
}

// ---- 6. cargar una partida con los PV por encima del máximo efectivo (guardada con el fallo anterior) los corrige
{
  const m = mk(); herir(m.E, "critica", { ubicacion: "torso" }); const penal = REGLAS.critica.penalPV;
  m.A.pv = 60;
  const copia = JSON.parse(JSON.stringify(m.p));
  const q = normalizarPartida(copia).personajes.Aldo as any;
  t(q.pv === 60 - penal, `normalizarPartida: PV 60 → ${60 - penal} (máximo efectivo)`, String(q.pv));
  // y volver a guardar la ficha con PV explícitos no los deja por encima
  m.E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Aldo", raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 60, pv: 60, ca: 8, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: ["Espada larga"] });
  t(m.p.personajes.Aldo.pv === 60 - penal && m.p.personajes.Aldo.heridas.length === 1, "guardar_personaje con pv: 60 y una herida crítica abierta: PV 50, la herida se conserva", String(m.p.personajes.Aldo.pv));
}

// ---- 7. subir de nivel con heridas que tapan todo el máximo: los PV no pasan del efectivo
{
  const { E, A } = mk({ nivel: 1, pv_max: 10 });
  herir(E, "critica"); herir(E, "critica", { ubicacion: "abdomen" }); // −20: el máximo efectivo se queda en 1
  A.pv = 1;
  const antes = pvMaxEfectivo(A);
  E("subir_nivel", { quien: "Aldo", pv: "promedio", por_hito: true });
  t(antes === 1 && A.pv <= pvMaxEfectivo(A), "subir de nivel con −20 de heridas: PV ≤ máximo efectivo", `${A.pv}/${pvMaxEfectivo(A)} (pv_max ${A.pv_max})`);
}

// ---- 8. Mordisco vampírico: la cura no pasa del máximo efectivo
{
  const m = mk({ raza: "Nacido Pálido", nivel: 1, pv_max: 60 }); // atacante
  const p = m.p, E = m.E;
  E("guardar_personaje", { don_arcano: false, nombre: "Vlad", jugador: "Vlad", raza: "Nacido Pálido", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 60, ca: 12, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"] });
  const V = p.personajes.Vlad as any;
  E("iniciativa", { participantes: ["Aldo", "Vlad", m.j], sumar: true });
  herir(E, "grave"); // a Aldo, no: la herida va a Vlad
  E("infligir_herida", { nombre: "Vlad", causa: "menor", gravedad: "grave", tipo: "contusion", ubicacion: "torso" });
  V.pv = 53; // máx. efectivo 54: solo puede curar 1
  iniciarRegistroDados([...d(20, 18, 18), ...d(4, 4, 4, 4, 4, 4)]);
  const r = txt(E("atacar", { atacante: "Vlad", objetivo: m.j, dano: "1d4+10", tipo_dano: "perforante", arma: "Mordisco vampírico", ventaja: true }));
  liberarDados();
  t(/Mordisco vampírico/.test(r) ? V.pv <= pvMaxEfectivo(V) : true, "Mordisco vampírico: los PV de Vlad no pasan de su máximo efectivo", `${V.pv}/${pvMaxEfectivo(V)} :: ${r.split("\n").filter((x) => /Mordisco/.test(x)).join("|").slice(0, 160)}`);
}

// ---- 9. propiedad (secuencias aleatorias, semilla fija): PV ≤ máximo efectivo, ids únicos, máximo efectivo = PV máx. − suma de penalizaciones (la mitad para el Flagelante) y la ficha lo cuenta igual
{
  let s = 12345;
  const rnd = () => { s = (s + 0x6D2B79F5) >>> 0; let x = s; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  (globalThis.crypto as any).getRandomValues = (b: Uint32Array) => { b[0] = Math.floor(rnd() * 4294967296) >>> 0; return b; };
  const pick = <T,>(a: readonly T[]): T => a[Math.floor(rnd() * a.length)];
  let malas = 0, primera = "";
  for (let it = 0; it < 80; it++) {
    const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, x: object): any => { try { return ejecutar(n, x, p); } catch (e) { return { error: true, contenido: String(e) }; } };
    E("guardar_personaje", { don_arcano: false, nombre: "Aldo", jugador: "Aldo", raza: "Humano del Faro", clase: pick(["Mercenario del Cuervo", "Flagelante"]), nivel: 5, pv_max: 60, ca: 11, atributos: { fue: 16, des: 14, con: 14, int: 10, sab: 14, car: 10 }, inventario: ["Espada larga", "Sangre de Santo", "Sangre de Santo"], armadura: pick([[], ["cota_malla"], ["coraza"]]) });
    E("guardar_personaje", { don_arcano: false, nombre: "Brisa", jugador: "Brisa", raza: "Humano del Faro", clase: "Barbero-Cirujano", nivel: 5, pv_max: 50, ca: 11, atributos: { fue: 10, des: 14, con: 14, int: 10, sab: 16, car: 10 }, inventario: ["Kit de sanador"] });
    E("aparecer_criatura", { nombre: pick(["Ogro", "Hambriento"]), repetir: true });
    const j = Object.values<any>(p.jefes)[0]?.nombre;
    E("iniciativa", { participantes: ["Aldo", "Brisa", j] });
    const log: string[] = [];
    for (let k = 0; k < 30; k++) {
      const op = pick(["atacar", "atacar", "atacar", "inf", "tratar", "pv", "tiempo", "asaltos", "desc", "vial", "asalto"]);
      log.push(op);
      const vivos = Object.values<any>(p.personajes).filter((q) => !q.condiciones.includes("muerto"));
      if (!vivos.length) break;
      const tgt = pick(vivos).nombre;
      if (op === "atacar") { const r = E("atacar", { atacante: j, objetivo: tgt, dano: pick(["1d6+2", "2d8+4", "3d10+6", "1d4"]), tipo_dano: pick(["cortante", "perforante", "contundente"]), arma: "maza", ventaja: true }); if (r.error) E("siguiente_asalto", {}); }
      if (op === "asalto") E("siguiente_asalto", {});
      if (op === "inf") E("infligir_herida", { nombre: tgt, causa: pick(["critico", "golpe_masivo", "cero_pv", "menor"]), tipo: pick(["corte", "contusion", "quemadura", "perforacion"]), cita: "ataca con fuerza al enemigo ahora" });
      if (op === "tratar") { const q = p.personajes[tgt] as any; if (q.heridas.length) E("tratar_herida", { paciente: tgt, herida: pick(q.heridas).id, metodo: pick(["medicina", "detener hemorragia", "cauterizar", "magia divina"]), sanador: "Brisa", bono_medicina: 6, recursos: pick([["kit de sanador"], ["hierro candente"]]), entorno: pick(["refugio", "enfermeria"]) }); }
      if (op === "pv") E("modificar_personaje", { nombre: tgt, pv_cambio: pick([-20, -5, 8, 30, 100]) });
      if (op === "tiempo") E("pasar_tiempo", { dias: pick([1, 2, 5]), calidad: pick(["esfuerzo", "reposo", "enfermeria"]), cita: "descansamos varios dias en la posada" });
      if (op === "asaltos") E("avanzar_asaltos", { asaltos: pick([1, 3, 10]) });
      if (op === "desc") E("descanso", { tipo: pick(["corto", "largo"]) });
      if (op === "vial") E("usar_vial", { vial: "Sangre de Santo", receptor: tgt, portador: "Aldo" });
      for (const q of Object.values<any>(p.personajes)) {
        if (q.condiciones.includes("muerto")) continue;
        const max = pvMaxEfectivo(q), penal = q.heridas.reduce((a: number, h: any) => a + REGLAS[h.gravedad as keyof typeof REGLAS].penalPV, 0);
        const esp = Math.max(1, q.pv_max - (sangreFria(q) ? Math.floor(penal / 2) : penal));
        const ids = q.heridas.map((h: any) => h.id);
        const mal = q.pv > max || q.pv < 0 || max !== esp || new Set(ids).size !== ids.length || !fichaTexto(q).includes(`PV ${q.pv}/${max}`);
        if (mal) { malas++; primera ||= `${q.nombre} PV ${q.pv}/${max} (esperado máx. ${esp}) tras ${log.slice(-4).join(">")}`; }
      }
    }
  }
  t(malas === 0, "80 partidas aleatorias de 30 pasos: PV ≤ máximo efectivo, ids únicos, máximo = PV máx. − penalizaciones y la ficha lo cuenta igual", primera);
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
