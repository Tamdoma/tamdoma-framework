# Plan: link-paragraph-coverage

Slot A synthesis, 2026-10-28. Sources: brief.md + design.md in this folder. Registered repo: `framework`, worktree `/home/ivan/.akrogon/worktrees/framework/link-paragraph-coverage`.

Note for review (design wins over brief): the design certifies a paragraph "holding at least one markdown link"; the brief scopes to "two or more". The difference is unobservable — every one-link paragraph in data is already covered by direct exact/containment match (its norm is the label) — so the design's `>=1` changes no outcome; criterion 5 fixtures prove it.

## Decisions

- D1 — New route, inside `synthesize`, after the existing link pass, before `direct` is built. For each `candidates` paragraph still unmatched (never `unit.caption`): parse non-image markdown links from `unit.text`; if none, skip. Certify when (a) the text outside those links is only whitespace and `·` `•` `|` `/` `,` `;` `-` `–` `—`, and (b) every parsed pair's label and href sit together in one extracted record — the leaf-path record prefix (`links[0].label` and `links[0].href` share record `links[0]`; `slides[0].links[0].*` vs `slides[1].links[0].*` do not) — or together in one value's embedded markdown pair (the existing `embeddedPairs` list). On success `matched.set(unit.id, { key: ownerKey, group: groupOf(ownerKey, ownerGroup) })` where ownerKey/ownerGroup come from the first pair's record evidence, else the embedding item's key, else `''`/`''`. A record leaf is `item.path` minus its last `.field` segment; a leaf without `.` (top-level scalar or `steps[0]`) is its own record, so `ctaText`+`ctaHref` never certify a paragraph through this route. `keyValue` items have no `path` and never enter `byRecord`. Pair hrefs normalize through `routeForWriterFile` (writer `.md` links compare as routes) and compare with the existing `hrefEquals` (trailing-slash insensitive). Parsed labels compare via `norm` + `sourceFitsValue`, mirroring the link pass.
- D2 — The existing link pass is unchanged: link units keep certifying on `labelHit && hrefHit` anywhere, so a crossed data set still claims the links while the paragraph reports (the paragraph carries the finding, per the bug report). `auditCoverage`, `checkBinding`, inventory and `assignContainers` are untouched (heading-ref and shared-source semantics rely on them).
- D3 — Direct and joint coverage run first and unchanged: a paragraph whose full rendered text is in a value (or a joined window) is already covered before this route runs, so the `=`-separator paragraph with a full-text value still passes.
- D4 — No changes to `candidate-binding.js` or `binding-resolution` (excluded by the locked design).
- D5 — Fixture-only tests at the existing runner (`test:check-extracted-entries`); five new case dirs, no new runner, no shared-test-resource conflicts (each case is self-contained literal files under its own dir).
- D6 — One line added to the script's header doc comment describing the link-paragraph grouping rule; no other docs.

## Read-first

- `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` — `synthesize` (matching, joint, link pass, `matched`, `values`, `embeddedPairs`, `hrefEquals`, `routeForWriterFile`, `groupOf`), `auditCoverage`, `collectValues` (item `path`), `checkLeafTargets`.
- `.claude/skills/design-create-compositions/scripts/lib/candidate-binding.js` — `buildInventory`, `deriveRelations` (link units, `container` overwrite by `assignContainers`), `checkBinding` (claimed via prop refs; `unbound-unit` container skip; link-target verdict).
- `.claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts` — fixture contract (runs[], expectStatus/expectIncludes/expectCount; `CHECK_EXTRACTED_FIXTURE_ROOT` scoping).
- `.claude/skills/dev-build-astro/test/check-extracted-entries/fail-lost-link-target/` — canonical fixture shape copied by the new cases.
- `.claude/skills/dev-build-astro/scripts/lib/composition/section-contract.js` — `fieldRolesOf`/`declaredSectionRoles` (nested `label`/`href` leaves classify copy/link without a declared shape).

## Interfaces needed

- `synthesize(entry, section, normalized, cons, inventory, unitsById, sharedSources)` — insertion point only; signature unchanged.
- Existing locals in `synthesize`: `values` items `{ key, group, raw, text, path? }`, `embeddedPairs`, `matched`, `hrefEquals`, `norm`, `sourceFitsValue`, `routeForWriterFile`, `groupOf`, `direct`.
- Unit shape used: `kind === 'paragraph'`, `unit.caption`, `unit.text`, `unit.id`.

## Waves

- Wave 1 — U1 (single unit, serial-solo): owns `.claude/skills/dev-build-astro/scripts/check-extracted-entries.js` (paragraph-link coverage block in `synthesize` + header doc line) and the committed fixtures under `.claude/skills/dev-build-astro/test/check-extracted-entries/{pass-link-paragraph,fail-link-paragraph,fail-link-paragraph-symbol,fail-link-paragraph-words,pass-link-forms}/`. No other unit, no prerequisites.
- Docs: one header-comment line in `check-extracted-entries.js`; no agent or human doc files change.

## Done-criteria, proofs, condition cases

Runner for every criterion: `bun run test:check-extracted-entries` (exists at AKROGON_BASE, `package.json:94`; runs under `framework:verify:rest-b` in core verify). Scoped planning run: `env CHECK_EXTRACTED_FIXTURE_ROOT=/tmp/lpc-fixtures bun .claude/skills/dev-build-astro/scripts/verify-check-extracted-entries-fixtures.ts`. Size: seconds. Rerun trigger: any change to `check-extracted-entries.js`, `candidate-binding.js`, or the fixture dirs — the runner replays literal fixture inputs (no model or outside stage), so no recording applies.

Criterion 1 — link-only paragraph with label/href records passes coverage, no `unbound-unit`.
- Proof: `pass-link-paragraph` (writer `related.md` = `[Alpha](/alpha/) · [Beta](/beta/)`): `ok.json` certifies via `links[0]`/`links[1]` records; `embedded.json` certifies via one `body` value carrying both markdown pairs (crossed `links` records present, paragraph still covered); `joint.json` is a preserved already-passing form (text split across `tagline`/`outro` values certifies jointly). All `expectStatus: pass`.
- RED on base (recorded): `check link-paragraph-base: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/link-paragraph-coverage/implementation/check-link-paragraph-base-1793223760287-2842940.log` — `related related unbound-unit related#paragraph-1` on `ok.json`; `check link-paragraph-base2: 1 .../check-link-paragraph-base2-1793223765508-2843689.log` — same finding on `embedded.json`, `pass-link-joint` green.
- Condition cases: see D1/D2/D3 rows below.

Criterion 2 — same paragraph still reports `unbound-unit` when a link is missing, an href differs, or records cross pairs (one array or different parents).
- Proof: `fail-link-paragraph` runs — `missing-link.json` expects `{related#paragraph-1, related#link-2}` (2 findings), `wrong-href.json` the same 2 (`/wrong/` is in `ia.md` so no unresolved-ref), `crossed.json` `{Alpha,/beta/}`+`{Beta,/alpha/}` expects `{related#paragraph-1}` (1; links still claimed), `crossed-parents.json` `slides[i].links[j]` crossed pairs expects `{related#paragraph-1}` (1).
- Green on base (negative proof already produces the findings): same `check-link-paragraph-base` log — all four runs `[PASS]`.

Criterion 3 — `=`-joined paragraph reports `unbound-unit` on link records alone; passes when a value holds full text.
- Proof: `fail-link-paragraph-symbol` — `ok-links.json` expects `{related#paragraph-1}` (1), `full-text.json` (`body: "Alpha = Beta"`) expects pass. Green/red confirmed in `check-link-paragraph-base`.

Criterion 4 — words outside links ("Read [Alpha](/alpha/) before [Beta](/beta/).") report `unbound-unit` on link records alone.
- Proof: `fail-link-paragraph-words/ok-links.json` expects `{related#paragraph-1}` (1). Confirmed in `check-link-paragraph-base`.

Criterion 5 — one-link and no-link paragraphs keep current coverage.
- Proof: `pass-link-forms` — `one-link.json` (no-link paragraph via `body`, one-link paragraph `[Alpha](/alpha/)` via `link:"Alpha"` + link record) and `links-only.json` (same, link certified by `links[0]` record only) both `expectStatus: pass`. Green on base in `check-link-paragraph-base` (both runs pass before and after the change).

## Reachable-condition cases (temporary-edit reds, discarded before commit)

- D1 pair-association ("label and href together in one record, never crossed"): reachable by weakening to the link pass's global `labelHit && hrefHit`. Temp edit certified every pair when label and href each appear in any value; `crossed.json` then exited 0 — `check link-paragraph-loose-pairs: 1 .../check-link-paragraph-loose-pairs-1793223778911-2844013.log` (runner FAIL, expected exit 1). The same record map governs `missing-link`/`wrong-href`: a wrong-href record still lacks the pair's href under the strict rule, and a missing link has no record at all — same code path, no separate demo.
- D2 separator set ("text outside links = whitespace + the nine separator chars only"): reachable by always-true rest check. Temp edit skipped the separator test; `fail-link-paragraph-symbol/ok-links.json` and `fail-link-paragraph-words/ok-links.json` both exited 0 — `check link-paragraph-loose-sep: 1 .../check-link-paragraph-loose-sep-1793223784053-2844495.log`.
- D3 (direct/joint unchanged before the route): not separately demonstrable by temp edit without deleting existing code; evidence is `joint.json`/`full-text.json` staying green under both loose edits and on base — the route only adds matches to `matched`, it runs after the joint window, and `textsOf`/the joint loop are unmodified.
- Owner-key/group usage: `matched` group only feeds `checkBinding` sibling/ref bookkeeping; `groupOf(ownerKey, ownerGroup)` mirrors the link pass's owner selection — traced, no condition reachable that a fixture run can break (a wrong key would only mislabel `binding.props`, covered by the `links` ref under `shown`).
- Exit/severity conditions (`unbound-unit` must still print, exit 1): proven by every fail run's `expectCount`; counts are exact per run.

## Verification

1. `bun run test:check-extracted-entries` — all 24 cases pass (19 existing + 5 new). This is the only proof command; it is the repo's configured fixture runner for this checker.
2. `akrogon verify` (merge) covers `cheap` + `verify:cheap` per config — no plan additions.
