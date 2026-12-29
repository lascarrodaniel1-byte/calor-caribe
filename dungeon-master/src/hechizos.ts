// Efectos de los treinta hechizos nuevos (hechizos_base.ts): se validan antes de pagar, se aplican si sale bien y caducan solos.
import { lavado } from "./negador.js";
import { tirar } from "./dados.js";
import type { Partida, Personaje } from "./estado.js";
import type { Hechizo } from "./magia.js";
import { aplicarCondicion, condsDe, igual, localizar, retirarCaido, turnoDe, type Combatiente } from "./combate.js";
import { condicionInmune, efectos } from "./condiciones.js";
import { salvar } from "./estados.js";
import { danarConTipo, conPerfilPnj, inmunidadesCondicionDe, perfilDePnj } from "./bestiario.js";
import { aplicarDano } from "./danos.js";
import { aplicarDanoAPersonaje } from "./rasgos.js";
import { restarPV } from "./segador_base.js";
import { competencia, mod, signo, valor } from "./reglas.js";
import { caida } from "./maniobras.js";
import { sustento } from "./sustento.js";
import { IDIOMAS } from "./idiomas.js";
import { volando, type ConjuroActivo } from "./hechizos_base.js";

/** Metros desde los que cae quien pierde el vuelo sin más datos. */
const ALTURA_VUELO = 9;
const MIN = 60, HORA = 3600;

/** PV para saber si alguien recibió daño (lo que para una Forma salvaje también cuenta). */
const pvDe = (c: Combatiente): number | undefined => (c.tipo === "pj" ? c.p.pv - (c.p.dano_forma ?? 0) : c.tipo === "criatura" ? c.j.pv : c.n.pv);
const buscaC = (partida: Partida, n: string): Combatiente | undefined => { try { return localizar(partida, n); } catch { return undefined; } };
const vivo = (c: Combatiente) => (c.tipo === "pj" ? c.p.pv : pvDe(c) ?? 1) > 0 && !condsDe(c).includes("muerto");
const esEnemigo = (c: Combatiente) => c.tipo === "criatura" || (c.tipo === "pnj" && !c.n.aliado);
const esJefe = (c: Combatiente) => c.tipo === "criatura" && (c.j.definicion.categoria === "jefe" || !!c.j.definicion.regente || !!c.j.definicion.tarasca || c.j.definicion.rasgos.some((r) => /acciones legendarias/i.test(r)));
const grupo = (partida: Partida) => Object.values(partida.personajes).filter((p) => !p.condiciones.includes("muerto"));

function quitarCondicion(partida: Partida, quien: string, cond: string): void {
  const c = buscaC(partida, quien);
  if (!c) return;
  const l = condsDe(c), i = l.indexOf(cond);
  if (i >= 0) l.splice(i, 1);
}

/** Pone una condición en quien no sea inmune; devuelve si quedó puesta. */
function poner(partida: Partida, c: Combatiente, cond: string, out: string[]): boolean {
  const r = aplicarCondicion(partida, { objetivo: c.nombre, accion: "aplicar", condicion: cond });
  const ok = condsDe(c).includes(cond);
  if (!ok) out.push(r.split("\n")[0]);
  return ok;
}

/** Daño de un conjuro a cualquiera, con su ficha de resistencias. */
function danar(partida: Partida, c: Combatiente, n: number, tipo: "psíquico" | "necrótico"): { final: number; texto: string } {
  if (c.tipo === "criatura") {
    const r = danarConTipo(c.j, n, tipo, { magico: true }, partida.combate?.ronda ?? 0);
    if (c.j.pv <= 0) retirarCaido(partida, c.j);
    return { final: r.final, texto: r.texto };
  }
  if (c.tipo === "pj") {
    const f = aplicarDanoAPersonaje(c.p, n, tipo).final, t = restarPV(c.p, f).texto;
    return { final: f, texto: `${c.nombre}: −${f} PV → ${c.p.pv}/${c.p.pv_max}.${t ? ` ${t}` : ""}` };
  }
  const f = conPerfilPnj(c.n) ? aplicarDano({ objetivo: perfilDePnj(c.n), cantidad: n, tipo }).final : n;
  if (c.n.pv !== undefined) c.n.pv = Math.max(0, c.n.pv - f);
  return { final: f, texto: `${c.nombre}: −${f} PV${c.n.pv !== undefined ? ` → ${c.n.pv}/${c.n.pv_max ?? "?"}` : ""}.` };
}

/** Quita un conjuro en marcha. `suave`: se acaba como debía (el que vuela se posa). */
export function terminar(partida: Partida, k: ConjuroActivo, motivo: string, suave = false): string[] {
  const i = partida.conjuros?.indexOf(k) ?? -1;
  if (i < 0) return [];
  partida.conjuros!.splice(i, 1);
  const out = [`✨ ${k.h} de ${k.de} ${motivo}.`];
  for (const n of k.a) {
    if (k.cond && !partida.conjuros!.some((o) => o.cond === k.cond && o.a.some((x) => igual(x, n)))) quitarCondicion(partida, n, k.cond);
    soltarObjetivo(partida, k, n, suave, out);
  }
  if (!partida.conjuros!.length) delete partida.conjuros;
  return out;
}

function soltarObjetivo(partida: Partida, k: ConjuroActivo, n: string, suave: boolean, out: string[]): void {
  const p = partida.personajes[n];
  if (p && k.h === "Armadura de mago") delete p.armadura_mago;
  if (p && k.h === "Respirar bajo el agua") delete p.respira_conjuro;
  if (p && k.h === "Hablar lenguas" && k.dato) { const ids = k.dato.split(","); p.idiomas = (p.idiomas ?? ["comun"]).filter((x) => !ids.includes(x)); }
  if (k.h === "Volar" && !volando(partida, n) && buscaC(partida, n)) {
    if (suave) out.push(`${n} se posa en el suelo.`);
    else out.push(caida(partida, { quien: n, metros: ALTURA_VUELO }));
  }
  if (k.h === "Acelerar" && buscaC(partida, n)) {
    const cond = "incapacitado (agotado por Acelerar)";
    if (poner(partida, localizar(partida, n), cond, out)) {
      (partida.conjuros ??= []).push({ h: "resaca", de: n, a: [n], c: 0, quedan: 6, cond });
      out.push(`${n} se queda sin fuelle: pierde un asalto.`);
    }
  }
}

/** Acaba todo lo que sostenía por concentración (la negación de El Cirujano); quien volaba se posa. */
export const soltarTodo = (partida: Partida, p: Personaje): string[] => (partida.conjuros ?? []).filter((k) => k.conc && igual(k.de, p.nombre)).flatMap((k) => terminar(partida, k, "se deshace", true));
/** La concentración de quien lanza, a voluntad: nadie cae. */
export function soltar(partida: Partida, p: Personaje): string {
  const mios = (partida.conjuros ?? []).filter((k) => k.conc && igual(k.de, p.nombre));
  if (!mios.length) throw new Error(`${p.nombre} no está concentrado en ningún conjuro.`);
  return mios.flatMap((k) => terminar(partida, k, "se deshace: deja de concentrarse", true)).join("\n");
}

/** Tras cada herramienta: gasta tiempo, rompe concentraciones, despierta a los heridos y baja a los que no pueden seguir volando. */
export function revisarConjuros(partida: Partida, segundos: number, asalto: boolean): string[] {
  if (!partida.conjuros?.length) return [];
  const out: string[] = [];
  for (const k of [...partida.conjuros]) {
    if (!partida.conjuros?.includes(k)) continue;
    for (const n of [...k.a]) if (!buscaC(partida, n)) k.a.splice(k.a.indexOf(n), 1);
    if (!k.a.length && k.h !== "Silencio sagrado" && k.h !== "Umbral cerrado") { out.push(...terminar(partida, k, "se acaba: ya no queda nadie bajo su efecto", true)); continue; }
    k.quedan -= segundos;
    if (k.quedan <= 0 || (k.combate && !partida.combate)) { out.push(...terminar(partida, k, "se acaba", true)); continue; }
    // Daño recibido desde la última vez
    const herido = (n: string): number => { const c = buscaC(partida, n), v = c && pvDe(c), antes = k.pv?.[n]; return v !== undefined && antes !== undefined && v < antes ? antes - v : 0; };
    if (k.conc) {
      const c = buscaC(partida, k.de);
      if (!c || !vivo(c) || efectos(condsDe(c)).incapacitado) { out.push(...terminar(partida, k, `se rompe: ${k.de} no puede seguir concentrado`)); continue; }
      const d = herido(k.de);
      if (d) {
        const s = salvar(c, "con", Math.max(10, Math.floor(d / 2)), { contra: "concentración" });
        out.push(`${k.de} intenta mantener ${k.h}: ${s.texto}.`);
        if (!s.exito) { out.push(...terminar(partida, k, "se rompe")); continue; }
      }
    }
    if (k.h === "Sueño pesado" || k.h === "Convertir en bestia") {
      for (const n of [...k.a]) if (herido(n)) {
        k.a.splice(k.a.indexOf(n), 1);
        quitarCondicion(partida, n, k.cond!);
        out.push(k.h === "Sueño pesado" ? `${n} despierta con el golpe.` : `El golpe deshace el conjuro: ${n} vuelve a su forma.`);
      }
    }
    if (k.h === "Volar") {
      for (const n of [...k.a]) {
        const c = localizar(partida, n), d = igual(n, k.de) ? 0 : herido(n);
        const s = d && vivo(c) ? salvar(c, "con", Math.max(10, Math.floor(d / 2))) : undefined;
        if (s) out.push(`${n} intenta seguir en el aire: ${s.texto}.`);
        if (!vivo(c) || (s && !s.exito)) { k.a.splice(k.a.indexOf(n), 1); quitarCondicion(partida, n, k.cond!); out.push(caida(partida, { quien: n, metros: ALTURA_VUELO })); }
      }
    }
    if (asalto && (k.h === "Telaraña" || k.h === "Manos bajo la tierra")) {
      for (const n of [...k.a]) {
        const c = localizar(partida, n);
        const arde = k.h === "Telaraña" && condsDe(c).some((x) => /^quemad/i.test(x));
        const s = arde ? undefined : salvar(c, "fue", k.cd ?? 13);
        if (arde || s!.exito) { k.a.splice(k.a.indexOf(n), 1); quitarCondicion(partida, n, k.cond!); out.push(arde ? `El fuego consume la telaraña de ${n}.` : `${n} se suelta: ${s!.texto}.`); }
      }
    }
    if (!partida.conjuros?.includes(k)) continue;
    if (!k.a.length && k.h !== "Silencio sagrado" && k.h !== "Umbral cerrado") { out.push(...terminar(partida, k, "se acaba: ya no queda nadie bajo su efecto", true)); continue; }
    for (const n of [...k.a, ...(k.conc ? [k.de] : [])]) { const c = buscaC(partida, n), v = c && pvDe(c); if (v !== undefined) (k.pv ??= {})[n] = v; }
  }
  return out;
}

export interface Preparado {
  /** Aplica el efecto (solo si el lanzamiento sale bien). `cd`: la de salvación. */
  aplicar(cd: number): string[];
}

/**
 * Valida los objetivos ANTES de pagar el conjuro y devuelve cómo aplicarlo.
 * `golpe` es el ataque del motor (para Ancla de alma).
 */
export function prepararHechizo(partida: Partida, p: Personaje, h: Hechizo, objetivo: string | undefined, pedido: { circulo: number; nombre: string }, golpe: (atacante: string, objetivo: string) => string): Preparado {
  const circulo = Math.max(h.circulo, pedido.circulo);
  const extra = circulo - h.circulo;
  const textos = (objetivo ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const todos = () => textos.map((n) => localizar(partida, n));
  const uno = (): Combatiente => { if (textos.length !== 1) throw new Error(`${h.nombre}: di un objetivo (objetivo: nombre).`); return todos()[0]!; };
  const enemigos = (max: number): Combatiente[] => {
    const cs = todos();
    if (!cs.length || cs.length > max) throw new Error(`${h.nombre}: di de 1 a ${max} enemigos (objetivo: nombres separados por comas).`);
    const mal = cs.find((c) => !esEnemigo(c) || !vivo(c));
    if (mal) throw new Error(`${h.nombre} es contra enemigos en pie: ${mal.nombre} no lo es.`);
    return cs;
  };
  /** Aliados nombrados o, sin nombres, quien lanza (o todo el grupo). */
  const aliados = (porDefecto: "yo" | "grupo"): string[] => {
    if (!textos.length) return porDefecto === "yo" ? [p.nombre] : grupo(partida).map((x) => x.nombre);
    return todos().map((c) => { if (c.tipo === "criatura") throw new Error(`${h.nombre} es para los tuyos, no para ${c.nombre}.`); return c.nombre; });
  };
  const pj = (n: string) => partida.personajes[n];

  const anotar = (a: string[], quedan: number, o: Partial<ConjuroActivo> = {}): ConjuroActivo => {
    const k: ConjuroActivo = { h: h.nombre, de: p.nombre, a, c: circulo, quedan, ...o };
    if (partida.combate && quedan <= MIN) k.combate = true;
    k.pv = {};
    for (const n of [...a, p.nombre]) { const c = buscaC(partida, n), v = c && pvDe(c); if (v !== undefined) k.pv[n] = v; }
    (partida.conjuros ??= []).push(k);
    return k;
  };
  /** Antes de anotar: acaba la concentración anterior y el mismo conjuro sobre los mismos. */
  const limpiar = (a: string[], conc: boolean): string[] =>
    (partida.conjuros ?? []).filter((k) => (conc && k.conc && igual(k.de, p.nombre)) || (k.h === h.nombre && k.a.some((n) => a.some((x) => igual(x, n)))))
      .flatMap((k) => terminar(partida, k, "se deshace al lanzar otro", k.h === h.nombre));

  /** Salvación o condición durante `seg`; devuelve el texto. */
  const condicionar = (cs: Combatiente[], atr: "sab" | "fue" | "des" | "con", cd: number, cond: string, seg: number, o: Partial<ConjuroActivo> = {}, inmunidad?: string): string[] => {
    const out = limpiar(cs.map((c) => c.nombre), !!o.conc);
    const caen: string[] = [];
    for (const c of cs) {
      if (inmunidad && c.tipo !== "pj" && condicionInmune(inmunidadesCondicionDe(c.tipo === "criatura" ? c.j : c.n), inmunidad)) { out.push(`${c.nombre} es inmune (${inmunidad}).`); continue; }
      const s = salvar(c, atr, cd, { contra: "hechizo" });
      out.push(`${c.nombre}: ${s.texto}.`);
      if (!s.exito && poner(partida, c, cond, out)) caen.push(c.nombre);
    }
    if (caen.length) { anotar(caen, seg, { cond, cd, ...o }); out.push(`${caen.join(", ")}: ${cond}.`); }
    return out;
  };

  switch (h.nombre) {
    case "Confundir": {
      const cs = enemigos(1 + extra);
      return { aplicar: (cd) => condicionar(cs, "sab", cd, "confundido (ataca al más cercano)", 18, {}, "hechizado") };
    }
    case "Sueño pesado": {
      const cs = enemigos(1 + extra);
      return { aplicar: (cd) => cs.flatMap((c) => condicionar([c], "sab", cd, "dormido (Sueño pesado)", esJefe(c) ? 6 : 10 * MIN, {}, "dormido")) };
    }
    case "Borrar el rostro": {
      const c = uno();
      if (c.tipo === "pj") throw new Error("Borrar el rostro no se usa contra el grupo.");
      return { aplicar: (cd) => {
        const s = salvar(c, "sab", cd, { contra: "hechizo" });
        if (s.exito) return [`${c.nombre}: ${s.texto}. Se acordará de ti.`];
        const out = [`${c.nombre}: ${s.texto}. Olvida haber visto a ${p.nombre}: su cara es un borrón.`];
        const npc = Object.values(partida.pnjs ?? {}).find((x) => igual(x.nombre, c.nombre));
        if (npc) npc.estado = [npc.estado, `no recuerda haber visto a ${p.nombre}`].filter(Boolean).join("; ");
        poner(partida, c, `olvidó a ${p.nombre}`, out);
        return out;
      } };
    }
    case "Pesadilla compartida": {
      const cs = enemigos(4 + extra);
      return { aplicar: (cd) => {
        const t = tirar(`${4 + 2 * extra}d8`).total, out = [`La pesadilla: ${t} de daño psíquico.`], caen: string[] = [];
        for (const c of cs) {
          const s = salvar(c, "sab", cd, { contra: "hechizo" });
          out.push(`${c.nombre}: ${s.texto}. ${danar(partida, c, s.exito ? Math.floor(t / 2) : t, "psíquico").texto}`);
          if (!s.exito && buscaC(partida, c.nombre) && vivo(c) && poner(partida, c, "asustado (Pesadilla)", out)) caen.push(c.nombre);
        }
        if (caen.length) anotar(caen, 18, { cond: "asustado (Pesadilla)" });
        return out;
      } };
    }
    case "Umbral cerrado": {
      const puerta = objetivo?.trim() || "la puerta que tiene delante";
      return { aplicar: () => { const out = limpiar([], false); anotar([], 8 * HORA, { dato: puerta, lugar: partida.mapa.posicion }); return [...out, `Guarda puesta en ${puerta}: ${p.nombre} sabrá si alguien la cruza (avísale tú) y aquí no sorprenden al grupo.`]; } };
    }
    case "Cadena de guardia": {
      const c = uno();
      if (c.nombre === p.nombre || esEnemigo(c)) throw new Error("Cadena de guardia protege a un aliado.");
      return { aplicar: () => { const out = limpiar([c.nombre], false); anotar([c.nombre], MIN); return [...out, `Desde ahora, los golpes contra ${c.nombre} van a ${p.nombre} (uno por asalto).`]; } };
    }
    case "Romper el hechizo": {
      const cs = todos();
      if (!cs.length) throw new Error("Romper el hechizo: di sobre quién (objetivo).");
      return { aplicar: () => {
        const out: string[] = [];
        const nombres = cs.map((c) => c.nombre);
        for (const k of [...(partida.conjuros ?? [])]) {
          if (!nombres.some((n) => igual(k.de, n) || k.a.some((x) => igual(x, n))) || k.h === "resaca") continue;
          if (k.c > circulo) {
            const t = tirar(`1d20${signo(mod(valor(p, p.magia!.atributo)) + competencia(p))}`).total;
            if (t < 10 + k.c) { out.push(`${k.h} resiste (${t} contra ${10 + k.c}).`); continue; }
          }
          out.push(...terminar(partida, k, "queda deshecho"));
        }
        for (const c of cs) {
          const l = condsDe(c), magicas = l.filter((x) => /^(hechizad|encantad|dominad|dormid|maldit)/i.test(x));
          for (const x of magicas) { l.splice(l.indexOf(x), 1); out.push(`${c.nombre} deja de estar ${x}.`); }
        }
        return out.length ? out : ["No había magia que deshacer."];
      } };
    }
    case "Silencio sagrado": {
      const centro = textos[0] ?? p.nombre;
      const punto = Object.entries(partida.plano?.puntos ?? {}).find(([n]) => igual(n, centro))?.[1];
      const dentro = punto ? [] : textos.length ? todos().map((c) => c.nombre) : [...(partida.combate?.orden.map((o) => o.nombre) ?? grupo(partida).map((x) => x.nombre))];
      return { aplicar: () => {
        const out = limpiar([], true);
        anotar(dentro, MIN, { conc: true, ...(punto ? { x: punto.x, y: punto.y } : {}) });
        return [...out, punto ? `Silencio de 6 m alrededor de ${centro}: dentro nadie lanza magia (tampoco ${p.nombre}).` : `Silencio: ${dentro.join(", ")} no pueden lanzar magia.`];
      } };
    }
    case "Voz de tumba": {
      const c = enemigos(1)[0]!;
      const max = c.tipo === "criatura" ? c.j.pv_max : c.tipo === "pnj" ? c.n.pv_max ?? c.n.pv ?? 0 : 0;
      if (max > 20 || esJefe(c)) throw new Error(`${c.nombre} no es un enemigo débil (más de 20 PV): la Voz de tumba no le hace nada.`);
      return { aplicar: (cd) => condicionar([c], "sab", cd, "asustado (Voz de tumba)", 12, {}, "asustado") };
    }
    case "Manos bajo la tierra":
    case "Telaraña": {
      const cs = enemigos(3 + extra), manos = h.nombre !== "Telaraña";
      return { aplicar: (cd) => condicionar(cs, manos ? "fue" : "des", cd, `retenido (${h.nombre})`, MIN, { conc: true }, "retenido") };
    }
    case "Cambio de deuda": {
      const c = uno();
      if (c.nombre === p.nombre) throw new Error("Cambio de deuda pasa tu herida a OTRO.");
      const herida = p.pv_max - p.pv;
      if (herida <= 0) throw new Error(`${p.nombre} no tiene ninguna herida que pasar.`);
      return { aplicar: (cd) => {
        const t = tirar(`${4 + 2 * extra}d8`).total, s = salvar(c, "con", cd, { contra: "hechizo" });
        const r = danar(partida, c, Math.min(herida, s.exito ? Math.floor(t / 2) : t), "necrótico");
        const cura = Math.min(herida, r.final);
        p.pv += cura;
        return [`${c.nombre}: ${s.texto}. ${r.texto}`, `${p.nombre} recupera ${cura} PV (PV ${p.pv}/${p.pv_max}).`];
      } };
    }
    case "Ancla de alma": {
      const [a, e] = textos;
      const c = a ? localizar(partida, a) : undefined;
      if (!c || c.tipo !== "pj" || !c.p.condiciones.includes("muerto")) throw new Error("Ancla de alma: objetivo «Aliado muerto» o «Aliado muerto, Enemigo».");
      const cuando = partida.muertes?.[c.nombre];
      if (partida.reloj && (cuando === undefined || partida.reloj.segundos - cuando > HORA)) throw new Error(`${c.nombre} lleva más de una hora muerto: su alma ya no está aquí.`);
      const enemigo = e ? localizar(partida, e) : undefined;
      return { aplicar: () => {
        delete partida.muertes?.[c.nombre];
        if (!enemigo) return [`El alma de ${c.nombre} vuelve un instante para despedirse (díselo a la mesa y deja que hable).`];
        const antes = { pv: c.p.pv, conds: [...c.p.condiciones] };
        c.p.pv = 1;
        c.p.condiciones = [];
        const turno = partida.combate?.turnos?.[c.nombre];
        if (turno) delete turno.ataques;
        const texto = golpe(c.nombre, enemigo.nombre);
        c.p.pv = antes.pv;
        c.p.condiciones = antes.conds;
        return [`El alma de ${c.nombre} se levanta para un último golpe:`, texto, `${c.nombre} se apaga del todo.`];
      } };
    }
    case "Mano de mago": return { aplicar: () => ["Una mano de aire hace lo que le pida a 9 m (hasta 4 kg): nárralo."] };
    case "Prestidigitación": return { aplicar: () => ["Un truco menor: nárralo. No hace daño ni engaña a quien lo ve venir."] };
    case "Reparar": {
      const cs = textos.length ? todos() : [localizar(partida, p.nombre)];
      return { aplicar: () => {
        const out: string[] = [];
        for (const c of cs) {
          for (const x of condsDe(c).filter((y) => /^corro[ií]d/i.test(y))) { quitarCondicion(partida, c.nombre, x); out.push(`${c.nombre}: la corrosión desaparece del equipo.`); }
          if (c.tipo === "pj") c.p.inventario = c.p.inventario.map((o) => { const s = o.replace(/\s*\((rot|mellad|quebrad)[oa]\)/i, ""); if (s !== o) out.push(`${c.nombre}: queda arreglado ${s}.`); return s; });
        }
        return out.length ? out : ["Arregla un objeto pequeño roto: nárralo."];
      } };
    }
    case "Conjurar agua": {
      // Agua para lo que haga falta: sin objetivo o nombrando a los suyos, el grupo bebe y llena; quien arde se apaga; cualquier otra cosa se llena, lava o empapa.
      const litros = 40 * (1 + extra);
      const seres = textos.map((n) => buscaC(partida, n)).filter((c): c is Combatiente => !!c);
      const arden = seres.filter((c) => condsDe(c).some((x) => /^quemad/i.test(x)));
      const mojados = seres.filter((c) => esEnemigo(c) && !arden.includes(c));
      const beben = !textos.length || seres.some((c) => !esEnemigo(c) && !arden.includes(c));
      const cosas = textos.filter((n) => !buscaC(partida, n));
      return { aplicar: () => {
        const out: string[] = [`Brotan hasta ${litros} litros de agua limpia a 9 m.`];
        for (const c of arden) {
          for (const x of condsDe(c).filter((y) => /^quemad/i.test(y))) quitarCondicion(partida, c.nombre, x);
          if (partida.estadosDano) partida.estadosDano = partida.estadosDano.filter((e) => !(igual(e.nombre, c.nombre) && e.id === "quemado" && e.inmuneHasta === undefined));
          out.push(`El agua cae sobre ${c.nombre}: el fuego se apaga.`);
        }
        for (const c of mojados) { out.push(`${c.nombre} queda empapado (sin daño).`); if (c.tipo === "criatura") out.push(...lavado(partida, c.j)); }
        for (const n of cosas) out.push(/fuego|hoguera|incendi|llama|brasa|antorcha|ardiendo|fogata/i.test(n) ? `El agua cae sobre ${n}: se apaga.` : `El agua va a ${n}: llena, lava, empapa o corre por donde haga falta; nárralo según lo que quería el jugador.`);
        if (!beben) return out;
        for (const q of grupo(partida)) {
          if (partida.reloj) out.push(sustento(partida, { accion: "beber", quienes: [q.nombre], libre: true }).split("\n").slice(1).join("\n"));
          q.inventario = q.inventario.map((o) => o.replace(/odre vac[ií]o/i, "Odre de agua"));
        }
        return [...out, "El grupo bebe y los odres quedan llenos (no hace falta sustento aparte)."];
      } };
    }
    case "Conjurar comida": {
      if (!partida.reloj) throw new Error("El reloj no está fijado: sin él no se cuenta el hambre.");
      return { aplicar: () => [sustento(partida, { accion: "comer", quienes: grupo(partida).map((x) => x.nombre), libre: true }).split("\n").slice(1).join("\n"), "Es pan soso y fruta aguada: se pudre antes de mañana."] };
    }
    case "Caída de pluma": {
      const a = aliados("grupo");
      return { aplicar: () => { const out = limpiar(a, false); anotar(a, 10 * MIN); return [...out, `10 min sin daño por caídas: ${a.join(", ")}.`]; } };
    }
    case "Disfrazarse":
    case "Armadura de mago":
    case "Hablar lenguas": {
      const a = aliados("yo");
      if (a.length !== 1 || !pj(a[0]!)) throw new Error(`${h.nombre}: un solo personaje.`);
      const q = pj(a[0]!)!;
      return { aplicar: () => {
        const out = limpiar(a, false);
        if (h.nombre === "Armadura de mago") { q.armadura_mago = true; anotar(a, 8 * HORA); return [...out, `${q.nombre}: sin armadura, CA 13 + DES durante 8 h.`]; }
        if (h.nombre === "Disfrazarse") { anotar(a, HORA); return [...out, `${q.nombre} parece otra persona durante 1 h (ventaja para hacerse pasar).`]; }
        const nuevos = IDIOMAS.map((i) => i.id).filter((i) => !(q.idiomas ?? ["comun"]).includes(i));
        q.idiomas = [...(q.idiomas ?? ["comun"]), ...nuevos];
        anotar(a, HORA, { dato: nuevos.join(",") });
        return [...out, `${q.nombre} entiende y habla todos los idiomas durante 1 h.`];
      } };
    }
    case "Abrir cerraduras": return { aplicar: () => {
      const t = tirar("1d6").total;
      return [`La cerradura salta con un chasquido que se oye a 90 m.${t <= 2 ? " ALGUIEN LO HA OÍDO (1d6 = " + t + "): que venga a mirar." : ` (1d6 = ${t}: nadie acude, de momento.)`}`];
    } };
    case "Trepar como araña":
    case "Volar": {
      const a = aliados("yo");
      if (a.length > 1 + extra) throw new Error(`${h.nombre}: hasta ${1 + extra} objetivo(s) con este círculo.`);
      const vuelo = h.nombre === "Volar", cond = vuelo ? "volando (18 m)" : "trepa como araña";
      return { aplicar: () => {
        const out = limpiar(a, true);
        const k = anotar(a, vuelo ? 10 * MIN : HORA, { conc: true, cond });
        for (const n of k.a) poner(partida, localizar(partida, n), cond, out);
        return [...out, vuelo ? `${a.join(", ")} echa a volar: el cuerpo a cuerpo sin alcance no le llega.` : `${a.join(", ")} puede andar por paredes y techos.`];
      } };
    }
    case "Respirar bajo el agua": {
      const a = aliados("grupo");
      return { aplicar: () => {
        const out = limpiar(a, false);
        for (const n of a) { const q = pj(n); if (q) q.respira_conjuro = true; }
        anotar(a, HORA);
        return [...out, `1 h respirando bajo el agua: ${a.join(", ")}.`];
      } };
    }
    case "Acelerar": {
      const a = aliados("yo");
      if (a.length !== 1) throw new Error("Acelerar: un solo objetivo.");
      return { aplicar: () => { const out = limpiar(a, true); anotar(a, MIN, { conc: true }); return [...out, `${a[0]} va al doble y tiene un ataque más por asalto. Al acabar, pierde un asalto.`]; } };
    }
    case "Agrandar o reducir": {
      const modo = /reducir/i.test(pedido.nombre) ? "reducir" : "agrandar";
      const c = textos.length ? uno() : localizar(partida, p.nombre);
      return { aplicar: (cd) => {
        const out = limpiar([c.nombre], true);
        if (esEnemigo(c)) { const s = salvar(c, "con", cd, { contra: "hechizo" }); out.push(`${c.nombre}: ${s.texto}.`); if (s.exito) return out; }
        const cond = modo === "reducir" ? "reducido" : "agrandado";
        anotar([c.nombre], MIN, { conc: true, dato: modo, cond });
        poner(partida, c, cond, out);
        return [...out, `${c.nombre} queda ${cond}.`];
      } };
    }
    case "Puerta dimensional": {
      const a = [p.nombre, ...(textos.length ? aliados("yo") : [])].filter((n, i, l) => l.indexOf(n) === i);
      if (a.length > 2) throw new Error("Puerta dimensional: quien lanza y un acompañante.");
      return { aplicar: () => {
        for (const n of a) {
          const c = localizar(partida, n);
          for (const x of condsDe(c).filter((y) => /^(agarrad|retenid|inmovilizad|sometid)/i.test(y))) quitarCondicion(partida, n, x);
          for (const k of partida.conjuros ?? []) if (k.cond?.startsWith("retenido")) k.a = k.a.filter((x) => !igual(x, n));
          if (partida.combate) { const t = turnoDe(partida, c.nombre); t.salto = 150; t.retirada = true; }
        }
        return [`${a.join(" y ")} desaparece y sale hasta a 150 m, sin provocar ataques: muévelo ahora con plano {mover}.`];
      } };
    }
    case "Convertir en bestia": {
      const c = enemigos(1)[0]!;
      if (esJefe(c)) throw new Error(`${c.nombre} es un jefe o un regente: no se le puede convertir en bestia.`);
      return { aplicar: (cd) => condicionar([c], "sab", cd, "incapacitado (convertido en un animal inofensivo)", 10 * MIN, { conc: true }, "hechizado") };
    }
  }
  throw new Error(`No sé resolver ${h.nombre}.`);
}
