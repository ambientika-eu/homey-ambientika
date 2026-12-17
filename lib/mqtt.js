'use strict';

/**
 * The units without the Ambientika cloud: through an MQTT broker.
 *
 * AmbientikaMqtt offers the same calls as the client for the cloud (lib/cloud.js),
 * so the rest of the app does not notice the difference. It reads the topics of
 *
 *   - the Ambientika Local App in local mode (HA_DISCOVERY_PROFILE=addon): the units
 *     talk to a home server directly, nothing passes through the cloud, and
 *   - the Ambientika MQTT Bridge.
 *
 *   <prefix>/<serial>/state           JSON with all values of a unit (retained)
 *   <prefix>/<serial>/availability    online | offline (retained)
 *   <prefix>/bridge/availability      online | offline (retained)
 *   homeassistant/button/+/config     carries the room name of a unit (retained)
 *   <prefix>/<serial>/set/<attribute> commands
 *
 * MqttClient is a small client for MQTT 3.1.1 written with the net and tls modules
 * of Node.js only: connect, subscribe, publish and receive with QoS 0, keep-alive.
 * That is all this app needs, and it keeps the app free of further packages.
 */

const net = require('net');
const tls = require('tls');
const { EventEmitter } = require('events');
const { CloudError, OPERATING_MODES, FAN_SPEEDS, HUMIDITY_LEVELS, LIGHT_SENSOR_LEVELS } = require('./cloud');

const DEFAULT_PREFIX = 'ambientika';
const DEFAULT_DISCOVERY = 'homeassistant';
/** Seconds between two keep-alive packets. */
const KEEPALIVE_S = 30;
/** Largest packet that is read. A state message has about one kilobyte. */
const MAX_PACKET = 1024 * 1024;
/** An object, so that the tests can shorten it. */
const MQTT_TIMING = {
  /** milliseconds the retained messages get to arrive after subscribing */
  settleMs: 1500,
};
/** A command not reported by the unit within that time is no longer assumed. */
const PENDING_MS = 120 * 1000;

const CONNACK_TEXT = {
  1: 'the MQTT broker does not support this protocol version',
  2: 'the MQTT broker did not accept the client name',
  3: 'the MQTT broker is not available',
  4: 'the MQTT broker did not accept user name and password',
  5: 'the MQTT broker did not accept user name and password',
};

function str(text) {
  const body = Buffer.from(String(text), 'utf8');
  const head = Buffer.alloc(2);
  head.writeUInt16BE(body.length);
  return Buffer.concat([head, body]);
}

function packet(first, body) {
  const length = [];
  let n = body.length;
  do {
    let digit = n % 128;
    n = Math.floor(n / 128);
    if (n > 0) digit |= 0x80;
    length.push(digit);
  } while (n > 0);
  return Buffer.concat([Buffer.from([first, ...length]), body]);
}

/**
 * Address of a broker as the user may enter it: "192.168.1.10", "192.168.1.10:1884",
 * "mqtt://host", "mqtts://host:8883", with a user name "mqtt://user@host". Returns
 * null when it cannot be read.
 * @param {unknown} value
 * @returns {{host: string, port: number, secure: boolean, label: string, username?: string}|null}
 */
function parseBroker(value) {
  if (typeof value !== 'string') return null;
  let text = value.trim();
  if (text === '') return null;
  let secure = false;
  const scheme = /^([a-z][a-z0-9+.-]*):\/\//i.exec(text);
  if (scheme) {
    const s = scheme[1].toLowerCase();
    if (s === 'mqtts' || s === 'ssl' || s === 'tls') secure = true;
    else if (s !== 'mqtt' && s !== 'tcp') return null;
    text = text.slice(scheme[0].length);
  }
  text = text.replace(/\/+$/, '');
  let username;
  const at = text.lastIndexOf('@');
  if (at >= 0) {
    username = text.slice(0, at);
    text = text.slice(at + 1);
    try {
      username = decodeURIComponent(username);
    } catch (e) {
      // taken as written
    }
    if (username === '' || /[\s:]/.test(username)) return null;
  }
  let host = text;
  let port = secure ? 8883 : 1883;
  const v6 = /^\[([0-9a-f:.]+)\](?::(\d+))?$/i.exec(text);
  const plain = /^([^:\s/]+)(?::(\d+))?$/.exec(text);
  if (v6) {
    host = v6[1];
    if (v6[2]) port = Number(v6[2]);
  } else if (plain) {
    host = plain[1];
    if (plain[2]) port = Number(plain[2]);
  } else {
    return null;
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  const shown = host.includes(':') ? `[${host}]` : host;
  const target = { host, port, secure, label: `${secure ? 'mqtts' : 'mqtt'}://${shown}:${port}` };
  if (username !== undefined) target.username = username;
  return target;
}

/** True for a text that names a broker with its scheme ("mqtt://...", "mqtts://..."), not an e-mail address. */
function isBrokerAddress(value) {
  return typeof value === 'string' && /^\s*mqtts?:\/\//i.test(value);
}

class MqttClient extends EventEmitter {
  /**
   * @param {{host: string, port: number, secure?: boolean, username?: string, password?: string, timeoutMs?: number}} options
   */
  constructor(options) {
    super();
    this.options = options;
    this.socket = null;
    this.connected = false;
    this.buffer = Buffer.alloc(0);
    this.ping = null;
    this.lastHeard = 0;
    this.packetId = 0;
    this.closed = false;
  }

  /** Connects and resolves when the broker has accepted the connection. */
  connect() {
    const o = this.options;
    const timeoutMs = o.timeoutMs || 20000;
    return new Promise((resolve, reject) => {
      let settled = false;
      const done = (error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error) {
          this.drop();
          reject(error);
        } else {
          resolve();
        }
      };
      const socket = o.secure ? tls.connect({ host: o.host, port: o.port, servername: net.isIP(o.host) ? undefined : o.host }) : net.connect({ host: o.host, port: o.port });
      this.socket = socket;
      this.buffer = Buffer.alloc(0);
      const timer = setTimeout(() => done(new CloudError(`no answer from the MQTT broker within ${Math.round(timeoutMs / 1000)} seconds`, { kind: 'timeout' })), timeoutMs);
      socket.setNoDelay(true);
      socket.once(o.secure ? 'secureConnect' : 'connect', () => {
        let flags = 0x02; // clean session
        const parts = [str(`ambientika-${Math.random().toString(16).slice(2, 12)}`)];
        if (o.username) {
          flags |= 0x80;
          parts.push(str(o.username));
          if (o.password) {
            flags |= 0x40;
            parts.push(str(o.password));
          }
        }
        const head = Buffer.concat([str('MQTT'), Buffer.from([0x04, flags, KEEPALIVE_S >> 8, KEEPALIVE_S & 0xff])]);
        socket.write(packet(0x10, Buffer.concat([head, ...parts])));
      });
      socket.on('data', (chunk) => {
        this.lastHeard = Date.now();
        this.buffer = this.buffer.length ? Buffer.concat([this.buffer, chunk]) : chunk;
        try {
          this.read((code) => {
            if (code === 0) {
              this.connected = true;
              this.ping = setInterval(() => this.keepAlive(), (KEEPALIVE_S * 1000) / 2);
              if (typeof this.ping.unref === 'function') this.ping.unref();
              done();
            } else {
              done(new CloudError(CONNACK_TEXT[code] || `the MQTT broker refused the connection (code ${code})`, { kind: code === 4 || code === 5 ? 'auth' : 'network' }));
            }
          });
        } catch (e) {
          this.drop();
          done(new CloudError('the MQTT broker sent data that cannot be read', { kind: 'format' }));
        }
      });
      socket.on('error', (e) => done(new CloudError(`no connection to the MQTT broker (${e.code || e.message})`, { kind: 'network' })));
      socket.on('close', () => {
        const was = this.connected;
        if (this.socket === socket) this.drop();
        done(new CloudError('the MQTT broker closed the connection', { kind: 'network' }));
        if (was) this.emit('close');
      });
    });
  }

  /** Reads the complete packets in the buffer. */
  read(onConnack) {
    for (;;) {
      const buf = this.buffer;
      if (buf.length < 2) return;
      let length = 0;
      let used = 1;
      let shift = 0;
      for (;;) {
        if (used >= buf.length) return; // length not complete yet
        const digit = buf[used++];
        length += (digit & 0x7f) << shift;
        if (!(digit & 0x80)) break;
        shift += 7;
        if (shift > 21) throw new Error('length');
      }
      if (length > MAX_PACKET) throw new Error('too long');
      if (buf.length < used + length) return;
      const body = buf.subarray(used, used + length);
      const type = buf[0] >> 4;
      this.buffer = buf.subarray(used + length);
      if (type === 2) {
        onConnack(body.length >= 2 ? body[1] : 255);
      } else if (type === 3) {
        const qos = (buf[0] >> 1) & 3;
        if (body.length < 2) throw new Error('publish');
        const topicLength = body.readUInt16BE(0);
        let at = 2 + topicLength;
        if (body.length < at + (qos ? 2 : 0)) throw new Error('publish');
        const topic = body.toString('utf8', 2, at);
        if (qos) {
          if (qos === 1 && this.socket) this.socket.write(Buffer.from([0x40, 0x02, body[at], body[at + 1]]));
          at += 2;
        }
        this.emit('message', topic, body.toString('utf8', at), Boolean(buf[0] & 1));
      }
      // SUBACK, PINGRESP and the rest need no answer
    }
  }

  keepAlive() {
    if (!this.connected || !this.socket) return;
    if (Date.now() - this.lastHeard > KEEPALIVE_S * 1500) {
      this.socket.destroy(); // the broker fell silent: 'close' follows
      return;
    }
    this.socket.write(Buffer.from([0xc0, 0x00]));
  }

  subscribe(topics) {
    if (!this.connected || !this.socket) return;
    this.packetId = (this.packetId % 65535) + 1;
    const id = Buffer.alloc(2);
    id.writeUInt16BE(this.packetId);
    this.socket.write(packet(0x82, Buffer.concat([id, ...topics.map((t) => Buffer.concat([str(t), Buffer.from([0])]))])));
  }

  /** @returns {boolean} false when there is no connection */
  publish(topic, payload) {
    if (!this.connected || !this.socket) return false;
    this.socket.write(packet(0x30, Buffer.concat([str(topic), Buffer.from(String(payload), 'utf8')])));
    return true;
  }

  drop() {
    if (this.ping) clearInterval(this.ping);
    this.ping = null;
    this.connected = false;
    const socket = this.socket;
    this.socket = null;
    if (socket) socket.destroy();
  }

  close() {
    this.closed = true;
    if (this.connected && this.socket) {
      try {
        this.socket.end(Buffer.from([0xe0, 0x00]));
      } catch (e) {
        // the socket is going away anyway
      }
    }
    this.removeAllListeners('close');
    this.drop();
  }
}

/** The values of a state message in the form of a status packet of the cloud. */
function toPacket(state) {
  return {
    operatingMode: state.operating_mode,
    fanSpeed: state.fan_speed,
    humidityLevel: state.humidity_level,
    lightSensorLevel: state.light_sensor_level,
    temperature: state.temperature,
    humidity: state.humidity,
    airQuality: state.air_quality,
    humidityAlarm: state.humidity_alarm === true,
    filtersStatus: state.filters_status,
    nightAlarm: state.night_alarm === true,
    deviceRole: state.device_role,
    lastOperatingMode: state.last_operating_mode,
  };
}

const SERIAL = /^[A-Za-z0-9_-]{4,40}$/;
const NOT_UNITS = new Set(['bridge', 'neuracell', 'radon', 'dewpoint', 'weather']);

class AmbientikaMqtt {
  /**
   * @param {{broker: string, username?: string, password?: string, prefix?: string, discoveryPrefix?: string, timeoutS?: number, settleMs?: number}} options
   */
  constructor(options) {
    this.target = parseBroker(options.broker);
    this.host = this.target ? this.target.label : String(options.broker || '');
    this.username = options.username || (this.target && this.target.username) || '';
    this.password = options.password || '';
    this.prefix = String(options.prefix || DEFAULT_PREFIX).replace(/^\/+|\/+$/g, '') || DEFAULT_PREFIX;
    this.discovery = String(options.discoveryPrefix || DEFAULT_DISCOVERY).replace(/^\/+|\/+$/g, '') || DEFAULT_DISCOVERY;
    this.timeoutMs = (options.timeoutS || 20) * 1000;
    this.settleMs = options.settleMs === undefined ? MQTT_TIMING.settleMs : options.settleMs;
    /** Set to null by the app to have the connection checked before the next call. */
    this.token = null;
    this.client = null;
    this.connecting = null;
    this.closed = false;
    /** serial -> last state message */
    this.states = new Map();
    /** serial -> room name */
    this.names = new Map();
    /** serial -> false while the bridge reports the unit offline */
    this.online = new Map();
    this.bridgeOnline = null;
    /** serial -> { attribute: { value, at } } sent and not reported by the unit yet */
    this.pending = new Map();
  }

  close() {
    this.closed = true;
    if (this.client) this.client.close();
    this.client = null;
  }

  /** Connects to the broker and waits for the retained messages. */
  async signIn() {
    if (this.closed) throw new CloudError('the app is stopping', { kind: 'network' });
    if (!this.target) throw new CloudError(`the address of the MQTT broker cannot be read: "${this.host}"`, { kind: 'format' });
    if (this.client && this.client.connected) {
      this.token = 'mqtt';
      return;
    }
    if (!this.connecting) {
      this.connecting = (async () => {
        if (this.client) this.client.close();
        const client = new MqttClient({ ...this.target, username: this.username, password: this.password, timeoutMs: this.timeoutMs });
        this.client = client;
        client.on('message', (topic, text) => this.take(topic, text));
        // What the broker keeps is sent again after the next connection: nothing old stays.
        this.states.clear();
        this.online.clear();
        this.bridgeOnline = null;
        await client.connect();
        if (this.closed) {
          client.close();
          throw new CloudError('the app is stopping', { kind: 'network' });
        }
        const p = this.prefix;
        client.subscribe([`${this.discovery}/button/+/config`, `${p}/+/availability`, `${p}/+/state`]);
        await new Promise((resolve) => setTimeout(resolve, this.settleMs));
        this.token = 'mqtt';
      })().finally(() => {
        this.connecting = null;
      });
    }
    await this.connecting;
  }

  take(topic, text) {
    if (topic.startsWith(`${this.discovery}/`)) {
      let device;
      try {
        device = (JSON.parse(text) || {}).device;
      } catch (e) {
        return;
      }
      const ids = device && device.identifiers;
      const serial = Array.isArray(ids) ? ids[0] : undefined;
      if (typeof serial === 'string' && device && typeof device.name === 'string' && device.name.trim() !== '') {
        this.names.set(serial, device.name.trim().slice(0, 120));
      }
      return;
    }
    const parts = topic.slice(this.prefix.length + 1).split('/');
    if (!topic.startsWith(`${this.prefix}/`) || parts.length !== 2) return;
    const [serial, what] = parts;
    if (serial === 'bridge') {
      if (what === 'availability') this.bridgeOnline = text.trim().toLowerCase() === 'online';
      return;
    }
    if (NOT_UNITS.has(serial) || !SERIAL.test(serial)) return;
    if (what === 'availability') {
      this.online.set(serial, text.trim().toLowerCase() === 'online');
    } else if (what === 'state') {
      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        return;
      }
      if (data === null || typeof data !== 'object' || typeof data.operating_mode !== 'string') return;
      this.states.set(serial, data);
      const pending = this.pending.get(serial);
      if (pending) {
        for (const [key, entry] of Object.entries(pending)) {
          if (data[key] === entry.value || Date.now() - entry.at > PENDING_MS) delete pending[key];
        }
      }
    }
  }

  async units() {
    await this.signIn();
    if (this.states.size === 0 && this.bridgeOnline === null) {
      // Nothing at all under this prefix: wrong broker, wrong prefix, or no bridge running.
      throw new CloudError(`no Ambientika units on the MQTT broker (nothing under "${this.prefix}/"). Is the Ambientika Local App or the MQTT Bridge running and using this broker?`, { kind: 'network' });
    }
    const units = [];
    for (const [serial, state] of this.states) {
      const name = this.names.get(serial) || '';
      units.push({
        serial,
        name,
        role: typeof state.device_role === 'string' ? state.device_role : '',
        zone: Number.isInteger(state.zone_index) ? state.zone_index : null,
        type: '',
        room: name,
        house: '',
        houseId: 'mqtt',
      });
    }
    units.sort((a, b) => (a.serial < b.serial ? -1 : 1));
    return units;
  }

  async status(serial) {
    await this.signIn();
    if (this.bridgeOnline === false) throw new CloudError('the bridge is offline', { kind: 'network' });
    const state = this.states.get(serial);
    // Marked like an answer about this one unit (as the cloud gives with a status below 500):
    // the unit is not reachable, the broker and the bridge are.
    if (!state) throw new CloudError('no status of this unit on the MQTT broker', { status: 404, kind: 'http' });
    if (this.online.get(serial) === false) throw new CloudError('the bridge reports the unit offline', { status: 404, kind: 'http' });
    return toPacket(state);
  }

  send(serial, attribute, value) {
    if (!this.client || !this.client.publish(`${this.prefix}/${serial}/set/${attribute}`, value)) {
      throw new CloudError('no connection to the MQTT broker', { kind: 'network' });
    }
  }

  async changeMode(serial, mode) {
    if (!OPERATING_MODES.includes(mode.operatingMode) || !FAN_SPEEDS.includes(mode.fanSpeed) || !HUMIDITY_LEVELS.includes(mode.humidityLevel)) {
      throw new CloudError('this combination cannot be sent', { kind: 'format' });
    }
    await this.signIn();
    const wanted = { operating_mode: mode.operatingMode, fan_speed: mode.fanSpeed, humidity_level: mode.humidityLevel };
    if (LIGHT_SENSOR_LEVELS.indexOf(mode.lightSensorLevel) > 0) wanted.light_sensor_level = mode.lightSensorLevel;
    // Only what differs from the unit's state and from what was sent a moment ago
    // goes out: the bridge puts the single settings together again.
    const state = this.states.get(serial) || {};
    const pending = this.pending.get(serial) || {};
    this.pending.set(serial, pending);
    const now = Date.now();
    let sent = 0;
    for (const [key, value] of Object.entries(wanted)) {
      const entry = pending[key];
      const known = entry && now - entry.at <= PENDING_MS ? entry.value : state[key];
      if (known === value) continue;
      this.send(serial, key, value);
      pending[key] = { value, at: now };
      sent++;
    }
    if (sent === 0) this.send(serial, 'operating_mode', mode.operatingMode);
  }

  async resetFilter(serial) {
    await this.signIn();
    this.send(serial, 'reset_filter', 'PRESS');
  }
}

module.exports = { AmbientikaMqtt, MqttClient, parseBroker, isBrokerAddress, toPacket, DEFAULT_PREFIX, MQTT_TIMING };
