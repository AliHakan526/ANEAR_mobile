/**
 * Alert Controller
 *
 * Handles hazard alert creation from robot and alert history retrieval for mobile app
 */

/**
 * Create Alert
 * Called by robot when a hazard is detected (YOLO detection, etc.)
 * 
 * @route POST /api/v1/alerts
 * @param {Object} req.body - { robot_id, log_type, message, image_url }
 * @returns {Object} - Created alert details
 */
const db = require('../config/db');
const { Expo } = require('expo-server-sdk');

// Initialize a single Expo SDK client
const expo = new Expo();

/**
 * Send push notification using Expo push service.
 * Accepts either a single token or an array of tokens.
 */
const sendPushNotification = async (pushToken, message) => {
  if (!pushToken) return;
  const messages = [];
  const tokens = Array.isArray(pushToken) ? pushToken : [pushToken];

  for (const token of tokens) {
    if (!Expo.isExpoPushToken(token)) {
      console.warn('Invalid Expo push token:', token);
      continue;
    }
    messages.push({
      to: token,
      sound: 'default',
      body: message,
      data: { message }
    });
  }

  if (messages.length === 0) return;

  const chunks = expo.chunkPushNotifications(messages);
  const tickets = [];
  for (const chunk of chunks) {
    try {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      tickets.push(...ticketChunk);
    } catch (err) {
      console.error('Expo send error', err);
    }
  }
  // Note: for production you should persist tickets and later query receipts
  return tickets;
};

const createAlert = async (req, res) => {
  try {
    const { robot_id, log_type, message } = req.body;

    if (!robot_id || !log_type || !message) {
      return res.status(400).json({ error: 'robot_id, log_type and message are required' });
    }

    // Insert the alert into activity_logs using parameterized query
    const insertText = `
      INSERT INTO activity_logs (robot_id, log_type, message)
      VALUES ($1, $2, $3)
      RETURNING *
    `;
    const insertValues = [robot_id, log_type, message];

    const insertResult = await db.query(insertText, insertValues);
    const savedLog = insertResult.rows[0];

    // Lookup parent's FCM push token via robot -> user -> users
    const tokenQuery = `
      SELECT u.fcm_push_token
      FROM robots r
      JOIN users u ON r.user_id = u.id
      WHERE r.robot_id = $1
      LIMIT 1
    `;
    const tokenResult = await db.query(tokenQuery, [robot_id]);
    const fcmPushToken = tokenResult.rows[0] ? tokenResult.rows[0].fcm_push_token : null;

    // Trigger push notification hook (placeholder)
    try {
      await sendPushNotification(fcmPushToken, message);
    } catch (notifyErr) {
      // Log notification errors but don't fail the main request
      console.error('Push notification failed (simulation):', notifyErr.message || notifyErr);
    }

    return res.status(201).json({
      message: 'Alert created',
      data: savedLog
    });
  } catch (error) {
    console.error('createAlert error:', error);
    return res.status(500).json({ error: 'Failed to create alert', details: error.message });
  }
};

/**
 * Get Alert History
 * Retrieves paginated alert history for mobile app dashboard
 * 
 * @route GET /api/v1/alerts/:robot_id
 * @query {Number} limit - Number of alerts to retrieve (default: 50)
 * @query {Number} offset - Pagination offset (default: 0)
 * @query {String} log_type - Filter by alert type (optional)
 * @returns {Array} - List of alerts
 */
const getAlertHistory = async (req, res) => {
  try {
    const { robot_id } = req.params;
    const limit = Math.max(parseInt(req.query.limit, 10) || 50, 1);
    const offset = Math.max(parseInt(req.query.offset, 10) || 0, 0);
    const log_type = req.query.log_type;

    if (!robot_id) {
      return res.status(400).json({ error: 'robot_id is required' });
    }

    let queryText = `
      SELECT id, robot_id, log_type, message, created_at
      FROM activity_logs
      WHERE robot_id = $1
    `;
    let queryParams = [robot_id];
    
    if (log_type) {
      queryText += ` AND log_type = $2`;
      queryParams.push(log_type);
      queryText += ` ORDER BY created_at DESC LIMIT $3 OFFSET $4`;
      queryParams.push(limit, offset);
    } else {
      queryText += ` ORDER BY created_at DESC LIMIT $2 OFFSET $3`;
      queryParams.push(limit, offset);
    }

    const { rows } = await db.query(queryText, queryParams);

    res.status(200).json({
      robot_id,
      limit,
      offset,
      log_type,
      data: rows
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  createAlert,
  getAlertHistory
};
