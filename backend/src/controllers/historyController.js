const Conversation = require('../models/Conversation');

/**
 * GET /api/history
 * Returns all conversations (sorted newest first, messages excluded for list view).
 */
const getAllConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({ isDeleted: false })
      .select('title model createdAt updatedAt')
      .sort({ updatedAt: -1 });
    res.json(conversations);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/history/:id
 * Returns a single conversation with all messages.
 */
const getConversation = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      isDeleted: false,
    });
    if (!conversation) return res.status(404).json({ error: 'Conversation not found' });
    res.json(conversation);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/history
 * Creates a new empty conversation and returns it.
 */
const createConversation = async (req, res, next) => {
  try {
    const { model = 'gpt-4o' } = req.body;
    const conversation = await Conversation.create({ model, messages: [] });
    res.status(201).json(conversation);
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/history/:id
 * Soft-deletes a conversation.
 */
const deleteConversation = async (req, res, next) => {
  try {
    await Conversation.findByIdAndUpdate(req.params.id, { isDeleted: true });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
};

/**
 * PATCH /api/history/:id/title
 * Renames a conversation.
 */
const renameConversation = async (req, res, next) => {
  try {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: 'Title is required' });
    const conversation = await Conversation.findByIdAndUpdate(
      req.params.id,
      { title },
      { new: true }
    );
    res.json(conversation);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllConversations,
  getConversation,
  createConversation,
  deleteConversation,
  renameConversation,
};
