import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { BESTIARIO, buscarCriatura, fichaCriatura } from "../../src/bestiario.ts";
import { RAZAS } from "../../src/mundo.ts";
import { TABLA } from "../../src/encuentros.ts";
import { aplicarDanoAPersonaje } from "../../src/rasgos.ts";
import { normalizarTipo as _nt, notaDano as _nd } from "../../src/danos.ts";
const danoConResistencia = (p: any, dano: number, tipo?: string) => { const r = aplicarDanoAPersonaje(p, dano, _nt(tipo)); return { dano: r.final, nota: _nd(r.detalle) }; }; // atajo de prueba: el tipo llega como texto libre
import { rasgosAutomaticos } from "../../src/rasgos.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
const razas_nombres = (r: { nombre: string }[]) => r.map((x) => x.nombre);
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const P = nuevaPartida(); normalizarPartida(P);
const g = (n: string, raza: string) => txt(ejecutar("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza, clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: { fue: 14, des: 12, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"], dote: "Terco" }, P));
t(RAZAS.some((r) => r.nombre === "Tritón de las Mareas"), "la raza existe");
const r1 = g("Nerea", "Tritón de las Mareas"); t(!/no es una raza|raza no|inválid/i.test(r1) && P.personajes.Nerea?.raza === "Tritón de las Mareas", "se puede crear un Tritón", r1.slice(0, 90));
g("Hugo", "Humano del Faro");
const a = txt(ejecutar("agua", { accion: "sumergir", quienes: ["Nerea", "Hugo"] }, P));
t(/Tritón, respira bajo el agua/.test(a) && P.personajes.Nerea.sumergido?.anfibio === true, "el Tritón se sumerge sin gastar aire", a.slice(0, 120));
t(/aire/.test(a) && !!P.personajes.Hugo.sumergido && !P.personajes.Hugo.sumergido.anfibio, "el humano sí gasta aire");
ejecutar("agua", { accion: "nadar", quienes: [], minutos: 30 }, P);
t(P.personajes.Nerea.pv > 0 && !P.personajes.Nerea.condiciones.includes("muerto"), "tras 30 min bajo el agua el Tritón sigue vivo", String(P.personajes.Nerea.pv));
t(P.personajes.Hugo.pv <= 1 || P.personajes.Hugo.condiciones.includes("muerto"), "y el humano se ahoga", JSON.stringify([P.personajes.Hugo.pv, P.personajes.Hugo.condiciones]));
const v = txt(ejecutar("agua", { accion: "ver" }, P)); t(/Nerea: respira bajo el agua/.test(v), "el estado lo muestra", v.slice(0, 80));
t(danoConResistencia(P.personajes.Nerea, 10, "frío").dano === 5 && danoConResistencia(P.personajes.Nerea, 10, "fuego").dano === 5, "resiste el frío (racial) y, sumergida, el fuego (el agua amortigua: dato desde la revisión)");
{ const sec = { ...P.personajes.Nerea, condiciones: [] as string[] }; t(danoConResistencia(sec as any, 10, "fuego").dano === 10, "fuera del agua el Tritón no resiste el fuego"); }
t(rasgosAutomaticos(P.personajes.Nerea).some((x) => /Anfibio/.test(x)), "el DM sabe que es automático");
const h = buscarCriatura("Hombre pez"); t(!!h && buscarCriatura("Hombres pez") === h && /sirena/i.test(h!.descripcion), "Hombre pez en el bestiario (alias)");
t(BESTIARIO.every((c) => !!c.vd), "todas las criaturas tienen VD", BESTIARIO.filter((c) => !c.vd).map((c) => c.nombre).join());
t(/VD 5/.test(fichaCriatura(buscarCriatura("Sirena")!)), "la ficha muestra el VD");
t(TABLA.some((e) => e.bestiario === "Hombre pez") && TABLA.every((e) => !e.bestiario || !!buscarCriatura(e.bestiario)), "encuentro de hombres pez con plantilla válida");
const ap = txt(ejecutar("aparecer_criatura", { nombre: "Hombre pez", cantidad: 2 }, P)); t(!/no existe|no hay/i.test(ap), "aparecer_criatura lo acepta", ap.slice(0, 100));
console.log(`${ok} ok, ${mal} fallas`);
// ---- sed del Tritón
{
  const Q = nuevaPartida(); normalizarPartida(Q);
  const mk = (n: string, raza: string) => ejecutar("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza, clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: { fue: 14, des: 12, con: 14, int: 10, sab: 10, car: 10 }, inventario: ["Espada larga"], dote: "Terco" }, Q);
  ejecutar("tiempo", { fijar: { dia: 1, hora: 8, minuto: 0 } }, Q);
  mk("Nerea", "Tritón de las Mareas"); mk("Hugo", "Humano del Faro");
  const r = RAZAS.find((x) => x.nombre === "Tritón de las Mareas")!; t(r.atributos === "+2 CON, +2 FUE, −1 CAR", "bonus +2 CON, +2 FUE y −1 CAR", r.atributos);
  for (let i = 0; i < 7; i++) ejecutar("tiempo", { avanzar: { horas: 1 } }, Q); // 7 h en tierra
  const c = (n: string) => Q.personajes[n].condiciones.join();
  t(/con sed/.test(c("Nerea")) && !/con sed/.test(c("Hugo")), "a las 7 h, el Tritón ya tiene sed y el humano no", c("Nerea") + " | " + c("Hugo"));
  for (let i = 0; i < 6; i++) ejecutar("tiempo", { avanzar: { horas: 1 } }, Q); // 13 h
  t(/deshidratado/.test(c("Nerea")) && /con sed/.test(c("Hugo")), "a las 13 h, deshidratado el Tritón y con sed el humano", c("Nerea") + " | " + c("Hugo"));
  ejecutar("agua", { accion: "sumergir", quienes: ["Nerea"] }, Q);
  const sed0 = Q.personajes.Nerea.sustento!.seco;
  for (let i = 0; i < 3; i++) ejecutar("tiempo", { avanzar: { horas: 1 } }, Q);
  t(Q.personajes.Nerea.sustento!.seco === sed0, "sumergido no se seca más", String(sed0));
  ejecutar("agua", { accion: "emerger", quienes: ["Nerea"] }, Q);
  ejecutar("sustento", { accion: "beber", quienes: ["Nerea"], libre: true }, Q);
  t(!/sed|deshidratado/.test(c("Nerea")) && Q.personajes.Nerea.sustento!.seco === 0, "beber le quita la sed y la sed extra", c("Nerea"));
  for (let i = 0; i < 25; i++) ejecutar("tiempo", { avanzar: { horas: 1 } }, Q);
  t(/piel reseca/.test(c("Nerea")), "tras un día en tierra, piel reseca", c("Nerea"));
  ejecutar("agua", { accion: "sumergir", quienes: ["Nerea"] }, Q); ejecutar("tiempo", { avanzar: { minutos: 5 } }, Q);
  t(!/piel reseca/.test(c("Nerea")), "al sumergirse la piel se recompone", c("Nerea"));
}
console.log(`${ok} ok, ${mal} fallas`);
{
  const h = buscarCriatura("Hombre lagarto"); t(!!h && buscarCriatura("Hombres lagarto") === h && h!.vd === "3", "Hombre lagarto en el bestiario con alias y VD");
  const Z = nuevaPartida(); normalizarPartida(Z);
  const ap = txt(ejecutar("aparecer_criatura", { nombre: "Hombre lagarto", cantidad: 3 }, Z)); t(!/no existe|no hay/i.test(ap), "aparecer_criatura lo acepta", ap.slice(0, 80));
  t(TABLA.some((e) => e.bestiario === "Hombre lagarto") && TABLA.every((e) => !e.bestiario || !!buscarCriatura(e.bestiario)), "encuentro con plantilla válida");
}
// ---- Fase A: cualquier alias del catálogo vale en cada punto de entrada del daño (resistencia del Tritón al frío)
{
  const Q = nuevaPartida(); normalizarPartida(Q);
  const E = (n: string, d: object): any => ejecutar(n, d, Q);
  E("guardar_personaje", { don_arcano: false, nombre: "Nerea", jugador: "Nerea", raza: "Tritón de las Mareas", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 100, ca: 12, atributos: { fue: 14, des: 12, con: 14, int: 10, sab: 10, car: 10 }, inventario: [] });
  const pv = () => Q.personajes.Nerea.pv;
  for (const alias of ["frío", "frio", "hielo", "gélido", "escarcha", "Helado"]) {
    const a = pv(); const r = E("modificar_personaje", { nombre: "Nerea", pv_cambio: -10, tipo_dano: alias });
    t(!r.error && a - pv() === 5, `modificar_personaje «${alias}»: el Tritón recibe la mitad`, r.contenido?.slice(-80));
  }
  { const a = pv(); const r = E("modificar_personaje", { nombre: "Nerea", pv_cambio: -10, tipo_dano: "calor" }); t(!r.error && a - pv() === 10, "«calor» (fuego) no lo resiste el Tritón"); }
  { const r = E("modificar_personaje", { nombre: "Nerea", pv_cambio: -10, tipo_dano: "plata" }); t(!!r.error && /no son tipos de daño/.test(r.contenido), "«plata» no es un tipo de daño: error claro"); }
  E("aparecer_criatura", { nombre: "Hambriento" });
  iniciarRegistroDados([{ caras: 6, valor: 5 }, { caras: 6, valor: 5 }]);
  { const a = pv(); const r = E("habilidad_criatura", { criatura: "Hambriento", habilidad_nueva: { nombre: "Aliento", descripcion: "x", dano: "2d6", tipo_dano: "hielo" }, objetivos: ["Nerea"] }); t(!r.error && a - pv() === 5, "habilidad_nueva «hielo»: mitad al Tritón", r.contenido?.slice(-100)); }
  E("trampa", { accion: "colocar", nombre: "Escarcha", cd_detectar: 10, efecto: { nombre: "Escarcha", descripcion: "x", dano: "2d6", tipo_dano: "gélido" } });
  iniciarRegistroDados([{ caras: 6, valor: 5 }, { caras: 6, valor: 5 }]);
  { const a = pv(); const r = E("trampa", { accion: "disparar", nombre: "Escarcha", quienes: ["Nerea"] }); t(!r.error && a - pv() === 5, "trampa «gélido»: mitad al Tritón", r.contenido?.slice(-100)); }
  liberarDados();
  E("nave", { accion: "crear", nave: "Gaviota", tipo: "bote" });
  const c0 = Q.naves?.Gaviota?.casco ?? 0;
  const rn = E("nave", { accion: "danar", nave: "Gaviota", cantidad: 5, tipo_dano: "llama" });
  t(!rn.error && /doble/.test(rn.contenido) && c0 - Q.naves.Gaviota.casco === 10, "nave danar «llama»: doble (fuego) y prende", rn.contenido.slice(0, 120));
  const rh = E("nave", { accion: "danar", nave: "Gaviota", cantidad: 1, tipo_dano: "hielo" });
  t(!rh.error && !/doble/.test(rh.contenido), "nave danar «hielo»: no es fuego");
}
console.log(`${ok} ok, ${mal} fallas`);
// ---- Tritón: +2 CON, +2 FUE, −1 CAR (trasfondo de discriminación; solo creación nueva)
{
  const { bonosDeRaza, finales, textoFicha, DATOS_FORMULARIO } = await import("../../src/formulario.ts");
  const { sistemaWeb } = await import("../../src/navegador.ts");
  const { ayuda } = await import("../../src/ayuda.ts");
  const r = RAZAS.find((x) => x.nombre === "Tritón de las Mareas")!;
  const b = bonosDeRaza(r.atributos);
  t(b.con === 2 && b.fue === 2 && b.car === -1 && b.des === 0 && b.int === 0 && b.sab === 0, "bonosDeRaza del Tritón: +2 CON, +2 FUE, −1 CAR", JSON.stringify(b));
  const bm = bonosDeRaza("+2 CON, −1 CAR"), ba = bonosDeRaza("+2 CON, -1 CAR");
  t(bm.car === -1 && ba.car === -1 && bonosDeRaza("−1 a todos los atributos").fue === -1, "el parseo admite el menos tipográfico y el ASCII");
  const f: any = { nombre: "Brunilda", jugador: "Ana", genero: "Femenino", raza: "Tritón de las Mareas", clase: "Mercenario del Cuervo", veterania: "curtido", personalidad: ["temerario"], base: { fue: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 }, metodo: "tirada", tipo: "", linaje: "", trasfondo: "x", extra: "" };
  const fin = finales(f);
  t(fin.fue === 17 && fin.con === 15 && fin.car === 7 && fin.des === 14, "creación con tiradas conocidas: FUE 17, CON 15, CAR 7", JSON.stringify(fin));
  t(finales({ ...f, base: { ...f.base, car: 3 } }).car === 2 && finales({ ...f, base: { ...f.base, car: 1 } }).car === 1 && finales({ ...f, base: { ...f.base, car: 0 } }).car === 1, "CAR nunca baja de 1");
  t(/FUE 17 \(\+3\).*CON 15 \(\+2\).*CAR 7 \([−-]2\)/.test(textoFicha(f)) && /\(\+2 CON, \+2 FUE, −1 CAR\)/.test(textoFicha(f)), "el mensaje de la ficha muestra los valores y el bono", "");
  const df = DATOS_FORMULARIO.razas.find((x) => x.nombre === r.nombre)!;
  t(df.bonos === "+2 CON, +2 FUE, −1 CAR" && df.valores.car === -1 && df.valores.fue === 2, "el formulario de la página recibe el bono y los valores");
  t(/Tritón de las Mareas \(\+2 CON, \+2 FUE, −1 CAR\)/.test(sistemaWeb()) || /\+2 CON, \+2 FUE, −1 CAR/.test(sistemaWeb()), "el prompt del DM lleva el bono nuevo");
  t(/Humanos del Faro/.test(r.descripcion) && /Elfos Marchitos/.test(r.descripcion) && /desprecio/.test(r.descripcion) && /más fuertes/.test(r.descripcion) && /caracolas/.test(r.descripcion) && /sirenas/.test(r.descripcion) && /ahogados/.test(r.descripcion), "la descripción lleva el trasfondo y conserva lo anterior");
  // partida antigua: un Tritón con los atributos de antes no se recalcula al cargar
  const P = nuevaPartida(); normalizarPartida(P); delete P.reglas_razas; // partida empezada antes de las reglas de raza nuevas
  ejecutar("guardar_personaje", { don_arcano: false, nombre: "Viejo", jugador: "V", raza: "Tritón de las Mareas", clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: { fue: 15, des: 12, con: 15, int: 10, sab: 10, car: 12 }, inventario: ["Espada larga"] }, P);
  const ay = ayuda(P, "Viejo", "raza", "Tritón de las Mareas"); t(/\+2 CON, \+2 FUE, −1 CAR/.test(ay.cuerpo.join(" ")) && /desprecio/.test(ay.cuerpo.join(" ")), "la ayuda de razas muestra bono y trasfondo");
  const copia = JSON.parse(JSON.stringify(P)); normalizarPartida(copia);
  t(JSON.stringify(copia.personajes.Viejo.atributos) === JSON.stringify({ fue: 15, des: 12, con: 15, int: 10, sab: 10, car: 12 }), "partida antigua: el Tritón conserva sus atributos al cargar", JSON.stringify(copia.personajes.Viejo.atributos));
}
// ---- subespecies (src/subespecies.ts; BALANCE §23): una raza, los mismos atributos y rasgos comunes; el detalle de cada subespecie está en t-subespecies
{
  const raza = RAZAS.find((x) => x.nombre === "Tritón de las Mareas")!;
  t(raza.atributos === "+2 CON, +2 FUE, −1 CAR" && /Anfibio/.test(raza.rasgos[0]) && raza.rasgos.some((x) => /Nada 12 m por asalto; en tierra, 9 m/.test(x)) && raza.rasgos.some((x) => /18 m/.test(x)) && raza.rasgos.some((x) => /Resistencia al daño de frío/.test(x)) && raza.rasgos.some((x) => /Piel que pide agua/.test(x)), "el Tritón sigue siendo UNA raza con los mismos atributos y rasgos comunes", raza.atributos);
  t(!/Tiburón|Raya|Pez espada|Anguila|Orca|Pez linterna/.test(raza.descripcion + raza.rasgos.join(" ")) && razas_nombres(RAZAS).filter((n) => /Tritón/.test(n)).length === 1, "la descripción de la raza común no se alarga ni hay seis razas");
  const S = nuevaPartida(); normalizarPartida(S);
  const con = (sub?: string) => txt(ejecutar("guardar_personaje", { don_arcano: false, nombre: "Sub" + (sub ?? "Nada"), jugador: "S", raza: "Tritón de las Mareas", ...(sub ? { subespecie: sub } : {}), clase: "Mercenario del Cuervo", nivel: 1, pv_max: 20, ca: 12, atributos: { fue: 15, des: 12, con: 15, int: 10, sab: 10, car: 12 } }, S));
  const a = con("tiburon"), b = con();
  t(/Tritón de las Mareas \(Tiburón\)/.test(a) && /Ficha guardada/.test(b) && !/Tritón de las Mareas \(/.test(b), "con subespecie la ficha dice «Tritón de las Mareas (Tiburón)»; sin ella, la de siempre");
  t(S.personajes.SubNada.subespecie === undefined && S.personajes.Subtiburon.subespecie === "tiburon" && JSON.stringify(S.personajes.Subtiburon.atributos) === JSON.stringify(S.personajes.SubNada.atributos), "el Tritón antiguo no recibe subespecie y la subespecie no cambia los atributos");
  const rasgos = (n: string) => rasgosAutomaticos(S.personajes[n]).join(" ");
  t(/Anfibio/.test(rasgos("Subtiburon")) && /Anfibio/.test(rasgos("SubNada")) && /Tiburón: Mordisco/.test(rasgos("Subtiburon")) && !/Tiburón/.test(rasgos("SubNada")), "los rasgos comunes siguen en las dos; el de subespecie solo en la suya");
}
console.log(`${ok} ok, ${mal} fallas`);
