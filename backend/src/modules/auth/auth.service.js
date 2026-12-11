const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../users/user.model');
const env = require('../../config/env');
const ApiError = require('../../utils/ApiError');
const { ROLES } = require('../../constants/domain');

function signAccessToken(user) {
  return jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

async function registerUser({ name, email, password, jobTitle, phone, department }) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  // First user created in a fresh database becomes Admin; subsequent self-registrations
  // receive the standard Sales Representative role to prevent privilege escalation.
  const userCount = await User.countDocuments();
  const assignedRole = userCount === 0 ? ROLES.ADMIN : ROLES.SALES_REP;

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: assignedRole,
    jobTitle: jobTitle || '',
    phone: phone || '',
    department: department || '',
  });

  const token = signAccessToken(user);
  return { token, user: user.toSafeObject() };
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signAccessToken(user);
  return { token, user: user.toSafeObject() };
}

async function updateOwnProfile(userId, updates) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (updates.name !== undefined) user.name = updates.name;
  if (updates.jobTitle !== undefined) user.jobTitle = updates.jobTitle;
  if (updates.phone !== undefined) user.phone = updates.phone;
  if (updates.department !== undefined) user.department = updates.department;

  if (updates.newPassword) {
    if (!updates.currentPassword) {
      throw new ApiError(400, 'Current password is required to set a new password');
    }
    const matches = await bcrypt.compare(updates.currentPassword, user.passwordHash);
    if (!matches) {
      throw new ApiError(400, 'Current password is incorrect');
    }
    user.passwordHash = await bcrypt.hash(updates.newPassword, 10);
  }

  await user.save();
  return user.toSafeObject();
}

module.exports = {
  signAccessToken,
  registerUser,
  loginUser,
  updateOwnProfile,
};
