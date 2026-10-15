# Chart: video-range

## Destination
MP4 and other media on every deployed site answer byte-range requests with 206, Content-Range and Accept-Ranges, in review mode and after go-live, so video plays on iPhone and iPad.

Route: pending handoff review

## Forks taken
None.

## Open forks
- [Media delivery](forks/media-delivery.md): If static assets do not answer Range natively, are videos served from a range-capable media origin or by a narrow Worker kept after go-live?

## Fog
- Whether Workers static assets answer Range with no Worker in front. One probe settles it: the same MP4 from an assets-only Worker with no wrapper, cold and warm (A,B,C).

## Off route
None.

## Pending steps
None.
