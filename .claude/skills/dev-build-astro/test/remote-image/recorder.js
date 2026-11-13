// Recording listener for the remote-image no-network check: counts every
// request as `${method} ${url}`, except a path-only request addressed to the
// listener's own address and port (a local tool's port probe), which is
// reported once and not counted. CONNECT always counts.
//
// The listener binds nowhere by itself; the caller listens and reads the
// bound port through server.address().port, which is also what the ignore
// rule compares Host against.

import http from 'node:http';

export function createRecorder({ report } = {}) {
  const log = [];
  const server = http.createServer((req, res) => {
    const port = server.address().port;
    const host = req.headers.host;
    if (
      req.url.startsWith('/') &&
      (host === `127.0.0.1:${port}` || host === `localhost:${port}`)
    ) {
      report?.(
        `ignored ${req.method} ${req.url} host=${host} ua=${req.headers['user-agent'] ?? ''} remotePort=${req.socket.remotePort}`,
      );
    } else {
      log.push(`${req.method} ${req.url}`);
    }
    res.writeHead(502).end('blocked');
  });
  server.on('connect', (req, socket) => {
    log.push(`CONNECT ${req.url}`);
    socket.write('HTTP/1.1 502 Blocked\r\n\r\n');
    socket.destroy();
  });
  return { server, log };
}
