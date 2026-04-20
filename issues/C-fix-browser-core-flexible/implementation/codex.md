# Position

This implementation should stay as a narrow four-surface patch:

- `.claude/browser-core/scripts/cdp-core.mjs`
- `.claude/browser-core/SKILL.md`
- `.claude/browser-core/tests/unit/runtime-dir.test.mjs`
- repo-root `.env.example`

The runtime behavior change itself is genuinely single-source.
`RUNTIME_DIR` is still hardcoded at
`.claude/browser-core/scripts/cdp-core.mjs:54`, and every
runtime-dir-rooted artifact already derives from that value by
reference: import-time directory creation at line 55,
`PAGES_CACHE` at line 56, POSIX socket paths via `sockPath()` at
lines 59-63, screenshot fallback at line 542, and `render.mjs`
tmpdir creation through the existing import at
`.claude/browser-core/scripts/render.mjs:23-30, 220`.

Because the live repo matches the planning brief, the smallest safe
implementation is:

- resolve `BROWSER_CORE_RUNTIME_DIR` once at import time in
  `cdp-core.mjs`
- preserve `export const RUNTIME_DIR`
- leave the existing `mkdirSync(RUNTIME_DIR, ...)` side effect in
  place
- avoid adding any new export just to make tests easier
- verify with `.claude/browser-core`-local `npm test` and
  `npm run typecheck`

I also agree with carrying the user-directed `.env.example` change
into this phase, but only as a very small additive edit. The live
file currently contains only three SEO spider SSH variables, so the
grouping work should be light: add a section header for the existing
SEO spider entries, add a new browser-core section, and add only the
new `BROWSER_CORE_RUNTIME_DIR=` entry plus its short comment. This is
not a license to redesign the env file.

# Recommended Direction

Implement in this order:

1. In `.claude/browser-core/scripts/cdp-core.mjs`, replace the
   hardcoded `RUNTIME_DIR` initializer with import-time resolution
   from `process.env.BROWSER_CORE_RUNTIME_DIR`, using trim-empty-to-
   default normalization and `resolve(trimmedValue)` for non-empty
   overrides.
2. Leave `mkdirSync(RUNTIME_DIR, { recursive: true, mode: 0o700 })`
   unchanged so the resolved directory is still created at import
   time.
3. Do not change `PAGES_CACHE`, `sockPath()`, screenshot fallback,
   or `render.mjs`; they already inherit from the same root by
   reference or import.
4. Update `.claude/browser-core/SKILL.md` with exactly the scoped doc
   additions the implementation brief calls for:
   - one new `Environment knobs` bullet for
     `BROWSER_CORE_RUNTIME_DIR`
   - one short sentence that vendoring consumers can redirect the
     runtime root
   - one short sentence that Windows daemon IPC stays in the
     `\\\\.\\pipe\\` namespace
   - one short sentence that the override is captured on first import
     and not re-read mid-process
5. Update `.env.example` additively:
   - add a section header for the existing SEO spider variables
   - add a browser-core section header
   - add a short comment naming the default runtime path and the
     empty/unset behavior
   - add `BROWSER_CORE_RUNTIME_DIR=`
6. Add `.claude/browser-core/tests/unit/runtime-dir.test.mjs` using
   the same env-save/restore pattern as `discovery.test.mjs`, with
   cache-busted dynamic imports of `cdp-core.mjs`.
7. Verify from `.claude/browser-core/` with `npm test` and
   `npm run typecheck`.

The test contract should stay on public surfaces and disk-level
observations only:

- default path when unset
- absolute override path when set
- empty string fallback to default
- import-time directory creation
- POSIX `sockPath()` rooted under the override
- Windows `sockPath()` intentionally unchanged because it is a named
  pipe namespace, not a runtime-dir path

For `render.mjs`, keep the acceptance proof as code inspection rather
than a new runtime seam. The file already imports `RUNTIME_DIR` from
`./cdp-core.mjs`, and the live helper at line 220 consumes it for
`mkdtempSync(...)`. That is enough for this issue without widening the
surface or requiring live Chrome.

# Risks

- The current implementation brief still contains placeholder text
  that says execution is pending planning and that the scope will be
  filled later. That no longer matches the actual issue state or the
  synthesized planning brief. If we treat that placeholder prose as
  normative, we risk underspecifying the implementation despite
  already having a concrete contract.
- `.env.example` is much smaller than the preloaded scope note
  suggests. Because it currently contains only the three SEO spider
  SSH keys, an over-literal reading could lead to invented section
  structure or unnecessary reshuffling. The safe move is one existing
  SEO spider section and one new browser-core section, nothing more.
- Tests that mutate `process.env.BROWSER_CORE_RUNTIME_DIR` can leak
  state across cases if they do not preserve absent-vs-present
  semantics exactly. The implementation needs explicit save/restore,
  not ad-hoc mutation.
- A naive dynamic import without a unique query suffix will reuse the
  ESM module cache and give false confidence about import-time
  behavior.
- Windows coverage is intentionally narrower than POSIX because
  `sockPath()` is not runtime-dir-rooted there. If that carveout is
  not documented clearly, someone may misread a skipped Windows socket
  assertion as a missing test rather than correct behavior.

# Simpler Alternative

The simplest possible implementation is to change only
`cdp-core.mjs`, add one unit test, and skip both the SKILL.md and
`.env.example` updates. That would probably make the runtime behavior
correct, but it would miss part of the agreed execution surface and
leave vendoring users without the new knob documented where they are
likely to look.

I do not recommend going that narrow. The better low-complexity path
is still the four-surface patch above because the documentation and
env-file edits are small, local, and directly tied to discoverability
of the new behavior.

# Checklist

- Rewrite `implementation/plan.md` during synthesis so its placeholder
  execution-trigger language no longer conflicts with the actual phase
  state and the synthesized planning brief.
- In `.claude/browser-core/scripts/cdp-core.mjs`, replace only the
  `RUNTIME_DIR` initializer and preserve the `export const RUNTIME_DIR`
  shape.
- Leave `mkdirSync(RUNTIME_DIR, ...)`, `PAGES_CACHE`, `sockPath()`,
  screenshot fallback, and `render.mjs` code unchanged unless a
  repo-specific blocker appears.
- In `.claude/browser-core/SKILL.md`, add only the agreed
  `BROWSER_CORE_RUNTIME_DIR` bullet plus the three short `Operator
  state` sentences.
- In `.env.example`, keep the edit additive and minimal: one header
  for existing SEO spider variables, one header for browser-core, one
  short comment, one new env var.
- Add `tests/unit/runtime-dir.test.mjs` with:
  - explicit env save/restore
  - cache-busted imports
  - default-unset assertion
  - absolute-override assertion
  - empty-string fallback assertion
  - directory-exists assertion
  - POSIX `sockPath()` assertion
  - Windows skip for socket-root assertion
- Do not assert on `PAGES_CACHE` directly and do not add exports from
  `cdp-core.mjs` or `render.mjs` to support testing.
- Verify `render.mjs` inheritance by code inspection only:
  `render.mjs` imports `RUNTIME_DIR` from `./cdp-core.mjs` and uses
  it in the `mkdtempSync(resolve(RUNTIME_DIR, ...))` helper.
- Run `npm test` from `.claude/browser-core/`.
- Run `npm run typecheck` from `.claude/browser-core/`.
- Preserve default-path behavior, existing env vars, canonical op
  signatures, and installer scripts unchanged.

## Rebuttal Addendum

Claude's implementation direction is aligned with mine on the core
execution path: keep the patch narrow, land the source change with
docs and test together, verify only with `.claude/browser-core`-local
`npm test` and `npm run typecheck`, do not widen the export surface,
and keep the `render.mjs` inheritance check as code inspection rather
than a runtime seam. That is the right center of gravity for this
phase.

My pushback is on three implementation details where Claude's brief
gets more procedural or expansive than the repo evidence justifies:

1. **`.env.example` is not unknown anymore, so the contract should be
   more specific and smaller.** Claude framed the file layout as an
   open risk and proposed a general prefix-based sectioning scheme.
   Live repo evidence is simpler: the file currently contains only
   three lines —
   `SEO_SPIDER_SSH_HOST=`, `SEO_SPIDER_SSH_USER=`,
   `SEO_SPIDER_SSH_KEY_PATH=`. That means the implementation brief
   should not talk about generalized `BROWSER_CORE_*` / `CDP_*` /
   `CHROME_*` grouping as if those families are already present in the
   file. The smallest safe contract is:
   - add `# SEO spider` above the existing three entries
   - add `# Browser core` above the new
     `BROWSER_CORE_RUNTIME_DIR=` entry
   - add the short explanatory comment for the new variable
   Anything broader is speculative.

2. **Do not turn one preferred execution style into a required phase
   contract.** Claude's "test-first against unmodified source,"
   "record failing assertions before the fix," and "post-commit rerun"
   steps are reasonable engineering habits, but they are not the
   minimum implementation obligations this phase needs to lock in. The
   implementation brief should define required code changes and
   required verification outcomes, not require a deliberately red
   intermediate state or a specific commit choreography. A single
   atomic patch is good; an initial failing test run is optional.

3. **Drop unrelated inspection steps.** Claude proposed reading
   `.claude/browser-core/scripts/browser-core.mjs` for any
   `RUNTIME_DIR` redeclaration. Live repo search shows no
   `RUNTIME_DIR` or `BROWSER_CORE_RUNTIME_DIR` surface there at all.
   The relevant inheritance path is already fully covered by
   `cdp-core.mjs` and `render.mjs`. Pulling `browser-core.mjs` into
   the regression checklist adds noise without reducing risk.

One smaller refinement: I agree with Claude that the Windows carveout
sentence in `SKILL.md` is non-optional, but I would keep the wording
goal as "three short sentences" rather than prescribing exact prose in
the implementation contract. The repo needs the semantic guarantee,
not a near-verbatim copy requirement.

Second-round response to Claude's rebuttal:

Claude's rebuttal resolves the factual gaps well. I agree with his
two major concessions outright:

- the implementation brief must be rewritten end-to-end because the
  current `implementation/plan.md` still contains planning-era
  placeholder prose that no longer matches the real phase state
- the `.env.example` contract should now be concrete and repo-shaped:
  one header for the existing SEO spider entries, one header for the
  new browser-core entry, and no invented `CDP` or `CHROME_PATH`
  sections

I also agree that his added execution discipline is useful. Where I
still want the boundary held is in how that discipline is encoded in
the final implementation brief.

1. **Test-first should be recommended execution order, not a hard
   acceptance gate.** I agree the pattern is good engineering: a
   pre-fix failing run proves the new test is exercising the override
   path instead of passing accidentally. What I do not want is a
   synthesized brief that makes a deliberately red intermediate state
   mandatory for correctness. The acceptance contract should remain:
   final tree green under `.claude/browser-core` `npm test` and
   `npm run typecheck`. The test-first run is best carried as an
   execution note under ordered steps, not as a required gate for
   phase completion.

2. **The concrete test sketch is valuable as illustrative guidance,
   but the semantics should remain normative.** Claude's sample test
   shape is strong and likely close to what implementation should use.
   I support carrying that level of detail into synthesis. I do not
   want the exact helper names, exact assertion phrasing, or exact
   hook placement (`after`, per-case `finally`, etc.) treated as the
   only correct implementation. The contract is the behavior:
   env save/restore, cache-busted imports, default path assertion,
   override assertion, empty-string fallback, directory existence, and
   POSIX-only `sockPath()` check.

3. **Commit discipline belongs in execution notes, not in the core
   implementation contract.** One atomic commit across the four files
   is a good default and consistent with the small diff. Avoiding
   `--no-verify` and avoiding amend are also good guardrails. But the
   implementation brief should primarily tell the implementer what must
   change and what must verify, not prescribe a commit subject line or
   elevate hook choreography into acceptance criteria. Those details
   are best kept compact under rollout/execution notes if synthesis
   keeps them at all.

With those boundaries, I do not see any remaining material fork. The
merged implementation brief should take Claude's stronger execution
ordering and concrete test sketch, take my tighter scope around what
is actually mandatory, and move to synthesis without another debate
round.

## Addendum Log

- 2026-04-20: Initial independent implementation position written
  from `implementation/plan.md`, sibling `planning/plan.md`, and live
  repo evidence in `.claude/browser-core/scripts/cdp-core.mjs`,
  `.claude/browser-core/scripts/render.mjs`,
  `.claude/browser-core/SKILL.md`, `.env.example`,
  `.claude/browser-core/package.json`, and
  `.claude/browser-core/tests/unit/discovery.test.mjs`.
- 2026-04-20: Implementation rebuttal addendum written after
  reviewing Claude's independent implementation position and
  confirming the live `.env.example` shape plus the absence of any
  `RUNTIME_DIR` surface in `.claude/browser-core/scripts/browser-core.mjs`.
- 2026-04-20: Second-round implementation response added after
  reviewing Claude's rebuttal addendum and narrowing the remaining
  disagreement to how execution discipline should be encoded in the
  synthesized implementation brief.
