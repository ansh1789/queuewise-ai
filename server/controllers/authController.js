const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/authService');
const { setAuthCookie, clearAuthCookie, generateAuthToken } = require('../middleware/auth');

const register = asyncHandler(async (req, res) => {
  const { name, email, phone, password } = req.body;
  const { user, token } = await authService.registerCustomer({ name, email, phone, password });
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: { user, token },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await authService.loginUser({ email, password });
  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: { user, token },
  });
});

const getMe = asyncHandler(async (req, res) => {
  // Refresh a short-lived socket token in memory if the client restored via httpOnly cookie.
  const token = generateAuthToken(req.user);
  res.status(200).json({
    success: true,
    data: { user: req.user, token },
  });
});

const updateMe = asyncHandler(async (req, res) => {
  const user = await authService.updateUserProfile(req.user._id, req.body);
  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user },
  });
});

const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateMe,
  logout,
};
