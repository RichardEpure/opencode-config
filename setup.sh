#!/usr/bin/env bash

set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
config_base="${XDG_CONFIG_HOME:-$HOME/.config}"
opencode_target="$config_base/opencode"
harness_target="$config_base/agent-harness"
codex_target="${CODEX_HOME:-$HOME/.codex}"
agents_target="$HOME/.agents"
target="both"
project_memory_root=""

fail() { printf '%s\n' "$*" >&2; exit 1; }
usage() { printf '%s\n' 'Usage: ./setup.sh [--target both|opencode|codex] [--project-memory-root PATH]'; }

parse_arguments() {
    while [ "$#" -gt 0 ]; do
        case "$1" in
            --target|--project-memory-root)
                [ "$#" -ge 2 ] && [ -n "$2" ] || fail "$1 requires a value."
                if [ "$1" = --target ]; then target="$2"; else project_memory_root="$2"; fi
                shift 2 ;;
            --help|-h) usage; exit 0 ;;
            *) usage >&2; fail "Unknown option: $1" ;;
        esac
    done
    case "$target" in
        both|opencode|codex) ;;
        *) fail "Invalid target: $target (expected both, opencode, or codex)" ;;
    esac
}

install_opencode_if_missing() {
    if command -v opencode >/dev/null 2>&1; then
        printf 'OpenCode is already installed.\n'
        return
    fi
    command -v curl >/dev/null 2>&1 || fail 'OpenCode is not installed and curl is unavailable.'
    printf 'Installing OpenCode with the official installer...\n'
    curl -fsSL https://opencode.ai/install | bash
    [ -x "$HOME/.opencode/bin/opencode" ] || fail 'The OpenCode installer did not create the expected binary.'
}

install_codex_if_missing() {
    if command -v codex >/dev/null 2>&1; then
        printf 'Codex is already installed.\n'
        return
    fi
    command -v curl >/dev/null 2>&1 || fail 'Codex is not installed and curl is unavailable.'
    printf 'Installing Codex with the official standalone installer...\n'
    curl -fsSL https://chatgpt.com/codex/install.sh | CODEX_NON_INTERACTIVE=1 sh
    local binary="${CODEX_INSTALL_DIR:-$HOME/.local/bin}/codex"
    [ -x "$binary" ] && "$binary" --version >/dev/null || fail 'The installed Codex command failed verification.'
}

canonical_memory_root() {
    local value="$1" canonical
    [[ "$value" == /* && "$value" != *[[:cntrl:]]* && "$value" != *[[:space:]] ]] || return 1
    [ -d "$value" ] || return 1
    canonical="$(cd -- "$value" && pwd -P)" || return 1
    [ "$value" = "$canonical" ] || return 1
    printf '%s\n' "$canonical"
}

resolve_memory_path() {
    local sidecar="$harness_target/project-memory-root" value
    if [ -n "$project_memory_root" ]; then
        canonical_memory_root "$project_memory_root" || fail 'Project-memory root must be an existing absolute canonical path without symbolic links.'
        return
    fi
    if [ -f "$sidecar" ] && [ ! -L "$sidecar" ]; then
        value="$(cat -- "$sidecar"; printf x)"
        value="${value%x}"
        # Preserve exact bytes: trailing newlines and NULs are invalid at runtime.
        if cmp -s -- "$sidecar" <(printf '%s' "$value") && canonical_memory_root "$value"; then return; fi
    fi
    while read -r -p 'Project-memory root directory: ' value; do
        if canonical_memory_root "$value"; then return; fi
        printf 'Directory must be an existing absolute canonical path without symbolic links.\n' >&2
    done
    return 1
}

managed_link() {
    # No trailing slash: unlink the owned entry, never its symlink target.
    rm -rf -- "$1"
    ln -s -- "$2" "$1"
}

atomic_write() {
    local path="$1" temporary
    temporary="$(mktemp "${path%/*}/.agent-harness.XXXXXX")"
    if printf '%s' "$2" > "$temporary" && {
        # Portable mv treats directory links as containers unless unlinked first.
        if [ -L "$path" ] || [ -d "$path" ]; then rm -rf -- "$path"; fi
    } && mv -f -- "$temporary" "$path"; then
        return
    fi
    rm -f -- "$temporary"
    return 1
}

render_codex_config() {
    local quoted="$1"
    quoted=${quoted//\\/\\\\}
    quoted=${quoted//\"/\\\"}
    TOML_ROOT="\"$quoted\"" awk '
        /^writable_roots = \[\]$/ { print "writable_roots = [" ENVIRON["TOML_ROOT"] "]"; next }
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
    parse_arguments "$@"
    if [ "$target" != codex ]; then install_opencode_if_missing; fi
    if [ "$target" != opencode ]; then install_codex_if_missing; fi
    local memory_root codex_config codex_hooks asset node_path
    memory_root="$(resolve_memory_path)"
    if [ "$target" != opencode ]; then
        node_path="$(command -v node)" || fail 'The Codex project-memory hook requires Node.js.'
        [[ "$node_path" == /* && -f "$node_path" && -x "$node_path" ]] || fail 'Node.js must resolve to an absolute executable path.'
        codex_config="$(render_codex_config "$memory_root")"
        codex_hooks="$(render_codex_hooks)"
    fi

    mkdir -p -- "$harness_target" "$agents_target"
    atomic_write "$harness_target/project-memory-root" "$memory_root"
    managed_link "$harness_target/project-memory.mjs" "$root/shared/project-memory.mjs"
    for asset in skills .skill-lock.json .gitignore; do
        managed_link "$agents_target/$asset" "$root/agents/$asset"
    done
    if [ "$target" != codex ]; then
        mkdir -p -- "$opencode_target"
        for asset in opencode.json AGENTS.md agents plugins; do
            managed_link "$opencode_target/$asset" "$root/opencode/$asset"
        done
        rm -rf -- "$opencode_target/opencode.jsonc"
        printf 'OpenCode config is linked from %s\n' "$root"
    fi
    if [ "$target" != opencode ]; then
        mkdir -p -- "$codex_target"
        atomic_write "$codex_target/config.toml" "$codex_config"$'\n'
        atomic_write "$codex_target/hooks.json" "$codex_hooks"$'\n'
        for asset in AGENTS.md agents hooks; do
            managed_link "$codex_target/$asset" "$root/codex/$asset"
        done
        printf 'Codex config is deployed from %s\n' "$root"
    fi
    printf 'Canonical skills are linked at %s\n' "$agents_target"
    printf 'Restart each deployed agent host to load the new configuration.\n'
}

if [[ "${BASH_SOURCE[0]}" == "$0" ]]; then
    main "$@"
fi
