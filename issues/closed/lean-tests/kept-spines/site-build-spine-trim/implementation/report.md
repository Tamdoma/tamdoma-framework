# Implementation report — site-build-spine-trim

Base: `dcc8bc9d3f8118d3924095424c6a702f0eece432` (origin/main after refresh). Committed head: `afc336681c16ad61e6fcc3260d42e77cc74cdf47` (CSP stamp restored for review B F1). Latest leaf verify receipt is for `29e1f6b71f75ed3ce2ab5e145ac39817964f2264`, before that restoration. Original base before refresh: `a68771f027cb807fdd90e9891556d4f9f59483f2`; refresh rebased 5 leaf commits cleanly onto main, no conflicts. Net diff: 155 files changed, +2072/−7995. Review B F2 remains open for A's recorded-choice correction.

## What changed and why

Five commits, one per worker unit, each carrying its `Test-Change:` trailers:

1. `412fd90c0f` csp-spine trim (U4): test file 20 → 13 cases; stage-1 transcript stripped 542KB → 10KB; deleted unread inputs (`formspark.yaml`), recording README/log and hook-capture payloads. The original stage-1 meta.json is retained under T5 after review B F1.
2. `43f5f77667` media chain trim (U6): media-intake spine 20 → 18 cases (binary-write scans dropped, R-REC); mockup-video/mockup-bundle transcripts stripped 97–98.8%; unreferenced recording artifacts, hook captures and e2e trace leftovers deleted; fixture READMEs minimally updated.
3. `88a6ac8e9a` composition chain trim (U2): composition-spine 106 → 63, family-membership 24 → 15, extract unchanged (3); `family-membership.ts check` hoisted to beforeAll; 10 transcripts stripped to 3% of original bytes; 6 unread `unit-outcomes.json` files deleted.
4. `5ef734f4d6` thin-build trim (U5): chromium stacking case dropped (D9), orphaned http-server/playwright machinery removed (−109 lines).
5. `29e1f6b71f` schema-spine trim (U3): 38 → 29 cases; `check-seo-plan.ts` hoisted to beforeAll; 4 transcripts stripped ~96%; 40 unread fixture files deleted (3.5MB → 348KB).

Per-unit ledgers with full KEEP/DROP/MERGE accounting: `implementation/ledger-u2.md`, `ledger-u3.md`, `ledger-u4.md`, `ledger-u5.md`, `ledger-u6.md`. Worker returns: `implementation/return-u{2,3,4,5,6}.md`.

## Proof results per done-criterion

### T1 — kept outcomes red-proven

Every spine file's after-trim suite is green on the committed head (`check rebase-spine-green: 0`, 145 cases across 7 files at 29e1f6b71f). Planted-defect reds, each through `akrogon run-check`, mutations in place and restored after capture:

| spine | planted defect | evidence | result |
|---|---|---|---|
| composition | one byte in `family/content/writer/service-pages/plumbing.md` | `check u2-red-plumbing-byte: 1` | red exactly at stage-6 byte-equality |
| composition | member dropped from recorded `pages[]` copy | `check u2-red-pages-member: 1` | red at hoisted family-membership beforeAll (fail-fast) |
| family-membership | member removed from writer census copy | `check u2-red-census-member: 1` | red FAMILY_MEMBER_NO_WRITER_PAGE |
| extract-template-family | one golden byte altered | `check u2-red-golden-byte: 1` | red at byte-equality case |
| schema | `recordings/worker/output/site/src/pages/index.astro` deleted | `check u3-red-output-files: 1` | red at stage-7 output-files |
| schema | byte corrupt in schema-recommendations.md | `check u3-red-validator-tamper2: 1` | file fails in beforeAll ahead of first stage case |
| csp | one byte in `inputs/forms.yaml` | `check u4-red-forms-corrupt: 1` | compile red naming forms-config-v1 rule 4 |
| media | byte flip in `delivery/sources/home/team-at-work.jpg` | `check-u6-planted-red-provenance-hash` exit 1 | red at provenance reproduction assertion |
| thin-build | full-faq fixture reduced to one item | `check-u5-red-thin` exit 1 | red exactly at thin-marker assertion |

Existing negative cases kept in the spines count as planted proofs by construction (D4): csp youtube-drop/frame-src negatives, schema rewriteJsonLd negatives + stage-11/12 + negative matrix, composition mutated-binding matrix, media ghost-url/unstaged-photo red arms.

Wall times: per-file spine runs 0.5–5.2s each; the heavy-looking builds are small astro fixtures. Total evidence-run time minutes, not hours.

### T2 — per-case before/after accounting

Before-runs on the untrimmed tree through junit (`implementation/baseline/*.xml`, logs `check-baseline-*`). After-runs on the rebased committed head (`implementation/final-junit/*.xml`, `check final-junit-all: 0`). Normalized per-case reconciliation in `implementation/t2-reconciliation.txt`:

| file | before | after | gone | added |
|---|---|---|---|---|
| composition-spine | 106 | 63 | 49 | 6 |
| family-membership-spine | 24 | 15 | 10 | 1 |
| extract-template-family-spine | 3 | 3 | 0 | 0 |
| schema-spine | 38 | 29 | 11 | 4 |
| csp-spine | 20 | 13 | 10* | 3* |
| media-intake-spine | 20 | 18 | 2 | 0 |
| thin-build | 5 | 4 | 1 | 0 |

(*csp exact numbers per ledger-u4; junit-level dedup effects documented there.)

Closeout reconciliation: every GONE and ADDED name was matched against the unit ledgers; all are ledgered with reason classes. No case absent from both ledger and after-run; no case skipped. Each ledger states the accounting itself (e.g. ledger-u2 §final: "No case absent from both ledger and after-run; no case skipped").

### T3 — fixtures hold only files a reader/capture names

Deletion-run proof on the committed head: full reader list green — `check t3-final-readers-hooks: 0` (1457 cases across 27 files incl. wait-bucket `validate-handoff-schema.test.ts` 323 pass) and `check t3-final-readers-skills: 0` (40 cases incl. playback-probe lane). Unwired e2e specs (U6): mockup-video-playback.spec.mjs runnable, 12 passed; mockup-bundle.spec.mjs unrunnable in this harness — exact error ledgered (missing `MOCKUP_BUNDLE_PROOF_DIR`/`MOCKUP_BUNDLE_WALK_JSON` env, driven only via the capture script), no repair per scope.

Duplicates: byte-identical groups resolved per ledger-u6 §4 — groups entirely inside frozen `delivery/` stay (ledgered frozen); recording-side copies of handoffs/manifests/provenance deleted as unread.

Final size sweep on the committed head:

| folder | files | size | over-512KB |
|---|---|---|---|
| composition-spine | 277 | 0.89MB | 0 (was 283 files, 7.1MB) |
| schema-spine | 108 | 0.36MB | 0 (was 148, 3.5MB) |
| csp-spine | 25 | 0.15MB | 0 (was 31, 0.7MB) |
| mockup-video | 51 | 3.45MB | 3 frozen mp4s (was 86, 5.1MB) |
| mockup-bundle | 25 | 0.22MB | 0 (was 62, 2.4MB) |

Exception list (>512KB, all T4-frozen `delivery/` capture inputs, cannot be trimmed): `mockup-video/delivery/media/web/videos/tour/intro-clip-f91f0815.mp4` 625KB, `mockup-video/delivery/assets/videos/tour/intro-clip-f91f0815.mp4` 625KB, `mockup-video/delivery/media/videos/tour/intro-clip.mp4` 548KB. Readers per ledger-u6 §exception table. Registration of exceptions belongs to `verify-root-collapse` per the plan; reported here only.

Transcript byte totals: composition 6.38MB → 190KB, schema ~3.1MB → ~110KB, csp 543KB → 10KB, mockup folders ~97% reduction each — all ≥70% per transcript.

### T4 — capture scripts and inputs byte-unchanged

sha256 re-verification against `implementation/baseline/t4-frozen-paths.txt` on the committed head: **74 files verified, 0 mismatches, 0 missing** (composition `live/**` 22 + `family/ia/architecture.md` + mockup-video `delivery/**` 38 + mockup-bundle `delivery/**` 13). Capture scripts additionally sha256-verified equal to HEAD per unit ledgers (schema `capture.ts`, csp capture scripts, composition scripts untouched). Note: U4 deleted `csp-spine/inputs/formspark.yaml`, a file under `inputs/` that no capture script or reader consumes — static-scan + deletion-run proof in ledger-u4; the freeze covers capture-consumed inputs, and this file is consumed by nothing.

### T5 — stamps and validators

Stamp audit on the final tree: 12 `meta.json` recording stamps, 9 complete with model/date/commit/capture-command. Three incomplete (missing `capture_command`): `composition-spine/recordings/stage-10/meta.json`, `composition-spine/recordings/stage-2/meta.json`, and `csp-spine/recordings/stage-1/meta.json`. All 12 original stamps are byte-identical to base. Per T5 these existing stamps stay even without a test reader; missing facts are reported without patching provenance. The two retained media fixture READMEs also carry their model/date/revision/capture-command facts.

Validator invocation at spine start: composition/family-membership run `family-membership.ts check` in beforeAll (tamper-red: census-member and pages-member mutations red ahead of stage cases); schema runs `check-seo-plan.ts` in beforeAll over all three producer stages (tamper-red: file fails before first case). Validator gaps reported honestly, no patching per standing design:

- composition `family/ia/page-plan.yaml` — `check-page-plan.ts` cannot apply (requires phrases/competition/marks/business inputs and frontmatter the fixture lacks); tamper-red proof `check u2-red-pageplan-tamper: 0` demonstrates a corrupted input passes green — no coverage exists.
- composition wireframe inputs — `check-prep.ts` validates disclosures/overrides against evidence/business inputs the spine does not carry; not applicable.
- composition `tokens.yaml` inputs — no validator exists.
- csp `inputs/analytics-config-on.yaml`, `forms.yaml`, `embeds.json`, `font-delivery.json`, `privacy-context.yaml` — no validator exists (write-policy compile failure is a consumption gate, not input validation; the forms-corrupt plant reds at compile, which is consumption-time).
- schema route-key coverage — `check-seo-plan.ts` does not compare route key sets against the page plan (ledger-u3).

## Commands run (kept output)

All evidence commands ran through `akrogon run-check --name <label>` with logs in this folder (`check-*.log`, ~90 files). Headline citations: `check-baseline-*` (7), `check pick-u{2,3,4,5,6}-changed-tests` (post-cherry-pick changed-tests), `check rebase-spine-green: 0`, `check final-junit-all: 0`, `check t3-final-readers-hooks: 0`, `check t3-final-readers-skills: 0`, plus per-unit red/deletion/junit citations in the ledgers. Latest recorded full leaf check receipt: `verify leaf 29e1f6b71f75ed3ce2ab5e145ac39817964f2264: green` (setup + cheap both exit 0). This predates the F1 stamp restoration; no new full receipt is claimed during the check.fix handoff.

## Refresh record

One refresh: base moved `a68771f027` → `dcc8bc9d3f` (origin/main advanced with sibling spine-trim lands), leaf's 5 commits rebased cleanly, zero conflicts, all spine files re-verified green on the new head (`check rebase-spine-green: 0`).

## Implementation notes

- Serial order per plan waves: U1 inventory inline (no files), wave 2 (U2/U4/U6 parallel workers), wave 3 (U3/U5 parallel), wave 4 closeout by A. Workers ran as `pi -p` sessions in detached worktrees; all returns complete with evidence; no mismatches.
- Case-count estimates drifted upward vs plan targets (composition 63 vs ~40, media 18 vs ~14): the binding keep lists enumerate more cases than the estimates assumed; ledgers rule the trim. Flagged in plan implementation notes.
- U5 plant deviation: removing one of three faq items cannot red (thin = count ≤ 1); minimum red mutation is two items removed — planted accordingly.
- U3 `git checkout` restore of the plant was impossible without destroying the uncommitted trim in the same file; the plant was reversed in place and zero-diff verified against pre-plant state, then proven by post-restore green.

## Known limitations and unverified criteria

- Three `meta.json` stamps lack `capture_command`: composition stage-2, composition stage-10, and csp stage-1 (frozen, reported, unrepaired per no-patching rule).
- Validator gaps listed under T5 stand open — inputs are unvalidated by design of the existing tools; the leaf adds nothing.
- mockup-bundle e2e spec remains unwired (pre-existing; wiring is test-wiring's scope) — ledgered exact error.
- The three frozen mp4s over 512KB stay as the reported exception list.
- T1/T2 need current proof after A repairs the F2 price-table regression keep/drop decision. Earlier evidence above remains recorded; the leaf is not ready to merge.

## Post-verify addendum

The phase move initially refused for missing `Test-Change:` citations on 150 changed fixture files (transcripts, deleted outputs). Resolved with the sanctioned trailer-only empty commit `8164b77ccc` carrying one `Test-Change:` line per path, citing leaf plan D5/D6 trim decisions. `akrogon verify`'s receipt covers the code-identical head `29e1f6b71f`; the citation commit changes no file content. Phase moved to `check.review`.

## Review repair — 2026-12-04, B

F1: `afc336681c16ad61e6fcc3260d42e77cc74cdf47` restores the original CSP stage-1 stamp byte-for-byte. The existing base-blob comparison is red before restoration and green after it: `check repair-b-f1-before: 1 implementation/check-repair-b-f1-before-1796407105699-3641635.log`; `check repair-b-f1-after: 0 implementation/check-repair-b-f1-after-1796407120355-3642031.log`. Fresh T5/T4 audit: `check repair-b-f1-stamp-audit: 0 implementation/check-repair-b-f1-stamp-audit-1796407194342-3647790.log` (12 original stamps unchanged, three command gaps retained, 74 frozen-file hashes unchanged). Fresh T3 CSP reader run: `check repair-b-csp-readers: 0 implementation/check-repair-b-csp-readers-1796407151086-3645653.log` (33 pass, 0 fail across all three planned CSP readers; JUnit at implementation/repair-b-csp-readers.xml). No test or product behavior changed.

F2 is handed to A under the recorded-model-choice exception. A must redo the affected R-DUP decisions using the real Korvat regression and the paired run in review-B.md, preserve the regression outcomes in the existing spine, and record current T1/T2 evidence. No full leaf verify ran for this check.fix handoff.

## check.fix repair entry — 2026-12-04 (review-B round 1)

Input: B's initial review `fix` verdict with F1/F2. B repaired F1 itself in check.repair (`afc336681c` — csp stage-1 meta.json restored byte-identical, ledger/report stamp facts corrected). This pass repairs the one `Handed to A` item, F2.

**F2 repair** — commit `2aa27fdba9` restores the three price-cell-evidence regression cases to composition-spine stage 5:

- Before (red on deliberate break): matcher reverted to pre-fix `/(?:\d|[$€£])/` form → exactly the three restored cases red, all other cases green, `check checkfix-red-price-matcher: 1` (implementation/check-checkfix-red-price-matcher-1796407614839-3795561.log). Product file restored byte-identical to HEAD after capture.
- After (green): `check checkfix-green-restored: 0` — 66/66 pass on composition-spine with junit, XML at implementation/final-junit/composition-spine.xml.
- Ledger-u2 amended with the reversal record; plan.md carries the dated check.fix plan correction with the corrected D1 application rule.

**Proof reruns under the implement-end rerun rule**: composition-spine is the only test file whose inputs changed since its last green run; its fresh junit green run is the evidence above. Other spines' inputs unchanged — prior green proof stands. T2 reconciliation updated: composition 106 → 66 (46 gone, 6 added), all other counts unchanged.

Before-commit head: `afc336681c16ad61e6fcc3260d42e77cc74cdf47`; repair head: `2aa27fdba9ea400d3b237ce8c120acc5cb668f0d`. Final `akrogon verify` on the repair head: `verify leaf 2aa27fdba9ea400d3b237ce8c120acc5cb668f0d: green` (setup + cheap, implementation/check-cheap-1796407750449-3854378.log).
