import type { Exercise, Feedback } from "./schemas";
import type { Lesson } from "../data/lessons";

export const SYSTEM = [
  "Eres el coach de práctica de Talenzi, para adultos que aprenden un oficio o una habilidad para el trabajo.",
  "Escribes en español claro y cercano, de tú, con frases cortas.",
  "Te basas solo en la lección que te dan: no inventas datos, cifras ni nombres.",
  "Corriges con respeto: primero lo que la persona hizo bien, después una sola mejora concreta.",
].join(" ");

function lessonText(lesson: Lesson): string {
  return `# ${lesson.titulo}\nObjetivo: ${lesson.objetivo}\n\n${lesson.contenido}`;
}

export function exercisesPrompt(lesson: Lesson): string {
  return [
    "Crea 3 ejercicios de práctica sobre esta lección, del más fácil al más difícil:",
    "1. una pregunta para explicar una idea con sus palabras (tipo «pregunta»);",
    "2. una pregunta de opción múltiple con 4 opciones y una sola correcta (tipo «opcion»);",
    "3. un caso corto de su trabajo, de 2 o 3 frases, en el que tenga que aplicar la lección (tipo «caso»).",
    "En «criterio» escribe qué debe incluir una buena respuesta (en la de opción múltiple, cuál es la correcta y por qué).",
    "",
    lessonText(lesson),
  ].join("\n");
}

export function gradePrompt(lesson: Lesson, exercise: Exercise, answer: string): string {
  return [
    "Corrige la respuesta de un alumno a un ejercicio. Sé justo: si la idea está, cuenta como bien aunque use otras palabras.",
    "Puntaje de 0 a 100. Veredicto: «bien» desde 75, «casi» de 45 a 74, «repasar» bajo 45.",
    "En «bien», lo que hizo bien (una frase). En «mejorar», una sola mejora concreta. En «pista», una pregunta que lo ayude a llegar solo.",
    "",
    lesson.ideas_clave.length
      ? `Lección: ${lesson.titulo}. Ideas clave: ${lesson.ideas_clave.join("; ")}.`
      : `Apuntes: ${lesson.titulo}. Comienzo del texto: ${lesson.contenido.slice(0, 1500)}`,
    `Ejercicio (${exercise.tipo}): ${exercise.enunciado}`,
    exercise.opciones?.length ? `Opciones: ${exercise.opciones.join(" | ")}` : "",
    `Qué debe incluir una buena respuesta: ${exercise.criterio}`,
    `Respuesta del alumno: ${answer}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export function explainPrompt(lesson: Lesson, exercise: Exercise, answer: string, feedback: Feedback): string {
  return [
    "El alumno no entendió la corrección. Explícale el tema de este ejercicio paso a paso, en unas 150 palabras,",
    "con un ejemplo de un trabajo real en Perú y sin repetir la corrección. Termina con una pregunta corta para comprobar.",
    "",
    lessonText(lesson),
    "",
    `Ejercicio: ${exercise.enunciado}`,
    `Su respuesta: ${answer}`,
    `La corrección: ${feedback.mejorar}`,
  ].join("\n");
}

export function lessonPrompt(topic: string, goal: string): string {
  return [
    `Escribe una lección práctica de unos 15 minutos sobre «${topic}» para un adulto en Perú cuyo objetivo es: ${goal || "conseguir un mejor trabajo"}.`,
    "En «contenido», en markdown sencillo (títulos ## y listas): qué es, por qué importa en el trabajo, los pasos o ideas principales y un ejemplo resuelto.",
    "Entre 500 y 800 palabras. Sin cifras ni estudios inventados.",
  ].join("\n");
}
