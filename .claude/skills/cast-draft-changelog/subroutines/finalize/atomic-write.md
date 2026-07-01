# Atomic Write

Write only after every validation gate has passed.

1. Build the final markdown document.
2. Compare the renderer content hash against an existing file.
3. No-op when content is unchanged.
4. Create the deliverable directory when missing, then write through a temporary file and rename into place.

Script owner: `scripts/atomic-write.ts`.
