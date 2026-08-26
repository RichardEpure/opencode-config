#Requires -RunAsAdministrator

[CmdletBinding()]
param(
    [string]$ProjectMemoryParent,
    [string]$ProjectMemoryRoot,
    [string]$AsepriteMcpRoot,
    [string]$AsepriteExecutable
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$Root = $PSScriptRoot
$ConfigTarget = Join-Path $HOME ".config\opencode"
$AgentsTarget = Join-Path $HOME ".agents"
$Timestamp = Get-Date -Format "yyyyMMdd-HHmmss"

function Get-ExistingItem([string]$Path)
{
    return Get-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
}

function Move-ToBackup([string]$Path)
{
    $backup = "$Path.pre-opencode-config-$Timestamp"
    Move-Item -LiteralPath $Path -Destination $backup
    Write-Host "Backed up $Path to $backup"
}

function Move-ContentsToBackup([string]$Path)
{
    $backup = "$Path.pre-opencode-config-$Timestamp"
    New-Item -ItemType Directory -Path $backup | Out-Null
    Get-ChildItem -LiteralPath $Path -Force | ForEach-Object {
        Move-Item -LiteralPath $_.FullName -Destination $backup -Force
    }
    Write-Host "Backed up the contents of $Path to $backup"
}

function Initialize-ConfigDirectory
{
    $item = Get-ExistingItem $ConfigTarget
    $marker = Join-Path $ConfigTarget ".opencode-config-managed"

    if ($null -ne $item -and -not (Test-Path -LiteralPath $marker))
    {
        if (-not [string]::IsNullOrEmpty([string]$item.LinkType))
        {
            Remove-Item -LiteralPath $ConfigTarget -Force
        }
        else
        {
            # OpenCode commonly holds this directory open as its working directory.
            Move-ContentsToBackup $ConfigTarget
        }
    }

    New-Item -ItemType Directory -Path $ConfigTarget -Force | Out-Null
}

function New-ManagedLink([string]$Path, [string]$Target)
{
    $item = Get-ExistingItem $Path
    if ($null -ne $item)
    {
        if ([string]::IsNullOrEmpty([string]$item.LinkType))
        {
            Move-ToBackup $Path
        }
        else
        {
            Remove-Item -LiteralPath $Path -Force
        }
    }

    $parent = Split-Path -Parent $Path
    New-Item -ItemType Directory -Path $parent -Force | Out-Null
    New-Item -ItemType SymbolicLink -Path $Path -Target (Resolve-Path -LiteralPath $Target) | Out-Null
}

function Initialize-AgentsDirectory
{
    $item = Get-ExistingItem $AgentsTarget
    $source = Join-Path $Root "agents"
    $marker = Join-Path $AgentsTarget ".opencode-config-managed"

    if ($null -ne $item -and -not [string]::IsNullOrEmpty([string]$item.LinkType))
    {
        New-ManagedLink $AgentsTarget $source
        return
    }

    if ($null -ne $item -and -not (Test-Path -LiteralPath $marker))
    {
        # OpenCode can hold this directory open while loading skills.
        Move-ContentsToBackup $AgentsTarget
    }

    New-Item -ItemType Directory -Path $AgentsTarget -Force | Out-Null
    Get-ChildItem -LiteralPath $source -Force | ForEach-Object {
        New-ManagedLink (Join-Path $AgentsTarget $_.Name) $_.FullName
    }
    Set-Content -LiteralPath $marker -Value $Root -NoNewline
}

function Read-ExistingPath([string]$Label, [string]$Default, [bool]$Directory)
{
    while ($true)
    {
        $answer = Read-Host "$Label [$Default]"
        $value = if ([string]::IsNullOrWhiteSpace($answer)) { $Default } else { $answer }
        $item = Get-Item -LiteralPath $value -ErrorAction SilentlyContinue
        if ($null -ne $item -and $item.PSIsContainer -eq $Directory)
        {
            return $item.FullName.TrimEnd([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)
        }
        Write-Warning "Path does not exist or has the wrong type: $value"
    }
}

function Get-NormalizedPath([string]$Path, [bool]$Directory)
{
    $item = Get-Item -LiteralPath $Path -ErrorAction Stop
    if ($item.PSIsContainer -ne $Directory)
    {
        throw "Path has the wrong type: $Path"
    }
    return $item.FullName.TrimEnd([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar)
}

function Resolve-ConfiguredPath(
    [string]$Configured,
    [string]$Label,
    [string]$Default,
    [bool]$Directory
)
{
    if (-not [string]::IsNullOrWhiteSpace($Configured))
    {
        return Get-NormalizedPath $Configured $Directory
    }
    return Read-ExistingPath $Label $Default $Directory
}

function Assert-NoFileSystemLinks([string]$Path)
{
    $fullPath = [IO.Path]::GetFullPath($Path)
    $pathRoot = [IO.Path]::GetPathRoot($fullPath)
    $current = $pathRoot
    $segments = $fullPath.Substring($pathRoot.Length).Split(
        [char[]]@([IO.Path]::DirectorySeparatorChar, [IO.Path]::AltDirectorySeparatorChar),
        [StringSplitOptions]::RemoveEmptyEntries
    )
    foreach ($segment in $segments)
    {
        $current = Join-Path $current $segment
        $item = Get-Item -LiteralPath $current -Force
        if (-not [string]::IsNullOrEmpty([string]$item.LinkType))
        {
            throw "Project-memory paths cannot traverse a symbolic link or junction: $current"
        }
    }
}

function Initialize-MemoryPaths
{
    $parentFile = Join-Path $ConfigTarget "project-memory-parent"
    $rootFile = Join-Path $ConfigTarget "project-memory-root"
    $defaultParent = Join-Path $HOME "OneDrive\Obsidian\notes"
    $defaultRoot = Join-Path $defaultParent "repos"
    $hasConfiguredPaths = -not [string]::IsNullOrWhiteSpace($ProjectMemoryParent) -or
        -not [string]::IsNullOrWhiteSpace($ProjectMemoryRoot)
    if ($hasConfiguredPaths -and
        ([string]::IsNullOrWhiteSpace($ProjectMemoryParent) -or [string]::IsNullOrWhiteSpace($ProjectMemoryRoot)))
    {
        throw "ProjectMemoryParent and ProjectMemoryRoot must be provided together."
    }
    if (-not $hasConfiguredPaths -and
        (Test-Path -LiteralPath $parentFile) -and (Test-Path -LiteralPath $rootFile))
    {
        $defaultParent = Get-Content -LiteralPath $parentFile -Raw
        $defaultRoot = Get-Content -LiteralPath $rootFile -Raw
        try
        {
            $parent = Get-NormalizedPath $defaultParent $true
            $memoryRoot = Get-NormalizedPath $defaultRoot $true
            Assert-NoFileSystemLinks $parent
            Assert-NoFileSystemLinks $memoryRoot
            $prefix = $parent + [IO.Path]::DirectorySeparatorChar
            if (-not $memoryRoot.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase))
            {
                throw "Project-memory root must be inside its protected parent directory."
            }
            return
        }
        catch
        {
            Write-Warning "Stored project-memory paths are invalid and must be configured again: $_"
        }
    }

    $parent = Resolve-ConfiguredPath $ProjectMemoryParent "Project-memory parent directory" $defaultParent $true
    $memoryRoot = Resolve-ConfiguredPath $ProjectMemoryRoot "Project-memory root directory" $defaultRoot $true
    Assert-NoFileSystemLinks $parent
    Assert-NoFileSystemLinks $memoryRoot
    $prefix = $parent + [IO.Path]::DirectorySeparatorChar
    if (-not $memoryRoot.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase))
    {
        throw "Project-memory root must be inside its protected parent directory."
    }

    Set-Content -LiteralPath $parentFile -Value $parent -NoNewline
    Set-Content -LiteralPath $rootFile -Value $memoryRoot -NoNewline
}

function Initialize-WindowsIntegrationPaths
{
    $mcpRootFile = Join-Path $ConfigTarget "aseprite-mcp-root"
    $executableFile = Join-Path $ConfigTarget "aseprite-executable"
    $defaultMcpRoot = "D:\Programming\Projects\aseprite-mcp"
    $defaultExecutable = "E:\Games\Steam\steamapps\common\Aseprite\Aseprite.exe"
    $hasConfiguredPaths = -not [string]::IsNullOrWhiteSpace($AsepriteMcpRoot) -or
        -not [string]::IsNullOrWhiteSpace($AsepriteExecutable)
    if ($hasConfiguredPaths -and
        ([string]::IsNullOrWhiteSpace($AsepriteMcpRoot) -or [string]::IsNullOrWhiteSpace($AsepriteExecutable)))
    {
        throw "AsepriteMcpRoot and AsepriteExecutable must be provided together."
    }
    if (-not $hasConfiguredPaths -and
        (Test-Path -LiteralPath $mcpRootFile) -and (Test-Path -LiteralPath $executableFile))
    {
        $defaultMcpRoot = Get-Content -LiteralPath $mcpRootFile -Raw
        $defaultExecutable = Get-Content -LiteralPath $executableFile -Raw
        try
        {
            $null = Get-NormalizedPath $defaultMcpRoot $true
            $null = Get-NormalizedPath $defaultExecutable $false
            return
        }
        catch
        {
            Write-Warning "Stored Aseprite paths are invalid and must be configured again: $_"
        }
    }

    $mcpRoot = Resolve-ConfiguredPath $AsepriteMcpRoot "Aseprite MCP directory" $defaultMcpRoot $true
    $executable = Resolve-ConfiguredPath $AsepriteExecutable "Aseprite executable" $defaultExecutable $false
    Set-Content -LiteralPath $mcpRootFile -Value $mcpRoot -NoNewline
    Set-Content -LiteralPath $executableFile -Value $executable -NoNewline
}

Initialize-ConfigDirectory
Initialize-MemoryPaths
Initialize-WindowsIntegrationPaths

New-ManagedLink (Join-Path $ConfigTarget "opencode.jsonc") (Join-Path $Root "opencode\windows.jsonc")
New-ManagedLink (Join-Path $ConfigTarget "AGENTS.md") (Join-Path $Root "opencode\AGENTS.md")
New-ManagedLink (Join-Path $ConfigTarget "agents") (Join-Path $Root "opencode\agents")
$portableConfig = Join-Path $ConfigTarget "opencode.json"
$portableConfigItem = Get-ExistingItem $portableConfig
if ($null -ne $portableConfigItem)
{
    if ([string]::IsNullOrEmpty([string]$portableConfigItem.LinkType))
    {
        Move-ToBackup $portableConfig
    }
    else
    {
        Remove-Item -LiteralPath $portableConfig -Force
    }
}
Set-Content -LiteralPath (Join-Path $ConfigTarget ".opencode-config-managed") -Value $Root -NoNewline

Initialize-AgentsDirectory

Write-Host "OpenCode config and skills are linked from $Root"
Write-Host "Restart OpenCode to load the deployed files."
