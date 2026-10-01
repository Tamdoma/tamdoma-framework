import { expect, test } from "bun:test";
import { proveServedPage } from "../scripts/content-update";

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U2 Proof Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u2-proof.invalid";

const OLD_TEXT: string = "U2 old page text 7f3a";
const NEW_TEXT: string = "U2 new page text 9b1e";

function htmlWith(text: string): string {
  return "<html><body><h1>" + text + "</h1></body></html>";
}

test("prove passes when new appears and old is gone on the canonical URL", async () => {
  let count: number = 0;
  const server = Bun.serve({
    port: 0,
    fetch(): Response {
      count += 1;
      if (count <= 2) {
        return new Response(htmlWith(OLD_TEXT), { headers: { "Content-Type": "text/html" } });
      }
      return new Response(htmlWith(NEW_TEXT), { headers: { "Content-Type": "text/html" } });
    },
  });
  try {
    const url: string = "http://127.0.0.1:" + String(server.port) + "/";
    const proof = await proveServedPage(url, { present: [NEW_TEXT], absent: [OLD_TEXT] }, 10000);
    expect(proof.ok).toBe(true);
    expect(proof.url).toBe(url);
    expect(proof.polls.length).toBeGreaterThanOrEqual(3);
    const last = proof.polls[proof.polls.length - 1];
    expect(last?.missingPresent).toEqual([]);
    expect(last?.foundAbsent).toEqual([]);
  } finally {
    server.stop();
  }
}, 20000);

test("prove fails when new text shows only on a cache-busting query URL", async () => {
  const server = Bun.serve({
    port: 0,
    fetch(req: Request): Response {
      const parsed: URL = new URL(req.url);
      if (parsed.search !== "") {
        return new Response(htmlWith(NEW_TEXT), { headers: { "Content-Type": "text/html" } });
      }
      return new Response(htmlWith(OLD_TEXT), { headers: { "Content-Type": "text/html" } });
    },
  });
  try {
    const url: string = "http://127.0.0.1:" + String(server.port) + "/";
    const busted: string = await (await fetch(url + "?v=123")).text();
    expect(busted).toContain(NEW_TEXT);
    const canonical: string = await (await fetch(url)).text();
    expect(canonical).toContain(OLD_TEXT);
    expect(canonical).not.toContain(NEW_TEXT);
    const proof = await proveServedPage(url, { present: [NEW_TEXT], absent: [OLD_TEXT] }, 4500);
    expect(proof.ok).toBe(false);
  } finally {
    server.stop();
  }
}, 15000);

test("prove fails after 10s when the page never changes", async () => {
  const server = Bun.serve({
    port: 0,
    fetch(): Response {
      return new Response(htmlWith(OLD_TEXT), { headers: { "Content-Type": "text/html" } });
    },
  });
  try {
    const url: string = "http://127.0.0.1:" + String(server.port) + "/";
    const start: number = Date.now();
    const proof = await proveServedPage(url, { present: [NEW_TEXT], absent: [] }, 10000);
    const elapsed: number = Date.now() - start;
    expect(proof.ok).toBe(false);
    expect(elapsed).toBeGreaterThanOrEqual(9500);
    expect(proof.polls.length).toBeGreaterThanOrEqual(4);
    for (const poll of proof.polls) {
      expect(poll).toHaveProperty("cfCacheStatus");
      expect(poll).toHaveProperty("age");
    }
  } finally {
    server.stop();
  }
}, 20000);
