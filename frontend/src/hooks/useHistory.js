import { useState, useEffect, useCallback } from 'react';
import {
    fetchConversations,
    fetchConversation,
    createConversation,
    deleteConversation,
    renameConversation,
} from '../services/api';

export const useHistory = (onLoad) => {
    const [conversations, setConversations] = useState([]);
    const [activeId, setActiveId] = useState(null);
    const [loading, setLoading] = useState(false);

    // Load list on mount
    useEffect(() => {
        loadList();
    }, []);

    const loadList = async () => {
        setLoading(true);
        try {
            const data = await fetchConversations();
            setConversations(Array.isArray(data) ? data : []);
        } catch (e) {
            console.error('Failed to load history', e);
        }
        setLoading(false);
    };

    // Create a new conversation
    const newConversation = useCallback(async (model = 'gpt-4o') => {
        const conv = await createConversation(model);
        setConversations((prev) => [conv, ...prev]);
        setActiveId(conv._id);
        if (onLoad) onLoad(conv);
        return conv;
    }, [onLoad]);

    // Select an existing conversation
    const selectConversation = useCallback(async (id) => {
        setActiveId(id);
        const conv = await fetchConversation(id);
        if (onLoad) onLoad(conv);
    }, [onLoad]);

    // Delete a conversation
    const removeConversation = useCallback(async (id) => {
        await deleteConversation(id);
        setConversations((prev) => prev.filter((c) => c._id !== id));
        if (activeId === id) {
            setActiveId(null);
            if (onLoad) onLoad(null);
        }
    }, [activeId, onLoad]);

    // Rename a conversation
    const rename = useCallback(async (id, title) => {
        const updated = await renameConversation(id, title);
        setConversations((prev) =>
            prev.map((c) => (c._id === id ? { ...c, title: updated.title } : c))
        );
    }, []);

    // Called when streaming finishes and title may have been auto-generated
    const refreshTitle = useCallback((id, title) => {
        if (!id || !title) return;
        setConversations((prev) =>
            prev.map((c) => (c._id === id ? { ...c, title } : c))
        );
    }, []);

    return {
        conversations,
        activeId,
        loading,
        newConversation,
        selectConversation,
        removeConversation,
        rename,
        refreshTitle,
        loadList,
    };
};
