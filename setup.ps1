#Requires -RunAsAdministrator
#Requires -Version 7.0

[CmdletBinding()]
param(
    [ValidateSet("both", "opencode", "codex")]
    [string]$Target = "both",
    [string]$ProjectMemoryRoot,
    [string]$AsepriteMcpRoot,
    [string]$AsepriteExecutable
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"
$Root = $PSScriptRoot
$ConfigBase = if ([string]::IsNullOrWhiteSpace($env:XDG_CONFIG_HOME)) { Join-Path $HOME '.config' } else { $env:XDG_CONFIG_HOME }
$OpenCodeTarget = Join-Path $ConfigBase 'opencode'
$HarnessTarget = Join-Path $ConfigBase 'agent-harness'
$CodexTarget = if ([string]::IsNullOrWhiteSpace($env:CODEX_HOME)) { Join-Path $HOME '.codex' } else { $env:CODEX_HOME }
$AgentsTarget = Join-Path $HOME '.agents'
$DeployOpenCode = $Target -in @('both', 'opencode')
$DeployCodex = $Target -in @('both', 'codex')

function Install-OpenCodeIfMissing {
    if (Get-Command opencode -ErrorAction SilentlyContinue) { return }
    $chocolatey = Get-Command choco -ErrorAction SilentlyContinue
    if ($null -eq $chocolatey) {
        throw 'OpenCode is not installed and Chocolatey is unavailable. Install Chocolatey or OpenCode, then run setup again.'
    }
    Write-Host 'Installing OpenCode with Chocolatey...'
    & $chocolatey.Source install opencode --yes --no-progress
    if ($LASTEXITCODE -ne 0) { throw "Chocolatey failed to install OpenCode (exit code $LASTEXITCODE)." }
    if (-not (Get-Command opencode -ErrorAction SilentlyContinue)) {
        throw 'Chocolatey completed, but the opencode command is not available.'
    }
}

function Install-CodexIfMissing {
    if (Get-Command codex -ErrorAction SilentlyContinue) { return }
    $windowsPowerShell = Get-Command powershell.exe -ErrorAction SilentlyContinue
    if ($null -eq $windowsPowerShell) { throw 'Codex is not installed and Windows PowerShell is unavailable.' }
    Write-Host 'Installing Codex with the official standalone installer...'
    $priorNonInteractive = $env:CODEX_NON_INTERACTIVE
    try {
        $env:CODEX_NON_INTERACTIVE = '1'
        & $windowsPowerShell.Source -NoLogo -NoProfile -ExecutionPolicy Bypass -Command `
            'irm https://chatgpt.com/codex/install.ps1 | iex'
        if ($LASTEXITCODE -ne 0) { throw "The Codex installer failed (exit code $LASTEXITCODE)." }
    } finally { $env:CODEX_NON_INTERACTIVE = $priorNonInteractive }
    $bin = if ([string]::IsNullOrWhiteSpace($env:CODEX_INSTALL_DIR)) {
        Join-Path $env:LOCALAPPDATA 'Programs\OpenAI\Codex\bin'
    } else { $env:CODEX_INSTALL_DIR }
    $binary = Join-Path $bin 'codex.exe'
    if (-not (Test-Path -LiteralPath $binary -PathType Leaf)) {
        throw "The Codex installer completed, but the expected command was not created at $binary."
    }
    if (($env:Path -split ';') -notcontains $bin) { $env:Path = "$bin;$env:Path" }
    & $binary --version | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'The installed Codex command failed verification.' }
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

function Set-AtomicText([string]$Path, [string]$Value) {
    $parent = Split-Path -Parent $Path
    New-Item -ItemType Directory -Path $parent -Force | Out-Null
    $temporary = Join-Path $parent ".agent-harness.$([guid]::NewGuid().ToString('N')).tmp"
    try {
        [IO.File]::WriteAllText($temporary, $Value, [Text.UTF8Encoding]::new($false))
        $item = Get-ExistingItem $Path
        if ($null -ne $item -and ($item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint))) {
            Remove-OwnedEntry $Path
        }
        [IO.File]::Move($temporary, $Path, $true)
    } finally { Remove-Item -LiteralPath $temporary -Force -ErrorAction SilentlyContinue }
}

function Read-ExistingPath([string]$Label, [string]$Default, [bool]$Directory, [bool]$Canonical = $false) {
    while ($true) {
        $answer = Read-Host "$Label [$Default]"
        $value = if ([string]::IsNullOrWhiteSpace($answer)) { $Default } else { $answer }
        try { return Get-SetupPath $value $Directory $Canonical }
        catch { Write-Warning "Path is invalid, missing, or has the wrong type: $value" }
    }
}

function Get-StoredPath([string]$Name, [bool]$Directory) {
    $path = Join-Path $HarnessTarget $Name
    $item = Get-ExistingItem $path
    if ($null -eq $item -or $item.PSIsContainer -or $item.LinkType -in @('SymbolicLink', 'Junction')) { return }
    try { return Get-SetupPath ([IO.File]::ReadAllText($path)) $Directory ($Name -eq 'project-memory-root') }
    catch { Write-Warning "Stored $Name is invalid and will not be used: $_" }
}

function Resolve-MemoryPath {
    if (-not [string]::IsNullOrWhiteSpace($ProjectMemoryRoot)) { return Get-SetupPath $ProjectMemoryRoot $true $true }
    $stored = Get-StoredPath 'project-memory-root' $true
    if ($stored) { return $stored }
    return Read-ExistingPath 'Project-memory root directory' (Join-Path $HOME 'OneDrive\Obsidian\notes\repos') $true $true
}

function Resolve-WindowsIntegrationPaths([bool]$Required) {
    $hasRoot = -not [string]::IsNullOrWhiteSpace($AsepriteMcpRoot)
    $hasExecutable = -not [string]::IsNullOrWhiteSpace($AsepriteExecutable)
    if ($hasRoot -ne $hasExecutable) { throw 'AsepriteMcpRoot and AsepriteExecutable must be provided together.' }
    if ($hasRoot) {
        return @((Get-SetupPath $AsepriteMcpRoot), (Get-SetupPath $AsepriteExecutable $false))
    }
    $storedRoot = Get-StoredPath 'aseprite-mcp-root' $true
    $storedExecutable = Get-StoredPath 'aseprite-executable' $false
    if ($storedRoot -and $storedExecutable) { return @($storedRoot, $storedExecutable) }
    if ($Required) {
        return @(
            (Read-ExistingPath 'Aseprite MCP directory' 'D:\Programming\Projects\aseprite-mcp' $true),
            (Read-ExistingPath 'Aseprite executable' 'E:\Games\Steam\steamapps\common\Aseprite\Aseprite.exe' $false)
        )
    }
}

function Render-CodexConfig([string]$MemoryRoot, [string[]]$AsepritePaths) {
    $template = [IO.File]::ReadAllText((Join-Path $Root 'codex/config.toml'))
    $memory = ConvertTo-Json -Compress -InputObject $MemoryRoot
    $generated = $template.Replace('writable_roots = []', "writable_roots = [$memory]")
    if ($AsepritePaths.Count -eq 2) {
        $mcp = ConvertTo-Json -Compress -InputObject $AsepritePaths[0]
        $executable = ConvertTo-Json -Compress -InputObject $AsepritePaths[1]
        $generated = $generated.Replace('env_vars = ["ASEPRITE_MCP_ROOT", "ASEPRITE_PATH"]',
            "env = { ASEPRITE_MCP_ROOT = $mcp, ASEPRITE_PATH = $executable }")
    }
    return $generated
}

function Render-CodexHooks {
    $node = Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue
    if ($null -eq $node) { throw 'The Codex project-memory hook requires Node.js (node.exe).' }
    # Keep the command's stable path, including nvm's directory link, rather than resolving it.
    $nodePath = $node.Source
    foreach ($commandPath in @($nodePath, $CodexTarget)) {
        if (-not [IO.Path]::IsPathFullyQualified($commandPath) -or $commandPath -match '[\p{Cc}"%!]') {
            throw "Codex hook paths must be absolute and cannot contain quoting, control, or cmd.exe expansion characters: $commandPath"
        }
    }
    if ([IO.Path]::GetExtension($nodePath) -ne '.exe' -or -not [IO.File]::Exists($nodePath)) {
        throw "Expected an absolute Node executable path: $nodePath"
    }
    $scriptPath = Join-Path $CodexTarget 'hooks\project-memory-session-start.mjs'
    $hooks = [IO.File]::ReadAllText((Join-Path $Root 'codex/hooks.json')) | ConvertFrom-Json
    $handler = $hooks.hooks.SessionStart[0].hooks[0]
    $handler.command = "`"$nodePath`" `"$scriptPath`""
    return "$($hooks | ConvertTo-Json -Depth 100)`n"
}

function Invoke-Setup {
    if ($DeployOpenCode) { Install-OpenCodeIfMissing }
    if ($DeployCodex) { Install-CodexIfMissing }
    $memoryRoot = Resolve-MemoryPath
    $asepritePaths = @(Resolve-WindowsIntegrationPaths $DeployOpenCode)

    if ($DeployCodex) {
        $codexConfig = Render-CodexConfig $memoryRoot $asepritePaths
        $codexHooks = Render-CodexHooks
    }

    Set-AtomicText (Join-Path $HarnessTarget 'project-memory-root') $memoryRoot
    if ($asepritePaths.Count -eq 2) {
        Set-AtomicText (Join-Path $HarnessTarget 'aseprite-mcp-root') $asepritePaths[0]
        Set-AtomicText (Join-Path $HarnessTarget 'aseprite-executable') $asepritePaths[1]
    }
    New-ManagedLink (Join-Path $HarnessTarget 'project-memory.mjs') (Join-Path $Root 'shared/project-memory.mjs')
    foreach ($asset in @('skills', '.skill-lock.json', '.gitignore')) {
        New-ManagedLink (Join-Path $AgentsTarget $asset) (Join-Path $Root "agents/$asset")
    }
    if ($DeployOpenCode) {
        New-ManagedLink (Join-Path $OpenCodeTarget 'opencode.jsonc') (Join-Path $Root 'opencode/windows.jsonc')
        foreach ($asset in @('AGENTS.md', 'agents', 'plugins')) {
            New-ManagedLink (Join-Path $OpenCodeTarget $asset) (Join-Path $Root "opencode/$asset")
        }
        Remove-OwnedEntry (Join-Path $OpenCodeTarget 'opencode.json')
        Write-Host "OpenCode config is linked from $Root"
    }
    if ($DeployCodex) {
        Set-AtomicText (Join-Path $CodexTarget 'config.toml') $codexConfig
        Set-AtomicText (Join-Path $CodexTarget 'hooks.json') $codexHooks
        foreach ($asset in @('AGENTS.md', 'agents', 'hooks')) {
            New-ManagedLink (Join-Path $CodexTarget $asset) (Join-Path $Root "codex/$asset")
        }
        Write-Host "Codex config is deployed from $Root"
    }
    Write-Host "Canonical skills are deployed once at $AgentsTarget"
    Write-Host 'Restart each deployed agent host to load configuration, agents, skills, plugins, and hooks.'
}

if ($MyInvocation.InvocationName -ne '.') { Invoke-Setup }
