# Review A: snapshot-updater

Base: 5234db4668636cd438d31e14199d17a2cd65e601
Reviewed head: 382fd324aafcfab07553ec09e888695aee4ac766
Debate: no (no positions/rebuttals expected or present)

## Verdict: nits

## What was checked

- Runner `scripts/run-factory-update.ts` against D1-D7 and N1: node-only imports, single git helper, fixed step order, owned-set union with HEAD/incoming filter, marker exclusion, abort exception gated on MERGE_HEAD == fetched SHA with no rebase/cherry-pick state, refusal commands verbatim, checkout --no-overlay, install triggers, marker write + stage, HEAD-unchanged check, commit format, no-op exit. All match.
- N1 confirmed in code: `getLocalEdits` runs over `sets.union`; checkout/status/staging use filtered `owned`.
- Fixtures: 12 files cover the full brief list (clean, no-op, retired x3, edits stop/overwrite, first adoption x2, 9 refusals, 5 collision cases, 3 install cases, 2 check-mode, untouched, both transitions). Assertions are state-based (inventory sha256+mode+symlink, release diff, commit count), not message-based.
- C5: transition fixtures resolve the new runner locally; `grep RUNNER_PATH` over both files returns nothing. Old process spawned from old checkouts (5234db466, fe45d4f07).
- Forward `run-root-artifact-merge.ts` spawns the new runner and prints the completion line on exit 0 only. Superseded SKILL.md notices and thin `lane: script` factory SKILL.md match D11.
- package.json: `framework:update` added; `skills:typecheck` retargeted to surviving files per D10.
- Docs: commands.md, getting-started.md, architecture.md describe one command, both flags, seed-issue rule, exit codes, last-old-run note. architecture.md protected-root section replaced by the one-line rule (C4).
- Consequential edits (llm-context.md, orchestrator.md transition lines; two hooks tests re-pinned to the snapshot contract) verified consistent with the new mechanism.
- AREA.md: none in the diff. Doc pages describing the changed behavior were opened; no wrong claims or missing paths found. `docs/reference-index.md` and `.claude/skills/AREA.md` carry no stale references to deleted scripts.

## Evidence rerun

- `git grep -n '\.spec' -- .claude/skills/admin-factory-update/scripts`: empty (C2).
- Skill folder listing matches C3 exactly: SKILL.md, 4 scripts, test/.
- `bun run skills:typecheck`: exit 0.
- `bun run test:schema-version-bumps`: exit 0, `confirmation_required: false`.
- Leaf diff contains no `.spec/` or `issues/` path.
- Fixture log exists: /tmp/factory-update-tests/2026-09-21T21-37-32.968Z.log, "all 12 fixture files passed". Suite not rerun (no code change since; log is fresh evidence).
- `hooks:verify`/`contracts:verify` accepted from report; the two test diffs they depend on were inspected and are consistent.

## Findings

Nits (non-blocking):

1. `--check` with a paused merge exits 1 after the unfinished-op report. Design's literal line reads "--check ... prints ... exit 0", though the same sentence says a paused merge "is reported" and Q4 lists in-progress operations as refusals. Exit 1 is the defensible reading and the fixture asserts it; noted only because the design sentence is ambiguous.
2. The install-failure recovery line joins owned paths with spaces (`git restore ... -- <owned>`). A top-level owned name containing a space would make the printed command wrong. Printed hint only, never executed; no current framework top-level name has spaces.

No Fix findings. L1 (legacy five-skill steps are agent-interpreted) is a held design limitation, not a defect.

## Merge evidence (slot A)

- Rebase: clean, no conflicts. Prior reviewed head 382fd324aafcfab07553ec09e888695aee4ac766 -> rebased head 205484726 onto origin/main 17a191bbc854442225c6e9050b3e931ef5bb835f. AKROGON_BASE refreshed to 17a191bbc.
- Checks on rebased head: `bun run hooks:parity` 17 pass 0 fail; `bun run contracts:verify` contracts: ok (pre-existing backlink-portfolio warnings); `bun run hooks:selftest` 1540 pass 0 fail.
