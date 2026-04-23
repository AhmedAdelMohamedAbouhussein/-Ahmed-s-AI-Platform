import React from 'react';
import './ModelSelector.css';

const PROVIDERS = [
  {
    label: '✦ OpenAI',
    models: [
      { id: 'gpt-4o',        label: 'GPT-4o · Vision' },
      { id: 'gpt-4o-mini',   label: 'GPT-4o Mini · Vision' },
      { id: 'gpt-4-turbo',   label: 'GPT-4 Turbo · Vision' },
      { id: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
    ],
  },
  {
    label: '🌀 Google Gemini (Free)',
    models: [
      { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash · Vision' },
      { id: 'gemini-1.5-pro',   label: 'Gemini 1.5 Pro · Vision' },
      { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash · Vision' },
    ],
  },
  {
    label: '⚡ Groq (Free)',
    models: [
      { id: 'llama-3.3-70b-versatile',      label: 'Llama 3.3 70B Versatile' },
      { id: 'llama-3.2-11b-vision-preview',  label: 'Llama 3.2 11B · Vision' },
      { id: 'llama-3.2-90b-vision-preview',  label: 'Llama 3.2 90B · Vision' },
      { id: 'llama-3.1-8b-instant',         label: 'Llama 3.1 8B Instant' },
      { id: 'deepseek-r1-distill-llama-70b', label: 'DeepSeek R1 Distill 70B' },
      { id: 'mixtral-8x7b-32768',           label: 'Mixtral 8x7B' },
      { id: 'gemma2-9b-it',                 label: 'Gemma 2 9B' },
    ],
  },
  {
    label: '🏠 Local Ollama',
    models: [
      { id: 'ollama-llama3.2',    label: 'Llama 3.2 (Local)' },
      { id: 'ollama-mistral',     label: 'Mistral (Local)' },
      { id: 'ollama-phi3',        label: 'Phi-3 (Local)' },
      { id: 'ollama-deepseek-r1', label: 'DeepSeek R1 (Local)' },
    ],
  },
];

const ModelSelector = ({ model, onChange }) => {
  return (
    <div className="model-selector">
      <select
        id="model-select"
        className="model-selector__select"
        value={model}
        onChange={(e) => onChange(e.target.value)}
      >
        {PROVIDERS.map((provider) => (
          <optgroup key={provider.label} label={provider.label}>
            {provider.models.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </optgroup>
        ))}
      </select>
      <svg
        className="model-selector__chevron"
        width="12" height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
      >
        <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
};

export default ModelSelector;
