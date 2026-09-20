---
name: refresh-understanding
description: Create, refresh, or present human-readable whole-codebase architecture understanding in active project memory. Use when matching external memory is active and the user asks to map, relearn, orient to, or refresh understanding of a codebase or its architecture.
---

# Refresh Understanding

Maintain a trustworthy human re-entry guide to the implemented codebase. Require matching active project memory; when none exists, explain that `setup-memory` must be requested first and stop without creating a substitute.

Read the shared [project-memory workflow](../project-memory/SKILL.md), [artifact routing](../project-memory/ARTIFACT-ROUTING.md), [codebase-understanding contract](../project-memory/CODEBASE-UNDERSTANDING.md), [memory format](../project-memory/MEMORY-FORMAT.md), [concurrency](../project-memory/CONCURRENCY.md), and [history](../project-memory/HISTORY.md).

## Classify the request

- **Present:** the user asks for an explanation or orientation without asking to create or update memory. Rebuild their mental model from current records and repository evidence; do not write, even when `Orientation.md` is absent.
- **Bootstrap:** the user asks to create, map, or refresh understanding records and neither `Orientation.md` nor any typed codebase explanation exists. Survey the codebase and create the smallest useful record set.
- **Delta refresh:** the default when the user asks to refresh or update any existing understanding record. Revalidate affected records, create a missing `Orientation.md` when useful, and discover material new coverage without regenerating everything.
- **Full refresh:** use only when explicitly requested or when baselines are unavailable, non-ancestral, or too broadly invalidated for a trustworthy delta.

## Establish stable input

Check the project lock before reading memory. Read `Project.md`, `State.md`, `Orientation.md` when present, and only the explanation, glossary, decision, research, or work records relevant to the survey. Continue into repository instructions and maintained documentation. Use relevant `CONTEXT.md` or `CONTEXT-MAP.md` for canonical domain terms, and accepted current ADRs for the decisions they document. Apply the ordinary authority order and surface contradictions with implemented source.

Collect repository identity and source state. For Git, record the full current revision and committed, staged, unstaged, renamed, deleted, and untracked paths relevant to understanding. Apply dirty-source metadata only to records whose evidence intersects relevant changed paths, according to the shared contract. For non-Git projects, plan broader source revalidation because no revision baseline exists.

## Survey and verify

For bootstrap or full refresh, inspect manifests, executable entry points, major source areas, tests, deployment definitions, configuration, and external integrations. For a large repository, delegate independent areas to read-only exploration agents; subagents return sourced findings and proposed records, never memory writes.

For a delta refresh:

1. Compare each record's revision, source anchors, and invalidation conditions with current source.
2. Reinspect affected records rather than trusting path matches alone.
3. Check new or renamed entry points, lifecycles, data ownership, and major configuration for any warranted uncovered record.
4. Preserve unaffected compliant records byte-for-byte; encountered format drift follows ordinary normalization without advancing verification evidence.
5. Update `Orientation.md` when its shape, links, reading order, coverage, freshness summary, or format needs correction.
6. Remove a record only when deletion, absorption, or replacement is proven; otherwise mark it `needs-review`.

Identify meaningful modules and expensive-to-reconstruct flows before choosing documents or diagrams. Apply every selection gate in the shared contract. Do not create empty headings, decorative diagrams, exhaustive inventories, or proposals disguised as current architecture.

The primary agent verifies every durable claim against code, configuration, tests, maintained documentation, or a current external system. Report contradictions instead of averaging them together.

## Reconcile

Draft the complete affected path set before locking. Acquire the existing project lock only for final reconciliation. Under the lock:

1. Re-read every target and relevant repository outcome.
2. Semantically merge compatible manual or concurrent edits; never regenerate over them silently.
3. Apply focused additions, rewrites, removals, and freshness changes.
4. Verify metadata, internal links, source anchors, Mermaid fences, textual fallbacks, and stated coverage gaps.
5. Follow routine history for the configured provider.
6. Release the lock and report every changed or unresolved record.

When a semantic conflict requires the user, release the lock before asking if no write has begun. Follow the ordinary partial-write rule if a failure occurs after mutation.

## Human re-entry

Finish a present or refresh operation with a concise reading route that the user can follow without AI:

- the system's architectural shape
- the major modules, interfaces, and dependency direction
- the most important invariants
- critical flows worth tracing into code
- records or code areas that are partial or need review

Prefer links into the memory records and stable repository-relative source anchors over repeating their full content in chat.

## Read-only sessions

Perform stable reads and analysis, but do not acquire the lock or write. Report the exact records that should be created, changed, removed, or marked for review; include source evidence and the pending freshness state so a later writable agent can revalidate it.
