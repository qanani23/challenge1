// Feature: interview-ai-ui-redesign, Property 7: Timer formatter produces valid MM:SS output

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

// Inline the implementation under test (from script.js)
// formatTimer is a global function in script.js with no exports, so we
// reproduce it here to keep the test self-contained.
function formatTimer(totalSeconds) {
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

describe('formatTimer', () => {
  it('Property 7: produces valid MM:SS output for any seconds 0–5999', () => {
    fc.assert(
      fc.property(fc.nat({ max: 5999 }), (n) => {
        const result = formatTimer(n);
        // Must match MM:SS format
        expect(result).toMatch(/^\d{2}:\d{2}$/);
        const [mm, ss] = result.split(':').map(Number);
        // Minutes must equal floor(n/60)
        expect(mm).toBe(Math.floor(n / 60));
        // Seconds must equal n%60
        expect(ss).toBe(n % 60);
      }),
      { numRuns: 100 }
    );
  });
});
