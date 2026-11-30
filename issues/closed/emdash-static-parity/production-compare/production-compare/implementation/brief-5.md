# Sub-brief 5 — island comparison noise fix (production-compare, in-branch fix wave)

## 1. Goal

Fix the island comparison noise that makes crawl-compare unable to pass on any island-bearing page (filed as Tamdoma/tamdoma-framework#947): `<astro-island>` elements carry random per-build `uid` attributes and per-pipeline hashed asset URLs (`/_astro/ProbeCounter.D8PpwfXQ.js` vs `/_assets/ProbeCounter.-oAF1Y6s.js`), so two renders of the same island never compare equal. The reproduction tests are already written, committed, and red on the leaf head.

## 2. Numbered acceptance criteria

1. `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts` passes fully — including `island uid differences alone do not mismatch` (currently red) and `island server-rendered content differences still mismatch` (must pass for the right reason: SSR content differs, not uid noise).
2. `bun test ./.claude/skills/dev-build-emdash/test/unit/capture.test.ts` passes fully — including `capturePage content-keys hashed island asset references in html` and `capturePage leaves unfetchable hashed asset references raw` (currently red).
3. `bun test ./.claude/skills/dev-build-emdash/test/unit/normalize.test.ts` stays green.

You write and edit no test. A planned test that is wrong or stays red once the code is correct is a mismatch returned to A.

## 3. Read-first list

- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` — `capturePage` (module chunk content keying already exists for module src scripts — the mechanism this fix extends to hashed asset references in HTML attributes); `comparePages`; `navHtml` (raw outerHTML compare of nav elements)
- `.claude/skills/dev-build-emdash/scripts/lib/normalize.ts` — `normalizeHtml` (where uid stripping belongs if anywhere)
- `.claude/skills/dev-build-emdash/test/unit/compare.test.ts` — read the two island tests at the end before writing code
- `.claude/skills/dev-build-emdash/test/unit/capture.test.ts` — read the two asset-keying tests at the end
- The leaf plan risks R1: island asset hashes — the plan expects genuine product differences solved in-branch; uids are random noise (proven: identical inputs build with different uids 13jBp4 vs 17AvFO), so they carry no comparison information; chunk content keys are the design-endorsed D11 mechanism extended
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (edit nothing else):
- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts`
- `.claude/skills/dev-build-emdash/scripts/lib/normalize.ts` (only if the uid strip belongs in normalizeHtml rather than compare-side)

Interface notes:
- Verified facts: chunk bodies of the same island source are byte-identical across the static and EmDash pipelines **after** stripping the adapter banner prefix (`globalThis.process??={},globalThis.process.env??={};`) — the strip function already exists in compare.ts. uids are random per build even for identical inputs.
- Hashed asset references appear as attribute values in `<astro-island component-url=... renderer-url=...>` and potentially `<link rel="modulepreload">`/`href` and `<script src>`. They are recognizable by the shape `/_astro/` or `/_assets/` prefix + `.` + hash + `.js`/`.css` suffix. Note the static fixture uses `/_assets` while EmDash uses `/_astro` — both must canonicalize. Study how the existing module script chunk keying (D11, `moduleChunks`) fetches and hashes, then mirror that mechanism for attribute-carried asset URLs inside capturePage: fetch each unique hashed asset URL once per page capture, hash the banner-stripped body SHA-256, replace every occurrence of the URL string in the captured HTML with `asset:<hash>`. Unfetchable → leave raw (the second capture test pins this).
- Careful: `<script src>` module chunks already key through `moduleChunks` for the scripts aspect — the HTML replacement must not break that mechanism; the replacement in HTML text and the module chunk keying can coexist (the scripts aspect reads keys from moduleChunks, not the HTML). Decide and document whether script srcs in HTML get the same replacement or are excluded.
- uid stripping: the uid correlates the island element with nothing compared (loader scripts are inline and identical) — strip it from `<astro-island>` tags in normalizeHtml or an equivalent compare-side canonicalization step. Document where and why.
- Do not strip or alter: props/opts JSON (deterministic content), SSR'd island inner HTML (the real content signal), component-export/client/ssr attributes (deterministic).

## 5. Do-not, reasons and exceptions

- Do not edit any test file — tests are locked; a red or wrong planned test is a mismatch returned to A. Exception: none.
- Do not touch write-profile.ts, crawl-compare.ts, local-dev.ts, block-map.json, offer-content.ts, build-seed.ts, or any fixture file — other workers own those surfaces.
- Do not normalize beyond the two noise classes (uid, hashed asset references): real content differences must still mismatch — the SSR-content test guards this.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behavior on the base use a second worktree of the base instead. To set work aside, commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once.
- Standing exclusion: run commands unattended — no command that waits on a human, no poll or sleep loop; a slow command runs once in the foreground with the tool timeout above its expected run time, waiting on its exit inside your turn. Re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a needed undeclared value is a mismatch. Reason: no human answers a seat's command and you read only your brief; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`); use `akrogon stop-run <run-id>` for a run you started.

These exclusions exist because tests are the leaf's contract, parallel workers share the lane, and unattended runs must not hang; the exceptions are exactly those stated and no others.

## 6. Ordered steps

1. Read the read-first files and the reproduction tests.
2. Implement the uid canonicalization and the hashed-asset content keying.
3. Run the targeted tests (section 7).
4. Commit exactly one commit containing all unit work, message naming the unit.

Advisory size: 2 files, under 25 turns.

## 7. Commands

```
bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts
bun test ./.claude/skills/dev-build-emdash/test/unit/capture.test.ts
bun test ./.claude/skills/dev-build-emdash/test/unit/normalize.test.ts
```

Run from the worker worktree root. Install dependencies first if the worktree has none: `bun install --frozen-lockfile --backend=copyfile`. Never run akrogon verify or integration suites — those are A's.

## 8. Done-when, evidence and report

All three suites pass. Report back the commit id and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
