import { expect, test } from "bun:test";
import { proveServedPage } from "../scripts/content-update";

process.env["TEST_EMDASH_FOOTER_LABEL"] = "U2 Proof Footer";
process.env["TEST_EMDASH_SENDER_DOMAIN"] = "mail.u2-proof.invalid";

const OLD_TEXT: string = "U2 old page text 7f3a";
const NEW_TEXT: string = "U2 new page text 9b1e";

function htmlWith(text: string): string {
  return "<html><body><h1>" + text + "</h1></body></html>";
}

test("prove matches present and absent strings against entity-decoded page text", async () => {
  const server = Bun.serve({
    port: 0,
    fetch(): Response {
      return new Response("<html><body><p>Petar &amp; Mila opened 7f3a</p><p>Mila's &#34;best&#34; cake 9b1e</p></body></html>", { headers: { "Content-Type": "text/html" } });
    },
  });
  try {
    const url: string = "http://127.0.0.1:" + String(server.port) + "/";
    const proof = await proveServedPage(url, { present: ["Petar & Mila opened 7f3a", "Mila's \"best\" cake 9b1e"], absent: ["no-such-copy-zz"], }, 1500);
    expect(proof.ok).toBe(true);
    const last = proof.polls[proof.polls.length - 1];
    expect(last?.foundPresent).toEqual(["Petar & Mila opened 7f3a", "Mila's \"best\" cake 9b1e"]);
    expect(last?.missingPresent).toEqual([]);
    expect(last?.foundAbsent).toEqual([]);
  } finally {
    server.stop();
  }
}, 10000);

test("prove reports absent strings served only in escaped form as found", async () => {
  const server = Bun.serve({
    port: 0,
    fetch(): Response {
      return new Response("<html><body><p>Petar &amp; Mila opened 7f3a</p><p>current 8c2d</p></body></html>", { headers: { "Content-Type": "text/html" } });
    },
  });
  try {
    const url: string = "http://127.0.0.1:" + String(server.port) + "/";
    const proof = await proveServedPage(url, { present: ["current 8c2d"], absent: ["Petar & Mila opened 7f3a"] }, 1500);
    expect(proof.ok).toBe(false);
    const last = proof.polls[proof.polls.length - 1];
    expect(last?.missingPresent).toEqual([]);
    expect(last?.foundAbsent).toEqual(["Petar & Mila opened 7f3a"]);
  } finally {
    server.stop();
  }
}, 10000);

test("prove decodes entities once, so an escaped ampersand keeps its escaped shape", async () => {
  const server = Bun.serve({
    port: 0,
    fetch(): Response {
      return new Response("<html><body><p>Petar &amp;amp; Mila code &amp;lt;tag&amp;gt; here</p></body></html>", { headers: { "Content-Type": "text/html" } });
    },
  });
  try {
    const url: string = "http://127.0.0.1:" + String(server.port) + "/";
    const proof = await proveServedPage(url, { present: ["Petar &amp; Mila", "&lt;tag&gt;"], absent: ["<tag>"] }, 1500);
    expect(proof.ok).toBe(true);
    const last = proof.polls[proof.polls.length - 1];
    expect(last?.foundPresent).toEqual(["Petar &amp; Mila", "&lt;tag&gt;"]);
    expect(last?.missingPresent).toEqual([]);
    expect(last?.foundAbsent).toEqual([]);
  } finally {
    server.stop();
  }
}, 10000);

test("prove matches uppercase hexadecimal references and replaces out-of-range code points", async () => {
  const server = Bun.serve({
    port: 0,
    fetch(): Response {
      return new Response("<html><body><p>Mila&#X27;s bakery 5e9f</p><p>broken &#1114112; glyph 6a1b</p></body></html>", { headers: { "Content-Type": "text/html" } });
    },
  });
  try {
    const url: string = "http://127.0.0.1:" + String(server.port) + "/";
    const proof = await proveServedPage(url, { present: ["Mila's bakery 5e9f", "broken \uFFFD glyph 6a1b"], absent: ["no-such-copy-zz"] }, 1500);
    expect(proof.ok).toBe(true);
    const last = proof.polls[proof.polls.length - 1];
    expect(last?.foundPresent).toEqual(["Mila's bakery 5e9f", "broken \uFFFD glyph 6a1b"]);
    expect(last?.missingPresent).toEqual([]);
    expect(last?.foundAbsent).toEqual([]);
  } finally {
    server.stop();
  }
}, 10000);
test("prove passes when new appears and old is gone on the canonical URL", async () => {
  // The content switch is time-driven, never fetch-count-driven: the HTTP
  // client can issue transport-level requests beyond one per poll (measured:
  // 3 fetches against 2 recorded polls with ok:true), so a count oracle
  // desynchronizes from the poll loop and makes any poll-count floor racy.
  let serveNew: boolean = false;
  const flip = setTimeout((): void => {
    serveNew = true;
  }, 2500);
  const server = Bun.serve({
    port: 0,
    fetch(): Response {
      return new Response(htmlWith(serveNew ? NEW_TEXT : OLD_TEXT), { headers: { "Content-Type": "text/html" } });
    },
  });
  try {
    const url: string = "http://127.0.0.1:" + String(server.port) + "/";
    const proof = await proveServedPage(url, { present: [NEW_TEXT], absent: [OLD_TEXT] }, 10000);
    expect(proof.ok).toBe(true);
    expect(proof.url).toBe(url);
    // The contract this case proves: the loop engaged while the old content
    // was still served (so passing required polling, not a first-try hit),
    // and the final state is clean. A poll with the old text cannot be ok,
    // so a pass with this observation is mathematically a multi-poll proof.
    expect(proof.polls.some((poll) => poll.foundAbsent.includes(OLD_TEXT))).toBe(true);
    const last = proof.polls[proof.polls.length - 1];
    expect(last?.missingPresent).toEqual([]);
    expect(last?.foundAbsent).toEqual([]);
  } finally {
    clearTimeout(flip);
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
