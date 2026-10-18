# Brief: media-identity

## What
The site media publisher normalizes a reviewed assignment's repo-relative identity and the bundle's delivered path into one contained identity, used for closure, lookup, dedupe and rewrite. A nonempty reviewed fill whose bytes are missing fails by name at assignment instead of dropping the slot.

## Why
The assignment writes the composition's repo-relative `media_path` as `source_identity`, while the publisher keys bundle files by bundle-relative `delivered_path`, so a correct reviewed image halts as a missing derivative. When the reviewed file is missing, the assignment silently drops the slot and nothing later catches it (#286).

## Done-criteria
1. Assignment output for a composition with a reviewed repo-relative media path, fed unedited to the publisher, keeps the image in closure, publishes it at its public URL and rewrites the data to that URL.
2. A wrong derivative hash fails by name, and an identity outside the bundle fails by name. Two valid different paths sharing a basename each publish their own exact asset. Nothing joins by basename or hash alone (A,B).
3. A nonempty reviewed fill whose bytes are missing fails with page, section, slot and source path.
4. Template placeholder fills and unfilled slots keep their current assignment and gap behavior.
