const asyncHandler = require('../utils/asyncHandler');
const serviceService = require('../services/serviceService');

const getServices = asyncHandler(async (req, res) => {
  const { search, category, includeInactive, assigned } = req.query;
  const canSeeInactive = includeInactive === 'true' && req.user?.role === 'ADMIN';
  const assignedTo = assigned === 'me' && req.user?.role === 'STAFF' ? req.user._id : null;

  const services = await serviceService.listServices({
    search,
    category,
    includeInactive: canSeeInactive,
    assignedTo,
  });

  res.status(200).json({
    success: true,
    data: { services },
  });
});

const getService = asyncHandler(async (req, res) => {
  const service = await serviceService.getServiceById(req.params.id);
  res.status(200).json({
    success: true,
    data: { service },
  });
});

const getServiceSlots = asyncHandler(async (req, res) => {
  const availability = await serviceService.getAvailableSlots(req.params.id, req.query.date);
  res.status(200).json({
    success: true,
    data: availability,
  });
});

const createService = asyncHandler(async (req, res) => {
  const service = await serviceService.createService(req.body);
  res.status(201).json({
    success: true,
    message: 'Service created successfully.',
    data: { service },
  });
});

const updateService = asyncHandler(async (req, res) => {
  const service = await serviceService.updateService(req.params.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Service updated successfully.',
    data: { service },
  });
});

const deleteService = asyncHandler(async (req, res) => {
  const service = await serviceService.deleteService(req.params.id);
  res.status(200).json({
    success: true,
    message: 'Service deactivated successfully.',
    data: { service },
  });
});

module.exports = {
  getServices,
  getService,
  getServiceSlots,
  createService,
  updateService,
  deleteService,
};
