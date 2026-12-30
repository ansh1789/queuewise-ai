const { User } = require('../models/User');
const ApiError = require('../utils/ApiError');
const { generateAuthToken } = require('../middleware/auth');

/**
 * Public registration ALWAYS assigns the CUSTOMER role regardless of client payload.
 */
const registerCustomer = async ({ name, email, phone, password }) => {
  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }

  const user = await User.create({
    name,
    email,
    phone,
    password,
    role: 'CUSTOMER', // Hardcoded for security — never trust user-submitted roles.
  });

  const token = generateAuthToken(user);
  return { user: user.toJSON(), token };
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email address or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email address or password.');
  }

  const token = generateAuthToken(user);
  return { user: user.toJSON(), token };
};

const updateUserProfile = async (userId, { name, phone }) => {
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;

  const user = await User.findByIdAndUpdate(userId, { $set: updates }, { returnDocument: 'after', runValidators: true });
  if (!user) throw new ApiError(404, 'User not found.');
  return user.toJSON();
};

const createStaffAccount = async ({ name, email, phone, password }) => {
  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    throw new ApiError(409, 'An account with this email address already exists.');
  }
  const staff = await User.create({
    name,
    email,
    phone,
    password,
    role: 'STAFF',
  });
  return staff.toJSON();
};

module.exports = {
  registerCustomer,
  loginUser,
  updateUserProfile,
  createStaffAccount,
};
