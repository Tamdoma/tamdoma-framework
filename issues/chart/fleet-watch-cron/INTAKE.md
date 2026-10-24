# Intake: fleet-watch-cron

## Scope

admin-emdash-fleet kit/fleet-watch/worker.ts entry module exports.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#300
- Operator: 2026-10-19 autopilot switch-on (door pane wA:pMT)

## Source: Tamdoma/tamdoma-framework#300

# admin-emdash-fleet fleet-watch Worker cron never fires while worker.ts has named exports

Source: Tamdoma/tamdoma-framework#300
URL: https://github.com/Tamdoma/tamdoma-framework/issues/300

Unverified intake.

## Observation
In our deploy the `emdash-fleet-watch` Worker's scheduled cron never fired, so no fleet health alerts were sent. At that point the Worker entry module `worker.ts` exported `runWatch` and `buildSend` (and `type WatchEnv`) next to the default handler. Cloudflare lists every named export of the entry module as an entrypoint. Once `worker.ts` exported only the default handler, the cron fired.

## Location
admin-emdash-fleet, `.claude/skills/admin-emdash-fleet/kit/fleet-watch/worker.ts` in release `2b0ad8e45` (main `78dfe8cc1`), which still exports `runWatch`, `buildSend` and `WatchEnv` alongside `export default`.

## Reproduction
Deploy the fleet-watch Worker from the kit as shipped and wait for the cron trigger. It did not run in our deploy.

## Expected behavior
The fleet-watch scheduled cron runs on its schedule and sends health alerts.

## Urgency
High for operators who rely on fleet health alerts, because alerts silently never send. Workaround: a local patch that moves `runWatch`/`buildSend`/`WatchEnv` into `./watch.ts` and leaves only the default `{ fetch, scheduled }` export in `worker.ts` (consumer commit `d46ea444d`). `framework:update` lists this patch as a local edit, and `--overwrite` reverts it.

## Source: operator 2026-10-19 autopilot

d3 yes | d4 check first | For all the rest, tell me exactly what you need, so I can turn on autopilot mode after I give you what you need.

d1 - yes, slot B (already active pane here in your tab in herdr) | d2 - your order | d5 - skip | 2 - you have it in .env, email = ijuras@gmail.com, formspark = what do you need from formspark, exactly? | botpoison = It's in .env | client stuck = i don't know, test | project stuck = none, I don't think but find out | 3 |

d6 yes | d7 drop | autopilot on

"your order" refers to A's proposed order: C1 (#306-309), C4 (#303, #305), C2 (#302, #304), C6 (#311), C5 (#300), C9 (#299), C7 (#301), C8 (#312), C3 (#310), C10 (#296). Consultant B resolved by A to pane wA:pMS (codex), the active consultant pane in A's tab used as B in earlier charts.

## Agent findings

Opening map C5 (A,B): cause unproven. The 2026-10-02 closed-leaf run fired cron with the same named exports. Details in [forks/cause-and-proof.md](forks/cause-and-proof.md).
