const OpenAI = require('openai');

let client = null;

const getClient = () => {
    if (!client) {
        // Ollama default local URL
        client = new OpenAI({
            baseURL: 'http://localhost:11434/v1',
            apiKey: 'ollama', // Ollama doesn't need a real key but the SDK requires one
        });
    }
    return client;
};

/**
 * Stream a chat completion via local Ollama.
 * 
 * @param {Array}    messages - Full conversation history [{role, content}]
 * @param {string}   model    - Ollama model id (without 'ollama-' prefix)
 * @param {Function} onChunk  - Called with each text delta string
 * @returns {Promise<string>} - Full assembled response text
 */
const streamOllamaChat = async (messages, model, onChunk) => {
    const ollama = getClient();
    
    // Remove 'ollama-' prefix before sending to Ollama
    const actualModel = model.replace('ollama-', '');

    const stream = await ollama.chat.completions.create({
        model: actualModel,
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

module.exports = { streamOllamaChat };
