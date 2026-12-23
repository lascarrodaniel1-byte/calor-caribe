// Fuerza mermada (docs/FUERZA.md, src/fuerza*.ts): cada causa, el límite (desmayo), el despertar, la recuperación, las excepciones,
// la ida y vuelta por JSON y la partida sin `reglas_fuerza` idéntica. Datos sintéticos; criaturas del bestiario público.
// Esta es la regresión de la VERSIÓN 1 (partidas ya empezadas con ella); la versión 2 (merma ligada al estado) está en t-fuerza-estado.ts.
import { fichaCorta, fichaTexto, normalizarPartida, nuevaPartida, type Partida } from "../../src/estado.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { iniciarRegistroDados, liberarDados } from "../../src/dados.ts";
import { salvacion, valor } from "../../src/reglas.ts";
import { bonoManiobra } from "../../src/maniobras.ts";
import { motivoNoDote, buscarDote } from "../../src/dotes.ts";
import { causasMerma, mermaFue, SIN_FUERZAS, TOPE_HEMORRAGIA } from "../../src/fuerza_base.ts";
import { consultarReglas, sistemaWeb } from "../../src/prompt-web.ts";
import { ayuda, fichaClicable } from "../../src/ayuda.ts";

let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const ATRS = { fue: 16, des: 12, con: 14, int: 10, sab: 10, car: 10 };
/** Muchos d20 de `v` (los demás dados salen al azar). */
const d20 = (v: number, n = 12) => iniciarRegistroDados(Array.from({ length: n }, () => ({ caras: 20, valor: v })));

function mk(o: { nuevas?: boolean; clase?: string; fue?: number; nivel?: number } = {}) {
  const p: Partida = nuevaPartida(); normalizarPartida(p);
  if (o.nuevas === false) delete p.reglas_fuerza; else p.reglas_fuerza = 1;
  const E = (n: string, d: object): any => ejecutar(n, d, p);
  const g = (nombre: string, clase: string, extra: object = {}) => E("guardar_personaje", { don_arcano: false, nombre, jugador: nombre, raza: "Humano del Faro", clase, nivel: o.nivel ?? 5, pv_max: 90, ca: 12, dote: "Cicatrizado", atributos: { ...ATRS, fue: o.fue ?? 16 }, inventario: ["Espada larga", "Vendas", "Raciones de viaje (5)", "Odre de agua (2)"], ...extra });
  g("Tez", o.clase ?? "Mercenario del Cuervo");
  const tez = () => p.personajes.Tez;
  const fue = () => valor(tez(), "fue");
  const poner = (c: string) => E("modificar_personaje", { nombre: "Tez", agregar_condiciones: [c] });
  const quitar = (c: string) => E("modificar_personaje", { nombre: "Tez", quitar_condiciones: [c] });
  const sangrar = (n: number) => E("avanzar_asaltos", { asaltos: n });
  return { p, E, g, tez, fue, poner, quitar, sangrar };
}

// 0. Interruptor
{ const { p, tez } = mk();
  t(nuevaPartida().reglas_fuerza === 2 && p.reglas_fuerza === 1 && tez().reglas_fuerza === 1, "nuevaPartida escribe la versión 2; una partida con la 1 la conserva y el personaje la hereda");
  t(!mk({ nuevas: false }).tez().reglas_fuerza, "sin el interruptor, el personaje no lo trae"); }

// 1. Hemorragia: 1 punto cada 3 asaltos, contador que se conserva y se reinicia al detenerla; tope
{ const s = mk(); s.poner("hemorragia");
  s.sangrar(2); t(s.fue() === 16, "2 asaltos sangrando: aún nada");
  const r = s.sangrar(1); t(s.fue() === 15 && s.tez().atributos.fue === 16, "3.er asalto: −1 FUE; la base no cambia", `${s.fue()}`);
  t(/pierde Fuerza: FUE 16 → 15 \(hemorragia\)/.test(r.aviso ?? ""), "aviso al perder", r.aviso);
  s.sangrar(2); s.E("detener_hemorragia", { paciente: "Tez", sanador: "Tez", metodo: "vendaje" });
  t(s.fue() === 15 && s.tez().sangre_asaltos === undefined, "detenerla no devuelve nada y reinicia el contador");
  s.poner("hemorragia"); s.sangrar(2); t(s.fue() === 15, "tras reiniciar, 2 asaltos no suman");
  s.sangrar(1); t(s.fue() === 14, "y el 3.º sí");
  s.sangrar(60); t(mermaFue(s.tez()) === TOPE_HEMORRAGIA && s.fue() === 10, "un salto largo topa en 6 puntos", `${s.fue()}`); }

// 2. Sin interruptor: idéntica (mismos dados, mismo resultado, ningún campo nuevo)
{ const correr = (nuevas: boolean) => { const s = mk({ nuevas }); if (!nuevas) { s.poner("hemorragia"); s.sangrar(30); s.poner("debilitado"); s.poner("enfermedad crítica: Peste de las ratas (x)"); } return s; };
  const s = correr(false);
  const claves = Object.keys(s.tez()).filter((k) => /merma|sangre_asaltos|debil_|reglas_fuerza/.test(k));
  t(s.fue() === 16 && !claves.length && !/FUE \d+ →|sin fuerzas/i.test(fichaTexto(s.tez())), "sin reglas_fuerza no se pierde nada ni aparecen campos", claves.join()); }

// 3. Debilitado: 1 por cada vez; no en cascada dentro del mismo asalto
{ const s = mk(); s.poner("debilitado"); t(s.fue() === 15, "debilitado: −1");
  s.E("modificar_personaje", { nombre: "Tez", oro_cambio: 1 }); t(s.fue() === 15, "seguir debilitado no vuelve a cobrar");
  s.quitar("debilitado"); s.E("iniciativa", { participantes: ["Tez"] });
  s.poner("debilitado"); t(s.fue() === 14, "sufrirlo de nuevo: −1 más", `${s.fue()}`);
  d20(1);
  s.E("modificar_personaje", { nombre: "Tez", pv_cambio: -1, tipo_dano: "necrótico" });
  t(s.fue() === 14, "daño necrótico en el mismo asalto: no suma en cascada");
  s.E("siguiente_asalto", {}); s.E("modificar_personaje", { nombre: "Tez", pv_cambio: -1, tipo_dano: "necrótico" });
  t(s.fue() === 13, "otro asalto, otra vez: −1", `${s.fue()}`); liberarDados(); }

// 4. Drenaje de criaturas: es de la versión 2; con la 1 (o sin regla), la Banshee solo hace daño
for (const nuevas of [true, false]) { const s = mk({ nuevas }); s.E("aparecer_criatura", { nombre: "B", plantilla: "Banshee del Velo" }); d20(20, 4);
  const r = s.E("atacar", { atacante: "B", objetivo: "Tez", arma: "Toque marchito", dano: "3d6+3" }); liberarDados();
  t(!r.error && s.fue() === 16 && !s.tez().condiciones.includes("fuerza drenada") && !s.tez().mermada && !/drena/i.test(r.contenido), `sin versión 2 no drena (${nuevas ? "versión 1" : "sin regla"})`, r.contenido.slice(0, 80)); }

// 5. Famélico y deshidratado: 1 por día completo en el estado
{ const s = mk(); s.E("tiempo", { fijar: { dia: 1, hora: 8 } });
  const horas = (h: number) => s.E("tiempo", { avanzar: { horas: h } });
  const beber = () => s.E("sustento", { accion: "beber", libre: true });
  for (let i = 0; i < 12; i++) { horas(10); beber(); } // 120 h sin comer (CON 14: famélico), bebiendo
  t(s.tez().condiciones.includes("famélico") && !s.tez().mermada, "al entrar en famélico aún no cobra", s.tez().condiciones.join());
  horas(24); t(s.tez().mermada?.hambre === 1 && !s.tez().mermada?.sed, "un día famélico: −1; deshidratado desde hace 0 días: nada", JSON.stringify(s.tez().mermada));
  horas(24); t(s.tez().mermada?.hambre === 2 && s.tez().mermada?.sed === 1, "otro día: −1 de hambre y −1 de sed", JSON.stringify(s.tez().mermada));
  // recuperación: el descanso largo no devuelve lo que sigue activo
  s.E("descanso", { tipo: "largo" }); t(s.tez().mermada?.hambre === 2 && s.tez().mermada?.sed === 1, "descanso largo famélico y deshidratado: no vuelve", JSON.stringify(s.tez().mermada));
  s.E("sustento", { accion: "comer", libre: true }); beber();
  t(s.tez().mermada?.hambre === 2, "comer no devuelve nada");
  s.E("descanso", { tipo: "largo" }); t(!s.tez().mermada && s.fue() === 16, "comido y bebido, el descanso largo devuelve todo", JSON.stringify(s.tez().mermada)); }

// 6. Enfermedad grave 2, crítica 4, sin acumular; desaparece al curarse
{ const s = mk(); s.poner("enfermedad grave: Peste de las ratas (bubones)"); t(s.fue() === 14, "grave: −2");
  s.quitar("enfermedad grave"); s.poner("enfermedad crítica: Peste de las ratas (gangrena)"); t(s.fue() === 12, "crítica: −4");
  s.E("modificar_personaje", { nombre: "Tez", oro_cambio: 1 }); s.E("descanso", { tipo: "largo" }); t(s.fue() === 12, "no acumula por día ni la quita el descanso");
  s.quitar("enfermedad crítica"); t(s.fue() === 16, "curada: vuelve sola"); }

// 7. Límite, despertar, sin muerte; descanso corto +1
{ const s = mk({ fue: 5 }); s.poner("debilitado");
  t(s.fue() === 4 && !s.tez().condiciones.includes(SIN_FUERZAS), "FUE 4: en pie");
  s.quitar("debilitado"); const r = s.poner("enfermedad grave: Peste de las ratas (x)");
  t(s.fue() === 2 && s.tez().condiciones.includes(SIN_FUERZAS), "FUE ≤3: inconsciente (sin fuerzas)", `${s.fue()} ${s.tez().condiciones}`);
  t(/cae inconsciente \(sin fuerzas\)/.test(r.aviso ?? "") && !s.tez().muerte && s.tez().pv > 0 && !s.tez().condiciones.includes("muerto"), "no muere ni hace salvaciones contra muerte");
  t(s.E("salvacion_muerte", { nombre: "Tez" }).error === true, "no hay salvación contra muerte");
  t(!salvacion(s.tez(), "fue", 1).exito, "inconsciente: falla la salvación de FUE");
  // otro motivo de inconsciencia se conserva
  s.poner("inconsciente"); s.quitar("enfermedad grave");
  t(!s.tez().condiciones.includes(SIN_FUERZAS) && s.tez().condiciones.includes("inconsciente"), "despertar de las fuerzas no borra otros motivos", s.tez().condiciones.join()); }
{ const s = mk({ fue: 4 }); s.E("iniciativa", { participantes: ["Tez"] }); s.poner("debilitado");
  t(s.tez().condiciones.includes(SIN_FUERZAS), "FUE 4 − 1 = 3: cae");
  s.quitar("debilitado"); const r = s.E("descanso", { tipo: "corto" });
  t(s.fue() === 4 && !s.tez().condiciones.includes(SIN_FUERZAS) && /despierta/.test(r.aviso ?? r.contenido), "descanso corto +1 y despierta", r.aviso); }
{ const s = mk({ fue: 6 }); s.poner("debilitado"); const r = s.E("modificar_personaje", { nombre: "Tez", oro_cambio: 1 }); t(!/a \d punto/.test(r.aviso ?? ""), "sin repetir aviso");
  const s2 = mk({ fue: 6 }); t(/a 2 punto\(s\) de caer/.test(s2.poner("debilitado").aviso ?? ""), "aviso a 1-2 puntos de caer"); }
{ const s = mk({ fue: 3 }); s.E("modificar_personaje", { nombre: "Tez", oro_cambio: 1 }); t(!s.tez().condiciones.includes(SIN_FUERZAS), "FUE base 3 sin pérdida: no cae"); }
{ const s = mk({ fue: 5 }); for (let i = 0; i < 9; i++) { s.poner("hemorragia"); s.sangrar(3); s.E("detener_hemorragia", { paciente: "Tez", sanador: "Tez", metodo: "vendaje" }); }
  t(s.fue() === 1 && !s.tez().condiciones.includes("muerto"), "la merma nunca baja de 1 ni mata", `${s.fue()}`); }

// 8. Sangrando no se recupera; la magia no devuelve; pasar_tiempo en reposo sí
{ const s = mk({ nivel: 3 }); s.poner("debilitado"); s.quitar("debilitado"); s.poner("hemorragia");
  s.E("descanso", { tipo: "largo" }); t(s.fue() === 15, "sangrando no se recupera Fuerza");
  s.E("modificar_personaje", { nombre: "Tez", pv_cambio: 50 }); s.E("detener_hemorragia", { paciente: "Tez", sanador: "Tez", metodo: "vendaje" });
  t(s.fue() === 15, "curar PV o vendar no devuelve Fuerza");
  s.E("pasar_tiempo", { dias: 2, calidad: "reposo" }); t(mermaFue(s.tez()) === 0 || !!s.tez().mermada?.sed || !!s.tez().mermada?.hambre, "el reposo por días la devuelve", JSON.stringify(s.tez().mermada)); }

// 9. Excepciones: furia (nivel 5+) frena el sangrado; Sangre fría la evita; muerto no; criaturas y PNJ no
{ const s = mk({ clase: "Berserker de Ceniza", nivel: 7 }); s.tez().furia = { activa: true, asaltos: 0 }; s.poner("hemorragia"); s.sangrar(9);
  t(!s.tez().mermada, "Berserker en furia: el sangrado no le quita Fuerza");
  s.tez().furia = undefined; s.sangrar(3); t(s.tez().mermada?.hemorragia === 1, "al acabar la furia, vuelve a contar"); }
{ const s = mk({ clase: "Flagelante", nivel: 3 }); s.poner("hemorragia"); s.sangrar(12); t(!s.tez().mermada, "Sangre fría del Flagelante: nada", JSON.stringify(s.tez().mermada)); }
{ const s = mk(); s.E("modificar_personaje", { nombre: "Tez", pv_cambio: -90 }); s.poner("muerto"); s.poner("debilitado"); t(!s.tez().mermada && !s.tez().condiciones.includes(SIN_FUERZAS), "un muerto no la sufre"); }

// 10. Alcance: ataque, daño, Atletismo, salvaciones, requisitos, ficha y base intacta
{ const s = mk({ fue: 16 }); s.poner("enfermedad crítica: Peste de las ratas (x)"); // 16 → 12
  t(bonoManiobra({ tipo: "pj", nombre: "Tez", p: s.tez() }, "atletismo").desglose.startsWith("FUE +1"), "Atletismo usa la efectiva");
  d20(10, 1); t(/1d20\+4|\+4/.test(salvacion(s.tez(), "fue", 10).texto), "salvación de FUE con la efectiva (+1 y competencia +3)", salvacion(s.tez(), "fue", 10).texto); liberarDados();
  s.E("aparecer_criatura", { nombre: "Lobo", plantilla: "Lobo de Ceniza" }); s.E("iniciativa", { participantes: ["Tez", "Lobo"] });
  s.E("plano", { escena: "sala", poner: [{ nombre: "Tez" }] }); s.E("plano", { poner: [{ nombre: "Lobo", ref: "Tez", direccion: "N", metros: 1.5 }] });
  d20(15, 3);
  const r = s.E("atacar", { atacante: "Tez", objetivo: "Lobo", arma: "Espada larga", dano: "1d8+3" }); liberarDados();
  t(/FUE \+1/.test(r.contenido) && /daño corregido por Fuerza mermada: \+1/.test(r.contenido), "ataque y daño con la efectiva", r.contenido.split("\n").slice(0, 3).join(" / "));
  t(/FUE 16 → 12 \(enfermedad\)/.test(fichaTexto(s.tez())) && /FUE 16 → 12/.test(fichaCorta(s.tez())), "ficha y ficha corta muestran FUE 16 → 12");
  const chip = fichaClicable(s.tez()).flat().find((x) => x.k?.tipo === "fuerza");
  t(chip?.t === "FUE 16 → 12 (enfermedad)" && /enfermedad: −4/.test(ayuda(s.p, "Tez", "fuerza", chip!.k!.nombre).cuerpo.join(" ")), "pulsable con explicación", chip?.t);
  t(motivoNoDote(s.tez(), buscarDote("Golpe demoledor")!) !== null, "requisito de dote con la efectiva (12 < 13)"); }

// 11. Volver a guardar la ficha no convierte la efectiva en base; ida y vuelta por JSON
{ const s = mk(); s.poner("enfermedad grave: Peste de las ratas (x)"); s.E("modificar_personaje", { nombre: "Tez", oro_cambio: 1 });
  s.g("Tez", "Mercenario del Cuervo", { atributos: { ...ATRS, fue: 14 } });
  t(s.tez().atributos.fue === 16 && s.fue() === 14 && s.tez().reglas_fuerza === 1, "guardar con la efectiva no la fija como base", `${s.tez().atributos.fue}`);
  s.quitar("enfermedad grave"); s.poner("debilitado");
  const copia: Partida = JSON.parse(JSON.stringify(s.p)); normalizarPartida(copia);
  const q = copia.personajes.Tez;
  t(q.atributos.fue === 16 && valor(q, "fue") === 15 && causasMerma(q).length === 1 && copia.reglas_fuerza === 1, "ida y vuelta por JSON"); }

// 12. Textos
t(/Fuerza mermada/.test(consultarReglas("descansos")) && /Fuerza mermada/.test(consultarReglas("estados")), "consultar_reglas lo explica");
t(sistemaWeb().length === 59454, "sistemaWeb sigue en 59.454", `${sistemaWeb().length}`);

console.log(`\n${ok} ok, ${mal} fallas`); process.exit(mal ? 1 : 0);
