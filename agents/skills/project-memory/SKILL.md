---
name: project-memory
description: Maintain opt-in external project memory for a configured project. Use before and after substantive work only when version 2 Project.md metadata under the host-provided root matches the current project.
---

# Project Memory

Use the host-advertised memory root directly. The adapter validates and exposes only that root; the activation rules in [MEMORY-FORMAT.md](MEMORY-FORMAT.md) select the project. Never inspect host configuration to rediscover the root. `setup-memory` alone initializes a project.

Keep all access under the root and do not follow a filesystem link outside it. Issue preview may use its marked owner-only OS-temporary workspace for sanitized outbound content.

## Activate and read

1. Check the likely project directory and owner-namespaced collision fallback using the format's identity rules. Require complete valid version 2 metadata and stop silently when no active candidate matches; version 1 requires explicit `repair-memory`.
2. Check project lock status through [CONCURRENCY.md](CONCURRENCY.md).
3. Read `Project.md` and `State.md` completely.
4. Read `Orientation.md` when the task requires architectural context or may affect an existing codebase-understanding record.
5. Follow only relevant links into questions, glossary, decisions, work, issues, research, and explanations.
6. Continue reading relevant repository instructions and documentation. Surface material contradictions before relying on memory.

Do not load other projects' content after checking the likely candidate metadata.

## Authority and routing

Follow the [artifact-routing contract](ARTIFACT-ROUTING.md). When sources disagree:

1. The user's latest explicit instruction governs intended behavior.
2. Code, configuration, tests, and current external systems establish implemented facts.
3. Maintained repository documentation governs what it documents.
4. Accepted external-memory decisions govern private AI-maintained intent and rationale.
5. Plans, research, explanations, and issue drafts are informative unless another rule makes them canonical.

Report contradictions instead of silently choosing a source.

## Codebase understanding

Follow the [codebase-understanding contract](CODEBASE-UNDERSTANDING.md) when `Orientation.md` or one of its typed explanation records is relevant. A request to map, relearn, present, or comprehensively refresh the codebase uses the `refresh-understanding` skill. Do not create broad orientation material incidentally.

During ordinary work, reconcile the existing orientation layer only when the implemented outcome changes module responsibility, interface, invariants, dependency direction, entry points, lifecycle, data ownership, a critical flow, deployment topology, or orientation links. This includes creating any newly warranted typed record established by current work, but never bootstrapping an absent layer incidentally. Use evidence already gathered during the task, preserve unaffected records byte-for-byte, and mark an uncertain affected record `needs-review` rather than launching a broad survey.

## Reconcile

Capture durable outcomes, not activity. Reconcile memory after a meaningful change to project scope, constraints, terminology, accepted decisions, active work, blockers, issue intent, expensive evidence, reusable understanding, verified outcomes, or future work that would otherwise be lost.

Routine commands, transcripts, temporary hypotheses, and facts cheaply recovered from the repository do not belong.

Before finishing writable work:

1. Inspect the actual outcome and identify stale records.
2. Acquire the simple project lock, re-read every target, and incorporate compatible newer content.
3. Apply focused updates using [MEMORY-FORMAT.md](MEMORY-FORMAT.md), rewriting current state rather than appending history.
4. Follow routine [history](HISTORY.md): OneDrive does nothing; Git attempts a commit while the lock is held and warns on failure.
5. Release the lock and mention material memory changes in the final response.

When current-session work is reversed, verify repository state and reconcile memory automatically. Remove provisional records that never became accepted. A changed accepted decision remains as `superseded` and links to its replacement. Use physical history only when current evidence cannot safely reconstruct an explicitly requested result.

Subagents return sourced findings and proposed memory updates. Each primary agent may write through the project lock.

When `tracker` exists and issue work is requested, also follow [ISSUE-WORKFLOW.md](ISSUE-WORKFLOW.md). Without tracker configuration, do not create `Issues/` or a repository-local fallback.

## Read-only sessions

Check lock status and read stable memory, but create no coordination artifact and make no memory change. Report the exact pending reconciliation and its evidence for a later writable agent to revalidate.

## Safety

Keep secrets, credentials, customer documents, and unnecessary personal information out of memory. Use standard Markdown and relative links. External memory is primary for AI continuity; ordinary requested repository work still maintains existing repository documentation when implementation makes it stale.
