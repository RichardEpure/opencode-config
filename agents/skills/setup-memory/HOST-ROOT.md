# Custom Host Root

A supplied absolute root replaces the one memory root for this machine. It is not a per-project override.

## Validate and preview

- Require an existing canonical directory.
- Reject a root path that traverses a symbolic link or junction.
- Show the old and new path strings and warn that projects under the old root will no longer be discovered. Do not access the old root.

Obtain approval before changing host state.

## Persist

Atomically replace the machine-local `project-memory-root` sidecar in the global OpenCode configuration directory. Write only the canonical absolute path with no trailing newline. Preserve unrelated host configuration.

The runtime adapter derives the system reference and permissions from the sidecar. Stop after persisting the replacement and tell the user to restart OpenCode, then run `setup-memory` again under the newly advertised root.
