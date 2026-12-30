const { QueueToken } = require('../models/QueueToken');
const { Service } = require('../models/Service');
const { User } = require('../models/User');
const { getTodayDateString } = require('../utils/dateUtils');

/**
 * Deterministic backend waiting-time estimation engine.
 *
 * Formula:
 *   estimatedMinutes = currentRemainingMinutes + (customersAhead * effectiveDuration) / capacity
 *
 * - Uses historical completed token durations when at least 5 realistic records exist
 *   in the last 30 days, blended with the configured averageServiceDuration for stability.
 * - Falls back strictly to the service's configured averageServiceDuration otherwise.
 * - Never delegates numeric wait-time calculation to Gemini AI.
 */
const getEffectiveServiceDuration = async (service) => {
  const configured = Number(service.averageServiceDuration) || 15;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const stats = await QueueToken.aggregate([
    {
      $match: {
        service: service._id,
        status: 'COMPLETED',
        actualDurationMinutes: { $gte: 1, $lte: Math.max(configured * 4, 180) },
        completedAt: { $gte: thirtyDaysAgo },
      },
    },
    {
      $group: {
        _id: null,
        avgDuration: { $avg: '$actualDurationMinutes' },
        sampleSize: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0 && stats[0].sampleSize >= 5) {
    const historicalAvg = stats[0].avgDuration;
    // Blend 70% historical average + 30% configured baseline to prevent wild swings.
    const blended = Math.round(historicalAvg * 0.7 + configured * 0.3);
    return {
      effectiveDurationMinutes: Math.max(1, blended),
      configuredDurationMinutes: configured,
      historicalAverageMinutes: Math.round(historicalAvg * 10) / 10,
      sampleSize: stats[0].sampleSize,
      durationSource: 'historical',
    };
  }

  return {
    effectiveDurationMinutes: configured,
    configuredDurationMinutes: configured,
    historicalAverageMinutes: stats.length > 0 ? Math.round(stats[0].avgDuration * 10) / 10 : null,
    sampleSize: stats.length > 0 ? stats[0].sampleSize : 0,
    durationSource: 'configured',
  };
};

const getActiveStaffCapacity = async (service) => {
  if (!service.assignedStaff || service.assignedStaff.length === 0) return 1;
  // Because our queue enforces 1 active SERVING token per service counter at a time,
  // capacity scales conservatively with active counters (currently 1 per service queue).
  const activeCount = await User.countDocuments({
    _id: { $in: service.assignedStaff },
    role: 'STAFF',
    isActive: true,
  });
  return activeCount > 0 ? 1 : 1;
};

const calculateQueueEstimate = async ({
  service,
  queueDate = getTodayDateString(),
  targetToken = null,
  customersAheadOverride = null,
}) => {
  const serviceDoc = typeof service === 'string' || service._bsontype
    ? await Service.findById(service)
    : service;

  if (!serviceDoc) {
    return null;
  }

  const durationInfo = await getEffectiveServiceDuration(serviceDoc);
  const capacity = await getActiveStaffCapacity(serviceDoc);

  const servingToken = await QueueToken.findOne({
    service: serviceDoc._id,
    queueDate,
    status: 'SERVING',
  })
    .select('tokenNumber sequenceNumber calledAt status')
    .lean();

  let currentRemainingMinutes = 0;
  if (servingToken && servingToken.calledAt) {
    const elapsedMs = Date.now() - new Date(servingToken.calledAt).getTime();
    const elapsedMinutes = Math.max(0, elapsedMs / 60000);
    currentRemainingMinutes = Math.max(
      1,
      Math.round(durationInfo.effectiveDurationMinutes - elapsedMinutes)
    );
  } else if (servingToken) {
    currentRemainingMinutes = durationInfo.effectiveDurationMinutes;
  }

  let customersAhead = 0;
  if (customersAheadOverride !== null) {
    customersAhead = Math.max(0, customersAheadOverride);
  } else if (targetToken) {
    if (targetToken.status === 'SERVING') {
      return {
        estimatedMinutes: 0,
        isApproximate: true,
        customersAhead: 0,
        queuePosition: 0,
        currentlyServingToken: servingToken ? servingToken.tokenNumber : targetToken.tokenNumber,
        currentRemainingMinutes,
        effectiveDurationMinutes: durationInfo.effectiveDurationMinutes,
        configuredDurationMinutes: durationInfo.configuredDurationMinutes,
        historicalAverageMinutes: durationInfo.historicalAverageMinutes,
        sampleSize: durationInfo.sampleSize,
        durationSource: durationInfo.durationSource,
        capacity,
        note: 'Your token is currently being served.',
      };
    }
    if (['COMPLETED', 'CANCELLED', 'SKIPPED'].includes(targetToken.status)) {
      return {
        estimatedMinutes: 0,
        isApproximate: true,
        customersAhead: 0,
        queuePosition: 0,
        currentlyServingToken: servingToken ? servingToken.tokenNumber : null,
        currentRemainingMinutes,
        effectiveDurationMinutes: durationInfo.effectiveDurationMinutes,
        configuredDurationMinutes: durationInfo.configuredDurationMinutes,
        historicalAverageMinutes: durationInfo.historicalAverageMinutes,
        sampleSize: durationInfo.sampleSize,
        durationSource: durationInfo.durationSource,
        capacity,
        note: `Token status is ${targetToken.status}.`,
      };
    }

    customersAhead = await QueueToken.countDocuments({
      service: serviceDoc._id,
      queueDate,
      status: 'WAITING',
      sequenceNumber: { $lt: targetToken.sequenceNumber },
    });
  } else {
    customersAhead = await QueueToken.countDocuments({
      service: serviceDoc._id,
      queueDate,
      status: 'WAITING',
    });
  }

  // Only include currentRemainingMinutes when a token is actually serving
  const estimatedMinutes = Math.round(
    currentRemainingMinutes + (customersAhead * durationInfo.effectiveDurationMinutes) / capacity
  );

  return {
    estimatedMinutes: Math.max(0, estimatedMinutes),
    isApproximate: true,
    customersAhead,
    queuePosition: customersAhead + 1,
    currentlyServingToken: servingToken ? servingToken.tokenNumber : null,
    currentRemainingMinutes,
    effectiveDurationMinutes: durationInfo.effectiveDurationMinutes,
    configuredDurationMinutes: durationInfo.configuredDurationMinutes,
    historicalAverageMinutes: durationInfo.historicalAverageMinutes,
    sampleSize: durationInfo.sampleSize,
    durationSource: durationInfo.durationSource,
    capacity,
    note: `Approximate wait time based on ${
      durationInfo.durationSource === 'historical'
        ? `recent completed service times (${durationInfo.sampleSize} samples)`
        : 'configured average service duration'
    }.`,
  };
};

module.exports = {
  getEffectiveServiceDuration,
  calculateQueueEstimate,
};
