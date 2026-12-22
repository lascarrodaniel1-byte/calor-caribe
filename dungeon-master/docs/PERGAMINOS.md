# Pergaminos y grimorios de hechizo (botín que enseña magia)

Estado: **implementado; propuesta a confirmar** (petición del usuario: «que se encuentren pergaminos para aprender hechizos; el hechicero los aprende con estudio, solo con leerlos si tiene don arcano; igual el druida»). Solo partidas NUEVAS.

Código: `src/pergaminos_base.ts` (versión, CD, horas, cupo de sueltos, lectura del nombre), `src/pergaminos.ts` (botín y estudio), `src/botin.ts` (enganche), `src/magia.ts` (`sueltos`, `lanzar`, ficha), `src/herramientas.ts` (`comprender_magia {pergamino, sustituir}`). Pruebas: `tests/motor/t-pergaminos.ts`.

## Interruptor

`Partida.reglas_pergaminos = 1`, escrito **solo por `nuevaPartida()`** (patrón `reglas_armadura`). `normalizarPartida` nunca lo activa. Sin él: ningún generador de botín saca un pergamino (ni siquiera consume un dado) y `comprender_magia {pergamino}` responde que la partida no los usa. La partida de Varok y Haldor y cualquier partida empezada quedan idénticas.

## Botín

- Objetos registrados ([O#]) con precio: **«Pergamino de <hechizo>»** (círculos 0-2; **se gasta** al aprenderlo) y **«Grimorio de <hechizo>»** (círculos 3-4; un libro, **no se gasta**: se puede vender o prestar). Solo hechizos del catálogo de `src/magia.ts` (sin círculo 5, que es prohibido; sin hechizos inventados). Los de sombra y necromancia son magia negra y la línea del DM lo avisa.
- Salen en `generar_botin` de **saqueo, hallazgo y jefe**, nunca en tiendas, ni cuando se pide equipo (clase o calidad), ni con `categorias` sin «documento». Un intento por cada dos objetos pedidos (mínimo uno).
- **Probabilidad por intento** = base × (0,6 + 0,2 × peligro): saqueo 2 %, hallazgo 8 %, jefe 25 % (peligro 2 = ×1; peligro 5 = ×1,6). Con `categorias: ["documento"]` se duplica. Cifra orientativa en un hallazgo de 2 objetos de peligro 2: 1 botín de cada 12; en un jefe de 3 objetos y peligro 4: algo menos de la mitad de los botines (jefes son pocos). No sustituye la progresión: lo que enseña ya lo tiene el Hechicero por nivel o lo recibe el Druida con el cupo.
- **Rareza = círculo.** Círculo máximo por peligro: 1 → 1, 2-3 → 2, 4 → 3, 5 → 4. Peso: c0 30, c1 30, c2 20, c3 12, c4 6. Precio: 20 / 50 / 120 / 300 / 800 po. Calidad «encantado» desde el círculo 3.

## Aprender (`comprender_magia {quien, pergamino, sustituir?}`)

Sin herramienta nueva (siguen 89): se amplía `comprender_magia`. Solo el **Hechicero** y el **Druida**; el **Artificiero** (planos y hechizos de apoyo de lista cerrada) y el **Cantor de Pira** (secretos) **no**: su magia viene de su oficio, no de un papel.

- **Estudio** (sin don): **1 h de reloj por círculo (mínimo 1)** y prueba de **Arcanos** (Hechicero) o **Naturaleza** (Druida) contra **CD 10 + 2 × círculo** (la hace el motor con `resolverPrueba`: competencias, inspiración y demás ya van incluidas). Éxito: aprende. Fallo: la hora corre, el papel sigue (puede reintentar); fallo por **5 o más**: el pergamino se estropea (el grimorio nunca). No se estudia en combate ni inconsciente.
- **Con el don arcano mágico: solo leerlo**, sin tiempo ni prueba. El «don arcano» del motor es `Personaje.don === "magico"` (lo da `tirar_don_arcano` con un 20; el Hechicero lo guarda además en `magia.don`); está en `src/reglas_clases_base.ts` (`tieneDonMagico`), el mismo concepto que usan el Artificiero y el Druida. Para el Druida es una definición propia (**a confirmar**): su don mágico equivale a «comprende al instante».
- **Círculo**: hasta el que domina (Hechicero: su maestría; Druida: el de sus espacios, 1 al empezar, 2 desde el nivel 4, 3 desde el 11, 4 desde el 15).
- **Druida**: solo hechizos de su lista elemental cerrada; cupo 2/3/4. Con el cupo lleno, error claro y opción **`sustituir: «<hechizo que olvida>»`**.
- **Hechicero sin don**: lo de sus tipos de magia, hasta su círculo, **ya está en su grimorio automático**: el papel no enseña nada (error, no se gasta). El papel sirve para un hechizo **suelto de otro tipo** (`magia.sueltos`, máximo **2**, 3 desde el nivel 11; con el cupo lleno, `sustituir`), que lanza con `lanzar_hechizo` aunque no domine ese tipo (si es magia negra o sin licencia, el aviso de licencia al DM sigue funcionando). **Hechicero con don**: lo aprende como con «visto» (y suma su tipo).
- Todas las comprobaciones van **antes** de gastar reloj, prueba o papel.

## A confirmar

1. Horas, CD (10 + 2 × círculo) y fallo por 5 o más (el papel se estropea).
2. Que el Hechicero sin don reciba «hechizos sueltos» (único uso con sentido, porque su grimorio ya cubre sus tipos) y su cupo (2 / 3).
3. Que el don arcano mágico del Druida lea al instante.
4. Pergamino que se gasta (c0-2) frente a grimorio que no (c3-4); sin venta en tiendas.
5. Frecuencias (2 / 8 / 25 %).
