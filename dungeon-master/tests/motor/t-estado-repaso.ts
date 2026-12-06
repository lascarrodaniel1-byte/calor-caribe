// Estado reducido para el repaso (optimización 9): la segunda pasada solo REGISTRA lo narrado, así que no recibe la secuencia de turnos, los rasgos automáticos,
// la variedad de enemigos, la política de los regentes ni las fichas completas de las criaturas. Todo lo que se registra sigue entero. Partidas SINTÉTICAS.
import { readFileSync } from "node:fs";
import { estadoParaDM, estadoParaRepaso } from "../../src/navegador.ts";
import { ejecutar } from "../../src/herramientas.ts";
import { partidaLarga } from "../fixtures/generadores/mk-larga.ts";
let ok = 0, mal = 0; const t = (c: boolean, m: string, x = "") => { console.log(c ? "ok   " : "FALLA", m, x); c ? ok++ : mal++; };
const secciones = (e: string) => e.split(/\n\n(?=## )/);
const cab = (s: string) => s.split("\n")[0];

const L: any = partidaLarga(100);
const E = (n: string, d: object): any => ejecutar(n, d, L);
const pjs = Object.values<any>(L.personajes);
const foco = pjs[0].jugador;

// ---- exploración
const full = estadoParaDM(L, foco, [], null), rep = estadoParaRepaso(L, foco, [], null);
t(rep.length < full.length - 3000, "exploración: el estado del repaso pesa al menos 3.000 caracteres menos", `${full.length} → ${rep.length}`);
const sf = secciones(full), sr = secciones(rep);
t(sr.every((s) => sf.includes(s)), "sin criaturas, todo lo que queda es idéntico al estado completo (nada reescrito)");
const quita = sf.filter((s) => !sr.includes(s)).map(cab);
t(quita.length >= 3 && quita.every((c) => /^## (Secuencia de turnos|Rasgos que el MOTOR|Variedad de enemigos|Regentes)/.test(c)), "solo se quitan secuencia, rasgos automáticos, variedad y regentes", quita.map((c) => c.slice(0, 24)).join(" | "));
for (const x of pjs) t(rep.includes(x.nombre) && rep.includes(`${x.pv}/${x.pv_max}`), `${x.nombre}: ficha y PV siguen en el repaso`);
t(/AHORA: Día \d+, \d\d:\d\d/.test(rep) && /## TABLERO/.test(rep), "hora y tablero presentes");
t(/Objetivo del grupo: \S/.test(rep) && /Próximo paso concreto: \S/.test(rep), "objetivo y próximo paso presentes");
const lugar = L.mapa.lugares[L.mapa.posicion!];
t(rep.includes(`En ${lugar.nombre}`) && rep.includes(lugar.descripcion), "lugar actual con su descripción entera");
t(/## PNJ/.test(rep) && /## Notas de campaña/.test(rep) && /## Libro de sucesos/.test(rep) && /## Mapa/.test(rep) && /## PLANO DE LA ESCENA/.test(rep), "PNJ, notas, libro de sucesos, mapa y plano presentes");
const notas = Object.values<any>(L.notas ?? L.mundo?.notas ?? []);
t(!notas.length || rep.includes(String(notas[notas.length - 1].texto ?? notas[notas.length - 1]).slice(0, 40)), "la última nota de campaña sigue entera");
for (const n of Object.values<any>(L.pnjs ?? {}).filter((x) => x.en_escena).slice(0, 5)) t(rep.includes(n.nombre), `PNJ en escena «${n.nombre}» nombrado`);

// ---- combate: las fichas de criaturas se sustituyen por una línea con su PV
for (const c of ["Ogro", "Hambriento", "Troll de ciénaga"]) E("aparecer_criatura", { nombre: c, repetir: true });
const enemigos = Object.values<any>(L.jefes);
E("iniciativa", { participantes: [...pjs.map((x) => x.nombre), ...enemigos.map((j) => j.nombre)] });
enemigos[0].pv = Math.max(1, enemigos[0].pv - 7);
const fullC = estadoParaDM(L, foco, [], null), repC = estadoParaRepaso(L, foco, [], null);
t(repC.length < fullC.length - 5000, "combate (3 criaturas): al menos 5.000 caracteres menos", `${fullC.length} → ${repC.length}`);
for (const j of enemigos) t(repC.includes(`- ${j.nombre}: ${j.pv}/${j.pv_max} PV`), `${j.nombre}: nombre y PV en una línea`);
t(!/SECRETO\)\n.*Hambriento.*\nESTADO/s.test(repC) && !/Habilidades|Ataques:/.test(secciones(repC).find((s) => /^## Criaturas/.test(s)) ?? "Habilidades"), "sin la ficha completa de las criaturas");
t(/## Combate en curso/.test(repC), "el combate en curso sigue (orden, asalto, PNJ)");
const sc = secciones(repC); t(sc.filter((s) => /^## Criaturas en escena/.test(s)).length === 1, "una sola sección de criaturas");
// condiciones de criatura visibles
enemigos[1].condiciones = ["asustado"]; t(/- .*: \d+\/\d+ PV .*· asustado/.test(estadoParaRepaso(L, foco, [], null)), "las condiciones de la criatura se conservan");

// ---- la página lo usa en el repaso (y solo ahí)
const html = readFileSync(new URL("../../web/artifact.template.html", import.meta.url), "utf8");
const lin = (k: string) => html.split("\n").find((l) => l.includes(k + "({")) ?? "";
t(/estado: V\.estadoParaRepaso\(/.test(lin("V.promptRepaso")) && /estado: V\.estadoParaDM\(/.test(lin("V.promptNarrar")), "la página usa el estado reducido en el repaso y el completo en la red de seguridad de la narración");

// ---- libro de sucesos: el diálogo de un PNJ no se repite (vive en su ficha)
{
  const Q: any = partidaLarga(20);
  E2(Q);
  function E2(q: any) { ejecutar("pnj", { nombre: "Orvek Tal", rol: "boticaria", voz: "baja y seca", quiere: "oro", actitud: "recelosa", dijo: "No vendo nada a quien viene de la Llama Gris, forastero" }, q); }
  const e = estadoParaDM(Q, undefined, [], null), libro = secciones(e).find((s) => /^## Libro de sucesos/.test(s)) ?? "";
  t(/👤 Orvek Tal, boticaria · actitud: recelosa/.test(libro) && !/No vendo nada/.test(libro), "el libro anota al PNJ y su actitud pero no repite lo que dijo");
  t(/Ya ha dicho: .*No vendo nada a quien viene/.test(e), "lo dicho sigue en la ficha del PNJ («Ya ha dicho»)");
}
console.log(`\n${ok} ok, ${mal} fallas`); if (mal) process.exit(1);
