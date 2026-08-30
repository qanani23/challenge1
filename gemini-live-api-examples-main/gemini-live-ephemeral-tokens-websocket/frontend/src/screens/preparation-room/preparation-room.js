window.initPreparationRoom = function() {
  const config = pendingSessionConfig;
  if (!config || !config.descriptor) {
    // If we somehow landed here without a selected interview, go back to dashboard
    window.location.hash = '#dashboard';
    return;
  }

  const descriptor = config.descriptor;

  // Update text elements
  const titleEl = document.getElementById('prep-title');
  if (titleEl) titleEl.textContent = descriptor.title;

  const descEl = document.getElementById('prep-description');
  if (descEl) descEl.textContent = descriptor.description;

  const iconEl = document.getElementById('prep-icon');
  if (iconEl) iconEl.textContent = descriptor.icon;

  // Voice Selector Logic
  const voiceSelect = document.getElementById('prep-voice-select');
  const interviewerNameEl = document.getElementById('prep-interviewer-name');
  const avatarImg = document.getElementById('prep-avatar');

  function updateInterviewerUI(voiceName) {
    if (interviewerNameEl) interviewerNameEl.textContent = "AI Interviewer: " + voiceName;
    if (avatarImg) avatarImg.src = `https://api.dicebear.com/7.x/bottts/svg?seed=${voiceName}&backgroundColor=0090a9`;
    config.voice = voiceName;
    descriptor.voice = voiceName; // Keep descriptor in sync
  }

  if (voiceSelect) {
    // Set initial value based on the card's default voice
    const initialVoice = descriptor.voice || config.voice || 'Puck';
    voiceSelect.value = initialVoice;
    updateInterviewerUI(initialVoice);

    // Listen for changes
    voiceSelect.addEventListener('change', (e) => {
      updateInterviewerUI(e.target.value);
    });
  }

  // Bind Start button
  const startBtn = document.getElementById('start-interview-btn');
  if (startBtn) {
    startBtn.onclick = async () => {
      // Set the prompt in the hidden input for the connection logic
      const systemInstructionsEl = document.getElementById('systemInstructions');
      if (systemInstructionsEl) {
        systemInstructionsEl.value = config.systemPrompt;
      }
      
      // Update global UI state to CONNECTING (shows overlay/spinner if still present in shell)
      showScreen(Screen.CONNECTING);
      
      try {
        await connect();
        // Hide the connecting overlay since we are transitioning to the interview session
        showScreen(null);
        // Move to the interview session screen once connection succeeds
        window.location.hash = '#interview-session';
      } catch (err) {
        console.error('Connection failed:', err);
        clearPendingSessionConfig();
        window.location.hash = '#dashboard';
        
        // Show error briefly on dashboard
        setTimeout(() => {
          const cardGrid = document.getElementById('card-grid');
          if (cardGrid) {
            const errEl = document.createElement('div');
            errEl.className = 'connection-error col-span-full text-error text-center p-4 bg-error-container rounded-lg';
            errEl.textContent = 'Connection failed: ' + (err.message || 'Unknown error');
            cardGrid.prepend(errEl);
            setTimeout(() => errEl.remove(), 5000);
          }
        }, 100);
      }
    };
  }
};

// Register Route
if (typeof Router !== 'undefined') {
  Router.registerRoute('#preparation-room', {
    htmlPath: 'src/screens/preparation-room/preparation-room.html',
    init: () => { if (window.initPreparationRoom) window.initPreparationRoom(); }
  });
}
