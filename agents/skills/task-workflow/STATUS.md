# Workflow status tree

Use a fenced `status-tree` block in chat. Show the full hierarchy from the highest enclosing umbrella or independent parent, including siblings and all completed subtrees. Indent by ownership with `├──`, `│` and `└──`. Show each issue once and reference its dependencies by ID on the same line. For a superseded source, note it above the tree and show each replacement as a separate root.

```status-tree
#100 Authentication system      <Umbrella> [1/4 Complete]
├── #101 Identity management    <Parent>   [Complete] [Integration Branch]
│   ├── #109 Identity schema    <Task>     [Complete]
│   └── #110 Repository         <Task>     [Complete]
├── #102 Email authentication   <Parent>   [1/4 Complete] [Integration Branch]
│   ├── #103 Settings           <Task>     [Complete]
│   ├── #104 Tokens             <Task>     [Awaiting Approval] [PR #120]
│   ├── #105 Registration       <Task>     [Blocked by #104]
│   └── #106 Login              <Task>     [Blocked by #105] ←
├── #107 OAuth authentication   <Parent>   [2/3 Approved] [Linear Stack]
│   ├── #111 OAuth setup        <Task>     [Approved] [PR #121]
│   ├── #112 Google provider    <Task>     [Approved] [Builds on #111] [PR #122]
│   └── #113 Microsoft provider <Task>     [Available] [Builds on #112]
└── #108 Account recovery       <Parent>   [Needs Decomposition] [Blocked by #102]
```

Dependency chain: #106 → #105 → #104.

Next: Review PR #120 for #104 or start #113 on top of #112.

## Scope

- **Preview:** Mark the tree `Proposed`. Use `P1`, `P2`, etc. for new issues, including in blocker references. Keep existing tracker IDs. Show proposed relationships and delivery choices without claiming verification or publication. Include the required issue and action previews.
- **List:** `List #106` selects #106 within the full tree. For a bare `list`, use the current workflow and focus if known. Ask for the root or issue ID when the workflow is ambiguous.
- **After decomposition, integration update or completion:** Refresh the tree and select the issue just acted on. Include newly unblocked work in the summary.
- **Start or resume:** Select the task. Keep workspace, review and approval details outside the tree.

Show the full tree once per milestone. Narrow the view only on explicit request. Verify each state against the required evidence at any display depth.

## Row format

`ID Title <Role> [State] [Progress] [Dependency] [Delivery] [PR] ←`

Use actual tracker IDs (`#105` or `L-0005`) for live trees. Align columns where practical. Give each issue one role (`<Umbrella>`, `<Parent>` or `<Task>`) and as many applicable labels as needed, in this order. End only the selected row with `←`. Omit the arrow when there is no selection. These are display conventions only; never persist them as tracker labels, issue text or new statuses.

- **State:** Use title case for all displayed labels. Derive them from [CONTRACT.md](CONTRACT.md) and [TRACKERS.md](TRACKERS.md). Use `[Needs Decomposition]`, `[Standalone]`, `[Available]`, `[In Progress]` or `[Blocked]` as appropriate. If evidence is incomplete, identify what needs verification.
- **Progress:** Count verified complete immediate children over required immediate children, e.g. `[2/5 Complete]`. For an open linear stack before landing, count layers with current verified approval instead, e.g. `[2/3 Approved]`. Include queued layers whose approvals remain valid. Show `[Ready for Integration]` when the aggregate review prerequisites pass. Omit counts for undecomposed or completed nodes.
- **Dependency:** Use `[Blocked by #105, #106]` when dependencies prevent work. Combine independent facts such as `[Needs Decomposition] [Blocked by #102]`. For work that can proceed on an unmerged dependency, use the labels below.
- **Delivery and PR:** Show the applicable parent strategy (`[Integration Branch]`, `[Linear Stack]` or `[Evidence Only]`) and relevant verified `[PR #120]` or `[Draft PR #121]`.

For a blocked selection, summarise the outstanding dependency chains below the tree. Include blockers outside the displayed hierarchy and show inherited parent blockers on affected rows. When work remains, end the live summary with a short **Next** line giving actionable IDs or the exact blocker. Respect existing approval and stop rules.

## Work on an unmerged dependency

For both delivery strategies, use `[Builds on #104]` when a task can start on #104's unmerged work. The parent shows the delivery strategy.

| Verified readiness | Before starting | During implementation |
| --- | --- | --- |
| Ordinary | `[Available]` | `[In Progress]` |
| Unmerged dependency | `[Available] [Builds on #104]` | `[In Progress] [Builds on #104]` |

Keep the label while the task uses that unmerged base, including during review. Append `[Draft PR #121]` when a draft exists. Name the predecessor in suggested starts. Explain the branching implications at start using [EXECUTE.md](EXECUTE.md) or [STACKS.md](STACKS.md).

If a provisional blocker stops qualifying, show `[In Progress] [Paused] [Blocked by #104]`. Once its result reaches integration, replace `[Builds on #104]` with `[Transition Required]` while rebase or retargeting remains outstanding. If only blocker closure remains, show `[Blocked by #104]`.

## Approval and delivery

Use these labels in both the tree and user-facing summaries. Keep the internal workflow states for coordination.

| Label | Required evidence |
| --- | --- |
| `[Awaiting Approval]` | Work is ready for human review and the current result awaits acceptance. |
| `[Approved]` | The current result has verified acceptance and awaits merge. For a stack layer this means `stack-reviewed`. Each parent needs its own aggregate acceptance. |
| `[Queued for Merge]` | The host confirms an active merge queue entry. For `stack-queued`, label the parent and included tasks. Recheck approvals and blockers on ejection. |
| `[Merged · Pending Completion]` | The merge landed on the required branch and verification or issue closure remains outstanding. |
| `[Complete]` | The result is verified and the issue is closed. Code must have reached the integration branch for an integration-branch task, or the destination for a stack layer or code parent. Evidence-only work and umbrellas follow their aggregate or individual evidence requirements. |

Check approval against the current revision and applicable review rules. Passing checks alone establish neither human acceptance nor merge authority.

## Presentation

The OpenCode renderer uses the trailing arrow and `[Blocked by …]` links to colour issue IDs and titles: blue for the selection, red for direct blockers and orange for indirect blockers. `[Builds on …]` appears in orange alongside the lifecycle colour. Keep the tree readable as plain text in other clients using the same fence, arrow and labels.
