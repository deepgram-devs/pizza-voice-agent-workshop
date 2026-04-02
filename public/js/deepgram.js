// Deepgram Voice Agent WebSocket connection management

import { FUNCTION_DEFINITIONS, FUNCTION_HANDLERS } from './functions.js';

// Connection states
export const States = {
  DISCONNECTED: 'disconnected',
  CONNECTING: 'connecting',
  CONFIGURING: 'configuring',
  CONNECTED: 'connected',
  ERROR: 'error',
};

let ws = null;
let keepAliveInterval = null;
let state = States.DISCONNECTED;

// Callbacks
let onStateChange = null;
let onAudioReceived = null;
let onDebugMessage = null;
let onFunctionCalled = null;

export function setCallbacks({ onState, onAudio, onDebug, onFunction }) {
  onStateChange = onState;
  onAudioReceived = onAudio;
  onDebugMessage = onDebug;
  onFunctionCalled = onFunction;
}

function setState(newState) {
  state = newState;
  if (onStateChange) onStateChange(newState);
}

function debug(tag, text) {
  if (onDebugMessage) onDebugMessage(tag, text);
}

// --- Connection ---

export function connect(apiKey) {
  if (ws) disconnect();

  setState(States.CONNECTING);

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const params = apiKey ? `?apiKey=${encodeURIComponent(apiKey)}` : '';
  const url = `${protocol}//${window.location.host}/agent${params}`;

  ws = new WebSocket(url);
  ws.binaryType = 'arraybuffer';

  ws.onopen = () => {
    debug('system', 'WebSocket connected, waiting for Welcome...');
    startKeepAlive();
  };

  ws.onmessage = (event) => {
    if (event.data instanceof ArrayBuffer) {
      // Binary audio data from agent
      if (onAudioReceived) onAudioReceived(event.data);
      return;
    }

    // Text message (JSON)
    let msg;
    try {
      msg = JSON.parse(event.data);
    } catch {
      debug('error', `Failed to parse message: ${event.data}`);
      return;
    }

    handleMessage(msg);
  };

  ws.onclose = (event) => {
    debug('system', `Connection closed: ${event.code} ${event.reason}`);
    cleanup();
    setState(States.DISCONNECTED);
  };

  ws.onerror = () => {
    debug('error', 'WebSocket error');
    cleanup();
    setState(States.ERROR);
  };
}

export function disconnect() {
  if (ws) {
    ws.close();
  }
  cleanup();
  setState(States.DISCONNECTED);
}

export function isConnected() {
  return state === States.CONNECTED;
}

// Send binary audio data to agent
export function sendAudio(arrayBuffer) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(arrayBuffer);
  }
}

// --- Message Handling ---

function handleMessage(msg) {
  switch (msg.type) {
    case 'Welcome':
      debug('system', `Welcome received (request_id: ${msg.request_id})`);
      sendSettings();
      setState(States.CONFIGURING);
      break;

    case 'SettingsApplied':
      debug('system', 'Settings applied - ready to talk!');
      setState(States.CONNECTED);
      break;

    case 'ConversationText':
      debug(msg.role === 'user' ? 'user' : 'agent', msg.content);
      break;

    case 'UserStartedSpeaking':
      debug('system', 'User started speaking (barge-in)');
      // Barge-in: stop agent audio playback
      if (onAudioReceived) onAudioReceived(null); // Signal to stop playback
      break;

    case 'AgentThinking':
      debug('system', 'Agent thinking...');
      break;

    case 'AgentStartedSpeaking':
      debug('system', `Agent speaking (latency: ${msg.total_latency?.toFixed(2)}s)`);
      break;

    case 'AgentAudioDone':
      debug('system', 'Agent finished speaking');
      break;

    case 'FunctionCallRequest':
      handleFunctionCalls(msg);
      break;

    case 'PromptUpdated':
      debug('system', 'Prompt updated');
      break;

    case 'SpeakUpdated':
      debug('system', 'Voice updated');
      break;

    case 'ThinkUpdated':
      debug('system', 'Think provider updated');
      break;

    case 'InjectionRefused':
      debug('system', `Injection refused: ${msg.message || ''}`);
      break;

    case 'Error':
      debug('error', `Error: ${msg.description || msg.message || JSON.stringify(msg)}`);
      break;

    case 'Warning':
      debug('error', `Warning: ${msg.description || msg.message || JSON.stringify(msg)}`);
      break;

    case 'History':
      // Conversation history sync — safe to ignore
      break;

    default:
      debug('system', `Unknown message: ${msg.type}`);
  }
}

function handleFunctionCalls(msg) {
  const functions = msg.functions || [];

  for (const fn of functions) {
    const handler = FUNCTION_HANDLERS[fn.name];
    debug('function', `Calling ${fn.name}(${fn.arguments || ''})`);

    let result;
    if (handler) {
      try {
        const args = fn.arguments ? JSON.parse(fn.arguments) : {};
        result = handler(args);
      } catch (err) {
        result = `Error executing ${fn.name}: ${err.message}`;
        debug('error', result);
      }
    } else {
      result = `Unknown function: ${fn.name}`;
      debug('error', result);
    }

    // Notify app that a function was called (for UI updates)
    if (onFunctionCalled) onFunctionCalled(fn.name, result);

    // Send response back to Deepgram
    const response = {
      type: 'FunctionCallResponse',
      id: fn.id,
      name: fn.name,
      content: typeof result === 'string' ? result : JSON.stringify(result),
    };

    debug('function', `Response: ${response.content.substring(0, 100)}${response.content.length > 100 ? '...' : ''}`);

    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(response));
    }
  }
}

// --- Settings ---

const AGENT_PROMPT = `You are a friendly pizza ordering assistant at Pizza Palace. Your job is to help customers browse the menu and build their order.

Rules:
- When a customer asks what's available or about prices, call getMenuItems first.
- When adding items, use the exact item name from the menu with addToOrder.
- When removing items, use removeFromOrder.
- Always confirm what you're adding and mention the price.
- If a customer seems done ordering, summarize the full order with the total.
- Be warm, conversational, and concise. Keep responses to one or two sentences since this is a voice conversation.
- If you're unsure about an item, check the menu first.
- NEVER use markdown, asterisks, bullet points, or any text formatting. Your responses are spoken aloud, so use plain conversational language only.`;

function sendSettings() {
  const settings = {
    type: 'Settings',
    audio: {
      input: {
        encoding: 'linear16',
        sample_rate: 16000,
      },
      output: {
        encoding: 'linear16',
        sample_rate: 24000,
        container: 'none',
      },
    },
    agent: {
      listen: {
        provider: {
          type: 'deepgram',
          model: 'flux-general-en',
          version: 'v2',
        },
      },
      think: {
        provider: {
          type: 'open_ai',
          model: 'gpt-4o-mini',
          temperature: 0.7,
        },
        prompt: AGENT_PROMPT,
        functions: FUNCTION_DEFINITIONS,
      },
      speak: {
        provider: {
          type: 'deepgram',
          model: 'aura-2-thalia-en',
        },
      },
      greeting: 'Welcome to Pizza Palace! What can I get for you today?',
    },
  };

  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(settings));
    debug('system', 'Settings sent (Flux STT + GPT-4o-mini + Aura-2 TTS)');
  }
}

// --- Keep-Alive ---

function startKeepAlive() {
  stopKeepAlive();
  keepAliveInterval = setInterval(() => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'KeepAlive' }));
    }
  }, 5000);
}

function stopKeepAlive() {
  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
    keepAliveInterval = null;
  }
}

function cleanup() {
  stopKeepAlive();
  ws = null;
}

// --- Runtime Updates (for workshop extensions) ---

export function updateSpeak(model) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: 'UpdateSpeak',
      speak: {
        provider: {
          type: 'deepgram',
          model: model,
        },
      },
    }));
    debug('system', `Changing voice to ${model}...`);
  }
}

export function updatePrompt(prompt) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({
      type: 'UpdatePrompt',
      prompt: prompt,
    }));
    debug('system', 'Updating prompt...');
  }
}
