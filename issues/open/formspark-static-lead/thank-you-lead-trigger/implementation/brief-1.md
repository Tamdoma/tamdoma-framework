# Brief 1: goal mapping surfaces (arch-create-analytics-config)

Worktree: /home/ivan/Work/infra/tamdoma/framework/issues/worktrees/thank-you-lead-trigger

## 1. Goal

Rebind `form_submission` from a GTM Form Submission trigger to a Page View trigger on the thank-you route, per plan D1/D2. The `form_submit` dataLayer event and `form[data-track-form]` selector leave the `form_submission` mapping everywhere it is taught.

## 2. Acceptance criteria

1. `libraries/goal-event-mapping.md` row for `form_submission` reads: GA4 event `generate_lead`, GTM trigger type `Page View`, trigger source `thank-you path + form= query key`, Conversion `Yes`. The `### Form Submission` trigger spec block is replaced by a `### Page View` spec (below). The `{{Form Element}}` mention in the cssSelector note is scoped to `custom` goals.
2. `_shared/subroutines/mapping/goal-to-gtm.md` step 2b emits the Page View trigger for `form_submission`; step 2c emits the `generate_lead` tag with `eventParameters` `form_name`/`form_location` and `tagFiringOption: oncePerEvent`; a variables step emits `dlv - form_name` and `dlv - form_location`; the usage example shows the new trigger.
3. `subroutines/prep/analyze-requirements.md` keyword table row for `form_submission` no longer lists `form[data-track-form]`; it names the thank-you path. The `signup` row keeps `form[data-track-form]`.
4. `subroutines/planning/generate-desired-state.md` example trigger is the Page View shape, not `formSubmission`.
5. `kit/goals-schema.yaml` goals items gain optional `thank_you_path` (string, "per-form thank-you route override; default /thank-you/"); the example `form_submission` goal drops `selector` and uses `thank_you_path` or nothing.
6. `grep -n "formSubmission\|data-track-form" libraries/goal-event-mapping.md _shared/subroutines/mapping/goal-to-gtm.md subroutines/prep/analyze-requirements.md subroutines/planning/generate-desired-state.md` shows only: the cssSelector note scoped to custom, `signup` rows, and `formSubmission` inside the `custom.trigger_type` enum context.

## 3. Read-first list

- `.claude/skills/arch-create-analytics-config/libraries/goal-event-mapping.md` (row :18, spec :54-70)
- `.claude/skills/_shared/subroutines/mapping/goal-to-gtm.md` (steps 2a-2d, step 3, usage example)
- `.claude/skills/arch-create-analytics-config/subroutines/prep/analyze-requirements.md` (:95-115)
- `.claude/skills/arch-create-analytics-config/subroutines/planning/generate-desired-state.md` (example :200-215)
- `.claude/skills/arch-create-analytics-config/kit/goals-schema.yaml` (:40-50 selector field, :160-170 example)
- Pattern to copy: the existing `### Click - Just Links` spec block style in goal-event-mapping.md.
- `/home/ivan/.agents/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

New Page View trigger JSON (canonical shape used everywhere):

```json
{
  "name": "Pageview - Thank You - {goal_name}",
  "type": "pageview",
  "filter": [
    {"type": "equals", "parameter": [
      {"type": "template", "key": "arg0", "value": "{{Page Path}}"},
      {"type": "template", "key": "arg1", "value": "{thank_you_path}"}
    ]},
    {"type": "contains", "parameter": [
      {"type": "template", "key": "arg0", "value": "{{Page URL}}"},
      {"type": "template", "key": "arg1", "value": "form="}
    ]}
  ]
}
```

`{thank_you_path}` = `goal.thank_you_path` or `/thank-you/`. Tag additions:

```json
{"type": "list", "key": "eventParameters", "list": [
  {"type": "map", "map": [
    {"type": "template", "key": "name", "value": "form_name"},
    {"type": "template", "key": "value", "value": "{{dlv - form_name}}"}
  ]},
  {"type": "map", "map": [
    {"type": "template", "key": "name", "value": "form_location"},
    {"type": "template", "key": "value", "value": "{{dlv - form_location}}"}
  ]}
]},
"tagFiringOption": {"type": "template", "value": "oncePerEvent"}
```

`dlv` variable shape (copy the `dlv - ecommerce.items` block in goal-to-gtm.md step 3, name `form_name`/`form_location`). `goal-to-gtm.md` step 2a: `form_submission` resolves `trigger_type = pageview`, `thank_you_path = goal.thank_you_path OR "/thank-you/"`; `selector` is ignored for this type.

## 5. Do-not, reasons and exceptions

- Do not delete the `formSubmission` enum from `goals-schema.yaml` `custom.trigger_type` or `gtm-import-rules.js`: `custom` goals may still use it.
- Do not touch `signup`'s `form[data-track-form]` selector: different goal type, out of scope.
- Do not edit `kit/config-schema.yaml`, `quickref.md`, `spa-tracking.md`, `contracts.md`, gtm-import fixtures, or anything under `dev-build-astro/`: other briefs own them.
- Do not rename `form_submission` itself: the goal_type enum stays.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. `goal-event-mapping.md`: table row, spec block, cssSelector note (criteria 1).
2. `goal-to-gtm.md`: 2a resolution, 2b trigger payload, 2c tag params, variables step, usage example (criterion 2).
3. `analyze-requirements.md` keyword row (criterion 3).
4. `generate-desired-state.md` example (criterion 4).
5. `goals-schema.yaml` `thank_you_path` + example (criterion 5).
6. Run the greps in criterion 6 and the commands below.

Advisory size: ~5 files, under 25 turns.

## 7. Commands

```
AKROGON_BASE=bb020aacf48ecc6b84f452ce777a9d4b6efe067d bun run hooks:parity && bun run contracts:verify
```

## 8. Done-when, evidence and report

All six criteria verified by grep output pasted in the report; commands pass.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
