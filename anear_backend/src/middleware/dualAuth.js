const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET;
const ROBOT_API_KEY = process.env.ROBOT_API_KEY;

module.exports = (req, res, next) => {
  // 1. Check for Robot API Key
  const robotKey = req.headers['x-robot-api-key'];
  if (robotKey && ROBOT_API_KEY && robotKey === ROBOT_API_KEY) {
    req.isRobot = true;
    return next();
  }

  // 2. Fall back to standard JWT auth
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Authorization header or x-robot-api-key' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.userId;
    req.isRobot = false;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};
