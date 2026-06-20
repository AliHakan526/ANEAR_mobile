const db = require('../config/db');

/**
 * Chat Controller
 *
 * Handles Human-Robot Interaction (HRI) conversation logging and retrieval
 */

/**
 * Save Chat Log
 * Robot or LLM sends a chat message to be stored
 * 
 * @route POST /api/v1/chats
 * @param {Object} req.body - { robot_id, speaker, message_text }
 * @returns {Object} - Saved chat record
 */
const saveChatLog = async (req, res) => {
  try {
    const { robot_id, speaker, message_text } = req.body;

    if (!robot_id || !speaker || !message_text) {
      return res.status(400).json({ error: 'robot_id, speaker, and message_text are required' });
    }

    const queryText = `
      INSERT INTO chat_records (robot_id, speaker, message_text)
      VALUES ($1, $2, $3)
      RETURNING id, robot_id, speaker, message_text, created_at
    `;

    const { rows } = await db.query(queryText, [robot_id, speaker, message_text]);

    return res.status(201).json({
      message: 'Chat log saved',
      chat: rows[0]
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

/**
 * Get Chat History
 * Mobile app retrieves conversation history for review
 * 
 * @route GET /api/v1/chats/:robot_id
 * @query {Number} limit - Number of messages to retrieve (default: 100)
 * @query {Number} offset - Pagination offset (default: 0)
 * @returns {Array} - List of chat messages
 */
const getChatHistory = async (req, res) => {
  try {
    const { robot_id } = req.params;
    const limit = Math.max(parseInt(req.query.limit, 10) || 100, 1);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);

    if (!robot_id) {
      return res.status(400).json({ error: 'robot_id is required' });
    }

    const queryText = `
      SELECT id, robot_id, speaker, message_text, created_at
      FROM chat_records
      WHERE robot_id = $1
      ORDER BY created_at DESC
      LIMIT $2
      OFFSET $3
    `;

    const { rows } = await db.query(queryText, [robot_id, limit, offset]);

    return res.status(200).json({
      robot_id,
      limit,
      offset,
      messages: rows
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

module.exports = {
  saveChatLog,
  getChatHistory
};
