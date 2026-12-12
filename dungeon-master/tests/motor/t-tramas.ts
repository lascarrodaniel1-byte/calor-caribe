// Tramas con finalidad: la prueba del «para qué» al abrir arcos, desenlace con coste, amenaza fijada, situación y compatibilidad con arcos antiguos.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { textoTrama, contarTurno, normalizarTrama, type Trama } from "../../src/narrativa.ts";

let ok = 0, mal = 0;
const t = (c: boolean, m: string) => { console.log(c ? "ok   " : "FALLA", m); c ? ok++ : mal++; };
const nueva = () => { const p = nuevaPartida(); normalizarPartida(p); return p; };
const falla = (f: () => unknown) => { const r = f() as { error?: boolean; contenido?: string }; return r?.error ? String(r.contenido) : ""; };

const AMENAZA = "El prestamista Orlo compra las deudas del puerto para quedarse el astillero";
const PARA = { quien: "El prestamista Orlo", quiere: "quedarse con el astillero", porque: "venganza: lo arruinaron", si_nadie_lo_frena: "40 familias pierden el trabajo" };
const abrir = (p: any, extra: object = {}) => ejecutar("trama", { amenaza: AMENAZA, abrir_arco: "El astillero", premisa: "Deudas que ahogan al puerto", ...PARA, ...extra } as any, p);

// ---- abrir_arco: rechazos
for (const campo of ["quien", "quiere", "porque", "si_nadie_lo_frena"] as const) {
  const p = nueva();
  const { [campo]: _x, ...resto } = PARA;
  const e = falla(() => ejecutar("trama", { amenaza: AMENAZA, abrir_arco: "A", premisa: "Una premisa", ...resto } as any, p));
  t(e.includes(campo) && (p.trama?.arcos ?? []).length === 0, `sin ${campo}: rechazado y no se abre nada`);
}
{
  const p = nueva();
  const e = falla(() => abrir(p, { quien: "", quiere: "algo", porque: "desconocido", si_nadie_lo_frena: "mal" }));
  t(/quien/.test(e) && /quiere/.test(e) && /porque/.test(e) && /si_nadie_lo_frena/.test(e), "vacíos, «algo», «desconocido» y demasiado cortos: se nombran los cuatro campos");
  t(falla(() => abrir(nueva(), { quiere: "algo muy raro" })) === "", "una frase concreta con «algo» dentro vale");
}
{
  const p = nueva();
  t(/amenaza/.test(falla(() => ejecutar("trama", { abrir_arco: "A", premisa: "Una premisa", ...PARA } as any, p))), "sin amenaza fijada: no se abre el arco");
  t(/amenaza/.test(falla(() => abrir(p, { amenaza: "algo" }))), "amenaza vaga: rechazada");
  const r: any = abrir(nueva());
  t(!r.error && String(r.contenido).includes("Arco abierto"), "completo y con la amenaza en la misma llamada: se abre");
}
{
  const p = nueva(); abrir(p);
  const a = p.trama!.arcos![0];
  t(a.quien === PARA.quien && a.quiere === PARA.quiere && a.porque === PARA.porque && a.si_nadie_lo_frena === PARA.si_nadie_lo_frena, "los cuatro campos se guardan en el arco");
  t(textoTrama(p.trama!).includes("Mueve: El prestamista Orlo quiere quedarse con el astillero"), "y se muestran en el estado");
  t(!!p.trama!.situacion && /Orlo/.test(p.trama!.situacion), "sin situacion explícita, se siembra de quien y quiere");
  // la amenaza no se puede vaciar con arcos abiertos
  t(/amenaza/.test(falla(() => ejecutar("trama", { amenaza: "" } as any, p))), "con arcos abiertos la amenaza no se vacía");
}

// ---- situación
{
  const p = nueva(); abrir(p);
  ejecutar("trama", { situacion: "Orlo compra deudas; el grupo sabe de los pagarés y sospecha del escribano" } as any, p);
  t(textoTrama(p.trama!).startsWith("Qué está pasando: Orlo compra deudas"), "situacion se guarda y abre el bloque de trama");
  t(estadoParaDM(p).includes("Qué está pasando: Orlo compra deudas"), "y sale en el estado del DM");
  t(/situaci/i.test(falla(() => ejecutar("trama", { situacion: "x" } as any, p))), "una situación vacía se rechaza");
  ejecutar("trama", { situacion: "a ".repeat(400) + "fin" } as any, p);
  t(p.trama!.situacion!.length <= 300, "se acota a 300 caracteres");
}

// ---- cerrar_arco con desenlace pobre
{
  const p = nueva(); abrir(p);
  t(/conseguido/.test(falla(() => ejecutar("trama", { cerrar_arco: "El astillero", desenlace: "Termina" } as any, p))), "solo desenlace: rechazado");
  t(/costo/.test(falla(() => ejecutar("trama", { cerrar_arco: "El astillero", conseguido: "Se salvó el astillero", costo: "nada" } as any, p))), "costo vacío o muy corto: rechazado");
  t(p.trama!.arcos!.length === 1, "tras los rechazos el arco sigue abierto");
  ejecutar("trama", { cerrar_arco: "El astillero", conseguido: "Se salvó el astillero", costo: "El grupo gastó sus ahorros" } as any, p);
  t(p.trama!.arcos!.length === 0 && /Costó: El grupo gastó/.test(p.trama!.cerrados![0].desenlace), "completo: se cierra y el desenlace recoge qué se consiguió y qué costó");
}

// ---- notas internas del DM: no llegan a los avisos que ven los jugadores
{
  const p = nueva();
  const r1 = ejecutar("trama", { amenaza: "Orlo quiere el astillero y ya compra las deudas del puerto", abrir_arco: "El astillero", premisa: "Deudas que ahogan al puerto", quien: "El prestamista Orlo", quiere: "quedarse con el astillero", porque: "venganza: el gremio lo arruinó", si_nadie_lo_frena: "40 familias pierden el trabajo", situacion: "Orlo compra deudas; el grupo sabe de los pagarés y sospecha del escribano" } as any, p);
  t(/Situación: Orlo compra deudas/.test(r1.contenido), "el DM recibe la situación en el resultado de la herramienta");
  t(!!r1.aviso && !/Orlo|venganza|40 familias|escribano|Situación|Qué está pasando/.test(r1.aviso), "el aviso visible no lleva situación, quien/quiere/porqué ni amenaza");
  const r2 = ejecutar("trama", { cerrar_arco: "El astillero", conseguido: "Se salvó el astillero", costo: "El grupo gastó sus ahorros" } as any, p);
  t(/Costó: El grupo gastó/.test(r2.contenido), "el DM recibe conseguido y costo al cerrar");
  t(/Arco cerrado: El astillero/.test(r2.aviso ?? "") && !/Se salvó|Costó|ahorros/.test(r2.aviso ?? ""), "el aviso visible solo dice que el arco se cerró, sin conseguido ni costo");
  const r3 = ejecutar("trama", { abrir_arco: "Otro", premisa: "algo más" } as any, p);
  t(!!r3.error && r3.aviso === null, "el rechazo del motor es un error para el DM, sin aviso visible");
}

// ---- PNJ nuevo sin «quiere»
{
  const p = nueva();
  t(/quiere/.test(falla(() => ejecutar("pnj", { nombre: "Tomás", rol: "escribano", voz: "seca" } as any, p))), "PNJ nuevo sin quiere: rechazado");
  t(falla(() => ejecutar("pnj", { nombre: "Tomás", rol: "escribano", voz: "seca", quiere: "cobrar sus honorarios" } as any, p)) === "", "con quiere: se registra");
  t(falla(() => ejecutar("pnj", { nombre: "Tomás", actitud: "tenso" } as any, p)) === "", "uno ya registrado se actualiza sin repetir quiere");
}

// ---- arcos antiguos (sin campos) siguen cargando y avanzando
{
  const p = nueva();
  p.trama = { objetivo: "Hallar la verdad", pistas: [], hilos: ["Hilo viejo"], arcos: [{ nombre: "Arco viejo", premisa: "Algo del pasado", fase: "inicio", pnjs: [], turnos: 0, turnos_fase: 0 }], amenaza: "", reloj: 0, avances: 0, sin_avance: 0 } as Trama;
  normalizarTrama(p.trama);
  t(p.trama.arcos!.length === 2 && p.trama.arcos!.every((a) => a.quien === undefined), "arcos antiguos cargan sin campos nuevos");
  contarTurno(p);
  const tx = textoTrama(p.trama);
  t(tx.includes("«Arco viejo»") && !tx.includes("Mueve:") && !/undefined/.test(tx), "se muestran sin «Mueve» ni undefined");
  t(/Amenaza: \(sin fijar\)/.test(tx), "amenaza vacía con arcos abiertos: línea fija (sin escalado)");
  ejecutar("trama", { avanzar_arco: "Arco viejo", fase: "nudo", hito: "Apareció una prueba" } as any, p);
  ejecutar("trama", { cerrar_arco: "Arco viejo", conseguido: "Se halló la verdad", costo: "Una amistad rota" } as any, p);
  t(p.trama.arcos!.length === 1 && p.trama.cerrados!.length === 1, "un arco antiguo avanza y se cierra con las reglas nuevas");
  t(falla(() => abrir(p, { abrir_arco: "Otro" })) === "", "con la amenaza dada en la llamada se puede abrir uno nuevo");
}

console.log(`\n${ok} ok, ${mal} fallas`);
process.exit(mal ? 1 : 0);
