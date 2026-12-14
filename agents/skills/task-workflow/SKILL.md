---
name: task-workflow
description: Coordinate tracker-backed work in one or more sessions. Use to decompose a proposal or issue one level at a time; list the full status tree from any issue; choose an integration branch or linear GitHub PR stack; start, resume, review or complete a task; batch-retarget dependent PRs after a blocker merge; explicitly update an integration branch; or review and complete a parent or umbrella.
---

# Task Workflow

Turn a resolved outcome into ordinary issues. Each operation must be recoverable in a fresh session. The user can continue in the current session or start another at any point.

Resolve durable artifacts through the project-memory [artifact-routing contract](../project-memory/ARTIFACT-ROUTING.md).

Read [CONTRACT.md](CONTRACT.md) for every mode, then take exactly one branch:

- **Decompose:** For `decompose`, `split`, or `break down` one source, follow [DECOMPOSE.md](DECOMPOSE.md).
- **Execute:** For `list` from any issue, `start`, `resume`, `review` or `complete` a task, `transition dependent` for one named task, or `transition dependants` for one merged blocker, follow [EXECUTE.md](EXECUTE.md).
- **Integrate:** For an explicitly requested integration-branch update, parent review or completion, or umbrella completion, follow [INTEGRATE.md](INTEGRATE.md).

Read only the applicable branch plus [TRACKERS.md](TRACKERS.md). Follow [REVIEW.md](REVIEW.md) for task reviews, re-reviews and code parent verification. Use [STATUS.md](STATUS.md) when displaying a workflow tree. Ask one narrow question when the requested mode or issue role is ambiguous.

Listing is read-only and works before task graphs exist. Task work and parent integration require a decomposed integration-parent/task relationship and, for repository changes, its approved delivery topology. When execution or integration uses a linear GitHub stack, also read [STACKS.md](STACKS.md). When decomposition determines that no children are useful, hand the issue back for ordinary single-session implementation.

Repository policy governs issue shape, status, compatible branch mechanics, review, and merge authority. The approved integration-branch or linear-stack topology is invariant until explicit replanning; stop when policy conflicts with it. Human merge is the default. Every remote mutation requires either the approved decomposition batch or explicit authority in the current task, blocker-transition, stack, or integration session.

When matching project memory is active, resolve tracker authority from `Project.md` and follow its stable-read, reconciliation, concurrency, issue, and best-effort history workflows. Store local task records only in that external project memory. When neither GitHub nor matching active project memory can provide a tracker, stop.
