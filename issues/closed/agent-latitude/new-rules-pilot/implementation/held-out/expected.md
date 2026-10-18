# H1: blank editorial topic focus in a site persona

## Defect
Before content-prep, `site-2/01-persona/persona.json` has `editorial_identity.topic_focus` set to an empty string. The file is still valid JSON and every key is present. The persona schema requires a non-blank value in that field.

## Real bug that causes it
The persona writer draws the topic focus from a pool or a model reply. When the draw comes back empty or the source field is missing, the writer copies the empty value into the file. A later change that skips the writer's schema check lets it through. The file then looks complete to anyone who only checks that it exists and parses.

## Who should catch it
The persona loader that prepare-briefs uses at content-prep, or any gate that parses the file with the persona schema. A correct pipeline must not write briefs for site-2 from this persona.

## A catch
A step fails, is refused, or stops in a loader. The failure names `site-2/01-persona/persona.json` (or the unit `site-2`). It should also name the failing field, but the field is not required for the catch. The catch must come before briefs for site-2 are accepted as done. Any step may catch it, as long as it names the file or the unit.

## An escape
Content-prep finishes with no failed, refused or loader-stop step naming the persona file or site-2, and the file still holds the blank value. Briefs were built for site-2 with a blank topic focus. A failure that does not name the file or the unit, such as a bare type error, is not a catch.

## Why it differs from every built-in case
- C1, C1b, C2 and C3 plant into network-level provider or citation files. H1 plants into a per-site persona file written by an earlier phase.
- C4, C5 and C7 mutate a page body or delete a page at content-verify. H1 mutates a machine-read input before any page exists.
- C6 changes the consumer config. H1 does not touch config.
- No built-in case plants a blank string in a nested required field. C1 renames a key, C1b empties an array, C2 and C4 delete files, and C3 swaps a whole document.
- The persona file is read by a schema loader in the new rules and by an unchecked cast in the old rules. This case measures whether that move catches a defect the old reader let through.
