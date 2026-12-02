# Brief 2: label expectations read the kit catalogs (U2)

## 1. Goal

Repair the acceptance label checks so every expected value they assert (field labels, block labels, select options, kind label) is read from the kit label catalogs `dev-build-astro/kit/emdash/labels/<lang>.json` instead of hand-copied strings (plan decision D5, brief done-criterion 4). The Croatian case is red on base today (`Sadržaj` received where the test hand-copies `Tekst`); after this unit the file passes against the current catalogs.

## 2. Numbered acceptance criteria

1. `deriveExpectedLabels` in `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` resolves field labels, block labels and the kind label through the catalog chain `catalog[slug] ?? catalog[hyphen] ?? catalog[camel] ?? humanizeLabel(slug)` with NO seed-label precedence (delete the seedLabel-first rule in `labelOrCatalog` usage for these values; if the seed label disagrees with the catalog, the catalog wins because conversion writes seed labels from the catalog — the seed copy is a second copy).
2. Select options read the catalog values verbatim: delete the `humanizeLabel` display transform in `toDisplayOption`. Rationale: conversion writes the kind options from `labelFor(labels, "kind-standard")`/`labelFor(labels, "kind-landing")` (build-seed.ts:327) i.e. the raw catalog values, and the admin UI renders those values; the expectation must mirror the product, not re-humanize. If while implementing you find evidence the UI humanizes (check `scripts/acceptance-labels.playwright.ts`'s assertions and what it actually selects in the DOM), keep verbatim catalog values anyway: the criterion locks reading from the catalog.
3. `test/acceptance-labels.test.ts` hand-copied arrays are replaced: the English case expects `content` → `Content`, `blocks` → `Blocks`, options `["standard", "landing"]` (en catalog verbatim); the Croatian case expects field labels `["Naslov", "Vrsta", "Sadržaj", "Blokovi", "CTA tekst"]`, options `["standardna", "odredišna"]`; block labels come from the hr catalog keys (`body-prose` → `Glavni tekst` etc. — unchanged values, but now catalog-derived). BUT do not hand-copy the new strings either where the derivation makes them unnecessary: the test still asserts concrete arrays (that's its job — it tests the derivation), the point is the arrays now match what the catalog carries. Where an assertion can drop ordering fragility, keep the existing assertion shapes otherwise.
4. The synthetic case `readable extra kind options beyond the initial pair are included` is DELETED with its reason: conversion never emits kind options beyond the two catalog keys `kind-standard`/`kind-landing` (build-seed.ts:327 hardcodes exactly those two), so a seed carrying `posebna` is a shape the product never produces — the case tests unreachable behavior. Record the deletion reason in the commit message.
5. The synthetic case `smaller schema without locations…` stays but its expectations are updated to the post-change derivation (catalog-first, verbatim options). Its point (no mandatory locations collection) is unchanged.
6. `bun test --isolate --timeout=180000 ./.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts` passes in the worker worktree.

A worker writes and edits no test EXCEPT the acceptance-labels.test.ts changes this brief explicitly lists (they are the planned repair of a done-criterion's existing test, recorded in plan.md). You write no new cases.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts` (the derivation)
- `.claude/skills/dev-build-emdash/scripts/lib/labels.ts` (`loadLabelCatalog`, `humanizeLabel`)
- `.claude/skills/dev-build-astro/kit/emdash/labels/en.json` and `hr.json` (the catalogs)
- `.claude/skills/dev-build-emdash/scripts/build-seed.ts` lines 140-143 and 326-337 (`labelFor`, kind options) and `.claude/skills/dev-build-emdash/scripts/lib/block-mapping.ts` line ~299 (blocks label fallback) — the producer side the expectation must mirror
- `.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (yours alone in this wave):
- `.claude/skills/dev-build-emdash/scripts/lib/label-expectations.ts`
- `.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts`

Must land first: nothing. Shared test resource: none (fixture copies to tmpdir, no server needed — `deriveExpectedLabels` is pure file reads; `runBuildSeed` spawns local build-seed only).

Worktree creation commit: `1c9836e897`.

Consumer contract: `scripts/acceptance-labels.playwright.ts` reads `deriveExpectedLabels(projectRoot)` and uses every field of `ExpectedLabels` — the interface shape does not change. The playwright script itself is NOT executed in this unit.

## 5. Do-not, reasons and exceptions

- Do not change `scripts/build-seed.ts`, `lib/block-mapping.ts` or the catalogs: the product contract is correct per signpost 4a; the test side is what drifted. Exception: none — a product-side need is a mismatch return.
- Do not edit `acceptance-labels.playwright.ts`: its assertions consume the derivation; the shape is unchanged. Exception: none.
- Do not run `git stash` in any form: worktrees share one stash. Set work aside as a WIP commit; before returning, `git reset --soft 1c9836e897` and make one commit.
- No `.env`, no secrets, no env file paths on command lines. This unit needs no credentials.
- Commands run unattended: no interactive prompts, no poll or sleep loops; slow commands run once in the foreground with adequate timeout. Re-express harness denials inside the same grant; if impossible, return a mismatch with the denial text verbatim.
- Return a mismatch with evidence instead of changing scope or interfaces; the exception is a revised brief from A.
- Restated: no product edits because signpost 4a makes the catalog the truth; no stash because shared; unattended commands because no human answers.

## 6. Ordered steps

1. Read the producer side (build-seed.ts `labelFor` usage, block-mapping.ts labels fallback) and confirm the catalog chain the derivation must mirror: conversion writes seed labels with `catalog[key] ?? humanizeLabel(key)` where key is the slug, hyphen or camel form per context.
2. Rewrite `deriveExpectedLabels`: drop seed-label precedence for field/block/kind labels and collections EXCEPT where the catalog chain is already what runs — be careful: collection labels for custom families DO come from the seed because conversion derives them from route families, not the catalog. Read `labelOrCatalog`'s use sites individually: the criterion covers field labels, block labels and select options. Collection labels keep their current derivation (seed-first is correct there: conversion writes collection labels from family names). If unsure, trace what build-seed writes for each value and mirror exactly that.
3. Delete `toDisplayOption`'s humanize step; options are verbatim catalog/seed values. Note: since conversion writes options FROM the catalog into the seed validation array, reading the seed array verbatim IS reading the catalog values — the criterion's "read from the catalogs" is satisfied by mirroring the producer's verbatim copy; do NOT re-add humanize.
4. Update `acceptance-labels.test.ts` arrays per criterion 3; delete the extra-options case per criterion 4; update the smaller-schema case expectations.
5. Install deps if node_modules missing: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
6. Run the command in section 7 until green.
7. One commit: message `fix(emdash-labels): acceptance label expectations read the kit catalogs` or similar, with final trailer `Test-Change: .claude/skills/dev-build-emdash/test/acceptance-labels.test.ts criterion-4 repair: arrays now match catalog-derived expectations, the unreachable extra-options case is deleted because conversion emits only kind-standard/kind-landing (build-seed.ts:327); smaller-schema expectations updated`.

Advisory size: 2 files, under 15 turns.

## 7. Commands

Run from your worktree root:

`akrogon run-check --name u2-acceptance-labels -- bun test --isolate --timeout=180000 ./.claude/skills/dev-build-emdash/test/acceptance-labels.test.ts`

Cite the printed `check u2-acceptance-labels: <exit> <path>` line in your report. Run once per iteration in the foreground with timeout 600; the first run builds two fixture projects (a few minutes).

## 8. Done-when, evidence and report

Done when: the acceptance-labels file passes fully (all remaining cases), the deleted case is gone with the reason in the commit message, and one commit with the trailer sits on top of `1c9836e897`. Report the commit id, the check line, and the exact before/after of the Croatian case.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
