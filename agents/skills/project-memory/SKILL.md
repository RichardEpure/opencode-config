---
name: project-memory
description: Maintain external project memory when an existing opted-in registration matches the current project. Use on entry or after compaction, retrieve relevant knowledge during work, and save at meaningful milestones.
---

# Project Memory

Use the host-advertised memory root directly. The adapter validates and exposes only that root; the activation rules in [MEMORY-FORMAT.md](MEMORY-FORMAT.md) select the project. Never inspect host configuration to rediscover the root. `setup-memory` alone initializes a project.

Keep all access under the root and do not follow a filesystem link outside it.

## Activate and read

1. On project entry and after compaction, locate the likely candidate using the format's identity rules. Establish identity and existing opt-in before requiring format compliance. Continue silently when no registration exists; report an ambiguous candidate and leave explicitly inactive memory inactive.
2. Check project lock status through [CONCURRENCY.md](CONCURRENCY.md) before reading its records.
3. Read `Project.md` and `State.md` completely.
4. Read the relevant specifications in `Docs/` and follow links to applicable decisions.
5. Read relevant active work. Recheck its workspace, branch, revision, dirty changes, and verification against current evidence before resuming; recover the objective and first unfinished action rather than assuming the recorded position still applies.
6. Continue reading relevant repository instructions and documentation. Surface material contradictions before relying on memory.

Do not load other projects' content after checking the likely candidate metadata.

## Retrieve and normalize

When planning, drafting issues, investigating or implementing a change, search this project's memory by topic, task ID, path or symbol. Follow relevant links through documentation, decisions, research and archived outcomes. Check amendments, replacements and supporting evidence. Search again when new findings change the question.

The current [memory format](MEMORY-FORMAT.md) is the sole contract. During writable use, make a best-effort attempt to bring encountered noncompliant memory into that format through ordinary reconciliation, without a separate repair request. Preserve useful content, accepted intent, stable identity, and established configuration. Infer corrections from available evidence; ask only when meaning, identity, opt-in, or a consequential missing setting cannot be resolved. Keep usable content available while reporting unresolved gaps.

During locked reconciliation, move encountered numbered decisions into `Docs/Decisions/`, preserving IDs and amendment history. Route useful material from older overviews and technical notes to the appropriate topic, research or workstream. Verify retained content and update incoming and outgoing links, including decision frontmatter, before removing old paths. Keep conflicting records intact and report unresolved collisions.

## Authority and routing

Follow the [artifact-routing contract](ARTIFACT-ROUTING.md). When sources disagree:

1. The user's latest explicit instruction governs intended behavior.
2. Code, configuration, tests, and current external systems establish implemented facts.
3. Maintained repository documentation governs what it documents.
4. Agreed specifications and accepted decisions in memory establish private requirements and rationale.
5. Plans, research and issue drafts are informative unless another rule makes them canonical.

Report contradictions instead of silently choosing a source.

## Reconcile

Save each [accepted project decision](MEMORY-FORMAT.md#decisions) as it is made, including during planning and discussion. Create or update [topic documentation](MEMORY-FORMAT.md#documentation) when the work establishes reusable requirements or changes behaviour.

Save after an expensive finding, coherent verified implementation step or blocker, and before pausing unfinished work. Update the workstream, or root state for a small task, with the objective, current position, useful findings and next action. Promote reusable conclusions to the relevant project collection.

Concise hypotheses and ruled-out approaches belong in active work when they prevent repeated investigation; label what remains uncertain and retain evidence for conclusions. Routine commands, transcripts, and cheap repository facts without continuity value do not belong.

At each save and before finishing writable work:

1. Inspect the outcome and identify affected records. Check implementation claims against current evidence and scope them to the workspace, branch, revision and relevant dirty changes actually checked. Prepare changes and [finalise prose](MEMORY-FORMAT.md#editing-prose) before locking.
2. Acquire the simple project lock, re-read every target, and incorporate compatible newer content.
3. Apply focused updates using [MEMORY-FORMAT.md](MEMORY-FORMAT.md), rewriting current state rather than appending history. Verify affected links and preserve compatible human additions.
4. Follow routine [history](HISTORY.md): OneDrive does nothing; Git attempts a commit while the lock is held and warns on failure.
5. Release the lock and mention material memory changes in the final response.

When current-session work is reversed, verify repository state and reconcile memory automatically. Remove provisional records that never became accepted. Update inline choices and follow the [decision rules](MEMORY-FORMAT.md#decisions) for supersession and amendments. Use physical history only when current evidence cannot safely reconstruct an explicitly requested result.

Subagents return sourced findings and proposed memory updates. Each primary agent may write through the project lock.

When `tracker` exists and issue work is requested, also follow [ISSUE-WORKFLOW.md](ISSUE-WORKFLOW.md). Without tracker configuration, do not create `Issues/` or a repository-local fallback.

## Read-only sessions

Check lock status and read stable, interpretable memory even when its format needs normalization, but create no coordination artifact and make no memory change. Report the exact pending reconciliation and its evidence for a later writable agent to revalidate.

## Safety

Keep secrets, credentials, customer documents, and unnecessary personal information out of memory. Use standard Markdown and relative links. External memory is primary for AI continuity; ordinary requested repository work still maintains existing repository documentation when implementation makes it stale.
