# El Segador de Neter

Código: `src/segador_base.ts` (tipos, números, texto de la ficha y ayudas), `src/segador.ts` (guadaña, Descarga, Deuda, almas, invocaciones), ganchos en `src/combate.ts`, `src/reglas.ts` y `src/herramientas.ts`. Pruebas: `tests/motor/t-segador.ts`. Cifras: `docs/BALANCE.md` §49. Sin herramientas nuevas (89). Las cuatro subclases (versión 2 del interruptor) están en `docs/SEGADOR_SUBCLASES.md`.

## Cambio para todas las partidas (corrección de error)

La **Descarga sobrenatural hace daño de fuerza**, no contundente. La fuerza no es física: la armadura no la frena. Cuenta como daño mágico y **no** añade el estado por daño de fuerza («derribado», ver `docs/DANOS.md`), para no sumar un derribo que la Descarga nunca tuvo (*a confirmar*).

## Interruptor `reglas_segador` (solo partidas nuevas)

Lo escribe únicamente `nuevaPartida()`; el personaje lo copia al crearse. Sin él, el Segador es el de siempre (salvo la Descarga). La ficha de una partida nueva lista «⚰ Rasgos del Segador», cada uno pulsable con una ayuda breve. El detalle para el DM está en `consultar_reglas {tema: "clase", nombre: "Segador"}`; el prompt fijo no crece.

## Base (igual en las dos)

Guadaña de Neter (acción adicional para invocarla y despedirla; CAR, 1d10 cortante, 3 m, a dos manos; mágica desde el nivel 5). Descarga (1d10, 36 m, dos rayos desde el nivel 7; 1 uso por descanso corto, 2 desde el 4). Hablar con los muertos. Sellar almas desde el nivel 4 (hasta la mitad del nivel). Etapas de la Deuda: 5 desventaja en Sigilo, 10 desventaja en salvaciones de SAB, 15 Neter cobra y la Deuda baja 5.

## Reglas nuevas

| Tema | Antes | Partidas nuevas |
|---|---|---|
| Peso de la Deuda | ×1, ×2 (nivel 7), ×3 (nivel 11) | ×1 (1-6), ×2 (7 en adelante) |
| Pago por muerte con guadaña o Descarga | peligro del jefe o criatura; PNJ, nada | peligro (1-6), +1 (7-10), +2 (11+); PNJ: peligro 1 |
| Alma cuyo dueño muere | se pierde | «alma segada»: se conserva, ocupa sitio, se entrega en la tumba o se quema |
| Invocaciones | cuatro | ocho; 2/3/4/5 en los niveles 4/7/11/15 |

**Invocaciones nuevas** (Deuda base, se multiplica): **Siega ancha** (1; 1 por descanso corto): se prepara y el siguiente golpe de guadaña que acierte ataca también a un segundo enemigo a 3 m. **Cosecha amarga** (0, pasiva): al matar con la guadaña, PV temporales = CAR + peligro. **Paso entre tumbas** (1): acción adicional, teletransporte de hasta 9 m sin ataques de oportunidad. **Guardia de hueso** (1): se declara; su reacción reduce 1d10 + CAR el siguiente golpe que haga daño.

**Quemar un alma** (nivel 7, una vez por asalto, `usar_recurso {recurso: "Quemar un alma", opcion}`): `curar` (2d8 + CAR), `golpe` (+2d8 necrótico al siguiente golpe que acierte) o `salvacion` (repite la siguiente salvación fallida). Si el dueño vive, recupera su habilidad.

**Guadaña hambrienta** (13): +1d6 necrótico contra quien esté por debajo de la mitad de sus PV. **Avatar de la cosecha** (17; 1 por descanso largo; Deuda base 5): 10 asaltos atacando con ventaja; si cae a 0 PV quema un alma y queda en 1.

Niveles reales en el código con `nvl()`: 4 = `nvl(2)`, 7 = `nvl(5)`, 11 = `nvl(9)`, 13 = `nvl(11)`, 15 = `nvl(13)`, 17 = `nvl(15)`.

## Decisiones confirmadas (usuario)

- **Avatar de la cosecha:** Deuda base **5**, que a su nivel pesa ×2 (10 reales).

## Interpretaciones (a confirmar)

- **Siega ancha** se prepara antes de golpear; el segundo golpe es un ataque completo (con su tirada), no cuenta para el Ataque adicional, y el uso y la Deuda solo se gastan si hay segundo enemigo. Si no se nombra, el más cercano al Segador (a 3 m).
- **PV temporales**: no se suman entre sí (se queda el mayor); absorben cualquier daño; se pierden con un descanso largo.
- **Guardia de hueso** hay que declararla antes (como el Paso elusivo); gasta la reacción del asalto al activarse y cobra la Deuda entonces. Solo actúa contra golpes resueltos con `atacar`.
- **Paso entre tumbas** aparece a 1,5 m de quien se nombre; sin plano, solo se narra.
- **Quemar un alma** no cuesta acción ni Deuda. En `golpe` y `salvacion` el alma se gasta cuando se usa (si el golpe falla, se conserva); el +2d8 se dobla en crítico y se reduce a la mitad en un roce, y no ocupa el «dado extra» del golpe.
- **Guadaña hambrienta** sí ocupa el único dado extra por golpe (cede ante runas, Estigma, Filo de brasa y Aliento de dragón). No se aplica a la Descarga.
- **Avatar**: es una acción adicional; el alma que quema para aguantar no cuenta para «una por asalto»; no evita la muerte instantánea por daño masivo. Fuera de combate se apaga pasado un minuto de reloj.
- Un alma cuyo dueño **sale de la escena sin morir** (huye, acaba el combate) sigue sellada, no segada.
- Para la Deuda, un PNJ sin ficha cuenta como peligro 1.
