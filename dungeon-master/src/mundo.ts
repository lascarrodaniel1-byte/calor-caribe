// Ambientación de la campaña: Velmora, el Reino del Sol Herido (dark fantasy).
// Las razas y clases definidas aquí son las únicas que acepta guardar_personaje,
// y sus rasgos de curación los aplica el motor de heridas (heridas.ts).
import { resumenCestos } from "./runas_haema_base.js";

export interface RasgosCuracion {
  /** Bonificador a las salvaciones contra infección. */
  infeccion: number;
  /** Bonificador a la tirada de recuperación al terminar de sanar una herida. */
  recuperacion: number;
  inmunePodre: boolean;
  /** Cómo le afecta la magia divina: "normal" (1 Ceniza), "doble" (2 Ceniza) o "no_funciona". */
  magia: "normal" | "doble" | "no_funciona";
  /** Heridas leves (sin efecto en el juego). */
  levesRapidas: boolean;
}

export interface Raza {
  nombre: string;
  descripcion: string;
  atributos: string;
  rasgos: string[];
  curacion: RasgosCuracion;
  notaCuracion: string;
  /** Velocidad de caminar en metros por asalto (9 si no se dice). */
  velocidad?: number;
  /** Velocidad de natación base en metros por asalto, si la raza nada mejor que camina (la usa quien está en el agua). */
  velocidadNado?: number;
}

export interface Clase {
  nombre: string;
  base: string;
  dadoGolpe: number;
  principal: string;
  salvaciones: string;
  rasgos: string[];
  equipo: string;
  /** Equipo inicial de las partidas NUEVAS (reforma de armaduras, docs/ARMADURAS.md); si falta, el de siempre. Las partidas antiguas siguen con `equipo`. */
  equipoNuevo?: string;
  /** Bonificador de atributo que da la clase al crear el personaje (el Cantor de Pira: +1 CAR; ver bardo_base.ts). */
  bonoAtributo?: Partial<Record<"fue" | "des" | "con" | "int" | "sab" | "car", number>>;
}

const CURACION_NORMAL: RasgosCuracion = {
  infeccion: 0,
  recuperacion: 0,
  inmunePodre: false,
  magia: "normal",
  levesRapidas: false,
};

export const RAZAS: Raza[] = [
  {
    nombre: "Humano del Faro",
    descripcion:
      "Supervivientes tozudos de Aldenmar y sus aldeas. Son la mayoría, desconfían de todo lo que no es humano y rezan a dioses que ya no contestan.",
    atributos: "+1 a todos los atributos",
    rasgos: ["Obstinación: ventaja en salvaciones para no quedar asustado", "Una competencia de habilidad adicional"],
    curacion: CURACION_NORMAL,
    notaCuracion: "Sin rasgos especiales.",
  },
  {
    nombre: "Enano de Karak-Dûm",
    descripcion:
      "Exiliados de la Fortaleza Silente, sellada desde que algo despertó en lo profundo. Cargan con la vergüenza de haber huido y con la memoria de los nombres de sus muertos.",
    atributos: "+2 CON, +1 FUE",
    velocidad: 7.5,
    rasgos: ["Velocidad 7,5 m (patas cortas, pasos firmes)", "Visión en la oscuridad (18 m)", "Resistencia al daño de veneno y ventaja en salvaciones contra veneno", "Competencia con hachas y martillos de guerra", "Ojo de minero: ventaja en Percepción y en Sigilo", "Runas de forja (desde el nivel 7 real): graba una runa en un arma (+1d4 de fuego, frío, rayo o piedra por golpe, con su estado) o en una armadura (protección leve a un tipo); 1 hora y 1 mena de hierro; una runa activa y dos desde el nivel 11"],
    curacion: { ...CURACION_NORMAL, infeccion: 2 },
    notaCuracion: "+2 en salvaciones contra infección.",
  },
  {
    nombre: "Elfo Marchito",
    descripcion:
      "Sus bosques murieron con los dioses. Su piel es grisácea, su memoria larguísima y su carne apenas se renueva: un elfo herido arrastra la herida durante meses.",
    atributos: "+2 DES, +1 SAB",
    velocidad: 10.5,
    rasgos: ["Velocidad 10,5 m", "Visión en la oscuridad (18 m)", "Trance: 4 h de meditación equivalen a dormir", "Ventaja contra ser hechizado", "Memoria larguísima: ventaja en Historia y en pruebas de saber o de recordar el pasado; una vez por arco recibe una pista erudita sin tirada", "Savia marchita: resistencia al daño necrótico", "Disparo certero: +1 a los ataques a distancia con arco y ventaja en el primer ataque a distancia de cada combate"],
    curacion: { ...CURACION_NORMAL, inmunePodre: true, recuperacion: -2 },
    notaCuracion: "Inmune a la Podre, pero −2 en las tiradas de recuperación.",
  },
  {
    nombre: "Draconiano de Hollín",
    descripcion:
      "Humanoides de talla mediana con escamas oscuras como el hollín, cuernos cortos y una cola larga, como los kobolds. Viven en los bordes quemados y junto a las fumarolas de las Ciénagas de Hollín, donde el hollín los marca. Tienen fama de negociadores implacables y de cumplir su palabra de dragón: en un trato, nadie les gana el precio.",
    atributos: "+2 CAR, +1 DES",
    velocidad: 10.5,
    rasgos: [
      "Talla mediana, velocidad 10,5 m",
      "Cuernos: Cabezazo 1d6 + FUE contundente, sin arma",
      "Cola: ventaja para no ser derribado y Golpe de cola 1d4 contundente (sin FUE) como acción adicional (una vez por asalto)",
      "Aliento de ácido: una vez por descanso corto, línea de 4,5 m, 2d6 de ácido (3d6 al nivel 5, 4d6 al 9, 5d6 al 13); salvación de DES contra CD 8 + competencia + CON, mitad si la supera",
      "Escamas de hollín: resistencia al daño de ácido",
      "Palabra de dragón: ventaja en Persuasión al negociar tratos y precios",
      "Clima: bien con el calor, con el frío y con la humedad (sin resistencia al daño de fuego ni de frío)",
      "Debilidad a la magia: desventaja en las salvaciones contra hechizos y efectos mágicos; no puede recibir el don arcano MÁGICO (sí el físico) ni, por tanto, ser Hechicero",
    ],
    curacion: CURACION_NORMAL,
    notaCuracion: "Curación normal, sin extras.",
  },
  {
    nombre: "Varg",
    descripcion:
      "Humanos marcados por la Maldición del Lobo: ojos amarillos, colmillos, vello espeso. La Inquisición los quema si los atrapa; la Compañía del Cuervo los contrata sin preguntar.",
    atributos: "+2 FUE, +1 CON",
    velocidad: 12,
    rasgos: ["Velocidad 12 m (zancada de lobo)", "Olfato de lobo: ventaja en Percepción basada en el olfato", "Mordisco: 1d6 + FUE perforante", "Furia de la luna: una vez por descanso largo, +2 al daño cuerpo a cuerpo durante 1 minuto"],
    curacion: { ...CURACION_NORMAL, recuperacion: 2, levesRapidas: true, magia: "doble" },
    notaCuracion: "La magia divina le quema (2 de Ceniza).",
  },
  {
    nombre: "Nacido Pálido",
    descripcion:
      "Hijos de mortales y de la Corte Pálida. Fríos al tacto, sin reflejo nítido. Pueden pasar por humanos… hasta que tienen hambre.",
    atributos: "+2 CAR, +1 DES",
    rasgos: ["Visión en la oscuridad (18 m)", "Mordisco vampírico: 1d4 + CON necrótico y recupera PV igual al daño (una vez por descanso corto)", "Andar de araña: trepa sin pruebas durante 1 minuto (una vez por descanso largo)"],
    curacion: { ...CURACION_NORMAL, infeccion: 2, magia: "no_funciona" },
    notaCuracion: "+2 contra infección; la magia divina no le afecta en absoluto.",
  },
  {
    nombre: "Tritón de las Mareas",
    descripcion:
      "Gente de piel azul pizarra o verde mar, con branquias bajo las orejas, dedos palmeados y ojos de pez: viven en los estuarios, las costas y los ríos negros de Hollín, en aldeas de caracolas y cascos hundidos. Se dicen hermanos de los ahogados que sí supieron volver. Desconfían de las sirenas, y las sirenas, de ellos: algo se rompió entre las dos gentes del agua hace mucho. Siglos de desprecio de los Humanos del Faro y los Elfos Marchitos los apartan de leyes, puertos y gremios, y aprenden a no fiarse de nadie de tierra. Aun así, su cuerpo, hecho para la corriente, los cuenta entre los más fuertes del reino: cargadores, remeros, estibadores y luchadores de arpón.",
    atributos: "+2 CON, +2 FUE, −1 CAR",
    velocidadNado: 12,
    rasgos: ["Anfibio: respira aire y agua; bajo el agua no se ahoga y nada con soltura (sin desventaja al luchar sumergido)", "Nada 12 m por asalto; en tierra, 9 m", "Visión en la oscuridad (18 m), también en aguas turbias", "Resistencia al daño de frío", "Piel que pide agua: en tierra tiene sed el doble de rápido (sin beber, con sed a las 6 h, deshidratado a las 12 h y agotamiento al cabo de un día de tierra seca…) y, tras un día entero sin mojarse, la piel se agrieta (desventaja en pruebas de característica hasta que se moje)", "Lluvia: con llovizna, lluvia o tormenta no pasa sed y gana +1 (+2 en tormenta) a ataques, pruebas y salvaciones (con estaciones activas)"],
    curacion: { ...CURACION_NORMAL, infeccion: 1 },
    notaCuracion: "+1 en salvaciones contra infección.",
  },
  {
    nombre: "Cenizo",
    descripcion:
      "Nacidos durante el Eclipse Eterno, con brasas en los ojos y la piel veteada de gris. Muchos creen que llevan dentro una chispa de los dioses muertos.",
    atributos: "+2 CON, +1 SAB",
    rasgos: ["Resistencia al daño de fuego", "Corazón de brasa: inmune al estado «quemado» (además de resistir el fuego)", "Ojos de brasa: visión en la oscuridad (18 m); el humo y la ceniza no limitan su vista", "Brasa interior: una vez por descanso corto y otra por descanso largo puede cauterizar la hemorragia de un aliado (o la suya) con la mano sin sufrir daño adicional", "Chispa divina: conoce el truco Llama sagrada (SAB, daño radiante, +1 dado en los niveles 7, 11 y 15; con un fallo grave de la salvación puede dejar «quemado»)"],
    curacion: CURACION_NORMAL,
    notaCuracion: "Cauterio sin dolor una vez por descanso corto y otra por descanso largo.",
  },
];

export const CLASES: Clase[] = [
  {
    nombre: "Mercenario del Cuervo",
    base: "Guerrero",
    dadoGolpe: 10,
    principal: "FUE o DES",
    salvaciones: "FUE, CON",
    rasgos: [
      "Estilo de combate (oficio de la Compañía): +1 a todo ataque con armas",
      "Segundo aliento (1 por descanso corto o largo): acción adicional; recupera 1d10 + nivel PV (no detiene hemorragias)",
      "Competencia con todas las armas, escudos y armaduras ligeras y medias (reforma de armaduras: la pesada es solo del Caballero Juramentado y en el Mercenario no cuenta)",
      "Rango en la Compañía: empieza de Polluelo (recluta) y asciende al subir de nivel: Cuervo (nv. 3), Garra (5), Corax (8), Ala Mayor (11: puede concursar por el puesto de mariscal, Hugin o Munin); cada rango trae ventajas y mando",
      "Pluma del Cuervo Negro: pertenece a la Compañía del Cuervo Negro y la lleva en el sombrero o el hombro. En cualquier cuartel, campamento o puesto de la Compañía (su cuartel general está en Aldenmar) tiene cama, comida y rumores de contratos; los demás mercenarios y desertores lo tratan como a uno de los suyos (ventaja en Persuasión e Intimidación con ellos)",
      "Código del Cuervo: la Compañía no pregunta por la raza ni por el pasado, y cobra a quien rompe un contrato o alza la mano contra otro cuervo; a cambio, de vez en cuando la Compañía reclama un servicio",
    ],
    equipo: "Cota de mallas, espada larga, escudo, ballesta ligera y 20 virotes, petate, 10 po",
    equipoNuevo: "Armadura de escamas, espada larga, escudo, ballesta ligera y 20 virotes, petate, 10 po",
  },
  {
    nombre: "Berserker de Ceniza",
    base: "Bárbaro",
    dadoGolpe: 12,
    principal: "FUE",
    salvaciones: "FUE, CON",
    rasgos: [
      "Furia del fuego viejo (acción adicional; 2 usos por descanso largo, 3 desde el nivel 5, 4 desde el 8): es un vestigio de la conexión con Æsir, el dios más antiguo. Cobra su precio: mientras dura, INT y CAR a la mitad y +2 al modificador de FUE (se suma al bono base). Dura 1 minuto: el pelo se vuelve del color de la ceniza, +2 al daño cuerpo a cuerpo, resistencia al daño contundente, cortante y perforante. Al terminar, salvación de CON CD 10 o una herida moderada sin tratar se agrava",
      "Trance (niveles 1-4): en furia entra en trance y no distingue aliados de enemigos; su golpe cae sobre quien tenga a su alcance. Desde el nivel 5 la furia se aclara. En el nivel 7 la furia contiene su hemorragia mientras dura (se reabre al terminar)",
      "Defensa sin armadura: CA 10 + DES + CON (con escudo). Armadura: solo pieles y cuero, y sus pieles especiales (Pieles de ceniza, Capucha de trofeo de caza, Calzas de cuero ceniciento); la media y la pesada no cuentan para él y no le quitan la furia. (Partidas anteriores a la reforma de armaduras: con una armadura de CA base mayor de 14 no entra en furia; el escudo no cuenta)",
      "Elegido de Æsir: los Berserkers de Ceniza se eligen desde niños mediante un rito de elección y se les enseña a sobrevivir y a luchar. Se reconocen por la mecha gris que les nace en el pelo; con la furia, el pelo entero se vuelve cenizo",
      "Origen: Skandia, las Islas del norte (un archipiélago helado de inviernos larguísimos, atacado a veces por wyrms y dragones): de allí viene la tradición berserker. En Velmora llegaron como mercenarios, exiliados o náufragos del hielo (los detalles, propuesta a confirmar)",
      "Marcas de Ceniza (confirmado): herir a un compañero en trance deja marcas de Ceniza de verdad (las de la Ceniza del mundo: 3 visibles, 6 los no-muertos lo sienten suyo, 10 algo le habla) en la piel de la víctima y del propio Berserker",
      "Magia del Berserker: puede aprender magia de daño, refuerzo y, con nivel alto o afinidad, encantar sus armas para que regresen; de la elemental solo domina los rayos y el hielo básicos (hasta círculo 2)",
      "Fortaleza de Berserker (propuesto, pendiente de confirmar): lo que los hace especiales es su fiereza y su fortaleza física, y poco más. Gana +1 PV máximo por cada nivel y tiene ventaja en las salvaciones de CON",
    ],
    equipo: "Hacha a dos manos, 2 hachas de mano, pieles, 4 jabalinas, 5 po",
    equipoNuevo: "Hacha a dos manos, 2 hachas de mano, Pieles de ceniza, 4 jabalinas, 5 po",
  },
  {
    nombre: "Caballero Juramentado",
    base: "Paladín",
    dadoGolpe: 10,
    principal: "FUE y CAR",
    salvaciones: "SAB, CAR",
    rasgos: [
      "Juramento a Ka'i (honor y fe): le da su poder mágico. Jura de 1 a 5 votos de Ka'i (Verdad, Amparo, Lealtad, Luz, Descanso, Merced); cuantos más, más fuerte su magia —y más grave romperlos, como una liga estirada—: de la debilidad a que su propio poder lo queme y pierda la magia para siempre. Sin juramento no tiene poder",
      "Sentido divino (CAR+1 usos por descanso largo): detecta no-muertos y corruptos a 18 m (36 m desde el nivel 6)",
      "Imposición de manos: reserva de PV de nivel × (3 + 2 × votos). Curar PV es libre y no deja Ceniza; la imposición de manos detiene también una hemorragia",
      "Luz contra la Podre (nivel 7): su luz purga la Podre de lo que toca (ambientación: sin efecto en las reglas)",
      "Ceniza menor: gracias al juramento, su magia deja una marca de Ceniza de cada cuatro usos",
      "Armadura pesada (reforma de armaduras): es el único que lleva Cota de mallas, Armadura de placas, loriga y piezas de placas; con ellas paga sus costes (desventaja en Sigilo y en pruebas de DES, más sed, vulnerabilidad al rayo y, con placas, al trueno, y FUE mínima)",
    ],
    equipo: "Armadura de escamas, espada larga, escudo, símbolo de Ka'i (un sol de hierro), 5 jabalinas, 8 po",
  },
  {
    nombre: "Cazador de Brujas",
    base: "Explorador",
    dadoGolpe: 10,
    principal: "DES y SAB",
    salvaciones: "FUE, DES",
    rasgos: [
      "Origen: el oficio nació en el Califato zhalsemenida, Zhal (el continente desértico del suroeste, dueño de los monopolios de sal, territorio del califa Ṣalāḥ ad-Dīn), por esta cadena: su suelo es tan rico en sal que los muertos no se alzan, así que no hay Hambrientos ni se hacen allí ritos funerarios; por eso acudieron muchas brujas a practicar NECROMANCIA (los muertos no se alzaban solos) y, para perseguirlas, nacieron los Cazadores de Brujas. Llegó a Velmora con exiliados y mercenarios de allí; la Inquisición lo tolera y le da su beneplácito, pero no están afiliados. Se parece más a los mercenarios: es un arte que se transmite libremente de maestro a aprendiz y no existe una orden central",
      "Enemigo predilecto: no-muertos y brujas (las hechiceras de la magia negra, cazadas por eso) y hechiceros que la practican (ventaja para rastrearlos y recordar saber sobre ellos)",
      "Explorador nato: no se pierde en un tipo de terreno elegido",
      "Filos de sal y plata: sus shotels van ribeteados de plata y los frota con sal (la sal de calidad y sus Frascos de sal vienen del Califato); ignoran la resistencia de los no-muertos",
      "Papeles de runas (papeles): hojas llenas de escritura y runas que no se usan sobre el rival sino alrededor de la zona de la pelea, sobre todo en espacios cerrados, clavadas con estacas. Apagan la regeneración y quitan CD a los poderes de brujas, hechiceros y no-muertos; cuanto más nivel, más fuertes son los seres que mitigan. A nivel alto (10+) curan: cada asalto cierran una herida leve y cada tres bajan una moderada un nivel. Solo hay dos maneras de usarlos directamente sobre un rival: clavándole un papel con una estaca, o, a distancia, con su sangre (la toma al herirlo y la quema con una hoja)",
      "Mascota (mascota): un halcón o un ratón, a elección del jugador; en las partidas nuevas, además, competencia en Trato con animales",
      "Rastro de la magia (rastro_magico): detecta hechizos y maldiciones y «amarra» un hechizo de magia negra a quien lo lanzó para rastrearlo con solo tener a la víctima o al objeto; cuanto más nivel, más sabe",
      "Carácter del oficio: meticulosos y algo supersticiosos, escriben cada noche en su cuaderno de runas (heredado de su maestro, al que añaden las suyas) y no cazan sin conocer a su presa. Son mercenarios con un código: «primero se rastrea, luego se juzga»; no queman a nadie sin pruebas, distinguen la magia de su abuso y desconfían igual de los magos libres que de la Inquisición que los tolera. Hablan poco, con humor seco, y cobran por contrato (aldeas, gremios, nobles)",
    ],
    equipo: "Cuero tachonado, látigo de metal, dos shotels, Frascos de sal (5), estacas (para clavar los papeles), 10 hojas de runas, 6 po (los más veteranos del oficio lucen un urumi)",
    equipoNuevo: "Cuero tachonado, látigo de metal, dos shotels, estacas (para clavar los papeles), 10 hojas de runas, 6 po",
  },
  {
    nombre: "Degollador",
    base: "Pícaro",
    dadoGolpe: 8,
    principal: "DES",
    salvaciones: "DES, INT",
    rasgos: [
      "Ataque furtivo: +1d6 daño con ventaja o un aliado adyacente al objetivo. Solo con armadura ligera (cuero, cuero tachonado; propuesta a confirmar): con una media o pesada no lo hace ni estudia a la presa; el escudo no cuenta",
      "Pericia en dos habilidades",
      "Jerga de ladrones de Aldenmar: asesino a sueldo de la organización criminal de la ciudad (sin nombre ni ritos) o por su cuenta",
      "Estudiar a la presa (estudiar_presa, 1 uso por descanso corto): observa a un objetivo fuera de combate; su primer ataque contra él tiene ventaja y suma el furtivo",
      "Cerbatana y dardos impregnables (dardos): sopla dardos (1 de daño, 30 m) impregnados con viales de veneno o de sueño; si hieren, la víctima los resiste con CON como los viales (CD 13 la hiel, 12 la amapola)",
      "Entrar y salir (forzar_acceso): abre ventanas, puertas atrancadas, cerraduras, rejas y ataduras con ventaja en Juego de manos",
      "Esquiva: ventaja en las salvaciones de DES, y esquivar le resulta fácil: la acción de Esquivar la hace como acción adicional",
    ],
    equipo: "Armadura de cuero, 2 dagas, cerbatana con 20 dardos, 1 vial de Leche de Amapola Negra, herramientas de ladrón, capa oscura, 12 po",
  },
  {
    nombre: "Flagelante",
    base: "Monje",
    dadoGolpe: 8,
    principal: "DES y SAB",
    salvaciones: "FUE, DES",
    rasgos: [
      "Artes marciales: golpes sin armas de 1d4 y ataque adicional con acción adicional",
      "Devoto de Haema, la diosa de la sangre que se sacrificaba y usaba su sangre para dañar y curar: monje guerrero hecho para recibir daño y devolverlo",
      "Comunión del dolor (siempre activa, no se invoca): los PV máximos se dividen en cuatro cuartos (nivel de dolor 1-4) y cuanto más cerca de la muerte, más daño: +1, +2, +3 o +4. No cambia sus características ni lo ciega: es sereno, siente sus heridas pero el dolor no le da desventaja ni lo entorpece al atacar",
      "Sangre fría (pasiva): la hemorragia no le quita PV y tiene ventaja en las salvaciones contra la muerte. La sangre de Haema lo hace inmune a los efectos secundarios de la Sangre de Santo",
      "Sangre ajena (sangre_ajena, acción adicional, niveles 1-4): bebe o se unta la sangre de un enemigo herido para curarse (2d6 + nivel) y detener su hemorragia. Desde el nivel 5 es pasiva: el mero contacto con la sangre de un enemigo al que hiere lo cura, sin untarla",
      "Cadenas (cadenas): ata a un enemigo o lo atrae hasta su alcance (hasta 6 m)",
      "Runas de Haema (grabar_runa): tatuajes que se hace con aguja y su propia sangre, sin coste ni debilidad (1 hora fuera de combate). 1 casilla desde el nivel 1, 2 desde el 5, 3 desde el 9 y 4 desde el 13; 8 runas: Mano del penitente (+daño), tres Estigmas (un dado mágico extra: dolor psíquico, hierro fuego, Haema necrótico y cura), Corazón de Haema (+PV máximos), Costra del cauterio (protección al fuego), Paso del penitente (+velocidad) y Cadena de Haema (cadenas a 9 m)",
      `Cestos de sangre (usar_recurso, acción adicional; ${resumenCestos(1)} en el nivel 1, más con el nivel): guanteletes de sangre de Haema; mientras duran, sus golpes cuerpo a cuerpo hieren más, dejan hemorragia y lo curan`,
      "Defensa sin armadura: CA 10 + DES + SAB + 1 (sin tirada); no lleva armadura ni escudo del catálogo (solo su armadura especial: Hábito de penitente, Vendajes de sangre, Cilicio de Haema). Cicatrices de la penitencia: protección física natural en todo el cuerpo (2 hasta el nivel 8, 3 del 9 al 12, 4 desde el 13) y +3 m de velocidad sin armadura desde el nivel 4. (Partidas anteriores a la reforma de armaduras: CA 10 + DES + SAB, solo texto)",
    ],
    equipo: "Maza (1d6 contundente), cadenas (alcance 3 m), 10 kunais (1d4 perforante, arrojadizos), hábito raído, 3 po",
    equipoNuevo: "Maza (1d6 contundente), cadenas (alcance 3 m), 10 kunais (1d4 perforante, arrojadizos), Hábito de penitente, 3 po",
  },
  {
    nombre: "Segador",
    base: "Brujo (pacto del filo)",
    dadoGolpe: 8,
    principal: "CAR",
    salvaciones: "SAB, CAR",
    rasgos: [
      "Recolector de almas de Neter: Neter era el dios de las cosechas y la vegetación; al morir pactó con sus fieles para trasladar su esencia a ellos. Cosechar almas es el modo de pagar al dios, y su cadáver le habla (el DM puede pedirle cosas en sueños)",
      "Guadaña de Neter (guadana): hecha de los huesos del dios; la invoca como acción adicional, ataca con CAR, 1d10 cortante, alcance 3 m, a dos manos",
      "Descarga sobrenatural (descarga): 1d10 de fuerza a 36 m con ataque de CAR; 1 uso por descanso corto (2 desde el nivel 4)",
      "Deuda de Neter: todo poder suma Deuda, que pesa más cuanto más poder tiene (×1, ×2 desde el nivel 7, ×3 desde el 11) y se paga con almas",
      "Hablar con los muertos (hablar_con_muertos): un cadáver o espíritu responde hasta tres preguntas con lo que sabía en vida",
      "Magia de necromancia (años de vida como tributo)",
    ],
    equipo: "Armadura de cuero, guadaña de Neter (hueso del dios), foco (un hueso del dios), 2 dagas, 5 po",
  },
  {
    nombre: "Hechicero",
    base: "Mago",
    dadoGolpe: 6,
    principal: "INT",
    salvaciones: "INT, SAB",
    rasgos: [
      "Escuela de hechicería: solo los nobles o los ricos entran en ellas (salvo quien nace con el don arcano mágico, a quien incluyen por fuerza mayor). Cada escuela enseña UN tipo de magia (fuego, rayo, hielo, viento, agua, tierra, oscuridad, luz, curación, protección, mente, adivinación) y tiene licencia de la Inquisición; la sombra y la necromancia son magia negra, sin licencia. Empieza dominando un tipo y puede llegar a tres según su nivel (2 en el nivel 7, 3 en el 11): cada tipo nuevo es un capítulo de su grimorio que estudia él solo, sin maestro (aprender_tipo, 8 h de reloj); cuanto más nivel, más hechizos",
      "Comprensión: entiende cómo funciona cada tipo de magia y cada hechizo (comprender_magia) aunque no lo domine; para lanzarlo hace falta estudiarlo (aprender_tipo)",
      "Maestría por nivel: adepto (círculo 2), maestro (5, círculo 3) y archimago (9, círculo 4). Adepto desde el principio (suma su competencia a la tirada de lanzar)",
      "Con el don arcano MÁGICO (el DM tira un d20 por cada personaje nuevo antes de crearlo: 20 = don mágico; 19 = don físico, de cuerpo prodigioso: competencia +1 y FUE, DES y CON hasta 28; el sujeto más poderoso posible, en potencia y en acto): domina todos los tipos de magia con las mismas reglas y precios, comprende cómo se canaliza cada hechizo solo con verlo (lo aprende al instante, hasta el círculo que domina) y su maestría llega a ascendido en el nivel 15 (círculo 5, +8; INT hasta 24)",
      "Dominio de lo menor: sin catalizador, los hechizos dos círculos por debajo de su máximo no le cuestan nada y los de un círculo por debajo, la mitad; su bastón sirve de catalizador de calor, aliento o cordura (1 + un punto cada 4 niveles)",
      "Grimorio: conoce todos los hechizos de círculo 0 y 1 de sus escuelas; aprende más con maestros y grimorios; de maestro (nivel 7) inventa hasta 2 hechizos propios de su primer tipo (inventar_hechizo)",
      "Marcado: la Inquisición exige licencia a los magos; sin ella, es un hereje",
    ],
    equipo: "Daga, bastón, grimorio, 1 Piedra de brasa, ropa de viaje, 10 po",
  },
  {
    nombre: "Barbero-Cirujano",
    base: "Guerrero (variante sanadora)",
    dadoGolpe: 8,
    principal: "SAB y DES",
    salvaciones: "CON, SAB",
    rasgos: [
      "Cirujano de campo independiente: no pertenece a ninguna orden (las Hermanas de la Sutura cobran caro y lo miran con recelo); detiene hemorragias y cura donde caen, con el enemigo cerca",
      "Pericia en Medicina (doble bonificador de competencia)",
      "Mano de cirujano: +2 a toda tirada de tratamiento (+3 desde el nivel 4); la falta de material solo le penaliza a la mitad; Triaje: tratar en pleno combate le pesa la mitad",
      "Mano firme (uso real): una vez por descanso largo puede repetir una tirada de tratamiento fallida",
      "Anatomía: apuntar le cuesta la mitad y puede golpear nervios (atacar {nervio}): entumece un brazo o una pierna, o paraliza un asalto con la columna",
      "Magia contra el dolor (Adormecer el dolor, Anestesia profunda) y elemental leve de fuego y hielo (Brasa cauterizadora, Frío de quirófano); sin Cerrar la carne",
      "Cuidados de estado, Ungüentos, Cauterio y quemaduras y Frío ralentizador (usar_recurso; consultar_reglas clase)",
    ],
    equipo:
      "Herramientas de cirujano, kit de sanador (10 usos), sierra de huesos (1d6 cortante), 2 frascos de alcohol fuerte, cuero, ballesta ligera y 20 virotes, 7 po",
  },
  {
    nombre: "Cantor de Pira",
    base: "Bardo",
    dadoGolpe: 8,
    principal: "CAR y DES",
    salvaciones: "DES, CAR",
    bonoAtributo: { car: 1 },
    rasgos: [
      "Juglar de las piras: canta junto a las hogueras del rito de sal y fuego para que los muertos descansen y los vivos aguanten otra noche; recorre caminos y tabernas con su instrumento. Su voz es oficio, no magia: sus cantos no cobran tributo ni dejan Ceniza",
      "Carisma de oficio: +1 CAR al crear el personaje y CAR hasta 22 (el resto de clases, hasta 20)",
      "Armas y armadura ligeras: cuero y armas muy ligeras (daga, espada corta, sable de abordaje, kunai, honda), sin escudo (la mano libre es del instrumento) y sin Ataque adicional",
      "Instrumento de oficio: empieza con uno a su elección (flauta de hueso, zanfona, arpa de tripa, tambor de pellejo, cuerno de latón o laúd de oficio) y puede llevar hasta 3; solo narrativos",
      "Inspiración bárdica (usar_recurso, acción adicional; max(2, mod CAR) usos por descanso largo): da a un aliado que lo oye un dado (d6; d8 desde el nivel 7, d10 desde el 11, d12 desde el 15) para una tirada de ataque, salvación o prueba que falle por poco",
      "Canto (usar_recurso, acción adicional; 2 usos por descanso corto, 3 desde el nivel 4, 4 desde el 11): Himno de pira (desde el 1), Contracanto y Disonancia (desde el nivel 4), sin tributo ni Ceniza. Cantar exige voz",
      "Voz que mueve a la gente: con un Canto (opcion actitud, Persuasión; o arenga, Interpretación ante un gentío) mueve UN peldaño la actitud de un PNJ (hostil, receloso, neutral, amistoso, devoto), una vez por PNJ y día; una arenga muy buena ofrece una hazaña por arco",
      "Secretos mágicos (desde el nivel 7: 2, 4 desde el 11 y 6 desde el 15): hechizos prestados de otras clases, de una lista cerrada de 12 sin daño y de círculo 2 como mucho (modificar_personaje {agregar_hechizos}); lanza con CAR y cobra el tributo normal",
      "Competencias: Persuasión, Engaño, Interpretación, Percepción, Sigilo, Perspicacia e Historia",
      "Pericia (competencia doble) en 2 de esas habilidades al crear (por defecto Persuasión y Engaño) y en 2 más desde el nivel 7 (por defecto Percepción y Sigilo); solo en pruebas de habilidad",
      "Aprendiz de mucho: en las pruebas de habilidad en que no es competente suma la mitad de su competencia (redondeando abajo)",
    ],
    equipo: "Armadura de cuero, espada corta, 2 dagas, honda con 20 balas, un instrumento a elegir, 10 po",
  },
  {
    nombre: "Artificiero",
    base: "Artificiero",
    dadoGolpe: 8,
    principal: "INT",
    salvaciones: "CON, INT",
    rasgos: [
      "Ingeniero de reliquias: repara y activa huesos de dioses muertos y ceniza como ingenios en la ruina de Velmora. Magia media: un cupo corto de hechizos de apoyo (INT) y, sobre todo, infusiones, un autómata y artefactos; no es hechicero, ni cirujano, ni herrero",
      "Armadura ligera y media y escudo (la pesada no cuenta); armas simples, ballesta y herramientas de ingeniero; Ataque adicional en el nivel 4",
      "Competencias de oficio: Arcanos, Historia, Investigación y Juego de manos, más 2 a elegir (Medicina, Percepción, Naturaleza, Supervivencia, Perspicacia o Sigilo; 3 desde el nivel 7); Pericia (doble) en una desde el nivel 5 y otra desde el 9. Ventaja por el motivo al reparar, desactivar, abrir mecanismos, descifrar reliquias y forjar",
      "Infusiones (artificiero {accion: infundir}): marca objetos del grupo con efectos hasta el descanso largo (arma de ceniza, filo de brasa, escudo de pulsos, coraza de resonancia, botas de impulso, lente de vigía); cupo 1, y más con el nivel; 1 hora por infusión",
      "Autómata de ceniza (artificiero {accion: automata_crear}): compañero con PV, CA y un golpe de pistón que actúa con su acción adicional; Reparar lo cura. Desde el nivel 5 puede fusionarse con él (fusionar / separar) y llevarlo puesto como armadura: CA 12 + DES (máx. 2), y el daño recibido va primero a los PV del autómata",
      "Artefactos con usos (usar_recurso): Granada de ceniza, Ancla magnética, Pulso eléctrico y Torreta de campaña; Reparar (1d8 + INT) a su autómata, a constructos y a piezas dañadas",
      "Magia de apoyo (modificar_personaje {agregar_hechizos}): 2 hechizos de una lista cerrada sin daño (3 desde el nivel 7, 4 desde el 11; círculo 3 desde el 11); lanza con INT y paga el tributo normal",
    ],
    equipo: "Cuero tachonado, escudo, martillo de guerra, ballesta ligera y 20 virotes, herramientas de ingeniero, 10 po",
  },
  {
    nombre: "Druida",
    base: "Druida",
    dadoGolpe: 8,
    principal: "SAB",
    salvaciones: "INT, SAB",
    rasgos: [
      "Invocador del páramo: llama a los espíritus de los elementos y a las bestias de la tierra para que luchen a su lado. Magia media y solo elemental (SAB); no es hechicero de escuelas ni ata restos de dioses",
      "Armadura ligera de cuero y pieles y rodela (sin metal pesado: la armadura media y la pesada no cuentan); armas simples, bastón y honda; sin Ataque adicional",
      "Competencias: Naturaleza, Supervivencia, Trato con animales, Medicina y Percepción. Ventaja por el motivo al rastrear (con «rastro fresco» si pasó hace menos de un día), con hierbas y clima y con animales",
      "Llamar espíritu elemental / Llamar bestia (usar_recurso, en combate): un espíritu de fuego, hielo, rayo, viento, agua o tierra, o un lobo, halcón o jabalí (oso desde el nivel 7); PV, CA y daño según su nivel; 1 llamada por descanso largo al empezar (más con el nivel); dura hasta el fin del combate",
      "Topes: 1 invocado a la vez hasta el nivel 6 y 2 desde el 7 (el segundo, reducido); nunca 3. Los ordena con su acción adicional (atacar {atacante: el invocado}) y los cura con Tejer savia (1d8 + SAB)",
      "Magia elemental media (modificar_personaje {agregar_hechizos}): 2 hechizos de una lista cerrada de fuego, rayo, hielo, viento, agua y tierra (3 desde el nivel 7, 4 desde el 11; círculo 3 desde el 11 y 4 desde el 15); lanza con SAB y paga el tributo normal",
    ],
    equipo: "Armadura de cuero, rodela, bastón, honda con 20 balas, daga, saco de hierbas y un amuleto de raíz, 8 po",
  },
];

export const NOMBRES_RAZAS = RAZAS.map((r) => r.nombre) as [string, ...string[]];
export const NOMBRES_CLASES = CLASES.map((c) => c.nombre) as [string, ...string[]];

export function raza(nombre: string): Raza | undefined {
  return RAZAS.find((r) => r.nombre === nombre);
}

export function clase(nombre: string): Clase | undefined {
  return CLASES.find((c) => c.nombre === nombre);
}

export const AMBIENTACION = `# Velmora, el Reino del Sol Herido

Hace noventa y nueve años, en la Noche del Eclipse Eterno —la Caída—, los dioses fueron asesinados. Nadie sabe quién lo hizo. Desde entonces el sol es un disco gris que alumbra como un crepúsculo perpetuo, las cosechas salen raquíticas y los muertos que no reciben el rito de sal y fuego a veces se levantan. Los cadáveres de los dioses cayeron sobre el mundo y aún hoy se excavan sus huesos, su sangre seca y sus reliquias, que se venden a precio de oro.

## Tono
Dark fantasy: violencia con peso, recursos escasos, moral gris, esperanza difícil pero posible. Las heridas importan, el frío y el hambre importan, y casi todo tiene un precio. Nada de humor de taberna fácil; sí humor negro de supervivientes.

## Regiones
- **Aldenmar, la Ciudad-Faro**: el último gran bastión, rodeado de murallas y hogueras que nunca se apagan. La gobierna el Consejo de Ceniza y la vigila la Inquisición. Barrios altos limpios, barrios bajos hacinados, fosas comunes fuera de la muralla.
- **Las Ciénagas de Hollín**: pantanos de aguas negras y nieblas tóxicas, aldeas medianas sobre pilotes, contrabandistas, fiebres y cosas que se arrastran.
- **Karak-Dûm, la Fortaleza Silente**: la ciudad enana bajo las montañas, sellada desde dentro hace treinta años. A veces se oyen golpes al otro lado de la puerta.
- **El Bosque de Velo Rojo**: árboles que sangran savia roja, elfos marchitos y criaturas que imitan las voces de los muertos queridos.
- **La Marca Hueca**: llanuras de antiguas batallas, castillos en ruinas y caminos de no-muertos. Ahí gobiernan en secreto los señores de la Corte Pálida.
- **Las Agujas de Vahl**: monasterios colgados de riscos donde los flagelantes buscan, a través del dolor, la voz de los dioses muertos.
- **El Califato zhalsemenida** (otro continente, al suroeste; se llega por mar): desierto de dunas (las Dunas de huesos), oasis y una ciudad amurallada. Es riquísimo porque tiene los monopolios de la sal: la sal de calidad del mundo y los Frascos de sal salen de allí, y la Llama Gris y la Inquisición dependen de ella. Zhal, como se la llama en corto, es territorio del califa Ṣalāḥ ad-Dīn. Su suelo es tan rico en sal que los muertos no se alzan (no hay Hambrientos ni se hacen allí ritos funerarios), y por eso acudían brujas a practicar necromancia: para perseguirlas nació el oficio de los Cazadores de Brujas, que llegó a Velmora con exiliados y mercenarios.
- **Las Islas del norte (Skandia)** (archipiélago al noroeste; se llega por mar): inviernos larguísimos y casi sin verano, ventiscas, días cortos de invierno y, a veces, ataques de wyrms o dragones. De allí vienen los Berserkers. (Nombres de lugares y gentilicios, propuesta: consultar_reglas {tema: "mapa"}.)

## Facciones
- **La Inquisición de la Llama Gris**: purifican con fuego. Persiguen la brujería, a los varg y a los nacidos pálidos. Necesarios y temidos.
- **Las Hermanas de la Sutura**: orden de cirujanas y sanadoras. Sus enfermerías son las únicas fiables del reino; cobran caro, en dinero o en favores.
- **Las brujas** son las hechiceras de la magia negra y las cazan por eso, sobre todo los Cazadores de Brujas.
- **Los Caballeros Juramentados** juran ante Ka'i, el dios del sol (muerto): honor y fe. Su poder viene del juramento y se rompe si violan un voto.
- Los demás dioses, con sus dominios, costumbres y relaciones para usarlos en escena: consultar_reglas {tema: "dioses"}.
- **Æsir**: el dios principal de Skandia, de la guerra y la fuerza, y el más antiguo de todos. (Secreto del DM) Su fuego sobrevive como vestigio en los Berserkers de Ceniza, elegidos desde niños, que lo invocan en su furia.
- **La Compañía del Cuervo Negro**: mercenarios que luchan por quien pague, sin preguntas sobre la raza ni el pasado. Funciona como una organización, con rangos (Polluelo, Cuervo, Garra, Corax, Ala Mayor) y cuarteles en varios lugares, todos de la misma Compañía; su cuartel general está en Aldenmar. La dirigen dos mariscales, **Hugin y Munin**, juntos. Su puesto solo se ocupa por renuncia o muerte del mariscal, pero ambos están obligados a ceder el cargo mediante un **concurso de méritos** que se celebra cada 4 años, alternando: un concurso para el puesto de Hugin, cuatro años después para el de Munin, y así (cada puesto se disputa cada 8 años). Concursa cualquier Ala Mayor; el mérito se mide por las hazañas, el clamor de la tropa (votos), la fuerza en combate (un combate de prueba) y la decisión de los mariscales. Si los aspirantes no están a la altura, Hugin o Munin siguen o eligen a quien consideren capaz; si un mariscal se niega a ceder, el otro debe deponerlo ahí mismo por la fuerza.
- **La Corte Pálida**: nobleza vampírica que trata a las aldeas de la Marca como ganado… y, a su manera, las protege de cosas peores. (Secreto del DM: la unificó Dracone, el «Primus Imperatus», el primer regente pálido; hoy los pálidos forman parte de la orden de su hija, Ysolde, que lo mató con su propia mano, tras una fiera pelea y absorbiendo su esencia vital, en un golpe de estado después de la Caída: lo veía poco ambicioso y contrario a una idea imperialista que Dracone rechazaba por ética (su raza era demasiado civilizada y podía desatar barbarie). Ysolde quiere someter primero la Marca Hueca y después Velmora, con Aldenmar como premio.)
- **Los Devotos del Dios Hambriento**: un culto que cree que de la Podre nacerá un dios nuevo, y quiere ayudarlo a nacer.

## Amenazas
- **Los Hambrientos**: muertos alzados, lentos de uno en uno y terribles en manada. Su mordisco transmite la Podre.
- **La Maldición del Lobo** (secreto del DM; los PNJ solo conocen rumores): en la época de los dioses, Vaskar, un hombre traicionero que practicaba magia negra, quiso robar la esencia de Kashi, el dios de la luna, a través de uno de sus hijos (un lobo que cazó) para alargar su vida. Kashi, que lo sabía todo, lo maldijo mientras dormía bajo la luna y lo volvió lobo para la eternidad. De esa maldición nacen los Varg. Hoy vaga por el Bosque de Velo Rojo buscando un objeto del verdadero poder de Kashi que rompa su maldición; los objetos que se rumorean en el bosque son todos señuelos. La única reliquia real de Kashi es su Falange (no tiene poder para romper nada, tampoco su maldición; Vaskar solo cree que lo libera) (la falange del dedo anular del dios, símbolo de su unión con los seres de la luna): da bonus contra los Varg y teletransporta, en luna llena, a cualquier lugar al que llegue la luz de la luna; solo la usa un humano y solo bajo la luna llena (noche en la que Vaskar no puede salir), y sus sentidos malditos no pueden detectarla; quizá ni siquiera esté ya en el Velo Rojo.
- **El Juez Sin Ojos** (secreto del DM): hijo de Ka'i, el dios del sol, y de una humana. Los dioses le dieron la habilidad de ver la naturaleza divina y maldita de cada cosa y lo hicieron guardián de sus creaciones y de todo lo divino. Fue el primer Inquisidor y aún juzga. Se arrancó los ojos al quedar atrapado cuando fue a socorrer a su padre (ante la inminente muerte de Ka'i; Ka'i le recordó su misión y le pidió no flaquear ante el mal), pero conserva su don; vive en la catedral hundida bajo Aldenmar porque fue el último lugar donde habló con él, y allí solo guarda sus cosas, su botín y los recuerdos de su padre (entre ellos, un rayo de luz solar primigenia). Su enemigo es el primer Inquisidor (el Juez Sin Ojos), por su magia negra y la ofensa a los dioses; el Juez llegó tarde a juzgarlo y Kashi le retiró su favor por eso. Ficha completa: criatura «Vaskar».
- **La Podre**: una plaga que pudre la carne y luego la voluntad. No toda mordedura la contagia (los fuertes la resisten), pero una herida con Podre no se cura sola ni con magia divina: hay que cortar la carne podrida, cauterizar o encontrar remedios raros. Sin curar, a los siete días mata, y el muerto se alza como un Hambriento.
- **La Ceniza**: la magia divina se alimenta de los restos de los dioses muertos. Cura, pero deja en quien la recibe una marca de Ceniza: vetas grises en la piel, frío en los huesos, sueños con dioses muertos. Con 3 de Ceniza aparecen marcas visibles; con 6, los no-muertos sienten al personaje como uno de los suyos y los animales le rehúyen; con 10, algo empieza a hablarle por las noches. La Ceniza solo se borra con ritos raros y peligrosos.

## Moneda y economía
Se paga en piezas de oro (po), aunque en la calle circulan más el pan, la sal, el aceite de lámpara y los dientes de dios. La sal de buena calidad viene del Califato zhalsemenida, que la vende cara a todo el mundo. Un día de enfermería con las Hermanas cuesta 5 po; una cirugía mayor, 50 po o un favor.`;

export function textoRazasYClases(): string {
  const razas = RAZAS.map(
    (r) =>
      `- **${r.nombre}** (${r.atributos}). ${r.descripcion}\n  Rasgos: ${r.rasgos.join("; ")}.\n  Curación: ${r.notaCuracion}`,
  ).join("\n");
  const clases = CLASES.map(
    (c) =>
      `- **${c.nombre}** (base: ${c.base}; d${c.dadoGolpe}; principal: ${c.principal}; salvaciones: ${c.salvaciones}).\n  Rasgos de nivel 1: ${c.rasgos.join("; ")}.\n  Equipo inicial: ${c.equipo}.`,
  ).join("\n");
  return `## Razas jugables\n${razas}\n\n## Clases (el Hechicero es el único mago de verdad; el resto son combatientes, y solo los que nacen con el don o llegan a élite saben algo de magia)\n${clases}`;
}
