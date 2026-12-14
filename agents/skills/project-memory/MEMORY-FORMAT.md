# Memory Format

Create records for durable knowledge and useful context for unfinished work. Use standard Markdown links and YAML frontmatter for machine-read metadata.

## Layout

```text
<memory-root>/
  Index.md
  <repository-name>/
    Project.md
    State.md
    Glossary.md
    Docs/
      Decisions/
        0001-use-postgres.md
      <topic>.md
    Research/
    Work/
      <workstream>.md
    Issues/
      Drafts/
      Published/
      Baselines/
    Archive/
      Issues/
      Work/
        <workstream>.md
    .history/
      lock
```

`setup-memory` creates `Project.md` and `State.md`. Create other project records and directories as needed. `Issues/` requires a configured tracker.

`.history/lock` is operational metadata governed by [CONCURRENCY.md](CONCURRENCY.md). It is excluded from Git history and is never linked or treated as project knowledge. A Git history provider also creates a `.git/` directory in the immediate project-memory directory.

## Project.md

Use this metadata shape, omitting optional fields that do not apply:

```yaml
---
memory-id: 00000000-0000-0000-0000-000000000001
status: active
repository-name: project-name
repository-paths:
  - C:/path/to/project-name
git-common-directories:
  - C:/path/to/project-name/.git
identity-remote: github.com/owner/project-name
history: git
tracker:
  mode: local-first-github
  github: owner/project-name
  next-local-id: 1
  github-labels: {}
---
```

The current metadata fields are a non-nil UUID `memory-id`, `status`, `repository-name`, `history`, and the applicable identity fields shown above. Valid statuses are `active` and `inactive`. Valid history providers are `git` and `onedrive`. Omit `tracker` when issue tracking is disabled. Format compliance is maintained during ordinary use rather than used as an activation gate.

The body is a compact durable charter containing only useful purpose, scope, explicit exclusions, constraints, external dependencies, and project-level success conditions that cannot be inferred cheaply from the repository. Current status, terminology, implementation detail, and plans belong elsewhere.

## Identity and activation

Use `<repository-name>` as the normal project directory. Only when that immediate directory belongs to another identity, use `<remote-owner>--<repository-name>` or ask for a short namespace when no owner is available.

Ordinary activation checks only those likely directory names. A candidate activates when its content establishes existing opt-in and at least one available identity signal matches without another signal clearly identifying a different project. Explicitly inactive registrations remain inactive. Match using:

- an exact registered project root or its current descendant
- an exact resolved Git common directory
- the normalized identity remote

For non-Git projects, require a registered path match. A directory name or root index entry alone does not establish identity or opt-in. Report ambiguity rather than inventing a registration; incomplete or outdated formatting alone does not prevent use of established memory.

Paths are absolute forward-slash paths without trailing separators. Compare Windows drive and UNC paths case-insensitively. `git-common-directories` records the resolved common directory, not a worktree `.git` pointer file.

Normalize GitHub SSH, SCP-like, and HTTPS remotes to lowercase `github.com/owner/repository` without credentials or trailing `.git`. For other hosts, lowercase the host, remove credentials and trailing `.git`, and preserve path case unless the host is known to be case-insensitive.

Do not scan every project during ordinary activation. Use `Index.md` or broader immediate metadata discovery only during explicit setup or repair. Apply the current contract through the skill's best-effort normalization workflow.

## Index.md

The root index is a human registry, not an activation database:

```markdown
# Project Memory

| Project | Repository | Status |
| --- | --- | --- |
| [Project name](project-name/Project.md) | owner/project-name | Active |
```

Keep active and inactive registrations in the index. Re-read it immediately before a focused update; if it changed incompatibly, stop rather than overwriting it.

## State.md

Keep root state to one screen. It is a router containing:

- active workstreams as relative links, each with a short status or next action
- project-wide blockers
- unresolved project-wide questions that affect current work
- one immediate project-level next action only when it adds information
- material verification state only when it affects what happens next

Small tasks may keep their objective, current position, useful findings, and next action here instead of creating a workstream. Rewrite stale entries and remove completed progress that no longer affects the next action. Do not append a progress diary or duplicate workstream plans.

## Documentation

Use `Docs/<topic>.md` when a discussion or implementation establishes requirements, rules, designs or behaviour that future issues and tasks can reference together. Give the topic a stable path. Organise related topics into subdirectories as they grow.

Describe the current agreement, including examples and edge cases where useful. Identify which parts are implemented and which are planned when they differ. Link supporting decisions, research and maintained repository documentation. A fenced Mermaid diagram can illustrate a relationship; explain the point in the surrounding text.

Update the affected sections when an agreement or implementation changes. Preserve compatible human edits. Check claims about current behaviour against the implementation and flag any unresolved discrepancy.

## Questions and glossary

Keep unresolved project-wide choices or evidence gaps in root state and workstream-specific questions in their workstream record. Before removing a resolved question, record the answer in the relevant document, decision, research, charter or workstream.

`Glossary.md` contains only project-specific canonical terms, tight definitions, and useful avoided synonyms. Existing repository domain documentation remains authoritative for what it documents; link to it instead of copying it.

## Decisions

Record every accepted project decision. Capture smaller choices inline in the relevant document or workstream. Give a choice its own record when its rationale matters across tasks, reversing it would be costly, or a future reader could easily miss why it was made. This applies to product scope, business rules, user experience and engineering choices alike.

Use sequential names such as `Docs/Decisions/0001-use-postgres.md`. Under the project lock, allocate the next number across existing decision records, including any awaiting relocation. Include `date` and `status` in frontmatter; valid statuses are `accepted` and `superseded`. Explain the context, choice and rationale. Include alternatives, consequences and evidence when useful.

When a numbered decision replaces another, mark the old record `superseded`. Use `supersedes` on the new record and `superseded-by` on the old one, both with relative links. Keep both records in `Docs/Decisions/` and update the affected documentation.

For a partial amendment, retain the older decision's accepted portions and add a prominent note identifying the replaced clause and linking to the amending decision. The newer decision links back and states the amendment's scope. Reading either record alone must reveal which guidance currently applies.

Remove corrected or abandoned pre-acceptance proposals rather than preserving an activity narrative.

## Workstreams

Use one kebab-case file at `Work/<workstream>.md` for a concurrent feature, investigation, or substantial multi-session maintenance effort. It is the resume record; include only useful sections:

- **Outcome and constraints:** accepted problem, scope, and success criteria; link to a canonical issue rather than copying its contract
- **Current position:** implemented or investigated result, blockers, and verification; include workspace, branch, revision, and relevant uncommitted paths when claims depend on them
- **Findings:** important evidence, explicitly uncertain hypotheses, and approaches ruled out with reasons
- **Next steps:** the first unfinished action and any useful remaining strategy, including pending approvals or external operations awaiting local reconciliation
- **Open questions:** unresolved choices or evidence gaps

Distinguish verified local progress from results integrated into the destination branch. On resume, recheck the recorded source context and external state before relying on implementation or verification claims. Link to applicable specifications, decisions, research and tracker records.

When work completes, move reusable findings and decisions into their project collections. Retain the accepted scope, task-specific decisions, final verified outcome and durable links in `Archive/Work/<workstream>.md`. Update affected links and remove the completed workstream from `Work/` and root state.

## Research

Use `Research/<topic>.md` for findings that would be expensive to recover. Record the question, conclusions, primary evidence, date or source version, uncertainty and any conditions that warrant revisiting the findings.

## Editing prose

Apply [Humanizer](../humanizer/SKILL.md) once when finalising new or substantially revised prose in `Docs/` (including decisions) and `Research/`. Limit the pass to the prose being authored. Preserve exact requirements, technical terminology, quotations, citations, links, tables, code, diagrams and metadata.

## Naming and links

- Use canonical filenames exactly as shown.
- Use kebab-case for workstreams and collection entries.
- Keep numbered IDs for decisions and local issues; other collections use descriptive names.
- Use relative Markdown links between memory records.
