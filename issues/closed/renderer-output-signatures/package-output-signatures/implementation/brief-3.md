# Sub-brief 3: version 1.13.4 + freeze + doc (U3)

## 1. Goal

Implement plan D1/D9-U3: bump `RENDERER_VERSION` to `1.13.4`, run the
freeze script so `renderers/1.13.4/` and
`test/fixtures/renderer-expectations/1.13.4.json` are recorded from the
merged U1+U2 source, and update the two stale sentences in SKILL.md.

## 2. Numbered acceptance criteria

1. `RENDERER_VERSION === "1.13.4"` in
   `.claude/skills/dev-render-satellite/scripts/render-sites.ts`.
2. `bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
   completes, creating `renderers/1.13.4/{render.js,closure.json,
   runtimes.json,assets/}` and
   `test/fixtures/renderer-expectations/1.13.4.json` (spawned
   `--record`).
3. `bun test` signature file green on the new version: all 13 tests in
   `test/package-output-signatures.test.ts` pass at RENDERER_VERSION.
4. Earlier frozen dirs untouched: `git status --porcelain` under
   `renderers/` shows only `renderers/1.13.4/` additions.
5. `SKILL.md` sentence ~line 72: the `nav_routes` parenthetical no longer
   says the renderer falls back when chrome.json is absent — on 1.13.4
   chrome.json is a required input; the fallback wording applies only to
   already-frozen versions. Sentence ~line 137: licences land at their
   package-relative `licence_path` under each output root
   (`dist/assets/`, both previews), not `dist/assets/fonts/` basename.

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` —
  `RENDERER_VERSION` (~line 81, currently `"1.13.3"`).
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` —
  run it exactly as `bun <path>` from the repo root; it bundles, writes
  closure.json/runtimes.json and spawns `test/record-expectations.ts
  --record`. Do not edit it.
- `.claude/skills/dev-render-satellite/SKILL.md` — lines ~72 and ~137
  (the two sentences in criterion 5).
- `.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts`
  — read-only.

## 4. Change list and needed interfaces

Owned paths:

- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` (one
  line: `RENDERER_VERSION = "1.13.4"`)
- `.claude/skills/dev-render-satellite/renderers/1.13.4/` (freeze output)
- `.claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.13.4.json`
  (freeze output)
- `.claude/skills/dev-render-satellite/SKILL.md` (two sentences)

Chunks that must land first: U1 + U2 (already on HEAD). Shared test
resource: none.

## 5. Do-not, reasons and exceptions

- Do not hand-edit `renderers/1.13.4/` or the expectations JSON after the
  freeze — both are generated; a hand edit makes the recorded hash a lie.
- Do not edit any test, fixture or earlier `renderers/<v>/` dir: tests
  are A's surface; frozen dirs are immutable by definition.
- Do not touch product source (`site-dist.ts`, `site-package-render.ts`,
  `styles.ts`, `site-design.ts`): that code is frozen by this unit, not
  edited.
- Do not create `renderers/1.13.5/` or any other version; 1.13.3 is
  already shipped by the sibling leaf and 1.13.4 is this leaf's number.
- A red criterion test after the freeze is a mismatch with the failing
  output pasted, not a test edit.
- Reasons restated: generated artifacts must come from the freeze script
  (recorded hash integrity), frozen dirs/tests are immutable (A's
  surface), product code is frozen input (U1+U2 already landed), version
  is exactly 1.13.4 (D1 sequencing).

## 6. Ordered steps

Advisory size: 2 owned source files + generated output, under 8 turns
(the freeze itself may run minutes — one command, foreground).

1. `render-sites.ts` — `RENDERER_VERSION = "1.13.4"`.
2. Run the freeze: `akrogon run-check --name u3-freeze -- bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts`
   (criterion 2; expect `froze renderer 1.13.4`).
3. `SKILL.md` — update the two sentences (criterion 5).
4. Run the commands in section 7.

## 7. Commands

Install deps first, once:

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```

```sh
akrogon run-check --name u3-freeze -- bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts
akrogon run-check --name u3-sig -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts
akrogon run-check --name u3-dirs -- sh -c 'git status --porcelain -- .claude/skills/dev-render-satellite/renderers/ | grep -v "renderers/1.13.4"; test -z "$(git status --porcelain -- .claude/skills/dev-render-satellite/renderers/ | grep -v \"renderers/1.13.4\")"'
```

Run `u3-dirs` before committing while the freeze output is still
untracked.

## 8. Done-when, evidence and report

Criteria 1–5 pass with pasted `check <label>: <exit> <path>` lines.
Commit `render-sites.ts`, `renderers/1.13.4/`, the expectations JSON and
`SKILL.md` in one commit. The expectations JSON is a test fixture file —
the commit message must carry in its final trailer block:
`Test-Change: .claude/skills/dev-render-satellite/test/fixtures/renderer-expectations/1.13.4.json recorded by freeze-renderer.ts --record at the 1.13.4 freeze (plan U3): the new version's frozen-output expectations`

Return the commit ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
