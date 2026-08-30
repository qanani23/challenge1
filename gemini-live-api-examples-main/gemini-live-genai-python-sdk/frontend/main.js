// --- Screen state machine ---

// Feature: interview-ai-ui-redesign, Requirements 3.2, 3.8, 5.2
const Screen = {
  SELECTION: 'selection-screen',
  CONNECTING: 'connecting-overlay',
  SESSION: 'session-view',
};

function showScreen(screenId) {
  Object.values(Screen).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  const target = document.getElementById(screenId);
  if (target) target.classList.remove('hidden');
}

// --- Card descriptors ---

// Feature: interview-ai-ui-redesign, Requirements 3.1, 3.3, 3.4
const CARD_DESCRIPTORS = [
  {
    id: 'pilot',
    icon: '✈️',
    title: 'Pilot Interview',
    description: 'Simulates a commercial airline pilot selection interview.',
    duration: '~15 minutes',
    cta: 'Begin →',
  },
  {
    id: 'cabinCrew',
    icon: '👩‍✈️',
    title: 'Aviation Cabin Crew',
    description: 'Prepares you for cabin crew and flight attendant interviews.',
    duration: '~15 minutes',
    cta: 'Begin →',
  },
  {
    id: 'visa',
    icon: '🛂',
    title: 'Visa Interview',
    description: 'Practices common visa application interview questions.',
    duration: '~10 minutes',
    cta: 'Begin →',
  },
  {
    id: 'aviationMarketing',
    icon: '📢',
    title: 'Aviation Marketing',
    description: 'Covers marketing roles within the aviation industry.',
    duration: '~15 minutes',
    cta: 'Begin →',
  },
  {
    id: 'aviationMaintenance',
    icon: '🔧',
    title: 'Aviation Maintenance',
    description: 'Technical interview for aircraft maintenance engineers.',
    duration: '~20 minutes',
    cta: 'Begin →',
  },
  {
    id: 'custom',
    icon: '✏️',
    title: 'Custom Interview',
    description: 'Describe your target role for a tailored interview experience.',
    duration: 'Flexible',
    cta: 'Begin →',
    isCustom: true,
  },
];

/**
 * Builds and returns a card DOM element from a descriptor.
 * Does NOT append to the DOM — caller is responsible for that.
 * @param {CardDescriptor} descriptor
 * @returns {HTMLElement}
 */
function renderCard(descriptor) {
  const card = document.createElement('div');
  card.className = 'interview-card';
  card.dataset.id = descriptor.id;

  const icon = document.createElement('div');
  icon.className = 'card-icon';
  icon.textContent = descriptor.icon;

  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = descriptor.title;

  const description = document.createElement('p');
  description.className = 'card-description';
  description.textContent = descriptor.description;

  const duration = document.createElement('span');
  duration.className = 'card-duration';
  duration.textContent = descriptor.duration;

  const cta = document.createElement('button');
  cta.className = 'card-cta';
  cta.textContent = descriptor.cta;

  card.appendChild(icon);
  card.appendChild(title);
  card.appendChild(description);
  card.appendChild(duration);
  card.appendChild(cta);

  // Feature: interview-ai-ui-redesign, Requirements 3.6, 3.7, 4.4, 4.5
  cta.addEventListener('click', () => {
    if (descriptor.isCustom) {
      // Task 7.2 — custom card inline input flow (Req 3.7, 4.4)
      // Only insert the inline input area once
      if (card.querySelector('.custom-input-area')) return;

      const inputArea = document.createElement('div');
      inputArea.className = 'custom-input-area';

      const roleInput = document.createElement('input');
      roleInput.type = 'text';
      roleInput.className = 'custom-role-input';
      roleInput.placeholder = 'e.g. Software Engineer at a startup';
      roleInput.setAttribute('aria-label', 'Describe your target role');

      const confirmBtn = document.createElement('button');
      confirmBtn.className = 'custom-confirm-btn';
      confirmBtn.textContent = 'Start Interview →';

      const errorLabel = document.createElement('span');
      errorLabel.className = 'custom-input-error';
      errorLabel.setAttribute('role', 'alert');
      errorLabel.setAttribute('aria-live', 'polite');

      inputArea.appendChild(roleInput);
      inputArea.appendChild(confirmBtn);
      inputArea.appendChild(errorLabel);

      // Insert below .card-description
      const descriptionEl = card.querySelector('.card-description');
      descriptionEl.insertAdjacentElement('afterend', inputArea);

      roleInput.focus();

      function handleConfirm() {
        const roleText = roleInput.value.trim();
        if (!roleText) {
          errorLabel.textContent = 'Please describe your target role.';
          roleInput.focus();
          return;
        }
        // Clear any previous error
        errorLabel.textContent = '';
        // Set custom prompt at runtime (Req 4.4 — no hard-coded prompt in main.js)
        interviewPrompts.custom = roleText;
        document.getElementById('systemInstructions').value = interviewPrompts.custom;
        showScreen(Screen.CONNECTING);
        // Feature: interview-ai-ui-redesign, Requirements 3.8 — connection failure handling
        (async () => {
          try {
            await connectBtn.onclick();
          } catch (err) {
            console.error('Connection failed:', err);
            showScreen(Screen.SELECTION);
            const selectionScreen = document.getElementById('selection-screen');
            if (selectionScreen) {
              const errEl = document.createElement('div');
              errEl.className = 'connection-error';
              errEl.textContent = 'Connection failed: ' + (err.message || 'Unknown error');
              selectionScreen.appendChild(errEl);
              setTimeout(() => errEl.remove(), 5000);
            }
          }
        })();
      }

      confirmBtn.addEventListener('click', handleConfirm);
      roleInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') handleConfirm();
      });

      return;
    }

    const prompt = interviewPrompts[descriptor.id];
    document.getElementById('systemInstructions').value = prompt;
    showScreen(Screen.CONNECTING);
    // Feature: interview-ai-ui-redesign, Requirements 3.8 — connection failure handling
    (async () => {
      try {
        await connectBtn.onclick();
      } catch (err) {
        console.error('Connection failed:', err);
        showScreen(Screen.SELECTION);
        const selectionScreen = document.getElementById('selection-screen');
        if (selectionScreen) {
          const errEl = document.createElement('div');
          errEl.className = 'connection-error';
          errEl.textContent = 'Connection failed: ' + (err.message || 'Unknown error');
          selectionScreen.appendChild(errEl);
          setTimeout(() => errEl.remove(), 5000);
        }
      }
    })();
  });

  return card;
}

// --- Main Application Logic ---

const statusDiv = document.getElementById("status");
const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");
const sessionEndSection = document.getElementById("session-end-section");
const restartBtn = document.getElementById("restartBtn");
const micBtn = document.getElementById("micBtn");
const cameraBtn = document.getElementById("cameraBtn");
const screenBtn = document.getElementById("screenBtn");
const disconnectBtn = document.getElementById("disconnectBtn");
const textInput = document.getElementById("textInput");
const sendBtn = document.getElementById("sendBtn");
const videoPreview = document.getElementById("video-preview");
const videoPlaceholder = document.getElementById("video-placeholder");
const connectBtn = document.getElementById("connectBtn");
const chatLog = document.getElementById("chat-log");

let currentGeminiMessageDiv = null;
let currentUserMessageDiv = null;

// --- Pure utility functions ---

// Feature: interview-ai-ui-redesign, Property 7: Timer formatter produces valid MM:SS output
function formatTimer(totalSeconds) {
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

// Feature: interview-ai-ui-redesign, Property 8: Progress bar width is a monotonically correct percentage
function progressBarWidth(currentQuestion) {
  return `${((currentQuestion - 1) / 10) * 100}%`;
}

// Feature: interview-ai-ui-redesign, Task 8.1: Add chat bubble rendering function
// Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7
/**
 * Creates and appends a chat bubble or status chip to the transcript panel.
 * @param {string} text - The message text
 * @param {string} type - One of 'user', 'ai', or 'status'
 * @returns {HTMLElement} The created element
 */
function addChatBubble(text, type) {
  const transcriptPanel = document.getElementById('transcript-panel');
  
  let element;
  
  if (type === 'status') {
    // Create status chip (Req 7.4, 7.5)
    element = document.createElement('div');
    element.className = 'status-chip';
    element.textContent = text;
  } else {
    // Create bubble for 'user' or 'ai' (Req 7.2, 7.3, 7.5, 7.7)
    element = document.createElement('div');
    element.className = `bubble bubble--${type}`;
    element.textContent = text;
    
    // Add timestamp for user/ai bubbles (Req 7.7)
    const timestamp = document.createElement('span');
    timestamp.className = 'bubble__timestamp';
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    timestamp.textContent = `${hh}:${mm}`;
    element.appendChild(timestamp);
  }
  
  if (transcriptPanel) {
    transcriptPanel.appendChild(element);
    // Scroll to bottom (Req 7.6)
    transcriptPanel.scrollTop = transcriptPanel.scrollHeight;
  }
  
  return element;
}

// --- Session State ---
// Feature: interview-ai-ui-redesign, Requirements 8.1, 8.2, 8.3, 8.4, 8.5, 8.6
const sessionState = {
  activeInterviewType: null,  // string key from interviewPrompts
  currentQuestion: 1,          // 1–10
  sessionSeconds: 0,           // elapsed seconds
  timerInterval: null,         // setInterval handle
  isAiSpeaking: false,         // drives mic button animation
  lastAiTranscript: '',        // buffer for question-detection heuristic
};

/**
 * Resets sessionState to initial values, clearing the timer interval.
 */
function resetSessionState() {
  if (sessionState.timerInterval) {
    clearInterval(sessionState.timerInterval);
  }
  sessionState.activeInterviewType = null;
  sessionState.currentQuestion = 1;
  sessionState.sessionSeconds = 0;
  sessionState.timerInterval = null;
  sessionState.isAiSpeaking = false;
  sessionState.lastAiTranscript = '';
}

/**
 * Updates the question counter element and progress bar fill.
 */
function updateQuestionUI() {
  const counterEl = document.getElementById('question-counter');
  const fillEl = document.getElementById('progress-bar-fill');
  if (counterEl) {
    counterEl.textContent = `Question ${sessionState.currentQuestion} / 10`;
  }
  if (fillEl) {
    fillEl.style.width = progressBarWidth(sessionState.currentQuestion);
  }
}

// Feature: interview-ai-ui-redesign, Task 8.5: Typing indicator functions
// Requirements: 7.8
/**
 * Shows typing indicator in the transcript panel
 */
function showTypingIndicator() {
  const transcriptPanel = document.getElementById('transcript-panel');
  if (!transcriptPanel) return;
  
  // Don't create if already exists
  if (document.getElementById('typing-indicator')) return;
  
  const indicator = document.createElement('div');
  indicator.id = 'typing-indicator';
  indicator.className = 'bubble bubble--ai';
  
  // Add three animated dots
  for (let i = 0; i < 3; i++) {
    const dot = document.createElement('span');
    dot.className = 'dot';
    indicator.appendChild(dot);
  }
  
  transcriptPanel.appendChild(indicator);
  transcriptPanel.scrollTop = transcriptPanel.scrollHeight;
}

/**
 * Removes typing indicator from the transcript panel
 */
function hideTypingIndicator() {
  const indicator = document.getElementById('typing-indicator');
  if (indicator) {
    indicator.remove();
  }
}

const mediaHandler = new MediaHandler();
const geminiClient = new GeminiClient({
  onOpen: () => {
    statusDiv.textContent = "Connected";
    statusDiv.className = "status connected";
    authSection.classList.add("hidden");
    appSection.classList.remove("hidden");

    // Task 9.1: Start session timer and show session screen (Req 8.1)
    showScreen(Screen.SESSION);
    addChatBubble('── Connected ──', 'status');

    // Reset session state and initialize progress UI
    resetSessionState();
    updateQuestionUI();

    // Start timer interval — increments every 1 000 ms (Req 8.1)
    const timerEl = document.getElementById('session-timer');
    sessionState.timerInterval = setInterval(() => {
      sessionState.sessionSeconds += 1;
      if (timerEl) {
        timerEl.textContent = formatTimer(sessionState.sessionSeconds);
      }
    }, 1000);

    // Task 8.5: Show typing indicator when AI turn starts (Req 7.8)
    showTypingIndicator();

    // Send hidden instruction
    geminiClient.sendText(
      `System: Introduce yourself as a demo of the Gemini Live API.
       Suggest playing with features like the native audio for accents and multilingual support.
       Keep the intro concise and friendly.`
    );
  },
  onMessage: (event) => {
    if (typeof event.data === "string") {
      try {
        const msg = JSON.parse(event.data);
        handleJsonMessage(msg);
      } catch (e) {
        console.error("Parse error:", e);
      }
    } else {
      mediaHandler.playAudio(event.data);
    }
  },
  onClose: (e) => {
    console.log("WS Closed:", e);
    statusDiv.textContent = "Disconnected";
    statusDiv.className = "status disconnected";

    // Task 11.3: Session drop recovery — append status chip before hiding panel (Req 5.4, 5.5)
    addChatBubble('── Session ended ──', 'status');

    // Task 9.1: Stop session timer and reset sessionState (Req 8.2)
    resetSessionState();

    // Task 11.3: Return to selection screen on session drop (Req 5.4, 5.5)
    showScreen(Screen.SELECTION);

    // SCORE SCREEN HOOK — populate after session ends
    // Categories: Overall Score, Communication, Confidence,
    //             Technical Knowledge, Professionalism
    // Reveal: document.getElementById('score-screen').style.display = 'block';

    showSessionEnd();
  },
  onError: (e) => {
    console.error("WS Error:", e);
    statusDiv.textContent = "Connection Error";
    statusDiv.className = "status error";
  },
});

function handleJsonMessage(msg) {
  if (msg.type === "interrupted") {
    mediaHandler.stopAudioPlayback();
    currentGeminiMessageDiv = null;
    currentUserMessageDiv = null;
  } else if (msg.type === "turn_complete") {
    currentGeminiMessageDiv = null;
    currentUserMessageDiv = null;

    // Task 9.2: Question detection heuristic (Req 8.3, 8.4, 8.5, 8.6)
    // Check if the last completed AI transcript contains a question mark
    if (
      sessionState.lastAiTranscript &&
      sessionState.lastAiTranscript.includes('?') &&
      sessionState.currentQuestion < 10
    ) {
      sessionState.currentQuestion += 1;
      updateQuestionUI();
    }
    // Clear the buffer after processing
    sessionState.lastAiTranscript = '';
  } else if (msg.type === "user") {
    if (currentUserMessageDiv) {
      currentUserMessageDiv.textContent += msg.text;
      chatLog.scrollTop = chatLog.scrollHeight;
    } else {
      currentUserMessageDiv = appendMessage("user", msg.text);
      // Task 8.1: Render user message as bubble
      addChatBubble(msg.text, 'user');
    }
  } else if (msg.type === "gemini") {
    if (currentGeminiMessageDiv) {
      // Task 8.5: Remove typing indicator on first content chunk (Req 7.8)
      hideTypingIndicator();
      currentGeminiMessageDiv.textContent += msg.text;
      chatLog.scrollTop = chatLog.scrollHeight;
      // Task 9.2: Accumulate AI transcript for question detection
      sessionState.lastAiTranscript += msg.text;
    } else {
      // Task 8.5: Show typing indicator and then remove on first chunk
      hideTypingIndicator();
      currentGeminiMessageDiv = appendMessage("gemini", msg.text);
      // Task 8.1: Render AI message as bubble
      addChatBubble(msg.text, 'ai');
      // Task 9.2: Begin accumulating AI transcript for question detection
      sessionState.lastAiTranscript = msg.text;
    }
  }
}

function appendMessage(type, text) {
  const msgDiv = document.createElement("div");
  msgDiv.className = `message ${type}`;
  msgDiv.textContent = text;
  chatLog.appendChild(msgDiv);
  chatLog.scrollTop = chatLog.scrollHeight;
  return msgDiv;
}

// Connect Button Handler
connectBtn.onclick = async () => {
  statusDiv.textContent = "Connecting...";
  connectBtn.disabled = true;

  try {
    // Initialize audio context on user gesture
    await mediaHandler.initializeAudio();

    geminiClient.connect();
  } catch (error) {
    console.error("Connection error:", error);
    statusDiv.textContent = "Connection Failed: " + error.message;
    statusDiv.className = "status error";
    connectBtn.disabled = false;
  }
};

// UI Controls
disconnectBtn.onclick = () => {
  geminiClient.disconnect();
};

micBtn.onclick = async () => {
  if (mediaHandler.isRecording) {
    mediaHandler.stopAudio();
    micBtn.textContent = "Start Mic";
  } else {
    try {
      await mediaHandler.startAudio((data) => {
        if (geminiClient.isConnected()) {
          geminiClient.send(data);
        }
      });
      micBtn.textContent = "Stop Mic";
    } catch (e) {
      // Feature: interview-ai-ui-redesign, Requirements 6.2 — audio permission denied handling
      if (e.name === 'NotAllowedError') {
        addChatBubble('── Microphone permission denied ──', 'status');
        micBtn.className = 'mic-idle';
      } else {
        addChatBubble('── Microphone error: ' + (e.message || 'Unknown error') + ' ──', 'status');
        micBtn.className = 'mic-idle';
      }
    }
  }
};

cameraBtn.onclick = async () => {
  if (cameraBtn.textContent === "Stop Camera") {
    mediaHandler.stopVideo(videoPreview);
    cameraBtn.textContent = "Start Camera";
    screenBtn.textContent = "Share Screen";
    videoPlaceholder.classList.remove("hidden");
  } else {
    // If another stream is active (e.g. Screen), stop it first
    if (mediaHandler.videoStream) {
      mediaHandler.stopVideo(videoPreview);
      screenBtn.textContent = "Share Screen";
    }

    try {
      await mediaHandler.startVideo(videoPreview, (base64Data) => {
        if (geminiClient.isConnected()) {
          geminiClient.sendImage(base64Data);
        }
      });
      cameraBtn.textContent = "Stop Camera";
      screenBtn.textContent = "Share Screen";
      videoPlaceholder.classList.add("hidden");
    } catch (e) {
      alert("Could not access camera");
    }
  }
};

screenBtn.onclick = async () => {
  if (screenBtn.textContent === "Stop Sharing") {
    mediaHandler.stopVideo(videoPreview);
    screenBtn.textContent = "Share Screen";
    cameraBtn.textContent = "Start Camera";
    videoPlaceholder.classList.remove("hidden");
  } else {
    // If another stream is active (e.g. Camera), stop it first
    if (mediaHandler.videoStream) {
      mediaHandler.stopVideo(videoPreview);
      cameraBtn.textContent = "Start Camera";
    }

    try {
      await mediaHandler.startScreen(
        videoPreview,
        (base64Data) => {
          if (geminiClient.isConnected()) {
            geminiClient.sendImage(base64Data);
          }
        },
        () => {
          // onEnded callback (e.g. user stopped sharing from browser)
          screenBtn.textContent = "Share Screen";
          videoPlaceholder.classList.remove("hidden");
        }
      );
      screenBtn.textContent = "Stop Sharing";
      cameraBtn.textContent = "Start Camera";
      videoPlaceholder.classList.add("hidden");
    } catch (e) {
      alert("Could not share screen");
    }
  }
};

sendBtn.onclick = sendText;
textInput.onkeypress = (e) => {
  if (e.key === "Enter") sendText();
};

// Task 11.1: Developer drawer toggle (Req 9.1, 9.2)
const settingsToggle = document.getElementById('settingsToggle');
if (settingsToggle) {
  settingsToggle.addEventListener('click', () => {
    document.getElementById('developer-drawer').classList.toggle('drawer--open');
  });
}

// Task 11.2: "End Interview" button handler (Req 5.4)
const endInterviewBtn = document.getElementById('end-interview-btn');
if (endInterviewBtn) {
  endInterviewBtn.addEventListener('click', () => {
    geminiClient.disconnect();
    resetSessionState();
    showScreen(Screen.SELECTION);
  });
}

function sendText() {
  const text = textInput.value;
  if (text && geminiClient.isConnected()) {
    geminiClient.sendText(text);
    appendMessage("user", text);
    textInput.value = "";
  }
}

function resetUI() {
  authSection.classList.remove("hidden");
  appSection.classList.add("hidden");
  sessionEndSection.classList.add("hidden");

  mediaHandler.stopAudio();
  mediaHandler.stopVideo(videoPreview);
  videoPlaceholder.classList.remove("hidden");

  micBtn.textContent = "Start Mic";
  cameraBtn.textContent = "Start Camera";
  screenBtn.textContent = "Share Screen";
  chatLog.innerHTML = "";
  connectBtn.disabled = false;
}

function showSessionEnd() {
  appSection.classList.add("hidden");
  sessionEndSection.classList.remove("hidden");
  mediaHandler.stopAudio();
  mediaHandler.stopVideo(videoPreview);
}

restartBtn.onclick = () => {
  resetUI();
};

// Render interview cards into the selection screen grid on page load
document.addEventListener('DOMContentLoaded', () => {
  const cardGrid = document.getElementById('card-grid');
  if (cardGrid) {
    CARD_DESCRIPTORS.forEach(descriptor => {
      cardGrid.appendChild(renderCard(descriptor));
    });
  }
});
