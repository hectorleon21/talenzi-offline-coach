import { get, set } from "idb-keyval";
import type { InferenceSource } from "firebase/ai";
import type { Lesson } from "./data/lessons";
import type { Reason, Task } from "./ai/router";

// Everything is kept in IndexedDB on the learner's computer: lessons for offline use,
// the router's decisions and the counters. Nothing of this is sent anywhere.

export interface LogEntry {
  at: number;
  task: Task;
  source: InferenceSource;
  reason: Reason;
  tokens: number;
  ms: number;
  fellBack: boolean;
}

export interface Stats {
  device: number;
  cloud: number;
  /** Learner answers graded on the computer: they never left it */
  privateAnswers: number;
}

const EMPTY: Stats = { device: 0, cloud: 0, privateAnswers: 0 };

async function safeGet<T>(key: string, fallback: T): Promise<T> {
  try {
    return ((await get(key)) as T | undefined) ?? fallback;
  } catch {
    return fallback;
  }
}

async function safeSet(key: string, value: unknown): Promise<void> {
  try {
    await set(key, value);
  } catch {
    // Private windows can block IndexedDB: the app still works, it just doesn't remember
  }
}

export const loadLessons = () => safeGet<Lesson[]>("lessons", []);
export const saveLessons = (lessons: Lesson[]) => safeSet("lessons", lessons);
export const loadLog = () => safeGet<LogEntry[]>("log", []);
export const loadStats = () => safeGet<Stats>("stats", EMPTY);

export async function record(entry: LogEntry, log: LogEntry[], stats: Stats): Promise<[LogEntry[], Stats]> {
  const nextLog = [entry, ...log].slice(0, 40);
  const onDevice = entry.source === "on_device";
  const nextStats: Stats = {
    device: stats.device + (onDevice ? 1 : 0),
    cloud: stats.cloud + (onDevice ? 0 : 1),
    privateAnswers: stats.privateAnswers + (onDevice && entry.task === "grade" ? 1 : 0),
  };
  await Promise.all([safeSet("log", nextLog), safeSet("stats", nextStats)]);
  return [nextLog, nextStats];
}
