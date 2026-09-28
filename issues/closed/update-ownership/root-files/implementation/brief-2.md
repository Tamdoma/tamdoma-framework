# Brief-2: package merge and lock fixtures plus local registry

## 1. Goal

Prove plan decisions D5-D6 plus N1/N7/N8 (leaf `root-files`) end to end: a hermetic local-registry helper and four fixture files covering A6-A11. Brief-1 landed the core module and wiring; this unit exercises the package/lock paths and repairs core bugs found, without changing frozen interfaces.

## 2. Numbered acceptance criteria

1. `root-registry.ts` serves a packument + tarballs over `Bun.serve` and `genRegistryPair` produces installable `package.json` + `bun.lock` pairs offline.
2. `root-package-keep.fixtures.ts` green: A6 keep/take/add/retire and A8 group-move single move plus changed-version exit 2.
3. `root-package-conflict.fixtures.ts` green: A7 both-changed stop exit 2 listing `package.json scripts.<name>`, `--overwrite` takes incoming and lists the key in the commit body, newly-claimed name refuses exit 1 with and without `--overwrite` leaving the consumer value unchanged.
4. `root-package-fields.fixtures.ts` green: A9 preserved fields byte-identical, consumer `type`/`engines` refuse exit 1 pre-write, installed-equal takes incoming; A13 dropped `package.json`/`bun.lock` refuse exit 1.
5. `root-lock.fixtures.ts` green: A10 script-only keeps HEAD lock bytes with dead-registry proof of no staging and incoming-lock case takes incoming bytes; A11 rebuild yields a lock `bun install --frozen-lockfile --ignore-scripts` accepts with the building Bun version in the commit body, missing registry dep exits 1 pre-write with bun stderr and unchanged tree/index/marker, `file:` spec refuses exit 1 pre-write naming the spec, out-of-range `engines.bun` refuses exit 1.
6. No regressions: `root-gitignore`, `lifecycle-edits`, `lifecycle-clean`, `check-mode` fixtures pass; `bun run skills:typecheck` and the §7 command pass.

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/update-ownership/root-files/plan.md` (D5, D6, D8, D11, N1, N7, N8)
- `.claude/skills/admin-factory-update/scripts/root-files.ts` (brief-1 core; repair only within §4 interfaces)
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` (setupPair, `runRunner`, asserts)
- `.claude/skills/admin-factory-update/test/root-gitignore.fixtures.ts` (pattern to copy: red/green, refusal asserts)
- `.claude/skills/admin-factory-update/test/install.fixtures.ts` (`genPair` shape to replace with registry pairs)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` (smallest diff; one helper, no duplicate registry code)

## 4. Change list and needed interfaces

Files relative to `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/root-files`:

- `.claude/skills/admin-factory-update/test/root-registry.ts` (new; filename must NOT end in `.fixtures.ts`).
- `.claude/skills/admin-factory-update/test/root-package-keep.fixtures.ts` (new).
- `.claude/skills/admin-factory-update/test/root-package-conflict.fixtures.ts` (new).
- `.claude/skills/admin-factory-update/test/root-package-fields.fixtures.ts` (new).
- `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` (new).
- `root-files.ts` / `run-factory-update.ts`: bug repairs only, interfaces and output lines frozen.

Binding facts:

- Registry: `Bun.serve` in the fixture process serves `GET /<name>` packument (`{name, versions: {ver: {name, version, dist: {tarball}}}, dist-tags: {latest}}`) and `GET /tarballs/<file>` tarball bytes built once per package via `bun pm pack` in a temp dir. Consumer `.npmrc` holds `registry=http://127.0.0.1:<port>/`. Helper exports `startRegistry(packages) -> {url, port, stop}` and `genRegistryPair(dep, version, registryUrl) -> {pkg, lock}` (real `bun install` against it). Registry stays up for the whole `runRunner` call and any post-run frozen-install assert whenever the final state has deps; `node_modules` is inventory-invisible.
- A6 needs staging (consumer extra dep means merged differs from both HEAD and incoming locks), so its cases keep the registry up; serve the consumer dep (`sharp`) and framework deps from the same registry.
- A10 no-staging proof: pre-install consumer `node_modules` with the live registry, then repoint `.npmrc` at a dead port (uncommitted edit to a non-shared path is harmless) and run the update: exit 0 with lock byte-identical to the HEAD lock (which must differ from the incoming lock: consumer carries an extra dep, release changes only a script) plus no `Built bun.lock` line in the commit body. Incoming-lock case: plain consumer, script-only release, result bytes equal the incoming lock.
- A11 missing-dep: registry up but lacking the package version; assert exit 1, message contains bun stderr, `assertTreeUnchanged` plus marker still the old SHA and no new commit.
- A11 engines: incoming `engines.bun` of `>=999.0.0` refuses exit 1 (check is unconditional).
- A11 `file:`: consumer-owned dep with a `file:` spec survives the key merge, then the merged-manifest scan refuses exit 1 pre-write naming the spec.
- A9 consumer values must differ from BOTH installed and incoming values to trigger exit 1; installed-equal takes incoming. Incoming missing `type`/`engines` is itself exit 1.
- A13: framework update deleting `package.json` (or `bun.lock`) while installed carried it refuses exit 1 pre-write.
- Commit-body asserts: `--overwrite` key listed (`package.json scripts.<name>`); rebuilt lock adds `Built bun.lock with bun <Bun.version>`.
- Every refusal asserts exit code plus unchanged tree/index/marker and, where the plan requires it, refusal even with `--overwrite`.

## 5. Do-not, reasons and exceptions

- Do not touch other fixture files, existing-fixture migrations, root `.gitignore`, either `SKILL.md`, or `admin-factory-update/SKILL.md`: brief-3 owns them. Exception: a revised brief from B.
- Do not change any frozen interface or output line from brief-1: later fixtures pin them. Repair core bugs within the interfaces; anything needing an interface change returns a mismatch with conflict, code evidence and the smallest correction. Exception: a revised brief from B.
- Do not run the full suite: it is red until brief-3 migrations land. Run only §7 plus the named fixture files.
- Do not commit, do not write under `issues/` in the worktree, do not open or write `.env*`, delete scratch and stop every `Bun.serve` registry (no lingering listeners) before finishing.
- Restated: listed files only (brief-3 owns the rest); interfaces frozen (repair inside, mismatch outside); targeted checks only (full suite is B's); no commits, no worktree `issues/`, no `.env`, no leftover scratch or listeners.

## 6. Ordered steps

1. Write `root-registry.ts` plus a minimal smoke assert inside the first fixture (criterion 1).
2. Write the four fixture files from A6-A11, run each with `bun` from the test dir; fix core bugs within frozen interfaces until green, recording any red output and the repair (criteria 2-5).
3. For each fixture file green on its first run, flip one negative expectation (e.g. expected exit code), observe failure, revert: proves the test is sensitive.
4. Rerun brief-1 fixtures, `skills:typecheck` and §7 (criterion 6).

Advisory size: about 5 files, under 50 turns.

## 7. Commands

Changed-test command (run with this exact base):

```bash
export AKROGON_BASE=d7d4d0b4f4ba948e6e2f1b0a6d80b0673a9084d7
: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
```

Targeted verification for this unit (not the full suite): `bun run skills:typecheck` and `bun <file>` for the four new `root-*.fixtures.ts` files plus `root-gitignore`, `lifecycle-edits`, `lifecycle-clean`, `check-mode` from `.claude/skills/admin-factory-update/test/`.

## 8. Done-when, evidence and report

Done when criteria 1-6 hold with pasted command results (red repairs and sensitivity flips included). Name the four new fixture paths as end-to-end artifacts. Keep limitations and unverified criteria explicit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
