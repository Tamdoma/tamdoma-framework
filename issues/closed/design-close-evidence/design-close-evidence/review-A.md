# Review A — design-close-evidence

Base: `513133c1e` (origin/main). Reviewed head: `8af27f007` (6 commits). Diff: 7 files, +765/−120.

## Verification evidence (from implementation/report.md, all `akrogon run-check` logs under implementation/)

- `check design-prep-rebased: 0` — 67 pass on `8af27f007`, covers C1–C4 plus pruning (C5).
- `check c1…: 0`, `check c2…: 0`, `check c3…: 0`, `check c4…: 0` on `e6e86b46e` (pre-rebase head).
- `check hooks-batch-rebased: 0` — 355 pass on `8af27f007`.
- `check homepage-design-suite: 0` — 243 pass.
- `check hooks-typecheck: 0`; `check u2-spine: 0` (lazy-view repair).
- `akrogon verify` receipt: `verify leaf 8af27f007…: green`.
- Plan red→green honored: all four criterion tests committed red-first (`189bf0a26`), red evidence recorded in plan.md, green after product commits.

## Judgment against plan/design/brief

- D1/D7: `WorkIdentity` seven optional fields written in `workIdentityFor`; replacement literal carries `work_identity`; `preserveAttemptRecord` already copies it into `AttemptRecord` — verified at hook-state-tracking.ts `preserveAttemptRecord`.
- D2: `sameIdentity` compares the seven ownership fields only — correct per plan; a pre-change attempt still matches a post-change retry.
- D3: `viewFor` (wi.new-shape → file → null) + `viewOf` lazy derivation; all close readers consume the view; `checkGateRule` keeps gate-only file reads with a `handoff_id`-naming degradation; `originUnitIds`/`triageRefusals` resolve through state first, file fallback kept; `handoffPhase` untouched.
- D4: `unresolvableTiedRecords` implements both tie legs (wi.phase+phase_entered_at; record.skill+opened_at) and the `enter-blueprint.ts` named refusal placed before the manifest rule (not masked by "matches no admitted record" — C4 asserts it).
- D5: first site round writes `inventory_generation: 1` with emitted + deferred owed sites (blocked excluded); equal set writes nothing; growth via stage/transferInventory/rename — matches batch-lane reconcile.
- D6: display-copy `manifest_path` dropped; no consumer reads it (verified `isUnitDispatch` requires it; display-copy contract reads site inputs only).
- D8: header comment updated; SKILL.md step 7 unchanged — verified `enter-blueprint.ts` flags (`--bind <k=v>`, `--at <phase>`) exist and the named recovery command is real.
- Tests: red-first ordering kept; the only test edit mid-pass (`3ac43fd90` seed fix) is A's own planned test corrected against real output, trailer present; no existing expectation changed.
- Proof-command fit: criterion commands match plan (`./` prefix added for bun's path filter — mechanical, equivalent).
- Docs: no `AREA.md` in diff; `parallel.md` close wording still accurate; `docs/reference-index.md` untouched, no new files.
- Report's recorded order-sensitive failure (phase-advance files before declared-output-window) verified pre-existing: same head passes in the other order; not caused by this diff.
- Grants: none configured; count consistent (three pi workers, no paid ops).

## Findings

### Nits

- **N1 — `--bind` join emits one malformed argument for multi-binding blueprints.** `unresolvableTiedRecords` writes `--bind k1=v1,k2=v2` (advance-phase.ts ~L943), but `enter-blueprint.ts` parses one `key=value` per `--bind`, so `network_id` would bind to the whole comma string and extra keys drop. Every in-repo blueprint declares exactly one binding (`bindings: [network_id]`, `bindings: [offer_slug]`), so the emitted command is correct today on every reachable path. Deferred: no multi-binding blueprint exists; promotion = a blueprint with ≥2 bindings or a test asserting the emitted arg shape.
- **N2 — final-phase refusal names `--at completed`.** `advancement.to` is `'completed'` when the close ends the blueprint; `enter-blueprint.ts --at` only accepts declared entry phases, so a tied unresolvable record on the last phase's close produces a non-executable command (the refusal still names the record and the recovery path per criterion 4). Deferred: no terminal-phase leaf has hit it; promotion = a done-criterion covering a terminal close or a blueprint in that state.
- **N3 — dead view fields.** `HandoffView.manifest_resolved`, `.route`, `.worker_skill`, `.resolvable` are populated but unread (`resolvable` is constant true); `view.skill` already carries the worker skill. They mirror the plan's named field list, so kept as plan conformity; promotion = drop or wire when a reader needs them.

### Fixes

None.

## Verdict

`nits` — diff matches the plan's decisions and all four reproduced defects plus the folder property are proven green on the reviewed head; the two refusal-format edges have no consequence on any reachable path today.
