---
name: task-workflow
description: Coordinate tracker-backed implementation across fresh sessions or one automated local run. Use to split a problem into integration-owning parents or dependent tasks; automate every task under one parent with parallel subagents; choose an integration branch or linear GitHub PR stack; list, start, resume, or complete a task; batch-retarget dependent PRs after a blocker merge; explicitly update an integration branch; or review and complete a parent or umbrella.
---

# Task Workflow

Turn a resolved outcome into ordinary issues that separate OpenCode sessions can implement safely. This skill owns decomposition, task execution, and parent integration end to end; follow its workflow directly.

Resolve durable artifacts through the project-memory [artifact-routing contract](../project-memory/ARTIFACT-ROUTING.md).

Read [CONTRACT.md](CONTRACT.md) for every mode, then take exactly one branch:

- **Decompose:** For `split`, `break down`, or a problem that needs fresh-session work, follow [DECOMPOSE.md](DECOMPOSE.md).
- **Execute:** For `list`, `start`, `resume`, or `complete` a task, `transition dependent` for one named task, or `transition dependants` for one merged blocker, follow [EXECUTE.md](EXECUTE.md).
- **Automate:** For `automate <parent>`, `implement all tasks`, `resume automated <parent>`, `publish automated <parent>`, `land automated <parent>`, `complete automated <parent>`, or `abandon automated <parent>`, follow [AUTOMATE.md](AUTOMATE.md).
- **Integrate:** For an explicitly requested integration-branch update, parent review or completion, or umbrella completion, follow [INTEGRATE.md](INTEGRATE.md).

Read only the applicable branch plus [TRACKERS.md](TRACKERS.md). Ask one narrow question when the requested mode or issue role is ambiguous.

Execution, automation, and parent integration require a decomposed integration-parent/task relationship and its approved delivery topology. When manual execution or integration uses a linear GitHub stack, also read [STACKS.md](STACKS.md). Automated local execution uses an integration branch; an existing linear-stack parent requires explicit replanning before automation. When decomposition determines that no children are useful, this workflow ends and hands the issue back for ordinary single-session implementation.

Repository policy governs issue shape, status, compatible branch mechanics, review, and merge authority. The approved integration-branch or linear-stack topology is invariant until explicit replanning; stop when policy conflicts with it. Human merge is the default. Every remote mutation requires either the approved decomposition batch or explicit authority in the current task, blocker-transition, stack, integration, or automated-publication session.

When matching project memory is active, resolve tracker authority from `Project.md` and follow its stable-read, reconciliation, concurrency, issue, and best-effort history workflows. Local task records live in that external project memory, not in the repository. When neither GitHub nor matching active project memory can provide a tracker, stop without creating repository-local workflow documentation.
