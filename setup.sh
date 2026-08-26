#!/usr/bin/env bash

set -euo pipefail

root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
config_target="${XDG_CONFIG_HOME:-$HOME/.config}/opencode"
agents_target="$HOME/.agents"
timestamp="$(date +%Y%m%d-%H%M%S)"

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
    while true; do
        read -r -p "$label: " value
        if [ -d "$value" ]; then
            realpath -- "$value"
            return
        fi
        printf 'Directory does not exist: %s\n' "$value" >&2
    done
}

initialize_memory_paths() {
    local parent_file="$config_target/project-memory-parent"
    local root_file="$config_target/project-memory-root"
    if [ -f "$parent_file" ] && [ -f "$root_file" ]; then
        local stored_parent
        local stored_root
        stored_parent="$(cat -- "$parent_file")"
        stored_root="$(cat -- "$root_file")"
        if [ -d "$stored_parent" ] && [ -d "$stored_root" ] \
            && [ "$stored_parent" = "$(realpath -- "$stored_parent")" ] \
            && [ "$stored_root" = "$(realpath -- "$stored_root")" ] \
            && [ "$stored_root" != "$stored_parent" ]; then
            case "$stored_root/" in
                "$stored_parent"/*) return ;;
            esac
        fi
        printf 'Stored project-memory paths are invalid and must be configured again.\n' >&2
    fi

    local memory_parent
    local memory_root
    memory_parent="$(read_directory 'Project-memory parent directory')"
    memory_root="$(read_directory 'Project-memory root directory')"
    if [ "$memory_root" = "$memory_parent" ]; then
        printf 'Project-memory root must be narrower than its protected parent directory.\n' >&2
        exit 1
    fi
    case "$memory_root/" in
        "$memory_parent"/*) ;;
        *)
            printf 'Project-memory root must be inside its protected parent directory.\n' >&2
            exit 1
            ;;
    esac

    printf '%s' "$memory_parent" > "$parent_file"
    printf '%s' "$memory_root" > "$root_file"
}

initialize_config_directory
initialize_memory_paths

managed_link "$config_target/opencode.json" "$root/opencode/opencode.json"
managed_link "$config_target/AGENTS.md" "$root/opencode/AGENTS.md"

remove_or_backup "$config_target/opencode.jsonc"
remove_or_backup "$config_target/agents"
managed_link "$agents_target" "$root/agents"

printf '%s' "$root" > "$config_target/.opencode-config-managed"
printf 'OpenCode config and skills are linked from %s\n' "$root"
printf 'Restart OpenCode to load the deployed files.\n'
