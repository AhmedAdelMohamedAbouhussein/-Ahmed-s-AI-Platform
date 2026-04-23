const Conversation = require('../models/Conversation');
const { streamChatCompletion } = require('../services/openaiService');
const { streamGeminiChat } = require('../services/geminiService');
const { streamGroqChat } = require('../services/groqService');
const { streamOllamaChat } = require('../services/ollamaService');

// Groq model prefixes – extend this list if you add more Groq models
const GROQ_PREFIXES = ['llama', 'mixtral', 'gemma', 'deepseek', 'qwen', 'whisper-large'];

/**
 * Pick the right streaming function based on model name.
 *  - Models starting with 'gemini-'         → Google Gemini
 *  - Models whose prefix matches GROQ_PREFIXES → Groq (free)
 *  - Everything else                          → OpenAI
 */
const streamWithProvider = (messages, model, onChunk) => {
    if (model.startsWith('gemini-')) {
        return streamGeminiChat(messages, model, onChunk);
    }
    if (model.startsWith('ollama-')) {
        return streamOllamaChat(messages, model, onChunk);
    }
    if (GROQ_PREFIXES.some((prefix) => model.startsWith(prefix))) {
        return streamGroqChat(messages, model, onChunk);
    }
    return streamChatCompletion(messages, model, onChunk);
};

/**
 * POST /api/chat/:conversationId/stream
 * Streams the AI response via SSE, saves assistant message to DB.
 */
const streamChat = async (req, res, next) => {
    try {
        const { conversationId } = req.params;
        const { message, model = 'gpt-4o', imageBase64 = null } = req.body;

        if (!message && !imageBase64) {
            return res.status(400).json({ error: 'Message or image is required' });
        }

        // Load or create conversation
        let conversation = await Conversation.findById(conversationId);
        if (!conversation) {
            return res.status(404).json({ error: 'Conversation not found' });
        }

        // Build the user message content (text-only or vision)
        let userContent;
        if (imageBase64) {
            userContent = [
                { type: 'text', text: message || 'Describe this image.' },
                { type: 'image_url', image_url: { url: imageBase64 } },
            ];
        } else {
            userContent = message;
        }

        // Append user message to DB
        conversation.messages.push({ role: 'user', content: userContent });
        conversation.model = model;
        if (conversation.messages.length === 1) conversation.generateTitle();
        await conversation.save();

        // Build messages array for OpenAI (only text-compatible for non-vision models)
        const openaiMessages = conversation.messages.map((m) => ({
            role: m.role,
            content: m.content,
        }));

        // Setup SSE headers
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();

        // Stream response
        let fullText = '';
        try {
            fullText = await streamWithProvider(openaiMessages, model, (chunk) => {
                res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
            });
        } catch (streamErr) {
            res.write(`data: ${JSON.stringify({ error: streamErr.message })}\n\n`);
            res.end();
            return;
        }

        // Save assistant response
        conversation.messages.push({ role: 'assistant', content: fullText });
        // Auto-generate title from first user message if not yet set
        if (conversation.title === 'New Chat') conversation.generateTitle();
        await conversation.save();

        res.write(`data: ${JSON.stringify({ done: true, conversationId: conversation._id, title: conversation.title })}\n\n`);
        res.end();
    } catch (err) {
        next(err);
    }
};

/**
 * POST /api/chat/:conversationId/regenerate
 * Removes last assistant message and re-streams from last user message.
 */
const regenerate = async (req, res, next) => {
    try {
        const { conversationId } = req.params;
        const { model = 'gpt-4o' } = req.body;

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

        // Remove last assistant message
        const lastMsg = conversation.messages[conversation.messages.length - 1];
        if (lastMsg?.role === 'assistant') {
            conversation.messages.pop();
            await conversation.save();
        }

        const openaiMessages = conversation.messages.map((m) => ({
            role: m.role,
            content: m.content,
        }));

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();

        let fullText = '';
        try {
            fullText = await streamWithProvider(openaiMessages, model, (chunk) => {
                res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
            });
        } catch (streamErr) {
            res.write(`data: ${JSON.stringify({ error: streamErr.message })}\n\n`);
            res.end();
            return;
        }

        conversation.messages.push({ role: 'assistant', content: fullText });
        await conversation.save();

        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
    } catch (err) {
        next(err);
    }
};

/**
 * PATCH /api/chat/:conversationId/edit-last
 * Edits the last user message and re-streams AI response.
 */
const editLastMessage = async (req, res, next) => {
    try {
        const { conversationId } = req.params;
        const { newMessage, model = 'gpt-4o' } = req.body;

        if (!newMessage) return res.status(400).json({ error: 'newMessage is required' });

        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

        // Remove last assistant + last user messages
        if (conversation.messages[conversation.messages.length - 1]?.role === 'assistant') {
            conversation.messages.pop();
        }
        if (conversation.messages[conversation.messages.length - 1]?.role === 'user') {
            conversation.messages.pop();
        }

        // Add updated user message
        conversation.messages.push({ role: 'user', content: newMessage });
        await conversation.save();

        const openaiMessages = conversation.messages.map((m) => ({
            role: m.role,
            content: m.content,
        }));

        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.flushHeaders();

        let fullText = '';
        try {
            fullText = await streamWithProvider(openaiMessages, model, (chunk) => {
                res.write(`data: ${JSON.stringify({ chunk })}\n\n`);
            });
        } catch (streamErr) {
            res.write(`data: ${JSON.stringify({ error: streamErr.message })}\n\n`);
            res.end();
            return;
        }

        conversation.messages.push({ role: 'assistant', content: fullText });
        await conversation.save();

        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        res.end();
    } catch (err) {
        next(err);
    }
};

/**
 * DELETE /api/chat/:conversationId/delete-last
 * Deletes the last user + assistant message pair.
 */
const deleteLastMessages = async (req, res, next) => {
    try {
        const { conversationId } = req.params;
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return res.status(404).json({ error: 'Conversation not found' });

        if (conversation.messages[conversation.messages.length - 1]?.role === 'assistant') {
            conversation.messages.pop();
        }
        if (conversation.messages[conversation.messages.length - 1]?.role === 'user') {
            conversation.messages.pop();
        }

        await conversation.save();
        res.json({ success: true, messages: conversation.messages });
    } catch (err) {
        next(err);
    }
};

module.exports = { streamChat, regenerate, editLastMessage, deleteLastMessages };
