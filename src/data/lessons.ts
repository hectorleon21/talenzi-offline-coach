export interface Lesson {
  id: string;
  titulo: string;
  objetivo: string;
  contenido: string;
  ideas_clave: string[];
  /** talenzi: sample lesson in the repo · nube: written by the cloud model · apuntes: pasted by the learner */
  origen: "talenzi" | "nube" | "apuntes";
  creada: number;
}

// Two lessons in the style of a Talenzi course, bundled so the practice works from the first
// visit without a connection.
export const SAMPLE_LESSONS: Lesson[] = [
  {
    id: "reclamo",
    titulo: "Atención al cliente: cómo responder un reclamo",
    objetivo: "Responder un reclamo de forma que el cliente se sienta escuchado y el problema quede resuelto.",
    origen: "talenzi",
    creada: 0,
    ideas_clave: [
      "Escuchar completo antes de responder",
      "Reconocer la molestia sin culpar al cliente",
      "Ofrecer una solución concreta con un plazo",
      "Confirmar que quedó resuelto y agradecer",
      "Registrar el caso",
    ],
    contenido: `## Por qué importa
Un cliente que reclama todavía quiere seguir comprándote: si no le importara, se iría sin decir nada. Cómo respondes decide si se queda o se va, y si cuenta una buena o una mala experiencia.

## Los cinco pasos
1. **Escucha completo.** Deja que cuente todo sin interrumpir. Toma nota de los datos: qué pasó, cuándo y qué espera.
2. **Reconoce la molestia.** Di lo que entendiste y valida cómo se siente: «Entiendo que esperaba su pedido el lunes y no llegó; es normal que esté molesto». Reconocer no es aceptar la culpa: es mostrar que escuchaste.
3. **Ofrece una solución concreta.** Propón una o dos opciones claras, con un plazo que puedas cumplir: «Puedo reenviarlo hoy y llega el jueves, o devolverle el dinero en 48 horas. ¿Qué prefiere?». Nunca prometas algo que no depende de ti.
4. **Confirma y agradece.** Repite lo acordado y agradece que avisó: «Queda así: lo reenviamos hoy y le escribo el jueves para confirmar. Gracias por avisarnos».
5. **Registra el caso.** Anota el reclamo y la solución. Así tu equipo ve qué falla se repite y la corrige.

## Lo que hay que evitar
- Discutir quién tiene la razón.
- Frases como «esa es la política» sin ofrecer una salida.
- Pasar al cliente de un área a otra sin hacerte cargo.

## En Perú
Todo negocio debe tener un Libro de Reclamaciones, físico o virtual, a disposición del cliente. Si el cliente lo pide, se le entrega sin poner trabas.

## Ejemplo resuelto
Una clienta escribe: «Pagué la instalación del internet para el sábado y nadie vino».
- Escuchar: le preguntas su número de pedido y si le avisaron algo.
- Reconocer: «Perdió su sábado esperando; lamento mucho la molestia».
- Solución: «Tengo un técnico mañana entre 9 y 12, o el lunes en la tarde. ¿Cuál le acomoda?».
- Confirmar: «Mañana entre 9 y 12; el técnico la llama 30 minutos antes. Gracias por su paciencia».
- Registrar: anotas el caso y avisas a coordinación que el sábado faltó un técnico.`,
  },
  {
    id: "tabla-dinamica",
    titulo: "Excel para el trabajo: resumir datos con una tabla dinámica",
    objetivo: "Resumir una lista larga de datos en minutos, sin fórmulas, con una tabla dinámica.",
    origen: "talenzi",
    creada: 0,
    ideas_clave: [
      "Los datos deben estar en forma de lista con encabezados",
      "Filas, Columnas, Valores y Filtros",
      "Los valores se resumen con Suma, Cuenta o Promedio",
      "La tabla no se actualiza sola: hay que actualizarla",
    ],
    contenido: `## Para qué sirve
Una tabla dinámica resume cientos o miles de filas en una tabla corta: ventas por vendedor, gastos por mes, pedidos por distrito. No necesitas escribir fórmulas, y puedes cambiar la vista en segundos.

## Antes de empezar: los datos en forma de lista
- Una fila de encabezados arriba (Fecha, Vendedor, Producto, Monto).
- Un dato por celda, sin filas ni columnas vacías en medio.
- Sin celdas combinadas.
Si los datos están así, la tabla dinámica funciona a la primera.

## Los pasos
1. Haz clic en cualquier celda de tus datos.
2. Ve a **Insertar → Tabla dinámica** y acepta: Excel la crea en una hoja nueva.
3. A la derecha verás la lista de campos (tus encabezados) y cuatro áreas:
   - **Filas:** lo que quieres listar hacia abajo (por ejemplo, Vendedor).
   - **Columnas:** lo que quieres comparar hacia el lado (por ejemplo, Mes).
   - **Valores:** lo que quieres sumar o contar (por ejemplo, Monto).
   - **Filtros:** lo que quieres elegir arriba (por ejemplo, Producto).
4. Arrastra cada campo a su área. En Valores, Excel suma los números; si cuenta en vez de sumar, haz clic en el campo → **Configuración de campo de valor** → Suma.
5. Si cambian los datos, haz clic derecho en la tabla → **Actualizar**. La tabla no se actualiza sola.

## Errores comunes
- Ver «Cuenta de Monto» en vez de «Suma de Monto»: hay celdas con texto o vacías en la columna Monto.
- Que falten datos nuevos: agregaste filas fuera del rango original. Convierte tus datos en tabla (Ctrl + T) antes de crear la tabla dinámica, y el rango crecerá solo.

## Ejemplo resuelto
Tienes 2.000 ventas del semestre y tu jefe pregunta cuánto vendió cada vendedor por mes.
- Filas: Vendedor. Columnas: Mes. Valores: Suma de Monto.
- En un minuto tienes una tabla de vendedores por meses, con totales al final de cada fila y columna.
- Si luego pregunta solo por un producto, lo arrastras a Filtros y lo eliges.`,
  },
];
