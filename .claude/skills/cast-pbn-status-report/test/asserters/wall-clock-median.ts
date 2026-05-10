export function wallClockMedian(action: () => void): number {
  const values = [0, 1, 2].map(() => {
    const start = performance.now();
    action();
    return performance.now() - start;
  }).sort((left, right) => left - right);
  return values[1];
}
