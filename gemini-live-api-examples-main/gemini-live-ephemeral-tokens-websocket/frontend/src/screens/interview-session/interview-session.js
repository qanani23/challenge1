window.initInterviewSession = function() {
  const endSessionBtn = document.getElementById('end-session-btn');
  const centerMicBtn = document.getElementById('center-mic-btn');
  const muteToggleBtn = document.getElementById('mute-toggle-btn');
  const micModeSelect = document.getElementById('mic-mode-select');
  const micModeHint = document.getElementById('mic-mode-hint');
  const chatContainer = document.getElementById('chat-container');
  const waveform = document.getElementById('waveform');

  // Ensure state exists
  if (typeof state === 'undefined') return;

  // 1. End Session
  if (endSessionBtn) {
    endSessionBtn.onclick = () => {
      // Use the global disconnect function defined in main.js
      if (typeof disconnect === 'function') {
        disconnect();
      }
      // Force navigation to session report
      window.location.hash = '#session-report';
    };
  }

  // 2. Microphone Mode Handling
  function updateMicMode() {
    const mode = micModeSelect.value;
    
    // Reset any active states
    centerMicBtn.classList.remove('recording');
    
    if (mode === 'hold') {
      micModeHint.textContent = 'Hold to speak';
      // Mute immediately by default in PTT mode
      if (state.audio.streamer) state.audio.streamer.mute();
      centerMicBtn.classList.add('muted');
      muteToggleBtn.classList.add('hidden'); // Hide small mute toggle
    } else {
      micModeHint.textContent = 'Microphone active';
      // Unmute immediately in Continuous mode
      if (state.audio.streamer) state.audio.streamer.unmute();
      centerMicBtn.classList.remove('muted');
      muteToggleBtn.classList.remove('hidden'); // Show small mute toggle just in case
    }
  }

  if (micModeSelect) {
    micModeSelect.addEventListener('change', updateMicMode);
  }

  // Initial setup
  setTimeout(updateMicMode, 100);

  // 3. Center Mic Button Logic
  // Prevent context menu on long press
  centerMicBtn.addEventListener('contextmenu', e => e.preventDefault());

  const startRecording = (e) => {
    e.preventDefault();
    const mode = micModeSelect.value;
    if (mode === 'hold') {
      if (state.audio.streamer) state.audio.streamer.unmute();
      centerMicBtn.classList.add('recording');
      centerMicBtn.classList.remove('muted');
      micModeHint.textContent = 'Listening...';
    } else {
      // Continuous mode toggle
      if (state.audio.streamer) {
        if (state.audio.streamer.isMuted) {
          state.audio.streamer.unmute();
          centerMicBtn.classList.remove('muted');
          micModeHint.textContent = 'Microphone active';
        } else {
          state.audio.streamer.mute();
          centerMicBtn.classList.add('muted');
          micModeHint.textContent = 'Microphone muted';
        }
      }
    }
  };

  const stopRecording = (e) => {
    e.preventDefault();
    const mode = micModeSelect.value;
    if (mode === 'hold') {
      if (state.audio.streamer) state.audio.streamer.mute();
      centerMicBtn.classList.remove('recording');
      centerMicBtn.classList.add('muted');
      micModeHint.textContent = 'Hold to speak';
    }
  };

  centerMicBtn.addEventListener('mousedown', startRecording);
  centerMicBtn.addEventListener('touchstart', startRecording, {passive: false});
  
  centerMicBtn.addEventListener('mouseup', stopRecording);
  centerMicBtn.addEventListener('mouseleave', stopRecording);
  centerMicBtn.addEventListener('touchend', stopRecording);

  // Small Mute Toggle (Only visible in continuous mode)
  if (muteToggleBtn) {
    muteToggleBtn.onclick = () => {
      if (state.audio.streamer) {
        if (state.audio.streamer.isMuted) {
          state.audio.streamer.unmute();
          muteToggleBtn.classList.remove('muted');
          muteToggleBtn.innerHTML = '<span class="material-symbols-outlined">mic</span>';
          centerMicBtn.classList.remove('muted');
          micModeHint.textContent = 'Microphone active';
        } else {
          state.audio.streamer.mute();
          muteToggleBtn.classList.add('muted');
          muteToggleBtn.innerHTML = '<span class="material-symbols-outlined">mic_off</span>';
          centerMicBtn.classList.add('muted');
          micModeHint.textContent = 'Microphone muted';
        }
      }
    };
  }

  // 4. Waveform Animation Sync
  let waveInterval = setInterval(() => {
    if (window.currentConversationState === 'AI Speaking…' || window.currentConversationState === 'AI Speaking...') {
      if (waveform) waveform.classList.add('active');
    } else {
      if (waveform) waveform.classList.remove('active');
    }
  }, 200);

  window.cleanupInterviewSession = function() {
    if (waveInterval) clearInterval(waveInterval);
  };

  // 5. Chat Bubbles
  function getAvatarUrl() {
    if (typeof pendingSessionConfig !== 'undefined' && pendingSessionConfig.voice) {
      return `https://api.dicebear.com/7.x/bottts/svg?seed=${pendingSessionConfig.voice}&backgroundColor=0090a9`;
    }
    return `https://api.dicebear.com/7.x/bottts/svg?seed=Puck&backgroundColor=0090a9`;
  }

  function appendChatBubble(author, text) {
    if (!chatContainer) return;

    const isAi = author === 'assistant';
    const wrapper = document.createElement('div');
    
    if (isAi) {
      wrapper.className = 'chat-bubble-ai-wrapper';
      wrapper.innerHTML = `
        <img alt="AI Interviewer" class="chat-bubble-ai-img" src="${getAvatarUrl()}">
        <div class="chat-bubble-ai">
          <p>${text}</p>
        </div>
      `;
    } else {
      wrapper.className = 'chat-bubble-user-wrapper';
      wrapper.innerHTML = `
        <div class="chat-bubble-user">
          <p>${text}</p>
        </div>
      `;
    }
    
    chatContainer.appendChild(wrapper);
    chatContainer.scrollTop = chatContainer.scrollHeight;
  }

  if (typeof transcript !== 'undefined') {
    const originalAppend = transcript.append;
    transcript.append = function(author, text) {
      // Only append actual full turns, assuming 'user' and 'assistant' are the only ones sent here.
      // (The transcript object might accumulate text, so we only want to render completed blocks, 
      // but if transcript.append is called per chunk, this might render multiple bubbles. 
      // Assuming main.js handles TURN_COMPLETE).
      if (author === 'assistant' || author === 'user') {
        appendChatBubble(author, text);
      }
      if (originalAppend) originalAppend.call(this, author, text);
    };
    
    const originalClear = transcript.clear;
    transcript.clear = function() {
      if (chatContainer) chatContainer.innerHTML = '';
      if (originalClear) originalClear.call(this);
    };
  }
};

// Register Route
if (typeof Router !== 'undefined') {
  Router.registerRoute('#interview-session', {
    htmlPath: 'src/screens/interview-session/interview-session.html',
    init: () => { if (window.initInterviewSession) window.initInterviewSession(); }
  });
}
