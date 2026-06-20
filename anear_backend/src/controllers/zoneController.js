const db = require('../config/db');

/**
 * Zone Controller
 *
 * Acts as a passive backup for robot-local navigation maps.
 */

/**
 * Backup Zones
 * Replace the stored danger zones for a robot with the latest data.
 *
 * @route POST /api/v1/zones
 * @param {Object} req.body - { robot_id, zones: [{ zone_name, coordinates }] }
 * @returns {Object} - Backup result
 */
const backupZones = async (req, res) => {
  try {
    const { robot_id, zones } = req.body;

    if (!robot_id || !Array.isArray(zones)) {
      return res.status(400).json({ error: 'robot_id and zones array are required' });
    }

    await db.query('DELETE FROM danger_zones WHERE robot_id = $1', [robot_id]);

    const insertText = `
      INSERT INTO danger_zones (robot_id, zone_name, coordinates)
      VALUES ($1, $2, $3)
    `;

    for (let i = 0; i < zones.length; i++) {
      const zone = zones[i];
      let { zone_name, coordinates } = zone;

      if (!zone_name) {
        zone_name = `Zone ${i + 1}`;
      }

      if (coordinates === undefined) {
        return res.status(400).json({ error: 'Each zone must include coordinates' });
      }

      await db.query(insertText, [robot_id, zone_name, coordinates]);
    }

    return res.status(201).json({
      message: 'Zones backed up successfully',
      robot_id,
      count: zones.length
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

/**
 * Restore Zones
 * Return the stored danger zone backup for robot initialization.
 *
 * @route GET /api/v1/zones/:robot_id
 * @returns {Object} - Retrieved zones
 */
const restoreZones = async (req, res) => {
  try {
    const { robot_id } = req.params;

    if (!robot_id) {
      return res.status(400).json({ error: 'robot_id is required' });
    }

    const queryText = `
      SELECT id, robot_id, zone_name, coordinates, created_at
      FROM danger_zones
      WHERE robot_id = $1
      ORDER BY id ASC
    `;

    const { rows } = await db.query(queryText, [robot_id]);

    return res.status(200).json({
      robot_id,
      zones: rows
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

module.exports = {
  backupZones,
  restoreZones
};
