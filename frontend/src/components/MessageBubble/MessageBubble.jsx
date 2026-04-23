import React, { useState } from 'react';
import { renderMarkdown } from '../../utils/formatters';
import { textToSpeech } from '../../services/api';
import './MessageBubble.css';

const MessageBubble = ({
    message,
    isLast,
    isLastUser,   // true only for the very last user message
    isStreaming,
    onRegenerate,
    onEdit,
    onDelete,
}) => {
    const { role, content, imageBase64, imageUrl } = message;
    const isUser = role === 'user';

    const [editing, setEditing] = useState(false);
    const [editText, setEditText] = useState(
        typeof content === 'string' ? content : (Array.isArray(content) ? content.find((c) => c.type === 'text')?.text || '' : '')
    );
    const [audioSrc, setAudioSrc] = useState(null);
    const [ttsLoading, setTtsLoading] = useState(false);
    const [copied, setCopied] = useState(false);
    const [imageLoading, setImageLoading] = useState(!!imageUrl);

    const textContent =
        typeof content === 'string'
            ? content
            : Array.isArray(content)
                ? content.find((c) => c.type === 'text')?.text || ''
                : '';

    const displayImageBase64 = imageBase64 || (Array.isArray(content) ? content.find((c) => c.type === 'image_url')?.image_url?.url : null);

    const handleCopy = () => {
        navigator.clipboard.writeText(textContent);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
    };

    const handleTTS = async () => {
        if (ttsLoading || !textContent) return;
        setTtsLoading(true);
        try {
            const blob = await textToSpeech(textContent, 'nova');
            const url = URL.createObjectURL(blob);
            setAudioSrc(url);
        } catch (e) {
            console.error('TTS error:', e);
        }
        setTtsLoading(false);
    };

    const handleEditSubmit = () => {
        if (editText.trim()) onEdit(editText.trim());
        setEditing(false);
    };

    return (
        <div className={`bubble ${isUser ? 'bubble--user' : 'bubble--assistant'}`}>
            {/* Avatar */}
            <div className="bubble__avatar">{isUser ? '👤' : '✦'}</div>

            <div className="bubble__body">
                {/* Attached image (user uploaded for vision) */}
                {displayImageBase64 && (
                    <img src={displayImageBase64} alt="Attached" className="bubble__attached-img" />
                )}

                {/* Edit mode */}
                {isUser && editing ? (
                    <div className="bubble__edit-area">
                        <textarea
                            className="bubble__edit-textarea"
                            value={editText}
                            onChange={(e) => setEditText(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleEditSubmit();
                                }
                            }}
                            rows={3}
                            autoFocus
                        />
                        <div className="bubble__edit-actions">
                            <button
                                className="bubble__edit-btn bubble__edit-btn--save"
                                onClick={handleEditSubmit}
                            >
                                Save & Submit
                            </button>
                            <button className="bubble__edit-btn" onClick={() => setEditing(false)}>
                                Cancel
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {isUser ? (
                            <p className="bubble__text">{textContent}</p>
                        ) : (
                            <div
                                className="bubble__markdown"
                                dangerouslySetInnerHTML={{ __html: renderMarkdown(textContent) }}
                            />
                        )}

                        {/* DALL-E or Pollinations generated image */}
                        {imageUrl && (
                            <div className="bubble__image-container">
                                {imageLoading && (
                                    <div className="bubble__image-loading">
                                        <span className="bubble__spinner" /> Rendering...
                                    </div>
                                )}
                                <img
                                    src={imageUrl}
                                    alt="Generated"
                                    className={`bubble__generated-img ${imageLoading ? 'hidden' : ''}`}
                                    onLoad={() => setImageLoading(false)}
                                    onError={() => setImageLoading(false)}
                                />
                            </div>
                        )}
                    </>
                )}

                {/* Streaming cursor */}
                {isStreaming && <span className="bubble__cursor" />}

                {/* TTS audio player */}
                {audioSrc && (
                    <audio controls autoPlay src={audioSrc} className="bubble__audio" />
                )}

                {/* Action bar — visible on hover */}
                {!editing && !isStreaming && (
                    <div className="bubble__actions">
                        <button className="bubble__action-btn" onClick={handleCopy} title="Copy">
                            {copied ? '✓ Copied' : '⎘ Copy'}
                        </button>

                        {!isUser && (
                            <>
                                <button
                                    className="bubble__action-btn"
                                    onClick={handleTTS}
                                    disabled={ttsLoading}
                                    title="Listen"
                                >
                                    {ttsLoading ? '…' : '🔊 Listen'}
                                </button>
                                {isLast && (
                                    <button
                                        className="bubble__action-btn"
                                        onClick={onRegenerate}
                                        title="Regenerate response"
                                    >
                                        ↻ Regenerate
                                    </button>
                                )}
                            </>
                        )}

                        {isUser && isLastUser && (
                            <>
                                <button
                                    className="bubble__action-btn"
                                    onClick={() => setEditing(true)}
                                    title="Edit message"
                                >
                                    ✎ Edit
                                </button>
                                <button
                                    className="bubble__action-btn bubble__action-btn--danger"
                                    onClick={onDelete}
                                    title="Delete message pair"
                                >
                                    ✕ Delete
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MessageBubble;
