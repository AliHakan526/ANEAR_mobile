/**
 * Chat Routes
 *
 * API endpoints for Human-Robot Interaction (HRI) conversation logging
 */

const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const auth = require('../middleware/auth');
const dualAuth = require('../middleware/dualAuth');

/**
 * POST /api/v1/chats
 * Save a new chat message (called by robot/LLM)
 */
router.post('/', dualAuth, chatController.saveChatLog);

/**
 * GET /api/v1/chats/:robot_id
 * Get chat history for a robot (called by mobile app)
 */
router.get('/:robot_id', auth, chatController.getChatHistory);

module.exports = router;
