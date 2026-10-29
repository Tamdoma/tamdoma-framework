# Review A — contact-form-profiles

Base `23b07e52c4`, reviewed head `9458a3917`. Blind review; B's review not read.

## Verification evidence

- `akrogon verify` on `6e4489c4c5` (code head; `9458a3917` is a trailer-only empty commit on top): `verify leaf ...: green`.
- Post-rebase criterion proofs via `akrogon run-check`: `proof-c1-c2-validator` 0, `proof-c2-build` 0, `proof-c7-freeze` 0, `proof-c7-pair-release` 0, `proof-c4-c5-draws` 0 (72 tests), `proof-c6-design` 0 (34), `proof-c8-fontgate` 0 (9). Logs under `implementation/check-proof-*.log`.
- `bun run test:render-satellite`: 196/196 on `2bfb15740c`-equivalent tree.
- Known-red disposition: grouped `bun test` order fails `renderer-pair-release` byte-identity identically on base `23b07e52c4` — filed Tamdoma/tamdoma-framework#494; not leaf-caused.

## Criteria coverage

1. Split-name pass at both gates — `check-site-design.test.ts` split-profile pass leg; `site-package-render.test.ts` split build leg. Green.
2. Mismatch fails save + build naming the difference — covered, `SITE_PACKAGE_CONTACT_FORM`/`SITE_PACKAGE_INVALID` name the field.
3. Rule unchanged apart from the profile — one-form/no-action precede field checks; pair-less profile skips only field checks (see N2).
4. ≥16 unique field-name sets — asserted verbatim in `site-draws-preview.test.ts`.
5. Profile-keyed draw, 16-site ceiling, exhaustion naming "contact field profiles", peer profiles excluded and unchanged — covered end to end.
6. `contact_profile` spec object documented in both subroutine .md files — spec emission + verbatim rules re-embed covered.
7. New renderer version 1.13.0 shipped frozen; designed sites below `RENDERER_VERSION` upgrade; packaged-only sites keep their pin — covered.
8. Fixture packages conform to their seed pairs — capture re-run, `test:satellite-fixture-network` green in cheap set.

## Findings

### Fixes

None.

### Nits

- N1 — Stale comment in `check-site-design.ts` and `site-package-render.ts`: "an absent or unresolvable profile passes undefined and the validator emits the rule violation". After `ccde9eb19f` the validator emits no profile violation on `undefined`; it skips field checks. Comment misdescribes the contract a future reader might copy. Deferred: wording-only, no caller misbehaves today; a Fix would need a concrete consumer relying on the comment's contract.
- N2 — Unresolvable-but-present `field_profile` also resolves to `undefined` (the signature cannot distinguish absent from unknown), so a sitemap naming a dropped profile ID would skip field checks. Unreachable today: every generator writes catalog IDs and removal only narrows the future catalog. Promotion evidence: a catalog shrink or a recorded sitemap reaching the validator with a non-catalog ID.
- N3 — `runPlan` hash-mismatch halts remain outside the failed-entry writer while the new pool halts are inside it; behavior difference predates the leaf's reorder (capacity now refuses before drift, both halted pre-write). Deferred: no criterion names the ledger entry for a hash-mismatch refusal.

## AREA.md / docs

No AREA.md in the diff. Documented behavior changed only in `dev-render-satellite/SKILL.md` (version line, updated) and the two subroutine .md files (rule re-embed + `contact_profile` reading inputs, verified by the instructions tests). `docs/reference-index.md` names no contact-field surface.

## Verdict

`nits`
