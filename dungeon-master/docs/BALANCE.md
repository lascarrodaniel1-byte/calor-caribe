# Informe de equilibrio de combate (primer pase)

Simulador Monte Carlo que usa el **motor real** (`ejecutar(...)` de `src/herramientas.ts`) para responder a una pregunta: *¿qué encuentros, de qué peligro/VD, matan a un grupo de qué nivel?* No cambia ninguna regla ni dato del juego: solo mide.

- Código: `tests/balance/simular.ts`
- Esta tabla sale de: `npx tsx tests/balance/simular.ts --n 300 --semilla 1 --detalle --n-detalle 60 --comparar --n-comparar 300` (unos 2 minutos; 29 760 combates y 963 177 acciones pasadas por el motor).
- Las secciones 1-8 son el primer pase: **medición** y **PROPUESTAS** (cuando se escribieron, ninguna estaba aplicada). El dueño confirmó después las propuestas 1b, 2 (solo el Juez), 4 (solo el Djinn), 5a y 6; están aplicadas y medidas en la **sección 9 (segunda corrida)**. Los números de las secciones 3-8 son los de antes de esos cambios.

## 1. Cómo ejecutarlo

```
npx tsx tests/balance/simular.ts [--n 60] [--semilla 1] [--rapido] [--detalle] [--comparar]
```

| Opción | Qué hace |
|---|---|
| `--n N` | Combates por celda (60 por defecto; `--rapido` lo deja en 20). Con n=300 el error típico es de ±3 puntos en una celda del 50%. |
| `--semilla S` | Semilla (1 por defecto). Misma semilla, mismos resultados. |
| `--rapido` | Menos combates por celda y menos en el detalle (tabla + detalle + comparaciones en ~15 s). |
| `--detalle` / `--n-detalle N` | Tabla por criatura (1 criatura sola) y nivel. |
| `--criatura TXT` | Solo el detalle de las criaturas cuyo nombre contenga TXT. |
| `--comparar` / `--solo-comparar` / `--n-comparar N` | Comparación A (artes marciales) y B (agua). |
| `--niveles 1,5,9,13` | Niveles del grupo (cualquier lista). |
| `--solo-primero` | Versión estricta: la criatura ataca una vez con su primer ataque (por defecto usa su acción de Atacar completa). |
| `--json ruta` | Vuelca todas las celdas en JSON. |
| `BALANCE_DEBUG=1`, `BALANCE_TRACE=1` | Rechazos y combates sin final; o cada ataque resumido. |

Tiempo: el modo normal (n=60, sin extras) tarda unos 5 s; la corrida de este informe, ~2 min.

## 2. Método

- **Motor real**: `guardar_personaje`, `empunar`, `aparecer_criatura`, `iniciativa`, `plano`, `atacar`, `siguiente_asalto`, `agua`, `arte_marcial`. Los niveles llevan el **desplazamiento de +2** en los desbloqueos (`nvl()`), tal como en el juego (no se desactiva).
- **Determinismo**: los dados del motor salen de `crypto.getRandomValues`; se sustituye por un PRNG mulberry32 sembrado **por combate** con `hash(semilla, celda, nº de combate)`. En las comparaciones, las variantes comparten los mismos dados de partida (comparación apareada, menos ruido).
- **Grupo**: 4 PJ, nivel real 1, 5, 9 o 13. Se rotan 5 composiciones (Mercenario del Cuervo, Caballero Juramentado, Berserker de Ceniza, Cazador de Brujas, Degollador, Flagelante, Hechicero) y las 7 razas de tierra (sin Tritón, salvo en la comparación de agua).
  - Atributos: serie estándar 15,14,13,12,10,8 repartida por clase + bonos de raza + aumentos de característica (+2 al principal en los niveles 4, 8 y 12).
  - PV: dado de golpe de `CLASES` (dado completo + CON en nivel 1, media por nivel después). Sin objetos mágicos.
  - CA fija por clase: Mercenario 18 (malla + escudo), Caballero 18 (escamas + escudo), Berserker 14 (pieles), Cazador 15 (cuero tachonado), Degollador 15 (cuero), Flagelante 14 (sin armadura), Hechicero 12.
  - Armas: Espada larga 1d8 (con escudo), Hacha a dos manos 1d12, dos shotels 1d6 / dos dagas 1d4 (con ataque de mano secundaria), Maza 1d6, Bastón 1d6.
- **Criaturas**: la acción de Atacar de la criatura = la línea de su ficha con «(xN)» N veces, o si no hay ninguna, el primer ataque una vez. Se parsea `"Garras: +5, 1d6+2 cortante"` en arma, daño y tipo (los dados extra, tipo `+ 2d6 veneno`, se suman al daño). `--solo-primero` usa solo el primer ataque una vez.
- **Política de IA** (igual para PJ y criaturas): se coloca (en el plano) junto al enemigo vivo más cercano y ataca al de menos PV que esté a ≤ 2 m. Respeta el límite de ataques por asalto (`ataquesPorAccion`). Si el motor rechaza una acción, se cuenta (y si es «no empuña», se empuña y se reintenta).
- **Fin del combate**: un bando cae, o 20 asaltos («sin final»). Un PJ a 0 PV, o inconsciente, está fuera.
- **Métricas por celda**: % de victorias del grupo, asaltos medios, % de PJ caídos (a 0 PV o muertos), % de PV del grupo que queda, acciones rechazadas por el motor, combates sin final.
- **Semáforo**: 🔴 victorias < 20% (casi imposible) · 🟡 20–40% o > 95% (trivial) · 🟢 el resto.

### Limitaciones (importantes para leer los resultados)

1. **Nadie lanza hechizos ni usa habilidades especiales** (ni PJ ni criaturas): sin aliento de dragón, sin canto de sirena, sin presagios, sin guaridas, sin `habilidad_criatura`, sin regeneración, sin Presa del Degollador ni runas del Cazador. Los Hechiceros pelean con su bastón (son un lastre). **Las criaturas están infravaloradas** (sobre todo Lich, Ysolde, Banshee, Djinn, jefes) y los PJ también (sin conjuros ni habilidades activas); el sesgo neto es hacia que **los PJ ganen más de lo real**.
2. Las criaturas con varias líneas de ataque separadas (Wyverno, Mantícora, Ulfhedinn, Grifo, Lich, Hombre oso…) solo usan una: su daño real está por encima del simulado (aproximadamente ×1,5–2 en esos casos).
3. Sin maniobras, sin furia explícita, sin curación, descansos, objetos, Segundo aliento, Acción súbita.
4. Sin aproximación ni ataques de oportunidad, sin cobertura, sin sorpresa, sin terreno. Colocación instantánea.
5. **Un PJ a 0 PV no recibe más golpes ni tira salvaciones contra la muerte**: por eso «muertos» sale ≈ 0%; la métrica útil es «caídos».
6. CA y equipo fijos por clase, sin objetos mágicos ni mejoras con el nivel: en 13 el grupo lleva la misma CA que en 1.
7. (Histórico: el sistema de heridas se retiró; hoy solo queda la hemorragia, ver el final de este documento.)

## 3. Tabla principal (nivel × encuentro)

n = 300 combates por celda, semilla 1, grupo de 4, criaturas con su acción de Atacar completa. Cada celda: **% victorias** · asaltos medios · % de PJ caídos · % de PV del grupo que queda · (combates sin final en 20 asaltos). «1 criatura, peligro N» recorre por turnos todas las criaturas no jefe de ese peligro; «1 jefe» recorre los 10 jefes; el trío se sortea entre las criaturas de peligro 1-2.

| Encuentro | Nivel 1 | Nivel 5 | Nivel 9 | Nivel 13 |
|---|---|---|---|---|
| 1 criatura, peligro 1 | 🟡 **100%** · 1.3 as. · 1% caídos · 96% PV | 🟡 **100%** · 1.0 as. · 0% caídos · 100% PV | 🟡 **100%** · 1.0 as. · 0% caídos · 100% PV | 🟡 **100%** · 1.0 as. · 0% caídos · 100% PV |
| 1 criatura, peligro 2 | 🟢 **94%** · 4.5 as. · 22% caídos · 73% PV · 2 sin final | 🟡 **100%** · 2.2 as. · 0% caídos · 96% PV | 🟡 **100%** · 1.3 as. · 0% caídos · 99% PV | 🟡 **100%** · 1.2 as. · 0% caídos · 100% PV |
| 1 criatura, peligro 3 | 🟢 **48%** · 5.7 as. · 67% caídos · 31% PV | 🟡 **100%** · 3.5 as. · 9% caídos · 84% PV | 🟡 **100%** · 1.8 as. · 0% caídos · 96% PV | 🟡 **100%** · 1.7 as. · 0% caídos · 98% PV |
| 1 criatura, peligro 4 | 🔴 **5%** · 4.4 as. · 97% caídos · 2% PV | 🟢 **41%** · 7.1 as. · 71% caídos · 25% PV | 🟡 **100%** · 4.0 as. · 19% caídos · 73% PV | 🟡 **100%** · 3.3 as. · 6% caídos · 85% PV |
| 1 criatura, peligro 5 (solo el Lich: el resto son jefes) | 🔴 **0%** · 5.7 as. · 100% caídos · 0% PV | 🟢 **71%** · 11.1 as. · 66% caídos · 28% PV | 🟡 **100%** · 3.9 as. · 4% caídos · 85% PV | 🟡 **100%** · 3.3 as. · 0% caídos · 92% PV |
| 3 criaturas, peligro 1-2 | 🟢 **47%** · 7.7 as. · 68% caídos · 27% PV · 6 sin final | 🟡 **100%** · 4.8 as. · 5% caídos · 85% PV · 1 sin final | 🟡 **100%** · 2.6 as. · 0% caídos · 96% PV | 🟡 **100%** · 2.4 as. · 0% caídos · 98% PV |
| 1 jefe | 🔴 **0%** · 3.6 as. · 100% caídos · 0% PV | 🔴 **11%** · 8.3 as. · 94% caídos · 5% PV · 2 sin final | 🟢 **73%** · 6.4 as. · 44% caídos · 50% PV | 🟢 **88%** · 6.6 as. · 27% caídos · 65% PV · 1 sin final |

Acciones rechazadas por el motor en toda la corrida: **0** (aparte de la anomalía de la sección 7).

### Curva por nivel (n = 200; mismo simulador, más niveles)

| Encuentro | N3 | N4 | N5 | N6 | N7 | N8 | N9 |
|---|---|---|---|---|---|---|---|
| 1 criatura, peligro 3 | 🟢 88% | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% |
| 1 criatura, peligro 4 | 🔴 17% | 🟡 23% | 🟡 39% | 🟢 41% | 🟢 **90%** | 🟡 98% | 🟡 100% |
| 1 criatura, peligro 5 (Lich) | 🔴 0% | 🟡 22% | 🟢 70% | 🟢 87% | 🟡 **100%** | 🟡 100% | 🟡 100% |
| 1 jefe | 🔴 0% | 🔴 5% | 🔴 12% | 🔴 14% | 🟢 **65%** | 🟢 73% | 🟢 73% |

El salto entre el nivel 6 y el 7 (peligro 4: 41% → 90%; jefe: 14% → 65%) coincide con el **Ataque adicional**, que con el desplazamiento llega en el nivel real 7 (`nvl(5)`): duplica el daño de los luchadores de golpe.

### Contrafactual (solo análisis, el simulador no lo usa): sin el desplazamiento de +2

Ejecutado con `VELMORA_DESPLAZO=0 npx tsx tests/balance/simular.ts --n 200 --niveles 1,3,5,7,9,13`. Solo para medir cuánto cuesta el desplazamiento; **el juego real y el simulador por defecto lo mantienen**.

| Encuentro | Nivel | Con desplazo +2 | Sin desplazo |
|---|---|---|---|
| peligro 3 | 3 | 🟢 88% | 🟢 94% |
| peligro 4 | 3 | 🔴 17% | 🟡 23% |
| peligro 4 | 5 | 🟡 39% | 🟢 65% |
| peligro 5 (Lich) | 3 | 🔴 0% | 🔴 10% |
| peligro 5 (Lich) | 5 | 🟢 70% | 🟡 98% |
| 3 criaturas, peligro 1-2 | 3 | 🟢 85% (11 sin final) | 🟢 95% |
| jefe | 5 | 🔴 12% | 🟢 42% |
| niveles 1, 7, 9 y 13 | — | sin diferencias apreciables | sin diferencias apreciables |

## 4. Detalle por criatura (1 criatura sola; n = 60 por celda, ±13 puntos)

Orden: peligro y VD. `sf` = combates sin final en 20 asaltos.

| Criatura | P | VD | N1 | N5 | N9 | N13 |
|---|---|---|---|---|---|---|
| Hambriento | 1 | 1 | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% |
| Lobo de Ceniza | 1 | 1/2 | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% |
| Duende | 1 | 1 | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% |
| Ghul de las fosas | 2 | 2 | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% |
| Gárgola | 2 | 2 | 🟢 75% (7 sf) | 🟡 100% | 🟡 100% | 🟡 100% |
| Arpía | 2 | 2 | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% |
| Ogro | 2 | 3 | 🟡 97% | 🟡 100% | 🟡 100% | 🟡 100% |
| Hombre pez | 2 | 3 | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% |
| Hombre lagarto | 2 | 3 | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% |
| Basilisco | 3 | 5 | 🟡 38% | 🟡 100% | 🟡 100% | 🟡 100% |
| Mantícora | 3 | 5 | 🟢 95% | 🟡 100% | 🟡 100% | 🟡 100% |
| Banshee del Velo | 3 | 5 | 🟢 93% | 🟡 100% | 🟡 100% | 🟡 100% |
| Ulfhedinn | 3 | 5 | 🟢 77% | 🟡 100% | 🟡 100% | 🟡 100% |
| Golem de carne | 3 | 5 | 🔴 12% | 🟡 100% | 🟡 100% | 🟡 100% |
| Elemental de fuego | 3 | 5 | 🟢 77% | 🟡 100% | 🟡 100% | 🟡 100% |
| Elemental de aire | 3 | 5 | 🔴 15% | 🟡 100% | 🟡 100% | 🟡 100% |
| Grifo | 3 | 5 | 🟢 47% | 🟡 100% | 🟡 100% | 🟡 100% |
| Sirena | 3 | 5 | 🟡 100% | 🟡 100% | 🟡 100% | 🟡 100% |
| Troll de ciénaga | 3 | 6 | 🔴 15% | 🟡 100% | 🟡 100% | 🟡 100% |
| Wyverno | 3 | 6 | 🟢 55% | 🟡 100% | 🟡 100% | 🟡 100% |
| Hombre oso | 3 | 6 | 🔴 5% | 🟡 100% | 🟡 100% | 🟡 100% |
| Elemental de agua | 3 | 6 | 🔴 3% | 🟡 100% | 🟡 100% | 🟡 100% |
| Wendigo | 4 | 9 | 🔴 0% | 🟢 78% | 🟡 100% | 🟡 100% |
| Elemental de tierra | 4 | 9 | 🔴 0% | 🔴 2% | 🟡 100% | 🟡 100% |
| Leshen | 4 | 9 | 🔴 0% | 🟢 90% | 🟡 100% | 🟡 100% |
| Moira | 4 | 9 | 🟢 55% | 🟡 100% | 🟡 100% | 🟡 100% |
| Gigante de hueso | 4 | 10 | 🔴 0% | 🔴 10% | 🟡 100% | 🟡 100% |
| Golem de piedra | 4 | 10 | 🔴 0% | 🔴 2% | 🟡 100% | 🟡 100% |
| Hidra | 4 | 10 | 🔴 0% | 🔴 0% | 🟡 97% | 🟡 100% |
| Dragón joven de ceniza | 4 | 11 | 🔴 0% | 🔴 5% | 🟡 100% | 🟡 100% |
| Djinn | 4 | 11 | 🔴 3% | 🟡 100% | 🟡 100% | 🟡 100% |
| Munin, la Memoria | 4 | 11 | 🔴 0% | 🔴 15% | 🟡 100% | 🟡 100% |
| Apóstol | 4 | 12 | 🔴 0% | 🔴 0% | 🟢 78% | 🟡 100% |
| Hugin, el Pensamiento | 4 | 12 | 🔴 0% | 🔴 13% | 🟡 100% | 🟡 100% |
| El Juez Sin Ojos | 5 | 14 | 🔴 0% | 🔴 0% | 🔴 3% | 🟢 60% |
| Vaskar, el Lobo del Eclipse | 5 | 15 | 🔴 0% | 🔴 2% | 🟡 100% | 🟡 100% |
| Ilvara, la Tejedora de Mañanas | 5 | 15 | 🔴 0% | 🔴 0% | 🟡 100% | 🟡 100% |
| Kuru, el Cazador de Leyendas | 5 | 15 | 🔴 0% | 🔴 0% | 🔴 0% | 🟢 45% |
| Lich | 5 | 16 | 🔴 0% | 🟢 67% | 🟡 100% | 🟡 100% |
| Ysolde, la Reina Pálida | 5 | 16 | 🔴 0% | 🟢 93% (2 sf) | 🟡 100% | 🟡 100% |
| La Madre de los Hambrientos | 5 | 16 | 🔴 0% | 🔴 0% | 🟡 100% | 🟡 100% |
| Vaerth, el Sin Rostro | 5 | 16 | 🔴 0% | 🔴 0% | 🟡 100% | 🟡 100% |
| El Que Golpea Bajo la Piedra | 5 | 18 | 🔴 0% | 🔴 0% | 🟡 100% | 🟡 100% |
| Kharoth, Dragón Antiguo del Sol Herido | 5 | 24 | 🔴 0% | 🔴 0% | 🔴 0% | 🟢 58% (1 sf) |

## 5. Comparaciones

### A. Artes marciales (n = 300 por celda; mismos dados en las tres variantes)

Variantes: **sin estilo**; **un luchador** (solo el primer Mercenario aprende su estilo de clase); **todos** los PJ cuya clase ofrece uno. Estilo de clase (el primero que ofrece cada una): Mercenario → Filo del Cuervo; Caballero y Berserker → Piedra de Karak; Cazador y Degollador → Callejón de Aldenmar. El Flagelante ya lleva el Haemajitsu de serie (también en «sin estilo»).

| Celda | Sin estilo | Un luchador | Todos |
|---|---|---|---|
| Troll de ciénaga, nivel 5 | 🟡 100% · 14% caídos · 78% PV | 🟡 100% · 13% · 79% | 🟡 100% · 13% · 79% |
| Gigante de hueso, nivel 5 | 🔴 **11%** · 96% caídos · 3% PV | 🔴 **15%** · 94% · 5% | 🔴 **16%** · 94% · 5% |
| Troll de ciénaga, nivel 9 | 🟡 100% · 0% · 94% PV | 🟡 100% · 0% · 95% | 🟡 100% · 0% · 95% |
| Ogro, nivel 9 | 🟡 100% · 0% · 98% PV | 🟡 100% · 0% · 99% | 🟡 100% · 0% · 99% |
| Gigante de hueso, nivel 9 | 🟡 100% · 18% caídos · 75% PV | 🟡 100% · 9% · 78% | 🟡 100% · 9% · 78% |
| Dragón joven de ceniza, nivel 9 | 🟡 100% · 18% caídos · 74% PV | 🟡 100% · 10% · 78% | 🟡 100% · 10% · 78% |
| Apóstol, nivel 9 | 🟢 **83%** · 59% caídos · 35% PV | 🟢 **87%** · 52% · 39% | 🟢 **89%** · 51% · 40% |

**Lectura**: contra el Troll y el Ogro de nivel 9 el grupo ya gana el 100% sin estilo, así que no hay margen para medir una mejora (el estilo solo acorta un poco el combate: 3,8 → 3,6 asaltos en el Troll de nivel 5). Donde hay margen, el efecto es **modesto pero real**: +4 a +6 puntos de victorias (Gigante nivel 5, Apóstol nivel 9) y casi **la mitad de caídos** frente a Gigante/Dragón de nivel 9 (18% → 9-10%). **Casi todo el efecto lo aporta un solo luchador** (el Filo del Cuervo del Mercenario: +1/+2 al ataque con aliados junto al objetivo y ventaja desde Practicante); añadir Piedra de Karak y Callejón suma muy poco con esta política (solo pasivos: Postura de muro +1 CA, etc.). Es una **cota inferior**: no se simulan las maniobras ni técnicas activas (lanzar, desarmar, arena y codo…).

### B. Agua (n = 300 por celda): grupo de 4 no acuáticos contra una Sirena y 2 Hombres pez

La Sirena y los Hombres pez son del agua (sin penalización); sin sus habilidades especiales. «Entrar» = en el agua sin hundirse; «sumergidos» = bajo el agua todos.

| Variante | Nivel 5 | Nivel 9 |
|---|---|---|
| En tierra | 🟡 100% · 6.0 as. · 4% caídos | 🟡 100% · 3.2 as. · 0% |
| En el agua (entrar) | 🟡 98% · 10.9 as. · 14% | 🟡 100% · 4.5 as. · 0% |
| Sumergidos | 🟡 **37%** · 19.0 as. · 32% · **187 de 300 sin final** | 🟡 100% · **9.1 as.** · 5% |
| Sumergidos + 1 Tritón | 🟢 **69%** · 15.3 as. · 24% · 93 sin final | 🟡 100% · 6.9 as. · 2% |
| Sumergidos + 4 Tritones | 🟡 100% · 6.1 as. · 4% | 🟡 100% · 3.1 as. · 0% |
| En el agua (entrar) + 1 Tritón | 🟡 99% · 9.6 as. · 12% | 🟡 100% · 4.2 as. · 0% |

**Lectura**: el agua **no mata más, pero alarga mucho el combate** (nivel 5: de 6 a 19 asaltos; la mayoría de los combates sumergidos no acaban en 20 asaltos) porque sumergido el no acuático ataca con desventaja y a mitad de daño contra criaturas que no sufren nada. A nivel 5 la victoria baja del 100% al 37% (el resto son tablas, no derrotas: solo 1 de 300; pero un combate de 20 asaltos o más empieza a comerse el aire de los PJ, ≈ 20-30 asaltos, que el simulador no gestiona). **Un solo Tritón en el grupo** (de 4) sube la victoria del 37% al 69% y quita casi un tercio de las tablas; con un grupo entero de Tritones el agua deja de importar. A nivel 9 el grupo lo compensa con volumen de ataques (solo se triplica la duración).

## 6. Hallazgos

### 6.1 El combate no es «injusto» en general: es **muy irregular según el nivel**

1. **Nivel 1: 🔴 casi todo lo que sea peligro ≥ 4 o jefe es imposible** (0–5%), y el peligro 3 anda en un 48% (🟢): razonable. Dentro del peligro 3 hay dos mundos: Mantícora, Banshee y Sirena (VD 5; 93–100% a nivel 1) frente a Troll, Hombre oso, Elemental de agua, Elemental de aire y Golem de carne (VD 5-6; 3–15%). Contra esos, un grupo de nivel 1 muere casi seguro. Es coherente con 5e (VD 5-6 contra nivel 1 es mortal), pero «peligro 3» no lo avisa.
2. **Del nivel 7 en adelante el grupo lo aplasta casi todo.** A nivel 9 y 13 todo lo de peligro 1-4 (🟡 97–100%) y hasta el Lich o Vaskar cae sin sudar; los únicos que amenazan a nivel 9 son **El Juez Sin Ojos, Kuru y Kharoth** (0–3%) y, un poco, el Apóstol (78%). Cuidado: es la parte donde más pesan las limitaciones (sin habilidades, el Lich, Ysolde, Vaskar o los jefes valen mucho menos de lo que valen en mesa). Aun así, el listón actual de «peligro 4-5» deja de ser peligro hacia el nivel 9.
3. **Valle de los niveles 3-6.** Con el desplazamiento +2, el Ataque adicional llega en el nivel real 7. En 3-6 el grupo está por debajo de las curvas esperadas: peligro 4 y jefes quedan 🔴/🟡 (jefe: 0% en 3, 5% en 4, 12% en 5, 14% en 6) y luego **salta a 65% en el nivel 7**. El contrafactual sin desplazamiento (sección 3) sube el jefe de nivel 5 del 12% al 42% y el peligro 4 del 39% al 65%: ese desplazamiento es la causa del valle. Es un cliff, no una rampa: el nivel 6 y el 7 se parecen a lo lejos pero no se parecen nada en la mesa.
4. **La escala «peligro 1–5» no es monótona en la práctica** (en parte por las limitaciones): a nivel 5 el peligro 5 (el Lich, 71%) es más fácil que el peligro 4 (41%), y dentro del peligro 4 el Djinn (VD 11, 100%) es un paseo mientras Munin/Hugin (VD 11-12, 13-15%) son 🔴. El Djinn y el Lich solo hacen 1 ataque por asalto en su ficha; Hugin/Munin dos ataques con malla y coraza.

### 6.2 Por qué probablemente: las estadísticas

- **Armadura plana de criaturas.** El motor resta una protección **fija** por pieza (corte/punta/contundente) al daño de cada golpe. Contra armas de dados pequeños es casi inmunidad:
  - **El Juez Sin Ojos** lleva `placas_completas` (−8 al corte en todas las regiones) además de CA 19. Un golpe de espada larga (1d8+4 ≈ 8,5) deja pasar ~1 PV (trazas del simulador: «1d8+4 = 9 → −1 PV», «1d6+4 → −3», crítico de 12 → −4). Por eso a nivel 9 es 🔴 3% pese a tener un DPR algo mayor que el de Vaskar (31 frente a 24; Vaskar cae al 100%). **No es la CA ni los PV: es el muro de armadura**, y el peligro/VD no lo reflejan.
  - **Gárgola** (VD 2): `piedra` (−5 al corte). A nivel 1 el grupo solo gana el 75% y es la criatura que más combates deja **sin final** (7 de 60 en 20 asaltos): un Mercenario con espada larga deja pasar ~1-5 PV por golpe.
  - Kuru (CA 20 + gambesón, escamas, yelmo), Hugin/Munin (cota y coraza) y Kharoth (CA 22 + escamas) se apoyan en parte en lo mismo; a nivel 13, Juez 60%, Kuru 45%, Kharoth 58% son los únicos jefes no triviales.
  - A cambio, **el hueso** (Gigante de hueso, Lich) es vulnerable al contundente (−2 de protección: «+2 de daño»); una maza o un martillo rinde más. Eso queda sin explotar en la política simple del simulador.
- **Daño por asalto de las criaturas altas.** Contra CA 18, el Apóstol (3 ataques, +11, 3d10+7) hace ~49/asalto; Ilvara, La Madre, Kuru, Vaerth ~30-34; el Gigante de hueso ~25: es lo que explica que, a nivel 5 (4 PJ de ~45 PV, CA 14-18), nadie dure más de 7 asaltos.
- **Efecto del nivel**: de 1 a 5 solo suben PV y +2 al ataque; el Ataque adicional (base 5 → real 7) y la Presa marcada (base 3 → real 5) llegan tarde; los aumentos de característica (4, 8, 12) no se desplazan.
- **Criaturas de «peligro 3» muy distintas entre sí** (VD 5 vs VD 6) y **peligro 2 con VD hasta 3** (Ogro, Hombre pez/lagarto): el peligro agrupa cosas que difieren hasta en 3 puntos de VD.

### 6.3 Efecto de estilos y agua
Ver sección 5. Resumen: los estilos suben ~4-6 puntos de victorias y bajan casi a la mitad los caídos donde hay margen (casi todo del Filo del Cuervo); el agua no cambia el riesgo de muerte a nivel 9 pero **triplica la duración** y a nivel 5 vuelve el combate una lotería de aire; un Tritón vale mucho.

## 7. Errores del motor (anotados, NO arreglados)

La corrida entera (29 760 combates, 963 177 acciones) arrojó **0 excepciones, 0 NaN, 0 PV imposibles y 0 acciones rechazadas inesperadas**, salvo esta inconsistencia:

1. **Terco + herida a 0 PV: PV 1 pero «inconsciente» (118 casos en la corrida).** Cuando un Humano con la dote *Terco* cae a 0 PV por un golpe que además abre una herida (`cero_pv`, p. ej. zona roja «Cae inconsciente»), `caerA0` lo deja «en pie con 1 PV» pero la condición `inconsciente` (puesta por el texto de la herida) se queda: el personaje con 1 PV no puede atacar (`puedeActuar`: «está inconsciente») y los enemigos lo atacan con ventaja. Parece contradictorio con el texto de la dote («se queda en pie con 1 PV»). Reproducible con `BALANCE_DEBUG=1 npx tsx tests/balance/simular.ts --n 3 --niveles 1,5`. (El simulador lo trata como PJ caído para no inflar los rechazos.)
2. No es un error pero conviene saberlo: **combates que no terminan en 20 asaltos** en celdas concretas (Gárgola nivel 1; sumergidos nivel 5; trío de peligro 1-2 en niveles 1-3, probablemente por las Gárgolas): son tablas por armadura/agua, no por fallo del motor (ver 6.2 y 5B).

## 8. Recomendaciones — **PROPUESTAS, el dueño debe confirmarlas** (nada está aplicado)

1. **Valle 3-6 / cliff del Ataque adicional (la más importante).** Opciones, de menos a más intrusiva: (a) no tocar números y **guiar al DM**: peligro 4 y jefes solo a partir del nivel 7 (peligro 3 desde el 3, peligro 5 no jefe desde el 5-6; Juez/Kuru/Kharoth a partir del 13); (b) **adelantar el Ataque adicional** al nivel real 5 (`nvl(3)`) o dar un parche intermedio (p. ej. +1 ataque con arma ligera a los 5-6) dejando el resto del desplazamiento; (c) reducir el desplazamiento a +1 para Ataque adicional. La opción (a) no cambia reglas; (b) es la que más suaviza el cliff (en el contrafactual, jefe nivel 5: 12% → 42%).
2. **Armadura plana de criaturas (Juez, Gárgola, Kuru, Hugin/Munin, Golems de piedra).** Proponer un **mínimo de daño tras la armadura** (p. ej. al menos 1/4 del daño bruto, o «la protección no pasa del 50% del golpe») o bajar `placas_completas` del Juez a `cota_malla` + `yelmo` (corte 5). Alternativa menos invasiva: dejarlo tal cual y **subir el peligro/VD declarado del Juez** y avisar de que exige mazas/martillos, huecos o magia. Para la Gárgola: cambiar `piedra` por `pellejo` o reducir su protección al corte a 3, o subir su VD (ahora VD 2, casi inmune a una espada en nivel 1).
3. **Techo de dificultad (niveles 9-13).** No tocar PV ni daño de las criaturas **hasta tener el simulador con habilidades** (limitación 1): hoy lo único que se ve es que, sin habilidades, el 🟡 es casi total desde el 9. Propuesta de siguiente paso: añadir `habilidad_criatura` y hechizos básicos al simulador y volver a medir antes de proponer cifras. Si después sigue siendo trivial: p. ej. «subir un 20% los PV de las criaturas de peligro 4 y un 30% los de las de peligro 5 no jefe (Lich, Ysolde…)».
4. **Coherencia del peligro y el VD.** Revisar los extremos a nivel 5: Djinn (peligro 4, VD 11, 1 ataque, sin armadura) frente a Hugin/Munin (peligro 4, VD 11-12); Lich y Ysolde frente a jefes. Propuesta: dar al Djinn y al Lich una acción de Atacar de 2 ataques (como el resto de su peligro) o bajar su peligro un punto; dividir el peligro 3 en dos subescalones (VD 5 / VD 6) en el generador de encuentros.
5. **Agua.** (a) Que las **armas de punta** (lanza, daga, tridente, estoque) no pierdan la mitad del daño bajo el agua (como en 5e), para que un grupo no acuático no quede en tablas frente a sirenas y hombres pez; o (b) dar a los hombres pez y sirenas una penalización en tierra (hoy rinden igual fuera del agua). Mantener el valor del Tritón.
6. **Terco + herida (sección 7).** Decidir cuál manda: si Terco «se queda en pie», quitar `inconsciente` al aplicar el truco; si la herida es tan grave que cae, que Terco no la «salve» (o que lo avise).
7. **Seguimiento.** Añadir al simulador: habilidades de criaturas (`habilidad_criatura`), hechizos de los Hechiceros, maniobras, salvaciones contra la muerte (para que «muertos» sea una métrica real) y equipo mágico por nivel. Con eso, repetir este informe.

## 9. Segunda corrida (tras los cambios confirmados)

Mismo simulador, misma semilla y mismos parámetros: `npx tsx tests/balance/simular.ts --n 300 --semilla 1 --detalle --n-detalle 60 --comparar --n-comparar 300` (98 s; la curva por niveles, con `--n 200 --niveles 3,4,5,6,7,8,9`). Los resultados de la sección 3 son el «antes».

### 9.1 Qué se cambió

| # | Cambio | Dónde |
|---|---|---|
| 1 | **Ataque adicional en el nivel real 5**, sin desplazamiento (excepción deliberada al +2; constante `NIVEL_ATAQUE_ADICIONAL` en `niveles.ts`). Lo tienen Mercenario, Berserker, Caballero, Cazador, Flagelante, Segador y Barbero-Cirujano; no el Degollador ni el Hechicero. La tablita de niveles (`/ayuda niveles`) y la ayuda de clase lo muestran en el 5. El resto de lo que la tabla base ponía en el 5 (Paso elusivo, Urumi, Luz contra la Podre, Movimiento rápido…) sigue llegando en el 7. | `niveles.ts`, `rasgos.ts`, `progresion.ts`, `t-regresion.ts` |
| 2 | **Terco + herida**: si Terco salva al personaje (1 PV), la herida de zona roja no lo deja «inconsciente»; sigue en pie con la herida abierta (sangrado y reloj siguen). Con la dote ya gastada, sin cambios. | `muerte.ts` (`caerA0`), `tests/motor/t-terco.ts` (10 pruebas), `simular.ts` |
| 3 | **Juez Sin Ojos**: `placas_completas` + `gambeson` → `loriga` + `yelmo` (malla con yelmo: 5 al corte en cuerpo y piernas, 8 en la cabeza, 0 en el cuello). Un 1d8+4 de espada le deja pasar **3,6 PV de media** (antes ~1). PV, CA y ataques intactos. | `bestiario.ts`, `t-bestiario.ts` |
| 4 | **Djinn**: peligro 4 → **3**, VD 11 → **6**. Lich, Hugin y Munin se dejan (ver 9.4). | `bestiario.ts` |
| 5 | **Armas de punta bajo el agua**: pierden un tercio (×2/3, hacia abajo, mínimo 1) en lugar de la mitad; el resto sigue a la mitad y «en el agua» sigue siendo −2. Cuenta como punta lo que `atacar` clasifica como `punta` (daga, estoque, lanza, tridente, jabalina, flecha, virote, estaca, colmillos…), un `tipo_dano: punta` explícito y la espada corta. El aviso 🌊 y `REGLAS_AGUA` lo dicen. | `agua.ts`, `combate.ts`, `t-agua.ts` (+17 pruebas) |

### 9.2 Tabla principal (n = 300, semilla 1)

Antes → después (% de victorias del grupo; entre paréntesis, % de PV del grupo que queda).

| Encuentro | Nivel 1 | Nivel 5 | Nivel 9 | Nivel 13 |
|---|---|---|---|---|
| 1 criatura, peligro 1 | 100% → 100% | 100% → 100% | 100% → 100% | 100% → 100% |
| 1 criatura, peligro 2 | 94% → 94% | 100% → 100% | 100% → 100% | 100% → 100% |
| 1 criatura, peligro 3 | 48% → **46%** | 100% (84% PV) → 100% (**90%**) | 100% → 100% | 100% → 100% |
| 1 criatura, peligro 4 | 5% → 6% | 41% (25% PV) → **59%** (36%) | 100% → 96% | 100% → 100% |
| 1 criatura, peligro 5 (Lich) | 0% → 0% | 71% (28% PV) → **98%** (64%) | 100% → 100% | 100% → 100% |
| 3 criaturas, peligro 1-2 | 47% → 47% | 100% → 100% | 100% → 100% | 100% → 100% |
| **1 jefe** | 0% → 0% | **11% → 37%** (5% → 18% PV) | 73% → **80%** | 88% → **91%** |

«Peligro 3» y «peligro 4» de la tabla no comparan exactamente lo mismo: el Djinn (100% en el nivel 5) salió de la lista de peligro 4 y entró en la de peligro 3.

### 9.3 Curva por niveles (n = 200): ¿desaparece el acantilado 6 → 7?

| Encuentro | N3 | N4 | N5 | N6 | N7 | N8 | N9 |
|---|---|---|---|---|---|---|---|
| peligro 4, antes | 17% | 23% | 39% | 41% | **90%** | 98% | 100% |
| peligro 4, después | 12% | 20% | **59%** | **69%** | 82% | 94% | 96% |
| peligro 5 (Lich), antes | 0% | 22% | 70% | 87% | **100%** | 100% | 100% |
| peligro 5 (Lich), después | 0% | 22% | **98%** | 100% | 100% | 100% | 100% |
| jefe, antes | 0% | 5% | 12% | 14% | **65%** | 73% | 73% |
| jefe, después | 0% | 5% | **39%** | **47%** | 67% | 77% | 81% |

**Sí: el acantilado desaparece y queda una rampa.** El jefe pasa de 14% (N6) → 65% (N7) a 47% → 67%; el peligro 4 sube del 41% al 69% en el nivel 6 y su salto 6 → 7 baja de +49 a +13 puntos. Los niveles 1-4 no cambian (el Ataque adicional llega en el 5), así que el valle de 3-4 sigue ahí (peligro 4: 12-20%; jefe: 0-5%): es lo esperable en niveles bajos, pero sigue siendo duro.

### 9.4 Efectos y observaciones

- **El jefe de nivel 5 pasa de 11% a 37%** (🔴 → 🟡/🟢 en el límite): peligroso pero ya no imposible; la mayoría de los combates se pierden con el grupo casi entero caído (79% caídos). Es casi lo que daba el contrafactual sin desplazamiento (42%), pero solo en el 5: el resto del desplazamiento se mantiene. Nivel 9: jefe 73% → 80%.
- **El Lich de nivel 5 queda en el 98%** (antes 71%) y es ya trivial. Es el efecto más visible del cambio 1 en lo que pasaba de «difícil» a «fácil». **No se ha tocado** (decisión del dueño): conviene recordar que el simulador no modela su resistencia al daño no mágico, su relicario ni sus hechizos, así que su dificultad real está muy por encima de la medida. Por eso no se le ha bajado el peligro: con el Ataque adicional en el 5, hasta el peligro 4 (Wendigo, Leshen, Dragón, Hugin, Munin) es 60-100% en el nivel 5, y el Lich no es un caso aparte.
- **Nivel 5 en general**: peligro 3 y trío de peligro 1-2 siguen al 100% (más holgados: 84% → 90% de PV), peligro 4 ya no es un muro (41% → 59%) y el jefe es duro pero jugable. No se ve «demasiado fácil»; el único exceso es el Lich.
- **El Juez Sin Ojos** (cambio 3): nivel 9, 3% → **67%** (🔴 → 🟢); nivel 13, 60% → **100%**. Queda igual de difícil que el Apóstol (78%) en el 9 pero, sin sus placas, a nivel 13 ya es un paseo para el grupo del simulador, mientras Kuru (45%) y Kharoth (58%) siguen siendo los únicos desafíos reales. Mejor muro que inmune, pero si se quiere algo más duro a nivel 13 bastaría un punto de protección más (`brigantina` en el torso) o subirle PV. Pendiente de decisión del dueño.
- **Hugin (62%) y Munin (80%) en el nivel 5, y el Lich**: se dejan como están. Con el Ataque adicional ya no hay discrepancia clara respecto al resto de peligro 4 (antes 13-15%, ahora comparables a Wendigo/Leshen/Dragón joven/Gigante de hueso, que van del 60% al 100%). La amplitud dentro del peligro 4 sigue siendo grande (Apóstol 0% frente a Wendigo 100% en el nivel 5), pero eso es un tema de «peligro 4 agrupa demasiado», no de estos dos.
- **Efecto del Djinn en peligro 3** en las reglas que leen el peligro: (a) *terrible* (`combate.ts`: jefe o peligro ≥ 4): deja de causar la presión de nervios extra; (b) Kuru, ventaja contra peligro 3+: sin cambios (3 ya cuenta); (c) las runas del Cazador (`cazador.ts`): ahora las de potencia 3 (nivel real 7) lo dominan, antes hacían falta las de 4 (nivel real 9); (d) PX por criatura: 5000 → 1800 (y valor de alma del Segador 4 → 3); (e) Flagelante (`peligro ≥ 4` = «grande»): ya no lo es; (f) la tabla de encuentros (`encuentros.ts`) no contiene al Djinn, así que no cambia ninguna tirada; la auditoría sigue en «sin problemas».
- **Agua**: sumergidos a nivel 5, 37% → **82%** (asaltos medios 19,0 → 13,1; antes 187 de 300 combates acababan sin final); con un Tritón 69% → 87%. El agua sigue alargando el combate (3,8 asaltos en tierra → 13,1 sumergidos) y con 4 Tritones se queda en 3,8, como en tierra. En el nivel 9 no cambia la victoria (100%) pero los asaltos bajan de 9,1 a 8,9. Parte de la mejora es el propio Ataque adicional (grupo de nivel 5), no solo las armas de punta: el simulador no distingue ambos efectos. Además, casi todas las armas de la corrida son cortantes o contundentes (espada larga, hacha, shotel, maza, bastón); solo las dagas del Degollador son de punta, así que el efecto de este cambio concreto en el simulador es pequeño: se nota sobre todo en la mesa, con lanzas, tridentes, arcos y estoques.
- **Terco** (cambio 2): el simulador ahora comprueba que, cuando la dote salva a un personaje, este no queda inconsciente: 0 casos. Quedan los PJ con PV > 0 «inconscientes» al terminar el combate (48 en la corrida): son heridas de zona roja de un crítico o golpe masivo con PV restantes, que el motor define así a propósito («Cae inconsciente»); no es el error de Terco.
- **Otras cifras**: sin acciones rechazadas ni NaN en toda la corrida; combates sin final: Gárgola de nivel 1, trío de peligro 1-2 en los niveles 1-4, Kharoth de nivel 13 y el agua sumergida de nivel 5 y 9.
- **Pendiente de la sección 8 (sin tocar)**: Gárgola (armadura plana de piedra), el techo de dificultad en los niveles 9-13 sin habilidades de criaturas en el simulador, dividir el peligro 3, y el seguimiento del simulador (habilidades, hechizos, maniobras, salvaciones contra la muerte).

## 10. Tercera corrida (rampa de los niveles 3-4 y Juez intermedio)

Mismo simulador y semilla: `npx tsx tests/balance/simular.ts --n 300 --semilla 1 --niveles 1,2,3,4,5,6,7,8,9,13 --detalle --n-detalle 60` (antes y después, el «antes» es el commit anterior) y `--n 300 --semilla 1 --detalle --comparar` (83 s; sin cambios en artes marciales ni agua). Grupos de 4, n = 300 por celda.

### 10.1 Qué se cambió (la combinación mínima que probó ser eficaz)

| # | Cambio | Dónde |
|---|---|---|
| 1 | **Ataque adicional en el nivel real 4** (antes 5). Sigue siendo la excepción al +2 de la sección 9, un nivel antes. Mercenario, Berserker, Caballero, Cazador, Flagelante, Segador y Barbero-Cirujano. | `niveles.ts` (`NIVEL_ATAQUE_ADICIONAL`) |
| 2 | **Presa marcada** del Cazador (+1d8 una vez por turno contra una criatura herida) y **Veterano de compañía** del Mercenario (crítico 19-20) llegan en el nivel real 3 (la tabla base los pone en el 3; antes, con el +2, en el 5). Sin desplazar; el resto de lo que la tabla base pone en el 3 sigue en el 5. | `niveles.ts` (`NIVEL_PRESA_MARCADA`, `NIVEL_VETERANO`), `rasgos.ts`, `progresion.ts` (`ANTICIPADOS`) |
| 3 | **Tope firme de peligro en el sorteo de encuentros** (red de seguridad, no cambia pesos): por nivel medio del grupo, peligro ≤ 2 (niveles 1-2), ≤ 3 (3-4), ≤ 4 (5-8), 5 (9+); la dificultad «mortal» lo sube un punto (la emboscada excepcional) y «fácil» lo baja. Antes era un tope blando (peso ×0,05, ahora ×10⁻⁹: solo sale si no queda otra cosa). Un jefe fuera de su zona solo da la cara en persona desde el nivel medio 7 (`NIVEL_JEFE_EN_PERSONA`; antes 4-5 según el jefe). La regla corta está en `REGLAS_ENCUENTROS` (prompt completo: 66.770 caracteres, ≤ 66.800). | `encuentros.ts` |
| 4 | **Juez Sin Ojos**: `loriga` + `yelmo` → `loriga` + `yelmo` + `brigantina` + `grebas`. PV (180), CA (19) y ataques intactos. Un 1d8+4 de espada le deja pasar **1,98 PV de media** (antes de 9d0433: ~0,8 con placas y gambesón; después: 3,64 con loriga y yelmo). | `bestiario.ts`, `t-bestiario.ts` |

La tablita de niveles de la ayuda (`/ayuda niveles`) y la ayuda de clase salen de `RASGOS_NIVEL`, así que ya muestran Veterano y Presa en el 3 y el Ataque adicional en el 4 (pruebas en `t-regresion.ts`; `t-rampa.ts` cubre el sorteo). `docs/AUDITORIA_RASGOS.md` actualizado.

### 10.2 Antes → después (% de victorias, n = 300)

| Encuentro | N1 | N2 | N3 | N4 | N5 | N6 | N7 | N8 | N9 | N13 |
|---|---|---|---|---|---|---|---|---|---|---|
| peligro 3 | 46 → 46 | 62 → 62 | 84 → **90** | 99 → 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| peligro 4 | 6 → 6 | 9 → 9 | 11 → **13** | 20 → **46** | 59 → 59 | 68 → 68 | 81 → 81 | 94 → 94 | 96 → 96 | 100 |
| peligro 5 (Lich) | 0 | 0 | 0 → 2 | 22 → **91** | 98 → 98 | 100 | 100 | 100 | 100 | 100 |
| trío de peligro 1-2 | 47 → 47 | 69 → 69 | 86 → **91** | 97 → 100 | 100 | 100 | 100 | 100 | 100 | 100 |
| jefe | 0 → 0 | 0 → 0 | 0 → 0 | 5 → **20** | 37 → 36 | 47 → 47 | 68 → 65 | 78 → 74 | 80 → 77 | 91 → 91 |

Niveles 1-2 y 5+ no cambian (±0) salvo el jefe de los niveles 7-9 (-3/-4 puntos), que es solo el Juez, más duro. Jefe por criatura en el nivel 4 (n = 60): Munin 7 → 62, Ysolde 47 → 97, Lich 28 → 90, Hugin 0 → 30, Vaskar 0 → 25, Dragón joven 0 → 32, Gigante de hueso 0 → 50; el Juez, Kuru, Kharoth y el Apóstol siguen en 0. La fila de jefe del nivel 3 sigue en 0 (el mejor es Ysolde, 2 → 0 por ruido).

**Juez Sin Ojos** (solo él, n = 300): nivel 9: **76% → 27%**; nivel 13: **100% → 95%** (n = 60 del detalle: 67% → 22% y 100% → 95%).

### 10.3 Objetivos

| Objetivo | Resultado |
|---|---|
| Peligro 4, nivel 4 ≈ 45% | **46%** cumplido |
| Jefe, nivel 4 ≈ 20-25% | **20%** cumplido (en el límite bajo) |
| Peligro 4, nivel 5 ≈ 59% y jefe ≈ 37% | 59% y 36%: sin cambios |
| Niveles 1-2 y ≥ 5 dentro de ±5 | cumplido (0 de cambio en niveles 1-6 y 13; jefe de 7-9: -3 a -4 por el Juez) |
| Peligro 3 y tríos 1-2 en 3-4 sin pasarse del 95% | nivel 3: 90% y 91%, cumplido; nivel 4: 100% y 100% (ya eran 99% y 97%: se pasan del 95%, un cambio de +1 a +3 sobre lo que había) |
| **Peligro 4, nivel 3 ≈ 30-35%** | **13%: NO cumplido** (antes 11%) |
| **Jefe, nivel 3 ≈ 8-12%** | **0%: NO cumplido** |
| Juez nivel 9 ≈ 30-40% | **27%**: queda 3 puntos por debajo |
| Juez nivel 13 ≈ 75-85% | **95%: NO cumplido** (antes 100%) |

### 10.4 Por qué no se cumplen los del nivel 3 y el nivel 13 del Juez

- **Nivel 3.** Con los rasgos simples y automáticos de la base 2-3 solo se ganan ~2 puntos de peligro 4: la Presa y el Veterano afectan a dos clases (y el Veterano apenas pesa) y los demás rasgos de ese tramo (Furia, Castigo divino, Acción súbita, furtivo, Sangre…) son habilidades que el simulador no usa, así que no se pueden medir ni ajustar. Lo que sí mueve el nivel 3 es el segundo ataque, y con él el peligro 3 y el trío se salen del margen. Alternativas medidas (n = 300, niveles 3 / 4, peligro 4 · jefe · peligro 3 · trío):

  | Variante | Nivel 3 | Nivel 4 |
  |---|---|---|
  | Antes | 11 · 0 · 84 · 86 | 20 · 5 · 99 · 97 |
  | Ataque adicional en el 4 (sin más) | 11 · 0 · 84 · 86 | 38 · 15 · 100 · 100 |
  | Ataque adicional en el **3** | 23 · 4 · **99 · 97** | 38 · 15 · 100 · 100 |
  | Presa y Veterano en el 3 (sin Ataque adicional) | 13 · 0 · 90 · 91 | 23 · 6 · 98 · 99 |
  | Ataque temerario del Berserker en el 3 (extra) | 13 · 0 · 88 · 84 (sin ganancia) | igual |
  | PV +2 por nivel | 12 · 0 · 92 · 89 | 25 · 7 · 100 · 99; nivel 5: 69 · 48 (+10: se sale de ±5) |
  | PV +4 por nivel | 13 · 1 · 96 · 90 | 27 · 9; nivel 5: 75 · 58 (+16) |
  | **Elegida**: Ataque adicional 4 + Presa + Veterano 3 | **13 · 0 · 90 · 91** | **46 · 20 · 100 · 100** |

  El Ataque adicional en el 3 daría ~23% en peligro 4, pero con el peligro 3 al 99% y el trío al 97% (justo lo que se pedía no tocar). Los PV no sirven: suben más el nivel 5 (que debe quedarse en ±5) que el 3, y el nivel 3 casi no se mueve (+1 punto en peligro 4). Se priorizó no degradar. **El valle del nivel 3 se queda, y es el motivo de la red de seguridad 3**: en los niveles 3-4 el sorteo no saca peligro 4 ni jefes en persona (salvo emboscada excepcional con «mortal»), y el DM lo sabe por `REGLAS_ENCUENTROS`. La rampa resultante (peligro 4: 13 → 46 → 59 → 68 → 81; jefe: 0 → 20 → 36 → 47 → 65) es continua desde el 4, pero con un salto de 33 puntos entre el 3 y el 4 en peligro 4 (el del Ataque adicional); antes el salto era 20 → 59 entre el 4 y el 5.
- **Efecto colateral**: con el Ataque adicional en el 4, los jefes sueltos de peligro 4-5 del nivel 4 (Lich 90%, Ysolde 97%) quedan muy fáciles en el simulador. El Lich ya lo era en el nivel 5 y el simulador no modela sus hechizos, su relicario ni su resistencia al daño no mágico (ver 9.4); no se ha tocado.
- **Juez.** Las piezas y el PV no permiten llegar a la vez a 30-40% en el nivel 9 y 75-85% en el 13: la curva del Juez es la misma sigmoide desplazada. Medido (n = 200-400 según la variante): `loriga`+`yelmo`+`coraza`+`grebas` (1,45 PV de media) 12% / 86%; `loriga`+`yelmo`+`brigantina`+`grebas`+`gorjal` (1,61) 19% / 91%; **`loriga`+`yelmo`+`brigantina`+`grebas` (1,98) 27-28% / 95%**; `loriga`+`yelmo`+`gorjal`+`grebas` (2,18) 32% / 96%; `loriga`+`yelmo`+`grebas` (2,54) 39% / 98%; las placas completas (0,77) 3% / ~60%. Cambiar los PV no ayuda: +15% (207 PV) baja el nivel 9 unos 16 puntos y el 13 solo 3; quitarle PV sube más el 13 que el 9. Se eligió el punto que minimiza el mayor desvío (3 puntos por debajo en el 9, 10 por encima en el 13). Para llevar el 13 al 80% haría falta volver a placas (3% en el 9), que es lo que se quería evitar. Además, a nivel 13 y con el simulador sin habilidades de criaturas ni hechizos, el 95% sobrestima al grupo.
- **Rasgos de clase del nivel 3 que quedan sin medir**: Furia, Castigo divino, Acción súbita, furtivo y Sangre del Flagelante no los usa el simulador, así que la dificultad real del nivel 3 es algo menor que la medida.

## 11. Gorgon (bestia nueva, peligro 3, VD 7)

Ficha: CA 18, 15d10+45 PV (~127), `escamas_naturales` (4/3/1: el filo y la punta resbalan, la maza no), un ataque por asalto (Cornada +8, 2d12+5; Pezuñas solo contra derribado), Aliento petrificante (CON CD 14, recarga 5-6) y Embestida (FUE CD 16, 2d10+5, derribado, recarga 5-6). Partió de CA 19 y 17d10+51 (~144 PV) y se bajó un punto de CA y dos dados de golpe: con esas cifras los niveles 1-3 acababan en tablas («sin final» en 20 asaltos) porque el grupo no atravesaba la piel.

Medido con `npx tsx tests/balance/simular.ts --criatura <nombre> --n-detalle 200 --detalle --niveles 1,5,7,9` (victorias · asaltos · PJ caídos · PV restantes; **sin habilidades**, como todo el simulador: el aliento y la embestida añaden riesgo que aquí no se ve):

| Criatura | N1 | N5 | N7 | N9 |
|---|---|---|---|---|
| **Gorgon** (P3, VD 7) | 0% · 7,1 · 100% · 0% | 100% · 5,7 · 20% · 71% | 100% · 4,8 · 11% · 81% | 100% · 4,0 · 4% · 87% |
| Troll de ciénaga (P3, VD 6) | 12% · 5,8 · 94% | 100% · 2,3 · 5% · 84% | 100% · 2,1 · 0% | 100% · 2,0 · 0% |
| Wyverno (P3, VD 6) | 49% · 8,3 · 74% | 100% · 2,6 · 0% · 92% | 100% · 2,4 · 0% | 100% · 2,2 · 0% |
| Basilisco (P3, VD 5) | 44% · 7,4 · 76% | 100% · 2,1 · 1% · 92% | 100% · 2,0 · 0% | 100% · 1,8 · 0% |
| Mantícora (P3, VD 5) | 96% · 5,7 · 30% | 100% · 2,0 · 0% · 96% | 100% · 1,9 · 0% | 100% · 1,7 · 0% |
| (referencia) peligro 4, tabla principal, N5 | | 63% · 5,5 · 61% · 33% | | |

Lectura: el Gorgon es el peligro 3 más duro (VD 7, un punto por encima de Troll y Wyverno), no es trivial a nivel 5 (5,7 asaltos y 1 de cada 5 PJ cae, frente a ~2 asaltos de sus vecinos) y deja de ser un problema a nivel 7-9 sin llegar a ser imposible. A nivel 1 es 🔴, como el peligro 4: no debe salir ahí (la rampa de los niveles 3-4 ya recorta el sorteo; ver 10). Peligro 3 / VD 7 confirmado por el dueño; subirlo a peligro 4 lo dejaría más fácil que un peligro 4 medio. El lore y la cura (hiel de gorgon) también están confirmados.

**Celdas del simulador que cambian** (`--n 40 --rapido`, semilla 1): solo «1 criatura, peligro 3» del nivel 1 (43% · 6,0 asaltos · 74% caídos · 25% PV pasa a 43% · 6,3 · 73% · 26%), porque la celda rota por las criaturas de peligro 3 y ahora hay una más; el resto de celdas y las filas de las demás criaturas del detalle son idénticas, y aparece la fila nueva del Gorgon. La fila de peligro 4, los jefes y el trío no cambian.

## 12. Bakunawa (monstruo nuevo, peligro 5, VD 18)

Ficha: serpiente-dragón marina Gargantuana, CA 20, 20d20+100 PV (~305), 0 m en tierra y nadar 24 m (no vuela; solo vive en el mar), `escamas_naturales`, 2 ataques por asalto (Mordisco devastador +14, 3d10+9 con agarre; Coletazo x2 +14, 3d8+9 con derribo), 3 acciones legendarias, resistencia legendaria 2/día, reacción (Resaca) y retirada al agua al caer a la mitad de PV cerca del mar. Habilidades: Eclipse del Bakunawa (recarga 6; oscuridad mágica, desventaja a la vista; se rompe con ruido), Aliento de marea (FUE CD 20, 10d8, derribo, recarga 5-6; el DM sigue con `agua sumergir`) y Tragar (FUE CD 19, recarga 5-6: tragar de verdad, ver abajo).

**Tragar de verdad y solo en el mar (cambio pedido por el dueño; los números son propuesta a confirmar).** Tragar ya no es un efecto breve: es el estado `tragado (por Bakunawa)` (condición del catálogo, `src/condiciones.ts`; lógica en `src/tragado.ts`; parámetros en el campo `traga` de la ficha). Solo contra una criatura Grande o menor que ya tenga agarrada, una a la vez (límite 1): salvación de FUE CD 19 (la del agarre). Dentro queda cegada y retenida, con cobertura total (nadie de fuera la ataca ni la alcanza con áreas, hechizos o habilidades; ella solo puede atacar a la Bakunawa, cuerpo a cuerpo con arma cortante o perforante o con un conjuro) y sufre **4d6 eléctrico al empezar su turno**; el motor lo aplica al abrirse cada asalto, con aviso 🎲⚡, y nunca mata de golpe (a 0 PV queda inconsciente dentro). Escapes: (1) **desde dentro**, 25 o más de daño a la Bakunawa en un turno suyo (`atacar` o `danar_criatura {por}` si es un conjuro) obliga a la Bakunawa a una salvación de CON +8 (sin Resistencia legendaria) **CD 17**, y si falla lo vomita (40 % de escupir por intento); (2) **abrirse paso**: maniobra `escapar`, Atletismo o Acrobacias **CD 20** como acción; (3) **presión de los aliados**: cada daño que reciba la Bakunawa cuenta, y con 50 o más en un asalto (de fuera y de dentro) hace esa misma salvación, una sola vez por asalto; (4) **retirada y muerte**: al caer a la mitad de PV (su retirada táctica) o al morir, escupe a los tragados antes. Quien sale cae derribado a 3 m de ella. Costes de diseño: 4d6 (media 14 por asalto sobre un solo objetivo) es un daño de peligro 5 coherente (menos que el Aliento de marea, 10d8) y no sustituye a ninguno de sus ataques porque Tragar es su acción de habilidad; el tragado sigue siendo útil (puede dañarla desde dentro) y los 50 de presión equivalen a un asalto normal de un grupo de nivel 9-13, así que el grupo tiene siempre una salida. El simulador **no modela habilidades**, así que no mide este cambio: la fila de la Bakunawa es idéntica (0 / 0 / 0 / 4 % / 75 %) y se mantiene peligro 5 / VD 18.

**Solo en el mar.** La ficha dice que nunca sale a tierra (0 m en tierra, sin presencia fuera del agua; ataca naves y la orilla a pocos metros; quien está en tierra firme lejos de la orilla solo puede ser alcanzado por el Aliento de marea). Ya no sale a la costa «en noches de luna»; la nota de vulnerabilidad al fuego solo vale si la varan a la fuerza. La plantilla `bakunawa` lleva `mar: true` (nuevo campo `Plantilla.mar`): `sortearEncuentro` solo la incluye si `enMar` es cierto, es decir, si el grupo va a bordo de una nave no hundida, está en un lugar de tipo «puerto» o cuyo nombre o región nombra el mar o la costa, o el DM fuerza una `region` de mar (las regiones de tierra, Aldenmar incluida, no cuentan). `velocidadDe` da 0 m en tierra a una criatura de «0 m, nadar N» (24 m en el agua con `agua entrar`) y `aparecer_criatura` avisa al DM si la saca fuera del mar. Ninguna otra criatura cambia: la otra «Tragar» del bestiario conserva su texto libre (la condición nueva solo reconoce «tragado (por X)»), y el simulador sale idéntico.

Es la criatura más fuerte de la categoría «monstruo» (antes el Lich, peligro 5, VD 16): por eso peligro 5 y VD 18, por encima del Lich y de todos los monstruos y por debajo de Kharoth (VD 24). Es la única del peligro 5 de monstruos que el simulador puede perder, lo que sitúa el VD frente a los jefes. Medido con `npx tsx tests/balance/simular.ts --solo-comparar --criatura Bakunawa --n-detalle 200 --detalle --niveles 1,5,7,9,13` (victorias; **sin habilidades, legendarias, reacción ni retirada**: el simulador solo usa el Coletazo x2, así que la dureza real es mayor):

| Criatura | N1 | N5 | N7 | N9 | N13 |
|---|---|---|---|---|---|
| **Bakunawa** (P5, VD 18) | 0% | 0% | 0% | 4% (8,9 asaltos, 99% caídos) | 75% (9,8 asaltos, 62% caídos, 31% PV) |
| Lich (P5, VD 16) | | 100% | | 100% | 100% |
| Apóstol (P4, VD 12) | 0% | 0% | | 80% | 100% |
| El Juez Sin Ojos (P5, VD 14) | | 0% | | 3% | 60% |
| Kuru (P5, VD 15) | | 0% | | 0% | 45% |
| Kharoth (P5, VD 24) | | 0% | | 0% | 56% |

Lectura: no hay banda libre en la tabla de peligros, y se ha colocado en el peligro 5 (el techo; `topePeligro` solo lo permite desde el nivel 9, o desde el 7 con dificultad «mortal»). Es inalcanzable por debajo del nivel 9 (como los jefes) y a nivel 13 es 🟢 (75%), entre el Juez y el Lich; con sus habilidades en mesa debería quedar entre el Juez y Kharoth. Opciones si el dueño lo quiere distinto: bajarlo a peligro 4 (VD ~14; entonces solo estaría al nivel de un Apóstol y no sería un jefe de campaña), o subirlo a categoría «jefe» (entonces entra en la rotación del escenario «1 jefe» del simulador y cambia esa fila; además exige trasfondo y códice de jefe).

**Celdas del simulador que cambian** (`--n 40 --rapido`, semilla 1): solo «1 criatura, peligro 5», porque la celda rota por los monstruos de peligro 5 y ahora hay dos (Lich y Bakunawa): N1 0% · 4,2 asaltos, N5 98% → 48%, N9 100% → 53%, N13 100% → 93%. El resto de celdas, el trío y el escenario del jefe no cambian. La plantilla de encuentro `bakunawa` (peligro 5, noche, solo en el mar, tipo «peligro») obligó a ampliar el tipo `Plantilla.peligro` de `1|2|3|4` a `1|2|3|4|5`; ninguna otra plantilla es de peligro 5.

## 13. Resistencias, inmunidades y vulnerabilidades por criatura (fase C del catálogo de daños)

Hasta ahora esos datos vivían solo en la prosa de `rasgos` y el motor no los aplicaba (el DM tenía que acordarse de restar a mano). Ahora la ficha de criatura lleva `resistencias`, `inmunidades` y `vulnerabilidades` (tipo canónico; `soloNoMagico`, `salvoMaterial`, `soloMaterial`) y `atacar` y `danar_criatura` (con `tipo_dano`) las aplican con `aplicarDano` (`src/danos.ts`, `docs/DANOS.md`). Solo se migró lo que la ficha **ya decía**: 20 de las 46 criaturas. No cambia ningún peligro ni VD.

**Qué se migró** (todo literal de la prosa): Banshee (resiste físico no mágico; inmune necrótico), Gigante de hueso (vulnerable contundente; inmune veneno), Dragón joven de ceniza y Kharoth (inmunes al fuego), Apóstol (inmune veneno), Lich (resiste físico no mágico; inmune veneno; vulnerable al fuego de la Llama Gris y a la luz solar primigenia), Wendigo (inmune frío; vulnerable fuego), Ulfhedinn y Hombre oso (resisten físico no mágico; inmunes veneno; vulnerables al fuego de la Llama Gris), Gárgola (resiste cortante y perforante no mágico; vulnerable contundente; inmune veneno), Golem de piedra (resiste cortante y perforante no mágico; inmune veneno), Golem de carne (inmune veneno; vulnerable fuego), Elementales de fuego (inmune fuego y veneno; físico no mágico), agua (inmune veneno; resiste fuego y físico no mágico), tierra (inmune veneno; resiste cortante y perforante no mágico; vulnerable trueno) y aire (inmune veneno; físico no mágico), Djinn (inmune veneno; resiste eléctrico y trueno), Leshen (vulnerable fuego), Bakunawa (resiste frío y eléctrico) y la Madre de los Hambrientos (inmune veneno y necrótico). Decisión de lectura (a confirmar): «resistencia al daño no mágico» sin tipo se lee como el **daño físico** no mágico (cortante, perforante y contundente), como en 5e.

**Qué NO se migró** (sigue en prosa porque no es un tipo de daño o el motor no lo sabe): condiciones (miedo, hechizo, agotamiento, asustado, agarrado, envenenado, ahogamiento), la sal y el hierro cálido de Sirena y Hombre pez, la vulnerabilidad de la Bakunawa al fuego solo fuera del agua, la «vulnerabilidad a las armas pesadas contundentes» del Elemental de tierra, la adaptación de Kuru (resistencia dinámica) y las resistencias legendarias (son otra cosa).

**«No mágico».** `fuente.magico`: `atacar` lo deduce de que el arma sea un objeto del inventario (con su `[O#]`) de calidad encantado, maldito, reliquia o legendario; el DM puede forzarlo con `atacar {magico: true|false}` y en `danar_criatura {tipo_dano, magico}`. El castigo radiante del Caballero cuenta como mágico. Sin dato se trata como **no mágico**. El material (`plata`, `llama gris`…) se pasa con `material`. Ojo: el simulador no usa objetos mágicos, así que muestra el caso más duro.

**Armadura y resistencia no se suman (decisión mía, a confirmar; la propuesta más segura).** La armadura por regiones (`blindaje`) y la ficha describen la misma dureza de la piel. Si el blindaje ya frena el golpe (reducción > 0), manda el blindaje y no se resta además la resistencia física de la ficha; si el blindaje lo agrava (reducción < 0), no se duplica la vulnerabilidad física. Donde la criatura no tiene blindaje (Banshee, Elementales de fuego, agua y aire) o el blindaje no cubre, cuenta la ficha. Alternativa descartada: apilar ambas. Medido (simulador, grupo sin armas mágicas, victorias a nivel 1 / 5 / 9 / 13, `--detalle --n-detalle 60`):

| Criatura | Antes | Apilando | Decisión final |
|---|---|---|---|
| Gárgola (P2, VD 2) | 75/100/100/100 | 35/100/100/100 | 80/100/100/100 |
| Banshee del Velo (P3, VD 5) | 93/100/100/100 | 50/100/100/100 | 50/100/100/100 |
| Ulfhedinn (P3, VD 5) | 78/100/100/100 | 25/100/100/100 | 50/100/100/100 |
| Elemental de fuego (P3, VD 5) | 77/100/100/100 | 17/100/100/100 | 17/100/100/100 |
| Elemental de aire (P3, VD 5) | 15/100/100/100 | 2/100/100/100 | 2/100/100/100 |
| Hombre oso (P3, VD 6) | 5/100/100/100 | 0/97/100/100 | 0/100/100/100 |
| Elemental de agua (P3, VD 6) | 3/100/100/100 | 0/100/100/100 | 0/100/100/100 |
| Elemental de tierra (P4, VD 9) | 0/48/100/100 | 0/0/67/100 | 0/48/100/100 |
| Gigante de hueso (P4, VD 10) | 0/78/100/100 | 0/88/100/100 | 0/78/100/100 |
| Golem de piedra (P4, VD 10) | 0/33/100/100 | 0/0/65/98 | 0/33/100/100 |
| Lich (P5, VD 16) | 0/100/100/100 | 0/43/100/100 | 0/92/100/100 |

Las demás criaturas no cambian (el ruido entre corridas con la misma semilla es de unos pocos puntos, porque cambia el consumo de dados).

**Celdas de la tabla principal que cambian** (`--n 40 --rapido`, semilla 1; antes → después, victorias · asaltos): peligro 2, N1 93% · 4,5 → 95% · 4,1; peligro 3, N1 43% · 6,3 → 23% · 7,4 (de 🟢 a 🟡: 84% de los PJ caídos); peligro 5, N5 48% · 6,0 → 45% · 7,0, N9 53% · 6,5 → 53% · 7,2, N13 93% · 6,5 → 93% · 7,0; el trío y el jefe, sin cambios en victorias (el trío varía ±0,1-0,2 asaltos, ruido). El resto, igual.

**Lo que ya no encaja (NO cambiado; el dueño decide).** Con las resistencias aplicadas, varias criaturas rinden bastante más de lo que su peligro/VD decía **contra un grupo sin armas mágicas** (el escenario del simulador): Elemental de fuego (P3, VD 5: de 77% a 17% en N1) y Banshee (P3, VD 5: de 93% a 50%) y Elemental de aire/agua (P3) ya eran cuerpos a cuerpo duros; Ulfhedinn (P3, VD 5: 78% → 50%); Lich (P5, VD 16: N5 100% → 92%, sigue siendo el P5 más blando). Opciones por criatura: (a) dejarlas como están (la ficha ya decía que resistían; el equipo mágico del grupo lo compensa en la mesa); (b) subirles el peligro un punto (Elemental de fuego, Banshee y Ulfhedinn pasarían a peligro 4 y dejarían de ser un encuentro de nivel 1); (c) dar al grupo un arma mágica de partida a nivel 3-5 (no está en el simulador); (d) quitar la resistencia no mágica a los Elementales (cambia la ficha, no el motor). Ninguna aplicada.

**Incoherencias de datos detectadas (corregidas en §14, salvo la 6 y la 7, que siguen abiertas):** (1) Ysolde (vampiro) y Vaerth atacan con daño necrótico y no son inmunes a él; (2) los no-muertos sin inmunidad al veneno que la ficha no dice: Hambriento, Ghul de las fosas, Banshee, Ysolde (la Madre, el Lich, el Gigante de hueso, el Ulfhedinn y el Hombre oso sí); (3) el Lich ataca con necrótico y no es inmune; (4) el Hombre oso es una copia literal del texto del Ulfhedinn (mismas resistencias, mismo «Furia sin fin» y «vulnerable al fuego de la Llama Gris»): probablemente debería tener su propia ficha; (5) la Bakunawa dice «inmune a envenenado» (condición): ¿también al daño de veneno?; (6) Gorgon dice «no tiene resistencias mágicas» y «el golpe contundente lo hiere mejor» pero no hay vulnerabilidad estructurada (su blindaje de escamas ya lo refleja); (7) «inmune a miedo» y demás condiciones siguen sin dato estructurado (el motor no tiene lista de inmunidades a condiciones).

## 14. Corrección de las incoherencias de datos de la fase C (confirmada por el dueño: «Arregla las incoherencias»)

Datos y prosa dicen lo mismo, y la prueba de coherencia de `t-resistencias` (prosa → datos) se amplió en sentido inverso (datos → prosa). No cambia ningún peligro, VD, PV, CA ni ataque.

| Criatura | Antes | Después |
|---|---|---|
| Hambriento | sin inmunidades; sin nada en la prosa | inmune al veneno (dato y rasgo «No-muerto: inmune al veneno») |
| Ghul de las fosas | ídem | ídem |
| Banshee del Velo | inmune al necrótico («inmune a necrótico») | inmune al necrótico **y al veneno** («inmune al necrótico y al veneno (es un espíritu, no un cuerpo)») |
| Ysolde (vampiro) | ninguna | inmune al veneno y al necrótico (rasgo «No-muerta: …»); la luz solar sigue solo frenando su regeneración |
| Lich | inmune al veneno | inmune al veneno **y al necrótico** («su cuerpo está vaciado por la magia negra») |
| Bakunawa | «inmune a ahogamiento, a envenenado…»; sin inmunidades | «inmune al veneno y a la condición envenenado, al ahogamiento…»; dato: inmune al veneno (la condición queda en prosa) |
| Hombre oso | copia del Ulfhedinn | ficha propia (abajo); datos iguales (resiste físico no mágico, inmune al veneno, vulnerable al fuego de la Llama Gris) |
| Vaerth | ataca con necrótico, sin inmunidad | **sin cambio** (abajo) |

**Decisiones.** (1) *Vaerth* no es no-muerto (cambiaformas, sin temple) y su lore (roba rostros y esencia) no habla de la muerte: darle inmunidad o resistencia al necrótico sería inventar. Queda sin cambio; si el dueño quiere un guiño, la opción mínima es resistencia (no inmunidad) con «Toque vacío». (2) *Ysolde* y *Lich*: inmunidad al necrótico porque son no-muertos que lo emplean como arma (la 5e los hace solo resistentes; se siguió lo pedido). (3) Se comprobó el tipo de los cuatro «no-muertos sin veneno»: Hambriento («no-muerto torpe», «muerto alzado»), Ghul de las fosas («no-muerto»), Banshee («espectro», espíritu de una elfa muerta) e Ysolde («vampiro») lo son de veras; ninguno se dejó fuera. (4) *Hombre oso*: su lore compartido («berserker de Ceniza muerto en plena furia sin rito», tema de saber «caidos») lo hace no-muerto, así que **tipo y resistencias no cambian**; solo se reescribió el sabor: descripción pública nueva (mole encorvada con cabeza de oso, cubil, ceniza fría y miel rancia), región, origen secreto (murió solo, en invierno, refugiado en una cueva), «Furia de cubil» (en lugar de «Furia sin fin»: la furia dura mientras haya alguien en su territorio; mismas cifras), «Rabia ciega» (en lugar de «En trance»; misma regla), «Carne vieja» (el fuego de la Llama Gris prende en su pelaje seco como en leña vieja; misma vulnerabilidad), olfato con hibernación de la furia, descripción propia de «Ceniza de la furia» (mismo nombre, CD y daño) y el texto del encuentro `hombre_oso`. Peligro 3, VD 6, 13d10+39, CA 15, ataques y habilidades intactos. Prueba: Jaccard de descripciones < 0,3, sin rasgos idénticos al Ulfhedinn.

**Redacción daño ↔ condición** (grep de `inmune a`): ahora «inmune al veneno» (daño, con dato) y «a quedar agotado / a la condición asustado» (condición, solo prosa). Normalizados Gigante de hueso, Apóstol, Lich, Ulfhedinn, Hombre oso, Gárgola, Golem de piedra, Elementales de agua, tierra y aire, Djinn, Madre, Bakunawa y Kuru («inmune a asustado» → «a la condición asustado»). Sin inmunidades a condiciones como dato (sigue pendiente). La prueba rechaza «inmune a/al miedo|hechizo|agotamiento|envenenado|asustado|sueño» a secas y «inmune a veneno».

**Simulador** (`--n 40 --rapido --detalle --n-detalle 60`, semilla 1, antes y después): **salida idéntica, línea por línea** (tabla principal y detalle de todas las criaturas). Era previsible: el grupo simulado no usa veneno ni necrótico y las criaturas del cambio no cambian de cifras. Detalle de las afectadas (victorias N1/N5/N9/N13, sin cambio): Hambriento 100/100/100/100; Ghul 100/100/100/100; Banshee 50/100/100/100; Ulfhedinn 50/100/100/100; Hombre oso 0/100/100/100; Lich 0/92/100/100; Ysolde 0/100/100/100; Vaerth 0/37/100/100; Bakunawa 0/0/0/77. Prompt fijo: 67.093 → 67.093 (≤ 67.600; las fichas se sirven bajo demanda).

**Propuestas a confirmar (NO tocadas; peligro y VD intactos).** Siguen fuera de banda frente a un grupo sin armas mágicas, como ya se dijo en §13: Hombre oso (P3, VD 6: 0% en N1, 100% en N5), Elemental de fuego y de aire (P3), Banshee y Ulfhedinn (P3, VD 5: 50% en N1) y el Lich (P5, VD 16: 92% en N5, el P5 más blando); Ysolde (P5, VD 16: 100% desde N5) también queda muy por debajo de su peligro en el simulador (que no modela sus habilidades ni su Corte). Opciones: subir el peligro un punto o dar al grupo un arma mágica de partida.

**Otras incoherencias vistas y NO cambiadas (dudosas).** (a) Wyverno y Basilisco atacan con veneno y no son inmunes (en 5e tampoco; es un rasgo de bestia, no de no-muerto). (b) Ulfhedinn y Hombre oso hacen daño de fuego («Ceniza de la furia») y son vulnerables al fuego de la Llama Gris, pero no inmunes al fuego corriente: es coherente con su prosa. (c) Psíquico: Banshee, Moira, Ilvara, Juez y Kharoth lo usan sin inmunidad; la 5e no la da. (d) El Juez Sin Ojos ataca con fuego (Veredicto) sin inmunidad, pese a ser el inquisidor de la Llama Gris: la ficha no lo dice. (e) Ysolde teme la luz solar primigenia («regeneración falla salvo luz solar») pero no hay vulnerabilidad al radiante como en el Lich: la prosa no dice «vulnerable». (f) El Elemental de fuego «recibe doble daño del agua»: «agua» no es un tipo de daño del catálogo. El Elemental de agua «se congela» (inmovilizado) sin vulnerabilidad al frío estructurada. (g) La 6 y la 7 de §13 (Gorgon y condiciones) siguen abiertas.

### 14 bis. Incoherencias restantes de §14 (confirmado por el dueño: «Arregla incoherencias y sube peligro», parte 1)

Datos y prosa a la vez; la prueba de coherencia de `t-resistencias` ahora también cubre resistencias y vulnerabilidades (incluidas las de material «agua», «hierro frío», «luz solar») en los dos sentidos. No cambia ningún peligro, VD, PV, CA ni ataque. Simulador (`--n 40 --rapido` y `--detalle --n-detalle 60 --niveles 1,5,9,13`): **salida idéntica** a la de antes (el grupo simulado no usa psíquico ni material).

| Criatura | Antes | Después | Por qué |
|---|---|---|---|
| Banshee del Velo | usa psíquico (Lamento), sin protección | **resiste** el psíquico (dato y rasgo) | es un espíritu hecho de duelo y memoria, pero se la aplaca hablándole (ver su encuentro): no es inmune |
| Ilvara | usa psíquico (Agujas del telar), sin protección | **resiste** el psíquico (rasgo «Mente prevista») | «sabe lo que vas a pensar antes de que lo pienses»; jefa: resistencia, no inmunidad |
| El Juez Sin Ojos | fuego (Veredicto y Espadón de llama gris) sin protección | **resiste** el fuego (rasgo «Hijo del sol») | hijo del dios del sol Ka'i y regente de la Llama Gris; resistencia, no inmunidad (jefe) |
| Ysolde | solo «regeneración falla con la luz solar» | **vulnerable** al radiante de la luz solar y de la luz solar primigenia (doble; dato `soloMaterial` y rasgo «Teme la luz solar») | igual que el Lich, que ya lo era de la primigenia |
| Elemental de fuego | prosa «doble daño del agua», sin dato | vulnerable a `contundente` con material «agua» (el agua se trata como golpe contundente de material agua, igual que el Golpe de agua del Elemental de agua) y su resistencia física la **exceptúa** (`salvoMaterial: "agua"`, si no, resistencia y vulnerabilidad se anularían) | «agua» no es tipo del catálogo; se usa el mecanismo de material de la fase C, sin tocar el motor |
| Duende | prosa «doble daño del hierro frío», sin dato | vulnerable a cortante, perforante y contundente con material «hierro frío» | misma clase que el Elemental de fuego |

**Sin cambio, con motivo.**
- *Wyverno y Basilisco* (veneno): **sin inmunidad ni resistencia.** Son bestias (temple «bestia»), su lore no habla de sangre ni de cuerpo inmune, el veneno es un arma (aguijón, mordisco) y la 5e tampoco se la da. Fijado por prueba.
- *Moira* (psíquico): sin cambio. Ve el futuro con presagios, pero ni su ficha ni su lore dicen que su mente esté blindada; «Cortar el hilo» es su poder, no un rasgo defensivo.
- *El Juez* (psíquico, Confesión) y *Kharoth* (psíquico, Palabra del dios devorado): sin cambio, son jefes y nada en su lore apoya una resistencia (la «vista ciega» del Juez es percepción; la palabra de Kharoth es de un dios que devoró, no un escudo mental). Kharoth ya es inmune al fuego.
- *Elemental de agua* («se congela»): sin cambio. La prosa dice que el hielo la **inmoviliza** (velocidad 0), no que reciba más daño: una vulnerabilidad al frío sería inventarla. *Elemental de aire* («vulnerable al vacío») y *de tierra* («armas pesadas contundentes» sin tipo en el catálogo): sin cambio.
- *Ulfhedinn y Hombre oso* (fuego de «Ceniza de la furia»): sin cambio, ya decidido en §14.

**Dudosas, listadas sin cambiar.** (1) Sirena y Hombre pez («hierro cálido y sal en abundancia, le quema la piel») y la sal en abundancia del Elemental de fuego, Madre y Lich: no hay tipo claro (¿fuego? ¿ácido?) ni material «sal» definido. (2) «Armas pesadas contundentes» del Elemental de tierra y el «golpe contundente lo hiere mejor» del Gorgon: el catálogo no distingue armas pesadas; su blindaje ya lo refleja. (3) Vaerth (necrótico sin inmunidad): ya en §14. (4) Condiciones como dato (miedo, hechizo, agotamiento): sigue abierto.

## 15. Subir un punto el peligro de las criaturas que rinden por encima de su banda (confirmado por el dueño)

Frente al grupo sin armas mágicas del simulador, Hombre oso, Elemental de fuego, Elemental de aire, Banshee del Velo y Ulfhedinn rendían muy por encima de un peligro 3 (§13). Pasan a **peligro 4**. Lich e Ysolde ya son P5 (máximo): se quedan.

**Regla de VD.** Las pruebas no tenían una tabla peligro↔VD: solo fijaban cada criatura por separado. La única regla que cumplían las 46 fichas, y que ahora fija una prueba nueva en `t-bestiario`, es que **el VD no baja al subir el peligro** (máximo VD de un peligro ≤ mínimo del siguiente). Con el Gorgon (P3, VD 7) como techo del peligro 3, un peligro 4 necesita **VD ≥ 7**: es el mínimo, y es el que se les pone a las cinco (antes 5, 5, 5, 5 y 6). Rangos hoy (VD): P1 0,5-1 · P2 2-3 · P3 5-7 · P4 7-12 · P5 14-24. Alternativa descartada: el rango actual del P4 antes del cambio (9-12) exigiría VD 9, que no sale de ninguna regla comprobada.

| Criatura | Antes | Después |
|---|---|---|
| Hombre oso | P3 · VD 6 | P4 · VD 7 |
| Elemental de fuego | P3 · VD 5 | P4 · VD 7 |
| Elemental de aire | P3 · VD 5 | P4 · VD 7 |
| Banshee del Velo | P3 · VD 5 | P4 · VD 7 |
| Ulfhedinn | P3 · VD 5 | P4 · VD 7 |
| Lich, Ysolde | P5 · VD 16 | sin cambio (P5, dentro del rango 14-24) |

**Plantillas de encuentro** (`src/encuentros.ts`): `banshee`, `ulfhedinn` y `hombre_oso` pasan a peligro 4; el Ulfhedinn baja de 1-3 a **1-2** (tres de VD 7 son demasiado para el nivel 5); familia, momento, regiones y peso, igual. Los elementales no tienen plantilla propia. El peligro 3 conserva 7 plantillas con criatura propia (Troll, Wyverno, Grifo, Sirena, Basilisco, Mantícora, Gorgon) y la Corte Pálida; el 4 pasa de 3 a 6 (Wendigo, Hidra, Leshen y las tres). Efecto de juego: con el tope por nivel (3 en los niveles 3-4), las tres ya **no salen hasta el nivel 5** (prueba con barrido de dados fijos). Otros efectos de tener peligro 4, por diseño: más PX por derrotarlas (`PX_PELIGRO`), cuentan como «terribles» para el miedo del combate y como «grandes» para el Flagelante, y se ordenan con los peligro >3 en la iniciativa.

**Simulador** (`--n 40 --rapido`, semilla 1; victorias · asaltos · PJ caídos · PV restantes). Solo cambian las filas «1 criatura, peligro 3» y «peligro 4» (las criaturas movidas cambian de fila; ninguna cifra de ficha cambia):

| Fila | N1 | N5 | N9 | N13 |
|---|---|---|---|---|
| peligro 3, antes | 23% · 7,4 · 84% · 15% | 100% · 3,1 · 6% | 100% · 2,4 | 100% · 2,3 |
| peligro 3, después | 35% · 6,2 · 76% · 22% | 100% · 2,9 · 7% | 100% · 2,3 | 100% · 2,1 |
| peligro 4, antes | 8% · 3,9 · 96% | 63% · 5,5 · 61% · 33% | 98% · 4,0 | 100% · 3,5 |
| peligro 4, después | 8% · 5,1 · 96% | 78% · 4,7 · 39% · 53% | 100% · 3,6 | 100% · 3,1 |

Detalle por criatura (victorias N1/N5/N9/N13, `--detalle --n-detalle 200 --niveles 1,5,9,13`, semilla 1, misma ficha antes y después; la diferencia en una celda es ruido, ±7 puntos):

| Criatura | Antes (P3) | Después (P4) |
|---|---|---|
| Hombre oso | 0/100/100/100 | 0/100/100/100 |
| Elemental de fuego | 14/100/100/100 | 12/100/100/100 |
| Elemental de aire | 1/100/100/100 | 0/100/100/100 |
| Banshee del Velo | 51/100/100/100 | 51/100/100/100 |
| Ulfhedinn | 48/100/100/100 | 35/100/100/100 |
| Lich (P5, VD 16) | 0/93/100/100 | igual |
| Ysolde (P5, VD 16) | 0/100/100/100 | igual |

**Cómo quedan frente a su banda nueva.** A nivel 1 (donde el peligro 4 no debe salir: tope 2) ya no es un problema: 0-35% es lo esperable de un P4 (la fila de P4 da 8%). El nivel 5 es donde se enfrentan por primera vez, y **las cinco siguen por encima de su banda**: ganan el 100% frente al 33-78% de sus nuevos pares (Elemental de tierra 48%, Golem de piedra 33%, Gigante de hueso 78% a nivel 5). Es decir, la subida corrige el nivel 1 pero a nivel 5 siguen siendo más blandas que un P4 medio (el simulador no usa habilidades: Oleada de fuego, Lamento, Ceniza de la furia, Torbellino, Abrazo de oso).

**Propuestas a confirmar (NO aplicadas).** (1) Subirles la dureza real (PV, CA o un segundo ataque) en vez de más peligro, o aceptar que sean P4 «suaves». (2) Lich (P5, VD 16: 93% a nivel 5) e Ysolde (P5, VD 16: 100%): el VD **no se cambia**: cumple la regla (P5 ≥ 14) y subir el Lich a 17-18 chocaría con la prueba de la Bakunawa (su VD 18 debe superar al de todo monstruo); bajarlo no está justificado. Lo que les falta es dureza (hechizos y habilidades que el simulador no mide), no etiqueta. (3) Hombre oso sigue en 0% a nivel 1 pero es 100% a nivel 5: salto brusco que ni el peligro 3 ni el 4 explican; mirar su PV/CA.

Prompt fijo: 67.093 (sin cambio).


## 16. Botín: catálogo de tesoro y generador por peligro (propuesta lanzada por el dueño; valores a confirmar)

**Qué cambia.** Antes, un saqueo era siempre arma (~57 %), armadura (~19 %), accesorio y viales; no dependía del peligro, la región ni la criatura. Ahora `generar_botin {origen, cantidad, peligro?, region?, criatura?, categorias?}` reparte sobre el catálogo de `src/tesoro.ts` (191 entradas en 12 categorías: materiales, ingredientes, comida, herramientas, documentos, gemas, curiosidades, trofeos, llaves, náutico y 33 objetos únicos con historia) además del equipo, y **sugiere oro** (`oro_cambio` en el texto; nunca se aplica solo). Sin `peligro`, `region`, `criatura` ni `categorias` el comportamiento es el antiguo (ni oro ni catálogo). Reparto: `PESOS` por origen × `FAMILIA` de la criatura (`familiaDe`) × región (`bonusDe`) × peligro mínimo de cada entrada; lo náutico solo con mar (`enMar`); los trofeos solo de la criatura saqueada; los únicos, una vez por partida.

**Fórmulas (propuesta a confirmar).**
- Oro por peligro: P1 1d6, P2 3d6, P3 2d8×**3**, P4 4d10×**4**, P5 6d10×10 po. El dueño daba como orientación P3 ×2 y P4 ×3; con ellos una campaña daba 2.650 po de moneda, por debajo de la banda, y se subieron un escalón. Origen: ×0,5 saqueo, ×1 hallazgo, ×2 jefe; la compra no da oro. Precios de mundo.ts intactos (5 po/día de enfermería: un saqueo P1 da ~2 po y uno P3 ~14; 50 po de cirugía: un hallazgo P3-P4; equipo encantado 220-15.200: un jefe P4-P5).
- Equipo mágico de un saqueo común (encantado + maldito): 0 % en P1-2, 5 % en P3, 12 % en P4, 25 % en P5 (`tirarCalidad`). **Hallazgo y jefe conservan su tabla**: el hallazgo (ruinas, tumbas) es donde aparece lo encantado, y el jefe es la recompensa gorda; solo se recorta lo absurdo: sin reliquias en un hallazgo o jefe de P≤2 y sin legendarias por debajo de P5 (bajan un escalón). Como ahora el equipo es ~22 % del botín en vez de ~80 %, el hallazgo pasa de 28 % de objetos mágicos a ~9 % y el jefe de 55 % a ~26 %.
- Precio de equipo: encantado y maldito = base×10+200 (como antes); **reliquia = encantado + 5.000, techo 19.000** (antes 5.000 fijos: una armadura de placas encantada valía 15.200 y una reliquia, 5.000); legendaria, 20.000. Ahora una reliquia vale siempre ≥ su base encantada y < una legendaria.
- El catalizador raro (sin precio) ya no se cambia siempre por la Piedra de brasa: se elige **al azar** entre los que tienen precio.

**Simulación** (`npx tsx tests/balance/botin.ts`, semilla 1, 200 llamadas por celda, cantidad 3). «Tipos distintos» = ids de catálogo, bases de equipo, viales y catalizadores diferentes en las 200 llamadas.

| Generador | Origen | Peligro | Tipos distintos | % mágico del equipo | % mágico del botín | Oro medio | Valor catálogo medio |
|---|---|---|---|---|---|---|---|
| antes | saqueo | (ignora) | 37 | 12 % | 10 % | 0 | 0 |
| antes | hallazgo | (ignora) | 37 | 35 % | 28 % | 0 | 0 |
| antes | jefe | (ignora) | 40 | 89 % | 55 % | 0 | 0 |
| después | saqueo | P1 | 73 | 0 % | 0 % | 2,1 | 16 |
| después | saqueo | P2 | 94 | 0 % | 0 % | 5,6 | 26 |
| después | saqueo | P3 | 106 | 4 % | 1 % | 13,7 | 36 |
| después | saqueo | P4 | 111 | 19 %* | 5 % | 44,8 | 38 |
| después | saqueo | P5 | 111 | 32 %* | 7 % | 168 | 43 |
| después | hallazgo | P1 / P3 / P5 | 76 / 122 / 123 | 36 / 30 / 31 % | 9 / 7 / 8 % | 3,5 / 26,6 / 330 | 17 / 48 / 58 |
| después | jefe | P1 / P3 / P5 | 55 / 96 / 100 | 89 / 93 / 92 % | 27 / 25 / 26 % | 7 / 52 / 654 | 15 / 55 / 69 |
| después | saqueo mar | P3 | 111 | 6 % | 1 % | 14 | 46 |
| después | compra | P2 | 85 | 12 % | 3 % | 0 | 21 |

\* Con 200 llamadas hay ~130 piezas de equipo por celda (±3 puntos de ruido). Con 1.500 llamadas: **0 / 0 / 4 / 10 / 25 %** en P1-P5, igual a la tabla.

Categorías (% de los objetos, 200 saqueos): **antes** arma 62, armadura 18, accesorio 3, vial 14, catalizador 3 (nada más). **Después, P3:** arma 16, armadura 4, material 14, ingrediente 9, comida 11, herramienta 8, documento 5, gema/arte 6, curiosidad 9, llave/sello 1, moneda (lingotes, dientes de dios) 3, vial 12, catalizador 1. P1 y P5 son parecidos (P5 añade algo de accesorio). En el mar, el 22 % es náutico (peso ×3: en una nave casi todo lo que se saquea es de nave). El hallazgo P3 trae además un 4 % de objetos únicos, 9 % de documentos y 10 % de gemas y arte; el jefe, 8 % de únicos.

**Campaña de niveles 1-8** (300 campañas: 6 saqueos y 2 hallazgos por nivel con el peligro a su tope de nivel o uno menos, y 4 jefes: 2 de P4 y 2 de P5): moneda sugerida **3.062 po** (p10-p90: 2.769-3.375); moneda + valor de los objetos del catálogo, **5.851 po** (5.374-6.361); el equipo (que se usa o se vende aparte) no cuenta. Dentro de la banda 3.000-6.000 (el techo es justo; si pareciera mucho, bajar los jefes a ×1,5).

**Qué es propuesta a confirmar.** Los dados y multiplicadores de moneda (sobre todo P3 ×3 y P4 ×4, un escalón por encima de la orientación); los porcentajes mágicos de los saqueos; dejar intactas las tablas de hallazgo y jefe; la fórmula de la reliquia; y que `generar_botin` sin datos nuevos siga sin dar oro (alternativa: tratar la falta de peligro como P2).

**Prompt fijo:** 67.093 → 67.128 (≤ 67.600): una línea sustituye a la de generar_botin; el catálogo se sirve bajo demanda (`consultar_reglas {tema: "tesoro"}` y el resultado de `generar_botin`). Pruebas: `t-tesoro` y `t-botin`.

### 16 bis. Botín de las criaturas como datos (L3)

Las 46 criaturas llevan `botinItems: {id, probabilidad}[]` (ids del catálogo y % de que caiga al saquearlas), coherente con el texto de `botin`, que se conserva. Las 10 que no tenían botín (Lobo de Ceniza, Ghul de las fosas, Ogro, Troll de ciénaga, Wyverno, Basilisco, Mantícora, Banshee del Velo, Gigante de hueso y Apóstol) ganan un texto breve y sus piezas; «escamas» (5 criaturas), «colmillos y garras» (6), «plumas» (3), «huesos» (3) y «joyas» (ahogados y pactos) pasan a ids distintos con nombre y precio propios (escamas de hombre pez 4 po, de hombre lagarto 4, de sirena 15, de mena 12 y de mar profundo 120). Los jefes cuyo botín es una reliquia (Colmillo del Eclipse, Corazón de la Fosa, Telar de los mañanas, Máscara de mil caras…) la siguen creando el DM con `crear_objeto`; Ilvara y Vaerth tienen la lista vacía a propósito. `generar_botin {criatura}` tira cada pieza por su probabilidad (las únicas, una vez por partida); `consultar_reglas {tema: "criatura", nombre}` añade la línea «Piezas al saquearla» (la ficha del estado por turno no, para no engordarla). La simulación de §16 no cambia (las piezas de criatura solo salen con `criatura`). Prueba: `t-botin-criaturas` (texto ↔ ids en los dos sentidos, ids normalizados, probabilidades y ficha). Valores nuevos de L3 (propuesta a confirmar): relicario del lich 400, vaso de djinn 300, telar de una Moira 350, luna recuperada 300 y perlas de luna 150 (1d4) —los dos últimos ya estaban en el texto de la Bakunawa como propuesta—.

### 16 ter. Guaridas, trampas con cofre, tienda y mar (L4)

- **Guaridas** (`guarida.ts`): cada uno de los 8 jefes con guarida lleva `tesoro` (una línea y 5 piezas del catálogo con su %). `guarida {accion: ver}` la muestra y `generar_botin {origen: hallazgo, criatura: <jefe>}` la tira (lo que guarda su guarida); con `origen: jefe` salen en cambio las piezas que lleva encima (`botinItems`). Las escrituras de Ysolde, por ejemplo, salen siempre del jefe y solo rara vez de su guarida.
- **Trampas con cofre** (`trampas.ts`): `trampa {accion: colocar, contiene: {peligro, cantidad?, categorias?}}`. Al desarmarla con éxito el cofre se abre y da un hallazgo de ese peligro; si salta, queda pendiente y se abre con `trampa {accion: abrir}` (una sola vez; con la trampa armada, error). El estado del DM la anota como «cofre P#» hasta abrirla.
- **Tienda** (`compra`): ya no es casi solo equipo; en 200 compras de 6 objetos, ≈ 65 % es herramienta, comida, material, documento o curiosidad (sin oro, rumores ni únicos).
- **Rumor hallado**: un hallazgo trae una pista escrita el 20 % de las veces: el texto del rumor (o, si el tema no tiene, el público) de un tema de `saber.ts` relacionado con la criatura o la región; nunca lo erudito, restringido ni secreto, y nunca Æsir. Solo lo ve el DM (los jugadores ven «un papel con un rumor anotado»).
- **Mar y aguas**: nuevo encuentro `pecio` (hallazgo en el mar, peligro 1); Bakunawa (P5), Sirena (P3), Hombre pez (P2) y el pecio llevan su línea «Botín al acabar: generar_botin {…}» en el resultado del encuentro (los demás encuentros no cambian ni engordan). Peligros intactos.
- **Propuestas a confirmar**: el 20 % de pistas, el peso ×3 náutico en el mar, el tesoro de cada guarida y el nuevo encuentro «Pecio a la deriva».

### 16 quater. El saqueo siempre da oro; los cofres, el doble (propuesta a confirmar)

**Qué cambia.** (a) `generar_botin` sin `peligro`, `region`, `criatura` ni `categorias` conserva el equipo y los viales de siempre (mismo encabezado) pero **añade oro de peligro 2** (3d6 × origen); con `criatura` el peligro sale de la criatura. Saqueo, hallazgo y jefe dan oro **siempre**; la compra, nunca (tampoco como cofre). (b) Nuevo parámetro `cofre` (`MULT_COFRE = 2` en `tesoro.ts`): el oro de un cofre es **×2 sobre la tabla de su origen** (hallazgo ×2, jefe ×4, saqueo ×1). Lo activan solos las trampas con cofre (`desarmar` con éxito y `abrir`), el hallazgo en la guarida de un jefe, el hallazgo en un lugar «cofre/pecio/naufragio» y el encuentro «Pecio a la deriva» (`cofre: true` en su línea de botín); el DM puede pasar `cofre: true`. El texto del DM marca «Oro: N po (cofre)». (c) El oro sigue siendo sugerencia (`oro_cambio`): ninguna ficha cambia sola.

**Por qué ×2.** Dentro de la banda pedida (×1,5-×2): el cofre de P3 da de media 54 po, el de P4 174 y el de P5 639 (un saqueo común: 14 / 45 / 168); en P1-P2 es modesto (7 y 21 po) porque el peligro bajo no cuenta con grandes tesoros.

**Simulación** (`npx tsx tests/balance/botin.ts`, semilla 1, 200 llamadas por celda, cantidad 3; oro medio en po).

| Origen | P1 | P2 | P3 | P4 | P5 |
|---|---|---|---|---|---|
| Saqueo (antes y después) | 2,1 | 5,6 | 13,7 | 44,8 | 168 |
| Hallazgo (antes y después) | 3,4 | 10,3 | 26,9 | 89,6 | 331 |
| **Hallazgo cofre (nuevo)** | 7,3 | 21,1 | 54,2 | 173,9 | 639 |
| Jefe (antes y después) | 7,3 | 21,5 | 54,2 | 176,6 | 638 |
| Sin peligro (antes 0; ahora P2): saqueo / hallazgo / jefe | | 5,5 / 10,8 / 21,1 | | | |

**Campaña de niveles 1-8** (300 campañas: 6 saqueos + 2 hallazgos por nivel + 4 jefes). Sin cofres (la de §16): **3.062 → 3.079 po** de moneda (ruido: con peligro dado nada cambia). Con cofres (uno de los dos hallazgos de cada nivel es un cofre de trampa, pecio o guarida): **3.414 po** (p10-p90: 3.061-3.806); moneda + valor del catálogo, 6.230 (5.666-6.794). Dentro de la banda de moneda 3.000-6.000; no hizo falta tocar los dados de §16. Si todos los hallazgos fueran cofre, ≈3.800: sigue en banda.

Pruebas: `t-botin` (sin peligro → oro con techo 3d6 × origen; compra sin oro; cofre siempre con oro, ≈ ×2, techo dados × 2; guarida y pecio), `t-botin-lugares` (cofres de trampa por desarmar y por abrir, también con categorías limitadas) y `t-tesoro` (`oroSugerido` con cofre: 4d10 todo 10 → 320 po).

## 17. Lo que seguía como texto, ahora datos (fase 2; confirmado por el dueño)

Todo sale de lo que la ficha **ya decía**; no cambia ningún peligro, VD, PV, CA ni ataque. Prueba nueva: `tests/motor/t-datos-bestiario.ts` (75 comprobaciones, dados fijos).

**1. Inmunidades a condiciones como dato** (`Criatura.inmunidadesCondicion`, lista cerrada en `condiciones.ts`: asustado, hechizado, agotado, envenenado, dormido, paralizado, cegado, petrificado, derribado, agarrado, retenido). `condicion {aplicar}` (y la caída, las maniobras, los efectos que pasan por ella) la rechaza con «X es inmune a la condición asustado (su ficha): no se aplica…»; quitar no cambia. Migradas (15 criaturas): Gigante de hueso, Apóstol, Madre de los Hambrientos y Hugin (asustado); Lich (asustado, hechizado, agotado, sueño); Ulfhedinn y Hombre oso (asustado, agotado); Golem de piedra (asustado, hechizado, agotado); Gárgola, Golem de carne, Elementales de agua y tierra, Djinn (agotado); Elemental de aire (agotado, agarrado, derribado); Bakunawa (envenenado). La ficha de la criatura lo lista. Prueba de coherencia prosa ↔ datos en los dos sentidos (cada «inmune a la condición/quedar …» de los rasgos está en el dato y al revés). Nota: la lista de Kuru que el encargo mencionaba no existe: la de «Nunca pierde la calma: inmune a la condición asustado» es de **Hugin**; Kuru solo tiene «ventaja en salvaciones contra apresado, derribado, asustado y cegado» (ventaja, no inmunidad: sin cambio).

**2. Material «sal» y «hierro caliente».** `normalizarMaterial` (danos.ts) unifica alias («hierro cálido/candente/al rojo» → «hierro caliente»; «sal gorda/en abundancia» → «sal»). Decisión de lectura (propuesta a confirmar): la sal es daño **ácido** de material «sal» y el hierro caliente, daño de **fuego** de material «hierro caliente». Sirena y Hombre pez: vulnerables a ambos (dato; la prosa dice ahora «hierro caliente»); Elemental de fuego: vulnerable a la sal (además del agua). En el catálogo: «Frascos de sal» lleva `material: "sal"` y hay una entrada nueva, «Hierro de marcar» (herramienta, 6 po, `material: "hierro caliente"`; catálogo 191 → 192). `sal {lanzar}` ahora tira el frasco como ácido de material sal y vale también contra quien teme la sal (antes solo no-muertos; «quemado por la sal» sigue siendo solo de no-muertos). Sin cambio y en prosa: la Madre («regeneración salvo >10 de fuego o sal») y el Lich («la sal en círculo le impide cruzar») son reglas de regeneración y de barrera, no vulnerabilidades.

**3. Defensas dinámicas.** (a) `Criatura.condicionadas: [{cuando, resistencias?, inmunidades?, vulnerabilidades?}]` (valen mientras la criatura tenga esa condición) y la condición nueva **«varada»** en el catálogo: la Bakunawa varada o encallada es vulnerable al fuego (doble), en el agua no; `condicion {aplicar «varada»}` la activa y `quitar`, la desactiva. (b) **Adaptación de Kuru** (`adaptacion: 3`, `EstadoJefe.adaptaciones`): el primer daño de un tipo nuevo le da resistencia a ese tipo **desde su siguiente asalto**, hasta 3 tipos por combate; en `atacar` y `danar_criatura`. Decisión (propuesta a confirmar): **solo cuentan los tipos no físicos** (fuego, frío, eléctrico…): si el acero también lo endureciera, Kuru resistiría todas las armas y el simulador lo mostraba así (nivel 13: 45 % → 12 %); con la decisión, el simulador no cambia. `perfilDeJefe(j, ronda)` calcula el perfil de una criatura en escena (ficha + estado + adaptaciones).

**4. PNJ con ficha de criatura.** `iniciativa {pnj: [{…, criatura: "Golem de piedra"}]}`: ese PNJ toma las resistencias, inmunidades, vulnerabilidades e inmunidades a condiciones del bestiario (`perfilDePnj`) en `atacar`, caída, Senda de la Ceniza y Hiel, y en `condicion`. Sin `criatura` no cambia nada.

**5. Daño de conjuros y otras rutas a criaturas (auditoría).** `lanzar_hechizo` NO aplica daño a enemigos (su descripción y su resultado lo dicen: el objetivo es un PJ al que cura): el daño de un conjuro lo pone el DM con `danar_criatura {tipo_dano, magico}`. Endurecido: si llama sin `tipo_dano` a una criatura con defensas por tipo, el resultado avisa («lo aplico como daño FINAL … pasa tipo_dano y magico/material»). Estaban sin pasar por `aplicarDano` y ahora pasan (`danarConTipo`): la **caída** sobre una criatura (contundente: un Gigante de hueso sufre doble, un Elemental de fuego la mitad) o un PNJ con ficha, la **Hiel de víbora** del Degollador (veneno: un no-muerto es inmune), la **Senda de la Ceniza** del Berserker (fuego sobre el atacante). Las maniobras (empujar, agarrar) no hacen daño y las heridas (`infligir`) son solo de PJ. **Sin tocar y por aclarar:** el dolor del Flagelante (`flagelante.ts`: daño propio sin tipo), el Gorgon («el golpe contundente lo hiere mejor», sin vulnerabilidad dato: su blindaje ya lo refleja), «armas pesadas» del Elemental de tierra, el «se congela» del Elemental de agua y el «vulnerable al vacío» del de aire (no hay tipo), y «no puede ser derribada ni agarrada por nada menor que ella» de la Bakunawa (regla de tamaño, no de condición).

**Simulador** (`--n 40 --rapido` y `--detalle --n-detalle 60 --niveles 1,5,9,13`, semilla 1): salida **idéntica** antes y después (el grupo simulado no usa estos efectos; con la adaptación contando daño físico habría bajado Kuru, ver arriba). Prompt fijo: 67.128 → 67.128. Todo texto nuevo va en la ficha y en el resultado de las herramientas.

**Propuestas a confirmar.** Sal = ácido y hierro caliente = fuego; la adaptación de Kuru solo con tipos no físicos y desde el siguiente asalto; la condición «varada» como interruptor manual del DM (la Bakunawa no se «varía» sola); `criatura` en los PNJ como único enlace con el bestiario.

## 18. Estados por tipo de daño (fase 3; mapa y valores a confirmar)

Diseño y reglas en `docs/DANOS.md` («Estados por tipo de daño»). Aquí, el efecto medido. Pruebas: `tests/motor/t-estados-dano.ts` (88 comprobaciones: cada tipo con fallo normal, grave y éxito, físicos sin estado, inmunidad al tipo y a la condición, resistencia con ventaja, opt-out por golpe, habilidad y criatura, no acumulación y renovación, duración, fin y asalto de inmunidad, quemado, crítico, CD, habilidades, trampa, tragado, PNJ, CA corroída, velocidad y avisos).

**Simulador de combate** (`simular.ts --n 40 --rapido`, semilla 1): salida **idéntica** antes y después. Era previsible: el simulador usa su propio resolutor (no pasa por `atacar` ni `habilidad_criatura`), de modo que no ve estados, y el grupo simulado no usa elementales. Por eso no vale como medida de este cambio y se añadió una simulación específica con el motor real.

**Simulación específica** (`npx tsx tests/balance/estados.ts`, 300 repeticiones por celda: una habilidad elemental de la criatura contra un grupo de 4 PJ de mercenario). «Fallan» = fallan la salvación de la habilidad; el estado solo lo sufren los que fallan y además fallan la salvación del estado (CD de la ficha).

| Criatura · habilidad | Nivel | % PJ que fallan la salvación de la habilidad | % PJ que acaban con estado | Estados más frecuentes |
|---|---|---|---|---|
| Elemental de fuego · Oleada de fuego | 1 | 55 % | 31 % | quemado 31% |
| Elemental de fuego · Oleada de fuego | 5 | 56 % | 31 % | quemado 31% |
| Elemental de fuego · Oleada de fuego | 9 | 56 % | 31 % | quemado 31% |
| Elemental de fuego · Oleada de fuego | 13 | 54 % | 29 % | quemado 29% |
| Dragón joven de ceniza · Aliento de ceniza | 1 | 73 % | 52 % | quemado 52% |
| Dragón joven de ceniza · Aliento de ceniza | 5 | 71 % | 50 % | quemado 50% |
| Dragón joven de ceniza · Aliento de ceniza | 9 | 70 % | 47 % | quemado 47% |
| Dragón joven de ceniza · Aliento de ceniza | 13 | 70 % | 50 % | quemado 50% |
| Lich · Rayo de muerte | 1 | 67 % | 44 % | debilitado 44% |
| Lich · Rayo de muerte | 5 | 59 % | 37 % | debilitado 37% |
| Lich · Rayo de muerte | 9 | 56 % | 30 % | debilitado 30% |
| Lich · Rayo de muerte | 13 | 49 % | 25 % | debilitado 25% |
| Banshee del Velo · Lamento | 1 | 38 % | 11 % | aturdido 7%, asustado 4% |
| Banshee del Velo · Lamento | 5 | 33 % | 11 % | aturdido 6%, asustado 5% |
| Banshee del Velo · Lamento | 9 | 33 % | 13 % | aturdido 8%, asustado 5% |
| Banshee del Velo · Lamento | 13 | 24 % | 11 % | aturdido 7%, asustado 4% |
| Ulfhedinn · Ceniza de la furia | 1 | 46 % | 27 % | quemado 27% |
| Ulfhedinn · Ceniza de la furia | 5 | 40 % | 21 % | quemado 21% |
| Ulfhedinn · Ceniza de la furia | 9 | 34 % | 18 % | quemado 18% |
| Ulfhedinn · Ceniza de la furia | 13 | 31 % | 19 % | quemado 19% |

Lectura: de cada diez PJ que fallan la salvación de la habilidad, seis o siete acaban con el estado (el Dragón joven deja a la mitad del grupo quemada, 1d4 por asalto durante tres asaltos); el Lich debilita (solo desventaja en pruebas); la Banshee, que resiste el psíquico (salvación con ventaja), deja estado a ~1 de cada 9 (aturdido o asustado). La Oleada del Elemental de fuego es un daño pequeño (4d6) y el quemado añade hasta 1d4 × 3 si nadie se apaga: el efecto sobre la letalidad de los elementales de fuego no está medido en combate completo (el simulador no pasa por el motor); no se ha tocado ningún peligro ni VD.

**Controles injustos.** Paralizado dura como mucho un turno y deja un asalto de inmunidad: no hay parálisis de dos turnos seguidos por el mismo estado. Quedan combinables entre tipos distintos (un PJ puede estar a la vez quemado y ralentizado y, tras un fallo grave de frío, paralizado); un PJ paralizado recibe críticos a quemarropa durante ese turno (regla ya existente de la condición). Si pareciera mucho: subir la CD (hoy la de la ficha) o pasar el eléctrico a «aturdido breve solo con fallo grave».

**Prompt fijo:** 67.128 → 67.236 (≤ 67.600): una frase en `REGLAS_CONDICIONES` remite a `consultar_reglas {tema: "estados"}`; todo lo demás va bajo demanda.

**Propuestas a confirmar.** El mapa completo (tipo → estado, salvación, duración), el frío modulado (ralentizado / paralizado), el eléctrico siempre paralizante (breve), corroído = CA −1, que el daño de dentro del tragado no dé estado, el asalto de inmunidad al terminar, no sumar estado a quien supera la salvación de la habilidad ni a las habilidades con `condicion` propia, y las CD (de la ficha o 8 + competencia + mod).


## 19. Dureza real de las cinco criaturas subidas a peligro 4 (fase 4; valores a confirmar)

Tras la subida de §15 las cinco ganaban el 100 % a nivel 5 frente al 33-81 % de sus nuevos pares P4 (Elemental de tierra 47 %, Golem de piedra 37 %, Gigante de hueso 81 %). Se les sube la dureza **real** (PV, CA y, donde solo tenían un ataque, un segundo ataque por acción, como ya hacen sus pares y los otros elementales); **peligro y VD no cambian** (4 y 7). Medido con `simular.ts --detalle --n-detalle 200 --niveles 1,5,9,13 --criatura …` (semilla 1, ataque completo de la ficha, grupo sin armas mágicas; el ruido de una celda es de unos ±5 puntos), hasta dejarlas en la banda de sus pares (≈ 60-80 % a nivel 5).

| Criatura | Antes (PV · CA · ataque) | Después (PV · CA · ataque) | Victorias N1/N5/N9/N13 antes | después |
|---|---|---|---|---|
| Hombre oso | 13d10+39 (~110) · 15 · Garras ×2 +8, 2d6+5 | **18d10+72** (~171) · **17** · Garras ×2 **+9, 2d8+5** | 0/100/100/100 | **0/69/100/100** |
| Elemental de fuego | 12d8+24 (~78) · 13 · Toque +6, 2d8+3 | **20d8+40** (~130) · **16** · Toque **×2 +8, 2d8+4** | 12/100/100/100 | **0/75/100/100** |
| Elemental de aire | 10d8+20 (~65) · 15 · Golpe ×2 +8 | **18d8+36** (~117) · **17** · Golpe ×2 **+9** | 0/100/100/100 | **0/62/100/100** |
| Banshee del Velo | 13d8 (~58) · 12 · Toque +4, 3d6+2 | **26d8+26** (~143) · **16** · Toque **×2 +8, 3d6+3** | 51/100/100/100 | **0/67/100/100** |
| Ulfhedinn | 10d8+30 (~75) · 14 · Hacha +7, 1d12+4 | **24d8+72** (~180) · **18** · Hacha **×2 +9, 1d12+5** | 35/100/100/100 | **0/72/100/100** |
| *Pares P4 (sin cambio)* | | | | Elemental de tierra 0/47/100/100 · Golem de piedra 0/37/99/100 · Gigante de hueso 0/81/100/100 |

A nivel 1 ya no ganan nunca (0 %): lo esperable de un P4, que no sale antes del nivel 3-4. La fila «1 criatura, peligro 4» de la tabla principal (`--n 40 --rapido`) cambia así: N1 8 % · 5,1 asaltos → 0 % · 3,9 (96 % de PJ caídos → 100 %), **N5 78 % · 4,7 asaltos · 39 % de PJ caídos → 70 % · 6,8 asaltos · 61 %**, N9 100 % · 3,6 asaltos → 100 % · 4,8, N13 sin cambio de victorias (3,1 → 3,9 asaltos). El resto de la tabla, idéntico. El Hombre oso (0 % a nivel 1 y 100 % a nivel 5) ya no salta de golpe a 100 %: 0/69.

Los PV son altos para un VD 7 porque el simulador aplica además sus resistencias al daño físico no mágico (mitad), y el grupo simulado no tiene armas mágicas; en una mesa con arma mágica, la dureza efectiva es menor. Por la misma razón el aviso de §13 («el equipo mágico lo compensa en la mesa») sigue valiendo. Si pareciera excesivo en la mesa, la palanca más barata es bajar los PV un 15 % (≈ −8 puntos a nivel 5).

**Lich e Ysolde (P5, VD 16): sin cambio.** Ganan el 93 % y el 100 % a nivel 5, pero **el simulador no mide sus habilidades**: solo su Toque gélido (+11, 3d8+4) o su Mordisco, sin el Rayo de muerte (8d6), Palabra de parálisis, Tocar la vida, las acciones legendarias, la Resistencia legendaria, el Relicario, la regeneración de Ysolde ni su Corte. Subir su dureza con una medida que ignora justo lo que las hace P5 sería ajustar a ciegas; queda listado como pendiente hasta que el simulador sepa resolver habilidades.

Cambios de datos: sólo `src/bestiario.ts` (las cinco fichas; la prosa no mencionaba PV ni CA). Pruebas: `t-bestiario` (la prueba del Hombre oso con sus nuevos PV y CA, y una nueva que fija peligro 4, VD 7, PV medios ≥ 100, CA ≥ 16 y ataque doble en las cinco). Prompt fijo: 67.236 → 67.236.

**Propuestas a confirmar.** Los números de cada ficha (PV, CA, ataque doble y +1 a +2 de bonificador) y que el Hombre oso, la Banshee, el Ulfhedinn y los elementales ataquen dos veces por acción.

## 19 bis. Ulfhedinn de uno en uno por debajo del nivel 7 (revisión ciega; propuesta a confirmar)

La plantilla `ulfhedinn` tenía `cuantos [1, 2]`: con unos 360 PV equivalentes cada uno (§19), dos a nivel 5 no estaban medidos. Nuevo campo `Plantilla.soloUnoHastaNivel`: por debajo del nivel medio indicado sale **uno** (`cuantos` efectivo [1, 1]); desde el nivel 7, 1-2 como antes. **No se baja ningún PV** (el dueño pidió subir la dureza). El resto de plantillas, sin cambio. El simulador no cambia (no usa la tabla de encuentros).

## 20. Resistencia elemental en el equipo (dos niveles; propuesta a confirmar)

**Qué se ha medido** (`npx tsx tests/balance/estados.ts --n 300 --equipo ninguno|leve|fuerte`, motor real: una habilidad elemental contra un grupo de 4, 300 repeticiones por celda; estado = % de PJ que acaban con el estado; daño = PV medios perdidos por PJ):

| Criatura · habilidad | Nivel | Sin equipo: estado / daño | Prenda leve: estado / daño | Encantamiento: estado / daño |
|---|---|---|---|---|
| Elemental de fuego · Oleada de fuego | 1 | 30 % / 11.2 | 17 % / 8.4 | 17 % / 4.9 |
| Elemental de fuego · Oleada de fuego | 5 | 32 % / 11.0 | 15 % / 8.6 | 15 % / 5.1 |
| Elemental de fuego · Oleada de fuego | 9 | 31 % / 11.4 | 17 % / 8.9 | 17 % / 5.2 |
| Elemental de fuego · Oleada de fuego | 13 | 31 % / 10.6 | 17 % / 8.7 | 17 % / 5.1 |
| Dragón joven de ceniza · Aliento de ceniza | 1 | 49 % / 47.5 | 33 % / 45.6 | 33 % / 23.5 |
| Dragón joven de ceniza · Aliento de ceniza | 5 | 49 % / 47.1 | 32 % / 45.6 | 32 % / 23.5 |
| Dragón joven de ceniza · Aliento de ceniza | 9 | 48 % / 47.3 | 32 % / 45.0 | 32 % / 23.2 |
| Dragón joven de ceniza · Aliento de ceniza | 13 | 49 % / 47.3 | 31 % / 44.3 | 31 % / 22.9 |
| Lich · Rayo de muerte | 1 | 40 % / 22.6 | 42 % / 23.1 | 28 % / 11.1 |
| Lich · Rayo de muerte | 5 | 35 % / 22.2 | 36 % / 22.2 | 19 % / 11.0 |
| Lich · Rayo de muerte | 9 | 32 % / 21.3 | 29 % / 21.9 | 15 % / 10.5 |
| Lich · Rayo de muerte | 13 | 24 % / 21.2 | 24 % / 21.1 | 13 % / 10.2 |
| Ulfhedinn · Ceniza de la furia | 1 | 24 % / 3.0 | 13 % / 2.2 | 13 % / 1.4 |
| Ulfhedinn · Ceniza de la furia | 5 | 22 % / 2.7 | 11 % / 1.8 | 9 % / 1.2 |
| Ulfhedinn · Ceniza de la furia | 9 | 17 % / 2.5 | 11 % / 1.8 | 11 % / 1.2 |
| Ulfhedinn · Ceniza de la furia | 13 | 17 % / 2.0 | 7 % / 1.5 | 9 % / 1.0 |

**Lectura.** (1) El **encantamiento** (resistencia completa) corta el daño elemental a casi la mitad (Dragón: 47 → 23; Lich: 22 → 11) y el estado a la mitad aproximadamente (50 → 33 % con el Dragón; 36 → 19 % con el Lich a nivel 5), por la ventaja en la salvación. (2) La **prenda leve** apenas recorta el daño de los golpes grandes (−2 por golpe: 47 → 45 con el aliento del Dragón) pero **iguala al encantamiento en el estado** (ventaja en la salvación: 49 → 32 %): su valor está en no acabar quemado, no en los PV. Frente a golpes pequeños (Elemental de fuego, Ulfhedinn: 1d4-2d6) −2 pesa más (11 → 8,6). (3) La **Banshee del Velo** (psíquico) no cambia: su Lamento es una salvación de CON a muerte, no daño, y no pasa por resistencias; el Lich y la Banshee no tienen material «leve» (necrótico y psíquico no tienen prenda rudimentaria: solo encantamiento). (4) Ningún cambio de peligro ni de VD; el simulador de combate no usa estos efectos y sale idéntico.

**Reparto de saqueos antes/después** (`tests/balance/botin.ts`): la proporción de equipo mágico (encantado + maldito) por peligro y origen, el oro y las categorías no cambian más allá del ruido (los ocho materiales nuevos se reparten dentro de la categoría `material`, 8-13 % de un saqueo común; la diversidad sube de 75 a 79 objetos distintos en P1 y de 108 a 113 en P3). Dentro del equipo encantado de armadura, la resistencia elemental pasa de 2 de 7 encantamientos posibles a 9 de 14.

**Propuestas a confirmar:** los 2 puntos de la protección leve, que la leve dé ventaja en el estado, los siete encantamientos de armadura y tres de accesorio nuevos, los ocho materiales con sus precios y regiones, y que las reliquias de resistencia den dos tipos.


## 21. Experiencia de los arcos: ya es un porcentaje fijo del tramo (aclaración)

`trama {cerrar_arco, importancia}` y `experiencia {accion: mision}` dan a cada personaje vivo un porcentaje **fijo del tramo de su nivel** (PX del siguiente nivel − PX del actual): menor 15 %, normal 30 %, mayor 50 %, épica 80 %. **La fórmula ya era fija por tramo**: no es asintótica y cada arco da lo mismo sea cual sea el progreso. Lo que estaba mal era la redacción (README, prompt y descripciones de la herramienta decían «de lo que le falta»), corregida ahora; los porcentajes no cambian (decisión mía, a confirmar). Se estudió bajar a 12/25/40/65 %, pero con «nunca menos que el valor actual» el máximo sería siempre el actual, así que no se aplica. Pruebas: `tests/motor/t-xp-arcos.ts`.

| Nivel | Tramo | PX por arco normal (30 %) | Arcos por nivel solo con arcos normales |
|---|---|---|---|
| 1 | 300 | 90 | 4 |
| 2 | 600 | 180 | 4 |
| 3 | 1800 | 540 | 4 |
| 4 | 3800 | 1140 | 4 |
| 5 | 7500 | 2250 | 4 |
| 6 | 9000 | 2700 | 4 |
| 7 | 11000 | 3300 | 4 |
| 8 | 14000 | 4200 | 4 |

Un arco menor da 45 PX a nivel 1 y un arco épico 240; los PX de combate y las misiones menores aceleran la subida. El simulador de combate no usa arcos y no cambia.

## 22. Tritón de las Mareas: +2 CON, +2 FUE, −1 CAR (propuesta a confirmar)

El dueño pidió «+2 CON, +2 FUE y −1 CAR» (antes +2 CON, +1 FUE), con trasfondo de discriminación por parte de Humanos del Faro y Elfos Marchitos y fama de ser de los más fuertes del reino. Efecto: **+1 FUE extra** (≈ +0,5 al daño de FUE en cuerpo a cuerpo y +1 al ataque cada dos puntos de FUE pares; un Tritón guerrero gana ≈ +0,5 de daño por golpe y +0,5 de acierto de media según el nivel) frente a **−1 CAR** (solo pesa en persuasión, engaño, intimidación y presencia; un Tritón sin CAR alta apenas lo nota en combate). Solo cambia la creación nueva: las fichas ya guardadas conservan sus atributos. El simulador de equilibrio **no usa razas** (los PJ salen de las 7 razas de tierra, sin Tritón, salvo en la comparación de agua, que usa plantillas) y su salida no cambia.

## 23. Subespecies del Tritón de las Mareas (propuesta a confirmar)

El Tritón sigue siendo **una** raza (+2 CON, +2 FUE, −1 CAR; Anfibio, Nada 12 m, Visión en la oscuridad 18 m, Resistencia al frío, Piel que pide agua). Al crear el personaje se elige **una subespecie** (obligatoria en el formulario; `subespecie` opcional en `guardar_personaje`): **no cambia los atributos** y da un cambio de fisonomía, un rasgo de **combate** y otro de **utilidad**. Los datos están en `src/subespecies.ts` (módulo sin dependencias). Los Tritones ya creados **sin subespecie** no se tocan ni se les asigna ninguna. Los rasgos concretos son propuesta del encargo; lo que el motor no podía expresar limpiamente se ha ajustado y se lista aquí.

| Subespecie | Combate | Utilidad | Usos | Qué aplica el motor y qué narra el DM |
|---|---|---|---|---|
| Tiburón | **Mordisco: acción adicional, una vez por asalto**, 1d6 perforante **sin sumar FUE** (como el Golpe de cola del Draconiano; no cuenta como ataque de la acción de Atacar) | Olfato de sangre: ventaja al rastrear o notar a alguien herido, sangrando o con un **estado alterado** (hambre, sed, agotamiento, enfermedad, veneno…) a < 18 m, **bajo el agua y en tierra**. **Escala (propuesta a confirmar):** +1,5 m de velocidad (tierra y natación) en nvl(5), nvl(9) y nvl(13) y +1 DES en nvl(5) y nvl(13) | Mordisco 1 / asalto (adicional) | **Motor:** `atacar {arma: «Mordisco»}` (reutiliza `adicional_racial`/`sin_contar` de la cola; rechaza si ya gastó otra acción adicional); ventaja por el motivo (sangre, herida, olor, rastro, hambriento, sediento, exhausto, enfermo, envenenado) o por la ficha del `objetivo` de `prueba` (condiciones del catálogo, heridas, PV por debajo del máximo; con plano, ≤ 18 m); velocidad en `velocidad.ts`; +DES **derivado al vuelo** en `valor()` (con tope 20, 28 con don físico; no se guarda; sube ataque, salvaciones, iniciativa y la CA efectiva). **DM:** el alcance y si de verdad sangra; con armadura pesada la CA de la ficha la ajusta él |
| Raya | Aguijón de cola: 1d4 + FUE de veneno y envenenado (CON, CD 8 + competencia + CON) | Aplanarse: sumergido, ventaja en Sigilo contra quien está encima o en la orilla; pasa por rendijas de un puño menos | Aguijón 1 / descanso corto | **Motor:** `atacar {arma: «Aguijón de cola»}`: gasta el uso al impactar, el estado sale del sistema de estados por daño (veneno → envenenado 3 asaltos) con la CD propia; ventaja de Sigilo solo con el personaje en el agua y un motivo de esconderse del agua, la orilla o de arriba. **DM:** qué rendija cabe y quién «está encima»; en tierra no vale |
| Pez espada | Embestida: tras 6 m en línea recta hacia el objetivo, su primer cuerpo a cuerpo del asalto hace +1d6 perforante | Nada 15 m por asalto (el Tritón base nada 12) | Embestida 1 / asalto | **Motor:** velocidad de natación 15 m (`velocidad.ts`); Embestida automática si el último `plano {mover}` fue de ≥ 6 m hacia el objetivo y fue todo su movimiento del asalto, o con `rasgo: «embestida»` sin plano (a juicio del DM). **DM:** sin plano, si hubo carrera. El dado extra es del tipo del arma (perforante si no empuña nada) |
| Anguila | Descarga: +1d6 eléctrico en un cuerpo a cuerpo; CON (CD 8 + competencia + CON) o ralentizado, paralizado un turno si falla por 5+ o es crítico | Resistencia al daño eléctrico | Descarga 1 / descanso corto | **Motor:** resistencia en `perfilDePersonaje` (aviso con tipo canónico «eléctrico»); `atacar {rasgo: «descarga»}` gasta el uso al impactar. **Atenuada** (ver abajo) |
| Orca | Cazador de manada: ayudar es acción adicional suya; +1 al ataque con un aliado junto al objetivo. **Pulso de ecolocalización** (desde nvl(5)): a un enemigo a 9 m, CON (CD 8 + competencia + CON) o **aturdido** hasta el final de su siguiente turno; 1 / 2 / 3 objetivos en nvl(5) / nvl(9) / nvl(13) | Ecolocalización: percibe a **18 m bajo el agua y a 9 m en tierra** a oscuras o en aguas turbias (ventaja en Percepción por oído/sonar/eco/ruido/oscuridad) | Ayudar 1 / asalto (adicional); Pulso **1 / descanso corto** (atenuado: propuesta original 2 usos en nvl(13)) | **Motor:** `accion_combate {ayudar}` adicional; +1 con aliado a ≤ 2,2 m o `rasgo: «manada»`; ventaja de Percepción por el motivo (agua o tierra; con `objetivo` y plano comprueba 18 / 9 m); `usar_recurso {recurso: «Pulso», objetivos}` valida todo antes de gastar y aplica «aturdido breve» por el sistema de estados (inmunes —`inmunidadesCondicion` «paralizado» cubre también aturdido—, y nunca encadena dos turnos: asalto de inmunidad). **DM:** qué «ve» el sonar y, sin plano, el alcance |
| Pez linterna | Destello: deslumbra a un enemigo a 9 m: cegado un turno (CON, CD 8 + competencia + CON) | Visión en la oscuridad de **36 m** y luz propia de **3 m** (conservadas). **Nuevo:** ve a través de la oscuridad mágica (Oscuridad total, Noche cerrada, Noche absoluta, Absorber la luz, Eclipse del Bakunawa) y **ventaja en las salvaciones contra magia de oscuridad** | Destello 1 / descanso corto | **Motor:** Destello como antes; ventaja en salvaciones cuyo motivo nombra un hechizo de tema «oscuridad» (los 7 del catálogo, comprobado en prueba) o el Eclipse (`ventajaRacial`, «Ojos de abismo»); `condicion` rechaza «bajo el eclipse», «oscuridad mágica/total», «absorber la luz», «noche absoluta» (la ceguera por salvación fallada de Tinta negra, Cegar o Noche cerrada **sí** se aplica). **DM:** la visión de 36 m, la luz de 3 m y que la desventaja de vista por oscuridad mágica no le afecta (el motor no la modela como estado) |

**Qué se ha medido** (`npx tsx tests/balance/subespecies.ts --n 1500 --nivel 1,5,9`, motor real): un combate de 4 asaltos contra un Ogro (CA 11, CON +3, Garrote +6 2d8+4) con dos aliados (el Tritón y un Humano, ambos con espada larga, FUE 16, CON 14), cada subespecie usando su rasgo como mejor le conviene; «Tiburón» usa la espada (el Mordisco rinde menos que ella) y por eso sirve de **medida del ruido** (±0,8). Δ = diferencia con el mismo grupo sin subespecie; «neto» = Δ daño al Ogro − Δ daño que recibe el grupo.

| Subespecie | Daño extra por asalto (teórico) | Δ daño al Ogro (nv. 1 / 5 / 9) | Δ daño recibido | Neto (nv. 1 / 5 / 9) | Ogro con estado (nv. 1 / 5 / 9) |
|---|---|---|---|---|---|
| Sin subespecie (referencia) | — | 43,6 / 51,3 / 52,9 (total) | 41,3 / 40,4 / 41,1 (total) | — | — |
| Tiburón (espada; el Mordisco, 6,5 por golpe, solo gana sin arma) | 0 con arma · +2,5 sin ella (frente al puño) | +0,1 / +0,3 / +0,2 | −0,8 / +0,6 / −0,1 | ≈ 0 (ruido) | — |
| Raya | 1d4 + FUE una vez (≈ +6 en el combate) | −1,5 / −1,1 / −1,1 | −2,8 / −3,3 / −4,6 | +1,3 / +2,2 / +3,5 | 31 / 42 / 47 % |
| Pez espada (primer asalto, la carga típica) | +3,5 una vez | +2,9 / +3,8 / +3,7 | +0,1 / +0,5 / −0,4 | +2,8 / +3,3 / +4,1 | — |
| Pez espada (**cada** asalto: cota superior, el enemigo debe estar siempre a ≥ 6 m) | +3,5 por asalto | +11,1 / +14,1 / +14,7 | −0,6 / +0,8 / −0,2 | +11,7 / +13,3 / +14,9 | — |
| Anguila (atenuada) | 1d6 (≈ +3,5) una vez + estado | +3,7 / +4,6 / +4,9 | −1,6 / −2,2 / −3,5 | +5,3 / +6,8 / +8,4 | 32 / 42 / 49 % |
| Orca | ≈ +1,5 (ayuda) +0,4 (+1 al ataque) por asalto | +5,8 / +4,4 / +2,9 | −0,8 / +0,1 / −0,8 | +6,6 / +4,3 / +3,7 | — |
| Pez linterna | — (control) | +0,5 / +1,1 / +1,1 | −1,0 / −0,8 / −1,5 | +1,5 / +1,9 / +2,6 | 39 / 45 / 49 % |

**Lectura.** (1) La mayoría de paquetes dan **+2 a +7 de ventaja neta por combate** (≈ medio golpe de espada por asalto), que es lo que debe costar un rasgo de uso limitado frente al +1 FUE y el +1 CON que el Tritón ya tiene de base; ninguno es el mejor en todo: la Orca gana en daño, la Raya y la Anguila en reducir daño con sus estados, el Pez espada en movilidad en el agua, el Pez linterna en control y exploración y el Tiburón en no necesitar arma ni gastar usos. (2) **Anguila: atenuada.** Con el mapa del estado por daño tal cual (eléctrico → paralizado breve a un fallo normal), la Descarga daba +8,2 / +9,7 / +10,5 de neto (≈ el doble de los demás, casi todo por perder el turno el enemigo y los críticos contra paralizado). Ahora, **como el frío**: fallo normal → *ralentizado* (3 asaltos) y paralizado breve solo si falla por 5 o más o el golpe es crítico (`ESTADO_DESCARGA` en `estados.ts`; el mapa de las criaturas no cambia). Queda en +5,3 / +6,8 / +8,4, algo por encima de la Orca de nivel alto, sin salirse del grupo; sigue siendo la que más control da. (3) **Pez espada:** la Embestida cada asalto sería la mejor con diferencia (+12 a +15) si pudiera correr 6 m hacia un enemigo que no se mueve. Para que sea la carga típica y no un «golpea y huye» sin coste, **la carrera es todo su movimiento del asalto** (apartarse 3 m y volver 6 no cuenta; `combate.ts`, probado) y exige que el último movimiento sobre el plano vaya recto hacia el objetivo. Con un enemigo trabado en melee la Embestida es solo la carga del primer asalto (+2,8 / +3,3 / +4,1 de neto). (4) **Tiburón: el más bajo.** El Mordisco (1d6 + FUE) rinde menos que una espada larga, así que con arma en mano su paquete es el Olfato de sangre y no necesitar arma (bajo el agua sin ella, desarmado o agarrado gana ≈ +2,5 por golpe frente al puño); no se ha subido (el encargo fija 1d6 + FUE). **Propuesta a confirmar:** si el dueño lo quiere a la altura de los demás, que el Mordisco sea además una acción adicional una vez por asalto sin sumar FUE (≈ +2 por asalto). (5) **Orca**, interpretación a confirmar: «ventaja al ayudar» se ha resuelto como que ayudar es acción adicional suya (la acción Ayudar ya da ventaja al aliado en este motor), así que ataca y ayuda en el mismo turno.

**Decisiones tomadas por el motor (a confirmar):** el Aguijón gasta el uso entero (1 por descanso corto, ataque + veneno), no solo el veneno; el daño del Aguijón es de **veneno** (1d4 + FUE) para entrar en el sistema de estados por daño (un no-muerto inmune al veneno no sufre ni daño ni estado); la Embestida suma su dado al del arma (del tipo del arma); el Destello no hace daño y se comprueba el alcance con el plano si lo hay (si no, vale la palabra del DM); la CD de Aguijón, Descarga y Destello es **8 + competencia + CON** (12 con CON 14 a nivel 1, 14 a nivel 9). El simulador de combate (`simular.ts`) no usa razas con subespecie ni estos rasgos y su salida es idéntica (`--n 40 --rapido`); el prompt fijo no cambia (67.278 ≤ 67.600): la subespecie se sirve en la creación, la ayuda, `/razas` y `consultar_reglas razas_clases`, y el estado del DM lleva sus rasgos solo para quien tiene subespecie.

### 23.1 Segunda ronda de cambios del dueño (PROPUESTA A CONFIRMAR; todo lo que escala pasa por `nvl()`: con el desplazamiento +2 los niveles reales son 7 / 11 / 15)

`npx tsx tests/balance/subespecies.ts --n 2000 --semilla 1` (niveles 1,5,7,9,11,13,15; motor real; combate de 4 asaltos contra un Ogro, neto = Δ daño al Ogro − Δ daño recibido por el grupo; ruido ≈ ±0,5). «Antes» = la misma subespecie sin el cambio.

| Subespecie | Antes (neto nv. 1 / 7 / 11 / 15) | Ahora (neto nv. 1 / 7 / 11 / 15) | Notas |
|---|---|---|---|
| Tiburón (espada + Mordisco adicional 1d6) | +0,6 / +0,1 / +0,1 / −0,8 (ruido) | **+9,1 / +11,0 / +11,5 / +11,1** | Sube de «el más flojo» a **el más alto tras el Pez espada «cada asalto»**. Alternativa medida, Mordisco 1d4 (como la cola del Draconiano): +5,1 / +6,3 / +6,9 / +6,8. **Se deja en 1d6 porque es lo que pidió el dueño, pero supera el umbral de +10 que él puso a la Orca: recomiendo 1d4 si quiere que quede en la banda de las demás** (cambiar `DANO_MORDISCO`). La escala de velocidad (+1,5 m por tramo) y de DES (+1 en nvl(5) y nvl(13)) **no entra en este escenario** (no hay movimiento ni CA del Tritón en juego); es ventaja extra no medida |
| Orca (Pulso de ecolocalización) | +6,4 / +2,6 / +2,8 / +1,2 (sin Pulso) | +6,6 (sin Pulso aún) / **+7,8 / +9,3 / +6,8** (con Pulso, 1 uso) | Con **2 usos en nvl(13)** (propuesta original) daba **+13,2** contra un Ogro y **+36** contra tres: sobre el umbral de +10 → **atenuada a 1 uso** (`USOS_PULSO_NVL13`; 2 lo devuelve). Se mantienen los objetivos 1 / 2 / 3. Contra **tres Ogros** (`--ogros 3`): +7,9 (nvl(5), 1 objetivo), +13,2 (nvl(9), 2 objetivos) y +16,6 (nvl(13), 3 objetivos), cota superior de grupos de enemigos agrupados a 9 m; el Pez espada «cada asalto» llega a +15 y el Tiburón a +10…+12. Si el dueño lo quiere por debajo: 2 objetivos como máximo |
| Pez linterna | +2,3 / +2,2 / +2,7 / +2,3 | igual (+2,3 …) | La visión en la oscuridad mágica y la ventaja contra magia de oscuridad **no se miden** en este escenario (situacionales): coste bajo, solo vale contra hechizos de oscuridad |

**Qué es automático y qué narra el DM.** Automático: Mordisco adicional; Olfato (motivo o ficha del objetivo, agua o tierra); velocidad y DES del Tiburón; Ecolocalización en tierra y agua (alcance con plano si la prueba lleva `objetivo`); Pulso con estados, inmunidad y asalto de inmunidad; ventaja en salvaciones contra oscuridad; rechazo de «bajo el eclipse» y similares. Narrado: el radio y la verdad del olfato sin `objetivo`; lo que «ve» el sonar; la visión de 36 m y la luz de 3 m; la desventaja por oscuridad mágica en ataques y pruebas (no existe como condición del catálogo); la CA con armadura pesada del Tiburón.

**Decisiones del motor a confirmar.** (1) Los umbrales usan `nvl()`: el Pulso llega en el nivel real 7, no el 5. (2) El +1 DES se calcula en `valor()` y no se guarda: las partidas existentes lo reciben al cargar sin migración; con el tope de 20 (28 con don físico). (3) «Estado alterado» del objetivo = cualquier condición del catálogo salvo las neutras (en el agua, sumergido, varada, invisible), agotamiento, enfermedad, heridas, sangrado o PV por debajo del máximo. (4) La inmunidad a «paralizado» de una criatura cubre también «aturdido». (5) Hay **7** hechizos de tema oscuridad (el encargo nombraba 6; falta «Noche absoluta»), todos cubiertos. (6) El Pulso gasta la acción del personaje (como el Destello; el motor no la contabiliza). El simulador (`simular.ts --n 40 --rapido`) no cambia.

## 24. Draconiano de Hollín (sustituye al Mediano de Hollín; propuesta a confirmar)

**Qué cambia.** El Mediano de Hollín (+2 DES, +1 CON; velocidad 7,5 m; Afortunado, Sigilo natural, Valiente) desaparece por completo (el dueño comprobó que ninguna partida activa tenía Medianos; una partida antigua con esa raza carga sin errores y queda neutral, sin rasgos de raza). El **Afortunado de la veteranía «leyenda»** (repetir el 1 natural) **se queda**: era de otra cosa. En su lugar, el **Draconiano de Hollín**: humanoide de talla mediana con escamas oscuras como el hollín, cuernos y cola como los kobolds; viven en los bordes quemados y las fumarolas de las Ciénagas de Hollín (solo lore público, sin facciones ni regentes nuevos). Lo **confirmado por el dueño**: **+2 CAR, +1 DES**, el aspecto y el **clima** (bien con el calor y con el frío, mal con la humedad; solo clima, sin resistencia al daño de fuego ni de frío). Lo demás es **propuesta a confirmar**.

| Rasgo | Qué hace | Qué aplica el motor y qué narra el DM |
|---|---|---|
| Atributos *(confirmado)* | +2 CAR, +1 DES (+3 en total, como Enano, Elfo, Varg, Nacido Pálido, Cenizo y Tritón; el Humano del Faro suma +6) | **Motor:** el formulario y `finales()` lo leen de «+2 CAR, +1 DES». |
| Velocidad, idioma, curación | 10,5 m (talla mediana); Jerga de Hollín (la del Mediano, ahora suya); curación normal | **Motor:** `velocidad: 10.5` en `RAZAS`; `idiomas_base.ts`. |
| Cuernos *(propuesta)* | **Cabezazo**: 1d6 + FUE contundente, sin arma | **Motor:** `atacar {arma: «Cabezazo»}` (ataque natural como el Mordisco: no se empuña; cuenta como ataque de la acción de Atacar). |
| Cola *(propuesta)* | Ventaja para no ser derribado; **Golpe de cola** 1d4 contundente (**sin sumar FUE**, decisión del director tras medirlo) como acción adicional, una vez por asalto | **Motor:** `atacar {arma: «Golpe de cola»}` gasta la acción adicional del asalto (no cuenta como ataque de Atacar; rechaza una segunda cola y cualquier otra acción adicional ya usada); la ventaja sale por el motivo («derribado», «zancadilla», «seguir en pie») en salvaciones y pruebas de Atletismo o Acrobacias, y en `maniobra` (empujar para derribar, lanzar con cadera). |
| Aliento de ácido *(propuesta)* | 1 por descanso corto; línea de 4,5 m; 2d6 de ácido (3d6 al nivel 5, 4d6 al 9, 5d6 al 13, con `nvl()`); DES de cada víctima contra CD 8 + competencia + CON; mitad si la supera | **Motor:** `usar_recurso {recurso: «Aliento de ácido», objetivos: [...]}`: valida a todos antes de gastar el uso (con plano, descarta lo que está a más de 4,5 m), una sola tirada de daño para todos, mitad (redondeada abajo) y luego resistencia de cada ficha, quien esquiva salva con ventaja, y quien falla y sigue en pie sufre el estado del ácido (**corroído**, con su propia salvación de DES). Funciona con PJ, criaturas y PNJ de combate. **DM:** quién queda dentro de la línea. |
| Escamas *(propuesta)* | Resistencia al daño **ácido** (mitad) | **Motor:** `perfilDePersonaje`; el aviso dice «Escamas de hollín: resistencia al ácido» con el tipo canónico. **Sin resistencia a fuego ni a frío.** |
| Palabra de dragón *(propuesta)* | Ventaja en Persuasión al negociar tratos y precios | **Motor:** por el motivo de la prueba (negociar, precio, trato, regatear, pacto, acuerdo, rebaja, contrato), solo en Persuasión. **DM:** que la escena sea de verdad una negociación. |
| Clima *(confirmado; corregido)* | frío **bien**, calor **bien**, humedad **bien** (el dueño quitó el «mal» con la humedad: ya no tiene debilidad climática) | **Motor:** `ADAPTACION_RAZA` (la mitad del exceso de hambre y sed; con la humedad «bien» el viaje bajo lluvia, niebla o ciénaga no lo frena: factor 1 frente al 0,6 del Humano en tormenta). Un Berserker Draconiano es inmune al frío por la clase. |
| Debilidad a la magia *(bloque 0, confirmado; **físico fuerte, compensado con magia**)* | **Desventaja en las salvaciones contra hechizos y efectos mágicos.** No puede recibir el don arcano **MÁGICO** (sí el **físico**; la tirada 20 de `tirar_don_arcano` con `raza` da «sin don» con el motivo, y `guardar_personaje` rechaza `don_arcano` mágico y anula un 20 pendiente) y, sin don mágico, **no puede ser Hechicero** (`guardar_personaje` y el formulario lo rechazan). | **Motor:** `desventajaRacial` en `salvacion()`: el motivo/`contra` nombra un hechizo del catálogo (`magia.ts`) o dice «hechizo», «conjuro», «magia», «mágico», «maldición», «sortilegio»; habilidades de criatura con `magica: true` (Eclipse del Bakunawa). El texto de la tirada dice «desventaja: Debilidad a la magia»; si hay ventaja a la vez se anulan. **DM:** pasar el motivo mágico cuando el efecto no sea del catálogo. **Propuesta a confirmar (NO aplicada):** curación mágica reducida. |

**Qué se ha medido** (`npx tsx tests/balance/draconiano.ts --n 1500 --nivel 1,5,9`, motor real): un combate de 4 asaltos contra un Ogro (CA 11, CON +3, Garrote +6 2d8+4) con dos aliados (el Draconiano y un Humano, espada larga, FUE 16, CON 14; **los mismos atributos en todas las filas** para aislar los rasgos), dados deterministas por semilla. Daño total de los dos aliados al Ogro:

| Fila | Nivel 1 | Nivel 5 | Nivel 9 | Ogro «corroído» (1 / 5 / 9) |
|---|---|---|---|---|
| Humano del Faro (referencia) | 43,6 | 51,8 | 52,8 | — |
| Nacido Pálido (mismo +3 en atributos; Mordisco vampírico una vez) | −2,4 | −3,5 | −2,9 | — |
| Draconiano, solo espada (sin rasgos) | −0,1 | −0,1 | +0,3 | — |
| Draconiano + Aliento de ácido en el 1.er asalto (un solo objetivo) | +1,0 | −0,9 | +2,7 | 36 / 43 / 49 % |
| Draconiano + Golpe de cola cada asalto, **1d4 sin FUE (ELEGIDA)** | **+4,8** | **+6,4** | **+7,3** | — |
| Draconiano + Golpe de cola con FUE (1d4 + FUE; variante propuesta y descartada) | +15,0 | +17,0 | +18,4 | — |
| Draconiano, todo (aliento, espada y cola; con la cola elegida) | +5,8 | +6,1 | +9,0 | 36 / 41 / 48 % |

El daño que recibe el grupo no cambia (≈ 41 en todas las filas): los rasgos son de ataque, no de defensa.

**Lectura.** (1) **Atributos:** +3 en total, lo normal; sin los rasgos, el Draconiano rinde igual que el Humano (±0,3) en un combate de espadas, porque CAR y DES pesan poco para un Mercenario (CAR sí cuenta para el Berserker, el Caballero y el Segador). (2) **El Aliento** de un solo objetivo vale ≈ lo que la espada que sustituye (2d6 = 7 frente a 1d8 + 3 = 7,5) más un «corroído» (−1 CA hasta el descanso) en 36-49 % de los combates: su valor está en **varias víctimas** (cada una más es un golpe extra) y en que se usa una vez; es de los rasgos más modestos del reino. (3) **El Golpe de cola.** Tal como se propuso (1d4 + FUE cada asalto como acción adicional) daba ≈ +15 a +18 de daño por combate, entre 3 y 5 veces lo que dan los rasgos de subespecie del Tritón (+1 a +7; §23) y más que ninguna otra raza, contra la intención de «+3 en atributos sin rasgos pasivos de combate fuertes», y contradecía la regla de la casa de la segunda arma. **Decisión del director: no suma FUE** (`COLA_SUMA_FUE = false` en `src/draconiano.ts`): 1d4 contundente, ≈ **+5 a +7** (cifra final: +4,8 / +6,4 / +7,3 en los niveles 1 / 5 / 9; con aliento y espada, +5,8 / +6,1 / +9,0), en línea con la Raya, la Anguila o la Orca. (4) **Resistencia al ácido:** casi nunca cuenta (ácido de pocas criaturas y trampas); es sabor más que potencia. (5) **Palabra de dragón** y **Cola** (ventaja para no ser derribado) son de utilidad y situacionales. (6) **Clima:** «bien» con el calor y con el frío le quita la mitad del exceso de hambre y de sed en los extremos (tras 12 h: hambre 13 frente a 15 del Humano en invierno helado; sed 15 frente a 18 en verano tórrido; el Berserker, inmune al frío, marca 12), pero «mal» con la humedad frena al grupo entero bajo la lluvia, la niebla y la ciénaga (tormenta en Hollín: ×0,5 de viaje frente a ×0,6 del Humano), y es **precisamente su región natal**: la desventaja se nota donde viven; un Cazador de Brujas en el grupo la compensa.

**Dudas para el dueño (a confirmar):** (a) ¿«bien» o «inmune» con el calor y el frío? (se ha tomado «bien», que es lo que escribió; «inmune» anula todo el extra de sed y hambre, como el Berserker con el frío y el Cenizo con el calor, y es una línea de `clima.ts`); (c) la línea de 4,5 m del Aliento se comprueba por distancia al lanzador, no como una línea geométrica; (d) el aviso del Aliento tira una segunda salvación para el estado «corroído» (como cualquier habilidad con estado); (e) el Draconiano no tiene visión en la oscuridad ni más PV: se podría añadir un rasgo pasivo de utilidad si se quiere más sabor.

## 25. Ronda de bonos raciales y de clase: Enano, Elfo Marchito, Cenizo y Barbero-Cirujano (propuesta a confirmar)

Todo lo de esta sección está **confirmado en el qué por el dueño; los números son propuesta** y se miden con el motor real (`tests/balance/`). Los umbrales de nivel pasan por `nvl()` (los niveles reales están desplazados +2); nada nuevo se guarda salvo campos opcionales, y lo escalable por nivel se calcula al vuelo. Simulador `npx tsx tests/balance/simular.ts --n 40 --rapido` (razas en rotación `RAZAS_TIERRA`; el Hechicero salta al Draconiano): **idéntico antes y después de cada bloque** (las bandas de color no cambian; la simulación no usa runas, ni saber, ni descansos con estado).

### 25.0 Draconiano más frágil a la magia (bloque 0)

Ver la fila «Debilidad a la magia» de §24. El Draconiano sigue fuerte de cuerpo (físico, aliento, cola), compensado ahora con **desventaja en las salvaciones contra magia**, **sin don mágico** (el físico sí) y **sin Hechicero**; el clima pasa a «bien» también con la humedad. Medido: la desventaja en una salvación de CD 13 con +2 baja la probabilidad de éxito de 50 % a 25 %. **Propuesta a confirmar (no aplicada): curación mágica reducida.**

### 25.1 Enano de Karak-Dûm: Ojo de minero y runas de forja

| Rasgo | Qué hace | Aplica el motor / narra el DM |
|---|---|---|
| Ojo de minero | Ventaja en **Percepción** y en **Sigilo**, siempre | **Motor:** `ventajaPruebaRacial` en `prueba` (el texto dice «ventaja: Ojo de minero»). |
| Runas de forja (arma) | Una runa activa desde `nvl(5)` (nivel real 7) y dos desde `nvl(9)` (11); **+1d4** de fuego, frío, eléctrico (rayo) o contundente (piedra) por golpe, **un solo dado extra por golpe** (no se suma a la Descarga ni a otra runa del mismo arma) y nunca más de +1d4 | **Motor:** `grabar_runa {quien, objeto, runa: fuego/frio/rayo/piedra}` (nueva herramienta, 1 hora de reloj, gasta **1 «Mena de hierro»**, 4 po, la que abunda en Karak-Dûm; no en combate; hace falta llevar el arma). El dado pasa por `aplicarDano` (resistencias de la víctima; la armadura no lo frena, como la Descarga) y el estado por daño se tira con la CD 8 + competencia + CON. Campo opcional `runas_forja` (se conserva al volver a guardar la ficha). **DM:** decide si hay forja o kit a mano; las runas son un detalle de ficha. |
| Runas de forja (armadura) | Protección leve a fuego, frío o rayo: **−2 por golpe y ventaja en la salvación del estado** (la regla de las prendas de material) | **Motor:** `perfilDePersonaje` (`proteccionesRunas`); no se suma a una resistencia completa (manda la mayor). La piedra no se graba en armadura. |

**Medido** (`npx tsx tests/balance/runas.ts --n 300 --nivel 7,11,15`, motor real: Enano con hacha de guerra 1d12+3 y Humano contra un Ogro, 4 asaltos, mismos atributos; Δ = daño total de los dos aliados al Ogro frente al Enano sin runa, **estados incluidos**):

| Variante | Nivel 7 | Nivel 11 | Nivel 15 |
|---|---|---|---|
| Sin atenuar (estado con cualquier fallo, en cada golpe; quemado 3 asaltos) | fuego +16,7 · frío +13,0 · rayo +12,2 · piedra +10,5 | fuego +16,7 · frío +12,5 · rayo +13,7 · piedra +10,0 | fuego +18,9 · frío +15,0 · rayo +15,3 · piedra +12,1 |
| Solo fallo grave (por 5 o más o crítico) | fuego +15,1 · frío +9,8 · rayo +14,2 · piedra +12,0 | fuego +15,6 · frío +9,0 · rayo +15,1 · piedra +10,7 | fuego +17,6 · frío +12,1 · rayo +17,3 · piedra +12,6 |
| **ELEGIDA (atenuada, propuesta a confirmar)**: cada runa prueba su estado **una sola vez por víctima y combate**; quemado 1 asalto, ralentizado 2 (la del rayo, paralizado breve solo con fallo grave) | fuego **+10,4** · frío **+10,2** · rayo **+11,2** · piedra **+10,3** | fuego **+10,1** · frío **+10,4** · rayo **+11,7** · piedra **+11,6** | fuego **+9,9** · frío **+10,9** · rayo **+11,7** · piedra **+10,8** |

**Lectura.** El dado extra por sí solo (1d4 en cada uno de los 4 golpes, ≈ 75 % de acierto) ya vale ≈ +7,5-10: es el suelo del rasgo, no un abuso. Lo que pasaba de +10 era el estado repetido en cada golpe (sobre todo «quemado», 1d4 cada asalto durante 3): por eso se atenuó. Interruptores en `runas_forja_base.ts` (`UNA_PRUEBA_RUNA`, `SOLO_GRAVE_RUNA`) y en `ESTADOS_RUNA` (`estados.ts`). **Propuestas a confirmar:** (a) coste «Mena de hierro» (alternativa: «sin coste»); (b) 1 hora de forja; (c) 1 runa en nvl(5) y 2 en nvl(9); (d) la runa del rayo da ralentizado (como la Descarga de la Anguila) y paralizado breve solo con fallo grave; (e) la piedra deja «derribado» (1 asalto, salvación de FUE).

### 25.2 Elfo Marchito: Memoria larguísima, Savia marchita y Disparo certero

| Rasgo | Qué hace | Aplica el motor / narra el DM |
|---|---|---|
| Memoria larguísima | Ventaja en **Historia** y en pruebas de saber (Historia, Arcanos, Religión, Investigación, Naturaleza) cuando el motivo habla de recordar, lo antiguo, una leyenda, una crónica…; **una vez por arco** recibe la capa «erudito» de un tema sin tirada | **Motor:** `ventajaPruebaRacial` en `prueba`; `saber {accion: memoria, tema, quien}` (`saber.ts`) devuelve las capas pública + erudito + rumor como un «letrado» y anota `erudito_arco` (campo opcional) con la marca del arco (`cerrados.length` y nombre del último); al cerrarse un arco la marca cambia y vuelve a poder usarla. **DM:** si el tema merece una pista aunque no tenga capa erudito escrita. |
| Savia marchita | Resistencia al daño **necrótico** (mitad) | **Motor:** `perfilDePersonaje` (tipo canónico «necrótico»; no se suma a la de otra fuente: `aplicarDano` toma una sola mitad). |
| Disparo certero | **+1** a los ataques a distancia con arco y **ventaja** en el primer ataque a distancia de cada combate | **Motor:** `atacar {a_distancia: true, arma: «Arco…»}`; el +1 sale en el desglose y la ventaja se anota en `combate.certero` (por personaje; se borra con `terminar_combate`). La ventaja se gasta con el primer ataque a distancia aunque no sea con arco; el +1, solo con arco. |

**Medido** (`npx tsx tests/balance/elfo.ts --n 300`, Ogro, 4 asaltos, mismos atributos): daño de los dos aliados al Ogro, Elfo frente al Humano arquero: **+1,8 (nivel 3) · +0,8 (nivel 7) · +0,1 (nivel 11)** (dentro del ruido a partir del 7): el rasgo es pequeño a propósito; sin atenuar. La resistencia al necrótico no se mide en combate (depende del enemigo: no-muertos, Corte Pálida). **Propuestas a confirmar:** la marca de arco por `cerrados.length`; que la ventaja del primer disparo se gaste con cualquier ataque a distancia.

### 25.3 Cenizo: Corazón de brasa, Ojos de brasa, Chispa divina y Brasa interior ampliada

| Rasgo | Qué hace | Aplica el motor / narra el DM |
|---|---|---|
| Corazón de brasa | **Inmune al estado «quemado»** (además de resistir el fuego a la mitad) | **Motor:** `estadoPorDano` (cualquier fuente de estado por daño) y `condicion`/`aplicarCondicion` lo rechazan con aviso («Cenizo: Corazón de brasa»); el daño de fuego sigue a la mitad. |
| Ojos de brasa | Visión en la oscuridad **18 m**; el humo y la ceniza no lo ciegan | **Motor:** el clima de Velmora (`clima.ts`) **no modela el humo ni la ceniza como visión reducida** (solo texto), así que no hay condición que eximir: `aplicarCondicion` rechaza una ceguera o desventaja de vista «por humo» o «por ceniza» a un Cenizo. **DM:** describe la escena sabiendo que él ve (estado del DM, «rasgos de raza que decides y narras tú»). |
| Chispa divina | **Llama sagrada** escala: 1d8 radiante, **+1 dado en `nvl(5)`, `nvl(9)` y `nvl(13)`** (niveles reales 7, 11 y 15); con la salvación de **DES** fallada **por 5 o más o crítico**, **quemado** | **Motor:** `atacar {arma: «Llama sagrada»}` (ahora con `tipo_dano: radiante`: no lo frena la armadura, lo resisten los resistentes al radiante). **Mezcla con el estado del radiante («cegado»):** la Llama **no deja «cegado»** (control demasiado fuerte para un truco); solo «quemado», con `ESTADO_LLAMA` y `soloGrave`, **1 asalto** y **una sola prueba por víctima y combate** (atenuado, ver abajo). El CD es 8 + competencia + SAB. |
| Brasa interior ampliada | Una vez por descanso **corto** ADEMÁS de la larga, cauteriza la hemorragia de un aliado (o la suya) sin daño adicional | **Motor:** recurso «Brasa interior (corta)» (`recursos.ts`); `tratar_herida {metodo: cauterizar}` gasta primero el largo y, si no queda, el corto; con los dos gastados exige hierro candente. La ficha enseña los dos usos. |

**Cambio de escala a confirmar.** La Llama sagrada ya escalaba (+1 dado en los niveles 5, 11 y 17 *sin desplazar*). Con `nvl()` pasa a 7, 11 y 15: **retrasa el segundo dado (5 → 7) y adelanta el cuarto (17 → 15)**; el tercero no cambia (11).

**Medido** (`npx tsx tests/balance/cenizo.ts --n 300`, Ogro, 4 asaltos; el martial humano hace 2 golpes por acción de Atacar desde el nivel 4 con ballesta ligera 1d8+3; el Cenizo lanza una Llama; mismos atributos, SAB 16). Daño total de los dos aliados al Ogro, Cenizo frente al Humano:

| Nivel | 3 | 5 | 7 | 11 | 15 |
|---|---|---|---|---|---|
| Cenizo − Humano (Llama sagrada con la atenuación elegida) | −10,0 | −38,1 | −21,1 | −4,1 | **+16,2** |
| «Quemado» visto en algún asalto | 47 % | 53 % | 47 % | 60 % | 63 % |
| (Llama sin atenuar: quemado 3 asaltos en cada golpe, solo un dato de la primera medición) | 3d8-4d8 a 11/15 | | | | |

**Lectura.** Con una sola Llama por asalto el Cenizo rinde menos que un martial hasta el nivel 11 y pasa por delante solo en el 15 (+16: 4d8 = 18 frente a 2 × 7,5 = 15, más el quemado); sin atenuar el estado (quemado 3 asaltos en cada golpe) a 11/15 sumaba +27/+46 frente a un solo golpe, que es lo que se atenuó. Las bandas del simulador no cambian. **Propuestas a confirmar:** (a) Llama sin «cegado»; (b) quemado solo con fallo grave, 1 asalto y una sola prueba por víctima y combate; (c) el cambio de escala 5/11/17 → 7/11/15; (d) la Brasa gasta primero el uso largo.

### 25.4 Barbero-Cirujano: Cuidados de estado, Ungüentos, Cauterio y quemaduras y Frío de quirófano ralentizador

| Rasgo | Qué hace | Aplica el motor / narra el DM |
|---|---|---|
| Cuidados de estado | 1 por descanso corto, con una acción (desde `nvl(2)`, nivel real 4): limpia **UN** estado temporal de un aliado (`ESTADOS_TEMPORALES`: quemado, paralizado, ralentizado, envenenado, ensordecido, cegado, aturdido, corroído, debilitado) | **Motor:** `usar_recurso {recurso: «Cuidados de estado», objetivo, opcion?}` (`barbero.ts`): quita la condición y su registro (como la Esencia Clara), **sin asalto de inmunidad**; no toca maldiciones, enfermedades, heridas, agotamiento ni muerte; sin estado temporal no se gasta el uso. |
| Ungüentos | En un descanso prepara un ungüento: protección leve (−2 por golpe y ventaja en la salvación del estado, como una prenda de material) a un tipo (fuego, frío, eléctrico, ácido, veneno, necrótico) para **UN** aliado durante el combate siguiente; 1 por descanso corto, **2 desde `nvl(7)`** (nivel real 9) | **Motor:** `usar_recurso {recurso: «Ungüento», objetivo, opcion: tipo}`; campo opcional `unguento` en el aliado; `perfilDePersonaje` lo lee (no suma a una resistencia completa); se apaga con `terminar_combate` o con un descanso largo; no se prepara en combate. |
| Cauterio y quemaduras | **Ventaja y +2** en SUS salvaciones contra los estados «quemado» y «envenenado»; su **Brasa cauterizadora apaga el fuego** del objetivo | **Motor:** `estados.ts` (`salvar`: «ventaja: Cauterio y quemaduras, +2») y `lanzar_hechizo` (quita «quemado» de la condición y del registro). *Interpretación a confirmar:* «trata quemado y envenenado» se ha leído como protección propia (su salvación), no como bono al paciente. |
| Frío de quirófano ralentizador | 1 por descanso corto: un enemigo salva **CON** (CD 8 + competencia + su mejor atributo) o queda **ralentizado 2 asaltos** | **Motor:** `usar_recurso {recurso: «Frío de quirófano», objetivo}` con el estado «ralentizado» del sistema de estados (no se acumula; sin fallo grave). El hechizo sobre una herida sigue igual (`lanzar_hechizo`). |

**Rasgos automáticos frente a narrados.** Todo lo anterior lo aplica el motor (ficha: «Usos: …»; estado del DM, «rasgos que el motor aplica»); el DM solo decide a quién atiende y cuándo se prepara el ungüento (un descanso), y `consultar_reglas {tema: «clase», nombre: «Barbero-Cirujano»}` lo explica (no va en el prompt fijo: solo se añadió **una línea fija** a `REGLAS_BARBERO`, 67.260 → **67.465** caracteres; el detalle, `REGLAS_BARBERO_RONDA`, solo lo sirve `consultar_reglas`).

**Medido** (`npx tsx tests/balance/barbero.ts --n 300 --nivel 4,9`, motor real, Ogro con garrote o con un ataque de fuego 2d8+4, 4 asaltos):

| Fila | Daño al Ogro (n. 4 / 9) | Daño que recibe el grupo (n. 4 / 9) | Hugo quemado alguna vez |
|---|---|---|---|
| Referencia (garrote) | 39,7 / 44,2 | 40,1 / 42,4 | — |
| Frío de quirófano en el asalto 1 | 38,9 / 44,1 | 41,6 / 40,8 | — (el ralentizado apenas cambia el combate: dentro del ruido) |
| Ogro de fuego (referencia del ungüento) | 39,4 / 44,2 | 45,6 / 44,4 | 90 % / 89 % |
| …con ungüento contra fuego para Hugo | 38,7 / 43,7 | **36,6 / 36,2** (≈ −9 y −8) | 62 % / 62 % |
| …con Cuidados de estado en el asalto 2 | 39,0 / 43,8 | 43,3 / 45,5 | 90 % / 90 % |

**Lectura.** El Frío ralentizador es pequeño (el ralentizado de 2 asaltos no cambia el combate de forma medible); los Cuidados de estado valen lo que el estado limpiado (un asalto de «quemado», ≈ 2,5 PV; su valor es contra parálisis y ceguera, que el Ogro de la prueba no deja); el Ungüento es el más fuerte: ≈ −9 de daño recibido por combate (−20 %) contra un atacante de fuego y −28 puntos de «quemado», pero solo contra un tipo que se conozca de antemano. **Sin atenuar.** **Propuestas a confirmar:** el nivel de entrada (`nvl(2)` en los tres), la duración de 2 asaltos del ralentizado y la lectura de «Cauterio y quemaduras» como defensa propia.

### 25.5 Resumen de equilibrio (antes / después de cada buff)

| Buff | Antes | Después (medido) | Estado |
|---|---|---|---|
| Draconiano: desventaja contra magia | salvación de CD 13 con +2: 50 % de éxito | 25 % contra magia; sin cambio en lo demás | confirmado; curación mágica reducida: **propuesta a confirmar (no aplicada)** |
| Enano: runa de arma (+1d4, estado) | — | +9,9 a +11,7 de daño neto por combate frente al Ogro, niveles 7, 11 y 15 (era +10 a +19 sin atenuar) | **atenuado: propuesta a confirmar** |
| Enano: Ojo de minero | sin ventaja | ventaja en Percepción y Sigilo (suma ≈ +4,75 al d20 efectivo) | confirmado |
| Elfo: Disparo certero | — | +1,8 / +0,8 / +0,1 de daño en combates de 4 asaltos (niveles 3 / 7 / 11) | sin atenuar |
| Cenizo: Llama sagrada escalada | 1/2/3/4 d8 en los niveles 1 / 5 / 11 / 17 | 1/2/3/4 d8 en 1 / 7 / 11 / 15; frente a un martial: −10 / −38 / −21 / −4 / **+16** (niveles 3 / 5 / 7 / 11 / 15) | **atenuado (quemado: 1 asalto, fallo grave, una prueba por víctima): propuesta a confirmar** |
| Barbero: Ungüento | — | −9 de daño recibido por combate (−20 %) contra un atacante de fuego | sin atenuar |
| Barbero: Frío ralentizador, Cuidados de estado | — | dentro del ruido en el Ogro de la prueba | sin atenuar |
| Simulador (`simular.ts --n 40 --rapido`, razas en rotación) | tabla base | **idéntica** tras cada bloque (el Hechicero salta al Draconiano); bandas de color sin cambios | — |
| Prompt fijo | 67.260 | 67.465 (una línea fija en `REGLAS_BARBERO`; el resto, en estado, ayuda y `consultar_reglas`) | ≤ 67.600 |

## 26. Gusano de arena (monstruo nuevo de Zhal, peligro 4, VD 10; propuesta a confirmar)

Ficha: monstruo de las dunas **Gargantuano**, sin ojos (siente por vibraciones a 36 m, de día y de noche), CA 16, 14d20+42 PV (~189), 9 m y excavar 9 m, 2 ataques por asalto (Mordisco +10, 3d10+7 perforante con agarre; Cola barredora +10, 2d10+7 contundente), `escamas_naturales`. **Defensas como datos** (con su prosa coherente): inmune a la condición **cegado** y al veneno, resistencia al fuego, **vulnerable al trueno** (el ruido estruendoso lo desorienta). Habilidades: **Emboscada de arena** (sale de la arena, salvación de DES CD 17, 4d10 contundente y derribado; una vez por combate si estaba oculto), **Tragar** (reutiliza `src/tragado.ts` con `traga: { max 1, 3d6 ácido, umbral_dentro 20, umbral_asalto 40, CD de vómito 15, CD de escape 17 }`; **sin muerte instantánea**; vías de escape: daño desde dentro, presión de fuera, Atletismo/Acrobacias o la caída del gusano), **Cola barredora** (línea, DES CD 17, 3d10, derriba) y **Temblor** (FUE CD 17, derriba a quien está en pie). Botín propio: Dientes de gusano de arena (35 po), Placa de sílice (45) y Glándula de ácido (60), solo de su cuerpo y con región Califato.

Encuentro: plantilla `gusano_arena` (`exclusiva`, solo Zhal, peligro 4 = el de su criatura, 1 a la vez, peso 2, **de día y de noche**, emboscada desde la arena). Nunca sale en otra región (9 contextos × 1000 valores, dificultad mortal), no sale en los niveles 3-4 (tope 3) y sí desde el 5, y es esporádico (< 10 % de los encuentros de Zhal). Es una criatura **solo de Zhal**: «solo allí» lo da `exclusiva`, no hace falta una marca de región.

Calibración con `npx tsx tests/balance/simular.ts --criatura "Gusano de arena" --n-detalle 200 --detalle --niveles 1,5,7,9,13` (victorias; **sin habilidades**: no ve la Emboscada, el Tragar ni el Temblor, así que la dureza real es mayor):

| Criatura | N1 | N5 | N7 | N9 | N13 |
|---|---|---|---|---|---|
| **Gusano de arena** (P4, VD 10) | 0% | 30% | 75% | 100% | 100% |
| Hidra (P4, VD 10) | 0% | 10% | 47% | 94% | 100% |
| Golem de piedra (P4, VD 10) | 0% | 37% | 80% | 99% | 100% |
| Gigante de hueso (P4, VD 10) | 0% | 80% | 100% | 100% | 100% |
| Dragón joven de ceniza (P4, VD 11) | 0% | 66% | 98% | 100% | 100% |
| Apóstol (P4, VD 12) | 0% | 1% | 26% | 81% | 100% |

Lectura: encaja en su banda (peligro 4, VD 7-12; VD 10 como la Hidra, el Golem de piedra y el Gigante de hueso): a nivel 5 es 🟢 más duro que el Gigante y más fácil que la Hidra, y con sus habilidades (que el simulador no ve) queda a la altura de la Hidra. No hizo falta cambiar ninguna banda: la regla «el VD no baja al subir el peligro» y los rangos (0,5-1 · 2-3 · 5-7 · 7-12 · 14-24) siguen valiendo. Opciones si el dueño lo quiere distinto: subir a peligro 5 (entonces solo saldría desde el nivel 9) o bajar a peligro 3 (VD 7; pero entonces habría que quitarle 40 PV y un ataque).

**Celdas del simulador que cambian** (`--n 40 --rapido`, semilla 1): solo «1 criatura, peligro 4», porque la celda rota por las criaturas de peligro 4 y ahora hay una más (N1 0% → 3%, N5 70% → 57%, N7 100% → 95%; N9 y N13 iguales). El resto de la salida es idéntico.


## 27. Furia y armadura: CA base máxima 14 (propuesta a confirmar)

Regla del dueño: el bárbaro (en el motor, el Berserker de Ceniza) no usa protección de más de CA 14; si la usa, no puede entrar en furia. Se implementa como bloqueo de la Furia, no como prohibición de ponerse la armadura: bloquean la Cota de mallas (16) y la Armadura de placas (18); Cuero (11), Tachonado (12), Escamas (14) y Coraza (14) y el escudo no. Efecto de equilibrio: el Berserker no puede combinar CA de armadura pesada con resistencia física y +2 al daño; con Coraza (CA 14 + DES máx. 2 = 16 como mucho) sigue teniendo una opción de CA alta con furia. El simulador (`--n 40 --rapido`) no equipa armaduras pesadas al Berserker (lleva pieles, CA 14): resultado idéntico. Detalle en README 114.

## 27. Falsa hidra (monstruo nuevo de las Ciénagas y los ríos, peligro 3, VD 5; propuesta a confirmar)

Ficha: monstruo anfibio **Grande** (alias «Pseudohidra») que parece una Hidra y no lo es: CA 13, 8d10+24 PV (~68), 6 m, nadar 9 m y trepar 6 m (más lenta que la Hidra), pellejo grueso, **Cabezas (x4)** (+5, 1d6+3 perforante cada una; 3 a 5 cabezas según el ejemplar, el DM suma o resta una cabeza, un ataque y 10 PV). **Defensas como datos** (con su prosa coherente): resistencia al veneno y vulnerable al frío (sangre fría). Habilidades: **Presencia aterradora** (SAB CD 13 o asustado 1 minuto), **Constricción** (FUE CD 13, 2d6 contundente, agarrado FUE CD 13 para zafarse; recarga 5) y **Mordisco de cieno** (CON CD 13, 2d6 de veneno, mitad si supera, envenenado; el veneno suave, con el daño de veneno y el estado ya existentes; recarga 5). Rasgo de **Emboscada en el agua** (Percepción CD 14, ventaja en el primer ataque). **Sin lo sobrenatural de la Hidra**: no le vuelven a crecer las cabezas, no se cura sola, no tiene aliento ni magia, y el fuego y el ácido no cambian nada. Botín propio: Colmillo de falsa hidra (12 po), Piel de pantano (20) e Hiel de cabeza (15), solo de su cuerpo y con región Ciénagas (la Hidra verdadera da su colmillo de 25 po).

**Mecánica de cabezas (de verdad en el motor, `src/cabezas.ts`)**: `Criatura.cabezas {max 4, umbral 12}` y `EstadoJefe.cabezas` (las que le quedan). En `atacar`, un **crítico** a la criatura, o **12 o más de daño efectivo de un solo golpe apuntado a la cabeza** (`apuntar: "cabeza"`, −4 a atacar), le corta una cabeza: aviso «✂️ pierde una cabeza (quedan N de 4)», y `ataquesDeCriatura(def, cabezas)` baja un ataque por asalto **para siempre** (nunca más ataques que cabezas; con 0 ya no ataca). Nada las repone (sin regeneración) y el estado de la criatura las cuenta («2 de 4 cabezas»). La Hidra verdadera sigue como estaba (su regla de cabezas es prosa del DM y no usa este campo). Un solo golpe corta una sola cabeza.

**Aterradora sin subir el peligro**: nuevo indicador de ficha `Criatura.aterrador` (solo la Falsa hidra lo lleva). En `atacar` (`combate.ts`, nervios), `terrible = jefe || peligro ≥ 4 || aterrador`: quien la ataca suma la presión «rival terrible» (el recluta −2 con una presión, el veterano nada hasta la tercera…), salvo los de carácter con `sinTerror` (arrogante, temerario, fanático), que no se achantan. **Efectos colaterales evitados**: no cambia la XP (usa el peligro), ni el Flagelante (`flagelante.ts` mira `peligro >= 4`), ni el nivel de dureza o los topes de encuentro (siguen en peligro 3), ni el texto de las reglas del prompt fijo (que dice «jefe o peligro 4+»: se deja igual para no crecer; el prompt fijo sigue en 67.561 de 67.600). Lo demás es lore: cabezas que se mueven a la vez, el agua que se agita y siseos desde varias direcciones; la **Presencia aterradora** la resuelve el DM con `habilidad_criatura` al verla por primera vez (SAB CD 13 = 8 + competencia + CON de la criatura; quien la supera es inmune el resto del encuentro, quien no puede sentir miedo no tira).

Encuentros: plantilla `falsa_hidra` (`exclusiva`, solo Ciénagas, Hollín y ríos, peligro 3 = el de su criatura, 1 a la vez, peso 3, de día y de noche, con botín sugerido) y hallazgo `restos_hidra` (cráneos clavados en estacas que los aldeanos toman por la Hidra; peso 2, peligro 1). Al ser `exclusiva`, **las tablas de las demás regiones no cambian**; no sale en los niveles 1-2 (tope 2) y sí desde el 3, y no domina las Ciénagas (< 25 %). Ni los topes por nivel ni las tablas por peligro se tocan.

Calibración con `npx tsx tests/balance/simular.ts --criatura "<nombre>" --n-detalle 100 --detalle --niveles 1,3,5,7,9` (victorias; **sin habilidades**: no ve la Presencia, la Constricción ni el veneno, pero sí los nervios y la pérdida de cabezas por críticos):

| Criatura | N1 | N3 | N5 | N7 | N9 |
|---|---|---|---|---|---|
| **Falsa hidra** (P3, VD 5) | 39% | 98% | 100% | 100% | 100% |
| Basilisco (P3, VD 5) | 43% | 98% | 100% | 100% | 100% |
| Mantícora (P3, VD 5) | 95% | 100% | 100% | 100% | 100% |
| Troll de ciénaga (P3, VD 6) | 12% | 87% | 100% | 100% | 100% |
| Wyverno (P3, VD 6) | 53% | 100% | 100% | 100% | 100% |
| Gorgon (P3, VD 7) | 0% | 10% | 100% | 100% | 100% |
| Hidra (P4, VD 10) | 0% | 0% | 6% | 44% | 94% |

Lectura: VD 5 como el Basilisco y la Mantícora, por debajo del Troll (VD 6) y el Wyverno y muy por debajo de la Hidra (a nivel 5, 100 % contra 6 %: la mitad de PV, menos CA, menos daño y sin regeneración). Sin la aterradora, el nivel 1 era 47 % (37-39 % con ella: los nervios pesan a los reclutas). Opciones si el dueño la quiere distinta: subir a VD 6 (+10 PV y +1 al ataque) o hacer la Presencia automática en `atacar` en lugar de a mano.

**Celdas del simulador que cambian** (`--n 40 --rapido`, semilla 1): solo «1 criatura, peligro 3», porque la celda rota por las criaturas de peligro 3 y ahora hay una más (N1 35% → 38%, N5, N9 y N13 iguales; las acciones rechazadas pasan de r0 a r9/r1/r1/r2 porque el simulador sigue atacando cuatro veces cuando ya le han cortado cabezas, y el motor lo rechaza como debe). El resto de la salida es idéntico.

### 27 bis. El canto de la Falsa hidra (ampliación canon del dueño; diseño y números = propuesta a confirmar)

**Canon**: un canto sobrenatural que confunde y borra la memoria; quien lo oye no la percibe ni siente que existe aunque la tenga delante; si se come a alguien, quienes estaban bajo el canto olvidan que esa persona existió; solo calla para alimentarse o cazar en momentos clave (ahí entra el miedo y el horror); también vive bajo el suelo (subterráneos, alcantarillas); taparse los oídos, la sordera o alejarse devuelven la conciencia y la memoria. Con esto la criatura es **sobrenatural solo por su canto**: sigue sin regeneración, aliento ni más magia (la ficha ya no dice «reptil de pantano normal»; el origen secreto lo recoge).

**Qué expresa el motor (`src/canto.ts`, `Criatura.canto`)**
- **Canto de olvido** (habilidad, SAB CD 13 = 8 + competencia + CON, mágica; aura de 36 m): `habilidad_criatura` filtra a los objetivos (los sordos, quienes llevan los oídos tapados y quienes están a más de 36 m en el plano no tiran, con aviso) y, a quien falla, le pone la condición nueva **«bajo el canto»** (catálogo en `condiciones.ts`; **no** entra en `ESTADOS_TEMPORALES`, así que ni la Esencia Clara ni los Cuidados de estado la quitan). Efectos reales: `atacar` rechaza que quien está bajo el canto designe a la criatura, la Presencia aterradora no le afecta (no la percibe, no se asusta ni acumula presión) y el DM recibe el aviso de no mencionarla. Quien supera la salvación la percibe (el contraste es la tensión). Se resuelve al entrar en el alcance o al empezar el canto y de nuevo una vez por hora o escena (lo lleva el DM).
- **Devorar** (habilidad): solo contra quien ya no se resiste (0 PV, incapacitado, inconsciente, paralizado, tragado o muerto; si no, error) o un PNJ por nombre. Marca como muerto al PJ y registra `partida.olvidos {victima, por, quienes}` con los que estaban bajo el canto; el resultado avisa quién olvida y quién lo ha visto, y el estado del DM muestra la sección «EL CANTO» con «OLVIDADO: X: ya no existe para …; NO la menciones ni su relación con ellos».
- **Silencio del festín** (habilidad, recarga 6 = una vez por combate y con suerte otra): quita «bajo el canto» a todos, que ven lo que pasa y hacen salvación de SAB (CD 13) o quedan asustados 1 minuto (los de carácter sin terror —arrogante, temerario, fanático— con ventaja); anota quién despertó (`partida.canto.despertados`). Si luego vuelven a fallar el canto, `olvidos` guarda «lo vivido cuando calló» y el estado del DM lo dice. La presión de nervios de atacarla ya la da `aterrador`.
- **Recuperación**: `condicion quitar «bajo el canto»` (devuelve conciencia y memoria: borra sus `olvidos` y avisa «narra el horror de recordar»); aplicar «ensordecido» u «oídos tapados» (condición nueva) a quien está bajo el canto da una salvación **con ventaja** inmediata; al empezar cada asalto (`siguiente_asalto`) quien ya no oye vuelve a intentarlo con ventaja; alejarse y romper el canto los lleva el DM con `condicion`.
- **Tapones de cera** (`tesoro.ts`, herramienta, 1 po, cantidad 1-2, región Aldenmar/Ciénagas/mar; salen en tiendas y hallazgos): **decisión** (a confirmar): puestos (condición «oídos tapados») el portador es **inmune** al canto (no oye); no «ventaja»: o se oye o no. Tapar los oídos de quien ya está bajo el canto le da la salvación con ventaja.
- **Hábitat bajo el suelo**: `Plantilla.subterraneo` + `enSubterraneo` (región o lugar con alcantarilla, cloaca, sótano, bodega, mina, catacumba, cripta, cueva, caverna, túnel o galería; o lugar de tipo cueva o mazmorra) y la plantilla `falsa_hidra_subsuelo` (peligro 3, peso 1, de día y de noche, sin región, solo bajo el suelo; nunca en tierra abierta, topes por nivel intactos). Las Ciénagas y los ríos siguen con `falsa_hidra`.

**Peligro/VD**: se queda en **peligro 3, VD 5**: el combate directo no cambia (el simulador, que no ve habilidades, da las mismas cifras; la única celda que se mueve es «1 criatura, peligro 3», como ya figura arriba). **El canto no lo mide el simulador**: es un efecto de utilidad y horror (a ~50 % de fallos con SAB sin competencia contra CD 13, medio grupo no puede ni atacarla durante la pelea, y un grupo sin tapones ni sordos puede perder a un compañero sin saberlo). Si en mesa resulta demasiado fuerte para peligro 3, **opción**: subirla a peligro 4 (VD 6-7; entonces solo saldría desde el nivel 5 y los nervios ya contarían sin `aterrador`), o bajar la CD a 12.

Pruebas: `t-canto` (condición no limpiable por vial ni cuidados, salvación al oír, sordera, oídos tapados y distancia, veto de designar, olvido al devorar, recuperación y memoria restituida, silencio del festín y terror con sinTerror, olvido de lo vivido, aviso y estado del DM, tapones, filtro subterráneo en 5 contextos × 1000 valores y por lugar, prompt fijo ≤ 67.600 sin el canto).

## 28. Miedo y nervios: más miedo real y personalidades equilibradas (propuesta a confirmar; el usuario dijo «Sí a todo»)

**Punto de partida (simulador `--miedo`, semilla 1, 300 combates por nivel, encuentros del sorteo real sin jefes y a cualquier hora)**: «miedo real» (algún PJ con nervios por una causa de miedo) en el **6 %** de los combates de media (niveles 1-13); **0 % en los niveles 1-2** y ~10 % en los 3-4, porque solo un jefe, un peligro 4+ o la Falsa hidra cuentan como «rival terrible» y el tope de peligro del sorteo es 2 hasta el nivel 2 y 3 hasta el 4. Meta: ≈25 %. Se mide con `npx tsx tests/balance/simular.ts --miedo --n-miedo 300 --niveles-miedo 1,2,3,4,5,6,7,8,9,11,13` (el simulador no cambia ninguna regla: solo cuenta las causas que el motor escribe en «nervios −N (…)»).

### 28.1 La Obstinación del Humano ante cualquier miedo (corrección)
`usarHabilidad` (`bestiario.ts`) pasaba a `salvacion` solo el nombre y la descripción de la habilidad como «contra qué», así que las ventajas raciales (Obstinación contra el miedo, Elfo contra hechizos, Enano contra veneno) solo saltaban si la prosa nombraba el miedo (la Falsa hidra: «Presencia aterradora»). Ahora el texto incluye también la **condición** que impone la habilidad: el Aullido de hambruna del Wendigo («hiela hasta el hueso» → `asustado 1 minuto`) ya da la ventaja al Humano del Faro. Prueba: `t-miedo`.

### 28.2 El carácter ante «asustado» (`src/personalidades.ts`)
La tabla de personalidades sale de `combate.ts` a un módulo sin dependencias (`combate.ts` la reexporta) para que `salvacion` (`reglas.ts`) la lea. Campo nuevo `miedo?: 1 | −1` (salvación contra miedo, asustado, terror, pánico o intimidación: **ventaja** o **desventaja**); `sinTerror` implica ventaja. Hoy: **ventaja** arrogante, temerario y fanático (`sinTerror`) y **sereno** (`miedo: 1`); **desventaja** cobarde (`miedo: −1`); ventaja y desventaja a la vez se anulan (como en 5e). El texto de la tirada lo dice («(ventaja: carácter sereno)»). Afecta a toda salvación de PJ cuyo «contra qué» (la condición de la habilidad, el motivo de `prueba`) nombre el miedo; el Silencio del festín conserva su texto propio. Prueba: `t-miedo` §2.

### 28.3 La marca `aterrador` generalizada (`Criatura.aterrador?: boolean | 1 | 2`)
- **1** (o `true`, como la Falsa hidra): cuenta como «rival terrible» para los nervios del PJ (una presión), como un jefe o un peligro 4+. Solo cambia algo en las de **peligro 3 o menos**; en una de peligro 4+ es solo la marca.
- **2**: además suma **«horror»** (una presión más): el miedo es su arma principal. Quien no se achanta (`sinTerror`: arrogante, temerario, fanático) no sufre ninguna de las dos.
- Asignación: **1** Gorgon (alias Gorgona), Basilisco y Mantícora (peligro 3: pasan a ser «terribles»), Gusano de arena (peligro 4: ya lo era; solo marca) y la Falsa hidra (`true`); **2** Banshee del Velo, Wendigo, Dragón joven de ceniza, Bakunawa y Kharoth. No toca la XP, el peligro, el VD ni el Flagelante (que miran el peligro). La ficha que ve el DM lo dice («Terror (lo aplica el programa en atacar)…»).
- **El miedo ya escrito en prosa pasa a datos** (habilidades con `presencia: true`, que el DM usa con `habilidad_criatura` al verla por primera vez; no cuentan para la CD de los estados por daño de la criatura, que no cambia): **Presencia terrible** del Dragón joven (SAB CD 16, asustado 1 minuto) y de Kharoth (CD 21), y **Rugido de la luna** de la Bakunawa (acción legendaria, SAB CD 19, asustado hasta el final de su siguiente turno). La Falsa hidra ya la tenía y se marca igual. En el código no había miedo escrito a mano para esas criaturas: solo la prosa de sus rasgos, que se conserva.
- **Efecto en el simulador `--miedo`** (mismos 300 combates por nivel): miedo real de 0-10 % → 24 % (nivel 3), 23 % (4), 31 % (5), 37 % (6), 8-9 % (7-8; el veterano solo nota nervios con tres presiones) y media de las 11 filas 6 % → **13 %**; niveles 1-2 siguen en 0 %. Las victorias del simulador no se mueven (el simulador no ve habilidades y las criaturas no sufren nervios).
- Pruebas que cambian: los golpes con dados fijos contra Bakunawa (`t-datos-bestiario`, `t-resistencias`) suben el d20 de 15 a 17 (el «horror» resta un punto más a un curtido); `t-bestiario` ya no exige que la Falsa hidra sea la única marcada y el Gorgon deja de ser el ejemplo de «no terrible» (ahora el Ogro).

### 28.4 Nuevas fuentes de presión de miedo en niveles bajos (`presionesDeSituacion`, `atacar {oscuridad, presion_extra}`)
Todo el miedo salía del «rival terrible»; el tope de peligro del sorteo (2 hasta el nivel 2, 3 hasta el 4) lo dejaba en **0 %** en los niveles 1-2. Tres presiones de la **situación** (solo a **PJ en combate**: las criaturas nunca sufren nervios; solo a **recluta y curtido**: el veterano y la leyenda apenas notan nervios) y un parámetro del DM:
- **Inferioridad numérica**: los rivales vivos superan a los PJ en pie por 2 o más **y** por la mitad (4 PJ: desde 7 rivales; 2 PJ: desde 4; 1 PJ: desde 3). Se recalcula en cada ataque (si caen PJ, crece).
- **Aliado caído**: al menos la mitad del grupo está a 0 PV, inconsciente o muerto en este combate (4 PJ: 2 caídos; 2 PJ: 1).
- **Oscuridad**: de noche (con calendario, la «noche cerrada» de su región y estación; sin él, de 21:00 a 05:00 del reloj), sin visión en la oscuridad (`visionEnOscuridad`: Elfo, Enano, Degollador…) y sin que nadie en pie lleve una antorcha, linterna, farol, lámpara o vela. `atacar {oscuridad: false}` (hay hoguera) la quita; `{oscuridad: true}` la pone de día (una cueva sin luz).
- **`atacar {presion_extra: 1 | 2}`**: el DM suma 1 o 2 presiones de miedo a un PJ por lo que ve (una escena de horror, algo devastador). Vale para cualquier veteranía (la tabla de nervios ya las suaviza); no para un PJ de carácter sin terror.
- **Quien no se achanta** (`sinTerror`: arrogante, temerario, fanático) no sufre ninguna: ni el rival terrible, ni el horror, ni estas. Las presiones siguen sumando hasta un máximo de 4 como antes; actuar antes que el rival quita «golpea después».
- **Calibración** (la primera versión de «aliado caído» con un solo caído y la oscuridad por reloj sin mirar la luz dejaban el miedo real en 41-55 %: se subieron los umbrales y se añadió la antorcha): el simulador lo ve así (`--miedo`, 300 combates por nivel, la mitad de los grupos con antorcha, hora al azar, sin jefes).

| Nivel | miedo real antes | después |
|---|---|---|
| 1 | 0 % | 56 % |
| 2 | 0 % | 44 % |
| 3 | 10 % | 49 % |
| 4 | 9 % | 40 % |
| 5 | 16 % | 44 % |
| 6 | 23 % | 44 % |
| 7 | 3 % | 7 % |
| 8 | 3 % | 8 % |
| 9 | 2 % | 5 % |
| 11 | 1 % | 5 % |
| 13 | 0 % | 0 % |
| **media de los 11 niveles** | **6 %** | **27 %** |

Los niveles 1-2 son altos porque en el simulador los PJ caen a 0 PV sin que nadie los levante ni estabilice (77 % de los combates del nivel 1 tienen un PJ en el suelo antes de que acabe): es un techo, no lo que se espera en mesa. Victorias de la tabla principal (`--n 100`, niveles 1-5 y 9, sin oscuridad porque el simulador arranca a las 08:00): ninguna celda se mueve más de 5 puntos; las que cambian son las de peligro 3-5 por la marca `aterrador` (§28.3) y por «aliado caído»/«inferioridad»: «1 criatura, peligro 3» nivel 1: 32 % → 30 %, nivel 2: 52 % → 49 %, nivel 3: 80 % → 78 %; «1 criatura, peligro 4» nivel 5: 66 % → 61 %; «1 criatura, peligro 5» nivel 5: 47 % → 45 %; «3 criaturas, peligro 1-2» nivel 3: 94 % → 92 %; «1 jefe» nivel 5: 39 % → 36 %.

### 28.5 Rebalanceo de las personalidades (`src/personalidades.ts`, `simular.ts --personalidades`)

**Método.** Cada rasgo se pone en los cuatro PJ y se compara con «ninguna» con los mismos dados y encuentros (n=400, semilla 1; recluta n1 y n2, curtido n4, veterano n8). La puntuación es el Δ de victorias y de PV medio en los cuatro tramos. Antes había cuatro pares estrictamente dominados: confiado < impulsivo, cobarde < paranoico (novato), temerario < fanático y arrogante < fanático; ahora hay cero (prueba en `t-miedo` §6).

**Cambios.**
- La presión de carácter (`presion` ±1) solo cuenta si ya hay presión de miedo: el carácter tenso no inventa miedo y el sereno/confiado solo quitan lo que haya. Con `presion` plana valía +3,5/-3,0 puntos en recluta y desequilibraba todo.
- Campos nuevos: `miedo` (+1 ventaja / -1 desventaja ante «asustado») y `torpezaDespues` (torpezas extra si golpea después; temerario: 2).
- Personalidades nuevas: valiente (miedo +1, +1 detección, +1 iniciativa) y supersticioso (miedo -1, +3 detección, +1 iniciativa).
- Ajustes de detección, lectura e iniciativa: arrogante -4/-3/+1, confiado -3/-2/+1, impulsivo lectura -1, temerario -4/-2/+1, fanático -3/-3/0.

**Cifras (Δ victorias medio / Δ PV medio, en puntos).** arrogante +1,4/+0,9 · confiado +1,3/+0,8 · impulsivo +0,3/+1,0 · temerario +1,4/+0,8 · prudente +0,4/-0,3 · calculador +0,4/-0,3 · paranoico -0,9/-0,2 · sereno +1,0/+0,1 · cobarde 0,0/+0,7 · fanático +1,4/+0,7 · valiente -0,3/+0,1 · supersticioso -0,3/+0,1. Rango total -0,9..+1,4: ninguna domina ni queda inútil. El efecto de `torpezaDespues` es poco sensible (temerario n=1000: Δvic 2,8/2,4/1,8 con 2/4/6), así que se deja en 2. El paranoico queda algo bajo a propósito (su coste es la tensión).

## 29. Ataque furtivo y armadura: solo ligera (propuesta a confirmar)

Petición del dueño: el pícaro (en el motor, el Degollador) no usa armadura pesada ni media, solo ligera. Se implementa como el Bárbaro (§27): no se prohíbe ponérsela, se pierde el rasgo clave (ataque furtivo y Estudiar a la presa). Ligeras: Armadura de cuero (11) y Cuero tachonado (12); medias: Escamas y Coraza (14); pesadas: Cota de mallas (16) y Placas (18). Efecto de equilibrio: el Degollador, d8 con CA de cuero (11 + DES, 14-15 con DES 16-18), no puede combinar CA media/pesada con furtivo; hoy nunca la llevaba (equipo inicial y simulador: cuero), así que la partida normal no cambia. El simulador (`--n 40 --rapido`) da el mismo resultado. Detalle en README 119.

## 30. Cantor de Pira (bardo), fases 1 y 2 (propuesta a confirmar)

Clase nueva: d8, CAR y DES, salvaciones DES/CAR, +1 CAR de clase al crear (tope de CAR 22), armadura ligera, espada corta, dagas y honda. El Draconiano no puede ser Cantor (formulario y herramienta). Instrumentos solo narrativos (6, uno inicial y hasta 3). Pericias: 2 elegidas más Aprendiz de mucho (media competencia en el resto). Todo es oficio, no magia: sin tributo ni Ceniza. Código en `src/bardo_base.ts` y `src/bardo.ts`; prompt del DM 67.465 (tope 67.600; con un Cantor en el grupo la regla completa sube el prompt a 49.866, tope 49.880 del típico).

**Fase 1.** Inspiración (acción adicional, descanso largo; `max(2, mod CAR)` usos, +1 en 7/11/15; dado d6/d8/d10/d12 en los niveles 1/7/11/15; un dado por aliado que oiga, a 18 m, 36 desde el 11). Canto (acción adicional, descanso corto: 2 usos, 3 desde el 4, 4 desde el 11). Himno de pira (opcion `himno`, solo en combate, máx. 10 asaltos): una presión de miedo menos en los nervios (no se suma a sereno ni confiado; no afecta a quien no teme ni quita «golpea después» o «malherido») y ventaja en salvaciones contra el miedo. Oído entrenado: ventaja contra voces y cantos.

**Fase 2.**
- **Inspiración automática** (`inspiracionAlFallar`, llamada desde `salvacion()`, la prueba de habilidad y `atacar`): si el aliado falla por un margen que el dado puede cubrir (nunca con 1 natural en un ataque; en pruebas y salvaciones, desde el §35, sí), el motor tira el dado, lo suma y lo gasta aunque no baste; si el margen es mayor, se conserva. Topes: **una por asalto y dos por combate** entre todo el grupo (`combate.inspiracion`), no a sí mismo, nunca a salvaciones de muerte, ni a daño ni CA, un dado por aliado y sin acumular entre cantores. Un fallo o un roce (veteranía) se convierte en impacto; una torpeza no.
- **Contracanto** (Canto, opcion `contracanto`, desde el nivel 4): quita asustado y hechizado a 1 aliado que oye (2 desde el 7, 3 desde el 9); a quien está bajo el canto de la Falsa hidra le da su salvación con ventaja (`intentarRecuperar`), que formaliza «romper el canto». No se gasta si nadie lo sufre.
- **Disonancia** (Canto, opcion `disonancia`, desde el 4): 1 enemigo a 9 m (2 desde el 7), SAB contra 8 + competencia + CAR o asustado hasta el final de su siguiente turno; como el Pulso de la Orca: sin daño, no encadena, respeta las inmunidades.
- **Canción de descanso** (automática en `descanso {tipo: corto}` si un Cantor del grupo, vivo, con voz y de nivel 4+, descansa con ellos): cada aliado que oye recupera un dado (d6; d8 desde el 11; d10 desde el 15) **más el modificador de CAR del Cantor (mínimo +0)**, sin pasar de la mitad de sus PV máximos efectivos; una vez por aliado y descanso corto y máx. 2 entre descansos largos; no cierra heridas, no levanta a quien está a 0 PV; el propio Cantor no se cura; dos Cantores no acumulan. El descanso largo sigue sin curar PV.

**Medido** (motor real, mismas semillas y dados entre columnas; `simular.ts --bardo` y `tests/balance/bardo.ts`):
- *Victorias del grupo* (`npx tsx tests/balance/simular.ts --bardo --n-bardo 2000`, sorteo real sin jefes, veteranía curtido; el Cantor sustituye al último PJ de la composición; ruido de una celda con n=2000 ≈ ±2,2 puntos). Δ de victorias frente al grupo sin Cantor, media de niveles 1-5 y 7-13: Cantor sin apoyo −2,8 / −0,9; solo Himno −2,9 / −0,8; solo Inspiración −2,2 / −0,8; paquete completo (Himno, Inspiración, Contracanto, Disonancia) −2,6 / −0,7. Con veteranía recluta (niveles 1-5): sin apoyo −3,4; Himno −2,5; Inspiración −2,4; completo −2,7. El Cantor, como luchador, es algo peor que la clase que sustituye, y el apoyo le devuelve entre 0 y 1 punto: **muy por debajo del rango objetivo (≤ +4 en 1-5, ≤ +3 en 7-13), sin dominancia**. Ninguna celda supera 0 por encima del ruido.
- *Techo del Himno* (prueba A: `--personalidades --solo sereno --ajuste "sereno:deteccion=0,iniciativa=0,lectura=0" --n-pers 1500`): quitar una presión de miedo a los cuatro PJ de todos los combates vale **+1,0 puntos de victorias y +0,6 de PV** de media (recluta nivel 1: +3; nivel 2: +1; curtido n4 y veterano n8: 0). Con un solo Cantor el Himno cubre a todos, así que 1 punto es su techo (rango ≤ +2). Frecuencia del miedo (prueba B, `--miedo --n-miedo 300`): miedo real en el 28 % de los combates de la media de niveles (56 % en el nivel 1, 40-49 % en 2-6, 0-8 % del 7 al 13), que es donde el Himno sirve.
- *Inspiración y Himno en un combate fijo* (`npx tsx tests/balance/bardo.ts --n 600 --solo c`: 4 asaltos contra un Ogro de CA 15 + 1 cada 4 niveles): Inspiración cada asalto (el motor la corta a 2 por combate) +9 a +16 % de daño al Ogro (niveles 1-15) y daño recibido ≈ 0 %; Himno con una presión de miedo: devuelve exactamente el −16 % (nivel 1) a −10 % (nivel 15) de daño que causa ese miedo, sin cambiar el daño recibido.
- *Economía de PV* (`bardo.ts --solo e`, tres combates con descanso corto entre cada uno, 400 días): la Canción de descanso (dado + CAR del Cantor, decisión del dueño; CAR 16 en la prueba, +3) recupera de media **4,1 PV por día en el nivel 4 (6,7 % de lo perdido), 2,5 en el 7 (3,1 %), 1,3 en el 11 (1,1 %) y 0,8 en el 15 (0,6 %)** (antes, con el dado a secas: 2,4 / 1,5 / 0,8 / 0,6, es decir 4,0 / 1,8 / 0,7 / 0,4 %): muy por debajo del tope de diseño (≤ 20 % de los PV perdidos por día en niveles 4-6). El tope de «mitad de los PV máximos» la deja en recobrar el aliento. No cambia el % de grupos que llegan en pie al tercer combate (96-100 %).
- *Victorias con la Canción de descanso nueva* (`simular.ts --bardo --n-bardo 2000`, misma semilla): **idénticas** a las de arriba (la Canción solo actúa en descansos, que el simulador no usa): Δ medio frente a sin Cantor, niveles 1-5 / 7-13: sin apoyo −2,8 / −0,9; Himno −2,9 / −0,8; Inspiración −2,2 / −0,8; paquete completo −2,6 / −0,7 (ruido ±2,2); dentro del rango objetivo (≤ +4 y ≤ +3).
- *Pruebas de habilidad* (`bardo.ts --solo f`, cálculo exacto con CAR 18): a nivel 1, la Pericia en Persuasión pasa del 60 % al 80 % contra CD 13 y del 35 % al 55 % contra CD 18; el Aprendiz de mucho suma +1 (niveles 1-8), +2 (9-16), la mitad de la competencia, y deja una habilidad sin competencia 5-10 puntos por debajo de la competente; a nivel 15 con Pericia (+14) el 95 % de las pruebas hasta CD 15 sale, y solo CD 18 o más siguen siendo inciertas (85 %, 75 %, 50 % a CD 18, 20 y 25).

**Limitaciones.** El simulador de victorias no usa curación, descansos ni objetos, así que la Canción de descanso solo se mide en `bardo.ts`; las pruebas sociales (Persuasión) no entran en combate. La Disonancia y el Contracanto solo se miden dentro del paquete completo: sin asustados ni objetivos útiles en el sorteo real, apenas se usan (el 0,1-0,3 de diferencia de «todo» frente a «Inspiración»).

**Fase 3 (hecha):** Secretos mágicos, capa social y `docs/BARDO.md`: ver §32.

## 31. Arreglos del motor y notas del simulador (ronda de optimización de uso)

**31.1 PNJ aliados y nervios por inferioridad (`presionesDeSituacion`, `src/combate.ts`).** Un PNJ con `aliado: true` entraba en el recuento como RIVAL: un recluta contra 2 lobos, sin ayuda, no tenía nervios; al añadirle un guardia aliado pasaba a «inferioridad numérica» (−2). Ahora el recuento (`delGrupo`) cuenta a los PNJ aliados **a favor** (en pie, junto a los PJ activos) y, si caen a 0 PV, como **aliado caído**, igual que un PJ caído; un PNJ sin `aliado: true` sigue siendo rival. Revisados todos los casos de la función: inferioridad numérica (rivales ≥ aliados + 2 y la mitad más), aliado caído (la mitad del grupo o más en el suelo) y oscuridad (no depende del recuento). Pruebas en `t-miedo` §5 (+7): 1 PJ + 1 aliado contra 2; 1 PJ + 2 aliados contra 3; 1 PJ + 1 aliado contra 4 (sí hay inferioridad); un PNJ sin la marca sigue siendo rival; aliado a 0 PV = caído y no suma a favor; 2 PJ (uno caído) + 2 aliados no llegan a la mitad. Sin esas pruebas el motor anterior falla 5 de ellas. El simulador (`simular.ts`) no usa PNJ aliados: su salida no cambia. Observación sin tocar: `ladoDe` (Muralla de cuervos, Filo del Cuervo, Cazador de manada) sigue tratando a un PNJ aliado como «otros»; no es una presión de miedo y queda para otra ronda.

**31.2 Rechazos de la Falsa hidra y combates de nivel 1-2 sin final: son artefactos del simulador, el motor está bien.**
- *«Falsa hidra ya ha actuado este asalto (# de # ataques)»* (2.395 en `--bardo --n-bardo 2000`; 15 en `--n 40 --rapido`). `parsearAtaque` fija una vez las veces del «(xN)» de la ficha (3 cabezas) y `turnoCriatura` repite ese número cada asalto; el motor, en cambio, descuenta un ataque por cada cabeza cortada (`ataquesDeCriatura(def, cabezas)`, `src/cabezas.ts`: «un ataque menos por asalto para siempre»). Cuando un PJ le corta una cabeza, el simulador sigue pidiendo 3 ataques y el motor rechaza justo los que sobran («2 de 2», «3 de 3»); el simulador se detiene en el primer rechazo, así que no hay efecto en el resultado, solo en la columna «r». No se toca el motor ni el simulador (la tabla base debe quedar idéntica); si se quisiera limpiar, bastaría con leer `cabezasVivas(j)` en `turnoCriatura`.
- *«El combate no termina en 20 asaltos»* en niveles 1-3 (6 celdas con `--n 400 --niveles 1,2,3`; 1 con `--n 40`). Rastreados con `BALANCE_TRACE`: todos son duelos largos de la **Gárgola** (resistente a cortante y perforante no mágicos, CA 15, 54-76 PV) contra PJ sin armas mágicas ni conjuros, a lo que se añaden las limitaciones documentadas arriba (un PJ a 0 PV queda fuera: no se levanta, no hay salvaciones de muerte ni curación) y el tope `MAX_ASALTOS = 20`; además un Hombre pez con 6/34 PV y un Hombre lagarto con 5/28 PV que se llevan 20 asaltos de falladas con CA 18, y Ysolde (jefe de 220 PV) contra el nivel 3. Ni hay ataques rechazados que los bloqueen, ni condiciones que no caduquen, ni PV imposibles. Se dejan como están: un grupo de nivel 1 sin daño mágico contra una Gárgola es un empate justo, y el simulador lo marca como anomalía a propósito.

**31.3 Disonancia del Cantor y la inmunidad.** La Disonancia no hace daño: llama a `estadoPorDano` con el tipo «psíquico» solo como etiqueta. Comprobado (prueba nueva `t-bardo` §13): con `efecto` no se consulta la resistencia ni la inmunidad al daño, y la única inmunidad que la frena es la de la condición («inmune a la condición asustado»). Una criatura inmune al daño psíquico pero no al miedo se asusta si falla la salvación; una inmune a «asustado» no, aunque la falle. El motor ya hacía esto: solo se añadió el comentario en `src/bardo.ts` y la prueba.

**31.4 Canción de descanso del Cantor con CAR (decisión del dueño).** Ver §30: dado de recuperación (d6/d8/d10) más el mod. de CAR del Cantor (mínimo +0), con el tope del 50 % de los PV máximos efectivos, una vez por aliado y descanso corto, máx. 2 hasta el descanso largo, sin cerrar heridas ni levantar a quien está a 0 PV; el propio Cantor no se cura. Economía de PV (prueba E, n=400): 4,1 / 2,5 / 1,3 / 0,8 PV por día en los niveles 4 / 7 / 11 / 15 (antes 2,4 / 1,5 / 0,8 / 0,6); el paquete completo con `--bardo --n-bardo 2000` queda idéntico (−2,6 en niveles 1-5 y −0,7 en 7-13). El prompt fijo con todas las clases en mesa pasó de 67.530 a 67.547 (la línea del Cantor).

## 32. Cantor de Pira, fase 3: Secretos mágicos y capa social (decisión del dueño, «Sí a las recomendaciones»; cifras a confirmar)

Cierra lo que §30 dejó pendiente. Diseño completo en `docs/BARDO.md` §3-§4; código en `src/bardo_base.ts` (lista, cupo, peldaños, CD), `src/bardo.ts` (`moverActitud`), `src/magia.ts` (`lanzar` solo deja lanzar lo aprendido) y `src/herramientas.ts` (`modificar_personaje` valida los secretos).

**Secretos mágicos (opción A del diseño).** Lista cerrada de 12 hechizos del catálogo de `magia.ts` sin daño ni sombra ni necromancia, de círculo ≤ 2 y tomados de otras clases: Aliento tibio, Resguardo, Presentir, Luz y Susurro (trucos); Piel de hierro, Leer el rastro, Ojo de bruja y Encantar (círculo 1); Escudo de sal, Ilusión mayor y Hablar con los muertos (círculo 2). **Sin «Cerrar la carne»** y **con «Aliento tibio»** (ya existía como truco de curación breve: estabiliza o devuelve 1d4 PV; no se ha definido nada nuevo). Cupo 2 / 4 / 6 en los niveles 7 / 11 / 15; adepto desde el 7 (círculo ≤ 2, +2 al lanzar), CAR como atributo mágico, tributo normal; no aprende de más ni lanza improvisados. Medido (`tests/balance/bardo.ts --solo g`, cálculo exacto): lanzar un círculo 1 sale el 75-85 % y uno de círculo 2 el 65-75 % (CAR 18-22), frente al 90-95 % de un Hechicero maestro con INT 18 en círculo 2; el tributo medio por lanzamiento es ≈ 1,05 (círculo 1) y ≈ 2 (círculo 2). Es utilidad y apoyo (protección, rastreo, charla, un truco de curación), no daño: **el simulador de victorias no puede cambiar**.

**Capa social.** Actitud de un PNJ en cinco peldaños; `usar_recurso {recurso: «Canto», opcion: «actitud» | «arenga», objetivo}` cuesta un Canto, tira Persuasión (actitud) o Interpretación con CD +2 (arenga) y mueve **un** peldaño: sube si sale (CD para subir: hostil 18, receloso 15, neutral 13, amistoso 16), baja si falla por 5 o más. Una vez por PNJ y día; fuera de combate; la arenga a un PNJ aliado del combate da un solo dado de Inspiración al grupo (sin daño); una arenga que sale por 5 o más ofrece una hazaña por el canto, una por arco. Medido (`bardo.ts --solo h`, cálculo exacto, CAR 18): con Pericia en Persuasión sube un peldaño el 55-80 % de las veces a nivel 1 (hostil 55 %, receloso 70 %, neutral 80 %, amistoso 65 %), 65-90 % a nivel 7 y 85-95 % a nivel 15; la arenga (Interpretación sin Pericia, CD +2) el 35-60 % a nivel 1. Días esperados por la cadena de peldaños (un intento por PNJ y día, con las bajadas): de hostil a amistoso 4,8 días a nivel 1, 3,9 a nivel 7 y 3,3 a nivel 15 con actitud (9,5 / 7,7 / 5,5 con arenga); de neutral a devoto 3,1 / 2,5 / 2,1 con actitud. Es un freno suficiente (un intento diario y un Canto cada vez) y la actitud no manda sobre el PNJ: el DM lo interpreta desde su `quiere`.

**Simulador.** Tabla base (`simular.ts --n 40 --rapido`, semilla 1) **idéntica** al commit anterior (se comparó salida contra salida: solo cambia el tiempo). Tabla del Cantor (`simular.ts --bardo --n-bardo 2000 --niveles-bardo 1,2,3,4,5,7,9,11,13`) **idéntica** también: Δ de victorias frente al grupo sin Cantor para el paquete completo −2,6 en niveles 1-5 y −0,7 en 7-13 (ruido ±2,2); muy por debajo del rango objetivo (≤ +4 y ≤ +3), sin dominancia. Ni los Secretos ni la capa social entran en el simulador (nadie lanza hechizos ni habla en él); la medición exacta está en `bardo.ts` G y H.

**Prompt.** El prompt fijo (`sistemaWeb()`) **no cambia: 58.933 caracteres antes y después** (tope 67.600); el texto nuevo va solo en `REGLAS_CANTOR`, que llega al prompt con un Cantor en la mesa (42.034 → 43.936; todas las clases en mesa 58.512 → 60.414) y a `consultar_reglas {tema: «clase», nombre: «Cantor de Pira»}` (3.921 → 5.823). No hay herramientas nuevas (88). El Cantor no entra en `MAGIA_CLASE` precisamente para no meter su lista en la regla de magia del prompt fijo.

**Riesgos y retrocesos.** Si los Secretos resultaran demasiado, bajar el cupo a 1 / 2 / 3 (`secretosMax`); si la actitud se moviera demasiado, la CD +2 en todos los peldaños o un intento por PNJ y descanso largo (`Pnj.cantada`).

## 33. Flagelante: Runas de Haema y Cestos de sangre (propuesta a confirmar)

**Qué entra.** Ocho runas-tatuaje (casillas 1/2/3/4 a los niveles 1/5/9/13, sin coste) y los Cestos de sangre (acción adicional, +ataque/+daño, hemorragia y cura). Tablas finales en `docs/FLAGELANTE.md`. La interpretación de los cestos es propia.

**Medición** (`simular.ts --flagelante --n 800`, semilla 1, build «aguante»: Corazón en torso, Estigma del dolor en cabeza, Mano en brazo, Paso en pierna; % de PJ caídos / PV restantes / daño por combate). «Antes» = base.

| Nivel | Base (antes) | Solo runas | Solo cestos | Ambos (después) | Caballero | Mercenario | Berserker |
|---|---|---|---|---|---|---|---|
| 1 | 73,5 / 22,3 / 6,5 | 66,6 / 30,9 / 8,8 | 71,7 / 24,9 / 7,6 | **65,1** / 32,5 / 10,1 | 64,4 | 64,6 | 62,4 |
| 5 | 39,4 / 54,7 / 20,7 | 34,1 / 59,5 / 28,0 | 37,7 / 56,7 / 25,7 | **31,8** / 62,2 / 33,4 | 29,4 | 28,7 | 21,9 |
| 9 | 21,1 / 66,5 / 30,7 | 16,2 / 75,0 / 43,5 | 18,8 / 69,6 / 36,7 | **13,6** / 77,7 / 49,5 | 13,2 | 12,5 | 10,5 |
| 13 | 11,6 / 77,0 / 36,7 | 5,5 / 85,7 / 52,9 | 8,8 / 80,1 / 44,0 | **2,8** / 88,8 / 57,9 | 7,0 | 5,8 | 1,3 |

Comprobación con otra semilla (2, n 400, build «ofensa»: Mano, Estigma, Corazón, Costra): base 72,3 / 39,0 / 21,0 / 11,3 y ambos 69,1 / 34,5 / 13,8 / 2,6 (niveles 1/5/9/13). Resultado: del 1 al 9 el Flagelante queda a ±2-3 puntos de Caballero y Mercenario (antes 9 puntos peor al principio) y en el 13 entre el Caballero y el Berserker, sin pasar de este.

**Limitaciones del simulador.** Los monstruos atacan al PJ con menos PV absolutos: sumar PV (Corazón) puede quitarle ese papel y mover los caídos a saltos (nivel 5, Corazón +5 → +6 bajaba los caídos de 34 % a 26 %); por eso los valores se eligieron sobre mesetas. La Furia del Berserker no se simula, así que su daño simulado (≈ 46) infravalora su pico real: el daño del Flagelante en 9 y 13 (49-58) supera al simulado del Berserker, pero con menos caídos que el Caballero y sin el pico de furia. Los PJ con fichas inventadas; sin hechizos.

**Primer intento descartado** (Estigma 1d4/1d6/1d6/1d8, Mano 1/1/2/2, cestos +1/+1/+2/+2 de ataque y 1/2/2/3 de daño, tope 3/5/7/9): ambos 65,1 / 31,5 / 12,8 / 1,6 y daño 62 en el nivel 13, por debajo del Berserker. Se bajó el escalón del nivel 13.

**Prompt.** `sistemaWeb()` 58.933 → 59.034 caracteres (+101; tope 67.600). Todo el detalle va a `consultar_reglas clase Flagelante`. Sin herramientas nuevas (88).

**Riesgos y retrocesos.** Si el nivel 13 resultara excesivo, bajar la Mano a +1 y el Estigma a 1d4 (`TABLA_HAEMA`); si los cestos sobran en mesa, bajar `usos` a 1/1/2/2 (`TABLA_CESTOS`). Se ajustan con `--ajuste '{"haema":{…},"cestos":{…}}'` en el simulador sin tocar código.

## Cambio: se retiran las heridas mecánicas y entra la hemorragia (decisión del dueño)

- **Qué cambia.** Los ataques solo quitan PV (sin máximo efectivo ni heridas por crítico, golpe masivo, caída a 0 PV o accidente). Las heridas son notas de lectura. Nace la condición **hemorragia**: −1 PV por asalto hasta `detener_hemorragia`, vendaje o curación mágica (críticos cortantes/perforantes y habilidades sangrantes). Se retira la anemia. Detalle en `docs/DANOS.md`.
- **Flagelante (no empeora).** La «Sangre fría» reducía a la mitad las penalizaciones de las heridas; sin heridas pasa a: la hemorragia no le quita PV + ventaja en salvaciones contra muerte. Es una mejora neta (antes tenía que gestionar el máximo efectivo). Runas de fuego/frío/rayo/piedra intactas. A confirmar por el dueño.
- **Barbero.** Mantiene su identidad (Mano firme, Triaje, kit, sutura de campo que devuelve PV = nivel); pierde diagnóstico y amputación.
- **Simulador** (`tests/balance/simular.ts --n 40 --rapido`, semilla 1), antes → después: las celdas se mueven dentro del ruido de n=40 (p. ej. peligro 2 nivel 1: 93% → 95%; peligro 4 nivel 5: 53% → 65%; 3 criaturas nivel 1: 53% → 40%; jefe nivel 9: 80% → 78%). Sin tendencia sistemática; las acciones rechazadas bajan (r11 → r4 en peligro 3 nivel 1). La anomalía «PJ con PV>0 pero inconsciente» desaparece (ya no hay heridas de zona roja).

## 34. Descansos que curan y dados de golpe (decisión del dueño; PHB 2014)

- **Qué cambia.** Un dado de golpe por nivel (dado de la clase). Largo: todos los PV + la mitad de los dados (mín. 1). Corto: se gastan dados (dado + CON, mín. 1 por dado, tope `pv_max`). `pasar_tiempo` sigue como convalecencia por días (no cura el día de un largo; con reposo/enfermería devuelve dados). La Canción de descanso se suma en el corto. No se tocan agotamiento, hemorragia ni curaciones de clase. Los PNJ y las criaturas no los usan.
- **Medido.** `tests/balance/simular.ts` (`--n 200 --semilla 7`, tabla principal, `--miedo`, `--bardo`, `--comparar`) da **resultados idénticos antes y después**: simula un solo combate por celda, sin descansos («ni curación, ni descansos»), así que este cambio no puede moverlo y no lo hace (confirma que el simulador no se rompe y que no hay regresión de un combate aislado). `tests/motor/t-dados-golpe.ts` (22 comprobaciones) fija las reglas.
- **No medible con el simulador** (no existe un modo de varios encuentros por jornada): el efecto en el ritmo. Estimación a mano: un PJ de nivel 5 (Mercenario, d10, CON +2, ~40 PV) tiene 5 dados de ~7,5 PV (≈ 37 PV, casi toda la barra) por descanso corto si los gasta todos, y el largo repone la barra entera y 2 dados. Antes solo recuperaba nivel + CON (≈ 7 PV) por día de reposo: **la jornada aguanta bastante más combates antes de un descanso largo**, y los recursos «de descanso corto» (Segundo aliento, usos de razas) dejan de ser la única forma de recuperarse. Las criaturas del bestiario no cambian, de modo que **los encuentros de desgaste se vuelven más fáciles**: vigilar si los peligros 4-5 sin descanso intermedio siguen siendo amenaza; palancas si sobra curación: bajar la mitad del largo a un cuarto (`dadosDelLargo`) o exigir 1 h real de reloj con peligro en la zona.
- **Convivencia** (sin duplicar): Canción (corto, tope la mitad de los PV) → dados (tope `pv_max`); viales, Esencia Clara, imposición de manos, Sangre ajena/runas del Flagelante y hechizos de curar, sin cambios; `pasar_tiempo` no repite la cura del día del largo (`largo_dia`). Sin reloj (`partida.reloj` ausente) el día del largo no se puede comparar y el reposo cura como antes.
- **Prompt fijo:** 59.034 → 59.187 (+153; con el punto 35). La línea «un descanso no devuelve PV» se sustituyó; el detalle está en `consultar_reglas descansos`.

## 35. 20 y 1 naturales solo en ataques y salvaciones de muerte (decisión del dueño; PHB 2014 y 2024)

- **Qué cambia.** Pruebas y salvaciones (PJ, PNJ y criaturas, estados por daño, Medicina contra hemorragia): el total se compara con la CD sin automatismos. Se mantienen ataques (20 crítico, 1 falla), salvaciones de muerte, pifia de magia y los fallos automáticos por condición. Efecto en la mesa: un PJ con +12 ya no falla una CD 10 un 5 % de las veces, y un PNJ sin bono ya no acierta una CD 30 un 5 % de las veces; las CD muy altas o muy bajas vuelven a ser imposibles/seguras. La Inspiración bárdica ya puede salvar una prueba o salvación con 1 natural.
- **Medido.** Mismo barrido del simulador (semilla 7) antes y después: **idéntico** celda a celda (los combates simulados apenas dependen de salvaciones con un natural decisivo; con dados fijados el flujo de tiradas es el mismo). No hay tendencia que medir; `tests/motor/t-naturales.ts` (10 comprobaciones) fija la regla y los ataques siguen cubiertos por `t-avisos-ataque.ts` (crítico y torpeza).

## 36. Reforma de armaduras por clase (decisión del dueño; `docs/ARMADURAS.md`)

**Qué cambia:** solo el Caballero lleva armadura pesada; el Berserker tampoco la media; el Flagelante, ninguna del catálogo ni escudo (Defensa 10 + DES + SAB + 1, cicatrices 2/3/4 y +3 m); armaduras especiales del Berserker y del Flagelante; el Mercenario pasa de cota de mallas y escudo a escamas y escudo. La pesada del Caballero cuesta desventajas, sed, vulnerabilidades y FUE mínima. Todo es por partida (`reglas_armadura`); las partidas antiguas no cambian.

**Medida** (`tests/balance/simular.ts --flagelante --variantes base --n 800 --niveles 1,5,9,13`, semilla 1; «antes» = reglas antiguas con las plantillas de antes; «después» = reglas nuevas con las `PLANTILLAS` retocadas: Mercenario escamas y escudo CA 17, Berserker «Pieles de ceniza», Flagelante «Hábito de penitente»; `--placas` pone al Caballero con placas, CA 20). %PJ caídos (a 0 PV o muertos), niveles 1 / 5 / 9 / 13:

| Clase | Antes | Después | Diferencia (puntos) |
|---|---|---|---|
| Berserker de Ceniza | 62,4 / 21,9 / 10,5 / 1,3 | 60,4 / 19,8 / 9,9 / 0,7 | −2,0 / −2,1 / −0,6 / −0,6 |
| Caballero (escamas) | 64,4 / 29,4 / 13,2 / 7,0 | 63,6 / 28,2 / 12,7 / 6,2 | −0,8 / −1,2 / −0,5 / −0,8 |
| **Caballero (placas, CA 20)** | — | 56,8 / 23,8 / 11,2 / 5,1 | −7,6 / −5,6 / −2,0 / −1,9 frente a escamas |
| Cazador de Brujas | 65,1 / 26,9 / 12,9 / 6,9 | 64,0 / 26,9 / 12,5 / 6,0 | −1,1 / 0,0 / −0,4 / −0,9 |
| Degollador | 70,1 / 39,8 / 19,6 / 10,9 | 67,9 / 36,7 / 17,9 / 8,6 | −2,2 / −3,1 / −1,7 / −2,3 |
| **Flagelante** | 73,5 / 39,4 / 21,1 / 11,6 | 67,5 / 36,2 / 14,5 / 7,0 | −6,0 / −3,2 / −6,6 / −4,6 |
| Hechicero | 77,9 / 45,2 / 33,2 / 22,9 | 77,3 / 44,9 / 33,0 / 22,8 | −0,6 / −0,3 / −0,2 / −0,1 |
| **Mercenario del Cuervo** | 64,6 / 28,7 / 12,5 / 5,8 | 62,9 / 27,6 / 12,0 / 4,3 | −1,7 / −1,1 / −0,5 / −1,5 |

PV que les quedan (%) y daño por combate, antes → después: Flagelante PV 22,3 / 54,7 / 66,5 / 77,0 → 26,7 / 58,2 / 73,2 / 83,1 y daño 6,5 / 20,7 / 30,7 / 36,7 → 8,1 / 22,6 / 32,7 / 39,1; Berserker PV 35,6 / 75,5 / 88,7 / 97,5 → 37,7 / 78,1 / 89,2 / 98,5; Mercenario PV 33,1 / 66,8 / 85,1 / 91,9 → 34,8 / 68,2 / 85,8 / 94,2; Caballero con placas PV 40,4 / 70,4 / 85,4 / 91,8 (escamas 34,0 / 66,9 / 83,2 / 90,5), daño 8,9 / 21,1 / 24,4 / 26,7 (escamas 7,1 / 19,8 / 23,7 / 26,1).

**Lectura.**
- *Flagelante:* mejora (más de 3 puntos a niveles 1, 9 y 13), no empeora: las cicatrices y la Defensa calculada compensan lo que perdía; sigue por detrás del Caballero con placas en los niveles 1 y 5 (67,5 / 36,2 frente a 56,8 / 23,8). Objetivo cumplido («±3 o mejor»).
- *Berserker:* sin pérdida (−2,0 / −2,1, es decir, algo mejor): sus pieles de ceniza reparten protección por regiones; el simulador no usa furia.
- *Mercenario:* el simulador dice que el kit de escamas y escudo (CA 17 frente a 18) no se nota (mejora 0,5-1,7 puntos, dentro del ruido y del efecto de un grupo con un Flagelante más duro); cumple «no empeora más de ~2». Que mejore no es una ventaja real: todas las clases comparten el mismo combate, así que el ajuste de una arrastra a las demás compañeras.
- *Caballero:* con placas está 7,6 puntos por debajo de sí mismo con escamas a nivel 1 y deja de notarse hacia el 13 (−1,9). A nivel 1 queda ligeramente por delante del Berserker (56,8 frente a 60,4) y del Cazador (64,0), pero las placas cuestan 1.500 po (a nivel 1 solo con equipo extra del formulario) y el simulador **no mide sus costes**: desventaja en Sigilo y en toda prueba de DES, salvaciones de DES con desventaja, +50 % de sed, vulnerabilidad a eléctrico y trueno y FUE 15. Se da por equilibrado en combate físico; los costes son el contrapeso.
- Margen de ruido: clases sin cambio de equipo (Cazador, Hechicero) se mueven hasta 1,1 puntos entre ejecuciones porque comparten combates con las que cambian.

**Límite honesto:** el simulador es de combate físico (sin hechizos, sin salvaciones, sin sed, sin sigilo, sin daño elemental), así que los costes de la pesada solo se estiman a mano (`docs/ARMADURAS.md`). `PLANTILLAS` queda actualizada y `--placas` permite repetir la medida del Caballero.

## 37. Jefes parlantes, tanda 1: acciones nuevas y balance del Juez (decisión del dueño; cifras a confirmar)

**Acciones nuevas** (todas como datos en `src/bestiario.ts`; el motor las resuelve con `habilidad_criatura`):

| Jefe | Acción | Efecto |
|---|---|---|
| Juez | Dictar sentencia (leg.) | SAB CD 17, «sentenciado» 1 min (texto libre del DM) |
| Juez | De rodillas (leg.) | FUE CD 18, 2d8 contundente (mitad), «aplastado» (texto libre) |
| Juez | Paso del juez (leg.) | 9 m sin provocar |
| Juez | Mirada que expone | CAR CD 18, 6d8 fuego (mitad), «expuesto», recarga 5-6 |
| Juez | Ceniza gris | CON CD 18, 4d8 fuego (mitad), cegado, recarga 5-6 |
| Juez | Sentencia firme | Fase II, DES CD 17, 3d8 fuego (mitad), 1/combate |
| Juez | Réplica de la llama | reacción, +11, 1d8+3, una vez por sentencia |
| Juez | Confesión | pasa a **recarga 5-6** (antes encadenaba aturdimientos) |
| Ysolde | Sed de la Corte | CON CD 18, 5d8 necrótico (mitad), recarga 5-6, se cura la mitad |
| Ysolde | Paso de niebla, Mirada breve (leg.) | movimiento; SAB CD 17 hechizado 1 asalto |
| Ysolde | Orden de la Reina | Fase II, acción adicional |
| Madre | Marea, Brazo de la fosa (leg.) | empuje y agarre |
| Madre | Hambre ajena | CON CD 17, recarga 6, «debilitado (hambre de la Madre)» (no «con hambre»: el sustento lo borra) |
| Vaskar | Garra, Moverse sin provocar, Aullido corto (leg.) | zarpazo; movimiento; SAB CD 15 asustado |
| Vaskar | Rastro de sangre | acción adicional, «marcado por el rastro del Lobo» |

**Objetivo:** el Juez a nivel 9 entre el 25 y el 45 % (el dato antiguo era 27 % a nivel 9 y 95 % a nivel 13).

**Medida.** El simulador del repositorio (`tests/balance/simular.ts`) ignora las habilidades, juega siempre en solitario y hoy da al Juez 43 % / 92 % (niveles 9 / 13, n = 300; el 27/95 de §10 es anterior a cambios del motor). Para medir las acciones se usó una copia con política de DM (fuera del repositorio): con probabilidad 0,2 por asalto usa una especial en vez de atacar y gasta una legendaria con probabilidad 0,5 al acabar cada turno de un PJ.

| Variante (política 0,2 / 0,5, n = 300) | Nivel 9 | Nivel 13 |
|---|---|---|
| Sin habilidades (motor actual) | 43 % | 92 % |
| Ficha antigua con DM activo | 30 % | 80 % |
| Ficha nueva, primera versión | 5 % | 56 % |
| Sin «derribado» en De rodillas, sin +1d6 en fase II, Réplica una vez | 15-16 % | 75-77 % |
| Además Dictar CD 17, Sentencia firme 3d8, Réplica 1d8+3 (**valores del código**) | 15-18 % | 80-83 % |
| Lo anterior sin Réplica | 22 % | 85 % |
| Sin Dictar ni De rodillas | 33 % | 87 % |

**DPR** (daño medio por uso, mismas corridas): Veredicto ≈ 32, Confesión ≈ 37-40, Ceniza gris ≈ 23-28, Mirada ≈ 20, Réplica ≈ 7, De rodillas ≈ 6,5, Sentencia firme ≈ 30-45, espadonazo ≈ 16-18; el Juez solo con ataques hace ≈ 31 por asalto. El grueso de la dureza no es el daño sino la ventaja que dan «sentenciado» y «derribado» (el motor da ventaja cuerpo a cuerpo al derribado, por eso De rodillas ya no lo deja derribado) y quitar las acciones del Juez (la pausa de la Última audiencia). Ajustes de daño (Réplica, De rodillas, Sentencia firme) apenas mueven la tasa.

**Honestidad:** en solitario y con DM activo el Juez queda en 15-18 % a nivel 9, **por debajo del 25-45 %**; sin Réplica llega al 22 % y sin Dictar ni De rodillas al 33 %. Se deja así porque el simulador pone al Juez sin séquito ni arma de grupo (en mesa nunca está solo: regente con inquisidores y acólitos), y porque el dueño pidió no hacerlo imposible; el nivel 13 sigue por encima del 80 %. Si la mesa lo ve imposible: quitar la Réplica (22 %) o bajar la frecuencia de legendarias. **Pendiente de confirmar por el dueño.**

**Condiciones sin automatizar** (decisión del dueño): «sentenciado», «expuesto» y «aplastado» son texto libre que lleva el DM; no hay código que las expire.

## 38. La fama atrae perseguidores (decisión del dueño; cifras a afinar)

**Qué cambia** (solo partidas nuevas, interruptor `reglas_fama`; `docs/FAMA.md`): con el personaje más famoso del grupo, `sortearEncuentro` multiplica el peso de cazarrecompensas, Inquisición, bandoleros, saqueadores y desertores (×1,3 / ×1,7 / ×2,2 / ×3 de «conocido» a «legendaria», repartido por tono gloria/infamia), sube +1 el tope de peligro desde «renombrado» (máx. 5), ×1,25 / ×1,5 la cantidad (plantillas de más de uno) y +3 / +6 / +9 % la probabilidad de un jefe fuera de su zona. El texto dice al DM por qué vienen y, con infamia alta, sugiere un cartel nuevo.

**Medida:** sin simulador; `tests/motor/t-fama.ts` barre la tirada d1000 con dados fijos (más perseguidores a mayor fama, infamia → cazarrecompensas e Inquisición, gloria → bandidos). Sin el interruptor el sorteo es idéntico al de antes con la misma semilla. Prompt fijo sin cambios (59.187).

## 39. La caída de un regente (decisión del dueño; cifras a afinar)

**Qué cambia** (solo partidas nuevas, interruptor `reglas_caida`; `docs/REGENTES.md`): `regente accion=caida` marca a un regente como caído sin regreso. Deja de mover ficha, de salir como jefe fuera de zona y de aparecer «de su parte» en sus familias de enemigos. Su influencia por región baja 1 punto cada 6 turnos (`TURNOS_POR_PUNTO`) hasta 0, y `pesoPorInfluencia` lo refleja (cada punto pesa +0,3 sobre su familia: de 3/5 a 0 el peso de la Inquisición pasa de 1,9 a 1 en unos 18 turnos). Un regente vivo que juega en una región con influencia residual del caído gana +1 extra y le resta 1 (ocupar el vacío).

**Medida:** sin simulador; `tests/motor/t-caida.ts` comprueba el desmoronamiento por turnos, el peso decreciente y que el caído no sale como jefe. Sin el interruptor todo es idéntico a antes. Prompt fijo sin cambios (59.187): el detalle va en el retorno de la herramienta.

## 40. El cuarto regente: el Califa Khosrau I (decisión del dueño; cifras = propuesta a confirmar)

**Qué cambia** (solo partidas nuevas, interruptor `reglas_califa`; `docs/REGENTES.md`): `REGENTES` pasa de tres a cuatro con él (alias «califa», «khosrau»…), con tres relaciones nuevas en `BASE` (Juez +1 tregua por la sal, Madre −2 rivalidad, Ysolde 0 neutral), influencia 5 en el Califato, política por la sal, caída, y sale como jefe/emisario fuera de zona (`jefesFuera`; el emisario sigue las reglas de los regentes: ≤ 8 % en persona desde nivel 7, ≤ 75 % emisario, el resto indicios). Sin el interruptor todo es idéntico a antes.

**Ficha** (peligro 5, VD 15; Ysolde 16, Madre 16, Juez 14): CA 18, 230 PV, 9 m; alfanje ×2 (+10, 2d8+5 cortante), Remolino de acero (DES CD 17, 5d8 cortante, mitad, recarga 5-6), Látigo del oficio (DES CD 17, apresado, recarga 5-6), Invocar golem elemental (recarga 5-6; entra a la mitad de sus PV; fuego/agua/aire con «Elemental de …», tierra con «Golem de piedra»), Atar a un djinn (1/combate, entra a la mitad de sus PV) y Ordenar al djinn (acción adicional), Segundo golem (fase II, ≤ 115 PV), 2 legendarias (Tajo del califa = un ataque, Orden muda = el golem o el djinn actúa) y Réplica del alfanje (reacción, 1d8+5). Sin Ceniza, robo ni muerte instantánea.

**Medida.** El simulador del repositorio (`tests/balance/simular.ts --criatura …`, n = 300) ignora habilidades e invocaciones y da, solo con el ataque de la ficha, victoria del grupo de 4 de **100 % / 100 %** a niveles 9 / 13 para Khosrau (Ysolde 100 / 100, Madre 99 / 100, Juez 44 / 92: el Juez es el único con dos ataques fuertes). Para medir el menú se usó una copia con política de DM fuera del repositorio (como §37: 0,2 por asalto una especial en vez de atacar; legendaria con probabilidad 0,5 tras cada turno de un PJ, hasta el máximo; n = 300; el golem y el djinn presentes desde el asalto 1, a la mitad de PV, lo que es una cota alta porque en mesa gastan la acción de Khosrau en llegar):

| Variante (política 0,2 / 0,5, n = 300; victoria del grupo de 4) | Nivel 9 | Nivel 13 |
|---|---|---|
| El Juez Sin Ojos (calibración de la copia; §37 daba 15-18 / 80-83) | 19 % | 68 % |
| Khosrau solo (alfanje, Remolino, Látigo, Tajo) | 97 % | 100 % |
| Khosrau + 1 Elemental de fuego a mitad de PV | 21 % | 97 % |
| Khosrau + Elemental de fuego + Djinn, ambos a mitad de PV | 4 % | 83 % |

**Lectura (sin afinar de más).** Solo, el Califa es el más flojo de los regentes (su daño propio ronda 28 por asalto, menos que el Juez); su amenaza está en las invocaciones, igual que en su lore: con un golem queda a la altura del Juez (21 % a nivel 9) y con golem y djinn es mortal a nivel 9 (4 %) y duro pero ganable a nivel 13 (83 %). No queda absurdo: ni invencible ni un jefe de relleno, y en persona es lo que se pide a un regente («mortal para este grupo; planifica un trato o una huida»). Es difícil que llegue a la vez con todo el séquito y con 230 PV: el DM decide cuántas invocaciones sueltan, y la recarga 5-6 y «un golem y un djinn a la vez» las acotan. **Pendiente de confirmar por el dueño.** Si la mesa lo ve demasiado letal a nivel 9: que el djinn no entre hasta la fase II o que Atar a un djinn sea 1/combate sin recarga y sin Ordenar.

**Condiciones sin automatizar:** ninguna nueva (todas son del catálogo: «apresado»). Prompt fijo sin cambios (59.187): el Califa va en datos y retornos bajo demanda. Pruebas: `tests/motor/t-califa.ts`.

## 41. Esquiva asombrosa del Degollador (rasgo ya anunciado, ahora aplicado)

A partir del nivel real 7 el Degollador reduce a la mitad el primer impacto que ve cada asalto (reacción). Efecto esperado: ≈ −50 % del daño de ese impacto por asalto, es decir, el mayor golpe individual de un jefe pierde la mitad; la supervivencia del Degollador de nivel 7+ sube, sobre todo contra criaturas de pocos ataques grandes (poco efecto contra enjambres). No se ha medido con el simulador; sin interruptor, aplica a todas las partidas.

## 42. Varg mejorado y Tritón +2 CON, +1 FUE, −1 CAR (`reglas_razas`; propuesta a confirmar; solo partidas nuevas)

Petición del dueño: darle algo más al Varg («lamer heridas», resistencia a la magia de hielo, rastreo; el plan con mordisco con hemorragia y Furia de la luna que escala fue aceptado) y bajar el Tritón («+2 FUE y +2 CON es mucho para solo −1 CAR»). Detalle de reglas en `docs/RAZAS.md`. **Solo partidas nuevas** (`reglas_razas`); prompt fijo sin cambios (59.187). Atributos del Tritón: **+2 CON, +1 FUE, −1 CAR es una propuesta a confirmar** (el dueño no eligió el reparto).

**Cómo se midió.** `tests/balance/razas.ts` (motor real, 300 combates por celda, mismos dados antes y ahora): 4 asaltos contra un Ogro (CA 11, Garrote +6 2d8+4) que pega al Varg; Hugo (Humano, espada larga) ayuda. Varg: FUE 16, CON 14, CA 14, PV 12 + 7 por nivel; desde el nivel 4, dos golpes por acción de Atacar; usa la Furia de la luna en el asalto 1 y Lamer heridas (solo ahora) una vez cuando baja de la mitad de los PV. El simulador general (`simular.ts`) no modela razas, y las cifras de abajo salen de este script aparte; el simulador general no cambia. No se mide el frío (el Ogro no lo usa): por cuentas simples, la resistencia vale la mitad de todo daño de frío, útil en el invierno y contra criaturas de hielo y magia de frío, nula contra el resto. Rastreo y Rastro fresco no son de combate.

### Varg con las reglas nuevas: combate de 4 asaltos contra un Ogro (300 repeticiones por celda; motor real; el Ogro pega al Varg; Hugo ayuda)

| Variante | Nivel | Daño del Varg al Ogro (antes → ahora) | Δ | Daño total del grupo al Ogro (antes → ahora) | PV finales del Varg (antes → ahora) | Varg en pie (antes → ahora) | Ogro sangrando | Lamer heridas (PV medios) |
|---|---|---|---|---|---|---|---|---|
| Espada + Furia | 1 | 13.9 → 14.8 | +0.8 | 24.2 → 25.5 | 0.3 → 0.4 | 5 % → 6 % | 0 % | 1.7 |
| Mordisco + Furia | 1 | 11.7 → 12.9 | +1.2 | 22.5 → 24.6 | 0.1 → 0.6 | 3 % → 7 % | 57 % | 1.9 |
| Espada + Furia | 5 | 63.9 → 66.8 | +2.9 | 112.2 → 116.9 | 8.9 → 12.4 | 62 % → 80 % | 0 % | 5.3 |
| Mordisco + Furia | 5 | 56.4 → 58.1 | +1.7 | 104.8 → 111.6 | 7.9 → 11.7 | 56 % → 79 % | 100 % | 5.8 |
| Espada + Furia | 9 | 67.5 → 74.9 | +7.5 | 120.3 → 127.8 | 31.8 → 34.3 | 99 % → 99 % | 0 % | 2.6 |
| Mordisco + Furia | 9 | 59.7 → 67.3 | +7.6 | 112.5 → 123.3 | 31.8 → 35.4 | 98 % → 99 % | 99 % | 3.0 |
| Espada + Furia | 13 | 71.9 → 87.8 | +15.9 | 128.0 → 143.8 | 59.3 → 59.9 | 100 % → 100 % | 0 % | 0.5 |
| Mordisco + Furia | 13 | 62.8 → 78.6 | +15.8 | 119.3 → 137.8 | 59.9 → 59.9 | 100 % → 100 % | 100 % | 0.6 |

### Tritón con +2 CON, +1 FUE, −1 CAR frente a +2 CON, +2 FUE, −1 CAR: 4 asaltos contra un Ogro (300 repeticiones; espada larga; FUE final de la base 14 → 16/15 y de la base 13 → 15/14)

| Nivel | FUE antes → ahora | Daño al Ogro antes | Daño ahora | Δ |
|---|---|---|---|---|
| 1 | 16 → 15 (+3 → +2) | 21.8 | 17.2 | -4.6 |
| 1 | 15 → 14 (+2 → +2) | 17.7 | 17.7 | +0.0 |
| 5 | 16 → 15 (+3 → +2) | 51.0 | 41.6 | -9.4 |
| 5 | 15 → 14 (+2 → +2) | 40.9 | 40.9 | +0.0 |
| 9 | 16 → 15 (+3 → +2) | 52.9 | 45.3 | -7.6 |
| 9 | 15 → 14 (+2 → +2) | 45.1 | 45.1 | +0.0 |
| 13 | 16 → 15 (+3 → +2) | 55.4 | 47.4 | -8.0 |
| 13 | 15 → 14 (+2 → +2) | 46.9 | 46.9 | +0.0 |

**Lectura.**
- **Furia de la luna que escala** es lo que más pesa y sale **tarde**: +1 por golpe desde el nivel 9 (≈ +7,5 de daño del Varg por combate de 4 asaltos, ≈ +11 %) y +2 desde el 13 (≈ +16, ≈ +22 %). Antes del nivel 9 no hay diferencia (las diferencias de los niveles 1 y 5 son ruido de dados: el bono sigue en +2); el segundo uso desde el nivel 5 no se nota en un combate de 4 asaltos (con el primero basta) y vale en jornadas con varios combates.
- **Mordisco con hemorragia:** el Ogro (CON +3, CD 13) falla la salvación el 57 % de las veces en el nivel 1 y casi siempre después, pero la hemorragia es solo −1 PV por asalto: ≈ +2 a +7 de daño total del grupo por combate. Pesa poco contra jefes; es útil contra criaturas con pocos PV y para frenar a las que regeneran poco. El Mordisco sigue rindiendo menos que la espada (1d6 frente a 1d8: ≈ −5 a −9 de daño del Varg por combate en los niveles 5 a 13) y la hemorragia compensa solo una parte, así que no desequilibra; la elección espada o Mordisco sigue siendo una decisión.
- **Lamer heridas** cura de media 1d8 + CON + nivel/2: ≈ 8,5 PV en el nivel 5, ≈ 10,5 en el 9 y ≈ 12,5 en el 13 (como referencia, el Segundo aliento del Mercenario cura 1d10 + nivel: 10,5, 14,5 y 18,5). Sube la supervivencia del Varg frente al Ogro en el nivel 5 de ≈ 62 % a ≈ 80 % y cierra su hemorragia; no es excesivo ni irrelevante, así que **no se afina más**.
- **Tritón:** −1 FUE no cambia nada si el valor es impar (el modificador es el mismo) y quita 1 de daño y 1 de acierto si es par. Por combate de 4 asaltos, el Tritón par pierde ≈ 4,6 (nivel 1) a ≈ 9,4 de daño (nivel 5), ≈ −18 %; promediando pares e impares, ≈ −2,3 a −4,7 (≈ −9 %). Los PV y la CA (CON) no cambian. Total de atributos: +3 → +2.

**Enano de Karak-Dûm, +2 FUE, +1 SAB (decisión del usuario; `reglas_razas` 2, solo partidas nuevas).** Antes +2 CON, +1 FUE. El total no cambia (+3): se mueve 1 de FUE arriba (+2 en vez de +1: ≈ +1 de acierto y de daño con FUE par), se quita la CON (−1 PV por nivel con CON impar de base, menos aguante) y se gana 1 de SAB (Percepción y salvaciones de SAB; el Enano ya tiene «Ojo de minero»). Es un cambio de perfil, no de potencia total; no se midió aparte porque es el mismo cálculo que el del Tritón. Las partidas de versión 1 no lo ven cambiar.

**Elfo Marchito +2 DES, +1 INT y Nacido Pálido +2 CAR, +1 INT (decisión del usuario; `reglas_razas` 3, solo partidas nuevas).** Antes +1 SAB y +1 DES. Total +3 en ambos: cambia el perfil, no la potencia (el Elfo pierde Percepción y salvaciones de SAB y gana INT; el Pálido pierde 1 de CA, acierto y daño a distancia con DES par y gana INT). No se midió aparte. Las partidas de versión 2 o menos no lo ven cambiar.

Pruebas: `tests/motor/t-razas.ts`.

## 43. Artificiero, ingeniero de reliquias (clase nueva; propuesta a confirmar; solo partidas nuevas)

Petición del dueño: una clase «Artificiero» de magia media con infusiones, concepto «ingeniero de reliquias», que se **funde con su autómata para llevarlo de armadura** y con **competencias en campos específicos**. Reglas completas en `docs/ARTIFICIERO.md`. Todos los números son propuesta a confirmar y viven en `AJUSTE` (`src/artificiero_base.ts`) y en las funciones de nivel de ese archivo.

**Qué entra.** d8, INT, Ataque adicional en el nivel 4 (como las demás clases marciales); infusiones (cupo 1/3/4/5 en los niveles 1/4/7/11; seis planos); autómata de ceniza (PV 5 + 4/nivel, golpe 1d6/1d8/1d10 + INT con la acción adicional); **fusión** (CA 12 + DES máx. 2 + 1 en el nivel real 5 + 1 en el 9; armadura media; el daño va primero al autómata; sin +3 m); Granada, Ancla, Pulso, Torreta y Reparar con usos por descanso; 2-4 hechizos de apoyo de una lista cerrada; competencias fijas (Arcanos, Historia, Investigación, Juego de manos) más 2-3 a elegir, y Pericia en los niveles reales 5 y 9 (ventajas por motivo, `tests/motor/t-artificiero.ts`).

**Cómo se midió.** `npx tsx tests/balance/simular.ts --artificiero --n-art 600` (semilla 1, motor real, encuentros del sorteo real sin jefes, veteranía «curtido»; el Artificiero sustituye al último PJ de la composición y todas las columnas usan los mismos dados y encuentros). Artificiero con martillo de guerra y escudo, cuero tachonado (CA 15), INT principal. Tres políticas: **solo** (pelea con el martillo, sin infusiones ni autómata), **completo** (antes del combate infunde Arma de ceniza y Escudo de pulsos, autómata atacando cada asalto con la acción adicional, Granada de ceniza en los asaltos 1-2 si hay 2 o más enemigos) y **fusión** (se funde en el asalto 1; el autómata no ataca). Celda: victorias % (Δ puntos frente a «sin Artificiero») · PV restantes % (Δ).

| Nivel | sin Artificiero | solo | completo | fusión |
|---|---|---|---|---|
| 1 | 83 % · 57 % | 81 % (−2,2) · 55 % (−2,1) | 92 % (+9,0) · 67 % (+10,1) | 92 % (+9,0) · 67 % (+10,1) |
| 5 | 94 % · 84 % | 94 % (0,0) · 84 % (+0,2) | 96 % (+1,2) · 86 % (+2,1) | 98 % (+3,8) · 89 % (+4,6) |
| 9 | 98 % · 92 % | 99 % (+0,3) · 92 % (−0,5) | 99 % (+1,2) · 94 % (+1,0) | 99 % (+1,2) · 94 % (+1,6) |
| 13 | 100 % · 96 % | 100 % (0,0) · 96 % (−0,2) | 100 % (−0,2) · 97 % (+0,7) | 100 % (0,0) · 97 % (+1,5) |

**La fusión llega en el nivel real 5 (decisión del dueño: a nivel 1 era demasiado fuerte).** En el nivel 1 la política «fusión» ya no puede fusionarse y juega como «completo» (misma cifra, +9,0); los niveles 5, 9 y 13 no cambian. Ruido de una celda con n = 600: ±4,0 puntos. **Cupo del nivel 1 = 1 infusión (decisión del dueño):** antes 2 (+9,7); ahora +9,0 (semilla 3, n = 800: +8,5). Baja poco: el peso del nivel 1 está en el autómata y las dos Granadas, no en la segunda infusión. El cupo pasa de 1 (nivel 1) a 3 (nivel 4) sin el 2 intermedio; se deja así y los planos conocidos siguen en 3 en el nivel 1 (`max(3, cupo + 1)`). Una segunda semilla de antes del cambio (3, n = 800, niveles 1 y 5) daba: completo +9,0 y +0,6; fusión (medida antes de retrasarla al nivel 5) +6,0 y +2,0.

**Lectura.** Dentro del ±10 pedido en todos los niveles, pero el nivel 1 con la política completa queda en el borde (+9,7 y +9,0): el sustituido es casi siempre una clase marcial, y con dos infusiones, autómata y dos Granadas el Artificiero rinde de más en un combate corto. Sin preparación («solo») pierde 2 puntos, que es lo esperable de una clase de apoyo con arma mediocre. No toqué nada: las pruebas de ajuste con `--ajuste-art` (Granada de 1 dado en el nivel 1: +7,9; autómata con 3 PV base: +7,9 y fusión +5,1) muestran que la palanca es el conjunto y no una sola cifra. Si el dueño quiere más margen, la siguiente palanca sería la Granada (1 dado en el nivel 1: ≈ +8). **La fusión da menos que el autómata atacando en el nivel 1, lo mismo en el 9 y más en el 5**: el autómata absorbe golpes que el Artificiero no recibe; su valor real (resistir una emboscada) no sale en un simulador sin sorpresas.

**No medido por el simulador** (no lanza hechizos ni usa Ancla, Pulso, Torreta ni Reparar): la magia de apoyo, Ancla/Pulso contra metálicos, la Torreta y las infusiones de Botas, Lente y Coraza. El simulador marca como «combate sin final» algunos choques contra la Falsa hidra por sus ataques múltiples, igual que antes.

**Prompt fijo.** 59.187 → 59.346 (+159): un resumen corto (`REGLAS_ARTIFICIERO_STUB` en el prompt sin mesa conocida; `REGLAS_ARTIFICIERO` solo cuando hay Artificiero en la mesa); el detalle va en `consultar_reglas {tema: "clase", nombre: "Artificiero"}`. Herramientas: 88 → 89 (`artificiero`).

### 43b. Don arcano mágico del Artificiero y arma del autómata (partidas nuevas con `reglas_clases`; cifras a confirmar)

Petición: que el don arcano mágico le deje usar infusiones y artefactos «más seguidos o mejor», y que a nivel alto el autómata empuñe un arma y haga un golpe adicional.

- **Don (Ingenio innato)**: +1 a la CD de ingenios desde el nivel 1; desde el nivel real 4 (`nvl(2)`), +1 infusión activa y +1 uso de Granada, Ancla, Pulso y Torreta. Empieza en el 4 porque el nivel 1 del Artificiero ya está al borde del ±10 (ver «Aviso»).
- **Arma** (nivel real 9): golpea con el mayor de dado de pistón y dado del arma, y hace un golpe adicional con el dado del arma (sin INT). Con el hacha a dos manos (1d12).
- **Medición** (`tests/balance/simular.ts --artificiero [--don|--arma]`, semilla 1, n = 400, ruido ±4,9; dureza de las partidas nuevas; tasa de victoria y diferencia con «sin Artificiero»; política completa / fusión):

| Nivel real | Sin don | Con don | Con arma (sin don) |
|---|---|---|---|
| 1 | +13,8 / +13,8 | +13,5 / +13,5 | (no aplica) |
| 5 | +3,5 / +4,0 | +3,3 / +4,0 | (no aplica) |
| 9 | +0,8 / +1,5 | +1,0 / +1,5 | +1,3 / +1,5 |
| 13 | +2,8 / +1,3 | +3,0 / +1,0 | +2,8 / +1,3 |

  El don y el arma quedan dentro del ruido (no mueven el equilibrio); el mayor efecto del arma está en el daño por asalto, no en la victoria. Con el don a nivel 1 el simulador no lanza nada distinto (la CD no importa en sus combates), así que el don a nivel 1 no cambia nada; la política «don» añade una ronda de Granada.
- **Aviso, resuelto en la pasada final** (n = 1000 por semilla, nivel 1, política `completo`; ruido de una celda ±3,1): **sin dureza** (`--sin-dureza`, la base histórica) +8,8 y +8,7 (semillas 1-2): el +9,0 documentado se confirma. **Con Duro** (el simulador de hoy) +9,4, +10,3, +10,6, +10,3 y +11,2 (semillas 1-5; media **+10,4**): la dureza endurece a los rivales (el grupo sin Artificiero baja de 82 % a 77 %) y el Artificiero lo aprovecha. El +13,8 de n = 400 era ruido. Palanca más barata, **solo en partidas nuevas (`reglas_clases`)**: la Granada de ceniza del nivel 1 lanza **1d6** en vez de 2d6 (`dadosGranada(nivel, p)`; desde el nivel 2, igual). Tras ella, con Duro: +7,9, +7,8, +9,1, +8,3 y +9,3 (media **+8,5**), dentro del ±10. Las partidas empezadas antes no cambian.
- **Hechizos**: paquete fijo Piel de hierro y Vigor de ceniza (ver docs/ARTIFICIERO.md); el simulador no lanza hechizos.

## 44. Druida, invocador de Velmora (clase nueva; propuesta a confirmar; solo partidas nuevas)

Reglas en `docs/DRUIDA.md`. d8, SAB, magia elemental media, invocados como PNJ aliados (1 activo, 2 desde el nivel real 7, nunca 3), seis hechizos elementales nuevos. No hay herramientas nuevas; `sistemaWeb()` pasa de 59.346 a 59.454 caracteres (+108, tope 67.600).

**Cómo se midió.** `npx tsx tests/balance/simular.ts --druida --n-dru 1000` (semilla 1, motor real, encuentros del sorteo real sin jefes, veteranía «curtido»; el Druida sustituye al último PJ y todas las columnas usan los mismos dados y encuentros). «solo» pelea con el bastón; «completo» invoca (espíritu de fuego, luego de agua), da la orden con la acción adicional y, cuando no invoca, lanza (como ataque de hechizo: Chorro a presión, 4d8 contundente; tantos lanzamientos por combate como su cupo de hechizos). El motor no resuelve el daño de los hechizos contra criaturas (lo narra el DM), de ahí esa aproximación, que es generosa. Los enemigos también atacan a los invocados. Ajuste final (`AJUSTE` en `druida_base.ts`): PV de los invocados ×0,75 y −1 de daño; 1 llamada en el nivel 1 (2 daban +10,7).

| Nivel | sin Druida | Druida «solo» | Druida «completo» |
|---|---|---|---|
| 1 | 82 % · PV 57 % | 78 % (−3,4) · 53 % | **90 % (+8,2)** · 70 % (+12,8) |
| 5 | 96 % · 85 % | 93 % (−2,9) · 83 % | 97 % (+0,9) · 91 % (+5,2) |
| 9 | 99 % · 93 % | 98 % (−0,3) · 91 % | 99 % (+0,3) · 96 % (+3,6) |
| 13 | 100 % · 96 % | 100 % (−0,5) · 94 % | 100 % (+0,0) · 99 % (+2,8) |

Ruido de una celda con n=1000: ±3,1 puntos. Meta ±10 puntos: se cumple en los cuatro niveles. **Nivel 1: +8,2** (en el límite que fijamos, +8; dentro del ruido). Historial del nivel 1 en «completo»: 2 llamadas y estadísticas completas, +10,7; 1 llamada, +8,5; 1 llamada con PV ×0,75 y −1 de daño, +7,5/+8,2. Sin lanzar hechizos queda en +3,8: la magia de círculo 2 desde el nivel 1 pesa más que la invocación. Sin Ataque adicional, la política «solo» queda ligeramente por debajo de la media (−3,4 en el nivel 1).

**Hechizos nuevos** (escuela elemental; no crecen el prompt): Aguas curativas (c2, cura 2d8 y detiene hemorragia), Chorro a presión (c2, 4d8 contundente), Cárcel de agua (c4, 6d6 y retiene, salvación de FUE), Piel de roca (c2, +2 CA), Cuchilla de viento (c2, 3d8 cortante), Llamarada (c3, 6d6 de fuego en cono, salvación de DES). Ola (c3) queda disponible para el Druida desde el nivel real 11; Marea y Diluvio no están en su lista. Los hechizos nuevos entran también en el grimorio automático del Hechicero de esos tipos.

**Aserciones de catálogo y de tamaño actualizadas conscientemente:** la longitud exacta del prompt (59.346 → 59.454) en `t-sin-armas`, `t-fama`, `t-caida`, `t-trasfondo`, `t-califa`, `t-esquiva-asombrosa`, `t-retirados`, `t-trato` y `t-razas`; `t-armadura-clase` (la media no cuenta para el Druida); `t-fases`: el margen del prompt con todas las clases baja de 5.000 a 4.000 caracteres y el peor caso sube de 70.000 a 71.000 (el Druida gasta ~1.400 de ese margen; el prompt de referencia sigue en 59.454).

**Observaciones del simulador.** Hay «combates que no terminan en 20 asaltos» también en la columna sin Druida (preexistente; un caso más en «completo» nivel 9 con 300 combates) y rechazos de «Falsa hidra ya ha actuado» preexistentes.

### 44b. Regulación: espacios de conjuro, doble coste del espíritu y Marea y Diluvio (decisiones del dueño; cifras a confirmar)

**Cambios.** (1) El tributo de magia del Druida (aliento) se sustituye por **espacios de conjuro por círculo**, que se recuperan con el descanso largo: nivel 1: 2 de c1; nivel 4: 3 de c1 + 1 de c2; nivel 7: 3 + 2; nivel 11: 3 + 2 + 1 de c3; nivel 15: 3 + 3 + 2 + 1 de c4 (2/4/5/6/9 en total). Cada hechizo de círculo 1+ gasta uno del círculo o superior; los trucos son gratis; el círculo máximo que puede aprender es el de sus espacios (antes el 2 desde el nivel 1: ahora c1 y el c2 llega en el nivel 4). (2) Las invocaciones **gastan esos mismos espacios** y sustituyen a la reserva de llamadas (1/3/4/5): la bestia cuesta 1 y el **espíritu elemental el doble (2 del mismo círculo)**; interpretación de «que el elemental gaste el doble del hechizo solo», **a confirmar**. Los topes de invocados (1, 2 desde el 7, nunca 3) y Tejer savia no cambian. (3) **Marea** (nivel real 15, 10d8) y **Diluvio** (nivel real 19, 10d6 por asalto) como rasgos de clase de 1 uso por descanso largo, con el motor de los hechizos del catálogo (`lanzar` con `rasgo`: sin tirada de lanzamiento, sin espacio y sin tributo). Prompt fijo: **59.454, sin cambios** (todo el detalle va en `consultar_reglas`).

**Medición** (mismo simulador: `npx tsx tests/balance/simular.ts --druida --n-dru 1000`, semilla 1, n=1000 por celda, ruido ±3,1). Cada combate empieza con todos los espacios (generoso, como antes con las llamadas y el cupo). «completo» invoca un espíritu (2 espacios) y, si no puede, lanza el mejor ataque de hechizo que le cuadre (Ola c3 8d6, Chorro a presión c2 4d8, Látigo de agua c1 2d6), gastando espacios; los hechizos aprendidos por nivel son Látigo/Chispa (1), Chorro y Látigo (4), +Cuchilla (7) y +Ola (11).

| Nivel | sin Druida | Druida «solo» | Druida «completo» (antes → ahora) |
|---|---|---|---|
| 1 | 82 % · PV 57 % | 78 % (−3,4) · 53 % | 90 % (+8,2) → **85 % (+3,8)** · 61 % (+4,1) |
| 5 | 96 % · 85 % | 93 % (−2,9) · 83 % | 97 % (+0,9) → **95 % (−1,4)** · 88 % (+2,2) |
| 9 | 99 % · 93 % | 98 % (−0,3) · 91 % | 99 % (+0,3) → **99 % (+0,1)** · 95 % (+2,2) |
| 13 | 100 % · 96 % | 100 % (−0,5) · 94 % | 100 % (+0,0) → **100 % (−0,2)** · 98 % (+2,0) |

Meta cumplida: el nivel 1 queda dentro de ±8 (de +8,2 a +3,8: con 2 espacios solo cabe un espíritu o un par de hechizos de círculo 1, no ambas cosas) y ningún nivel se pasa; los espacios no necesitaron ajuste. El nivel 5 «completo» queda ligeramente por debajo de la media (−1,4, dentro del ruido). Los PV restantes siguen algo por encima del grupo base (+2 a +4) porque los invocados absorben golpes.

**Aserciones actualizadas conscientemente:** `t-druida` (espacios por nivel y círculo, doble coste del espíritu, Marea y Diluvio, descanso largo, ficha); el simulador usa `gastarEspaciosDru` y ya no el cupo `hechizosMaxDru` por combate.

### 44c. Don arcano mágico del Druida: +2 espacios de círculo 1 (partidas nuevas con `reglas_clases`; cifras a confirmar)

Petición: «que el don arcano del druida le dé dos espacios de conjuro más de base».

- **Primera versión** (desde el nivel 1): Druida «completo» en el nivel 1 con don **+8,5** (sin don +7,5; n = 400): al límite del objetivo (≤ +8), por lo que **se decidió empezar en el nivel real 4** (`nvl(2)`; cuando el Druida ya tiene 3 espacios).
- **Versión adoptada**: +2 espacios de círculo 1 desde el nivel real 4. Se midió la primera versión (don desde el nivel 1, n = 400, victoria / diferencia con «sin Druida», cada celda es «victoria · segundo combate»):

| Nivel real | Sin don | Con don (desde el 1) |
|---|---|---|
| 1 | +7,5 · +3,0 | +8,5 · +9,1 |
| 5 | -0,8 · +2,6 | +0,3 · +5,0 |
| 9 | -0,8 · +3,8 | -0,5 · +5,0 |
| 13 | +0,3 · +5,2 | +0,3 · +6,2 |

  A partir del nivel 4 el don queda en torno a +5/+6 en las tasas de supervivencia (por debajo de +8); a nivel 1 ya no hay don (queda en +7,5). El simulador no vuelve a medir la versión adoptada porque coincide, desde el nivel 5, con la primera.
- Los pergaminos del Druida están en docs/PERGAMINOS.md.

## 45. Pergaminos y grimorios de hechizo (botín; partidas nuevas; frecuencias a confirmar)

Ver `docs/PERGAMINOS.md`. Probabilidad por intento de botín: saqueo 2 %, hallazgo 8 %, jefe 25 %, × (0,6 + 0,2 × peligro); círculo máximo por peligro 1 / 2 / 2 / 3 / 4. Se mide en `tests/motor/t-pergaminos.ts` (800 saqueos, 150 hallazgos y 100 jefes con dados reales: las frecuencias observadas caen en la banda esperada). No toca el simulador de combate: un pergamino enseña un hechizo que el Hechicero ya tenía por nivel (sueltos de otros tipos, máximo 2-3) o que ocupa el cupo 2/3/4 del Druida; no añade poder sostenido, solo variedad.

## 46. Dureza «Duro» con jefes exentos (decisión del usuario; solo partidas nuevas; `reglas_dureza` 2)

Reglas en `docs/DUREZA.md`; código en `src/dureza_base.ts` (PV en `aparecer`, ataque y daño en `atacar`, secuaces y stats de humanos en `sortearEncuentro`). Sin herramientas nuevas; el prompt fijo **no cambia** (`sistemaWeb()` igual que antes de este cambio; la regla va en `consultar_reglas {tema: "combate"}`). Motivo: el mundo era demasiado fácil desde el nivel 5 (victoria 94-100 %, combates de 2-3 asaltos); aquí solo lo medido tras implementar.

**Cómo se midió.** `npx tsx tests/balance/simular.ts --dureza --n-dur 1000 --niveles-dur 1,2,3,4,5,9,13 --grupos estandar|nuevas --semilla 1|2` (motor real, encuentros del sorteo real sin jefes, veteranía «curtido»; media de las dos semillas; ruido de una celda: ±2,5 puntos al 80 %). Tres modos por celda: **bestiario** (plantillas con criatura del bestiario, con sus secuaces; lo que midió el estudio), **humanos** (plantillas con `stats`: una criatura sintética con la línea del texto del encuentro, ya escalada) y **entero** (el sorteo de combate tal cual, el que ve el jugador). «Estándar» = las 5 composiciones rotadas; «nuevas» = Artificiero y Druida (políticas «completo») sustituyen a los dos últimos. `--sin-dureza` da la base (los números de §1-§44 se midieron así: el simulador hereda Duro de `nuevaPartida()`).

**Tablas finales** (nivel medio real del grupo; `TABLAS[2]`):

| Tramo | PV | Ataque | Daño | Secuaces (peligro−1) | Humanos: PV / ataque / daño / CA / enemigos de más |
|---|---|---|---|---|---|
| 1-2 | ×1,00 | +1 | +0 % | 0 | ×1,1 / +1 / +0 % / +0 / +1 |
| 3 | ×1,10 | +2 | +0 % | 0 | ×1,2 / +2 / +0 % / +0 / +1 |
| 4-8 | ×1,25 | +2 | +25 % | 2 | ×2 / +5 / +70 % / +1 / +2 |
| 9-12 | ×1,50 | +3 | +50 % | 2 | ×3,5 / +7 / +120 % / +1 / +2 |
| 13+ | ×1,50 | +3 | +50 % | 2 | ×3,5 / +8 / +150 % / +1 / +3 |

Exentos: jefes, regentes, quien tenga acciones legendarias (y PNJ retirados, que no pasan por `aparecer`). Los tres ajustes sobre el estudio:
1. **Nivel 4 con tramo propio (4-8).** Con el tramo 1-4 del estudio se quedaba al **99,7 %** (Ataque adicional y aumento de característica del nivel real 4, con tope de peligro 3); con los números del 5-8 baja al **88,7 %** (bestiario) y la rampa 91 → 89 → 85 queda monótona.
2. **Niveles 1-2 más suaves.** Con ×1,1 y +2 desde el nivel 1 el nivel 1 daba **71 %** y **47 %** de PJ a 0 PV por combate (48 % en el estudio): excesivo para una partida que empieza. Con ×1,0 y +1 (los números de Moderado) baja a ≈ **40 %** (bestiario) y 38 % (entero), con el 77 % de victorias. El nivel 3 conserva ×1,1 y +2.
3. **Humanos escalados** (los `stats` planos «ataque +3, CA 12, 9 PV» ganaban el 100 % desde el nivel 5): el texto del encuentro los reescribe por tramo (ataque, CA como mucho +1, PV, **daño explícito** con dados por peligro 1d6+1 / 1d8+2 / 2d6+3 / 2d8+4 / 3d8+5 más el % del medio) y suma enemigos. Calibrados contra «contenido»: el doble del estudio de PV (×5-×8) alargaba los combates a 8-11 asaltos; aquí 4-6.

**Resultado final: victoria del grupo %** (media de 2 semillas; entre paréntesis, base `--sin-dureza`, semilla 1):

| Estándar | Nivel 1 | Nivel 2 | Nivel 3 | Nivel 4 | Nivel 5 | Nivel 9 | Nivel 13 |
|---|---|---|---|---|---|---|---|
| **Entero** (sorteo real) | **81** (90) | 93 | 93 | **86** | **84** (98) | **87** (100) | **89** (100) |
| Bestiario (con secuaces) | 77 (80) | 91 | 91 | 89 | 85 (97) | 86 (99) | 89 (100) |
| Humanos (stats escalados) | 87 (97) | 97 | 98 | 84 | 90 (100) | 88 (100) | 88 (100) |

| Con Artificiero + Druida | Nivel 1 | Nivel 2 | Nivel 3 | Nivel 4 | Nivel 5 | Nivel 9 | Nivel 13 |
|---|---|---|---|---|---|---|---|
| **Entero** | **90** (94) | 97 | 94 | 87 | **84** (97) | **87** (100) | **91** (100) |
| Bestiario | 87 (89) | 97 | 91 | 90 | 85 (97) | 86 (99) | 90 (100) |

Objetivo orientativo (72 / 80 / 82 / 85, ±4): el **entero estándar** queda en +9 / +4 / +5 / +4 (nivel 1: deliberado, ver arriba; niveles 5-13, dentro de ±6). El estudio previo midió el bestiario sin humanos en 71 / 81 / 83 / 85 con esta misma tabla; aquí sale 77 / 85 / 86 / 89 (nivel 1 por el suavizado; en los demás, +3 a +4 que no he podido atribuir con certeza: probablemente los combates de tipo «peligro» con criatura del bestiario, que el estudio sí reforzaba con secuaces y aquí no). No se subió más: a esos números el grupo pierde ya el 15 % de los combates del sorteo y un PJ de cada tres cae por combate.

**Cifras de desgaste (estándar, entero):**

| | Nivel 1 | Nivel 4 | Nivel 5 | Nivel 9 | Nivel 13 |
|---|---|---|---|---|---|
| PJ a 0 PV por combate (base) | 38 % (25) | 29 % | 30 % (6) | 23 % (1,5) | 20 % (0,8) |
| PV del grupo al acabar (base) | 53 % (66) | 58 % | 59 % (89) | 65 % (96) | 70 % (97) |
| Asaltos medios (base) | 5,0 (4,5) | 4,4 | 4,6 (2,8) | 5,1 (2,2) | 5,5 (2,3) |

Combates sin final en 20 asaltos: ≤ 0,3 % en todas las celdas (los «empates» del simulador, antes y ahora).

**Riesgos.**
- Los **secuaces** son una indicación al DM (LLM), no una orden del programa: si no los añade, la victoria real sube ~6-10 puntos en los niveles 4-13.
- **Nivel 1:** sigue el 38-40 % de PJ a 0 PV por combate (antes de la dureza, 25-39 %): con salvaciones contra la muerte y sin curación fiable es la parte más letal; se suavizó y se puede bajar más con `TABLAS[2]` (una fila).
- **Clases de recursos:** a nivel 1 siguen por encima de las marciales (90 frente a 81); en los niveles 5-9 se igualan.
- El daño de las habilidades de criatura (aliento, canto…) **no** escala, y el simulador no las usa: el peligro real es algo mayor.
- Jefes: sin cambios (exentos); no se midieron aquí (BALANCE §37).

**Aserciones actualizadas conscientemente:** las pruebas que dependían de la ficha exacta de una criatura de nivel bajo con una partida de `nuevaPartida()` (PV, bono o daño); ver la lista en `tests/README.md` (t-dureza).

## 47. Subclases del Flagelante (decisión del usuario; cifras: propuesta a confirmar; solo partidas nuevas)

**Decisiones confirmadas por el usuario:** la subclase se elige una sola vez y no se cambia; la Merced cura a otros pero no a sí misma.

Reglas en `docs/FLAGELANTE_SUBCLASES.md`. Elección en el nivel real 3 (excepción documentada: `NIVEL_SUBCLASE`), rasgos en los niveles reales 3, 6 (`nvl(4)`), 11 (`nvl(9)`) y 17 (`nvl(15)`). Interruptor `reglas_subclases` (solo `nuevaPartida`). Sin herramientas nuevas (89) y el prompt fijo no crece (59.454: se recortó texto de la clase para la línea nueva).

**Cómo se midió.** `npx tsx tests/balance/simular.ts --subclase --n-sub 600 --niveles-sub 5,9,13,17` (semilla 1, motor real, encuentros del sorteo real sin jefes, veteranía «curtido»; el Flagelante o la clase de referencia ocupa el último puesto del grupo; mismos dados en cada columna). Con subclase, el simulador usa sus rasgos al empezar su turno (Ráfaga astral y Aliento ascendente a los enemigos al alcance, Finta ebria al rival que va a golpear, Bálsamo de dolor al aliado por debajo del 60 % a 2 m e Intercesión al caído); la Mano piadosa, la Sangre dracónica, el alcance y el Tambaleo son pasivos y los aplica el motor. Los niveles 5/9/13 corresponden a los rangos 1/2/3; el 17, al rango 4.

| Nivel (rango) | Flagelante base | Merced | Yo astral | Dragón ascendente | Maestro borracho |
|---|---|---|---|---|---|
| 5 (1) | 85 % · PV 66 % | 86 % (+0,5) · 67 % | 85 % (+0,0) · 66 % | 87 % (+1,8) · 68 % | 85 % (+0,0) · 66 % |
| 9 (2) | 84 % · PV 69 % | 84 % (+0,5) · 72 % | 84 % (+0,5) · 71 % | 85 % (+0,8) · 71 % | 84 % (+0,3) · 70 % |
| 13 (3) | 91 % · PV 80 % | 92 % (+1,2) · 82 % | 92 % (+1,0) · 81 % | 93 % (+2,0) · 83 % | 91 % (+0,3) · 80 % |
| 17 (4) | 93 % · PV 83 % | 95 % (+1,2) · 86 % | 96 % (+2,2) · 86 % | 97 % (+3,3) · 87 % | 93 % (−0,2) · 83 % |

Referencias en las mismas semillas (victorias frente al Flagelante base): Degollador −11,3 / −6,7 / −4,2 / −5,2; Berserker −6,3 / −3,7 / −2,0 / −3,8; Mercenario −12,0 / −9,8 / −4,7 / −5,5 (niveles 5/9/13/17). Ruido de una celda con n=600: ±4,0 puntos. (Las referencias usan 3 PJ en parte de los combates: ver el aviso del final de §47.1.)

**Lectura.** Meta ±8 puntos respecto a la clase base: se cumple con holgura en los cuatro niveles (la mayor subida, +3,3 del Dragón en el nivel 17, está dentro del ruido). No hace falta moderar ninguna. El Flagelante ya es la clase de mejor resultado de la tabla (por encima de las demás), así que las subclases se dejan deliberadamente suaves: especializan más que suman. El simulador no mide lo que más pesa del Maestro borracho (no hay ataques de oportunidad en él, ni la Finta con ventaja sostenida más allá del turno) ni del Yo astral (el alcance de 4-6 m: no se acerca ni retrocede), de ahí sus cifras casi planas; sí mide el aliento, la Ráfaga y el golpe elemental. La Merced se mide con la curación aplicada a los otros tres PJ del grupo (PV +1,2 a +2,8 puntos).

**Aserciones de catálogo y tamaño.** El prompt fijo sigue en 59.454 caracteres (neto +0): la línea nueva de las subclases (96 caracteres) se compensa con texto recortado de la clase (sin cambiar ninguna regla). `t-regresion` lleva `NIVEL_SUBCLASE` en su lista de excepciones al desplazamiento.

### 47.1 Con movimiento y ataques de oportunidad (`--oportunidad`)

Opción del simulador, **apagada por defecto**: sin ella la salida es idéntica a la anterior con la misma semilla (comprobado en la tabla principal, `--subclase`, `--druida` y `--artificiero --comparar`), así que las cifras históricas de BALANCE siguen siendo reproducibles. No cambia el motor ni ninguna regla. El mismo modelo vale para los dos bandos y todas las clases y subclases.

**Modelo.**
- Movimiento real con `plano {mover}` (el motor lo recorta a la velocidad de cada uno). Nadie corre.
- **Trabado:** un rival que puede actuar te tiene dentro de **su** alcance (2 m; 4 o 6 m el Yo astral). Quien se acerca se detiene a su propio alcance menos 0,5 m (el Yo astral, a 3,5 o 5,5 m).
- **Blanco:** primero lanzadores y tiradores (Hechicero, Cantor, Druida, Artificiero; criaturas con un ataque a distancia en su ficha) y después el de menos PV; se prefiere el marcado por la Finta. Estando trabado solo cambia a otro blanco fuera de su alcance si es un lanzador o tiene la mitad de PV o menos, y solo se arriesga a un ataque de oportunidad con más del 50 % de sus PV.
- **Retirada:** con 25 % de PV o menos, trabado y con algún aliado por encima de ese umbral, una vez por combate. Si nadie le cobraría el movimiento, ataca y se aleja; si no, gasta la acción en `retirarse` y se aleja. Después no vuelve a la refriega (salvo que lo alcancen) mientras quede un aliado entero.
- **Ataque de oportunidad:** al salir del alcance, un ataque cuerpo a cuerpo con la reacción (`atacar {reaccion: true}`), uno por asalto y combatiente. Hasta 2 m decide `provocados()` del motor; para el alcance largo del Yo astral el simulador lo comprueba con las mismas excepciones (Paso tambaleante, Danza marchita, retirada).
- El Maestro borracho usa además el **Remolino** (sin usos, la Finta); `--sin-remolino` lo quita.

**Cómo se midió.** `npx tsx tests/balance/simular.ts --subclase --n-sub 1000 --niveles-sub 5,9,13,17 --refs , --oportunidad --semilla 1` (y 2), con la dureza de partida nueva y con `--sin-dureza`. Ruido de una celda: ±3,1 puntos. Cada celda es Δ victorias (Δ PV restantes) frente al Flagelante base, semilla 1 / semilla 2.

**Con dureza (partida nueva):**

| Nivel | Base: victorias · PV (s1 / s2) | Merced | Yo astral | Dragón ascendente | Maestro borracho |
|---|---|---|---|---|---|
| 5 | 84,6 · 66,2 / 84,3 · 68,0 | +0,1 (+1,6) / +0,4 (+2,0) | −0,2 (−1,5) / +1,0 (−1,6) | +0,8 (+1,7) / +1,6 (+1,2) | +0,5 (+1,0) / +1,2 (+0,3) |
| 9 | 84,8 · 70,4 / 87,0 · 73,1 | −0,3 (+3,7) / +0,2 (+3,5) | −0,3 (−0,1) / +0,5 (+0,3) | +0,9 (+2,9) / +1,2 (+2,1) | +0,3 (+0,8) / +0,6 (+0,8) |
| 13 | 91,2 · 79,1 / 90,8 · 80,1 | +0,8 (+3,6) / +0,7 (+3,2) | +0,1 (+0,3) / +1,0 (+0,6) | +1,9 (+2,7) / +1,5 (+2,8) | −0,1 (−0,2) / +1,1 (+0,3) |
| 17 | 93,3 · 83,6 / 95,0 · 85,4 | +1,2 (+3,6) / +1,1 (+3,4) | +1,9 (+1,7) / +1,0 (+0,9) | +2,9 (+3,2) / +1,8 (+2,9) | +0,9 (+0,1) / +0,4 (−0,3) |

**Sin dureza:**

| Nivel | Base: victorias · PV (s1 / s2) | Merced | Yo astral | Dragón ascendente | Maestro borracho |
|---|---|---|---|---|---|
| 5 | 95,2 · 86,5 / 95,8 · 86,4 | 0,0 (+0,6) / −0,2 (+0,7) | −0,5 (−2,0) / −1,0 (−1,3) | +0,8 (+1,0) / −0,2 (+0,7) | +0,1 (+0,3) / +0,2 (+0,2) |
| 9 | 99,6 · 93,6 / 99,9 · 94,4 | −0,1 (+1,3) / −0,1 (+1,2) | −0,4 (−1,5) / 0,0 (−0,8) | +0,2 (+0,9) / 0,0 (+1,1) | −0,3 (+0,2) / 0,0 (+0,5) |
| 13 | 100,0 · 96,8 / 100,0 · 97,0 | 0,0 (+1,0) / 0,0 (+1,0) | −0,1 (−0,7) / −0,1 (−0,7) | 0,0 (+0,5) / 0,0 (+0,5) | −0,1 (0,0) / 0,0 (0,0) |
| 17 | 100,0 · 97,8 / 100,0 · 97,9 | 0,0 (+0,8) / 0,0 (+0,9) | 0,0 (−0,4) / 0,0 (−0,3) | 0,0 (+0,6) / 0,0 (+0,5) | 0,0 (+0,1) / 0,0 (−0,1) |

**Para comparar, los mismos comandos sin `--oportunidad`, con dureza:**

| Nivel | Base: victorias · PV (s1 / s2) | Merced | Yo astral | Dragón ascendente | Maestro borracho |
|---|---|---|---|---|---|
| 5 | 85,2 · 66,2 / 85,0 · 67,2 | +0,5 (+2,4) / +1,0 (+3,1) | 0,0 (0,0) / 0,0 (0,0) | +1,5 (+1,8) / +1,2 (+1,7) | 0,0 (0,0) / 0,0 (0,0) |
| 9 | 85,1 · 70,5 / 88,3 · 73,6 | +0,5 (+4,9) / 0,0 (+4,5) | +0,3 (+1,2) / +0,5 (+1,1) | +0,9 (+2,2) / +1,1 (+1,7) | +0,4 (+0,3) / 0,0 (−0,5) |
| 13 | 90,5 · 78,8 / 91,0 · 79,7 | +1,5 (+4,9) / +1,4 (+4,6) | +0,9 (+1,6) / +0,5 (+1,2) | +1,9 (+3,0) / +1,9 (+2,3) | +0,7 (+0,3) / +0,5 (+0,1) |
| 17 | 93,2 · 82,6 / 94,7 · 84,7 | +2,0 (+5,6) / +1,3 (+5,0) | +2,6 (+3,2) / +1,7 (+2,8) | +3,5 (+4,7) / +1,9 (+3,3) | +0,3 (+0,7) / +0,1 (+0,4) |

**Sin dureza y sin `--oportunidad`:**

| Nivel | Base: victorias · PV (s1 / s2) | Merced | Yo astral | Dragón ascendente | Maestro borracho |
|---|---|---|---|---|---|
| 5 | 96,6 · 87,9 / 95,8 · 87,4 | −0,3 (+0,8) / 0,0 (+0,9) | 0,0 (0,0) / 0,0 (0,0) | +0,4 (+1,0) / +0,3 (+0,9) | 0,0 (0,0) / 0,0 (0,0) |
| 9 | 99,0 · 93,7 / 99,8 · 95,2 | +0,1 (+1,6) / −0,1 (+1,2) | +0,1 (+0,5) / 0,0 (+0,4) | +0,2 (+0,7) / +0,1 (+0,7) | −0,2 (0,0) / 0,0 (+0,3) |
| 13 | 99,9 · 96,8 / 100,0 · 96,9 | +0,1 (+1,1) / 0,0 (+1,1) | 0,0 (+0,4) / 0,0 (+0,3) | 0,0 (+0,5) / 0,0 (+0,5) | 0,0 (+0,1) / 0,0 (0,0) |
| 17 | 100,0 · 97,7 / 100,0 · 97,9 | 0,0 (+1,0) / 0,0 (+0,9) | 0,0 (+0,3) / 0,0 (+0,3) | 0,0 (+0,6) / 0,0 (+0,4) | 0,0 (0,0) / 0,0 (0,0) |

**Lectura.** Las cuatro subclases quedan dentro de ±8 puntos en los cuatro niveles (máximo +3,5 sin el modelo, +2,9 con él: Dragón, nivel 17). **El Maestro borracho sigue casi plano** (de −0,3 a +1,2 puntos de victoria), y el Remolino no le suma (`--sin-remolino`, niveles 13 y 17: +0,6 a +0,9 con dureza). En este modelo los ataques de oportunidad son pocos (alrededor de 1 por combate), así que moverse sin provocar vale poco. El Yo astral pierde hasta 2 puntos de PV en algunas celdas sin dureza; en victorias no se mueve más allá del ruido salvo −1,0 en una celda. Sin dureza el grupo gana el 95-100 % y esa columna casi no distingue nada. No se propone ningún ajuste de cifras.

**Supuestos y límites.** Los umbrales (25 %, 50 %, mitad de PV) son una política elegida, no una regla, y no se ha medido su sensibilidad. Sin cobertura, terreno, flanqueo, carrera, sorpresa ni ataques a distancia de las criaturas; nadie se mueve para curar (el Bálsamo solo llega si el herido ya está a 2 m); la retirada caducada del turno anterior la borra el simulador al empezar el turno (el motor la conserva hasta que el combatiente ataca o actúa). Con el modelo, algunos combates no terminan en 20 asaltos (hasta 12 de 1000 por celda; cuentan como no victoria). En este modo la formación inicial se escribe directamente en el plano, porque `plano {poner}` de «Lobo 2» borra el punto de «Lobo».

**Aviso sobre las referencias de la tabla de arriba.** En `--subclase` las columnas de Degollador, Berserker y Mercenario usan un grupo de **3** PJ en 2 de las 5 composiciones (se quita al Flagelante y a la clase de referencia antes de completar), así que su desventaja frente al Flagelante base está inflada y la frase «el Flagelante es la clase de mejor resultado» no queda probada. No afecta a las comparaciones entre columnas de Flagelante (siempre 4 PJ).

## 48. Votos vinculantes a la magia (decisión del usuario; propuesta a confirmar; solo partidas nuevas; `reglas_votos` 1)

Reglas en `docs/VOTOS.md`; código en `src/votos_base.ts` (catálogo, bonos, maldición, ecos) y `src/votos.ts` (botín, sellar/romper/expiar/disolver). Sin herramientas nuevas (89): va en `modificar_personaje {voto}`. Beneficio aplicado por el motor real (ataque en `atacar`, daño, salvaciones, pruebas de habilidad, lanzamiento y CD de hechizos); la maldición resta al atributo en `valor()`.

**Cómo se midió.** `npx tsx tests/balance/simular.ts --votos --n-votos 1000 --niveles-votos 1,3,5,9,13,17 --lista-votos hierro,sangre,piedad,temple,pobreza,hilo,verdad` (semilla 1, motor real, encuentros del sorteo real sin jefes, veteranía «curtido»; los **cuatro** PJ llevan el mismo voto —el peor caso, un grupo entero con voto—; mismos dados y encuentros que la columna sin voto; ruido de una celda ±3,1 puntos). Segunda pasada con el **tributo de Sangre simulado** (el primer combate del día empieza con el 80 % de los PV).

| Nivel | Sin voto | Hierro (ataque +1/+1/+2) | Piedad (daño +1/+1/+2) | Sangre (ataque y daño), sin tributo | Sangre con tributo del 20 % |
|---|---|---|---|---|---|
| 1 | 82 % · PV 56 % | 84 % (+2,3) | 85 % (+3,6) | 88 % (+6,1) | 85 % (+2,8) · PV 47 % (−9,1) |
| 3 | 94 % · 74 % | 96 % (+1,2) | 96 % (+1,9) | 96 % (+2,0) | 95 % (+0,7) · PV 59 % (−14,6) |
| 5 | 96 % · 85 % | 97 % (+0,9) | 97 % (+1,5) | 98 % (+2,0) | 96 % (+0,1) · PV 68 % (−16,7) |
| 9 | 99 % · 93 % | 99 % (+0,3) | 100 % (+0,5) | 99 % (+0,3) | 99 % (+0,2) · PV 75 % (−17,9) |
| 13 | 100 % · 96 % | 100 % (+0,0) | 100 % (+0,2) | 100 % (+0,2) | 100 % (+0,1) · PV 77 % (−18,6) |
| 17 | 100 % · 97 % | 100 % (+0,0) | 100 % (+0,0) | 100 % (+0,0) | — |

Temple, Pobreza, Hilo, Verdad, Vigilia y Camino dan **+0,0** en el simulador: sus beneficios son salvaciones, pruebas de habilidad o hechizos contra criaturas, que el simulador no tira (las llama el DM; el simulador no resuelve el daño de los hechizos). Su valor es de exploración y social, no de combate.

**Lectura.** Meta del encargo: ganancia **≤ +4 puntos en los niveles 5-13**. Se cumple con holgura: el máximo es **+2,0 puntos** (Sangre sin tributo, nivel 5) y baja a +0,2 en el 13, porque el grupo ya gana casi siempre. Con el tributo, Sangre cae a +0,1 / +0,2 puntos y **−16,7 / −18,6 puntos de PV restantes** en el primer combate: el voto cuesta de verdad. En el nivel 1 (fuera del rango pedido) Sangre sin tributo llega a +6,1; con tributo, +2,8 (y −9 puntos de PV). Por eso el coste de sellar (ofrenda de 100 + 50 × nivel po, 4 h y negociación, o un papel raro) se queda alto frente a una ganancia pequeña: el valor del voto es de carácter más que de potencia.

**Botín.** `t-votos` mide con dados reales (1.200 botines por celda): jefe de peligro 4 ≈ 14 % de los botines llevan un papel de voto (banda 8-22 %), hallazgo de peligro 3 ≈ 3 % (1,2-6,5 %); saqueos, tiendas, peligro 1, categorías sin «documento» y equipo pedido: 0. El 75 % pergaminos y el 25 % grimorios.

**Aserciones y tamaño.** El prompt fijo `sistemaWeb()` **no crece: 59.454 caracteres (neto +0)**; el catálogo compacto (`catalogoCompacto()`) crece 119 caracteres (29.086 → 29.205: el tema `votos` , la firma de `voto` y una línea en la descripción de `modificar_personaje`). Todo el detalle va en `consultar_reglas {tema: "votos"}` y en los retornos de herramienta; `t-votos` fija el tope de `sistemaWeb()` en 59.454 + 100.

## 49. Segador de Neter: reglas nuevas (decisión del usuario; números a confirmar; solo partidas nuevas; `reglas_segador` 1)

Reglas en `docs/SEGADOR.md`. La Descarga sobrenatural pasa a daño de **fuerza en todas las partidas** (antes contundente: la armadura la frenaba).

**Cómo se midió.** `npx tsx tests/balance/simular.ts --segador` (n = 1000 por celda, semillas 1 y 2, encuentros del sorteo real sin jefes, veteranía «curtido»; con la dureza de partida nueva y con `--sin-dureza`). El Segador ocupa el último puesto del grupo; «sin Segador» es la media de Degollador, Berserker de Ceniza y Mercenario del Cuervo en ese puesto, con los mismos dados. Celdas de Actual y Nuevo: diferencia en puntos de victoria contra «sin Segador». Ruido de una celda: ±3,1 puntos. El «actual» usa sus invocaciones de siempre y la Descarga ya de fuerza.

**Política del simulador.** Descarga si no tiene a nadie a 3 m; si no, guadaña. Avatar en su primer turno; Quemar un alma cada asalto que puede (curarse con media vida o menos, si no +2d8 al golpe); Guardia declarada; Siega con 2+ enemigos; sella un alma (nivel 7+) cuando no le queda ninguna. «Con freno»: no gasta lo que lo llevaría a 15 de Deuda; «sin freno» gasta igual. «2 almas guardadas»: empieza el combate con dos almas segadas (caso favorable al Segador).

**Con la dureza de partida nueva** (semilla 1 / semilla 2)

| Nivel | Sin Segador | Actual | Nuevo (2 almas guardadas) | Nuevo (0 almas) | Deuda media: nuevo (0 almas) | Cobros /100 combates nuevo · sin freno |
|---|---|---|---|---|---|---|
| 1 | 79,5 % / 78,8 % | −2,0 / −1,0 | −2,0 / −1,0 | −2,0 / −1,0 | 0,5 (0,5) | 0,0 · 0,0 |
| 5 | 83,7 % / 83,3 % | +0,3 / −0,2 | −0,1 / +0,3 | −0,1 / +0,3 | 1,2 (1,2) | 0,0 · 0,0 |
| 9 | 83,8 % / 85,4 % | +0,2 / −0,6 | +0,9 / +0,1 | +0,4 / +0,1 | 5,6 (6,2) | 2,1 · 32,2 |
| 13 | 91,0 % / 87,8 % | −0,2 / −0,1 | +0,6 / +0,6 | +0,5 / +0,7 | 6,0 (6,9) | 5,2 · 42,2 |
| 17 | 93,0 % / 92,8 % | −0,2 / −0,1 | +1,8 / +1,9 | +2,0 / +1,7 | 10,0 (10,5) | 1,6 · 131,0 |

**Sin dureza (--sin-dureza)** (semilla 1 / semilla 2)

| Nivel | Sin Segador | Actual | Nuevo (2 almas guardadas) | Nuevo (0 almas) | Deuda media: nuevo (0 almas) | Cobros /100 combates nuevo · sin freno |
|---|---|---|---|---|---|---|
| 1 | 82,3 % / 82,1 % | −1,7 / −1,3 | −1,7 / −1,3 | −1,7 / −1,3 | 0,5 (0,5) | 0,0 · 0,0 |
| 5 | 95,7 % / 96,0 % | −0,2 / −1,5 | −1,0 / −1,8 | −1,0 / −1,8 | 1,3 (1,3) | 0,0 · 0,0 |
| 9 | 99,3 % / 99,2 % | −0,1 / −0,2 | +0,1 / +0,0 | −0,1 / −0,2 | 2,6 (2,9) | 0,1 · 1,9 |
| 13 | 99,9 % / 99,9 % | −0,1 / +0,0 | +0,0 / +0,1 | +0,1 / −0,1 | 4,8 (5,7) | 0,2 · 2,8 |
| 17 | 100,0 % / 100,0 % | +0,0 / +0,0 | +0,0 / +0,0 | +0,0 / +0,0 | 10,8 (11,2) | 0,0 · 64,4 |

**Meta (±8 puntos del grupo sin él): se cumple en todas las celdas**; el máximo es ±2,0. No se recortó nada. El Segador actual también estaba dentro.

**Con `--oportunidad`** (movimiento real y ataques de oportunidad, §47.1; n = 1000, semillas 1 / 2, dureza nueva): nivel 9, actual −0,1 / −0,2 y nuevo +0,0 / +0,7 (PV restantes +1,8 / +2,3 sobre sin Segador); nivel 13, actual −0,2 / −0,1 y nuevo +0,4 / +1,5 (PV +2,5 / +2,8). La guadaña usa su alcance de 3 m. El **Paso entre tumbas** casi no se usa (20 saltos en 8.000 combates con él): la política solo salta si hay un aliado sin rivales a 3 m, así que su valor **no queda medido**.

**Efecto de cada pieza** (nuevo menos nuevo sin ella; victorias / PV restantes, en puntos; media de las dos semillas). «Deuda» compara con un Segador al que se le borra la Deuda cada turno: negativo = lo que cuesta.

| Nivel (con dureza) | Deuda | Invocaciones nuevas | Quemar un alma | Guadaña hambrienta | Avatar |
|---|---|---|---|---|---|
| 1 | +0,0 / +0,0 | +0,0 / +0,0 | +0,0 / +0,0 | +0,0 / +0,0 | +0,0 / +0,0 |
| 5 | +0,0 / +0,0 | +0,0 / +0,5 | +0,0 / +0,0 | +0,0 / +0,0 | +0,0 / +0,0 |
| 9 | −0,4 / −0,0 | +0,4 / +0,6 | −0,1 / +1,5 | +0,0 / +0,0 | +0,0 / +0,0 |
| 13 | −0,9 / −0,6 | +0,0 / +0,2 | −0,0 / +0,8 | +0,4 / +0,2 | +0,0 / +0,0 |
| 17 | −1,2 / −0,3 | −0,1 / +0,4 | −0,4 / +0,5 | +0,7 / +0,7 | +0,2 / +0,6 |

| Nivel (sin dureza) | Deuda | Invocaciones nuevas | Quemar un alma | Guadaña hambrienta | Avatar |
|---|---|---|---|---|---|
| 1 | +0,0 / +0,0 | +0,0 / +0,0 | +0,0 / +0,0 | +0,0 / +0,0 | +0,0 / +0,0 |
| 5 | +0,0 / +0,0 | −0,5 / −0,2 | +0,0 / +0,0 | +0,0 / +0,0 | +0,0 / +0,0 |
| 9 | +0,1 / −0,0 | +0,2 / +0,2 | +0,2 / +0,6 | +0,0 / +0,0 | +0,0 / +0,0 |
| 13 | −0,0 / −0,1 | +0,0 / +0,0 | +0,0 / +0,3 | +0,0 / +0,0 | +0,0 / +0,0 |
| 17 | +0,0 / +0,1 | +0,0 / +0,1 | +0,0 / +0,3 | +0,0 / +0,1 | +0,0 / +0,2 |

**Lectura.** El Segador aporta aguante más que victorias: en los niveles 9-17 con dureza el grupo acaba con 1,5-2,6 puntos más de PV que sin él (en el nivel 1, unos 2 menos). La Guadaña hambrienta suma hasta +0,7 puntos de victoria al 17; la Deuda resta hasta 1,2 (desventaja en salvaciones de SAB a partir de 10). El freno importa: sin él, Neter cobra hasta 1,3 veces por combate al nivel 17 (Avatar 10 + Piel de hueso 4 ya dejan la Deuda en 14) y le quita la guadaña o PV.

**Lo que el simulador NO mide:** el valor de sellar (quitar habilidades: las criaturas simuladas solo atacan), la opción «salvacion» de Quemar un alma (casi no se tiran salvaciones), Cosecha amarga por separado, el cobro que envejece, las invocaciones de fuera de combate, la economía de almas entre combates ni entregarlas en la tumba, jefes, y combates encadenados (la Deuda empieza en 0 en cada uno). Los avisos «no termina en 20 asaltos» y el rechazo de la Falsa hidra salen también en las columnas de referencia.

Las tablas se midieron antes de fusionar la entrada 148 del README (alcance real y retirada que caduca); repetidas después a niveles 9, 13 y 17 (semilla 1) los deltas cambian como mucho 0,3 puntos, y las de `--oportunidad` salen iguales.

## 50. Subclases del Segador (decisión del usuario; cifras: propuesta a confirmar; solo partidas nuevas; `reglas_segador` 2)

Reglas en `docs/SEGADOR_SUBCLASES.md`. Medición: `tests/balance/simular.ts --subseg` (el grupo de §49 con el Segador nuevo en el último puesto, sin subclase y con cada una; mismos dados y encuentros; dureza de partida nueva; 2 almas guardadas; n=1000 por celda, ruido ±3,1). La tabla principal y `--segador` dan la misma salida que antes del cambio.

Victorias% con semilla 1 / semilla 2 (entre paréntesis, puntos frente a «sin subclase»):

| Nivel | Sin subclase | Filo | Sembrador | Pastor | Acreedor |
|---|---|---|---|---|---|
| 5 | 83,8 / 83,8 | 83,8 / 84,1 (0 / +0,3) | 84,0 / 84,2 (+0,2 / +0,4) | 84,7 / 84,8 (+0,9 / +1,0) | 83,8 / 83,8 (0 / 0) |
| 9 | 84,6 / 85,6 | 84,6 / 85,7 (0 / +0,1) | 84,5 / 86,0 (−0,1 / +0,4) | 84,8 / 86,8 (+0,2 / +1,2) | 84,9 / 85,8 (+0,3 / +0,2) |
| 13 | 91,7 / 88,4 | 92,2 / 88,4 (+0,5 / 0) | 92,1 / 88,5 (+0,4 / +0,1) | 92,3 / 89,3 (+0,6 / +0,9) | 92,6 / 89,4 (+0,9 / +1,0) |
| 17 | 94,9 / 94,9 | 95,4 / 95,2 (+0,5 / +0,3) | 95,7 / 95,2 (+0,8 / +0,3) | 96,0 / 95,1 (+1,1 / +0,2) | 96,5 / 96,2 (+1,6 / +1,3) |
| 9 con `--oportunidad` | 83,3 / 85,3 | 83,3 / 85,3 (0 / 0) | 82,9 / 84,9 (−0,4 / −0,4) | 84,4 / 85,3 (+1,1 / 0) | 83,0 / 85,1 (−0,3 / −0,2) |
| 13 con `--oportunidad` | 91,3 / 89,2 | 91,8 / 89,2 (+0,5 / 0) | 92,0 / 89,3 (+0,7 / +0,1) | 92,2 / 89,0 (+0,9 / −0,2) | 92,2 / 89,6 (+0,9 / +0,4) |

PV restantes% · Deuda media al acabar · cobros de Neter por 100 combates (semilla 1):

| Nivel | Sin subclase | Filo | Sembrador | Pastor | Acreedor |
|---|---|---|---|---|---|
| 5 | 64,9 · 1,2 · 0 | 65,2 · 1,2 · 0 | 64,7 · 1,2 · 0 | 67,4 · 1,3 · 0 | 64,9 · 0,3 · 0 |
| 9 | 70,9 · 5,6 · 2,5 | 71,1 · 5,3 · 2,4 | 71,0 · 5,8 · 3,8 | 72,9 · 4,8 · 2,1 | 71,0 · 2,1 · 2,1 |
| 13 | 80,5 · 5,9 · 5,2 | 80,7 · 5,7 · 5,1 | 81,3 · 5,8 · 5,2 | 82,2 · 5,1 · 3,7 | 81,0 · 1,3 · 3,9 |
| 17 | 85,0 · 9,8 · 1,9 | 85,6 · 9,1 · 0,7 | 85,9 · 10,0 · 2,6 | 86,5 · 9,6 · 1,4 | 86,4 · 2,6 · 0,4 |

**Conclusión: las cuatro están dentro de ±8 (la mayor diferencia es +1,6); no se recortó ninguna cifra.** La tabla discrimina poco: con 83-96% de victorias y un solo puesto de cuatro, un rasgo tiene poco margen. La diferencia más clara está en la Deuda (el Acreedor la deja en la cuarta parte: los pagos dobles) y en los PV (Pastor, +1 a +2,5).

**No lo modela el simulador:** Ojos de la sombra; el valor de la Deuda baja fuera del combate (Sigilo, salvaciones); la Savia o la Raíz de vida entre combates; la elección táctica de a quién marcar, distraer o curar (usa una política fija); las raíces cortando el paso (solo impiden que el retenido se recoloque); y la Cosecha total solo la usa con 3 o más enemigos encima (o sola al entrar en el Avatar). Algunos combates (menos del 1%) no terminan en 20 asaltos, también sin subclase.

### 50.1 Acreedor: tope de Deuda traspasada de 6 a 3 (decisión del usuario; `reglas_segador` 3)

Solo en partidas nuevas; las de la versión 2 conservan el 6. Mismo método (`--subseg --variantes sinSub,acreedor`, n=1000, semillas 1 / 2). Las filas «Acreedor» de las tablas de arriba son las del tope 6 (se volvieron a medir a niveles 9-17 antes del cambio y salen igual); en el 5 no hay traspaso.

| Nivel | Sin subclase | Acreedor, tope 6 | Acreedor, tope 3 |
|---|---|---|---|
| Victorias% 9 | 84,6 / 85,5 | 84,9 / 85,8 | 84,6 / 85,6 |
| Victorias% 13 | 91,7 / 88,4 | 92,6 / 89,4 | 92,3 / 89,0 |
| Victorias% 17 | 94,9 / 94,9 | 96,5 / 96,2 | 96,1 / 96,2 |
| Deuda media 9 | 5,6 / 5,6 | 2,1 / 1,9 | 2,4 / 2,2 |
| Deuda media 13 | 5,9 / 6,3 | 1,3 / 1,6 | 1,4 / 1,8 |
| Deuda media 17 | 9,8 / 9,8 | 2,6 / 2,5 | 2,8 / 2,7 |
| Cobros de Neter por 100 combates, 9 | 2,4 / 2,0 | 2,1 / 1,7 | 4,5 / 3,7 |
| Cobros, 13 | 5,2 / 3,6 | 3,9 / 4,8 | 4,3 / 2,2 |
| Cobros, 17 | 1,9 / 1,8 | 0,4 / 0,7 | 0,7 / 0,2 |
| Traspasos por 100 combates, 9 / 13 / 17 (semilla 1) | — | 190 / 32 / 108 | 153 / 20 / 79 |

El tope nuevo quita como mucho 0,4 puntos de victorias. La Deuda al acabar sube 0,1-0,3. Lo que más cambia son los cobros en el nivel 9, que se doblan (sigue en menos de 5 por cada 100 combates): hay menos salida para la Deuda antes de llegar a 15.

## 51. Subclases contra jefes (medición; no cambia ninguna regla)

`tests/balance/simular.ts --jefes` (apagado por defecto; las demás tablas dan la misma salida). Grupo de 4 con la clase medida en el último puesto, dureza de partida nueva, veteranía curtido, 2 almas guardadas, tope de 40 asaltos (con 20, Kharoth dejaba muchos empates), n=1000 por celda, semillas 1 / 2 (ruido ±3,1). Jefes (se rotan por combate; la misma lista para todas las subclases), elegidos para que la clase base gane entre el 35 y el 70 %:

| Nivel | Jefes |
|---|---|
| 5 | Hugin · Vaskar · La Madre de los Hambrientos |
| 9 | El Juez Sin Ojos |
| 13 | El Juez · Kharoth · Kuru |
| 17 | Juez + Vaerth · Juez + Khosrau · Kharoth + Vaskar · Kharoth + Hugin (de dos en dos: ningún jefe solo deja margen) |

**El simulador no usa** las habilidades de los jefes, sus acciones legendarias, rasgos activos ni guaridas; solo su línea de ataques. Quedan fuera, entre otras: Veredicto, Confesión, Dictar sentencia y Convocar (Juez); Aliento del sol muerto, Palabra del dios devorado y Presencia terrible (Kharoth); Danza de las cien heridas, Humo y Estocada (Kuru); Aullido y Desgarrar la garganta (Vaskar); Abrazo, Vómito y Marea (Madre); Robar esencia (Vaerth); golems, djinn y Remolino de acero (Khosrau); Orden de retirada (Hugin). Los jefes reales pegan bastante más.

Victorias% semilla 1 / 2 (puntos frente a la base):

| Segador | 5 | 9 | 13 | 17 |
|---|---|---|---|---|
| Sin subclase | 45,7 / 45,6 | 53,2 / 54,5 | 57,6 / 58,9 | 68,1 / 67,3 |
| Filo | +0 / +0 | +2,5 / +0,4 | +0,5 / +1,5 | +2,7 / +2,4 |
| Sembrador | +0 / +0 | −1,6 / −4,1 | +0,2 / −0,2 | +1,4 / +3,8 |
| Pastor | **+9,9 / +8,3** | **+9,7 / +9,0** | +7,1 / +6,3 | +7,0 / +7,6 |
| Acreedor | +0 / +0 | +3,1 / +2,8 | +4,0 / +3,3 | **+12,0 / +14,1** |

| Flagelante | 5 | 9 | 13 | 17 |
|---|---|---|---|---|
| Sin subclase | 62,5 / 63,2 | 51,4 / 55,5 | 59,7 / 58,6 | 62,2 / 61,7 |
| Merced | +0,6 / +0,6 | +3,7 / +4,1 | +5,7 / +5,4 | **+22,8 / +22,7** |
| Yo astral | +0 / +0 | +10,8 / +5,0 | +4,7 / +5,6 | **+16,7 / +17,0** |
| Dragón | +3,8 / +2,3 | +10,3 / +4,8 | +5,3 / +8,4 | **+20,6 / +20,1** |
| Maestro borracho | +0 / +0 | +7,6 / +3,2 | +0,9 / +3,8 | +5,3 / +5,7 |
| Borracho con `--oportunidad` (contra base con `--oportunidad`) | +3,5 / +2,3 | +6,6 / +7,8 | +4,9 / +5,2 | **+12,4 / +13,3** |

PV restantes% (semilla 1), en el orden de las filas: Segador 5: 20 · 20 · 20 · 27 · 20; 9: 26 · 27 · 25 · 33 · 28; 13: 33 · 34 · 33 · 38 · 36; 17: 34 · 36 · 36 · 39 · 43. Flagelante 5: 33 · 34 · 33 · 36 · 33; 9: 25 · 28 · 31 · 30 · 28; 13: 33 · 38 · 36 · 38 · 34; 17: 24 · 49 · 37 · 39 · 28.

**Fuera de ±8:** las tres primeras del Flagelante a nivel 17, el Acreedor a 17 y el Pastor a 5-9 (por poco). Ninguna de las del Filo o el Sembrador. A nivel 17 los combates duran 16-19 asaltos, así que lo que se repite cada asalto pesa más que en §47 y §50.

**Propuestas (sin aplicar; semilla 1, nivel 17 salvo que se diga):**

| Cambio probado | Antes | Después |
|---|---|---|
| Yo astral rango 4: Ráfaga 4d8 → 3d8 y 3 → 2 usos | +16,7 | +8,6 |
| Acreedor: *Que pague la marca* 4d6 → 2d6 | +12,0 | +10,5 |
| Acreedor: lo anterior y sin *Deuda afilada* | +12,0 | +5,9 |
| Merced rango 4: un solo aliado, Bálsamo 3 → 2, Intercesión 2 → 1 | +22,8 | +18,2 |
| Merced: lo anterior y Mano piadosa 2d6 → 1d8 | +22,8 | +15,1 (aún fuera) |
| Dragón rango 4: golpe 1d8 → 1d6 y Aliento 2 → 1 uso | +20,6 | +16,6 (aún fuera) |
| Pastor: sombra con 4 PV menos y menos daño (niveles 5 / 9 / 17) | +9,9 / +9,7 / +7,0 | +9,6 / +9,7 / +4,9 |

En niveles bajos la sombra aporta porque el jefe gasta un ataque en ella (el simulador lo deja elegirla); sus PV casi no cuentan, así que a 5-9 no hay ajuste de cifras que lo cambie.

## 52. Fuerza mermada (decisión del usuario; solo partidas nuevas; `reglas_fuerza` 1)

`npx tsx tests/balance/simular.ts --fuerza --semilla 1` (y 2). Mismo sorteo sin jefes y mismos dados, sin y con la regla, sobre la
dureza de partida nueva; n=1000 por celda, veteranía curtido.

| Nivel | Victorias % sin → con (s.1 / s.2) | PV restantes % sin → con (s.1 / s.2) | FUE perdida por combate, grupo (s.1 / s.2) | Combates con pérdida % | Caídos sin fuerzas por 100 |
|---|---|---|---|---|---|
| 1 | 81,6 → 81,6 / 81,4 → 81,4 | 52,1 → 52,1 / 52,2 → 52,2 | 0,06 / 0,05 | 5,5 / 5,1 | 0 |
| 5 | 85,2 → 85,2 / 85,0 → 85,0 | 59,0 → 59,0 / 59,5 → 59,4 | 0,10 / 0,10 | 9,2 / 9,2 | 0 |
| 9 | 85,1 → 85,1 / 86,2 → 86,1 | 62,9 → 62,9 / 64,8 → 64,8 | 0,20 / 0,17 | 16,4 / 15,0 | 0 |
| 13 | 87,4 → 87,4 / 89,0 → 89,0 | 69,2 → 69,2 / 70,9 → 70,9 | 0,20 / 0,21 | 17,4 / 18,3 | 0 |

Dentro de un combate la regla apenas pesa: no se ajusta nada. **No modela** lo que se acumula entre combates sin descanso largo, el
hambre, la sed ni las enfermedades, que es donde puede llegar a notarse.

## 53. Fuerza ligada al estado y drenaje de Fuerza (decisión del usuario; solo partidas nuevas; `reglas_fuerza` 2)

`docs/FUERZA.md`. `npx tsx tests/balance/simular.ts --drenaje --semilla 1` (y 2) y `--fuerza`; n=1000 por celda, veteranía curtido.

**Drenaje** (grupo de 4; mismos grupos y dados, las dos columnas con la versión 2; 1-2 ghuls, una sola de las otras; la simulación
usa solo sus ataques, sin habilidades; el Wendigo muerde con el primer golpe y araña con el segundo en las dos columnas):

| Criatura · nivel | Victorias % sin → con (s.1 / s.2) | PV restantes % sin → con (s.1 / s.2) | FUE drenada por combate, grupo | Combates con drenaje % | Caídos sin fuerzas por 100 |
|---|---|---|---|---|---|
| Ghul 1 | 99,8 → 99,8 / 99,7 → 99,6 | 85,7 → 85,8 / 86,0 → 86,1 | 0,28 / 0,28 | 25 / 24 | 0 / 0 |
| Ghul 3 | 100 → 100 / 100 → 100 | 92,0 → 92,2 / 92,3 → 92,3 | 0,31 / 0,33 | 26 / 28 | 0 / 0 |
| Ghul 5 | 100 → 100 / 100 → 100 | 97,5 → 97,5 / 97,5 → 97,6 | 0,11 / 0,12 | 10 / 11 | 0 / 0 |
| Banshee 5 | 3,6 → 4,3 / 3,6 → 3,6 | 1,1 → 1,2 / 0,9 → 1,2 | 9,5 / 9,6 | 99 / 99 | 7 / 8 |
| Banshee 7 | 37,2 → 34,9 / 38,6 → 35,3 | 14,9 → 14,1 / 15,6 → 14,4 | 11,3 / 11,3 | 99 / 99 | 19 / 19 |
| Banshee 9 | 35,7 → 33,7 / 34,9 → 33,2 | 13,2 → 12,8 / 13,2 → 12,8 | 10,8 / 11,0 | 99 / 99 | 18 / 18 |
| Banshee 13 | 91,3 → 90,5 / 91,0 → 88,3 | 47,9 → 47,2 / 48,6 → 46,3 | 9,8 / 10,1 | 99 / 99 | 28 / 30 |
| Wendigo 5 | 82,3 → 82,9 / 85,1 → 84,1 | 41,1 → 40,9 / 43,6 → 42,9 | 6,1 / 6,0 | 95 / 95 | 5 / 5 |
| Wendigo 7 | 97,1 → 97,4 / 97,7 → 97,3 | 62,0 → 62,1 / 63,4 → 62,9 | 5,2 / 5,4 | 91 / 93 | 9 / 10 |
| Wendigo 9 | 99,2 → 99,5 / 98,7 → 98,7 | 67,4 → 67,1 / 65,8 → 65,6 | 4,9 / 5,1 | 90 / 92 | 9 / 11 |
| Wendigo 13 | 100 → 100 / 100 → 100 | 80,5 → 80,6 / 80,2 → 80,1 | 4,3 / 4,1 | 88 / 87 | 15 / 14 |
| Lich 9 | 97,1 → 95,1 / 97,6 → 94,6 | 60,4 → 57,4 / 60,6 → 57,9 | 10,5 / 10,2 | 99 / 99 | 46 / 43 |
| Lich 13 | 100 → 100 / 100 → 100 | 75,5 → 71,8 / 75,8 → 72,7 | 10,3 / 9,9 | 99 / 99 | 60 / 57 |
| Lich 17 | 100 → 100 / 100 → 100 | 82,2 → 80,7 / 82,0 → 80,6 | 9,6 / 9,6 | 99 / 100 | 67 / 65 |

Ninguna criatura quita más de 3,3 puntos de victorias: no se ajusta nada. Lo que sí se nota es el desmayo contra el Lich: a partir
del nivel 13, dos combates de cada tres dejan a alguien sin fuerzas (el grupo gana igual); cae quien tiene la Fuerza baja.

**Sorteo sin jefes** (`--fuerza`, sin y con la regla): victorias 81,6 → 81,6 / 81,4 → 81,4 (nivel 1), 85,2 → 85,3 / 85,0 → 84,9
(5), 85,1 → 85,1 / 86,2 → 86,1 (9) y 87,4 → 87,4 / 89,0 → 89,0 (13); FUE perdida por combate 0,06-0,24 y ningún desmayo.

**No modela** la recuperación entre combates, el hambre, la sed ni las enfermedades.

## 54. Recorte del nivel 17 de Merced, Yo astral, Dragón ascendente y Acreedor (decisión del usuario; solo partidas nuevas; `reglas_subclases` 2 y `reglas_segador` 4)

Objetivo: que en `--jefes` a nivel 17 ninguna pase de +12 puntos sobre su clase sin subclase (media de las semillas 1 y 2, ninguna semilla por encima de +13), tocando solo lo del nivel 17. Las partidas guardadas conservan sus cifras exactas (versiones 1 de subclases y 2-3 de Segador). Pastor, Filo, Sembrador y Maestro borracho no cambian.

| Subclase | Antes | Ahora (partidas nuevas) |
|---|---|---|
| Merced, rango 4 | Mano 2d6+SAB a dos · Bálsamo 4d6, 3 usos · Intercesión 4d8, 2 usos | Mano **1d8**+SAB a dos · Bálsamo **3d6**, **2** usos (quita dos condiciones, como antes) · Intercesión **3d8**, **1** uso |
| Yo astral, rango 4 | Ráfaga 4d8, 3 usos, 3 blancos · +1 Golpe aturdidor | Ráfaga 4d8, **2** usos, 3 blancos · +1 Golpe aturdidor |
| Dragón, rango 4 | golpe 1d8 · Aliento 5d6, 2 usos | golpe **1d6** · Aliento 5d6, **1** uso |
| Acreedor, *Que pague la marca* (se gana en el nivel 14) | la marca sufre 4d6 | la marca sufre **1d6** (desde el nivel 14) |

### Resultado (`--jefes`, n=1000, semillas 1 / 2, puntos sobre la clase sin subclase)

| Nivel 17 | Antes | Ahora | Media ahora | PV restantes% antes → ahora (semilla 1) |
|---|---|---|---|---|
| Merced | +22,8 / +22,7 | +15,5 / +15,8 | **+15,7 (no cumple)** | 48,5 → 39,3 |
| Yo astral | +16,7 / +17,0 | +11,7 / +12,3 | +12,0 | 36,8 → 33,2 |
| Dragón ascendente | +20,6 / +20,1 | +16,6 / +14,9 | **+15,8 (no cumple)** | 39,1 → 35,1 |
| Acreedor | +12,0 / +14,1 | +11,5 / +12,9 | **+12,2 (por 0,2)** | 42,5 → 41,8 |
| Maestro borracho (sin cambios) | +5,3 / +5,7 | +5,3 / +5,7 | +5,5 | 28,4 |

Flagelante sin subclase a nivel 17: 62,2 / 61,7 %. Segador sin subclase: 68,1 / 67,3 %. En los niveles 5, 9 y 13 las celdas son idénticas antes y después, en las dos semillas.

Encuentros normales a nivel 17 (`--subclase`, `--subseg`; n=1000, semillas 1 / 2, puntos sobre sin subclase): Merced +2,2 / +1,4 → +1,2 / +0,8; Yo astral +3,0 / +1,7 → +2,4 / +1,0; Dragón +3,7 / +1,9 → +2,3 / +0,9; Borracho +0,4 / +0,0 (igual); Acreedor +1,2 / +1,3 → +1,1 / +1,4.

### Qué aporta cada rasgo (nivel 17, antes del recorte; puntos que se pierden al quitarlo, semillas 1 / 2)

- **Merced:** Mano piadosa 9,0 / 8,0 · Bálsamo 5,0 / 4,7 · Intercesión 5,4 / 4,0.
- **Dragón:** golpe elemental 10,2 / 8,6 · Aliento 6,7 / 6,0 · **resistencia 0 / 0** (la línea de ataques de estos jefes no hace daño de su elemento: no explica nada de la ventaja).
- **Yo astral:** recortar solo los usos de la Ráfaga (3 → 2) quita 5,0 / 4,7; solo el dado (4d8 → 3d8), 3,0 / 3,9; los dos dejan +8,6 / +8,5. Se aplicó solo el de usos, el recorte menor que cumple.
- **Acreedor:** *Que pague la marca* entera 4,7 / 5,2 (evitar el castigo pesa; su daño casi no: con 1d2 queda en +11,1 / +12,8). *Deuda afilada* (nivel 10) 5,6 / 6,6 y *Traspasar la deuda* (nivel 6) 2,3 / 3,4.

### Por qué Merced y Dragón no llegan

El exceso viene también de los rangos 1-3, que no se tocan. Con el rango 4 igualado al rango 3 (el suelo: menos sería peor que el nivel anterior) quedan en +14,5 / +14,0 (Merced) y +15,1 / +14,9 (Dragón). Por encima de ese suelo, Merced conserva el segundo aliado de la Mano piadosa y la segunda condición del Bálsamo; el Dragón, el Aliento de 5d6.

### Propuestas (sin aplicar; cambian también niveles inferiores; semillas 1 / 2 a nivel 17)

| Cambio | Resultado |
|---|---|
| Dragón: golpe 1d4 en todos los rangos y Aliento 3d6 en los rangos 3 y 4, 1 uso | +12,7 / +11,5 (media +12,1) |
| Merced: Mano 1d6 y Bálsamo 2d6 en los rangos 3 y 4, Intercesión 2d8, rango 4 con 2 y 1 usos y dos aliados | +12,3 / +13,0 (media +12,7; aún fuera) |
| Acreedor: *Deuda afilada* con Deuda 13 da +2 en vez de +3, y la marca sufre 2d6 | +10,5 / +12,1 (media +11,3) |

**No medido:** el simulador no usa las habilidades de los jefes (§51), no tira las condiciones que quita el Bálsamo y no se midió `--oportunidad` ni el nivel 14-16 (donde cambia el daño de *Que pague la marca*).

## 55. Criaturas autóctonas de Skandia (aprobado por el usuario; cifras PROPUESTAS)

`tests/balance/simular.ts --criatura NOMBRE --n-detalle 1000 --semilla 1|2`, grupo de 4, dureza de partida nueva. Victorias del grupo (semilla 1 / semilla 2), en los niveles de cada columna.

| Criatura | Peligro | Niveles | Victorias s1 | Victorias s2 |
|---|---|---|---|---|
| **Oso blanco** | 2 | 1/3/5 | 93/100/100 | 94/100/100 |
| Ogro | 2 | 1/3/5 | 90/100/100 | 91/100/100 |
| Gárgola | 2 | 1/3/5 | 80/100/100 | 80/100/100 |
| Hombre lagarto | 2 | 1/3/5 | 99/100/100 | 99/100/100 |
| **Draugr** | 3 | 3/5/7 | 89/100/100 | 89/100/100 |
| **Trol de escarcha** | 3 | 3/5/7 | 86/100/100 | 87/100/100 |
| Troll de ciénaga | 3 | 3/5/7 | 76/100/100 | 74/100/100 |
| Golem de carne | 3 | 3/5/7 | 70/100/100 | 70/100/100 |
| Wyverno | 3 | 3/5/7 | 100/100/100 | 100/100/100 |
| **Jötunn** | 4 | 5/9/13 | 51/98/100 | 52/97/100 |
| Wendigo | 4 | 5/9/13 | 79/100/100 | 76/100/100 |
| Gigante de hueso | 4 | 5/9/13 | 20/86/100 | 22/85/100 |
| Ulfhedinn | 4 | 5/9/13 | 5/82/100 | 6/80/100 |
| **Hafgufa** | 5 | 9/13/17 | 15/85/99 | 13/84/99 |
| Bakunawa | 5 | 9/13/17 | 10/83/100 | 10/82/99 |
| Lich | 5 | 9/13/17 | 100/100/100 | 100/100/100 |

La Hafgufa empezó demasiado dura (0/18/73) y se bajó (CA 16, 16d20+48, 3d10+6 y 2d10+6). Las demás quedaron dentro del rango a la primera.

**No modela** habilidades (ni el agua, el frío, la ventisca o la roca), la regeneración del trol, el crecimiento del draugr, el tragado, las naves ni la negociación del Jötunn: las cifras reales con ellas son más duras para el grupo.

## 56. La Tarasca (diseño del dueño; solo partidas nuevas; `reglas_tarasca`)

Ficha: VD 26, CA 20, 380 PV, ataques +11 (mordisco 2d8+5, dos garras 2d6+3, cola 2d8+5), 3 acciones legendarias, Arrasar 7d6 (DES 18, recarga 6), Tragar (FUE 18), regenera 10 por asalto, traga hasta 2 (4d6 ácido). Cifras bajadas respecto a un jefe de su rango porque el simulador juega sin objetos mágicos, conjuros, castigos ni curación: con CA 23 y 560 PV el grupo no la derribaba nunca, y con CA 19 y 330 PV ganaba la mitad de las veces a nivel 20 sin gastar magia (demasiado blanda).

`npx tsx tests/balance/simular.ts --tarasca --n-tarasca 400` (semilla 1; grupos con el equipo del simulador; los dos jefes usan habilidades con recarga y legendarias; ella además agarra, traga y regenera, y quien está dentro ataca el corazón si está abierto). «Victoria» = derribada o muerta. El simulador **no huye**, no usa las opciones de fuera del combate ni entra voluntariamente a rematar (caída, rematarla no tiene riesgo de ácido).

```
   tarasca  3 PJ n17: 1.3% · corazón 0.0% · caídos 99.0% · muertos 44.5% · asaltos 14.4
   tarasca  3 PJ n18: 3.0% · corazón 0.3% · caídos 97.8% · muertos 43.9% · asaltos 15.0
   tarasca  3 PJ n20: 4.0% · corazón 1.0% · caídos 97.3% · muertos 50.2% · asaltos 18.3
   tarasca  4 PJ n17: 15.5% · corazón 2.0% · caídos 90.2% · muertos 48.6% · asaltos 15.7
   tarasca  4 PJ n18: 15.5% · corazón 2.5% · caídos 90.8% · muertos 49.7% · asaltos 16.5
   tarasca  4 PJ n20: 31.3% · corazón 6.5% · caídos 81.3% · muertos 50.6% · asaltos 18.5
   kharoth  3 PJ n17: 0.0% · corazón 0.0% · caídos 100.0% · muertos 86.8% · asaltos 1.9
   kharoth  3 PJ n18: 0.0% · corazón 0.0% · caídos 100.0% · muertos 87.4% · asaltos 2.0
   kharoth  3 PJ n20: 0.0% · corazón 0.0% · caídos 100.0% · muertos 90.3% · asaltos 2.0
   kharoth  4 PJ n17: 0.0% · corazón 0.0% · caídos 100.0% · muertos 86.6% · asaltos 2.2
   kharoth  4 PJ n18: 0.0% · corazón 0.0% · caídos 100.0% · muertos 87.1% · asaltos 2.2
   kharoth  4 PJ n20: 0.0% · corazón 0.0% · caídos 100.0% · muertos 89.9% · asaltos 2.3
   213  atacar rechazado: Berserker# está aturdido: no puede actuar ni reaccionar: no puede atacar.
   165  atacar rechazado: Flagelante# está aturdido: no puede actuar ni reaccionar: no puede atacar.
   164  atacar rechazado: Cazador# aún no ha atacado con su arma ligera principal este asalto: el segundo ataque exi
   164  atacar rechazado: Mercenario# está aturdido: no puede actuar ni reaccionar: no puede atacar.
   153  atacar rechazado: Cazador# está aturdido: no puede actuar ni reaccionar: no puede atacar.
   144  atacar rechazado: Degollador# aún no ha atacado con su arma ligera principal este asalto: el segundo ataque 
   130  atacar rechazado: Caballero# está aturdido: no puede actuar ni reaccionar: no puede atacar.
   118  atacar rechazado: Degollador# está aturdido: no puede actuar ni reaccionar: no puede atacar.
    56  atacar rechazado: Hechicero# está aturdido: no puede actuar ni reaccionar: no puede atacar.
    14  atacar rechazado: Degollador# está aturdido, hemorragia: no puede actuar ni reaccionar: no puede atacar.
    13  atacar rechazado: Flagelante# está aturdido, hemorragia: no puede actuar ni reaccionar: no puede atacar.
    12  atacar rechazado: Degollador# está hemorragia, aturdido: no puede actuar ni reaccionar: no puede atacar.
    11  atacar rechazado: Caballero# está aturdido, hemorragia: no puede actuar ni reaccionar: no puede atacar.
     9  atacar rechazado: Flagelante# está hemorragia, aturdido: no puede actuar ni reaccionar: no puede atacar.
     8  atacar rechazado: Cazador# está aturdido, hemorragia: no puede actuar ni reaccionar: no puede atacar.
     7  atacar rechazado: Berserker# está aturdido, hemorragia: no puede actuar ni reaccionar: no puede atacar.
     6  atacar rechazado: Mercenario# está aturdido, hemorragia: no puede actuar ni reaccionar: no puede atacar.
     5  atacar rechazado: Caballero# está hemorragia, aturdido: no puede actuar ni reaccionar: no puede atacar.
     4  atacar rechazado: Berserker# está hemorragia, aturdido: no puede actuar ni reaccionar: no puede atacar.
     3  atacar rechazado: Hechicero# está aturdido, hemorragia: no puede actuar ni reaccionar: no puede atacar.
     3  atacar rechazado: Cazador# está hemorragia, aturdido: no puede actuar ni reaccionar: no puede atacar.
     2  atacar rechazado: Hechicero# está hemorragia, aturdido: no puede actuar ni reaccionar: no puede atacar.
     1  atacar rechazado: Mercenario# está hemorragia, aturdido: no puede actuar ni reaccionar: no puede atacar.
```

Lectura: a nivel 17 es muy peligrosa (3 PJ: 8 %; 4 PJ: 36 %) y huir es lo sensato; a 20, 4 PJ la derriban la mitad de las veces con bajas. Con 3 PJ queda dura (14 % a nivel 20): es la celda que habría que vigilar en la mesa. Kharoth sale a 0 % en todas las celdas porque su aliento (26d6) alcanza aquí a todo el grupo y la partida simulada no lo evita: sirve de techo, no de comparación fina; en la simulación la Tarasca es más blanda que Kharoth aunque su VD sea mayor.

## 57. Enemigos con raza y clase (solo partidas nuevas; `reglas_enemigos` 1)

Medido con `npx tsx tests/balance/enemigos.ts --n 300` (y `--clases`). El grupo es Mercenario, Caballero, Degollador (y Berserker con 4 PJ) y **solo pega**: sin conjuros, curas ni rasgos activos. Para cada celda se elige la cantidad de matones con la que el encuentro de siempre (humanos sin ficha con dureza, §46) queda más cerca del 70 % de victorias, y se compara con la composición de cada bando al mismo peso. Cada celda: victorias / PJ caídos (enemigos · asaltos).

| grupo | nivel | matones | antes (victorias / caídos) | bandidos | cuervo | inquisicion | skandia | culto | corte_palida |
| 3 PJ | 3 | 7 | 72 % / 63 % (7.0 en. · 8.3 as.) | 74 % / 55 % (7.0 en. · 7.3 as.) | 91 % / 43 % (6.0 en. · 7.4 as.) | 80 % / 54 % (6.0 en. · 7.5 as.) | 90 % / 38 % (6.0 en. · 6.2 as.) | 75 % / 55 % (6.0 en. · 6.9 as.) | 77 % / 55 % (6.0 en. · 6.9 as.) |
| 3 PJ | 5 | 4 | 79 % / 58 % (4.0 en. · 5.5 as.) | 99 % / 31 % (3.0 en. · 3.2 as.) | 60 % / 68 % (3.0 en. · 4.5 as.) | 78 % / 59 % (3.0 en. · 4.1 as.) | 70 % / 59 % (3.0 en. · 4.0 as.) | 69 % / 57 % (3.0 en. · 4.1 as.) | 70 % / 58 % (3.0 en. · 4.1 as.) |
| 3 PJ | 9 | 2 | 100 % / 30 % (2.0 en. · 5.4 as.) | 98 % / 30 % (1.0 en. · 3.5 as.) | 98 % / 32 % (1.0 en. · 3.6 as.) | 100 % / 24 % (1.0 en. · 3.1 as.) | 94 % / 32 % (1.0 en. · 3.6 as.) | 100 % / 20 % (1.0 en. · 3.2 as.) | 100 % / 21 % (1.0 en. · 3.2 as.) |
| 3 PJ | 13 | 3 | 40 % / 84 % (3.0 en. · 8.5 as.) | 73 % / 65 % (2.0 en. · 6.2 as.) | 73 % / 68 % (2.0 en. · 6.4 as.) | 76 % / 65 % (2.0 en. · 5.9 as.) | 82 % / 57 % (2.0 en. · 6.1 as.) | 74 % / 62 % (2.0 en. · 6.2 as.) | 70 % / 64 % (2.0 en. · 6.4 as.) |
| 3 PJ | 17 | 2 | 99 % / 44 % (2.0 en. · 8.0 as.) | 92 % / 42 % (1.0 en. · 5.2 as.) | 97 % / 39 % (1.0 en. · 5.2 as.) | 100 % / 32 % (1.0 en. · 4.3 as.) | 87 % / 47 % (1.0 en. · 5.5 as.) | 100 % / 26 % (1.0 en. · 4.5 as.) | 100 % / 26 % (1.0 en. · 4.5 as.) |
| 4 PJ | 3 | 8 | 98 % / 37 % (8.0 en. · 6.5 as.) | 99 % / 32 % (8.0 en. · 5.9 as.) | 100 % / 26 % (7.0 en. · 5.4 as.) | 98 % / 33 % (7.0 en. · 5.6 as.) | 100 % / 25 % (7.0 en. · 4.9 as.) | 97 % / 35 % (7.0 en. · 5.6 as.) | 93 % / 37 % (7.0 en. · 5.7 as.) |
| 4 PJ | 5 | 6 | 83 % / 62 % (6.0 en. · 5.6 as.) | 100 % / 27 % (5.0 en. · 3.0 as.) | 79 % / 58 % (4.0 en. · 4.1 as.) | 92 % / 49 % (4.0 en. · 3.6 as.) | 85 % / 46 % (4.0 en. · 3.4 as.) | 90 % / 49 % (4.0 en. · 3.8 as.) | 86 % / 52 % (4.0 en. · 3.8 as.) |
| 4 PJ | 9 | 3 | 100 % / 39 % (3.0 en. · 5.5 as.) | 100 % / 18 % (2.0 en. · 3.1 as.) | 100 % / 19 % (2.0 en. · 3.1 as.) | 100 % / 15 % (2.0 en. · 2.7 as.) | 100 % / 17 % (2.0 en. · 3.0 as.) | 100 % / 10 % (2.0 en. · 2.8 as.) | 100 % / 11 % (2.0 en. · 2.9 as.) |
| 4 PJ | 13 | 4 | 88 % / 65 % (4.0 en. · 8.1 as.) | 97 % / 48 % (3.0 en. · 5.9 as.) | 96 % / 42 % (2.0 en. · 4.5 as.) | 100 % / 36 % (2.0 en. · 3.9 as.) | 94 % / 39 % (2.0 en. · 4.3 as.) | 100 % / 32 % (2.0 en. · 4.2 as.) | 100 % / 32 % (2.0 en. · 4.2 as.) |
| 4 PJ | 17 | 3 | 93 % / 62 % (3.0 en. · 9.3 as.) | 97 % / 51 % (2.0 en. · 6.6 as.) | 95 % / 54 % (2.0 en. · 6.7 as.) | 99 % / 52 % (2.0 en. · 6.1 as.) | 95 % / 49 % (2.0 en. · 6.6 as.) | 99 % / 44 % (2.0 en. · 6.2 as.) | 98 % / 49 % (2.0 en. · 6.3 as.) |

**Peso por rango** (`pesoRango`, src/enemigos_base.ts): profesional 1,25 a nivel 1-4, 1,5 a nivel 5-8 y 2 desde el 9; el rival, uno más. Un peso único de 1,5 se pasaba desde el nivel 9 (3 PJ nivel 13: 5-27 % de victorias frente a 45 %; 4 PJ nivel 17: 15-62 % frente a 95 %), porque allí el profesional tiene dos ataques y mucha más vida que un matón.

**Lo que queda fuera de ±10 puntos** en celdas donde el genérico no está cerca del 100 %: 3 PJ nivel 13 sale 30-42 puntos más fácil (con 3 matones solo caben dos profesionales, demasiado duro, o uno y un matón, blando: no hay punto medio sin inflar vida); 3 PJ nivel 3, Compañía y Skandia +18; 3 PJ nivel 5, Compañía −19; bandidos (un solo profesional) a nivel 5 +17/+20. Los caídos quedan parecidos a nivel 3-5 y por debajo del genérico desde el 9 (menos enemigos, menos golpes).

**Las 12 clases** (4 PJ; dos profesionales de la misma clase más tropa hasta el mismo peso). Es el caso extremo: el límite normal mezcla clases.

| clase | nv 3 | nv 5 | nv 9 | nv 13 | nv 17 |
| Mercenario del Cuervo | 99 % / 35 % (8.0 en. · 6.4 as.) | 98 % / 42 % (5.0 en. · 3.8 as.) | 72 % / 70 % (2.0 en. · 5.7 as.) | 100 % / 38 % (2.0 en. · 4.4 as.) | 17 % / 95 % (2.0 en. · 7.6 as.) |
| Berserker de Ceniza | 98 % / 31 % (8.0 en. · 5.8 as.) | 82 % / 57 % (5.0 en. · 4.2 as.) | 57 % / 76 % (2.0 en. · 5.5 as.) | 88 % / 51 % (2.0 en. · 5.1 as.) | 21 % / 94 % (2.0 en. · 7.2 as.) |
| Caballero Juramentado | 77 % / 57 % (8.0 en. · 8.0 as.) | 94 % / 46 % (5.0 en. · 3.7 as.) | 79 % / 63 % (2.0 en. · 5.2 as.) | 100 % / 35 % (2.0 en. · 4.0 as.) | 46 % / 86 % (2.0 en. · 7.5 as.) |
| Cazador de Brujas | 95 % / 36 % (8.0 en. · 6.3 as.) | 96 % / 44 % (5.0 en. · 3.7 as.) | 66 % / 72 % (2.0 en. · 5.5 as.) | 99 % / 41 % (2.0 en. · 4.5 as.) | 13 % / 96 % (2.0 en. · 7.2 as.) |
| Degollador | 98 % / 33 % (8.0 en. · 6.0 as.) | 98 % / 40 % (5.0 en. · 3.5 as.) | 79 % / 64 % (2.0 en. · 5.0 as.) | 100 % / 35 % (2.0 en. · 4.0 as.) | 36 % / 88 % (2.0 en. · 7.2 as.) |
| Flagelante | 95 % / 43 % (8.0 en. · 6.2 as.) | 93 % / 48 % (5.0 en. · 3.5 as.) | 80 % / 63 % (2.0 en. · 4.8 as.) | 99 % / 40 % (2.0 en. · 3.9 as.) | 38 % / 88 % (2.0 en. · 6.9 as.) |
| Segador | 99 % / 34 % (8.0 en. · 6.3 as.) | 97 % / 44 % (5.0 en. · 3.8 as.) | 71 % / 71 % (2.0 en. · 5.6 as.) | 100 % / 40 % (2.0 en. · 4.4 as.) | 15 % / 95 % (2.0 en. · 7.5 as.) |
| Hechicero | 74 % / 64 % (8.0 en. · 6.7 as.) | 95 % / 40 % (5.0 en. · 3.8 as.) | 96 % / 48 % (2.0 en. · 5.1 as.) | 100 % / 31 % (2.0 en. · 4.3 as.) | 84 % / 60 % (2.0 en. · 7.6 as.) |
| Barbero-Cirujano | 70 % / 63 % (8.0 en. · 9.2 as.) | 99 % / 21 % (5.0 en. · 4.3 as.) | 99 % / 24 % (2.0 en. · 5.3 as.) | 100 % / 12 % (2.0 en. · 4.7 as.) | 88 % / 58 % (2.0 en. · 8.3 as.) |
| Cantor de Pira | 99 % / 34 % (8.0 en. · 6.1 as.) | 98 % / 36 % (5.0 en. · 3.3 as.) | 98 % / 44 % (2.0 en. · 4.1 as.) | 100 % / 28 % (2.0 en. · 3.4 as.) | 86 % / 65 % (2.0 en. · 6.4 as.) |
| Artificiero | 80 % / 53 % (8.0 en. · 6.9 as.) | 98 % / 32 % (5.0 en. · 3.5 as.) | 98 % / 43 % (2.0 en. · 4.6 as.) | 100 % / 21 % (2.0 en. · 4.0 as.) | 73 % / 70 % (2.0 en. · 7.2 as.) |
| Druida | 84 % / 55 % (8.0 en. · 7.1 as.) | 100 % / 27 % (5.0 en. · 3.4 as.) | 100 % / 24 % (2.0 en. · 4.4 as.) | 100 % / 19 % (2.0 en. · 4.1 as.) | 100 % / 28 % (2.0 en. · 6.4 as.) |

Las clases de combate quedan juntas. Las de apoyo pesan más que en la primera medición (Cantor: de 4-24 % de caídos a 28-65 %; Hechicero: de 18-32 % a 31-64 %) sin llegar a un par de guerreros; Barbero y Druida siguen siendo los más blandos. El Cazador de Brujas baja un punto de ataque. Ajustes respecto al matón, para que no se disparen: Berserker PV ×0,65 y CA −2 (la furia le quita medio daño físico), Flagelante ×0,85 y CA −2, Caballero ×0,9.

No medido: grupos que usen sus habilidades, moral y rendición, plano y ataques de oportunidad, rivales (capitanes) en el simulador salvo cuando el peligro es 4 (nivel 17).

## 58. Huesos de dioses (`reglas_huesos`)

`npx tsx tests/balance/huesos.ts --quemar | --guardian | --astillas` (motor real, sin plano; nadie cura ni huye, así que las cifras de victoria son de suelo).

### Quemar una astilla (% de victorias; 400 combates contra matones, en número elegido para quedar cerca del 65 %)
| grupo | nivel | matones | sin quemar | 1 golpe | todos golpe | repetir el 1.er fallo | levantar |
|---|---|---|---|---|---|---|---|
| 3 PJ | 1 | 4 | 67 | 75 | 86 (2,9 ast.) | 83 (1,7) | 74 (1,5) |
| 3 PJ | 5 | 4 | 70 | 81 | 91 (3,0) | 86 (1,8) | 67 (1,9) |
| 3 PJ | 9 | 2 | 99 | 100 | 100 (3,0) | 100 (0,9) | 100 (1,5) |
| 3 PJ | 13 | 3 | 34 | 51 | 75 (3,0) | 35 (0,1) | 35 (2,0) |
| 4 PJ | 1 | 5 | 83 | 88 | 95 (3,8) | 91 (2,2) | 90 (2,3) |
| 4 PJ | 5 | 6 | 64 | 73 | 90 (4,0) | 82 (2,0) | 58 (2,9) |
| 4 PJ | 9 | 1 | 100 | 100 | 100 (4,0) | 100 (0,4) | 100 (0,0) |
| 4 PJ | 13 | 4 | 78 | 83 | 97 (4,0) | 79 (0,2) | 73 (2,9) |

Una sola astilla mueve +7 puntos de media (0 a +17; los dos casos por encima de 10 son de 3 PJ, niveles 5 y 13). Cuando queman todos, entre 4 y 14 puntos por astilla. No se ha ajustado.

### Guardianes: 4 PJ de frente (victorias / PJ caídos), 250 combates
| guardián | 4 PJ nv 5 | 4 PJ nv 9 | 4 PJ nv 13 |
|---|---|---|---|
| Leshen (Velmora) | 56 % / 75 % (7.4 as.) | 67 % / 66 % (7.3 as.) | 69 % / 67 % (7.6 as.) |
| Mantícora (Velmora) | 67 % / 69 % (7.5 as.) | 70 % / 66 % (7.6 as.) | 68 % / 63 % (7.9 as.) |
| Elemental de fuego (Velmora) | 54 % / 75 % (7.8 as.) | 66 % / 68 % (7.7 as.) | 73 % / 61 % (7.9 as.) |
| La Cosida (Velmora) | 65 % / 69 % (8.6 as.) | 63 % / 69 % (8.5 as.) | 60 % / 72 % (9.3 as.) |
| El Aguador de Sal (Califato) | 58 % / 70 % (8.0 as.) | 64 % / 68 % (8.3 as.) | 68 % / 67 % (8.7 as.) |
| Gusano de arena (Califato) | 29 % / 89 % (8.0 as.) | 71 % / 68 % (8.2 as.) | 84 % / 58 % (8.0 as.) |
| Draugr (Skandia) | 62 % / 70 % (8.0 as.) | 65 % / 67 % (8.1 as.) | 64 % / 68 % (8.8 as.) |
| Oso blanco de los fiordos (Skandia) | 72 % / 62 % (8.4 as.) | 70 % / 64 % (8.7 as.) | 58 % / 73 % (9.7 as.) |
| Jötunn (Skandia) | 35 % / 85 % (8.1 as.) | 82 % / 62 % (8.5 as.) | 94 % / 47 % (8.2 as.) |
| El Mascarón (Skandia) | 70 % / 65 % (7.8 as.) | 68 % / 61 % (7.9 as.) | 72 % / 61 % (8.4 as.) |

Objetivo 55-75 %. Fuera: el Gusano (29 % a nivel 5, 84 % a 13) y el Jötunn (35 % a 5, 82-94 % a 9 y 13): sus habilidades de ficha hacen daño fijo, así que a nivel 5 son «huid y volved» y de sobra altos se quedan cortos.

### Astillas por nivel (grupo con 6 botines por nivel: 4 tras pelear, 2 hallazgos)
| nivel | astillas (media) | grupos sin ninguna |
|---|---|---|
| 1 | 0,58 | 54 % |
| 3 | 0,84 | 42 % |
| 5 | 0,85 | 42 % |
| 9 | 1,13 | 29 % |
| 13 | 1,39 | 20 % |

Antes de la regla salían 0 a 0,2 por nivel (solo las plantillas de encuentro con botín propio y el catálogo, que la limita a la Marca Hueca y las Agujas).

### Astillas de los diez dioses (reglas versión 2)
`npx tsx tests/balance/huesos.ts --dioses`: 400 combates por celda, con la MISMA astilla puesta en los cuatro PJ (exagera: en juego la lleva uno o dos).

| astilla (en los 4), nivel 5 | 7 vivos: gana / caídos | 8 no-muertos (Ghul): gana / caídos | 5 grandes (Ogro): gana / caídos |
|---|---|---|---|
| sin astilla | 52 % / 79 % | 72 % / 64 % | 34 % / 87 % |
| sol | 52 % / 79 % | 92 % / 48 % | 34 % / 87 % |
| luna | 52 % / 79 % | 72 % / 64 % | 34 % / 87 % |
| aesir | 52 % / 79 % | 72 % / 64 % | 54 % / 77 % |
| haema | 59 % / 76 % | 74 % / 62 % | 39 % / 84 % |
| neter | 52 % / 79 % | 72 % / 64 % | 34 % / 87 % |
| sehra | 52 % / 79 % | 72 % / 64 % | 34 % / 87 % |
| zhal | 52 % / 79 % | 93 % / 48 % | 34 % / 87 % |
| yorr | 52 % / 79 % | 72 % / 64 % | 34 % / 87 % |
| durn | 61 % / 74 % | 77 % / 61 % | 40 % / 84 % |
| velia | 52 % / 79 % | 72 % / 64 % | 34 % / 87 % |

| astilla (en los 4), nivel 9 | 4 vivos: gana / caídos | 9 no-muertos (Ghul): gana / caídos | 5 grandes (Ogro): gana / caídos |
|---|---|---|---|
| sin astilla | 24 % / 93 % | 85 % / 56 % | 89 % / 57 % |
| sol | 24 % / 93 % | 98 % / 38 % | 89 % / 57 % |
| luna | 24 % / 93 % | 85 % / 56 % | 89 % / 57 % |
| aesir | 47 % / 84 % | 85 % / 56 % | 94 % / 51 % |
| haema | 31 % / 90 % | 88 % / 53 % | 91 % / 54 % |
| neter | 24 % / 93 % | 85 % / 56 % | 89 % / 57 % |
| sehra | 24 % / 93 % | 85 % / 56 % | 89 % / 57 % |
| zhal | 24 % / 93 % | 95 % / 43 % | 89 % / 57 % |
| yorr | 24 % / 93 % | 85 % / 56 % | 89 % / 57 % |
| durn | 28 % / 91 % | 88 % / 54 % | 92 % / 54 % |
| velia | 24 % / 93 % | 85 % / 56 % | 89 % / 57 % |
Sobrevive a 0 PV (sin astilla): 59 %
Sobrevive a 0 PV (sehra): 95 %

Ninguna gana en todo: Sol y Zhal solo contra no-muertos (+10 a +20 puntos), Æsir solo contra rivales con más PV máximos que quien pega (+20 a +23), Durn y Haema solo con la vida baja (+2 a +9 contra cualquiera). Luna, Velia (+25 puntos en la salvación, como Luna contra el miedo), Sehra (sobrevivir a 0 PV: de 59 % a 95 %, lo mismo que «Latido terco»), Neter (+2 PV por dado de golpe: +14 en un descanso corto con 7 dados) y Yorr (frío) no se ven en un combate sin curas. Antes de ajustar, Æsir (+1d2 siempre) llevaba al grupo de 21 a 60 % a nivel 9 y Durn (−1 siempre) de 55 a 74 % a nivel 5; con la condición quedan en lo de arriba.

## 59. Hechizos nuevos (`reglas_hechizos`)

`npx tsx tests/balance/hechizos.ts`, motor real, 600 repeticiones.

| Medida | Resultado |
|---|---|
| Acelerar a un Mercenario nv 9 contra un Ogro, 3 asaltos (+1 perdido al acabar) | −1 % de daño |
| Acelerar, 5 asaltos (+1) | +9 % |
| Acelerar, 10 asaltos (+1), el máximo | +16 % |
| Convertir en bestia sobre Ogro / Ghul / Lobo de Ceniza (Hechicero nv 9) | queda fuera 65 / 57 / 52 % (incluye fallar el lanzamiento, ~19 %) |
| Silencio sagrado: criaturas del bestiario cuyas habilidades nombran magia | 5 de 54 |

Acelerar solo compensa en combates largos. Convertir en bestia saca a uno sin matarlo y se deshace al herirlo; no vale con jefes ni regentes. Silencio sagrado pesa poco contra el bestiario y bastante contra hechiceros humanos (y calla también al grupo). Sin cambios en las cifras del encargo.

## 60. Forma salvaje del Druida (`reglas_forma`)

Encargo aprobado: las formas de combate deben **igualar** a llamar una bestia, sin superarla. Cuestan lo mismo (1 espacio y la primera acción), pero transformado el Druida renuncia a actuar por sí mismo. Por eso, sobre las cifras de una bestia llamada de su nivel (`estadisticas`), la forma lleva PV × 1,5 (antes de los ajustes de cada animal) y +1d8+1 al daño (`AJUSTE_FORMA` en `src/forma.ts`).

Simulación con el motor real (Druida y Mercenario contra ogros; 2000 combates por fila; victorias / PV que le quedan al grupo):

| Caso | Sin nada | Llamar bestia | Forma |
|---|---|---|---|
| nv 5, lobo, 1 ogro | 93 % / 54 % | 99 % / 69 % | 97 % / 71 % |
| nv 5, jabalí, 1 ogro | 93 % / 54 % | 99 % / 71 % | 98 % / 74 % |
| nv 9, oso, 2 ogros | 74 % / 26 % | 98 % / 56 % | 95 % / 61 % |
| nv 13, oso, 3 ogros | 41 % / 9 % | 96 % / 46 % | 90 % / 50 % |
| nv 13, bestia de la tierra, 3 ogros | 41 % / 9 % | 94 % / 45 % | 95 % / 58 % |
| nv 9, águila, 2 ogros sin ataques a distancia | 74 % / 26 % | 98 % / 56 % | 100 % / 53 % |

Sin el +1d8+1 la forma apenas mejoraba sobre no hacer nada (lobo 91 %). Con él queda a la par: gana un poco menos a menudo y suele acabar con algo más de vida. La excepción es el águila contra enemigos que no pueden alcanzarla. La simulación no mide lo que el Druida pierde al no poder curar (Tejer savia) ni lo que ganan las formas al explorar.

**Puertas de nivel:** 3 (`NIVEL_FORMA`, nivel real, excepción en `t-regresion`), 5, 9 y 13 (`nvl(3)`, `nvl(7)`, `nvl(11)`).

## 61. La Primera Mano y devolver el fuego (`reglas_mano`)

`npx tsx tests/balance/mano.ts --jefa --berserker`. Motor real, sin plano; nadie cura ni huye; el Berserker entra en furia. 3 PJ = Mercenario, Caballero y Degollador; 4 = los mismos y Berserker. Victorias (400-1000 combates por celda):

| jefe | 3 PJ nv 15 | 3 PJ nv 17 | 4 PJ nv 15 | 4 PJ nv 17 |
|---|---|---|---|---|
| La Primera Mano | 64 % | 57 % | 63 % | 67 % |
| El Juez Sin Ojos | 0 % | 0 % | 20 % | 29 % |
| Vaskar | 10 % | 15 % | 65 % | 77 % |
| Ysolde | 85 % | 93 % | 100 % | 100 % |
| La Primera Mano, sacada de la Sala | 92 % | 95 % | 98 % | 96 % |
| 4 PJ, el Berserker devuelve el fuego | — | — | 80 % | 83 % |

- PV: 260 (3 PJ) y 455 (4) a nivel 15-16; 265 y 440 desde el 17; +110 por cada PJ más. Con 3 PJ, dos golpes y una acción legendaria; con 4 o más, tres y dos.
- Queda entre los jefes difíciles sin ser el muro del Juez. **Sacarla de la Sala pesa mucho**: en la mesa debe costar (empujarla, cerrarle el paso); la simulación la saca desde el primer asalto sin coste.
- Devolver el fuego sube 16-17 puntos. Con un 30 % de golpe y un asalto de aturdimiento subía a 99 % (decidía solo); por eso es 20 % y sin aturdir.

**Berserker sin furia** (mismo grupo, cambiando el cuarto; contra el Juez, nv 15 / 17): con furia 19 / 33 %; sin furia tras devolverlo 19 / 34 % (FUE +2); con FUE +4 quedaba por encima (28 / 44 %) y sin FUE por debajo (12 / 26 %). Un segundo Mercenario en ese puesto: 0 / 0 %. Contra Ysolde todos ganan el 100 %.

**No medido:** condiciones de «Nadie vino», la resistencia legendaria, la escolta de Palmas, ni grupos de 5-6.


**Fuerza de la Mano** (`reglas_mano` 2): ±1,25 % de PV por punto, de −4 a +4 (±5 %). Con ±10 % las victorias se movían unos 20 puntos; con ±5 %, unos 10 (docs/MANO.md). `--mundo N` lo mide.

## 62. Cazador de Brujas nuevo (`reglas_clases` 4; diseño del dueño)

`simular.ts --flagelante --variantes base --n 120 --niveles 1,5,9,13`, semilla 1, mismos dados; `--clases-v 3` es el Cazador de antes, `--marca` usa la Marca y `--papeles` dispone los papeles en sala cerrada antes de cada pelea. Caídos del Cazador y daño por combate:

| Nivel | Antes | Marca y filos | Con runas puestas | Mercenario (sin / con runas en el grupo) |
|---|---|---|---|---|
| 1 | 64,9 % · 10,7 | 65,5 % · 11,2 | 55,2 % · 18,2 | 66,1 % / 60,5 % |
| 5 | 38,1 % · 40,3 | 35,3 % · 41,7 | 24,4 % · 53,3 | 35,7 % / 29,8 % |
| 9 | 20,0 % · 51,9 | 19,6 % · 53,5 | 15,9 % · 61,1 | 17,7 % / 14,7 % |
| 13 | 7,1 % · 58,7 | 6,9 % · 58,8 | 4,4 % · 62,9 | 6,9 % / 4,6 % |

**Lectura.** La Marca y los filos solos lo dejan a la par del Mercenario (en el nivel 1 y desde el 9 la mejora cabe en el ruido). Lo que pesa son las runas: con ellas aguanta más que el Mercenario en los niveles 1 y 5. El coste que las frena es preparar la sala y gastar hojas (4 en un sitio cerrado, 6 o más al aire libre, 10 al empezar, 1 po cada una); el simulador las pone gratis en cada pelea, así que esa columna es el techo. No se simula la Táctica de supervivencia. Tras esta medida el dueño quitó a las runas nuevas su efecto contra brujas, hechiceros y no-muertos: repetida la medida, las cifras son las mismas (±0,2 en PV y daño), porque lo que pesa es la ventaja y la desventaja sobre el marcado. Si en la mesa resultan demasiado, el ajuste natural es que la desventaja del marcado valga solo contra el Cazador.

## 63. El Cirujano (`reglas_mano` 4)

`npx tsx tests/balance/mano.ts --cirujano --n 200 [--grupos 3|4]`: motor real, nadie cura ni huye. Grupos sin magos (Mercenario, Caballero, Degollador; el cuarto, Berserker). Victorias / caídos:

| Grupo | nv 9 | nv 13 | nv 17 |
|---|---|---|---|
| 3 PJ, no niega | 71 / 43 % | 83 / 34 % | 76 / 43 % |
| 3 PJ, niega y nadie lava | 61 / 51 % | 67 / 49 % | 65 / 49 % |
| 3 PJ, niega y lavan en cuanto pueden | 58 / 56 % | 72 / 42 % | 63 / 51 % |
| 4 PJ, no niega | 88 / 44 % | 88 / 48 % | 79 / 53 % |
| 4 PJ, niega y nadie lava | 81 / 46 % | 77 / 52 % | 63 / 67 % |
| 4 PJ, niega y lavan en cuanto pueden | 73 / 52 % | 75 / 56 % | 65 / 63 % |

- Negar le vale 7-16 puntos contra guerreros. La primera ficha (dos golpes, 2d6, menos PV) perdía siempre.
- Lavar costaba la acción entera y salía peor que aguantar negado: ahora cuesta un ataque, le quita las muestras y lo deja un asalto sin poder frotarse otra. Entre guerreros sigue quedando a la par; lavar por sistema (también cuando el negado es quien menos pierde) no compensa.
- **No medido:** grupos con Hechicero, Druida, Artificiero o Barbero, que negados pierden casi todo y a quienes el agua debería valer mucho más; grupos de 5-6; Sin rastro.

## 64. Los demonios (`reglas_demonios`)

`npx tsx tests/balance/demonios.ts --que mascara|coro|menores --n 100 [--sin-nombre]`: motor real, nadie cura ni huye, armas corrientes. Victorias / caídos (asaltos). «--sin-nombre»: nadie pronuncia su nombre verdadero. `mascara:3` y `mascara:7` son las almas que lleva.

| coro --sin-nombre | 3 PJ | coro:nhazar | nv 13: 61 % / 48 % (8.6) | nv 15: 60 % / 49 % (9.8) | nv 17: 22 % / 82 % (10.5) | nv 20: 32 % / 73 % (12.2) |
| coro --sin-nombre | 3 PJ | coro:orgoth | nv 13: 24 % / 79 % (8.1) | nv 15: 33 % / 73 % (9.1) | nv 17: 12 % / 90 % (9.3) | nv 20: 13 % / 89 % (10.9) |
| coro --sin-nombre | 3 PJ | coro:tharn | nv 13: 33 % / 74 % (9.7) | nv 15: 38 % / 70 % (10.9) | nv 17: 16 % / 89 % (11.3) | nv 20: 20 % / 85 % (13.2) |
| coro --sin-nombre | 3 PJ | coro:velith | nv 13: 18 % / 86 % (9.9) | nv 15: 16 % / 88 % (11.0) | nv 17: 4 % / 97 % (11.2) | nv 20: 2 % / 99 % (12.8) |
| coro --sin-nombre | 4 PJ | coro:nhazar | nv 13: 69 % / 45 % (7.3) | nv 15: 81 % / 34 % (7.9) | nv 17: 45 % / 65 % (9.0) | nv 20: 48 % / 65 % (10.3) |
| coro --sin-nombre | 4 PJ | coro:orgoth | nv 13: 71 % / 47 % (6.7) | nv 15: 69 % / 47 % (7.6) | nv 17: 52 % / 64 % (8.2) | nv 20: 48 % / 66 % (9.3) |
| coro --sin-nombre | 4 PJ | coro:tharn | nv 13: 65 % / 55 % (8.6) | nv 15: 66 % / 55 % (9.3) | nv 17: 41 % / 75 % (10.2) | nv 20: 44 % / 75 % (11.5) |
| coro --sin-nombre | 4 PJ | coro:velith | nv 13: 36 % / 76 % (8.9) | nv 15: 43 % / 69 % (9.8) | nv 17: 31 % / 80 % (10.3) | nv 20: 30 % / 81 % (12.0) |
| coro | 3 PJ | coro:nhazar | nv 13: 83 % / 26 % (7.1) | nv 15: 91 % / 18 % (7.9) | nv 17: 79 % / 34 % (8.8) | nv 20: 84 % / 32 % (10.1) |
| coro | 3 PJ | coro:orgoth | nv 13: 78 % / 33 % (6.4) | nv 15: 86 % / 24 % (7.2) | nv 17: 75 % / 38 % (7.8) | nv 20: 84 % / 30 % (8.8) |
| coro | 3 PJ | coro:tharn | nv 13: 66 % / 52 % (8.2) | nv 15: 89 % / 34 % (8.7) | nv 17: 62 % / 57 % (9.6) | nv 20: 56 % / 62 % (11.5) |
| coro | 3 PJ | coro:velith | nv 13: 58 % / 54 % (8.8) | nv 15: 64 % / 52 % (9.6) | nv 17: 49 % / 63 % (10.3) | nv 20: 62 % / 58 % (11.7) |
| coro | 4 PJ | coro:nhazar | nv 13: 84 % / 35 % (6.9) | nv 15: 91 % / 23 % (7.4) | nv 17: 61 % / 57 % (8.6) | nv 20: 74 % / 44 % (9.5) |
| coro | 4 PJ | coro:orgoth | nv 13: 79 % / 41 % (6.3) | nv 15: 88 % / 28 % (6.7) | nv 17: 76 % / 45 % (7.6) | nv 20: 79 % / 41 % (8.5) |
| coro | 4 PJ | coro:tharn | nv 13: 80 % / 45 % (7.9) | nv 15: 84 % / 40 % (8.6) | nv 17: 51 % / 67 % (9.7) | nv 20: 62 % / 61 % (11.0) |
| coro | 4 PJ | coro:velith | nv 13: 62 % / 60 % (8.4) | nv 15: 74 % / 47 % (9.1) | nv 17: 53 % / 65 % (10.0) | nv 20: 54 % / 61 % (11.4) |
| mascara --sin-nombre | 3 PJ | mascara:3 | nv 3: 56 % / 49 % (6.5) | nv 5: 46 % / 63 % (5.4) | nv 9: 56 % / 52 % (6.6) | nv 13: 62 % / 49 % (7.0) | nv 17: 49 % / 60 % (8.9) |
| mascara --sin-nombre | 3 PJ | mascara:7 | nv 3: 42 % / 66 % (7.4) | nv 5: 32 % / 75 % (5.8) | nv 9: 37 % / 67 % (7.1) | nv 13: 45 % / 63 % (7.6) | nv 17: 29 % / 79 % (9.3) |
| mascara --sin-nombre | 4 PJ | mascara:3 | nv 3: 25 % / 82 % (8.0) | nv 5: 79 % / 37 % (4.2) | nv 9: 69 % / 47 % (5.5) | nv 13: 73 % / 44 % (6.1) | nv 17: 66 % / 46 % (7.7) |
| mascara --sin-nombre | 4 PJ | mascara:7 | nv 3: 11 % / 92 % (8.4) | nv 5: 51 % / 63 % (5.0) | nv 9: 52 % / 60 % (5.9) | nv 13: 57 % / 57 % (6.6) | nv 17: 38 % / 74 % (8.4) |
| mascara | 3 PJ | mascara:3 | nv 3: 88 % / 25 % (5.0) | nv 5: 78 % / 33 % (4.6) | nv 9: 86 % / 27 % (5.2) | nv 13: 83 % / 28 % (5.9) | nv 17: 82 % / 28 % (7.3) |
| mascara | 3 PJ | mascara:7 | nv 3: 79 % / 34 % (5.6) | nv 5: 67 % / 49 % (5.2) | nv 9: 72 % / 40 % (5.9) | nv 13: 78 % / 39 % (6.7) | nv 17: 70 % / 46 % (8.5) |
| mascara | 4 PJ | mascara:3 | nv 3: 67 % / 54 % (6.4) | nv 5: 84 % / 35 % (4.0) | nv 9: 85 % / 34 % (5.0) | nv 13: 87 % / 31 % (5.7) | nv 17: 83 % / 38 % (7.2) |
| mascara | 4 PJ | mascara:7 | nv 3: 49 % / 68 % (7.2) | nv 5: 71 % / 46 % (4.5) | nv 9: 65 % / 51 % (5.5) | nv 13: 68 % / 50 % (6.4) | nv 17: 49 % / 69 % (8.3) |

- La primera versión resistía los golpes no mágicos: sin su nombre se perdía siempre. Ahora el nombre es una ventaja grande, no una llave.
- La Máscara con siete almas a nivel 3 contra cuatro: 11 % sin su nombre, 49 % con él. Dejarla comer se paga.
- Larva y Huésped quedan por encima del 85 % desde el nivel 2.
- **No medido:** grupos con magos, curación, el Segador arrancando almas, grupos de 1, 2, 5 y 6, y la forma demoníaca de un jugador.
