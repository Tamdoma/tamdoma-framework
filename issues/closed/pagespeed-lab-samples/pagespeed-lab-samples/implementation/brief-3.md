# Brief U3: README update for lab sampling

Worktree: `/home/ivan/.akrogon/worktrees/framework/pagespeed-lab-samples-u3` (detached at `30f55f5b8c257e5b558af4d8cca71d2022fd21bb`, which is the leaf's committed HEAD).

## 1. Goal

Update `integrations/pagespeed/README.md` to describe the new lab sampling behavior (plan D9). File owned: `integrations/pagespeed/README.md` only.

## 2. Numbered acceptance criteria

1. The intro paragraph and the `collect` command section no longer imply one PSI fetch per lab slot: lab slots take up to 5 PSI samples per URL per strategy, in rounds across all slots, and `pagespeed.json` holds the median-LCP sample (counted samples sorted by LCP ascending, index floor((n-1)/2)); every metric and the LCP diagnosis come from that one sample.
2. The doc names `<run>/pagespeed-samples.json` as the sidecar holding every attempt plus per-metric low/high, written before `pagespeed.json` by temp file and rename, and states that a rerun rebuilds `pagespeed.json` lab state from it.
3. Keep the existing status table (it is still accurate); optionally add one line that a lab slot closes after 5 attempts plus at most 2 duplicate `fetchTime` extras, and that a rerun resumes open slots. Short prose, same terse style.

## 3. Read-first list

- `integrations/pagespeed/README.md` — the whole file; the one-fetch-per-slot claim is in the intro and under `collect`.
- `integrations/pagespeed/commands/collect.ts` — `labPass` today (context for what changed: it will run samples in rounds).
- Skill folder `ponytail.md` rules.

## 4. Change list and needed interfaces

- `integrations/pagespeed/README.md`: smallest prose edit that carries the three criteria — likely the intro paragraph and a short paragraph under `### collect`. No code, no tables added.
- Chunks that must land first: none. Owned path: `integrations/pagespeed/README.md` only. Shared test resource: none.
- Creation commit: `30f55f5b8c257e5b558af4d8cca71d2022fd21bb`.

## 5. Do-not, reasons and exceptions

- Do not edit any file other than the README — U1 owns `shared.ts`, U2 owns `collect.ts`, tests are locked.
- Do not document `page_error`/`quota_exhausted`/`api_error` semantics differently from the status table — they are unchanged; the exception is a revised brief from A.
- Do not add a sample-count rationale paragraph (the Lighthouse variability guide cite lives in the issue fork, not the README) — the README documents behavior, not justification.
- Never run any `git stash` subcommand — every worktree shares one stash and a pop can lift a sibling worker's edit; to check base behaviour use a second worktree of the base. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 30f55f5b8c257e5b558af4d8cca71d2022fd21bb` and make the unit's returned commit once.

Reasons restated: ownership boundaries keep the wave mergeable; only A revises scope.

## 6. Ordered steps

1. Read the README; draft the minimal edits satisfying criteria 1–3.
2. Commit one commit on the detached HEAD.

Advisory size: 1 file, under ~6 turns.

## 7. Commands

No test command applies to a prose-only doc change; run none.

## 8. Done-when, evidence and report

Done when: the three criteria read true in the file and one commit on `30f55f5b8c…` contains only the README change. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
