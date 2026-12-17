'use strict';

/**
 * A small MQTT broker for the tests: accepts connections, keeps retained messages,
 * passes messages on to the subscribers (with + and # in the filters) and answers
 * keep-alive packets. Enough to test lib/mqtt.js without a real broker.
 */

const net = require('net');

function str(text) {
  const body = Buffer.from(text, 'utf8');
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

function matches(filter, topic) {
  const f = filter.split('/');
  const t = topic.split('/');
  for (let i = 0; i < f.length; i++) {
    if (f[i] === '#') return true;
    if (i >= t.length || (f[i] !== '+' && f[i] !== t[i])) return false;
  }
  return f.length === t.length;
}

class FakeBroker {
  /** @param {{username?: string, password?: string, chunked?: boolean}} [options] */
  constructor(options = {}) {
    this.options = options;
    this.retained = new Map();
    this.clients = new Set();
    /** every message a client published: { topic, payload } */
    this.received = [];
    this.connects = 0;
    this.server = net.createServer((socket) => this.accept(socket));
  }

  listen() {
    return new Promise((resolve) => {
      this.server.listen(0, '127.0.0.1', () => {
        this.port = this.server.address().port;
        resolve(this.port);
      });
    });
  }

  write(client, data) {
    if (client.socket.destroyed) return;
    if (!this.options.chunked) {
      client.socket.write(data);
      return;
    }
    // byte by byte: the client must put packets together again
    for (const byte of data) client.socket.write(Buffer.from([byte]));
  }

  accept(socket) {
    const client = { socket, filters: [], buffer: Buffer.alloc(0) };
    this.clients.add(client);
    socket.on('error', () => {});
    socket.on('close', () => this.clients.delete(client));
    socket.on('data', (chunk) => {
      client.buffer = Buffer.concat([client.buffer, chunk]);
      for (;;) {
        const buf = client.buffer;
        if (buf.length < 2) return;
        let length = 0;
        let used = 1;
        let shift = 0;
        let complete = false;
        while (used < buf.length) {
          const digit = buf[used++];
          length += (digit & 0x7f) << shift;
          shift += 7;
          if (!(digit & 0x80)) {
            complete = true;
            break;
          }
        }
        if (!complete || buf.length < used + length) return;
        const body = buf.subarray(used, used + length);
        client.buffer = buf.subarray(used + length);
        this.handle(client, buf[0], body);
      }
    });
  }

  handle(client, first, body) {
    const type = first >> 4;
    if (type === 1) {
      this.connects++;
      let at = 2 + body.readUInt16BE(0); // protocol name
      const flags = body[at + 1];
      at += 4;
      const read = () => {
        const n = body.readUInt16BE(at);
        const text = body.toString('utf8', at + 2, at + 2 + n);
        at += 2 + n;
        return text;
      };
      read(); // client id
      const username = flags & 0x80 ? read() : '';
      const password = flags & 0x40 ? read() : '';
      const wanted = this.options.username !== undefined;
      const ok = !wanted || (username === this.options.username && password === (this.options.password || ''));
      this.write(client, Buffer.from([0x20, 0x02, 0x00, ok ? 0 : 5]));
      if (!ok) client.socket.end();
    } else if (type === 8) {
      const id = body.subarray(0, 2);
      let at = 2;
      const granted = [];
      while (at < body.length) {
        const n = body.readUInt16BE(at);
        const filter = body.toString('utf8', at + 2, at + 2 + n);
        at += 3 + n;
        client.filters.push(filter);
        granted.push(0);
        for (const [topic, payload] of this.retained) {
          if (matches(filter, topic)) this.write(client, packet(0x31, Buffer.concat([str(topic), Buffer.from(payload, 'utf8')])));
        }
      }
      this.write(client, packet(0x90, Buffer.concat([id, Buffer.from(granted)])));
    } else if (type === 3) {
      const n = body.readUInt16BE(0);
      const topic = body.toString('utf8', 2, 2 + n);
      const payload = body.toString('utf8', 2 + n);
      this.received.push({ topic, payload });
      this.deliver(topic, payload, false);
    } else if (type === 12) {
      this.write(client, Buffer.from([0xd0, 0x00]));
    }
  }

  deliver(topic, payload, retain) {
    for (const client of this.clients) {
      if (client.filters.some((f) => matches(f, topic))) {
        this.write(client, packet(retain ? 0x31 : 0x30, Buffer.concat([str(topic), Buffer.from(payload, 'utf8')])));
      }
    }
  }

  /** A message of the bridge. */
  publish(topic, payload, retain = true) {
    const text = typeof payload === 'string' ? payload : JSON.stringify(payload);
    if (retain) this.retained.set(topic, text);
    this.deliver(topic, text, false);
  }

  /** Cuts every connection, as a broker does that restarts. */
  dropClients() {
    for (const client of this.clients) client.socket.destroy();
  }

  close() {
    this.dropClients();
    return new Promise((resolve) => this.server.close(() => resolve()));
  }
}

module.exports = { FakeBroker, matches };
