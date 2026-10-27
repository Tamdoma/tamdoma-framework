# Worker brief 8 — recorded bodies: reader-facing headings + evidence hashes

Worktree: `/home/ivan/.akrogon/worktrees/framework/editorial-direction-u7` (reuse — U7's commit already landed on the lane; this worktree is at that commit's base; pull/rebase it to lane tip first: `git fetch` not needed — it is detached; reset to the lane head commit `7f40ee2db`? No — the lane will have U7's commit cherry-picked before you start; reset your worktree to the lane tip given in the task.)
Unit: U7-remainder (plan D8; criteria C6-parity for recorded fixtures)

## 1. Goal

Recorded writer bodies that reuse internal part labels as headings get
reader-facing headings, and every recorded artifact that binds those
bodies keeps validating — evidence shas, claim/topic binding passages,
anchor judgments.

## 2. Acceptance criteria

1. `bun test ./.claude/hooks/tests/client-voice-spine.test.ts` — full file green (185 tests; (e) and stage-5 (h) currently fail on `part_label_heading`).
2. `bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts` — full file green (60 tests; the `recorded writer bodies` case currently fails the same way).
3. No body loses prose or links: diffs change only heading lines, plus recomputed hash/binding fields in evidence files. Every heading that remains must NOT normalize to a `PART_LABELS` label of that page's kind.

## 3. Read-first

- Recorded bodies: `.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/bodies/{about,home,contact,walking-back-after-a-knee-injury}.body.md`. Offenders (normalized-equal to a `PART_LABELS` label): about — `## Why this site exists` (≈`why the site exists`), `## What it covers`, `## How it researches`, `## What it stands for`, `## The community connection`; home — `## Who writes it`, `## Where to start` (≈`the call to action`? — verify against `PART_LABELS.home` in `.claude/skills/write-satellite-content/scripts/page-kind-parts.ts`: required `the opening`,`what the site offers`,`who writes it`,`the call to action`,`the closing line`; optional `the local proof`). Check EVERY heading in both files against the labels; the walking article and contact appear clean but verify.
- `recording/evidence/{about,home,contact,walking-back-after-a-knee-injury}.json` — carries `anchor_judgments_body_sha256`, `generation.body_sha256` (both = sha256 of the FINAL post-injection page body), `anchor_judgments` (anchor_text must still exist verbatim in the body), `claim_bindings`/`topic_bindings` (passages must still match verbatim — check whether any quotes a heading line).
- `recording/pages/*.md` if present — stored page outputs; check what consumes them (verify hashes stored pages against evidence/manifest).
- `.claude/skills/write-satellite-content/scripts/assemble-page.ts` — `finalBody` derivation: `injectClientLink(sessionBody, planPage)` → `parseMarkdownDocument(serializeMarkdownDocument({slug}, linked.body))` → `.body`; `anchor_judgments_body_sha256 === sha256(finalBody)`; `assertClaimBindings(finalBody, claim_bindings, …)`; anchor verdicts replay anchor_text presence.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — `body_hash_mismatch`: stored page body sha vs `evidence.generation.body_sha256` vs manifest `generation.body_sha256`.
- `.claude/hooks/tests/client-voice-spine.test.ts` — how the (e)/(h) stages consume bodies/evidence (assemble calls, manifest construction).

## 4. Change list

1. Rewrite the offending headings in `recording/bodies/about.body.md` and `home.body.md` to reader-facing text in the recording's own voice (short, plain, personal — match surrounding tone, e.g. `## Why I started this site`, `## What you can read here`). Same line count; change ONLY heading lines.
2. For each touched slug, recompute the final body exactly as assemble does (client-link injection + markdown round-trip) and update in `recording/evidence/<slug>.json`:
   - `anchor_judgments_body_sha256` and `generation.body_sha256` (they are equal today — keep them equal to the new final hash).
   - Fix any `anchor_judgments[*].anchor_text`, `claim_bindings[*].passage`/`claim`, `topic_bindings[*]` text that quoted an old heading (search each evidence file for the old heading strings first).
3. If `recording/` has stored `pages/*.md` or a `weave-manifest.json` carrying `generation.body_sha256`/`anchor_judgments_body_sha256`, regenerate or update them the same way (check both consumers before deciding).
4. Commit with `Test-Change:` trailers — one per changed file under `recording/`.

Owned paths: everything under
`.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording/`
EXCEPT `dispatch-1/`, `transcript.jsonl` and `handoffs/` (raw session
transcripts stay untouched — they are history, not consumed inputs).
Nothing outside that tree.

## 5. Do-not

- Do not edit tests, scripts, `seed/` artifacts, dispatch transcripts or handoffs.
- Do not invent new prose — heading lines only.
- If a hash cannot be recomputed because the consumed shape is unclear, return a mismatch naming the field — do not guess.
- Return a mismatch with evidence instead of widening scope; the exception is a revised brief from A. These exclusions exist because transcripts are history and the consuming checks define what must stay consistent.

## 6. Steps

1. `git reset --hard <lane-tip>` in the worktree (given in task), install deps already present.
2. List every heading in the four bodies; mark label-colliding ones against `PART_LABELS`.
3. Rewrite headings; grep each evidence file for the old heading text.
4. Recompute final bodies (a small throwaway script is fine — use the same `injectClientLink`/`parseMarkdownDocument`/`sha256` the tests import, run it with `bun` from the worktree) and update the evidence fields.
5. Run the two commands in section 7 until green.

Advisory size: ~6 files plus recomputed fields, under ~25 turns.

## 7. Commands

`akrogon run-check --name 'u8-voice' -- bun test ./.claude/hooks/tests/client-voice-spine.test.ts`
`akrogon run-check --name 'u8-verify' -- bun test ./.claude/skills/write-satellite-content/test/verify-network.test.ts`

## 8. Done-when, evidence, report

Section-2 criteria green, commit id with `Test-Change:` trailers, changed
files and reasons, run-check cite lines, limitations and unverified
criteria.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
