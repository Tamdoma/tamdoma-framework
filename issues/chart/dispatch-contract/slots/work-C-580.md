# Work C — verify #580 at HEAD + history binding

Chart: dispatch-contract, slot C. Issue: Tamdoma/tamdoma-framework#580.
Verified at HEAD: aeb0b7f825 on /home/ivan/Work/infra/tamdoma/framework.
Rules kept: no other slots' map files, no .env/token reads, consumer repo read-only.

## Verdict

#580 core claim: **True**. Held files have no automated commit path. The reporter's
secondary claim ("nothing announces them at phase completion") is also true: the only
announcement is per-hold stderr lines at commit time.

## Mechanism (verified, file+function)

1. Admission: `openDeclaredOutputAuthority` (.claude/hooks/pretool/declared-output-window.ts:41)
   captures `captureStepBaseline(handoff)` (step-baseline.ts:260) — git status -uall under
   literal declared roots, non-clean entries only — then `openDeclaredOutputWindow`
   (hook-state-tracking.ts:261) stores it on `record.baseline` inside `mutateHookStateStrict`.
2. Overlap stamping: `stampOverlapRoots` (hook-state-tracking.ts:384-397) runs inside the
   admission mutation. For every other uncompleted record it computes
   `intersectRoots(newRoots, recordDeclaredRoots(other))` (step-baseline.ts:130, keeps the
   deeper root of equal/ancestor/descendant pairs) and `appendUnique`'s it onto BOTH records'
   `overlap_roots`. Nothing ever removes entries (appendUnique:368; no delete/clear path
   exists — grep for overlap_roots writers confirms two lines, both appendUnique).
3. Freeze: `freezeStepOutputs(windowKey)` (step-commit.ts:251) at verified completion
   (called from `commitVerifiedStepOutputs`, skill-completion.ts:477). Re-runs git status
   under baseline roots, `classifyFrozen` (step-baseline.ts:310): absent-from-baseline →
   'commit'; baseline entry with changed bytes → 'hold: changed since baseline: <status>';
   unmoved baseline entries dropped. Then inside the mutation
   `rec.frozen = applyOverlapHolds(merged, rec.overlap_roots)` (step-commit.ts:296,
   step-baseline.ts:338-347): EVERY candidate under an overlap root becomes
   'hold: overlapping dispatch', including 'commit'-classified entries and retry-transfer
   'commit' entries. Idempotent: returns early once `frozen` is set.
4. Commit: `commitStepOutputs` (step-commit.ts:366) treats `state:'hold'` entries as
   skips — pushHold → never staged, never committed, printed to stderr only
   (`printHolds`, step-commit.ts:337-345: `[step-commit] <key> held: <reason> — <path>`).
   'held' outcome never marks `step_commits` (tryMarkStepCommitted runs only after a
   zero-holds commit). It NEVER throws; callers wrap it fail-open anyway
   (skill-completion.ts:793/832, advance-phase.ts:991-1001, hook-state-checkpoint.ts:517-529).
5. Phase close: advance-phase.ts:934-941 and hook-state-checkpoint.ts:467-529 both rebuild
   candidacy via `commitSourcesFor(record)` → the record's SAME `frozen` list → hold
   entries re-hold with the same reason. Phase-close commit cannot release anything.

## Is there ANY release path?

No. Exhaustive:

- Same-commitKey retry: same frozen list → same 'hold' state → re-holds (test C5 pins
  'commit'-state drift retry commits only when the FILE was 'commit'-classified; overlap
  holds are not).
- Overlap end: nothing clears `overlap_roots` when the other record completes, expires,
  or is deleted (C4 test explicitly pins "hold ... including after it is gone").
- Re-admission: `overlap_roots` only grows (appendUnique; review-A N1 documents it).
- New dispatch candidacy: a held file left unmoved is a baseline 'untracked' entry for any
  later dispatch and is DROPPED at freeze (unmoved baseline entries are not candidates);
  if a later dispatch rewrites it, it holds 'changed since baseline: untracked'. Once a
  file is held and left unmoved, step-commit can never commit it — a structural dead end.
  Only escape: a deletion (sha256:null candidate) or a verified retry's
  `resolveRetryTransfers` transfer — and `applyOverlapHolds` re-holds even transfer
  'commit' entries under overlap_roots.
- Session end / blueprint end: no SessionEnd hook exists; no finalizer, sweeper, or
  announcement pass touches held files. After the record is pruned
  (`pruneSkillDispatches`, TTL 1 h post-completion; blueprint records deleted at
  phase advance via `deleteBlueprintPhaseRecords`) or preserved into `attempt_records`
  (which drops `frozen`/`overlap_roots` — preserveAttemptRecord copies neither),
  no record of the hold survives except the stderr lines already printed.

## Where overlap state lives

Persisted, not in-memory: `record.overlap_roots` + `record.frozen` on
`skill_dispatches` in `.spec/orchestrator/.hook-state.json` (hook-state-core.ts:490,
getStatePath:700). Lifetime = dispatch record lifetime. Per-record, not per-file; the worktree
file itself carries nothing.

## overlapRoots computation

`intersectRoots` on the two records' DECLARED roots (work.items output_path/path,
else outputs.deliverable_dir — resolveStepOutputs, step-baseline.ts:57). For the reported
holds to fire, each site's handoff must have declared a root covering the shared
09-network/ files (e.g. shared files as work-item output_path, or a deliverable_dir at
the network root) while ≥2 uncompleted records coexisted (parallel per-site admissions;
sequential completion would not stamp). Site-local 08-domain/ and 05-design-system/
templates CANNOT be explained by file-level 'overlapping dispatch' holds unless the
declared root was the network parent — reporter's printed holds name only 09-network/
paths. Remaining explanations: (a) 'changed since baseline: untracked' holds — the skill's
per-site doc resumes into an existing 08-domain/, so a re-admitted attempt edits a dir that
was untracked at ITS baseline; (b) the paths were never declared outputs → never freeze
candidates → never committed by design (resolveStepOutputs). Indeterminable: handoffs
absent from the consumer clone (below).

## Consumer repo state (read-only, reported as found)

Path: /home/ivan/Work/personal/MDConsultingNY/Soris Pain Vascular Institute.
- `git status -sb`: `## main...origin/main [behind 293]`; 810 modified files, ZERO
  untracked entries (`git status --porcelain -uall | grep -c '??'` = 0).
- `seo/satellite-network/soris-tinley-park-2026-q4/` does NOT exist in the worktree, on
  local main, or on origin/main (`git ls-tree -r origin/main --name-only | grep tinley`
  finds only .spec/shared/business/locations/tinley-park/*.md). No `09-network` paths
  anywhere on origin/main.
- No handoffs matching `domain-purchase-site-*`: only
  .spec/workspaces/website/orchestrator/handoffs/arch-create-ia-2026-04-21.json exists.
- `git log --oneline -5 -- <network path>`: empty (never committed).
- Satellite-network INFRASTRUCTURE exists on origin/main (commit 520713f, merged via
  tamdomasource merge 00d64be): blueprint, per-site-template dirs incl. 08-domain/ and
  05-design-system/ .gitkeeps, dev-cf-domain-purchase skill (b60677d).
- Reflog: clone at HEAD@{1}, one local commit at HEAD@{0}. This clone postdates the
  reported run (2026-11-07); the run's outputs were never pushed/committed — consistent
  with #580's complaint — and the handoffs/evidence are simply absent here.
- Runbook says per-site-domain-purchase is "sequential default ordering unless a
  concurrency-safe account plan is present" — yet reporter saw overlap holds on all 10,
  meaning either non-sequential admission or records coexisting via parallel dispatch.

## Tests pinning this behavior

.claude/hooks/tests/step-commit-baseline.test.ts:
- C4 (:446): files under roots intersecting another OPEN dispatch hold "including after
  it is gone" — pins permanent post-overlap hold.
- C5 (:483): 'held' is a distinct outcome, prints reason+paths, never marks the key; retry
  commits only 'commit'-classified entries after drift restore.
- C1/C2 (:235/:269): baseline-foreign files never commit; edited pre-existing files hold
  'changed since baseline'.
- C3a/C3b/C3c: checkpoint approve, advance close, and SKIP all commit only the frozen
  list and re-hold its holds.
- C6/C6b: missing/failed baseline holds every candidate; no fallback scan.
.claude/hooks/tests/hook-runtime-overhead.test.ts:78: commitStepOutputs must run inside
the fail-open helper in skill-completion.

## Binding prior decisions

- issues/chart/phase-lifecycle/forks/step-commit-ownership.md, Taken 2026-10-12 (operator
  "1a, 2a"):
  1a — baseline at admission, freeze at verified completion, all callers commit only the
  frozen list; "overlap with another registered dispatch on intersecting roots is recorded
  across the whole admission-to-completion interval ... and the overlapping files hold";
  accepted limit: unregistered writers unattributed.
  2a — "a hold skips only the affected files' commit, prints the reason and paths ... does
  not consume the commit key, and is a result distinct from disabled, duplicate,
  nothing-changed and git failure. Phase progression is unchanged. Never commit unproven
  files with a warning."
  B F1 (adopted finding): overlap evidence must be retained across the whole window —
  this is WHY stamping is permanent, not per-completion.
- issues/closed/phase-lifecycle/step-commit-ownership/step-commit-baseline/plan.md D3
  (overlap stamped at admission, retained), D6 (held commits proven remainder, key marked
  only after fully clean commit), D7 (phase close unions completed records' frozen lists —
  same list, no rescan).
- review-A.md N1 DEFERRED, now triggered by #580: "overlap_roots never shrinks ... a
  re-dispatch with narrower roots keeps stale intersection evidence and over-holds.
  Deferred: consequence is a conservative hold, not a wrong commit. Promotes when a real
  walk shows a permanently held file after re-admission narrowed roots." #580 is that real
  walk.
- issues/chart/dispatch-records/forks/retry-ownership.md: retry ownership transfers
  exist only for blocked predecessors; "unrelated holds are not suppressed".
- git log step-baseline.ts: 60ab5deda0 (baseline+overlap+freeze), 4cefb6bd76 (freeze at
  completion, rewire callers), 075c21d8c4 (retry ownership). step-commit.ts adds
  a050863d75 (retry fix), d1e37af974 (stdout discipline), 09afb4a9ff (empty-roots fix),
  7dd3f64e05 (disposition gate), a683d93acf (core module).

## Why hold instead of commit (original purpose)

Concurrent registered dispatches on intersecting roots can't attribute a shared file to
one writer: committing it under dispatch A risks crediting B's bytes and, worse, absorbing
B's half-finished state into A's commit ("B prefers holding the commit over absorbing a
directory"). The hold is a conservative non-attribution, designed to survive the whole
admission→completion interval because output windows vanish on close. It was designed
for overlapping-in-time dispatches; nothing was designed for "the overlap ended, now
commit it" — that branch was never built.

## Forks / risks

- O1 commit-last-writer-at-phase-close: phase-close commit re-classifies held files
  (fresh diff vs HEAD, last completed record wins). Breaks 1a's "commit only that frozen
  list" + D5's "never fall back to scanning roots"; reintroduces wrong-owner absorption —
  the exact failure the hold prevents — but now silently, after both writers are gone and
  cannot be cross-checked. Cheapest to say, most dangerous to own.
- O2 announce-only at phase completion: emit a persistent record (triage problem /
  stderr summary at advance) naming held files. Doesn't commit spend records; matches
  the report's weaker "or the operator is told" clause. Zero wrong-commit risk; leaves the
  dead-end intact.
- O3 release-on-overlap-end: when the last overlapping record for a root completes, the
  surviving record's frozen holds under that root downgrade to 'commit' if the file is
  still unmoved since freeze (hash check already exists via content-drift). Restores the
  hold to a deferral instead of a dead end; keeps "never commit unproven" because the
  file is then attributable again (sole surviving writer). Requires re-freeze or a second
  classification pass at record close — the moving part is freeze idempotency.
- R1: any release must respect D6 — a released commit that still has other holds must not
  mark the commit key.
- R2: holds pinned by tests C4/C5 are the safety spine; the fix point is AFTER overlap
  ends, not the hold itself.
- R3 (evidence gap): site-local 08-domain/ and templates/ uncommitted is NOT proven to be
  the overlap path; likely 'changed since baseline: untracked' on resumed attempts or
  undeclared outputs. Any fix scoped to 'overlapping dispatch' alone may not cover them.
