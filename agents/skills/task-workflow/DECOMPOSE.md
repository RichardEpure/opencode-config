# Decompose

## 1. Establish the source

Resolve the repository, tracker adapter, destination branch, and source problem or issue. An existing source must be an issue, not a pull request. When the user supplies only a problem, inspect repository issue conventions and draft only the durable issue or issues the approved decomposition actually needs; do not create a temporary source merely to supersede it.

Read the source body and material comments, repository instructions, issue templates, contribution guidance, accepted decisions, relevant project memory, current implementation, tests, and existing tracker or branch artefacts. Scope investigation to the selected source and the boundaries needed for this level. For a previously identified parent, recover the enclosing criteria and check upstream results against the current repository before designing tasks. Reconcile compatible sub-issues, dependencies, branches, and PRs; never duplicate, discard, or repurpose them silently. When material comments changed the contract, stop and preview a repository-conventional source-body update or an approved durable decision source; discussion alone is not a fresh-session contract.

Stop and recommend decision work when product or architectural questions still affect this level's contracts. If the source already fits one fresh session, has no independently valuable slices, and its expected code change fits one reasonably reviewable PR, create no children and recommend ordinary single-session implementation. For an existing child or replacement parent, preserve its relationships and preview a durable standalone handoff through [TRACKERS.md](TRACKERS.md) for approval. End decomposition here. Otherwise continue.

Completion criterion: the outcome is durable and sufficiently decided, and every issue this workflow will create is necessary.

## 2. Choose the disposition

Classify the source before designing issue edges. Honour an existing approved role. If a selected integration parent now requires multiple parents, pause for explicit replanning.

- **Integration parent:** the source retains one bounded outcome and can be satisfied by fresh-session tasks through one approved repository delivery topology.
- **Umbrella:** the source retains aggregate acceptance criteria, a combined outcome, cross-parent verification, or a final coordination decision. Create integration-parent sub-issues beneath it; the umbrella owns no integration branch.
- **Superseded source:** independent replacement integration parents collectively own every source criterion, and no aggregate contract remains. Create the replacements as standalone issues. After all replacements exist and are verified, record supersession through the selected tracker adapter and close or complete the source using repository conventions.

Dependencies between replacement parents do not by themselves require an umbrella. Use native blocker relationships between them. If disposition is ambiguous, show which source criteria would remain at the umbrella and ask one narrow question.

Completion criterion: the source is an integration parent, an umbrella with aggregate criteria, or fully covered by independent replacements.

## 3. Design the graph

Draft only the immediate children or replacements of this source. Choose the smallest set of independently reviewable issues that collectively satisfy the retained contract:

- For an integration parent, create tasks that each fit one fresh session.
- For an umbrella, create integration parents that each own an independently integrated outcome.
- For a superseded source, create self-contained replacement integration parents with no operational dependency on the closed source.

For each proposed issue establish its natural title, deliverable, relevant current behaviour, boundaries, acceptance evidence, blockers, and whether it produces code, repository-backed evidence, or external evidence. Every retained source criterion must have exactly one clear owner or an explicitly aggregate owner.

Inspect every pair on the same frontier for contract or mutation overlap. Merge, sequence, or establish a seam until each frontier is safe for parallel work. Validate that the dependency graph is acyclic.

For an umbrella or superseded source, **go directly to step 6** after checking the parent boundaries and dependencies. Defer task design, delivery selection and branch creation to each parent's own decomposition.

For an integration parent, check each task against the fresh-session and one-reviewable-PR rules in [CONTRACT.md](CONTRACT.md). Split oversized tasks into smaller complete outcomes at this level. Use expand-migrate-contract ordering for a wide mechanical change that cannot remain working as one vertical slice.

Native tracker relationships carry parentage and blockers; mention an exceptional source or prerequisite in prose only when the issue would otherwise be ambiguous.

Completion criterion: every retained criterion is owned, every edge is necessary, and issues on the same frontier can be worked on independently at the selected level.

## 4. Choose the delivery topology

For the selected repository-changing integration parent, compare the two topologies in [CONTRACT.md](CONTRACT.md) against the proposed task graph and the criteria below.

Choose an integration branch when the graph branches, useful parallel frontiers exist, tasks have mixed result kinds, the parent needs isolated aggregate correction before destination publication, repository policy expects one aggregate parent PR, or stack capability is unavailable.

Choose a linear GitHub stack only when at least two repository-changing tasks form one strict dependency chain in one repository, each layer builds directly on the preceding layer, every layer remains independently reviewable and green, the sequence tells one cohesive implementation story, every task layer will be published as a PR, aggregate acceptance can run against the top branch, and the task count fits the host's current stack-size limit. The stack replaces the integration branch and uses the destination as its trunk. Native blocker edges still express implementation order; the approved stack topology permits the controlled downstack readiness in [STACKS.md](STACKS.md). A single task leaves this workflow for ordinary single-session implementation as established in step 1.

Before proposing a stack, verify repository policy and checks support GitHub Stacked PRs and stack-aware merge, and verify the official `github/gh-stack` extension and repository feature are available as described in [STACKS.md](STACKS.md). Installing the extension or enabling a repository feature requires separate explicit user approval. When a stack is structurally preferable but capability is merely missing or uncertain, show that constraint and ask whether to establish capability or use an integration branch. Choose the integration branch without asking when policy or host support makes stacks infeasible.

Completion criterion: the selected repository-changing parent has one justified, feasible delivery topology, and a linear stack is selected only for a strict cohesive chain.

## 5. Establish delivery

For an integration parent using an integration branch, preflight whether child PRs may target a non-default branch and whether equivalent required checks run there. If the topology is unsupported, stop and explain the incompatibility; never redirect workflow-created task PRs to the destination.

Create `integration/<parent-id>-<slug>` from the current destination only as part of the approved publication batch. When active project memory exists, record its creation revision, the last explicitly reconciled destination revision, and current integration head in external coordination, not the public issue body. Without active project memory, prove before mutation that Git ancestry and branch or PR history will preserve those facts. Later destination movement is observation-only until the user explicitly instructs an integration update.

For a linear-stack parent, create no integration branch during decomposition. Record the destination trunk and ordered task chain in the approved natural parent coordination comment or external coordination record. Stack branches and the GitHub stack object are established incrementally during task execution through [STACKS.md](STACKS.md).

An evidence-only integration parent uses no repository delivery topology.

Completion criterion: every integration parent being decomposed now has one feasible delivery topology and deterministic branch names, or is explicitly evidence-only.

## 6. Preview and publish

Prepare each [issue preview](../issue/SKILL.md#preview-and-approval) and combine them into one numbered batch in chat. Lead with a proposed [status tree](STATUS.md) using the same preview numbers for new issues and relationships. Show shared details once. Include these decomposition details alongside the issues:

- Source creation or preserved source identity.
- Source disposition: integration parent, umbrella, or superseded.
- The result kind for each task.
- Blocking edges and parallel frontiers.
- Only when proposing the selected parent's tasks, the delivery topology and concise rationale. Show the destination and integration branch for integration-branch delivery; show the destination trunk and ordered bottom-to-top task chain for linear-stack delivery; otherwise show evidence-only status.
- Existing artefacts to reuse and every tracker, branch, comment, closure, and external-record mutation.

Ask about granularity, missing scope, false independence, blocking edges, and source disposition. Obtain explicit approval for the complete batch in chat. Immediately before mutation, re-fetch source, hierarchy, dependencies, branches, destination revision, repository visibility, and external records. If the proposal or material state changed, present the full revised batch for fresh approval.

One explicit approval authorises only the listed issue, relationship, dependency, delivery-topology, integration-branch, natural-comment, source-closure, and external-record mutations. Follow [TRACKERS.md](TRACKERS.md). Create prerequisites first, map preview numbers to returned issue IDs and verify the resulting relationships. On partial failure, re-fetch actual results and resume without duplicating successful artefacts.

Preserve issue bodies unless the approved batch canonicalises material decisions as described above. For integration-branch delivery, add one natural GitHub comment or external coordination note naming the integration branch and saying that unblocked tasks may be worked independently; include no revision in the public comment. For linear-stack delivery, state naturally that the named tasks form an ordered GitHub PR stack rooted at the destination and list them bottom to top. For evidence-only work, state naturally that tasks produce independently verifiable outcomes without a repository delivery topology. Create no workflow labels or project states unless repository policy defines them.

For a superseded source, create and verify every replacement before closing the source. If any replacement or relationship is missing, keep the source open. For GitHub, add a natural comment such as `This issue has been split into #421 and #422. Each now owns an independent outcome, so this issue is closed as superseded.` For local tracking, atomically record replacement IDs and `resolution: superseded` instead. Then close or complete the source using repository conventions.

After successful local creation or remote publication, show the verified [status tree](STATUS.md) with actual IDs and next actions. For example, `Next: Decompose #101 or #103.` or `Next: Start #105.` If nothing is ready, identify the blocker. End the operation here.

Completion criterion: approved issues and edges exist exactly once, every required shared base exists, any superseded source is safely resolved, and the reported initial frontiers match tracker reality.
