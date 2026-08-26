# Custom Host Root

A supplied absolute root replaces the one memory root for this machine. It is not a per-project override.

## Validate the root

- Canonicalize the root for the preview and use it for memory setup.
- Do not follow child symlinks, junctions, mounts, or reparse points outside it.
- Require a dedicated project-memory directory rather than a filesystem root, home directory, general projects directory, or mixed-purpose notes directory.
- If the directory exists, inspect only immediate names, `Index.md`, and immediate `Project.md` metadata. Do not open unexpected entries. Require an empty or recognizably initialized dedicated root.

## Persist the replacement

Preview the old and new path strings and warn that projects under the old root will no longer be discovered. Do not access the old root.

For OpenCode, atomically replace the machine-local `project-memory-root` sidecar in its global configuration directory. Write only the canonical absolute root path with no trailing newline. The project-memory adapter derives the reference and its exact permission allows from that sidecar; do not edit repository configuration or generated permission rules.

Other hosts should update their equivalent reference and permission adapter atomically. Preserve unrelated host configuration.

If the host cannot grant access to exactly the replacement in the current session, persist the adapter change and stop before initialization. OpenCode configuration changes always require a restart, even when setup can safely continue in the current session.
