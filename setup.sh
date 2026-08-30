#!/usr/bin/env bash

set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
config_target="${XDG_CONFIG_HOME:-$HOME/.config}/opencode"
agents_target="$HOME/.agents"
timestamp="$(date +%Y%m%d-%H%M%S)"

install_opencode_if_missing() {
    if command -v opencode >/dev/null 2>&1; then
        printf 'OpenCode is already installed.\n'
        return
    fi
    if ! command -v curl >/dev/null 2>&1; then
        printf 'OpenCode is not installed and curl is unavailable.\n' >&2
        return 1
    fi

    printf 'OpenCode is not installed. Running the official installer...\n'
    curl -fsSL https://opencode.ai/install | bash
    if [ ! -x "$HOME/.opencode/bin/opencode" ]; then
        printf 'The OpenCode installer completed, but the expected binary was not created.\n' >&2
        return 1
    fi
}

move_to_backup() {
    local path="$1"
    local backup="${path}.pre-opencode-config-${timestamp}"
    mv -- "$path" "$backup"
    printf 'Backed up %s to %s\n' "$path" "$backup"
}

initialize_config_directory() {
    local marker="$config_target/.opencode-config-managed"
    if { [ -e "$config_target" ] || [ -L "$config_target" ]; } && [ ! -f "$marker" ]; then
        if [ -L "$config_target" ]; then
            rm -- "$config_target"
        else
            move_to_backup "$config_target"
        fi
    fi
    mkdir -p -- "$config_target"
}

managed_link() {
    local path="$1"
    local target="$2"
    remove_or_backup "$path"
    mkdir -p -- "$(dirname -- "$path")"
    ln -s -- "$target" "$path"
}

remove_or_backup() {
    local path="$1"
    if [ -e "$path" ] || [ -L "$path" ]; then
        if [ -L "$path" ]; then
            rm -- "$path"
        else
            move_to_backup "$path"
        fi
    fi
}

read_directory() {
    local label="$1"
    local value
    local canonical
    while true; do
        read -r -p "$label: " value
        if [ -d "$value" ]; then
            canonical="$(realpath -- "$value")"
            if [ "$value" = "$canonical" ]; then
                printf '%s\n' "$canonical"
                return
            fi
            printf 'Directory must be an absolute canonical path without symbolic links: %s\n' "$value" >&2
            continue
        fi
        printf 'Directory does not exist: %s\n' "$value" >&2
    done
}

write_memory_root() {
    local root_file="$1"
    local memory_root="$2"
    local temporary
    temporary="$(mktemp "$config_target/project-memory-root.XXXXXX")"
    printf '%s' "$memory_root" > "$temporary"
    mv -f -- "$temporary" "$root_file"
}

initialize_memory_path() {
    local root_file="$config_target/project-memory-root"
    local legacy_parent_file="$config_target/project-memory-parent"
    rm -f -- "$legacy_parent_file"
    if [ -f "$root_file" ]; then
        local stored_root
        stored_root="$(cat -- "$root_file")"
        if [ -d "$stored_root" ] \
            && [ "$stored_root" = "$(realpath -- "$stored_root")" ]; then
            write_memory_root "$root_file" "$stored_root"
            return
        fi
        printf 'Stored project-memory root is invalid and must be configured again.\n' >&2
    fi

    local memory_root
    memory_root="$(read_directory 'Project-memory root directory')"

    write_memory_root "$root_file" "$memory_root"
}

install_opencode_if_missing
initialize_config_directory
initialize_memory_path

managed_link "$config_target/opencode.json" "$root/opencode/opencode.json"
managed_link "$config_target/AGENTS.md" "$root/opencode/AGENTS.md"
managed_link "$config_target/agents" "$root/opencode/agents"
managed_link "$config_target/plugins" "$root/opencode/plugins"

remove_or_backup "$config_target/opencode.jsonc"
managed_link "$agents_target" "$root/agents"

printf '%s' "$root" > "$config_target/.opencode-config-managed"
printf 'OpenCode config and skills are linked from %s\n' "$root"
printf 'Restart OpenCode to load the deployed files.\n'
