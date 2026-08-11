export class BoundaryParseError extends Error {
  readonly boundary: string;
  readonly source: string;

  constructor(boundary: string, source: string, message: string) {
    super(`${boundary} boundary error at ${source}: ${message}`);
    this.name = 'BoundaryParseError';
    this.boundary = boundary;
    this.source = source;
  }
}
