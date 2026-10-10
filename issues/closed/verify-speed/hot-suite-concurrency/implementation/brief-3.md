# Brief-3: decision run + conditional rest split (U3, wave 2)

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/hot-suite-concurrency-u3` (detached at the leaf HEAD after U1+U2 land; starts only when A spawns it).

Executed inline by A after delegation failed (see report.md); retained as the wave-2 contract.

## 1. Goal

Run one full `framework:verify` on the U1+U2 head; split rest into two measured halves iff rest is the longest lane. Plan decisions: D7 (split iff rest longest, by measured halves), D8 (rest-a/rest-b lanes + alias-test extension when split), D10 (decision run doubles as the C5 record iff no split and heads identical), D11 (surgical checksums).

## 2. Numbered acceptance criteria

- AC1: Decision run artifacts: raw log, start/end epoch sidecars, exit status sidecar captured immediately after the foreground invocation, host load + agent-proc count at start/end, sorted per-script times — all in verify-lanes format (`../verify-lanes/implementation/` is the template).
- AC2: The split decision is stated with the five lane times: split iff `framework:verify:rest` wall exceeds every heavy lane.
- AC3 (only if split): `framework:verify:core` is six parallel lanes; `framework:verify:rest-a`/`rest-b` are sequential no-exit-on-error measured halves; emdash-kit install/unit + e2e stay in one lane in order; no two lanes write the same fixed path (re-audit across both rest lanes); every core script still reached once.
- AC4 (only if split): `verify-aliases.test.ts` lane-union/each-once/heavies-direct and emdash tests cover the split shape and pass; `checksums.json` carries fresh hashes for touched test entries only.
- AC5: If no split, no repo file changes; the decision run is handed to U4 as the C5 record.

## 3. Read-first list

- `package.json` (landed core/rest bodies in this worktree)
- `.claude/hooks/tests/verify-aliases.test.ts` (lane/emdash tests, `directTokens`, `reachableScriptNames`)
- `../verify-lanes/implementation/report.md` + `per-script-times.md` + `overlap.md` (format + method templates)
- `implementation/roots.md` in this leaf (render-lane fixed roots, already audited)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- Pattern to copy: verify-lanes U2 derivation (programmatic member split, set-arithmetic proof pasted). Open the docs index only for a gap in this list.

## 4. Change list and needed interfaces

- Decision artifacts: untracked `u3-artifacts/` (log, epochs, status, load notes, per-script times, overlap re-audit if split). A moves them into the leaf.
- If split: `package.json` (core + rest-a/rest-b lines only), `.claude/hooks/tests/verify-aliases.test.ts` (extend lane/emdash tests to six lanes), `.claude/hooks/checksums.json` (surgical entries via exported `generateChecksum` only).
- Split derivation: rank rest members by the decision run's per-script times; cut into two contiguous halves by cumulative time (keep emdash pair together — move the cut, never split them); verify `set(a)|set(b) == set(rest)`, disjoint, order preserved within each half.
- Owned paths: `package.json` + alias test + checksums + `u3-artifacts/`. Shared test resource: none (its full run is the timing instrument). Lands first: U1, U2.

## 5. Do-not, reasons and exceptions

- Do not commit anything when the decision is no-split: the deliverable is run evidence, not code. Exception: none.
- Do not touch `framework:verify` or `framework:verify:fast`: the split is inside core only. Exception: none.
- Do not split the emdash pair across lanes or reorder install→unit→e2e: the alias test pins it. Exception: none.
- Do not full-regenerate `checksums.json`: surgical entries only. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface. Exception: a revised brief from A authorizing that change.
- Restated: no-split means no commits so the lane head is the record head; fast/verify stay byte-identical so neighboring guards hold; emdash stays whole so ordering holds; scope changes come back as mismatches unless A revises this brief.

## 6. Ordered steps

1. Run the decision `framework:verify` with epoch/status/load sidecars (AC1).
2. Extract lane times + per-script ranking; state the decision (AC2).
3. If split: derive halves programmatically with pasted set proof; write the three script bodies (AC3).
4. If split: extend the alias tests; run them red-then-green if shape changed first (AC4).
5. If split: re-audit fixed writes across both rest lanes (AC3).
6. Run the section 7 command; commit per section 8 (AC4/AC5).

Advisory size: about 3 files plus the run, under 12 turns; work clearly beyond it returns a mismatch with evidence, not a hard cutoff.

## 7. Commands

Run from the worktree root with the base exported:

```sh
export AKROGON_BASE=c5cf3bf4700ce5a7d41ab91b3c61ae7d2b35918c
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile' && sh -c ': "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify'
```

The decision run is `bun run framework:verify` (~12-15 min; wait on its exit, never sleep-then-read). Alias-test runs use `bun test --isolate ./.claude/hooks/tests/verify-aliases.test.ts`.

## 8. Done-when, evidence and report

Done when AC1-AC2 plus AC3-AC4 (if split) or AC5 (if not) hold, section 7 is green, and the split (if any) is one commit:

```
feat(verify): split framework:verify:rest into measured halves
```

plus a `Test-Change:` trailer for the alias test file. No co-author line. The report links C4 to the split proof or the no-split decision with lane times.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
