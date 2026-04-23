const OpenAI = require('openai');

let client = null;

const getClient = () => {
    if (!client) {
        if (!process.env.OPENAI_API_KEY) {
            throw new Error('OPENAI_API_KEY is not set in .env');
        }
        client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    }
    return client;
};

/**
 * Stream a chat completion.
 * @param {Array} messages - Full conversation history
 * @param {string} model - OpenAI model name
 * @param {Function} onChunk - Called with each text chunk
 * @returns {Promise<string>} - Full assembled response text
 */
const streamChatCompletion = async (messages, model, onChunk) => {
    const openai = getClient();
    const stream = await openai.chat.completions.create({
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

/**
 * Generate an image using DALL-E 3.
 * @param {string} prompt
 * @param {string} size  e.g. '1024x1024'
 * @returns {Promise<string>} - URL of the generated image
 */
const generateImage = async (prompt, size = '1024x1024') => {
    const openai = getClient();
    const response = await openai.images.generate({
        model: 'dall-e-3',
        prompt,
        n: 1,
        size,
    });
    return response.data[0].url;
};

/**
 * Text-to-Speech: convert text to audio buffer.
 * @param {string} text
 * @param {string} voice  alloy | echo | fable | onyx | nova | shimmer
 * @returns {Promise<Buffer>}
 */
const textToSpeech = async (text, voice = 'alloy') => {
    const openai = getClient();
    const mp3 = await openai.audio.speech.create({
        model: 'tts-1',
        voice,
        input: text,
    });
    return Buffer.from(await mp3.arrayBuffer());
};

/**
 * Speech-to-Text: transcribe audio file.
 * @param {Buffer} audioBuffer
 * @param {string} filename
 * @returns {Promise<string>} - Transcription text
 */
const speechToText = async (audioBuffer, filename = 'audio.webm') => {
    const openai = getClient();
    // OpenAI SDK accepts a File-like object
    const { toFile } = require('openai');
    const file = await toFile(audioBuffer, filename, { type: 'audio/webm' });
    const transcription = await openai.audio.transcriptions.create({
        model: 'whisper-1',
        file,
    });
    return transcription.text;
};

module.exports = { streamChatCompletion, generateImage, textToSpeech, speechToText };
