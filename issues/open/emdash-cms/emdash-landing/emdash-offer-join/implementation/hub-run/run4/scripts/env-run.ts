// ad hoc: run a command with the framework env file loaded by bun --env-file (secrets never printed).
// usage: bun --env-file=<env> env-run.ts <logfile> <desc> -- cmd args...
// Mirrors step.sh: records command, start, exit code, wall seconds.
import { appendFileSync, writeFileSync } from "node:fs";
const [log, desc, ...rest] = process.argv.slice(2);
const cmd = rest[0] === "--" ? rest.slice(1) : rest;
writeFileSync(log, "command: " + desc + "\nstarted: " + new Date().toISOString() + "\n----\n");
const started = Date.now();
const proc = Bun.spawn(cmd, { stdout: "pipe", stderr: "pipe", env: process.env });
const [out, err, code] = await Promise.all([new Response(proc.stdout).text(), new Response(proc.stderr).text(), proc.exited]);
appendFileSync(log, out + err + "----\nexit: " + String(code) + "\nwall_seconds: " + ((Date.now() - started) / 1000).toFixed(1) + "\n");
process.exit(code);
