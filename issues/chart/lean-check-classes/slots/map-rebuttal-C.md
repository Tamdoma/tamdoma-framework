# Map rebuttal: lean-check-classes (slot C)

Source reviewed: `issues/chart/lean-check-classes/slots/map-merged.md`. Disagreements, misstatements, and one code-checked concession only.

## 1. Agreed facts (E1–E10) and Boundary

- **E1–E10:** None.
- **Boundary:** None.

## 2. Misstatements / misattributions in "Where slots differ"

- **X2 (crash policy) misstates C's recommendation.** `map-merged.md` pairs C with A ("fix the cause and also let non-protection hooks fail open (A,C)") opposite B and D ("keep fail-closed on the five entry points and remove the cause (B,D)"). `map-C.md` Section 5 (Fork F5a) recommended fixing `detectRepoRoot()` / `index.ts` startup **and keeping `onFailure: "block"` + internal fail-closed catches on all five protection entry points** (`Write`, `Edit`, `Skill`, `mcp__claude-in-chrome__*`, `Agent`), while keeping already-fail-open non-protection hooks (`PostToolUse*`, `Subagent*`, `UserPrompt*`, `pretool-handback.ts`) fail-open. C explicitly rejected F5b (flipping `index.ts`/`engine.ts` to fail-open).
  - *Change:* Move C onto the B/D side of X2 (consensus: fix the crash cause and keep fail-closed on the five protection entry points).

- **X6 (three no-runtime-importer validators) overstates C as blanket "keep".** `map-C.md` Section 3 (`Class 2` Exclusion) only argued against deleting them as "dead / part deleted", because all three are run by `hooks:selftest` in verify (`.claude/hooks/tests/producer-consumer-bindings.test.ts`, `validate-handoff-fixtures.test.ts`, `write-lane-reachability.test.ts`). C asked to judge them on merit in `admission` / `hook-guard-test-audit` (for example, whether `validate-handoff-fixtures.ts` duplicates `validate-handoff-schema.test.ts`).
  - *Change:* Attribute C on X6 as "exclude from dead-code class; judge in Round 3 (`admission`), not auto-keep."

## 3. Concession on X1 and Round 1 Question 3 (`log-route` / `log-facts`)

- **C concedes to Q3a (B,D -> `lean-walk-control`).** Re-checking `.claude/hooks/validation/validate-log-route.ts` and `.claude/hooks/posttool/skill-completion.ts` confirms `validateLogRoute` calls `logFactsContextForLogPath` (dispatch state) and `parseLogFacts(content, context)` — the exact same parser `skill-completion.ts` calls via `readLogFacts` to fail dispatches with `LOG_FACTS_UNRESOLVED`. Dropping `validate-log-route.ts` before `lean-walk-control` retires `LOG_FACTS_UNRESOLVED` does not eliminate the stop; it turns an in-turn Write retry into a worse PostToolUse dispatch failure.
  - *Change:* Move C from `(b)` to `(a)` on X1 / Round 1 Q3. With B, C, and D aligned, Q3 can drop from Round 1 or collapse into a one-line boundary carry to `lean-walk-control`.

## 4. Disagreements on Round 1 questions (`classes`) and fork order

- **Round 1 Q1(a) — "sorted per refusal code by a script" misses code-less validators.** Four Class 1 files (`validate-body-blocks.ts`, `validate-section-contract.ts`, `validate-tool-budget.ts`, `skill-naming.ts`) emit no `[tamdoma][BLOCK][...]` code, and `validate-state-transition.ts` cannot run in hook mode (`index.ts` never passes `previousState`).
  - *Change:* Sort by **validator/rule entry (`file` + exported check/code)**, not by refusal code alone. Also state explicitly that Q1 covers runtime hooks only (leaving `scan-skill-shape.ts` and `contracts-verify.ts` to Round 4 `named-checks`) so Round 1 and Round 4 do not overlap.

- **Round 1 Q2(a) — "reads it as a file" wrongly excludes stdout evidence helpers.** Existing 4a-compliant evidence scripts print to **stdout** for the calling review skill rather than writing a file (`.claude/skills/test-verify/scripts/find-repeated-passages.ts`; `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` spread counts).
  - *Change:* Replace "reads it as a file" with "reads it as an input (stdout or file)".

- **Fork order — `lean-tests` overlap (`X10`) cannot wait until Round 5 (`split`).** `issues/open/lean-tests/test-cuts/hook-guard-test-audit` (77 files, 16,162L) is already in `phase: "plan.synthesis"` today (`2026-12-04`) and owns ~15 test files for the exact checks Round 1 deletes (`validate-body-blocks`, `validate-yaml-frontmatter`, `effort-preflight`, `context-embed`, plus `scan-skill-shape` and `contracts-verify`). Waiting until Round 5 lets `hook-guard-test-audit` spend paid rounds auditing and defect-planting doomed tests.
  - *Change:* Surface an immediate coordination step right after Round 1 (hold `hook-guard-test-audit` and `verify-root-collapse`, or hand them the Round 1 deleted-check test list immediately) while the 8 non-hook `lean-tests` area audits run untouched.

## 5. Disagreements on Merged N3 proposal

1. **Remove `browser-path-policy` from confirmed N3 (move to Open rows).** `.claude/hooks/infrastructure/browser-policy.ts` explicitly ignores `claude-in-chrome` (`IGNORED_BROWSER_SKILLS = new Set(['claude-in-chrome'])`); it does not guard the operator's personal browser (`pretool-personal-browser.ts` does). It only blocks legacy `browser-*`/`playwright-*`/`puppeteer-*`/`cdp-*` skills, is classed **`form`** in `.claude/scoreboard/class-table.ts` (5 stops), and becomes redundant once `lean-removals` deletes legacy browser packs. Putting it in confirmed N3 locks a `form` rule in permanently.
2. **Restore two dropped leak-protection checks into N3:**
   - **Public HTML leak boundary:** `.claude/skills/dev-build-astro/scripts/verify-metadata-boundary.js` and `.claude/skills/dev-create-pitch/scripts/verify-markdown-leak.js` (prevent internal `<!-- METADATA -->` and authoring notes leaking into client HTML; on the session keep list).
   - **Client identity leak in satellites:** `.claude/skills/design-satellite-homepage/scripts/check-homepage-directions.ts` client/brand/domain token denylist.
3. **Move `session lease` out of confirmed N3 `identity` (to Open rows / `lean-walk-control`).** `.claude/hooks/infrastructure/session-lease.ts` guards single-orchestrator concurrency, not client/partner identity, and `owned-by-other` was **5 of 5 wrong (100% false stops)** in `.claude/scoreboard/mixed-read.md` (post-resume self-collision). Putting it in confirmed N3 ("never goes") handcuffs chart 5's concurrency redesign.
4. **Do not presuppose Round 2 (`wrong-stops`) fixes inside confirmed N3:**
   - **`selection-writer after its fix`:** Sits under the operator's 2026-11-13 lock (`issues/chart/framework-check-review/forks/selection-guard.md`), which forbade a command-text launcher rule because of shell bypasses (`cp`, `ln`, wrappers). State the N3 invariant ("only the main session may mutate mockup selection or approve checkpoints") and leave the enforcement mechanism to Round 2 (`wrong-stops`).
   - **`the checkout guard after its fix`:** `detectRepoRoot()` in `.claude/skills/_shared/libraries/repo-paths/index.ts` is an ambient env-vs-cwd root resolver that caused 131 false stops, not a file-write target guard. Keep it in Round 2 (`wrong-stops`), not confirmed N3 `write target`, unless scoped specifically to file-write targets.

## 6. Research (merged)

- None.
