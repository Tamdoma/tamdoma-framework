# Brief U9: chrome-copy end-to-end test

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/chrome-copy-u9

## 1. Goal

Prove the whole leaf through one fixture network: canned content
writing, real verify, real frozen render, real audit, real repair
routing (plan D14; brief criterion 8).

## 2. Numbered acceptance criteria

1. New `dev-render-satellite/test/chrome-copy-e2e.test.ts` builds a
   fixture network (one site per type plus a read-only peer left out
   of the affected set by a ledger cycle) with checked-in or
   programmatic fixtures standing in for agent writing, then runs the
   real `verify-network.ts`, the real frozen render of the new
   version, per-site audit payloads, and network comparison.
2. Asserts: labels on every nav root; dist chrome text equals
   `chrome.json` strings with no other English chrome source (any
   absence-grep excludes the test scope); 404 noindex without
   canonical and absent from `sitemap.xml`; identical rerun dist
   hashes; chrome-only edit yields `staleBuildInputs` containing
   `chrome`.
3. Repair loop: verify-emitted chrome repairs handoff runs through
   the real `inject-context.ts` for write-satellite-batch and shows
   the chrome subroutine; a canned `chrome.json` fix then reruns
   verify clean with page-body hashes unchanged.
4. Three negatives fail with named errors: missing label and 23-char
   label (`chrome_copy_invalid`), peer-equal footer
   (`CHROME_COPY_REPEAT`).
5. Run output is written under `os.tmpdir()` via `mkdtempSync`, and
   the test prints the command, exit result and output path.
6. The test file is green end to end.
7. No NEW suite redness vs base: enumerate every failing suite
   among `bun run test:render-satellite`,
   `bun run test:renderer-expectations`, and the audit fixture
   suite, and for each failure paste stash-comparison evidence that
   it fails identically without your changes (known pre-existing:
   fixture-network sitemap/markdown mismatch from f92040ce9 keeps
   old-version expectations and parts of test:render-satellite red;
   full fixture re-record is out of scope). Reuse the U8
   fixture-ctx canning; extend it only if a base-green suite needs
   it.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/write-satellite-content/test/readable-outbound-links-e2e.test.ts`
  (fixture + tmpdir + capture pattern to copy)
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts` and
  `fixture-ctx.ts` (frozen-render fixture-network pattern)
- `.claude/skills/write-satellite-content/scripts/verify-network.ts`
  (inputs verify needs: config, ledger, dossier, persona, sitemap,
  pages, schema, link-plan, evidence, weave-manifest)
- `.claude/skills/_shared/scripts/inject-context.ts`
  (write-satellite-batch invocation form)
- `.claude/workspaces/seo/satellite-network/lib/update-cycle.ts`
  (`affectedSites`: no cycles means all sites affected)

## 4. Change list and needed interfaces

Must land first: U1-U8 (all leaf code plus the frozen bundle).
Owned paths: `dev-render-satellite/test/chrome-copy-e2e.test.ts`
(new) plus one fixtures directory under it, plus minimal extensions
to `dev-render-satellite/test/fixture-ctx.ts` only if criterion 7
needs them. Consumed outputs: U1
lib, U3 verify gate, U4 renderer, U5 freshness, U7 audit check, U8
frozen version. Minimal pages per site: home, about, >=1 page per
section kind. Prefer programmatic minimal fixtures over many
checked-in files. Render through the frozen bundle of the new
version (proves the freeze); peer ships fixed chrome + content and
sits outside the affected set. Absence-greps must exclude the test
scope (2026-09-27 lesson); temp dir via `mkdtempSync`
(2026-09-22 lesson); run the file with the `./` prefix
(2026-09-13 lesson).

## 5. Do-not, reasons and exceptions

- Do not touch leaf source; test and fixtures only. A source defect
  found here returns a mismatch with evidence. Exception: none.
- Do not use Playwright or capture; this e2e needs no browser.
  Exception: none.
- Do not weaken any assert to pass; an unprovable assert is an
  explicit unverified criterion. Exception: only a revised brief
  from B authorizes change.
- Reasons restated: unit ownership, smallest sufficient proof,
  honest signal.

## 6. Ordered steps

1. Fixture builder + network assembly (criterion 1).
2. Positive asserts (criterion 2).
3. Repair loop (criterion 3).
4. Negatives (criterion 4).
5. Tmpdir output + print (criterion 5); full green run (criterion
   6); existing suites green (criterion 7); §7 gate. About 12
   files, under 48 turns.

## 7. Commands

Setup once from the worktree root: `bun install` (only if
`node_modules/` is absent). Targeted evidence:
`bun test ./.claude/skills/dev-render-satellite/test/chrome-copy-e2e.test.ts`.
Changed-test gate, run last from the worktree root:

```bash
export AKROGON_BASE=ccf6365578f73af526dbc905b5276e1b6a78663b
bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-7 hold with pasted green output. Commit only
owned paths with message `chrome-copy u9: chrome-copy e2e`, return
the commit id with the report.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
