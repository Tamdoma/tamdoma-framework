# Intake: forms-declaration-route

## Scope
Destination: a wired form is declared in forms.yaml through a route whose declared outputs sit under one root, and the declaration route is dispatched by every blueprint that runs page-assembly finalize. One completion owner: #14.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#14
- Operator: 2026-09-18 session, /chart-issues "New issues pulled. We need to consolidate, find the best and most elegant solutions and fix everything if it's really systemic. Use slot B as well."

## Source: Tamdoma/tamdoma-framework#14
# forms.yaml is unwritable on every path: page-assembly-finalize writes an output it does not declare

Source: Tamdoma/tamdoma-framework#14
URL: https://github.com/Tamdoma/tamdoma-framework/issues/14

Unverified intake. Fix implemented and tested on consumer project d-r-maintenance-office-cleaning; not yet applied upstream.

## Root cause

`finalize/page-assembly-finalize` Step 9 writes
`/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml`, but its
frontmatter `outputs_written` declares only three paths, all under `[output_path]`:
`src/pages/404.astro`, `public/robots.txt`, `.indexability-intent.json`.

`validate-handoff-schema` enforces output parity — `outputs.deliverable_dir` must
cover every resolved `outputs_written` candidate — and `declared-output-window`
derives the write window's `directory_roots` from that same single
`deliverable_dir`. So `forms.yaml` is unwritable on **every** path, not just a
targeted one:

- `deliverable_dir: /website/` satisfies parity but opens no window over `.spec/`,
  so the Step 9 write is blocked by `orchestrator-write`
  (`declared_output_window=none-matched`).
- `deliverable_dir: /.spec/.../forms/` opens the right window but fails parity with
  `output-parity-mismatch` on the three `[output_path]` candidates.

The deeper issue is that one subroutine spans two roots (the Astro project and the
workspace deliverables tree) while a handoff carries one `deliverable_dir`. Adding
`forms.yaml` to the existing `outputs_written` does not fix this — it makes parity
unsatisfiable for the route.

Consequence: a correctly wired form cannot be declared, and
`_shared/schemas/forms-config.md` rule 1 makes an undeclared rendered form ID a FAIL
in `validation/form-integration`.

## Minimum change

Split the merge into its own subroutine so each route's declared outputs stay in a
single root. Three edits, no behavior change to the merge itself.

**1. New `.claude/skills/dev-build-astro/subroutines/finalize/forms-declaration.md`**

Frontmatter is the whole fix; the body is Step 9's existing merge rules moved verbatim.

```yaml
name: finalize/forms-declaration
parent_skill: dev-build-astro
version: "1.0.0"
inputs:
  required:
    - key: workspace
      type: string
      description: "Workspace name that roots the forms.yaml path"
    - key: form_entries
      type: array
      description: "forms-config-v1 entries returned by forms/* wiring subroutines"
outputs_written:
  - path: "/.spec/workspaces/[workspace]/deliverables/development/forms/forms.yaml"
    description: "forms-config-v1 declaration of every provider-backed form the project renders"
```

Body keeps the existing semantics: empty `form_entries` writes nothing; merge keyed
by (`action`, `source`), replace on match, append otherwise, never drop entries for
pages outside the run; update `generated`; write once.

**2. `.claude/skills/dev-build-astro/SKILL.md`** — one route, one input variant.

```yaml
routes:
  forms-declaration:
    - finalize/forms-declaration

inputs:
  variants:
    - when:
        subroutines: ["finalize/forms-declaration"]
      required:
        - key: workspace
          type: string
        - key: form_entries
          type: array
```

**3. `finalize/page-assembly-finalize.md`** — Step 9 returns entries instead of
writing. Retitle to "Hand Off Form Declarations", replace the write instructions with
a return of `form_entries` for the orchestrator to dispatch to the `forms-declaration`
route, and drop `forms.yaml` from the Step 11 return block and the Output section.
`outputs_written` stays unchanged and now matches what the subroutine actually writes.

No hook, validator or schema change is needed. `forms/formspark` Step 4 is already
correct — it returns the entry and never writes.

## Verification performed

On d-r-maintenance-office-cleaning, with the three edits applied to the vendored
`.claude/`:

- A handoff with `route: forms-declaration` and
  `deliverable_dir: /.spec/workspaces/website/deliverables/development/forms/` passes
  handoff-schema validation, where the same handoff without the fix failed with
  `output-parity-mismatch`.
- The window opened and `forms.yaml` was written — the write that was previously
  blocked on every path.
- Provenance chain closes: rendered `action="https://submit-form.com/ZCSnjYbUw"` in
  `dist/contact/index.html` → the single `forms.yaml` entry → `source_ref` resolving
  to the operator intake artifact. One rendered form, one declaration.
- `bun run hooks:verify`: no new failures. The framework repo at main is 0 fail /
  1441 tests; the consumer's older vendored copy has 5 pre-existing failures
  (`make-batch-handoffs`, `make-repair-handoffs`, `shipped unit-execution catalog`,
  two `T-LIVE`), identical with the changes stashed and unstashed.

## Secondary

`orchestrator-write` reports `declared_output_window=none-matched` without naming the
skill, route or phase that owns the blocked path. Naming the owning route would have
made this root cause immediate rather than requiring a read of the parity validator.
Worth a separate issue if not folded in here.

## Agent findings
See ../skill-fork-lifecycle/slots/map-merged.md (#14 section). Verified: page-assembly-finalize.md:184-200 writes a /.spec path absent from outputs_written :29-37; parity validate-handoff-schema.ts:298-318 and window derivation declared-output-window.ts:26-28 assume one root. Scan of 68 subroutines with outputs_written found no other dual-root route. Five blueprints dispatch page-assembly-finalize and none has a forms step (B).
