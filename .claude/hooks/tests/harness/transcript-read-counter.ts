// Byte-level read counter for transcript-boundedness tests: spies on
// fs.openSync/fs.readSync/fs.readFileSync and reports bytesReadFor (all read
// calls targeting the file) plus fileReadsFor (whole-file readFileSync hits,
// which never route through openSync under Bun). fd→path resolution and byte
// totals are computed lazily so a reused fd still counts the reads that ran
// under the spy.
import { spyOn } from 'bun:test';
import * as fs from 'fs';

export interface TranscriptReadCounter {
  bytesFor(filePath: string): number;
  fileReadsFor(filePath: string): number;
  restore(): void;
}

export function countTranscriptReads(): TranscriptReadCounter {
  const openSpy = spyOn(fs, 'openSync');
  const readSpy = spyOn(fs, 'readSync');
  const fileSpy = spyOn(fs, 'readFileSync');
  const fdToPath = (): Map<number, string> => {
    const map = new Map<number, string>();
    openSpy.mock.calls.forEach((call, i) => {
      const result = openSpy.mock.results[i];
      if (result?.type === 'return' && typeof call[0] === 'string') {
        map.set(result.value as number, call[0]);
      }
    });
    return map;
  };
  return {
    bytesFor(filePath: string): number {
      const map = fdToPath();
      let total = 0;
      readSpy.mock.calls.forEach((call, i) => {
        const result = readSpy.mock.results[i];
        if (result?.type === 'return' && map.get(call[0] as number) === filePath) {
          total += result.value as number;
        }
      });
      fileSpy.mock.calls.forEach((call, i) => {
        const result = fileSpy.mock.results[i];
        if (String(call[0]) !== filePath || result?.type !== 'return') return;
        total += typeof result.value === 'string'
          ? result.value.length
          : (result.value as Buffer).length;
      });
      return total;
    },
    fileReadsFor(filePath: string): number {
      return fileSpy.mock.calls.filter((call) => String(call[0]) === filePath).length;
    },
    restore(): void {
      openSpy.mockRestore();
      readSpy.mockRestore();
      fileSpy.mockRestore();
    }
  };
}
