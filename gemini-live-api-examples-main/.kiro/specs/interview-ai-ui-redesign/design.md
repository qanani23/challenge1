# Design Document: InterviewAI UI Redesign

## Overview

This design covers the full-stack frontend transformation of two existing Gemini Live API demo applications into a cohesive, commercial-grade AI interview coaching product called **InterviewAI**.

The core constraint is that no backend code, no audio worklet files, and no existing JavaScript API-client files are modified. Every change lands exclusively in HTML, CSS, and the thin UI-coordination layer of `script.js` / `main.js`, plus two new files: `prompts.js` and a shared `interview-ui.css`.

The redesign targets both frontend variants in parallel because they share almost all UI concerns:

| Variant | Frontend path | JS entry point |
|---|---|---|
| Ephemeral-token WebSocket | `gemini-live-ephemeral-tokens-websocket/frontend/` | `script.js` |
| Python SDK WebSocket | `gemini-live-genai-python-sdk/frontend/` | `main.js` |

Where the two variants diverge (e.g., how `connect()` works internally, the extra developer controls in the ephemeral-token variant), each variant retains its own version of the relevant file. Shared visual logic lives in CSS classes and a shared module pattern.

---

## Architecture

The architecture is a single-page application (SPA) shell without a build step. All files are served as static assets by the existing Python backends.

### Screen State Machine

The UI cycles through four named states managed by adding/removing a single CSS class (`hidden`) on top-level section elements:

```mermaid
stateDiagram-v2
    [*] --> SelectionScreen : page load
    SelectionScreen --> ConnectingOverlay : user clicks Begin
    ConnectingOverlay --> SessionView : WebSocket open + setup complete
    ConnectingOverlay --> SelectionScreen : connection error
    SessionView --> SelectionScreen : user clicks End Interview / WS closes
    SessionView --> ScorePlaceholder : (future — wired by later feature)
```

There are never two screens visible simultaneously. The transition is a CSS opacity/transform fade handled by a short `transition: opacity 0.25s ease` rule on the section elements.

### File Layout After Redesign

```
frontend/
├── index.html          ← replaced entirely; preserves all legacy element IDs
├── style.css           ← replaced entirely with dark theme
├── prompts.js          ← NEW: Prompt Registry (loaded first)
├── script.js           ← UI-layer modifications only (ephemeral variant)
│   OR main.js          ← UI-layer modifications only (SDK variant)
│
│   ── UNCHANGED ──
├── geminilive.js
├── mediaUtils.js
├── tools.js
├── gemini-client.js
├── media-handler.js
└── audio-processors/
    ├── capture.worklet.js
    └── playback.worklet.js   (or pcm-processor.js in SDK variant)
```

### Dependency Load Order

```html
<!-- New files -->
<script src="prompts.js"></script>

<!-- Unchanged library files (order preserved from original) -->
<script src="geminilive.js"></script>   <!-- ephemeral variant -->
<script src="mediaUtils.js"></script>
<script src="tools.js"></script>

<!-- Modified entry point -->
<script src="script.js"></script>        <!-- ephemeral variant -->
```

The SDK variant follows the same pattern with `gemini-client.js`, `media-handler.js`, and `main.js`.

---

## Components and Interfaces

### 1. Application Shell (`index.html`)

Five top-level section elements control screen visibility. All carry `display:none` via the `.hidden` utility class except the active one.

```
<body>
  ├── <header>                    — always visible
  ├── <section id="selection-screen">
  ├── <section id="connecting-overlay">  — shown briefly during connect
  ├── <section id="session-view">
  ├── <div id="score-screen">     — hidden placeholder (Req 10)
  └── <div id="developer-drawer"> — slide-in drawer
        └── (all legacy form controls with original IDs preserved)
```

**Preserved element IDs** (required by `script.js` / `geminilive.js`):
`model`, `systemInstructions`, `voiceSelect`, `temperature`, `temperatureValue`, `connectBtn`, `disconnectBtn`, `connectionStatus`, `startAudioBtn`, `chatContainer`, `debugInfo`, `setupJsonDisplay`, `setupJsonSection`, `enableInputTranscription`, `enableOutputTranscription`, `enableGrounding`, `enableAlertTool`, `enableCssStyleTool`, `micSelect`, `cameraSelect`, `volume`, `volumeValue`, `silenceDuration`, `prefixPadding`, `endSpeechSensitivity`, `startSpeechSensitivity`, `activityHandling`, `disableActivityDetection` (ephemeral variant), and `textInput`, `sendBtn`, `chat-log`, `status`, `micBtn`, `cameraBtn`, `screenBtn` (SDK variant).

These IDs are placed inside `#developer-drawer` and remain fully wired to the original JS logic. The drawer is invisible by default but all elements are present in the DOM.

### 2. Header Component

```html
<header class="app-header">
  <h1 class="brand-title">InterviewAI</h1>
  <p class="brand-subtitle">Practice realistic AI voice interviews.</p>
  <button class="settings-toggle" id="settingsToggle">⚙ Settings</button>
</header>
```

The settings toggle is positioned absolutely at the top-right, keeping the header symmetric.

### 3. Interview Card Grid

Six cards rendered from a static JavaScript array at DOMContentLoaded. Each card is generated from a descriptor object:

```js
// Card descriptor shape
{
  id: 'pilot',               // key into interviewPrompts
  icon: '✈️',
  title: 'Pilot Interview',
  description: 'Simulates a commercial airline pilot selection interview.',
  duration: '~15 minutes',
  cta: 'Begin →'
}
```

Cards are rendered with `document.createElement` and appended to `#card-grid`. This keeps `index.html` clean and makes adding new interview types a one-line change in the descriptor array.

The Custom Interview card (id: `custom`) has an `isCustom: true` flag. Its "Begin →" click handler inserts an inline `<input>` below the card description instead of immediately connecting.

### 4. Prompt Registry (`prompts.js`)

A plain JS file that defines `window.interviewPrompts` (no ES module syntax, to match the existing non-module script loading pattern):

```js
const interviewPrompts = {
  pilot: `...`,
  cabinCrew: `...`,
  visa: `...`,
  aviationMarketing: `...`,
  aviationMaintenance: `...`,
  custom: null   // populated at runtime from user input
};
```

Each non-null prompt string includes the following mandatory instruction elements:
- Introduce itself by name (e.g., "My name is Alex, your AI interviewer")
- Explain that approximately 10 questions will be asked
- Ask one question at a time
- Wait for the user's response before asking the next question
- Provide detailed feedback at the end of the session

### 5. Session View

```
#session-view
├── .session-header
│   ├── #session-timer        "MM:SS"
│   ├── #question-counter     "Question X / 10"
│   └── #end-interview-btn
├── .progress-bar-track
│   └── #progress-bar-fill    (width set inline as %)
├── #mic-btn                  (large circle, state-driven classes)
├── #transcript-panel         (scrollable bubble list)
└── .session-footer           (optional text input for ephemeral variant)
```

### 6. Microphone Button States

The button is a `<button id="mic-btn">` with one of three CSS classes applied by JS:

| State | CSS class | Visual |
|---|---|---|
| Idle / disconnected | `.mic-idle` | Gray fill, no animation |
| Listening | `.mic-listening` | Blue fill + `pulse-ring` keyframe animation |
| AI speaking | `.mic-ai-speaking` | Blue fill + `equalizer-bars` animation |

The `pulse-ring` animation uses a `::after` pseudo-element that scales from 1× to 1.4× and fades out over 1.8 s on a `infinite` loop. The `equalizer-bars` animation uses three `<span>` children of the button with staggered `scaleY` keyframes.

### 7. Transcript Panel

Messages are appended via `addChatBubble(text, type)` where `type` is `'user'`, `'ai'`, or `'status'`. The function:
1. Creates a `<div class="bubble bubble--{type}">` element.
2. For `user` and `ai`: adds a `<span class="bubble__timestamp">` with the current `HH:MM` time.
3. For `status`: creates `<div class="status-chip">` instead of a bubble.
4. Appends to `#transcript-panel`.
5. Scrolls the panel to the bottom.

A typing indicator (`<div id="typing-indicator" class="bubble bubble--ai">`) with three `<span class="dot">` children is inserted when an AI turn starts and removed when the first content chunk arrives.

### 8. Session Progress Logic

Two pure functions handle the numeric updates:

```js
// Pure — no side effects
function formatTimer(totalSeconds) {
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function progressBarWidth(currentQuestion) {
  return `${((currentQuestion - 1) / 10) * 100}%`;
}
```

A `setInterval` running every 1 000 ms increments a `sessionSeconds` counter and updates `#session-timer`. The interval is started in `handleOpen()` and cleared in `handleClose()` / `disconnect()`.

Question counting: the `handleMessage` handler already processes `TURN_COMPLETE` and `OUTPUT_TRANSCRIPTION` events. A heuristic detects AI-asked questions by checking for a `?` in the most-recently-completed AI transcript turn. When detected, `currentQuestion` is incremented (max 10) and the counter/bar are updated.

### 9. Developer Drawer

A `<aside id="developer-drawer" class="drawer">` element positioned `fixed` on the right edge of the viewport (or as a slide-down panel under the header on mobile). It contains all legacy form controls in labeled groups with consistent dark-theme styling.

Toggle behavior:
```js
document.getElementById('settingsToggle').addEventListener('click', () => {
  document.getElementById('developer-drawer').classList.toggle('drawer--open');
});
```

The `.drawer--open` class sets `transform: translateX(0)` and the closed default is `transform: translateX(100%)`, giving a smooth slide transition.

### 10. Score Screen Placeholder

A `<div id="score-screen" style="display:none">` appended inside `<main>` with child placeholder elements:

```html
<div id="score-screen" style="display:none">
  <div id="score-overall"></div>
  <div id="score-stars-communication"></div>
  <div id="score-stars-confidence"></div>
  <div id="score-stars-technical"></div>
  <div id="score-stars-professionalism"></div>
  <div id="score-suggestions"></div>
  <button id="score-new-interview-btn">Start New Interview</button>
</div>
```

A comment block in `script.js` / `main.js` marks the hook point:

```js
// SCORE SCREEN HOOK — populate after session ends
// Categories: Overall Score, Communication, Confidence,
//             Technical Knowledge, Professionalism
// Reveal: document.getElementById('score-screen').style.display = 'block';
```

---

## Data Models

### Card Descriptor

```js
/**
 * @typedef {Object} CardDescriptor
 * @property {string}  id          - Key into interviewPrompts
 * @property {string}  icon        - Emoji or SVG path
 * @property {string}  title       - Display title
 * @property {string}  description - One or two sentence description
 * @property {string}  duration    - Estimated duration string (e.g. "~15 minutes")
 * @property {boolean} [isCustom]  - True only for the custom card
 */
```

### Session State

```js
const sessionState = {
  activeInterviewType: null,   // string key from interviewPrompts
  currentQuestion: 1,          // 1–10
  sessionSeconds: 0,           // elapsed seconds
  timerInterval: null,         // setInterval handle
  isAiSpeaking: false,         // drives mic button animation
  lastAiTranscript: '',        // buffer for question-detection heuristic
};
```

### UI Screen Enum

```js
const Screen = {
  SELECTION: 'selection-screen',
  CONNECTING: 'connecting-overlay',
  SESSION: 'session-view',
};

function showScreen(screenId) {
  Object.values(Screen).forEach(id =>
    document.getElementById(id).classList.add('hidden')
  );
  document.getElementById(screenId).classList.remove('hidden');
}
```

### CSS Custom Property Schema

```css
:root {
  /* Colors */
  --color-bg:          #0a0a0a;
  --color-surface:     rgba(255, 255, 255, 0.05);
  --color-border:      rgba(255, 255, 255, 0.08);
  --color-accent:      #3b82f6;
  --color-accent-dark: #1d4ed8;
  --color-text:        #f1f5f9;
  --color-text-muted:  #94a3b8;
  --color-danger:      #ef4444;
  --color-ai-bubble:   #1e293b;

  /* Spacing scale (8px base) */
  --space-1: 8px;
  --space-2: 16px;
  --space-3: 24px;
  --space-4: 32px;
  --space-5: 40px;
  --space-6: 48px;

  /* Radius */
  --radius-card: 16px;
  --radius-btn:  12px;
  --radius-bubble: 18px;

  /* Glass effect */
  --glass-bg:     rgba(255, 255, 255, 0.05);
  --glass-blur:   blur(12px);
  --glass-border: 1px solid rgba(255, 255, 255, 0.08);
}
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Every Interview Card renders all required fields

*For any* card descriptor in the interview card array, the DOM element rendered by the card-builder function SHALL contain the card's icon, title, description, duration string, and a "Begin →" call-to-action element.

**Validates: Requirements 3.4**

---

### Property 2: Prompt Registry lookup always returns the registered prompt

*For any* non-custom interview type key (`pilot`, `cabinCrew`, `visa`, `aviationMarketing`, `aviationMaintenance`), clicking "Begin →" on the corresponding card SHALL set the `systemInstructions` element's value to the exact string stored in `interviewPrompts[key]`, and that string SHALL be non-null and non-empty before `connect()` is called.

**Validates: Requirements 3.6, 4.5**

---

### Property 3: Every prompt contains all mandatory instruction elements

*For any* non-null prompt string in `interviewPrompts`, the string SHALL contain all five mandatory instruction elements: a self-introduction token, a reference to approximately 10 questions, an instruction to ask one question at a time, an instruction to wait for the user's response, and an instruction to provide feedback at the end.

**Validates: Requirements 4.3**

---

### Property 4: User speech bubble rendering invariant

*For any* non-empty string passed to `addChatBubble(text, 'user')`, the resulting DOM element SHALL be right-aligned, SHALL have the accent blue background (`#3b82f6`), SHALL display white text, SHALL include a timestamp string matching `HH:MM` format, and SHALL NOT begin with the prefix `"USER:"`.

**Validates: Requirements 7.2, 7.5, 7.7**

---

### Property 5: AI speech bubble rendering invariant

*For any* non-empty string passed to `addChatBubble(text, 'ai')`, the resulting DOM element SHALL be left-aligned, SHALL have a dark background (`#1e293b` or equivalent), SHALL display white text, SHALL include a timestamp string matching `HH:MM` format, and SHALL NOT begin with the prefix `"GEMINI:"`.

**Validates: Requirements 7.3, 7.5, 7.7**

---

### Property 6: Status chip rendering invariant

*For any* session event string passed to `addChatBubble(text, 'status')`, the resulting DOM element SHALL be centered, SHALL NOT use a blue or dark bubble background, SHALL display muted text styling, and SHALL NOT begin with the prefix `"SYSTEM:"`.

**Validates: Requirements 7.4, 7.5**

---

### Property 7: Timer formatter produces valid MM:SS output

*For any* non-negative integer `n` (representing elapsed seconds), `formatTimer(n)` SHALL return a string matching the regular expression `^\d{2}:\d{2}$`, where the minutes component equals `Math.floor(n / 60)` zero-padded to two digits and the seconds component equals `n % 60` zero-padded to two digits.

**Validates: Requirements 8.1**

---

### Property 8: Progress bar width is a monotonically correct percentage

*For any* integer `q` in the range [1, 10], `progressBarWidth(q)` SHALL return a CSS percentage string such that the numeric value equals `((q - 1) / 10) * 100`, with `progressBarWidth(1)` returning `"0%"` and `progressBarWidth(10)` returning `"90%"`.

**Validates: Requirements 8.5, 8.6**

---

## Error Handling

### Connection Failure

When `connect()` throws or the WebSocket fires `onerror`, `showScreen(Screen.SELECTION)` is called, the connecting overlay is dismissed, and an inline error message is appended to the selection screen without using `alert()`. The error message auto-dismisses after 5 s.

### Custom Prompt Empty Submit

If the user clicks confirm on the custom role input while the field is empty or whitespace-only, the connection is NOT initiated and a validation error label is shown inline below the input field.

### Session Drop Mid-Interview

The existing `onClose` callback already calls `disconnect()`. The UI layer additionally calls `showScreen(Screen.SELECTION)`, clears the session timer, and resets `sessionState` to its initial values. A status chip "── Session ended ──" is appended to the transcript before the panel is hidden, giving the user brief feedback.

### Audio Permission Denied

When `toggleAudio()` throws a `NotAllowedError`, a status chip "── Microphone permission denied ──" is shown in the transcript panel and the mic button reverts to `.mic-idle` styling. No native `alert()` is used.

---

## Testing Strategy

This feature is primarily a UI redesign — HTML structure, CSS styling, and thin JavaScript coordination logic. The bulk of the implementation is CSS rules and DOM manipulation, which are best validated with a combination of:

1. **Property-based tests** for the two pure utility functions (`formatTimer`, `progressBarWidth`) and for the DOM-building functions (`addChatBubble`, card renderer).
2. **Example-based unit tests** for specific UI state transitions (screen switching, drawer toggle, custom card flow).
3. **Smoke tests** for structural invariants (required element IDs present, `prompts.js` exports correct shape, score screen placeholder exists).

### Property-Based Testing Library

**[fast-check](https://github.com/dubzzz/fast-check)** is chosen for its zero-dependency browser/Node compatibility and its ability to run in a plain Jest/Vitest environment without a build step for pure-function tests.

Each property test runs a minimum of **100 iterations**.

Tag format: `// Feature: interview-ai-ui-redesign, Property {N}: {property_text}`

### Property Test Specifications

**Property 1 — Card rendering completeness**
```
// Feature: interview-ai-ui-redesign, Property 1: Every Interview Card renders all required fields
fc.property(fc.constantFrom(...CARD_DESCRIPTORS), (card) => {
  const el = renderCard(card);
  expect(el.querySelector('.card-icon')).toBeTruthy();
  expect(el.querySelector('.card-title').textContent).toBe(card.title);
  expect(el.querySelector('.card-description').textContent).toBe(card.description);
  expect(el.querySelector('.card-duration').textContent).toContain(card.duration);
  expect(el.querySelector('.card-cta').textContent).toBe('Begin →');
});
```

**Property 3 — Prompt mandatory content**
```
// Feature: interview-ai-ui-redesign, Property 3: Every prompt contains all mandatory instruction elements
fc.property(fc.constantFrom('pilot','cabinCrew','visa','aviationMarketing','aviationMaintenance'), (key) => {
  const prompt = interviewPrompts[key];
  expect(prompt).toBeTruthy();
  expect(prompt).toMatch(/introduce|my name/i);
  expect(prompt).toMatch(/10 questions|ten questions/i);
  expect(prompt).toMatch(/one question at a time/i);
  expect(prompt).toMatch(/wait|listen/i);
  expect(prompt).toMatch(/feedback/i);
});
```

**Property 4 & 5 — Bubble rendering invariants**
```
// Feature: interview-ai-ui-redesign, Property 4: User speech bubble rendering invariant
fc.property(fc.string({ minLength: 1 }), (text) => {
  const el = addChatBubble(text, 'user');
  expect(el.classList.contains('bubble--user')).toBe(true);
  expect(el.querySelector('.bubble__timestamp')).toBeTruthy();
  expect(el.textContent).not.toMatch(/^USER:/);
});
```

**Property 7 — Timer formatter**
```
// Feature: interview-ai-ui-redesign, Property 7: Timer formatter produces valid MM:SS output
fc.property(fc.nat({ max: 5999 }), (n) => {
  const result = formatTimer(n);
  expect(result).toMatch(/^\d{2}:\d{2}$/);
  const [mm, ss] = result.split(':').map(Number);
  expect(mm).toBe(Math.floor(n / 60));
  expect(ss).toBe(n % 60);
});
```

**Property 8 — Progress bar**
```
// Feature: interview-ai-ui-redesign, Property 8: Progress bar width is a monotonically correct percentage
fc.property(fc.integer({ min: 1, max: 10 }), (q) => {
  const result = progressBarWidth(q);
  expect(result).toMatch(/^\d+(\.\d+)?%$/);
  const pct = parseFloat(result);
  expect(pct).toBeCloseTo(((q - 1) / 10) * 100, 5);
});
```

### Example-Based Unit Tests

- Screen transitions: verify correct `hidden` class toggling for each state.
- Developer drawer toggle: verify `drawer--open` class added/removed on each click.
- Custom card flow: verify inline input appears and `connect()` is NOT called until the user confirms a non-empty role.
- Session end: verify timer interval is cleared and `sessionState` is reset.
- Empty custom prompt rejected: verify validation error label appears and no connection attempt.

### Smoke Tests

- All required legacy element IDs are present in the rendered DOM.
- `interviewPrompts` has exactly the six required keys.
- `formatTimer(0)` returns `"00:00"`.
- `progressBarWidth(1)` returns `"0%"`.
- `#score-screen` exists and has `display: none`.
