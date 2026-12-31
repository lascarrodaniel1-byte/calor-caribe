// Aura de coraje del Caballero Juramentado (aura.ts): voto de Lealtad, nivel 5, partidas nuevas.
import { ejecutar, estadoParaDM } from "../../src/navegador.js";
import { nuevaPartida, normalizarPartida } from "../../src/estado.js";
let ok = 0, mal = 0;
const t = (c: unknown, m: string, x: unknown = "") => { if (c) ok++; else { mal++; console.log("FALLA", m, x); } };
const mesa = (o: { nivel?: number; version?: number; votos?: string[]; metros?: number; combate?: boolean } = {}) => {
  const p = nuevaPartida(); p.reglas_clases = o.version ?? 5;
  const pj = (nombre: string, clase: string, x: object = {}) => ({ nombre, jugador: nombre, clase, raza: "Humano del Faro", nivel: o.nivel ?? 5, reglas_clases: o.version ?? 5, atributos: { fue: 14, des: 12, con: 14, int: 10, sab: 12, car: 14 }, inventario: ["Espada larga"], pv: 50, pv_max: 50, ca: 15, condiciones: [], personalidad: ["valiente"], ...x });
  p.personajes.Rosa = pj("Rosa", "Caballero Juramentado", { juramento: { dios: "Ka'i", votos: o.votos ?? ["lealtad", "verdad"], reserva: 20 } }) as never;
  p.personajes.Dora = pj("Dora", "Degollador") as never;
  normalizarPartida(p);
  const ej = (n: string, d: unknown) => { const r = ejecutar(n, d as never, p); if (r.error) throw new Error(`${n}: ${r.contenido}`); return r; };
  if (o.combate !== false) {
    ej("iniciativa", { participantes: ["Rosa", "Dora"], pnj: [{ nombre: "Matón", bono_ataque: 4, ca: 12, pv: 50 }, { nombre: "Guardia", bono_ataque: 4, ca: 12, pv: 50, aliado: true }] });
    ej("plano", { escena: "patio", poner: [{ nombre: "Rosa", tipo: "pj" }, { nombre: "Dora", tipo: "pj", ref: "Rosa", direccion: "E", metros: o.metros ?? 2 }, { nombre: "Matón", tipo: "pnj", ref: "Rosa", direccion: "N", metros: 1.4 }, { nombre: "Guardia", tipo: "pnj", ref: "Rosa", direccion: "S", metros: 1.4 }] });
  }
  const asusta = (n: string) => ej("condicion", { objetivo: n, accion: "aplicar", condicion: "asustado" });
  const miedo = (n: string) => ((p.personajes[n] ?? p.combate!.pnj[n])!.condiciones ?? []).some((c) => /asustad/.test(c));
  return { p, ej, asusta, miedo };
};
{ const m = mesa(), r = m.asusta("Dora"); t(!m.miedo("Dora") && /Aura de coraje de Rosa: Dora/.test(r.aviso ?? ""), "a un compañero a 2 m no lo asustan, y se dice", r.aviso);
  m.asusta("Rosa"); m.asusta("Guardia"); m.asusta("Matón"); t(!m.miedo("Rosa") && !m.miedo("Guardia") && m.miedo("Matón"), "ni a él ni a un aliado; al enemigo, sí");
  t(/aura de coraje/.test(estadoParaDM(m.p)) && !/ni hechizado/.test(estadoParaDM(m.p)), "la ficha dice lo que hace ahora la Lealtad");
  m.ej("condicion", { objetivo: "Dora", accion: "aplicar", condicion: "hechizado" }); t(m.p.personajes.Dora!.condiciones.some((c) => /hechizad/.test(c)), "solo contra el miedo"); }
{ const m = mesa({ metros: 6 }); m.asusta("Dora"); t(m.miedo("Dora"), "a 6 m no llega");
  m.ej("plano", { mover: [{ nombre: "Dora", hacia: "Rosa", metros: 4.5 }] }); t(!m.miedo("Dora"), "al entrar en el aura se le pasa", m.p.personajes.Dora!.condiciones); }
{ const m = mesa({ combate: false }); m.asusta("Dora"); t(!m.miedo("Dora"), "fuera de combate el grupo va junto"); }
{ const m = mesa(); m.p.personajes.Rosa!.pv = 0; m.asusta("Dora"); t(m.miedo("Dora"), "si cae, el aura se apaga"); }
{ const m = mesa(); m.p.personajes.Rosa!.juramento!.roto = { voto: "Lealtad", motivo: "x", consecuencia: "y" }; m.asusta("Dora"); t(m.miedo("Dora"), "con el juramento roto, tampoco"); }
{ const m = mesa({ nivel: 4 }); m.asusta("Dora"); t(m.miedo("Dora"), "antes del nivel 5, no"); }
{ const m = mesa({ votos: ["verdad"] }); m.asusta("Dora"); t(m.miedo("Dora"), "sin el voto de Lealtad, no"); }
{ const m = mesa({ version: 4 }); m.asusta("Dora"); t(m.miedo("Dora") && /ni hechizado/.test(estadoParaDM(m.p)), "las partidas ya empezadas siguen igual"); }
t(nuevaPartida().reglas_clases === 5, "las partidas nuevas lo traen");
console.log(`${ok} ok, ${mal} fallas`);
if (mal) process.exit(1);
