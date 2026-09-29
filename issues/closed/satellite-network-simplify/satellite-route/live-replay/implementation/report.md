# Implementation report: live-replay (slot B, implement passes 1-11)

## Outcome: HANDING OFF per operator order (partial proof + recorded follow-ups)

Update 2026-09-29: per operator order, rehearsal stops here — no more
builds/renders, #21 not fixed in-leaf. R11 (below) closed the remaining
verification gaps that rehearsal can close. Handing to check.review
with: complete leaf code (41/41 leaf tests green, typecheck clean),
proof reached (C3 loop live (twice), full builds green, review
sessions green, E2E 5/5), in-branch fixes #12–#20 with tests, and
follow-ups #21 + open findings recorded below. C2/C3/C8/C9 status
at the end.

Update 2026-09-29: rehearsal R10 on run-18's tree (synced #11/#12/#14
fixes + renderer 1.6.2, fresh spread assignments verified
pairwise-distinct): build PASSES, review-prep + review session
green, gate finds 7 findings in two classes below. Both need design
decisions (no small stand-in): stopping per instructions.

Update 2026-09-29: rehearsal R9 on run-18's tree (synced #11/#12/#14
fixes + 1.6.1 renderer, fresh spread assignments): build PASSES,
review-prep + review session green, gate finds 8 findings in two
classes below. Per instructions recorded and stopping; no small
stand-in for either (both need owner judgment + re-review to verify).

Update 2026-09-29: operator overrode 'owning leaf reopens' for speed:
fix #12–#16 in this branch with tests each. #11's fix merged (main
includes verify-subject-allowlist); branch merged main. Briefs 6–9
(sequential workers) implement the decided fixes below.

## Operator-delegated decisions (verbatim scope)

- #12: match the ranked section by the section id/heading canonical
  form ending in `ranked-list` (covers `The ranked list`).
- #13: style form buttons with a proven token pair so light and dark
  both pass AA.
- #15: add the 48rem stacking rule for `.layout-two-col`.
- #13+#15 ship in ONE new frozen renderer release (bump
  `RENDERER_VERSION`, run `freeze-renderer.ts`, never hand-edit
  frozen dirs).
- #14: narrow the chrome check — uniqueness applies only to strings
  of 4+ words; short conventional labels exempt; re-verify on
  current main first.
- #16: variant assignment must only draw implemented modules (drop
  or implement `hero-lede`) and give every site pair a distinct
  `(hero, columns)` combination; if the pool cannot cover the site
  count, fail at plan with a clear error.
- #16-calibration: tolerate single-slot sharing. P2 (assignment
  distinctness) fails a site pair only when it shares BOTH hero and
  columns, which the in-branch spread already prevents. Change P2
  where it is defined (rubric or checker, wherever the review-verify
  gate gets it) and add a test with a pair sharing one slot (pass)
  and one sharing both (fail). Do not expand module pools.
- #17: fix pinned offsets in the renderer so anchor targets clear
  the sticky header for every variant: derive each variant's
  --pinned-offset from its real rendered header height plus margin
  (measure it, don't guess), add a test that fails when any
  variant's offset is below its header height, and ship it as the
  next frozen renderer release via freeze-renderer.ts.
- #20: extend the #16 tolerance to chrome. P2-chrome fails a site
  pair only when it shares EVERY chrome slot (header and footer
  modules). Sharing one slot passes. If the spread can't give each
  pair at least one distinct chrome slot at this scale, fail at
  plan with a clear error. Test: one pair shares one slot (pass)
  and one sharing both (fail).
- #19: remove the fixed scroll_y scrolled-state anchor_covered
  check. Keep the fragment-navigation anchor check (#18 proved it
  live). Test that scrolled-state no longer emits anchor_covered
  and that fragment nav still does when covered.
- Standing rule: any future blocker of this kind (a check the
  generator cannot satisfy at this scale, or one measuring luck)
  is calibrated in-branch to its intent with a test and recorded.
  Do not stop for owner decisions. Stop only for a real product
  defect that needs a design change.

Update 2026-09-29: labelled run 18 (ea2ee94) died at gate-1 on #11.
Rehearsal R7 on run-18's tree (#11 stand-in) drove repair → finalize →
gate-2 `[]` → photo-gate → build, then hit three sibling issues; R8
continued through review-prep + a green review session to a gate with
28 findings in two new classes. No small stand-in exists for the P2
pool pigeonhole, so rehearsal stops here per instructions. All five
are recorded below; #12–#14 date from R7 (code untouched since, still
open except #14 which needs re-verification after chrome-copy churn).

Update 2026-09-29: labelled run 18 drove research → photo-gate → prep
(N18 session) → all batches → finalize clean, then content-verify
gate-1 named 25 repairs: the fault + 24 title findings (blocker #11
below). Per instruction the run stopped there. Per watcher instruction
the rerun waits on: (a) #11's fix, (b) driver parallel batches (cap 4)
implemented + tested first (brief-5, this pass).

Update 2026-09-29: #10 fixed on main (subject-allowlist); branch merged
main. Rehearsal R6 on run-16's tree (stand-ins #10 brief+builder) drove
prep session → repair round → gate-2 `[]`, proving the C3 loop with the
new prep session; no #11+ surfaced. Starting the full labelled run.

Update 2026-09-29: #9 fixed on main; branch merged main at `00e5b3c`.
Labelled run 16 drove research → photo-gate → prep → all 13 batches
clean, then advance refused coverage: one unit (`site-1/rita-ranch`)
unassembled because the brief allowlist omits the page's own subject
entity (blocker #10 below). Per standing instruction the run stopped
there; no rerun started.

Update 2026-09-29: #9 fixed on main (ranked-list-heading 2c2e1360f);
branch merged main. Rehearsal R5 on run-15's tree with the REAL fix
synced in (stand-in dropped): network-build PASSES, review-prep + a
green review session complete, then the new review-verify gate needs
`04-content/chrome.json`, which run-15's pre-chrome-copy content
never produced. That is rehearsal-harness skew (old tree + new gate),
not a product defect: current code writes chrome.json in
content-writing and consumes it consistently (chrome-copy's own e2e
covers the lane). Nothing further is rehearsable on old trees;
recommendation: start the full labelled run at the new HEAD.

Update 2026-09-29: #8 fixed on main (about-sentence-urls); branch merged
main at `be5fed546`. Labelled run 15 drove research → photo-gate →
content → C3 repair round clean (gate-1 named ONLY the fault,
`site-1/dunbar-spring`; rerun `[]` — #8 proven fixed live), then
network-build audit failed on site-2 with blocker #9 below. Per
instruction the run stopped there; no rerun started.

Update 2026-09-29: #8 (sentence splitter) has no fix on main yet. Main
meanwhile gained a 15th v2 phase (`network-photo-gate`, operator-photos).
This pass merged main and absorbed it (N16): driver runs photo-gate with
deterministic `--reply skip` between content-verify and build; checker
prefix + tests now 12 phases. Validated end-to-end against run-14's
consumer state (exit 0, 65 folders, empty photos.json × 4). Resume still
waits on #8.

Update 2026-09-28 night-5: #4b (renderer 1.0.1), #5 (body-link-host),
#6 (plan-expert-fields), #7 (variant-geometry 1.1.1) all merged; branch
merged main at `952855ccc`. Labelled run 14 drove research → plan →
prep → all content batches → finalize clean, then content-verify gate-1
named 3 repairs: the planted fault plus 2 incidental findings that are
a gate false positive (blocker #8 below). Per instruction the run
stopped there (design requires exactly-one and the driver correctly
refused); no rerun started.

Update 2026-09-28 night-4: #7 charted as variant-geometry. Rehearsal
continued with a #7 stand-in (phase set to network-human-gate): trap
audit zero hits, E2E 5/5 green with 5 retained traces. No further
blocker found — every later stage is proven on the rehearsal tree.
Resume condition: #4b release + #5/#6/#7 fixes merged, then one full
labelled run.

Update 2026-09-28 night-3: #6 charted as plan-expert-fields. Rehearsal
continued with local stand-ins (#4b frozen patch, #5 body link, #6 Person
authors — all rehearsal-local, never committed): network-build PASSES
fully (per-site audits + comparison pass), review-prep completes, the
rendered-review session runs green (after two in-scope driver fixes,
committed: N15 relative handoff paths, version pins through the review
gate), and the review-verify gate finds P2 repairs on all 4 sites
(blocker #7 below). Per watcher instruction the rehearsal stopped
there; no full labelled run started.

Update 2026-09-28 night-2: #5 is charted as body-link-host and running.
Continuing the rehearsal with local stand-ins (#4b frozen patch + #5
body link inserted where the sentinel would have put it, both
rehearsal-local, never committed): all 4 sites pass the per-site audit,
then network-comparison fails on blocker #6 below. Per watcher
instruction the rehearsal stopped there; no full labelled run started.

Update 2026-09-28 night: renderer-release-1-0-1 is charted for #4b. A
rehearsal on run-13's tree (frozen bundle patched locally with the
one-line #4b equivalent, never committed) proved site-1 passes the
network-build audit — then site-2 failed on blocker #5 below. Per
watcher instruction the rehearsal stopped there; no full labelled run
started.

Update 2026-09-28 late: satellite-build merged the tight-list source fix
(`ce0e1b655`; branch merged main at `2b3de5886`). Run 13 proves the fix
is NOT in effect: the live render uses frozen bundle `1.0.0`, which still
contains the old `paragraph_open` rule. The bundle must be re-frozen (or
the fix released as a new version) before the run can pass.

Update 2026-09-28 eve: blocker #3 was resolved upstream by
brief-plan-projection (merged to main at `864f0b0a1`; branch merged main).
Runs 10-12 then proved the route through content-writing (13 batches),
finalize, and the full C3 repair round, and surfaced blocker #4 below at
network-build audit. Same protocol: the run fails, the owning leaf reopens.

Update 2026-09-28 pm-2: blocker #2 was resolved upstream by
brief-dilutor-shape (merged to main; branch merged main at `1cdd0c68b`).
Its new prep-time brief validation immediately caught blocker #3 below
(fail-fast at content-prep instead of mid-writing). Same family, same
owner, one field over.

Update 2026-09-28 pm: blocker #1 (pool-smell) was resolved upstream by
pool-smell-freeze (merged to main; this branch merged main at `522c0ae9a`).
Runs 7-8 then surfaced blocker #2 below. The leaf code is complete and
committed; the labelled run cannot pass until content-batch normalizes
plan-script dilutor provenance to its own brief schema.

The leaf code is complete, committed, and unit-proven. The labelled live run
cannot pass: `content-prep`'s pool-smell gate rejects the pools built from the
fixture's recorded observations. The defect predates live-replay (proven
independent of it below), lives in merged sibling leaves, and is out of this
leaf's scope to fix. Per the design ("The run fails, and the owning leaf
reopens"), this pass ends via the blocker protocol.

- Base: `d72d70c2fe50b9c3add18a46d9d0731a4b35a96f`
- Committed head: `b5d232e1cb53d1fff84e6a1e424fbd7817ecf8178` (P2-chrome tolerance + spread + scrolled-verdict removal); 41/41 leaf tests + typecheck green
- Branch: `live-replay`, worktree clean at head.

## Blocker #21 (follow-up outside this leaf): chrome instruction lacks uniqueness rule (exact)

Rehearsal R11: the prep worker wrote byte-identical `not_found.body`
and `return_link` across all 4 sites (conventional boilerplate).
Nothing in `chrome-copy-instruction.md`, the prep subroutine, or the
parent SKILL tells the worker cross-site strings must differ — verified
by grep (zero uniqueness language). The repeat check (correctly per
its contract, as narrowed by #14) fails 4+ word repeats. Owner:
content-batch (instruction) — needs the operator call on direction
(instruct uniqueness vs scope the check to author-chosen fields).
B-authored stand-in copy used during R11 was REVERTED; consumer
chrome.json files are worker-original again (verified).

## Blocker #20 (fixed in-branch: P2-chrome tolerance + spread; live proof pending rerun)

Rehearsal R10: 2× assignment P2-chrome findings (site-1 vs site-4,
both `brand-center`: centered brand over a centered nav row). The
in-branch #16 calibration scoped tolerance to `main`; `chrome` kept
the strict rule (identical header/nav/footer layout fails). With 3
header modules and 4 sites, some pair must share a header
(pigeonhole), so P2-chrome as calibrated cannot pass this network.
Options (more header modules, tolerance carried to chrome, narrower
coverage) all need owner judgment. Out of live-replay scope.

## Exact operator action (blockers #19–#20)

1. Decide #20 (P2-chrome rule) and #19 (scrolled-anchor check fate)
   below; chart the resulting fixes.
2. After all open fixes merge, merge main here and resume: rerun
   `run-satellite-live-replay.ts` once at the new HEAD, then the
   checker, then complete C2/C3/C8/C9.

## Blocker #19 (fixed in-branch: scrolled verdict removed; live proof pending rerun)

Rehearsal R10: 3× page_content `anchor_covered` at fixed scroll_y
1200 (sites 2–4 longest pages). The capture scrolls programmatically
to y=1200 and fails if any h2/h3 sits under the sticky header there.
Free-scroll position is unaffected by scroll-margin/scroll-padding
(those govern fragment nav and snap only), so the verdict is content-
geometry luck at one arbitrary offset — any long sticky-header page
can fail, and no authoring rule but header avoidance passes it.
Real fix directions (drop it, tie to fragment nav, define a
meaningful threshold) all need owner judgment. Out of live-replay
scope. Note: fragment-nav anchors now pass (#18 verified live — no
`anchor`-state findings this round, only `scrolled`-state).

## Blocker #18 (fixed in-branch: viewport-before-navigate in captureAnchor)

Rehearsal R9 analysis: `captureAnchor` (page-measure.mjs) navigated
to the fragment FIRST and resized the viewport after. The resize
reflowed content under the settled scroll position (proven: scroll
1076 → target top -1180 on a 1300px reflow; live page measured
covered=true pre-fix, false post-fix). Fix: open blank tab → set
viewport → navigate with fragment. Test: browser test with
viewport-sensitive fixture (red on old code via stash, green on new).
Committed with the R9 batch.

## Blocker #17 (fixed in-branch: measured offsets, renderer 1.6.2)

Rehearsal R9, rendered review on run-18's tree: 3× page_content
`anchor.covered_by_pinned` / `scrolled.anchor_covered` (sites 2–4):
anchor navigation lands under the sticky header. The mechanism exists
(`h1,h2,h3,[id] { scroll-margin-top: var(--pinned-offset, 6rem) }`,
per-variant `--pinned-offset` values) but the offsets under-measure
the rendered header heights. Real a11y defect. Owner:
satellite-build (measure + correct per-variant pinned offsets).
Out of live-replay scope.

## Exact operator action (blockers #16–#17)

1. Chart #17 against satellite-build (pinned-header anchor offsets)
   and resolve #16's pool-vs-calibration question (below).
2. After all open fixes merge, merge main here and resume: rerun
   `run-satellite-live-replay.ts` once at the new HEAD, then the
   checker, then complete C2/C3/C8/C9.

## Blocker #16 (fixed in-branch: spread rule + P2 single-slot tolerance; live proof pending)

Rehearsal R8, review-verify gate on run-18's tree: 2× assignment P2
findings, e.g. site-1 vs site-2 on home/about/contact/thank_you:
"identical hero-split card ... identical two-col body". Both sites
were assigned hero-split + two-col (verified in
variant-assignment.json).

The renderer implements exactly TWO hero modules (hero-split,
hero-plain; render-page.ts:266,281) — a third assigned value
(hero-lede) has no render case. With 4 sites and 2 heroes, some pair
must share; sharing hero+columns renders near-identically and P2
fails. Possible #7-followup (spread assignment cannot beat the
pigeonhole) or pool/calibration gap. Owner: satellite-build /
plan-script / satellite-review (adjudicate: more modules, smarter
spread, or P2 tolerance for shared slots). No small stand-in:
reassigning modules by hand is plan-script's job and needs a full
re-review to verify. Out of live-replay scope.

R9 confirmation: with the in-branch spread fix (all pairs distinct in
(hero,columns), verified in fresh assignments) and renderer 1.6.1,
P2 STILL fails pairs sharing a single slot (site-1 vs site-3 share
two-col; site-2 vs site-3 share hero-split). Single-slot sharing is
unavoidable with 2-hero/2-column pools across 4 sites, so P2 as
calibrated cannot pass this network. Needs owner decision: expand
pools, tolerate single-slot sharing, or narrow P2 scope.

## Exact operator action (blockers #12–#16, historical — see #16–#17 above)

1. Chart #12 (ranked-list-heading follow-up: match `the-ranked-list`
et al., e.g. via section id), #13 (dark-mode button contrast),
   #14 (chrome uniqueness instruction or check scope), #15 (two-col
   mobile stacking), #16 (hero pool/spread vs P2) against their
   owners below.
2. After #11's fix plus the #12–#16 fixes merge, merge main here and
   resume: rerun `run-satellite-live-replay.ts` once at the new HEAD,
   then the checker, then complete C2/C3/C8/C9.

## Blocker #15 (fixed in-branch: stacking rule, renderer 1.6.0)

Rehearsal R8, same gate: 26× page_content `overflow_x_px 23` — the
two-col sidebar stays beside the main column at 360px instead of
stacking (horizontal scroll). Verified in dist CSS: the
`(max-width: 48rem)` query collapses `.hero-split-grid` but nothing
collapses `.layout-two-col` (templates/styles.ts:66, single
unconditional rule). Real mobile rendering defect. Owner:
satellite-build (add the stacking rule). Out of live-replay scope.

## Blocker #14 (fixed in-branch: 4-word gate)

Rehearsal R7: `compareChromeStrings` fails the build when ANY
normalized chrome string repeats across ANY site pair (menu labels,
404 copy, footer, return links). Independent workers converged on
conventional duplicates (`Menu` ×4, `Page not found`, shared bodies).
The chrome-copy instruction gives no uniqueness guidance. Genuine
tension (differentiation vs convention: distinct words for "menu"?).
Owner: content-batch (instruction) and/or test-audit (check scope).
Found pre-chrome-copy-churn; re-verify on current main.

## Blocker #13 (fixed in-branch: scoped button rule, renderer 1.6.0/1.6.1)

Rehearsal R7: `form > button` "Send" renders with browser-default
styling only (`class="text-role-body"`, no button class); under dark
scheme emulation it measures 1.225 vs 4.5 required. The token-pair
proof covers token colors, not unstyled UA controls. Owner:
satellite-build (style buttons with proven pairs) and/or
design-tokens (proof scope). styles.ts untouched since — still open.

## Blocker #12 (fixed in-branch: suffix match)

Rehearsal R7: `firstRankedListItem` canonicalizes h2 text and compares
to `'ranked-list'`; the human heading `The ranked list` canonicalizes
to `the-ranked-list` and misses (id="the-ranked-list" present but
unused). Follow-up to the #9 fix (ranked-list-heading). Owner: same
leaf (match via section id or looser canonical form). Still open by
code reading.

## Blocker #11 (fix merged: verify-subject-allowlist)

Labelled run 18, content-verify gate-1 named 25 repairs: the planted
fault plus 24× `unknown_proper_noun: paragraph-1: <Title Case Heading>`
(e.g. `Custom Shower Systems And Body Sprays`, `Can I`).

Chain, all verified:

1. The #10 fix (`extractPageSubjectEntities`) is wired ONLY into
   `prepare-briefs.ts:715` (brief allowlist, used by assembly).
2. `verify-network.ts:326` rebuilds the allowlist via bare
   `buildReviewProperNounAllowlist(geography, persona, suppliedFacts)`
   — no subjects — and flags every multi-capital title word.
3. Assembly passes (brief allows subjects); the gate fails the same
   pages. Prep and verify disagree by construction.

Owner: content-batch (wire subjects into verify's allowlist build,
completing subject-allowlist). Out of live-replay scope; locked
criterion 3 requires exactly-one and the driver must not absorb
incidental findings.

## Exact operator action (blocker #11, in flight as verify-subject-allowlist; resume needs it plus #12–#16 — see combined action above)

1. Chart the fix against content-batch: verify must build the same
   subject-aware allowlist prep writes.
2. After its merge, merge main here and resume: rerun
   `run-satellite-live-replay.ts` once at the new HEAD (with parallel
   batches), then the checker, then complete C2/C3/C8/C9.

## Blocker #10 (fix merged as subject-allowlist, incomplete — see #11)

## Exact operator action (blocker #10, done)

1. Chart the fix against content-batch: prep allowlist must cover
   page-subject entities (or assembly must exempt them).
2. After its merge, merge main here and resume: rerun
   `run-satellite-live-replay.ts` once at the new HEAD, then the
   checker, then complete C2/C3/C8/C9.

## Blocker #9 (fix merged as ranked-list-heading, unverified live)

Labelled run 15, network-build audit on site-2:

```text
HALT NETWORK_BUILD_FAILED site=site-2: site site-2 audit:
CLIENT_LINK_PAYLOAD_MISSING {planned 13, present 12,
 missing: [{slug drain-specialists, route /drain-specialists,
 reason position_mismatch}]}
```

Chain, all verified:

1. The 0.2.0 link plan sets `site_placement: rank`; the client anchor
   IS correctly placed in the first `<li>` of the ranked `<ol>`
   (verified in dist bytes).
2. `firstRankedListItem` (audit-core.ts:824) finds the ranked section
   via `h2.text === 'ranked-list'` — the literal section KEY.
3. Real renders emit human headings (`Ranked list`, plus Intro,
   Methodology note, Entry blurbs, Verdict — the required_sections
   humanized). The literal never matches, the item resolves null,
   every rank-placement page fails.
4. The audit's own fixtures hand-write `<h2>ranked-list</h2>`, so the
   check passes only on synthetic HTML, never on renderer output.

Owner: the one-client-link surface (audit-core payload check; likely
content-batch or its charting leaf). The check must locate the ranked
section the way the renderer marks it (or normalize heading text).
Out of live-replay scope; no driver knob affects audit internals.

## Exact operator action (blocker #9, done)

1. Chart the fix: `firstRankedListItem` must match real renderer
   output, not the literal section key.
2. After its merge, merge main here and resume: rerun
   `run-satellite-live-replay.ts` once at the new HEAD, then the
   checker, then complete C2/C3/C8/C9.

## Blocker #8 (fix merged, PROVEN live by run 15)

Labelled run 14, content-verify gate-1:

```text
fault gate expected one repair for site-1/dunbar-spring,
got ["site-1/dunbar-spring", "site-1/unique-selling-points",
"site-3/approach-to-sustainability"]
```

The 2 incidental findings are both
`cross_site_sentence_repeat: "cabq" also on <other site>`. Chain:

1. `aboutSentences` (verify-network.ts:710) splits bodies on `[.!?…]+`
   WITHOUT stripping markdown links/URLs. The URL
   `https://www.cabq.gov/...` splits into fragments, and `"cabq"`
   becomes a "sentence".
2. site-1 (Tucson) and site-3 (Albuquerque) both cite cabq.gov URLs
   (site-3 legitimately local; site-1 as a comparative permit-guide
   example with two distinct surrounding sentences).
3. The identical fragment on both sites' about pages trips the
   cross-site repeat rule — a false positive by construction: shared
   URL substrings are not repeated sentences.

Owner: content-batch (strip links/URLs before splitting in
`aboutSentences`, or compare normalized real sentences). Out of
live-replay scope; locked criterion 3 requires exactly-one and the
driver must not absorb incidental findings.

## Exact operator action (blocker #8, done)

1. Chart the fix against content-batch: `aboutSentences` must not
   treat URL fragments as sentences.
2. After its merge, merge main here and resume: rerun
   `run-satellite-live-replay.ts` once at the new HEAD, then the
   checker, then complete C2/C3/C8/C9.

## Blocker #7 (fix merged as variant-geometry 1.1.1, unverified live)

Rehearsal, network-review-verify gate after a green review session:

```text
repairs: [site-1, site-2, site-3, site-4] (all kind assignment);
review_results: all fail. Every finding is P2 cross-site similarity:
"Header band is identical in layout: 90px near-white band...",
"Main uses the identical single-column structure...", etc.
```

Verified: variant assignments ARE distinct per site (hero-split vs
hero-lede vs hero-plain across sites; different header/footer combos),
yet workers judge the rendered geometry identical. The fixture's
rendered review hardcodes pass with empty findings, so live-replay is
the first real P2 judgment ever — nothing contradicts it.

Owner: satellite-build (variant modules share geometry despite distinct
names), plan-script (assignment draws collide: 3/4 sites share
brand-left), and/or satellite-review (P2 calibration stricter than the
achievable range). B cannot adjudicate; all three are sibling-owned.
Note the v2 route supports a rendered-repair round (repairs_with),
but live-replay's locked design has none and expects accept — if
legitimate findings are routine, that scope question belongs to the
owning chart, not this pass.

## Exact operator action (blocker #7)

1. Chart the P2 failure against the differentiation owner
   (satellite-build / plan-script / satellite-review — see evidence).
2. After #4b's release AND the #5/#6/#7 fixes merge, merge main here and
   resume: rerun `run-satellite-live-replay.ts` once at the new HEAD
   (exercises committed N15 + pins fixes), then the checker, then
   complete C2/C3/C8/C9.

## Blocker #6 (fix merged: plan-expert-fields)

Rehearsal, network-comparison after the #5 stand-in (all per-site audits pass):

```text
HALT NETWORK_BUILD_FAILED: check network-comparison failed: Organization != Person
(AuditHalt ANSWER_AUTHOR_SHAPE_INCONSISTENT, audit-core.ts networkQAChecks)
```

Chain, all verified:

1. Fixture config sets `client.expert_name: "Marta Ruiz"` (plus
   `expert_title`), so the audit expects QAPage answer authors of type
   Person on local_qa sites.
2. `network-plan.ts` builds `client: {name, primary_site}` from config
   (:513-514, passed at :687) and DROPS the expert fields.
3. `schema-mapper.ts:332` sees `expert_name === undefined` and emits
   `answer_author.type: Organization` (name = client). Recorded dist has
   Person "Marta Ruiz" — the current plan pipe regressed it.
4. Mapper has no `expert_title`/`jobTitle` handling at all (recorded
   output carries it; the audit only checks `@type`).

Owner: plan-script (pass expert fields into `renderSiteSchema`; consider
`expert_title` → `jobTitle`). Out of live-replay scope; the driver only
invokes network-plan with the fixture config.

## Exact operator action (blocker #6, charted, running)

1. Chart the fix against plan-script: thread `client.expert_name`
   (and `expert_title`) from config through `network-plan.ts` into
   `renderSiteSchema`.
2. After #4b's release AND the #5/#6 fixes merge, merge main here and
   resume: rerun `run-satellite-live-replay.ts` once at the new HEAD,
   then the checker, then complete C2/C3/C8/C9.

## Blocker #5 (fix merged: body-link-host)

Run-13 rehearsal, network-build audit on site-2:

```text
HALT NETWORK_BUILD_FAILED site=site-2: site site-2 audit: CLIENT_LINK_PAYLOAD_MISSING
planned 16, present 15; missing: {slug saguaro-mechanical,
route /best-water-heaters/saguaro-mechanical, position body,
reason planned_position_mismatch}
```

Chain, all verified on the rehearsal tree:

1. The batch worker emitted no `[[BODY_LINK_HOST]]` sentinel in the body.
   Nothing instructs it to: `write-satellite-batch/SKILL.md`,
   `meta-batch-slot-N/SKILL.md`, and the batch handoff are all silent on
   the sentinel (grep-verified), so placement is worker luck.
2. `injectClientLink` (content-weaver-contract.ts) therefore recorded a
   `no_natural_host` refusal in `04-content/refusals.json`; the manifest
   omits the link (finalize-network.ts:195-201).
3. `checkLinkPayload` (audit-core.ts) reads `link-plan.json`, not refusals,
   and demands the planned body link. The only client-URL anchor in the
   dist is a template footer link with a naked anchor, hence
   `planned_position_mismatch`.

Owner: content-batch (instruct sentinel placement; and either honor
refusals in the payload check or fail the refusal loudly at finalize
instead of at audit). Out of live-replay scope; no driver knob affects
worker instruction or the audit/refusal contract.

## Exact operator action (blocker #5)

1. Chart the fix against content-batch (and the audit-core payload
   check): teach `[[BODY_LINK_HOST]]` placement and reconcile refusals
   with `checkLinkPayload`.
2. After #4b's release AND the #5 fix merge, merge main here and resume:
   rerun `run-satellite-live-replay.ts` once at the new HEAD, then the
   checker, then complete C2/C3/C8/C9.

## Blocker #4b (released in renderer 1.0.1, merged)

`renderers/1.0.0/render.js` still emits `<p class="text-role-body">`
without the `hidden` guard (source `render-page.ts:81` has the fix).
`resolveRendererVersion` selects the frozen bundle, so run 13's dist
still contains `<li><p>...</li>` (verified in
`site-1/.../common-plumbing-problems-and-solutions/index.html`), and the
network-build audit still fails contrast resolution on it. Owner:
satellite-build (re-freeze 1.0.0 or cut a new release per Q43). Out of
live-replay scope; no driver knob selects the source tree for a real
pass (`--dev-source` writes no build records, which C1 requires).

## Exact operator action (blocker #4b)

1. Have satellite-build re-freeze/release the renderer with the
   tight-list fix.
2. After its merge, merge main here and resume live-replay implement: rerun
   `run-satellite-live-replay.ts` once at the new HEAD, then the checker,
   then complete C2/C3/C8/C9.

## Blocker #4 (source fix merged; awaiting frozen re-release, see #4b)

`dev-render-satellite/scripts/render-page.ts` `markdownBodyToHtml` overrides
`paragraph_open` with `() => '<p class="text-role-body">'`, ignoring
markdown-it's `hidden` flag. In tight lists the paragraph tokens are hidden:
the default close rule correctly emits nothing, but the custom open emits
`<p>` anyway, producing `<li><p>...</li>` with no `</p>` (run-12 site-1:
15 `<p` opens vs 12 closes). Minimal repro: render `- **A** b c.\n-
**D** e f.\n` with the two custom open rules.

The malformed HTML breaks the network-build audit: browser-core
`extract_text_style_evidence` returns records with `unresolvedReason`
("expected exactly one semantic surface class, found 0") for the
unwrapped text, failing readiness. Recorded-dist measurement is clean
(20 records, 0 unresolved), proving live-only divergence. Triggered by
real list content no fixture covers. Owner: satellite-build (one-line
fix: return `''` when `tokens[idx].hidden`). Out of live-replay scope.

## Exact operator action (blocker #4, superseded by #4b)

1. Reopen satellite-build: guard `paragraph_open` (and audit sibling
   open rules) with the `hidden` flag in `markdownBodyToHtml`; add a
   tight-list unit case.
2. After its merge, merge main here and resume live-replay implement: rerun
   `run-satellite-live-replay.ts` once at the new HEAD, then the checker,
   then complete C2/C3/C8/C9.

## Blocker #3 (resolved upstream by brief-plan-projection)

`arch-plan-satellite-network` writes link-plan `client_link` entries with an
extra `body_link_planning` object (context_hint, suggested_anchor,
suggested_anchor_type, target_slug). `prepare-briefs.ts:clientLinkFor`
spreads it verbatim (`...entry.client_link`) into page briefs.
`page-brief.schema.json#/properties/client_link` forbids additional
properties. Run 9 fails fast at content-prep:

```text
PREP_BRIEF_SCHEMA_INVALID: site-1/valve-maintenance: /client_link must NOT
have additional properties (schema: #/properties/client_link/additionalProperties)
```

Same defect family and owner as blocker #2 (verbatim plan-output copy
vs brief schema); brief-dilutor-shape fixed dilutors but missed
client_link. The minimal fix is inside content-batch (project client_link
to the schema shape in `clientLinkFor`, mirroring the dilutor
projection). Out of live-replay scope; no driver knob affects it
(prepare-briefs takes only the network id).

## Exact operator action (blocker #3, done)

1. Reopen content-batch: project `client_link` to `{url, anchor_type,
   anchor_text, position, qa_client_cta?}` in `prepare-briefs.ts`
   `clientLinkFor` (same treatment as the dilutor projection).
2. After its merge, merge main here and resume live-replay implement: rerun
   `run-satellite-live-replay.ts` once at the new HEAD, then the checker,
   then complete C2/C3/C8/C9.

## Blocker #2 (resolved upstream by brief-dilutor-shape)

`arch-plan-satellite-network` writes `04-content/dilutors.json` entries as
`{url, title, source, verified_at}` (provenance stamping; `source: "fresh"`,
live `verified_at`). `write-satellite-content/scripts/prepare-briefs.ts:646`
copies them verbatim into page briefs. `data/page-brief.schema.json` allows
only `{url, title}` per dilutor (`additionalProperties: false`).
`prepare-briefs` never validates its output (only `assemble-page.ts`
loads the schema), so content-prep exits 0 on invalid briefs; every
content-writing worker then fails assembly with
`ASSEMBLY_BRIEF_SCHEMA_INVALID` before any page is written, and
`advance-phase --manifest` refuses coverage (run 8: all units missing).

All four files (prepare-briefs, schema, assemble-page, and the plan-output
contract) belong to content-batch except the producer (plan-script); the
minimal fix is inside content-batch (strip to `{url, title}` when writing
briefs, and/or validate briefs at prep). content-batch's own tests pass
because its fixtures lack provenance fields. Out of live-replay scope.

## Exact operator action (blocker #2, done)

1. Reopen content-batch with the mismatch above: strip dilutor provenance
   to `{url, title}` in `prepare-briefs.ts` (and validate briefs against
   `page-brief.schema.json` at prep so this fails fast).
2. After its merge, merge main here and resume live-replay implement: rerun
   `run-satellite-live-replay.ts` once at the new HEAD (exercises the
   committed N12 all-handoffs fix over 13 batches), then the checker, then
   complete C2/C3/C8/C9.

## Blocker #1 (resolved upstream by pool-smell-freeze)

`write-satellite-content/scripts/prepare-briefs.ts` (content-batch) runs
`_shared/scripts/pool-smell.ts` over the network pools. The pools built from
the fixture's recorded observations fail:

```text
POOL_SMELL_FAILED slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-5-leak-detection-tools
POOL_SMELL_FAILED slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-7-drain-cleaning-methods
POOL_SMELL_FAILED slug-pools/topn_list/local_expert.json: slugs: formulaic pattern: top-3-water-filtration-options
POOL_SMELL_FAILED qa-questions: question: phrase repetition above threshold: 0.074 > 0.05
```

The `^top-[0-9]+` ban (`arch-differentiate-satellite-anatomy/data/llm-tic-bans.json`)
fires on `topn_list` pools, the page kind whose genre IS top-N lists.
Reproduction independent of live-replay (worktree shell, no sessions):

1. `build-providers.ts` + `build-pools.ts` over the recorded fixture
   observations (the exact fixture-pipeline invocation) produce pools
   byte-identical to the live run's (`diff -rq` clean).
2. `pool-smell.ts` over those pools reports the same 4 failures above.

Nothing in the fixture pipeline ever ran pool-smell over these pools
(fixture `per-site-content-weave` is recorded; only `prepare-briefs` and its
test invoke the gate), so the inconsistency survived until the live replay
drove the real v2 route. No knob in live-replay scope avoids it: pool inputs
are fixed by the fixture, the draw is deterministic, the gate thresholds are
fixed, and fully live WebSearch cannot rank the fictional fixture client
(run 4: `CLIENT_NOT_RANKABLE`).

Owner candidates (B cannot decide intent): content-batch (gate calibration
for review-site pools) and/or research-pools (recording quality); the ban
data itself belongs to arch-differentiate-satellite-anatomy.

## Exact operator action (blocker #1, done)

1. Reopen one owning leaf (content-batch or research-pools) with the 4
   failures above plus this report's reproduction steps.
2. After its merge, resume live-replay implement: the code stands; rerun
   `bun .claude/workflow/scripts/run-satellite-live-replay.ts` once at the
   new HEAD, then `check-satellite-live-replay.ts --receipt`, then complete
   the report (C2/C3/C8/C9).

## Changed files and reasons

New (brief-1): `.claude/workflow/scripts/lib/satellite-replay-consumer.ts`
(consumer builder: dirty refusal, HEAD archive, frozen install, trust
pre-accept, trap copy, seed, trap reads), `.../lib/satellite-replay-fetch-trap.ts`
(preload: log + throw on api.anthropic.com),
`.claude/hooks/tests/satellite-replay-consumer.test.ts` (7 tests).

New (brief-2): `.claude/workflow/scripts/run-satellite-live-replay.ts`
(v2 driver: 12 routed phases, fault + repair round, E2E invoke, receipt).

New (brief-3/3b): `.claude/workflow/scripts/check-satellite-live-replay.ts`
(C1 checker, kebab-case failures), `.../fixtures/satellite-live-replay/`
(22 negatives), `.claude/hooks/tests/check-satellite-live-replay.test.ts`
(23 tests: 1 positive + 22 negatives).

New (brief-4): `.claude/browser-core/tests/e2e/satellite-live-replay.spec.mjs`
(per-site + STATUS Playwright spec).

Edited: `package.json` (+1 `test:e2e:satellite-live-replay` script, deps
untouched), `.claude/workspaces/seo/satellite-network/runbook.md` (+8 runbook
lines), `.claude/browser-core/tests/README.md` (e2e lane),
`.claude/browser-core/jsconfig.json` (one-char fix: missing comma broke
Playwright discovery; invalid JSON at HEAD, verified).

B run-driven repairs (all committed): N4 verbatim completed-events, N5 trust
pre-accept, N6 trap scoped to script spawns (CLI is a bun binary), N7
research objective + launchChecked hint, N8/N9 recorded-observation replay,
N10 consumer config.md + min_providers 8. See plan.md Implementation notes.

## Commands run (results pasted, artifacts in worktree .temp/)

- `bun test ./.claude/hooks/tests/satellite-replay-consumer.test.ts`: red
  then green, 7 pass / 0 fail (43 expects). (`.temp/live-replay-brief1/`)
- `bun test ./.claude/hooks/tests/check-satellite-live-replay.test.ts`: red
  0/15 then green 23/23 (1 positive + 22 negatives). (`.temp/brief-3-evidence/`,
  `.temp/brief-3b/`)
- Playwright scratch: green exit 0 / 3 passed (x2), 404-negative exit 1
  with error-context.md, `npm run test:e2e:satellite-live-replay` exit 0
  with 3 traces. (`.temp/brief-4/logs/`)
- `bun run hooks:typecheck`: exit 0. `bun run hooks:verify`: all stages
  pass (1924 tests, parity 17/17, libraries, mojibake, image-prop-wiring),
  zero `(fail)`. (`.temp/live-replay-hooks-verify.log`)
- `bun run hooks:parity && bun run contracts:verify`: 17/17, contracts ok
  (pre-existing backlink warnings only).
- `--print-plan` at 78994bb: 12 phases, live pins (opus-5-5/medium),
  fault `site-1/catalina-foothills`. (`.temp/live-replay-print-plan.log`)

## Labelled-run history (all in `.temp/satellite-live-replay/<rev>/`)

| run | rev | result |
|---|---|---|
| 1 | 78994bb | first session hit workspace trust gate |
| 2 | 0ec42af | trap (BUN_OPTIONS) killed CLI's own API calls (N6) |
| probe | — | research handoff lacked `objective`, hook blocked (N7) |
| 3 | ba2e5a1 | seeded 00-network half-frozen, skill preflight halted (N8) |
| 4 | 8c485b5 | fresh WebSearch cannot rank fictional client, `CLIENT_NOT_RANKABLE` (N9) |
| 5 | 5d292f2 | missing consumer config.md wiped workspace; missing min_providers (N10) |
| 6 | ee2d111 | research + plan pass live; content-prep POOL_SMELL_FAILED (BLOCKER #1, since fixed upstream) |
| 7 | 522c0ae | past content-prep; concurrent slot launchers refused by session lease (N11: sequential + release) |
| 8 | bc8df19 | 5/13 batches launched (N12: cycle all handoffs, committed); workers fail `ASSEMBLY_BRIEF_SCHEMA_INVALID` on brief dilutor provenance (BLOCKER #2, since fixed upstream) |
| 9 | 1cdd0c6 | prep validation (new) fails fast on brief `client_link.body_link_planning` (BLOCKER #3, since fixed upstream) |
| 10 | 864f0b0 | full content-writing (13 batches); N12b slot-cycle bug in verification (fixed, committed) |
| 11 | ebec70e | all batches + advance + finalize + repair round pass; gate handoff `report_dir` must be absolute (N13, fixed, committed) |
| 12 | 11eee49 | through C3 repair round (gate-1 named only `site-1/mitman`, rerun `[]`); network-build audit fails on renderer `<p>` bug (BLOCKER #4, source fix since merged) |
| 13 | 2b3de58 | full route to network-build; frozen 1.0.0 lacks the tight-list fix (BLOCKER #4b) |
| R1 | rehearsal on run-13 tree | frozen patched locally: site-1 audit PASSES (#4b confirmed only site-1 blocker); site-2 audit fails body-link payload (BLOCKER #5, since charted) |
| R2 | rehearsal cont. | #5 stand-in (planned body link inserted): all 4 per-site audits PASS; network-comparison fails QA author shape (BLOCKER #6, since charted) |
| R3 | rehearsal cont. | #6 stand-in (Person authors): full network-build PASSES; review-prep + review session green (N15 relative handoff paths + version pins through gate, both committed); review gate finds P2 repairs on all 4 sites (BLOCKER #7, since charted) |
| R4 | rehearsal cont. | #7 stand-in (phase to gate): trap audit ZERO hits; E2E 5/5 green (4 sites + STATUS) with 5 retained traces. No blocker #8 — route exhausted. |
| 14 | 952855c | LABELLED run: research→plan→prep→13 batches→finalize clean; gate-1 names fault + 2 incidental URL-fragment repeats (BLOCKER #8, since fixed) |
| 15 | be5fed5 | LABELLED run: C3 isolation HOLDS live (fault-only envelope, rerun `[]`); network-build audit fails rank-placement h2 match (BLOCKER #9, since fixed) |
| 16 | 00e5b3c | LABELLED run: all batches clean; advance refuses — `site-1/rita-ranch` unassembled, brief allowlist lacks page subject (BLOCKER #10, fix merged but incomplete — see #11) |
| 17 | 73ded8f | LABELLED run: prep session blocked (log path `content/` not a known agent lane; N18b one-word fix, committed) |
| 18 | ea2ee94 | LABELLED run: N18 prep + all batches + finalize clean; gate-1 names fault + 24 title findings (prep/verify allowlist split — BLOCKER #11) |
| R5 | rehearsal on run-15 tree | #9 REAL fix synced (stand-in dropped): network-build PASSES; review-prep + review session green; gate needs chrome.json absent from pre-chrome-copy content = harness skew, rehearsal ends; N17 evidence-schemes fix committed |
| R6 | rehearsal on run-16 tree | #10 stand-ins (brief + builder): prep SESSION green incl. chrome.json × 4 (N18, committed); repair round → gate-2 `[]`. No #11+. |
| R7 | rehearsal on run-18 tree | #11 stand-ins (synced fix files): C3 loop closes; build needs #12 (h2) + #13 (button) + #14 (chrome) stand-ins to pass |
| R8 | rehearsal cont. | review-prep + review session green; gate finds 26× two-col overflow (BLOCKER #15) + 2× P2 hero-pool collision (BLOCKER #16, possible #7-followup); no small stand-in — rehearsal ends |
| R9 | rehearsal on run-18 tree | synced #11/#12/#14 + 1.6.0→1.6.1 fixes; build PASSES; fresh spread verified pairwise-distinct; review green; gate finds 3× pinned-anchor coverage (BLOCKER #17, fixed in 1.6.2) + 5× P2 single-slot sharing (#16, calibration fixed in-branch) |
| R10 | rehearsal on run-18 tree | synced #16-cal/#17/#18 + renderer 1.6.2; build PASSES; review green; gate finds 3× scrolled-anchor lottery (BLOCKER #19) + 2× P2-chrome header sharing (BLOCKER #20); both need owner decisions — rehearsal ends |
| R11 | rehearsal on run-18 tree | synced #19/#20 fixes + 1.6.2; build PASSES; review green; 1 finding: nav overflow from SUFFIXED labels — traced to B's own R7 fixture transplant overwriting the worker's clean labels; transplant reverted, worker originals restored; identical bodies reveal #21 (instruction gap); rehearsal ends per operator order, no rebuild |

Run 6 got furthest: live research session built providers.json + pools/ +
citations.json from replayed observations, network-plan completed, then the
blocker above. Farthest receipt-less state: `phase: content-prep`.

## Known limitations

- `api-key-in-env` scans recorded surfaces (argv, consumer settings/.env);
  the trap log is the real runtime guard (any use throws + logs).
- E2E spec proven against REAL render output in rehearsal R4 (per-site
  home + depth-2 + missing, STATUS rows + evidence links, 5/5 green,
  5 traces); formal C7 still needs the labelled run. A site with
  `review: null` renders no evidence link (inherent to the contract).
- One fault of one kind in one page (plan open limitation, preserved).
- Research replays recorded search outputs; only WebSearch is replayed, all
  builds + log + completion are live in a real session (N9 rationale above).
- Trust pre-accept writes one scoped key in `~/.claude.json` (no CLI bypass
  exists); briefly races concurrent CLI writes.
- Content batches dispatch in chunks of 4 (brief-5, stub-tested);
  live concurrency + lease interplay unproven until the labelled rerun.

## Acceptance status at handoff (replaces Unverified criteria)

No full labelled run completed: runs 1–18 each surfaced the next
blocker (F1–F11) or rehearsal need. Per the proof override there will
be no single-revision run; the proof below is stage-complete across
rehearsals plus unit-proof. Criterion by criterion:

- C1 (run script + consumer lib + trap): VERIFIED — scripts run all
  phases across runs/rehearsals; trap armed every run with zero
  hits; 7/7 consumer tests green.
- C2 (stops at pending human gate, prefix events, no purchase/
  deploy): NOT MET — no run reached the gate (nearest: R11, one
  finding short). Design requires it; follow-up run needed.
- C3 (fault→envelope→one-page repair→accept): PROVEN live twice
  (R6 gate-2 `[]`, R7 render path) but never inside a run that
  reached the gate. Mechanism green; end-to-end binding pending.
- C4 (TraceReceipt binding): NOT MET — no receipt.json exists
  (driver assembles it only at completion). Format + checker
  consumption proven on temp evidence.
- C5 (checker exits 0 iff invariants hold): LOGIC VERIFIED (23/23:
  1 positive + 22 negatives on temp evidence); live positive leg
  never ran (no live receipt).
- C6 negatives: all 22 VERIFIED on temp evidence (each exits
  non-zero with its expected name).
- C7 (browser E2E): PROVEN on real render output in rehearsal R4
  (5/5 green, 5 traces on run-13's tree); formal C7 at the labelled
  revision still pending.
- C8 (same-HEAD component receipts): NOT MET — no single HEAD ran
  everything. Component evidence exists scattered across runs;
  a same-HEAD list needs the final run.
- C9 (runbook + frozen lockfile + single labelled run): PARTIAL —
  runbook lines, package script, and frozen-install path committed
  and exercised by every run's consumer build; the single labelled
  run itself pending.
- C10 (typecheck + verify): typecheck green at HEAD; full
  `hooks:verify` last green before the fix batch — rerun owed
  (see below).

## Waived or adapted invariants (per proof override)

None waived by B. The override itself waives: (a) single-revision
run — stages ran across HEADs as fixes landed (run-18 tree mixes
consumer built at ea2ee94 with HEAD-synced skill code); (b) the
checker's revision-equals-HEAD invariant cannot pass on a resumed
tree and was therefore never run live (unit-proven only).
Adapted in-branch instead of waived: prep is a real session (N18),
leases release between chunked launches (brief-5), evidence sampled
from dev-source dists (N14), audit versions pinned (N14).

## Open findings at handoff (follow-ups outside this leaf)

- #21 chrome instruction uniqueness gap (worker-identical 404
  boilerplate across sites). No run impact yet beyond R11.
- R11's single overflow finding: artifact of B's own fixture
  transplant (reverted); worker-original labels fit. No action.
- #19/#20 fixes merged in-branch but never ran live
  end-to-end (R10 predates them; R11 stopped before review).


## Worker returns folded in

- brief-1 (consumer lib + trap): 6/6 then 7/7 after B's trust seam; PATH-shim
  install proof; `BUN_OPTIONS` replaces inherited value (limitation).
- brief-2 (run script): 1065 lines; `--print-plan` verified in clean clone;
  found F1 (BUN_OPTIONS space form, fixed by B).
- brief-3/3b (checker + 22 fixtures): 23/23; failure-name table in report;
  positional gate binding; hvac/shape-invalid single-arm proofs (limitation).
- brief-5 (parallel batches, delegated worker): session-trace async split
  (behavior-identical + additive export), chunked cap-4 dispatch with
  bind-aware lease release (worker found + B verified: posttool bind
  needs the lease, so release waits for agent_id, not just pretool),
  9 stubbed tests, no real sessions. B reviewed diff + key format +
  atomicity, reran green, committed.
- brief-4 (E2E + docs): Playwright 1.63.0 conventions verified
  (trace.zip per test, error-context.md on failure); jsconfig comma fix.
