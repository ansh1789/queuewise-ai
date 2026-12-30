const { QueueToken } = require('../models/QueueToken');
const { QueueCounter } = require('../models/QueueCounter');
const { Appointment } = require('../models/Appointment');
const { Service } = require('../models/Service');
const ApiError = require('../utils/ApiError');
const { getTodayDateString } = require('../utils/dateUtils');
const { calculateQueueEstimate } = require('./waitTimeService');
const { createNotification } = require('./notificationService');
const { emitQueueUpdate, emitToUser } = require('../sockets');

/**
 * Generates the next unique sequential token for a (service, queueDate) pair
 * using MongoDB's atomic findOneAndUpdate + $inc on QueueCounter.
 */
const generateNextToken = async (serviceId, queueDate) => {
  const counter = await QueueCounter.findOneAndUpdate(
    { service: serviceId, queueDate },
    { $inc: { lastTokenNumber: 1 } },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
  );

  const sequenceNumber = counter.lastTokenNumber;
  const tokenNumber = `QW-${String(sequenceNumber).padStart(3, '0')}`;
  return { sequenceNumber, tokenNumber };
};

/**
 * Verifies that the requesting user is either an ADMIN or a STAFF member assigned to the service.
 */
const assertQueueManager = (service, user) => {
  if (!user) throw new ApiError(401, 'Authentication required.');
  if (user.role === 'ADMIN') return;
  if (user.role === 'STAFF') {
    const isAssigned = service.assignedStaff.some(
      (id) => (id._id ? id._id.toString() : id.toString()) === user._id.toString()
    );
    if (isAssigned) return;
  }
  throw new ApiError(403, 'You are not authorized to manage this service queue.');
};

/**
 * Recalculates sequential 1-based positions for all WAITING tokens in a service/date queue
 * and clears positions on non-waiting tokens.
 */
const recalculatePositions = async (serviceId, queueDate) => {
  const waitingTokens = await QueueToken.find({
    service: serviceId,
    queueDate,
    status: 'WAITING',
  })
    .sort({ sequenceNumber: 1 })
    .select('_id sequenceNumber position customer tokenNumber');

  if (waitingTokens.length > 0) {
    const bulkOps = waitingTokens.map((tok, index) => ({
      updateOne: {
        filter: { _id: tok._id },
        update: { $set: { position: index + 1 } },
      },
    }));
    await QueueToken.bulkWrite(bulkOps);
  }

  await QueueToken.updateMany(
    {
      service: serviceId,
      queueDate,
      status: { $ne: 'WAITING' },
      position: { $ne: 0 },
    },
    { $set: { position: 0 } }
  );

  return waitingTokens.map((tok, index) => ({
    ...tok.toObject(),
    position: index + 1,
  }));
};

/**
 * Builds both the sanitized public queue snapshot (no PII) and full staff snapshot.
 */
const buildQueueSnapshots = async (serviceId, queueDate = getTodayDateString()) => {
  const service = await Service.findById(serviceId).populate('assignedStaff', 'name email phone isActive');
  if (!service) throw new ApiError(404, 'Service not found.');

  const tokens = await QueueToken.find({ service: serviceId, queueDate })
    .sort({ sequenceNumber: 1 })
    .populate('customer', 'name email phone')
    .populate('appointment', 'appointmentDate appointmentTime notes status')
    .lean();

  const serving = tokens.find((t) => t.status === 'SERVING') || null;
  const waiting = tokens.filter((t) => t.status === 'WAITING');
  const completed = tokens.filter((t) => t.status === 'COMPLETED');
  const skipped = tokens.filter((t) => t.status === 'SKIPPED');
  const cancelled = tokens.filter((t) => t.status === 'CANCELLED');

  const baseEstimate = await calculateQueueEstimate({
    service,
    queueDate,
    customersAheadOverride: waiting.length,
  });

  const publicTokens = waiting.map((t, idx) => ({
    _id: t._id,
    tokenNumber: t.tokenNumber,
    sequenceNumber: t.sequenceNumber,
    status: t.status,
    position: idx + 1,
    customersAhead: idx,
    estimatedMinutes: Math.max(
      0,
      Math.round(
        (baseEstimate?.currentRemainingMinutes || 0) +
          idx * (baseEstimate?.effectiveDurationMinutes || service.averageServiceDuration)
      )
    ),
    appointmentTime: t.appointment?.appointmentTime || null,
  }));

  const publicSnapshot = {
    service: {
      _id: service._id,
      name: service.name,
      category: service.category,
      counterLabel: service.counterLabel,
      averageServiceDuration: service.averageServiceDuration,
      openingTime: service.openingTime,
      closingTime: service.closingTime,
    },
    queueDate,
    currentlyServing: serving
      ? {
          _id: serving._id,
          tokenNumber: serving.tokenNumber,
          calledAt: serving.calledAt,
          status: serving.status,
        }
      : null,
    waitingList: publicTokens,
    counts: {
      waiting: waiting.length,
      serving: serving ? 1 : 0,
      completed: completed.length,
      skipped: skipped.length,
      cancelled: cancelled.length,
      total: tokens.length,
    },
    estimate: baseEstimate,
    updatedAt: new Date().toISOString(),
  };

  const staffSnapshot = {
    ...publicSnapshot,
    currentlyServingDetailed: serving,
    tokens: tokens.map((t) => ({
      ...t,
      position: t.status === 'WAITING' ? waiting.findIndex((w) => w._id.toString() === t._id.toString()) + 1 : 0,
    })),
    assignedStaff: service.assignedStaff,
  };

  return { service, publicSnapshot, staffSnapshot };
};

const broadcastQueueState = async (serviceId, queueDate) => {
  const { publicSnapshot, staffSnapshot } = await buildQueueSnapshots(serviceId, queueDate);
  emitQueueUpdate(serviceId, queueDate, publicSnapshot, staffSnapshot);

  // Send targeted personal wait-time updates to waiting customers.
  const waitingDetailed = staffSnapshot.tokens.filter((t) => t.status === 'WAITING');
  for (const tok of waitingDetailed) {
    const publicEntry = publicSnapshot.waitingList.find((w) => w._id.toString() === tok._id.toString());
    if (tok.customer?._id && publicEntry) {
      emitToUser(tok.customer._id, 'token:updated', {
        tokenId: tok._id,
        tokenNumber: tok.tokenNumber,
        status: tok.status,
        position: publicEntry.position,
        customersAhead: publicEntry.customersAhead,
        estimatedMinutes: publicEntry.estimatedMinutes,
        currentlyServingToken: publicSnapshot.currentlyServing?.tokenNumber || null,
        queueDate,
        serviceId: serviceId.toString(),
      });
    }
  }

  return { publicSnapshot, staffSnapshot };
};

/**
 * Notify customers whose turn is approaching (position 1 or 2).
 */
const notifyApproachingCustomers = async (service, queueDate) => {
  const nextUp = await QueueToken.find({
    service: service._id,
    queueDate,
    status: 'WAITING',
    position: { $in: [1, 2] },
  }).select('_id customer tokenNumber position');

  for (const tok of nextUp) {
    if (tok.position === 1) {
      await createNotification({
        recipient: tok.customer,
        title: `You're next! (${tok.tokenNumber})`,
        message: `Token ${tok.tokenNumber} is next in line for ${service.name}. Please be ready at ${service.counterLabel}.`,
        type: 'TURN_APPROACHING',
        metadata: { tokenId: tok._id, tokenNumber: tok.tokenNumber, serviceId: service._id, queueDate },
      });
    }
  }
};

const getQueueForService = async (serviceId, queueDate = getTodayDateString(), user = null) => {
  const { service, publicSnapshot, staffSnapshot } = await buildQueueSnapshots(serviceId, queueDate);

  const isPrivileged =
    user &&
    (user.role === 'ADMIN' ||
      (user.role === 'STAFF' &&
        service.assignedStaff.some((s) => s._id.toString() === user._id.toString())));

  return isPrivileged ? staffSnapshot : publicSnapshot;
};

const getMyTokens = async (userId, queueDate = null) => {
  const filter = { customer: userId };
  if (queueDate) filter.queueDate = queueDate;

  const tokens = await QueueToken.find(filter)
    .sort({ queueDate: -1, sequenceNumber: -1 })
    .populate('service', 'name category counterLabel averageServiceDuration openingTime closingTime')
    .populate('appointment', 'appointmentDate appointmentTime notes status')
    .limit(20)
    .lean();

  const enriched = await Promise.all(
    tokens.map(async (tok) => {
      const estimate = await calculateQueueEstimate({
        service: tok.service._id,
        queueDate: tok.queueDate,
        targetToken: tok,
      });
      return { ...tok, estimate };
    })
  );

  return enriched;
};

const getTokenEstimate = async (tokenId, user) => {
  const token = await QueueToken.findById(tokenId)
    .populate('service', 'name category counterLabel averageServiceDuration assignedStaff')
    .populate('appointment', 'appointmentDate appointmentTime status');

  if (!token) throw new ApiError(404, 'Queue token not found.');

  const isOwner = token.customer.toString() === user._id.toString();
  const isAdmin = user.role === 'ADMIN';
  const isAssignedStaff =
    user.role === 'STAFF' &&
    token.service.assignedStaff.some((id) => id.toString() === user._id.toString());

  if (!isOwner && !isAdmin && !isAssignedStaff) {
    throw new ApiError(403, 'You do not have permission to view this token estimate.');
  }

  const estimate = await calculateQueueEstimate({
    service: token.service,
    queueDate: token.queueDate,
    targetToken: token,
  });

  return {
    token: {
      _id: token._id,
      tokenNumber: token.tokenNumber,
      status: token.status,
      position: token.position,
      queueDate: token.queueDate,
      calledAt: token.calledAt,
      completedAt: token.completedAt,
      service: {
        _id: token.service._id,
        name: token.service.name,
        counterLabel: token.service.counterLabel,
      },
      appointment: token.appointment,
    },
    estimate,
  };
};

const callNextToken = async (serviceId, queueDate = getTodayDateString(), user) => {
  const service = await Service.findById(serviceId);
  if (!service) throw new ApiError(404, 'Service not found.');
  assertQueueManager(service, user);

  const existingServing = await QueueToken.findOne({
    service: service._id,
    queueDate,
    status: 'SERVING',
  });

  if (existingServing) {
    throw new ApiError(
      409,
      `Token ${existingServing.tokenNumber} is currently being served. Please complete or skip it before calling the next token.`
    );
  }

  const nextCandidate = await QueueToken.findOne({
    service: service._id,
    queueDate,
    status: 'WAITING',
  }).sort({ sequenceNumber: 1 });

  if (!nextCandidate) {
    throw new ApiError(404, 'No waiting tokens left in this queue for the selected date.');
  }

  // Atomic transition guarded by status: 'WAITING' and partial unique SERVING index.
  const calledToken = await QueueToken.findOneAndUpdate(
    { _id: nextCandidate._id, status: 'WAITING' },
    { $set: { status: 'SERVING', calledAt: new Date(), position: 0 } },
    { returnDocument: 'after' }
  ).populate('customer', 'name email phone');

  if (!calledToken) {
    throw new ApiError(409, 'Queue state changed concurrently. Please try again.');
  }

  await Appointment.findByIdAndUpdate(calledToken.appointment, { $set: { status: 'IN_PROGRESS' } });
  await recalculatePositions(service._id, queueDate);

  await createNotification({
    recipient: calledToken.customer._id,
    title: `Now Serving: ${calledToken.tokenNumber}`,
    message: `Your turn has arrived for ${service.name}. Please proceed to ${service.counterLabel}.`,
    type: 'TOKEN_CALLED',
    metadata: {
      tokenId: calledToken._id,
      tokenNumber: calledToken.tokenNumber,
      serviceId: service._id,
      queueDate,
    },
  });

  emitToUser(calledToken.customer._id, 'token:called', {
    tokenId: calledToken._id,
    tokenNumber: calledToken.tokenNumber,
    serviceName: service.name,
    counterLabel: service.counterLabel,
    status: 'SERVING',
  });

  await notifyApproachingCustomers(service, queueDate);
  const { staffSnapshot } = await broadcastQueueState(service._id, queueDate);

  return { token: calledToken, queue: staffSnapshot };
};

const resolveTargetToken = async (tokenId, serviceId, queueDate, allowedStatuses) => {
  if (tokenId) {
    const token = await QueueToken.findById(tokenId);
    if (!token) throw new ApiError(404, 'Queue token not found.');
    return token;
  }
  const token = await QueueToken.findOne({
    service: serviceId,
    queueDate,
    status: { $in: allowedStatuses },
  }).sort({ calledAt: -1, sequenceNumber: 1 });
  if (!token) {
    throw new ApiError(404, 'No matching active token found for this queue.');
  }
  return token;
};

const completeToken = async ({ tokenId, serviceId, queueDate = getTodayDateString() }, user) => {
  const token = await resolveTargetToken(tokenId, serviceId, queueDate, ['SERVING']);
  const service = await Service.findById(token.service);
  if (!service) throw new ApiError(404, 'Service not found.');
  assertQueueManager(service, user);

  if (token.status !== 'SERVING') {
    throw new ApiError(400, `Cannot complete token ${token.tokenNumber} because its status is ${token.status}. Only a SERVING token can be completed.`);
  }

  const completedAt = new Date();
  const actualDurationMinutes = token.calledAt
    ? Math.max(1, Math.round(((completedAt - token.calledAt) / 60000) * 10) / 10)
    : service.averageServiceDuration;

  const updated = await QueueToken.findOneAndUpdate(
    { _id: token._id, status: 'SERVING' },
    { $set: { status: 'COMPLETED', completedAt, actualDurationMinutes, position: 0 } },
    { returnDocument: 'after' }
  );

  if (!updated) {
    throw new ApiError(409, 'Token status changed concurrently. Please refresh the queue.');
  }

  await Appointment.findByIdAndUpdate(updated.appointment, { $set: { status: 'COMPLETED' } });
  await recalculatePositions(service._id, updated.queueDate);

  await createNotification({
    recipient: updated.customer,
    title: `Service Completed (${updated.tokenNumber})`,
    message: `Thank you for visiting ${service.name}. Your token ${updated.tokenNumber} has been marked completed.`,
    type: 'TOKEN_COMPLETED',
    metadata: { tokenId: updated._id, tokenNumber: updated.tokenNumber, serviceId: service._id },
  });

  const { staffSnapshot } = await broadcastQueueState(service._id, updated.queueDate);
  return { token: updated, queue: staffSnapshot };
};

const skipToken = async ({ tokenId, serviceId, queueDate = getTodayDateString() }, user) => {
  const token = await resolveTargetToken(tokenId, serviceId, queueDate, ['SERVING']);
  const service = await Service.findById(token.service);
  if (!service) throw new ApiError(404, 'Service not found.');
  assertQueueManager(service, user);

  if (!['SERVING', 'WAITING'].includes(token.status)) {
    throw new ApiError(400, `Cannot skip token ${token.tokenNumber} with status ${token.status}.`);
  }

  const updated = await QueueToken.findOneAndUpdate(
    { _id: token._id, status: { $in: ['SERVING', 'WAITING'] } },
    { $set: { status: 'SKIPPED', skippedAt: new Date(), position: 0 } },
    { returnDocument: 'after' }
  );

  if (!updated) {
    throw new ApiError(409, 'Token status changed concurrently. Please refresh.');
  }

  await Appointment.findByIdAndUpdate(updated.appointment, { $set: { status: 'SKIPPED' } });
  await recalculatePositions(service._id, updated.queueDate);

  await createNotification({
    recipient: updated.customer,
    title: `Token Skipped (${updated.tokenNumber})`,
    message: `Your token ${updated.tokenNumber} for ${service.name} was skipped. Please contact ${service.counterLabel} staff to be recalled.`,
    type: 'TOKEN_SKIPPED',
    metadata: { tokenId: updated._id, tokenNumber: updated.tokenNumber, serviceId: service._id },
  });

  const { staffSnapshot } = await broadcastQueueState(service._id, updated.queueDate);
  return { token: updated, queue: staffSnapshot };
};

const recallToken = async ({ tokenId, serviceId, queueDate = getTodayDateString() }, user) => {
  const token = await resolveTargetToken(tokenId, serviceId, queueDate, ['SERVING', 'SKIPPED']);
  const service = await Service.findById(token.service);
  if (!service) throw new ApiError(404, 'Service not found.');
  assertQueueManager(service, user);

  if (token.status === 'COMPLETED' || token.status === 'CANCELLED') {
    throw new ApiError(400, `A ${token.status} token cannot be recalled.`);
  }

  if (token.status === 'SERVING') {
    // Re-announce currently serving token without changing state.
    await createNotification({
      recipient: token.customer,
      title: `Reminder: Token ${token.tokenNumber} Called`,
      message: `Please proceed immediately to ${service.counterLabel} for ${service.name}.`,
      type: 'TOKEN_RECALLED',
      metadata: { tokenId: token._id, tokenNumber: token.tokenNumber, serviceId: service._id },
    });
    emitToUser(token.customer, 'token:called', {
      tokenId: token._id,
      tokenNumber: token.tokenNumber,
      serviceName: service.name,
      counterLabel: service.counterLabel,
      status: 'SERVING',
      recalled: true,
    });
    const { staffSnapshot } = await broadcastQueueState(service._id, token.queueDate);
    return { token, queue: staffSnapshot, reannounced: true };
  }

  // Recalling a SKIPPED token into SERVING requires no other SERVING token active.
  const activeServing = await QueueToken.findOne({
    service: service._id,
    queueDate: token.queueDate,
    status: 'SERVING',
  });
  if (activeServing) {
    throw new ApiError(
      409,
      `Token ${activeServing.tokenNumber} is currently being served. Complete or skip it before recalling ${token.tokenNumber}.`
    );
  }

  const recalled = await QueueToken.findOneAndUpdate(
    { _id: token._id, status: 'SKIPPED' },
    { $set: { status: 'SERVING', calledAt: new Date(), skippedAt: null, position: 0 } },
    { returnDocument: 'after' }
  );

  if (!recalled) {
    throw new ApiError(409, 'Token status changed concurrently. Please refresh.');
  }

  await Appointment.findByIdAndUpdate(recalled.appointment, { $set: { status: 'IN_PROGRESS' } });
  await recalculatePositions(service._id, recalled.queueDate);

  await createNotification({
    recipient: recalled.customer,
    title: `Token Recalled: ${recalled.tokenNumber}`,
    message: `Your skipped token ${recalled.tokenNumber} has been recalled for ${service.name}. Proceed to ${service.counterLabel}.`,
    type: 'TOKEN_RECALLED',
    metadata: { tokenId: recalled._id, tokenNumber: recalled.tokenNumber, serviceId: service._id },
  });

  emitToUser(recalled.customer, 'token:called', {
    tokenId: recalled._id,
    tokenNumber: recalled.tokenNumber,
    serviceName: service.name,
    counterLabel: service.counterLabel,
    status: 'SERVING',
    recalled: true,
  });

  const { staffSnapshot } = await broadcastQueueState(service._id, recalled.queueDate);
  return { token: recalled, queue: staffSnapshot };
};

module.exports = {
  generateNextToken,
  assertQueueManager,
  recalculatePositions,
  buildQueueSnapshots,
  broadcastQueueState,
  getQueueForService,
  getMyTokens,
  getTokenEstimate,
  callNextToken,
  completeToken,
  skipToken,
  recallToken,
};
