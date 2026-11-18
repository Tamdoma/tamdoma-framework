// Preload that makes any outbound call fail loudly. The spine test loads it
// ahead of every deterministic script spawn so a network or sitemap fetch
// turns the run red instead of succeeding silently. Twin of the proof
// preload in .claude/skills/test-audit-backlink-portfolio/test/_helpers/.
const fail = (what: string): never => {
  throw new Error(`network access is forbidden in backlink-audit-spine replay: ${what}`);
};

const failFetch: typeof fetch = Object.assign(
  (...args: unknown[]): never => fail(`fetch(${String(args[0])})`),
  { preconnect: (): never => fail('fetch.preconnect') },
);

// deno-lint-ignore no-global-assign
globalThis.fetch = failFetch;

try {
  const net = await import("node:net");
  net.Socket.prototype.connect = (function (): never {
    return fail("net.Socket.connect");
  }) as never;
  net.createConnection = (() => fail("net.createConnection")) as never;
  const tls = await import("node:tls");
  tls.connect = (() => fail("tls.connect")) as never;
  const http = await import("node:http");
  http.request = (() => fail("http.request")) as never;
  http.get = (() => fail("http.get")) as never;
  const https = await import("node:https");
  https.request = (() => fail("https.request")) as never;
  https.get = (() => fail("https.get")) as never;
  const dgram = await import("node:dgram");
  dgram.createSocket = (() => fail("dgram.createSocket")) as never;
  const dns = await import("node:dns");
  dns.lookup = (() => fail("dns.lookup")) as never;
  dns.promises.lookup = (() => fail("dns.promises.lookup")) as never;
} catch (error) {
  if ((error as Error).message.startsWith("network access is forbidden")) throw error;
}

export {};
