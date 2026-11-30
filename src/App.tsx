import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { InferenceMode } from "firebase/ai";
import {
  decide,
  estimateTokens,
  nanoAvailability,
  prepareNano,
  run,
  RouterError,
  type NanoStatus,
  type RouterContext,
  type RunResult,
  type Task,
  type JsonSchema,
} from "./ai/router";
import { SYSTEM } from "./ai/prompts";
import { SAMPLE_LESSONS, type Lesson } from "./data/lessons";
import { loadLessons, loadLog, loadStats, record, saveLessons, type LogEntry, type Stats } from "./store";
import { fill, STRINGS, type Lang } from "./i18n";
import { firebaseConfigured } from "./firebase";
import { Library } from "./components/Library";
import { Practice } from "./components/Practice";
import { RouterPanel } from "./components/RouterPanel";
import { Markdown } from "./components/Markdown";

export type Ask = <T>(task: Task, prompt: string, schema?: JsonSchema) => Promise<RunResult<T>>;
export type WillRunLocal = (task: Task, prompt: string) => boolean;

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem("lang");
    if (saved === "es" || saved === "en") return saved;
  } catch {
    // storage blocked: fall back to the browser's language
  }
  return navigator.language.startsWith("es") ? "es" : "en";
}

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const t = STRINGS[lang];
  const [online, setOnline] = useState(navigator.onLine);
  const [nano, setNano] = useState<NanoStatus>("checking");
  const [progress, setProgress] = useState<number | null>(null);
  const [privateMode, setPrivateMode] = useState(false);
  const [saved, setSaved] = useState<Lesson[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState<Stats>({ device: 0, cloud: 0, privateAnswers: 0 });
  const logRef = useRef(log);
  const statsRef = useRef(stats);
  logRef.current = log;
  statsRef.current = stats;

  useEffect(() => {
    loadLessons().then(setSaved);
    loadLog().then(setLog);
    loadStats().then(setStats);
    nanoAvailability().then(setNano);
    const up = () => setOnline(true);
    const down = () => setOnline(false);
    window.addEventListener("online", up);
    window.addEventListener("offline", down);
    return () => {
      window.removeEventListener("online", up);
      window.removeEventListener("offline", down);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("lang", lang);
    } catch {
      // not remembered, that's all
    }
    document.documentElement.lang = lang;
  }, [lang]);

  const ctx: RouterContext = useMemo(() => ({ online, nano, privateMode }), [online, nano, privateMode]);
  const lessons = useMemo(() => [...saved, ...SAMPLE_LESSONS], [saved]);
  const open = lessons.find((l) => l.id === openId) ?? null;

  const ask: Ask = useCallback(
    async <T,>(task: Task, prompt: string, schema?: JsonSchema) => {
      try {
        const result = await run<T>(task, prompt, ctx, schema);
        const [nextLog, nextStats] = await record(
          { at: Date.now(), task, source: result.source, reason: result.decision.reason, tokens: result.tokens, ms: result.ms, fellBack: result.fellBack },
          logRef.current,
          statsRef.current,
        );
        setLog(nextLog);
        setStats(nextStats);
        return result;
      } catch (e) {
        if (e instanceof RouterError) throw new Error(fill(t.refusal[e.refusal], e.tokens, lang));
        console.error("[coach]", e);
        throw new Error(t.failed);
      }
    },
    [ctx, t, lang],
  );

  const willRunLocal: WillRunLocal = useCallback(
    (task, prompt) => {
      const d = decide(task, estimateTokens(SYSTEM + prompt), ctx);
      return typeof d !== "string" && (d.mode === InferenceMode.ONLY_ON_DEVICE || d.mode === InferenceMode.PREFER_ON_DEVICE);
    },
    [ctx],
  );

  async function onPrepareNano() {
    setProgress(0);
    try {
      await prepareNano((fraction) => setProgress(fraction));
    } catch (e) {
      console.error("[coach] Gemini Nano", e);
    } finally {
      setProgress(null);
      setNano(await nanoAvailability());
    }
  }

  function saveLesson(lesson: Lesson) {
    const next = [lesson, ...saved];
    setSaved(next);
    saveLessons(next);
  }

  const nanoLabel = progress !== null ? `${t.nano.downloading} ${Math.round(progress * 100)} %` : t.nano[nano];

  return (
    <div className="app">
      <header className="top">
        <div className="brand">
          <span className="logo" aria-hidden>T</span>
          <div>
            <h1>Talenzi Offline Coach</h1>
            <p className="muted small">{t.tagline}</p>
          </div>
        </div>
        <div className="status">
          <span className={`pill ${online ? "pill-ok" : "pill-off"}`}>{online ? t.online : t.offline}</span>
          <span className={`pill ${nano === "available" ? "pill-local" : "pill-muted"}`}>{nanoLabel}</span>
          {(nano === "downloadable" || nano === "downloading") && progress === null && firebaseConfigured && (
            <button className="btn btn-small" onClick={onPrepareNano}>{t.prepareNano}</button>
          )}
          <label className="switch" title={t.privateHint}>
            <input type="checkbox" checked={privateMode} onChange={(e) => setPrivateMode(e.target.checked)} />
            <span>{t.privateMode}</span>
          </label>
          <button className="btn btn-small btn-ghost" onClick={() => setLang(lang === "es" ? "en" : "es")} aria-label="Language">
            {lang === "es" ? "EN" : "ES"}
          </button>
        </div>
      </header>

      {!firebaseConfigured && <p className="error banner">{t.refusal.no_config}</p>}

      <div className="layout">
        <main>
          {open ? (
            <>
              <button className="btn btn-ghost" onClick={() => setOpenId(null)}>{t.back}</button>
              <article className="card lesson">
                <div className="lesson-head">
                  <h2>{open.titulo}</h2>
                  <button
                    className="btn btn-primary btn-small"
                    onClick={() => document.getElementById("practice-title")?.scrollIntoView({ behavior: "smooth" })}
                  >
                    {t.practice} ↓
                  </button>
                </div>
                {open.objetivo && <p className="objective">{open.objetivo}</p>}
                {open.ideas_clave.length > 0 && (
                  <div className="ideas">
                    <h3>{t.keyIdeas}</h3>
                    <ul>{open.ideas_clave.map((idea) => <li key={idea}>{idea}</li>)}</ul>
                  </div>
                )}
                <Markdown text={open.contenido} />
              </article>
              <Practice key={open.id} lesson={open} ask={ask} willRunLocal={willRunLocal} t={t} lang={lang} />
            </>
          ) : (
            <Library lessons={lessons} onOpen={setOpenId} onSave={saveLesson} ask={ask} willRunLocal={willRunLocal} t={t} lang={lang} />
          )}
        </main>
        <RouterPanel log={log} stats={stats} t={t} lang={lang} />
      </div>

      <footer className="muted small foot">{t.footer}</footer>
    </div>
  );
}
