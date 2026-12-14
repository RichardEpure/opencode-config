# Agent Harness Config

## Setup

| Harness  | PowerShell             | Bash                     |
| -------- | ---------------------- | ------------------------ |
| OpenCode | `.\opencode\setup.ps1` | `bash opencode/setup.sh` |
| Codex    | `.\codex\setup.ps1`    | `bash codex/setup.sh`    |

On Windows, run PowerShell 7 as administrator.

Codex hooks require Node.js. The OpenCode Bash script also needs Node.js to merge existing CLI preferences. Setup doesn't install Node.js or MCP dependencies.

Setup prompts you for absolute paths. Press Enter to reuse a valid stored path when the prompt shows one.

- **Project memory (required):** Enter the path to an existing directory. The path must not contain symlinks or junctions.
- **Aseprite (optional):** Enter the path to the MCP server directory, then the path to the Aseprite executable. The integration requires both paths.

To skip Aseprite, type `skip` at either prompt. Pressing Enter when no stored path is shown also skips the integration. Skipping Aseprite preserves your stored paths and the other harness's configuration.

In OpenCode, the Godot and Aseprite MCP servers are disabled by default. Use `/mcps` to connect when you need them.

In Codex, review and trust the project-memory hook in `/hooks`.

## Deployment

Each script configures its own harness and the shared assets.

| Destination                                   | Managed entries                                                                            |
| --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `${XDG_CONFIG_HOME:-~/.config}/opencode`      | Generated `opencode.json` and merged `cli.json`; linked `AGENTS.md`, `agents/`, `plugins/` |
| `${CODEX_HOME:-~/.codex}`                     | Generated `config.toml`, `hooks.json`; linked `AGENTS.md`, `agents/`, `hooks/`             |
| `~/.agents`                                   | Linked `skills/`, `.skill-lock.json`, `.gitignore`                                         |
| `${XDG_CONFIG_HOME:-~/.config}/agent-harness` | Linked `project-memory.mjs`; stored machine paths                                          |

**Setup overwrites managed entries without making backups.**
