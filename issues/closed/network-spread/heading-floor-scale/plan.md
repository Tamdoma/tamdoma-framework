# Plan: heading-floor-scale

Scope lock (design wins): exact-repeat heading floor at real 10-site scale only; paraphrase detection stays out; `headingRepeatFindings` and its call site in `verify-network.ts` are touched only if a case fails on HEAD; the leaf states the dr-v-wellness historical cause stays unverified because its run records were never available.

## Decisions

- D1 — Test fixture: reuse the existing `verify-network.test.ts` builders (`makeRepo`, `writeConfig`, `writeLedger`, `writeProviders`, `writeLinkPlan`, `writePage`, `writeBrief`, `writeEvidence`, `writeWeaveManifest`, `writeGateHandoff`, `runVerify`, `runVerifyCli`). No new fixture factory. Hoist the existing `headingSite` helper out of the `cross-site heading floor` describe to file scope so both describes share it (test-file-only change).
- D2 — Scale test runs the real verify CLI via the existing `runVerifyCli` spawn (design: "the real verify CLI"); the remaining cases run in-process via `runVerify`, matching suite convention.
- D3 — Criterion-1 fixture plants the #530 table verbatim: one `home` page per affected site (article kind, footer link plan), `##`-level headings per site — site-1 {What we cover}, site-2 {About this site, Where to go next, Where to start, Pages in this section}, site-3 {Where to go from here, Where to begin, Guides in this topic}, site-4 {What we cover, About this site, Where to go from here, Where to start, Pages in this section, What you will find here}, site-5 {About this site, Where to go next}, site-6 {What we cover, About this site, Where to go next, What you will find here}, site-7 {What we cover, About this site}, site-8 {What we cover}, site-9 {What we cover, Where to begin, Questions in this topic}, site-10 {Own closing notes}. The three single-site "…in this section/topic" headings stay planted as non-flagging negative controls (their repeats across sites are paraphrase-class, locked out). Prose per page embeds the site id so no sentence repeat fires.
- D4 — Empty-affected fixture: a ledger whose last cycle lists every config site with `state: 'deployed'` (baseline:none variant, as `openEntry` emits) makes `affectedSites` return []; the run exits 0 with empty repairs and no `00-network/copy-evidence.json` or `copy-judgment-state.json` written — "the copy gate stands down" observed as the gate's own artifacts staying absent.
- D5 — Missing-body fixtures: an affected carrier with no `pages/home.md` produces `page_unreadable` which is unmappable, so the run's observable is exit 1, `UNMAPPABLE_FINDING:content-verify:page_unreadable:<site>/home` on stderr, findings.json written (proving the finding exists on that page), no repairs file. A peer with a manifest row but missing page file contributes no headings and receives no repair: its peer manifest is unchanged, no `briefs/` exists under it, and the run passes clean.
- D6 — Defect policy: if any planned case fails on current HEAD, the red output is recorded beside its criterion here and the fix lands in `verify-network.ts` (`headingRepeatFindings` call site or collection path only) under implement, with the red kept in `implementation/report.md`.
- D7 — Historical-cause record: plan.md + `implementation/report.md` state that the dr-v-wellness-2026-q4 cause stays unverified (run records unavailable); no code carries this.

## Read-first

- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `headingRepeatFindings` (~L1490), `collectPageCopy`/`collectAffectedCopy`/`collectPeerCopy`/`readBodyFile` (~L1250-1400), `checkPage` `page_unreadable` (~L390), `main` copy gate (`sites.length > 0` guard, ~L2448).
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts` — `affectedSites` (L92): no cycles → all config sites; else last cycle's `open` sites in config order.
- `.claude/skills/write-satellite-content/test/verify-network.test.ts` — fixture builders (L140-700), `cross-site heading floor` describe (L3249-3420), AC7.2 unmappable exit (L880).
- `.claude/skills/write-satellite-content/test/run-in-process.ts` — in-process runner contract.
- `.claude/skills/_shared/scripts/gate-repairs.ts` — emit unmappable format `UNMAPPABLE_FINDING:<route>:<code>:<unit>` (L80), no `units_per_batch` cap enforcement (findings count is not gated).
- `.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json` — config template `writeConfig` clones.
- `.claude/workspaces/seo/satellite-network/schemas/ledger.schema.json` — cycle_site oneOf: baseline-revision variant and `baseline: "none"` variant; `state` enum open/deployed/discarded; `site_id` pattern `^site-[1-9][0-9]*$` (peers live in `ledger.sites` only, never config).
- `learnings/LESSONS.md` — no rule conflicts found; lessons describe history, not mandates.

## Needed interfaces (all existing)

- `main(args: string[]): Promise<number>` of `verify-network.ts` (in-process) and `bun <verify-network.ts> <network_id> <handoff>` (CLI).
- `runVerify(repo, handoff)` — auto-writes a bound pass verdict only on `COPY_VERDICT_{MISSING,STALE,INVALID}` halts.
- `runVerifyCli(repo, handoff)` — spawned CLI run; writes no verdict (a first run with findings never halts on a missing verdict, so T1 reads the envelope directly).
- `readRepairs(repo)` envelope: `repairs[]` `{unit_id, unit_type, kind, path, items[], group, spec_path, evidence_path}`.

## Checklist / waves

Wave 1:
- U1 (owns `.claude/skills/write-satellite-content/test/verify-network.test.ts`; shared test resource: none beyond per-test tmp repos): add `describe('heading floor at network scale')` with tests T1, T3, T4, T5 below; hoist `headingSite` to file scope (drop its nested copy in `cross-site heading floor`); run mutations M1-M4 and record red output; commit the test file.

Wave 2 (only on red):
- U2 (owns `headingRepeatFindings`/call site in `.claude/skills/write-satellite-content/scripts/verify-network.ts`; depends on U1's red case): reproduce the red at HEAD, fix, re-run the criterion's command green, keep the red + fix evidence in `implementation/report.md`. Empty when U1 is green at HEAD.

Serial-solo: every wave holds ≤ 1 unit.

Docs: no agent or human doc is affected unless U2 lands a behavior fix; then `write-satellite-content` doc surfaces are audited in that fix pass.

## Tests

New tests, all in `.claude/skills/write-satellite-content/test/verify-network.test.ts` under `describe('heading floor at network scale', …)`:

- T1 `criterion 1: the #530 heading table across 10 affected sites flags every carrier page naming the other carriers` — builds 10 affected sites + all headings per D3, runs `runVerifyCli`, asserts: exit 0; repair units exactly the nine carrier unit ids `site-{1..9}/home` sorted; each unit's items contain only `cross_site_heading_repeat:` entries; per heading row the item parses to the printed heading and its ` also on ` list equals the row's other carriers sorted; unit counts per D3 (24 heading items total); `site-10/home` absent; every unit `kind: 'paragraphs'` with `spec_path` written.
- T3 `criterion 2: an all-deployed cycle leaves the affected set empty and the copy gate stands down` — 2 config sites with shared `## What we cover` headings (positive control), ledger last cycle all `state: 'deployed'`; asserts exit 0, `repairs` empty, `copy-evidence.json` and `copy-judgment-state.json` absent.
- T4 `criterion 2: an affected carrier whose body file is missing gets page_unreadable, which emit reports unmappable` — site-1 manifest lists `home`, no page file; site-2 carries `## What we cover`; asserts exit 1, stderr `UNMAPPABLE_FINDING:content-verify:page_unreadable:site-1/home`, findings.json exists naming `site-1/home` `page_unreadable`, no `repairs.json`.
- T5 `criterion 2: a peer with missing content contributes no headings and receives no repair` — site-1 `## Shared frame`, peer-9 manifest lists `home` with no page file; asserts exit 0 (after auto-verdict), `repairs` empty, peer manifest byte-identical, no `briefs/` under peer-9.

Existing tests already proving criteria:
- `cross-site heading floor` › `criteria 1/2: identical normalized headings…` (L3262) proves criterion-2's "peers still count toward the repeat" and "findings attach only to affected carriers" arms.
- `criterion 2: a heading equal to a section-root display title…` (L3316) covers the exemption the D3 fixture relies on.
- `AC7.2 … UNMAPPABLE_FINDING` (L880) covers the emit's unmappable exit shape T4 relies on.

## Done-criteria → observation mapping

### Criterion 1 — 10-site run, every exact repeat reports on each affected carrying page naming other carriers

- Observation: T1 runs the real verify CLI over the D3 fixture and reads the emitted envelope. Real boundary: the spawned `verify-network.ts` process over a full 10-site network. Before: bodies planted with the table; after: `repairs.json` entries per carrier unit. Product failure it catches: `headingRepeatFindings` or `collectCopyEvidence` dropping/misattributing occurrences at real network size (the #530 production signature).
- Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "the #530 heading table"`
- Size: minutes. Rerun trigger: any edit to `verify-network.ts` collection/floor/emit path or to the shared test builders.
- Condition check: (a) "every exact repeat fires" → M1 mutation case below (T1 red proves the check reaches the floor). (b) "10 sites, all affected" → ledger `update_cycles: null` guarantees all config sites affected; `copy-evidence.json` sites length asserted 10 inside T1. (c) "every carrying page" → per-carrier unit set and per-row `also on` asserted in T1. (d) no accidental section-root exemption → default `headingSite` roots are Topics/About, no table heading collides; condition cannot break because `chromeRoots` titles are fixture-fixed.

### Criterion 2 — affected/peer mix; empty affected stands down; missing bodies per contract

- Arm "peers count, only affected flagged" → existing test (criteria 1/2, L3262). Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "peers and exemptions hold"`. Size: seconds. Rerun trigger: edits to the floor or peer collection.
- Arm "empty affected set stands down" → T3. Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "all-deployed cycle"`. Size: seconds. Rerun trigger: edits to `affectedSites`, `peerIds`, or the copy gate block. Condition check: "stands down" could break if the gate ran anyway → M2 forces `affectedSites` to return all config sites; T3 must fail (sites load → findings on the planted shared heading → non-empty repairs).
- Arm "affected carrier missing body gets page_unreadable" → T4. Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "page_unreadable, which emit reports"`. Size: seconds. Rerun trigger: edits to `checkPage` or emit. Condition check: the feared violation is silent drop (headings collected as empty, page silently passes) → M3 makes `checkPage` return without a finding on a missing file; T4 must fail (exit becomes 0/verdict path, not 1 + UNMAPPABLE).
- Arm "peer missing content contributes nothing and gets no repair" → T5. Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts -t "peer with missing content"`. Size: seconds. Rerun trigger: edits to `readBodyFile`/`collectPeerCopy`. Condition check: feared violation is a peer read halt propagating (peer read-only surface must shrink silently) → M4 drops the try/catch in `readBodyFile`; T5 must fail (exit 1 halt instead of pass).

### Criterion 3 — any case failing on HEAD is fixed in this leaf with the red shown

- Observation: runs of the four criterion commands against HEAD before the test commit is green; any red names the case, and the fix commit follows it with the same command green. If all green, criterion 3's conditional is discharged vacuously.
- Command: the four `-t` commands above (each recorded through `akrogon run-check --name heading-scale-<n>`).
- Size: minutes. Rerun trigger: per-criterion trigger lists.

### Condition-violation mutations (temporary edits to `verify-network.ts`, shown red, then reverted)

- M1 — comment out the `headingRepeatFindings(buckets, sites, collected)` call in `main`: T1 turns red (expected carrier units absent). Proves the T1 fixture actually reaches the floor.
- M2 — `affectedSites` filter bypass (last cycle present → return all config sites): T3 turns red (planted shared heading produces repairs under the deployed cycle).
- M3 — `checkPage` missing-file branch `return`s with no `add(...)`: T4 turns red (no `page_unreadable`, exit 0 path instead of unmappable exit 1).
- M4 — `readBodyFile` loses its try/catch (raw `readFileSync` propagates): T5 turns red (exit 1 halt on the peer read instead of a clean pass).

## Run-check results

All runs on HEAD before the test commit; test commit `a3b0f4609` carries the four tests plus the `headingSite` hoist. `check <name>: <exit>` lines cite the run-check log in `implementation/`.

- T1 green at HEAD: `check heading-scale-t1: 0 .../check-heading-scale-t1-1793713882285-3632900.log` — real CLI run over the 10-site fixture, 24 `cross_site_heading_repeat` items across the nine carrier units, `also on` lists verified, no product change needed.
- T3 green: `check heading-scale-t3: 0 .../check-heading-scale-t3-1793713885355-3633259.log`
- T4 green: `check heading-scale-t4: 0 .../check-heading-scale-t4-1793713885379-3633262.log`
- T5 green: `check heading-scale-t5: 0 .../check-heading-scale-t5-1793713885381-3633264.log`
- Existing peer-mix arm (criterion 2) green: `check heading-scale-peers: 0 .../check-heading-scale-peers-1793713887612-3633548.log`
- Post-commit sweep of every heading test: `check heading-scale-final: 0 .../check-heading-scale-final-1793713915776-3636054.log` — 9 pass, 0 fail.

Mutation red proofs (temporary edits, reverted after each run; verified clean tree after):

- M1 red: `check heading-scale-m1: 1 .../check-heading-scale-m1-1793713892029-3634470.log` — `headingRepeatFindings` call removed → T1 exits 1 on `VERIFY_COPY_VERDICT_MISSING` (zero findings forces the verdict halt): the test observes the floor actually ran.
- M2 red: `check heading-scale-m2: 1 .../check-heading-scale-m2-1793713896894-3635162.log` — `affectedSites` ignores `state` → T3's `repairs` fills with `cross_site_heading_repeat: "What we cover" also on site-2` on `site-1/home` (and siblings): the gate ran despite no open sites.
- M3 red: `check heading-scale-m3: 1 .../check-heading-scale-m3-1793713901625-3635430.log` — `checkPage` silently returns on a missing file → T4 exits on `VERIFY_COPY_VERDICT_MISSING`, never the expected `UNMAPPABLE_FINDING:content-verify:page_unreadable:site-1/home`.
- M4 red: `check heading-scale-m4: 1 .../check-heading-scale-m4-1793713905665-3635642.log` — `readBodyFile` propagates → T5 halts exit 1 `ENOENT .../peer-9/04-content/pages/home.md` instead of a clean pass.

Criterion 3 discharged vacuously: every planned case is green on HEAD, so there is no defect to fix and no product-code change.

## Historical cause

The dr-v-wellness-2026-q4 run records were not available to this leaf; whether `headingRepeatFindings` ran on that network at all stays unverified. The leaf proves the floor at real scale on current HEAD and states only that.

## Limitations

- Paraphrase headings ("Where to begin" vs "Where to start") are out of scope by the sameness-contracts lock; the single-site "…in this section/topic" headings are planted as negative controls only.
- Proof is the deterministic floor path on a fixture network, not the production `dr-v-wellness` artifacts, which were never obtained.
- `findings.json` is read for T4's finding observation; the run's exit/stderr are the primary evidence.
