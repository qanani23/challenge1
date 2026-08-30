# Implementation Plan: InterviewAI UI Redesign

## Overview

Transform the two existing Gemini Live API demo frontends into a cohesive, commercial-grade AI interview coaching product. All changes are confined to HTML, CSS, and the thin UI-coordination layer of `script.js` / `main.js`, plus two new files: `prompts.js` and `style.css` (replacing the originals). No backend, audio worklet, or API-client files are touched.

The plan covers both frontend variants in parallel because they share almost all UI concerns. Where the variants diverge, tasks call out which path applies.

---

## Tasks

- [x] 1. Set up shared CSS design system
  - Create/replace `style.css` in both frontend paths with CSS custom properties (color tokens, spacing scale, radius, glass-effect variables) matching the schema in the design document
  - Add `.hidden` utility class (`display: none`) used by the screen state machine
  - Add base body/html styles: `background: var(--color-bg)`, `color: var(--color-text)`, `font-family`, `box-sizing: border-box`
  - Add responsive grid breakpoints: multi-column above 1024 px, single/two-column below
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8_

- [ ] 2. Create HTML application shell for both variants
  - [x] 2.1 Replace `gemini-live-ephemeral-tokens-websocket/frontend/index.html`
    - Write new `index.html` with five top-level sections: `#selection-screen`, `#connecting-overlay`, `#session-view`, `#score-screen`, and `#developer-drawer`
    - Preserve every legacy element ID listed in Requirement 11.4 — move them all into `#developer-drawer`
    - Add `<header class="app-header">` with brand title, subtitle, and settings toggle button `#settingsToggle`
    - Add `#card-grid` container inside `#selection-screen`
    - Add session view skeleton: `#session-timer`, `#question-counter`, `#end-interview-btn`, `.progress-bar-track` / `#progress-bar-fill`, `#mic-btn`, `#transcript-panel`
    - Add `#score-screen` with placeholder children (`#score-overall`, `#score-stars-*`, `#score-suggestions`, `#score-new-interview-btn`) and `style="display:none"`
    - Load scripts in correct order: `prompts.js` → `geminilive.js` → `mediaUtils.js` → `tools.js` → `script.js`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.2, 5.1, 9.1, 9.3, 9.4, 9.5, 10.1, 10.3, 11.4_

  - [x] 2.2 Replace `gemini-live-genai-python-sdk/frontend/index.html`
    - Mirror the same shell structure as 2.1, preserving SDK-variant legacy IDs (`textInput`, `sendBtn`, `chat-log`, `status`, `micBtn`, `cameraBtn`, `screenBtn`)
    - Load scripts in order: `prompts.js` → `gemini-client.js` → `media-handler.js` → `main.js`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 3.2, 5.1, 9.1, 9.3, 9.4, 9.5, 10.1, 10.3, 11.4_

- [x] 3. Implement CSS layout and component styles
  - [x] 3.1 Style the header component
    - `.app-header`: full-width, flex layout, brand title large, subtitle muted; `#settingsToggle` positioned absolutely top-right
    - _Requirements: 2.1, 2.2, 2.3_

  - [x] 3.2 Style the interview card grid and individual cards
    - `#card-grid`: CSS Grid, `minmax(280px, 1fr)`, `gap: var(--space-3)`
    - `.interview-card`: glassmorphism surface (`backdrop-filter`, semi-transparent bg, 1 px border), `border-radius: var(--radius-card)`, hover state with elevated border/shadow
    - `.card-icon`, `.card-title`, `.card-description`, `.card-duration`, `.card-cta` — typography and spacing inside cards
    - _Requirements: 1.4, 1.5, 1.6, 3.3, 3.5_

  - [x] 3.3 Style the session view layout
    - `.session-header`: flex row with timer, question counter, end button; end button uses danger color (`var(--color-danger)`)
    - `.progress-bar-track` / `#progress-bar-fill`: thin horizontal bar, accent blue fill, transition for smooth width changes
    - `#transcript-panel`: scrollable, fixed max-height, flex-column with gap
    - `.session-footer`: optional text input row (ephemeral variant)
    - _Requirements: 5.1, 5.2, 5.3, 8.1, 8.5_

  - [x] 3.4 Style the microphone button and its three state animations
    - `#mic-btn`: `width: 88px; height: 88px; border-radius: 50%` minimum; keyboard `focus-visible` ring
    - `.mic-idle`: gray fill, no animation
    - `.mic-listening`: `var(--color-accent)` fill; `::after` pseudo-element with `pulse-ring` keyframe (scale 1→1.4, opacity 1→0, 1.8 s infinite)
    - `.mic-ai-speaking`: three `<span class="eq-bar">` children with staggered `scaleY` `equalizer-bars` keyframe
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 3.5 Style chat bubbles, status chips, and typing indicator
    - `.bubble`: `border-radius: var(--radius-bubble)`, `padding`, `max-width: 75%`, white text
    - `.bubble--user`: `align-self: flex-end`, `background: var(--color-accent)`, timestamp element
    - `.bubble--ai`: `align-self: flex-start`, `background: var(--color-ai-bubble)`, timestamp element
    - `.status-chip`: centered, muted text, no colored background
    - `#typing-indicator .dot`: three-dot bounce animation
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.7, 7.8_

  - [x] 3.6 Style the developer drawer
    - `#developer-drawer`: `position: fixed; right: 0; top: 0; height: 100%; width: 360px; transform: translateX(100%); transition: transform 0.25s ease`
    - `.drawer--open`: `transform: translateX(0)`
    - Dark-themed labels, inputs, sliders, checkboxes inside the drawer
    - _Requirements: 9.1, 9.2, 9.5, 9.6_

  - [x] 3.7 Style the connecting overlay and screen transitions
    - `#connecting-overlay`: centered spinner or pulse text, full-viewport overlay
    - All `<section>` / top-level screens: `transition: opacity 0.25s ease` + `.hidden` toggling
    - _Requirements: 3.8, 5.2_

- [x] 4. Implement `prompts.js` — Prompt Registry
  - Create `gemini-live-ephemeral-tokens-websocket/frontend/prompts.js` defining `const interviewPrompts` with keys: `pilot`, `cabinCrew`, `visa`, `aviationMarketing`, `aviationMaintenance`, `custom: null`
  - Write full prompt strings for each non-null key; each prompt MUST contain: self-introduction by name, reference to ~10 questions, ask one question at a time, wait for response, provide feedback at end
  - Copy the same `prompts.js` file (or symlink-equivalent) to `gemini-live-genai-python-sdk/frontend/`
  - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - [x] 4.1 Write property test for Prompt Registry mandatory content (Property 3)
    - **Property 3: Every prompt contains all mandatory instruction elements**
    - Use `fast-check` with `fc.constantFrom('pilot','cabinCrew','visa','aviationMarketing','aviationMaintenance')` and assert each of the five mandatory instruction patterns
    - **Validates: Requirements 4.3**

- [x] 5. Implement pure utility functions
  - [x] 5.1 Implement `formatTimer(totalSeconds)` and `progressBarWidth(currentQuestion)`
    - Add both functions to `script.js` (ephemeral) and `main.js` (SDK)
    - `formatTimer`: `MM:SS` zero-padded string from total seconds
    - `progressBarWidth`: returns `((q-1)/10*100)%` CSS percentage string
    - _Requirements: 8.1, 8.5, 8.6_

  - [x] 5.2 Write property test for `formatTimer` (Property 7)
    - **Property 7: Timer formatter produces valid MM:SS output**
    - Use `fc.nat({ max: 5999 })` and assert regex `/^\d{2}:\d{2}$/`, correct mm and ss values
    - **Validates: Requirements 8.1**

  - [x] 5.3 Write property test for `progressBarWidth` (Property 8)
    - **Property 8: Progress bar width is a monotonically correct percentage**
    - Use `fc.integer({ min: 1, max: 10 })` and assert correct percentage value, including boundary cases q=1 → "0%" and q=10 → "90%"
    - **Validates: Requirements 8.5, 8.6**

- [x] 6. Implement screen state machine and card renderer
  - [x] 6.1 Implement `Screen` enum and `showScreen(screenId)` function
    - Add to `script.js` / `main.js`: `const Screen = { SELECTION, CONNECTING, SESSION }` and `showScreen()` that toggles `.hidden` on all top-level sections
    - _Requirements: 3.2, 3.8, 5.2_

  - [x] 6.2 Implement card descriptor array and `renderCard(descriptor)` function
    - Define six card descriptor objects (pilot, cabinCrew, visa, aviationMarketing, aviationMaintenance, custom) in `script.js` / `main.js`
    - Write `renderCard(descriptor)` using `document.createElement` to build and return the card DOM element with correct class names and data
    - Call `renderCard` for each descriptor on `DOMContentLoaded` and append to `#card-grid`
    - _Requirements: 3.1, 3.3, 3.4_

  - [x] 6.3 Write property test for card rendering completeness (Property 1)
    - **Property 1: Every Interview Card renders all required fields**
    - Use `fc.constantFrom(...CARD_DESCRIPTORS)` and assert `.card-icon`, `.card-title`, `.card-description`, `.card-duration`, `.card-cta` are all present with correct text
    - **Validates: Requirements 3.4**

- [x] 7. Wire card click handlers and prompt selection
  - [x] 7.1 Implement non-custom card "Begin →" click handler
    - On click: look up prompt from `interviewPrompts[card.id]`, set `document.getElementById('systemInstructions').value`, call `showScreen(Screen.CONNECTING)`, then call `connectBtn.click()` or `connect()`
    - _Requirements: 3.6, 4.4, 4.5_

  - [x] 7.2 Implement custom card inline input flow
    - On custom card "Begin →" click: insert `<input type="text">` below card description; do NOT call `connect()` yet
    - On confirm (Enter or a confirm button): validate input non-empty/non-whitespace; if valid, set `interviewPrompts.custom` to user text, set `systemInstructions.value`, then connect; if invalid, show inline validation error label
    - _Requirements: 3.7, 4.4_

  - [x] 7.3 Write property test for prompt registry lookup (Property 2)
    - **Property 2: Prompt Registry lookup always returns the registered prompt**
    - For each non-custom key, simulate the card click handler and assert `systemInstructions.value === interviewPrompts[key]`, value is non-null and non-empty
    - **Validates: Requirements 3.6, 4.5**

- [x] 8. Implement `addChatBubble` and transcript panel logic
  - [x] 8.1 Implement `addChatBubble(text, type)` function
    - Creates `<div class="bubble bubble--{type}">` for `'user'`/`'ai'`, or `<div class="status-chip">` for `'status'`
    - Appends `<span class="bubble__timestamp">` with `HH:MM` formatted current time for user/ai bubbles
    - Appends to `#transcript-panel` and scrolls panel to bottom
    - Returns the created element
    - Ensures NO "USER:", "GEMINI:", or "SYSTEM:" prefixes are ever prepended
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7_

  - [x] 8.2 Write property test for user bubble rendering invariant (Property 4)
    - **Property 4: User speech bubble rendering invariant**
    - Use `fc.string({ minLength: 1 })` and assert `.bubble--user` class, timestamp present, text does not start with "USER:"
    - **Validates: Requirements 7.2, 7.5, 7.7**

  - [x] 8.3 Write property test for AI bubble rendering invariant (Property 5)
    - **Property 5: AI speech bubble rendering invariant**
    - Use `fc.string({ minLength: 1 })` and assert `.bubble--ai` class, correct background, timestamp present, text does not start with "GEMINI:"
    - **Validates: Requirements 7.3, 7.5, 7.7**

  - [x] 8.4 Write property test for status chip rendering invariant (Property 6)
    - **Property 6: Status chip rendering invariant**
    - Use `fc.string({ minLength: 1 })` and assert `.status-chip` class, centered styling, no colored bubble background, text does not start with "SYSTEM:"
    - **Validates: Requirements 7.4, 7.5**

  - [x] 8.5 Implement typing indicator insertion and removal
    - On AI turn start: insert `<div id="typing-indicator" class="bubble bubble--ai">` with three `<span class="dot">` children into `#transcript-panel`
    - On first AI content chunk arrival: remove `#typing-indicator` from DOM before appending the real bubble
    - _Requirements: 7.8_

- [x] 9. Implement session timer, question counter, and progress bar
  - [x] 9.1 Integrate timer and counter into `handleOpen()` / `handleClose()`
    - In `handleOpen` (or equivalent connect callback): start `setInterval` every 1 000 ms incrementing `sessionState.sessionSeconds` and updating `#session-timer` via `formatTimer()`
    - In `handleClose` / `disconnect`: clear interval, reset `sessionState` to initial values
    - _Requirements: 8.1, 8.2_

  - [x] 9.2 Implement question detection heuristic in `handleMessage`
    - In the existing message handler, after processing `TURN_COMPLETE` or `OUTPUT_TRANSCRIPTION` events: check if the most recent completed AI transcript contains `?`; if so, increment `sessionState.currentQuestion` (max 10), update `#question-counter` text and `#progress-bar-fill` width via `progressBarWidth()`
    - _Requirements: 8.3, 8.4, 8.5, 8.6_

- [x] 10. Checkpoint — Ensure all tests pass
  - Ensure `formatTimer`, `progressBarWidth`, `addChatBubble`, `renderCard`, and prompt lookup property tests all pass. Ask the user if questions arise.

- [x] 11. Implement developer drawer toggle and session end flow
  - [ ] 11.1 Implement drawer toggle
    - Add `click` listener on `#settingsToggle` that calls `document.getElementById('developer-drawer').classList.toggle('drawer--open')`
    - _Requirements: 9.1, 9.2_

  - [X] 11.2 Implement "End Interview" button handler
    - `#end-interview-btn` click: call `disconnect()` / `disconnectBtn.click()`, clear timer interval, reset `sessionState`, call `showScreen(Screen.SELECTION)`
    - _Requirements: 5.4_

  - [X] 11.3 Implement session drop recovery
    - In the existing `onClose` / WebSocket close callback (UI layer only): additionally call `showScreen(Screen.SELECTION)`, clear timer, reset `sessionState`, append status chip "── Session ended ──" to `#transcript-panel`
    - _Requirements: 5.4, 5.5_

  - [X] 11.4 Write unit tests for screen transitions and drawer toggle
    - Verify `showScreen(Screen.SESSION)` adds `.hidden` to `#selection-screen` and removes it from `#session-view`
    - Verify drawer toggle adds/removes `.drawer--open` on each click
    - _Requirements: 3.8, 9.2_

- [x] 12. Implement error handling — connection failure, empty custom prompt, audio permission
  - [X] 12.1 Connection failure handling
    - Wrap `connect()` call (in card click handlers) in try/catch; on error call `showScreen(Screen.SELECTION)` and append an inline error message element to `#selection-screen` that auto-removes after 5 000 ms using `setTimeout`
    - Do NOT use `alert()`
    - _Requirements: 3.8_

  - [X] 12.2 Audio permission denied handling
    - In the `toggleAudio()` wrapper (UI layer): catch `NotAllowedError`, call `addChatBubble('── Microphone permission denied ──', 'status')`, and set mic button back to `.mic-idle`
    - Do NOT use `alert()`
    - _Requirements: 6.2_

  - [X] 12.3 Write unit tests for custom prompt empty-submit rejection
    - Simulate empty/whitespace input submit and assert: validation label appears, `connect()` is NOT called
    - _Requirements: 3.7_

- [x] 13. Add Score Screen hook and JS comment block
  - In `script.js` / `main.js`, add the `// SCORE SCREEN HOOK` comment block immediately after session end logic, listing all score categories and the reveal snippet as described in the design
  - Verify `#score-screen` exists in the DOM with `display: none` and all placeholder child IDs present
  - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [x] 14. Smoke tests and structural verification
  - [x] 14.1 Write smoke tests for DOM structure invariants
    - Assert all required legacy element IDs from Requirement 11.4 are present in the rendered HTML
    - Assert `interviewPrompts` has exactly the six required keys
    - Assert `formatTimer(0)` returns `"00:00"` and `progressBarWidth(1)` returns `"0%"`
    - Assert `#score-screen` exists and its inline style contains `display: none`
    - _Requirements: 10.1, 11.4_

- [x] 15. Final checkpoint — Ensure all tests pass
  - Run the full test suite. Verify no legacy element IDs were removed. Verify both frontend variants load without console errors. Ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP delivery
- Both frontend variants (`gemini-live-ephemeral-tokens-websocket/frontend/` and `gemini-live-genai-python-sdk/frontend/`) must receive equivalent changes; tasks that apply to both explicitly note both paths
- `prompts.js` is shared and can be copied verbatim between the two frontend directories
- The property-based testing library is **fast-check** (`npm install --save-dev fast-check`) run inside Jest or Vitest
- Each property test runs a minimum of 100 iterations
- All implementation must preserve every element ID in Requirement 11.4 — these IDs are the contract between the new UI shell and the unchanged JS API-client files
- No backend Python files, audio worklets, or API-client JS files may be modified

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1", "2.2", "4.1", "5.1"] },
    { "id": 1, "tasks": ["3.1", "3.2", "3.3", "3.4", "3.5", "3.6", "3.7", "5.2", "5.3"] },
    { "id": 2, "tasks": ["6.1", "6.2", "8.1", "9.1"] },
    { "id": 3, "tasks": ["6.3", "7.1", "7.2", "8.2", "8.3", "8.4", "8.5", "9.2"] },
    { "id": 4, "tasks": ["7.3", "11.1", "11.2", "11.3"] },
    { "id": 5, "tasks": ["11.4", "12.1", "12.2"] },
    { "id": 6, "tasks": ["12.3", "14.1"] }
  ]
}
```
