// Feature: interview-ai-ui-redesign, Property 3: Every prompt contains all mandatory instruction elements

import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

// prompts.js is a plain browser script with no exports.
// We load it as text and execute it with new Function to extract interviewPrompts.
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const promptsPath = resolve(
  __dirname,
  '../gemini-live-ephemeral-tokens-websocket/frontend/prompts.js'
);
const promptsSource = readFileSync(promptsPath, 'utf8');
const interviewPrompts = new Function(`${promptsSource}\nreturn interviewPrompts;`)();

// The five non-custom interview type keys
const INTERVIEW_KEYS = ['pilot', 'cabinCrew', 'visa', 'aviationMarketing', 'aviationMaintenance'];

describe('Prompt Registry — Property 3: mandatory instruction elements', () => {
  it('every non-null prompt contains all five mandatory instruction elements', () => {
    fc.assert(
      fc.property(
        fc.constantFrom(...INTERVIEW_KEYS),
        (key) => {
          const prompt = interviewPrompts[key];

          // Prompt must be a non-empty string
          expect(prompt).toBeTruthy();
          expect(typeof prompt).toBe('string');

          // 1. Self-introduction by name
          expect(prompt).toMatch(/introduce|my name/i);

          // 2. Reference to approximately 10 questions
          expect(prompt).toMatch(/10 questions|ten questions/i);

          // 3. Ask one question at a time
          expect(prompt).toMatch(/one question at a time/i);

          // 4. Wait for user's response before continuing
          expect(prompt).toMatch(/wait|listen/i);

          // 5. Provide detailed feedback at the end
          expect(prompt).toMatch(/feedback/i);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('interviewPrompts has exactly the six required keys including custom: null', () => {
    const keys = Object.keys(interviewPrompts);
    expect(keys).toHaveLength(6);
    expect(keys).toContain('pilot');
    expect(keys).toContain('cabinCrew');
    expect(keys).toContain('visa');
    expect(keys).toContain('aviationMarketing');
    expect(keys).toContain('aviationMaintenance');
    expect(keys).toContain('custom');
    expect(interviewPrompts.custom).toBeNull();
  });
});
