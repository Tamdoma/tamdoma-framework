# Implementation report: chrome-label-owner

Serial-solo pass (plan U1 is the only unit). Base `d41fd0ce3f`; committed head `ffa7d3117b17b3c6384ed9091a095fc77e7688d3`. One mid-pass base refresh: none needed — branch was already on `origin/main` at the opening fetch.

## Changed files and reasons

- `.claude/skills/_shared/scripts/context-build.ts` — D1: guarded append inside `buildContext` emitting `## Subroutine: shared/chrome-copy-instruction` and `## Chrome facts` (`- Label limit: ${MAX_LABEL_LENGTH} characters`) when the skill/route selects the chrome writers; `MAX_LABEL_LENGTH` imported from the owner module.
- `.claude/skills/write-satellite-content/subroutines/shared/chrome-copy-instruction.md` — D2: label bullet and enforcement paragraph now refer to the printed limit; word rule deleted; describes-its-page advice kept.
- `.claude/skills/write-satellite-content/subroutines/targeted/repair-chrome.md` — D3: `spec_path` description and two bullets no longer state the number or the word rule.
- `.claude/skills/write-satellite-content/scripts/verify-network.ts` — D4: `label_constraints` dropped from the chrome repair brief; `MAX_LABEL_LENGTH` import removed.
- `.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` — planned criterion tests (planning commit) plus one in-pass expectation fix scoping the once-assertion to the printed fact after the documents began naming `## Chrome facts` (A's permitted correction; `Test-Change` trailer on commit `ffa7d3117`).
- `.claude/skills/write-satellite-content/test/verify-network.test.ts`, `.claude/skills/_shared/libraries/chrome-copy.test.ts` — planning-pass test commits, unchanged this pass.

## Commands run (implement pass)

- `bun run hooks:typecheck` → exit 0 (context-build.ts is pulled in through the workflow include graph).
- `check c1-context-delivery: 0 .akrogon…/check-c1-context-delivery-1794402624442-804038.log` — `bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts` on head `ffa7d3117`: 7 pass.
- `check c2-brief-shape: 0 …/check-c2-brief-shape-1794402630120-808001.log` — `bun test --isolate ./.claude/skills/write-satellite-content/test/verify-network.test.ts`: 154 pass.
- `check c3-label-edges: 0 …/check-c3-label-edges-1794402628261-808006.log` — `bun test --isolate ./.claude/skills/_shared/libraries/chrome-copy.test.ts`: 16 pass.
- `akrogon verify` on head `ffa7d3117` → `verify leaf ffa7d3117b17b3c6384ed9091a095fc77e7688d3: green` (full cheap + core checks on a fresh checkout).

One red intermediate run (`check-c1-context-delivery-1794402614587-794377.log`, exit 1) was A's own over-strict assertion counting the bare `## Chrome facts` heading the edited documents now name; corrected to count the full printed section, rerun green above. Not a base red — the cause was in the leaf's new test file.

## Done-criteria → evidence

1. **Contexts show the limit once, owner's value, rules once; owner change moves contexts and verdict together** — `chrome-label-context.test.ts` prep, batch, fit and changed-owner cases green (the copy patched to 34 prints `Label limit: 34 characters`, its parser accepts 34/refuses 35, the live parser refuses 23). Command: `bun test --isolate ./.claude/skills/write-satellite-content/test/chrome-label-context.test.ts`, head `ffa7d3117`, pass.
2. **No document restates the number or a word count; brief has no `label_constraints`** — doc-absence cases green in the same file; `verify-network.test.ts` absence assertion green.
3. **Four-word label inside limit accepted; one over refused `chrome_copy_invalid`; blank refused** — `chrome-copy.test.ts` new cases green; parser halt code asserted `CHROME_COPY_INVALID` (the code verify emits).
4. **No-chrome contexts byte-for-byte unchanged; printed limit inside the fit measurement** — byte-compare case green against the base `context-build.ts` module (batch without chrome units, verify/finalize/default routes); the `buildSlotRender` fit case carries the line.
5. **Prose four-word repeat rule untouched** — instruction still contains the rule verbatim; `dedupe-chrome` and `findChromeCollisions` untouched by the diff; `test:satellite-content` (`c2` file is a member) green.

## Known limitations / unverified

- What stays unproven per the design: that a writer's labels stay as good without the word rule — no model stage in this leaf (binding: free-delivery correction).
- Byte-compare covers representative no-chrome selections of the two touched skills plus three routes; it proves the append's guard, not an enumeration of every skill.
- No credentials needed (`env_names: []`); no paid or live runs; no worker worktrees.
