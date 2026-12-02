'use strict';

/**
 * The weekly schedule kept in Homey, with the whole app against the stand-in cloud:
 * switching on, switch times, a unit that is off, flow cards, the list of units for the settings page.
 */

const { until, sleep } = require('./setup');
const test = require('node:test');
const assert = require('node:assert/strict');
const { startFakeCloud } = require('./fake-cloud');
const { createHomey } = require('./fake-homey');
const { SCHEDULE_TIMING } = require('../lib/schedule');

const AmbientikaApp = require('../app');
const VentilationDriver = require('../drivers/ventilation/driver');
const VentilationDevice = require('../drivers/ventilation/device');

const MASTER = 'A0B1C2D3E402'; // Flur, Master zone 0
const SLAVE = 'A0B1C2D3E401'; // Wohnzimmer, Slave zone 0
const MASTER2 = 'A0B1C2D3E404'; // Schlafzimmer Eltern, Master zone 1

/** Monday 30 November 2026 to Sunday 6 December 2026, time of Homey (Europe/Rome). */
const at = (day, hhmm) => new Date(`2026-${day === 0 ? '11-30' : `12-0${day}`}T${hhmm}:00+01:00`);

const WEEK = [
  { d: 0, t: '06:30', mode: 'smart' },
  { d: 0, t: '08:00', mode: 'intake', fan: 'low', hum: 'dry' },
  { d: 0, t: '22:00', mode: 'night' },
  { d: 2, t: '07:00', mode: 'auto' },
];

let fake;
test.before(async () => {
  fake = await startFakeCloud();
});
test.after(async () => fake.stop());

const worlds = [];
test.afterEach(async () => {
  for (const w of worlds.splice(0)) await w.app.onUninit();
  fake.reset();
});

async function world(language = 'de') {
  const homey = createHomey(language);
  homey.settings.set('host', fake.url);
  const app = new AmbientikaApp();
  app.homey = homey;
  homey.app = app;
  const w = { homey, app, clock: at(0, '09:00') };
  app.now = () => w.clock;
  await app.onInit();
  const driver = new VentilationDriver();
  driver.homey = homey;
  driver.devices = [];
  homey.drivers.list = { ventilation: driver };
  await driver.onInit();
  w.driver = driver;
  worlds.push(w);
  w.addSerials = async (...serials) => {
    const s = { handlers: {}, setHandler: (name, fn) => (s.handlers[name] = fn) };
    await driver.onPair(s);
    await s.handlers.login({ username: fake.USER, password: fake.PASSWORD });
    const list = await s.handlers.list_devices();
    const out = [];
    for (const serial of serials) {
      const d = new VentilationDevice(homey, driver, list.find((p) => p.data.id === serial));
      driver.devices.push(d);
      await d.onInit();
      out.push(d);
    }
    return out;
  };
  w.schedule = (serial, enabled, points = WEEK) => {
    const all = homey.settings.get('schedules') || {};
    all[serial] = { enabled, points };
    homey.settings.set('schedules', all);
  };
  w.run = (kind, id, args) => homey.runListeners[`${kind}.${id}`](args);
  w.tick = async () => {
    app.scheduleTick();
    await sleep(150);
    for (const d of driver.devices) await until(() => !d.scheduleBusy, 4000, 'schedule command done');
  };
  w.changes = () => fake.log.filter((l) => l.kind === 'change-mode');
  return w;
}

const shows = (d, cap, value) => until(() => d.getCapabilityValue(cap) === value, 4000, `${cap} = ${value}`);

test('switching on in Homey with the schedule on: the mode of the current switch time, not the last one', async () => {
  const w = await world();
  const [m] = await w.addSerials(MASTER);
  await shows(m, 'ambientika_operating_mode', 'smart');
  await m.userSets('ambientika_operating_mode', 'auto');
  await m.userSets('onoff', false);
  await shows(m, 'ambientika_operating_mode', 'off');
  w.schedule(MASTER, true);
  await w.tick();
  fake.clear();
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Off', 'saving the schedule does not switch a unit on');

  await m.userSets('onoff', true); // Monday 09:00: the switch time of 08:00 holds
  const st = fake.unit(MASTER).status;
  assert.deepEqual([st.operatingMode, st.fanSpeed, st.humidityLevel], ['Intake', 'Low', 'Dry']);
  assert.equal(w.changes().length, 1);
  await shows(m, 'ambientika_operating_mode', 'intake');
  assert.equal(m.getStore().scheduleKey, '0-08:00-intake-low-dry');
  await w.tick();
  assert.equal(w.changes().length, 1, 'the switch time that was started is not sent again');
  assert.ok(m.logs.some((l) => /Switched on with the weekly schedule: 08:00 intake/.test(l)));

  // Sunday night: the last switch time of the week before holds (Wednesday 07:00 Auto)
  await m.userSets('onoff', false);
  await shows(m, 'ambientika_operating_mode', 'off');
  w.clock = at(6, '23:00');
  await m.userSets('onoff', true);
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Auto');
});

test('switching on with the schedule off, or without switch times: back to the last mode as before', async () => {
  const w = await world();
  const [m] = await w.addSerials(MASTER);
  await shows(m, 'ambientika_operating_mode', 'smart');
  await m.userSets('ambientika_operating_mode', 'surveillance');
  await m.userSets('onoff', false);
  await shows(m, 'ambientika_operating_mode', 'off');
  await sleep(500); // the unit reports its last mode with the next reading
  w.schedule(MASTER, false);
  await m.userSets('onoff', true);
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Surveillance');
  await shows(m, 'ambientika_operating_mode', 'surveillance');

  await m.userSets('onoff', false);
  await shows(m, 'ambientika_operating_mode', 'off');
  await sleep(500);
  w.schedule(MASTER, true, []);
  await m.userSets('onoff', true);
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Surveillance');
});

test('switch times while the unit runs; a change by hand holds until the next one; off stays off', async () => {
  const w = await world();
  const [m] = await w.addSerials(MASTER);
  await shows(m, 'ambientika_operating_mode', 'smart');
  w.clock = at(0, '07:00');
  w.schedule(MASTER, true); // switched on while the unit runs: the current switch time starts
  await until(() => fake.unit(MASTER).status.operatingMode === 'Smart' && m.getStore().scheduleKey === '0-06:30-smart--');

  w.clock = at(0, '08:00');
  await w.tick();
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Intake');
  await shows(m, 'ambientika_operating_mode', 'intake');

  await m.userSets('ambientika_operating_mode', 'auto'); // by hand
  w.clock = at(0, '12:00');
  await w.tick();
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Auto', 'held until the next switch time');

  // the user switches off because it is very cold: the switch time of 22:00 passes, nothing is sent
  await m.userSets('onoff', false);
  await shows(m, 'ambientika_operating_mode', 'off');
  fake.clear();
  w.clock = at(0, '22:00');
  await w.tick();
  assert.equal(w.changes().length, 0);
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Off');
  assert.equal(m.getStore().scheduleKey, '0-22:00-night--', 'the passed switch time is noted');

  // switched on with the remote control: no switch time that is already over
  fake.set(MASTER, { operatingMode: 'Smart' });
  await shows(m, 'ambientika_operating_mode', 'smart');
  await w.tick();
  assert.equal(w.changes().length, 0);
  // the next switch time counts again
  w.clock = at(2, '07:00');
  await w.tick();
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Auto');
  assert.equal(w.changes().length, 1);
});

test('a switch time changed while it holds is sent; the schedule switched off sends nothing', async () => {
  const w = await world();
  const [m] = await w.addSerials(MASTER);
  await shows(m, 'ambientika_operating_mode', 'smart');
  w.clock = at(0, '09:00');
  w.schedule(MASTER, true);
  await until(() => fake.unit(MASTER).status.operatingMode === 'Intake');
  await w.tick();
  w.schedule(MASTER, true, WEEK.map((p) => (p.t === '08:00' ? { ...p, fan: 'high' } : p)));
  await until(() => fake.unit(MASTER).status.fanSpeed === 'High');
  await w.tick();

  w.schedule(MASTER, false);
  await w.tick();
  assert.equal(m.getStore().scheduleKey, null);
  fake.clear();
  w.clock = at(0, '22:00');
  await w.tick();
  assert.equal(w.changes().length, 0);
});

test('a switch time the cloud does not take is tried again later', async () => {
  const w = await world();
  const [m] = await w.addSerials(MASTER);
  await shows(m, 'ambientika_operating_mode', 'smart');
  const before = SCHEDULE_TIMING.retryS;
  SCHEDULE_TIMING.retryS = 0.6;
  try {
    w.clock = at(0, '08:30');
    fake.outage('500');
    w.schedule(MASTER, true);
    await until(() => m.errors.some((e) => /Weekly schedule: 08:00 intake not sent/.test(e)));
    fake.outage('ok');
    await w.tick();
    assert.equal(fake.unit(MASTER).status.operatingMode, 'Smart', 'waits before the next try');
    await sleep(700);
    await w.tick();
    assert.equal(fake.unit(MASTER).status.operatingMode, 'Intake');
    assert.equal(m.getStore().scheduleKey, '0-08:00-intake-low-dry');
  } finally {
    SCHEDULE_TIMING.retryS = before;
  }
});

test('flow cards: start and stop the weekly schedule, condition', async () => {
  const w = await world('de');
  const [m, s] = await w.addSerials(MASTER, SLAVE);
  await shows(m, 'ambientika_operating_mode', 'smart');
  await m.userSets('onoff', false);
  await shows(m, 'ambientika_operating_mode', 'off');

  await assert.rejects(w.run('actions', 'schedule_start', { device: m }), { message: w.homey.__('errors.scheduleEmpty') });
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Off');

  w.schedule(MASTER, false);
  assert.equal(await w.run('conditions', 'schedule_is_on', { device: m }), false);
  w.clock = at(0, '23:00');
  await w.run('actions', 'schedule_start', { device: m });
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Night', 'switched on in the mode of the current switch time');
  assert.equal(await w.run('conditions', 'schedule_is_on', { device: m }), true);
  assert.equal(w.homey.settings.get('schedules')[MASTER].enabled, true);
  await w.tick();
  assert.equal(w.changes().filter((c) => c.serial === MASTER).length, 2, 'off, start, nothing more');

  await w.run('actions', 'schedule_stop', { device: m });
  assert.equal(await w.run('conditions', 'schedule_is_on', { device: m }), false);
  assert.equal(fake.unit(MASTER).status.operatingMode, 'Night', 'keeps running');
  assert.equal(w.homey.settings.get('schedules')[MASTER].points.length, WEEK.length, 'the switch times stay');

  await assert.rejects(w.run('actions', 'schedule_start', { device: s }), { message: w.homey.__('errors.slave') });
  assert.equal(await w.run('conditions', 'schedule_is_on', { device: s }), false);
});

test('the settings page gets the Masters with a Homey device, also after renaming and deleting', async () => {
  const w = await world();
  const [m, s, m2] = await w.addSerials(MASTER, SLAVE, MASTER2);
  assert.deepEqual(w.homey.settings.get('units'), [
    { serial: MASTER, name: 'Flur' },
    { serial: MASTER2, name: 'Schlafzimmer Eltern' },
  ]);
  assert.ok(!w.homey.settings.get('units').some((u) => u.serial === s.serial), 'no Slave');
  m.name = 'Diele';
  await m.onRenamed('Diele');
  assert.equal(w.homey.settings.get('units')[0].name, 'Diele');
  await m2.onDeleted();
  w.driver.devices.splice(w.driver.devices.indexOf(m2), 1);
  assert.deepEqual(w.homey.settings.get('units'), [{ serial: MASTER, name: 'Diele' }]);
});
