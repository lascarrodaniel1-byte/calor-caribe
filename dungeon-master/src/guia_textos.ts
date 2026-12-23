// Textos NUEVOS de la vista previa del formulario de personaje: línea corta, lore breve, «Destaca en» y la frase de cada subclase del Flagelante.
// Son solo presentación y solo información pública (nada del DM). Las reglas (atributos, rasgos, dado, equipo, niveles) salen de mundo.ts y compañía,
// nunca se copian aquí. La prueba tests/motor/t-guia-personaje.ts falla si falta una raza o clase o si un texto pasa del largo.
import type { IdSubclase } from "./subclases_flagelante_base.js";

export interface TextoGuia {
  /** Una sola línea (60-90 caracteres): qué es. */
  linea: string;
  /** Una o dos frases de ambientación. */
  lore: string;
  /** De 2 a 4 etiquetas cortas. */
  destaca: string[];
}

export const GUIA_RAZAS: Record<string, TextoGuia> = {
  "Humano del Faro": {
    linea: "Humanos tozudos y versátiles de Aldenmar: un poco de todo y una dote desde el principio",
    lore: "Sobreviven tras las murallas de la Ciudad-Faro y en sus aldeas. Son mayoría, desconfían de lo que no es humano y rezan a dioses que ya no contestan.",
    destaca: ["Versatilidad", "Dote gratis", "Temple ante el miedo"],
  },
  "Enano de Karak-Dûm": {
    linea: "Exiliados de la montaña sellada: duros contra el veneno, mineros y maestros de la forja",
    lore: "Huyeron de la Fortaleza Silente, cerrada desde que algo despertó en lo profundo. Cargan con esa vergüenza y con los nombres de sus muertos.",
    destaca: ["Aguante", "Venenos", "Runas de forja"],
  },
  "Elfo Marchito": {
    linea: "Arqueros rápidos de bosques muertos, de memoria larguísima y heridas que tardan en irse",
    lore: "Sus bosques murieron con los dioses. Tienen la piel grisácea, lo recuerdan casi todo y arrastran cada herida durante meses.",
    destaca: ["Puntería", "Saber antiguo", "Velocidad"],
  },
  "Draconiano de Hollín": {
    linea: "Escamosos de cola y cuernos: negociadores natos, escupen ácido y temen a la magia",
    lore: "Viven en los bordes quemados de las Ciénagas de Hollín. En un trato nadie les gana el precio, y cumplen su palabra de dragón.",
    destaca: ["Tratos y precios", "Aliento de ácido", "Armas naturales"],
  },
  Varg: {
    linea: "Marcados por la Maldición del Lobo: rápidos, feroces y con un olfato que no falla",
    lore: "Ojos amarillos, colmillos y vello espeso. La Inquisición los quema si los atrapa; la Compañía del Cuervo los contrata sin preguntar.",
    destaca: ["Cuerpo a cuerpo", "Velocidad", "Rastreo"],
  },
  "Nacido Pálido": {
    linea: "Medio vampiros de la Corte Pálida: trepan como arañas y su mordisco les devuelve vida",
    lore: "Hijos de mortales y de la Corte Pálida, fríos al tacto y sin reflejo nítido. Pueden pasar por humanos… hasta que tienen hambre.",
    destaca: ["Carisma", "Oscuridad", "Aguante a la infección"],
  },
  "Tritón de las Mareas": {
    linea: "Gente anfibia de estuarios y costas: fuerte, de sangre fría y en casa bajo el agua",
    lore: "Viven en los estuarios, las costas y los ríos negros de Hollín. La gente de tierra lleva siglos despreciándolos, y ellos aprendieron a no fiarse.",
    destaca: ["En el agua", "Fuerza", "Frío"],
  },
  Cenizo: {
    linea: "Nacidos bajo el Eclipse, con brasas en los ojos: el fuego apenas les hace daño",
    lore: "Tienen la piel veteada de gris y brasas en la mirada. Muchos creen que llevan dentro una chispa de los dioses muertos.",
    destaca: ["Fuego", "Ayuda al grupo", "Visión en la oscuridad"],
  },
};

export const GUIA_CLASES: Record<string, TextoGuia> = {
  "Mercenario del Cuervo": {
    linea: "Soldado de la Compañía del Cuervo Negro: armas, escudo, oficio y ascensos de rango",
    lore: "La Compañía lucha por quien pague y no pregunta por la raza ni por el pasado. A cambio, de vez en cuando reclama un servicio.",
    destaca: ["Armas", "Resistencia", "Contactos"],
  },
  "Berserker de Ceniza": {
    linea: "Guerrero de las islas heladas que entra en furia: pega y aguanta como nadie",
    lore: "Elegidos desde niños en un rito de su pueblo, se reconocen por la mecha gris del pelo, que se vuelve ceniza entera al enfurecer.",
    destaca: ["Daño cuerpo a cuerpo", "Aguante", "Furia"],
  },
  "Caballero Juramentado": {
    linea: "Jura votos ante el dios del sol: armadura pesada, luz sagrada y curación con las manos",
    lore: "Honor y fe en Ka'i, el dios muerto del sol. Su poder viene del juramento, y romper un voto se paga caro.",
    destaca: ["Defensa", "Curación", "Contra no-muertos"],
  },
  "Cazador de Brujas": {
    linea: "Rastreador de no-muertos y magia negra: shotels de plata, sal y runas en papel",
    lore: "El oficio nació en el desierto de Zhal y se transmite de maestro a aprendiz. Primero se rastrea y luego se juzga.",
    destaca: ["Rastreo", "Contra la magia", "No-muertos"],
  },
  Degollador: {
    linea: "Asesino a sueldo de Aldenmar: golpea por sorpresa, envenena dardos y abre cerraduras",
    lore: "Trabaja para la organización criminal de la ciudad, sin nombre ni ritos, o por su cuenta.",
    destaca: ["Sigilo", "Ataque furtivo", "Cerraduras"],
  },
  Flagelante: {
    linea: "Monje de la diosa de la sangre: sin armadura, más letal cuanto más herido está",
    lore: "Devoto de Haema, la diosa que se sacrificaba y usaba su sangre para herir y para curar. Hecho para recibir daño y devolverlo.",
    destaca: ["Golpes sin armas", "Aguanta heridas", "Sangre"],
  },
  Segador: {
    linea: "Recoge almas con una guadaña hecha de los huesos del dios de las cosechas",
    lore: "Al morir, Neter pactó con sus fieles para pasarles su esencia. Ellos le pagan cosechando almas, y la deuda pesa.",
    destaca: ["Guadaña", "Almas y deuda", "Hablar con muertos"],
  },
  Hechicero: {
    linea: "El único mago de verdad: estudió en una escuela y domina un tipo de magia",
    lore: "Las escuelas de hechicería enseñan la magia con licencia de la Inquisición y solo admiten a nobles, ricos y quien nace con el don. La magia negra (sombra y necromancia) no la tiene: quien la practica es un hereje.",
    destaca: ["Hechizos", "Saber", "A distancia"],
  },
  "Barbero-Cirujano": {
    linea: "Cirujano de campo que cose en plena batalla y sabe dónde cortar para hacer daño",
    lore: "No pertenece a ninguna orden. Detiene hemorragias y cura donde caen los suyos, con el enemigo cerca.",
    destaca: ["Curación", "Medicina", "Golpes precisos"],
  },
  "Cantor de Pira": {
    linea: "Juglar de las piras: con su voz anima al grupo y mueve el ánimo de la gente",
    lore: "Canta junto a las hogueras del rito de sal y fuego para que los muertos descansen y los vivos aguanten otra noche.",
    destaca: ["Apoyo", "Persuasión", "Saber hacer"],
  },
  Artificiero: {
    linea: "Ingeniero de reliquias: mejora el equipo del grupo y lucha junto a su autómata",
    lore: "En la ruina de Velmora, repara y activa huesos de dioses muertos y ceniza como si fueran ingenios.",
    destaca: ["Apoyo", "Autómata", "Ingenios"],
  },
  Druida: {
    linea: "Invocador del páramo: llama espíritus y bestias para que peleen a su lado",
    lore: "Trata con los elementos y las bestias de la tierra. No ata restos de dioses ni estudia en ninguna escuela.",
    destaca: ["Invocaciones", "Magia elemental", "Naturaleza"],
  },
};

/** Las subclases del Flagelante, en una frase (las del Segador ya tienen la suya en segador_subclases_base.ts). */
export const GUIA_SUBCLASES_FLAGELANTE: Record<IdSubclase, string> = {
  merced: "Sus golpes curan al aliado más herido; más adelante alivia estados y levanta a los caídos.",
  astral: "Brazos espectrales que golpean desde lejos y se guían con la Sabiduría.",
  dragon: "Sangre de dragón: elige un elemento, lo resiste y lo suma a sus golpes; luego lo exhala.",
  borracho: "Pelea tambaleándose: se mueve sin provocar ataques de oportunidad y engaña al rival.",
};

/** Propuestas de trasfondo «la Salida de Skandia» del formulario (solo ayudan a escribir: sin bonos ni reglas). En orden: saqueo y naufragio, mercenario que debe
 *  paga al jarl, una boca de sobra. Primera persona, sin marcar el género, sin nombres inventados y sin dar por hecho que la raza nació en las islas. */
export const ORIGEN_SALIDA = {
  clases: ["Berserker de Ceniza", "Mercenario del Cuervo"],
  textos: [
    "En el corto otoño de Skandia embarqué en una nave que iba a saquear la costa de Velmora. Una tormenta la partió contra las rocas antes de llegar, y no intenté volver. En casa creen que me tragó el mar. Alguien de aquella tripulación salió con vida y sabe que me guardé parte de la carga. Un día tendré que devolvérsela al jarl o seguir huyendo.",
    "Zarpé de los fiordos antes de que el mar se helara, para alquilar mis armas en el sur. El jarl pagó el pasaje y el hierro, y a cambio le debo una parte de cada paga. No le he mandado todo: un capitán de fortuna se quedó con lo que gané en mi última campaña. Se dice que ya viene alguien a cobrar. Quiero recuperar mi dinero antes de que me encuentre.",
    "Llegué a un poblado de los fiordos siendo muy joven y allí me crié. El invierno en que faltó el grano, el jarl decidió que sobraba una boca y me puso en una nave rumbo al sur. Prometí volver con algo que valiera el viaje. Mi hermana menor se quedó, y todavía no he mandado nada a casa.",
  ],
};
