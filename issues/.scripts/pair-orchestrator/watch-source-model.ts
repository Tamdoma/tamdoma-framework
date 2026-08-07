#!/usr/bin/env bun

export interface WatchSourceSnapshot {
  files: readonly WatchSourceFile[];
}

export interface WatchSourceFile {
  filePath: string;
  sourceText: string;
}
