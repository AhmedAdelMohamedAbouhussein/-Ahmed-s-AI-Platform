const express = require('express');
const router = express.Router();
const {
  getAllConversations,
  getConversation,
  createConversation,
  deleteConversation,
  renameConversation,
} = require('../controllers/historyController');

router.get('/', getAllConversations);
router.get('/:id', getConversation);
router.post('/', createConversation);
router.delete('/:id', deleteConversation);
router.patch('/:id/title', renameConversation);

module.exports = router;
