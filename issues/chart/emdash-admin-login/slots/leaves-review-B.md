# Leaf review B

Draft root: `/tmp/claude-1000/-home-ivan-Work-infra-tamdoma-framework/9f0a484c-b916-4622-a1a1-a39029024753/scratchpad/drafts/emdash-admin-login`.

## cms-sender-name

- **F1:** Remove `bun run framework:verify:cheap` from done-criterion 3, or name the property no smaller check proves. The kit content is an owned outcome, but this command checks unrelated hooks, validators and backlink workflows. Evidence: draft `cms-sender-name/brief.md`, Done-criteria 3; `package.json`, scripts.framework:verify:cheap; `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, Preflight and validation, allows a repo-wide checks command only when the chart names that property. The inspected chart sections supply no such reason. Keep normal repository validation outside this criterion.

## go-live-email-gate

- **F2:** Complete and record the outside-call proof before handoff. Both leaves have `proofs: []`, while their designs say the live send is recorded under the sibling's proofs or in this leaf's readiness record. The email design also requires recorded response shapes, but names no captured artifact. Evidence: both draft `readiness.yaml` files and both designs' Standing design sections; `CHART.md`, Autopilot, records grant approval but no completed GET, POST or receipt; `/home/ivan/.claude/skills/chart-issues/assets/shapes.md`, Preflight and validation, refuses named external operations without recorded proof. Record the approved calls, observed response bodies in a preserved artifact, and operator receipt. Link the shared proof from both leaves. Approval alone is not execution evidence.

- **F3:** Specify the literal response envelopes instead of leaving the implementer to infer them from “available” and “success envelope.” Evidence: draft `go-live-email-gate/brief.md`, criteria 1–3, and `design.md`, Leaf architecture, do not spell out the JSON nesting. Installed EmDash `1.0.1` (`node_modules/emdash/package.json`) returns GET fields through `apiSuccess` in `node_modules/emdash/dist/astro/routes/api/settings/email.mjs`. `apiSuccess` in `node_modules/emdash/dist/error-DIYXAVk4.mjs` wraps these as `{ success: true, data: ... }`. Therefore GET readiness is `data.available` and `data.selectedProviderId`, POST success is `{ success: true, data: { success: true, message: ... } }`, and errors are `{ success: false, error: { code, message, ... } }`. Name these paths and the required POST success fields in the contract so the fake responses and production parser agree.

All evidence inspected 2026-10-21.
