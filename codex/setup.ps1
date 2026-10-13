#Requires -RunAsAdministrator
#Requires -Version 7.0

param()
if ($args.Count) { throw 'Codex setup takes no arguments.' }

. (Join-Path $PSScriptRoot '../shared/setup-common.ps1')
$CodexTarget = if ([string]::IsNullOrWhiteSpace($env:CODEX_HOME)) { Join-Path $HOME '.codex' } else { $env:CODEX_HOME }

function Install-CodexIfMissing {
    if (Get-Command codex -CommandType Application -ErrorAction SilentlyContinue) { return }
    $bin = if ([string]::IsNullOrWhiteSpace($env:CODEX_INSTALL_DIR)) {
        Join-Path $env:LOCALAPPDATA 'Programs\OpenAI\Codex\bin'
    } else { $env:CODEX_INSTALL_DIR }
    $binary = Join-Path $bin 'codex.exe'
    if (-not (Test-Path -LiteralPath $binary -PathType Leaf)) {
        $windowsPowerShell = Get-Command powershell.exe -CommandType Application -ErrorAction SilentlyContinue
        if ($null -eq $windowsPowerShell) { throw 'Codex is not installed and Windows PowerShell is unavailable.' }
        Write-Host 'Installing Codex with the official standalone installer...'
        $priorNonInteractive = $env:CODEX_NON_INTERACTIVE
        try {
            $env:CODEX_NON_INTERACTIVE = '1'
            & $windowsPowerShell.Source -NoLogo -NoProfile -ExecutionPolicy Bypass -Command `
                'irm https://chatgpt.com/codex/install.ps1 | iex'
            if ($LASTEXITCODE -ne 0) { throw "The Codex installer failed (exit code $LASTEXITCODE)." }
        } finally { $env:CODEX_NON_INTERACTIVE = $priorNonInteractive }
    }
    if (-not (Test-Path -LiteralPath $binary -PathType Leaf)) {
        throw "The Codex installer completed, but the expected command was not created at $binary."
    }
    Add-UserPath $bin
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
    } else {
        # Remove the server and its nested tool-policy tables, not other MCPs.
        $generated = [regex]::Replace($generated, '(?ms)^\[mcp_servers\.aseprite(?:\.[^\]\r\n]+)?\]\r?\n.*?(?=^\[|\z)', '')
    }
    return $generated
}

function Render-CodexHooks {
    $node = Get-Command node.exe -CommandType Application -ErrorAction SilentlyContinue
    if ($null -eq $node) { throw 'The Codex project-memory hook requires Node.js (node.exe).' }
    # Preserve the command's stable path, including nvm's directory link.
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
    $hooks.hooks.SessionStart[0].hooks[0].command = "`"$nodePath`" `"$scriptPath`""
    return "$($hooks | ConvertTo-Json -Depth 100)`n"
}

function Invoke-Setup {
    Install-CodexIfMissing
    $memoryRoot = Read-ExistingPath 'project-memory-root' 'Project-memory root directory'
    $asepritePaths = @(Resolve-AsepritePaths)
    $codexConfig = Render-CodexConfig $memoryRoot $asepritePaths
    $codexHooks = Render-CodexHooks

    Deploy-SharedAssets $memoryRoot $asepritePaths
    Set-Text (Join-Path $CodexTarget 'config.toml') $codexConfig
    Set-Text (Join-Path $CodexTarget 'hooks.json') $codexHooks
    foreach ($asset in @('AGENTS.md', 'agents', 'hooks')) {
        New-ManagedLink (Join-Path $CodexTarget $asset) (Join-Path $Root "codex/$asset")
    }
    Write-Host "Codex config is deployed from $Root"
    Write-Host 'Restart Codex to load configuration, agents, skills, and hooks.'
}

if ($MyInvocation.InvocationName -ne '.') { Invoke-Setup }
