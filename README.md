# Agent Harness Config

## Setup

| Harness  | PowerShell             | Bash                     |
| -------- | ---------------------- | ------------------------ |
| OpenCode | `.\opencode\setup.ps1` | `bash opencode/setup.sh` |
| Codex    | `.\codex\setup.ps1`    | `bash codex/setup.sh`    |

- **Windows:** elevated PowerShell 7.
- **Node.js:** required for Codex hooks and Bash OpenCode setup when merging existing CLI preferences.

Setup does not install Node.js or MCP dependencies.

Setup always prompts for paths:

- **Project memory:** an existing absolute directory without symlinks/junctions. Blank reuses a valid stored root; otherwise a path is required.
- **Aseprite:** optional MCP directory and executable. Blank reuses a valid stored path, or skips when none exists; `skip` always skips the integration. Skipping either path omits Aseprite without erasing stored paths or changing the other harness's configuration.

After setup:

- **OpenCode:** run `opencode service restart`, then reopen the client.
- **Codex:** restart, then review/trust the project-memory hook in `/hooks`.

## Deployment

Each script configures only its harness plus shared assets.

| Destination                                   | Managed entries                                                                            |
| --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `${XDG_CONFIG_HOME:-~/.config}/opencode`      | Generated platform config and merged `cli.json`; linked `AGENTS.md`, `agents/`, `plugins/` |
| `${CODEX_HOME:-~/.codex}`                     | Generated `config.toml`, `hooks.json`; linked `AGENTS.md`, `agents/`, `hooks/`             |
| `~/.agents`                                   | Linked `skills/`, `.skill-lock.json`, `.gitignore`                                         |
| `${XDG_CONFIG_HOME:-~/.config}/agent-harness` | Linked `project-memory.mjs`; stored machine paths                                          |

**Managed entries are overwritten without backups.**
