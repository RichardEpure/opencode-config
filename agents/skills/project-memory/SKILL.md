---
name: project-memory
description: Maintain external project memory when an existing opted-in registration matches the current project. Use on entry or after compaction, retrieve relevant knowledge during work, and save at meaningful milestones.
---

# Project Memory

Use the host-advertised memory root directly. The adapter validates and exposes only that root; the activation rules in [MEMORY-FORMAT.md](MEMORY-FORMAT.md) select the project. Never inspect host configuration to rediscover the root. `setup-memory` alone initializes a project.

Keep all access under the root and do not follow a filesystem link outside it. Issue preview may use its marked owner-only OS-temporary workspace for sanitized outbound content.

## Activate and read

1. On project entry and after compaction, locate the likely candidate using the format's identity rules. Establish identity and existing opt-in before requiring format compliance. Continue silently when no registration exists; report an ambiguous candidate and leave explicitly inactive memory inactive.
2. Check project lock status through [CONCURRENCY.md](CONCURRENCY.md) before reading its records.
3. Read `Project.md` and `State.md` completely.
4. Read `Orientation.md` when the task requires architectural context or may affect an existing codebase-understanding record.
5. Read relevant active work. Recheck its workspace, branch, revision, dirty changes, and verification against current evidence before resuming; recover the objective and first unfinished action rather than assuming the recorded position still applies.
6. Continue reading relevant repository instructions and documentation. Surface material contradictions before relying on memory.

Do not load other projects' content after checking the likely candidate metadata.

## Retrieve and normalize

Before revisiting a design, repeating an investigation, or changing a module with recorded constraints, follow relevant links and search this project's memory by task terms, concepts, paths, or symbols. Include decisions, research, explanations, and archived outcomes when relevant; current state is a router, not the complete knowledge base. Read promising records, follow amendments or replacements, and check their evidence and applicability. Search again when new findings change the question.

The current [memory format](MEMORY-FORMAT.md) is the sole contract. During writable use, make a best-effort attempt to bring encountered noncompliant memory into that format through ordinary reconciliation, without a separate repair request. Preserve useful content, accepted intent, stable identity, and established configuration. Infer corrections from available evidence; ask only when meaning, identity, opt-in, or a consequential missing setting cannot be resolved. Keep usable content available while reporting unresolved gaps.

Normalize the matched project's encountered records and affected links, not every project or an unrelated source area. Remove redundant structure only after its useful content is retained and links are reconciled. Record format corrections do not establish factual freshness: recheck affected implementation claims against source evidence.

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

During ordinary work, reconcile architectural claims when the implemented outcome changes module responsibility, interface, invariants, dependency direction, entry points, lifecycle, data ownership, a critical flow, deployment topology, or orientation links. This includes creating any newly warranted typed record established by current work, but never bootstrapping an absent layer incidentally. Use evidence already gathered during the task, preserve unaffected compliant records byte-for-byte, and mark an uncertain affected record `needs-review` rather than launching a broad survey.

## Reconcile

Capture durable knowledge and enough working context to resume. Save after an accepted consequential decision, expensive finding, coherent verified implementation step, or blocker, and before pausing unfinished work. Do not defer all updates until the final response. Update an existing workstream record, or root state for a small task, with the objective, current position, useful findings, and next action. Promote generally reusable conclusions to the relevant project collection.

Concise hypotheses and ruled-out approaches belong in active work when they prevent repeated investigation; label what remains uncertain and retain evidence for conclusions. Routine commands, transcripts, and cheap repository facts without continuity value do not belong.

At each save and before finishing writable work:

1. Inspect the actual outcome and identify stale records or format corrections. Scope branch-dependent progress and verification to the workspace, branch, revision, and relevant dirty changes actually checked; distinguish local work from integrated results.
2. Acquire the simple project lock, re-read every target, and incorporate compatible newer content.
3. Apply focused updates using [MEMORY-FORMAT.md](MEMORY-FORMAT.md), rewriting current state rather than appending history. Verify affected links and preserve compatible human additions.
4. Follow routine [history](HISTORY.md): OneDrive does nothing; Git attempts a commit while the lock is held and warns on failure.
5. Release the lock and mention material memory changes in the final response.

When current-session work is reversed, verify repository state and reconcile memory automatically. Remove provisional records that never became accepted. Mark fully replaced decisions as `superseded`; annotate partial amendments in both affected decisions so each can be read safely on its own. Use physical history only when current evidence cannot safely reconstruct an explicitly requested result.

Subagents return sourced findings and proposed memory updates. Each primary agent may write through the project lock.

When `tracker` exists and issue work is requested, also follow [ISSUE-WORKFLOW.md](ISSUE-WORKFLOW.md). Without tracker configuration, do not create `Issues/` or a repository-local fallback.

## Read-only sessions

Check lock status and read stable, interpretable memory even when its format needs normalization, but create no coordination artifact and make no memory change. Report the exact pending reconciliation and its evidence for a later writable agent to revalidate.

## Safety

Keep secrets, credentials, customer documents, and unnecessary personal information out of memory. Use standard Markdown and relative links. External memory is primary for AI continuity; ordinary requested repository work still maintains existing repository documentation when implementation makes it stale.
