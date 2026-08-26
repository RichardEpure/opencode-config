# OpenCode Config

Private, cross-platform deployment for global OpenCode configuration, custom
agents, and skills.

## Install

Windows, from an elevated PowerShell session:

```powershell
.\setup.ps1
```

Linux:

```bash
./setup.sh
```

The first installation backs up existing real `~/.config/opencode` and
`~/.agents` directories. Subsequent runs update the managed links.

The Linux setup prompts for the protected project-memory parent directory and
the narrower project-memory root. Windows defaults to the current OneDrive
locations and also prompts for the local Aseprite executable and MCP checkout.
The selected paths are stored as untracked machine-local files in
`~/.config/opencode`.

## Update

Pulling this checkout updates linked configuration and skills immediately:

```bash
git pull --ff-only
```

Run the platform setup script again only when deployment links or local path
settings change. Restart OpenCode after every config, agent, or skill update;
running sessions do not reload them.
