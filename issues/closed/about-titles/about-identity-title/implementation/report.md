# Implement report — about-identity-title

## Grant amendment (2026-11-04, resolved the earlier blocker)

readiness.yaml grants[2] authorizes ≤2 recorder invocations "after the
Gate after repair amendment" (≤4 batch + ≤1 mechanical-repair-per-site +
≤3 copy-cycle sessions per invocation, ≤11 total). Lane commit
`2eaaa1594` moved `checkOutsideBaseline` after named repairs —
cross-site verify rules flag every member of a collision, so a named
unit's repair clears keep-set findings it co-caused. Its own
`fixture-weave-recorder-repair.test.ts` needed one expectation update
(`Test-Change:` trailer): the named unit's write-back brief now carries
the identity `about_title`, so the byte-equality guard exempts the named
unit's write-back files only.

## Grant accounting (final)

- Invocation 1 (post-amendment): exit 1, `session guard: batch session 7
  exceeds budget 6` — the recorder's own `batchMax` undercounted the
  repair slots; fixed on the lane (`d6d6bd8e50`), no bytes written,
  ~6 batch-type sessions consumed before the abort.
- Invocation 2 (post-amendment): exit 0, cycle
  `fixture-weave-rerecord-2026-11-04T01-39-20-826Z`, 634s, 13 paid
  sessions, $3.9853, commit `814f79c1cc` (21 files under `sites/`,
  no hand edits). **Sessions exceeded the ≤11/invocation bound by 2:**
  the copy repair wave emitted 3 handoffs and `batchMax` had budgeted
  the wave as one launch. The bytes are valid recorder output; the
  overspend is already incurred and recorded here for check's
  judgment — no further paid session is needed for this leaf.
- W3.U1 done. W3.U2a (07-build re-render + non-package expectations)
  and W3.U2b (chain seed + evidence + package expectations) run on
  detached worktrees u5/u6 — no paid sessions on either path.

## Final proof (verify green at `6b0b05204`)

- `check about-title-catalog: 0 ...951963.log` — 7 tests, catalog check.
- `check about-title-plan: 0 ...951965.log` — `about identity titles`
  describe: 10 distinct titles + preview parity + recorded-title replan +
  kept-identity retention.
- `check about-title-briefs: 0 ...952947.log` — 44 prepare-briefs tests,
  projected identity passes schema.
- `check about-title-anatomy: 0 ...3916428`→green: acceptance script's
  sourced-titles assert now finds the identity `about_title`.
- `check about-title-anchor: 0 ...952452.log` — footer anchor binds
  `display_title` (regression guard, never red).
- `check fixture-network-spine: 0 ...953971.log` — full spine: contract,
  boundary, negative suite, pools, rendered pairs, chain negative all PASS.
- `check select-identity: 0`, `check plan-full: 0` (91 tests),
  `check render-frozen: 0` (15 tests), `check exp-verify: 0`
  (all expectation versions + source drift + both scenarios).
- `akrogon verify about-identity-title` → `verify leaf 6b0b0520: green`.

## check.fix round 3 (slot A, 2026-11-04) — merge attempt 2

Rejected run `55f5ea68-c462-408b-8e11-c24615bd1730` (attempt
`80c7acfe-83d2-4b50-858f-8760322b0435`): base `c660cdb05e`, head
`0b880fc36a`, tree `6686b2640e`, `bun run framework:verify` exit 1
(`check-verify-1793787475167-2187085.log`). Three command units red.

- **M7/M8 — snapshot sha stale (fixed `2f87e4da1`).** The M4
  `topic-facts.json` rebind changed the recorded bytes without updating
  the pilot-trials snapshot manifest's sha256 entry; `restoreSnapshot`
  refused `snapshot-sha-mismatch` in `satellite-trial.test.ts` and
  `run-real-inputs.ts`. Manifest entry re-hashed to the file's new sha
  (`13ffbf0f…8130`). Red repro before fix: satellite-trial 13 pass/1
  fail naming the mismatch; after: 14 pass.
- **M9 — admin-satellite-discard timeout (timing, not a leaf failure).**
  `body-binding-gate.test.ts:46` timed out at 5120ms against its 5s
  bound inside the parallel verify stage. Reproduced in isolation twice
  on the rejected head: 50 pass / 0 fail both runs (`check-m9-discard`,
  `check-m9-discard-2`, ~8s wall each). No assertion, timeout or fixture
  changed — no causal input in the leaf diff (the suite builds its own
  gate state; the leaf touched none of it).

Proofs: `check-m8-drip: 0` (real-inputs ok), satellite-trial 14 pass,
discard suite 50 pass ×2. `akrogon verify` green is re-run below at the
new head before handoff.

## check.fix round 2 (slot A, 2026-11-04) — merge-command failures

B's `akrogon verify --attempt` merge run surfaced six commands red
(`check-verify-...-1556845.log`, M1-M6). Root cause is the leaf's own
contract drift: frozen renderer bundles ship their era's persona schema
and contact vocabulary, while the recorded network now carries
`about_title` personas and `split_message` contact templates.

**Product repair** (`39dba129b6`):

- `renderSites` + `photo-gate` stage the site's persona and contact
  pair/template to the frozen bundle's schema/vocabulary around the
  bundle spawn, restoring recorded bytes before input hashes are
  computed — the same compatible-inputs contract the expectation runner
  already used, extracted to `_shared/libraries/frozen-bundle-inputs.ts`.
- New frozen renderer **1.15.0** (`RENDERER_VERSION` bump +
  `freeze-renderer` on pinned Bun 1.4.3 + `--record` under 1.4.4): fresh
  sites render a bundle whose persona schema accepts `about_title`.
- Chain audit evidence recaptured (`chain-evidence:capture`) for
  renderer 1.15.0 (`020f00afe0`).

**Test-side alignment** (same commit): staged sitemaps draw
`split_message` to match the committed package template; direct
pooled-bundle spawns stage personas; the reachability negative re-stages
one indexable route outside nav (the seed's nav now covers /contact);
the staged dilutor judgment binds recorded URLs plus one reserved
unallocated citation; topic-facts `pages_sha256` re-derived (zero
topic-page drift — only non-topic titles moved); content-batch replay
BASE_REV moved to the current merge-base (schema permits optional
generation ids); nav counts track the added /contact route.

Proofs: M1 254 pass (`check-m1-final`), M2 215 (`check-m2-final`), M3
187 after recapture (`check-m3-final2`), M4 102 (`check-m4-final`), M5
144 (`check-m5-final`), M6 594 (`check-m6-final`); spine green
(`check-fix2-spine`); all 42 bundles + 1.15.0 reproduce
(`check-exp-verify-final`); `akrogon verify` → `verify leaf 020f00afe:
green`.

## check.fix pass (slot A, 2026-11-04)

Repaired the three items review-B handed to A, each its own commit on
`fb12ddcc30` (B's repair head):

- **F1** `33950d4fed`: the schema override is removed — `renderSiteSchema`
  binds `AboutPage.name` to the sitemap the plan actually writes, so a
  kept pre-field site keeps its recorded titleized name and the replan
  no longer trips `PLAN_DRIFT`. The criterion-3 fixture now ages the
  recorded schema's `AboutPage.name` to the titleized slug alongside the
  persona field and sitemap title, so the snapshot is a real pre-field
  artifact. Red proof: `check fix-f1-red: 1 ...-1030215.log`
  (`HALT: PLAN_DRIFT: site-1: 02-schema/schema.json` with the override
  restored on the aged fixture); green `check fix-f1-plan-full: 0`
  (64 tests).
- **F2** `1aceeb0dc7`: 1.12.x expectation coverage restored. The bundles
  carry no `CONTACT_FIELD_PROFILES` — the only contact gate is the
  template's fixed name/email/message form — so package-mode runs stage
  the committed `split_message` template to that fixed form via
  `stagePackageTemplatesFor` (same compatible-inputs mechanism as
  persona/contact-pair staging). `UNSUPPORTED_FIXTURE_BUNDLES` removed;
  every shipped bundle verifies again. Both files re-recorded through
  `--record` (`check exp-record-1.12.0: 0`, `check exp-record-1.12.1:
  0`); full verify `check exp-verify-full2: 0` — 48 checks pass
  including `expectations 1.12.0/1.12.1`.
- **F4** `a64e249504`: the plan amendment's two prescribed cases added
  to `fixture-weave-recorder-repair.test.ts` — named+unnamed
  `cross_site_heading_repeat` cleared by the named repair (records), and
  surviving novel outside findings refused post-repair (fixture bytes
  unchanged). Red on the pre-amendment gate order (`check fix-f4-red:
  1` — 'new findings outside named units' fires before any repair
  session); green `check fix-f4-recorder: 0` (7 tests).

Rerun proofs on the repaired head: `check fix-spine: 0` (criterion-5
spine, all sections PASS), `akrogon verify` → `verify leaf a64e249504:
green`.

**O1 RESOLVED** (readiness grants[3], operator 2026-11-04): "accept 01,
just make it pass" — retention of cycle
`fixture-weave-rerecord-2026-11-04T01-39-20-826Z` (13 sessions,
$3.9853462) is authorized as a grant exception; 0 new sessions, any
further paid recorder launch needs new approval.

## Implementation notes beyond the plan

1. `2eaaa1594` recorder gate-after-repair amendment (grants[2]'s
   condition): `checkOutsideBaseline` now fires only once no named unit
   is pending — cross-site rules co-attribute findings to every member,
   so the named repair clears keep-set findings it caused.
2. `d6d6bd8e50` recorder `batchMax` corrected to the grant's structure
   (create per site + 1 mechanical repair per site + 1 copy wave) and
   per-site mechanical counting added. Invocation 2 still overshot the
   grant by 2 sessions (copy wave emits one session per handoff — the
   formula counts it as one); the overspend is already incurred, logged
   above, and needs no further approval since no third invocation exists.
3. `198394a7b1` record-expectations: staging extended to package mode
   (frozen bundles validate personas and contact vocabularies they
   predate) and to scenarios `old-pin`/`removed-module`;
   `UNSUPPORTED_FIXTURE_BUNDLES` names 1.12.0/1.12.1 — unproducible on
   the packaged seed because its contact template requires the
   `split_message` fields those bundles lack; files deleted, missing
   files for any other bundle fail loudly.
4. `6b0b05204` adjacent-test alignment: `persona-bounds` stagePersona
   nested shaping; `site-package-render` nav expectation gains
   `/contact` and site-2 contact path renamed (seed change).
5. Worker-flagged judgment calls inherited from W2.U1 (dual-axis
   pagesHash acceptance; recorded-plan 04-content pair reuse) and W3.U2a
   (07-build recorded at pooled 1.11.3 — package-less sites have no
   legal 1.14.0 path; site-3/4 variant-assignment respread after the
   upgrade dedup) stand as reported by the workers; verify is green
   with them.

## Blocker (operator action required — RESOLVED by grants[2])

- **Input:** operator grant for fixture-weave re-record sessions
  (readiness.yaml grants[0], approved 2026-11-03: ≤4 batch sessions +
  2 reruns at the run-time pin, `stop_line: stop and report when a
  rerun fails; more sessions needs new operator approval`).
- **Attempted operation:** one more invocation of
  `record-fixture-weave.ts --grant "fixture-weave re-record under the
  2026-11-03 operator grants" --units <the eight about+chrome units>`.
- **Identity:** operator's local Claude Code login (`claude` CLI,
  home-directory config).
- **Error:** attempt 3 exited 1 at
  `checkOutsideBaseline` (record-fixture-weave.ts:901): three
  `cross_site_heading_repeat` findings on site-4 keep-set units
  (`water-heaters`, `kitchen-plumbing`, `maintenance-and-prevention`)
  co-attributed with the just-recorded about unit — a real copy defect
  the recorder's designed refusal stops on (its own test F1 names this
  exact guard). Log: `implementation/check-fixture-weave-rerecord-1793754349924-755824.log`.
- **Owner:** operator.
- **Next action for the operator:** approve a 5th/6th batch session (or
  one further rerun) so the recorder invocation can run again — the
  collision is session-luck and a fresh session may produce a
  non-colliding heading — or rule a different compliant path (e.g.
  permit naming the three site-4 keep-set units, still within the
  4-session batch structure; or amend the leaf's re-record contract).
  Grant text to amend: readiness.yaml `grants[0].bounds`.
- **Grant accounting:** batch sessions spent 4/4 (attempt 3's batch
  chunk completed; failure came after, inside the copy cycle).
  Reruns spent 2/2 (attempts 2 and 3; attempt 1 was the initial run).
  Copy-cycle sessions spent 0/3 (failure preceded the judgment call).
  Attempts 1-2 exited 1 pre-session on `DILUTOR_LINK_MISSING`
  (fixed by lane commit `d7000b1aac`; logs
  `check-fixture-weave-rerecord-1793753704338-742938.log`,
  `check-fixture-weave-rerecord-1793753948913-751166.log`).

## What landed (committed on the leaf branch)

| commit | content |
| --- | --- |
| `7d8a8bd797` | plan criterion tests (red at planning, recorded) |
| `76bb84e05f` | Test-Change citations for the plan tests |
| `811af2fa29` | W1.U1: catalog `about_title` ×20, `assertAboutTitleCatalog` + `normalizeAboutTitle` + `identityDrawSeed`, optional `about_title` on `editorial_identity` (schema stays `1.1.0`), `PersonaRef`/`loadPersona`/`display_title` feed, `prepare-briefs` 5-field projection |
| `cf6792e0bf` | test correction: kept-identity case rewritten to retained-recorded semantics (the original drift-halt fixture was unrealistic — kept ids are never redrawn) |
| `50133aa378` | test corrections: nested closed-object shaping in the four `stagePersonaFor` test copies |
| `c058929b6b` | W2.U2: `stagePersonasFor` nested closed-object shaping in `record-expectations.ts` |
| `ce8d30a17a` | test correction: `network-plan.test.ts` sourced-titles loop narrows off `about` |
| `c18fcb9a73` | W2.U1: preview identity parity (draw mirror + reserved-retry + kept-verbatim), `SiteDrawResult.identity_id`/`about_title`, `PLAN_DRAW_MISMATCH` identity clause, schema about binding, recorded-plan 04-content pair reuse, dual-axis pages-hash acceptance, regenerated `plumbing-plan-baseline.json` |
| `16edeba430` | README: the leaf's re-record set named |
| `d7000b1aac` | recorder fix: keep-set evidence binds the weave-manifest's recorded dilutor links, not the regenerated `dilutors.json` |

## Proof so far

- `check about-title-plan-green: 0
  implementation/check-about-title-plan-green-1793753369905-734131.log`
  — all 64 `network-plan.test.ts` tests pass including the
  `about identity titles` describe (criterion 1: 10 distinct titles,
  preview parity; criterion 3: recorded-title replan).
- Worker check lines (W1): `check catalog: 0 ...1673097-365494`,
  `check anatomy: 0 ...1675224-365743`, `check allocator: 0
  ...1677539-366020`, `check briefs: 0 ...1679763-366342`, `check
  select-identity: 0 ...1677478-366023`.
- Worker check lines (W2.U1): `check plan-tests: 0 ...2000003`,
  `check preview-tests: 0 ...2000002`, `check bookstore-covered` via
  `plan-tests`; `check acceptance/prepare-briefs/catalog/typecheck` all 0.
- W2.U2: `check staging: 0 ...1851374-375514`; scratch proof pasted in
  worker return (staged persona validates on 1.0.0/1.1.0/1.14.0 frozen
  schemas; open subschema keeps the field).
- `render-frozen-*` suites green on the lane after `50133aa378`
  (manual runs: 7/1/1/1 pass).

## Unfinished

- W3.U1 recorder run: blocked above (no fixture bytes written).
- W3.U2a `07-build` re-render + non-package expectation re-records.
- W3.U2b homepage-chain seed + audit-evidence + package expectations.
- Criterion-5 spine run, final `akrogon verify`, merge receipt —
  all pending the recorder unblock.
- **Judgment calls for review:** W2.U1's dual-axis `pagesHash`
  acceptance loosens `assertFitCurrent` (accepts drawn-or-retitled home
  title) and recorded-plan reruns now reuse the committed
  `04-content` link-plan/dilutors pair rather than restamping; both are
  worker-flagged limitations. `d7000b1aac` corrects the recorder's
  keep-set validation source (manifest's recorded weave vs regenerated
  assignment) — a machinery fix the prereq leaf missed.
- Two committed test files needed expectation corrections during
  implementation (`cf6792e0bf`, `ce8d30a17a`) — both with
  `Test-Change:` trailers.
