import { useState } from "react";
import type { JsonSchema, RunResult } from "../ai/router";
import { exercisesPrompt, explainPrompt, gradePrompt } from "../ai/prompts";
import { exercisesSchema, feedbackSchema, type Exercise, type Feedback } from "../ai/schemas";
import type { Lesson } from "../data/lessons";
import type { Lang, Strings } from "../i18n";
import type { Ask, WillRunLocal } from "../App";
import { SourceBadge, Thinking } from "./SourceBadge";

interface Props {
  lesson: Lesson;
  ask: Ask;
  willRunLocal: WillRunLocal;
  t: Strings;
  lang: Lang;
}

type Busy = { key: string; local: boolean } | null;

/** Three exercises made from the lesson, each graded with feedback, and an explanation on request. */
export function Practice({ lesson, ask, willRunLocal, t, lang }: Props) {
  const [set, setSet] = useState<RunResult<{ ejercicios: Exercise[] }> | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<(RunResult<Feedback> | undefined)[]>([]);
  const [explanations, setExplanations] = useState<(RunResult<string> | undefined)[]>([]);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState("");

  async function attempt<T>(key: string, task: Parameters<Ask>[0], prompt: string, schema?: JsonSchema) {
    setError("");
    setBusy({ key, local: willRunLocal(task, prompt) });
    try {
      return await ask<T>(task, prompt, schema);
    } catch (e) {
      setError(e instanceof Error ? e.message : t.failed);
      return null;
    } finally {
      setBusy(null);
    }
  }

  async function makeExercises() {
    const result = await attempt<{ ejercicios: Exercise[] }>("set", "exercises", exercisesPrompt(lesson), exercisesSchema);
    if (!result) return;
    setSet(result);
    setAnswers(result.data.ejercicios.map(() => ""));
    setFeedback([]);
    setExplanations([]);
  }

  async function check(i: number, exercise: Exercise) {
    const result = await attempt<Feedback>(`grade-${i}`, "grade", gradePrompt(lesson, exercise, answers[i]), feedbackSchema);
    if (result) setFeedback((list) => Object.assign([...list], { [i]: result }));
  }

  async function explain(i: number, exercise: Exercise) {
    const fb = feedback[i];
    if (!fb) return;
    const result = await attempt<string>(`explain-${i}`, "explain", explainPrompt(lesson, exercise, answers[i], fb.data));
    if (result) setExplanations((list) => Object.assign([...list], { [i]: result }));
  }

  return (
    <section className="practice" aria-labelledby="practice-title">
      <div className="practice-head">
        <h2 id="practice-title">{t.exercises}</h2>
        <button className="btn btn-primary" onClick={makeExercises} disabled={busy !== null}>
          {set ? t.newExercises : t.practice}
        </button>
      </div>
      {busy?.key === "set" && <Thinking local={busy.local} t={t} />}
      {error && <p className="error" role="alert">{error}</p>}
      {set && <SourceBadge result={set} t={t} lang={lang} />}

      {set?.data.ejercicios.map((exercise, i) => {
        const fb = feedback[i];
        return (
          <article className="card exercise" key={`${set.ms}-${i}`}>
            <p className="exercise-kind">{i + 1}. {exercise.tipo}</p>
            <p className="exercise-text">{exercise.enunciado}</p>
            {exercise.tipo === "opcion" && exercise.opciones?.length ? (
              <fieldset className="options">
                <legend className="sr-only">{exercise.enunciado}</legend>
                {exercise.opciones.map((option) => (
                  <label key={option} className={`option ${answers[i] === option ? "option-on" : ""}`}>
                    <input
                      type="radio"
                      name={`ex-${i}`}
                      checked={answers[i] === option}
                      onChange={() => setAnswers((a) => Object.assign([...a], { [i]: option }))}
                    />
                    {option}
                  </label>
                ))}
              </fieldset>
            ) : (
              <textarea
                className="input"
                rows={exercise.tipo === "caso" ? 4 : 3}
                placeholder={t.answerPh}
                value={answers[i] ?? ""}
                onChange={(e) => setAnswers((a) => Object.assign([...a], { [i]: e.target.value }))}
              />
            )}
            <div className="row">
              <button className="btn" onClick={() => check(i, exercise)} disabled={busy !== null || !answers[i]?.trim()}>
                {t.grade}
              </button>
              {fb && (
                <button className="btn btn-ghost" onClick={() => explain(i, exercise)} disabled={busy !== null}>
                  {t.explain}
                </button>
              )}
            </div>
            {busy && busy.key !== "set" && busy.key.endsWith(`-${i}`) && <Thinking local={busy.local} t={t} />}
            {fb && (
              <div className={`feedback feedback-${fb.data.veredicto}`}>
                <p className="feedback-score">
                  <strong>{t.verdict[fb.data.veredicto] ?? fb.data.veredicto}</strong> · {fb.data.puntaje}/100
                </p>
                <p><strong>{t.didWell}:</strong> {fb.data.bien}</p>
                <p><strong>{t.improve}:</strong> {fb.data.mejorar}</p>
                <p><strong>{t.hint}:</strong> {fb.data.pista}</p>
                <SourceBadge result={fb} t={t} lang={lang} />
              </div>
            )}
            {explanations[i] && (
              <div className="explanation">
                <p>{explanations[i]!.data}</p>
                <SourceBadge result={explanations[i]!} t={t} lang={lang} />
              </div>
            )}
          </article>
        );
      })}
    </section>
  );
}
