# Fork notes, slot B: build-gate-port / gate registration

Blind. Main 7277b65be1, read 2026-12-03. I held "drop" at the map (map-merged M1b, map-rebuttal-B M1). The surface changed my answer.

## Q1

### Pick: keep, in two ordered steps per report

Both checks enter `verification-gates.json` on route `build-verify`, and their prose steps leave `post-build-gate.md`. The port of the walk's fix lands first as its own unit. Registration is a second unit behind it, so a registration problem cannot hold the verified fix.

Reasons:

1. These two are the last hand-run gates, and the debt is already recorded. `one-gate-path` landed with a test that pins both prose steps in place "until their own leaves move them" (`one-gate-path.test.ts` criterion 6). These leaves are those leaves. Dropping leaves the pin with no owner.
2. Registration adds no new block. The prose already says a non-zero parity exit "BLOCKS completion" and that `CSP_STALE` blocks completion. What registration removes is the agent's choice of whether to run the check and with which flags.
3. For #810 that choice is the reported defect. The prose tells the agent to run freshness "with the same contribution input flags the build entry's CSP compile step used". After embed discovery lands, analytics and forms are still caller-passed. A caller that leaves one out gets a narrower policy and a freshness check that agrees with it. In the registry the inputs come from the handoff, and a missing one fails `GATE_INPUT_UNBOUND`. Signpost 2a allows the change: the defect class is otherwise still alive.
4. The inputs are already bound. All three website blueprints bind `forms_path`, `analytics_config_path` and `component_library_path` on `development-build-verify`, and registered gates on that route already require them (`form-declarations`, `consent-lifecycle`, `architecture-compliance`). CSP freshness needs no blueprint change.
5. A's earlier picks already decided this shape (truthful-gates `gate-path.md` Q1, `parity.md` Q3, `csp-inputs.md` Q3). They are A's picks, not operator words, so they do not bind. I cite them because the reasons still hold on main.

Cost:

- Parity's CLI changes (`--code` and `--record` go, the script reads them under the library path). That is a change to the script the operator verified, beyond the walk's 107-line diff. Keeping it in the second unit keeps the first unit byte-true to the walk.
- Every parity fixture call and the self-test's CLI calls move. `one-gate-path.test.ts` criterion 6 is deleted, not rewritten.
- A browser gate joins the registry. It needs a timeout sized like `first-paint` (600,000 ms), not the 15,000 ms most gates use.
- Larger leaves than a pure port.

### Rejected: drop (both stay prose, port only)

- It leaves #810's "caller left out a path" class alive for analytics and forms, in the one step whose job is to catch a narrowed policy.
- It keeps two gates outside the runner, so the runner's recheck and its failed-gate output do not cover them.
- My map reason ("a newly blocking gate on first release") was wrong on the facts: the steps block today by contract.
- My other map reason ("the reports do not name it") holds for #809 only. See the split below.

### Rejected: keep for CSP, drop for parity

This is the cheapest truthful option and my second choice. Parity's report does not name a hand-run failure, and parity needs a new input. I reject it because it leaves exactly one prose gate and the pin test for it, which is the state `one-gate-path` set out to end. If A judges parity registration too large for this chart, take this split and say so in #809's close.

## Evidence

All tier: HEAD code or repo record, read by me today unless marked.

- `verification-gates.json`: 21 gates, all `blocking: true`, none for parity or CSP freshness. `form-declarations` is the one gate on `build-verify` only.
- `post-build-gate.md:104`: parity prose with hand-built `--variant`, `--code`, `--record`, `--out`, "a non-zero exit BLOCKS completion".
- `post-build-gate.md:205-208`: CSP pre-check prose, "same contribution input flags", `[--analytics] [--forms] [--embed]...`.
- `.claude/hooks/tests/one-gate-path.test.ts:117-123`: criterion 6 asserts both script names stay in `post-build-gate.md`.
- `issues/closed/one-gate-path/one-gate-path/brief.md:5,18`: the runner is the only path for registry gates, and the two prose steps are left unchanged on purpose.
- `.claude/hooks/infrastructure/verification-gates.ts:254-276,796`: an undeclared, untyped or unbound placeholder fails `GATE_INPUT_UNBOUND`. It is not skipped.
- `local-business-website.md:234-248`, `national-brand-website.md:223-237`, `ecommerce-website.md:224-238`: build-verify inputs. No `chosen_variant_path`. `bundle_path` points at the mockups folder.
- `design-create-components/kit/contracts.md` (`variant-code-v1` field table): the manifest's `variant` field holds "the chosen variant HTML file".
- `verify-variant-parity.ts:6,416-448`: today's CLI and its exit 2 on a missing path.
- Buffalo `stash@{0}` diff of `post-build-gate.md`: the walk changed the parity line by one scope sentence only and kept the hand-run command. The walk did not register anything.
- truthful-gates `gate-path.md`, `parity.md`, `csp-inputs.md` `## Taken` (2026-11-22): the earlier shape, read as headings and the Q3 lines.
- Not read: `run-verification-gates.ts`, `advertising-landing-page.md` build-verify inputs, the gate-binding tests beyond `one-gate-path.test.ts`.

## Pitfalls and what removes each

1. Parity's variant input. `parity.md` Q3 added `chosen_variant_path` to the blueprints. A mini-blueprint plans "planner-known inputs only", which is how #810's font path went missing. A new required input repeats that trap, and every client-review walk would fail `GATE_INPUT_UNBOUND` until the planner learns it. Removes it: the script resolves the mockup from what build-verify already binds (`component_library_path` for the manifest and its `variant` field, `bundle_path` for the mockups folder). The leaf must first confirm that `variant` plus `bundle_path` identifies the file. If it does not, the new input is needed and this pitfall stands.
2. Sites with no `_variant-code/`. A registered gate runs on every build-verify. Removes it: a clean no-subject line and exit 0, as `gate-path.md` Q1 records for `metadata-boundary` ("Nothing to check").
3. Landing-page build-verify. `advertising-landing-page.md` also dispatches `development-build-verify`. A gate on route `build-verify` runs there too. Removes it: the leaf checks that blueprint binds what each new gate declares, or the gate fails unbound on every landing page.
4. Handoffs written before the update. A walk in flight keeps its old handoff. Removes it: pitfall 1's answer (no new input) makes this moot for parity. CSP freshness uses inputs already bound.
5. Timeout and browser. Parity runs each check twice at two widths with traces. Removes it: `timeout_ms` set from a measured run on a real composed site, not from the fixtures.
6. Ordering with the CSP compile. Freshness must run after the build entry wrote `dist/.build-origin.json`. The prose says "before running the gate registry". Removes it: the leaf states where the registry runs relative to the build and proves freshness passes on a fresh build through the runner.
7. Two leaves edit `post-build-gate.md` and `verification-gates.json`. Removes it: order the CSP leaf after the parity leaf, as the map already holds.
8. Scope creep under the seed. The seed makes the walk's fix canonical. Removes it: the port unit is byte-true to the walk and lands alone. The registration unit is named as the door's improvement under N6 and signpost 2a, with this fork as its record.

## Questions the fork does not ask

- Is registration one unit inside each port leaf, or its own leaf blocked by the ports? I would make it a second unit in each leaf. One leaf per report keeps the completion owner single.
- Should the answer be allowed to differ per report? The question ties parity and CSP together. Their cases differ in strength (CSP: defect class alive, no new input. Parity: neither).
- Does `whole-skill-default.md` carry the same two hand-run commands? `gate-path.md` Q1 named that file for the other gates. I did not check it for these two.
