export class FixtureClock {
  constructor(private current: Date) {}

  now(): string {
    return this.current.toISOString();
  }

  advance(days: number): void {
    this.current = new Date(this.current.getTime() + days * 24 * 60 * 60 * 1000);
  }
}
