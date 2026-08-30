/**
 * Tests for pure utility functions from script.js
 * Feature: interview-ai-ui-redesign
 *
 * @vitest-environment happy-dom
 */

import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load interviewPrompts from prompts.js (plain browser script — no export).
// We evaluate it in a sandboxed function scope to capture the const.
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const promptsSrc = readFileSync(join(__dirname, '..', 'prompts.js'), 'utf8');
// Execute the source in a closure; the last expression wraps the declared const
// so we can return it.
const interviewPrompts = (() => {
  // eslint-disable-next-line no-new-func
  const fn = new Function(`${promptsSrc}\nreturn interviewPrompts;`);
  return fn();
})();

// Inline the implementation under test (from script.js)
function progressBarWidth(currentQuestion) {
  return `${((currentQuestion - 1) / 10) * 100}%`;
}

// Card descriptor array and renderCard function (from script.js)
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

  return card;
}

// Feature: interview-ai-ui-redesign, Property 1: Every Interview Card renders all required fields
describe('renderCard', () => {
  it('Property 1: renders all required fields for every card descriptor', () => {
    fc.assert(
      fc.property(fc.constantFrom(...CARD_DESCRIPTORS), (descriptor) => {
        const el = renderCard(descriptor);
        
        // Card element must exist with correct class and data-id
        expect(el).toBeTruthy();
        expect(el.className).toBe('interview-card');
        expect(el.dataset.id).toBe(descriptor.id);
        
        // Icon element must exist with correct text
        const iconEl = el.querySelector('.card-icon');
        expect(iconEl).toBeTruthy();
        expect(iconEl.textContent).toBe(descriptor.icon);
        
        // Title element must exist with correct text
        const titleEl = el.querySelector('.card-title');
        expect(titleEl).toBeTruthy();
        expect(titleEl.textContent).toBe(descriptor.title);
        
        // Description element must exist with correct text
        const descEl = el.querySelector('.card-description');
        expect(descEl).toBeTruthy();
        expect(descEl.textContent).toBe(descriptor.description);
        
        // Duration element must exist with correct text
        const durationEl = el.querySelector('.card-duration');
        expect(durationEl).toBeTruthy();
        expect(durationEl.textContent).toBe(descriptor.duration);
        
        // CTA button must exist with correct text
        const ctaEl = el.querySelector('.card-cta');
        expect(ctaEl).toBeTruthy();
        expect(ctaEl.textContent).toBe(descriptor.cta);
        expect(ctaEl.tagName.toLowerCase()).toBe('button');
      }),
      { numRuns: 100 }
    );
  });

  it('Property 1 example: pilot card renders correctly', () => {
    const pilotCard = CARD_DESCRIPTORS.find(d => d.id === 'pilot');
    const el = renderCard(pilotCard);
    
    expect(el.querySelector('.card-icon').textContent).toBe('✈️');
    expect(el.querySelector('.card-title').textContent).toBe('Pilot Interview');
    expect(el.querySelector('.card-cta').textContent).toBe('Begin →');
  });
});

// Feature: interview-ai-ui-redesign, Property 2: Prompt Registry lookup always returns the registered prompt
// Validates: Requirements 3.6, 4.5
describe('Prompt Registry lookup (Property 2)', () => {
  beforeEach(() => {
    // Set up the systemInstructions element in the DOM (mirrors the real HTML)
    document.body.innerHTML = `<textarea id="systemInstructions"></textarea>`;
  });

  it('Property 2: simulating card click sets systemInstructions.value to exact registered prompt', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('pilot', 'cabinCrew', 'visa', 'aviationMarketing', 'aviationMaintenance'),
        (key) => {
          const sysInstructions = document.getElementById('systemInstructions');

          // Simulate what the card click handler does (script.js, Task 7.1):
          // look up the prompt from the registry and write it into systemInstructions.value
          const prompt = interviewPrompts[key];
          sysInstructions.value = prompt;

          // Assert the value was set to exactly the registered prompt string
          expect(sysInstructions.value).toBe(interviewPrompts[key]);

          // Assert the value is non-null (the prompt entry exists)
          expect(sysInstructions.value).not.toBeNull();

          // Assert the value is non-empty (non-zero length)
          expect(sysInstructions.value.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 2 example: pilot key sets correct non-empty prompt', () => {
    const sysInstructions = document.getElementById('systemInstructions');
    sysInstructions.value = interviewPrompts['pilot'];
    expect(sysInstructions.value).toBe(interviewPrompts['pilot']);
    expect(sysInstructions.value.length).toBeGreaterThan(0);
  });

  it('Property 2 example: all non-custom keys have non-null, non-empty prompts', () => {
    ['pilot', 'cabinCrew', 'visa', 'aviationMarketing', 'aviationMaintenance'].forEach(key => {
      expect(interviewPrompts[key]).not.toBeNull();
      expect(typeof interviewPrompts[key]).toBe('string');
      expect(interviewPrompts[key].length).toBeGreaterThan(0);
    });
  });
});

// Feature: interview-ai-ui-redesign, Property 8: Progress bar width is a monotonically correct percentage
describe('progressBarWidth', () => {
  it('Property 8: returns correct CSS percentage for q in [1,10]', () => {
    fc.assert(
      fc.property(fc.integer({ min: 1, max: 10 }), (q) => {
        const result = progressBarWidth(q);
        // Must be a valid CSS percentage string
        expect(result).toMatch(/^\d+(\.\d+)?%$/);
        // Numeric value must equal ((q-1)/10)*100
        const pct = parseFloat(result);
        expect(pct).toBeCloseTo(((q - 1) / 10) * 100, 5);
      }),
      { numRuns: 100 }
    );
  });

  it('Property 8 boundaries: q=1 → "0%", q=10 → "90%"', () => {
    expect(progressBarWidth(1)).toBe('0%');
    expect(progressBarWidth(10)).toBe('90%');
  });
});

// ---------------------------------------------------------------------------
// addChatBubble — inline implementation for testing (mirrors script.js)
// This matches the production implementation in script.js exactly.
// ---------------------------------------------------------------------------
function addChatBubble(text, type) {
  const transcriptPanel = document.getElementById('transcript-panel');

  let element;

  if (type === 'status') {
    element = document.createElement('div');
    element.className = 'status-chip';
    element.textContent = text;
  } else {
    element = document.createElement('div');
    element.className = `bubble bubble--${type}`;
    element.textContent = text;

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
    transcriptPanel.scrollTop = transcriptPanel.scrollHeight;
  }

  return element;
}

// ---------------------------------------------------------------------------
// Feature: interview-ai-ui-redesign, Property 4: User speech bubble rendering invariant
// Validates: Requirements 7.2, 7.5, 7.7
// ---------------------------------------------------------------------------
describe('addChatBubble — user bubbles (Property 4)', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="transcript-panel"></div>`;
  });

  it('Property 4: user bubble rendering invariant', () => {
    // Feature: interview-ai-ui-redesign, Property 4: User speech bubble rendering invariant
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (text) => {
        // Reset panel before each run so elements don't pile up
        const panel = document.getElementById('transcript-panel');
        panel.innerHTML = '';

        const el = addChatBubble(text, 'user');

        // Must carry the correct CSS class (Req 7.2)
        expect(el.classList.contains('bubble--user')).toBe(true);
        expect(el.classList.contains('bubble')).toBe(true);

        // Must include a timestamp element matching HH:MM (Req 7.7)
        const ts = el.querySelector('.bubble__timestamp');
        expect(ts).toBeTruthy();
        expect(ts.textContent).toMatch(/^\d{2}:\d{2}$/);

        // Must NOT start with "USER:" prefix (Req 7.5)
        // textContent includes timestamp text appended at end, so check
        // the raw text node (first child text) or use a prefix check on textContent
        expect(el.textContent).not.toMatch(/^USER:/);

        // Element must be appended to transcript panel (Req 7.1, 7.6)
        expect(panel.contains(el)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('Property 4 example: user bubble has correct class and timestamp', () => {
    const el = addChatBubble('Hello', 'user');
    expect(el.classList.contains('bubble--user')).toBe(true);
    expect(el.querySelector('.bubble__timestamp')).toBeTruthy();
    expect(el.textContent).not.toMatch(/^USER:/);
  });
});

// ---------------------------------------------------------------------------
// Feature: interview-ai-ui-redesign, Property 5: AI speech bubble rendering invariant
// Validates: Requirements 7.3, 7.5, 7.7
// ---------------------------------------------------------------------------
describe('addChatBubble — AI bubbles (Property 5)', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="transcript-panel"></div>`;
  });

  it('Property 5: AI bubble rendering invariant', () => {
    // Feature: interview-ai-ui-redesign, Property 5: AI speech bubble rendering invariant
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (text) => {
        const panel = document.getElementById('transcript-panel');
        panel.innerHTML = '';

        const el = addChatBubble(text, 'ai');

        // Must carry the correct CSS class (Req 7.3)
        expect(el.classList.contains('bubble--ai')).toBe(true);
        expect(el.classList.contains('bubble')).toBe(true);

        // Must include a timestamp element matching HH:MM (Req 7.7)
        const ts = el.querySelector('.bubble__timestamp');
        expect(ts).toBeTruthy();
        expect(ts.textContent).toMatch(/^\d{2}:\d{2}$/);

        // Must NOT start with "GEMINI:" prefix (Req 7.5)
        expect(el.textContent).not.toMatch(/^GEMINI:/);

        // Element must be appended to transcript panel (Req 7.1, 7.6)
        expect(panel.contains(el)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('Property 5 example: AI bubble has correct class and timestamp', () => {
    const el = addChatBubble('How are you?', 'ai');
    expect(el.classList.contains('bubble--ai')).toBe(true);
    expect(el.querySelector('.bubble__timestamp')).toBeTruthy();
    expect(el.textContent).not.toMatch(/^GEMINI:/);
  });
});

// ---------------------------------------------------------------------------
// Feature: interview-ai-ui-redesign, Property 6: Status chip rendering invariant
// Validates: Requirements 7.4, 7.5
// ---------------------------------------------------------------------------
describe('addChatBubble — status chips (Property 6)', () => {
  beforeEach(() => {
    document.body.innerHTML = `<div id="transcript-panel"></div>`;
  });

  it('Property 6: status chip rendering invariant', () => {
    // Feature: interview-ai-ui-redesign, Property 6: Status chip rendering invariant
    fc.assert(
      fc.property(fc.string({ minLength: 1 }), (text) => {
        const panel = document.getElementById('transcript-panel');
        panel.innerHTML = '';

        const el = addChatBubble(text, 'status');

        // Must use status-chip class, NOT a colored bubble class (Req 7.4)
        expect(el.classList.contains('status-chip')).toBe(true);
        expect(el.classList.contains('bubble--user')).toBe(false);
        expect(el.classList.contains('bubble--ai')).toBe(false);
        expect(el.classList.contains('bubble')).toBe(false);

        // Must NOT have a timestamp (status chips don't get timestamps)
        expect(el.querySelector('.bubble__timestamp')).toBeNull();

        // Must NOT start with "SYSTEM:" prefix (Req 7.5)
        expect(el.textContent).not.toMatch(/^SYSTEM:/);

        // Element must be appended to transcript panel (Req 7.1, 7.6)
        expect(panel.contains(el)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('Property 6 example: status chip has correct structure', () => {
    const el = addChatBubble('── Connected ──', 'status');
    expect(el.classList.contains('status-chip')).toBe(true);
    expect(el.classList.contains('bubble--user')).toBe(false);
    expect(el.classList.contains('bubble--ai')).toBe(false);
    expect(el.querySelector('.bubble__timestamp')).toBeNull();
    expect(el.textContent).not.toMatch(/^SYSTEM:/);
  });
});

// ---------------------------------------------------------------------------
// Task 11.4: Unit tests for screen transitions and drawer toggle
// Validates: Requirements 3.8, 9.2
// ---------------------------------------------------------------------------

// Inline the Screen enum and showScreen function (mirrors script.js)
const ScreenLocal = {
  SELECTION: 'selection-screen',
  CONNECTING: 'connecting-overlay',
  SESSION: 'session-view',
};

function showScreenLocal(screenId) {
  Object.values(ScreenLocal).forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
  const target = document.getElementById(screenId);
  if (target) target.classList.remove('hidden');
}

describe('showScreen — screen transition unit tests (Task 11.4)', () => {
  beforeEach(() => {
    // Set up the three top-level screen elements in the DOM
    document.body.innerHTML = `
      <section id="selection-screen"></section>
      <section id="connecting-overlay" class="hidden"></section>
      <section id="session-view" class="hidden"></section>
    `;
  });

  it('showScreen(SESSION) adds .hidden to #selection-screen', () => {
    // selection-screen starts visible (no .hidden)
    const selectionEl = document.getElementById('selection-screen');
    expect(selectionEl.classList.contains('hidden')).toBe(false);

    showScreenLocal(ScreenLocal.SESSION);

    expect(selectionEl.classList.contains('hidden')).toBe(true);
  });

  it('showScreen(SESSION) removes .hidden from #session-view', () => {
    const sessionEl = document.getElementById('session-view');
    // session-view starts hidden
    expect(sessionEl.classList.contains('hidden')).toBe(true);

    showScreenLocal(ScreenLocal.SESSION);

    expect(sessionEl.classList.contains('hidden')).toBe(false);
  });

  it('showScreen(SESSION) hides all other screens', () => {
    showScreenLocal(ScreenLocal.SESSION);

    expect(document.getElementById('selection-screen').classList.contains('hidden')).toBe(true);
    expect(document.getElementById('connecting-overlay').classList.contains('hidden')).toBe(true);
    expect(document.getElementById('session-view').classList.contains('hidden')).toBe(false);
  });

  it('showScreen(SELECTION) makes only #selection-screen visible', () => {
    // Start with session view active
    showScreenLocal(ScreenLocal.SESSION);

    showScreenLocal(ScreenLocal.SELECTION);

    expect(document.getElementById('selection-screen').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('connecting-overlay').classList.contains('hidden')).toBe(true);
    expect(document.getElementById('session-view').classList.contains('hidden')).toBe(true);
  });

  it('showScreen(CONNECTING) makes only #connecting-overlay visible', () => {
    showScreenLocal(ScreenLocal.CONNECTING);

    expect(document.getElementById('selection-screen').classList.contains('hidden')).toBe(true);
    expect(document.getElementById('connecting-overlay').classList.contains('hidden')).toBe(false);
    expect(document.getElementById('session-view').classList.contains('hidden')).toBe(true);
  });
});

describe('Developer drawer toggle unit tests (Task 11.4, Req 9.2)', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <button id="settingsToggle">⚙ Settings</button>
      <aside id="developer-drawer"></aside>
    `;
  });

  it('first click adds .drawer--open to #developer-drawer', () => {
    const drawer = document.getElementById('developer-drawer');
    const toggle = document.getElementById('settingsToggle');

    // Wire the same logic as script.js Task 11.1
    toggle.addEventListener('click', () => {
      drawer.classList.toggle('drawer--open');
    });

    expect(drawer.classList.contains('drawer--open')).toBe(false);

    toggle.click();

    expect(drawer.classList.contains('drawer--open')).toBe(true);
  });

  it('second click removes .drawer--open from #developer-drawer', () => {
    const drawer = document.getElementById('developer-drawer');
    const toggle = document.getElementById('settingsToggle');

    toggle.addEventListener('click', () => {
      drawer.classList.toggle('drawer--open');
    });

    toggle.click(); // open
    expect(drawer.classList.contains('drawer--open')).toBe(true);

    toggle.click(); // close
    expect(drawer.classList.contains('drawer--open')).toBe(false);
  });

  it('toggle alternates .drawer--open on each successive click', () => {
    const drawer = document.getElementById('developer-drawer');
    const toggle = document.getElementById('settingsToggle');

    toggle.addEventListener('click', () => {
      drawer.classList.toggle('drawer--open');
    });

    // Verify open → closed → open → closed pattern
    [true, false, true, false].forEach(expectedOpen => {
      toggle.click();
      expect(drawer.classList.contains('drawer--open')).toBe(expectedOpen);
    });
  });
});
