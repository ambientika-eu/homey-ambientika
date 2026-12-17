'use strict';

const Homey = require('homey');
const { CloudError } = require('../../lib/cloud');
const { isSlave } = require('../../lib/account');
const { capabilityValues, FROM_ID } = require('../../lib/values');
const CAPS = require('../../lib/capabilities.json');
const { currentPoint, pointKey, valuesOf, SCHEDULE_TIMING } = require('../../lib/schedule');

/** Capabilities Homey can set, and the setting of the command each one stands for. */
const SETTERS = {
  onoff: (v) => ({ power: v === true }),
  ambientika_operating_mode: (v) => ({ operatingMode: FROM_ID.mode[v] }),
  ambientika_fan_speed: (v) => ({ fanSpeed: FROM_ID.fan[v] }),
  ambientika_humidity_level: (v) => ({ humidityLevel: FROM_ID.humidity[v] }),
  ambientika_light_sensor: (v) => ({ lightSensorLevel: FROM_ID.light[v] }),
};
const MASTER_ONLY = ['onoff', 'ambientika_fan_speed', 'ambientika_humidity_level', 'ambientika_light_sensor', 'button.reset_filter'];

class VentilationDevice extends Homey.Device {
  async onInit() {
    this.serial = this.getData().id;
    this.deleted = false;
    this.known = false; // a first status has been shown: from then on changes fire the flow triggers

    await this.ensureCapabilities();
    this.listening = new Set();
    this.listen();
    this.connect();
    this.homey.app.publishUnits();
  }

  async onRenamed() {
    this.homey.app.publishUnits();
  }

  /** A device added with an earlier version of the app gets the capabilities that came later. */
  async ensureCapabilities() {
    const wanted = this.slave ? CAPS.master.filter((c) => !MASTER_ONLY.includes(c)) : CAPS.master;
    for (const cap of wanted) {
      if (this.hasCapability(cap)) continue;
      try {
        await this.addCapability(cap);
        if (CAPS.options[cap]) await this.setCapabilityOptions(cap, CAPS.options[cap]);
      } catch (e) {
        this.error(`addCapability ${cap}`, e);
      }
    }
  }

  /** Listens to the capabilities that can be set and have no listener yet. */
  listen() {
    const setters = Object.keys(SETTERS).filter((c) => this.hasCapability(c) && !this.listening.has(c));
    if (setters.length > 0) {
      this.registerMultipleCapabilityListener(setters, async (values) => this.set(values), 300);
      for (const c of setters) this.listening.add(c);
    }
    if (this.hasCapability('button.reset_filter') && !this.listening.has('button.reset_filter')) {
      this.registerCapabilityListener('button.reset_filter', async () => this.resetFilter());
      this.listening.add('button.reset_filter');
    }
  }

  /** Joins the Account of its login. */
  connect() {
    const username = this.getStore().username;
    this.account = this.homey.app.getAccount(username);
    if (!this.account) {
      this.setUnavailable(this.homey.__('errors.rejected')).catch(this.error);
      return;
    }
    if (this.account.rejected) this.setUnavailable(this.text('errors.rejected')).catch(this.error);
    this.account.register(this.serial, this);
  }

  /** A text of the app; for the units of an MQTT broker the wording without the cloud, where there is one. */
  text(key) {
    const local = this.account && this.account.mqtt && ['errors.rejected', 'errors.unit', 'errors.offline'].includes(key);
    return this.homey.__(local ? `${key}Mqtt` : key);
  }

  /** After a repair: joins the Account again (new password or other login). */
  async reconnect() {
    if (this.account) this.account.unregister(this.serial);
    this.connect();
  }

  async onUninit() {
    if (this.account) this.account.unregister(this.serial);
  }

  async onDeleted() {
    this.deleted = true;
    const username = this.getStore().username;
    if (this.account) this.account.unregister(this.serial);
    this.homey.app.releaseAccount(username);
    this.homey.app.publishUnits();
  }

  get slave() {
    return isSlave(this.getStore().role);
  }

  // ---------------------------------------------------------------- from the Account

  async onStatus(status) {
    await this.noteRole(status.role);
    const values = capabilityValues(status);
    const before = {};
    for (const [cap, value] of Object.entries(values)) {
      if (!this.hasCapability(cap)) continue;
      before[cap] = this.getCapabilityValue(cap);
      if (value === null && before[cap] === null) continue;
      if (value !== before[cap]) await this.setCapabilityValue(cap, value).catch(this.error);
    }
    if (this.known) await this.fireTriggers(before, values);
    this.known = true;
  }

  async fireTriggers(before, now) {
    const t = this.driver.triggers;
    if (!t) return;
    const changed = (cap) => this.hasCapability(cap) && now[cap] !== null && now[cap] !== before[cap];
    if (changed('ambientika_operating_mode')) {
      const id = now.ambientika_operating_mode;
      await t.mode.trigger(this, { mode: this.homey.__(`mode.${id}`), mode_id: id }).catch(this.error);
    }
    if (changed('ambientika_air_quality')) {
      await t.air.trigger(this, { air_quality: this.homey.__(`air_quality.${now.ambientika_air_quality}`) }).catch(this.error);
    }
    if (changed('ambientika_filter_status')) {
      await t.filter.trigger(this, { filter_status: this.homey.__(`filter.${now.ambientika_filter_status}`) }).catch(this.error);
    }
    if (changed('ambientika_night') && before.ambientika_night !== null) {
      await (now.ambientika_night ? t.nightOn : t.nightOff).trigger(this).catch(this.error);
    }
  }

  async onReachable(reachable, why) {
    if (reachable) {
      await this.setAvailable().catch(this.error);
      return;
    }
    const key = why === 'rejected' ? 'errors.rejected' : why === 'unit' ? 'errors.unit' : 'errors.offline';
    await this.setUnavailable(this.text(key)).catch(this.error);
  }

  async onUnit(unit) {
    const settings = {
      zone: unit.zone === null ? '-' : String(unit.zone + 1),
      room: unit.room || '-',
      house: unit.house || '-',
    };
    const current = this.getSettings();
    if (Object.entries(settings).some(([k, v]) => current[k] !== v)) await this.setSettings(settings).catch(this.error);
    // The role of the list of units counts until the unit reports its own in a status.
    if (!this.liveRole) await this.noteRole(unit.role, false);
  }

  /**
   * The current role of the unit. A Slave that became a Master gets its controls;
   * a Master that became a Slave keeps them and refuses commands with the explanation.
   */
  async noteRole(role, live = true) {
    if (typeof role !== 'string' || role === '') return;
    if (live) this.liveRole = role;
    if (role === this.getStore().role) return;
    const wasSlave = this.slave;
    await this.setStoreValue('role', role);
    this.log(`Role is now ${role}`);
    const roleId = (this.driver.constructor.ROLE_IDS || {})[role];
    await this.setSettings({ role: roleId ? this.homey.__(`role.${roleId}`) : role }).catch(this.error);
    if (wasSlave && !this.slave) await this.becomeMaster();
    this.homey.app.publishUnits();
  }

  async becomeMaster() {
    await this.ensureCapabilities();
    await this.setCapabilityOptions('ambientika_operating_mode', { setable: true }).catch(this.error);
    this.listen();
  }

  async onRemoved() {
    await this.setUnavailable(this.homey.__('errors.removed')).catch(this.error);
  }

  // ---------------------------------------------------------------- to the Account

  /** Flow actions: the same as setting the capabilities in the device view. */
  async setFromFlow(values) {
    await this.set(values);
  }

  /**
   * Sends what was set in Homey to the unit.
   * Switching on a unit that is off while its weekly schedule is on starts the current switch time.
   *
   * @param {object} values capability id -> new value
   */
  async set(values) {
    if (this.slave) throw new Error(this.homey.__('errors.slave'));
    if (!this.account) throw new Error(this.homey.__('errors.rejected'));
    let point = null;
    if (values.onoff === true && values.ambientika_operating_mode === undefined && this.getCapabilityValue('ambientika_operating_mode') === 'off') {
      point = this.scheduledPoint();
      if (point) {
        const rest = { ...values };
        delete rest.onoff;
        values = { ...valuesOf(point), ...rest };
      }
    }
    if (!point) {
      await this.send(values);
      return;
    }
    this.scheduleBusy = true;
    try {
      await this.send(values);
      await this.setStoreValue('scheduleKey', pointKey(point)).catch(this.error);
      this.log(`Switched on with the weekly schedule: ${point.t} ${point.mode}`);
    } finally {
      this.scheduleBusy = false;
    }
  }

  async send(values) {
    const wanted = {};
    for (const [cap, value] of Object.entries(values)) {
      const setter = SETTERS[cap];
      if (!setter) continue;
      const part = setter(value);
      for (const [k, v] of Object.entries(part)) if (v !== undefined) wanted[k] = v;
    }
    if (Object.keys(wanted).length === 0) return;
    try {
      await this.account.command(this.serial, wanted);
    } catch (e) {
      throw this.userError(e);
    }
  }

  // ---------------------------------------------------------------- weekly schedule (lib/schedule.js)

  /** The switch time that holds now, or null when the weekly schedule is off or empty. */
  scheduledPoint(schedule = this.homey.app.scheduleOf(this.serial)) {
    if (!schedule.enabled || schedule.points.length === 0) return null;
    return currentPoint(schedule.points, this.homey.app.localNow());
  }

  /**
   * Called every half minute and when the schedule was saved: a switch time that has come is sent.
   * While the unit is off, switch times are only noted, so that switching it on
   * outside Homey does not start a switch time that is already over.
   */
  async scheduleTick() {
    if (this.deleted || this.slave || !this.account || this.scheduleBusy) return;
    const point = this.scheduledPoint();
    const last = this.getStore().scheduleKey || null;
    if (!point) {
      if (last !== null) await this.setStoreValue('scheduleKey', null);
      return;
    }
    const key = pointKey(point);
    if (key === last) return;
    const mode = this.getCapabilityValue('ambientika_operating_mode');
    if (mode === null) return; // no status yet
    if (mode === 'off') {
      await this.setStoreValue('scheduleKey', key);
      return;
    }
    if (Date.now() < (this.scheduleRetryAt || 0)) return;
    this.scheduleBusy = true;
    try {
      await this.send(valuesOf(point));
      await this.setStoreValue('scheduleKey', key);
      this.scheduleRetryAt = 0;
      this.log(`Weekly schedule: ${point.t} ${point.mode}${point.fan ? ` ${point.fan}` : ''}${point.hum ? ` ${point.hum}` : ''}`);
    } catch (e) {
      this.scheduleRetryAt = Date.now() + SCHEDULE_TIMING.retryS * 1000;
      this.error(`Weekly schedule: ${point.t} ${point.mode} not sent, next try in ${SCHEDULE_TIMING.retryS} s:`, e && e.message);
    } finally {
      this.scheduleBusy = false;
    }
  }

  /** Flow action: switches the weekly schedule on and starts the current switch time (the unit is switched on). */
  async startSchedule() {
    if (this.slave) throw new Error(this.homey.__('errors.slave'));
    if (!this.account) throw new Error(this.homey.__('errors.rejected'));
    const schedule = this.homey.app.scheduleOf(this.serial);
    const point = this.scheduledPoint({ ...schedule, enabled: true });
    if (!point) throw new Error(this.homey.__('errors.scheduleEmpty'));
    this.scheduleBusy = true;
    try {
      this.homey.app.setScheduleEnabled(this.serial, true);
      await this.send(valuesOf(point));
      await this.setStoreValue('scheduleKey', pointKey(point));
      this.log(`Weekly schedule started: ${point.t} ${point.mode}`);
    } finally {
      this.scheduleBusy = false;
    }
  }

  /** Flow action: switches the weekly schedule off; the unit keeps running as it is. */
  async stopSchedule() {
    if (this.slave) throw new Error(this.homey.__('errors.slave'));
    this.homey.app.setScheduleEnabled(this.serial, false);
    await this.setStoreValue('scheduleKey', null);
  }

  scheduleIsOn() {
    return this.homey.app.scheduleOf(this.serial).enabled;
  }

  async resetFilter() {
    if (this.slave) throw new Error(this.homey.__('errors.slaveFilter'));
    if (!this.account) throw new Error(this.homey.__('errors.rejected'));
    try {
      await this.account.resetFilter(this.serial);
    } catch (e) {
      throw this.userError(e);
    }
  }

  userError(e) {
    this.error('Command failed:', e && e.message);
    if (e instanceof CloudError && e.kind === 'auth') return new Error(this.text('errors.rejected'));
    if (e instanceof CloudError && (e.kind === 'network' || e.kind === 'timeout' || (e.status !== null && e.status >= 500))) return new Error(this.text('errors.offline'));
    return new Error(this.homey.__('errors.command', { message: e instanceof Error ? e.message : String(e) }));
  }
}

VentilationDevice.MASTER_ONLY = MASTER_ONLY;
module.exports = VentilationDevice;
