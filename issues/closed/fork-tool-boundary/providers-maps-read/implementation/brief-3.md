# Sub-brief 3 — providers-maps-read unit U3: instructions and docs

Worktree: `/home/ivan/.akrogon/worktrees/framework/providers-maps-read-u3`

## 1. Goal

Implement plan decisions D6 and D7 (plan.md in the leaf folder — read it) plus the doc table updates: the search subroutine gains the headed-blepsis Maps read procedure, SKILL.md step 2 becomes the combined provider+pools preflight, and the halt lists name the new codes.

## 2. Acceptance criteria

AC1. `subroutines/discovery/search-providers.md` step 6 instructs: sequential headed-blepsis Maps read per provider whose Google fields enter the dossier (client included); `blepsis launch --headed` first — on `browser_already_running` with `mode: headless` run `blepsis quit` then relaunch `--headed`; on `mode: headed`/`unknown` or a failed quit/relaunch halt `PROVIDER_MAPS_READ_FAILED`; any other launch failure (incl. no graphical session) halts naming the headed requirement. Open a WebSearch-surfaced `/maps/place/…` or `/maps/search/?api=1&query=…&query_place_id=…` URL via `open_tab`, else `open_tab 'https://www.google.com/maps/search/?api=1&query=<name, city>'` (encodeURIComponent) and select the business. Read only the selected business's values; confirm name+city. `maps_read = {url, observed_at, outcome}`: `profile` binds `url` = profile URL read, `google_business_profile.{value,source_url}` = url, non-null `google_review_count`/`google_rating` (rating null only when count is 0) with `source_url` = url; `no_listing` (completed scoped search, no listing) binds `url` = scoped search URL and all three Google fields null. Every other result halts `PROVIDER_MAPS_READ_FAILED` naming provider, city, URL, operation, page state or blepsis error, and the repair — consent page/limited view naming the operator's cookie choice in blepsis's dedicated profile and the headed requirement, captcha/unusual-traffic, timeout, unrecognized layout, required value not visible, ambiguous identity. Finish with `blepsis stop` then `blepsis quit`. The step names no personal-browser tool (Tier 4 stays forbidden per orchestrator). The old "null for genuinely unavailable" rule is replaced by `no_listing` (never invent a value stays).
AC2. `SKILL.md` Process step 2 becomes: run `bun scripts/build-providers.ts --check --network-config <config> --output-dir <output_path>` (plus `--min-providers`/`--operator-ranking` from the handoff when present) BEFORE `bun scripts/build-pools.ts --check --pages plan`; provider exits — `1` halt verbatim, `3` run `discovery/search-providers` then `finalize/build-providers-file` then rerun the pools preflight, `4` run `finalize/build-providers-file` then rerun the pools preflight, `0` run `build-pools.ts --check` with unchanged exits (`0` complete, `1` halt, `3` resume at `discovery/search-pools-citations` only — provider observations are already current, `4` resume at the named evidence step). The citation-refresh path never runs the provider check (existing refresh text gains one clause saying so; it already runs no provider step). Steps 3–5 text updated to match the new routing (provider search may be skipped on the pools-only route; the session covers pools only then).
AC3. `SKILL.md` subroutine table row for `discovery/search-providers` mentions the Maps read record + halt; validation checklist gains the read-record and dual-preflight lines (match existing terse style, one line each, no prose bloat).
AC4. `subroutines/finalize/build-providers-file.md` step-4 halt list gains `PROVIDER_MAPS_READ_MISSING` and `PROVIDER_MAPS_READ_INVALID` (remedy: corrected observation → return to the step that wrote it per `#halt-protocol`, like the existing GBP row), and notes `--check` mode exists for the step-2 preflight.
AC5. `kit/quickref.md` Flow paragraph gains the dual preflight; Search section replaces the null/gbp clause with the read outcome rule; Halts table gains both new codes; Quick checks preflight line covers the provider verdicts.
AC6. Style: match each file's existing voice — terse imperative, no new sections, no frontmatter changes. Diff stays under ~120 added lines total.

## 3. Read-first

- `plan.md` D6/D7 in the leaf folder — the binding contract text.
- `.claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md`, `SKILL.md`, `subroutines/finalize/build-providers-file.md`, `kit/quickref.md` — owned files.
- `.claude/skills/arch-discover-providers/scripts/build-providers.ts` — the implemented `--check` exits (0 `OK providers.json`, 3 `MISSING provider-observations.json`/`MISSING maps_read <n>`, 4 `MISSING`/`STALE providers.json`, 1 halt, 2 usage) and codes (`PROVIDER_MAPS_READ_MISSING`, `PROVIDER_MAPS_READ_INVALID`).
- `.claude/skills/arch-discover-providers/subroutines/finalize/build-pools-file.md` — pools exit vocabulary to mirror.
- `.claude/skills/_shared/common-boilerplate.md#halt-protocol` — repair routing phrasing.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list

Owned paths: the four `.md` files above, nothing else. Shared resource: none. Depends: wave 1 (landed — codes and check-mode contract are final, read the script to confirm).

## 5. Do-not

- Do not edit any `.ts`, `.json`, test, or fixture; do not touch `build-pools-file.md` (its pools-only preflight description stays accurate).
- Do not write the provider check into `build-pools.ts --check` docs — it lives on `build-providers.ts`.
- Do not weaken any halt wording or drop the verbatim-surfacing rule; do not add codes the script does not emit.
- Do not name personal-browser/MCP tools anywhere in the instructions.
- A prose change that would contradict the script's real behavior is a mismatch — return it with evidence.
- Restated: exclusions keep the docs truthful to the landed contract; exceptions need a revised brief from A.

## 6. Ordered steps

1. Read plan D6/D7 + the script's check mode + the four files.
2. Rewrite `search-providers.md` step 6 (AC1) and step 8's schema sentence if it names fields.
3. Rewrite `SKILL.md` step 2 (AC2), table row + checklist (AC3), steps 3–5 wording where they assume a single preflight.
4. `build-providers-file.md` halt list + check note (AC4); `kit/quickref.md` (AC5).
5. Grep your diff for personal-browser tool names and for invented exit codes (AC6 sanity pass).

Advisory size: 4 files, ≤ 16 turns.

## 7. Commands

- `akrogon run-check --name u3-docs -- sh -c "grep -n 'blepsis launch --headed\\|PROVIDER_MAPS_READ_FAILED\\|no_listing' .claude/skills/arch-discover-providers/subroutines/discovery/search-providers.md && grep -c 'PROVIDER_MAPS_READ' .claude/skills/arch-discover-providers/SKILL.md .claude/skills/arch-discover-providers/kit/quickref.md .claude/skills/arch-discover-providers/subroutines/finalize/build-providers-file.md"` (presence check; cite the `check u3-docs:` line)
- No test suite: this is a docs unit; A runs the criterion proofs.

## 8. Done-when, evidence and report

ACs satisfied; §7 greps pass; commit on the worktree HEAD. Message `docs(providers-maps-read): maps read procedure and dual preflight` — no co-author, no Test-Change trailer.

Report ends with:
Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
