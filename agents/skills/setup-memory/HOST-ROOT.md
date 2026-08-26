# Custom Host Root

A supplied absolute root replaces the one memory root for this machine. It is not a per-project override.

## Validate the boundary

- Canonicalize the root for the preview and then access only it and its descendants.
- Do not inspect its parent, siblings, or the previously configured root.
- Do not follow child symlinks, junctions, mounts, or reparse points outside it.
- Reject a filesystem root, home directory, general projects directory, Obsidian vault root, or broader notes directory.
- Inside a host-protected vault, accept only its explicitly allowed memory subdirectory.
- If the directory exists, inspect only immediate names, `Index.md`, and immediate `Project.md` metadata. Do not open unexpected entries. Require an empty or recognizably initialized dedicated root.

## Persist the replacement

Preview the old and new path strings and warn that projects under the old root will no longer be discovered. Do not access the old root.

For OpenCode, atomically update these global settings:

- `references.project-memory.path`
- every permission allow derived from the former root
- any narrow allow required when a broader host privacy denial covers the replacement

Remove former-root allows while preserving denials for its enclosing private vault. Preserve unrelated configuration and validate it against the published schema. Other hosts should update their equivalent reference and permission adapter atomically.

If the host cannot grant access to exactly the replacement in the current session, persist the adapter change and stop before initialization. OpenCode configuration changes always require a restart, even when setup can safely continue in the current session.
