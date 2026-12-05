// Read-only guard run: GETs forwarded to Google, POST and DELETE refused before sending.
import { createGoogleClient, type GoogleClient } from "/home/ivan/Work/infra/tamdoma/framework/.claude/skills/_shared/libraries/google-api";
import { runApply, readGoogleAds, scopeGoogleAdsByBlueprint } from "/home/ivan/Work/infra/tamdoma/framework/.claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts";
const [dir, integrations] = process.argv.slice(2);
const real = await createGoogleClient();
const gets: string[] = [];
const guarded: GoogleClient = {
  scopes: real.scopes,
  request: async (method, url, body, accepted) => {
    if (method !== "GET") throw new Error(`GUARD_WRITE_REFUSED ${method} ${new URL(url).pathname}`);
    const res = await real.request(method, url, body, accepted);
    gets.push(`${res.status} ${new URL(url).pathname}`);
    return res;
  },
};
const outputs = await runApply(guarded, dir, new Date(), scopeGoogleAdsByBlueprint(readGoogleAds(integrations), undefined));
console.log(JSON.stringify({ gets, run: outputs.run, version: outputs.version, readback: outputs.readback, google_ads: outputs.google_ads }, null, 2));
