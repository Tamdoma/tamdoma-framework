# Final-shape check: re-opened cut rule (slot C)

Checked against `issues/chart/lean-tests/forks/{cut-rule,flaky,split,signposts}.md` (`## Taken`), `issues/verify-runs.jsonl`, `/home/ivan/.gemini/config/skills/chart-issues/assets/shapes.md`, and installed akrogon (`7b8e06f54d`, `src/{akrogon,stop,park}.ts`).

## 1. Conflicts with locks or taken answers

- **Misattributed lock in `3a` (`emdash's 96 files wait for N1 (lock 2a)`):** `cut-rule.md` (`## Taken`, `2a`) and `split.md` (`## Taken`, `2a`) lock only the 12 N1-pending blueprint tests (`data-led-pr-campaign`, `test-audit-live-site`, `test-audit-journey-strategy`) — **not** `emdash`. `flaky.md` (`## Taken`, item 2) explicitly took the opposite (*"emdash tests are not parked out of verify; they get the same detailed check as 1a... N1 can still remove emdash as a whole later"*), and the operator's verbatim `3a` says *"let's go through them as well. I want to trim as much as possible."* **Fix:** Drop `(lock 2a)`; either include `emdash`'s 96 files in the `3a` pass or frame waiting on N1 as an explicit scheduling choice, not a lock.
- **No conflict** on `1a`, `4a`, `step-bench`, `N3` hold, or the eleventh-message signpost.

## 2. Wrong facts or omissions

- **`2.` drops `hook-guard-test-audit`:** Says *"the three stopped audits and the three planned ones (hook-cli, hook-lane, shared-workflow)"*, omitting **`hook-guard-test-audit`** (the 4th audit leaf in `implement`, re-held 2026-12-05 per `reopen-cut-merged.md` `## After rebuttals` X7 and also waiting on `lean-check-classes`'s skip list). **Fix:** Name all **four** stopped/held audits (`satellite-content`, `deploy`, `site-build`, `hook-guard`) and note `2.` pauses the whole repo (including `backlink-spine-trim`, `walk-replay-fixture-trim`, `technical-seo-spine`, `verify-root-collapse`).
- **`1a` `issues/verify-runs.jsonl` shape:** `commands[].failures` holds bare `bun test` case titles (no file paths) and non-`bun` scripts as `"(script) <name>"`. Note that finding exact regression cases matches titles against files, with log fallback for `"(script) ..."` entries.

## 3. `[NEW]` cap line vs "thorough"

Matches "thorough" if it also covers kept files not yet trimmed per case. **Tighter wording:**
> *"60-minute cap per leaf. At cap, commit finished file verdicts and list every unjudged file and untrimmed kept file in the report as required scope for a follow-up small leaf; nothing is kept by default for timing out, and the audit is not complete until zero files remain."*

## 4. Mechanism (re-briefing & new leaves)

- **Hold:** The watch runs `akrogon pause` + `akrogon stop --all` (`src/akrogon.ts`, `src/stop.ts`, writes `~/.akrogon/stopped.yaml`; ends seats/slices, keeps committed branch work).
- **Re-briefing:** Akrogon has no `rebrief` command (`src/akrogon.ts`), and `chart-issues/assets/shapes.md` forbids editing already-emitted contracts (*"A later change to a handed-off chart's contracts becomes new intake, not an edit to emitted contracts"*). After the operator's akrogon split-leaves change lands, supersede the stopped/planned audits under new unique slugs in the new smaller-leaf shape (salvaging already-committed A5 cause fixes first and updating `verify-root-collapse`'s `blocked-by` list).
- **New leaves:** **Yes** — both the `3a` pass over merged areas and the `4a` lane-split leaf (`test:emdash-conversion`, `test:satellite-network`) are **new leaves** handed off from this chart after the akrogon merge.
