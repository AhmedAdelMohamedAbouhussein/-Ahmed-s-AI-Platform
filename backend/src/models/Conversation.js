const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema({
    role: {
        type: String,
        enum: ['user', 'assistant', 'system'],
        required: true,
    },
    content: {
        type: mongoose.Schema.Types.Mixed, // string or array (for vision messages)
        required: true,
    },
    imageUrl: { type: String, default: null },     // for DALL-E generated images
    audioUrl: { type: String, default: null },     // for TTS generated audio
    createdAt: { type: Date, default: Date.now },
});

const ConversationSchema = new mongoose.Schema(
    {
        title: { type: String, default: 'New Chat' },
        model: { type: String, default: 'gpt-4o' },
        messages: [MessageSchema],
        isDeleted: { type: Boolean, default: false },
    },
    { timestamps: true }
);

// Auto-generate title from first user message
ConversationSchema.methods.generateTitle = function () {
    const firstUserMsg = this.messages.find((m) => m.role === 'user');
    if (firstUserMsg) {
        const text =
            typeof firstUserMsg.content === 'string'
                ? firstUserMsg.content
                : firstUserMsg.content.find((c) => c.type === 'text')?.text || 'New Chat';
        this.title = text.slice(0, 60) + (text.length > 60 ? '…' : '');
    }
};

module.exports = mongoose.model('Conversation', ConversationSchema);
