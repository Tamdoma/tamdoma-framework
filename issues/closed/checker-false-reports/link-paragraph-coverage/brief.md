# Brief: link-paragraph-coverage

## What

check-extracted-entries finalize coverage counts a writer paragraph made only of links and separators (e.g. `[A](/a/) · [B](/b/)`) as covered when each of its links is present in the extracted data as that label together with that href in one record or one embedded markdown pair (B F10), as when the data stores them as `links: Link[]`. A paragraph with words outside its links still needs its own coverage.

## Why

Tamdoma/tamdoma-framework#449: such paragraphs report `unbound-unit` because the direct and joint passes need the paragraph's whole text in one value and the link pass certifies only the link units. The count stays above zero and the approved-data save never runs.

## Done-criteria

1. A section whose writer paragraph is two or more markdown links joined by separators, extracted as an array of label/href records, passes finalize coverage with no `unbound-unit`.
2. The same paragraph still reports `unbound-unit` when one of its links is missing from the data, carries a different href, or when the records cross the pairs (`{Alpha, /b/}`, `{Beta, /a/}` for `[Alpha](/a/) · [Beta](/b/)`), whether the crossed records sit in one array or in different parent records (`slides[0].links[0]`, `slides[1].links[0]`) (B F10, F15, C).
3. A paragraph whose links are joined by a symbol outside the separator set (e.g. `=` or `⚠`), with data holding only the link records, still reports `unbound-unit`; the same paragraph passes when a value holds its full text (B F11, F16).
4. A paragraph with words outside its links ("Read [A](/a/) before [B](/b/).") whose data holds only the link records still reports `unbound-unit`.
5. Paragraphs with one link and paragraphs without links keep their current coverage results.
