# Sub-brief 2: Producer rewrite — security-hints emits typed contributions, no final header, no Lens/preview origins

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/csp-contribution-compiler-u2

## 1. Goal

Rewrite the analytics producer surface (plan D6, N3) so `arch-create-analytics-config` emits `security.csp_contributions` (typed contributions) instead of `security.csp_hints` + `security.headers`. This doc is what the recorded stage-1 replay executes — the committed text must already produce contribution output.

## 2. Acceptance criteria

1. `security-hints.md` emits `security.csp_contributions`: a YAML list of `{producer: 'analytics', origin: 'analytics-config', directive, source, request_kind, applicability: 'production'}` items. Same provider coverage as today (self per fetch directive, GTM 5 directives, GA4 connect+img, Clarity script+connect+img when enabled). Directive names use kebab-case (`script-src`); `request_kind` ∈ script|stylesheet|image|font|fetch|iframe|form.
2. The following are gone from `security-hints.md`: Step 5 Tamdoma first-party block (`lens.tamdoma.ai`, `*.pages.dev`, `*.workers.dev`), Step 7 header rendering, the `security.headers` output field, and the "Tamdoma First-Party Integrations" domain table. Step 6 inline-posture decision stays — it becomes the documented posture the compiler keeps, emitted as `security.csp_posture: {script_src_inline: true, style_src_inline: true}` in output.
3. Downstream producers updated in lockstep: `kit/templates/analytics-config.yaml.j2` (security block → `csp_contributions:` list + `csp_posture`), `kit/config-schema.yaml` (security schema section → contributions item schema), `kit/contracts.md` (:374 csp_hints reference, :473 checklist), `kit/quickref.md` (:102, :108 example), `subroutines/decisions/clarity-decision.md` (:69, :80, :88), `subroutines/output/clarity-config.md` (:122 CSP reconcile note), `subroutines/output/write-deliverables.md` (:33-34 csp_hints/security.headers rows, :277 `{csp_header_value}`), `arch-create-analytics-config/SKILL.md` (:217 subroutine table row inputs/outputs, :380 csp_hints reference), `dev-build-astro/subroutines/analytics/apply-config.md` (:257-281 security block example).
4. `dev-build-astro/subroutines/analytics/ga4-direct.md` (:129) and `gtm.md` (:127) "derived from csp_hints" comments now say "derived from the analytics phase's `security.csp_contributions`".
5. No file under `.claude/` still emits or consumes `security.csp_hints` or `security.headers` as a live contract (grep both terms: remaining matches only acceptable inside historical issue files under `issues/` which are not owned — report any `.claude/` stragglers). Botpoison `unpkg.com` is NOT added to analytics docs — forms.yaml owns that contribution.
6. Test: doc-level grep assertions land inside the existing `.claude/hooks/tests/analytics-config-contracts.test.ts` as new cases appended to that file (extends existing test file per leaf rules): (a) `security-hints.md` contains no `lens.tamdoma.ai`, `pages.dev`, `workers.dev`, `Content-Security-Policy:` emission, or `security.headers` field; (b) `security-hints.md` contains `csp_contributions` and `applicability`; (c) `analytics-config.yaml.j2` contains `csp_contributions` and no `csp_header_value`. The schema example drift section (`config-schema.yaml` security keys vs docs) keeps passing.

## 3. Read-first

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/csp-authority/csp-contribution-compiler/plan.md` (D1 shape, D6, N3)
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/csp-authority/csp-contribution-compiler/design.md` (producers/typed contributions)
- `.claude/skills/arch-create-analytics-config/subroutines/output/security-hints.md` (the file being rewritten)
- `.claude/hooks/tests/analytics-config-contracts.test.ts` (extend it; note: it is an existing test file — see trailer rule in §8)
- The contribution type your docs emit (copy verbatim):
  ```yaml
  csp_contributions:
    - producer: analytics
      origin: analytics-config
      directive: script-src
      source: https://www.googletagmanager.com
      request_kind: script
      applicability: production
  csp_posture:
    script_src_inline: true
    style_src_inline: true
  ```
- `ponytail.md` (this skill folder)

## 4. Change list

Owns: `security-hints.md`, `analytics-config.yaml.j2`, `config-schema.yaml` (security section only), `contracts.md`, `quickref.md`, `clarity-decision.md`, `clarity-config.md`, `write-deliverables.md`, `arch-create-analytics-config/SKILL.md` (:217, :380), `apply-config.md`, `ga4-direct.md`, `gtm.md` (comment lines only), `analytics-config-contracts.test.ts` (appended cases only).

Shared test resource: none. Do NOT touch `csp-security-guide.md` (owned by brief-3) or any deploy files (brief-4).

## 5. Do-not

- Do not delete provider coverage: every GTM/GA4/Clarity origin in today's steps 2-4 survives as a contribution with the same directive mapping.
- Do not keep a `csp_hints` compatibility alias — the contract changes once, consumers move with it (design forecloses dual emission by making analytics stop rendering the final header).
- Do not touch `csp-security-guide.md`, `emit-deploy-config.md`, `deploy-core.ts`, `pattern-build-origin.cjs`, `pattern-emdash-worker.ts`, `phases/setup.md` — owned by later units.
- Do not change the schema version string `analytics-config-v1` (version bump mechanics are a separate gate; report if you believe it is required).
- Return a mismatch with evidence instead of widening scope; a revised brief from A is the only escape.

## 6. Ordered steps

1. Append the three new cases to `analytics-config-contracts.test.ts` first (they fail on current docs — red evidence).
2. Rewrite `security-hints.md` end to end (steps 1-8 condensed to: init contributions, add GTM, add GA4, add Clarity-if-enabled, posture decision, emit output block). Keep the Provider Evidence and Domain Reference sections minus the Tamdoma table.
3. Update template, schema, contracts, quickref, decisions, write-deliverables, SKILL.md rows, apply-config example, ga4-direct/gtm comments.
4. `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts` green; grep verification per criterion 5.

Advisory size: ~12 files, ~40 turns.

## 7. Commands

`AKROGON_BASE=286235e6e7d27ff78da601d7eb83c551466aa106 && bun run hooks:parity && bun run contracts:verify` plus `bun test ./.claude/hooks/tests/analytics-config-contracts.test.ts`.

## 8. Done-when

All criteria green, commits in your worktree on top of HEAD 286235e6. Commits touching `analytics-config-contracts.test.ts` carry trailer `Test-Change: .claude/hooks/tests/analytics-config-contracts.test.ts added csp_contributions doc assertions; no existing expectation changed` (new cases, no source citation needed). Report below.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
