#Requires -RunAsAdministrator
#Requires -Version 7.0

param()
if ($args.Count) { throw 'OpenCode setup takes no arguments.' }

. (Join-Path $PSScriptRoot '../shared/setup-common.ps1')
$OpenCodeTarget = Join-Path $ConfigBase 'opencode'

function Install-OpenCodeIfMissing {
    if (Get-Command opencode -CommandType Application -ErrorAction SilentlyContinue) { return }
    $bin = Join-Path $env:LOCALAPPDATA 'Programs\OpenCode\bin'
    $binary = Join-Path $bin 'opencode.exe'
    if (-not (Test-Path -LiteralPath $binary -PathType Leaf)) {
        $architecture = switch ([Runtime.InteropServices.RuntimeInformation]::OSArchitecture) {
            'Arm64' { 'arm64' }
            'X64' { if ([Runtime.Intrinsics.X86.Avx2]::IsSupported) { 'x64' } else { 'x64-baseline' } }
            default { throw 'OpenCode V2 supports Windows x64 and ARM64.' }
        }
        $url = "https://opencode.ai/update/api/latest/cli/opencode/opencode-windows-$architecture.zip"
        $temporary = Join-Path ([IO.Path]::GetTempPath()) "opencode-install.$([guid]::NewGuid().ToString('N'))"
        try {
            New-Item -ItemType Directory -Path $temporary -Force | Out-Null
            Write-Host 'Installing the official OpenCode V2 standalone CLI...'
            Invoke-WebRequest -Uri $url -OutFile (Join-Path $temporary 'opencode.zip')
            Expand-Archive -LiteralPath (Join-Path $temporary 'opencode.zip') -DestinationPath $temporary
            $downloaded = Join-Path $temporary 'opencode.exe'
            New-Item -ItemType Directory -Path $bin -Force | Out-Null
            Move-Item -LiteralPath $downloaded -Destination $binary
        } finally { Remove-Item -LiteralPath $temporary -Recurse -Force -ErrorAction SilentlyContinue }
    }
    Add-UserPath $bin
}

function Render-OpenCodeConfig([string[]]$AsepritePaths) {
    $config = [IO.File]::ReadAllText((Join-Path $Root 'opencode/opencode.json')) | ConvertFrom-Json -AsHashtable
    if ($AsepritePaths.Count -ne 2) { $config['mcp']['servers'].Remove('aseprite') }
    return "$($config | ConvertTo-Json -Depth 100)`n"
}

function Render-OpenCodeCli {
    $preset = [IO.File]::ReadAllText((Join-Path $Root 'opencode/cli.json')) | ConvertFrom-Json -AsHashtable
    $file = Join-Path $OpenCodeTarget 'cli.json'
    $item = Get-ExistingItem $file
    if ($null -ne $item -and $item.PSIsContainer) { throw "Expected an OpenCode CLI settings file: $file" }
    $config = if ($null -eq $item) { [ordered]@{} } else { [IO.File]::ReadAllText($file) | ConvertFrom-Json -AsHashtable }
    if ($config -isnot [Collections.IDictionary]) { throw "Expected a JSON object in $file" }
    if ($config.Contains('keybinds') -and $config['keybinds'] -isnot [Collections.IDictionary]) {
        throw "Expected a keybinds object in $file"
    }
    if (-not $config.Contains('$schema')) { $config['$schema'] = $preset['$schema'] }
    if (-not $config.Contains('keybinds')) { $config['keybinds'] = [ordered]@{} }
    foreach ($key in $preset['keybinds'].Keys) { $config['keybinds'][$key] = $preset['keybinds'][$key] }
    return "$($config | ConvertTo-Json -Depth 100)`n"
}

function Invoke-Setup {
    Install-OpenCodeIfMissing
    $memoryRoot = Read-ExistingPath 'project-memory-root' 'Project-memory root directory'
    $asepritePaths = @(Resolve-AsepritePaths)
    $openCodeConfig = Render-OpenCodeConfig $asepritePaths
    $openCodeCli = Render-OpenCodeCli

    Deploy-SharedAssets $memoryRoot $asepritePaths
    Set-Text (Join-Path $OpenCodeTarget 'cli.json') $openCodeCli
    Set-Text (Join-Path $OpenCodeTarget 'opencode.json') $openCodeConfig
    foreach ($asset in @('AGENTS.md', 'agents', 'plugins')) {
        New-ManagedLink (Join-Path $OpenCodeTarget $asset) (Join-Path $Root "opencode/$asset")
    }
    Remove-OwnedEntry (Join-Path $OpenCodeTarget 'opencode.jsonc')
    Write-Host "OpenCode config is deployed from $Root"
    Write-Host 'If the project-memory root changed, rerun Codex setup to update its writable-root grant.'
    Write-Host 'Run opencode service restart after setup, then reopen OpenCode.'
}

if ($MyInvocation.InvocationName -ne '.') { Invoke-Setup }
