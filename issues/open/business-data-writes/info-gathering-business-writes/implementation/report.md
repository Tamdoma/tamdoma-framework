# Implementation report: info-gathering-business-writes

Base: `50a0f06451ff1bd911997083dea288ed24b83bce`
Head: `e9aac949fc9e6b13154d72f345c590e607632b59`
Mode: delegated, 3 sequential waves (U1, U2, U3) plus A repairs. All worker
worktrees removed before proof.

## Changed files and reasons

- `.claude/hooks/validation/business-write-gate.ts` (new): shared D1 predicate.
  `resolveBusinessRealPath` (D8 path rule), `resolveBusinessPhasePermission`
  (D2/D3 name-matched phase), `decideBusinessWrite` for Write/Edit (D4) and Bash
  ops (D6/D7). D9 messages, D5 from-client denial.
- `.claude/hooks/validation/validate-orchestrator-work.ts`: business check rewired
  to the predicate; accepts `Edit`, target existence, proposed content (D4, D10).
- `.claude/hooks/index.ts`: passes real operation, existence, content (D4).
- `.claude/hooks/validation/classify-spec-bash-mutation.ts`: per-segment business
  gating; literal `cp` per-destination judgment, `mkdir -p` allowlist, new `rm` /
  `mv`-source targets, `exec`/`time` unwrap (A), recursive-branch null fix (A);
  `user-phase-write` / `extension-selection-invalid` codes (D6, D7, D9).
- `.claude/hooks/tests/user-phase-gate.test.ts`: Write/Edit matrix, name-not-index
  (second blueprint + extension-shifted index), fall-through regression (A).
- `.claude/hooks/tests/validate-orchestrator-work.test.ts`: mini-blueprint matrix.
- `.claude/hooks/tests/classify-spec-bash-mutation.test.ts`: Bash matrix incl.
  byte-identical `cp`, wrapper and null-target regressions (A).
- `.claude/hooks/tests/declared-output-window.test.ts` (A): consumer updates —
  denial-precedes-windows fixture moved to `deployment-intake`, Edit-lane source
  assertion updated to the new call shape.
- `.claude/hooks/tests/business-write-process.test.ts` (new): C4 wiring proof.
- `.claude/hooks/checksums.json` (A): surgical entries for the 9 touched files.

No doc edits: plan checklist 12 holds, no doc describes the old matrix.

## Real bug fixes (before/after)

- B1 `exec`/`time`-wrapped business writes bypassed the gate (`exec cp`, `time rm`
  allowed outside info-gathering). Before: new wrapper tests fail on the U2 tree.
  After: deny with `user-phase-write`; `time cp` still allows in info-gathering.
  Tests: `classify-spec-bash-mutation.test.ts` "wrappers cannot bypass".
- B2 `cp -r /tmp/a /tmp/b > business/log` crashed the classifier (null passed as
  filePath). Before: new test errors on the U2 tree. After: denies cleanly.
  Tests: same file, "non-business dests ... without throwing".
- B3 `..` in any path was `rejected`, so the business gate answered non-business
  cases (e.g. `.spec/workspaces/.../orchestrator/../foo.md` via Bash got
  `user-phase-write` instead of `spec-bash-write-blocked`). Before: selftest
  `write-lane-reachability.test.ts` "shares protected-core decisions" fails.
  After: rejection applies only to business-claiming spellings; others fall
  through. Tests: that selftest case plus `user-phase-gate.test.ts` "fall through".

## Commands run with results

- C1: `bun test ./.claude/hooks/tests/user-phase-gate.test.ts` → 22 pass.
  `bun test ./.claude/hooks/tests/validate-orchestrator-work.test.ts` → 2 pass.
- C2/C3: `bun test ./.claude/hooks/tests/classify-spec-bash-mutation.test.ts` →
  21 pass, 426 expects.
- C4: `bun test ./.claude/hooks/tests/business-write-process.test.ts` → 6 pass,
  50 expects.
- Consumer: `bun test ./.claude/hooks/tests/declared-output-window.test.ts` →
  30 pass.
- C5: `bun run hooks:selftest` → 2044 pass, 0 fail, 131 files. Wall: 1m31s.
  `bun run hooks:parity` → 17 pass. Wall: ~1s.
- `bun run contracts:verify` → ok (pre-existing backlink-portfolio warnings only).
- `bun run hooks:typecheck` → clean.
- Changed-tests after each pick: parity + contracts green (U1, U2, A repairs, U3).

Worker evidence (uncommitted logs, worktrees since removed): U1 red/green logs and
diff log, U2 `u2-test-green.log` / `u2-parity-contracts.log`, U3 `u3-process-test.log`
/ `u3-parity.log` / `u3-contracts.log` / `u3-typecheck.log`. Wave commits:
U1 `454a632d5`, U2 `194358e3e`, U3 `8244fcfbb`; A commits `2cac1eedf`,
`4ca89d766`, `b1842d5b6`, `e9aac949f`.

## Known limitations

- Realpath checks are point-in-time (plan's open limitation); a check-to-use race
  is out of scope.
- `touch`, `ln`, `install` and other file-creating commands outside the brief's
  closed list (cp, mkdir, mv, rm, tee, redirection) are not gated; the classifier
  only models known mutation commands. Noted for review, not a criterion gap.
- `sudo` and other runner-wrapped writes are not unwrapped (pre-existing
  classifier-wide limitation); `exec`/`time`/`command`/`env` are.
- Hook blocks emit on stderr with exit 2 per hook-logger; process tests assert
  combined output for code, phase name and window message.
- Plan read-first listed deployment-intake 26 as 27 (seo-audit-offer 44 as 45);
  tests assert resolved names, indices follow the live tree.

## Unverified criteria

None. C1-C5 each link to a green suite above.
