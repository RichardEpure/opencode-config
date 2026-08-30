# Decompose

## 1. Establish the source

Resolve the repository, tracker adapter, destination branch, and source problem or issue. An existing source must be an issue, not a pull request. When the user supplies only a problem, inspect repository issue conventions and draft only the durable issue or issues the approved decomposition actually needs; do not create a temporary source merely to supersede it.

Read the source body and material comments, repository instructions, issue templates, contribution guidance, accepted decisions, relevant project memory, current implementation, tests, and existing tracker or branch artefacts. Reconcile compatible sub-issues, dependencies, branches, and PRs; never duplicate, discard, or repurpose them silently. When material comments changed the contract, stop and preview a repository-conventional source-body update or an approved durable decision source; discussion alone is not a fresh-session contract.

Stop and recommend decision work when product or architectural questions still affect issue contracts. If the source already fits one fresh session, has no independently valuable slices, and its expected code change fits one reasonably reviewable PR, create no children, end this workflow, and recommend ordinary single-session implementation. Otherwise continue decomposition.

Completion criterion: the outcome is durable and sufficiently decided, and every issue this workflow will create is necessary.

## 2. Choose the disposition

Classify the source before designing issue edges:

- **Integration parent:** the source retains one bounded outcome and can be satisfied by fresh-session tasks through one approved repository delivery topology.
- **Umbrella:** the source retains aggregate acceptance criteria, a combined outcome, cross-parent verification, or a final coordination decision. Create integration-parent sub-issues beneath it; the umbrella owns no integration branch.
- **Superseded source:** independent replacement integration parents collectively own every source criterion, and no aggregate contract remains. The replacements stand alone rather than becoming sub-issues of the source. After all replacements exist and are verified, record supersession through the selected tracker adapter and close or complete the source using repository conventions.

Dependencies between replacement parents do not by themselves require an umbrella. Use native blocker relationships between them. If disposition is ambiguous, show which source criteria would remain at the umbrella and ask one narrow question.

Completion criterion: the source is either one integration parent, a meaningful umbrella, or fully replaceable without a ceremonial container.

## 3. Design the graph

Draft the smallest set of independently reviewable issues that collectively satisfy the retained contract:

- For an integration parent, create tasks that each fit one fresh session.
- For an umbrella, create integration parents that each own an independently integrated outcome and may later be decomposed into tasks.
- For a superseded source, create self-contained replacement integration parents with no operational dependency on the closed source.

For each proposed issue establish its natural title, deliverable, relevant current behaviour, boundaries, acceptance evidence, blockers, and whether it produces code, repository-backed evidence, or external evidence. Every retained source criterion must have exactly one clear owner or an explicitly aggregate owner.

Inspect every pair on the same frontier for contract or mutation overlap. Merge, sequence, or establish a seam until each frontier is safe for parallel work. Check every proposed code issue with no children against the one-reviewable-PR rule in [CONTRACT.md](CONTRACT.md). When an issue is likely to produce several thousand changed lines or combine too many concepts, split it into smaller complete outcomes or make it a parent with smaller child issues. Treat line count as a warning, not a fixed limit. Use expand-migrate-contract ordering for a wide mechanical change that cannot remain working as one vertical slice. Validate that every dependency graph is acyclic and that each task fits one fresh session.

Keep issue bodies natural. Follow repository templates and examples. Native tracker relationships carry parentage and blockers; mention an exceptional source or prerequisite in prose only when the issue would otherwise be ambiguous.

Completion criterion: every retained criterion is owned, every edge is necessary, and every frontier is independently executable.

## 4. Choose the delivery topology

For each repository-changing integration parent, compare the two topologies in [CONTRACT.md](CONTRACT.md) and choose the one that best matches the approved graph. Do not prefer a stack merely because tasks have an order.

Choose an integration branch when the graph branches, useful parallel frontiers exist, tasks have mixed result kinds, the parent needs isolated aggregate correction before destination publication, repository policy expects one aggregate parent PR, stack capability is unavailable, or the user intends one automated local run with an aggregate parent PR.

Choose a linear GitHub stack only when at least two repository-changing tasks form one strict dependency chain in one repository, each layer builds directly on the preceding layer, every layer remains independently reviewable and green, the sequence tells one cohesive implementation story, every task layer will be published as a PR, aggregate acceptance can run against the top branch, and the task count fits the host's current stack-size limit. The stack replaces the integration branch and uses the destination as its trunk. Native blocker edges still express implementation order; the approved stack topology permits the controlled downstack readiness in [STACKS.md](STACKS.md). A single task leaves this workflow for ordinary single-session implementation as established in step 1.

Before proposing a stack, verify repository policy and checks support GitHub Stacked PRs and stack-aware merge, and verify the official `github/gh-stack` extension and repository feature are available as described in [STACKS.md](STACKS.md). Installing the extension or enabling a repository feature requires separate explicit user approval. When a stack is structurally preferable but capability is merely missing or uncertain, show that constraint and ask whether to establish capability or use an integration branch. Choose the integration branch without asking when policy or host support makes stacks infeasible.

Completion criterion: every repository-changing integration parent has one justified, feasible delivery topology, and a linear stack is selected only for a strict cohesive chain.

## 5. Establish delivery

For an integration parent using an integration branch, preflight whether child PRs may target a non-default branch and whether equivalent required checks run there. If the topology is unsupported, stop and explain the incompatibility; never redirect workflow-created task PRs to the destination.

Create `integration/<parent-id>-<slug>` from the current destination only as part of the approved publication batch. When active project memory exists, record its creation revision, the last explicitly reconciled destination revision, and current integration head in external coordination, not the public issue body. Without active project memory, prove before mutation that Git ancestry and branch or PR history will preserve those facts. Later destination movement is observation-only until the user explicitly instructs an integration update.

For a linear-stack parent, create no integration branch during decomposition. Record the destination trunk and ordered task chain in the approved natural parent coordination comment or external coordination record. Stack branches and the GitHub stack object are established incrementally during task execution through [STACKS.md](STACKS.md).

An evidence-only integration parent uses no repository delivery topology. Umbrella and superseded-source decomposition create no integration branches or stacks in this invocation; each replacement or child integration parent establishes its own delivery topology when its task graph is separately approved.

Completion criterion: every integration parent being decomposed now has one feasible delivery topology and deterministic branch names, or is explicitly evidence-only.

## 6. Preview and publish

Show one numbered batch preview containing:

- Source creation or preserved source identity.
- Source disposition: integration parent, umbrella, or superseded.
- For each task or integration parent, a concise summary alongside its exact publishable title, summarized acceptance evidence, result kind, labels, attachments, parentage, dependencies, and other non-body tracker fields. Put its exact body only in the shared browser preview required by [CONTRACT.md](CONTRACT.md).
- Blocking edges and parallel frontiers.
- For an integration parent, the selected delivery topology and concise rationale. Show the destination and integration branch for integration-branch delivery; show the destination trunk and ordered bottom-to-top task chain for linear-stack delivery; otherwise show evidence-only status.
- Existing artefacts to reuse and every tracker, branch, comment, closure, and external-record mutation.

Ask about granularity, missing scope, false independence, blocking edges, and source disposition. When remote issue creation is proposed, ask explicitly whether the complete chat and browser batch is okay to publish. If the user requests changes, revise the proposal and replace the entire preview, including unchanged issues, before asking again. Immediately before mutation, re-fetch source, hierarchy, dependencies, branches, destination revision, repository visibility, and external records. A material change invalidates the preview and requires a fresh complete preview and approval.

One explicit approval authorises only the listed issue, relationship, dependency, delivery-topology, integration-branch, natural-comment, source-closure, and external-record mutations. Follow [TRACKERS.md](TRACKERS.md). Create blockers before dependants where the tracker supports dependency arguments at creation. On partial failure, re-fetch actual results and resume without duplicating successful artefacts.

Preserve issue bodies unless the approved batch canonicalises material decisions as described above. For integration-branch delivery, add one natural GitHub comment or external coordination note naming the integration branch and saying that unblocked tasks may be worked independently; include no revision in the public comment. For linear-stack delivery, state naturally that the named tasks form an ordered GitHub PR stack rooted at the destination and list them bottom to top. For evidence-only work, state naturally that tasks produce independently verifiable outcomes without a repository delivery topology. Create no workflow labels or project states unless repository policy defines them.

For a superseded source, create and verify every replacement before closing the source. If any replacement or relationship is missing, keep the source open. For GitHub, add a natural comment such as `This issue has been split into #421 and #422. Each now owns an independent outcome, so this issue is closed as superseded.` For local tracking, atomically record replacement IDs and `resolution: superseded` instead. Then close or complete the source using repository conventions.

After successful local creation or remote publication, when the verified initial frontier contains an implementation-ready task, end with this short handoff: `Tasks are ready. In a fresh session, use the task-workflow skill to list available tasks or start <issue-id>.` If no task is ready, report the exact blocker or further decomposition needed instead of showing this handoff.

Completion criterion: approved issues and edges exist exactly once, every required shared base exists, any superseded source is safely resolved, and the reported initial frontiers match tracker reality.
