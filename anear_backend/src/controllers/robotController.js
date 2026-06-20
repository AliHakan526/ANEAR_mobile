const authController = require('./authController');

/**
 * Robot Controller
 *
 * Legacy pairing route — delegate to authController.register for secure handling.
 */
const registerAndPair = (req, res) => {
  // Delegate to authController.register which handles hashing, tokens and pairing
  return authController.register(req, res);
};

module.exports = {
  registerAndPair
};
