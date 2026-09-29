# Brief 7: contact-page e2e test

## 1. Goal

Prove the whole leaf on a fixture network: pool build, plan, write, assemble, render, build, plus rerun determinism, update stability, and the three negative halts. Plan D13, criterion 8.

## 2. Numbered acceptance criteria

1. `dev-render-satellite/test/contact-page-e2e.test.ts` runs pool build, then plans, writes, assembles, renders, and builds a fixture network with one site of each type and one read-only peer.
2. It asserts: a contact page on every site; a footer link on every page; a form with no named fields and a get action to the thank-you route; a noindex thank-you page missing from sitemap.xml; distinct pairs with the peer's reserved; an identical rerun; an update plan on the existing network that adds no contact page.
3. Negative cases each halt with a named error: missing contact pool, contact pool smaller than the network (failing at pool build), network larger than the pair count.
4. Run output is saved under the OS temp directory via mkdtemp; the test prints the path.
5. Changed tests pass.

## 3. Read-first list

- `.claude/skills/arch-define-entity/test/editorial-identity-e2e.test.ts` (fixture-network e2e pattern to copy)
- `.claude/skills/arch-define-entity/test/editorial-identity-e2e.fixtures.ts`
- `.claude/skills/dev-render-satellite/test/render-fixture-run.ts`
- `.claude/skills/dev-render-satellite/test/fixture-ctx.ts`
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: the editorial-identity e2e fixture build plus per-phase assertions.

## 4. Change list and needed interfaces

Owned paths (this unit only):

- `dev-render-satellite/test/contact-page-e2e.test.ts` (new)
- `dev-render-satellite/test/contact-page-e2e.fixtures.ts` (new, only if the test needs helpers beyond existing ones)

Prerequisites: briefs 1, 2, 3, 4, 5, 6 landed. No shared test resource. Consumed pins verbatim: contact slugs and pairs on sitemap contact entries; CONTACT_POOL_MISSING, CONTACT_POOL_TOO_SMALL, and the pair-exhaustion halt names from brief 2; form shape (method get, no names, thank-you action) and noindex behavior from brief 6.

## 5. Do-not, reasons and exceptions

- Do not touch pipeline or renderer source; this unit tests them. Reason: test independence. Exception: none.
- Do not use a predictable tmpfile; use mkdtempSync under os.tmpdir. Reason: symlink attacks on guessable paths. Exception: none.
- Do not mock the planner, sitemap, renderer, or build; the test runs the real phases. Reason: locked design forbids vanity tests. Exception: none.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.
- Restated: test files only, mkdtemp output, real phases end to end; mismatch back to B for anything else.

## 6. Ordered steps

1. Study the editorial-identity e2e and fixture helpers; sketch the fixture network (one site per type, one read-only peer) (criterion 1).
2. Build the phase runner: pool build, plan, write, assemble, render, build into mkdtemp output (criteria 1, 4).
3. Positive assertions per criterion 2, including rerun and update-plan stability.
4. Negative cases per criterion 3, each asserting its halt name.
5. Run the new test file directly plus the section 7 command; fix failures inside owned paths (test bugs) or return a mismatch with the failing phase output (pipeline bugs).

Advisory size: about 2 files, under 16 turns.

## 7. Commands

Run `bun install` once first in this worktree, then the new test plus:

```sh
export AKROGON_BASE=f79182091c11429755a51b822ce6e0030ec5f6c5; bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

Done when criteria 1-5 hold with pasted command output and the temp output path recorded.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## Repair 1 (2026-09-29)

Review finding B/N1: short-pool case title claimed the halt fires "at pool
build"; it fires at plan. Retitled in brief-r1; halt name and assertions
unchanged.
