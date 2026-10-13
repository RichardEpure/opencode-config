#!/usr/bin/env bash

set -euo pipefail

source "$(dirname -- "${BASH_SOURCE[0]}")/../shared/setup-common.sh"
codex_target="${CODEX_HOME:-$HOME/.codex}"

install_codex_if_missing() {
    if command -v codex >/dev/null 2>&1; then
        printf 'Codex is already installed.\n'
        return
    fi
    local binary="${CODEX_INSTALL_DIR:-$HOME/.local/bin}/codex"
    if [ ! -x "$binary" ]; then
        command -v curl >/dev/null 2>&1 || fail 'Codex is not installed and curl is unavailable.'
        printf 'Installing Codex with the official standalone installer...\n'
        curl -fsSL https://chatgpt.com/codex/install.sh | CODEX_NON_INTERACTIVE=1 sh
    fi
    [ -x "$binary" ] || fail 'The Codex installer did not create the expected binary.'
    export PATH="${binary%/*}:$PATH"
}

render_codex_config() {
    local memory="$1" paths="$2" mcp='' executable=''
    if [ -n "$paths" ]; then
        mcp="$(toml_string "${paths%%$'\n'*}")"
        executable="$(toml_string "${paths#*$'\n'}")"
    fi
    TOML_ROOT="$(toml_string "$memory")" TOML_MCP="$mcp" TOML_EXECUTABLE="$executable" awk '
        /^\[mcp_servers\.aseprite(\.|\])/ { aseprite = 1 }
        /^\[/ && !/^\[mcp_servers\.aseprite(\.|\])/ { aseprite = 0 }
        aseprite && ENVIRON["TOML_MCP"] == "" { next }
        /^writable_roots = \[\]$/ { print "writable_roots = [" ENVIRON["TOML_ROOT"] "]"; next }
        /^env_vars = \["ASEPRITE_MCP_ROOT", "ASEPRITE_PATH"\]$/ {
            print "env = { ASEPRITE_MCP_ROOT = " ENVIRON["TOML_MCP"] ", ASEPRITE_PATH = " ENVIRON["TOML_EXECUTABLE"] " }"; next
        }
        { print }
    ' "$root/codex/config.toml"
}

render_codex_hooks() {
    local template
    template="$(cat -- "$root/codex/hooks.json")" || return 1
    "$node_path" --input-type=module - "$template" "$node_path" "$codex_target/hooks/project-memory-session-start.mjs" <<'JS'
const [text, node, script] = process.argv.slice(2);
const quote = value => "'" + value.replaceAll("'", "'\\''") + "'";
const command = quote(node) + " " + quote(script);
process.stdout.write(text.replace('"__AGENT_HARNESS_HOOK_COMMAND__"', () => JSON.stringify(command)));
JS
}

main() {
    [ "$#" -eq 0 ] || fail 'Codex setup takes no arguments.'
    install_codex_if_missing
    local memory_root aseprite_paths codex_config codex_hooks asset node_path
    memory_root="$(read_existing_path project-memory-root 'Project-memory root directory')"
    aseprite_paths="$(resolve_aseprite_paths)"
    node_path="$(command -v node)" || fail 'The Codex project-memory hook requires Node.js.'
    [[ "$node_path" == /* && -f "$node_path" && -x "$node_path" ]] || fail 'Node.js must resolve to an absolute executable path.'
    codex_config="$(render_codex_config "$memory_root" "$aseprite_paths")"
    codex_hooks="$(render_codex_hooks)"

    deploy_shared_assets "$memory_root" "$aseprite_paths"
    mkdir -p -- "$codex_target"
    write_text "$codex_target/config.toml" "$codex_config"$'\n'
    write_text "$codex_target/hooks.json" "$codex_hooks"$'\n'
    for asset in AGENTS.md agents hooks; do
        managed_link "$codex_target/$asset" "$root/codex/$asset"
    done
    printf 'Codex config is deployed from %s\n' "$root"
    printf 'Restart Codex to load the new configuration.\n'
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then main "$@"; fi
