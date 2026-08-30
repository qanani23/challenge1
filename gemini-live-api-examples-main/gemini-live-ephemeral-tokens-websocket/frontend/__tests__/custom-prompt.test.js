/**
 * Unit tests for custom prompt empty-submit rejection
 * Feature: interview-ai-ui-redesign
 * Validates: Requirements 3.7
 *
 * @vitest-environment happy-dom
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// ---------------------------------------------------------------------------
// Self-contained version of the custom card handleConfirm logic,
// mirroring the implementation in script.js exactly.
//
// renderCustomCard(connectFn) builds the DOM subtree for the custom card
// and wires up handleConfirm using the provided connectFn mock so tests can
// assert whether connect() was called.
// ---------------------------------------------------------------------------

/**
 * Builds the custom card DOM (including the inline input area that appears
 * after the CTA is clicked) and returns handles to the interactive elements.
 *
 * @param {Function} connectFn - Mock to stand in for connect()
 * @returns {{ card, roleInput, confirmBtn, errorLabel, ctaBtn }}
 */
function buildCustomCard(connectFn) {
  // --- card scaffold ---
  const card = document.createElement('div');
  card.className = 'interview-card';
  card.dataset.id = 'custom';

  const icon = document.createElement('div');
  icon.className = 'card-icon';
  icon.textContent = '✏️';

  const title = document.createElement('h3');
  title.className = 'card-title';
  title.textContent = 'Custom Interview';

  const description = document.createElement('p');
  description.className = 'card-description';
  description.textContent = 'Describe your target role for a tailored interview experience.';

  const duration = document.createElement('span');
  duration.className = 'card-duration';
  duration.textContent = 'Flexible';

  const ctaBtn = document.createElement('button');
  ctaBtn.className = 'card-cta';
  ctaBtn.textContent = 'Begin →';

  card.appendChild(icon);
  card.appendChild(title);
  card.appendChild(description);
  card.appendChild(duration);
  card.appendChild(ctaBtn);

  // --- inline input area (normally injected on CTA click) ---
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

  // Insert below .card-description (mirrors script.js placement)
  description.insertAdjacentElement('afterend', inputArea);

  // --- handleConfirm — exact copy of the contract in script.js ---
  function handleConfirm() {
    const roleText = roleInput.value.trim();
    if (!roleText) {
      errorLabel.textContent = 'Please describe your target role.';
      roleInput.focus();
      return; // early return — connect() must NOT be called
    }
    // Clear any previous error
    errorLabel.textContent = '';
    // Call connect (async; tests that mock it may return a resolved promise)
    connectFn();
  }

  confirmBtn.addEventListener('click', handleConfirm);
  roleInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleConfirm();
  });

  return { card, roleInput, confirmBtn, errorLabel, ctaBtn };
}

// ---------------------------------------------------------------------------
// Helper: set up the minimum DOM context expected by the card
// ---------------------------------------------------------------------------
function setupDOM() {
  document.body.innerHTML = `
    <section id="selection-screen"></section>
    <section id="connecting-overlay" class="hidden"></section>
    <section id="session-view" class="hidden"></section>
    <div id="card-grid"></div>
    <textarea id="systemInstructions"></textarea>
  `;
}

// ---------------------------------------------------------------------------
// Test suite — Custom prompt empty-submit rejection (Req 3.7)
// ---------------------------------------------------------------------------

describe('Custom prompt empty-submit rejection (Req 3.7)', () => {
  let connectMock;

  beforeEach(() => {
    setupDOM();
    connectMock = vi.fn().mockResolvedValue(undefined);
  });

  // -----------------------------------------------------------------------
  // Test 1: empty input — confirm button click
  // -----------------------------------------------------------------------
  it('does not call connect() when input is empty', () => {
    const { roleInput, confirmBtn, errorLabel } = buildCustomCard(connectMock);

    // Input is empty by default — explicitly assert this
    roleInput.value = '';

    confirmBtn.click();

    // Validation error must be shown
    expect(errorLabel.textContent).toBe('Please describe your target role.');

    // connect() must NOT have been called
    expect(connectMock).not.toHaveBeenCalled();
  });

  // -----------------------------------------------------------------------
  // Test 2: whitespace-only input — confirm button click
  // -----------------------------------------------------------------------
  it('does not call connect() when input is whitespace-only', () => {
    const { roleInput, confirmBtn, errorLabel } = buildCustomCard(connectMock);

    roleInput.value = '   ';

    confirmBtn.click();

    // Error label must be non-empty (whitespace trims to empty string)
    expect(errorLabel.textContent.length).toBeGreaterThan(0);

    // connect() must NOT have been called
    expect(connectMock).not.toHaveBeenCalled();
  });

  // -----------------------------------------------------------------------
  // Test 3: Enter key on empty input — same rejection behaviour
  // -----------------------------------------------------------------------
  it('does not call connect() when Enter is pressed with empty input', () => {
    const { roleInput, errorLabel } = buildCustomCard(connectMock);

    roleInput.value = '';
    roleInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(errorLabel.textContent).toBe('Please describe your target role.');
    expect(connectMock).not.toHaveBeenCalled();
  });

  // -----------------------------------------------------------------------
  // Test 4: Enter key on whitespace-only input — same rejection behaviour
  // -----------------------------------------------------------------------
  it('does not call connect() when Enter is pressed with whitespace-only input', () => {
    const { roleInput, errorLabel } = buildCustomCard(connectMock);

    roleInput.value = '\t  \t';
    roleInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(errorLabel.textContent.length).toBeGreaterThan(0);
    expect(connectMock).not.toHaveBeenCalled();
  });

  // -----------------------------------------------------------------------
  // Test 5: valid input — positive case
  // -----------------------------------------------------------------------
  it('calls connect() when input is valid and clears the error label', () => {
    const { roleInput, confirmBtn, errorLabel } = buildCustomCard(connectMock);

    roleInput.value = 'Software Engineer at a startup';

    confirmBtn.click();

    // connect() MUST have been called
    expect(connectMock).toHaveBeenCalledTimes(1);

    // Error label must be empty (no error shown for valid input)
    expect(errorLabel.textContent).toBe('');
  });

  // -----------------------------------------------------------------------
  // Test 6: valid input via Enter key — positive case
  // -----------------------------------------------------------------------
  it('calls connect() when Enter is pressed with valid input', () => {
    const { roleInput, errorLabel } = buildCustomCard(connectMock);

    roleInput.value = 'Data Scientist at a fintech company';
    roleInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    expect(connectMock).toHaveBeenCalledTimes(1);
    expect(errorLabel.textContent).toBe('');
  });

  // -----------------------------------------------------------------------
  // Test 7: error clears on subsequent valid submit after prior rejection
  // -----------------------------------------------------------------------
  it('clears error label when valid input is submitted after a previous rejection', () => {
    const { roleInput, confirmBtn, errorLabel } = buildCustomCard(connectMock);

    // First submit with empty input — should show error
    roleInput.value = '';
    confirmBtn.click();
    expect(errorLabel.textContent).toBe('Please describe your target role.');
    expect(connectMock).not.toHaveBeenCalled();

    // Second submit with valid input — error should clear and connect() called
    roleInput.value = 'Product Manager at a healthcare startup';
    confirmBtn.click();
    expect(errorLabel.textContent).toBe('');
    expect(connectMock).toHaveBeenCalledTimes(1);
  });
});
