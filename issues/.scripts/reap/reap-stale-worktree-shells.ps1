# Reap shell processes parked in stale worktree directories.
#
# A merged issue's git worktree is removed from `git worktree list`, but a shell
# whose current directory is still inside that worktree pins the (now orphaned)
# folder on Windows, so `git worktree remove` / `rmdir` fail with "resource busy".
# These are typically background monitor loops that outlived their session.
#
# This script finds every candidate process whose current directory is under
# <RepoRoot>/issues/worktrees/<name> where <name> is NOT a live git worktree, and
# reports them. With -Kill it terminates them. Live in-flight worktrees (still in
# `git worktree list`) and any cwd outside issues/worktrees/ are never touched.
#
# Output: a single JSON object on stdout.
param(
    [Parameter(Mandatory = $true)][string]$RepoRoot,
    [string]$ProtectedWorktreesJson = '[]',
    [switch]$Kill
)

$ErrorActionPreference = 'Stop'

$peb = @"
using System;
using System.Runtime.InteropServices;
using System.Text;

public static class Peb {
    [StructLayout(LayoutKind.Sequential)]
    struct PROCESS_BASIC_INFORMATION {
        public IntPtr Reserved1;
        public IntPtr PebBaseAddress;
        public IntPtr Reserved2_0;
        public IntPtr Reserved2_1;
        public IntPtr UniqueProcessId;
        public IntPtr Reserved3;
    }

    [DllImport("ntdll.dll")]
    static extern int NtQueryInformationProcess(IntPtr h, int cls, ref PROCESS_BASIC_INFORMATION pbi, int len, out int ret);
    [DllImport("kernel32.dll", SetLastError=true)]
    static extern IntPtr OpenProcess(int access, bool inherit, int pid);
    [DllImport("kernel32.dll", SetLastError=true)]
    static extern bool ReadProcessMemory(IntPtr h, IntPtr addr, byte[] buf, int size, out int read);
    [DllImport("kernel32.dll")]
    static extern bool CloseHandle(IntPtr h);

    public static string GetCwd(int pid) {
        IntPtr h = OpenProcess(0x0410, false, pid); // PROCESS_VM_READ | PROCESS_QUERY_INFORMATION
        if (h == IntPtr.Zero) return null;
        try {
            var pbi = new PROCESS_BASIC_INFORMATION();
            int ret;
            if (NtQueryInformationProcess(h, 0, ref pbi, Marshal.SizeOf(pbi), out ret) != 0) return null;
            IntPtr paramsPtr = ReadPtr(h, IntPtr.Add(pbi.PebBaseAddress, 0x20)); // PEB->ProcessParameters (x64)
            if (paramsPtr == IntPtr.Zero) return null;
            IntPtr uni = IntPtr.Add(paramsPtr, 0x38); // ProcessParameters->CurrentDirectory.DosPath UNICODE_STRING (x64)
            byte[] lenBuf = new byte[2]; int r;
            if (!ReadProcessMemory(h, uni, lenBuf, 2, out r)) return null;
            ushort len = BitConverter.ToUInt16(lenBuf, 0);
            if (len == 0 || len > 1024) return null;
            IntPtr buffAddr = ReadPtr(h, IntPtr.Add(uni, 8));
            byte[] str = new byte[len];
            if (!ReadProcessMemory(h, buffAddr, str, len, out r)) return null;
            return Encoding.Unicode.GetString(str, 0, r);
        } finally { CloseHandle(h); }
    }

    static IntPtr ReadPtr(IntPtr h, IntPtr addr) {
        byte[] b = new byte[8]; int r;
        if (!ReadProcessMemory(h, addr, b, 8, out r)) return IntPtr.Zero;
        return (IntPtr)BitConverter.ToInt64(b, 0);
    }
}
"@
Add-Type -TypeDefinition $peb -Language CSharp

function Normalize([string]$p) {
    if ([string]::IsNullOrEmpty($p)) { return $null }
    return ($p -replace '\\', '/').TrimEnd('/').ToLowerInvariant()
}

$worktreeRoot = Normalize (Join-Path $RepoRoot 'issues/worktrees')
$protected = New-Object System.Collections.Generic.HashSet[string]
foreach ($protectedWorktree in (ConvertFrom-Json $ProtectedWorktreesJson)) {
    [void]$protected.Add((Normalize $protectedWorktree))
}

# Live worktrees registered with git are off-limits.
$live = New-Object System.Collections.Generic.HashSet[string]
$porcelain = & git -C $RepoRoot worktree list --porcelain 2>$null
if ($LASTEXITCODE -ne 0) { throw "git -C $RepoRoot worktree list failed with exit code $LASTEXITCODE" }
foreach ($line in $porcelain) {
    if ($line -like 'worktree *') { [void]$live.Add((Normalize $line.Substring(9))) }
}

$candidates = @()
$names = 'bash', 'sh', 'pwsh', 'powershell', 'node', 'bun', 'cmd'
foreach ($proc in (Get-Process | Where-Object { $names -contains $_.ProcessName })) {
    $cwd = $null
    try { $cwd = [Peb]::GetCwd($proc.Id) } catch { $cwd = $null }
    $cwdNorm = Normalize $cwd
    if ($null -eq $cwdNorm) { continue }
    if (-not ($cwdNorm.StartsWith("$worktreeRoot/"))) { continue }
    $firstSeg = $cwdNorm.Substring($worktreeRoot.Length + 1).Split('/')[0]
    $wtPath = "$worktreeRoot/$firstSeg"
    if ($live.Contains($wtPath)) { continue } # live in-flight worktree; leave it alone
    $candidates += [PSCustomObject]@{ pid = $proc.Id; name = $proc.ProcessName; cwd = $cwd; worktree = $wtPath }
}

$killed = @()
$killErrors = @()
if ($Kill) {
    foreach ($c in $candidates) {
        if ($protected.Contains($c.worktree)) { continue }
        try { Stop-Process -Id $c.pid -Force -ErrorAction Stop; $killed += $c.pid }
        catch { $killErrors += [PSCustomObject]@{ pid = $c.pid; error = $_.Exception.Message } }
    }
}

[PSCustomObject]@{
    repoRoot      = (Normalize $RepoRoot)
    worktreeRoot  = $worktreeRoot
    liveWorktrees = @($live)
    candidates    = @($candidates)
    killed        = @($killed)
    killErrors    = @($killErrors)
} | ConvertTo-Json -Depth 6 -Compress
