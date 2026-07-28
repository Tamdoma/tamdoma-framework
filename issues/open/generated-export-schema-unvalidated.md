# Seeded Issue

## User Intent Snapshot

A planning skill generated a machine-readable configuration file whose entire purpose is to be imported into a specific third-party product. The operator was handed that file and told to import it. The operator did exactly that, and the third-party product rejected it outright as invalid. After a fix, the operator retried and it was rejected again for a second, unrelated reason. The operator expected that a file generated for one named consumer, and delivered as ready to import, had been checked against that consumer's requirements.

## Observed Symptom

The generated export failed the target product's import validation twice, on two independent defects, neither of which required any credential, network access, or privileged state to detect:

1. **A structurally malformed parameter.** A field that the target requires to be a typed parameter object was emitted as a bare array of strings. The target's own error message named the offending value directly.
2. **An empty required value.** A constant was deliberately emitted with an empty value, on the documented assumption that the operator would populate it *after* import. The target validates that field *during* import and refuses an empty one. The assumption was not merely unhelpful — it guaranteed that the artifact could never be imported in the state it shipped in, by anyone, ever.

Both were found in seconds once someone looked at the file against the target's schema. Neither was found before delivery, because nothing looked.

The second defect is the more instructive one. It was not a slip. It was a designed behavior, recorded in the deliverable's own sibling documentation as the intended handoff to the client, and that documentation was itself the instruction that could not be followed.

## Expected Behavior

An artifact generated for a single, named, external consumer should be validated against that consumer's stated requirements before it is presented as ready for use. Where the consumer publishes a schema, the generator should check against it. Where it does not, the generator should at minimum assert its own structural invariants: no empty values in fields the target requires, and container shapes matching the target's documented format.

Where a deliverable intentionally ships incomplete — a placeholder the client is expected to fill — that intent should be validated as actually achievable in the target's workflow, not assumed. "The client will fill this in later" is a claim about the target product's behavior, and claims about external systems need checking like any other.

## Violated Intent

The deliverable's contract is not "a file exists at this path." It is "a file that does the job it was generated for." An export whose sole purpose is import into a named product, which that product refuses, has not partially satisfied the contract — it has failed it completely, while presenting as complete: correct path, plausible structure, valid JSON, accurate inventory of the objects it describes.

The cost landed on the operator, and landed twice. They were given a task described as mechanical, hit an opaque vendor error, returned for help, were given a corrected file, and hit a second opaque error. Each cycle cost a round trip and eroded the reasonable assumption that a delivered artifact had been checked. The failure was cheap to prevent and expensive to discover in exactly the place it was discovered — in a live dashboard, by hand, by the person least equipped to debug a schema mismatch.

## Why This Is Systemic

Nothing in the framework distinguishes an artifact that is *written* from one that is *usable by its consumer*:

- Generators that target a specific external product encode that product's schema implicitly, in the emitting code, where it cannot be checked against the product's actual requirements.
- Verification gates check that declared outputs exist and are placeholder-free. Both defects passed that bar: the file existed, and neither an empty-string constant nor a bare array reads as a `TBD`/`TODO` placeholder token.
- Valid JSON is routinely treated as sufficient structural validation for a JSON artifact. It is not, when the consumer imposes a schema on top of the syntax. Both defects were syntactically impeccable.
- Deliverables that intentionally ship with values for a human to complete have no mechanism to record *where* completion is possible in the consumer's workflow. The distinction between "fill this in after import" and "fill this in before import" is invisible to the framework, and getting it backwards is unrecoverable.
- The skill in question has an apply path that would exercise the target's real API, but it is gated behind credentials the operator deliberately declined to supply. The manual-export path is therefore the *only* path most operators will take, and it is precisely the path with no validation against the target at all. The unvalidated route is the default route.

## Broken Systemic Contract

A generated artifact addressed to a named external consumer carries an implicit claim that it satisfies that consumer's requirements. The framework provides no way to state that claim, no way to check it, and no gate that distinguishes an importable export from an unimportable one. Existence and syntactic validity are verified; fitness for the artifact's only purpose is not.

Where the artifact additionally encodes an instruction to a human about *when* to complete it, that instruction is a claim about an external product's behavior and is currently untested.

## Evidence

- Deliverable: `deliverables/architecture/analytics-config/all-american-carpet-cleaning/gtm-container-import.json`, generated 2026-07-27 by `arch-create-analytics-config` for manual import into GTM container `GTM-TRZ8NQND`.
- Rejection 1: `Argument is not an object: ["analytics_storage"]`. `consentSettings.consentType` emitted as `["analytics_storage"]`; the target requires `{"type":"LIST","key":"consentType","list":[{"type":"TEMPLATE","value":"analytics_storage"}]}`.
- Rejection 2: `containerVersion.variable[0].vendorTemplate.parameter.value: The value must not be empty.` The `Clarity Project ID` constant shipped with `"value": ""` by design, documented in sibling artifacts as the client's to fill after import.
- Both rejections were reproduced by the operator in the live GTM UI. The corrected file imported successfully on the third attempt.
- Related, same session: `detector-rendition-blindness` — a fourth instance of the "a check reported success over a scope narrower than the claim" pattern.

## Suggested Direction

Not a fix, a direction. Any generator emitting an artifact for a named external consumer should carry a validation step for that consumer, run before the artifact is reported as delivered. For products publishing an import schema, validate against it. Absent a schema, assert the invariants that are cheap and general: no empty values, container shapes matching documented examples, and a round-trip parse of the emitted structure.

Separately, intentional placeholders should be modeled explicitly rather than left as empty strings, with the completion point recorded — before generation, before import, or after import — so that "the client fills this in" can be checked against whether the consumer permits it.
