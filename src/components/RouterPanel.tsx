import type { LogEntry, Stats } from "../store";
import { fill, type Lang, type Strings } from "../i18n";

/** The router's recent decisions and how much ran on the computer. */
export function RouterPanel({ log, stats, t, lang }: { log: LogEntry[]; stats: Stats; t: Strings; lang: Lang }) {
  const time = (at: number) => new Date(at).toLocaleTimeString(lang === "es" ? "es-PE" : "en-US", { hour: "2-digit", minute: "2-digit" });
  return (
    <aside className="router card" aria-labelledby="router-title">
      <h2 id="router-title">{t.routerTitle}</h2>
      <div className="stats">
        <div className="stat stat-local">
          <span className="stat-n">{stats.device}</span>
          <span>{t.statsDevice}</span>
        </div>
        <div className="stat stat-cloud">
          <span className="stat-n">{stats.cloud}</span>
          <span>{t.statsCloud}</span>
        </div>
      </div>
      <p className="muted small">
        <strong>{stats.privateAnswers}</strong> {t.statsPrivate}
      </p>
      {log.length === 0 ? (
        <p className="muted">{t.routerEmpty}</p>
      ) : (
        <ol className="log">
          {log.map((e) => (
            <li key={e.at} className={e.source === "on_device" ? "log-local" : "log-cloud"}>
              <span className="log-top">
                <strong>{t.task[e.task]}</strong> · {t.source[e.source]} · {(e.ms / 1000).toFixed(1)} s · {time(e.at)}
                {e.fellBack && <span className="badge-fallback">{t.fellBack}</span>}
              </span>
              <span className="log-reason">{fill(t.reason[e.reason], e.tokens, lang)}</span>
            </li>
          ))}
        </ol>
      )}
    </aside>
  );
}
