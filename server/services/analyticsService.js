const { User } = require('../models/User');
const { Service } = require('../models/Service');
const { Appointment } = require('../models/Appointment');
const { QueueToken } = require('../models/QueueToken');
const { getTodayDateString, getDateRangeFromFilter, formatTimeLabel } = require('../utils/dateUtils');

const getDashboardOverview = async () => {
  const today = getTodayDateString();

  const [
    totalCustomers,
    totalStaff,
    totalServices,
    activeServices,
    totalAppointments,
    todayAppointments,
    completedAppointments,
    cancelledAppointments,
    skippedAppointments,
    waitingTokensToday,
    servingTokensToday,
    servicesWithQueues,
  ] = await Promise.all([
    User.countDocuments({ role: 'CUSTOMER' }),
    User.countDocuments({ role: 'STAFF' }),
    Service.countDocuments(),
    Service.countDocuments({ isActive: true }),
    Appointment.countDocuments(),
    Appointment.countDocuments({ appointmentDate: today }),
    Appointment.countDocuments({ status: 'COMPLETED' }),
    Appointment.countDocuments({ status: 'CANCELLED' }),
    Appointment.countDocuments({ status: 'SKIPPED' }),
    QueueToken.countDocuments({ queueDate: today, status: 'WAITING' }),
    QueueToken.countDocuments({ queueDate: today, status: 'SERVING' }),
    Service.find({ isActive: true }).select('name category counterLabel averageServiceDuration dailyCapacity assignedStaff').lean(),
  ]);

  const queueCountsToday = await QueueToken.aggregate([
    { $match: { queueDate: today } },
    {
      $group: {
        _id: { service: '$service', status: '$status' },
        count: { $sum: 1 },
      },
    },
  ]);

  const servingTokens = await QueueToken.find({ queueDate: today, status: 'SERVING' })
    .select('service tokenNumber calledAt')
    .lean();
  const servingMap = new Map(servingTokens.map((t) => [t.service.toString(), t]));

  const liveQueues = servicesWithQueues.map((svc) => {
    const svcId = svc._id.toString();
    const getCount = (status) =>
      queueCountsToday.find((c) => c._id.service.toString() === svcId && c._id.status === status)?.count || 0;
    const serving = servingMap.get(svcId);
    return {
      _id: svc._id,
      name: svc.name,
      category: svc.category,
      counterLabel: svc.counterLabel,
      dailyCapacity: svc.dailyCapacity,
      averageServiceDuration: svc.averageServiceDuration,
      waiting: getCount('WAITING'),
      serving: getCount('SERVING'),
      completed: getCount('COMPLETED'),
      skipped: getCount('SKIPPED'),
      cancelled: getCount('CANCELLED'),
      currentlyServingToken: serving ? serving.tokenNumber : null,
      estimatedWaitMinutes: getCount('WAITING') * svc.averageServiceDuration,
    };
  });

  return {
    date: today,
    stats: {
      totalCustomers,
      totalStaff,
      totalServices,
      activeServices,
      totalAppointments,
      todayAppointments,
      activeQueueCount: waitingTokensToday + servingTokensToday,
      waitingTokens: waitingTokensToday,
      servingTokens: servingTokensToday,
      completedAppointments,
      cancelledAppointments,
      skippedAppointments,
    },
    liveQueues,
  };
};

/**
 * Generates real database-backed analytics aggregations for charts and AI insights.
 * Never includes personal customer information.
 */
const getAnalyticsData = async ({ range = '7d', startDate, endDate } = {}) => {
  const { startDate: fromDate, endDate: toDate } = getDateRangeFromFilter(range, startDate, endDate);
  const dateFilter = { $gte: fromDate, $lte: toDate };

  const [dailyTrendsRaw, serviceDistRaw, avgWaitByServiceRaw, peakHoursRaw, statusBreakdownRaw] =
    await Promise.all([
      // 1. Daily appointment trends
      Appointment.aggregate([
        { $match: { appointmentDate: dateFilter } },
        {
          $group: {
            _id: { date: '$appointmentDate', status: '$status' },
            count: { $sum: 1 },
          },
        },
        { $sort: { '_id.date': 1 } },
      ]),
      // 2. Service-wise appointment distribution
      Appointment.aggregate([
        { $match: { appointmentDate: dateFilter } },
        {
          $group: {
            _id: '$service',
            total: { $sum: 1 },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
            cancelled: { $sum: { $cond: [{ $eq: ['$status', 'CANCELLED'] }, 1, 0] } },
            skipped: { $sum: { $cond: [{ $eq: ['$status', 'SKIPPED'] }, 1, 0] } },
          },
        },
        {
          $lookup: {
            from: 'services',
            localField: '_id',
            foreignField: '_id',
            as: 'serviceDoc',
          },
        },
        { $unwind: '$serviceDoc' },
        {
          $project: {
            _id: 0,
            serviceId: '$_id',
            serviceName: '$serviceDoc.name',
            category: '$serviceDoc.category',
            configuredDuration: '$serviceDoc.averageServiceDuration',
            total: 1,
            completed: 1,
            cancelled: 1,
            skipped: 1,
          },
        },
        { $sort: { total: -1 } },
      ]),
      // 3. Average actual service / wait duration by service
      QueueToken.aggregate([
        {
          $match: {
            queueDate: dateFilter,
            status: 'COMPLETED',
            actualDurationMinutes: { $gt: 0 },
          },
        },
        {
          $group: {
            _id: '$service',
            avgServiceMinutes: { $avg: '$actualDurationMinutes' },
            completedCount: { $sum: 1 },
          },
        },
        {
          $lookup: {
            from: 'services',
            localField: '_id',
            foreignField: '_id',
            as: 'serviceDoc',
          },
        },
        { $unwind: '$serviceDoc' },
        {
          $project: {
            _id: 0,
            serviceId: '$_id',
            serviceName: '$serviceDoc.name',
            avgServiceMinutes: { $round: ['$avgServiceMinutes', 1] },
            configuredMinutes: '$serviceDoc.averageServiceDuration',
            completedCount: 1,
          },
        },
        { $sort: { avgServiceMinutes: -1 } },
      ]),
      // 4. Peak-hour queue analysis (grouped by hour of appointmentTime)
      Appointment.aggregate([
        { $match: { appointmentDate: dateFilter, status: { $ne: 'CANCELLED' } } },
        {
          $project: {
            hour: { $substr: ['$appointmentTime', 0, 2] },
          },
        },
        {
          $group: {
            _id: '$hour',
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      // 5. Completed vs cancelled vs active status totals
      Appointment.aggregate([
        { $match: { appointmentDate: dateFilter } },
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

  // Shape daily trends into continuous day array keyed by date
  const dayMap = new Map();
  for (const row of dailyTrendsRaw) {
    const d = row._id.date;
    if (!dayMap.has(d)) {
      dayMap.set(d, { date: d, total: 0, completed: 0, cancelled: 0, skipped: 0, active: 0 });
    }
    const entry = dayMap.get(d);
    entry.total += row.count;
    if (row._id.status === 'COMPLETED') entry.completed += row.count;
    else if (row._id.status === 'CANCELLED') entry.cancelled += row.count;
    else if (row._id.status === 'SKIPPED') entry.skipped += row.count;
    else entry.active += row.count;
  }

  const dailyTrends = Array.from(dayMap.values()).sort((a, b) => a.date.localeCompare(b.date));

  const peakHours = peakHoursRaw.map((h) => ({
    hour: `${h._id}:00`,
    label: formatTimeLabel(`${h._id}:00`),
    count: h.count,
  }));

  const statusTotals = {
    CONFIRMED: 0,
    IN_PROGRESS: 0,
    COMPLETED: 0,
    SKIPPED: 0,
    CANCELLED: 0,
  };
  for (const s of statusBreakdownRaw) {
    statusTotals[s._id] = s.count;
  }

  const totalAppointmentsInRange = Object.values(statusTotals).reduce((a, b) => a + b, 0);

  return {
    range: { fromDate, toDate, label: range },
    summary: {
      totalAppointments: totalAppointmentsInRange,
      completed: statusTotals.COMPLETED,
      cancelled: statusTotals.CANCELLED,
      skipped: statusTotals.SKIPPED,
      active: statusTotals.CONFIRMED + statusTotals.IN_PROGRESS,
      completionRate: totalAppointmentsInRange
        ? Math.round((statusTotals.COMPLETED / totalAppointmentsInRange) * 100)
        : 0,
      cancellationRate: totalAppointmentsInRange
        ? Math.round((statusTotals.CANCELLED / totalAppointmentsInRange) * 100)
        : 0,
    },
    dailyTrends,
    serviceDistribution: serviceDistRaw,
    averageWaitByService: avgWaitByServiceRaw,
    peakHours,
    statusComparison: [
      { name: 'Completed', value: statusTotals.COMPLETED, color: '#10b981' },
      { name: 'Cancelled', value: statusTotals.CANCELLED, color: '#ef4444' },
      { name: 'Skipped', value: statusTotals.SKIPPED, color: '#f59e0b' },
      { name: 'Active', value: statusTotals.CONFIRMED + statusTotals.IN_PROGRESS, color: '#4f46e5' },
    ],
  };
};

module.exports = {
  getDashboardOverview,
  getAnalyticsData,
};
