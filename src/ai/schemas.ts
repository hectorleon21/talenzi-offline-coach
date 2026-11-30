// JSON Schemas for structured output. The same schema goes to Gemini Nano (responseConstraint)
// and to the cloud model (responseJsonSchema), so either side returns the same shape.

export interface Exercise {
  tipo: "pregunta" | "caso" | "opcion";
  enunciado: string;
  opciones?: string[];
  criterio: string;
}

export interface Feedback {
  puntaje: number;
  veredicto: "bien" | "casi" | "repasar";
  bien: string;
  mejorar: string;
  pista: string;
}

export interface GeneratedLesson {
  titulo: string;
  objetivo: string;
  contenido: string;
  ideas_clave: string[];
}

export const exercisesSchema = {
  type: "object",
  properties: {
    ejercicios: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        properties: {
          tipo: { type: "string", enum: ["pregunta", "caso", "opcion"] },
          enunciado: { type: "string" },
          opciones: { type: "array", items: { type: "string" } },
          criterio: { type: "string" },
        },
        required: ["tipo", "enunciado", "criterio"],
      },
    },
  },
  required: ["ejercicios"],
};

export const feedbackSchema = {
  type: "object",
  properties: {
    puntaje: { type: "integer", minimum: 0, maximum: 100 },
    veredicto: { type: "string", enum: ["bien", "casi", "repasar"] },
    bien: { type: "string" },
    mejorar: { type: "string" },
    pista: { type: "string" },
  },
  required: ["puntaje", "veredicto", "bien", "mejorar", "pista"],
};

export const lessonSchema = {
  type: "object",
  properties: {
    titulo: { type: "string" },
    objetivo: { type: "string" },
    contenido: { type: "string" },
    ideas_clave: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 6 },
  },
  required: ["titulo", "objetivo", "contenido", "ideas_clave"],
};
