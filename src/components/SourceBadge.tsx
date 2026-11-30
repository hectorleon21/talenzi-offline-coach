import type { RunResult } from "../ai/router";
import { fill, type Lang, type Strings } from "../i18n";

/** Where an AI answer ran, how long it took and why the router chose it. */
export function SourceBadge({ result, t, lang }: { result: RunResult<unknown>; t: Strings; lang: Lang }) {
  const local = result.source === "on_device";
  return (
    <div className={`badge ${local ? "badge-local" : "badge-cloud"}`} role="status">
      <span className="badge-dot" aria-hidden />
      <strong>{t.source[result.source]}</strong>
      <span>· {(result.ms / 1000).toFixed(1)} s</span>
      {local && <span>· {t.free}</span>}
      {result.fellBack && <span className="badge-fallback">{t.fellBack}</span>}
      <span className="badge-reason">{fill(t.reason[result.decision.reason], result.tokens, lang)}</span>
    </div>
  );
}

export function Thinking({ local, t }: { local: boolean; t: Strings }) {
  return (
    <div className={`thinking ${local ? "badge-local" : "badge-cloud"}`} role="status" aria-live="polite">
      <span className="spinner" aria-hidden /> {local ? t.thinkingDevice : t.thinkingCloud}
    </div>
  );
}
