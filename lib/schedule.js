'use strict';

/**
 * Weekly schedule kept in Homey.
 *
 * The weekly schedule of the Ambientika app ("Scheduled") runs in the Master unit and cannot be
 * switched on through the cloud interface this app uses. So Homey keeps a schedule of its own:
 * switch times per weekday, each with an operating mode (and a fan speed and humidity level where
 * they apply). A switch time holds until the next one, also across midnight and the week.
 *
 * What happens with it (see VentilationDevice):
 * - Switching the unit on in Homey while the schedule is on starts the mode of the current switch time.
 * - While the unit runs, every switch time sends its mode. A change by hand holds until the next switch time.
 * - While the unit is off nothing is sent: switch times that pass meanwhile are skipped.
 *
 * Stored in the app setting "schedules": { serial: { enabled: boolean, points: Point[] } }
 * Point: { d: 0..6 (Monday..Sunday), t: 'HH:MM', mode: id, fan?: id, hum?: id }
 * The ids are those of the capabilities (lib/values.js).
 */

/** How often Homey looks at the schedule, and how long it waits after a command failed. */
const SCHEDULE_TIMING = { tickS: 30, retryS: 300 };

const MINUTES_PER_DAY = 24 * 60;
const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;

/** Modes a switch time can start; Off is what the user does with the on/off switch. */
const SCHEDULE_MODES = ['smart', 'auto', 'manual_heat_recovery', 'night', 'away_home', 'surveillance', 'timed_expulsion', 'expulsion', 'intake', 'master_slave_flow', 'slave_master_flow'];
/** Modes with a fixed fan speed; in the others the unit chooses the speed itself. */
const FAN_MODES = ['manual_heat_recovery', 'timed_expulsion', 'expulsion', 'intake', 'master_slave_flow', 'slave_master_flow'];
const FANS = ['low', 'medium', 'high'];
const HUMIDITY_LEVELS = ['dry', 'normal', 'moist'];
const WEEKDAYS = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

/** Minutes after midnight of 'HH:MM', or null. */
function minutesOf(time) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(typeof time === 'string' ? time.trim() : '');
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

function timeOf(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/**
 * A valid switch time, or null.
 *
 * @param {object} p
 * @returns {{d: number, t: string, mode: string, fan?: string, hum?: string}|null}
 */
function cleanPoint(p) {
  if (!p || typeof p !== 'object') return null;
  const d = Number(p.d);
  const minutes = minutesOf(p.t);
  if (!Number.isInteger(d) || d < 0 || d > 6 || minutes === null) return null;
  if (!SCHEDULE_MODES.includes(p.mode)) return null;
  const point = { d, t: timeOf(minutes), mode: p.mode };
  if (FAN_MODES.includes(p.mode) && FANS.includes(p.fan)) point.fan = p.fan;
  if (HUMIDITY_LEVELS.includes(p.hum)) point.hum = p.hum;
  return point;
}

const weekMinute = (p) => p.d * MINUTES_PER_DAY + minutesOf(p.t);

/**
 * The schedule of one unit as it is used: valid switch times only, in order, one per day and time
 * (the last one counts).
 *
 * @param {*} raw what is stored
 * @returns {{enabled: boolean, points: object[]}}
 */
function cleanSchedule(raw) {
  const byTime = new Map();
  const list = raw && Array.isArray(raw.points) ? raw.points : [];
  for (const p of list) {
    const point = cleanPoint(p);
    if (point) byTime.set(weekMinute(point), point);
  }
  const points = [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([, p]) => p);
  return { enabled: !!(raw && raw.enabled === true), points };
}

/**
 * Weekday (0 = Monday) and minutes after midnight in a time zone.
 * Without a usable time zone: the local time of the process.
 *
 * @param {Date} date
 * @param {string} [timeZone] IANA name, as Homey gives it
 */
function localTime(date, timeZone) {
  if (typeof timeZone === 'string' && timeZone !== '') {
    try {
      const parts = new Intl.DateTimeFormat('en-US', { timeZone, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(date);
      const get = (type) => (parts.find((x) => x.type === type) || {}).value;
      const day = WEEKDAYS[get('weekday')];
      const hour = Number(get('hour')) % 24;
      const minute = Number(get('minute'));
      if (day !== undefined && Number.isFinite(hour) && Number.isFinite(minute)) return { day, minutes: hour * 60 + minute };
    } catch (e) {
      // unknown time zone: local time below
    }
  }
  return { day: (date.getDay() + 6) % 7, minutes: date.getHours() * 60 + date.getMinutes() };
}

/**
 * The switch time that holds at a moment: the last one at or before it in the week,
 * otherwise the last one of the week before.
 *
 * @param {object[]} points of cleanSchedule (in order)
 * @param {{day: number, minutes: number}} now
 * @returns {object|null}
 */
function currentPoint(points, now) {
  if (!points || points.length === 0) return null;
  const at = now.day * MINUTES_PER_DAY + now.minutes;
  let found = null;
  for (const p of points) {
    if (weekMinute(p) <= at) found = p;
    else break;
  }
  return found || points[points.length - 1];
}

/**
 * The next switch time after a moment, and the minutes until it.
 *
 * @returns {{point: object, inMinutes: number}|null}
 */
function nextPoint(points, now) {
  if (!points || points.length === 0) return null;
  const at = now.day * MINUTES_PER_DAY + now.minutes;
  const point = points.find((p) => weekMinute(p) > at) || points[0];
  const inMinutes = (weekMinute(point) - at + MINUTES_PER_WEEK) % MINUTES_PER_WEEK || MINUTES_PER_WEEK;
  return { point, inMinutes };
}

/** Identifies a switch time with what it sends: a changed switch time counts as a new one. */
function pointKey(p) {
  return p ? `${p.d}-${p.t}-${p.mode}-${p.fan || ''}-${p.hum || ''}` : '';
}

/** The capability values a switch time sets. */
function valuesOf(p) {
  const values = { ambientika_operating_mode: p.mode };
  if (p.fan) values.ambientika_fan_speed = p.fan;
  if (p.hum) values.ambientika_humidity_level = p.hum;
  return values;
}

module.exports = {
  SCHEDULE_TIMING,
  SCHEDULE_MODES,
  FAN_MODES,
  FANS,
  HUMIDITY_LEVELS,
  minutesOf,
  cleanPoint,
  cleanSchedule,
  localTime,
  currentPoint,
  nextPoint,
  pointKey,
  valuesOf,
};
