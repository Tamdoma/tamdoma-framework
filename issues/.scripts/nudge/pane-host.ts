import { runSpawn } from '../child-process';
import * as fs from 'node:fs';
import * as os from 'node:os';

const HERDR_TIMEOUT_MS = 15_000;

export interface CommandRequest {
  command: string;
  args: readonly string[];
  cwd: string;
  timeoutMs: number;
}

export interface CommandResult {
  exitStatus: number;
  stdout: string;
  stderr: string;
}

export interface DirectoryEntry {
  name: string;
  kind: 'file' | 'directory' | 'other';
}

interface CommandFailure {
  exitStatus: number | null;
  stdout: string;
  stderr: string;
  reason: string;
}

export interface HostEffects {
  execute(request: CommandRequest): Promise<CommandResult>;
  pathExists(targetPath: string): Promise<boolean>;
  listDirectory(directory: string): Promise<readonly DirectoryEntry[]>;
  homeDirectory: string;
  now(): string;
  writeStdout(line: string): void;
  writeStderr(line: string): void;
}

export class CommandExecutionError extends Error {
  readonly request: CommandRequest;
  readonly exitStatus: number | null;
  readonly stdout: string;
  readonly stderr: string;

  constructor(request: CommandRequest, failure: CommandFailure) {
    super(
      `${failure.reason}: ${JSON.stringify({ command: request.command, args: request.args, cwd: request.cwd, timeoutMs: request.timeoutMs, exitStatus: failure.exitStatus, stdout: failure.stdout, stderr: failure.stderr })}`
    );
    this.name = 'CommandExecutionError';
    this.request = request;
    this.exitStatus = failure.exitStatus;
    this.stdout = failure.stdout;
    this.stderr = failure.stderr;
  }
}

export function command(args: readonly string[], cwd: string): CommandRequest {
  return { command: 'herdr', args, cwd, timeoutMs: HERDR_TIMEOUT_MS };
}

function executeCommand(request: CommandRequest): Promise<CommandResult> {
  return Promise.resolve().then(() => {
    return new Promise((resolve, reject) => {
      const child = runSpawn(request.command, [...request.args], {
        cwd: request.cwd,
        stdio: ['ignore', 'pipe', 'pipe'],
        windowsHide: true
      });
      let stdout = '';
      let stderr = '';
      let timedOut = false;
      child.stdout.setEncoding('utf8');
      child.stderr.setEncoding('utf8');
      child.stdout.on('data', (chunk: string) => {
        stdout += chunk;
      });
      child.stderr.on('data', (chunk: string) => {
        stderr += chunk;
      });
      const timer = setTimeout(() => {
        timedOut = true;
        child.kill();
      }, request.timeoutMs);
      child.once('error', (error: Error) => {
        clearTimeout(timer);
        reject(
          new CommandExecutionError(request, {
            exitStatus: null,
            stdout,
            stderr,
            reason: `Command spawn failed: ${error.message}`
          })
        );
      });
      child.once('close', (code: number | null) => {
        clearTimeout(timer);
        if (timedOut)
          reject(new CommandExecutionError(request, { exitStatus: code, stdout, stderr, reason: 'Command timed out' }));
        else if (code !== 0)
          reject(new CommandExecutionError(request, { exitStatus: code, stdout, stderr, reason: 'Command failed' }));
        else resolve({ exitStatus: code, stdout, stderr });
      });
    });
  });
}

export function createNodeEffects(): HostEffects {
  return {
    execute: executeCommand,
    pathExists: (targetPath: string): Promise<boolean> => Promise.resolve().then(() => fs.existsSync(targetPath)),
    listDirectory: (directory: string): Promise<readonly DirectoryEntry[]> =>
      Promise.resolve().then(() =>
        fs.promises.readdir(directory, { withFileTypes: true }).then((entries) =>
          entries.map((entry) => ({
            name: entry.name,
            kind: entry.isFile() ? 'file' : entry.isDirectory() ? 'directory' : 'other'
          }))
        )
      ),
    homeDirectory: os.homedir(),
    now: (): string => new Date().toISOString(),
    writeStdout: (line: string): void => {
      console.log(line);
    },
    writeStderr: (line: string): void => {
      console.error(line);
    }
  };
}
