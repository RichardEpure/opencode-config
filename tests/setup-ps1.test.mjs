import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { copyFile, link, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const repository = fileURLToPath(new URL("../", import.meta.url))
// Load only real function declarations via AST, never the admin entrypoint or host configuration.
const fixture = String.raw`
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$tokens = $errors = $null
$ast = [Management.Automation.Language.Parser]::ParseFile($env:SETUP_SCRIPT, [ref]$tokens, [ref]$errors)
if ($errors.Count) { throw ($errors | Out-String) }
if (-not $ast.ScriptRequirements.IsElevationRequired -or $ast.ScriptRequirements.RequiredPSVersion.Major -ne 7) { throw 'Missing requirements' }
$functions = $ast.FindAll({ param($n) $n -is [Management.Automation.Language.FunctionDefinitionAst] }, $false)
. ([scriptblock]::Create(($functions.Extent.Text -join [Environment]::NewLine)))
$temporary = $env:SETUP_FIXTURE
Set-Variable HOME (Join-Path $temporary 'home') -Force
$Root = Join-Path $temporary 'source'
$OpenCodeTarget = Join-Path $HOME '.config/opencode'
$HarnessTarget = Join-Path $HOME '.config/agent-harness'
$CodexTarget = Join-Path $HOME "Codex & user's config"
$AgentsTarget = Join-Path $HOME '.agents'
$ProjectMemoryRoot = Join-Path $temporary 'memory & notes'
$AsepriteMcpRoot = Join-Path $temporary 'aseprite source'
$AsepriteExecutable = Join-Path $temporary 'Aseprite.exe'
$protected = Join-Path $temporary 'protected'
$DeployOpenCode = $DeployCodex = $true
$installers = [Collections.Generic.List[string]]::new()
function Install-OpenCodeIfMissing { $installers.Add('opencode') }
function Install-CodexIfMissing { $installers.Add('codex') }
$nodeSource = Join-Path $temporary 'Node & runtime/node.exe'
$nodeLookups = 0
function Get-Command([string]$Name, [string]$CommandType, [string]$ErrorAction) {
    if ($Name -eq 'node.exe') {
        Check ($CommandType -eq 'Application') 'Node lookup must exclude functions and scripts'
        $script:nodeLookups++
        if ($nodeSource) { return [pscustomobject]@{ Source = $nodeSource } }
        return
    }
    Microsoft.PowerShell.Core\Get-Command @PSBoundParameters
}
function Read-Host { throw 'Unexpected prompt' }
function Check($Value, [string]$Message) { if (-not $Value) { throw $Message } }
function Put([string]$Path, [string]$Value) {
    $null = [IO.Directory]::CreateDirectory((Split-Path -Parent $Path))
    [IO.File]::WriteAllText($Path, $Value)
}
function Text([string]$Path, [string]$Value) { Check ([IO.File]::ReadAllText($Path) -ceq $Value) "Wrong contents: $Path" }
$destinations = @($OpenCodeTarget, $CodexTarget, $AgentsTarget, $HarnessTarget)
foreach ($directory in $destinations + @($ProjectMemoryRoot, $AsepriteMcpRoot, $protected,
    "$Root/agents/skills", "$Root/opencode/agents", "$Root/opencode/plugins", "$Root/codex/agents", "$Root/codex/hooks")) {
    $null = [IO.Directory]::CreateDirectory($directory)
}
foreach ($directory in @($ProjectMemoryRoot, $AsepriteMcpRoot, $protected)) { Put "$directory/sentinel" 'external' }
Put $AsepriteExecutable 'executable'
foreach ($file in @('shared/project-memory.mjs', 'agents/skills/SKILL.md', 'agents/.skill-lock.json', 'agents/.gitignore',
    'opencode/AGENTS.md', 'codex/AGENTS.md', 'codex/hooks/project-memory-session-start.mjs')) { Put "$Root/$file" $file }
Put "$Root/opencode/windows.jsonc" '{ /* trusted linked config */ "model": "test/model" }'
Put "$Root/codex/hooks.json" '{ "hooks": { "SessionStart": [{ "hooks": [{ "type": "command", "command": "placeholder", "timeout": 5 }] }] } }'
Put "$Root/agents/unowned.txt" 'do not deploy'
$owned = @("$OpenCodeTarget/opencode.jsonc", "$OpenCodeTarget/opencode.json", "$OpenCodeTarget/AGENTS.md", "$OpenCodeTarget/agents", "$OpenCodeTarget/plugins",
    "$CodexTarget/config.toml", "$CodexTarget/hooks.json", "$CodexTarget/AGENTS.md", "$CodexTarget/agents", "$CodexTarget/hooks",
    "$AgentsTarget/skills", "$AgentsTarget/.skill-lock.json", "$AgentsTarget/.gitignore", "$HarnessTarget/project-memory.mjs")
$realSymlinks = $true
try {
    New-Item -ItemType SymbolicLink -Path "$temporary/probe" -Target $AsepriteExecutable | Out-Null
    Remove-OwnedEntry "$temporary/probe"
} catch {
    if ("$_" -notmatch 'privilege|permission|access.*denied|administrator') { throw }
    $realSymlinks = $false
    # Substitute only link creation. Real deletion still exercises nested/broken junctions.
    function New-Item([string]$ItemType, [string]$Path, [string]$Target, [switch]$Force) {
        if ($ItemType -eq 'SymbolicLink') {
            $PSBoundParameters.ItemType = if (Test-Path -LiteralPath $Target -PathType Container) { 'Junction' } else { 'HardLink' }
        }
        Microsoft.PowerShell.Management\New-Item @PSBoundParameters
    }
    [Console]::WriteLine('LINK_FALLBACK: junctions/hard links; file symlink and broken file symlink coverage unavailable')
}
function Broken-Junction([string]$Path) {
    $missing = Join-Path $temporary ([guid]::NewGuid().ToString('N'))
    $null = [IO.Directory]::CreateDirectory($missing)
    New-Item -ItemType Junction -Path $Path -Target $missing | Out-Null
    [IO.Directory]::Delete($missing)
}
function Protected {
    foreach ($directory in @("$temporary/memory & notes", "$temporary/aseprite source", $protected)) { Text "$directory/sentinel" 'external' }
    Text "$temporary/Aseprite.exe" 'executable'
    Text "$Root/agents/skills/SKILL.md" 'agents/skills/SKILL.md'
}
`

function scenario(name, body) {
  test(name, { skip: process.platform !== "win32" }, async (t) => {
    const temporary = await mkdtemp(path.join(tmpdir(), "setup-ps1-test-"))
    t.after(() => rm(temporary, { recursive: true, force: true }))
    await mkdir(path.join(temporary, "source", "codex"), { recursive: true })
    const node = path.join(temporary, "Node & runtime", "node.exe")
    await mkdir(path.dirname(node))
    try { await link(process.execPath, node) } catch (error) {
      if (error.code !== "EXDEV") throw error
      await copyFile(process.execPath, node)
    }
    await copyFile(path.join(repository, "codex", "config.toml"), path.join(temporary, "source", "codex", "config.toml"))
    const runner = path.join(temporary, "fixture.ps1")
    await writeFile(runner, fixture + body)
    const home = path.join(temporary, "home")
    const result = spawnSync("pwsh", ["-NoLogo", "-NoProfile", "-NonInteractive", "-File", runner], {
      encoding: "utf8", timeout: 60_000, cwd: temporary,
      env: { ...process.env, SETUP_SCRIPT: path.join(repository, "setup.ps1"), SETUP_FIXTURE: temporary,
        HOME: home, USERPROFILE: home, APPDATA: path.join(home, "Roaming"), LOCALAPPDATA: path.join(home, "Local"),
        XDG_CONFIG_HOME: path.join(home, ".config"), CODEX_HOME: path.join(home, ".codex"), CODEX_INSTALL_DIR: path.join(home, "bin"),
        NODE_OPTIONS: "", NODE_PATH: "", NVM_HOME: path.join(temporary, "nvm"), NVM_SYMLINK: path.join(temporary, "nodejs") },
    })
    assert.ifError(result.error)
    if (result.stdout.includes("LINK_FALLBACK:")) t.diagnostic("No symlink privilege: junction/hard-link fallback; file symlink cases unavailable")
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
  })
}

for (const target of ["both", "opencode", "codex"]) {
  scenario(`PowerShell ${target}: full deployment, repeat, routing and preservation`, String.raw`
$templates = @([IO.File]::ReadAllText("$Root/codex/config.toml"), [IO.File]::ReadAllText("$Root/codex/hooks.json"))
foreach ($destination in $destinations) {
    foreach ($file in @('auth.json', 'sessions/one', 'local.txt', 'old.pre-agent-harness/sentinel',
        '.opencode-config-managed', '.agent-harness-config-managed', '.agent-harness-hooks-managed')) { Put "$destination/$file" 'unrelated' }
}
foreach ($entry in $owned) { Put "$entry/nested/old" 'old'; New-Item -ItemType Junction -Path "$entry/nested/external" -Target $protected | Out-Null }
Remove-OwnedEntry "$AgentsTarget/.gitignore"
Broken-Junction "$AgentsTarget/.gitignore"
if ($realSymlinks) {
    Remove-OwnedEntry "$AgentsTarget/.skill-lock.json"
    New-Item -ItemType SymbolicLink -Path "$AgentsTarget/.skill-lock.json" -Target "$temporary/missing-file" | Out-Null
}
$DeployOpenCode = 'TARGET' -ne 'codex'
$DeployCodex = 'TARGET' -ne 'opencode'
if (-not $DeployOpenCode) { $AsepriteMcpRoot = $AsepriteExecutable = '' }
Invoke-Setup
$ProjectMemoryRoot = $AsepriteMcpRoot = $AsepriteExecutable = ''
Invoke-Setup
Check (($installers -join ',') -eq 'INSTALLERS') 'Wrong installer routing'
Protected
foreach ($destination in $destinations) {
    foreach ($file in @('auth.json', 'sessions/one', 'local.txt', 'old.pre-agent-harness/sentinel',
        '.opencode-config-managed', '.agent-harness-config-managed', '.agent-harness-hooks-managed')) { Text "$destination/$file" 'unrelated' }
}
Text "$HarnessTarget/project-memory-root" "$temporary\memory & notes"
Text "$HarnessTarget/project-memory.mjs" 'shared/project-memory.mjs'
foreach ($asset in @('skills', '.skill-lock.json', '.gitignore')) { Check ((Get-Item "$AgentsTarget/$asset" -Force).LinkType) "Missing agents link: $asset" }
Check (-not (Test-Path "$AgentsTarget/unowned.txt")) 'Unowned source deployed'
if ($DeployOpenCode) {
    Text "$OpenCodeTarget/opencode.jsonc" ([IO.File]::ReadAllText("$Root/opencode/windows.jsonc"))
    foreach ($asset in @('AGENTS.md', 'agents', 'plugins')) { Check ((Get-Item "$OpenCodeTarget/$asset").LinkType) "Missing OpenCode link: $asset" }
    Check (-not (Test-Path "$OpenCodeTarget/opencode.json")) 'Conflicting OpenCode config remains'
    Text "$HarnessTarget/aseprite-mcp-root" "$temporary\aseprite source"
    Text "$HarnessTarget/aseprite-executable" "$temporary\Aseprite.exe"
} else { Text "$OpenCodeTarget/AGENTS.md/nested/old" 'old' }
if ($DeployCodex) {
    foreach ($asset in @('AGENTS.md', 'agents', 'hooks')) { Check ((Get-Item "$CodexTarget/$asset").LinkType) "Missing Codex link: $asset" }
    $config = [IO.File]::ReadAllText("$CodexTarget/config.toml")
    Check ($config.Contains('writable_roots = [' + (ConvertTo-Json -Compress "$temporary\memory & notes") + ']')) 'Missing memory writable root'
    $expected = if ($DeployOpenCode) { 'ASEPRITE_PATH = ' + (ConvertTo-Json -Compress "$temporary\Aseprite.exe") } else { 'env_vars = ["ASEPRITE_MCP_ROOT", "ASEPRITE_PATH"]' }
    Check ($config.Contains($expected)) 'Wrong Aseprite configuration'
    $handler = ([IO.File]::ReadAllText("$CodexTarget/hooks.json") | ConvertFrom-Json).hooks.SessionStart[0].hooks[0]
    $hookPath = "$CodexTarget\hooks\project-memory-session-start.mjs"
    Check ($handler.command -eq ('"' + $nodeSource + '" "' + $hookPath + '"')) 'Wrong native hook command'
    Check ($null -eq $handler.PSObject.Properties['commandWindows']) 'Unexpected second hook command'
    foreach ($file in @('config.toml', 'hooks.json')) { Check (-not (Get-Item "$CodexTarget/$file").LinkType) 'Generated file is a link' }
} else { Text "$CodexTarget/config.toml/nested/old" 'old' }
Check ($nodeLookups -eq $(if ($DeployCodex) { 2 } else { 0 })) 'Wrong Node prerequisite routing'
Check (@(Get-ChildItem $HOME -Recurse -Force -Filter '*.tmp').Count -eq 0) 'Temporary file leaked'
Check (@(Get-ChildItem $HOME -Recurse -Force -Filter '*pre-agent-harness*').Count -eq 4) 'Created backups'
Text "$Root/codex/config.toml" $templates[0]
Text "$Root/codex/hooks.json" $templates[1]
`.replaceAll("TARGET", target).replace("INSTALLERS", target === "both" ? "opencode,codex,opencode,codex" : `${target},${target}`))
}

scenario("PowerShell prompts use defaults, reject invalid sidecars, then reuse regular paths", String.raw`
$default = Join-Path $HOME 'OneDrive/Obsidian/notes/repos'
$null = [IO.Directory]::CreateDirectory($default)
Put "$HarnessTarget/project-memory-root" ($ProjectMemoryRoot + [char]10)
Put "$HarnessTarget/aseprite-mcp-root" ($AsepriteMcpRoot + ' ')
New-Item -ItemType Junction -Path "$HarnessTarget/aseprite-executable" -Target $protected | Out-Null
$ProjectMemoryRoot = $AsepriteMcpRoot = $AsepriteExecutable = ''
$answers = [Collections.Generic.Queue[string]]::new([string[]]@('relative', '', "$temporary\aseprite source", "$temporary\Aseprite.exe"))
function Read-Host([string]$Prompt) {
    Check ($installers.Count -eq 2) 'Installers must run before prompts'
    Check (-not (Test-Path "$AgentsTarget/skills")) 'Deployment started before prompts finished'
    if ($answers.Count -ge 3) { Check ($Prompt.Contains($default)) 'Wrong memory default' }
    return $answers.Dequeue()
}
Invoke-Setup
Check ($answers.Count -eq 0) 'Missing prompts'
Text "$HarnessTarget/project-memory-root" $default
function Read-Host { throw 'Valid regular sidecar was not reused' }
Invoke-Setup
Protected
`)

for (const change of [
  '$ProjectMemoryRoot = "$temporary/missing"', '$AsepriteExecutable = "$temporary/missing.exe"', "$AsepriteExecutable = ''",
  '$ProjectMemoryRoot = "relative"', '$ProjectMemoryRoot = $AsepriteExecutable', '$AsepriteExecutable = $AsepriteMcpRoot',
  '$AsepriteMcpRoot = $AsepriteExecutable', '$AsepriteMcpRoot = "relative"',
  'Broken-Junction "$temporary/missing-aseprite"; $AsepriteMcpRoot = "$temporary/missing-aseprite"',
  'New-Item -ItemType Junction -Path "$temporary/memory-alias" -Target $ProjectMemoryRoot | Out-Null; $ProjectMemoryRoot = "$temporary/memory-alias"',
  'New-Item -ItemType Junction -Path "$temporary/memory-alias" -Target $temporary | Out-Null; $ProjectMemoryRoot = "$temporary/memory-alias/memory & notes"',
]) {
  scenario(`PowerShell validates chosen memory/Aseprite paths: ${change}`, `
foreach ($entry in $owned) { Put $entry 'untouched' }
${change}
$failure = $null
try { Invoke-Setup } catch { $failure = $_ }
Check ($null -ne $failure -and "$failure" -match 'exist|together|canonical|type|absolute') "Unexpected result: $failure"
foreach ($entry in $owned) { Text $entry 'untouched' }
Check (-not (Test-Path "$HarnessTarget/project-memory-root")) 'Sidecar written before rejection'
Protected
`)
}

scenario("PowerShell memory accepts cloud placeholders and Aseprite permits directory links", String.raw`
Put "$HarnessTarget/project-memory-root" $ProjectMemoryRoot
$getExisting = (Get-Command Get-ExistingItem).ScriptBlock
function Get-ExistingItem([string]$Path) {
    $item = & $getExisting $Path
    if ($Path -in @($ProjectMemoryRoot, "$HarnessTarget\project-memory-root")) {
        return [pscustomobject]@{
            PSIsContainer = $item.PSIsContainer
            Attributes = $item.Attributes -bor [IO.FileAttributes]::ReparsePoint
            LinkType = $null
        }
    }
    return $item
}
$ProjectMemoryRoot = Get-SetupPath $ProjectMemoryRoot $true $true
Check ((Get-StoredPath 'project-memory-root' $true) -eq $ProjectMemoryRoot) 'Cloud memory setting rejected'
New-Item -ItemType Junction -Path "$temporary/aseprite-link" -Target $AsepriteMcpRoot | Out-Null
$AsepriteMcpRoot = "$temporary/aseprite-link"
$paths = @(Resolve-WindowsIntegrationPaths $true)
Check ($paths[0] -eq "$temporary\aseprite-link") 'Aseprite directory link was rejected or canonicalized'
Protected
`)

scenario("PowerShell creates missing deployment containers", String.raw`
foreach ($destination in $destinations) { Remove-OwnedEntry $destination }
Invoke-Setup
Text "$AgentsTarget/skills/SKILL.md" 'agents/skills/SKILL.md'
Text "$HarnessTarget/project-memory-root" $ProjectMemoryRoot
Protected
`)

for (const target of ["opencode", "codex"]) {
  scenario(`PowerShell ${target} ignores unselected host paths, templates and prerequisites`, String.raw`
$DeployOpenCode = 'TARGET' -eq 'opencode'
$DeployCodex = -not $DeployOpenCode
if ($DeployOpenCode) {
    $unselected = 'codex'
    $nodeSource = ''
} else {
    $unselected = 'opencode'
    $AsepriteMcpRoot = $AsepriteExecutable = ''
}
$config = if ($DeployOpenCode) { 'config.toml' } else { 'windows.jsonc' }
Put "$Root/$unselected/$config" 'invalid config'
Invoke-Setup
Remove-OwnedEntry "$Root/$unselected"
if ($DeployOpenCode) { $CodexTarget = $AsepriteExecutable } else { $OpenCodeTarget = "$temporary/Aseprite.exe" }
Invoke-Setup
Broken-Junction "$HOME/unselected-link"
if ($DeployOpenCode) { $CodexTarget = "$HOME/unselected-link" } else { $OpenCodeTarget = "$HOME/unselected-link" }
Invoke-Setup
if ($DeployOpenCode) { $CodexTarget = 'relative/%CONFIG%!"' } else { $OpenCodeTarget = 'relative/%CONFIG%!"' }
Invoke-Setup
Check (($installers -join ',') -eq 'TARGET,TARGET,TARGET,TARGET') 'Unselected installer ran'
Check ($nodeLookups -eq $(if ($DeployCodex) { 4 } else { 0 })) 'Unselected Node prerequisite ran'
Text "$HarnessTarget/project-memory-root" $ProjectMemoryRoot
Protected
`.replaceAll("TARGET", target))
}

scenario("PowerShell Codex rejects missing/non-executable Node and unsafe command quoting before writes", String.raw`
$DeployOpenCode = $false
$validNode = $nodeSource
$validCodex = $CodexTarget
foreach ($entry in $owned) { Put $entry 'untouched' }
foreach ($badNode in @('', 'relative.exe', "$temporary/missing.exe", $temporary, "$temporary/node.cmd")) {
    Put "$temporary/node.cmd" '@exit /b 99'
    $nodeSource = $badNode
    $failure = $null
    try { Invoke-Setup } catch { $failure = $_ }
    Check ($null -ne $failure -and "$failure" -match 'Node|executable|absolute') "Unexpected Node result: $failure"
}
$nodeSource = $validNode
foreach ($character in @('"', '%', '!', [string][char]0, [string][char]10, [string][char]127, [string][char]0x85)) {
    $CodexTarget = "$HOME/bad$($character)config"
    $failure = $null
    try { Invoke-Setup } catch { $failure = $_ }
    Check ($null -ne $failure -and "$failure" -match 'quoting|control|expansion') "Unexpected quoting result: $failure"
}
$CodexTarget = $validCodex
foreach ($character in @('%', '!')) {
    $nodeSource = "$temporary/node$($character).exe"
    New-Item -ItemType HardLink -Path $nodeSource -Target $validNode | Out-Null
    $failure = $null
    try { Invoke-Setup } catch { $failure = $_ }
    Check ($null -ne $failure -and "$failure" -match 'expansion') "Unexpected Node quoting result: $failure"
}
foreach ($entry in $owned) { Text $entry 'untouched' }
Check (-not (Test-Path "$HarnessTarget/project-memory-root")) 'Sidecar written before rejection'
Protected
`)

scenario("PowerShell native Codex hook bypasses project shims and follows a retargeted stable Node junction", String.raw`
$DeployOpenCode = $false
$AsepriteMcpRoot = $AsepriteExecutable = ''
foreach ($version in @('v1', 'v2')) {
    $directory = Join-Path $temporary "nvm/$version"
    $null = [IO.Directory]::CreateDirectory($directory)
    New-Item -ItemType HardLink -Path "$directory/node.exe" -Target $nodeSource | Out-Null
    Put "$directory/version.txt" $version
}
New-Item -ItemType Junction -Path $env:NVM_SYMLINK -Target "$temporary/nvm/v1" | Out-Null
$nodeSource = Join-Path $env:NVM_SYMLINK 'node.exe'
Put "$Root/codex/hooks/project-memory-session-start.mjs" @'
import { readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
const executable = realpathSync(process.execPath);
console.log(JSON.stringify({ executable, version: readFileSync(path.join(path.dirname(executable), 'version.txt'), 'utf8'), cwd: process.cwd() }));
'@
Invoke-Setup
$generated = [IO.File]::ReadAllText("$CodexTarget/hooks.json")
$handler = ($generated | ConvertFrom-Json).hooks.SessionStart[0].hooks[0]
Check ($handler.command.StartsWith('"' + $nodeSource + '" ')) 'Stable Node path was canonicalized'
Check ($null -eq $handler.PSObject.Properties['commandWindows']) 'Unexpected second hook command'
$project = Join-Path $temporary "project & user's work"
foreach ($shim in @('node.cmd', 'node.bat')) { Put "$project/$shim" ("@echo SHADOW>shadow-ran" + [Environment]::NewLine + '@exit /b 99') }
foreach ($version in @('v1', 'v2')) {
    if ($version -eq 'v2') {
        [IO.Directory]::Delete($env:NVM_SYMLINK)
        New-Item -ItemType Junction -Path $env:NVM_SYMLINK -Target "$temporary/nvm/v2" | Out-Null
    }
    $start = [Diagnostics.ProcessStartInfo]::new()
    $start.FileName = (Get-Command cmd.exe -CommandType Application).Source
    $start.Arguments = '/d /s /c "' + $handler.command + '"'
    $start.WorkingDirectory = $project
    $start.Environment['PATH'] = $project
    $start.UseShellExecute = $false
    $start.RedirectStandardOutput = $start.RedirectStandardError = $true
    $process = [Diagnostics.Process]::Start($start)
    try {
        $output = $process.StandardOutput.ReadToEnd()
        $stderr = $process.StandardError.ReadToEnd()
        $process.WaitForExit()
        Check ($process.ExitCode -eq 0) "Native hook failed: $stderr"
    } finally { $process.Dispose() }
    $probe = $output | ConvertFrom-Json
    Check ($probe.version -eq $version) "Wrong linked Node version: $output"
    Check ($probe.executable -eq "$temporary\nvm\$version\node.exe") "Wrong executable directory: $output"
    Check ($probe.cwd -eq $project) 'Hook did not execute in the temp project'
    Check (-not (Test-Path "$project/shadow-ran")) 'Project Node shim executed'
    Text "$CodexTarget/hooks.json" $generated
}
Text "$temporary/nvm/v1/version.txt" 'v1'
Text "$temporary/nvm/v2/version.txt" 'v2'
Protected
`)

scenario("PowerShell atomic text preserves a locked file and cleans staging files", String.raw`
$config = "$CodexTarget/config.toml"
Set-AtomicText $config 'old'
$lock = [IO.File]::Open($config, 'Open', 'Read', 'Read')
try {
    $failed = $false
    try { Set-AtomicText $config 'new' } catch { $failed = $true }
    Check $failed 'Expected rename failure'
    Text $config 'old'
} finally { $lock.Dispose() }
Set-AtomicText $config 'new'
Text $config 'new'
Check (@(Get-ChildItem $CodexTarget -Force).Count -eq 1) 'Backup or staging file leaked'
`)
