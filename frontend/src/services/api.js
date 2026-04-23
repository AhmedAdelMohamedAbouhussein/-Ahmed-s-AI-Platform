const BASE_URL = 'http://localhost:3001/api';

// ─── History ──────────────────────────────────────────────
export const fetchConversations = () =>
  fetch(`${BASE_URL}/history`).then((r) => r.json());

export const fetchConversation = (id) =>
  fetch(`${BASE_URL}/history/${id}`).then((r) => r.json());

export const createConversation = (model) =>
  fetch(`${BASE_URL}/history`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model }),
  }).then((r) => r.json());

export const deleteConversation = (id) =>
  fetch(`${BASE_URL}/history/${id}`, { method: 'DELETE' }).then((r) => r.json());

export const renameConversation = (id, title) =>
  fetch(`${BASE_URL}/history/${id}/title`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  }).then((r) => r.json());

// ─── Chat (SSE streaming) ────────────────────────────────
/**
 * Sends a chat message and streams SSE chunks via onChunk callback.
 * @param {string} conversationId
 * @param {Object} payload - { message, model, imageBase64? }
 * @param {Function} onChunk - called with each text delta
 * @param {Function} onDone  - called with { conversationId, title } when done
 * @param {Function} onError - called with error message string
 */
export const streamMessage = async (conversationId, payload, onChunk, onDone, onError) => {
  const response = await fetch(`${BASE_URL}/chat/${conversationId}/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const err = await response.json();
    onError(err.error || 'Network error');
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.chunk) onChunk(data.chunk);
          if (data.error) onError(data.error);
          if (data.done) onDone(data);
        } catch (_) { }
      }
    }
  }
};

export const regenerateResponse = async (conversationId, model, onChunk, onDone, onError) => {
  const response = await fetch(`${BASE_URL}/chat/${conversationId}/regenerate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model }),
  });
  if (!response.ok) { onError('Regenerate failed'); return; }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.chunk) onChunk(data.chunk);
          if (data.error) onError(data.error);
          if (data.done) onDone(data);
        } catch (_) { }
      }
    }
  }
};

export const editLastMessage = async (conversationId, newMessage, model, onChunk, onDone, onError) => {
  const response = await fetch(`${BASE_URL}/chat/${conversationId}/edit-last`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ newMessage, model }),
  });
  if (!response.ok) { onError('Edit failed'); return; }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();
    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.chunk) onChunk(data.chunk);
          if (data.error) onError(data.error);
          if (data.done) onDone(data);
        } catch (_) { }
      }
    }
  }
};

export const deleteLastMessages = (conversationId) =>
  fetch(`${BASE_URL}/chat/${conversationId}/delete-last`, { method: 'DELETE' }).then((r) => r.json());

// ─── Image Generation ────────────────────────────────────
export const generateImage = (prompt, size, provider = 'pollinations', model = 'flux') =>
  fetch(`${BASE_URL}/image/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, size, provider, model }),
  }).then((r) => r.json());

// ─── Audio ───────────────────────────────────────────────
export const textToSpeech = (text, voice) =>
  fetch(`${BASE_URL}/audio/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voice }),
  }).then((r) => r.blob());

export const speechToText = (audioBlob) => {
  const formData = new FormData();
  formData.append('audio', audioBlob, 'audio.webm');
  return fetch(`${BASE_URL}/audio/stt`, {
    method: 'POST',
    body: formData,
  }).then((r) => r.json());
};
