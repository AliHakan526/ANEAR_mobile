const pool = require('./database');

/**
 * Simple DB helper that exposes a parameterized query method.
 * Usage: const db = require('../config/db'); await db.query(text, params);
 */
module.exports = {
  query: (text, params) => pool.query(text, params),
};
