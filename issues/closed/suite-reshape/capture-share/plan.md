# Plan: capture-share

Share two real capture runs across the seven real-capture cases in
`.claude/skills/test-verify/test/storefront-evidence.test.ts`. Eight real CLI
starts become two; every expectation moves unchanged onto the shared outputs.

## Decisions

- D1 — Owned surface is the one test file. No other file, script, lane or
  fixture changes. Design exclusions stand: `page-measure.mjs` and the blepsis
  transport belong to chart capture-session; `package.json` lanes belong to
  `core-lanes`.
- D2 — No committed test is added, deleted or loosened. The standing design
  states this explicitly, so the plan.synthesis test-writing step does not
  apply: the product is the suite itself and its proof is the suite run. This
  is recorded here as the design-vs-seat conflict the skill asks for; the
  design wins. Done-criteria are proved by suite runs plus one-off
  demonstrations, all recorded in the implementation report.
- D3 — One shared temporary root per file, created eagerly at module scope
  with `mkdtempSync(join(tmpdir(), "storefront-share-"))`, holding two
  distinct capture roots `<shared>/default` and `<shared>/no-card`.
  `runCapture` writes `<root>/handoff.json` and `<root>/out`, so two roots are
  required: one root would let the second capture overwrite the first and the
  scroll-0 case would compare a directory with itself and pass vacuously.
- D4 — The two results are produced lazily on first use and memoized, not in
  `beforeAll`. Each paying case's existing timeout (240000 ms, scroll-0
  480000 ms) covers the capture it triggers, as today; a `beforeAll` would
  move about 90 s of work into an untimed hook. Shape:

  ```ts
  let defaultRun: ReturnType<typeof runCapture> | undefined;
  let noCardRun: ReturnType<typeof runCapture> | undefined;
  const sharedDefault = () => (defaultRun ??= runCapture(join(sharedRoot, "default")));
  const sharedNoCard = () => (noCardRun ??= runCapture(join(sharedRoot, "no-card"), ["--no-card-measure"]));
  ```

  Each real-capture case keeps `expect(run.status, run.stderr).toBe(0)` as its
  first assertion, so a failed shared capture fails every dependent case with
  that capture's stderr instead of failing a hook.
- D5 — The shared root is removed in `afterAll` with
  `rmSync(sharedRoot, { recursive: true, force: true })`, covering success and
  test failure. The stub case keeps its own private `withRoot` run; `withRoot`
  stays for it only.
- D6 — The scroll-0 case reads `sharedDefault()` as run A and
  `sharedNoCard()` as run B and is otherwise unchanged.
- D7 — Spawn counting uses a temporary PATH shim named `bun` that appends a
  line to a count file when `run-site-capture.ts` appears in its arguments,
  recording whether `SITE_REVIEW_CAPTURE_STUB` is set, then `exec`s the real
  bun. It observes real CLI starts without touching product code. Break
  demonstrations are temporary edits to the `dist_root` line in `runCapture`
  (missing dist root), reverted after recording.

## Read-first

- `.claude/skills/test-verify/test/storefront-evidence.test.ts` — the file.
- `.claude/skills/test-verify/scripts/run-site-capture.ts` — the spawned CLI.
- `.claude/skills/test-verify/kit/fixtures/storefront-capture/` — committed
  fixture (`dist`, `project`), read-only.
- `docs/reference-index.md` — repo grounding index.

## Interfaces

- `runCapture(root, extraArgs?, stub?)` — signature unchanged.
- `measured(outDir, slug, width = 360)` and `manifest(outDir)` — unchanged.
- New module bindings only: `sharedRoot`, `defaultRun`, `noCardRun`,
  `sharedDefault()`, `sharedNoCard()`, `afterAll` imported from `bun:test`.

## Checklist

Wave 1 (single unit, serial-solo — one unit in the only wave, so A implements
the plan itself per implement-issue):

- U1 — `.claude/skills/test-verify/test/storefront-evidence.test.ts`:
  - add `afterAll` import; add `sharedRoot` (eager `mkdtempSync`) and the
    `afterAll` removal;
  - add `defaultRun`/`noCardRun` memo bindings and `sharedDefault()` /
    `sharedNoCard()` getters;
  - first-screen, consent, image, card, throwing, timings cases: replace
    `withRoot((root) => { const run = runCapture(root); ... })` with
    `const run = sharedDefault();` keeping every assertion;
  - scroll-0 case: `const runA = sharedDefault(); const runB = sharedNoCard();`
    keeping every assertion;
  - stub case unchanged (`withRoot` + `runCapture(root, [], true)`);
  - `FIXTURE_ROUTES`, `measured`, `manifest`, `writeHandoff`, `runCapture`,
    `withRoot` bodies unchanged.

Docs: no agent or human doc names this suite's capture counts; no doc is
affected.

## Done-criteria proof

Baseline already recorded at plan time via `akrogon run-check --name
'suite-before'` — see `implementation/check-suite-before-1792423119748-98127.log`:
real spawns (stub=0) = 8, stub spawns = 1, 8 pass / 131 expect() calls,
wall 392 s.

1. Two real captures, three total starts; report shows before/after counts.
   - Proof: rerun the baseline command as `suite-after`; the shim count file
     must show `2 spawn stub=0` and `1 spawn stub=1` versus baseline `8`/`1`.
     Command:

     ```sh
     akrogon run-check --name 'suite-after' -- bash -c '
       d=$(mktemp -d); realbun=$(command -v bun)
       cat > "$d/bun" <<EOF
     #!/usr/bin/env bash
     for a in "\$@"; do
       if [[ "\$a" == *run-site-capture.ts* ]]; then
         echo "spawn stub=\${SITE_REVIEW_CAPTURE_STUB:-0}" >> "$d/spawns"; break
       fi
     done
     exec "$realbun" "\$@"
     EOF
       chmod +x "$d/bun"; start=$(date +%s)
       PATH="$d:$PATH" bun test ./.claude/skills/test-verify/test/storefront-evidence.test.ts
       end=$(date +%s); echo "wall_seconds: $((end-start))"
       sort "$d/spawns" | uniq -c; rm -rf "$d"'
     ```

     Boundary: real `bun run-site-capture.ts` process starts. Before/after
     state: 8/1 → 2/1. Failure caught: any real-capture case still spawning
     privately. Size: ~2 min after. Rerun trigger: the file changes.
2. Every judgment holds; both widths (360, 1440) still captured.
   - Proof a: `suite-after` passes 8/8 with 131 expect() calls (baseline 8/8,
     131 — count must be identical).
   - Proof b (widths, one-off observation): run the CLI once against the
     fixture and read the manifest's capture widths:

     ```sh
     akrogon run-check --name 'manifest-widths' -- bash -c '
       d=$(mktemp -d)
       printf %s "{\"inputs\":{\"dist_root\":\"$PWD/.claude/skills/test-verify/kit/fixtures/storefront-capture/dist\",\"project_path\":\"$PWD/.claude/skills/test-verify/kit/fixtures/storefront-capture/project\"},\"outputs\":{}}" > "$d/handoff.json"
       bun .claude/skills/test-verify/scripts/run-site-capture.ts --handoff "$d/handoff.json" --out "$d/out"
       grep -o "\"width\":[0-9]*" "$d/out/capture-manifest.json" | sort -u
       rm -rf "$d"'
     ```

     Expect `width:360` and `width:1440`. Boundary: real CLI output on the
     committed fixture. Size: ~50 s. Rerun trigger: capture code changes.
3. Scroll-0 compares shared default vs shared `--no-card-measure`.
   - Proof: the `scroll-0 evidence is identical` case passes in `suite-after`,
     and D3's two distinct roots make a self-compare impossible. Its own
     `expect(runA.status)` / `expect(runB.status)` lines stay.
4. No case writes a shared output; shared root removed on success and failure.
   - Proof a (success): after `suite-after`, `find "${TMPDIR:-/tmp}"
     -maxdepth 1 -name 'storefront-*'` prints nothing.
   - Proof b (failure): run criterion 5's break demo under `run-check`, then
     the same `find` prints nothing — `afterAll` ran despite failures.
   - Reading cases call only `measured`/`manifest` (readFileSync readers); no
     case writes into the shared roots — verified by diff review of U1.
5. Broken shared default turns every reader red with stderr; broken no-card
   turns scroll-0 red.
   - Proof a: temporary edit `dist_root: "/nonexistent"` in `runCapture`,
     run `akrogon run-check --name 'break-default' -- bun test
     ./.claude/skills/test-verify/test/storefront-evidence.test.ts` — expect 7
     red (all six default readers plus scroll-0 run A) with the capture's
     stderr shown per case; stub green. Revert, recorded in the report.
   - Proof b: temporary edit making only the `sharedNoCard` run's handoff
     point at a missing dist root (edit the `writeHandoff` inputs inside
     `runCapture` conditionally on `extraArgs`, or equivalently edit the
     getter to pass a bad root), `akrogon run-check --name 'break-no-card'` —
     expect only scroll-0 red with stderr. Revert, recorded in the report.
   - Size: ~2 min each. Rerun trigger: sharing mechanics change.
6. Wall time before and after recorded, no cap.
   - Proof: `suite-before` wall 392 s (this host, plan-time run) and
     `suite-after` `wall_seconds` line, both cited in the report.

## Credentials

None. `env_names` is empty; the suite clears `SITE_REVIEW_CAPTURE_STUB`
in-process. `akrogon status` shows no `Missing:` entries.

## Risks

- R1 — A shared-root leak if `afterAll` is skipped on a hard crash.
  `mkdtempSync` names are unique and `TMPDIR` is per-run under this harness;
  acceptable, matches today's `withRoot` exposure.
- R2 — The break demos must be reverted before finishing; the report cites
  both red runs and `git diff` cleanliness confirms revert.
- R3 — Memoized results keep the whole `{status, stdout, stderr, outDir}`
  object alive for the file's lifetime; trivial size, no action.
