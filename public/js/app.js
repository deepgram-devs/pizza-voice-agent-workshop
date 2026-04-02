// Main application entry point — wires together all modules

import { MENU, currentOrder, getOrderTotal } from './functions.js';
import { renderMenu, updateOrderUI, updateStatus, addDebugMessage, setPrimaryButtonState } from './ui.js';
import { startMicrophone, stopMicrophone, isMicActive, setAudioCallback, playAudioChunk, stopPlayback, closePlayback } from './audio.js';
import { connect, disconnect, isConnected, sendAudio, setCallbacks, States } from './deepgram.js';

// --- Initialize ---

renderMenu(MENU);

const primaryBtn = document.getElementById('primaryBtn');
const endBtn = document.getElementById('endBtn');
const apiKeyInput = document.getElementById('apiKeyInput');

// Check if the server has an API key configured in .env
let serverHasKey = false;
fetch('/api/config')
  .then(r => r.json())
  .then(config => {
    if (config.hasApiKey) {
      serverHasKey = true;
      apiKeyInput.placeholder = 'API key loaded from server .env';
      apiKeyInput.disabled = true;
      addDebugMessage('system', 'API key detected on server — no need to enter one');
    }
  })
  .catch(() => {});

// Track connection state for button logic
let connected = false;

// --- Deepgram Callbacks ---

setCallbacks({
  onState: (state) => {
    updateStatus(state);

    if (state === States.CONNECTING || state === States.CONFIGURING) {
      setPrimaryButtonState('connecting');
      endBtn.style.display = 'none';
    } else if (state === States.CONNECTED) {
      connected = true;
      endBtn.style.display = '';
      startMicrophone()
        .then(() => setPrimaryButtonState('listening'))
        .catch(err => {
          addDebugMessage('error', `Microphone error: ${err.message}`);
          setPrimaryButtonState('muted');
        });
    } else if (state === States.DISCONNECTED || state === States.ERROR) {
      connected = false;
      endBtn.style.display = 'none';
      setPrimaryButtonState('disconnected');
      if (isMicActive()) stopMicrophone();
      closePlayback();
    }
  },

  onAudio: (arrayBuffer) => {
    if (arrayBuffer === null) {
      stopPlayback();
      return;
    }
    playAudioChunk(arrayBuffer);
  },

  onDebug: (tag, text) => {
    addDebugMessage(tag, text);
  },

  onFunction: (_fnName, _result) => {
    updateOrderUI(currentOrder, getOrderTotal());
  },
});

// --- Audio Callback ---

setAudioCallback((audioBuffer) => {
  sendAudio(audioBuffer);
});

// --- Primary Button ---
// Disconnected: click to connect
// Listening: click to mute
// Muted: click to unmute
// Long-press or double-click while connected: disconnect

primaryBtn.addEventListener('click', async () => {
  if (!connected) {
    // Connect
    const apiKey = apiKeyInput.value.trim();
    if (!apiKey && !serverHasKey) {
      addDebugMessage('error', 'Please enter your Deepgram API key');
      return;
    }
    connect(apiKey || '');
  } else {
    // Toggle mic
    if (isMicActive()) {
      stopMicrophone();
      setPrimaryButtonState('muted');
    } else {
      try {
        await startMicrophone();
        setPrimaryButtonState('listening');
      } catch (err) {
        addDebugMessage('error', `Microphone error: ${err.message}`);
      }
    }
  }
});

// End button disconnects the agent
endBtn.addEventListener('click', () => {
  disconnect();
  if (isMicActive()) stopMicrophone();
});

// Connect on Enter key in API key input
apiKeyInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && !connected) {
    primaryBtn.click();
  }
});
