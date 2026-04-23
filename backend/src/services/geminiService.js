const { GoogleGenAI } = require('@google/genai');

let ai = null;

const getClient = () => {
  if (!ai) {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not set in .env');
    }
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
  return ai;
};

/**
 * Convert OpenAI-style messages [{role, content}] to Gemini contents format.
 * Handles plain text, vision (image_url with base64), and system messages.
 */
const toGeminiContents = (messages) => {
  const contents = [];
  let systemInstruction = '';

  for (const msg of messages) {
    // Collect system messages into systemInstruction (handled separately)
    if (msg.role === 'system') {
      systemInstruction += msg.content + '\n';
      continue;
    }

    // Gemini uses 'model' instead of 'assistant'
    const role = msg.role === 'assistant' ? 'model' : 'user';

    const parts = [];

    if (typeof msg.content === 'string') {
      parts.push({ text: msg.content });
    } else if (Array.isArray(msg.content)) {
      // Vision message: [{type:'text', text:...}, {type:'image_url', image_url:{url:...}}]
      for (const part of msg.content) {
        if (part.type === 'text') {
          parts.push({ text: part.text });
        } else if (part.type === 'image_url') {
          const url = part.image_url?.url || '';
          if (url.startsWith('data:')) {
            // data:<mimeType>;base64,<data>
            const [meta, b64] = url.split(',');
            const mimeType = meta.replace('data:', '').replace(';base64', '');
            parts.push({ inlineData: { mimeType, data: b64 } });
          }
        }
      }
    }

    if (parts.length > 0) {
      contents.push({ role, parts });
    }
  }

  return { contents, systemInstruction: systemInstruction.trim() };
};

/**
 * Stream a chat completion using the new @google/genai SDK.
 * @param {Array}    messages  - Full conversation history (OpenAI format)
 * @param {string}   model     - Gemini model id, e.g. 'gemini-2.0-flash'
 * @param {Function} onChunk   - Called with each text delta string
 * @returns {Promise<string>}  - Full assembled response text
 */
const streamGeminiChat = async (messages, model, onChunk) => {
  const client = getClient();
  const { contents, systemInstruction } = toGeminiContents(messages);

  const config = systemInstruction
    ? { systemInstruction }
    : undefined;

  const response = await client.models.generateContentStream({
    model,
    contents,
    config,
  });

  let fullText = '';
  for await (const chunk of response) {
    const delta = chunk.text;
    if (delta) {
      fullText += delta;
      onChunk(delta);
    }
  }
  return fullText;
};

module.exports = { streamGeminiChat };
