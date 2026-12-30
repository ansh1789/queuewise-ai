const asyncHandler = require('../utils/asyncHandler');
const analyticsService = require('../services/analyticsService');
const authService = require('../services/authService');
const { User } = require('../models/User');
const { Service } = require('../models/Service');
const { Appointment } = require('../models/Appointment');
const ApiError = require('../utils/ApiError');

const getDashboard = asyncHandler(async (_req, res) => {
  const data = await analyticsService.getDashboardOverview();
  res.status(200).json({
    success: true,
    data,
  });
});

const getAnalytics = asyncHandler(async (req, res) => {
  const { range = '7d', startDate, endDate } = req.query;
  const data = await analyticsService.getAnalyticsData({ range, startDate, endDate });
  res.status(200).json({
    success: true,
    data,
  });
});

const getUsers = asyncHandler(async (req, res) => {
  const { role = 'CUSTOMER', search = '' } = req.query;
  const filter = {};
  if (role && role !== 'ALL') filter.role = role;
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).lean();

  // Attach appointment counts per customer
  const apptCounts = await Appointment.aggregate([
    { $match: { customer: { $in: users.map((u) => u._id) } } },
    { $group: { _id: '$customer', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(apptCounts.map((c) => [c._id.toString(), c.count]));

  res.status(200).json({
    success: true,
    data: {
      users: users.map((u) => ({
        ...u,
        appointmentCount: countMap.get(u._id.toString()) || 0,
      })),
    },
  });
});

const getStaff = asyncHandler(async (_req, res) => {
  const [staff, services] = await Promise.all([
    User.find({ role: 'STAFF' }).sort({ createdAt: -1 }).lean(),
    Service.find().select('name category assignedStaff isActive').lean(),
  ]);

  const enrichedStaff = staff.map((member) => ({
    ...member,
    assignedServices: services
      .filter((s) => s.assignedStaff.some((id) => id.toString() === member._id.toString()))
      .map((s) => ({ _id: s._id, name: s.name, category: s.category, isActive: s.isActive })),
  }));

  res.status(200).json({
    success: true,
    data: { staff: enrichedStaff },
  });
});

const createStaff = asyncHandler(async (req, res) => {
  const staff = await authService.createStaffAccount(req.body);
  res.status(201).json({
    success: true,
    message: 'Staff account created successfully.',
    data: { staff },
  });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found.');
  if (user._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot deactivate your own admin account.');
  }

  user.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !user.isActive;
  await user.save();

  res.status(200).json({
    success: true,
    message: `Account ${user.isActive ? 'activated' : 'deactivated'} successfully.`,
    data: { user: user.toJSON() },
  });
});

module.exports = {
  getDashboard,
  getAnalytics,
  getUsers,
  getStaff,
  createStaff,
  toggleUserStatus,
};
