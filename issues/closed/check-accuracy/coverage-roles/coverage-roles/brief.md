# Brief: coverage-roles

## What
Render coverage builds its expected copy from one projection: the copy-role paths of the section vocabulary, the component props the composition records as shown, and secondary prose. Image and treatment metadata stop reading as missing copy, a label and body rendered as separate elements pass, and a data field outside the projection that is not classed as link, asset or structure is reported by its path.

## Why
Render coverage turns every scalar left after a short skip list into expected visible copy, so image and treatment metadata (`source`, `treatment` and its children) are reported as missing copy, and a `Label: body` value fails when the component renders label and body as separate elements (#242). Adding keys to the skip list repeats the miss on the next metadata key.

## Done-criteria
1. A page whose data carries image metadata (`slot`, `src`, `alt`, `source`, `treatment` and its children) and whose rendered page shows all its copy passes render coverage with no finding for any metadata field.
2. A label-and-body value rendered as separate label and body elements passes. Deleting the body while keeping the label fails.
3. Deleting an ordinary visible paragraph, or a short visible typed value, from the rendered page fails.
4. A component-specific prop the composition records as shown under a noncanonical name, such as `headingLine1` or `categoryLabel`, passes when rendered and fails when its rendered text is deleted.
5. Deleting secondary-page prose from the rendered page fails.
6. A data field outside the copy projection and not classed as link, asset or structure is reported by its path as unclassified, never dropped from coverage.
7. Every field path of the section vocabulary carries exactly one role (copy, link, asset or structure) in the one shape authority, and the extracted-entries check can read the same roles.
8. The recorded real build and render coverage run of the composition spine still passes.
