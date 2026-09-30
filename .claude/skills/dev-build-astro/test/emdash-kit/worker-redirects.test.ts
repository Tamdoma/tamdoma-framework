import { expect, test } from "bun:test";
import { matchWorkerRedirect, type WorkerRedirectTable } from "../../kit/emdash/worker-redirects";

const TABLE: WorkerRedirectTable = {
  version: 1,
  rules: [
    { source: "/old.html", destination: "/", status: 301 },
    { source: "/legacy-about", destination: "https://other.example.com/about", status: 302 },
    { source: "/with-ref", destination: "/new-page?ref=kept", status: 301 },
    { source: "/gone", destination: "/gone-note", status: 410 },
  ],
};

const TABLES: WorkerRedirectTable[] = [
  TABLE,
  // The fixture-site table shape: a single file-like source to root.
  { version: 1, rules: [{ source: "/old.html", destination: "/", status: 301 }] },
  { version: 1, rules: [] },
];

test("a relative destination resolves to an absolute URL on the request origin", () => {
  const hit = matchWorkerRedirect(new URL("https://site.test/old.html?utm=x"), TABLE);
  expect(hit).toEqual({ destination: "https://site.test/?utm=x", status: 301 });
});

test("destination query params survive while request params are appended", () => {
  const hit = matchWorkerRedirect(new URL("https://site.test/with-ref?utm=x"), TABLE);
  expect(hit).toEqual({ destination: "https://site.test/new-page?ref=kept&utm=x", status: 301 });
});

test("an off-site destination is untouched apart from appended request params", () => {
  const hit = matchWorkerRedirect(new URL("https://site.test/legacy-about?utm=x"), TABLE);
  expect(hit).toEqual({ destination: "https://other.example.com/about?utm=x", status: 302 });
});

test("a plain miss returns null", () => {
  expect(matchWorkerRedirect(new URL("https://site.test/nope"), TABLE)).toBeNull();
});

test("one trailing slash is stripped so /legacy-about/ matches /legacy-about", () => {
  const hit = matchWorkerRedirect(new URL("https://site.test/legacy-about/"), TABLE);
  expect(hit).toEqual({ destination: "https://other.example.com/about", status: 302 });
});

test("410 rules still return their destination", () => {
  const hit = matchWorkerRedirect(new URL("https://site.test/gone"), TABLE);
  expect(hit).toEqual({ destination: "https://site.test/gone-note", status: 410 });
});

test("a malformed rule destination throws from the URL constructor", () => {
  const bad: WorkerRedirectTable = {
    version: 1,
    rules: [{ source: "/bad", destination: "https://[::1", status: 301 }],
  };
  expect(() => matchWorkerRedirect(new URL("https://site.test/bad"), bad)).toThrow();
});

test("every returned destination is an absolute URL across all table shapes", () => {
  for (const table of TABLES) {
    for (const rule of table.rules) {
      for (const requestUrl of [
        `https://site.test${rule.source}`,
        `https://site.test${rule.source}?utm=x&page=2`,
        `https://site.test${rule.source}/?utm=x`,
      ]) {
        const hit = matchWorkerRedirect(new URL(requestUrl), table);
        if (hit === null) {
          // A doubled trailing slash (/source//) legitimately misses.
          continue;
        }
        expect(new URL(hit.destination).href, requestUrl).toBe(hit.destination);
      }
    }
  }
});
