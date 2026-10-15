# Coverage metadata

## Question
Q1: Render coverage reports image and treatment metadata as missing copy. How does it stop?
- Add the metadata keys to the skip list (A,C).
- Check only content-owned visible fields (B).

### Carries
- A negative fixture with real body text removed must still fail (B).

## Findings
- The skip list at `data-extractor.ts:158-165` lacks image and treatment metadata, and typed values bypass MIN_PROSE_CHARS (C).
- A key list must grow with every new metadata key, and a missed key shows up as a false report again (A). A content-owned field rule needs the extractor to know which fields are content (B).
- Label and body: `blocks[].content` keeps the colon while the component renders separate elements (C). A real fixture must prove it (B).
