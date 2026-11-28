# Leaf Review — Slot C: `satellite-sourced-names`

Three disagreements found (`T1` = direct file read on `main`):

1. **`research-sourced-facts/readiness.yaml:15` — `--grant` literal exits 2 against `record-fixture-weave.ts` (and vague owned path in `design.md:47`):**
   - `readiness.yaml:15` specifies `bun .claude/workflow/scripts/record-fixture-weave.ts --grant "<standing 3b literal>" ...`.
   - On `main`, `.claude/workflow/scripts/record-fixture-weave.ts:106,184-186` (`T1`) hardcodes `export const GRANT = 'fixture-weave re-record under the 2026-11-11 operator grant'` and rejects any other `--grant` value with exit 2 (`UsageError`). Because `record-fixture-weave.ts` is not owned by this leaf (and standing design forbids extending test machinery inside a product leaf), running the operation as written cannot pass.
   - **Fix:** Replace `"<standing 3b literal>"` in `readiness.yaml:15` with the script's exact literal `'fixture-weave re-record under the 2026-11-11 operator grant'` (authorized under the standing 3b approval in `grants[0].approved`), and name the concrete owned path `.claude/workspaces/seo/satellite-network/test/fixture-network/sites/site-2/04-content/` in `design.md:47` instead of `"any site-2 fixture-weave recording the plan finds bound"`.

2. **`excerpt-allowlist-names/design.md:12` — leaves the implementer to guess whether single tokens come from inside multi-word runs:**
   - `design.md:12` says `"split on , ; ( ) [ ], take multi-word runs plus single capitalized tokens, strip ®™℠ and edge punctuation."`
   - On `"The American Academy of Dermatology"` (`design.md:15`, `brief.md:14`), this leaves ambiguous whether `"American"` and `"Academy"` are emitted individually (weakening the check so `"American Clinic"` and `"Academy Group"` pass) or only **standalone 1-token runs** after the punctuation split (emitting `"American Academy"` as a 2-word run and `"Dermatology"` as a 1-token run, while `"Juvederm®, Restylane®"` splits on `,` into two 1-token runs `"Juvederm"` and `"Restylane"`).
   - **Fix:** State explicitly whether single tokens are taken only from standalone 1-token runs after splitting on `, ; ( ) [ ]` (recommended) or from every token inside multi-word runs.

3. **`excerpt-allowlist-names/design.md:36` — "Open for the plan" contradicts `design.md:34` and `main`:**
   - `design.md:36` leaves open `"whether assemble-page.ts reads brief.topic_facts (live) or a baked list"`.
   - `assemble-page.ts:359-365` (`T1`) already reads `brief.topic_facts` live and merges it with `brief.proper_noun_allowlist`, and `design.md:34` + `brief.md:5` already fix the interface to pass `brief.topic_facts ?? []` into `buildPageProperNounAllowlist`. Drop the stale `Open for the plan` line so the planner does not reopen a settled interface.
