/**
 * AI Form Filler — Custom Tools
 * These tools allow Gemini to fill form fields and submit the form
 * via function calling during a voice conversation.
 * 
 * Tools now read field config dynamically from window.getFormFieldsConfig()
 * so they work with any fields configured in the Admin panel.
 */

/**
 * FillFormFieldTool — Fills a specific form field with a value.
 * Gemini calls this after confirming a user's answer.
 */
class FillFormFieldTool extends FunctionCallDefinition {
  constructor() {
    // Build the enum dynamically from current config
    const fields = window.getFormFieldsConfig ? window.getFormFieldsConfig() : [];
    const fieldNames = fields.map(f => f.id);

    super(
      "fill_form_field",
      "Fills a specific field in the registration form with the provided value. Call this after hearing the user's answer to each question.",
      {
        type: "object",
        properties: {
          field_name: {
            type: "string",
            description: "The form field to fill. Must be one of the configured field IDs: " + fieldNames.join(', '),
            enum: fieldNames
          },
          value: {
            type: "string",
            description: "The value to fill in the field. For date fields use YYYY-MM-DD format. For select fields use one of the allowed options exactly."
          }
        }
      },
      ["field_name", "value"]
    );
  }

  functionToCall(parameters) {
    const { field_name, value } = parameters;
    
    // Find the element — all field inputs use the ID pattern: field_{field_name}
    const elementId = `field_${field_name}`;
    const element = document.getElementById(elementId);

    if (!element) {
      console.error(`Element not found: ${elementId}`);
      return { success: false, error: `Element not found: ${elementId}` };
    }

    // Set the value
    element.value = value;

    // Trigger change event so any listeners fire
    element.dispatchEvent(new Event('change', { bubbles: true }));
    element.dispatchEvent(new Event('input', { bubbles: true }));

    // Add the filled animation class
    const formGroup = element.closest('.form-group');
    if (formGroup) {
      formGroup.classList.add('filled');
      formGroup.classList.add('just-filled');
      // Remove the animation class after it plays
      setTimeout(() => {
        formGroup.classList.remove('just-filled');
      }, 1500);
    }

    // Update form progress
    if (typeof updateFormProgress === 'function') {
      updateFormProgress();
    }

    // Scroll the form panel to show the just-filled field
    if (formGroup) {
      formGroup.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    console.log(`\uD83D\uDCDD Form field filled: ${field_name} = ${value}`);
    return { success: true, field: field_name, value: value };
  }
}

/**
 * SubmitFormTool — Marks the form as complete.
 * Gemini calls this after all fields have been filled.
 */
class SubmitFormTool extends FunctionCallDefinition {
  constructor() {
    super(
      "submit_form",
      "Marks the form as complete and submitted. Call this only after ALL form fields have been filled and confirmed with the user.",
      {
        type: "object",
        properties: {}
      },
      []
    );
  }

  functionToCall(parameters) {
    const form = document.getElementById('registration-form');
    if (form) form.classList.add('form-submitted');

    const successOverlay = document.getElementById('form-success');
    if (successOverlay) successOverlay.classList.add('visible');

    const progressFill = document.getElementById('form-progress-fill');
    if (progressFill) progressFill.style.width = '100%';
    const progressText = document.getElementById('form-progress-text');
    if (progressText) progressText.textContent = 'Complete!';

    console.log("\u2705 Form submitted successfully!");
    return { success: true, message: "Form submitted successfully" };
  }
}

console.log("loaded tools.js (form filler - dynamic)");
