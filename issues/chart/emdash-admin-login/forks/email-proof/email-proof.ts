// Charting proof for chart emdash-admin-login (grant approved 2026-10-21T20:41:06Z).
// The token and admin inbox are read in-process from the clinique-la-roya and
// framework .env files. No value is printed.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseEnv } from "node:util";

const out = "/home/ivan/Work/infra/tamdoma/framework/issues/chart/emdash-admin-login/forks/email-proof";
const base = "https://cliniquelaroya.com/_emdash/api/settings/email";
const token = parseEnv(readFileSync("/home/ivan/Work/personal/MDConsultingNY/clinique-la-roya/.env", "utf8")).EMDASH_TOKEN;
if (token === undefined || token === "") throw new Error("EMDASH_TOKEN is not set in the clinique-la-roya .env");
const to = parseEnv(readFileSync("/home/ivan/Work/infra/tamdoma/framework/.env", "utf8")).TAMDOMA_EMDASH_ADMIN_EMAIL;
if (to === undefined || to === "") throw new Error("TAMDOMA_EMDASH_ADMIN_EMAIL is not set in the framework .env");
const headers = { Authorization: "Bearer " + token, "X-EmDash-Request": "1" };
mkdirSync(out, { recursive: true });
const record = (name: string, method: string, status: number, body: string): void => {
  const rec = { at: new Date().toISOString(), method, url: base, status, body };
  writeFileSync(out + "/" + name + ".json", JSON.stringify(rec, null, 2) + "\n");
  console.log(JSON.stringify(rec));
};
const get = await fetch(base, { headers });
const getBody = await get.text();
record("get", "GET", get.status, getBody);
const data = get.ok ? (JSON.parse(getBody) as { data?: { available?: boolean; selectedProviderId?: string } }).data : undefined;
if (data?.available !== true || data.selectedProviderId !== "cloudflare-email") {
  console.log("stop: GET not ready, no POST sent");
  process.exit(2);
}
const post = (): Promise<Response> =>
  fetch(base, { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ to }) });
let res = await post();
if (res.status >= 500) {
  record("post-5xx", "POST", res.status, await res.text());
  res = await post();
}
record("post", "POST", res.status, await res.text());
