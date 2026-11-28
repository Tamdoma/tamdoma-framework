# Worker brief fix-2: composition-coverage gate must not reject the derivation's ownership marker (check.fix repair, review item B F7 tail / B F6 tail)

## 1. Goal

Repair the product defect slot B's typed-fixture migration exposed: the derivation writes a top-level `derived: true` ownership marker on every page-data file it produces, and the strict `verify-composition-coverage.js` custom-page orphan scan treats it as a possible orphan key, so a website build with a valid derived custom page fails at the post-build gate. Plan correction 6 in `plan.md` `## Implementation notes — check.fix corrections, 2026-11-25` is the binding record.

## 2. Numbered acceptance criteria

1. `node .claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js` exits 0 with every fixture line `[PASS]` — including the seven custom cases red on the lane head (`base-variant-skip`, `composition-override-precedence`, `custom-multi-slot`, `custom-singular`, `idempotent-rerun`, `slot-recheck-assigned` as applicable, `treatment-passthrough`, `template-singular`) and every pre-existing pass/halt verdict unchanged. The typed fixtures are already migrated on the lane (commit `2734802eba`); do NOT edit fixtures or tests.
2. Orphan detection is NOT weakened beyond the producer-envelope keys: a fixture or direct probe you run yourself must show a genuinely unreferenced extra key (e.g. `junkKey`) in a derived custom page's top level is STILL reported as a violation in strict mode. Record the probe command and output in your report.
3. `bun run hooks:typecheck` passes (file is plain JS; still run it).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` — orphan scan at ~line 720-755
- `.claude/skills/dev-build-astro/scripts/lib/composition/constants.js` — `META_KEYS` definition
- `.claude/skills/dev-build-astro/scripts/extract-template-family.ts` — the marker write (~line 864-870): exact key set the derivation emits at top level
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/page-data-by-script/page-data-build-entry/review-B.md` — "Handed to A" item B F7

## 4. Change list and needed interfaces

You own exactly:
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js` (and `lib/composition/constants.js` ONLY if the fix naturally lives there)

The derivation writes exactly these top-level keys on derived custom page data: `slug`, `route`, `pageType`, `sections`, `derived` (confirm against extract-template-family.ts before editing; the envelope may differ — derive the exclusion set from the producer, not from this sentence). The orphan scan's top-level loop currently skips only `sections` plus `META_KEYS`. Repair: the producer-envelope keys join the exclusion set for this scan. Prefer the smallest change consistent with the codebase's existing pattern — if `META_KEYS` is the shared producer-metadata set and `slug`/`route`/`pageType` are already in it, the diff may be one word; check first. Do not drop the marker from any fixture.

## 5. Do-not, reasons and exceptions

- Do NOT edit any fixture, test, or the fixture runner — red fixtures mean your gate repair is wrong or incomplete; return a mismatch with evidence if you believe a fixture is wrong.
- Do NOT weaken orphan detection for non-producer keys (see criterion 2 probe).
- Do NOT touch `extract-template-family.ts` — the marker is correct there.
- Never run `git stash`; set work aside as a WIP commit and `git reset --soft <creation commit>` before returning, making one commit total.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Confirm the producer-envelope key set in `extract-template-family.ts` (both composition and custom write paths).
2. Read `META_KEYS` and the orphan scan; implement the minimal exclusion.
3. Run the fixture command; iterate until green.
4. Run the criterion-2 probe (a scratch copy of one typed fixture with an added unreferenced key, or an inline node invocation against the gate logic — the fixture runner copies projects to tmpdirs, so a copied fixture dir works; clean up your scratch).
5. `bun run hooks:typecheck`.

Advisory size: 1-2 files, under 25 turns.

## 7. Commands

```
node .claude/skills/dev-build-astro/scripts/verify-image-prop-wiring-fixtures.js
bun run hooks:typecheck
```

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line. Never `akrogon verify`.

## 8. Done-when, evidence and report

All criteria green, one commit on top of your worktree's creation HEAD (read it with `git rev-parse HEAD` before starting), reported back with pasted results.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
