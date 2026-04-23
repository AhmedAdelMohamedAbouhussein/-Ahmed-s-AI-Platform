import { useState, useCallback, useRef } from 'react';
import {
    streamMessage,
    regenerateResponse,
    editLastMessage as apiEditLast,
    deleteLastMessages as apiDeleteLast,
} from '../services/api';

const MODELS = [
    { id: 'gpt-4o',           label: 'GPT-4o',              vision: true  },
    { id: 'gpt-4o-mini',      label: 'GPT-4o Mini',         vision: true  },
    { id: 'gpt-4-turbo',      label: 'GPT-4 Turbo',         vision: true  },
    { id: 'gpt-3.5-turbo',    label: 'GPT-3.5 Turbo',       vision: false },
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash',    vision: true  },
    { id: 'gemini-1.5-pro',   label: 'Gemini 1.5 Pro',      vision: true  },
    { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash',    vision: true  },
];

export const useChat = (onConversationUpdate) => {
    const [messages, setMessages] = useState([]);
    const [isStreaming, setIsStreaming] = useState(false);
    const [error, setError] = useState(null);
    const [model, setModel] = useState('gemini-2.0-flash');
    const conversationIdRef = useRef(null);

    const setConversationId = (id) => {
        conversationIdRef.current = id;
    };

    const getConversationId = () => conversationIdRef.current;

    // Adds a streaming assistant bubble and accumulates chunks
    const startStreamingBubble = () => {
        const tempId = `streaming-${Date.now()}`;
        setMessages((prev) => [
            ...prev,
            { _id: tempId, role: 'assistant', content: '', isStreaming: true },
        ]);
        return tempId;
    };

    const appendChunk = (chunk) => {
        setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (!last || !last.isStreaming) return prev;
            return [
                ...prev.slice(0, -1),
                { ...last, content: last.content + chunk },
            ];
        });
    };

    const finalizeStreamingBubble = () => {
        setMessages((prev) => {
            const last = prev[prev.length - 1];
            if (!last) return prev;
            return [...prev.slice(0, -1), { ...last, isStreaming: false }];
        });
    };

    // ─── Send message ───────────────────────────────────────
    const sendMessage = useCallback(
        async (text, imageBase64 = null) => {
            if (!conversationIdRef.current || isStreaming) return;
            setError(null);

            // Optimistically add user message to UI
            const userMsg = { _id: `user-${Date.now()}`, role: 'user', content: text, imageBase64 };
            setMessages((prev) => [...prev, userMsg]);

            setIsStreaming(true);
            startStreamingBubble();

            await streamMessage(
                conversationIdRef.current,
                { message: text, model, imageBase64 },
                appendChunk,
                (data) => {
                    finalizeStreamingBubble();
                    setIsStreaming(false);
                    if (onConversationUpdate) onConversationUpdate(data);
                },
                (err) => {
                    setError(err);
                    setIsStreaming(false);
                    finalizeStreamingBubble();
                }
            );
        },
        [isStreaming, model, onConversationUpdate]
    );

    // ─── Regenerate ────────────────────────────────────────
    const regenerate = useCallback(async () => {
        if (!conversationIdRef.current || isStreaming) return;
        setError(null);

        // Remove last assistant message from UI
        setMessages((prev) =>
            prev[prev.length - 1]?.role === 'assistant' ? prev.slice(0, -1) : prev
        );

        setIsStreaming(true);
        startStreamingBubble();

        await regenerateResponse(
            conversationIdRef.current,
            model,
            appendChunk,
            () => { finalizeStreamingBubble(); setIsStreaming(false); },
            (err) => { setError(err); setIsStreaming(false); finalizeStreamingBubble(); }
        );
    }, [isStreaming, model]);

    // ─── Edit last user message ─────────────────────────────
    const editLast = useCallback(
        async (newText) => {
            if (!conversationIdRef.current || isStreaming) return;
            setError(null);

            // Remove last assistant + user messages from UI
            setMessages((prev) => {
                let msgs = [...prev];
                if (msgs[msgs.length - 1]?.role === 'assistant') msgs.pop();
                if (msgs[msgs.length - 1]?.role === 'user') msgs.pop();
                return [...msgs, { _id: `user-${Date.now()}`, role: 'user', content: newText }];
            });

            setIsStreaming(true);
            startStreamingBubble();

            await apiEditLast(
                conversationIdRef.current,
                newText,
                model,
                appendChunk,
                () => { finalizeStreamingBubble(); setIsStreaming(false); },
                (err) => { setError(err); setIsStreaming(false); finalizeStreamingBubble(); }
            );
        },
        [isStreaming, model]
    );

    // ─── Delete last pair ───────────────────────────────────
    const deleteLast = useCallback(async () => {
        if (!conversationIdRef.current || isStreaming) return;
        const result = await apiDeleteLast(conversationIdRef.current);
        if (result.messages) setMessages(result.messages);
    }, [isStreaming]);

    // ─── Load a conversation ────────────────────────────────
    const loadConversation = useCallback((conversation) => {
        conversationIdRef.current = conversation._id;
        setMessages(conversation.messages || []);
        setModel(conversation.model || 'gpt-4o');
        setError(null);
        setIsStreaming(false);
    }, []);

    const resetChat = useCallback(() => {
        conversationIdRef.current = null;
        setMessages([]);
        setError(null);
        setIsStreaming(false);
    }, []);

    return {
        messages,
        isStreaming,
        error,
        model,
        setModel,
        MODELS,
        sendMessage,
        regenerate,
        editLast,
        deleteLast,
        loadConversation,
        resetChat,
        setConversationId,
        getConversationId,
    };
};
