const express = require('express');
const router = express.Router();
const { streamChat, regenerate, editLastMessage, deleteLastMessages } = require('../controllers/chatController');

// Stream AI response for a conversation
router.post('/:conversationId/stream', streamChat);

// Regenerate last assistant response
router.post('/:conversationId/regenerate', regenerate);

// Edit last user message and re-stream
router.patch('/:conversationId/edit-last', editLastMessage);

// Delete last user + assistant message pair
router.delete('/:conversationId/delete-last', deleteLastMessages);

module.exports = router;
