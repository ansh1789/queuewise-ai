/**
 * Development & Demo Seed Script for QueueWise AI.
 * Populates MongoDB with realistic roles (Admin, Staff, Customers), 5 services,
 * 14 days of historical appointments/tokens for analytics, and today's live queue.
 *
 * Usage: cd server && npm run seed
 * Warning: clears existing collections before seeding when run directly.
 */
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const { User } = require('../models/User');
const { Service } = require('../models/Service');
const { Appointment } = require('../models/Appointment');
const { QueueToken } = require('../models/QueueToken');
const { QueueCounter } = require('../models/QueueCounter');
const { Notification } = require('../models/Notification');
const { formatDateString, getTodayDateString, generateServiceSlots } = require('./dateUtils');

const seed = async () => {
  await connectDB();
  console.log('Seeding QueueWise AI database...');

  await Promise.all([
    User.deleteMany({}),
    Service.deleteMany({}),
    Appointment.deleteMany({}),
    QueueToken.deleteMany({}),
    QueueCounter.deleteMany({}),
    Notification.deleteMany({}),
  ]);

  // 1. Create users (passwords are hashed automatically by User pre-save hook)
  const admin = await User.create({
    name: 'Aarav Mehta',
    email: 'admin@queuewise.ai',
    phone: '+91 98765 00001',
    password: 'Password123!',
    role: 'ADMIN',
  });

  const staffMembers = await User.create([
    {
      name: 'Priya Sharma',
      email: 'priya.staff@queuewise.ai',
      phone: '+91 98765 10001',
      password: 'Password123!',
      role: 'STAFF',
    },
    {
      name: 'Rohan Kulkarni',
      email: 'rohan.staff@queuewise.ai',
      phone: '+91 98765 10002',
      password: 'Password123!',
      role: 'STAFF',
    },
    {
      name: 'Neha Iyer',
      email: 'neha.staff@queuewise.ai',
      phone: '+91 98765 10003',
      password: 'Password123!',
      role: 'STAFF',
    },
  ]);

  const customers = await User.create([
    { name: 'Ananya Verma', email: 'ananya@example.com', phone: '+91 98111 22001', password: 'Password123!', role: 'CUSTOMER' },
    { name: 'Vikram Patel', email: 'vikram@example.com', phone: '+91 98111 22002', password: 'Password123!', role: 'CUSTOMER' },
    { name: 'Sneha Reddy', email: 'sneha@example.com', phone: '+91 98111 22003', password: 'Password123!', role: 'CUSTOMER' },
    { name: 'Kabir Nair', email: 'kabir@example.com', phone: '+91 98111 22004', password: 'Password123!', role: 'CUSTOMER' },
    { name: 'Meera Joshi', email: 'meera@example.com', phone: '+91 98111 22005', password: 'Password123!', role: 'CUSTOMER' },
    { name: 'Arjun Singh', email: 'arjun@example.com', phone: '+91 98111 22006', password: 'Password123!', role: 'CUSTOMER' },
  ]);

  // 2. Create 5 realistic services assigned to staff
  const services = await Service.create([
    {
      name: 'General Consultation',
      category: 'Healthcare',
      description: 'Routine medical checkups, follow-up consultations, and physician guidance without waiting in lobby lines.',
      averageServiceDuration: 15,
      openingTime: '09:00',
      closingTime: '18:00',
      slotDuration: 15,
      slotCapacity: 1,
      dailyCapacity: 32,
      counterLabel: 'Room 101',
      assignedStaff: [staffMembers[0]._id],
    },
    {
      name: 'Document Verification',
      category: 'Government & Legal',
      description: 'Identity verification, certificate attestation, and official paperwork validation at our express desk.',
      averageServiceDuration: 10,
      openingTime: '09:00',
      closingTime: '17:00',
      slotDuration: 15,
      slotCapacity: 1,
      dailyCapacity: 30,
      counterLabel: 'Counter B',
      assignedStaff: [staffMembers[1]._id],
    },
    {
      name: 'Banking Services',
      category: 'Finance',
      description: 'Account opening, KYC updates, demand drafts, and loan inquiry consultations with branch officers.',
      averageServiceDuration: 12,
      openingTime: '09:30',
      closingTime: '17:30',
      slotDuration: 15,
      slotCapacity: 1,
      dailyCapacity: 28,
      counterLabel: 'Desk 3',
      assignedStaff: [staffMembers[1]._id, staffMembers[2]._id],
    },
    {
      name: 'College Administration',
      category: 'Education',
      description: 'Transcript requests, fee clearances, ID card issuance, and academic advising appointments.',
      averageServiceDuration: 10,
      openingTime: '09:00',
      closingTime: '17:00',
      slotDuration: 15,
      slotCapacity: 1,
      dailyCapacity: 28,
      counterLabel: 'Window 2',
      assignedStaff: [staffMembers[2]._id],
    },
    {
      name: 'Customer Support',
      category: 'Support',
      description: 'Dedicated resolution desk for billing questions, technical issues, and service escalations.',
      averageServiceDuration: 12,
      openingTime: '09:00',
      closingTime: '19:00',
      slotDuration: 15,
      slotCapacity: 1,
      dailyCapacity: 34,
      counterLabel: 'Helpdesk A',
      assignedStaff: [staffMembers[0]._id, staffMembers[2]._id],
    },
  ]);

  // 3. Seed 14 days of historical records (past 13 days) for real analytics charts
  const counterMap = new Map();
  const bumpCounter = (serviceId, dateStr) => {
    const key = `${serviceId}_${dateStr}`;
    const next = (counterMap.get(key) || 0) + 1;
    counterMap.set(key, next);
    return next;
  };

  let seedRandom = 42;
  const rand = () => {
    seedRandom = (seedRandom * 1664525 + 1013904223) % 4294967296;
    return seedRandom / 4294967296;
  };

  for (let daysAgo = 13; daysAgo >= 1; daysAgo -= 1) {
    const dt = new Date();
    dt.setDate(dt.getDate() - daysAgo);
    const dateStr = formatDateString(dt);

    for (const svc of services) {
      const slots = generateServiceSlots(svc.openingTime, svc.closingTime, svc.slotDuration);
      // Create 2–5 realistic appointments per service per day, weighted toward morning/midday peak hours
      const count = 2 + Math.floor(rand() * 4);
      const chosenSlots = new Set();

      for (let i = 0; i < count; i += 1) {
        let slotIdx;
        if (rand() < 0.6) {
          // Peak hours bias: 10:00 - 13:00
          slotIdx = Math.min(slots.length - 1, 4 + Math.floor(rand() * 10));
        } else {
          slotIdx = Math.floor(rand() * slots.length);
        }
        const time = slots[slotIdx];
        if (chosenSlots.has(time)) continue;
        chosenSlots.add(time);

        const customer = customers[Math.floor(rand() * customers.length)];
        const statusRoll = rand();
        const status = statusRoll < 0.72 ? 'COMPLETED' : statusRoll < 0.88 ? 'CANCELLED' : 'SKIPPED';
        const tokenStatus = status;

        const seq = bumpCounter(svc._id, dateStr);
        const tokenNumber = `QW-${String(seq).padStart(3, '0')}`;

        const appt = await Appointment.create({
          customer: customer._id,
          service: svc._id,
          appointmentDate: dateStr,
          appointmentTime: time,
          notes: status === 'COMPLETED' ? 'Scheduled visit completed.' : '',
          status,
        });

        const baseCalled = new Date(`${dateStr}T${time}:00`);
        const variance = (rand() - 0.35) * 8;
        const actualDuration = Math.max(4, Math.round((svc.averageServiceDuration + variance) * 10) / 10);
        const completedAt = status === 'COMPLETED' ? new Date(baseCalled.getTime() + actualDuration * 60000) : null;

        const token = await QueueToken.create({
          tokenNumber,
          sequenceNumber: seq,
          service: svc._id,
          customer: customer._id,
          appointment: appt._id,
          queueDate: dateStr,
          status: tokenStatus,
          position: 0,
          calledAt: status === 'COMPLETED' || status === 'SKIPPED' ? baseCalled : null,
          completedAt,
          skippedAt: status === 'SKIPPED' ? baseCalled : null,
          actualDurationMinutes: status === 'COMPLETED' ? actualDuration : null,
        });

        appt.token = token._id;
        await appt.save();
      }
    }
  }

  // 4. Seed TODAY's live queue across services (active SERVING + WAITING + COMPLETED)
  const today = getTodayDateString();
  const todayPlans = [
    { svc: services[0], completed: 2, serving: true, waiting: 3 },
    { svc: services[1], completed: 1, serving: true, waiting: 2 },
    { svc: services[2], completed: 1, serving: false, waiting: 2 },
    { svc: services[3], completed: 2, serving: false, waiting: 2 },
    { svc: services[4], completed: 1, serving: true, waiting: 2 },
  ];

  let custCursor = 0;
  for (const plan of todayPlans) {
    const slots = generateServiceSlots(plan.svc.openingTime, plan.svc.closingTime, plan.svc.slotDuration);
    let slotCursor = 0;

    // Completed earlier today
    for (let i = 0; i < plan.completed; i += 1) {
      const cust = customers[custCursor % customers.length];
      custCursor += 1;
      const time = slots[slotCursor++ % slots.length];
      const seq = bumpCounter(plan.svc._id, today);
      const tokenNumber = `QW-${String(seq).padStart(3, '0')}`;
      const calledAt = new Date(Date.now() - (45 - i * 15) * 60000);
      const actualDuration = Math.max(5, plan.svc.averageServiceDuration + (i % 2 === 0 ? -1 : 2));
      const completedAt = new Date(calledAt.getTime() + actualDuration * 60000);

      const appt = await Appointment.create({
        customer: cust._id,
        service: plan.svc._id,
        appointmentDate: today,
        appointmentTime: time,
        status: 'COMPLETED',
      });
      const token = await QueueToken.create({
        tokenNumber,
        sequenceNumber: seq,
        service: plan.svc._id,
        customer: cust._id,
        appointment: appt._id,
        queueDate: today,
        status: 'COMPLETED',
        position: 0,
        calledAt,
        completedAt,
        actualDurationMinutes: actualDuration,
      });
      appt.token = token._id;
      await appt.save();
    }

    // Currently SERVING token
    if (plan.serving) {
      const cust = customers[custCursor % customers.length];
      custCursor += 1;
      const time = slots[slotCursor++ % slots.length];
      const seq = bumpCounter(plan.svc._id, today);
      const tokenNumber = `QW-${String(seq).padStart(3, '0')}`;

      const appt = await Appointment.create({
        customer: cust._id,
        service: plan.svc._id,
        appointmentDate: today,
        appointmentTime: time,
        status: 'IN_PROGRESS',
      });
      const token = await QueueToken.create({
        tokenNumber,
        sequenceNumber: seq,
        service: plan.svc._id,
        customer: cust._id,
        appointment: appt._id,
        queueDate: today,
        status: 'SERVING',
        position: 0,
        calledAt: new Date(Date.now() - 4 * 60000),
      });
      appt.token = token._id;
      await appt.save();
    }

    // WAITING tokens
    for (let i = 0; i < plan.waiting; i += 1) {
      const cust = customers[custCursor % customers.length];
      custCursor += 1;
      const time = slots[Math.min(slots.length - 1, Math.max(slotCursor++, slots.length - 8 + i))];
      const seq = bumpCounter(plan.svc._id, today);
      const tokenNumber = `QW-${String(seq).padStart(3, '0')}`;

      const appt = await Appointment.create({
        customer: cust._id,
        service: plan.svc._id,
        appointmentDate: today,
        appointmentTime: time,
        notes: 'Please notify when my turn approaches.',
        status: 'CONFIRMED',
      });
      const token = await QueueToken.create({
        tokenNumber,
        sequenceNumber: seq,
        service: plan.svc._id,
        customer: cust._id,
        appointment: appt._id,
        queueDate: today,
        status: 'WAITING',
        position: i + 1,
      });
      appt.token = token._id;
      await appt.save();
    }
  }

  // Persist QueueCounters
  const counterDocs = [];
  for (const [key, lastTokenNumber] of counterMap.entries()) {
    const [serviceId, queueDate] = key.split('_');
    counterDocs.push({ service: serviceId, queueDate, lastTokenNumber });
  }
  await QueueCounter.insertMany(counterDocs);

  // Welcome notifications
  await Notification.create([
    {
      recipient: customers[0]._id,
      title: 'Welcome to QueueWise AI',
      message: 'Track your live queue position, receive turn-approaching alerts, and ask our AI assistant anything about your appointments.',
      type: 'SYSTEM',
    },
    {
      recipient: admin._id,
      title: 'QueueWise AI Ready',
      message: 'Sample services, staff assignments, and 14 days of historical queue data have been initialized.',
      type: 'SYSTEM',
    },
  ]);

  console.log('\nSeed completed successfully!');
  console.log('Demo Accounts (Password for all: Password123!):');
  console.log('  ADMIN:    admin@queuewise.ai');
  console.log('  STAFF:    priya.staff@queuewise.ai (General Consultation, Customer Support)');
  console.log('  STAFF:    rohan.staff@queuewise.ai (Document Verification, Banking Services)');
  console.log('  STAFF:    neha.staff@queuewise.ai  (Banking Services, College Administration, Customer Support)');
  console.log('  CUSTOMER: ananya@example.com');
  console.log('  CUSTOMER: vikram@example.com\n');

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
