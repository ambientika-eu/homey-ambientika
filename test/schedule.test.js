'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../lib/schedule');

const WEEK = {
  enabled: true,
  points: [
    { d: 0, t: '06:30', mode: 'smart' },
    { d: 0, t: '22:00', mode: 'night' },
    { d: 4, t: '7:05', mode: 'manual_heat_recovery', fan: 'high', hum: 'dry' },
    { d: 6, t: '23:59', mode: 'auto' },
  ],
};

test('clean schedule: invalid switch times dropped, times written HH:MM, in week order', () => {
  const s = S.cleanSchedule({
    enabled: true,
    points: [
      { d: 6, t: '23:59', mode: 'auto' },
      { d: 0, t: '06:30', mode: 'smart', fan: 'high' }, // no fixed step in Smart: fan dropped
      { d: 7, t: '06:30', mode: 'smart' },
      { d: 1, t: '24:00', mode: 'smart' },
      { d: 1, t: '08:60', mode: 'smart' },
      { d: 1, t: '', mode: 'smart' },
      { d: 1, t: '08:00', mode: 'off' }, // Off is the on/off switch, not a switch time
      { d: 1, t: '08:00', mode: 'turbo' },
      { d: 2, t: '9:00', mode: 'intake', fan: 'low', hum: 'wet' },
      null,
      'x',
    ],
  });
  assert.equal(s.enabled, true);
  assert.deepEqual(s.points, [
    { d: 0, t: '06:30', mode: 'smart' },
    { d: 2, t: '09:00', mode: 'intake', fan: 'low' },
    { d: 6, t: '23:59', mode: 'auto' },
  ]);
  assert.deepEqual(S.cleanSchedule(null), { enabled: false, points: [] });
  assert.equal(S.cleanSchedule({ enabled: 'yes', points: [] }).enabled, false);
});

test('clean schedule: the same day and time twice, the later entry counts', () => {
  const s = S.cleanSchedule({ points: [{ d: 3, t: '08:00', mode: 'smart' }, { d: 3, t: '8:00', mode: 'auto' }] });
  assert.deepEqual(s.points, [{ d: 3, t: '08:00', mode: 'auto' }]);
});

test('current switch time: same day, earlier day, across the week', () => {
  const { points } = S.cleanSchedule(WEEK);
  const at = (day, hhmm) => S.currentPoint(points, { day, minutes: S.minutesOf(hhmm) });
  assert.equal(at(0, '06:30').mode, 'smart', 'exactly at the switch time');
  assert.equal(at(0, '06:29').mode, 'auto', 'before the first switch time of the week: the last one of the week before');
  assert.equal(at(0, '00:00').mode, 'auto');
  assert.equal(at(0, '21:59').mode, 'smart');
  assert.equal(at(0, '22:00').mode, 'night');
  assert.equal(at(3, '12:00').mode, 'night', 'a day without switch times continues the day before');
  assert.equal(at(4, '07:04').mode, 'night');
  assert.deepEqual(at(4, '07:05'), { d: 4, t: '07:05', mode: 'manual_heat_recovery', fan: 'high', hum: 'dry' });
  assert.equal(at(6, '23:58').mode, 'manual_heat_recovery');
  assert.equal(at(6, '23:59').mode, 'auto');
  assert.equal(S.currentPoint([], { day: 0, minutes: 0 }), null);
});

test('next switch time and the minutes until it', () => {
  const { points } = S.cleanSchedule(WEEK);
  assert.deepEqual(S.nextPoint(points, { day: 0, minutes: S.minutesOf('06:00') }), { point: points[0], inMinutes: 30 });
  assert.equal(S.nextPoint(points, { day: 0, minutes: S.minutesOf('06:30') }).point.t, '22:00');
  const wrap = S.nextPoint(points, { day: 6, minutes: S.minutesOf('23:59') });
  assert.equal(wrap.point.t, '06:30');
  assert.equal(wrap.inMinutes, 6 * 60 + 31);
  const one = S.cleanSchedule({ points: [{ d: 2, t: '10:00', mode: 'smart' }] }).points;
  assert.equal(S.nextPoint(one, { day: 2, minutes: 600 }).inMinutes, 7 * 24 * 60, 'a single switch time comes again in a week');
});

test('local time in the time zone of Homey, also across the change to winter time', () => {
  // Monday 2026-11-30 05:30 UTC = 06:30 in Rome (CET), 00:30 in New York
  const d = new Date(Date.UTC(2026, 10, 30, 5, 30));
  assert.deepEqual(S.localTime(d, 'Europe/Rome'), { day: 0, minutes: 6 * 60 + 30 });
  assert.deepEqual(S.localTime(d, 'America/New_York'), { day: 0, minutes: 30 });
  assert.deepEqual(S.localTime(new Date(Date.UTC(2026, 10, 29, 23, 30)), 'Europe/Amsterdam'), { day: 0, minutes: 30 }, 'Sunday 23:30 UTC is Monday in Amsterdam');
  // Sunday 25 October 2026, 01:30 UTC = 02:30 CET after the clocks went back
  assert.deepEqual(S.localTime(new Date(Date.UTC(2026, 9, 25, 1, 30)), 'Europe/Berlin'), { day: 6, minutes: 2 * 60 + 30 });
  // midnight is 00, not 24
  assert.deepEqual(S.localTime(new Date(Date.UTC(2026, 11, 1, 23, 0)), 'Europe/Rome'), { day: 2, minutes: 0 });
  // unknown zone: local time of the process
  const local = S.localTime(d, 'Not/AZone');
  assert.equal(local.day, (d.getDay() + 6) % 7);
  assert.equal(local.minutes, d.getHours() * 60 + d.getMinutes());
});

test('key and values of a switch time', () => {
  const p = { d: 4, t: '07:05', mode: 'manual_heat_recovery', fan: 'high', hum: 'dry' };
  assert.equal(S.pointKey(p), '4-07:05-manual_heat_recovery-high-dry');
  assert.notEqual(S.pointKey(p), S.pointKey({ ...p, fan: 'low' }), 'a changed switch time is a new one');
  assert.deepEqual(S.valuesOf(p), { ambientika_operating_mode: 'manual_heat_recovery', ambientika_fan_speed: 'high', ambientika_humidity_level: 'dry' });
  assert.deepEqual(S.valuesOf({ d: 0, t: '06:30', mode: 'smart' }), { ambientika_operating_mode: 'smart' });
});
