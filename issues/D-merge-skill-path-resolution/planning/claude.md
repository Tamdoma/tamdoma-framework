# Position

This is a genuine framework defect and worth fixing exactly as the seed frames it: the failure is a *discipline* gap, not a one-line bug in one skill. The skill-script layer has fully opted out of the framework's single normalization surface — 50 script files touch the filesystem and not one imports the shared resolver. The surfaced crash in `content-quality-core.ts` is the first place that disconnect met a real orchestrator-emitted handoff.

The one thing I want the planning phase to internalize before implementation: **"route through the shared resolver" is not a literal one-call fix.** `resolveInRepo()` in `paths.ts` only joins the repo root with its segments — it does not strip the leading slash. The normalization that makes the leading-slash convention work (`/.spec/...`, `/.claude/...`) lives at the call sites (`repoRelativePath`, `matchesContentPath`, and the inline `value.replace(/^\//, '')` in the handoff validator). So the deliverable is a shared surface that exposes the *normalization*, and skill scripts must call it. The canonical leading-slash convention is the framework's authored form for handoff and deliverable placement (`.claude/docs/architecture.md`), and every consumer is expected to normalize it before resolving — the skill layer simply never did.

The correctness crux is Fork B, and it is sharper than the seed states. `/.spec/...` is simultaneously the documented repo-relative form and a syntactically-valid POSIX absolute path. The hook layer survives an unconditional strip-and-re-root only because `validate-handoff-schema.ts` runs a path-security gate first that rejects genuine absolute paths (`.claude/docs/validation.md`). The skill worker runs no such gate on `content_root`, and its existing fixtures deliberately pass genuine absolute temp paths (`join(fixtureRoot, ...)`). A blind strip-and-re-root would fix the reported crash and silently break every existing fixture on POSIX. That would violate the "preserve existing behavior aside from path resolution" constraint. So the fix must be *canonical-form-aware*, not a copy of the hook's inline strip.

# Recommended Direction

1. **Fork A — Add a canonical-form-aware entry to `paths.ts` and import it from the skill layer (A3).** Make `paths.ts` the single home for the normalization, because that is where the framework already centralizes repo-relative resolution (`.claude/docs/architecture.md`) and re-homing it elsewhere would create the second copy the seed explicitly condemns. Add one function whose contract is "repo-relative-or-absolute input → absolute on-disk path," composing the existing `repoRelativePath` strip with `resolveInRepo`. Skill scripts import it by relative path — already proven feasible, since worker scripts import `../../_shared/libraries/...` today and run as standalone Bun entry points (`.claude/workflow/skill-shape-contract.md`). I accept that this couples the skill layer to `hooks/infrastructure/`, which is a new dependency direction; I weigh "one normalization surface" above "zero hook↔skill imports" because the seed's broken contract *is* the single-surface intent.

2. **Fork B — Scoped, canonical-marker normalization.** Normalize only when the input is in repo-relative shape: a leading-slash or bare path whose first segment is a known repo-root marker (`.spec`, `.claude`), or a path that begins with the resolved repo root. Genuine absolute paths and already-resolved fixture paths pass through untouched. This is the only semantics that fixes the crash *and* keeps the absolute-temp-path fixtures green.

3. **Fork C — Predicate-scoped audit.** Define the offender as "a script that takes a repo-relative path *field* (from a handoff or equivalent boundary input) and feeds it to the filesystem without normalization." Enumerate against that predicate, not the raw 236-call count. Record both converted offenders and inspected-and-cleared scripts so the sweep is auditable rather than a silent top-N.

4. **Fork D — Extend `test/run-fixtures.ts`.** The harness already spawns the worker as a real Bun process against a written handoff JSON (`Bun.spawnSync([...])`). Add one fixture there that writes a handoff with a synthetic canonical `content_root` (`/.spec/workspaces/<name>/deliverables/writing/pages/<project>`) and asserts the worker completes. Reusing the existing surface beats a parallel test file and matches how the skill's contract is already exercised.

# Risks

- **Silent fixture breakage (high).** A normalizer that is even slightly too eager re-roots a POSIX absolute temp path and turns every existing fixture red — or worse, green-but-wrong. Mitigation: the canonical-marker scoping in Fork B, plus an explicit unit case per input form on both separators.
- **Audit balloon or audit theater (medium).** Without the Fork C predicate, the audit either drowns in 50 false positives or quietly samples a few and claims coverage. Mitigation: write the predicate down first; record cleared scripts.
- **Layer-coupling regression (medium).** Importing `paths.ts` into skill scripts introduces a hook↔skill dependency that could drag hook-only assumptions (env walk-up, caching) into worker runtime. Mitigation: the imported function must be pure path math with no orchestrator-state reads; verify it does not transitively pull `activeWorkspace()` state-file reads into a worker that has no workspace selected.
- **Convention drift if the second copy sneaks in (medium).** If implementation re-implements the strip in `_shared` "to avoid the coupling," the DRY violation the seed condemns is reproduced. Mitigation: acceptance criterion "normalization logic lives in exactly one place."
- **Over-reach into content-rule calibration (low).** The same file neighbors the separately-seeded calibration defects; a wandering diff could entangle them. Mitigation: scope guard in the brief.

# Simpler Alternative

If the hook↔skill coupling proves objectionable in rebuttal, the minimal alternative is: keep the normalizer in `paths.ts`, but have skill scripts import only the two existing primitives already there (`repoRelativePath` + `resolveInRepo`) and compose them at the one skill call site, with the canonical-marker guard applied locally. This still avoids a second copy of the *strip* logic (it reuses `repoRelativePath`), but it does spread the *composition* across call sites. I prefer the single entry function (A3) because it gives the audit a single import to grep for; the composition-only variant is the fallback if reviewers reject adding surface to `paths.ts`.

A genuinely smaller-but-wrong option — patch only `content-quality-core.ts` and skip the audit — is explicitly rejected: it leaves the discipline gap and the next sibling worker crashes the same way. The seed's whole point is that this is cross-skill.

# Checklist

- [ ] Confirm `resolveInRepo` does not strip leading slashes and that `repoRelativePath` is the existing strip primitive (grounding for the one-call-fix correction).
- [ ] Add the canonical-form-aware resolver to `paths.ts` with the four input-form contract (canonical leading-slash, bare repo-relative, genuine absolute, fixture absolute temp).
- [ ] Unit-test each input form on both `/` and `\` separators.
- [ ] Verify the new function is pure path math — no `activeWorkspace()`/state-file read pulled into worker runtime.
- [ ] Convert `resolveContentRoot` to call it before `existsSync`/`statSync`.
- [ ] Re-run existing `test/run-fixtures.ts` — all absolute-temp-path cases still pass.
- [ ] Write the Fork C offender predicate; enumerate and convert offenders; record cleared scripts.
- [ ] Add the canonical-handoff end-to-end fixture to `run-fixtures.ts`; confirm it would have failed pre-fix.
- [ ] `bun run hooks:typecheck` and `bun run hooks:verify` clean.
- [ ] Confirm no second copy of the normalization logic exists.

## Rebuttal Addendum

Pending Codex's independent planning position.

## Addendum Log

- Initial independent planning position written from `planning/plan.md` and live framework surfaces (`paths.ts`, `validate-handoff-schema.ts`, `content-quality-core.ts`, `test/run-fixtures.ts`, `architecture.md`, `skill-shape-contract.md`). Did not read `planning/codex.md` (pending).
