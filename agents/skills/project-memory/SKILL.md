---
name: project-memory
description: Maintain opt-in external project memory for a configured project. Use before and after substantive work only when the project has matching Project.md metadata under the host-provided memory root.
---

# Project Memory

Use the memory root supplied by the host adapter directly. Do not inspect host configuration to rediscover or validate that root or its permissions. This skill never initializes a project. `setup-memory` owns initialization.

The memory root is a strict privacy boundary. Read, search, watch, and modify only the root and its descendants. Never inspect its parent, siblings, or another part of an Obsidian vault, even for discovery. Do not follow a symlink, junction, mount, or reparse point whose resolved target leaves the root. The sole data-file exception is the marked, owner-only OS-temporary workspace managed by the shared remote issue publication preview: only its marker, directories, and already-sanitized outbound manifests and HTML may be accessed there, including constrained stale cleanup. Delete content files through that workflow and never include private memory context.

## Activation gate

The host adapter activates this skill only after validating `Project.md` against the identity rules in [MEMORY-FORMAT.md](MEMORY-FORMAT.md). Re-read that metadata before relying on memory. Stop silently if required activation fields are missing or current project evidence contradicts them; do not initialize memory or suggest setup.

## Before substantive work

1. Follow the stable-read protocol in [CONCURRENCY.md](CONCURRENCY.md) while loading memory.
2. Read `Project.md` and `State.md` completely.
3. Read only relevant open questions, workstreams, glossary sections, decisions, issues, research, and explanations.
4. Continue reading relevant repository instructions and documentation; memory supplements them and may be stale.
5. Surface material contradictions before relying on a disputed claim.

Do not load other projects' notes after identity resolution. Reading immediate `Project.md` metadata or `Index.md` solely to resolve identity is allowed.

## Authority and uncertainty

Use authority by concern when sources disagree:

1. The user's latest explicit instruction governs intended behaviour.
2. Executable code, configuration, tests, and current external systems establish implemented facts.
3. Maintained repository product documentation governs its documented product or API contract.
4. Accepted external-memory decisions are canonical for AI-maintained intent and rationale. A repository AI-memory record migrated during setup is only a redundant legacy copy.
5. Plans, research, and issue drafts are informative but not authoritative.

Do not silently resolve a contradiction. Distinguish facts, assumptions, proposals, questions, and accepted decisions. After the user resolves a conflict, reconcile the affected memory records in the same session.

## Reconcile

Capture durable outcomes, not activity. Reconcile memory after a meaningful change to:

- project scope or constraints
- accepted terminology or decisions
- active work, plans, blockers, or next actions
- issue intent or status
- significant evidence or reusable explanations
- implementation milestones or verification results
- future work that would otherwise be lost

Routine commands, transcripts, temporary hypotheses, and easily rediscovered facts do not belong in memory. Before finishing:

1. Inspect the actual outcome and identify every record it made stale.
2. Follow the project write-lock and reconciliation transaction in [CONCURRENCY.md](CONCURRENCY.md). Re-read each target after locking; reconcile newer content rather than overwriting it, and ask when the canonical file is ambiguous.
3. Apply focused changes, rewriting current state instead of appending history. Create records lazily using [MEMORY-FORMAT.md](MEMORY-FORMAT.md).
4. Mention material memory changes in the final response.

When work is reversed during the current session, natural language such as `revert that`, `I reverted it`, `undo`, or `changed my mind` is sufficient instruction. Verify the final repository state and reconcile every stale memory record automatically; never require the user to invoke a restoration skill or separately request memory cleanup. Use [the history workflow](HISTORY.md) only when current-session evidence cannot reconstruct the intended memory safely. Access OneDrive history only after a direct physical-history request or after explaining the need and obtaining permission.

For a provisional decision that never became an accepted outcome, correct or remove the provisional record. Preserve every accepted decision as `superseded` when replaced, create the replacement decision, link both directions, and rewrite current-state records to the resulting truth.

After a successful writable reconciliation, follow [the routine history workflow](HISTORY.md). OneDrive requires no action. Attempt Git history immediately when selected, but treat failure as a warning and finish local coordination normally.

Each independently launched primary agent may own canonical writes through the project lock. Subagents return sourced findings and proposed updates without editing memory.

For issue work, also follow [ISSUE-WORKFLOW.md](ISSUE-WORKFLOW.md).

## Read-only sessions

Use the lock-free stable-read protocol, but do not create coordination artifacts, acquire a write lock, or modify memory. Report phase `applying` as unresolved recovery. Report a precise pending reconciliation in the plan or handoff: which records need changing, why, and from what evidence. A later write-enabled agent must revalidate that reconciliation before applying it.

## Safety

- Keep secrets, credentials, private keys, customer documents, and unnecessary personal information out of memory.
- Use standard Markdown and relative Markdown links; do not require Obsidian syntax or plugins.
- Keep AI memory artifacts in external memory when active. Repository documentation remains in the repository when it is a requested deliverable, a product or API document, a user guide, a contribution guide, or another maintained part of the product. External memory changes neither what repository evidence agents read nor where genuine repository deliverables belong.
