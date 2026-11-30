import { useState } from "react";
import { lessonPrompt } from "../ai/prompts";
import { lessonSchema, type GeneratedLesson } from "../ai/schemas";
import type { Lesson } from "../data/lessons";
import type { Lang, Strings } from "../i18n";
import type { Ask, WillRunLocal } from "../App";
import { SourceBadge, Thinking } from "./SourceBadge";
import type { RunResult } from "../ai/router";

interface Props {
  lessons: Lesson[];
  onOpen: (id: string) => void;
  onSave: (lesson: Lesson) => void;
  ask: Ask;
  willRunLocal: WillRunLocal;
  t: Strings;
  lang: Lang;
}

/** The lessons on this computer, a lesson written by the cloud, and the learner's own notes. */
export function Library({ lessons, onOpen, onSave, ask, willRunLocal, t, lang }: Props) {
  const [topic, setTopic] = useState("");
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState<boolean | null>(null);
  const [last, setLast] = useState<RunResult<GeneratedLesson> | null>(null);
  const [error, setError] = useState("");
  const [notesTitle, setNotesTitle] = useState("");
  const [notes, setNotes] = useState("");

  async function create() {
    const prompt = lessonPrompt(topic.trim(), goal.trim());
    setError("");
    setBusy(willRunLocal("lesson", prompt));
    try {
      const result = await ask<GeneratedLesson>("lesson", prompt, lessonSchema);
      const lesson: Lesson = { id: crypto.randomUUID(), ...result.data, origen: "nube", creada: Date.now() };
      onSave(lesson);
      setLast(result);
      setTopic("");
    } catch (e) {
      setError(e instanceof Error ? e.message : t.failed);
    } finally {
      setBusy(null);
    }
  }

  function addNotes() {
    const text = notes.trim();
    onSave({
      id: crypto.randomUUID(),
      titulo: notesTitle.trim() || text.split("\n")[0].slice(0, 60),
      objetivo: "",
      contenido: text,
      ideas_clave: [],
      origen: "apuntes",
      creada: Date.now(),
    });
    setNotes("");
    setNotesTitle("");
  }

  const label = (l: Lesson) => (l.origen === "talenzi" ? t.sample : l.origen === "nube" ? t.fromCloud : t.fromNotes);

  return (
    <div className="library">
      <section aria-labelledby="lessons-title">
        <h2 id="lessons-title">{t.lessons}</h2>
        <ul className="lesson-list">
          {lessons.map((l) => (
            <li key={l.id}>
              <button className="card lesson-item" onClick={() => onOpen(l.id)}>
                <span className="lesson-title">{l.titulo}</span>
                <span className="lesson-meta">
                  {label(l)} · {t.saved}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="two-col">
        <section className="card form" aria-labelledby="create-title">
          <h2 id="create-title">{t.createTitle}</h2>
          <p className="muted">{t.createHint}</p>
          <label className="field">
            {t.topic}
            <input className="input" value={topic} placeholder={t.topicPh} onChange={(e) => setTopic(e.target.value)} />
          </label>
          <label className="field">
            {t.goal}
            <input className="input" value={goal} placeholder={t.goalPh} onChange={(e) => setGoal(e.target.value)} />
          </label>
          <button className="btn btn-primary" onClick={create} disabled={busy !== null || !topic.trim()}>
            {t.create}
          </button>
          {busy !== null && <Thinking local={busy} t={t} />}
          {error && <p className="error" role="alert">{error}</p>}
          {last && <SourceBadge result={last} t={t} lang={lang} />}
        </section>

        <section className="card form" aria-labelledby="notes-title">
          <h2 id="notes-title">{t.notesTitle}</h2>
          <p className="muted">{t.notesHint}</p>
          <input className="input" value={notesTitle} placeholder={t.notesTitlePh} onChange={(e) => setNotesTitle(e.target.value)} />
          <textarea className="input" rows={5} value={notes} placeholder={t.notesPh} onChange={(e) => setNotes(e.target.value)} />
          <p className="muted small">≈ {Math.ceil(notes.length / 4).toLocaleString(lang === "es" ? "es-PE" : "en-US")} tokens</p>
          <button className="btn" onClick={addNotes} disabled={!notes.trim()}>
            {t.addNotes}
          </button>
        </section>
      </div>
    </div>
  );
}
