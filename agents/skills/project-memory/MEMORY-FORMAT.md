# Memory Format

Create only records with durable value. Use standard Markdown links and YAML frontmatter for machine-read metadata. Codebase-understanding records may use fenced Mermaid with a textual fallback as defined by their shared contract.

## Layout

```text
<memory-root>/
  Index.md
  <repository-name>/
    Project.md
    State.md
    Orientation.md
    Open Questions.md
    Glossary.md
    Decisions/
    Work/
      <workstream>/
        Brief.md
        State.md
        Plan.md
        Open Questions.md
    Issues/
      Drafts/
      Published/
      Baselines/
    Research/
    Explanations/
    Archive/
      Issues/
      Work/
    .history/
      lock
```

`Project.md` and `State.md` are created by `setup-memory`. Everything else, including `Orientation.md`, is lazy. `Issues/` exists only when `Project.md` configures a tracker.

`.history/lock` is operational metadata governed by [CONCURRENCY.md](CONCURRENCY.md). It is excluded from Git history and is never linked or treated as project knowledge. A Git history provider also creates a `.git/` directory in the immediate project-memory directory.

## Project.md

Use this metadata shape, omitting optional fields that do not apply:

```yaml
---
memory-version: 2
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

Required fields are `memory-version: 2`, a non-nil UUID `memory-id`, `status`, `repository-name`, and `history`. Valid statuses are `active` and `inactive`. Valid history providers are `git` and `onedrive`. Omit `tracker` when issue tracking is disabled.

The body is a compact durable charter containing only useful purpose, scope, explicit exclusions, constraints, external dependencies, and project-level success conditions that cannot be inferred cheaply from the repository. Current status, terminology, implementation detail, and plans belong elsewhere.

## Identity and activation

Use `<repository-name>` as the normal project directory. Only when that immediate directory belongs to another identity, use `<remote-owner>--<repository-name>` or ask for a short namespace when no owner is available.

Ordinary activation checks only those likely directory names. A candidate activates only when every required field above is valid, status is `active`, and at least one available identity signal matches without another signal clearly identifying a different project:

- an exact registered project root or its current descendant
- an exact resolved Git common directory
- the normalized identity remote

Paths are absolute forward-slash paths without trailing separators. Compare Windows drive and UNC paths case-insensitively. `git-common-directories` records the resolved common directory, not a worktree `.git` pointer file.

Normalize GitHub SSH, SCP-like, and HTTPS remotes to lowercase `github.com/owner/repository` without credentials or trailing `.git`. For other hosts, lowercase the host, remove credentials and trailing `.git`, and preserve path case unless the host is known to be case-insensitive.

Do not scan every project during ordinary activation. Use `Index.md` or broader immediate metadata discovery only during explicit setup or repair. Version 1 memory requires a previewed `repair-memory` migration and never upgrades on access.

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
- one immediate project-level next action only when it adds information
- material verification state only when it affects what happens next

Rewrite stale entries. Do not append a progress diary or duplicate workstream plans.

## Codebase understanding

`Orientation.md` is the optional human entry point to implemented codebase structure. Typed records under `Explanations/` cover major modules, critical flows, genuine lifecycles, logical data ownership, and deployment topology. Follow the shared [codebase-understanding contract](CODEBASE-UNDERSTANDING.md) for metadata, naming, source anchors, inline Mermaid, freshness, manual-edit preservation, and delta reconciliation.

Keep this material selective. It stores expensive-to-reconstruct relationships and change guidance, not generated file trees, function catalogues, physical schemas, or a duplicate of maintained repository documentation.

## Questions and glossary

Create `Open Questions.md` only for unresolved project-wide choices or evidence gaps. Workstream-specific questions remain with their workstream. Before removing a resolved question, route a durable answer to the relevant decision, research, explanation, charter, or brief.

`Glossary.md` contains only project-specific canonical terms, tight definitions, and useful avoided synonyms. Existing repository domain documentation remains authoritative for what it documents; link to it instead of copying it.

## Decisions

Use sequential names such as `Decisions/0001-use-postgres.md`. Allocate the next number across the existing `Decisions/` directory.

A decision records an accepted consequential trade-off that is costly to reverse or surprising without context. Include context, decision, rationale, useful consequences, and evidence. Frontmatter contains `date` and `status`; valid statuses are `accepted` and `superseded`.

When a decision replaces another, the new record uses `supersedes`, the old record uses `superseded-by`, and both values are relative links. Keep both records in `Decisions/`. A repository ADR covering the same choice is linked as the maintained public record; external memory keeps only supplementary context.

Remove corrected or abandoned pre-acceptance proposals rather than preserving an activity narrative.

## Workstreams

Use a kebab-case directory under `Work/` for a concurrent feature, investigation, or substantial multi-session maintenance effort. Create only what it needs:

- `Brief.md`: accepted problem, outcome, scope, constraints, and success criteria
- `State.md`: current workstream status, blocker, and next action
- `Plan.md`: useful implementation strategy, not a second issue list
- `Open Questions.md`: unresolved choices or evidence gaps

When work completes, route generally useful decisions, research, and explanations to their project collections. Retain `Brief.md`, create a compact verified `Outcome.md`, remove transient state, plan, and resolved questions, then move the directory to `Archive/Work/`. Update known direct links and remove the workstream from root state.

## Research and explanations

Research records an expensive-to-recover question, conclusions, primary evidence, date or source version, uncertainty, and a recheck condition when relevant. Raw browsing notes and cheap repository facts do not belong.

Explanations capture durable non-obvious understanding with repository or source anchors and the condition that would invalidate it. Codebase-understanding records use the typed forms defined by their shared contract. Material intended for repository users follows the shared artifact-routing contract instead.

## Naming and links

- Use canonical filenames exactly as shown.
- Use kebab-case for workstreams and collection entries.
- Keep numbered IDs for decisions and local issues; other collections use descriptive names.
- Use relative Markdown links, not Obsidian syntax. Fenced Mermaid in codebase-understanding records is the only renderer extension and always has a textual fallback.
