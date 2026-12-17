'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { until, sleep } = require('./setup');
const { FakeBroker } = require('./fake-broker');
const { AmbientikaMqtt, parseBroker, isBrokerAddress, toPacket } = require('../lib/mqtt');
const { Account } = require('../lib/account');
const { CloudError } = require('../lib/cloud');

const MASTER = 'A0B1C2D3E402';
const SLAVE = 'A0B1C2D3E401';
const state = (more = {}) => ({
  operating_mode: 'Smart',
  fan_speed: 'Medium',
  humidity_level: 'Normal',
  light_sensor_level: 'Low',
  temperature: 21,
  humidity: 55,
  air_quality: 'Good',
  humidity_alarm: false,
  filters_status: 'Good',
  night_alarm: false,
  device_role: 'Master',
  last_operating_mode: 'Night',
  zone_index: 0,
  ...more,
});

/** A broker with what a bridge keeps on it: two units of one zone, with their room names. */
async function bridge(options) {
  const broker = new FakeBroker(options);
  await broker.listen();
  broker.publish('ambientika/bridge/availability', 'online');
  broker.publish(`homeassistant/button/${MASTER}_reset_filter/config`, { device: { identifiers: [MASTER], name: 'Flur' } });
  broker.publish(`homeassistant/button/${SLAVE}_reset_filter/config`, { device: { identifiers: [SLAVE], name: 'Büro' } });
  broker.publish(`ambientika/${MASTER}/state`, state());
  broker.publish(`ambientika/${MASTER}/availability`, 'online');
  broker.publish(`ambientika/${SLAVE}/state`, state({ device_role: 'SlaveOppositeMaster', temperature: 19 }));
  broker.publish(`ambientika/${SLAVE}/availability`, 'online');
  broker.publish('ambientika/neuracell/state', { radon_protection: false });
  return broker;
}

const client = (broker, more = {}) => new AmbientikaMqtt({ broker: `127.0.0.1:${broker.port}`, settleMs: 80, timeoutS: 1, ...more });
const sets = (broker) => broker.received.filter((m) => m.topic.includes('/set/')).map((m) => `${m.topic.split('/').slice(1).join('/')}=${m.payload}`);

test('address of the broker', () => {
  assert.deepEqual(parseBroker('192.168.1.10'), { host: '192.168.1.10', port: 1883, secure: false, label: 'mqtt://192.168.1.10:1883' });
  assert.deepEqual(parseBroker(' mqtt://nas.local:1884/ '), { host: 'nas.local', port: 1884, secure: false, label: 'mqtt://nas.local:1884' });
  assert.deepEqual(parseBroker('mqtts://nas.local'), { host: 'nas.local', port: 8883, secure: true, label: 'mqtts://nas.local:8883' });
  assert.deepEqual(parseBroker('[fe80::1]:1883'), { host: 'fe80::1', port: 1883, secure: false, label: 'mqtt://[fe80::1]:1883' });
  assert.deepEqual(parseBroker('mqtt://haus@192.168.1.10'), { host: '192.168.1.10', port: 1883, secure: false, label: 'mqtt://192.168.1.10:1883', username: 'haus' });
  assert.equal(parseBroker('mqtt://mein%40haus@nas.local:1884').username, 'mein@haus');
  for (const bad of ['', '  ', 'http://x', 'host:0', 'host:70000', 'a b', 'host:port', 'mqtt://@host', 'mqtt://a:b@host', null, 7]) assert.equal(parseBroker(bad), null, String(bad));
  assert.equal(isBrokerAddress(' MQTT://192.168.1.10'), true);
  assert.equal(isBrokerAddress('mqtts://nas.local'), true);
  for (const mail of ['kunde@example.com', '192.168.1.10', '', null]) assert.equal(isBrokerAddress(mail), false, String(mail));
});

test('a state message as a status packet of the cloud', () => {
  assert.deepEqual(toPacket(state({ humidity_alarm: true })), {
    operatingMode: 'Smart',
    fanSpeed: 'Medium',
    humidityLevel: 'Normal',
    lightSensorLevel: 'Low',
    temperature: 21,
    humidity: 55,
    airQuality: 'Good',
    humidityAlarm: true,
    filtersStatus: 'Good',
    nightAlarm: false,
    deviceRole: 'Master',
    lastOperatingMode: 'Night',
  });
});

for (const chunked of [false, true]) {
  test(`units and status from the broker${chunked ? ', data arriving byte by byte' : ''}`, async () => {
    const broker = await bridge({ chunked });
    const mqtt = client(broker, { settleMs: chunked ? 400 : 80 });
    try {
      const units = await mqtt.units();
      assert.deepEqual(units, [
        { serial: SLAVE, name: 'Büro', role: 'SlaveOppositeMaster', zone: 0, type: '', room: 'Büro', house: '', houseId: 'mqtt' },
        { serial: MASTER, name: 'Flur', role: 'Master', zone: 0, type: '', room: 'Flur', house: '', houseId: 'mqtt' },
      ]);
      assert.equal((await mqtt.status(MASTER)).temperature, 21);
      assert.equal((await mqtt.status(SLAVE)).temperature, 19);
      broker.publish(`ambientika/${MASTER}/state`, state({ temperature: 23.5, operating_mode: 'Night' }));
      await until(async () => (await mqtt.status(MASTER)).temperature === 23.5, 2000, 'the new value');
      assert.equal((await mqtt.status(MASTER)).operatingMode, 'Night');
      assert.equal(broker.connects, 1);
    } finally {
      mqtt.close();
      await broker.close();
    }
  });
}

test('a unit the bridge reports offline, an unknown unit, a bridge that is offline', async () => {
  const broker = await bridge();
  const mqtt = client(broker);
  try {
    await mqtt.signIn();
    broker.publish(`ambientika/${SLAVE}/availability`, 'offline');
    await sleep(60);
    await assert.rejects(mqtt.status(SLAVE), (e) => e instanceof CloudError && e.status === 404 && /offline/.test(e.message));
    await assert.rejects(mqtt.status('FFFFFFFFFFFF'), (e) => e instanceof CloudError && /no status/.test(e.message));
    assert.equal((await mqtt.status(MASTER)).temperature, 21);
    broker.publish('ambientika/bridge/availability', 'offline');
    await sleep(60);
    await assert.rejects(mqtt.status(MASTER), (e) => e instanceof CloudError && /bridge is offline/.test(e.message));
  } finally {
    mqtt.close();
    await broker.close();
  }
});

test('commands: only what changes is sent, in the order mode, fan, humidity, light', async () => {
  const broker = await bridge();
  const mqtt = client(broker);
  try {
    await mqtt.signIn();
    await mqtt.changeMode(MASTER, { operatingMode: 'Night', fanSpeed: 'Medium', humidityLevel: 'Normal', lightSensorLevel: 'Low' });
    await until(() => sets(broker).length === 1);
    assert.deepEqual(sets(broker), [`${MASTER}/set/operating_mode=Night`]);

    // the unit has not reported Night yet: the next command builds on what was sent
    broker.received.length = 0;
    await mqtt.changeMode(MASTER, { operatingMode: 'Night', fanSpeed: 'High', humidityLevel: 'Dry', lightSensorLevel: 'Medium' });
    await until(() => sets(broker).length === 3);
    assert.deepEqual(sets(broker), [`${MASTER}/set/fan_speed=High`, `${MASTER}/set/humidity_level=Dry`, `${MASTER}/set/light_sensor_level=Medium`]);

    // back to what the unit still reports: sent, because High was sent a moment ago
    broker.received.length = 0;
    await mqtt.changeMode(MASTER, { operatingMode: 'Night', fanSpeed: 'Medium', humidityLevel: 'Dry', lightSensorLevel: 'Medium' });
    await until(() => sets(broker).length === 1);
    assert.deepEqual(sets(broker), [`${MASTER}/set/fan_speed=Medium`]);

    // the unit reports everything: the same combination again still sends the mode, so a command is never swallowed
    broker.publish(`ambientika/${MASTER}/state`, state({ operating_mode: 'Night', fan_speed: 'Medium', humidity_level: 'Dry', light_sensor_level: 'Medium' }));
    await sleep(60);
    broker.received.length = 0;
    await mqtt.changeMode(MASTER, { operatingMode: 'Night', fanSpeed: 'Medium', humidityLevel: 'Dry', lightSensorLevel: 'Medium' });
    await until(() => sets(broker).length === 1);
    assert.deepEqual(sets(broker), [`${MASTER}/set/operating_mode=Night`]);

    // a light sensor level the unit does not have is left out
    broker.received.length = 0;
    await mqtt.changeMode(MASTER, { operatingMode: 'Off', fanSpeed: 'Medium', humidityLevel: 'Dry', lightSensorLevel: 'NotAvailable' });
    await until(() => sets(broker).length === 1);
    assert.deepEqual(sets(broker), [`${MASTER}/set/operating_mode=Off`]);

    broker.received.length = 0;
    await mqtt.resetFilter(MASTER);
    await until(() => sets(broker).length === 1);
    assert.deepEqual(sets(broker), [`${MASTER}/set/reset_filter=PRESS`]);

    await assert.rejects(mqtt.changeMode(MASTER, { operatingMode: 'Boost', fanSpeed: 'Medium', humidityLevel: 'Dry' }), (e) => e instanceof CloudError && e.kind === 'format');
  } finally {
    mqtt.close();
    await broker.close();
  }
});

test('user name and password: accepted, refused', async () => {
  const broker = await bridge({ username: 'haus', password: 'geheim' });
  const good = client(broker, { username: 'haus', password: 'geheim' });
  const bad = client(broker, { username: 'haus', password: 'falsch' });
  try {
    assert.equal((await good.units()).length, 2);
    // the user name as part of the address
    const inAddress = new AmbientikaMqtt({ broker: `mqtt://haus@127.0.0.1:${broker.port}`, password: 'geheim', settleMs: 80, timeoutS: 1 });
    assert.equal((await inAddress.units()).length, 2);
    assert.equal(inAddress.host, `mqtt://127.0.0.1:${broker.port}`);
    inAddress.close();
    await assert.rejects(bad.signIn(), (e) => e instanceof CloudError && e.kind === 'auth' && /user name and password/.test(e.message));
  } finally {
    good.close();
    bad.close();
    await broker.close();
  }
});

test('no broker, a broker without a bridge, an address that cannot be read', async () => {
  const broker = new FakeBroker();
  await broker.listen();
  const empty = client(broker);
  const port = broker.port;
  try {
    await assert.rejects(empty.units(), (e) => e instanceof CloudError && /no Ambientika units on the MQTT broker/.test(e.message));
  } finally {
    empty.close();
    await broker.close();
  }
  const nobody = new AmbientikaMqtt({ broker: `127.0.0.1:${port}`, settleMs: 50, timeoutS: 1 });
  await assert.rejects(nobody.signIn(), (e) => e instanceof CloudError && e.kind === 'network' && /no connection to the MQTT broker/.test(e.message));
  nobody.close();
  const unreadable = new AmbientikaMqtt({ broker: 'http://x' });
  await assert.rejects(unreadable.signIn(), (e) => e instanceof CloudError && e.kind === 'format');
});

test('the broker restarts: the next call connects again and has the values again', async () => {
  const broker = await bridge();
  const mqtt = client(broker);
  try {
    assert.equal((await mqtt.status(MASTER)).temperature, 21);
    broker.dropClients();
    await until(() => !mqtt.client.connected, 2000, 'the lost connection');
    broker.publish(`ambientika/${MASTER}/state`, state({ temperature: 18 }));
    assert.equal((await mqtt.status(MASTER)).temperature, 18);
    assert.equal(broker.connects, 2);
    await mqtt.changeMode(MASTER, { operatingMode: 'Off', fanSpeed: 'Medium', humidityLevel: 'Normal' });
    await until(() => sets(broker).length === 1);
  } finally {
    mqtt.close();
    await broker.close();
  }
});

test('the account works through the broker: values, a command, a Slave with its Master', async () => {
  const broker = await bridge();
  const logs = [];
  const account = new Account({ mqtt: { broker: `127.0.0.1:${broker.port}`, settleMs: 80 }, log: (t) => logs.push(t), error: (t) => logs.push(`ERROR ${t}`) });
  const seen = { [MASTER]: [], [SLAVE]: [] };
  try {
    for (const serial of [MASTER, SLAVE]) account.register(serial, { onStatus: (view) => seen[serial].push(view), onReachable: () => {} });
    account.start();
    await until(() => seen[MASTER].length > 0 && seen[SLAVE].length > 0, 4000, 'the first values');
    assert.equal(seen[MASTER].at(-1).temperature, 21);
    assert.equal(seen[MASTER].at(-1).operatingMode, 'Smart');
    assert.equal(seen[SLAVE].at(-1).slave, true);
    assert.equal(seen[SLAVE].at(-1).zoneMaster, MASTER);
    assert.ok(logs.some((t) => /Connecting to the MQTT broker mqtt:\/\/127\.0\.0\.1/.test(t)), logs.join('\n'));
    assert.ok(logs.some((t) => /Connected to the MQTT broker, 2 units/.test(t)), logs.join('\n'));

    await account.command(MASTER, { operatingMode: 'Night' });
    await until(() => sets(broker).includes(`${MASTER}/set/operating_mode=Night`), 2000, 'the command');
    // the bridge reports the new mode: the Master and its Slave show it
    broker.publish(`ambientika/${MASTER}/state`, state({ operating_mode: 'Night' }));
    await until(() => seen[SLAVE].at(-1).operatingMode === 'Night', 4000, 'the mode at the Slave');
    assert.equal(seen[MASTER].at(-1).operatingMode, 'Night');
    assert.ok(!logs.some((t) => t.startsWith('ERROR')), logs.join('\n'));
  } finally {
    account.stop();
    await broker.close();
  }
});
