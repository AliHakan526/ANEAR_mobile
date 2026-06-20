/**
 * Alert Routes
 *
 * API endpoints for hazard alerts and danger notifications
 */

const express = require('express');
const router = express.Router();
const alertController = require('../controllers/alertController');
const auth = require('../middleware/auth');
const dualAuth = require('../middleware/dualAuth');

/**
 * POST /api/v1/alerts
 * Create a new alert (called by robot)
 */
router.post('/', dualAuth, alertController.createAlert);

/**
 * GET /api/v1/alerts/:robot_id
 * Get alert history for a specific robot (called by mobile app)
 */
router.get('/:robot_id', auth, alertController.getAlertHistory);

module.exports = router;
