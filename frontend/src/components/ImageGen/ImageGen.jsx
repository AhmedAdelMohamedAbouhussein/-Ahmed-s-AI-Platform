import React, { useState } from 'react';
import { generateImage } from '../../services/api';
import './ImageGen.css';

const SIZES = ['1024x1024', '1792x1024', '1024x1792'];

const PROVIDERS = [
    {
        id: 'pollinations',
        label: '⚡ Pollinations (Free)',
        models: [
            { id: 'flux', label: 'Flux — High Quality' },
            { id: 'turbo', label: 'Turbo — Fast' },
            { id: 'gptimage', label: 'GPT-Image' },
        ],
    },
    {
        id: 'dalle',
        label: '✦ DALL-E 3 (OpenAI)',
        models: [],
    },
];

const ImageGen = ({ onInsertToChat }) => {
    const [prompt, setPrompt] = useState('');
    const [size, setSize] = useState('1024x1024');
    const [provider, setProvider] = useState('pollinations');
    const [model, setModel] = useState('flux');
    const [loading, setLoading] = useState(false);
    const [imageLoading, setImageLoading] = useState(false);
    const [imageUrl, setImageUrl] = useState(null);
    const [error, setError] = useState(null);

    const currentProvider = PROVIDERS.find((p) => p.id === provider);

    const handleProviderChange = (newProvider) => {
        setProvider(newProvider);
        setImageUrl(null);
        setError(null);
        setImageLoading(false);
        // reset model to first of new provider (if any)
        const prov = PROVIDERS.find((p) => p.id === newProvider);
        if (prov?.models?.length) setModel(prov.models[0].id);
    };

    const handleGenerate = async () => {
        if (!prompt.trim() || loading) return;
        setLoading(true);
        setError(null);
        setImageUrl(null);
        setImageLoading(false);
        try {
            const result = await generateImage(prompt.trim(), size, provider, model);
            if (result.imageUrl) {
                setImageUrl(result.imageUrl + `&t=${Date.now()}`);
                setImageLoading(true); // Start loading the actual image binary
            } else {
                setError(result.error || 'Generation failed');
            }
        } catch (e) {
            setError(e.message);
        }
        setLoading(false);
    };

    return (
        <div className="image-gen">

            {/* Provider tabs */}
            <div className="image-gen__provider-tabs">
                {PROVIDERS.map((p) => (
                    <button
                        key={p.id}
                        className={`image-gen__provider-tab${provider === p.id ? ' active' : ''}`}
                        onClick={() => handleProviderChange(p.id)}
                    >
                        {p.label}
                    </button>
                ))}
            </div>

            <div className="image-gen__controls">
                <textarea
                    className="image-gen__prompt"
                    placeholder="Describe the image you want to generate…"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    rows={3}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleGenerate())}
                />
                <div className="image-gen__row">
                    {/* Model selector — only shown for Pollinations */}
                    {currentProvider?.models?.length > 0 && (
                        <select
                            className="image-gen__size"
                            value={model}
                            onChange={(e) => setModel(e.target.value)}
                            title="Image model"
                        >
                            {currentProvider.models.map((m) => (
                                <option key={m.id} value={m.id}>{m.label}</option>
                            ))}
                        </select>
                    )}

                    <select
                        className="image-gen__size"
                        value={size}
                        onChange={(e) => setSize(e.target.value)}
                        title="Output size"
                    >
                        {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>

                    <button
                        className="image-gen__btn"
                        onClick={handleGenerate}
                        disabled={!prompt.trim() || loading}
                    >
                        {loading
                            ? <><span className="image-gen__spinner" /> Sending…</>
                            : '🎨 Generate'}
                    </button>
                </div>
            </div>

            {provider === 'pollinations' && (
                <p className="image-gen__free-note">
                    ⚡ Using <strong>Pollinations.ai</strong> — 100% free, no API key required.
                </p>
            )}

            {error && <div className="image-gen__error">⚠️ {error}</div>}

            {imageUrl && (
                <div className="image-gen__result">
                    {imageLoading && (
                        <div className="image-gen__rendering">
                            <span className="image-gen__spinner" /> AI is rendering your image...
                        </div>
                    )}
                    <img
                        src={imageUrl}
                        alt="Generated"
                        className="image-gen__img"
                        onLoad={() => setImageLoading(false)}
                        onError={() => {
                            setError('Image failed to load. The prompt might be blocked or the service is busy.');
                            setImageLoading(false);
                        }}
                    />
                    {!imageLoading && (
                        <div className="image-gen__result-actions">
                            <a href={imageUrl} target="_blank" rel="noreferrer" download="generated.png" className="image-gen__action-btn">
                                ⬇ Download
                            </a>
                            {onInsertToChat && (
                                <button className="image-gen__action-btn" onClick={() => onInsertToChat(imageUrl, prompt)}>
                                    💬 Insert to chat
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};


export default ImageGen;

