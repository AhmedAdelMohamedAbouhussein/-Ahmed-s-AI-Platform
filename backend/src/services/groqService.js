const Groq = require('groq-sdk');

let client = null;

const getClient = () => {
    if (!client) {
        if (!process.env.GROQ_API_KEY) {
            throw new Error('GROQ_API_KEY is not set in .env');
        }
        client = new Groq({ apiKey: process.env.GROQ_API_KEY });
    }
    return client;
};

/**
 * Stream a chat completion via Groq.
 * Groq's API is OpenAI-compatible, so messages format is identical.
 *
 * @param {Array}    messages - Full conversation history [{role, content}]
 * @param {string}   model    - Groq model id, e.g. 'llama-3.3-70b-versatile'
 * @param {Function} onChunk  - Called with each text delta string
 * @returns {Promise<string>} - Full assembled response text
 */
const streamGroqChat = async (messages, model, onChunk) => {
    const groq = getClient();

    const stream = await groq.chat.completions.create({
        model,
        messages,
        stream: true,
    });

    let fullText = '';
    for await (const chunk of stream) {
        const delta = chunk.choices[0]?.delta?.content || '';
        if (delta) {
            fullText += delta;
            onChunk(delta);
        }
    }
    return fullText;
};

module.exports = { streamGroqChat };
