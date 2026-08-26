# Memory Format

Create only records with useful content. Use standard Markdown links such as `[Current state](State.md)` and YAML frontmatter for machine-managed metadata.

## Layout

```text
repos/
  .history/
    provider.json
  Index.md
  project-name/
    Project.md
    State.md
    Open Questions.md
    Glossary.md
    Decisions/
    Work/
      workstream-name/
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
    .history/
      coordination.json
      locks/
```

`Project.md` and `State.md` are created by `setup-memory`. Everything else is lazy.

Root and project `.history/` directories are reserved adapter metadata, created only when the selected history or concurrency adapter needs them. Do not link them from notes, edit them as memory, migrate them between providers, or treat them as durable project knowledge. Root `provider.json` lazily binds the memory root to a confirmed Personal OneDrive only when physical history is first requested. Project `coordination.json` and `locks/` follow [the concurrency contract](CONCURRENCY.md) and never contain intended memory content.

## Project.md

Use this metadata shape:

```yaml
---
memory-version: 1
memory-id: 00000000-0000-0000-0000-000000000000
setup-complete: true
repository-name: project-name
repository-paths:
  - C:/path/to/project-name
git-common-directories:
  - C:/path/to/project-name/.git
identity-remote-name: origin
identity-remote: github.com/owner/project-name
remotes:
  - github.com/owner/project-name
status: active
tracker:
  mode: local-first-github
  github: owner/project-name
  github-labels: {}
---
```

`Project.md` activates memory only when `memory-version` is supported, `memory-id` is a valid UUID, `setup-complete` is exactly `true`, `status` is `active`, and identity evidence matches. `setup-complete: true` means the local memory records were written, atomically activated, and verified; history-provider availability does not affect activation.

For identity comparison:

- `repository-paths` contains project roots, never arbitrary current subdirectories.
- Resolve paths to absolute forward-slash form, remove trailing separators, and resolve symlinks or junctions when feasible.
- Compare Windows drive and UNC paths case-insensitively; use platform-native case rules elsewhere.
- `git-common-directories` uses the same path rules and records the resolved common directory, not a worktree `.git` pointer file.
- `identity-remote-name` names the one remote selected during setup as project identity, normally `origin`; `identity-remote` stores its normalized value. Only this pair participates in remote-only activation.
- Normalize GitHub SSH, SCP-like, and HTTPS remotes to lowercase `github.com/owner/repository`, without credentials or trailing `.git`.
- For other hosts, lowercase the host, remove credentials and trailing `.git`, and preserve path case unless the host is known to be case-insensitive.

Omit unavailable values rather than inventing them.

The body contains durable information that cannot be inferred cheaply from the repository:

- purpose and intended outcome
- scope and explicit exclusions
- stakeholders or external dependencies when relevant
- durable constraints
- observable measures of success

Do not turn `Project.md` into current status, a glossary, or a plan.

## Index.md

The root index is human-readable and contains one row per immediate project directory:

```markdown
# Project Memory

| Project | Repository | Status |
| --- | --- | --- |
| [Project name](project-name/Project.md) | owner/project-name | Active |
```

Metadata in `Project.md`, not the index, determines identity. Update the index when setup or repair creates, renames, archives, or materially re-identifies a project.

## State.md

Keep this short and current. Include only:

- current phase and immediate objective
- active workstreams as relative links
- blockers
- next action
- latest material verification state when it affects what happens next

Rewrite stale entries. Do not append dated progress entries.

## Open Questions.md

Create this lazily for unresolved project-wide choices or missing evidence that spans workstreams. Order questions by what blocks progress and remove them when resolved. Workstream-specific questions remain with their workstream.

## Glossary.md

Define only project-specific domain concepts. Pick one canonical term, provide a tight definition, and list avoided synonyms when useful. Keep implementation details elsewhere.

## Decisions

Use sequential names such as `Decisions/0001-use-postgres.md`. Scan active and archived decision records before allocating the next number.

A decision records an accepted, consequential trade-off that is hard to reverse or surprising without context. Include the decision, context, rationale, and only useful consequences or rejected alternatives. Use frontmatter for `date` and `status`. A replacement decision uses `supersedes`; the replaced decision becomes `status: superseded` and uses `superseded-by`. Values are relative links from the decision file. Preserve superseded records and link both directions.

Do not preserve a proposal that was corrected or abandoned before acceptance merely to narrate activity. When an accepted decision is reversed, never restore old current-state files as a substitute for a replacement decision; implementation and constraints may have changed since the original was accepted.

## Workstreams

Use a kebab-case directory under `Work/` for each concurrent feature, investigation, or substantial maintenance effort.

- `Brief.md`: problem, outcome, scope, constraints, and success criteria.
- `State.md`: workstream-specific current state, blocker, and next action.
- `Plan.md`: implementation strategy and independently valuable vertical slices.
- `Open Questions.md`: unresolved decisions or missing evidence, ordered by what blocks progress.

Create only the records the workstream needs. Root `State.md` links active workstreams rather than duplicating their detail.

When work completes, remove it from root state and move the workstream into `Archive/`, preserving final outcome and durable links. Move generally useful decisions and explanations to their canonical project-level locations first.

## Research and explanations

Research records evidence and cites primary sources with URLs, repository paths, document names, or people and dates. Research does not silently become a decision.

Explanations capture durable, non-obvious understanding likely to help a future agent or human. Do not cache facts that are easy to recover from the repository.

## Naming and links

- Use `Project.md`, `State.md`, and other canonical names exactly as shown.
- Use kebab-case for workstreams and collection entries.
- Use relative Markdown links, not Obsidian wikilinks, embeds, Dataview, or plugin syntax.
- Keep links relative to the current note so the project directory remains portable.
