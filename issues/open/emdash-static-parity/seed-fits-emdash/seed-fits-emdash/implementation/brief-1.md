# Worker brief U1: bucket naming and schema-slug constant, wave 1

Worktree: `/home/ivan/.akrogon/worktrees/framework/seed-fits-emdash-u1` (detached at creation commit `b7181d6351`).

## 1. Goal

Implement plan decisions D1, D2, D3, D4, D5 of the seed-fits-emdash leaf: scan bucket names that fit EmDash's 63-character collection-slug limit, with convert-fit findings instead of the silent family-name fallback.

## 2. Numbered acceptance criteria

1. `SCHEMA_SLUG_MAX_LENGTH = 63` is exported once from `.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts` and is the only place the bound lives.
2. A rule-built bucket whose joined name is at most 63 characters and a valid schema slug keeps today's name.
3. A joined name over 63 characters shortens to `<familySlug>_<last parent segment>`; when that fits, it is the bucket's collection name.
4. When the shortened name is still over 63 characters, or its final name duplicates any other bucket's final name, the scan emits a finding `{ code: "COLLECTION_SLUG_TOO_LONG" }` whose detail names the bucket and its parent; the bucket is never named after its family instead.
5. When a bucket's candidate is not a valid schema slug (its parent carries a character `toSchemaSlug` refuses, or the family type itself does), the scan emits a finding `{ code: "COLLECTION_SLUG_INVALID" }` whose detail carries `SCHEMA_SLUG_INVALID` and the message `toSchemaSlug` raised; again no family-name fallback.
6. Validity outranks length: an invalid candidate is `COLLECTION_SLUG_INVALID` even when it is also over 63. Findings are per-bucket and independent; one failing bucket never masks another's.
7. Two unshortened equal names (the existing `a-b` vs `a/b` case) keep today's behavior: no new finding; seed validation catches them. Offer bucket naming is unchanged (`toSchemaSlug(offerSlug)` outside the scan).
8. The planned tests pass through the commands in section 7: the new positive case in `route-buckets.test.ts` and the three new refusal cases in `convert-fit.test.ts` are green, and every pre-existing case in both files still passes. You write and edit NO test: a planned test that is wrong or stays red once your code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts` — the file you edit; read it whole first. `schemaSlugOf` currently swallows `toSchemaSlug` errors and the `?? schemaSlug` fallback names failing buckets after their family. That fallback is what you remove.
- `.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts` — tiny file you extend; `toSchemaSlug` throws `SCHEMA_SLUG_INVALID` with a message.
- `.claude/skills/dev-build-emdash/test/route-buckets.test.ts` and `.claude/skills/dev-build-emdash/test/convert-fit.test.ts` — the planned tests, your acceptance oracle; read what the new cases expect, change nothing in them.
- `.claude/skills/dev-build-emdash/test/helpers/index.ts` — `addServiceLocationRoute` shows the fixture shape the tests mutate.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

Owned paths (you touch nothing else):
- `.claude/skills/dev-build-astro/kit/emdash/schema-slug.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/route-families.ts`

Concrete changes:

a. In `schema-slug.ts`: export `SCHEMA_SLUG_MAX_LENGTH = 63`. One line, no other change.

b. In `route-families.ts`: replace the bucket naming in `scanRouteFamilies`. The current logic is `schemaSlugOf(schemaSlug + "_" + parent joined with "_") ?? schemaSlug` inside the bucket loop, where `schemaSlug` is `schemaSlugOf(family.templateType)`. Replace with name selection that never falls back to the family name:

- Compute the family slug with `toSchemaSlug(family.templateType)` inside a narrow try: if it throws, emit `COLLECTION_SLUG_INVALID` for every bucket of that family (detail carries the error message and `SCHEMA_SLUG_INVALID`) and use a best-effort slug for the bucket objects so the scan stays inspectable.
- A bucket that is the root bucket of a multi-bucket family (parent `""` when the family has more than one parent) or the family's single bucket (today's `parents.size === 1` rule, kept) takes the family slug as its name, unchanged.
- Otherwise the joined candidate is `familySlug` plus `_` plus the parent segments joined by `_`. Run it through `toSchemaSlug` inside a narrow try: a throw emits `COLLECTION_SLUG_INVALID` for that bucket (detail carries the message). If valid and its length is at most `SCHEMA_SLUG_MAX_LENGTH` (imported from the kit file as `import { SCHEMA_SLUG_MAX_LENGTH, toSchemaSlug } from "../../../dev-build-astro/kit/emdash/schema-slug";` — three levels up from `scripts/lib/`; `add-offer.ts` and `build-seed.ts` import `toSchemaSlug` the same way with one fewer `../`), it is the name.
- If over the limit, the shortened candidate is `familySlug` plus `_` plus the last parent segment only. When that is over the limit the bucket is a `COLLECTION_SLUG_TOO_LONG` finding. A failing bucket keeps its last computed candidate in `scan.buckets` (shortened when it shortened, joined otherwise) so build-seed output stays inspectable.
- After all buckets are named, compare final names across every bucket of the scan: any bucket whose name came out of the shortening fallback and whose final name duplicates another bucket's final name emits `COLLECTION_SLUG_TOO_LONG`. Findings name the bucket and its parent path in the detail. Clashes among unshortened names are out of scope (criterion 7).
- Push findings into the scan's `findings` array in deterministic order (sort or stable bucket order) so repeated scans are byte-identical.
- Delete the family-name fallback entirely. If `schemaSlugOf` becomes unused, remove it.

c. Nothing else changes: `routes-collections.json` writing, the map/irrelevant-route findings, all existing surfaces.

Chunks that must land first: none — you are wave 1. Shared test resource: none, your files and commands are disjoint from the other two units.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture or helper: tests are locked; a red or wrong planned test is a mismatch returned to A with evidence. Exception: none.
- Do not change convert-fit.ts, write-profile.ts or build-seed.ts: the findings reach convert-fit through the scan's findings array, which convert-fit.ts already spreads verbatim (line ~125). Editing them is scope creep. Exception: a revised brief from A.
- Do not add a fallback, retry or silent correction anywhere: the whole point is that a failing bucket is a finding, never a shared collection. Exception: none.
- Do not rename or retype `RouteBucket` or the findings shape: consumers read `scan.buckets[].collection` and `finding.code/detail/path` as today.
- Never run any `git stash` subcommand, because every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft b7181d6351` and make your single returned commit once, so A's cherry-pick carries all the work.
- You run commands unattended: write no command that waits on a human; write no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected time and wait on its exit inside your turn. A harness denial is a formulation problem: re-express the same operation inside the same grant and identity (simpler command, configured runner, read/edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch, not a workaround. Reason: no human answers your commands.
- Do not stop any process by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`): the pattern matches A's, sibling workers' and other leaves' runs. A stuck run is stopped with `akrogon stop-run <run-id>` or reported in your report.
- Restating the reasons: tests are locked because A owns them; scope discipline keeps the wave disjoint; no fallbacks because the leaf exists to remove exactly that failure mode; no stash because the stash is shared; unattended commands because no human is present; no pattern kills because they hit sibling processes.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/seed-fits-emdash-u1` and install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (budget: a few minutes; other leaves share the lock, so a wait on it is normal).
2. Read the read-first files. Confirm how route-families or its neighbors import kit modules today before writing the import (grep `dev-build-astro/kit` under `.claude/skills/dev-build-emdash/scripts/`).
3. Implement 4a and 4b. Acceptance criteria 1-7.
4. Run the targeted tests from section 7. Acceptance criterion 8. If a case other than the four new ones turns red, your diff broke existing behavior — fix the product code, never the test.
5. Commit exactly your two owned files in one commit. Message: `fix(seed-fits-emdash): scan bucket names fit the 63 limit, invalid and over-length buckets are convert-fit findings` (or close). NO test files in your commit — the test commit already exists on the lane.

Advisory size: about 2 files and under 30 turns.

## 7. Commands

Targeted tests, from the worktree root:

```
bun test --isolate ./.claude/skills/dev-build-emdash/test/convert-fit.test.ts
bun test --isolate ./.claude/skills/dev-build-emdash/test/route-buckets.test.ts -t "over-63"
```

Note the `-t` filter on the second: route-buckets.test.ts contains multi-minute live conversions, and the planned filter covers exactly the new positive case. Do NOT run the whole route-buckets file; A runs full suites at implement end. Keep output through `akrogon run-check --name u1-<label> -- <cmd>` and cite the printed `check u1-<label>: <exit> <path>` lines in your report.

## 8. Done-when, evidence and report

Done when: the two commands are green, the commit holds exactly the two owned files, and criteria 1-8 hold. Report back with the commit id, pasted command results (the check citations), and these four lines filled in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
