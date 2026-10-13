#!/usr/bin/env bash

set -euo pipefail

source "$(dirname -- "${BASH_SOURCE[0]}")/../shared/setup-common.sh"
opencode_target="$config_base/opencode"

install_opencode_if_missing() {
    if command -v opencode >/dev/null 2>&1; then
        printf 'OpenCode is already installed.\n'
        return
    fi
    local binary="$HOME/.opencode/bin/opencode"
    if [ ! -x "$binary" ]; then
        command -v curl >/dev/null 2>&1 || fail 'OpenCode is not installed and curl is unavailable.'
        printf 'Installing OpenCode with the official installer...\n'
        curl -fsSL https://opencode.ai/v2/install | bash
    fi
    [ -x "$binary" ] || fail 'The OpenCode installer did not create the expected binary.'
    export PATH="${binary%/*}:$PATH"
}

render_opencode_config() {
    if [ -n "$1" ]; then cat -- "$root/opencode/opencode.json"; return; fi
    # The repository template keeps the optional server first, at this indentation.
    # Strip its complete block without requiring Node just to omit an MCP.
    awk '
        /^      "aseprite": \{$/ { skipping = 1; found++; next }
        skipping && /^      },?$/ { skipping = 0; next }
        !skipping { print }
        END { if (skipping || found != 1) exit 1 }
    ' "$root/opencode/opencode.json"
}

render_opencode_cli() {
    local template file="$opencode_target/cli.json" node
    template="$(cat -- "$root/opencode/cli.json")" || return 1
    if [ ! -e "$file" ] && [ ! -L "$file" ]; then
        printf '%s' "$template"
        return
    fi
    [ -f "$file" ] || fail "Expected an OpenCode CLI settings file: $file"
    node="$(command -v node)" || fail 'Merging existing OpenCode CLI preferences requires Node.js.'
    [[ "$node" == /* && -f "$node" && -x "$node" ]] || fail 'Node.js must resolve to an absolute executable path.'
    "$node" --input-type=module - "$(cat -- "$file")" "$template" <<'JS'
const [text, template] = process.argv.slice(2);
const config = JSON.parse(text);
const preset = JSON.parse(template);
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
if (!object(config) || ('keybinds' in config && !object(config.keybinds))) {
    throw new Error('OpenCode CLI preferences and keybinds must be JSON objects.');
}
const original = JSON.stringify(config);
config.$schema ??= preset.$schema;
config.keybinds = { ...config.keybinds, ...preset.keybinds };
process.stdout.write(JSON.stringify(config) === original ? text : JSON.stringify(config, null, 2));
JS
}

main() {
    [ "$#" -eq 0 ] || fail 'OpenCode setup takes no arguments.'
    install_opencode_if_missing
    local memory_root aseprite_paths opencode_config opencode_cli asset
    memory_root="$(read_existing_path project-memory-root 'Project-memory root directory')"
    aseprite_paths="$(resolve_aseprite_paths)"
    opencode_config="$(render_opencode_config "$aseprite_paths")"
    opencode_cli="$(render_opencode_cli)"

    deploy_shared_assets "$memory_root" "$aseprite_paths"
    mkdir -p -- "$opencode_target"
    write_text "$opencode_target/cli.json" "$opencode_cli"$'\n'
    write_text "$opencode_target/opencode.json" "$opencode_config"$'\n'
    for asset in AGENTS.md agents plugins; do
        managed_link "$opencode_target/$asset" "$root/opencode/$asset"
    done
    rm -rf -- "$opencode_target/opencode.jsonc"
    printf 'OpenCode config is deployed from %s\n' "$root"
    printf 'If the project-memory root changed, rerun Codex setup to update its writable-root grant.\n'
    printf 'Run opencode service restart after setup, then reopen OpenCode.\n'
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then main "$@"; fi
