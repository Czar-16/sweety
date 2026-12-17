export const SLOTS = Object.freeze({
  morning_fasting: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
});

export const SLOT_IDS = Object.keys(SLOTS);
export const MIN_GLUCOSE = 40;
export const MAX_GLUCOSE = 600;
export const DEFAULT_TIME_ZONE = 'Asia/Kolkata';

export function calendarDate(year, month, day) {
  return [String(year).padStart(4, '0'), String(month).padStart(2, '0'), String(day).padStart(2, '0')].join('-');
}

export function daysInMonth(year, month) {
  if (month === 2) return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function todayIn(timeZone = DEFAULT_TIME_ZONE, now = new Date()) {
  const format = new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const parts = Object.fromEntries(format.formatToParts(now).map(({ type, value }) => [type, value]));
  return calendarDate(Number(parts.year), Number(parts.month), Number(parts.day));
}

export function dateError(value, today) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Enter a valid date.';
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) {
    return 'Enter a valid date.';
  }
  if (value > today) return 'Date cannot be in the future.';
}

export function glucoseError(value) {
  if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
    return 'Please enter a glucose value.';
  }
  const numeric = typeof value === 'string' && /^\d+$/.test(value.trim()) ? Number(value) : value;
  if (!Number.isInteger(numeric) || numeric < MIN_GLUCOSE || numeric > MAX_GLUCOSE) {
    return 'Value must be between 40 and 600 mg/dl.';
  }
}

export function readingErrors(data, today, { partial = false } = {}) {
  const errors = {};
  if (!partial || Object.hasOwn(data, 'date')) {
    const error = dateError(data.date, today);
    if (error) errors.date = error;
  }
  if ((!partial || Object.hasOwn(data, 'timeSlot')) && !SLOT_IDS.includes(data.timeSlot)) {
    errors.timeSlot = 'Choose a valid time slot.';
  }
  if (!partial || Object.hasOwn(data, 'glucoseValue')) {
    const error = glucoseError(data.glucoseValue);
    if (error) errors.glucoseValue = error;
  }
  return errors;
}

export function previousMonth(date) {
  const [year, month] = date.split('-').map(Number);
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}
