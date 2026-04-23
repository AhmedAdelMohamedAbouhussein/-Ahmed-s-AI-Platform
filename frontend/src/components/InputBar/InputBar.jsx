import React, { useState, useRef, useCallback } from 'react';
import { fileToBase64 } from '../../utils/formatters';
import { speechToText } from '../../services/api';
import './InputBar.css';

const InputBar = ({ onSend, isStreaming, model, sidebarOpen, onModeChange }) => {
    const [text, setText] = useState('');
    const [imagePreview, setImagePreview] = useState(null);
    const [imageBase64, setImageBase64] = useState(null);
    const [isRecording, setIsRecording] = useState(false);
    const [mode, setMode] = useState('chat'); // 'chat' | 'image'
    const textareaRef = useRef(null);
    const fileInputRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    const chunksRef = useRef([]);

    const supportsVision = ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo'].includes(model) ||
        model.startsWith('gemini-') ||
        model.includes('vision');

    const [attachedFile, setAttachedFile] = useState(null);
    const fileContentRef = useRef('');
    const textFileInputRef = useRef(null);

    const autoResize = () => {
        const ta = textareaRef.current;
        if (!ta) return;
        ta.style.height = 'auto';
        ta.style.height = Math.min(ta.scrollHeight, 180) + 'px';
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    const handleSend = useCallback(() => {
        if ((!text.trim() && !imageBase64 && !fileContentRef.current) || isStreaming) return;

        let finalMessage = text.trim();
        if (fileContentRef.current) {
            finalMessage = `Attached File (${attachedFile.name}):\n\`\`\`\n${fileContentRef.current}\n\`\`\`\n\n${finalMessage}`;
        }

        onSend(finalMessage, imageBase64);
        setText('');
        setImagePreview(null);
        setImageBase64(null);
        setAttachedFile(null);
        fileContentRef.current = '';
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
    }, [text, imageBase64, attachedFile, isStreaming, onSend]);

    const handleFileAttach = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            fileContentRef.current = event.target.result;
            setAttachedFile({ name: file.name, size: file.size });
        };
        reader.readAsText(file);
        e.target.value = '';
    };

    const handleImageAttach = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Create a local object URL for preview
        setImagePreview(URL.createObjectURL(file));

        try {
            // Convert to base64 for API transmission
            const base64 = await fileToBase64(file);
            setImageBase64(base64);
        } catch (err) {
            console.error('Error reading image file:', err);
        }
        e.target.value = '';
    };


    const removeImage = () => {
        setImagePreview(null);
        setImageBase64(null);
    };

    const removeFile = () => {
        setAttachedFile(null);
        fileContentRef.current = '';
    };

    // ── Voice recording ──────────────────────────────────
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const mr = new MediaRecorder(stream);
            mediaRecorderRef.current = mr;
            chunksRef.current = [];
            mr.ondataavailable = (e) => chunksRef.current.push(e.data);
            mr.onstop = async () => {
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                stream.getTracks().forEach((t) => t.stop());
                try {
                    const result = await speechToText(blob);
                    if (result.text) {
                        setText((prev) => (prev ? prev + ' ' + result.text : result.text));
                        textareaRef.current?.focus();
                    }
                } catch (e) { console.error('STT error', e); }
            };
            mr.start();
            setIsRecording(true);
        } catch (e) {
            alert('Microphone access denied or unavailable.');
        }
    };

    const stopRecording = () => {
        mediaRecorderRef.current?.stop();
        setIsRecording(false);
    };

    return (
        <div className={`input-bar-wrapper ${sidebarOpen ? 'input-bar-wrapper--sidebar-open' : ''}`}>
            {/* Mode toggle */}
            <div className="input-bar__mode-tabs">
                <button
                    className={`input-bar__mode-tab ${mode === 'chat' ? 'input-bar__mode-tab--active' : ''}`}
                    onClick={() => { setMode('chat'); onModeChange?.('chat'); }}
                >💬 Chat</button>
                <button
                    className={`input-bar__mode-tab ${mode === 'image' ? 'input-bar__mode-tab--active' : ''}`}
                    onClick={() => { setMode('image'); onModeChange?.('image'); }}
                >🎨 Image Gen</button>
            </div>

            <div className="input-bar">
                {/* Image preview strip */}
                {imagePreview && (
                    <div className="input-bar__preview">
                        <img src={imagePreview} alt="Preview" className="input-bar__preview-img" />
                        <button className="input-bar__preview-remove" onClick={removeImage}>✕</button>
                    </div>
                )}

                {/* File preview strip */}
                {attachedFile && (
                    <div className="input-bar__file-preview">
                        <span className="input-bar__file-icon">📄</span>
                        <span className="input-bar__file-name">{attachedFile.name}</span>
                        <button className="input-bar__preview-remove" onClick={removeFile}>✕</button>
                    </div>
                )}

                <div className="input-bar__row">
                    {/* Attach image (vision models only) */}
                    {supportsVision && mode === 'chat' && (
                        <>
                            <button
                                className="input-bar__icon-btn"
                                onClick={() => fileInputRef.current?.click()}
                                title="Attach image"
                            >🖼️</button>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                style={{ display: 'none' }}
                                onChange={handleImageAttach}
                            />
                        </>
                    )}

                    {/* Attach file */}
                    {mode === 'chat' && (
                        <>
                            <button
                                className="input-bar__icon-btn"
                                onClick={() => textFileInputRef.current?.click()}
                                title="Attach file (.txt, .js, .py, etc.)"
                            >📎</button>
                            <input
                                ref={textFileInputRef}
                                type="file"
                                accept=".txt,.js,.jsx,.ts,.tsx,.py,.html,.css,.json,.md,.csv"
                                style={{ display: 'none' }}
                                onChange={handleFileAttach}
                            />
                        </>
                    )}

                    <textarea
                        ref={textareaRef}
                        className="input-bar__textarea"
                        placeholder={mode === 'image' ? 'Describe the image you want to generate…' : "Message Ahmed's Ai platform… (Shift+Enter for newline)"}
                        value={text}
                        onChange={(e) => { setText(e.target.value); autoResize(); }}
                        onKeyDown={handleKeyDown}
                        rows={1}
                        disabled={isStreaming}
                    />

                    {/* Voice button */}
                    {mode === 'chat' && (
                        <button
                            className={`input-bar__icon-btn ${isRecording ? 'input-bar__icon-btn--recording' : ''}`}
                            onClick={isRecording ? stopRecording : startRecording}
                            title={isRecording ? 'Stop recording' : 'Voice input'}
                        >{isRecording ? '⏹' : '🎙'}</button>
                    )}

                    {/* Send button */}
                    <button
                        className="input-bar__send-btn"
                        onClick={handleSend}
                        disabled={(!text.trim() && !imageBase64) || isStreaming}
                        title="Send"
                    >
                        {isStreaming ? (
                            <span className="input-bar__spinner" />
                        ) : (
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        )}
                    </button>
                </div>
            </div>

            <p className="input-bar__disclaimer">Ahmed's Ai platform can make mistakes. Consider checking important information.</p>
        </div>
    );
};

export default InputBar;
