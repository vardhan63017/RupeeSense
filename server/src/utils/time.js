// Timezone helpers. MVP supports fixed-offset zones (Asia/Kolkata = +05:30 always, no DST).
const OFFSET_MINUTES = { 'Asia/Kolkata': 330 };

export function tzOffsetMinutes(timezone) {
  return OFFSET_MINUTES[timezone] ?? 330;
}

function parseParts(dateLike) {
  if (dateLike instanceof Date) return { t: dateLike.getTime(), valid: !Number.isNaN(dateLike.getTime()) };
  if (typeof dateLike === 'string') {
    // Pure date strings (YYYY-MM-DD) must be treated as that calendar day in the user's zone.
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateLike)) return { dateOnly: dateLike };
    const t = Date.parse(dateLike);
    if (!Number.isNaN(t)) return { t };
  }
  return { valid: false };
}

function shiftToZone(ms, offsetMinutes) {
  return new Date(ms + offsetMinutes * 60 * 1000);
}

// Returns 'YYYY-MM-DD' in the given timezone for a Date or date-like input.
export function localDateString(dateLike, timezone = 'Asia/Kolkata') {
  const offset = tzOffsetMinutes(timezone);
  const parts = parseParts(dateLike);
  if (parts.dateOnly) return parts.dateOnly;
  const t = parts.t;
  if (parts.valid === false || t === undefined) throw new Error(`Invalid date: ${dateLike}`);
  const zoned = shiftToZone(t, offset);
  return zoned.toISOString().slice(0, 10);
}

// Parses a 'YYYY-MM-DD' string into the UTC Date at midnight of that local calendar day.
export function parseLocalDate(dateStr) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) throw new Error(`Invalid date string: ${dateStr}`);
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

// Calendar-day difference between two 'YYYY-MM-DD' strings (b - a).
export function daysBetween(a, b) {
  return Math.round((parseLocalDate(b).getTime() - parseLocalDate(a).getTime()) / 86400000);
}

export function addDays(dateStr, n) {
  const d = parseLocalDate(dateStr);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

// Current wall-clock date in the timezone.
export function todayLocal(timezone = 'Asia/Kolkata') {
  return localDateString(new Date(), timezone);
}

function timeToMinutes(hhmm) {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(hhmm);
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

// Current wall-clock time in 'HH:MM' for a timezone.
export function currentTimeInZone(date, timezone = 'Asia/Kolkata') {
  const offset = tzOffsetMinutes(timezone);
  const zoned = shiftToZone(date.getTime(), offset);
  return zoned.toISOString().slice(11, 16);
}

export function isNotificationTime(date, notificationTime, timezone) {
  const target = timeToMinutes(notificationTime);
  if (target === null) return false;
  return timeToMinutes(currentTimeInZone(date, timezone)) === target;
}

export function localNow(timezone = 'Asia/Kolkata') {
  return shiftToZone(Date.now(), tzOffsetMinutes(timezone));
}
