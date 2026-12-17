'use strict';

const Homey = require('homey');
const { Account } = require('./lib/account');
const { isBrokerAddress } = require('./lib/mqtt');
const { cleanSchedule, localTime, SCHEDULE_TIMING } = require('./lib/schedule');

/**
 * Ambientika for Homey.
 *
 * Signs in to the Ambientika cloud with the login of the Ambientika app and
 * shows every unit of the account (SMART, OFFICE) as a Homey device.
 * One Account per login is shared by all devices of that login.
 *
 * Maintained by Südwind GmbH, the manufacturer of Ambientika.
 */
class AmbientikaApp extends Homey.App {
  async onInit() {
    /** lower-case e-mail address -> Account */
    this.accounts = new Map();

    // Weekly schedule kept in Homey (lib/schedule.js): checked every half minute and when it is saved.
    this.onSettingSet = (key) => {
      if (key === 'schedules') this.scheduleTick();
    };
    if (typeof this.homey.settings.on === 'function') this.homey.settings.on('set', this.onSettingSet);
    this.scheduleTimer = this.homey.setInterval(() => this.scheduleTick(), SCHEDULE_TIMING.tickS * 1000);
    this.log('Ambientika app started');
  }

  async onUninit() {
    if (this.scheduleTimer) this.homey.clearInterval(this.scheduleTimer);
    this.scheduleTimer = null;
    if (typeof this.homey.settings.off === 'function') this.homey.settings.off('set', this.onSettingSet);
    for (const account of this.accounts.values()) account.stop();
    this.accounts.clear();
  }

  // ---------------------------------------------------------------- weekly schedule

  /** The devices of the app. */
  devices() {
    if (!this.homey.drivers) return [];
    return Object.values(this.homey.drivers.getDrivers()).flatMap((driver) => driver.getDevices()).filter((d) => !d.deleted);
  }

  /** The current time; a function of its own so that the tests can set the clock. */
  now() {
    return new Date();
  }

  /** Weekday (0 = Monday) and minutes after midnight in the time zone of Homey. */
  localNow() {
    let zone;
    try {
      zone = this.homey.clock && this.homey.clock.getTimezone();
    } catch (e) {
      zone = undefined;
    }
    return localTime(this.now(), zone);
  }

  /** The weekly schedule of a unit: { enabled, points } (lib/schedule.js). */
  scheduleOf(serial) {
    const all = this.homey.settings.get('schedules');
    return cleanSchedule(all && typeof all === 'object' ? all[serial] : undefined);
  }

  /** Switches the weekly schedule of a unit on or off; the switch times stay. */
  setScheduleEnabled(serial, enabled) {
    const stored = this.homey.settings.get('schedules');
    const all = stored && typeof stored === 'object' ? stored : {};
    const one = all[serial] && typeof all[serial] === 'object' ? all[serial] : { points: [] };
    if (one.enabled === enabled) return;
    all[serial] = { ...one, enabled };
    this.homey.settings.set('schedules', all);
  }

  /** Every device looks whether a switch time has come. */
  scheduleTick() {
    for (const device of this.devices()) {
      if (typeof device.scheduleTick === 'function') device.scheduleTick().catch((e) => this.error('schedule', e && e.message));
    }
  }

  /**
   * The Masters that have a Homey device, for the page of the weekly schedule (app setting "units").
   * Written only when it changed.
   */
  publishUnits() {
    try {
      this.writeUnits();
    } catch (e) {
      this.error('units for the settings page', e && e.message);
    }
  }

  writeUnits() {
    const units = this.devices()
      .filter((d) => !d.slave)
      .map((d) => ({ serial: d.serial, name: d.getName() }))
      .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    const before = this.homey.settings.get('units');
    if (JSON.stringify(before) !== JSON.stringify(units)) this.homey.settings.set('units', units);
  }

  /** Address of the cloud. Empty = the one of the Ambientika app; only support changes it. */
  cloudHost() {
    const host = this.homey.settings.get('host');
    return typeof host === 'string' && host.trim() !== '' ? host : undefined;
  }

  static key(username) {
    return String(username || '').trim().toLowerCase();
  }

  /** Stored logins: { key: { username, password } }. Only the logins that devices use are kept. */
  logins() {
    const stored = this.homey.settings.get('logins');
    return stored && typeof stored === 'object' ? stored : {};
  }

  saveLogin(username, password) {
    const logins = this.logins();
    logins[AmbientikaApp.key(username)] = { username: String(username).trim(), password };
    this.homey.settings.set('logins', logins);
    const account = this.accounts.get(AmbientikaApp.key(username));
    if (account && account.password !== password) account.setPassword(password);
  }

  /**
   * The shared Account of a login; started on first use. undefined when no password is stored.
   *
   * @param {string} username
   * @returns {Account|undefined}
   */
  getAccount(username) {
    const key = AmbientikaApp.key(username);
    let account = this.accounts.get(key);
    if (account) return account;
    const login = this.logins()[key];
    if (!login) return undefined;
    account = new Account({
      username: login.username,
      password: login.password,
      host: this.cloudHost(),
      // "mqtt://..." in place of the e-mail address: the units of an MQTT broker, without the cloud
      mqtt: isBrokerAddress(login.username) ? { broker: login.username, password: login.password } : null,
      log: (...args) => this.log(`[${login.username}]`, ...args),
      error: (...args) => this.error(`[${login.username}]`, ...args),
    });
    this.accounts.set(key, account);
    account.start();
    return account;
  }

  /** A device was deleted: an Account without devices is stopped and its login forgotten. */
  releaseAccount(username) {
    const key = AmbientikaApp.key(username);
    const account = this.accounts.get(key);
    if (account && account.deviceCount > 0) return;
    const stillUsed = this.homey.drivers
      ? Object.values(this.homey.drivers.getDrivers()).some((driver) => driver.getDevices().some((d) => AmbientikaApp.key(d.getStore().username) === key && !d.deleted))
      : false;
    if (stillUsed) return;
    if (account) account.stop();
    this.accounts.delete(key);
    const logins = this.logins();
    if (logins[key]) {
      delete logins[key];
      this.homey.settings.set('logins', logins);
    }
  }
}

module.exports = AmbientikaApp;
