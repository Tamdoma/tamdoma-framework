// Probe-classification proof for the remote-image recording listener.
// Sends raw requests a normal HTTP client cannot emit — path-only targets
// with arbitrary Host strings, an HTTP/1.0 request with no Host, a
// full-URL target and a CONNECT — and asserts which reach the counted
// log run.js gates on, plus what each ignored probe reports.
//
// Run: node probe-ignore.js

import assert from 'node:assert/strict';
import net from 'node:net';
import { createRecorder } from './recorder.js';

const reported = [];
const { server, log } = createRecorder({ report: (line) => reported.push(line) });
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
const port = server.address().port;

function send(raw) {
  return new Promise((resolve, reject) => {
    let localPort;
    const socket = net.connect(port, '127.0.0.1', () => {
      localPort = socket.localPort;
      socket.write(raw);
    });
    socket.setTimeout(10_000, () => socket.destroy());
    socket.resume();
    socket.once('close', () =>
      localPort === undefined ? reject(new Error('connection failed')) : resolve(localPort),
    );
  });
}

const ignored = [
  `GET /probe-127 HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nUser-Agent: probe-ua/1\r\nConnection: close\r\n\r\n`,
  `HEAD /probe-localhost HTTP/1.1\r\nHost: localhost:${port}\r\nUser-Agent: probe-ua/2\r\nConnection: close\r\n\r\n`,
];
for (const raw of ignored) {
  const localPort = await send(raw);
  assert.equal(log.length, 0, `self-addressed probe was counted: ${log.join('; ')}`);
  assert.equal(reported.length, 1, 'ignored probe printed no line');
  const line = reported.pop();
  const requestLine = raw.slice(0, raw.indexOf('\r\n'));
  for (const field of [
    requestLine.split(' ')[0],
    requestLine.split(' ')[1],
    raw.match(/^Host: (.*)$/m)[1],
    raw.match(/^User-Agent: (.*)$/m)[1],
    String(localPort),
  ]) {
    assert.ok(line.includes(field), `reported line misses ${field}: ${line}`);
  }
}

const counted = [
  [`GET /other-host HTTP/1.1\r\nHost: 169.254.1.1:1\r\nUser-Agent: ua\r\nConnection: close\r\n\r\n`, 'GET /other-host'],
  [`GET /other-port HTTP/1.1\r\nHost: 127.0.0.1:${port + 1}\r\nUser-Agent: ua\r\nConnection: close\r\n\r\n`, 'GET /other-port'],
  ['GET /no-host HTTP/1.0\r\n\r\n', 'GET /no-host'],
  ['GET http://example.com/full-url HTTP/1.1\r\nHost: example.com\r\nConnection: close\r\n\r\n', 'GET http://example.com/full-url'],
  ['CONNECT example.com:443 HTTP/1.1\r\nHost: example.com\r\n\r\n', 'CONNECT example.com:443'],
];
for (const [raw, entry] of counted) {
  const before = log.length;
  await send(raw);
  assert.equal(log.length, before + 1, `request was not counted: ${entry}`);
  assert.equal(log[before], entry, `counted entry differs: ${log[before]}`);
}

await new Promise((resolve) => server.close(resolve));
console.log('remote-image probe-ignore: all assertions passed');
