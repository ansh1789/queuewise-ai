const asyncHandler = require('../utils/asyncHandler');
const queueService = require('../services/queueService');
const { getTodayDateString, isValidDateString } = require('../utils/dateUtils');

const resolveDate = (dateParam) =>
  dateParam && isValidDateString(dateParam) ? dateParam : getTodayDateString();

const getServiceQueue = asyncHandler(async (req, res) => {
  const queueDate = resolveDate(req.query.date);
  const queue = await queueService.getQueueForService(req.params.serviceId, queueDate, req.user);
  res.status(200).json({
    success: true,
    data: { queue },
  });
});

const getMyToken = asyncHandler(async (req, res) => {
  const dateFilter = req.query.date && isValidDateString(req.query.date) ? req.query.date : null;
  const tokens = await queueService.getMyTokens(req.user._id, dateFilter);
  const activeToken =
    tokens.find((t) => t.status === 'SERVING') ||
    tokens.find((t) => t.status === 'WAITING' && t.queueDate === getTodayDateString()) ||
    tokens.find((t) => t.status === 'WAITING') ||
    null;

  res.status(200).json({
    success: true,
    data: { activeToken, tokens },
  });
});

const getEstimate = asyncHandler(async (req, res) => {
  const result = await queueService.getTokenEstimate(req.params.tokenId, req.user);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const callNext = asyncHandler(async (req, res) => {
  const queueDate = resolveDate(req.body.queueDate);
  const result = await queueService.callNextToken(req.body.serviceId, queueDate, req.user);
  res.status(200).json({
    success: true,
    message: `Now serving token ${result.token.tokenNumber}.`,
    data: result,
  });
});

const complete = asyncHandler(async (req, res) => {
  const queueDate = resolveDate(req.body.queueDate);
  const result = await queueService.completeToken({ ...req.body, queueDate }, req.user);
  res.status(200).json({
    success: true,
    message: `Token ${result.token.tokenNumber} marked as completed.`,
    data: result,
  });
});

const skip = asyncHandler(async (req, res) => {
  const queueDate = resolveDate(req.body.queueDate);
  const result = await queueService.skipToken({ ...req.body, queueDate }, req.user);
  res.status(200).json({
    success: true,
    message: `Token ${result.token.tokenNumber} skipped.`,
    data: result,
  });
});

const recall = asyncHandler(async (req, res) => {
  const queueDate = resolveDate(req.body.queueDate);
  const result = await queueService.recallToken({ ...req.body, queueDate }, req.user);
  res.status(200).json({
    success: true,
    message: result.reannounced
      ? `Re-announced token ${result.token.tokenNumber}.`
      : `Token ${result.token.tokenNumber} recalled and now serving.`,
    data: result,
  });
});

module.exports = {
  getServiceQueue,
  getMyToken,
  getEstimate,
  callNext,
  complete,
  skip,
  recall,
};
