#!/usr/bin/env bash

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
config_base="${XDG_CONFIG_HOME:-$HOME/.config}"
harness_target="$config_base/agent-harness"
agents_target="$HOME/.agents"

fail() { printf '%s\n' "$*" >&2; exit 1; }

canonical_memory_root() {
    local value="$1" canonical
    [[ "$value" == /* && "$value" != *[[:cntrl:]]* && "$value" != *[[:space:]] ]] || return 1
    [ -d "$value" ] || return 1
    canonical="$(cd -- "$value" && pwd -P)" || return 1
    [ "$value" = "$canonical" ] || return 1
    printf '%s\n' "$canonical"
}

existing_setup_path() {
    local value="$1" directory="$2" canonical="$3"
    if [ "$canonical" = true ]; then canonical_memory_root "$value"; return; fi
    [[ "$value" == /* && "$value" != *[[:cntrl:]]* && "$value" != *[[:space:]] ]] || return 1
    if [ "$directory" = true ]; then [ -d "$value" ]; else [ -f "$value" ]; fi || return 1
    printf '%s\n' "$value"
}

read_existing_path() {
    local name="$1" label="$2" directory="${3:-true}" optional="${4:-false}"
    local sidecar="$harness_target/$1" stored='' canonical=false answer value hint
    if [ "$name" = project-memory-root ]; then canonical=true; fi
    if [ -f "$sidecar" ] && [ ! -L "$sidecar" ]; then
        stored="$(cat -- "$sidecar"; printf x)"
        stored="${stored%x}"
        # Preserve exact bytes: trailing newlines and NULs are invalid at runtime.
        if ! cmp -s -- "$sidecar" <(printf '%s' "$stored") || ! existing_setup_path "$stored" "$directory" "$canonical" >/dev/null; then
            printf 'Stored %s is invalid and will not be used.\n' "$name" >&2
            stored=''
        fi
    fi
    hint='absolute path required'
    if [ -n "$stored" ]; then hint="$stored; Enter to reuse"; fi
    if [ "$optional" = true ]; then
        if [ -n "$stored" ]; then hint="$stored; Enter to reuse, skip to omit"; else hint='Enter or skip to omit'; fi
    fi
    while true; do
        # Prompts belong on stderr: stdout carries the selected path to the caller.
        printf '%s [%s]: ' "$label" "$hint" >&2
        IFS= read -r answer || fail "No input available for $label."
        if [ "$optional" = true ] && [[ "$answer" =~ ^[sS][kK][iI][pP]$ ]]; then return; fi
        value="${answer:-$stored}"
        if [ "$optional" = true ] && [ -z "$value" ]; then return; fi
        if existing_setup_path "$value" "$directory" "$canonical"; then return; fi
        printf 'Path must exist, be absolute, and have the correct file/directory type; memory roots must be canonical.\n' >&2
    done
}

resolve_aseprite_paths() {
    local directory executable
    directory="$(read_existing_path aseprite-mcp-root 'Aseprite MCP directory' true true)" || return 1
    [ -n "$directory" ] || return 0
    executable="$(read_existing_path aseprite-executable 'Aseprite executable' false true)" || return 1
    if [ -n "$executable" ]; then printf '%s\n%s\n' "$directory" "$executable"; fi
}

managed_link() {
    # No trailing slash: unlink the owned entry, never its symlink target.
    rm -rf -- "$1"
    ln -s -- "$2" "$1"
}

write_text() {
    local path="$1"
    mkdir -p -- "${path%/*}"
    rm -rf -- "$path"
    printf '%s' "$2" > "$path"
}

deploy_shared_assets() {
    local memory_root="$1" aseprite_paths="$2" asset
    mkdir -p -- "$harness_target" "$agents_target"
    write_text "$harness_target/project-memory-root" "$memory_root"
    # Skipping this host's MCP must not erase paths still used by the other host.
    if [ -n "$aseprite_paths" ]; then
        write_text "$harness_target/aseprite-mcp-root" "${aseprite_paths%%$'\n'*}"
        write_text "$harness_target/aseprite-executable" "${aseprite_paths#*$'\n'}"
    fi
    managed_link "$harness_target/project-memory.mjs" "$root/shared/project-memory.mjs"
    for asset in skills .skill-lock.json .gitignore; do
        managed_link "$agents_target/$asset" "$root/agents/$asset"
    done
    printf 'Canonical skills are linked at %s\n' "$agents_target"
}

toml_string() {
    local value="$1"
    value=${value//\\/\\\\}
    value=${value//\"/\\\"}
    printf '"%s"' "$value"
}
