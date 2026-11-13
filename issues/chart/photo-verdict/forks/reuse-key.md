# Reuse key and enforcement point

## Question

Q1. When is a photo's judgment input "unchanged", so its earlier rendered-review verdict (pass or fail) is kept: which facts form the reuse key, and where is that key stored so the next round can compare it?

Q2. Where is reuse enforced: which step finds the earlier verdict, which step tells the reviewer not to judge that photo, which step writes the kept verdict into the new `site-review.json`, and which step proves the kept verdict equals the earlier one?

Q3. When verify halts `PHOTO_REPAIR_REQUIRED`, which failing photos does the halt name: today only the first photo finding of the first failing site (`verify-rendered-review.ts` `mergeReviewFindings`), or every failing photo in the round?

### Carries

- Intake: issues/chart/photo-verdict/INTAKE.md (#616 verbatim, operator words, agent findings).
- Opening map: issues/chart/review-records/slots/map-merged.md, "#616 true" under Verified at HEAD and "#616 reuse key" under Points where slots differ; per-slot maps map-A.md, map-B.md, map-C.md, map-D.md in the same folder.
- Signposts (A's picks, full autopilot): issues/chart/photo-verdict/forks/signposts.md, Taken 1a, 3a, 4a, 5a, 6a, 7a; Needs N1 (paid proof budget, pending), N4 review-records item (moved to photo-verdict, pending), N6 (client data in fixtures, pending).
- Lock from the split (review-records CHART.md): `PHOTO_REPAIR_REQUIRED` naming only the first failing photo moved to this chart.
- Related leaves already handed off: issues/open/review-records/envelope-one-path (also edits `verify-rendered-review.ts`; file overlap only, no dependency), records-tests (`satellite-review-records.test.ts` to the P1-only contract).
- Operator instructions in force (2026-11-12, whole session): "The goal is to always do more with less, even if it means removing redundant and overcomplicated part of the system that creates issues. But the functionality shouldn't be sacrificed, only if it's redundant."; do not read .env files or Formspark tokens.

## Findings

Peer notes: slots/reuse-key-B.md, reuse-key-C.md, reuse-key-D.md; merged with slot tags in slots/reuse-key-merged.md.

### Proof P1: the reported flips held the same judgment context

- operation: read-only GitHub contents and commits reads of the consumer repo
- command: `python3 -I slots/flip-context-check.py` (kept in this chart; calls `gh api repos/<repo>/commits?path=…` and `gh api repos/<repo>/contents/<path>?ref=<sha>`)
- inputs: MDConsultingNY/new-beauty-company-aesthetics, network `new-beauty-st-johns-fl-2026-11`, each reported flip's `site-N/08-review/site-review.json` history and `site-N/06-images/photos.json` at the last pass commit and the first fail commit
- identity: the operator's local `gh` login (no token value read)
- version: gh 2.103.3; consumer history as of 2026-11-12
- date: 2026-11-12
- result: 10 of 10 flips found; for each, `asset_href`, `rule_version`, and the entry's `page`, `file`, `placement`, `target` and `_content_hashes[page]` are equal at pass and fail:
  - site-4 home.9f487d7f54f3b2b7 pass 241ab0979 fail dd1aa9590; site-9 home.a67162da5f1e4964 same commits
  - site-6 microneedling-prp-recovery-timeline.22216626ec536450 and site-10 hormone-therapy-providers-what-weigh.bd46b8917804cd0b pass a9c59022f fail 81d6f4a89
  - site-11, 12, 13, 14, 15 home and site-14 medical-weight-loss-programs.e7c0a5c680555175 pass f4098085f fail 9d9a19d51
- cleanup: none needed (reads only)
- limits: proves the key built from those recorded facts would have matched at every reported flip; does not prove `page_kind` was equal (sitemap not read; `url_path` equal), does not cover built page HTML (the consumer commits only `07-build/dist/assets`, checked at 9d9a19d51 and f4098085f), and says nothing about whether the first verdict was correct. Client names stay out of framework fixtures until N6.

Observation (A): 7 of the 10 flips are home-page reader scenes (kitchen, bungalow steps, courtyard), judged against "A home page shows a credible spa or business setting and never presents stock as the actual clinic or staff". Passing verdicts read the clause as "not presented as a clinic", failing ones as "not a spa or business setting". The clause itself is read two ways; reuse stops re-asking but does not settle the wording.

### Proof P2: page source, sitemap row and stylesheet at the flips

- operation, identity, version, date, cleanup: as P1 (read-only `gh api`, operator's `gh` login, gh 2.103.3, 2026-11-12, none)
- command: blob sha of `site-N/04-content/pages/<slug>.md` and the sitemap row (`url_path`, `page_kind`) at each flip's pass and fail commit; `gh api repos/<repo>/compare/f4098085f...9d9a19d51` filtered to `07-build`
- result: page source file and sitemap row equal at all 10 flips. Between f4098085f and 9d9a19d51 the only `07-build` change on sites 11, 14, 15 is the site stylesheet (renamed or added `dist/assets/site.<hash>.css`); sites 12 and 13 had no build change. Every built page links the stylesheet by hashed name (`dev-render-satellite/scripts/site-package-render.ts`).
- limits: the consumer commits only `07-build/dist/assets`, so HTML bytes were not compared; `home-display.json` equality was not read separately (no site-14 change outside the stylesheet and review between those commits). Proves the chosen key matches at every reported flip; proves nothing about verdict correctness.

### Exchange record

Rebuttals: slots/reuse-key-rebuttal-{B,C,D}.md. Focused final-shape checks over four rounds: slots/reuse-key-final-shape.md, -2, -3, -4 with checks slots/reuse-key-final-check{,2,3,4}-{B,C,D}.md. Round 4: B no defect; C F1 and D W1-W3 recorded below as plan work, text detail or residuals.

## Taken

A's picks under full autopilot, 2026-11-12 (operator's words in INTAKE.md, Source: operator 2026-11-12). These are A's answers, not operator words. Final binding text: slots/reuse-key-final-shape-4.md, with the round-4 additions below.

- Q1: 1a. Keep an earlier verdict when one `input_key` matches: `asset_href`; sitemap `url_path` and `page_kind`; entry `placement` and `target`; sha256 of the page source file found by frontmatter `url_path` (as `site-dist.ts` `collectSources` finds it); for `/`, sha256 of `04-content/home-display.json` when present; sha256 of `PHOTO_RELEVANCE_RULE_TEXT`; `rule_version`. Reason: matches all 10 reported flips (P1, P2) and covers every page fact the rule judges; signpost 7a. Rejected 1b (built page HTML): a stylesheet-only change re-judges every page, which would have repeated 3 of the 10 flips (P2); 1c (href, url, version only): carries a verdict across a section move or a claims edit (B,C,D). Standing dissent: B, chrome and template text outside the key; C, rule text in the key (version alone).
- Q2: 2a as corrected in shape 4. Relevance failure lives only in its `photos[]` verdict (with `failure`); a `photo` finding means only "visibly broken on the page"; prep snapshots carried verdicts to `<site>/08-review/photo-carry.json`; the writer puts carried verdicts in place, stamps judged ones, never erases an authored fail, and refuses a `photo` finding on a page with no failing P1 entry; verify checks keys and carry equality (`result`, `shows`, `input_key`, `failure`) and refuses with a way forward; the fingerprint gains the photo rule identity. Reason: one record per fact (7a), producer fixed (4a), fewer parts (3a: carried findings, drop rule and ride check removed). Rejected 2b (reviewer still writes relevance findings): a stray finding still flips a carried pass (C); 2c (reviewer copies): the variable judge stays in the keep path (B,D). Standing dissent: C preferred the reviewer as sole author (E2) before the finding split.
- Q3: 3a. `PHOTO_REPAIR_REQUIRED` lists every fail verdict and every broken-photo finding of every failed site, one line each, marked `relevance` or `broken`; precedence unchanged; a review failing only on a verdict halts here. Not a change to what blocks (A,B,C,D).
- Round-4 additions (no new mechanism): the Step 3 write-step sentence changes (a refused `photo` finding is corrected and retried; a missing carry file is reported `HALT` with its message), model-facing, inside step 2's text and the same paid run (D W1). Residuals named in the leaf: an authored `fail` with no failing P1 entry, fail verdict or finding halts `REVIEW_FINDINGS_MISSING` at verify (D W2, writer refusal not adopted: the fixture staging relies on authored fails, C round-3 F1); on a page with another failing P1 entry, a relevance opinion written as a `photo` finding still halts on a carried pass (D W3). Plan work: `run-fixtures.ts` `ReviewSpec` and `writeFreshSiteReview` gain a failing P1 entry for a broken-photo finding's page (C round-4 F1).
- Cost stated plainly: the whole fix waits on N1 (one paid review run) and N4 (it changes what blocks).

### Proof P3: the existing live-run machinery reaches a rendered-review unit (free)

- operation: `run-unit-outcome-proof.ts` dry run for the rendered-review kind
- command: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --dry-run` at the framework root
- identity: none (no launch); version: HEAD 25b9ba5ad3; date: 2026-11-12
- result: exit 0; printed the `test-rendered-satellite-batch` handoff (one `site` unit, `review_only: true`, committed stub case) and the launch argv (`claude -p … meta-batch-slot-1 …`)
- cleanup: none (no consumer built, nothing launched)
- limits: proves the runner, its `--case <dir>` selection and the rendered-review handoff exist on main; does not launch a session, does not prove a session judges the new text, and spends nothing. The paid launch is the leaf's done-criterion proof and its charting observation, both waiting on N1.

### Proof P4: one paid rendered-review launch through the existing runner (charting observation under N1)

- operation: `run-unit-outcome-proof.ts` live run for the rendered-review kind: one outer `claude -p` session that invokes `meta-batch-slot-1`, which forks one `test-rendered-satellite-batch` worker session; the runner then evaluates the attempt and writes its recording
- command: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review` (default `--case`: the committed stub case), run from a throwaway detached worktree at HEAD because the registered root is dirty under `issues/` and `createAcceptanceConsumer` refuses a dirty source tree
- inputs: committed stub case `.claude/hooks/tests/fixtures/unit-outcome/rendered-review/stub/case`; consumer `/home/ivan/Work/infra/tamdoma/framework/.temp/proof-34b/consumer` (trusted, fixed path)
- identity: the operator's local Claude Code login on this host (claude 2.1.322), no key value read
- version: framework efe7cff4b16b181840f9694003d0dabf4d7e94e4; date 2026-11-12
- approval: N1 supplied (operator 2026-11-12, "n1 - yes, just make sure to use opus 5.5 medium for that testing"); counts against the photo-verdict-carry grant as its charting probe
- result: exit 0 after 51 s, `rendered-review: PASS`, `all kinds passed`; outer session a6234c5a-1140-4ca6-bf3c-c1661ef48fe3 at `claude-sonnet-5-5 low` (the runner's `LAUNCH_PIN`, whose only allowed tool is `Skill`); the worker session ran on `claude-opus-5-5` (all 21 model fields in its transcript), evidence `model: claude-opus-5-5, effort: medium`, log facts outcome `DONE`, 46 s wall
- cleanup: the run rewrote the stub recording in the throwaway worktree only; worktree removed with `git worktree remove --force` and absent from `git worktree list`; consumer folder left empty by the runner; nothing changed in the registered root
- limits: proves the login, the runner's live path, the slot pin (Opus 5.5 medium for the judging session) and the evaluator on main today; does not prove a session follows the new carry text, does not use a new case, and the outer dispatch session runs at the runner's fixed Sonnet 5.5 low pin, not Opus (it only calls the Skill tool). Cost was not printed by the runner.

### Proof P5: `--case <dir>` selection of a non-default case (free)

- operation: `run-unit-outcome-proof.ts` dry run with an explicit case directory
- command: `bun .claude/workflow/scripts/run-unit-outcome-proof.ts --kind rendered-review --case .claude/hooks/tests/fixtures/unit-outcome/rendered-review/distinct-15/case --dry-run` at the framework root
- identity: none (no launch); version: efe7cff4b16b181840f9694003d0dabf4d7e94e4; date: 2026-11-12
- result: exit 0; the case loaded and the printed handoff holds one review unit `site-1` with `review_only: true`
- cleanup: none (nothing built or launched)
- limits: proves `--case` loads and seeds a committed non-stub case on main (asked by D at leaf review, F10); does not prove a case carrying `06-images/photos.json` or a prior review with `input_key`, which the leaf builds.
