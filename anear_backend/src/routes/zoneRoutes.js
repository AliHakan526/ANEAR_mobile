/**
 * Zone Routes
 *
 * API endpoints for danger zone management and navigation safety
 */

const express = require('express');
const router = express.Router();
const zoneController = require('../controllers/zoneController');
const auth = require('../middleware/auth');

/**
 * POST /api/v1/zones
 * Backup danger zones after the robot updates its local map.
 */
router.post('/', auth, zoneController.backupZones);

/**
 * GET /api/v1/zones/:robot_id
 * Restore danger zones for robot initialization.
 */
router.get('/:robot_id', auth, zoneController.restoreZones);

module.exports = router;
