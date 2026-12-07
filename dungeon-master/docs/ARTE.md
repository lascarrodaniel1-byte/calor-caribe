# Arte de criaturas (prueba)

La página enseña una tarjeta con la imagen de una criatura **la primera vez que aparece en el combate visible**, sin coste para el narrador: la pinta el navegador a partir del estado que ya existe. No toca `sistemaWeb()`, ni herramientas, ni el estado del DM, ni las vueltas de `motor` (`npm run -s audit` lo comprueba).

## Cuándo se muestra
- Criaturas de la iniciativa pública (`turnos.ordenDeCombate`: en escena y con PV; la misma lista que la barra de turnos). Una criatura aún no revelada (en `partida.jefes` pero sin combate) no se muestra. Un Duende caído a 0 PV sale de la lista.
- **Solo una vez por visor y por tipo de criatura** (clave = nombre del bestiario: tres «Hambriento n» son «hambriento»). No vuelve en turnos siguientes, en otros combates ni al recargar o rehidratar la partida.
- Lo ya mostrado se recuerda en `localStorage` (`velmora.arte.vistas`, dentro de try/catch) con respaldo en memoria: sin almacenamiento, una vez por carga de página. **Por visor, no compartido**: cada jugador ve su primera aparición. No se guarda en `partida` ni en la base compartida.
- La tarjeta es flotante (arriba a la derecha, 148 px; 104 px en móvil), no solapa el cuadro de texto, se cierra con ×, con un clic fuera o sola a los 8 s, y nunca bloquea el turno.

## Cómo añadir arte
1. Copia `web/criaturas/<clave>.webp`, con `<clave>` = nombre del bestiario en minúsculas, sin tildes y con guiones (`lobo-de-ceniza.webp`). Recomendado: 512 × 512, reducido con vecino más cercano (no suavizar) y WebP calidad 85.
2. `npm run -s artifact -- salida.html`: el build lee el directorio y rellena `ARTE_CRIATURAS` (data URI). Sin imagen no se muestra nada ni hay errores.
3. Para cambiar de dónde sale la imagen (recursos externos) basta modificar `urlArte(clave)` en `web/artifact.template.html`.

## Pesos medidos
| | Original | 512 px, WebP q85 | En el HTML (base64) |
|---|---|---|---|
| Duende | 52.094 B | 23.856 B | ≈ 31,8 KB |
| Hambriento | 36.888 B | 17.176 B | ≈ 22,9 KB |
| Lobo de Ceniza | 42.038 B | 20.394 B | ≈ 27,2 KB |
| Total | 131.020 B | 61.426 B (−53 %) | +84.972 B |

HTML compilado: 2.250.493 B (2.197 KB) antes → 2.335.465 B (2.281 KB) después (+83 KB). Las originales (≈725 px, WebP con pérdida) se reducen sin perder legibilidad a 512 px; a ≈148 px de visualización sobra resolución.

Media medida: ≈ 28,3 KB por imagen en el HTML. Extrapolación: **48 imágenes ≈ 1,36 MB (HTML ≈ 3,6 MB)**; **~20 (jefes y aterradoras) ≈ 0,57 MB (HTML ≈ 2,8 MB)**. Límite del Artifact: 16 MB.

## Decisiones abiertas
- **Incrustado frente a recursos externos (`assets` del Artifact).** Incrustado: un único archivo, funciona para todos los invitados, pero engorda la página (≈ 28 KB por imagen). `assets`: la página queda ligera, pero la capacidad hace la página «interna de la organización», solo los escritores suben y los lectores ven la URL `/_blob/<id>`; como el Artifact tiene invitados de fuera de la organización, **no usarla sin confirmarlo con el usuario**.
- Panel de la tarjeta: hoy flotante y efímera; alternativa, fija en el panel lateral (en móvil queda detrás del menú).
- Si la primera vez se pierde (el jugador mira a otro lado), no hay forma de volver a verla: ¿añadir un enlace en el bestiario?
