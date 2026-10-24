# Intake: spaced-path-output

## Scope

Destination: From a checkout whose path or ignored file names contain spaces, prepare-rendered-review prints each full handoff path and hooks:verify passes its checkout guard. Grouped by shared outcome in the autopilot split of #336, #342-#356 (A's pick, see [handback-offer-withdrawn](../handback-offer-withdrawn/CHART.md) Autopilot).

## Provenance

- GitHub: Tamdoma/tamdoma-framework#345
- GitHub: Tamdoma/tamdoma-framework#356
- Operator: 2026-10-21 door pane wA:pMT

## Source: operator 2026-10-21 wA:pMT

Start the new autopilot for all issues. watch-framework tab is the watcher. Consult with both consultants.

## Source: Tamdoma/tamdoma-framework#345

# prepare-rendered-review.ts prints each batch handoff path cut off at the first space when the repo path contains a space

Source: Tamdoma/tamdoma-framework#345
URL: https://github.com/Tamdoma/tamdoma-framework/issues/345

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

In phase `review-prep` (blueprint `seo/satellite-network-v2`, skill `test-audit-satellite-network`, route `rendered-review-prep`), `bun .claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts sun-aesthetic-2026-q4` exited 0 and printed `units=10 handoffs=1`, followed by the handoff path cut off at the first space: `/home/rudi/Work/Erica/Sun`. The real handoff is `/home/rudi/Work/Erica/Sun Aesthetic Clinic/seo/satellite-network/sun-aesthetic-2026-q4/08-review/handoffs/rendered-review-r1-b1.json`, and it was written correctly.

## Location

`.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts`, lines 433-437 and 449-450. Linux, repo root `/home/rudi/Work/Erica/Sun Aesthetic Clinic`.

## Reproduction

Put a consumer repo at a path containing a space, run the satellite-network-v2 blueprint to `review-prep`, and run `prepare-rendered-review.ts <network_id>`. Every printed handoff line is cut off at the first space. Seen 1 of 1 runs.

## Expected behavior

Each printed line is the full handoff path.

## Urgency

Low. The handoff files are written correctly, so dispatch works when the operator lists `08-review/handoffs/`. Anything that reads the printed line as the dispatch path gets a path that does not exist. Workaround: read the handoff directory instead of the script output.

## Suspected cause

`batch-lane.ts create` prints one `<absolute handoff path> <count>` line per handoff (`.claude/skills/_shared/scripts/batch-lane.ts:194`, `join(opts.handoffDirAbs, file) + ' ' + count`). `prepare-rendered-review.ts:437` drops the count with `line.split(" ")[0]`, which takes the text before the first space, so any space inside the absolute path ends the path early. The pattern that allowed it is a space-separated stdout format whose first field is an unquoted absolute path.
Whose view: agent.
Files read: `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (lines 415-450), `.claude/skills/_shared/scripts/batch-lane.ts` (stdout writes), `.claude/skills/test-audit-satellite-network/subroutines/phases/rendered-review-prep.md`. These are the installed consumer copies, not checked against the framework source.
Not inspected: other parsers of `batch-lane.ts create` output outside this script. A grep of `.claude` for `split(" ")[0]` found no other non-test use.
Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-19` (limit 30), "prepare-rendered-review" (limit 10, only #321, a different defect), "path space truncated" (limit 10).

## Source: Tamdoma/tamdoma-framework#356

# hooks:verify fails with ENOENT when an ignored file's name contains a space (checkout guard reads quoted porcelain paths)

Source: Tamdoma/tamdoma-framework#356
URL: https://github.com/Tamdoma/tamdoma-framework/issues/356

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

`bun run hooks:verify` fails at `hooks:selftest` with:

```
[checkout-guard] ENOENT: no such file or directory, lstat '/home/rudi/Work/Erica/See Beyond Beauty/".temp/Dr. Joon Lee Headshot.jpg"'
```

The file exists. It is gitignored (`.gitignore:5: .temp/`). The path in the error is wrapped in double quotes.

## Location

`.claude/hooks/scripts/checkout-guard-shared.ts`, `snapshotIgnoredEntries` (about lines 47-66 at release e456953bc), reached from `run-with-root-state-guard.ts`.

## Reproduction

1. In a consumer repo, create an ignored file whose name contains a space, for example `.temp/a b.jpg`.
2. Run `bun run hooks:verify`.
3. `hooks:selftest` exits 1 with the ENOENT above.

Frequency: every run while such a file exists.

## Expected behavior

Ignored files with spaces or other quoted characters in their names are snapshotted like any other ignored file.

## Urgency

`hooks:verify` cannot pass in any repo that keeps ignored client files with spaces in their names, which is common for uploaded documents. Workaround: rename or move the file. Not Windows-related (seen on Linux).

## Suspected cause

`snapshotIgnoredEntries` runs `git status --porcelain --ignored` without `-z`. Git wraps paths that contain spaces in double quotes in that format, and the code passes the quoted text straight to `fs.lstatSync`. The sibling reader in `run-with-checkout-guard.ts` (`readPorcelain`) already uses `--porcelain=v1 -z`.
Whose view: agent.
Files read: `.claude/hooks/scripts/checkout-guard-shared.ts`, `.claude/hooks/scripts/run-with-checkout-guard.ts`.
Not inspected: other `git status` callers without `-z`.
Related reports: Tamdoma/tamdoma-framework#345 (a different path-with-space bug, in prepare-rendered-review.ts). Searched Tamdoma/tamdoma-framework, all states, "snapshotIgnoredEntries", "checkout-guard ignored space", "hooks:selftest ENOENT", limit 10.

## Agent findings

Opening map (A, B, C, 2026-10-21, main bdf91be0b): every suspected cause holds at main; details in [handback-offer-withdrawn/slots/map-merged.md](../handback-offer-withdrawn/slots/map-merged.md).
