# Portal readiness brief (slots B and C)

A third, small task. Keep your earlier return files as they are.

## Operator words, verbatim (2026-12-03)

"One other thing, we also need to prepare the framework for a project that I'm building that will use this as a factory in the backend to produce stuff while also putting all the deliverables into the client portal. So we will need to be shipping change logs as well as the reports and everything that's done in an easy to understand manner for the clients to see on the portal, which would be a separate application. This is not something that I want you to focus too much on, but I just need to make sure that this is doable, that we have a mechanism to transfer the data from the deliverables in a standardized way that is not too strict, so not only deterministic, into the client portal on the internet behind the logins.Send it off to the sub-agent consultants to think about this as well."

## Portal context the operator wants every seat to keep in mind (verbatim, 2026-12-03)

"Again, I will be rebuilding the portal from scratch. It will also have the project management aspect. It will have the payment system where the clients will be able to pay for deliverables right away. And they will have their own login system where we will get everything we need from them. They will get all the change logs on what's been done in an easy to understand way. And they will also get the reporting charts from all of the doings that are inside of this framework and all of the workspaces, blueprints, etc. Just keep that in mind and tell the sub-agents to keep that in mind."

Whiteboard: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/sources/whiteboard-2026-12-03.png (transcribed in INTAKE.md).

## Added for slot B

The operator also shared a whiteboard of the target system: /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/sources/whiteboard-2026-12-03.png, transcribed under "Source: operator 2026-12-03 (eighth message" in INTAKE.md. The new portal is being rebuilt; its inputs are in /home/ivan/Work/infra/tamdoma/portal/userinput/ and the old app is /home/ivan/Work/infra/tamdoma/portal-old. Read only what the task needs.

## Task

Light weight: the operator wants to know this is doable, not a design. Answer:

1. What the framework already has that produces client-readable output: deliverables per blueprint and phase, reports, change logs (for example `.claude/skills/cast-draft-changelog/`, `admin-client-handover`, `cast-satellite-status-report`, `dev-lens-connector`, `integrations/`). Cite paths.
2. The smallest mechanism that hands deliverables to a separate portal app in a standard but not over-strict way: one small envelope (who, what, when, which phase, status, files, a short client-facing summary written by a model) with free-form body; where it is written (a phase end, a hook, a blueprint step); how it leaves the factory (file drop, push to an API, git). Say what the framework cut-down must keep or add so this stays possible, and what it must not delete.
3. A portal repo may exist at /home/ivan/Work/infra/tamdoma/portal. Read only its README or top-level layout, if present, to see what it expects. Do not edit it.
4. One proposed signposts question about this (options and recommendation), or say it needs none.

Keep it under 600 words.

## Reading rule

Read process text by named section with bounded output, read held content at most once, name sections never line ranges; the full source is allowed when it is the subject of the work.

## Report step

1. Write your return to /home/ivan/Work/infra/tamdoma/framework/issues/chart/framework-lean/slots/portal-<X>.md, where <X> is your slot letter (B or C).
2. Run: hc send t4vv "done <X>: <return path>"
