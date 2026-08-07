# Position

Interview scan:
- Scope — no material fuzz. The brief's in-scope list names every file the change touches, and the four 2026-08-07 operator scope locks fix the manifest-versioning, ground-truth-surface, fingerprint-semantics, and completeness boundaries.
- Decision triggers — no material fuzz. Decision Framing's five questions are consultant design questions with operator-locked boundaries already applied to four of them; the fifth (where the check runs) is answerable from host-codebase evidence rather than operator preference.
- Acceptance criteria — no material fuzz for the operator. The criteria do contain one real asymmetry — "the claimed edit is present" is decidable for `applied_content` and is *not* decidable for `applied_design` — but that is an engineering consequence of the existing manifest contract, not an operator preference. It is carried explicitly into `# Recommended Direction` and `# Risks` for synthesis to settle rather than fired as a question.
- Non-goals — no material fuzz. The 2026-08-07 lock makes completeness ("the edit reached every surface it should have") an explicit non-goal and a recorded residual gap.
- Risk/rollout posture — no material fuzz. The lock states the migration posture: additive optional per-entry fields, `$schema` unchanged, manifests on disk stay parseable.

The seed's diagnosis holds and the live code confirms it. `authorizeClosure` builds its `ClosureProofReference` from fields copied out of the same entry it just validated (`integrations/lens/closure-proof.ts`), so the manifest is both claim and proof. What the brief has not yet resolved, and what determines whether this issue ships an enforcement or a second unenforced promise, is that **the manifest contract offers exactly one per-entry field that is a factual claim about deliverable bytes: `applied_text`, required for `applied_content`** (`integrations/lens/closure-proof.ts`, `REQUIRED_FIELD_BY_DISPOSITION`). `applied_design` carries no payload at all. A colour, spacing, or media-swap edit has no string to look for.

That asymmetry is the load-bearing fact of this issue, and it splits the acceptance criterion "a resolve succeeds when the claimed edit is present" into two different checks with two different strengths:

- `applied_content` — the entry states the exact replacement string, so "present in the deliverable" is a literal, deterministic, non-subjective substring test. This is a true edit-content check.
- `applied_design` — nothing in the entry describes the resulting bytes. The strongest honest deterministic claim available is **"the deliverable file this entry names is byte-identical to what the producer had in hand when it wrote proof, and it is not byte-identical to what it had before the round."** That proves the edit landed *somewhere in that file* and that the proof is not stale; it does not prove the edit is the one the annotation asked for.

I take that second claim as sufficient and as the correct scope. Overstating it is how this issue was created: `apply-site-annotations.md:49` already instructs "Confirm the built routes corresponding to every applied entry contain the intended change," and that prose obligation is exactly what silently did not happen. The repair must be a check whose name matches what it actually decides.

Two further live-code facts shape placement. First, filesystem access is **not** new to the integration layer: `integrations/lens/commands/closure-proof-input.ts` already does `fs.readFile` at the command boundary and already owns the typed-error remediation mapping, while `closure-proof.ts` stays pure. Finding 8's "moving deliverable filesystem traversal into `integrations/lens/` is a real architectural change" overstates the cost — the layering that keeps parsing pure and I/O at the boundary already exists and can absorb this unchanged. Second, `parseLensAnnotation` returns `comment`, `targetType`, and `target` (`integrations/lens/shared.ts:82`) — precisely the three inputs to `annotationFingerprint` (`.claude/skills/_shared/libraries/annotation-fingerprint/index.ts`). A genuine fingerprint recomputation is therefore mechanically possible without inventing anything.

# Recommended Direction

**Enforce in `authorizeClosure`, feed it from the existing boundary loader, and make the evidence per-entry digests plus the `applied_text` literal.**

**1. Manifest contract — two additive optional per-entry fields.**

Add to `AppliedAnnotationsEntry`:

- `evidence: Array<{ path: string; sha256: string }>` — deliverable-relative paths this entry's edit landed in, each with the post-edit SHA-256 of the file's bytes.
- `previous_sha256` on each evidence element (or a sibling `previous_evidence` array) — the same file's pre-edit digest.

`$schema` stays `applied-annotations-v1` and both fields parse as optional, satisfying the operator lock. Enforcement lands in `authorizeClosure`, not the parser: an applied entry without `evidence` fails authorization with a typed error. Old manifests therefore stay parseable and stay auditable; they simply cannot authorize a new resolve. This is the only way to get "optional at parse, required for new rounds" without a schema bump, because the parser cannot know which rounds are new.

The `evidence[].path` values must be a subset of the round's `touched_files`, forward-slash, relative, and free of `..` — validated in the parser, since manifest shape is what the parser owns.

**2. Authorization — a pure evidence check with I/O at the boundary.**

Keep `closure-proof.ts` free of `node:fs`. Add there:

```ts
export function verifyClosureEvidence(
  entry: AppliedAnnotationsEntry & { disposition: AppliedClosureDisposition },
  observed: ReadonlyMap<string, string>,   // evidence path -> live sha256
  appliedAnnotationsPath: string
): void
```

and call it from `authorizeClosure`, which gains an `observed` parameter. The digest computation — resolve each `evidence[].path` under `--deliverable-dir`, reject any path escaping that root, hash the bytes — goes into `closure-proof-input.ts` beside the manifest read, which already owns exactly this kind of contextual file-read failure. This reuses the existing pure-parser / boundary-I/O split rather than adding a third layer, and it keeps `authorizeClosure` unit-testable without a filesystem.

The check, in order:

1. Every `evidence[].path` resolves inside `deliverable_dir` and reads.
2. Live digest equals `evidence[].sha256` — otherwise the proof is stale or the file was changed after verification.
3. Live digest differs from `previous_sha256` — otherwise the producer claimed an edit it never made.
4. For `applied_content` only: the entry's `applied_text` occurs literally in at least one evidence file's decoded text.

**3. Fingerprint — format-checked at parse, recomputed at resolve.**

Two tiers, both offline:

- Parser: `fingerprint` and `previous_fingerprint` must match `/^[0-9a-f]{64}$/`. This alone kills the current state where `"aa11"` passes (`.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json`).
- Resolve: add `--annotations <pull-snapshot-path>` to `resolve`, recompute `annotationFingerprint({comment, targetType, target})` from that durable snapshot, and require equality with the entry's `fingerprint`. The connector's pull leaf already produces this artifact in the same round, so this is flag plumbing, not a new dependency, and it stays offline — no extra Lens API call and no assumption about a single-annotation GET route.

This honours the operator lock exactly: `fingerprint` keeps its annotation-identity meaning and becomes actually checked; edit proof lives in the separate `evidence` field.

**4. Audit — four states, not three.**

`verify-closures` gains `deliverable_dir` (its connector leaf already declares that input, per `.claude/docs/reference-index.md:202`) and partitions into:

- `resolvedWithSubstantiatedProof` — evidence present and every check passes.
- `resolvedWithUnsubstantiatedProof` — evidence present, a check fails. This is the seed's headline category.
- `resolvedWithUnverifiableProof` — manifest entry exists but predates the evidence contract. Distinct from the above; a legacy round is not a lie.
- `resolvedWithoutSuppliedProof` — unchanged existing meaning.

Each needs its own `meaning` string, and the `applied_design` string must say plainly that it proves the named file matches the verified bytes, not that the visual change is correct.

**5. Plumbing and producers.**

- `resolve.ts` and `verify-closures.ts` gain `--deliverable-dir`; `resolve.ts` additionally gains `--annotations`.
- `connectors/resolve.md` Step 3 forwards `deliverable_dir` — closing the tension where the leaf requires the input and never passes it — plus the snapshot path, with new halt codes for the evidence failures.
- `apply-site-annotations.md` Step 4/5 and `whole-skill-mockup-refine.md` Step 8 emit `evidence` with pre- and post-edit digests. For the built-site producer the digest is over the **Astro source owner** already recorded as `base_file`, never `dist/`, matching the operator lock that deliverable source is the blocking surface.

**6. New typed error codes.**

Extend `LensClosureProofErrorCode` with `LENS_CLOSURE_EVIDENCE_MISSING`, `LENS_CLOSURE_EVIDENCE_STALE`, `LENS_CLOSURE_EVIDENCE_UNCHANGED`, and `LENS_CLOSURE_EVIDENCE_TEXT_ABSENT`. Four distinguishable failures matter here: each has a different operator remedy, and collapsing them into `LENS_CLOSURE_PROOF_MISMATCH` would make the failure unactionable.

# Risks

Severity-ordered.

1. **Digest staleness will fire on legitimate work, and will be read as a false positive.** Any touch to an evidence file between the producer's manifest append and the connector's resolve — a formatter, a second skill, an operator fixing a typo — breaks every entry naming that file. Resolve is a batch loop over N ids (`connectors/resolve.md` Step 3), so one stray edit fails the whole round. This is *correct* behaviour (the proof genuinely is stale) but it must be diagnosable in one read, hence `LENS_CLOSURE_EVIDENCE_STALE` carrying the path, the expected digest, and the observed digest. Smallest safe mitigation: distinct code plus a remediation that names re-running the producer, not re-running resolve. Verify: a test that mutates one evidence file by one byte and asserts the exact code and both digests in the message.

2. **The `applied_design` check can be mistaken for a content check.** Nothing in the code prevents a future reader from concluding that a passing resolve means the visual edit is correct. That misreading recreates this issue. Mitigation is documentary and testable: the audit `meaning` strings and the acceptance criteria in `implementation/plan.md` must state the weaker claim explicitly. Verify: assert the exact `meaning` bytes in `integrations/tests/lens-verify-closures.test.ts`, so the wording cannot silently drift.

3. **Path traversal through manifest-supplied paths.** The evidence reader opens whatever `evidence[].path` names. The manifest is producer-owned but is a file on disk, and the Bash enforcement rule (`.claude/hooks/infrastructure/enforcement/rules/integration-write-non-canonical.ts:185`) only matches the manifest *path* against the handoff, never its contents. Mitigation: reject absolute paths, `..` segments, and backslashes in the parser; after `path.resolve`, re-assert the result is prefixed by the resolved `deliverable_dir`; do not follow symlinks out of the root. Verify: fixtures for `../../etc/passwd`, `/abs/path`, and a symlink escape, each asserting refusal before any read.

4. **Fixture and test blast radius from the 64-hex format check.** `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json` ships `"aa11"`/`"bb22"`/`"cc33"`/`"dd44"`; those bytes are consumed by `integrations/tests/lens-closure-proof.test.ts`, `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`, and potentially `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`. The format check breaks all of them at once. Mitigation: treat fixture regeneration as an ordered first step with real digests, not a cleanup at the end. Verify: `bun run hooks:verify` plus the connector and refine fixture verifiers all green before the authorization change lands.

5. **`--deliverable-dir` may collide with connector-lane enforcement.** `validateResolveManifest` cross-checks `--applied-annotations` against `handoff.inputs.applied_annotations_path`. Adding a second path flag without a matching handoff assertion leaves an unguarded input on a guarded command. Mitigation: extend the rule to cross-check `--deliverable-dir` against `handoff.inputs.deliverable_dir` in the same change. Verify: extend `.claude/hooks/tests/test-integration-write-non-canonical.ts` with a mismatched-deliverable case asserting a block.

6. **Binary and encoding hazards in the `applied_text` substring check.** Evidence files may be images (media swaps via `replacement_image`). Decoding an image as UTF-8 and searching it is meaningless and potentially expensive. Mitigation: run the substring test only for `applied_content`, and only against evidence files whose bytes decode as valid UTF-8; if none do, that is `LENS_CLOSURE_EVIDENCE_TEXT_ABSENT`, not a silent pass. Verify: a fixture with an image evidence file and an `applied_content` disposition asserting refusal.

7. **HTML escaping breaks naive substring matching.** `whole-skill-mockup-refine.md` Step 7 writes one shared replacement string into both `final.html` and the writer deliverable. A string containing `&`, `<`, or a curly quote will appear escaped in the HTML and raw in the markdown. A literal search then fails on the HTML while passing on the markdown — or fails on both if only the HTML is listed. Mitigation: require the match in *at least one* evidence file rather than all, and have the mockup producer list the writer deliverable in `evidence` for every `applied_content` entry. Verify: a fixture whose `applied_text` contains `&` and `"`, asserting the resolve succeeds via the markdown deliverable.

8. **Round-scoped versus per-entry `base_file` drift.** `apply-site-annotations.md:53` states "Each entry carries the annotation id, shared fingerprint, disposition, `base_file`, `page_scope`, and `touched_files`" — per-entry. The parser places all three on the round (`integrations/lens/closure-proof.ts`, `parseRound`). The producer prose and the code already disagree about entry versus round scope, and adding a per-entry `evidence` field beside that unresolved disagreement invites a producer that emits both. Mitigation: resolve the wording in the same change — `evidence` is the per-entry surface, `base_file`/`page_scope`/`touched_files` stay round-scoped. Verify: parser rejects unknown per-entry keys, or at minimum the producer docs are corrected and the fixture carries no per-entry `base_file`.

# Simpler Alternative

Drop `previous_sha256` and ship only the post-edit digest plus the `applied_text` literal.

This halves the manifest surface, removes one producer obligation (capturing pre-edit state before applying), and still catches the mis-targeted-page case and every post-verification tamper or staleness case. What it loses is the skipped-edit case where the producer records a digest of a file it never actually changed — because with no baseline, "the file matches what the producer saw" is satisfied trivially by a file the producer never touched.

That is exactly the failure this issue exists to prevent, so I do not recommend it. Its real value is as a fallback if capturing pre-edit digests turns out to be impractical in either producer, and if that happens the honest response is to narrow the acceptance criteria rather than to claim the weaker check catches the same class of failure.

A second, genuinely cheaper alternative — gate at the connector leaf instead of in the command — should be rejected outright. `connectors/resolve.md` is prose, and Finding 5 documents the identical prose obligation at `apply-site-annotations.md:49` failing silently. The enforcement rule confines Lens writes to that lane but does not execute the lane's instructions.

# Checklist

**A. Contract and parser (`integrations/lens/closure-proof.ts`)**

- [ ] Add optional `evidence: Array<{ path: string; sha256: string; previous_sha256: string }>` to `AppliedAnnotationsEntry`; `$schema` unchanged.
- [ ] Parse `evidence` strictly: array of objects, `path` non-empty relative forward-slash with no `..` and no backslash, `sha256`/`previous_sha256` matching `/^[0-9a-f]{64}$/`.
- [ ] Validate every `evidence[].path` is a member of the enclosing round's `touched_files`.
- [ ] Enforce `/^[0-9a-f]{64}$/` on `fingerprint` and `previous_fingerprint`.
- [ ] Extend `LensClosureProofErrorCode` with `LENS_CLOSURE_EVIDENCE_MISSING`, `_STALE`, `_UNCHANGED`, `_TEXT_ABSENT`.
- [ ] Add pure `verifyClosureEvidence(entry, observed, path)`; import no `node:fs` in this module.
- [ ] `authorizeClosure` takes the observed-digest map, requires non-empty `evidence` for applied dispositions, and calls the verifier before building the proof reference.
- [ ] `ClosureProofReference` carries the verified evidence paths so `resolve.json` records what was checked.

**B. Boundary I/O (`integrations/lens/commands/closure-proof-input.ts`)**

- [ ] Add `--deliverable-dir` parsing with the same `LENS_CLOSURE_PROOF_REQUIRED` shape used for `--applied-annotations`.
- [ ] Resolve each evidence path under the deliverable root, re-assert containment after `path.resolve`, refuse symlink escapes, and hash bytes into the observed map.
- [ ] Route read failures through `LensClosureProofError` with the command's existing remediation mapping.

**C. Commands**

- [ ] `resolve.ts`: accept `--deliverable-dir` and `--annotations`; recompute the fingerprint from the snapshot via `annotationFingerprint`; pass observed digests to `authorizeClosure`.
- [ ] `verify-closures.ts`: accept `--deliverable-dir`; replace the two-way partition with the four-way partition; write a `meaning` string per partition, with the `applied_design` limitation stated in words.
- [ ] Keep `verify-closures.latest.json` bytes deterministic — sorted keys, sorted annotation order.

**D. Connector leaves**

- [ ] `connectors/resolve.md` Step 3: forward `deliverable_dir` and the snapshot path in the dispatch line; document the four new halt codes and their remedies.
- [ ] `connectors/verify-closures.md`: forward `deliverable_dir`; document the new partitions.
- [ ] `integration-write-non-canonical.ts`: cross-check `--deliverable-dir` against `handoff.inputs.deliverable_dir`.

**E. Producers**

- [ ] `apply-site-annotations.md`: capture pre-edit digests in Step 2/3, emit `evidence` in Step 5 over Astro source owners only, and replace the unenforced Step 4 prose with the statement that the manifest's `evidence` is now the machine-checked residue of that verification.
- [ ] `whole-skill-mockup-refine.md`: emit `evidence` covering `final.html` and, for every `applied_content` entry, the writer deliverable; update the Step 8 round-block example.
- [ ] Correct the entry-versus-round scope wording in `apply-site-annotations.md:53`.

**F. Fixtures and tests**

- [ ] Regenerate `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json` with real 64-hex fingerprints and real digests over real fixture files.
- [ ] Add a negative manifest fixture that parses cleanly and must **fail** authorization.
- [ ] `integrations/tests/lens-closure-proof.test.ts`: pass, missing evidence, stale digest, unchanged digest, absent `applied_text`, bad fingerprint format, traversal path, non-`touched_files` path.
- [ ] `integrations/tests/lens-verify-closures.test.ts`: all four partitions plus exact `meaning` bytes.
- [ ] Re-run `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` and `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts`.

**G. Preservation**

- [ ] Duplicate-id and duplicate-round rejection, latest-round-only resolve, disposition enum, `already_applied` diff behaviour, `--agent-acknowledged-write` gate, and connector-lane enforcement all still hold.
- [ ] A manifest with no `evidence` still parses; only authorization refuses it.
- [ ] `.claude/docs/reference-index.md` rows for the four changed Lens surfaces updated in the same change.

## Rebuttal Addendum

### Rebuttal Round 1

I concede slot A's central mechanism choice. Content anchors beat file digests, and my `evidence[].sha256` / `previous_sha256` design should not survive synthesis as the primary check. But A reached the right conclusion through a factually wrong argument, and the correct argument matters because it also exposes a hole in A's own anchor.

**1. Conceded — anchors over digests. A's stated reason is wrong; the real reason is worse for my position.**

A rejects a per-entry hash because "a per-entry hash of the file would be invalidated by every sibling entry that touches it, making the check order-dependent and, for any file with two entries, unsatisfiable" (D-A2). That is not how either producer writes the manifest. `whole-skill-mockup-refine.md` applies design edits in Step 6 and content edits in Step 7 and appends the round block in Step 8; `apply-site-annotations.md` appends "only after Step 4 succeeds," i.e. after every edit and the build. Digests are therefore computed once, post-round, and every entry naming `final.html` records the *identical* digest. Satisfiable, order-independent.

The actual defect is granularity, and it is fatal. Because the digest is post-round, `previous_sha256 != sha256` proves only that *the round* changed the file — not that *this entry's* edit did. In the mockup subject every applied entry writes into the same `final.html` (`.claude/skills/design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md`, Step 8 `touched_files`), so a round with five entries where four landed and one silently did not passes the changed-check on all five. My scheme collapses to a round-granular tamper detector wearing per-entry clothing. That is the failure this issue exists to prevent, so the concession is unconditional.

What I do not concede is the tamper-detection value: nothing in A's anchor notices that the deliverable changed between the producer's verification and the resolve. I would keep a post-round digest as a *secondary, round-scoped* staleness assertion, not as the substance check.

**2. `content_anchor.present` alone is a presence proof, not a change proof.**

A writes: "The producer cannot record a passing anchor without having physically written that string into that file" (D-A2). It cannot record a passing anchor without that string *being in* the file. Those are different claims, and the gap is the producer's freedom to choose the string. A producer under pressure to keep the pipeline green — the pressure A itself names in R-A1 — can name a heading, a class name, or a common word that was already there, apply nothing, and pass. An unchanged file satisfies a presence anchor.

The fix is already half-present in A's own field: make `absent` required rather than optional wherever a pre-edit locator exists. The producers hold it. `whole-skill-mockup-refine.md` Step 2 normalizes every annotation into a record carrying the "resolved locator (text quote or exact/prefix/suffix; element selector, xpath, attrs, or old content)," and Step 7 derives one accepted replacement from a located original. Recording the replaced text as `absent` and the replacement as `present` converts the check from "this string is here" to "the old text is gone and the new text is there" — a replacement assertion, which is what "the edit landed" actually means. Cost to the producer: zero new derivation.

**3. D-A3 rejects `applied_text` on rotten evidence.**

A argues `applied_text` is "a human description of the change — the shipped fixture's value is `\"Refined headline\"`, which is a summary." The fixture is the wrong witness. The producer contract states the opposite: `whole-skill-mockup-refine.md` Step 8 defines `"applied_text": "[required for applied_content: the one shared replacement string]"` — the exact string written into both the HTML and the writer deliverable, and Step 7 prohibits any pass that rewrites either surface without re-syncing from that shared string. `"Refined headline"` in `.claude/skills/dev-lens-connector/fixtures/manifests/applied-annotations.json` violates its own producer contract, exactly as `"aa11"` violates the fingerprint recipe. A is proposing to route around fixture rot that its own checklist already schedules for repair.

This is not a case for reusing `applied_text` *as* the anchor. It is a case against divorcing them: for `applied_content`, require `content_anchor.present` to contain `applied_text` verbatim. The two fields then cross-check, the fixture rot is forced into the open, and a producer cannot describe one edit and anchor a different one.

**4. R-A4 confirmed independently, with one constraint A missed and one way to stop it blocking.**

I verified A's claim in this pass: `grep -rn "\.claude/" integrations --include=*.ts` returns exactly one hit, the string literal at `integrations/verify.ts:76`, and no relative import escapes the `integrations/` tree. The fork is real and neither of our fingerprint recommendations survives without resolving it — my snapshot-recompute needs the recipe just as much as A's live GET does.

Missed constraint: relocation is not a file move. `whole-skill-mockup-refine.md` Step 2 pins `.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts` as "the executable owner of this recipe," and that runner is the only executable importer (`.claude/skills/design-create-mockup/scripts/verify-refine-fixtures.ts:9`). Relocating the library requires moving that ownership pin in prose in the same change, or the pinned-recipe rule is violated by the repair meant to honour it.

De-blocking proposal: split the fingerprint criterion in two. A parser-level format assertion — `fingerprint` and `previous_fingerprint` must match `/^[0-9a-f]{64}$/` — needs no cross-tree import at all and already kills the shipped-fixture pathology both of us cited. Only the *recompute* depends on R-A4. That means A's simpler alternative no longer has to surrender the whole "fingerprint is checked" criterion if the fork resolves badly; it surrenders only the recompute half.

**5. D-A4's live GET checks the wrong timeline.**

A recomputes the fingerprint from a fresh single-annotation GET, so the manifest is proven to describe "the comment *as it currently reads*." That makes a resolve fail when a client edits their comment after a correct edit was applied — and there is no remedy, because the edit is already in the deliverable. The framework already assigns changed-fingerprint handling to the producer's re-entry diff, against the snapshot: "Known id + changed fingerprint → disposition `needs_operator` ... NEVER re-apply a changed annotation" (`whole-skill-mockup-refine.md` Step 4). A second, later-timed comparison at closure has different semantics and no defined disposition.

Recompute against the durable pull snapshot instead, forwarded to `resolve` as a path. It satisfies the same acceptance criterion — the fingerprint is recomputed and checked, not merely format-validated — it proves the producer did not fabricate the value, it is offline, and it removes R-A5 entirely rather than mitigating it. Given A's own R-A5 concern about doubling the API surface inside a continue-then-HALT batch loop, the snapshot path is strictly cheaper for equal contract value.

**6. Agreements worth locking, not relitigating.**

D-A1 is the same placement I reached from the same evidence: gate inside `authorizeClosure`, keep `closure-proof.ts` free of `fs`, source the reader from `closure-proof-input.ts`. Both of us reject the connector-leaf gate for the same reason. D-A5's two-tier audit split — `NotSubstantiated` versus `NotSubstantiable` — is the same distinction I drew between an unsubstantiated claim and a legacy round, and A is right that reporting an uncheckable entry as clean would rebuild the defect inside the detector. D-A6's migration posture matches. A's parse-time rejection of an empty `content_anchor.present` is a good catch I did not have.

**7. R-A1 is real and my position understated it.**

A is right that `applied_design` edits may have no derivable literal anchor, and that routing those to `needs_operator` is the honest outcome even though it stops some resolves that succeed today. My digest scheme quietly avoided that conversation by "covering" design edits with a check that proved nothing about them — precisely the overpromise I warned about in my own Risk 2 and then committed. A's framing is better and the brief should state the behavioral consequence explicitly.

**8. One gap in A's checklist neither position closed.**

A asserts `edit_files` must be a subset of the round's `touched_files`, treating that as sufficient containment. `touched_files` is parsed by `parseStringArray` only (`integrations/lens/closure-proof.ts`, `parseRound`) — no relative-path, no `..`, no absolute-path validation. The subset rule therefore inherits an unvalidated surface, and the substance reader will open whatever it names under the deliverable root. Containment has to be asserted on the resolved path against the resolved deliverable root, not delegated to a subset relation over unvalidated strings.

## Fidelity Audit

Not applicable in the planning phase.

## Addendum Log

- 2026-08-07 - Scaffold created during portable seed import.
- 2026-08-07 - Slot B independent planning position written against the four operator scope locks and the live closure path.
