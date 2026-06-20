/**
 * Robot Routes
 *
 * API endpoints for robot device management and status updates
 */

const express = require('express');
const router = express.Router();
const robotController = require('../controllers/robotController');

/**
 * POST /api/v1/robots/pair
 * Register a user and pair a robot in a one-time sign-in flow.
 */
router.post('/pair', robotController.registerAndPair);

module.exports = router;
