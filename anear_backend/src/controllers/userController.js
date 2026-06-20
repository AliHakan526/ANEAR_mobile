const db = require('../config/db');

const setFcmToken = async (req, res) => {
  try {
    const userId = req.userId;
    const { fcm_push_token } = req.body;
    if (!fcm_push_token) return res.status(400).json({ error: 'fcm_push_token required' });
    await db.query('UPDATE users SET fcm_push_token = $1 WHERE id = $2', [fcm_push_token, userId]);
    return res.status(200).json({ message: 'FCM token saved' });
  } catch (err) {
    console.error('setFcmToken error', err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = { setFcmToken };
