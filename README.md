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
  -ProjectMemoryRoot C:\path\to\project-memory `
  -AsepriteMcpRoot D:\path\to\aseprite-mcp `
  -AsepriteExecutable E:\path\to\Aseprite.exe
```

Linux:

```bash
./setup.sh
```

If the `opencode` command is missing, Linux uses the official OpenCode install
script and Windows installs the Chocolatey `opencode` package. The Windows
setup requires Chocolatey to already be available and does not install it.
Existing OpenCode installations are left unchanged.

The first installation backs up the contents of existing real
`~/.config/opencode` and `~/.agents` directories. Subsequent runs update the
managed links. Windows links the contents of `~/.agents` individually because
OpenCode can hold that directory open while loading skills. The global plugin
directory is linked from `opencode/plugins`.

The Linux setup prompts for the project-memory root. Windows defaults to the
current OneDrive project-memory location and also prompts for the local
Aseprite executable and MCP checkout. The selected paths are stored as
untracked machine-local files in `~/.config/opencode`. A runtime adapter reads
the memory-root sidecar and advertises the selected canonical directory in agent
system context with scoped permissions. It also resolves the deployed
`~/.agents/skills` link and grants read-only access to that installed skills
tree, regardless of the checkout location. Malformed or missing settings leave
project memory unavailable without agent access to the configuration directory.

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
