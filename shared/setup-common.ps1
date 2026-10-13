Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$Root = Split-Path -Parent $PSScriptRoot
$ConfigBase = if ([string]::IsNullOrWhiteSpace($env:XDG_CONFIG_HOME)) { Join-Path $HOME '.config' } else { $env:XDG_CONFIG_HOME }
$HarnessTarget = Join-Path $ConfigBase 'agent-harness'
$AgentsTarget = Join-Path $HOME '.agents'

function Add-UserPath([string]$Directory) {
    $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
    if (($userPath -split ';') -notcontains $Directory) {
        [Environment]::SetEnvironmentVariable('Path', "$userPath;$Directory".Trim(';'), 'User')
    }
    if (($env:Path -split ';') -notcontains $Directory) { $env:Path = "$Directory;$env:Path" }
}

function Get-ExistingItem([string]$Path) {
    try { return Get-Item -LiteralPath $Path -Force -ErrorAction Stop }
    catch [System.Management.Automation.ItemNotFoundException] { return $null }
}

function Get-SetupPath([string]$Path, [bool]$Directory = $true, [bool]$Canonical = $false) {
    if (-not [IO.Path]::IsPathFullyQualified($Path) -or $Path -ne $Path.Trim() -or $Path -match '[\x00-\x1f\x7f"]') {
        throw "Expected an absolute filesystem path without surrounding whitespace or quoting characters: $Path"
    }
    $fullPath = [IO.Path]::TrimEndingDirectorySeparator([IO.Path]::GetFullPath($Path))
    $item = Get-ExistingItem $fullPath
    if ($null -eq $item) { throw "Path does not exist: $Path" }
    if ($item.PSIsContainer -ne $Directory) { throw "Path has the wrong file/directory type: $Path" }
    if ($item.LinkType -in @('SymbolicLink', 'Junction') -and -not $item.ResolveLinkTarget($true).Exists) {
        throw "Path does not exist: $Path"
    }
    if ($Canonical) {
        # The runtime memory adapter requires the stored root to equal its real path.
        if ($fullPath -match '^\\\\[?.]\\|(^|[\\/])[^\\/]*[ .]([\\/]|$)|~[0-9]' -or
            $fullPath.Substring([IO.Path]::GetPathRoot($fullPath).Length).Contains(':')) {
            throw "Expected a canonical project-memory path, not a filesystem alias: $Path"
        }
        $current = $fullPath
        while ($current) {
            $item = Get-ExistingItem $current
            if ($item.LinkType -in @('SymbolicLink', 'Junction')) {
                throw "Project-memory root must be canonical, not a linked path: $current"
            }
            $current = Split-Path -Parent $current
        }
    }
    return $fullPath
}

function Remove-OwnedEntry([string]$Path) {
    $item = Get-ExistingItem $Path
    if ($null -eq $item) { return }
    # Unlink reparse points rather than recursing, including nested and broken junctions.
    if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) {
        if ($item.PSIsContainer) { [IO.Directory]::Delete($Path) }
        else { [IO.File]::Delete($Path) }
        return
    }
    if ($item.PSIsContainer) {
        foreach ($child in Get-ChildItem -LiteralPath $Path -Force) { Remove-OwnedEntry $child.FullName }
    }
    Remove-Item -LiteralPath $Path -Force
}

function New-ManagedLink([string]$Path, [string]$LinkTarget) {
    Remove-OwnedEntry $Path
    New-Item -ItemType Directory -Path (Split-Path -Parent $Path) -Force | Out-Null
    New-Item -ItemType SymbolicLink -Path $Path -Target $LinkTarget | Out-Null
}

function Set-Text([string]$Path, [string]$Value) {
    New-Item -ItemType Directory -Path (Split-Path -Parent $Path) -Force | Out-Null
    Remove-OwnedEntry $Path
    [IO.File]::WriteAllText($Path, $Value, [Text.UTF8Encoding]::new($false))
}

function Read-ExistingPath([string]$Name, [string]$Label, [bool]$Directory = $true, [bool]$Optional = $false) {
    $canonical = $Name -eq 'project-memory-root'
    $stored = $null
    $path = Join-Path $HarnessTarget $Name
    $item = Get-ExistingItem $path
    if ($null -ne $item -and -not $item.PSIsContainer -and $item.LinkType -notin @('SymbolicLink', 'Junction')) {
        try { $stored = Get-SetupPath ([IO.File]::ReadAllText($path)) $Directory $canonical }
        catch { Write-Warning "Stored $Name is invalid and will not be used: $_" }
    }
    $hint = if ($stored) { "[$stored; Enter to reuse]" } else { '[absolute path required]' }
    if ($Optional) { $hint = if ($stored) { "[$stored; Enter to reuse, skip to omit]" } else { '[Enter or skip to omit]' } }
    while ($true) {
        $answer = Read-Host "$Label $hint"
        if ($Optional -and $answer -ieq 'skip') { return }
        $value = if ([string]::IsNullOrWhiteSpace($answer)) { $stored } else { $answer }
        if ($Optional -and -not $value) { return }
        try { return Get-SetupPath $value $Directory $canonical }
        catch { Write-Warning "Path is invalid, missing, or has the wrong type: $value" }
    }
}

function Resolve-AsepritePaths {
    $directory = Read-ExistingPath 'aseprite-mcp-root' 'Aseprite MCP directory' $true $true
    if (-not $directory) { return }
    $executable = Read-ExistingPath 'aseprite-executable' 'Aseprite executable' $false $true
    if ($executable) { return @($directory, $executable) }
}

function Deploy-SharedAssets([string]$MemoryRoot, [string[]]$AsepritePaths) {
    Set-Text (Join-Path $HarnessTarget 'project-memory-root') $MemoryRoot
    # Skipping this host's MCP must not erase paths still used by the other host.
    if ($AsepritePaths.Count -eq 2) {
        Set-Text (Join-Path $HarnessTarget 'aseprite-mcp-root') $AsepritePaths[0]
        Set-Text (Join-Path $HarnessTarget 'aseprite-executable') $AsepritePaths[1]
    }
    New-ManagedLink (Join-Path $HarnessTarget 'project-memory.mjs') (Join-Path $Root 'shared/project-memory.mjs')
    foreach ($asset in @('skills', '.skill-lock.json', '.gitignore')) {
        New-ManagedLink (Join-Path $AgentsTarget $asset) (Join-Path $Root "agents/$asset")
    }
    Write-Host "Canonical skills are linked at $AgentsTarget"
}
