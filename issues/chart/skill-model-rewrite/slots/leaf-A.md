# Slot A: K10 with K6 leaf shape, pilot and order (blind)

Read 2026-10-05 at main `852bf22ef`. Paths under `.claude/skills/`.

## 1. Unit

- A1 Families from `batch.parent` in worker frontmatter: 12 workers, 10 parents. `arch-create-wireframe` (arch-template-build-batch), `design-create-components` (design-shape-extraction-batch), `design-create-compositions` (design-compose-batch), `design-create-mockup` (design-variant-batch), `dev-build-astro` (dev-assemble-batch, dev-extract-batch), `test-audit-deliverable` (test-check-batch), `test-audit-design-impeccable` (test-rendered-satellite-batch), `test-audit-technical-seo` (test-meta-tag-batch, test-schema-batch), `write-content` (write-batch), `write-satellite-content` (write-satellite-batch). The worker context is built from the parent's frontmatter and files (`_shared/scripts/context-build.ts:157-164,228-251`).
- A2 In scope: 83 skill folders (97 minus `_shared`, `_principles`, `_template` and the ten generated `meta-batch-slot-*`). As units: 73 (83 minus 12 workers plus their 10 parents counted once, rounded).
- A3 Shared: 40 units in `_shared` and `_principles`, about 1.04 MB. 16 units (173K) are used by one skill. 19 units (855K) by two or more. Largest: `impeccable-design-contract` 381K (3 skills), `_shared/subroutines` 193K (55 skills), `common-boilerplate.md` (25 skills). Consumer counts are a path grep, rough.
- Options: O1 per skill, O2 per family, O3 by size.
- Recommended O2. A family is a parent, its workers, and shared units only it uses. Everything else is one skill per leaf. Shared units with two or more consumers get their own leaves, grouped by library folder.
- Why not O1: a worker's context is the parent's files, so a worker rewritten alone is audited against text it does not own.
- Pitfall: a family leaf is large (dev-build-astro 207K route alone). Removed: the audit loop and scan already work per route. A large family may split by route inside the leaf, not into separate leaves.
- Pitfall: a shared-unit rewrite changes what many consumers read. Removed: its headings and anchors are protected (K3 register), the 4a audit proves no loss, and the snapshot runs every consumer's context build. The consumers' leaves do not wait for it.

## 2. Code leaves first

One issue, `rewrite-guards`, with these leaves. All start on main. Dependencies are real file or contract needs only.
- G1 checker harness: header hash, register format and row checker, reader snapshot with the reader exports it needs, findings compare. No blocker.
- G2 render-ready fix (with its export). G1 consumes its export, so G1 is blocked-by G2 for that one reader, or G2 adds the export and G1 reads it.
- G3 IA output checker (conservation-proof). Needs the C10 fix commit first, which belongs to the pilot's fix leaf. So G3 is blocked-by `arch-create-ia-fix`.
- G4 lane-verb fix. No blocker.
- G5 vacuous-test repairs, one row per test. No blocker.
- G6 size-test fixture. No blocker.
- G7 design-create-components verifier (K4 code leaf). No blocker.
- Pilot needs G1, G2, G3. Others gate only the skills named in protected-text order.

## 3. Pilot

- Options: P1 redo from scratch on the new base. P2 repair the prototype patch.
- Recommended P1. The base commit moves after the K4 fixes, so the patch no longer applies cleanly. The probe repaired it once (15%), which is evidence for the method, not an accepted baseline (B, map section 6).
- Accepted means, all by script: K4 rows fixed in their own commits, register check green, snapshot equal, no new findings, the skill's tests and `framework:verify` green at the base command, audit loop at zero losses, 3+3 runs not worse on the IA checker, sizes reported. No operator approval.
- Pitfall: the pilot finds a rule problem (K5) after other leaves start. Removed: no rewrite leaf outside the pilot starts until the pilot is accepted. Fix leaves (scan and K4 commits) may start earlier.

## 4. Order after the pilot

- Each skill or family has two leaves: `<unit>-fix` (non-rewriter scan, register, K4 fix commits) and `<unit>-rewrite` (blocked-by its fix leaf and the pilot). This makes "scan 2-3 ahead by another agent" a leaf boundary instead of a promise.
- Issues by prefix (arch, design, dev, test, write, admin and meta, shared), side by side. Inside an issue, leaves are parallel unless a real need orders them.
- Real needs only: G4 before the first skill with a lane sentence (about 32 SKILL.md files name a lane verb, rough grep). G5 rows before test-verify and design-create-design-system. G6 before write-content (family), `humanizer-contract`, `principles-write`. K9 refresh before each rewrite leaf.
- No order by size or pin count. That is presentation, not a dependency.

## 5. Authoring surface

- The authoring skills (`_template`, meta-create-skill, meta-update-skill-subroutines, meta-create-blueprint, meta-create-extension, principles-meta) get ordinary fix and rewrite leaves.
- The taught-style leaf is blocked-by the pilot and by K5's decision. It blocks nothing. Skills authored meanwhile use the old style and are caught by the next rewrite pass or K11.

## 6. Cost and pace

- Leaves: 7 guards, about 73 units times 2 (fix and rewrite), about 20 shared groups times 2, 1 taught-style. About 190 leaves. The fix leaf is small for most skills.
- Tokens: the scan is about 120K-140K per mid-size skill (C, contradictions). The rewrite plus audit loop is several times the skill size. Rough total: 40 to 80 million tokens. Model tier, from the prototype only.
- Done for a rewrite leaf: base commit named, rewrite commits touch only skill markdown, no protected row, header or subcommand changed, snapshot equal, no new findings, tests green, audit loop zero, sizes reported.

## 7. Missed

- M1 190 leaves through one dispatcher is the pace limit. Grouping fix and rewrite into one leaf with two seats would halve it, if akrogon supports a different seat per phase. Unknown, needs a check.
- M2 The 3+3 runs exist only for the pilot (conservation 1a). The other skills' rewrites rest on the audit. This is recorded, not reopened.
- M3 Prototype scratch worktree `proto-ia-repair` is not the pilot's base. It is removed when the operator agrees.
