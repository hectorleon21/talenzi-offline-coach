# Talenzi Offline Coach

**Practice and feedback that run on the learner's own computer with Gemini Nano, and use the cloud only when it is needed.**

Talenzi Offline Coach is an open module of [Talenzi](https://talenzi.app), an AI tutor for Spanish-speaking adults who are learning a skill for work. It was built for the #BuildHybridAI hackathon with **Firebase AI Logic hybrid inference** in Chrome.

> Status: hackathon build (November 2026). The hybrid inference APIs it uses are experimental.

## Why hybrid

Practice is the part of learning that people repeat the most: exercises, answers, feedback, again and again. Running it in the cloud costs money on every attempt and sends every answer to a server. Writing a whole new lesson needs a bigger model.

The coach splits the work:

| Task | Where it runs | Why |
|---|---|---|
| Make 3 exercises from a lesson (JSON) | **On device** (Gemini Nano), cloud as fallback | Free, private, works offline |
| Grade an answer with feedback (JSON) | **On device**, cloud as fallback | The learner's answers never leave the computer |
| Explain a topic in depth | **Cloud** first (Gemini), Nano as fallback | Better explanations; still works offline |
| Write a new lesson on any topic | **Cloud** first | Long, open-ended generation |
| Anything over the on-device limit | **Cloud** only | Gemini Nano takes up to 9,216 tokens |

A visible **router** decides the inference mode for every task and shows, for each answer, where it actually ran (`inferenceSource`), how long it took and why.

- **Offline:** everything runs on device; lessons are kept in IndexedDB and the app shell is cached by a service worker.
- **Private mode:** a switch that forces `ONLY_ON_DEVICE`: nothing leaves the computer.
- **Too long for the device:** pasted notes over the budget go to the cloud (`ONLY_IN_CLOUD`).

## How it works

- `src/ai/router.ts`: `decide()` picks `InferenceMode` (`PREFER_ON_DEVICE`, `ONLY_ON_DEVICE`, `PREFER_IN_CLOUD`, `ONLY_IN_CLOUD`) from the task, the estimated tokens, the connection, Gemini Nano's availability and private mode. `run()` calls `getGenerativeModel(ai, { mode, onDeviceParams, inCloudParams })` and reads `response.inferenceSource`.
- **Structured output on both sides:** the same JSON Schema goes to Gemini Nano as `promptOptions.responseConstraint` and to the cloud model as `responseJsonSchema` (`src/ai/schemas.ts`).
- **Spanish on device:** `expectedInputs` and `expectedOutputs` declare `es`.
- **App Check** with Fraud Defense (formerly reCAPTCHA Enterprise) protects the cloud calls (`src/firebase.ts`).
- Lessons, the router log and the counters are stored only in the browser (`src/store.ts`).

## Run it

Requirements for the on-device part: Chrome desktop 139 or newer with Gemini Nano available (see [Chrome's hardware requirements](https://developer.chrome.com/docs/ai/get-started)). Without Gemini Nano, the app still works through the cloud.

```bash
npm install
cp .env.example .env.local   # your Firebase web config and Fraud Defense (reCAPTCHA Enterprise) site key
npm run dev
```

In the Firebase console: enable **AI Logic** with the Gemini Developer API, register a web app, and set up **App Check** with Fraud Defense, formerly reCAPTCHA Enterprise (for localhost, add a debug token).

## What is new

Talenzi's tutor runs in the cloud. This module, written during the hackathon, adds:
- the on-device practice loop (exercises and grading with Gemini Nano, in Spanish, with JSON output);
- the hybrid router with a visible explanation of each decision;
- private mode and offline lessons.

It does not include Talenzi's backend, course generator or voice tutor.

## License

[Apache-2.0](LICENSE)
