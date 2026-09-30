import { expect, test } from "bun:test";
import { matchWorkerRedirect, type WorkerRedirectTable } from "../../kit/emdash/worker-redirects";

const TABLE: WorkerRedirectTable = {
  version: 1,
  rules: [
    { source: "/old.html", destination: "/new-page", status: 301 },
    { source: "/legacy-about", destination: "https://other.example.com/about", status: 302 },
    { source: "/gone", destination: "/gone-note", status: 410 },
  ],
};

test("matches a file-like source", () => {
  const hit = matchWorkerRedirect(new URL("https://site.test/old.html"), TABLE);
  expect(hit).toEqual({ destination: "/new-page", status: 301 });
});

test("returns an off-site destination verbatim", () => {
  const hit = matchWorkerRedirect(new URL("https://site.test/legacy-about"), TABLE);
  expect(hit).toEqual({ destination: "https://other.example.com/about", status: 302 });
});

test("a plain miss returns null", () => {
  expect(matchWorkerRedirect(new URL("https://site.test/nope"), TABLE)).toBeNull();
});

test("one trailing slash is stripped so /legacy-about/ matches /legacy-about", () => {
  const hit = matchWorkerRedirect(new URL("https://site.test/legacy-about/"), TABLE);
  expect(hit).toEqual({ destination: "https://other.example.com/about", status: 302 });
});

test("the request query string is appended to the destination", () => {
  const hit = matchWorkerRedirect(new URL("https://site.test/old.html?utm=x&page=2"), TABLE);
  expect(hit).toEqual({ destination: "/new-page?utm=x&page=2", status: 301 });
});

test("410 rules still return their destination", () => {
  const hit = matchWorkerRedirect(new URL("https://site.test/gone"), TABLE);
  expect(hit).toEqual({ destination: "/gone-note", status: 410 });
});
