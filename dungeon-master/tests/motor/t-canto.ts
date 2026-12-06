// El canto de la Falsa hidra (src/canto.ts; BALANCE §27): condición «bajo el canto», salvación al oír, inmunidad por sordera, oídos tapados y distancia,
// olvido de la víctima devorada, recuperación y restitución de la memoria, silencio del festín (terror), filtro de lugar subterráneo, tapones de cera,
// aviso al DM y prompt fijo ≤ 67.600. Dados fijos.
import { nuevaPartida, normalizarPartida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { reconocer, ESTADOS_TEMPORALES, efectos } from "../../src/condiciones.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { TABLA, sortearEncuentro, enSubterraneo } from "../../src/encuentros.ts";
import { estadoParaDM } from "../../src/navegador.ts";
import { tesoroPorId } from "../../src/tesoro.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { buscarCriatura } from "../../src/bestiario.ts";
import { generarBotinDe } from "../../src/botin.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const txt = (r: any) => (typeof r === "string" ? r : r?.contenido ?? JSON.stringify(r));
const d20 = (...v: number[]) => iniciarRegistroDados([...v, ...Array.from({ length: 12 }, () => v[v.length - 1])].map((valor) => ({ caras: 20, valor })));
const NOMBRES = ["Aldo", "Brisa", "Cala", "Dara"];

function mk(extra: Record<string, object> = {}, metros = 20) {
  const p = nuevaPartida(); normalizarPartida(p); const E = (n: string, x: object): any => ejecutar(n, x, p);
  for (const n of NOMBRES) E("guardar_personaje", { don_arcano: false, nombre: n, jugador: n, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel: 5, pv_max: 90, ca: 12, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga", "Esencia Clara"], dote: "Terco", ...(extra[n] ?? {}) });
  E("aparecer_criatura", { nombre: "Falsa hidra" });
  const j = Object.values(p.jefes)[0] as any; j.pv = j.pv_max = 5000;
  E("plano", { escena: "ciénaga", poner: [{ nombre: "Aldo" }] });
  E("plano", { poner: [...NOMBRES.slice(1).map((n) => ({ nombre: n, ref: "Aldo", direccion: "E", metros: 2 })), { nombre: j.nombre, ref: "Aldo", direccion: "N", metros }] });
  const cond = (n: string) => (p.personajes[n].condiciones as string[]);
  return { p, E, j, cond };
}
const cantar = (m: ReturnType<typeof mk>, objetivos: string[], ...dados: number[]) => { d20(...dados); const r = m.E("habilidad_criatura", { criatura: "Falsa hidra", habilidad: "Canto de olvido", objetivos }); liberarDados(); return r; };
const bajo = (m: ReturnType<typeof mk>, n: string) => m.cond(n).some((c) => /^bajo el canto/.test(c));

// ---- 1. la condición
{ const c = reconocer("bajo el canto (Falsa hidra)");
  t(c?.id === "canto" && reconocer("oídos tapados")?.id === "tapones" && !(ESTADOS_TEMPORALES as readonly string[]).includes("canto") && ESTADOS_TEMPORALES.length === 9, "«bajo el canto» y «oídos tapados» están en el catálogo y NO son estados temporales (ni los quitan vial ni cuidados)");
  t(/no la percibe ni sabe que existe/.test(c!.regla) && /no puede designarla/.test(c!.regla) && efectos(["bajo el canto"]).ids.includes("canto"), "efectos: reconoce la condición y su regla");
  const m = mk(); m.cond("Aldo").push("bajo el canto", "cegado (radiante)"); m.cond("Brisa").push("Esencia Clara");
  const r = m.E("usar_vial", { vial: "Esencia Clara", receptor: "Aldo", portador: "Aldo" });
  t(m.cond("Aldo").includes("bajo el canto") && !m.cond("Aldo").some((x) => /cegado/.test(x)), "la Esencia Clara quita el cegado y NO el canto", txt(r).slice(0, 100));
  const cu = m.E("usar_recurso", { quien: "Aldo", recurso: "Cuidados de estado", objetivo: "Aldo" }); void cu;
  t(m.cond("Aldo").includes("bajo el canto"), "los Cuidados de estado tampoco lo quitan"); }

// ---- 2. salvación al oír
{ const m = mk(); const r = cantar(m, ["Aldo", "Brisa"], 2, 20);
  t(!r.error && bajo(m, "Aldo") && !bajo(m, "Brisa"), "el canto: Aldo falla (2) y queda bajo el canto; Brisa lo supera (20) y sí la percibe", txt(r).slice(-200));
  t(/no percibe a Falsa hidra ni sabe que existe/.test(txt(r)) && /no la menciones/.test(txt(r)), "el DM recibe el aviso de no mencionarla");
  m.E("plano", { poner: [{ nombre: m.j.nombre, ref: "Aldo", direccion: "N", metros: 1.5 }] });
  const a = m.E("atacar", { atacante: "Aldo", objetivo: m.j.nombre, dano: "1d4", bono: 5 });
  t(a.error && /bajo el canto/.test(txt(a)) && /no puede designarla/.test(txt(a)), "quien está bajo el canto no puede designarla como objetivo", txt(a).slice(0, 100));
  d20(15); const b = m.E("atacar", { atacante: "Brisa", objetivo: m.j.nombre, dano: "1d4", bono: 5 }); liberarDados();
  t(!/bajo el canto/.test(txt(b)), "quien lo superó no tiene el veto del canto (puede designarla)", txt(b).slice(0, 80));
  d20(2); const pa = m.E("habilidad_criatura", { criatura: "Falsa hidra", habilidad: "Presencia aterradora", objetivos: ["Aldo", "Cala"] }); liberarDados();
  t(!bajo(m, "Cala") && /Aldo está bajo el canto: no la percibe/.test(txt(pa)) && !m.cond("Aldo").some((x) => /asustad/.test(x)) && m.cond("Cala").some((x) => /asustad/.test(x)), "quien está bajo el canto no se asusta (no la percibe); quien la ve, sí", txt(pa).slice(-220));
  const dm = estadoParaDM(m.p); t(/EL CANTO/.test(dm) && /Bajo el canto[^\n]*Aldo/.test(dm), "el estado del DM lo muestra"); }

// ---- 3. quién NO se ve afectado
{ const m = mk({}, 20); m.cond("Brisa").push("ensordecido (trueno: 3 asaltos)"); m.cond("Cala").push("oídos tapados");
  const r = cantar(m, ["Aldo", "Brisa", "Cala"], 2); t(bajo(m, "Aldo") && !bajo(m, "Brisa") && !bajo(m, "Cala") && /no oye/.test(txt(r)), "sordos y con los oídos tapados no se ven afectados", txt(r).slice(-200));
  const lejos = mk({}, 50); const r2 = cantar(lejos, ["Aldo"], 2); t(!bajo(lejos, "Aldo") && /fuera del alcance/.test(txt(r2)), "fuera del alcance (36 m) no se oye: a 50 m no afecta", txt(r2).slice(-120));
  const cerca = mk({}, 30); cantar(cerca, ["Aldo"], 2); t(bajo(cerca, "Aldo"), "a 30 m (dentro de los 36) sí"); }

// ---- 4. olvidar a la víctima devorada
{ const m = mk(); cantar(m, ["Aldo", "Brisa"], 2, 20);
  const vivo = m.E("habilidad_criatura", { criatura: "Falsa hidra", habilidad: "Devorar", objetivos: ["Dara"] });
  t(vivo.error && /no está incapacitado/.test(txt(vivo)) && !m.p.olvidos?.length, "no devora a quien aún pelea");
  m.p.personajes.Dara.pv = 0; m.cond("Dara").push("inconsciente");
  const r = m.E("habilidad_criatura", { criatura: "Falsa hidra", habilidad: "Devorar", objetivos: ["Dara"] });
  t(!r.error && m.cond("Dara").includes("muerto") && m.p.olvidos?.[0]?.victima === "Dara" && m.p.olvidos[0].quienes.join() === "Aldo", "devora a Dara (incapacitada): la olvida quien está bajo el canto (Aldo) y no quien la vio (Brisa)", JSON.stringify(m.p.olvidos));
  t(/Aldo \(bajo el canto\) ya no recuerdan/.test(txt(r)) && /Brisa, Cala sí lo recuerdan/.test(txt(r)) && /no la menciones/.test(txt(r)), "avisa al DM de quién olvida y quién no", txt(r).slice(-260));
  const dm = estadoParaDM(m.p); t(/OLVIDADO: Dara/.test(dm) && /NO la menciones/.test(dm), "el estado del DM dice que NO la mencione ni su relación");
  const pnj = mk(); cantar(pnj, ["Aldo"], 2); const r3 = pnj.E("habilidad_criatura", { criatura: "Falsa hidra", habilidad: "Devorar", objetivos: ["Mara la tabernera"] });
  t(!r3.error && pnj.p.olvidos?.[0]?.victima === "Mara la tabernera" && pnj.p.olvidos[0].quienes.join() === "Aldo", "también devora a un PNJ por nombre y la olvidan los que están bajo el canto");
  // ---- 5. recuperación
  const q = m.E("condicion", { objetivo: "Aldo", accion: "quitar", condicion: "bajo el canto" });
  t(!bajo(m, "Aldo") && !m.p.olvidos?.length && /recuerda/.test(txt(q)) && /Dara/.test(txt(q)) && /horror de recordar/.test(txt(q)), "romper el canto devuelve la conciencia y la memoria: se eliminan los olvidos y se narra el horror de recordar", txt(q).slice(0, 220)); }
{ const m = mk(); cantar(m, ["Aldo", "Brisa"], 2); m.cond("Aldo").length; d20(20); const r = m.E("condicion", { objetivo: "Aldo", accion: "aplicar", condicion: "ensordecido", nota: "3 asaltos" }); liberarDados();
  t(!bajo(m, "Aldo") && /recupera la conciencia/.test(txt(r)) && /ventaja|\[/.test(txt(r)), "ensordecer a quien está bajo el canto: salvación inmediata (con ventaja) y, si la supera, recupera la conciencia", txt(r).slice(0, 200));
  d20(1); const r2 = m.E("condicion", { objetivo: "Brisa", accion: "aplicar", condicion: "oídos tapados" }); liberarDados();
  t(bajo(m, "Brisa") && /Sigue bajo el canto/.test(txt(r2)), "si falla la salvación (con ventaja, 1 y 1) sigue bajo el canto", txt(r2).slice(0, 200));
  m.E("iniciativa", { participantes: ["Aldo", "Brisa", m.j.nombre] }); d20(20); const sa = m.E("siguiente_asalto", {}); liberarDados();
  t(!bajo(m, "Brisa") && /recupera la conciencia/.test(txt(sa)), "al empezar el asalto, quien ya no oye lo intenta de nuevo y se recupera", txt(sa).slice(0, 200)); }

// ---- 6. el silencio del festín
{ const m = mk({ Cala: { personalidad: ["temerario"] } }); cantar(m, ["Aldo", "Cala"], 2);
  d20(1); const r = m.E("habilidad_criatura", { criatura: "Falsa hidra", habilidad: "Silencio del festín", objetivos: ["Aldo"] }); liberarDados();
  t(!r.error && !bajo(m, "Aldo") && !bajo(m, "Cala") && /calla/.test(txt(r)) && /terror/.test(txt(r)), "al callar, todos los que estaban bajo el canto despiertan y ven lo que pasa", txt(r).slice(-300));
  t(m.cond("Aldo").some((x) => /asustad/.test(x)), "el terror: Aldo falla la salvación de SAB y queda asustado");
  t(/Cala[^\n]*con ventaja/.test(txt(r)), "el de carácter temerario (sinTerror) tira con ventaja", txt(r).slice(-260));
  t(m.p.canto?.despertados.join() === "Aldo,Cala", "se anota quién despertó durante el silencio");
  iniciarRegistroDados(Array.from({ length: 12 }, () => ({ caras: 6, valor: 1 }))); // la recarga (d6) fija: sin 6 no se recarga (antes era una prueba intermitente, 1 de cada 6)
  const sin = m.E("habilidad_criatura", { criatura: "Falsa hidra", habilidad: "Silencio del festín", objetivos: ["Aldo"] }); liberarDados();
  t(/no se ha recargado|Elige otra acción/.test(txt(sin)) || !!sin.error, "no repite el silencio sin recargarlo (1 vez por combate, recarga 6)", txt(sin).slice(0, 100));
  const r2 = cantar(m, ["Aldo"], 2); t(bajo(m, "Aldo") && m.p.olvidos?.some((o) => /lo vivido/.test(o.suceso ?? "") && o.quienes.includes("Aldo")) && /Olvida lo que vio/.test(txt(r2)), "retoma el canto: quien lo falla olvida lo vivido durante el silencio (olvidos)", JSON.stringify(m.p.olvidos));
  t(/lo vivido/.test(estadoParaDM(m.p)), "y el estado del DM lo recoge"); }

// ---- 7. tapones de cera
{ const x = tesoroPorId("tapones_cera")!;
  t(!!x && x.categoria === "herramienta" && x.valor_po >= 1 && x.valor_po <= 2 && /oídos tapados/.test(x.uso ?? "") && x.nombre === "Tapones de cera", "«Tapones de cera»: herramienta de 1-2 po que da «oídos tapados»");
  let n = 0; for (let i = 0; i < 400; i++) { const p = nuevaPartida(); normalizarPartida(p); const r = generarBotinDe(p, { origen: i % 2 ? "compra" : "hallazgo", cantidad: 5, peligro: 1, region: "Aldenmar" }); if (r.dm.includes("Tapones de cera")) n++; }
  t(n > 0, "salen en tiendas y hallazgos de Aldenmar (puerto y ciudad)", String(n)); }

// ---- 8. lugar subterráneo
{ const sub = TABLA.find((x) => x.id === "falsa_hidra_subsuelo");
  t(!!sub && sub.subterraneo === true && sub.bestiario === "Falsa hidra" && sub.peligro === 3 && sub.peso <= 1 && sub.momento === undefined && !sub.exclusiva && sub.regiones.length === 0, "plantilla «falsa_hidra_subsuelo»: peligro 3, peso bajo, sin momento, solo subterráneo");
  const mkp = (nivel: number) => { const q = nuevaPartida(); normalizarPartida(q); for (let i = 0; i < 2; i++) ejecutar("guardar_personaje", { don_arcano: false, nombre: `P${i}`, jugador: `P${i}`, raza: "Humano del Faro", clase: "Mercenario del Cuervo", nivel, pv_max: 40, ca: 14, atributos: { fue: 12, des: 12, con: 12, int: 10, sab: 10, car: 10 }, inventario: ["Daga"], dote: "Terco" }, q); return q; };
  const sale = (nivel: number, region: string | undefined, preparar?: (q: any) => void) => { let n = 0; for (let v = 1; v <= 1000; v++) { const q = mkp(nivel); preparar?.(q); iniciarRegistroDados([{ caras: 1000, valor: v }, { caras: 100, valor: 90 }, { caras: 100, valor: 90 }, { caras: 100, valor: 90 }]); if (sortearEncuentro(q, { sin_jefe: true, dificultad: "media", ...(region ? { region } : {}) }).includes("Falsa hidra bajo el suelo")) n++; liberarDados(); } return n; };
  const q0 = mkp(5);
  t(enSubterraneo(q0, "las alcantarillas de Aldenmar") && enSubterraneo(q0, "Mina abandonada") && enSubterraneo(q0, "sótano inundado") && !enSubterraneo(q0, "Aldenmar") && !enSubterraneo(q0, undefined) && !enSubterraneo(q0, "Las Ciénagas de Hollín"), "enSubterraneo: alcantarillas, minas y sótanos sí; Aldenmar, las Ciénagas y sin región no");
  t(sale(9, "las alcantarillas de Aldenmar") > 0 && sale(9, "una bodega inundada de Aldenmar") > 0, "sale en alcantarillas y bodegas", `${sale(9, "las alcantarillas de Aldenmar")}`);
  t(sale(9, "Aldenmar") === 0 && sale(9, "Las Ciénagas de Hollín") === 0 && sale(9, "La Marca Hueca") === 0 && sale(9, undefined) === 0 && sale(9, "Mar abierto frente a la Ciudad-Faro") === 0, "nunca sale fuera de un subterráneo (5 contextos × 1000 valores)");
  t(sale(9, undefined, (q) => { q.mapa.lugares.mina = { nombre: "Mina vieja", tipo: "cueva", region: "Karak-Dûm" }; q.mapa.posicion = "mina"; }) > 0 && sale(9, undefined, (q) => { q.mapa.lugares.pozo = { nombre: "Posada del Cuervo", tipo: "posada", region: "Aldenmar" }; q.mapa.posicion = "pozo"; }) === 0, "también por el lugar actual: una cueva sí, una posada no");
  t(sale(1, "las alcantarillas de Aldenmar") === 0 && sale(2, "las alcantarillas de Aldenmar") === 0 && sale(3, "las alcantarillas de Aldenmar") > 0, "topes por nivel intactos (peligro 3: desde el nivel 3)");
  t(sale(9, "las alcantarillas de Aldenmar") / 1000 < 0.15, "es esporádica (< 15 % de los encuentros de las alcantarillas)", String(sale(9, "las alcantarillas de Aldenmar") / 1000)); }

// ---- 9. la ficha y el prompt fijo
{ const F = buscarCriatura("Falsa hidra")!; const f = consultarReglas("criatura", "Falsa hidra");
  t(F.canto === true && ["Canto de olvido", "Silencio del festín", "Devorar", "Presencia aterradora"].every((n) => F.habilidades.some((h) => h.nombre === n)) && /CANTO DE OLVIDO/.test(f) && /SILENCIO DEL FESTÍN/.test(f) && /desapariciones sin nadie que las llore/.test(f) && /subterráneos, alcantarillas/.test(F.region), "ficha: canto, silencio, devorar y presencia; el lore de «desapariciones sin nadie que las llore» y el subsuelo");
  t(buscarCriatura("Hidra")!.canto === undefined && !sistemaWeb().includes("Canto de olvido") && !sistemaWeb().includes("bajo el canto") && sistemaWeb().length <= 67600, "la Hidra no canta; el prompt fijo no menciona el canto y sigue ≤ 67.600", String(sistemaWeb().length)); }
console.log(`${ok} ok, ${mal} fallas`);
