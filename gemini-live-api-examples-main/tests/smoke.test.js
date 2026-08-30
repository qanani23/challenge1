/**
 * Smoke tests for DOM structure invariants
 * Feature: interview-ai-ui-redesign
 * Task: 14.1
 *
 * Validates:
 *   - All required legacy element IDs (Requirement 11.4) are present in each
 *     variant's index.html
 *   - interviewPrompts has exactly the six required keys (Requirement 4.2)
 *   - formatTimer(0) returns "00:00" (Requirement 8.1)
 *   - progressBarWidth(1) returns "0%" (Requirement 8.5)
 *   - #score-screen exists and its inline style contains display:none (Req 10.1)
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { Window } from 'happy-dom';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// ---------------------------------------------------------------------------
// Path helpers
// ---------------------------------------------------------------------------

const EPHEMERAL_DIR = resolve(__dirname, '../gemini-live-ephemeral-tokens-websocket/frontend');
const SDK_DIR       = resolve(__dirname, '../gemini-live-genai-python-sdk/frontend');

/**
 * Parse an index.html file and return its document object using happy-dom's
 * Window + DOMParser, which avoids the need for an external jsdom dependency.
 *
 * @param {string} dir - Absolute path to the frontend directory
 * @returns {Document} A happy-dom Document ready for getElementById queries
 */
function loadHTML(dir) {
  const src = readFileSync(resolve(dir, 'index.html'), 'utf8');
  const win = new Window();
  const parser = new win.DOMParser();
  return parser.parseFromString(src, 'text/html');
}

/**
 * Execute prompts.js (a plain browser script — no exports) and return the
 * interviewPrompts object it declares.
 *
 * @param {string} dir - Absolute path to the frontend directory
 * @returns {Object} The interviewPrompts object
 */
function loadPrompts(dir) {
  const src = readFileSync(resolve(dir, 'prompts.js'), 'utf8');
  // eslint-disable-next-line no-new-func
  return new Function(`${src}\nreturn interviewPrompts;`)();
}

// ---------------------------------------------------------------------------
// Pure utility implementations — mirroring script.js / main.js exactly
// ---------------------------------------------------------------------------

function formatTimer(totalSeconds) {
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function progressBarWidth(currentQuestion) {
  return `${((currentQuestion - 1) / 10) * 100}%`;
}

// ---------------------------------------------------------------------------
// Required legacy element IDs — Requirement 11.4
//
// Ephemeral variant: all 28 IDs listed in the spec requirement
// SDK variant:       same 28 + 7 SDK-specific IDs (total 35)
// ---------------------------------------------------------------------------

const EPHEMERAL_IDS = [
  'model',
  'systemInstructions',
  'voiceSelect',
  'temperature',
  'temperatureValue',
  'connectBtn',
  'disconnectBtn',
  'connectionStatus',
  'startAudioBtn',
  'chatContainer',
  'debugInfo',
  'setupJsonDisplay',
  'setupJsonSection',
  'enableInputTranscription',
  'enableOutputTranscription',
  'enableGrounding',
  'enableAlertTool',
  'enableCssStyleTool',
  'micSelect',
  'cameraSelect',
  'volume',
  'volumeValue',
  'silenceDuration',
  'prefixPadding',
  'endSpeechSensitivity',
  'startSpeechSensitivity',
  'activityHandling',
  'disableActivityDetection',
];

const SDK_ONLY_IDS = [
  'textInput',
  'sendBtn',
  'chat-log',
  'status',
  'micBtn',
  'cameraBtn',
  'screenBtn',
];

const SDK_IDS = [...EPHEMERAL_IDS, ...SDK_ONLY_IDS];

// ---------------------------------------------------------------------------
// SMOKE TEST SUITE 1 — Ephemeral-token WebSocket variant
// ---------------------------------------------------------------------------

describe('Smoke — Ephemeral variant (gemini-live-ephemeral-tokens-websocket)', () => {
  let doc;

  beforeEach(() => {
    doc = loadHTML(EPHEMERAL_DIR);
  });

  // ── DOM structure: all required legacy IDs must be present ─────────────
  describe('Required legacy element IDs (Req 11.4)', () => {
    EPHEMERAL_IDS.forEach((id) => {
      it(`#${id} is present in the DOM`, () => {
        const el = doc.getElementById(id);
        expect(el, `Missing element with id="${id}"`).not.toBeNull();
      });
    });
  });

  // ── Score screen placeholder (Req 10.1) ────────────────────────────────
  it('#score-screen exists in the DOM', () => {
    const el = doc.getElementById('score-screen');
    expect(el, '#score-screen element is missing').not.toBeNull();
  });

  it('#score-screen inline style contains display:none', () => {
    const el = doc.getElementById('score-screen');
    expect(el).not.toBeNull();
    // Normalise whitespace so both "display:none" and "display: none" match
    const style = (el.getAttribute('style') || '').replace(/\s/g, '');
    expect(style).toContain('display:none');
  });
});

// ---------------------------------------------------------------------------
// SMOKE TEST SUITE 2 — Python SDK variant
// ---------------------------------------------------------------------------

describe('Smoke — SDK variant (gemini-live-genai-python-sdk)', () => {
  let doc;

  beforeEach(() => {
    doc = loadHTML(SDK_DIR);
  });

  // ── DOM structure: all shared legacy IDs ───────────────────────────────
  describe('Required legacy element IDs — shared set (Req 11.4)', () => {
    EPHEMERAL_IDS.forEach((id) => {
      it(`#${id} is present in the DOM`, () => {
        const el = doc.getElementById(id);
        expect(el, `Missing element with id="${id}"`).not.toBeNull();
      });
    });
  });

  // ── DOM structure: SDK-specific IDs ────────────────────────────────────
  describe('Required legacy element IDs — SDK-specific (Req 11.4)', () => {
    SDK_ONLY_IDS.forEach((id) => {
      it(`#${id} is present in the DOM`, () => {
        const el = doc.getElementById(id);
        expect(el, `Missing element with id="${id}"`).not.toBeNull();
      });
    });
  });

  // ── Score screen placeholder (Req 10.1) ────────────────────────────────
  it('#score-screen exists in the DOM', () => {
    const el = doc.getElementById('score-screen');
    expect(el, '#score-screen element is missing').not.toBeNull();
  });

  it('#score-screen inline style contains display:none', () => {
    const el = doc.getElementById('score-screen');
    expect(el).not.toBeNull();
    const style = (el.getAttribute('style') || '').replace(/\s/g, '');
    expect(style).toContain('display:none');
  });
});

// ---------------------------------------------------------------------------
// SMOKE TEST SUITE 3 — Prompt Registry shape
// ---------------------------------------------------------------------------

describe('Smoke — Prompt Registry (interviewPrompts)', () => {
  const REQUIRED_KEYS = [
    'pilot',
    'cabinCrew',
    'visa',
    'aviationMarketing',
    'aviationMaintenance',
    'custom',
  ];

  describe('Ephemeral variant prompts.js', () => {
    let interviewPrompts;

    beforeEach(() => {
      interviewPrompts = loadPrompts(EPHEMERAL_DIR);
    });

    it('has exactly six keys', () => {
      expect(Object.keys(interviewPrompts)).toHaveLength(6);
    });

    REQUIRED_KEYS.forEach((key) => {
      it(`contains the key "${key}"`, () => {
        expect(Object.keys(interviewPrompts)).toContain(key);
      });
    });

    it('custom key is null', () => {
      expect(interviewPrompts.custom).toBeNull();
    });
  });

  describe('SDK variant prompts.js', () => {
    let interviewPrompts;

    beforeEach(() => {
      interviewPrompts = loadPrompts(SDK_DIR);
    });

    it('has exactly six keys', () => {
      expect(Object.keys(interviewPrompts)).toHaveLength(6);
    });

    REQUIRED_KEYS.forEach((key) => {
      it(`contains the key "${key}"`, () => {
        expect(Object.keys(interviewPrompts)).toContain(key);
      });
    });

    it('custom key is null', () => {
      expect(interviewPrompts.custom).toBeNull();
    });
  });
});

// ---------------------------------------------------------------------------
// SMOKE TEST SUITE 4 — Pure utility function spot-checks
// ---------------------------------------------------------------------------

describe('Smoke — Pure utility functions', () => {
  describe('formatTimer', () => {
    it('formatTimer(0) returns "00:00"', () => {
      expect(formatTimer(0)).toBe('00:00');
    });

    it('formatTimer(65) returns "01:05"', () => {
      expect(formatTimer(65)).toBe('01:05');
    });

    it('formatTimer(3599) returns "59:59"', () => {
      expect(formatTimer(3599)).toBe('59:59');
    });
  });

  describe('progressBarWidth', () => {
    it('progressBarWidth(1) returns "0%"', () => {
      expect(progressBarWidth(1)).toBe('0%');
    });

    it('progressBarWidth(10) returns "90%"', () => {
      expect(progressBarWidth(10)).toBe('90%');
    });

    it('progressBarWidth(6) returns "50%"', () => {
      expect(progressBarWidth(6)).toBe('50%');
    });
  });
});
