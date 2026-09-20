# Memory Format

Create only records with durable knowledge or useful context for unfinished work. Use standard Markdown links and YAML frontmatter for machine-read metadata. Codebase-understanding records may use fenced Mermaid with a textual fallback as defined by their shared contract.

## Layout

```text
<memory-root>/
  Index.md
  <repository-name>/
    Project.md
    State.md
    Orientation.md
    Glossary.md
    Decisions/
    Work/
      <workstream>.md
    Issues/
      Drafts/
      Published/
      Baselines/
    Research/
    Explanations/
    Archive/
      Issues/
      Work/
        <workstream>.md
    .history/
      lock
```

`Project.md` and `State.md` are created by `setup-memory`. Everything else, including `Orientation.md`, is lazy. `Issues/` exists only when `Project.md` configures a tracker.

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

## Codebase understanding

`Orientation.md` is the optional human entry point to implemented codebase structure. Typed records under `Explanations/` cover major modules, critical flows, genuine lifecycles, logical data ownership, and deployment topology. Follow the shared [codebase-understanding contract](CODEBASE-UNDERSTANDING.md) for metadata, naming, source anchors, inline Mermaid, freshness, manual-edit preservation, and delta reconciliation.

Keep this material selective. It stores expensive-to-reconstruct relationships and change guidance, not generated file trees, function catalogues, physical schemas, or a duplicate of maintained repository documentation.

## Questions and glossary

Keep unresolved project-wide choices or evidence gaps in root state and workstream-specific questions in their workstream record. Before removing a resolved question, route a durable answer to the relevant decision, research, explanation, charter, or workstream.

`Glossary.md` contains only project-specific canonical terms, tight definitions, and useful avoided synonyms. Existing repository domain documentation remains authoritative for what it documents; link to it instead of copying it.

## Decisions

Use sequential names such as `Decisions/0001-use-postgres.md`. Allocate the next number across the existing `Decisions/` directory.

A decision records an accepted consequential trade-off that is costly to reverse or surprising without context. Include context, decision, rationale, useful consequences, and evidence. Frontmatter contains `date` and `status`; valid statuses are `accepted` and `superseded`.

When a decision replaces another, the new record uses `supersedes`, the old record uses `superseded-by`, and both values are relative links. Keep both records in `Decisions/`. A repository ADR covering the same choice is linked as the maintained public record; external memory keeps only supplementary context.

For a partial amendment, retain the older decision's accepted portions and add a prominent note identifying the replaced clause and linking to the amending decision. The newer decision links back and states the amendment's scope. Reading either record alone must reveal which guidance currently applies.

Remove corrected or abandoned pre-acceptance proposals rather than preserving an activity narrative.

## Workstreams

Use one kebab-case file at `Work/<workstream>.md` for a concurrent feature, investigation, or substantial multi-session maintenance effort. It is the resume record; include only useful sections:

- **Outcome and constraints:** accepted problem, scope, and success criteria; link to a canonical issue rather than copying its contract
- **Current position:** implemented or investigated result, blockers, and verification; include workspace, branch, revision, and relevant uncommitted paths when claims depend on them
- **Findings:** important evidence, explicitly uncertain hypotheses, and approaches ruled out with reasons
- **Next steps:** the first unfinished action and any useful remaining strategy, including pending approvals or external operations awaiting local reconciliation
- **Open questions:** unresolved choices or evidence gaps

Distinguish verified local progress from results integrated into the destination branch. On resume, recheck the recorded source context and external state before relying on implementation or verification claims. Use links for detailed supporting research and explanations; avoid duplicating tracker state.

When work completes, route generally reusable knowledge to its project collections. Reduce the workstream document to useful accepted scope, final verified outcome, and durable links; move it to `Archive/Work/<workstream>.md`. Update affected links and remove it from root state. Keep no unfinished next action on completed work.

## Research and explanations

Research records an expensive-to-recover question, conclusions, primary evidence, date or source version, uncertainty, and a recheck condition when relevant. Raw browsing notes and cheap repository facts do not belong.

Explanations capture durable non-obvious understanding with repository or source anchors and the condition that would invalidate it. Codebase-understanding records use the typed forms defined by their shared contract. Material intended for repository users follows the shared artifact-routing contract instead.

## Naming and links

- Use canonical filenames exactly as shown.
- Use kebab-case for workstreams and collection entries.
- Keep numbered IDs for decisions and local issues; other collections use descriptive names.
- Use relative Markdown links, not Obsidian syntax. Fenced Mermaid in codebase-understanding records is the only renderer extension and always has a textual fallback.
