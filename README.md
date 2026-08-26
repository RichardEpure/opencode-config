# OpenCode Config

Private, cross-platform deployment for global OpenCode configuration, custom
agents, and skills.

## Install

Windows, from an elevated PowerShell session:

```powershell
.\setup.ps1
```

For unattended Windows setup, pass all machine-local paths explicitly:

```powershell
.\setup.ps1 `
  -ProjectMemoryParent C:\path\to\vault `
  -ProjectMemoryRoot C:\path\to\vault\repos `
  -AsepriteMcpRoot D:\path\to\aseprite-mcp `
  -AsepriteExecutable E:\path\to\Aseprite.exe
```

Linux:

```bash
./setup.sh
```

The first installation backs up the contents of existing real
`~/.config/opencode` and `~/.agents` directories. Subsequent runs update the
managed links. Windows links the contents of `~/.agents` individually because
OpenCode can hold that directory open while loading skills.

The Linux setup prompts for the protected project-memory parent directory and
the narrower project-memory root. Windows defaults to the current OneDrive
locations and also prompts for the local Aseprite executable and MCP checkout.
The selected paths are stored as untracked machine-local files in
`~/.config/opencode`.

Linux deploys the portable `opencode.json`. Windows deploys the complete
Windows-specific `windows.jsonc`; OpenCode selects one config file rather than
merging both names.

## Update

Pulling this checkout updates linked configuration and skills immediately:

```bash
git pull --ff-only
```

Run the platform setup script again only when deployment links or local path
settings change. Restart OpenCode after every config, agent, or skill update;
running sessions do not reload them.
