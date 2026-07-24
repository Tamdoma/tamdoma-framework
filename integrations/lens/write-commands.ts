export const LENS_WRITE_COMMANDS = [
  'resolve',
  'rotate-key',
  'ensure-project',
  'ensure-domain',
  'ensure-mockup-host',
  'ensure-review-link',
  'ensure-site-domain',
  'upload',
  'refresh-mockup-host'
] as const;

export type LensWriteCommand = (typeof LENS_WRITE_COMMANDS)[number];
