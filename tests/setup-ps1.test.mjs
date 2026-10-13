import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { copyFile, link, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"

const repository = fileURLToPath(new URL("../", import.meta.url))
// Load real helper/host function declarations via AST, never the elevated entrypoint.
const fixture = String.raw`
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$tokens = $errors = $null
$ast = [Management.Automation.Language.Parser]::ParseFile($env:SETUP_SCRIPT, [ref]$tokens, [ref]$errors)
if ($errors.Count) { throw ($errors | Out-String) }
if (-not $ast.ScriptRequirements.IsElevationRequired -or $ast.ScriptRequirements.RequiredPSVersion.Major -ne 7) { throw 'Missing requirements' }
if ($ast.ParamBlock.Parameters.Count) { throw 'Setup must not take parameters' }
$argumentGuard = $ast.EndBlock.Statements | Where-Object { $_.Extent.Text -like 'if ($args.Count)*' }
if (-not $argumentGuard) { throw 'Missing argument rejection' }
$helperAst = [Management.Automation.Language.Parser]::ParseFile($env:SETUP_COMMON, [ref]$tokens, [ref]$errors)
if ($errors.Count) { throw ($errors | Out-String) }
foreach ($scriptAst in @($helperAst, $ast)) {
    $functions = $scriptAst.FindAll({ param($n) $n -is [Management.Automation.Language.FunctionDefinitionAst] }, $false)
    . ([scriptblock]::Create(($functions.Extent.Text -join [Environment]::NewLine)))
}
$hostName = $env:SETUP_TARGET
$installerName = if ($hostName -eq 'opencode') { 'Install-OpenCodeIfMissing' } else { 'Install-CodexIfMissing' }
$realInstaller = (Get-Command $installerName).ScriptBlock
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
$prompts = [Collections.Generic.List[string]]::new()
function Read-Host([string]$Prompt) { $prompts.Add($Prompt); return '' }
function Check($Value, [string]$Message) { if (-not $Value) { throw $Message } }
function Put([string]$Path, [string]$Value) {
    $null = [IO.Directory]::CreateDirectory((Split-Path -Parent $Path))
    [IO.File]::WriteAllText($Path, $Value)
}
function Text([string]$Path, [string]$Value) { Check ([IO.File]::ReadAllText($Path) -ceq $Value) "Wrong contents: $Path" }
function Answers([string[]]$Values) {
    $script:answers = [Collections.Generic.Queue[string]]::new($Values)
}
$destinations = @($OpenCodeTarget, $CodexTarget, $AgentsTarget, $HarnessTarget)
foreach ($directory in $destinations + @($ProjectMemoryRoot, $AsepriteMcpRoot, $protected,
    "$Root/agents/skills", "$Root/opencode/agents", "$Root/opencode/plugins", "$Root/codex/agents", "$Root/codex/hooks")) {
    $null = [IO.Directory]::CreateDirectory($directory)
}
foreach ($directory in @($ProjectMemoryRoot, $AsepriteMcpRoot, $protected)) { Put "$directory/sentinel" 'external' }
Put $AsepriteExecutable 'executable'
foreach ($file in @('shared/project-memory.mjs', 'agents/skills/SKILL.md', 'agents/.skill-lock.json', 'agents/.gitignore',
    'opencode/AGENTS.md', 'codex/AGENTS.md', 'codex/hooks/project-memory-session-start.mjs')) { Put "$Root/$file" $file }
Put "$Root/agents/unowned.txt" 'do not deploy'
Put "$HarnessTarget/project-memory-root" $ProjectMemoryRoot
Put "$HarnessTarget/aseprite-mcp-root" $AsepriteMcpRoot
Put "$HarnessTarget/aseprite-executable" $AsepriteExecutable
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
    function New-Item([string]$ItemType, [string]$Path, [string]$Target, [switch]$Force) {
        if ($ItemType -eq 'SymbolicLink') {
            $PSBoundParameters.ItemType = if (Test-Path -LiteralPath $Target -PathType Container) { 'Junction' } else { 'HardLink' }
        }
        Microsoft.PowerShell.Management\New-Item @PSBoundParameters
    }
    [Console]::WriteLine('LINK_FALLBACK: junctions/hard links; file symlink coverage unavailable')
}
function Broken-Junction([string]$Path) {
    $missing = Join-Path $temporary ([guid]::NewGuid().ToString('N'))
    $null = [IO.Directory]::CreateDirectory($missing)
    New-Item -ItemType Junction -Path $Path -Target $missing | Out-Null
    [IO.Directory]::Delete($missing)
}
function Protected {
    foreach ($directory in @($ProjectMemoryRoot, $AsepriteMcpRoot, $protected)) { Text "$directory/sentinel" 'external' }
    Text $AsepriteExecutable 'executable'
    Text "$Root/agents/skills/SKILL.md" 'agents/skills/SKILL.md'
}
`

function scenario(name, body, target = "opencode") {
  test(name, { skip: process.platform !== "win32" }, async (t) => {
    const temporary = await mkdtemp(path.join(tmpdir(), "setup-ps1-test-"))
    t.after(() => rm(temporary, { recursive: true, force: true }))
    for (const file of ["codex/config.toml", "codex/hooks.json", "opencode/windows.jsonc", "opencode/cli.json"]) {
      const destination = path.join(temporary, "source", file)
      await mkdir(path.dirname(destination), { recursive: true })
      await copyFile(path.join(repository, file), destination)
    }
    const node = path.join(temporary, "Node & runtime", "node.exe")
    await mkdir(path.dirname(node))
    try { await link(process.execPath, node) } catch (error) {
      if (error.code !== "EXDEV") throw error
      await copyFile(process.execPath, node)
    }
    const runner = path.join(temporary, "fixture.ps1")
    await writeFile(runner, fixture + body)
    const home = path.join(temporary, "home")
    const result = spawnSync("pwsh", ["-NoLogo", "-NoProfile", "-NonInteractive", "-File", runner], {
      encoding: "utf8", timeout: 60_000, cwd: temporary,
      env: { ...process.env, SETUP_SCRIPT: path.join(repository, target, "setup.ps1"),
        SETUP_COMMON: path.join(repository, "shared", "setup-common.ps1"), SETUP_TARGET: target, SETUP_FIXTURE: temporary,
        HOME: home, USERPROFILE: home, APPDATA: path.join(home, "Roaming"), LOCALAPPDATA: path.join(home, "Local"),
        XDG_CONFIG_HOME: path.join(home, ".config"), CODEX_HOME: path.join(home, ".codex"), CODEX_INSTALL_DIR: path.join(home, "bin"),
        NODE_OPTIONS: "", NODE_PATH: "", NVM_HOME: path.join(temporary, "nvm"), NVM_SYMLINK: path.join(temporary, "nodejs") },
    })
    assert.ifError(result.error)
    if (result.stdout.includes("LINK_FALLBACK:")) t.diagnostic("No symlink privilege: junction/hard-link fallback; file symlink cases unavailable")
    assert.equal(result.status, 0, `${result.stdout}\n${result.stderr}`)
  })
}

for (const target of ["opencode", "codex"]) {
  scenario(`PowerShell ${target}: deployment, rerun, isolation and preservation`, String.raw`
$templates = @([IO.File]::ReadAllText("$Root/codex/config.toml"), [IO.File]::ReadAllText("$Root/codex/hooks.json"), [IO.File]::ReadAllText("$Root/opencode/windows.jsonc"))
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
Invoke-Setup
$generatedFiles = if ($hostName -eq 'opencode') { @("$OpenCodeTarget/opencode.jsonc", "$OpenCodeTarget/cli.json") } else { @("$CodexTarget/config.toml", "$CodexTarget/hooks.json") }
$first = @($generatedFiles | ForEach-Object { [IO.File]::ReadAllText($_) })
Invoke-Setup
for ($i = 0; $i -lt $generatedFiles.Count; $i++) { Text $generatedFiles[$i] $first[$i] }
Check (($installers -join ',') -eq "$hostName,$hostName") 'Wrong installer routing'
Check ($prompts.Count -eq 6) 'Valid stored paths must still prompt on every run'
Protected
foreach ($destination in $destinations) {
    foreach ($file in @('auth.json', 'sessions/one', 'local.txt', 'old.pre-agent-harness/sentinel',
        '.opencode-config-managed', '.agent-harness-config-managed', '.agent-harness-hooks-managed')) { Text "$destination/$file" 'unrelated' }
}
Text "$HarnessTarget/project-memory-root" $ProjectMemoryRoot
Text "$HarnessTarget/project-memory.mjs" 'shared/project-memory.mjs'
foreach ($asset in @('skills', '.skill-lock.json', '.gitignore')) { Check ((Get-Item "$AgentsTarget/$asset" -Force).LinkType) "Missing agents link: $asset" }
Check (-not (Test-Path "$AgentsTarget/unowned.txt")) 'Unowned source deployed'
if ($hostName -eq 'opencode') {
    $config = [IO.File]::ReadAllText("$OpenCodeTarget/opencode.jsonc") | ConvertFrom-Json
    Check ($config.mcp.servers.aseprite.cwd -eq '{file:../agent-harness/aseprite-mcp-root}') 'Wrong Aseprite cwd'
    Check $config.mcp.servers.aseprite.disabled 'Aseprite must remain disabled by default'
    Check $config.mcp.servers.'godot-ai'.disabled 'Godot must remain disabled by default'
    foreach ($asset in @('AGENTS.md', 'agents', 'plugins')) { Check ((Get-Item "$OpenCodeTarget/$asset").LinkType) "Missing OpenCode link: $asset" }
    Check (-not (Test-Path "$OpenCodeTarget/opencode.json")) 'Conflicting OpenCode config remains'
    Text "$CodexTarget/config.toml/nested/old" 'old'
} else {
    foreach ($asset in @('AGENTS.md', 'agents', 'hooks')) { Check ((Get-Item "$CodexTarget/$asset").LinkType) "Missing Codex link: $asset" }
    $config = [IO.File]::ReadAllText("$CodexTarget/config.toml")
    Check ($config.Contains('writable_roots = [' + (ConvertTo-Json -Compress $ProjectMemoryRoot) + ']')) 'Missing memory writable root'
    Check ($config.Contains('ASEPRITE_PATH = ' + (ConvertTo-Json -Compress $AsepriteExecutable))) 'Missing Aseprite environment'
    $handler = ([IO.File]::ReadAllText("$CodexTarget/hooks.json") | ConvertFrom-Json).hooks.SessionStart[0].hooks[0]
    Check ($handler.command -eq ('"' + $nodeSource + '" "' + "$CodexTarget\hooks\project-memory-session-start.mjs" + '"')) 'Wrong native hook command'
    Check ($null -eq $handler.PSObject.Properties['commandWindows']) 'Unexpected second hook command'
    Text "$OpenCodeTarget/AGENTS.md/nested/old" 'old'
}
foreach ($file in $generatedFiles) { Check (-not (Get-Item $file).LinkType) 'Generated file is a link' }
Check ($nodeLookups -eq $(if ($hostName -eq 'codex') { 2 } else { 0 })) 'Wrong Node prerequisite routing'
Check (@(Get-ChildItem $HOME -Recurse -Force -Filter '*.tmp').Count -eq 0) 'Temporary file leaked'
Check (@(Get-ChildItem $HOME -Recurse -Force -Filter '*pre-agent-harness*').Count -eq 4) 'Created backups'
Text "$Root/codex/config.toml" $templates[0]
Text "$Root/codex/hooks.json" $templates[1]
Text "$Root/opencode/windows.jsonc" $templates[2]
`, target)

  scenario(`PowerShell ${target}: required memory retries blanks and invalid paths, without hardcoded defaults`, String.raw`
Remove-OwnedEntry "$HarnessTarget/project-memory-root"
Answers @('', 'relative', $AsepriteExecutable, "$temporary/missing", $ProjectMemoryRoot, '', '')
function Read-Host([string]$Prompt) {
    Check ($installers.Count -eq 1) 'Installer must run before prompts'
    Check (-not (Test-Path "$AgentsTarget/skills")) 'Deployment started before prompts finished'
    $prompts.Add($Prompt)
    return $answers.Dequeue()
}
Invoke-Setup
Check ($answers.Count -eq 0) 'Missing prompts'
Text "$HarnessTarget/project-memory-root" $ProjectMemoryRoot
Protected
`, target)

  scenario(`PowerShell ${target}: prompts change previously valid stored paths`, String.raw`
$newMemory = Join-Path $temporary 'new memory'
$newMcp = Join-Path $temporary 'new mcp'
$newExe = Join-Path $temporary 'new.exe'
$null = [IO.Directory]::CreateDirectory($newMemory)
$null = [IO.Directory]::CreateDirectory($newMcp)
Put $newExe 'new executable'
Answers @($newMemory, $newMcp, $newExe)
function Read-Host([string]$Prompt) { return $answers.Dequeue() }
Invoke-Setup
Text "$HarnessTarget/project-memory-root" $newMemory
Text "$HarnessTarget/aseprite-mcp-root" $newMcp
Text "$HarnessTarget/aseprite-executable" $newExe
if ($hostName -eq 'codex') {
    Check ([IO.File]::ReadAllText("$CodexTarget/config.toml").Contains('writable_roots = [' + (ConvertTo-Json -Compress $newMemory) + ']')) 'Writable root was not updated'
}
Protected
`, target)

  for (const choice of ["absent", "skip-directory", "skip-executable", "missing-executable"]) {
    scenario(`PowerShell ${target}: optional Aseprite ${choice} omits the entire integration`, String.raw`
if ('CHOICE' -eq 'absent') {
    Remove-OwnedEntry "$HarnessTarget/aseprite-mcp-root"
    Remove-OwnedEntry "$HarnessTarget/aseprite-executable"
    Answers @('', '')
} elseif ('CHOICE' -eq 'missing-executable') {
    Remove-OwnedEntry "$HarnessTarget/aseprite-executable"
    Answers @('', '', '')
} elseif ('CHOICE' -eq 'skip-directory') { Answers @('', 'skip') }
else { Answers @('', '', 'skip') }
function Read-Host([string]$Prompt) { return $answers.Dequeue() }
Invoke-Setup
Check ($answers.Count -eq 0) 'Missing prompts'
if ($hostName -eq 'opencode') {
    $config = [IO.File]::ReadAllText("$OpenCodeTarget/opencode.jsonc") | ConvertFrom-Json -AsHashtable
    Check (-not $config['mcp']['servers'].Contains('aseprite')) 'Skipped Aseprite remains configured'
    Check $config['mcp']['servers']['godot-ai']['disabled'] 'Godot configuration was lost'
} else {
    $config = [IO.File]::ReadAllText("$CodexTarget/config.toml")
    Check ($config -notmatch '\[mcp_servers\.aseprite') 'Skipped Aseprite server or nested policy remains'
    Check ($config.Contains('[mcp_servers."godot-ai"]')) 'Godot configuration was lost'
}
if ('CHOICE' -ne 'absent') { Text "$HarnessTarget/aseprite-mcp-root" $AsepriteMcpRoot }
if ('CHOICE' -like 'skip-*') { Text "$HarnessTarget/aseprite-executable" $AsepriteExecutable }
Protected
`.replaceAll("CHOICE", choice), target)
  }

  scenario(`PowerShell ${target}: rejects arguments before installers or deployment`, String.raw`
$failure = $null
try { & ([scriptblock]::Create('param()' + [Environment]::NewLine + $argumentGuard.Extent.Text)) '-Target' 'both' } catch { $failure = $_ }
Check ($null -ne $failure -and "$failure" -match 'no arguments') 'Arguments were accepted'
Check ($installers.Count -eq 0) 'Installer ran during argument rejection'
`, target)

  scenario(`PowerShell ${target}: ignores the other harness's invalid paths and templates`, String.raw`
if ($hostName -eq 'opencode') { $unselected = 'codex'; $nodeSource = ''; $CodexTarget = $AsepriteExecutable }
else { $unselected = 'opencode'; $OpenCodeTarget = $AsepriteExecutable }
Remove-OwnedEntry "$Root/$unselected"
Invoke-Setup
Invoke-Setup
Check (($installers -join ',') -eq "$hostName,$hostName") 'Unselected installer ran'
Protected
`, target)

  scenario(`PowerShell ${target}: creates missing deployment containers`, String.raw`
foreach ($destination in $destinations) { Remove-OwnedEntry $destination }
Answers @($ProjectMemoryRoot, '', '')
function Read-Host { return $answers.Dequeue() }
Invoke-Setup
Text "$AgentsTarget/skills/SKILL.md" 'agents/skills/SKILL.md'
Text "$HarnessTarget/project-memory-root" $ProjectMemoryRoot
Protected
`, target)

  scenario(`PowerShell ${target}: entrypoint resolves helpers and environment homes from another directory`, String.raw`
$hostScript = [IO.File]::ReadAllText($env:SETUP_SCRIPT) -replace '(?m)^#Requires .*\r?\n', ''
Put "$Root/$hostName/setup.ps1" $hostScript
[IO.File]::Copy($env:SETUP_COMMON, "$Root/shared/setup-common.ps1")
$expectedRoot = $Root
$env:XDG_CONFIG_HOME = Join-Path $HOME 'custom config'
$env:CODEX_HOME = Join-Path $HOME 'custom codex'
. "$Root/$hostName/setup.ps1"
Check ($Root -eq $expectedRoot) 'Entrypoint depends on working directory'
Check ($HarnessTarget -eq (Join-Path $env:XDG_CONFIG_HOME 'agent-harness')) 'XDG_CONFIG_HOME was ignored'
if ($hostName -eq 'opencode') { Check ($OpenCodeTarget -eq (Join-Path $env:XDG_CONFIG_HOME 'opencode')) 'Wrong OpenCode home' }
else { Check ($CodexTarget -eq $env:CODEX_HOME) 'CODEX_HOME was ignored' }
Check ($installers.Count -eq 0) 'Dot-sourcing setup unexpectedly installed a harness'
`, target)

  scenario(`PowerShell ${target} then the other harness: optional MCP and shared deployment isolation`, String.raw`
$other = if ($hostName -eq 'opencode') { 'codex' } else { 'opencode' }
$repository = Split-Path -Parent (Split-Path -Parent $env:SETUP_SCRIPT)
$firstConfig = if ($hostName -eq 'opencode') { "$OpenCodeTarget/opencode.jsonc" } else { "$CodexTarget/config.toml" }
foreach ($selected in @($hostName, $other, $hostName)) {
    $selectedAst = [Management.Automation.Language.Parser]::ParseFile("$repository/$selected/setup.ps1", [ref]$tokens, [ref]$errors)
    $functions = $selectedAst.FindAll({ param($n) $n -is [Management.Automation.Language.FunctionDefinitionAst] }, $false)
    . ([scriptblock]::Create(($functions.Extent.Text -join [Environment]::NewLine)))
    function Install-OpenCodeIfMissing { $installers.Add('opencode') }
    function Install-CodexIfMissing { $installers.Add('codex') }
    Answers $(if ($selected -eq $other) { @('', 'skip') } else { @('', '', '') })
    function Read-Host { return $answers.Dequeue() }
    Invoke-Setup
    if ($installers.Count -eq 1) { $snapshot = [IO.File]::ReadAllText($firstConfig) }
    else { Text $firstConfig $snapshot }
}
Check (($installers -join ',') -eq "$hostName,$other,$hostName") 'Wrong setup ordering'
Text "$HarnessTarget/aseprite-mcp-root" $AsepriteMcpRoot
Text "$HarnessTarget/aseprite-executable" $AsepriteExecutable
Check ((Get-Item "$OpenCodeTarget/AGENTS.md").LinkType) 'OpenCode assets missing'
Check ((Get-Item "$CodexTarget/AGENTS.md").LinkType) 'Codex assets missing'
Protected
`, target)
}

scenario("PowerShell invalid sidecars prompt instead of being reused", String.raw`
Put "$HarnessTarget/project-memory-root" ($ProjectMemoryRoot + [char]10)
Put "$HarnessTarget/aseprite-mcp-root" ($AsepriteMcpRoot + ' ')
Remove-OwnedEntry "$HarnessTarget/aseprite-executable"
New-Item -ItemType Junction -Path "$HarnessTarget/aseprite-executable" -Target $protected | Out-Null
Answers @($ProjectMemoryRoot, $AsepriteMcpRoot, $AsepriteExecutable)
function Read-Host { return $answers.Dequeue() }
Invoke-Setup
Text "$HarnessTarget/project-memory-root" $ProjectMemoryRoot
Text "$HarnessTarget/aseprite-mcp-root" $AsepriteMcpRoot
Text "$HarnessTarget/aseprite-executable" $AsepriteExecutable
Protected
`)

for (const badPath of [
  '"relative"', '"$temporary/missing"', '$AsepriteExecutable', '"$ProjectMemoryRoot "',
  '"$temporary/memory-alias"', '"$temporary/memory-alias/child"',
]) {
  scenario(`PowerShell rejects noncanonical or invalid memory paths: ${badPath}`, `
New-Item -ItemType Junction -Path "$temporary/memory-alias" -Target $ProjectMemoryRoot | Out-Null
$null = [IO.Directory]::CreateDirectory("$ProjectMemoryRoot/child")
$failure = $null
try { Get-SetupPath ${badPath} $true $true } catch { $failure = $_ }
Check ($null -ne $failure) 'Invalid memory path was accepted'
Protected
`)
}

scenario("PowerShell memory accepts cloud placeholders and MCP paths permit directory links", String.raw`
$getExisting = (Get-Command Get-ExistingItem).ScriptBlock
function Get-ExistingItem([string]$Path) {
    $item = & $getExisting $Path
    if ($Path -in @($ProjectMemoryRoot, "$HarnessTarget\project-memory-root")) {
        return [pscustomobject]@{ PSIsContainer = $item.PSIsContainer; Attributes = $item.Attributes -bor [IO.FileAttributes]::ReparsePoint; LinkType = $null }
    }
    return $item
}
Check ((Read-ExistingPath 'project-memory-root' 'Project-memory root directory') -eq $ProjectMemoryRoot) 'Cloud memory setting rejected'
New-Item -ItemType Junction -Path "$temporary/aseprite-link" -Target $AsepriteMcpRoot | Out-Null
Check ((Get-SetupPath "$temporary/aseprite-link") -eq "$temporary\aseprite-link") 'MCP directory link was rejected or canonicalized'
Protected
`)

scenario("PowerShell Codex rejects unsafe Node and hook command paths before writes", String.raw`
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
Text "$HarnessTarget/project-memory-root" $ProjectMemoryRoot
Protected
`, "codex")

scenario("PowerShell native Codex hook bypasses project shims and follows a retargeted stable Node junction", String.raw`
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
Protected
`, "codex")

scenario("PowerShell ordinary text writes replace owned entries without following their links", String.raw`
$states = @('file', 'directory', 'live-directory-link', 'broken-directory-link', 'hard-link')
if ($realSymlinks) { $states += @('live-file-link', 'broken-file-link') }
foreach ($state in $states) {
    $config = "$CodexTarget/$state"
    switch ($state) {
        file { Put $config 'old' }
        directory {
            Put "$config/nested/old" 'old'
            New-Item -ItemType Junction -Path "$config/nested/external" -Target $protected | Out-Null
        }
        live-directory-link { New-Item -ItemType Junction -Path $config -Target $protected | Out-Null }
        broken-directory-link { Broken-Junction $config }
        hard-link { New-Item -ItemType HardLink -Path $config -Target "$protected/sentinel" | Out-Null }
        live-file-link { New-Item -ItemType SymbolicLink -Path $config -Target "$protected/sentinel" | Out-Null }
        broken-file-link { New-Item -ItemType SymbolicLink -Path $config -Target "$temporary/missing-file" | Out-Null }
    }
    Set-Text $config 'generated Ω'
    Text $config 'generated Ω'
    Check (-not (Get-Item $config).LinkType) 'Generated file is still linked'
    Check ([Convert]::ToHexString([IO.File]::ReadAllBytes($config)) -eq [Convert]::ToHexString([Text.UTF8Encoding]::new($false).GetBytes('generated Ω'))) 'Wrong UTF-8 bytes or unexpected BOM'
    Protected
}
Set-Text "$CodexTarget/new/parent/config.txt" 'exact text'
Text "$CodexTarget/new/parent/config.txt" 'exact text'
Check (@(Get-ChildItem $CodexTarget -Recurse -Force -Filter '*.tmp').Count -eq 0) 'Temporary file leaked'
`)

scenario("PowerShell ordinary text writes report I/O failures", String.raw`
Put "$temporary/parent-file" 'not a directory'
$failure = $null
try { Set-Text "$temporary/parent-file/config.txt" 'new' } catch { $failure = $_ }
Check ($null -ne $failure) 'Write failure was ignored'
Text "$temporary/parent-file" 'not a directory'
`)

scenario("PowerShell merges CLI keybinds without replacing other preferences", String.raw`
Put "$OpenCodeTarget/cli.json" '{ "theme": { "name": "tokyonight", "mode": "dark" }, "keybinds": { "app.exit": "ctrl+d", "agent.cycle": "f8" } }'
Invoke-Setup
Invoke-Setup
$config = [IO.File]::ReadAllText("$OpenCodeTarget/cli.json") | ConvertFrom-Json
Check ($config.theme.name -eq 'tokyonight' -and $config.theme.mode -eq 'dark') 'CLI appearance was replaced'
Check ($config.keybinds.'app.exit' -eq 'ctrl+d') 'Unrelated CLI keybind was replaced'
Check (($config.keybinds.'agent.cycle' -join ',') -eq 'tab,shift+tab') 'Missing Tab override'
Check ($config.'$schema' -eq 'https://opencode.ai/v2/cli.json') 'Missing CLI schema'
Check (-not (Get-Item "$OpenCodeTarget/cli.json").LinkType) 'CLI settings must not be a preset link'
`)

scenario("PowerShell malformed CLI preferences stop deployment before writes", String.raw`
foreach ($text in @('invalid', '[]', 'null', '{ "keybinds": false }', '{ "keybinds": null }')) {
    Put "$OpenCodeTarget/cli.json" $text
    $failure = $null
    try { Invoke-Setup } catch { $failure = $_ }
    Check ($null -ne $failure) 'Invalid CLI preferences were overwritten'
    Text "$OpenCodeTarget/cli.json" $text
    Check (-not (Test-Path "$AgentsTarget/skills")) 'Deployment started before CLI validation'
}
`)

for (const target of ["opencode", "codex"]) {
  scenario(`PowerShell ${target}: existing commands are reused without invocation or download`, String.raw`
function Unexpected-Harness { throw 'Setup must not invoke the installed harness' }
function Get-Command { return [pscustomobject]@{ Source = 'Unexpected-Harness' } }
function Invoke-WebRequest { throw 'Unexpected download' }
& $realInstaller
& $realInstaller
`, target)
}

scenario("PowerShell OpenCode standalone installation cleans staging and reuses an off-PATH binary", String.raw`
function Get-Command { return $null }
$downloads = 0
function Invoke-WebRequest([string]$Uri, [string]$OutFile) {
    $script:downloads++
    $script:downloadUrl = $Uri
    $script:downloadDirectory = Split-Path -Parent $OutFile
    Put $OutFile 'archive'
}
function Expand-Archive([string]$LiteralPath, [string]$DestinationPath) { Put "$DestinationPath/opencode.exe" 'standalone' }
function Add-UserPath([string]$Directory) { $script:installedBin = $Directory }
& $realInstaller
& $realInstaller
Check ($downloadUrl -match '^https://opencode.ai/update/api/latest/cli/opencode/opencode-windows-(x64|x64-baseline|arm64)\.zip$') 'Wrong standalone artifact'
Check (-not (Test-Path $downloadDirectory)) 'Installation staging leaked'
Text "$installedBin/opencode.exe" 'standalone'
Check ($downloads -eq 1) 'Off-PATH binary was reinstalled'
`)

scenario("PowerShell Codex standalone installer runs once and restores its environment", String.raw`
$installs = 0
$env:CODEX_NON_INTERACTIVE = 'prior'
function Test-StandaloneInstaller([switch]$NoLogo, [switch]$NoProfile, [string]$ExecutionPolicy, [string]$Command) {
    Check ($env:CODEX_NON_INTERACTIVE -eq '1') 'Installer must be noninteractive'
    Check ($Command -eq 'irm https://chatgpt.com/codex/install.ps1 | iex') 'Wrong official installer'
    $script:installs++
    $null = [IO.Directory]::CreateDirectory($env:CODEX_INSTALL_DIR)
    Put "$env:CODEX_INSTALL_DIR/codex.exe" 'standalone'
    $global:LASTEXITCODE = 0
}
function Get-Command([string]$Name) {
    if ($Name -eq 'powershell.exe') { return [pscustomobject]@{ Source = 'Test-StandaloneInstaller' } }
    if ($Name -ne 'codex') { throw "Unexpected lookup: $Name" }
}
function Add-UserPath([string]$Directory) { Check ($Directory -eq $env:CODEX_INSTALL_DIR) 'Wrong install directory' }
& $realInstaller
& $realInstaller
Check ($installs -eq 1) 'Existing off-PATH Codex was reinstalled'
Check ($env:CODEX_NON_INTERACTIVE -eq 'prior') 'Installer environment was not restored'
Text "$env:CODEX_INSTALL_DIR/codex.exe" 'standalone'
`, "codex")
