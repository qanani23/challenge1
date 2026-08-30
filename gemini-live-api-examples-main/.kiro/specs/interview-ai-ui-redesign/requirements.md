# Requirements Document

## Introduction

This feature redesigns the existing Gemini Live API demo frontends into a polished, commercial-grade AI interview coaching application called **InterviewAI**. The redesign targets two frontend variants:

1. `gemini-live-ephemeral-tokens-websocket/frontend/` — ephemeral-token WebSocket variant
2. `gemini-live-genai-python-sdk/frontend/` — Python SDK WebSocket variant

The application allows users to select an interview type, practice realistic AI voice interviews with a Gemini-powered interviewer, and receive feedback. All backend logic, WebSocket communication, Gemini Live API integration, and audio streaming worklets remain completely unchanged. Only the frontend HTML, CSS, and UI-layer JavaScript are modified.

---

## Glossary

- **InterviewAI**: The product name for the redesigned interview coaching application.
- **UI**: User Interface — the visual and interactive layer presented in the browser.
- **Interview Card**: A clickable card component that represents one interview type (e.g. Pilot Interview, Cabin Crew).
- **Session**: An active, connected Gemini Live API conversation including audio streaming.
- **Transcript Panel**: The chat-bubble-style panel that displays the conversation in real time.
- **Developer Drawer**: A hidden collapsible panel containing all developer/configuration controls.
- **Prompt Registry**: A centralized `prompts.js` file exporting a keyed object of system prompt strings.
- **Status Chip**: A small, centered, non-interactive label in the Transcript Panel indicating a session event (e.g. "── Connected ──").
- **Microphone Button**: The primary large interactive button used to start/stop audio capture.
- **Session Timer**: An elapsed time counter displayed during an active session.
- **Question Counter**: A "Question X / 10" indicator shown during an active session.
- **Progress Bar**: A horizontal bar reflecting the fraction of questions answered so far.
- **Score Screen Hook**: Placeholder architecture in the codebase reserved for a future post-interview results screen.
- **System**: The InterviewAI frontend application running in the browser.
- **Theme**: The visual design language (dark, matte-black, glassmorphism, blue accents).
- **Worklet**: An existing `capture.worklet.js`, `playback.worklet.js`, or `pcm-processor.js` audio processing file that must not be modified.

---

## Requirements

### Requirement 1: Dark Theme Foundation

**User Story:** As a user, I want a visually polished dark interface, so that the application feels modern and professional rather than like a developer prototype.

#### Acceptance Criteria

1. THE System SHALL apply a matte-black background color (`#0a0a0a` or equivalent) to the page body.
2. THE System SHALL use white (`#ffffff`) or near-white (`#f1f5f9`) as the primary text color.
3. THE System SHALL use `#3b82f6` (blue-500) as the primary accent color for interactive elements, highlights, and focused states.
4. THE System SHALL apply glassmorphism card styling (semi-transparent dark background, `backdrop-filter: blur`, 1 px border with low-opacity white) to all panel and card components.
5. THE System SHALL use rounded corners (`border-radius: 12px` or larger) on all card and panel components.
6. THE System SHALL apply a consistent spacing scale (multiples of 8 px) to padding and gaps throughout the layout.
7. THE System SHALL render correctly on viewport widths from 768 px (tablet) to 1920 px (desktop) without horizontal scrolling.
8. WHEN the viewport width is below 1024 px, THE System SHALL reflow the interview card grid from a multi-column layout to a single- or two-column layout.

---

### Requirement 2: Application Header

**User Story:** As a user, I want a clear application header, so that I immediately understand the product I am using.

#### Acceptance Criteria

1. THE System SHALL display the text "InterviewAI" as the primary heading in the page header.
2. THE System SHALL display the subtitle "Practice realistic AI voice interviews." directly beneath the primary heading.
3. THE System SHALL render the header at the top of the page, spanning the full width of the content area.
4. THE System SHALL NOT include any Google or Gemini branding in the visible application header.

---

### Requirement 3: Interview Selection Screen

**User Story:** As a user, I want to choose from a set of interview types before starting a session, so that I can practice for the specific role I need.

#### Acceptance Criteria

1. THE System SHALL display exactly six Interview Cards before a session is started: Pilot Interview, Aviation Cabin Crew, Visa Interview, Aviation Marketing, Aviation Maintenance, and Custom Interview.
2. WHEN the page loads, THE System SHALL display the Interview Selection Screen as the default visible view (no session active).
3. THE System SHALL render Interview Cards in a responsive grid with a minimum card width of 280 px.
4. EACH Interview Card SHALL display: a relevant icon or emoji, the interview type title, a short description of one to two sentences, an estimated duration (e.g., "~15 minutes"), and a "Begin →" call-to-action.
5. WHEN a user hovers over an Interview Card, THE System SHALL apply a subtle elevation or border highlight to indicate interactivity.
6. WHEN the user clicks "Begin →" on a non-Custom Interview Card, THE System SHALL look up the corresponding prompt from the Prompt Registry and write it into the hidden `systemInstructions` element before initiating the connection.
7. WHEN the user clicks "Begin →" on the Custom Interview Card, THE System SHALL display an inline text input for the user to describe their target role, and SHALL NOT initiate the connection until the user confirms the custom role.
8. AFTER the session connects successfully, THE System SHALL hide the Interview Selection Screen and show the Session View.

---

### Requirement 4: Prompt Registry

**User Story:** As a developer, I want all interview prompts stored in one place, so that I can update or add prompts without touching UI logic.

#### Acceptance Criteria

1. THE System SHALL include a `prompts.js` file (loaded before `script.js` / `main.js`) that exports or defines a `const interviewPrompts` object keyed by interview type identifier.
2. THE `interviewPrompts` object SHALL contain keys: `pilot`, `cabinCrew`, `visa`, `aviationMarketing`, `aviationMaintenance`, and `custom` (value `null`).
3. EACH non-null prompt value SHALL instruct Gemini to: introduce itself by name, explain that approximately 10 questions will be asked, ask one question at a time, wait for the user's response before continuing, and provide detailed feedback at the end of the session.
4. THE System SHALL NOT hard-code prompt strings inside `script.js`, `main.js`, or any HTML file.
5. WHEN a prompt is selected, THE System SHALL set the `systemInstructions` field value to the corresponding prompt string before calling `connect()`.

---

### Requirement 5: Session View Layout

**User Story:** As a user, I want a clean session interface once my interview starts, so that I can focus on answering questions without distraction.

#### Acceptance Criteria

1. WHEN a session becomes active, THE System SHALL display the Session View containing: a connection status indicator, the Microphone Button, the Transcript Panel, a Session Timer, a Question Counter, a Progress Bar, and an "End Interview" button.
2. THE System SHALL hide the Interview Selection Screen for the entire duration of an active session.
3. THE "End Interview" button SHALL be visually distinct (e.g., red or outlined danger style) from the Microphone Button.
4. WHEN the user clicks "End Interview", THE System SHALL disconnect the session and return to the Interview Selection Screen.
5. THE System SHALL preserve all existing `connect()`, `disconnect()`, `toggleAudio()`, and message-handling function behaviors without modification to their logic.

---

### Requirement 6: Microphone Button

**User Story:** As a user, I want a prominent, animated microphone button that visually communicates the current audio state, so that I always know whether I am being heard or the AI is speaking.

#### Acceptance Criteria

1. THE System SHALL display a single large circular Microphone Button (minimum 80 px diameter) as the primary interaction control in the Session View.
2. WHEN audio capture is inactive and the session is disconnected, THE System SHALL style the Microphone Button with a gray fill and no animation.
3. WHEN audio capture is active and the System is listening for user speech, THE System SHALL apply a pulsing blue ring animation to the Microphone Button at a cycle duration of 1.5 s to 2 s.
4. WHEN the AI is speaking (audio playback is active), THE System SHALL replace the pulsing ring with a wave/equalizer bar animation on or around the Microphone Button to indicate AI speech.
5. THE Microphone Button SHALL remain accessible with a visible focus ring when navigated via keyboard.

---

### Requirement 7: Transcript Panel (Chat Bubble UI)

**User Story:** As a user, I want to see the conversation displayed as chat bubbles, so that the interaction feels natural and easy to follow.

#### Acceptance Criteria

1. THE System SHALL render the Transcript Panel as a scrollable container with a fixed maximum height within the Session View.
2. WHEN a user speech transcription message is received, THE System SHALL render it as a right-aligned bubble with the accent blue background (`#3b82f6`) and white text.
3. WHEN an AI transcription or text message is received, THE System SHALL render it as a left-aligned bubble with a dark gray background (`#1e293b` or equivalent) and white text.
4. WHEN a session event occurs (e.g., connected, interview started, interrupted, turn complete), THE System SHALL render a centered, small Status Chip with muted text rather than a colored bubble.
5. THE System SHALL NOT display "USER:", "GEMINI:", or "SYSTEM:" prefixes on any message.
6. WHEN a new message or status chip is appended, THE System SHALL automatically scroll the Transcript Panel to the latest entry.
7. THE System SHALL display a small timestamp (HH:MM format) on each chat bubble.
8. WHILE the AI is generating a response, THE System SHALL display a typing indicator (e.g., three animated dots) as a left-aligned placeholder bubble until the first text chunk arrives.

---

### Requirement 8: Session Progress Indicators

**User Story:** As a user, I want to track how far along I am in my interview, so that I know how many questions remain.

#### Acceptance Criteria

1. THE System SHALL display a Session Timer showing elapsed time in MM:SS format, incrementing every second from the moment the session connects.
2. WHEN the session disconnects or the user ends the interview, THE System SHALL stop the Session Timer.
3. THE System SHALL display a Question Counter in the format "Question X / 10", initializing at "Question 1 / 10".
4. WHEN the AI transcription for a response ends (turn complete) and the System determines the AI has asked another question, THE System SHALL increment the Question Counter by 1, up to a maximum of 10.
5. THE System SHALL display a horizontal Progress Bar whose fill width equals `(currentQuestion - 1) / 10 * 100%`.
6. WHEN the Question Counter reaches 10, THE System SHALL fill the Progress Bar to 100%.

---

### Requirement 9: Developer Drawer

**User Story:** As a developer, I want all configuration controls still accessible but hidden from end users, so that the application looks clean while remaining fully configurable during development.

#### Acceptance Criteria

1. THE System SHALL include a collapsed Developer Drawer accessible via a "⚙ Settings" toggle button that does not interfere with the main UI layout.
2. WHEN the user clicks the "⚙ Settings" button, THE System SHALL toggle the Developer Drawer open or closed with a smooth CSS transition.
3. THE Developer Drawer SHALL contain, fully functional: API key input (ephemeral-token variant only), model ID input, temperature range slider with displayed value, voice selection dropdown, system prompt textarea, transcription toggle checkboxes, activity detection settings, and a debug/log panel.
4. THE System SHALL NOT remove or break any existing element IDs or form control names used by the JavaScript logic in `script.js`, `geminilive.js`, `main.js`, or `gemini-client.js`.
5. THE System SHALL initially render the Developer Drawer as hidden (collapsed) on page load.
6. WHILE the Developer Drawer is open, THE System SHALL display all configuration controls with the same dark theme styling as the main UI.

---

### Requirement 10: Score Screen Architecture Hook

**User Story:** As a developer, I want the codebase to reserve space for a future post-interview Score Screen, so that adding scoring later does not require a structural refactor.

#### Acceptance Criteria

1. THE System SHALL include a hidden `<div id="score-screen">` container in the HTML, styled with `display: none` by default.
2. THE System SHALL include a JavaScript comment block in `script.js` / `main.js` marking the location where score data population logic will be added, referencing the score categories: Overall Score, Communication, Confidence, Technical Knowledge, and Professionalism.
3. THE Score Screen container SHALL contain placeholder child elements for: an overall score percentage display, a star-rating row for each of the four categories, a suggestions text area, and a "Start New Interview" button.
4. THE System SHALL NOT wire up or display the Score Screen during this feature implementation.

---

### Requirement 11: Preserved Backend Compatibility

**User Story:** As a developer, I want the redesigned frontend to remain fully compatible with the existing backend, so that no server-side changes are required.

#### Acceptance Criteria

1. THE System SHALL NOT modify any Python backend files (`server.py`, `gemini_live.py`, `main.py`, `twilio_handler.py`).
2. THE System SHALL NOT modify `capture.worklet.js`, `playback.worklet.js`, or `pcm-processor.js`.
3. THE System SHALL NOT modify `geminilive.js`, `mediaUtils.js`, `tools.js`, `gemini-client.js`, or `media-handler.js`.
4. THE System SHALL preserve the exact element IDs used by the existing JavaScript (`model`, `systemInstructions`, `voiceSelect`, `temperature`, `temperatureValue`, `connectBtn`, `disconnectBtn`, `connectionStatus`, `startAudioBtn`, `chatContainer`, `debugInfo`, `setupJsonDisplay`, `setupJsonSection`, `enableInputTranscription`, `enableOutputTranscription`, `enableGrounding`, `enableAlertTool`, `enableCssStyleTool`, `micSelect`, `cameraSelect`, `volume`, `volumeValue`, `silenceDuration`, `prefixPadding`, `endSpeechSensitivity`, `startSpeechSensitivity`, `activityHandling`, `disableActivityDetection`, `textInput`, `sendBtn`, `chat-log`, `status`, `micBtn`, `cameraBtn`, `screenBtn`).
5. WHEN the ephemeral-token WebSocket variant connects, THE System SHALL still call `fetch("/api/token")` via the existing `connect()` function in `script.js`.
6. WHEN the Python SDK variant connects, THE System SHALL still open a WebSocket to `ws://<host>/ws` via the existing `GeminiClient.connect()` in `gemini-client.js`.
