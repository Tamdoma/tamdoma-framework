# Implementation report — native-ads-tags

## Live-proof fixture IDs

Created 2026-11-30 by `live-setup.ts` (`check-live-setup-1796074666220-4164438.log`). Setup wrote the container, property and stream before it recorded their IDs here. The grant required recording each created fixture before the next write:

- GTM container path: `accounts/6383100460/containers/289613633`
- GTM container public ID: `GTM-MDVPPJVK`
- GA4 property: `properties/566348384` (ID `566348384`)
- GA4 web stream: `properties/566348384/dataStreams/16450317124`
- GA4 measurement ID: `G-XN23HNGXMT`

One leftover container from the first (failed) setup run,
`accounts/6383100460/containers/289603548`, was deleted and its absence read
back (GET 404) in the same setup log.

## Implementation

One wave of three parallel workers (sub-briefs `brief-1.md`/`brief-2.md`/`brief-3.md`),
worker commits cherry-picked onto the lane:

- U1 apply-runtime `076f4589aa` — schema variant, `adsImportMismatches`, Q4 pre-write
  halt `ADS_IMPORT_MISMATCH`, foreign `DUPLICATE_GOOGLE_TAG` halts read from the newest
  version before any write, config-tags-first create order, `contentDiff` AW count,
  native output echo. 62/62 tests green (`check-wave1-u1-apply-tests-1796073962548-4132583.log`).
- U2 emission-and-csp `e7fbdb0353` — generate-desired-state Step 3 with three kit
  templates, gated Ads CSP step in security-hints, contracts.md rows.
- U3 routing-and-docs `defd7331ad` — load-handoff/analyze-requirements validation and
  halts (`ADS_CONSENT_MISSING`, `INVALID_CONFIG`), declined-import/execute-run native
  arm, blueprint offer, google-oauth rows.
- All contract tests green on the merged head (`check-wave1-contract-tests-1796073967177-4133228.log`).

Worker-return validation found one test-authoring defect in the plan pass: the relabel
test's import "rebuild" appended a second copy of every resource, which no serializer
output ever produces, and U1 had grown an import-ID dedupe in the runtime to tolerate it.
Corrected under the brief-cited exception (the brief's words are "the import rebuilt"):
`abb510b031` rebuilds the fixture file from the pristine fixture per run, drops the
dedupe and the redundant in-build foreign check, and fixes `declined-import.md` step
references after U2's renumbering. 62/62 green after the correction
(`check-fixup-apply-tests-1796074237506-4148924.log`).

## Live proof (done-criteria 1 and 2)

Disposable fixtures are listed above. Slot B recorded the setup deviation in [F7](../review-B.md).
The deliverable was produced by running the planning steps as written —
goal-to-gtm mapping, generate-desired-state Steps 3-6, the write-deliverables
serializer command and the execute-run verifier (`live-fixture.ts`,
`check-live-build-fixture-1796074722595-4166562.log`; verifier output
`gtm-container-import: ok`).

Criterion 1 — proven:

- First run: `analytics-apply: published version 2 on GTM-MDVPPJVK; readback matched`
  (`check-live-apply-first-1796074828730-4166767.log`). `outputs.json` records
  `run: built`, `readback.matched: true`, `content_differences: []` and the native
  echo `{method: native_tags, conversion_id: AW-000000000, labels}` with no
  googleAdsLinks read.
- Live shape asserted (`check-live-assert-v1-1796074840658-4168552.log`, zero failures):
  exactly one `dest_aw` total, signed, `destinationId AW-000000000`, no unsigned copy;
  exactly one signed `gclidw`; exactly one signed `awct` per label with
  `conversionId 000000000` (abc123 x1, def456 x1), `oncePerEvent`; awct triggers are
  the gaawe triggers (5 and 6, distinct).

Criterion 2 — proven:

- No-change rerun: `readback-only: live version 2 matched the import file`
  (`check-live-apply-nochange-1796074863433-4168901.log`), exit 0.
- Relabeled generate_lead label `abc123` → `xyz789`, import rebuilt through the same
  documented steps (`check-live-relabel-fixture-1796074868090-4169327.log`), rerun:
  `published version 3; readback matched` (`check-live-apply-relabel-1796075017046-4169438.log`).
- Relabeled live shape asserted (`check-live-assert-relabel-1796075028495-4173999.log`,
  zero failures): one `dest_aw`, new label present on its `awct`, zero tags carry
  the old label.

Cleanup proven (`check-live-cleanup-1796075044096-4175679.log`): container DELETEd,
GET 404, no `tamdoma-test-948` in the account's container list; property DELETEd,
`deleteTime` set (`expireTime` 2027-01-04, purge is Google's and unobserved), absent
from accountSummaries.

## Verify

`bun run framework:verify:cheap` exit 0 on the lane head
(`check-implement-verify-cheap-1796075074258-4176847.log`). Lane tip: `abb510b031`.

## Unverified criteria (reported, not weakened)

- Criterion 3 prose half (whether the step text guides a future agent well), criterion 7
  prose half, criterion 8 reading: model-choice judgments per plan D10, for the reviewing
  seat; the mechanical halves are contract-tested.
- The null-record skip of Q4 likewise has no test.
- Whether the GTM console adds an unsigned `dest_aw` on manual import of the declined-arm
  file stays unproven (design scope).
- The live proof used the placeholder `AW-000000000` only; no real conversion ID exists
  per the stop line. Google Ads API readback, click-ID capture and enhanced conversions
  stay out per signposts 1a/5a/6a.

## Final verify receipt

`akrogon verify` green on committed head `dfa04f147b03195432af858c38bf1ce1856e6cb2`
(`check-setup-1796075126830-4191751.log`, `check-cheap-1796075151907-4191751.log`).
Wall times: first live apply ~2 min, relabel apply ~2.5 min, fixture setup ~2.5 min,
`framework:verify:cheap` implement run ~5.5 min.

Commit `dfa04f147b` is the trailer-only empty commit the locked-test rule permits:
`abb510b031`'s correction of the planned test fixture lacked the exact-path
`Test-Change:` trailer form.

## check.fix round (slot A, 2026-11-30, review-B F1-F4/F6-F8)

Review-B replayed real runs and handed seven items: F1 (method switch left signed Ads tags live — the rerun read back as matched), F2 (shared execute routes bypass blueprint/consent gates), F3 (foreign awct constant-held label not constant-resolved), F4 (serializer emitted unsigned Ads tags), F6 (CSP rows verified only by windows; routes never executed security-hints), F8 (schema/prep drift: whitespace source, extra label keys), plus two informational items (F5 manual-import coverage — fully covered by F4's signing; F7 reference-prose updates — no action). F5 was handed to B as an unverify, but F4's repair (signing at the templates) is exactly the coverage F5 asked for — no further work.

Red-first: five reproduction tests in `apply-gtm-api.test.ts` (method-switch retirement for `none` and `ga4_import`, foreign-tag preservation, constant-held foreign label halt, schema edges), one serializer-boundary reproduction in `declined-import.test.ts`, and three contract pins (exact CSP table, route wiring, execute enforcement). Red evidence: `implementation/check-repro-red-apply-1796076214702-63582.log` (5 fails), `implementation/check-repro-red-declined-1796076215058-63982.log`, `implementation/check-repro-red-contracts-1796076266285-66720.log`. The exact-CSP-table pin passed immediately — the document rows were already correct; it replaces the windows B proved insufficient by deleting one row undetected. Committed with Test-Change trailers, then a test correction (the routes-wiring slice excluded the closing frontmatter fence — structurally impossible, proven by two workers in simulation) under `Test-Change:` with red-then-green evidence in the commit body.

One wave, three disjoint workers: U1 runtime (`contentDiff` treats a signed live tag absent from the expected shapes as `retired signed tag` — the rerun rebuilds and the build deletes every signed resource, foreign unsigned resources untouched; `foreignAdsDuplicates` constant-resolves the label; one shared nonblank `source` rule across all three methods), U2 emission (templates carry `notes: "Created by arch-create-analytics-config"` — a real import-format field the serializer passes through — so the import file, the console import and the API path share one ownership rule; routes wire `output/security-hints` before `output/write-deliverables`), U3 prose (blueprint scoping of `native_tags` to advertising-landing-page executions, ignored-as-absent elsewhere with `ga4_import`/`none` unchanged on every blueprint; execute-time `ADS_CONSENT_MISSING`/`INVALID_CONFIG` enforcement before the applicability gate; load-handoff aligned with the schema). Merged-head evidence: `implementation/check-wave2-apply-tests-1796077389390-357369.log` (73/73), `implementation/check-wave2-declined-tests-1796077389764-357768.log` (4/4), `implementation/check-wave2-contract-tests-1796077389993-358026.log` (12/12). `akrogon verify` green at head `91ef375c0387fcb2d9deb6ff9c7a1792e2e36ce4` (`implementation/check-cheap-1796077752857-367641.log`).

Live-proof regression assessment: the criterion-1 and criterion-2 live evidence stands — F1's retired-detection can only fire on signed tags the expected shapes no longer name (none existed in the proven publish), F4 adds a field the import file and API path already agreed on, F2/F8 touch no proven runtime path. The one behavior the live proof did not cover is the retirement path itself, now locked by tests replaying exactly review-B's own replay method (publish native, rebuild with the other method, rerun).

Process notes for B: fix3 disclosed one accidental `git stash push` in violation of the brief, recovered via `git restore --source` and verified byte-for-byte by rerun; the shared stash is empty (verified `git stash list` shows zero entries). fix2/fix3 correctly refused the impossible test rather than editing it — the correction was mine to make.

### B fixture journal, 2026-11-30T22:37:45.566Z

- GTM container `accounts/6383100460/containers/289622723` (public ID `GTM-P267PHF4`).
- GA4 property `properties/566346319`.
- GA4 web stream `properties/566346319/dataStreams/16450595117` (measurement ID `G-VEVVQMBSPX`).

### Slot B live replay on `91ef375c0387fcb2d9deb6ff9c7a1792e2e36ce4`

The corrected setup journal above identifies the fixtures. The existing grant
covers this run on the same operator OAuth identity and disposable accounts.
The fixture builder used the repaired templates and generated the security
contributions for the same native record. Initial inputs and outputs are
preserved in `live-deliverable-repair-b/first/`.

Each live apply used the following arguments through `akrogon run-check`. The
three labels are `live-apply-first`, `live-apply-nochange` and
`live-apply-relabel`. The relabel used the same target and an import rebuilt
with `xyz789` replacing `abc123`.

```bash
bun .claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts \
  --deliverable-dir "<leaf>/implementation/live-deliverable-repair-b" \
  --integrations-path "<leaf>/implementation/live-deliverable-repair-b/live-integrations.yaml"
```

- Setup and import verification passed. The journal was written as setup
  received each ID. [Setup](check-live-setup-b-repair-1796078272130-416541.log) ·
  [First fixture](check-live-build-fixture-b-1796078272322-416706.log) ·
  [Written CSP](check-repair-b-live-csp-exact-1796078386286-419595.log)
- The first live apply built and published version 2, and the authenticated
  readback matched. The version held one signed destination, one signed
  linker and two signed conversion tags, one per expected label.
  [First apply](check-live-apply-first-1796078374665-416892.log) ·
  [Live tag assertions](check-live-assert-first-b-1796078375684-419174.log)
- The unchanged run returned `readback-only`, matched the same version and
  recorded its output in `live-deliverable-repair-b/outputs-nochange.json`.
  [Unchanged run](check-live-apply-nochange-1796078390054-419271.log)
- The rebuilt relabel applied and published version 3. Readback found only
  the two expected conversion labels, with zero tags carrying the old label.
  [Relabel apply](check-live-apply-relabel-1796078538654-419875.log) ·
  [Relabel assertions](check-live-assert-relabel-b-1796078539899-423123.log)
- Cleanup reread container `accounts/6383100460/containers/289622723` as 404.
  Property `properties/566346319` returned a populated `deleteTime`
  and both account lists were clear of the fixture marker. GA4 put the
  property in trash with its API-reported expiry.
  [Authenticated cleanup](check-live-cleanup-b-repair-1796078554349-423225.log)
- The property-create and stream-create failure controls confirmed successful
  cleanup in the same failed setup once the journal held one or two fixture
  IDs. [Failure contract](check-repair-b-live-failure-contract-1796078314053-418164.log)

## check.fix round 2 (slot A, 2026-11-30, review-B round-2 F2/F9)

B's re-check confirmed F1/F3/F4/F6/F8 and handed two product findings: F2 (the CLI consumed the raw shared record with no scope input — a website execution with a native record halted `ADS_IMPORT_MISMATCH` against the very import the builder had correctly stripped) and F9 (my round-1 source fix over-widened: `ga4_import`/`none` previously admitted a quoted whitespace-only source, and the repair must not change their admission). B completed F6/F7 themselves on the reviewed head — the written-config CSP proof and the grant-compliant live replay are their receipts in `implementation/report.md` (slot B section) and `implementation/live-deliverable-repair-b/`; no further live work was needed from A.

Red-first reproductions committed before repair: legacy-source parser admission, CLI-boundary blueprint scoping (spawn against the real CLI with credentials stripped — the website/no-blueprint arms must not print `ADS_IMPORT_MISMATCH`, the landing arm must), and the `scopeGoogleAdsByBlueprint` unit. Red evidence: `implementation/check-repro2-red-apply-1796078794598-441365.log` (file fails to load — the export does not exist; legacy-source assertion red on the product defect).

One wave, two disjoint workers. U1 (`c214652d4f`): `scopeGoogleAdsByBlueprint` exported — native returns null unless `basename(blueprint, ".md")` is `advertising-landing-page`, every other record passes through as the identical reference (no copy: the operator record stays the Q4 reference); the CLI gains strict `--blueprint` and applies the scope before `runApply`. One structural consequence the worker surfaced and implemented correctly: because the locked CLI spawn test strips credentials, the Q4 mismatch check had to move ahead of client creation — `assertAdsImportMatches` extracted and run at the CLI boundary, with `runApply` using the same helper unchanged. U1 also restored `source: z.string().min(1)` for `ga4_import`/`none` exactly; native keeps the nonblank regex. U2 (`319d60d88b`): execute-run documents `--blueprint` verbatim from the handoff envelope with the same effective-record explanation; load-handoff Step 6b restores legacy missing-or-empty admission for `ga4_import`/`none`, whitespace rejection native-only; declined-import needed no edit.

Merged-head evidence: `implementation/check-wave3-apply-tests-1796079360057-459473.log` (76/76), `implementation/check-wave3-contract-tests-1796079360268-459946.log` (12/12), `implementation/check-wave3-declined-tests-1796079360612-460039.log` (4/4); `akrogon verify` green on the committed head below.

Process disclosure carried from the worker returns: fix4 ran one accidental `git stash push` mid-verification, popped immediately, verified state intact; the shared stash is empty (verified zero entries before the cherry-picks). Second recurrence of the same violation class across this leaf's workers — noted for B.

### B fixture journal, 2026-11-30T23:01:47.252Z

- GTM container `accounts/6383100460/containers/289619617` (public ID `GTM-TBSP4KJS`).
- GA4 property `properties/566290562`.
- GA4 web stream `properties/566290562/dataStreams/16450656842` (measurement ID `G-3M4B9LFZJJ`).

### Slot B live replay with explicit landing scope on `f8c3cf157c1f630c2040140335d5e69b216edad1`

The journal above records the container, GA4 property and stream IDs.
Under the same grant, B ran the first, no-change and relabel cases with
`akrogon run-check --name <case> --` and this CLI command.

```bash
bun .claude/skills/arch-create-analytics-config/scripts/apply-gtm-api.ts \
  --deliverable-dir "<leaf>/implementation/live-deliverable-scoped-b" \
  --integrations-path "<leaf>/implementation/live-deliverable-scoped-b/live-integrations.yaml" \
  --blueprint advertising-landing-page
```

- Setup, serializer and import verifier passed. The first native record's
  written config carried all 11 Ads CSP contributions.
  [Setup](check-live-setup-b-scoped-1796079713569-507993.log) ·
  [First fixture](check-live-build-fixture-b-scoped-1796079713764-508206.log) ·
  [Written CSP](check-live-csp-written-b-scoped-1796079713886-508324.log)
- First publish built version 2 and authenticated readback matched. The output
  reported `native_tags` and the live version held the signed destination,
  linker and both conversion tags.
  [First apply](check-live-apply-first-1796079816036-508388.log) ·
  [First live assertions](check-live-assert-first-b-scoped-1796079817166-513584.log)
- The unchanged run returned `readback-only`, kept version 2, and again
  reported `native_tags` with matched readback.
  [Unchanged run](check-live-apply-nochange-1796079831609-513675.log)
- The rebuilt relabel applied and published version 3. The output retained
  `native_tags` with matched readback. The live assertions found the two
  expected labels and zero tags carrying the old label.
  [Relabel apply](check-live-apply-relabel-1796079980628-514124.log) ·
  [Relabel assertions](check-live-assert-relabel-b-scoped-1796079981775-516421.log)
- Authenticated cleanup reread the container as 404, the property as trashed
  with `deleteTime` set, and both account lists as clear of the fixture marker.
  [Cleanup](check-live-cleanup-b-scoped-1796079995777-516511.log)

## check.fix round 3 (slot A, 2026-12-01, review-B round-3 F10)

B confirmed F2/F9 resolved, completed F11 themselves (proof-command correction — `--blueprint advertising-landing-page` appended — plus the scoped live replay on `f8c3cf157c` with cleanup verified), and handed one product finding: F10 — the round-2 scope repair made the effective record null on website/no-blueprint executions, and both `assertAdsImportMatches` and the CLI preflight skipped the Ads-import guard for null, so a stale or misbuilt import holding native Ads tags published them unchecked (B's replay: all four Ads tags live, `matched`, `google_ads: null`).

Red-first reproductions committed before repair: `runApply` with a null record and the native import must halt `ADS_IMPORT_MISMATCH` before any write (zero non-GET fake calls), and the CLI spawn must halt before reaching Google for both scoped-out shapes (website blueprint, no blueprint). Red evidence: `implementation/check-repro3-red-apply-1796080091747-520825.log`.

One delegated worker (`5cb06e129f`): the matcher already treated null like `ga4_import`/`none`; the bypass was the two null skips at the call sites. Both removed — one guard path now covers CLI preflight and `runApply`, with the native arm still never firing for null and no `googleAdsLinks` calls. `execute-run.md` prose and error table extended to the absent effective record; `declined-import.md` needed no edit. Merged-head evidence: `implementation/check-wave4-apply-tests-1796080472410-533946.log` (78/78), `implementation/check-wave4-contract-tests-1796080472665-534460.log` (12/12). `akrogon verify` green at `51cec2ccdc2bb4b4723258f7f053d5d4dbdf3974`.

In-scope native path assessment against B's F11 receipt: the F10 repair touches only the null/absent-record arm — the native in-scope arm (missing-tag, label, AW-ID checks, duplicate checks) is byte-unchanged for non-null records, and the 78-test suite includes the full native lifecycle, so the scoped live replay on `f8c3cf157c` stands without re-proof. No stash incidents this round.
