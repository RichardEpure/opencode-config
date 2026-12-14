# Task Contract

## Roles and authority

The workflow uses four internal roles while published issues remain ordinary repository-style issues:

- A **source** is the problem or issue being decomposed.
- An **umbrella** retains an aggregate outcome owned by multiple integration parents but owns no integration branch.
- An **integration parent** owns one bounded outcome. When its tasks are defined, it owns their acceptance criteria and, for repository changes, one approved delivery topology: an integration branch or a linear GitHub stack.
- A **task** owns one fresh-session deliverable and follows its immediate integration parent's approved delivery topology.

The source may remain an integration parent, remain as an umbrella, or close as superseded by independent integration parents. Native parent and dependency relationships carry orchestration when the relationship remains meaningful. Material discussion that changes a contract must be incorporated using repository conventions or captured in an approved durable source linked from it.

For new or revised issue text, follow the issue skill from [Establish the request](../issue/SKILL.md#establish-the-request) through [Finalise the wording](../issue/SKILL.md#finalise-the-wording). Supply the agreed outcome, boundaries and conditions for completion. Keep internal roles, coordination fields and private context in workflow records.

Public issue comments use natural issue and branch references and omit commit SHAs. Recover revision evidence from active external project memory or durable Git and PR history instead.

Approval is scoped to the actions presented. Acceptance of a diff, evidence, or outcome does not by itself authorise tracker or remote mutation. A prompt may bundle acceptance with named follow-up actions such as commit, push, PR creation, ready-for-review transition, assignment, status change, or closure. A changed diff or materially changed tracker or branch state invalidates the affected approval. Merge remains human-controlled unless repository policy or an explicit current instruction grants it.

When proposing new commits, including checkpoints and integration corrections, load the [commit skill](../commit/SKILL.md). Include its plan in the applicable review and use this workflow's approval decision for those commits.

Before proposing PR creation or a title or description edit, load the [pull-request skill](../pull-request/SKILL.md). Include its exact preview in the applicable approval decision for each affected request, including drafts, parent PRs and stack layers. Keep this workflow's branch, issue-linking and publication rules. Use the same decision for the displayed text and actions.

Use the selected tracker to [validate each issue](../issue/SKILL.md#validate-the-issue) and include its [preview](../issue/SKILL.md#preview-and-approval) in the applicable workflow decision. [Publish and verify](../issue/SKILL.md#publish) each approved change in dependency order using [TRACKERS.md](TRACKERS.md).

## Incremental decomposition and session continuity

Decompose one source by one level per operation. An umbrella or superseded source yields integration parents; a selected integration parent yields tasks. Leave each new parent's implementation investigation, task graph and delivery choice for its own decomposition. The user chooses which source to decompose next and when. Approval of one batch never authorises another.

Each parent must stand on its own: record its outcome, boundaries, acceptance evidence and prerequisites. Link shared specifications and decisions according to the [issue and task reference rules](../project-memory/ARTIFACT-ROUTING.md#issue-and-task-references). When continuing work, recover those facts and any enclosing criteria from durable sources and verify them against the current implementation and blocker results.

A task is fresh-session ready when a new agent can recover its complete contract from durable sources without prior conversation. To start or resume work on a selected task, load:

1. Repository instructions and current implementation facts.
2. The task body as its task-specific contract.
3. The integration-parent body and its natural coordination comment or external coordination record, including the approved delivery topology.
4. Completed blockers' merged code or repository-backed evidence, verified external evidence, or, only for provisional work, the one remaining blocker's issue and selected PR at its verified head.
5. Agreed specifications and decisions referenced by the parent or task, including private links in the issue's memory context and parent workstream when memory is active.
6. The current required integration base or linear-stack state and configured test or review conventions when repository changes exist.

Load exceptional sources linked naturally from the task. Avoid unrelated siblings and old discussion unless a contradiction requires them.

Independent reviewers receive the task and parent contracts, relevant standards and decisions, exact workspace and base revision, and a fixed complete diff boundary. Supply relevant external material as stable content accessible to reviewers. Reviewers remain independent of the implementer, use inspection commands only, and do not mutate repository, tracker, or project-memory state. Require file and line evidence for actionable findings and verify the workspace diff is unchanged after review.

## Independence

Every task fits one fresh session, remains independently reviewable, and leaves its branch green. Every code task or issue selected for standalone implementation must fit one PR that a reviewer can reasonably understand. If a change is likely to span several thousand lines, consider splitting it into smaller outcomes. Judge the review burden by the number of concepts involved. Generated output or a single mechanical change can be large and still easy to review. Prefer narrow vertical behaviour. Enabling refactors and non-code prerequisites are valid when they independently establish a verifiable result needed by later work.

Every pair on the same frontier must have compatible contracts and mutation scope. When two tasks would alter the same unstable seam, merge them, add a dependency, or create an earlier task that establishes a stable seam. Branch isolation never substitutes for design independence.

Dependencies form an acyclic graph. In integration-branch delivery, a code or repository-backed-evidence blocker is complete only when its reviewed change is merged into the required integration base and its issue is closed. In linear-stack delivery, a task result is complete only after it reaches the destination and its issue is closed; [STACKS.md](STACKS.md) defines when an incomplete predecessor is stable enough for controlled upstack work. An external-evidence blocker is complete only when its declared evidence is verified and its issue is closed. Neither closure nor evidence alone is sufficient.

Incomplete blockers normally prevent implementation. A code task is **provisionally available** only when exactly one incomplete blocker remains, its issue is open, and it has one selected PR targeting the required integration branch that is open, ready for review, mergeable, green across all reported checks, and has no requested changes. The blocker head must be a retained branch in the same repository. The host and branch protections must support draft PRs, later base retargeting, and an explicitly approved force-with-lease update of the dependent branch. Two or more incomplete blockers always prevent work, even when every blocker has a PR. A selected provisional task remains blocked from merge and completion until its blocker is complete. Starting it requires explicit user confirmation after showing the blocker PR, verified head, and rework risk.

The provisional gate applies only to integration-branch delivery. For an approved linear stack, use the downstack readiness, review and recovery rules in [STACKS.md](STACKS.md).

One integration-parent workflow covers one repository and one approved delivery topology. An umbrella may coordinate several separately managed integration parents in that repository. Represent cross-repository work with separately managed linked issues and explicit blockers.

## Readiness and change

Derive readiness from issue relationships, delivery evidence and tracker state:

- An open integration parent with no approved task graph or standalone handoff: needs decomposition. Check its parentage or replacement relationship and coordination evidence first. Reconcile missing or partial records for previously approved work.
- Evaluate dependencies separately. A parent can need decomposition and be blocked. Recommend unblocked parents for decomposition and offer tasks for implementation only when their parent is unblocked and they meet the readiness rules below. Verify parent completion against its destination or evidence contract and tracker closure.
- An approved task exists: specified.
- An open task has exactly one incomplete blocker with a qualifying PR and is not in progress: provisionally available.
- An open task has complete blockers and is not in progress: available.
- An open linear-stack task whose complete downstack satisfies [STACKS.md](STACKS.md) and is not in progress: stack-available.
- An open task has any other incomplete-blocker state: blocked.
- Human selection plus tracker-native assignment or status says work started: in progress. Report it as provisional in-progress while the blocker PR qualifies, paused provisional in-progress when that PR stops qualifying before merge, and transitioned provisional in-progress after the blocker result reaches integration while the dependent branch or PR still has its provisional base or target or the blocker issue remains open. It becomes ordinary in-progress only after successful rebase and retargeting when a PR exists, plus blocker completion.
- A linear-stack task whose accepted, green PR layer awaits aggregate review and stack merge: stack-reviewed. It remains incomplete until its result reaches the destination.
- A linear stack submitted to a merge queue but not yet fully landed: stack-queued. Its tasks and parent remain incomplete; an ejection returns affected layers to stack-reviewed or blocked according to live checks and review state.
- Verified outcome plus closed/resolved state: complete.

Use labels, board columns, issue types, and custom states only when repository or project policy defines them.

Unstarted tasks or integration parents may be edited or replaced after user approval. Clarify in-progress work only with its human owner informed and when identity remains intact. A material change to deliverables, boundaries, dependencies, or acceptance criteria pauses execution and requires replanning. Completed tasks allow factual corrections; new work gets a new task. Reopen a completed task when its original contract was not actually satisfied.

## Delivery topology

Repository policy may change naming and compatible Git mechanics. Choose exactly one topology when approving a repository-changing integration parent's task graph.

The **integration-branch topology** supports independent or branching task graphs:

```text
<destination>
  integration/<parent-id>-<slug>
    task/<task-id>-<slug>
```

`parent-id` and `task-id` are GitHub issue numbers or external project-memory local IDs. Every final repository-changing task PR targets its immediate parent's integration branch and only the integration-parent PR targets the destination. If PRs are required and the repository or host cannot support equivalent checks on the non-default base, stop rather than sending task PRs directly to the destination.

The **linear-stack topology** supports one cohesive strict dependency chain and replaces the integration branch:

```text
<destination>
  task/<task-1-id>-<slug>
    task/<task-2-id>-<slug>
      task/<task-3-id>-<slug>
```

The destination is the stack trunk, each higher PR targets the branch immediately below it, and GitHub's stack relationship carries the ordered review topology. The integration parent has no branch or parent PR. Its complete outcome is reviewed from the top stack branch against the destination, then lands through an explicitly authorised GitHub stack merge. Follow [STACKS.md](STACKS.md). This topology is meaningful only when its layered PRs are published. An evidence-only parent uses neither topology. An issue with no useful tasks leaves this workflow for ordinary single-session implementation.

Provisional work in the integration-branch topology is an explicit one-level stacked exception. Create each dependent branch from the selected blocker PR's exact verified head, keep its dependent-owned commits linear above that recorded head, and open its review-only draft PR against the blocker branch. Sibling dependants branch independently from the same blocker and never include one another unless the dependency graph says so. Never merge a provisional PR into its blocker branch. Keep the blocker branch until every dependent draft has been retargeted or closed; stop when repository settings cannot preserve it. If the blocker head changes, pause each dependent until its branch is explicitly approved for rebase onto the new qualifying head, retested, reviewed, and updated with force-with-lease.

For integration-branch delivery, when active project memory exists, external coordination records the destination revision from which integration was created, the last destination revision explicitly reconciled into it, and the current integration head. Otherwise recover those facts from Git ancestry and branch or PR history; before creating or updating integration, prove the chosen Git operation will preserve that evidence durably and stop when it will not. For linear-stack delivery, external coordination records the destination trunk and GitHub stack identity while GitHub carries branch order and PR state. Keep this comparison evidence out of public issues.

Use the current repository checkout as the default workspace for sequential task and parent operations. For a new operation, require every selected workspace to be clean, attached to the expected branch or safe to switch, free of another Git operation, and not actively owned by unrelated work. Never stash, discard, or overwrite work to bypass an occupied checkout; stop and ask its owner how to proceed.

Create a new worktree only after the user explicitly requests parallel implementation in the current conversation and the repository, tools, and editor support multiple simultaneous checkouts. Tracker state, independent frontiers, or an already active issue never implies permission. Use the repository-defined location or deterministic sibling `<repo>-worktrees/<task-id>-<slug>`, and preserve the repository's `.gitignore`.

For integration-branch delivery, fetch destination state for comparison, but never merge, rebase, pull, or otherwise incorporate it into integration automatically. Update the shared integration branch only when the user explicitly instructs this workflow to do so. Task execution never updates the shared integration branch. For linear-stack delivery, destination movement is reconciled only through the reviewed cascading-rebase and publication gates in [STACKS.md](STACKS.md).

Before final task PR publication in the integration-branch topology, reconcile its branch with the latest integration base using the review-preserving sequence in [EXECUTE.md](EXECUTE.md), resolve conflicts by intent, rerun verification, and confirm ownership remains compatible. After the blocker result reaches integration, a provisional dependent rebases its own commits onto current integration, receives fresh tests and review, and retargets its draft PR to integration. It remains blocked from ready-for-review, merge, and completion until the blocker issue also closes. For either topology, never rewrite a shared or published branch without explicit approval and a force-with-lease pinned to the exact approved remote head; [STACKS.md](STACKS.md) defines the equivalent batch gate for an upstack rewrite.

One blocker-transition operation may discover and prepare every verified provisional dependant serially, then publish the successful subset under one exact batch approval. Obtain one preparation approval before local rewrites and one publication approval after presenting every successful rebased diff, prepared commit and tree, verification result, target integration revision, verified remote destination, and pinned remote head. A candidate-specific conflict, failed check, changed head, or unsafe workspace excludes that dependant without blocking safe independent candidates; integration or local-result movement invalidates every unpublished entry. Integration movement after a push leaves that entry partially published and stops the remaining batch before PR retargeting. Reconcile every partial result independently. Batch authority never includes a new worktree, ready-for-review transition, merge, or blocker-branch cleanup.

## Reviews and merges

Each code or repository-backed evidence task receives focused checks and review against its current base, assessing both the task contract and repository standards without letting one assessment mask the other. An external-evidence task receives verification against its declared evidence contract. A code parent receives aggregate tests and review against its issue and repository standards before destination merge: against its integration branch for integration-branch delivery or against the top branch for linear-stack delivery. An evidence-only parent and an umbrella receive aggregate evidence review and human acceptance. Human merge is the default for a published destination PR. `gh stack merge` requires explicit current merge authority even when every layer is approved.

Parent review may fix a trivial integration-only defect through the same local-review gate or route a trivial linear-stack defect to its owning layer. Substantive or independently testable missing work becomes an approved task. Reopen the responsible task when its original criteria were not met.

Project memory represents an umbrella or integration parent as active work and task changes as in-progress, merged-to-integration, or stack-reviewed progress. It describes a code parent as implemented only after reaching the destination branch, an evidence-only parent as complete only after aggregate evidence approval, and a superseded source as resolved only after every replacement issue exists and owns its complete contract.
