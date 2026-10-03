// Capture scheduled (cron) events of the hub Worker with the project-local wrangler tail.
// Keeps only scheduled-event fields (cron, scheduledTime, outcome). Stops after two events or the deadline.
import { appendFileSync, writeFileSync } from "node:fs";

const [projectDir, scriptName, outFile] = process.argv.slice(2) as [string, string, string];
const DEADLINE_MS = 25 * 60 * 1000;
writeFileSync(outFile, "");
const proc = Bun.spawn([projectDir + "/node_modules/.bin/wrangler", "tail", scriptName, "--format", "json"], {
  cwd: projectDir,
  stdout: "pipe",
  stderr: "pipe",
  env: {
    PATH: process.env["PATH"] as string,
    HOME: process.env["HOME"] as string,
    CLOUDFLARE_API_TOKEN: process.env["TAMDOMA_CF_WORKERS_BUILDS_API_TOKEN"] as string,
    CLOUDFLARE_ACCOUNT_ID: process.env["TAMDOMA_CF_ACCOUNT_ID"] as string,
  },
});
const started = Date.now();
let events = 0;
const timer = setTimeout(() => proc.kill(), DEADLINE_MS);
const decoder = new TextDecoder();
let buffer = "";
for await (const chunk of proc.stdout) {
  buffer += decoder.decode(chunk);
  const documents: string[] = [];
  let end: number = buffer.indexOf("\n}\n");
  while (end !== -1) {
    documents.push(buffer.slice(0, end + 2));
    buffer = buffer.slice(end + 3);
    end = buffer.indexOf("\n}\n");
  }
  for (const line of documents) {
    const parsed: { event?: { cron?: string; scheduledTime?: number }; outcome?: string; scriptName?: string } = JSON.parse(line);
    if (parsed.event?.cron === undefined) continue;
    events += 1;
    appendFileSync(outFile, JSON.stringify({ event: { scheduledTime: parsed.event.scheduledTime, cron: parsed.event.cron }, outcome: parsed.outcome, scriptName: parsed.scriptName }) + "\n");
    console.log(JSON.stringify({ scheduledEvents: events, outcome: parsed.outcome, elapsedSeconds: Math.round((Date.now() - started) / 1000) }));
    if (events >= 2) {
      clearTimeout(timer);
      proc.kill();
    }
  }
}
await proc.exited;
clearTimeout(timer);
console.log(events >= 2 ? "Cron proof complete" : "Cron proof incomplete: " + String(events) + " scheduled events");
process.exit(events >= 2 ? 0 : 1);
