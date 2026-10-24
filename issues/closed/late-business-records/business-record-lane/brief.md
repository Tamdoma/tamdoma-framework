# Brief: business-record-lane

## What

Add one collection skill, `admin-add-business-records`, that the orchestrator dispatches as a subagent in any phase where skill dispatch is admitted (not user phases such as info-gathering, not while a checkpoint stop blocks spawns; an invalid extension selection still refuses first) (B,C) to create missing business records under `/.spec/shared/business/` from facts the operator supplied. Its handoff declares the exact record files in `outputs.business_paths`; handoff admission accepts any exact file inside the business root outside `from-client/` for this one skill only; the business-write gate lets this skill's declared writes create missing files only. The orchestrator's procedure for a `write-content` prep halt on `MISSING_BUSINESS_DATA` or `PRODUCT_RECORD_MISSING` becomes: ask the operator for the facts, dispatch `admin-add-business-records` with the exact missing paths and each fact with its source, then rerun the halted prep. The progression tuple, phase entry time, checkpoints and earlier approvals are untouched.

## Why

In consumer korvat (`ecommerce-website`, `content-writing-prep`), prep halted on a missing `team/overview.md` and 69 of 84 products had no record. Outside info-gathering the business-write gate admits only declared producers and project-init blank templates; no skill declares these records and the orchestrator cannot write them at prep (B), and the only route back to info-gathering resets the walk and re-arms IA, wireframe and SEO approvals (#333).

## Done-criteria

1. In a temporary project at `ecommerce-website` phase `content-writing-prep` whose `write-content` prep dispatch completed blocked on a `HALT`, a dispatch of `admin-add-business-records` whose handoff declares the team record and distinct product records is admitted through the real Skill admission, its subagent creates each missing file with Write through the real PreToolUse hook with no write landing on another declared path, after that dispatch completes the progression tuple, `phase_entered_at`, checkpoint outcomes and earlier dispatch records are unchanged, and a fresh `write-content` prep dispatch for the rerun is admitted. (B,C)
2. Through the same lane the hook refuses: a Write to a declared path that already exists, an Edit of a declared path, a write to an undeclared sibling path, a `from-client/` path, a write from the main orchestrator session (no agent id), and a write after the window closes.
3. A handoff for any other skill that declares a business path outside its `produces` is still refused `handoff-business-path-undeclared`, and an existing exact producer (`write-research-voc` with `voc/research.md`) can still overwrite its own declared file.
4. `admin-add-business-records` resolves through the skill registry that handoff admission reads, and its instructions plus the orchestrator's halt procedure for `write-content` prep state the lane above: facts come from the operator with a source per fact, records are written with Write only (never Bash), only missing files are created, and the halted prep is rerun afterwards.
