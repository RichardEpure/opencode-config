---
name: repair-memory
description: Explicitly diagnose and repair external project-memory identity, paths, directory names, links, index entries, or schema. Use only when the user asks to repair, relocate, rename, or reconcile project memory.
---

# Repair Memory

Repair external memory under the host-provided memory root. Use that root directly; do not inspect host configuration to rediscover or validate it or its permissions. This skill is explicit and non-destructive. It may inspect immediate project metadata to find a registration that ordinary activation cannot resolve.

Confine all discovery and repair to the configured root and descendants. Never inspect its parent, siblings, or another part of an Obsidian vault. Do not follow a symlink, junction, mount, or reparse point outside the root.

Run repair only as the primary agent. A subagent should return diagnostic findings and a proposed repair without writing memory.

Read [the shared memory format](../project-memory/MEMORY-FORMAT.md), [concurrency contract](../project-memory/CONCURRENCY.md), and [history contract](../project-memory/HISTORY.md) before proposing changes.

## 1. Diagnose

Collect the current project root, Git common directory, normalized remotes, repository name, and remote owner when available. Compare them with `Index.md` and immediate `Project.md` metadata.

Account for moves, renamed remotes, worktrees, clones, basename collisions, duplicate identities, malformed or obsolete metadata, stale index rows, broken relative links, synchronization conflicts, and old schema versions. Do not read unrelated project content.

## 2. Build a repair preview

Separate unambiguous metadata refreshes, directory or link changes, schema upgrades, and conflicts requiring a decision. Show old and proposed paths, metadata, links, index changes, and collision risks. Recommend a resolution, but let the user decide whether memories are shared, separated, renamed, or merged.

Never infer that two projects are identical from their directory names alone. Never merge or discard content automatically.

## 3. Apply safely

After approval:

1. Re-read affected files and destinations; stop on concurrent or ambiguous changes.
2. Acquire each affected project's lock before project-scoped mutation. Repair malformed coordination from local canonical files; access physical history only when the user explicitly authorizes it. Use optimistic fingerprints for root `Index.md` and provider metadata; no root lock exists.
3. Preserve `memory-id` for the same logical project and never merge or discard content automatically.
4. Apply approved path, remote, directory, link, index, and schema changes without dropping unknown fields or durable content.
5. Preserve `setup-complete: true` only when local evidence confirms memory setup completed. To restore a false marker, require `setup-memory` to resume local activation; repair never writes an activating marker directly.
6. Validate project-relative links and identity signals again, attempt best-effort Git history when selected, finish coordination `idle`, then release the locks.

This skill never modifies the source Git repository or GitHub; best-effort history in the dedicated project-memory Git repository is allowed. Finish with a concise repair report, history warnings, and unresolved risks.
