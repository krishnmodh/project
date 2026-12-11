const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const User = require('../modules/users/user.model');

/**
 * Verifies the Bearer JWT and attaches the active user to req.user.
 */
async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new ApiError(401, 'Authentication token is required');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(401, 'Authentication token is required');
    }

    const payload = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(payload.sub).select('-passwordHash');
    if (!user) {
      throw new ApiError(401, 'User account no longer exists');
    }
    if (!user.isActive) {
      throw new ApiError(403, 'User account is deactivated');
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

/**
 * Enforces Role-Based Access Control (RBAC) on backend routes.
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied. Required role: ${allowedRoles.join(' or ')}`)
      );
    }
    return next();
  };
}

module.exports = {
  authenticate,
  authorize,
};
