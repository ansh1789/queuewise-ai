/**
 * Date and time helpers using normalized YYYY-MM-DD queue dates and HH:mm 24h slots.
 * Uses local server timezone consistently for day-boundary queue management.
 */

const getTodayDateString = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDateString = (date) => {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const isValidDateString = (str) => {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
};

const isValidTimeString = (str) => {
  return typeof str === 'string' && /^([01]\d|2[0-3]):([0-5]\d)$/.test(str);
};

const timeToMinutes = (timeStr) => {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
};

const minutesToTime = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
};

const formatTimeLabel = (timeStr) => {
  const [h, m] = timeStr.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
};

const isPastDate = (dateStr) => {
  return dateStr < getTodayDateString();
};

const isSlotInPast = (dateStr, timeStr) => {
  if (isPastDate(dateStr)) return true;
  if (dateStr > getTodayDateString()) return false;
  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  return timeToMinutes(timeStr) <= currentMinutes;
};

const generateServiceSlots = (openingTime, closingTime, slotDuration) => {
  const start = timeToMinutes(openingTime);
  const end = timeToMinutes(closingTime);
  const duration = Math.max(5, Number(slotDuration) || 15);
  const slots = [];

  for (let current = start; current + duration <= end; current += duration) {
    slots.push(minutesToTime(current));
  }
  return slots;
};

const getDateRangeFromFilter = (range, startDate, endDate) => {
  const today = getTodayDateString();
  if (range === 'custom' && isValidDateString(startDate) && isValidDateString(endDate)) {
    return {
      startDate: startDate <= endDate ? startDate : endDate,
      endDate: startDate <= endDate ? endDate : startDate,
    };
  }
  const now = new Date();
  if (range === 'today') {
    return { startDate: today, endDate: today };
  }
  const days = range === '30d' ? 29 : 6; // default 7d inclusive
  const start = new Date(now);
  start.setDate(start.getDate() - days);
  return { startDate: formatDateString(start), endDate: today };
};

module.exports = {
  getTodayDateString,
  formatDateString,
  isValidDateString,
  isValidTimeString,
  timeToMinutes,
  minutesToTime,
  formatTimeLabel,
  isPastDate,
  isSlotInPast,
  generateServiceSlots,
  getDateRangeFromFilter,
};
