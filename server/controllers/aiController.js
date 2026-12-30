const asyncHandler = require('../utils/asyncHandler');
const aiService = require('../services/aiService');

const chat = asyncHandler(async (req, res) => {
  const result = await aiService.chatWithAssistant(req.user, req.body);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const suggestSlot = asyncHandler(async (req, res) => {
  const result = await aiService.suggestSmartSlot(req.body);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const getAdminInsights = asyncHandler(async (req, res) => {
  const { range = '30d', startDate, endDate } = req.query;
  const result = await aiService.generateAdminInsights({ range, startDate, endDate });
  res.status(200).json({
    success: true,
    data: result,
  });
});

module.exports = { chat, suggestSlot, getAdminInsights };
