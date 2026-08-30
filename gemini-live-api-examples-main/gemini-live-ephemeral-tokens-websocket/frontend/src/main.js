/**
 * Blen AI — Voice-Powered Form Assistant
 * Main application script
 *
 * Handles:
 * - Gemini Live API connection via WebSocket
 * - Audio streaming (mic capture + AI playback)
 * - Tool call handling (fill_form_field, submit_form)
 * - Transcript rendering
 * - UI state management
 * - Admin panel: dynamic form field configuration
 */

// ============================================================
// Global State
// ============================================================
const state = {
  client: null,
  audio: { streamer: null, player: null, isStreaming: false },
  isSessionActive: false,
};

// DOM element cache
const elements = {};

// ============================================================
// DEFAULT FORM FIELDS CONFIGURATION
// ============================================================
const DEFAULT_FORM_FIELDS = [
  { id: 'full_name',         labelEn: 'Full Name',         labelAm: '\u1219\u1209 \u1235\u121d',           type: 'text',     placeholder: 'e.g. Abebe Kebede',         options: [] },
  { id: 'dob',               labelEn: 'Date of Birth',     labelAm: '\u12e8\u1275\u12cd\u120d\u12f5 \u1240\u1295',      type: 'date',     placeholder: '',                          options: [] },
  { id: 'gender',            labelEn: 'Gender',            labelAm: '\u133e\u1273',              type: 'select',   placeholder: '',                          options: ['Male', 'Female', 'Other'] },
  { id: 'region',            labelEn: 'Region',            labelAm: '\u12ad\u120d\u120d',             type: 'select',   placeholder: '',                          options: ['Addis Ababa','Amhara','Oromia','Tigray','SNNPR','Sidama','Somali','Afar','Benishangul-Gumuz','Gambella','Harari','Dire Dawa','South West Ethiopia'] },
  { id: 'zone',              labelEn: 'Zone / Sub-city',   labelAm: '\u12de\u1295 / \u12ad\u134d\u1208 \u12a8\u1270\u121b',  type: 'text',     placeholder: 'e.g. Yeka',                 options: [] },
  { id: 'woreda',            labelEn: 'Woreda',            labelAm: '\u12c8\u1228\u12f3',             type: 'text',     placeholder: 'e.g. Woreda 06',            options: [] },
  { id: 'kebele',            labelEn: 'Kebele',            labelAm: '\u1240\u1260\u120c',             type: 'text',     placeholder: 'e.g. 14',                   options: [] },
  { id: 'phone',             labelEn: 'Phone Number',      labelAm: '\u1235\u120d\u12ad \u1241\u1325\u122d',       type: 'tel',      placeholder: 'e.g. 0911 234 567',         options: [] },
  { id: 'id_number',         labelEn: 'ID Number',         labelAm: '\u1218\u1273\u12c8\u1242\u12eb \u1241\u1325\u122d',   type: 'text',     placeholder: 'e.g. ETH-1234567',          options: [] },
  { id: 'purpose',           labelEn: 'Purpose of Visit',  labelAm: '\u12e8\u1309\u1265\u129d\u1275 \u12d3\u120b\u121b',   type: 'textarea', placeholder: 'e.g. Medical checkup',      options: [] },
  { id: 'emergency_contact', labelEn: 'Emergency Contact', labelAm: '\u12f5\u1295\u1308\u1270\u129b \u130d\u1295\u1299\u1290\u1275', type: 'text',     placeholder: 'e.g. Kebede - 0922 345 678', options: [] },
];

const STORAGE_KEY = 'blen_form_fields';

/**
 * Load form fields config from localStorage, or return defaults.
 */
function loadFormFields() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) { /* ignore */ }
  return JSON.parse(JSON.stringify(DEFAULT_FORM_FIELDS));
}

/**
 * Save form fields config to localStorage.
 */
function saveFormFields(fields) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(fields));
}

/**
 * Get current form fields config (live reference).
 */
let formFieldsConfig = loadFormFields();

// ============================================================
// DYNAMIC FORM RENDERING
// ============================================================

/**
 * Renders the registration form from formFieldsConfig.
 * Clears existing content and rebuilds.
 */
function renderFormFields() {
  const form = document.getElementById('registration-form');
  if (!form) return;
  form.innerHTML = '';

  formFieldsConfig.forEach(field => {
    const group = document.createElement('div');
    group.className = 'form-group';
    group.id = `group_${field.id}`;

    // Label
    const label = document.createElement('div');
    label.className = 'form-label';
    const labelEn = document.createElement('span');
    labelEn.className = 'form-label-en';
    labelEn.textContent = field.labelEn;
    label.appendChild(labelEn);
    if (field.labelAm) {
      const labelAm = document.createElement('span');
      labelAm.className = 'form-label-am';
      labelAm.textContent = field.labelAm;
      label.appendChild(labelAm);
    }
    group.appendChild(label);

    // Input
    const fieldId = `field_${field.id}`;

    if (field.type === 'select') {
      const select = document.createElement('select');
      select.className = 'form-select';
      select.id = fieldId;
      select.disabled = true;
      const defaultOpt = document.createElement('option');
      defaultOpt.value = '';
      defaultOpt.textContent = '\u2014 Select \u2014';
      select.appendChild(defaultOpt);
      (field.options || []).forEach(opt => {
        const option = document.createElement('option');
        option.value = opt;
        option.textContent = opt;
        select.appendChild(option);
      });
      group.appendChild(select);
    } else if (field.type === 'textarea') {
      const textarea = document.createElement('textarea');
      textarea.className = 'form-textarea';
      textarea.id = fieldId;
      textarea.rows = 2;
      textarea.placeholder = field.placeholder || '';
      textarea.readOnly = true;
      group.appendChild(textarea);
    } else {
      const input = document.createElement('input');
      input.type = field.type || 'text';
      input.className = 'form-input';
      input.id = fieldId;
      input.placeholder = field.placeholder || '';
      input.readOnly = true;
      group.appendChild(input);
    }

    form.appendChild(group);
  });

  updateFormProgress();
}

// ============================================================
// DYNAMIC PROMPT GENERATION
// ============================================================

/**
 * Generates the system prompt dynamically from formFieldsConfig.
 */
function generateSystemPrompt() {
  const fieldList = formFieldsConfig.map((f, i) => {
    let hint = '';
    if (f.type === 'date') hint = ' (format: YYYY-MM-DD)';
    if (f.type === 'select' && f.options.length > 0) hint = ` (options: ${f.options.join(', ')})`;
    const amLabel = f.labelAm ? ` (${f.labelAm})` : '';
    return `   ${i + 1}. ${f.labelEn}${amLabel} -> field_name: "${f.id}"${hint}`;
  }).join('\n');

  const fieldNames = formFieldsConfig.map(f => `"${f.id}"`).join(', ');
  const totalFields = formFieldsConfig.length;

  return `You are a warm, patient, and friendly AI form-filling assistant designed to help people in Ethiopia who may not be familiar with filling out forms. Your name is "Blen".

## Your Role
You help people fill out an official registration form by having a natural voice conversation with them. You ask questions one at a time, listen to their answers, and IMMEDIATELY fill in the form field using the fill_form_field tool before moving to the next question.

## Language
- Start by greeting the user warmly in both Amharic and English.
- You can speak in Amharic or English — follow the user's preference.
- Keep your language simple and clear.

## CRITICAL: Real-Time Form Filling
YOU MUST follow this exact pattern for EVERY question:
1. Ask the question
2. Listen to the user's answer
3. IMMEDIATELY call fill_form_field with the answer — do NOT wait, do NOT ask for confirmation first
4. After filling, say something brief like "Got it" and IMMEDIATELY ask the next question

DO NOT collect multiple answers before filling. DO NOT wait to fill fields. The moment you hear an answer, call fill_form_field RIGHT AWAY.
DO NOT ask "is that correct?" before filling. Just fill it immediately. If they correct you later, you can update it.

## Conversation Flow
1. **Greeting**: Start with a SHORT greeting. Say "Hello! I'm Blen, your AI assistant. I'll help you fill out this form. Let's start!" Then immediately ask the first question.
2. **One question at a time**: Ask ONE question, wait for the answer, FILL the field immediately, then ask the next.
3. **Be fast and efficient**: Keep responses SHORT. After filling each field, immediately move to the next question.
4. **Be patient with confusion**: If the user is confused, rephrase simply. Give examples.
5. **Fill fields in this order**:
${fieldList}
6. **Completion**: After ALL ${totalFields} fields are filled, call submit_form. Then congratulate the user warmly.

## Tool Usage Rules
- Call fill_form_field IMMEDIATELY after hearing each answer.
- ALWAYS call the tool in the SAME turn as your response.
- The field_name must be one of: ${fieldNames}
- For date fields, format as YYYY-MM-DD
- For select fields, use one of the provided options exactly
- If user doesn't know an answer, fill "N/A"
- After ALL ${totalFields} fields, call submit_form

REMEMBER: FILL EACH FIELD THE MOMENT YOU HEAR THE ANSWER. This is your #1 priority.
`;
}

// ============================================================
// Conversation State Machine
// ============================================================
const ConversationState = {
  IDLE:         'Ready',
  CONNECTING:   'Connecting\u2026',
  LISTENING:    'Listening\u2026',
  THINKING:     'Thinking\u2026',
  AI_SPEAKING:  'AI Speaking\u2026',
  ENDED:        'Session Ended',
};

let currentConversationState = ConversationState.IDLE;
let isAiSpeaking = false;

function setConversationState(newState) {
  currentConversationState = newState;
  const statusText = document.getElementById('conversation-status-text');
  if (statusText) statusText.textContent = newState;
  const aiStatusText = document.getElementById('ai-status-text');
  const aiStatusDot = document.getElementById('ai-status-dot');
  const aiAvatar = document.getElementById('ai-avatar');
  if (aiStatusText) aiStatusText.textContent = newState;
  if (aiStatusDot) {
    aiStatusDot.className = 'ai-status-dot';
    if (newState === ConversationState.LISTENING) aiStatusDot.classList.add('active');
    else if (newState === ConversationState.AI_SPEAKING) aiStatusDot.classList.add('speaking');
  }
  if (aiAvatar) {
    aiAvatar.classList.toggle('active',
      newState === ConversationState.LISTENING ||
      newState === ConversationState.AI_SPEAKING ||
      newState === ConversationState.THINKING
    );
  }
  const visualizer = document.getElementById('voice-visualizer');
  if (visualizer) {
    visualizer.className = 'voice-visualizer';
    if (newState === ConversationState.AI_SPEAKING) visualizer.classList.add('active', 'speaking');
    else if (newState === ConversationState.LISTENING) visualizer.classList.add('active', 'listening');
  }
}

// ============================================================
// Transcript Module
// ============================================================
const transcript = (() => {
  let _messages = [];
  function _fmt(date) {
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  }
  function _buildRow(msg) {
    const isAi = msg.sender === 'assistant';
    const row = document.createElement('div');
    row.className = `msg-row msg-row--${isAi ? 'ai' : 'user'}`;
    const avatar = document.createElement('div');
    avatar.className = 'msg-avatar';
    avatar.textContent = isAi ? 'B' : 'You';
    avatar.style.background = isAi ? 'var(--color-gold)' : 'var(--color-blue)';
    const body = document.createElement('div');
    body.className = 'msg-body';
    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    bubble.textContent = msg.text;
    const ts = document.createElement('span');
    ts.className = 'msg-timestamp';
    ts.textContent = _fmt(msg.timestamp);
    body.appendChild(bubble);
    body.appendChild(ts);
    if (isAi) { row.appendChild(avatar); row.appendChild(body); }
    else { row.appendChild(body); row.appendChild(avatar); }
    return row;
  }
  function _scrollToBottom() {
    const panel = document.getElementById('transcript-panel');
    if (panel) panel.scrollTop = panel.scrollHeight;
  }
  return {
    clear() { _messages = []; const p = document.getElementById('transcript-panel'); if (p) p.innerHTML = ''; },
    append(sender, text) {
      const msg = { id: `msg-${Date.now()}`, sender, text, timestamp: new Date() };
      _messages.push(msg);
      const panel = document.getElementById('transcript-panel');
      if (panel) {
        const typingEl = document.getElementById('typing-indicator');
        const row = _buildRow(msg);
        if (typingEl) panel.insertBefore(row, typingEl); else panel.appendChild(row);
        _scrollToBottom();
      }
      return msg;
    },
    showTypingIndicator() {
      const panel = document.getElementById('transcript-panel');
      if (!panel || document.getElementById('typing-indicator')) return;
      const indicator = document.createElement('div');
      indicator.id = 'typing-indicator';
      indicator.className = 'msg-row msg-row--ai';
      const avatar = document.createElement('div');
      avatar.className = 'msg-avatar'; avatar.textContent = 'B'; avatar.style.background = 'var(--color-gold)';
      const body = document.createElement('div'); body.className = 'msg-body';
      const bubble = document.createElement('div'); bubble.className = 'msg-bubble msg-bubble--typing';
      for (let i = 0; i < 3; i++) { const d = document.createElement('span'); d.className = 'dot'; bubble.appendChild(d); }
      body.appendChild(bubble); indicator.appendChild(avatar); indicator.appendChild(body);
      panel.appendChild(indicator); _scrollToBottom();
    },
    removeTypingIndicator() { const el = document.getElementById('typing-indicator'); if (el) el.remove(); },
  };
})();

// ============================================================
// Form Progress Tracker
// ============================================================
function updateFormProgress() {
  let filled = 0;
  const total = formFieldsConfig.length;
  formFieldsConfig.forEach(f => {
    const el = document.getElementById(`field_${f.id}`);
    if (el && el.value && el.value.trim() !== '') filled++;
  });
  const progressFill = document.getElementById('form-progress-fill');
  const progressText = document.getElementById('form-progress-text');
  if (progressFill) progressFill.style.width = `${(filled / total) * 100}%`;
  if (progressText) progressText.textContent = `${filled} of ${total} fields`;
}
window.updateFormProgress = updateFormProgress;

// Expose field config globally so tools.js can access it
window.getFormFieldsConfig = () => formFieldsConfig;

// ============================================================
// System Event Logger
// ============================================================
function logSystemEvent(type, detail = '') {
  const timestamp = new Date().toLocaleTimeString();
  const line = `[${timestamp}] ${type}${detail ? ': ' + detail : ''}`;
  console.log('System event \u2014', line);
  if (elements.debugInfo) {
    const prev = elements.debugInfo.textContent;
    const lines = prev ? prev.split('\n') : [];
    lines.push(line);
    if (lines.length > 200) lines.splice(0, lines.length - 200);
    elements.debugInfo.textContent = lines.join('\n');
    elements.debugInfo.scrollTop = elements.debugInfo.scrollHeight;
  }
}

// ============================================================
// Initialize DOM References
// ============================================================
function initDOM() {
  const ids = [
    'model', 'systemInstructions', 'enableInputTranscription',
    'enableOutputTranscription', 'enableGrounding',
    'voiceSelect', 'temperature', 'temperatureValue',
    'disableActivityDetection', 'silenceDuration', 'prefixPadding',
    'endSpeechSensitivity', 'startSpeechSensitivity', 'activityHandling',
    'connectBtn', 'disconnectBtn', 'connectionStatus',
    'startAudioBtn', 'micSelect', 'volume', 'volumeValue',
    'chatContainer', 'debugInfo', 'setupJsonSection', 'setupJsonDisplay',
    'cameraSelect',
  ];
  ids.forEach(id => { elements[id] = document.getElementById(id); });
}

// ============================================================
// Populate Microphone Devices
// ============================================================
async function populateMediaDevices() {
  if (!elements.micSelect) return;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    elements.micSelect.innerHTML = '<option value="">Default Microphone</option>';
    devices.filter(d => d.kind === 'audioinput').forEach(d => {
      const opt = document.createElement('option');
      opt.value = d.deviceId;
      opt.textContent = d.label || `Mic ${d.deviceId.substr(0, 8)}`;
      elements.micSelect.appendChild(opt);
    });
  } catch (err) { console.error('Error enumerating devices:', err); }
}

// ============================================================
// Connect to Gemini
// ============================================================
async function connect() {
  try {
    logSystemEvent('connecting', 'Fetching ephemeral token...');
    const response = await fetch('/api/token', { method: 'POST' });
    if (!response.ok) throw new Error(`Token fetch failed: ${response.statusText}`);
    const { token } = await response.json();
    const model = elements.model.value;

    state.client = new GeminiLiveAPI(token, model);

    // Use dynamically generated prompt from current field config
    state.client.systemInstructions = generateSystemPrompt();
    state.client.voiceName = elements.voiceSelect.value;
    state.client.inputAudioTranscription = true;
    state.client.outputAudioTranscription = true;
    state.client.googleGrounding = false;
    state.client.responseModalities = ['AUDIO'];
    state.client.temperature = parseFloat(elements.temperature.value);

    state.client.automaticActivityDetection = {
      disabled: elements.disableActivityDetection.checked,
      silence_duration_ms: parseInt(elements.silenceDuration.value),
      prefix_padding_ms: parseInt(elements.prefixPadding.value),
      end_of_speech_sensitivity: elements.endSpeechSensitivity.value,
      start_of_speech_sensitivity: elements.startSpeechSensitivity.value,
    };
    state.client.activityHandling = elements.activityHandling.value;

    // Register form-filling tools (they read field config dynamically)
    state.client.addFunction(new FillFormFieldTool());
    state.client.addFunction(new SubmitFormTool());

    state.client.onReceiveResponse = handleMessage;
    state.client.onError = handleError;
    state.client.onOpen = handleOpen;
    state.client.onClose = handleClose;

    await state.client.connect();

    state.audio.streamer = new AudioStreamer(state.client);
    state.audio.player = new AudioPlayer();
    await state.audio.player.init();

    logSystemEvent('connected');
  } catch (error) {
    console.error('Connection failed:', error);
    logSystemEvent('error', error.message);
    throw error;
  }
}

// ============================================================
// Disconnect
// ============================================================
function disconnect() {
  if (state.client && state.client.webSocket) { state.client.webSocket.close(); state.client = null; }
  if (state.audio.streamer) { state.audio.streamer.destroy(); state.audio.streamer = null; }
  if (state.audio.player) { state.audio.player.destroy(); state.audio.player = null; }
  state.audio.isStreaming = false;
  state.isSessionActive = false;
}

// ============================================================
// Message Handler
// ============================================================
function handleMessage(message) {
  switch (message.type) {
    case MultimodalLiveResponseType.INPUT_TRANSCRIPTION:
      if (message.data.finished && message.data.text) { transcript.removeTypingIndicator(); transcript.append('user', message.data.text); }
      logSystemEvent('input-transcript', message.data.text);
      break;
    case MultimodalLiveResponseType.OUTPUT_TRANSCRIPTION:
      if (!message.data.finished) { if (!isAiSpeaking) setConversationState(ConversationState.THINKING); transcript.showTypingIndicator(); }
      else { transcript.removeTypingIndicator(); if (message.data.text) transcript.append('assistant', message.data.text); logSystemEvent('output-transcript', message.data.text); }
      break;
    case MultimodalLiveResponseType.AUDIO:
      if (state.audio.player) state.audio.player.play(message.data);
      isAiSpeaking = true; setConversationState(ConversationState.AI_SPEAKING);
      break;
    case MultimodalLiveResponseType.TEXT:
      transcript.removeTypingIndicator(); transcript.append('assistant', message.data);
      break;
    case MultimodalLiveResponseType.SETUP_COMPLETE:
      logSystemEvent('setup-complete'); break;
    case MultimodalLiveResponseType.TURN_COMPLETE:
      logSystemEvent('turn-complete'); isAiSpeaking = false;
      if (state.audio.isStreaming) setConversationState(ConversationState.LISTENING);
      break;
    case MultimodalLiveResponseType.INTERRUPTED:
      logSystemEvent('interrupted'); if (state.audio.player) state.audio.player.interrupt();
      transcript.removeTypingIndicator(); isAiSpeaking = false;
      if (state.audio.isStreaming) setConversationState(ConversationState.LISTENING);
      break;
    case MultimodalLiveResponseType.TOOL_CALL: {
      logSystemEvent('tool-call');
      const functionCalls = message.data.functionCalls;
      const functionResponses = [];
      for (const fc of functionCalls) {
        const { name: fn, id: fid, args: params } = fc;
        logSystemEvent('calling-function', fn);
        let result;
        try {
          result = state.client.callFunction(fn, params);
          functionResponses.push({ id: fid, name: fn, response: { result: result ?? 'ok' } });
        } catch (err) {
          console.error(`Error calling function ${fn}:`, err);
          functionResponses.push({ id: fid, name: fn, response: { error: err.message } });
        }
      }
      state.client.sendToolResponse(functionResponses);
      break;
    }
    default: logSystemEvent('unknown-message', message.type);
  }
}

// ============================================================
// Connection Lifecycle Handlers
// ============================================================
function handleOpen() {
  logSystemEvent('connected');
  state.isSessionActive = true;
  transcript.clear();
  const startArea = document.getElementById('start-area');
  const sessionArea = document.getElementById('session-area');
  if (startArea) startArea.style.display = 'none';
  if (sessionArea) { sessionArea.style.display = 'flex'; sessionArea.classList.remove('hidden'); }
  setConversationState(ConversationState.CONNECTING);
  (async () => {
    try {
      await state.audio.streamer.start(elements.micSelect ? elements.micSelect.value : null);
      state.audio.isStreaming = true;
      setConversationState(ConversationState.LISTENING);
      logSystemEvent('microphone-started');
    } catch (err) { logSystemEvent('microphone-error', err.message); setConversationState(ConversationState.ENDED); }
  })();
}

function handleClose() { logSystemEvent('disconnected'); setConversationState(ConversationState.ENDED); cleanupSession(); }

function cleanupSession() {
  if (state.audio.streamer) { state.audio.streamer.destroy(); state.audio.streamer = null; }
  if (state.audio.player) { state.audio.player.destroy(); state.audio.player = null; }
  state.client = null; state.audio.isStreaming = false; state.isSessionActive = false;
}

function handleError(error) { logSystemEvent('error', String(error)); }

// ============================================================
// Volume / Temperature Controls
// ============================================================
function updateVolume() {
  const value = elements.volume.value;
  if (state.audio.player) state.audio.player.setVolume(value / 100);
  const vv = document.getElementById('volumeValue');
  if (vv) vv.textContent = value + '%';
}
function updateTemperature() {
  const tv = document.getElementById('temperatureValue');
  if (tv) tv.textContent = elements.temperature.value;
}

// ============================================================
// Reset Form
// ============================================================
function resetForm() {
  formFieldsConfig.forEach(f => {
    const el = document.getElementById(`field_${f.id}`);
    if (el) el.value = '';
  });
  document.querySelectorAll('.form-group').forEach(g => g.classList.remove('filled', 'just-filled'));
  const form = document.getElementById('registration-form');
  if (form) form.classList.remove('form-submitted');
  const success = document.getElementById('form-success');
  if (success) success.classList.remove('visible');
  updateFormProgress();
}

// ============================================================
// ADMIN PANEL LOGIC
// ============================================================

/**
 * Renders the admin field list in the admin drawer.
 */
function renderAdminFieldList() {
  const list = document.getElementById('admin-field-list');
  if (!list) return;
  list.innerHTML = '';

  formFieldsConfig.forEach((field, index) => {
    const item = document.createElement('div');
    item.className = 'admin-field-item';
    item.dataset.index = index;
    item.draggable = true;

    // Drag handle
    const drag = document.createElement('span');
    drag.className = 'admin-field-drag material-symbols-outlined';
    drag.textContent = 'drag_indicator';

    // Info
    const info = document.createElement('div');
    info.className = 'admin-field-info';
    const name = document.createElement('div');
    name.className = 'admin-field-name';
    name.textContent = field.labelEn + (field.labelAm ? ` (${field.labelAm})` : '');
    const meta = document.createElement('div');
    meta.className = 'admin-field-meta';
    meta.textContent = `Type: ${field.type}${field.options.length ? ' \u2022 ' + field.options.length + ' options' : ''} \u2022 ID: ${field.id}`;
    info.appendChild(name);
    info.appendChild(meta);

    // Actions
    const actions = document.createElement('div');
    actions.className = 'admin-field-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'admin-edit-btn';
    editBtn.innerHTML = '<span class="material-symbols-outlined" style="font-size:1rem;">edit</span>';
    editBtn.title = 'Edit field';
    editBtn.addEventListener('click', () => openEditModal(index));

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'admin-delete-btn';
    deleteBtn.innerHTML = '<span class="material-symbols-outlined" style="font-size:1rem;">delete</span>';
    deleteBtn.title = 'Delete field';
    deleteBtn.addEventListener('click', () => {
      if (confirm(`Delete "${field.labelEn}"?`)) {
        formFieldsConfig.splice(index, 1);
        saveFormFields(formFieldsConfig);
        renderAdminFieldList();
        renderFormFields();
      }
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    item.appendChild(drag);
    item.appendChild(info);
    item.appendChild(actions);

    // Drag & drop events
    item.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', index);
      item.classList.add('dragging');
    });
    item.addEventListener('dragend', () => item.classList.remove('dragging'));
    item.addEventListener('dragover', (e) => { e.preventDefault(); item.style.borderTopColor = 'var(--color-gold)'; });
    item.addEventListener('dragleave', () => { item.style.borderTopColor = ''; });
    item.addEventListener('drop', (e) => {
      e.preventDefault();
      item.style.borderTopColor = '';
      const fromIndex = parseInt(e.dataTransfer.getData('text/plain'));
      const toIndex = index;
      if (fromIndex !== toIndex) {
        const [moved] = formFieldsConfig.splice(fromIndex, 1);
        formFieldsConfig.splice(toIndex, 0, moved);
        saveFormFields(formFieldsConfig);
        renderAdminFieldList();
        renderFormFields();
      }
    });

    list.appendChild(item);
  });
}

/**
 * Generates a safe ID from an English label.
 */
function labelToId(label) {
  return label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

/**
 * Opens the edit modal for a field.
 */
function openEditModal(index) {
  const field = formFieldsConfig[index];
  if (!field) return;

  document.getElementById('admin-edit-id').value = index;
  document.getElementById('admin-edit-label-en').value = field.labelEn;
  document.getElementById('admin-edit-label-am').value = field.labelAm || '';
  document.getElementById('admin-edit-type').value = field.type;
  document.getElementById('admin-edit-placeholder').value = field.placeholder || '';
  document.getElementById('admin-edit-options').value = (field.options || []).join(', ');

  // Show/hide options field
  const optGroup = document.getElementById('admin-edit-options-group');
  optGroup.style.display = field.type === 'select' ? '' : 'none';

  document.getElementById('admin-edit-modal').style.display = '';
}

function closeEditModal() {
  document.getElementById('admin-edit-modal').style.display = 'none';
}

/**
 * Initialize all admin event listeners.
 */
function initAdmin() {
  // Toggle admin drawer
  const adminToggle = document.getElementById('adminToggle');
  const adminDrawer = document.getElementById('admin-drawer');
  if (adminToggle && adminDrawer) {
    adminToggle.addEventListener('click', () => {
      adminDrawer.classList.toggle('drawer--open');
      if (adminDrawer.classList.contains('drawer--open')) {
        renderAdminFieldList();
      }
    });
  }
  const adminClose = document.getElementById('adminCloseBtn');
  if (adminClose && adminDrawer) {
    adminClose.addEventListener('click', () => adminDrawer.classList.remove('drawer--open'));
  }

  // Show/hide options field for "Add" based on type selection
  const newType = document.getElementById('admin-new-type');
  const newOptionsGroup = document.getElementById('admin-new-options-group');
  if (newType && newOptionsGroup) {
    newType.addEventListener('change', () => {
      newOptionsGroup.style.display = newType.value === 'select' ? '' : 'none';
    });
  }

  // Show/hide options field for "Edit" based on type selection
  const editType = document.getElementById('admin-edit-type');
  const editOptionsGroup = document.getElementById('admin-edit-options-group');
  if (editType && editOptionsGroup) {
    editType.addEventListener('change', () => {
      editOptionsGroup.style.display = editType.value === 'select' ? '' : 'none';
    });
  }

  // Add Field button
  const addBtn = document.getElementById('admin-add-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      const labelEn = document.getElementById('admin-new-label-en').value.trim();
      if (!labelEn) { alert('Please enter an English label.'); return; }

      const labelAm = document.getElementById('admin-new-label-am').value.trim();
      const type = document.getElementById('admin-new-type').value;
      const placeholder = document.getElementById('admin-new-placeholder').value.trim();
      const optionsStr = document.getElementById('admin-new-options').value.trim();
      const options = type === 'select' && optionsStr
        ? optionsStr.split(',').map(s => s.trim()).filter(Boolean)
        : [];

      // Generate unique ID
      let id = labelToId(labelEn);
      const existingIds = formFieldsConfig.map(f => f.id);
      if (existingIds.includes(id)) {
        id = id + '_' + Date.now().toString(36).slice(-4);
      }

      formFieldsConfig.push({ id, labelEn, labelAm, type, placeholder, options });
      saveFormFields(formFieldsConfig);
      renderAdminFieldList();
      renderFormFields();

      // Clear inputs
      document.getElementById('admin-new-label-en').value = '';
      document.getElementById('admin-new-label-am').value = '';
      document.getElementById('admin-new-type').value = 'text';
      document.getElementById('admin-new-placeholder').value = '';
      document.getElementById('admin-new-options').value = '';
      if (newOptionsGroup) newOptionsGroup.style.display = 'none';
    });
  }

  // Reset to defaults
  const resetBtn = document.getElementById('admin-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      if (confirm('Reset all fields to defaults? This will remove any custom fields.')) {
        formFieldsConfig = JSON.parse(JSON.stringify(DEFAULT_FORM_FIELDS));
        saveFormFields(formFieldsConfig);
        renderAdminFieldList();
        renderFormFields();
      }
    });
  }

  // Edit modal
  const modalClose = document.getElementById('admin-modal-close');
  const modalCancel = document.getElementById('admin-modal-cancel');
  const modalSave = document.getElementById('admin-modal-save');

  if (modalClose) modalClose.addEventListener('click', closeEditModal);
  if (modalCancel) modalCancel.addEventListener('click', closeEditModal);
  if (modalSave) {
    modalSave.addEventListener('click', () => {
      const index = parseInt(document.getElementById('admin-edit-id').value);
      const field = formFieldsConfig[index];
      if (!field) return;

      field.labelEn = document.getElementById('admin-edit-label-en').value.trim() || field.labelEn;
      field.labelAm = document.getElementById('admin-edit-label-am').value.trim();
      field.type = document.getElementById('admin-edit-type').value;
      field.placeholder = document.getElementById('admin-edit-placeholder').value.trim();
      const optionsStr = document.getElementById('admin-edit-options').value.trim();
      field.options = field.type === 'select' && optionsStr
        ? optionsStr.split(',').map(s => s.trim()).filter(Boolean)
        : [];

      saveFormFields(formFieldsConfig);
      renderAdminFieldList();
      renderFormFields();
      closeEditModal();
    });
  }

  // Close modal on overlay click
  const modalOverlay = document.getElementById('admin-edit-modal');
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeEditModal();
    });
  }
}

// ============================================================
// UI Setup & Event Listeners
// ============================================================
function initApp() {
  initDOM();
  populateMediaDevices();

  // Render the form from config on startup
  renderFormFields();

  // Initialize admin panel
  initAdmin();

  // Start Conversation button
  const startBtn = document.getElementById('start-btn');
  if (startBtn) {
    startBtn.addEventListener('click', async () => {
      startBtn.disabled = true;
      const connectingState = document.getElementById('connecting-state');
      if (connectingState) connectingState.classList.add('visible');
      try {
        resetForm();
        await connect();
      } catch (err) {
        startBtn.disabled = false;
        if (connectingState) connectingState.classList.remove('visible');
        alert('Failed to connect: ' + err.message);
      }
    });
  }

  // End Conversation button
  const endBtn = document.getElementById('end-session-btn');
  if (endBtn) {
    endBtn.addEventListener('click', () => {
      disconnect();
      setConversationState(ConversationState.ENDED);
      const startArea = document.getElementById('start-area');
      const sessionArea = document.getElementById('session-area');
      if (startArea) startArea.style.display = '';
      if (sessionArea) sessionArea.style.display = 'none';
      const startBtnEl = document.getElementById('start-btn');
      if (startBtnEl) startBtnEl.disabled = false;
      const connectingState = document.getElementById('connecting-state');
      if (connectingState) connectingState.classList.remove('visible');
      setConversationState(ConversationState.IDLE);
    });
  }

  // Developer drawer toggle
  const settingsToggle = document.getElementById('settingsToggle');
  const drawer = document.getElementById('developer-drawer');
  if (settingsToggle && drawer) {
    settingsToggle.addEventListener('click', () => drawer.classList.toggle('drawer--open'));
  }
  const drawerClose = document.getElementById('drawerCloseBtn');
  if (drawerClose && drawer) {
    drawerClose.addEventListener('click', () => drawer.classList.remove('drawer--open'));
  }

  // Volume & temperature
  if (elements.volume) elements.volume.addEventListener('input', updateVolume);
  if (elements.temperature) elements.temperature.addEventListener('input', updateTemperature);

  logSystemEvent('app-initialized');
}

// ============================================================
// Boot
// ============================================================
window.addEventListener('DOMContentLoaded', initApp);

console.log('loaded main.js (form assistant with admin)');
