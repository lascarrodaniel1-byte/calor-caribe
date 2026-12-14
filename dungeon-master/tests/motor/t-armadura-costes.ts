// Reforma de armaduras, pasos 4-7 (docs/ARMADURAS.md): costes de la armadura pesada del Caballero (desventajas, sed, vulnerabilidades, FUE mínima) y del Flagelante (Defensa, cicatrices,
// +3 m). Todo depende del interruptor por partida: la partida antigua (sin `reglas_armadura`) no cambia en nada. Fichas sintéticas.
import { nuevaPartida, normalizarPartida, type Personaje } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { resolverPrueba } from "../../src/pruebas.ts";
import { salvacion } from "../../src/reglas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { aplicarDanoAPersonaje, perfilDePersonaje } from "../../src/rasgos.ts";
import { velocidadDe } from "../../src/velocidad.ts";
import { localizar } from "../../src/combate.ts";
import { caEfectiva } from "../../src/manos.ts";
import { desventajaPorArmadura, desventajaSalvacionDes, factorSedArmadura, vulnerabilidadesPorArmadura, faltaFuerzaArmadura } from "../../src/armadura_clase_base.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };

function mk(clase: string, inventario: string[], o: { antigua?: boolean; nivel?: number; fue?: number; des?: number; extra?: object } = {}) {
  const p = nuevaPartida(); normalizarPartida(p); if (o.antigua) delete p.reglas_armadura;
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  E("tirar_don_arcano", { jugador: "Ana" });
  E("guardar_personaje", { nombre: "Sil", jugador: "Ana", raza: "Humano del Faro", clase, nivel: o.nivel ?? 1, pv_max: 40, ca: 18, atributos: { fue: o.fue ?? 16, des: o.des ?? 12, con: 14, int: 10, sab: 14, car: 10 }, inventario, don_arcano: false, dote: "Terco", ...o.extra });
  return { p, E, B: (): Personaje => p.personajes["Sil"] };
}
const CAB = "Caballero Juramentado";
const prueba = (m: ReturnType<typeof mk>, d: object, fijo = [15, 15]) => { iniciarRegistroDados(fijo.map((v) => ({ dado: "d20", resultado: v })) as any); try { return resolverPrueba(m.p, { quien: "Sil", cd: 10, motivo: "t", ...d } as any); } finally { liberarDados(); } };

// ---------------------------------------------------------------- 4. desventajas
{
  const pl = mk(CAB, ["Armadura de placas"]), ma = mk(CAB, ["Cota de mallas"]), es = mk(CAB, ["Armadura de escamas"]), cu = mk(CAB, ["Armadura de cuero"]);
  t(!!desventajaPorArmadura(pl.B(), "sigilo", "des") && !!desventajaPorArmadura(ma.B(), "sigilo", "des") && !!desventajaPorArmadura(es.B(), "sigilo", "des") && !desventajaPorArmadura(cu.B(), "sigilo", "des"), "Sigilo: desventaja con placas, mallas y escamas; no con cuero");
  t(!!desventajaPorArmadura(ma.B(), "acrobacias", "des") && !!desventajaPorArmadura(ma.B(), "juego_de_manos", "des") && !desventajaPorArmadura(es.B(), "acrobacias", "des"), "mallas: desventaja en Acrobacias y Juego de manos; escamas no");
  t(!!desventajaPorArmadura(pl.B(), undefined, "des") && !desventajaPorArmadura(ma.B(), undefined, "des") && !desventajaPorArmadura(pl.B(), "atletismo", "fue"), "placas: desventaja en toda prueba de DES; mallas no; la de FUE tampoco");
  t(!!desventajaSalvacionDes(pl.B()) && !desventajaSalvacionDes(ma.B()), "salvaciones de DES: solo las placas");
  const sil = mk(CAB, ["Cota de mallas de paso silenciosa"]); t(!desventajaPorArmadura(sil.B(), "sigilo", "des") && !!desventajaPorArmadura(sil.B(), "acrobacias", "des"), "«silenciosa» quita la desventaja de Sigilo, no la de Acrobacias");
  const loriga = mk(CAB, ["Loriga de anillas"]); t(!!desventajaPorArmadura(loriga.B(), "acrobacias", "des"), "loriga cuenta como mallas");
  // las armaduras que no cuenta no cuestan nada
  const mer = mk("Mercenario del Cuervo", ["Armadura de placas"]); t(!desventajaPorArmadura(mer.B(), "sigilo", "des") && !desventajaSalvacionDes(mer.B()), "la armadura que no cuenta (placas en un Mercenario) no da desventajas");
  // partida antigua: nada
  const v = mk(CAB, ["Armadura de placas"], { antigua: true }); t(!desventajaPorArmadura(v.B(), "sigilo", "des") && !desventajaPorArmadura(v.B(), undefined, "des") && !desventajaSalvacionDes(v.B()), "partida antigua: ninguna desventaja nueva");
  // en una tirada real
  const r = prueba(pl, { habilidad: "sigilo" }); t(/desventaja/.test(r.texto) && /Armadura de placas/.test(r.texto), "tirada de Sigilo con placas: sale con desventaja y dice por qué", r.texto);
  const r2 = prueba(pl, { atributo: "des" }); t(/desventaja/.test(r2.texto), "prueba pura de DES con placas: desventaja");
  const r3 = prueba(es, { habilidad: "percepcion" }); t(!/desventaja/.test(r3.texto), "Percepción con escamas: normal");
  const r4 = prueba(v, { habilidad: "sigilo" }); t(!/desventaja/.test(r4.texto), "partida antigua: Sigilo con placas, sin desventaja nueva");
  iniciarRegistroDados([{ dado: "d20", resultado: 15 }, { dado: "d20", resultado: 3 }] as any); const sv = salvacion(pl.B(), "des", 10); liberarDados();
  t(/desventaja/.test(sv.texto) && /placas/i.test(sv.texto), "salvación de DES con placas: desventaja", sv.texto);
  iniciarRegistroDados([{ dado: "d20", resultado: 15 }, { dado: "d20", resultado: 3 }] as any); const sv2 = salvacion(pl.B(), "con", 10); liberarDados(); t(!/desventaja/.test(sv2.texto), "salvación de CON con placas: normal");
}

// ---------------------------------------------------------------- 5. sed por armadura
{
  const cond = (m: ReturnType<typeof mk>) => m.B().condiciones.join();
  const horas = (m: ReturnType<typeof mk>, n: number) => { for (let i = 0; i < n; i++) m.E("tiempo", { avanzar: { horas: 1 } }); };
  const prep = (inv: string[], o: { antigua?: boolean; clase?: string } = {}) => { const m = mk(o.clase ?? CAB, inv, { antigua: o.antigua }); m.E("tiempo", { fijar: { dia: 1, hora: 8, minuto: 0 } }); return m; };
  const pl = prep(["Armadura de placas"]); horas(pl, 7); t(!/con sed/.test(cond(pl)), "placas: a las 7 h aún sin sed", cond(pl)); horas(pl, 1); t(/con sed/.test(cond(pl)), "placas: con sed a las 8 h (+50 %)", cond(pl));
  const ma = prep(["Cota de mallas"]); horas(ma, 9); t(!/con sed/.test(cond(ma)), "mallas: a las 9 h aún sin sed", cond(ma)); horas(ma, 1); t(/con sed/.test(cond(ma)), "mallas: con sed a las 10 h (9,6 h; +25 %)", cond(ma));
  const es = prep(["Armadura de escamas"]); horas(es, 11); t(!/con sed/.test(cond(es)), "escamas: 11 h, sin sed"); horas(es, 1); t(/con sed/.test(cond(es)), "escamas: con sed a las 12 h como siempre", cond(es));
  const mer = prep(["Armadura de placas"], { clase: "Mercenario del Cuervo" }); horas(mer, 11); t(!/con sed/.test(cond(mer)), "placas en un Mercenario (no cuentan): sin sed extra");
  const v = prep(["Armadura de placas"], { antigua: true }); horas(v, 11); t(!/con sed/.test(cond(v)), "partida antigua con placas: sed de siempre"); horas(v, 1); t(/con sed/.test(cond(v)), "…con sed a las 12 h");
  const b = prep(["Armadura de placas", "Odre de agua"]); horas(b, 8); t(/con sed/.test(cond(b)), "placas: con sed"); b.E("sustento", { accion: "beber", quienes: ["Sil"] }); t(!/con sed/.test(cond(b)), "beber lo quita"); horas(b, 7); t(!/con sed/.test(cond(b)), "y la cuenta vuelve a empezar (7 h: sin sed)", cond(b)); horas(b, 1); t(/con sed/.test(cond(b)), "…a las 8 h otra vez");
  t(factorSedArmadura(pl.B()) === 1.5 && factorSedArmadura(ma.B()) === 1.25 && factorSedArmadura(es.B()) === 1 && factorSedArmadura(v.B()) === 1, "factor de sed: placas 1,5; mallas 1,25; escamas y antigua 1");
}

// ---------------------------------------------------------------- 6. vulnerabilidades y FUE mínima
{
  const pl = mk(CAB, ["Armadura de placas"]), ma = mk(CAB, ["Cota de mallas"]), es = mk(CAB, ["Armadura de escamas"]), v = mk(CAB, ["Armadura de placas"], { antigua: true }), mer = mk("Mercenario del Cuervo", ["Armadura de placas"]);
  t(aplicarDanoAPersonaje(pl.B(), 10, "eléctrico").final === 20 && aplicarDanoAPersonaje(pl.B(), 10, "trueno").final === 20, "placas: el eléctrico y el trueno hacen el doble");
  t(aplicarDanoAPersonaje(ma.B(), 10, "eléctrico").final === 20 && aplicarDanoAPersonaje(ma.B(), 10, "trueno").final === 10, "mallas: el doble al eléctrico; el trueno, normal");
  t(aplicarDanoAPersonaje(es.B(), 10, "eléctrico").final === 10 && aplicarDanoAPersonaje(pl.B(), 10, "fuego").final === 10, "escamas no son vulnerables; el fuego no (placas)");
  t(aplicarDanoAPersonaje(v.B(), 10, "eléctrico").final === 10 && !perfilDePersonaje(v.B()).vulnerable, "partida antigua: sin vulnerabilidades");
  t(aplicarDanoAPersonaje(mer.B(), 10, "eléctrico").final === 10, "placas en un Mercenario (no cuentan): sin vulnerabilidad");
  const pr = mk(CAB, ["Cota de mallas de pararrayos [O1]"]); t(aplicarDanoAPersonaje(pr.B(), 10, "eléctrico").final === 10, "cota «de pararrayos»: resistencia y vulnerabilidad se anulan");
  const ca = mk(CAB, ["Armadura de placas del campanario [O1]"]); t(aplicarDanoAPersonaje(ca.B(), 10, "trueno").final === 10 && aplicarDanoAPersonaje(ca.B(), 10, "eléctrico").final === 20, "placas «del campanario»: el trueno se anula; el eléctrico sigue al doble");
  const an = mk(CAB, ["Cota de mallas"]); an.B().raza = "Tritón de las Mareas"; (an.B() as any).subespecie = "anguila"; t(aplicarDanoAPersonaje(an.B(), 10, "eléctrico").final === 10, "Anguila con mallas: la resistencia racial anula la vulnerabilidad");
  const quitada = mk(CAB, ["Armadura de placas"]); quitada.B().inventario = []; t(aplicarDanoAPersonaje(quitada.B(), 10, "eléctrico").final === 10, "sin la armadura, se libera");
  // FUE mínima y velocidad
  const vel = (m: ReturnType<typeof mk>) => velocidadDe(m.p, localizar(m.p, "Sil"));
  const flojo = mk(CAB, ["Armadura de placas"], { fue: 14 }), justo = mk(CAB, ["Armadura de placas"], { fue: 15 }), sinA = mk(CAB, [], { fue: 8 });
  t(vel(flojo).metros === vel(sinA).metros - 3 && /pesa demasiado/.test(vel(flojo).motivos.join()), "placas con FUE 14 (pide 15): −3 m, con su motivo", vel(flojo).motivos.join());
  t(vel(justo).metros === vel(sinA).metros, "con FUE 15 no pierde nada");
  const mal13 = mk(CAB, ["Cota de mallas"], { fue: 12 }), ok13 = mk(CAB, ["Cota de mallas"], { fue: 13 }); t(vel(mal13).metros === vel(ok13).metros - 3, "mallas: FUE 12 pierde 3 m; FUE 13 no");
  const va = mk(CAB, ["Armadura de placas"], { fue: 10, antigua: true }); t(vel(va).metros === vel(sinA).metros, "partida antigua: sin penalización por FUE");
  const me = mk("Mercenario del Cuervo", ["Armadura de placas"], { fue: 10 }); t(vel(me).metros === vel(sinA).metros, "armadura que no cuenta: sin penalización");
  t(!!faltaFuerzaArmadura(flojo.B()) && !faltaFuerzaArmadura(justo.B()), "faltaFuerzaArmadura");
  t(vulnerabilidadesPorArmadura(pl.B()).length === 2 && vulnerabilidadesPorArmadura(ma.B()).length === 1, "vulnerabilidadesPorArmadura: placas 2, mallas 1");
}
// ---------------------------------------------------------------- 7. Flagelante: +3 m sin armadura
{
  const vel = (m: ReturnType<typeof mk>) => velocidadDe(m.p, localizar(m.p, "Sil"));
  const base = vel(mk("Mercenario del Cuervo", [])).metros;
  const n1 = mk("Flagelante", ["Maza"], { nivel: 1 }), n4 = mk("Flagelante", ["Maza"], { nivel: 4 }), n9 = mk("Flagelante", ["Maza", "Hábito de penitente"], { nivel: 9 }), ant = mk("Flagelante", ["Maza"], { nivel: 9, antigua: true });
  t(vel(n1).metros === base, "Flagelante nivel 1: velocidad normal");
  t(vel(n4).metros === base + 3 && /Movimiento sin armadura/.test(vel(n4).motivos.join()), "Flagelante nivel 4 (su 2.º nivel de la tabla): +3 m, con su motivo", vel(n4).motivos.join());
  t(vel(n9).metros === base + 3, "…y con su hábito sigue en +3 m");
  t(vel(ant).metros === base, "partida antigua: el Flagelante no recibe el +3 m (reglas de antes)");
  const otra = mk("Berserker de Ceniza", [], { nivel: 9 }); t(vel(otra).metros === base, "otras clases no lo reciben");
  // CA del Flagelante por nivel (Defensa 10+DES+SAB+1, sin tirada) y cicatrices por tramos
  const caF = (n: number) => caEfectiva(mk("Flagelante", ["Maza"], { nivel: n, des: 14, extra: { ca: 12 } }).B());
  t([1, 5, 9, 13].every((n) => caF(n) === 15), "Flagelante: CA 15 (10 + DES 2 + SAB 2 + 1) a cualquier nivel", [1, 5, 9, 13].map(caF).join());
}
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
