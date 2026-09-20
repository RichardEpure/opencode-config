# Codebase Understanding

Use this contract for private, human-readable orientation to an active project's implemented architecture. Code, configuration, tests, external systems, and maintained repository documentation remain authoritative. These records synthesize relationships that are expensive for a human to reconstruct; they are not a second implementation contract.

## Layout

Create records lazily:

```text
Orientation.md
Explanations/
  module-<slug>.md
  flow-<slug>.md
  lifecycle-<slug>.md
  data-<slug>.md
  deployment-<slug>.md
```

`Orientation.md` is the human entry point. The orientation layer exists when `Orientation.md` or any typed codebase explanation exists, including imported records. Explanation filenames use kebab-case. Do not create empty categories or records merely to complete the layout.

## Common metadata

Use this frontmatter, omitting fields that do not apply:

```yaml
---
record-type: module
freshness: verified
verified-at: 2026-08-28T12:00:00Z
verified-revision: 0000000000000000000000000000000000000000
source-state: clean
source-anchors:
  - path: src/example/module.ts
    symbols:
      - ExampleModule
  - path: tests/example.test.ts
    symbols:
      - rejects invalid state
recheck-when:
  - the caller-facing interface changes
  - ownership of persisted state changes
---
```

Valid `record-type` values are `orientation`, `module`, `critical-flow`, `lifecycle`, `data-model`, and `deployment`.

Valid `freshness` values are:

- `verified`: the complete record was checked against the recorded source state; Git records require a clean relevant worktree
- `partial`: checked understanding has explicit coverage gaps, or relevant dirty source was checked but cannot be reproduced from its revision alone
- `needs-review`: source evidence changed or the recorded baseline cannot be validated

Valid `source-state` values are `clean`, `dirty`, and `non-git`. Use a full Git commit ID for `verified-revision`; omit it for non-Git projects. A record with relevant dirty source never uses `freshness: verified`: use `partial` when its claims were checked and dirtiness is the remaining reproducibility gap, or `needs-review` when evidence remains uncertain. In either case add `working-tree-paths` containing every relevant changed repository-relative path. A broadly revalidated non-Git record may be `verified`. Record an RFC 3339 UTC instant in `verified-at`.

Source anchors are repository-relative paths plus stable symbols, exported names, routes, configuration sections, or test names. Avoid line numbers. Do not create filesystem links that leave project memory. An immutable remote permalink may supplement an anchor when safe, but never replaces the repository-relative anchor.

`recheck-when` names semantic invalidation conditions, not every file operation that might occur.

## Orientation

Keep `Orientation.md` compact and progressively disclose detail through links. Include only useful sections:

- purpose, scope, and where a reader should begin
- users, external systems, and executable or runtime entry points
- major modules, responsibilities, and dependency direction
- one system or module landscape diagram when it makes relationships clearer
- links to module and critical-flow explanations
- a short recommended reading order
- known coverage gaps or records needing review
- repository documentation that already owns an architecture or product contract

Do not duplicate the README, generate a file tree, catalogue functions, or centralize details that belong in explanation records.

## Module records

A module record explains what a maintainer must know to change a major module safely:

- responsibility and what is deliberately hidden
- caller-facing interface, including inputs, outputs, ordering, errors, configuration, performance, and side effects
- invariants and caller obligations
- incoming callers, outgoing dependencies, adapters, and dependency direction
- state or data owned by the module
- the interface-level test seam and material verification
- where related changes belong and their likely blast radius
- source anchors and useful invalidation conditions

Use the project's domain vocabulary and the codebase-design terms **module**, **interface**, **seam**, and **adapter** when those concepts are meant. Explain the implemented shape rather than proposing a better one.

## Critical-flow records

A critical-flow record covers a recurring cross-module interaction that is costly to trace from scratch:

- trigger and externally visible outcome
- participants and their roles
- ordered happy path
- material branches, failures, retries, and rollback behavior
- state or data transitions
- cross-module invariants and verification
- source anchors and invalidation conditions

Do not record every request or call chain. Prefer flows whose ordering, failure handling, or module collaboration is non-obvious.

## Conditional records

Create a lifecycle record only for a genuine finite state model. Record states, legal transitions, guards, side effects, terminal states, and impossible transitions.

Create a data-model record only when logical relationships or ownership are difficult to infer. Record canonical entities, cardinality, mutation authority, authoritative versus derived data, and important consistency rules. Do not reproduce a physical schema or exhaustive attribute list.

Create a deployment record only when multiple processes, execution environments, configuration sources, stores, queues, or materially different environments make topology non-obvious. Never record secrets or live-environment claims without dated evidence and a recheck condition.

## Diagrams

Put Mermaid source directly in fenced `mermaid` blocks inside Markdown. Use:

- `flowchart` for context, module dependencies, data flow, and deployment topology
- `sequenceDiagram` for critical runtime interactions
- `stateDiagram-v2` for finite lifecycles
- `erDiagram` for small logical data models

Every diagram:

- answers one named question at one abstraction level
- labels nodes and relationships by responsibility or intent
- includes adjacent prose or a table so the record remains useful without Mermaid rendering
- has source anchors and invalidation conditions through its containing record
- avoids meaning encoded only through colour

Prefer fewer than roughly twelve primary nodes. Split or omit a diagram that becomes dense. Use conservative Mermaid syntax and no renderer-specific extensions unless the target renderer has been verified. A diagram is evidence-backed explanation, not decoration or a speculative design.

## Delta reconciliation

Ordinary project-memory reconciliation revisits architectural claims when implemented work changes module responsibility, interface, invariants, dependency direction, entry points, lifecycle, data ownership, a critical flow, deployment topology, or orientation links. Encountered format drift follows ordinary normalization; formatting alone never advances freshness or verification evidence.

Use evidence already gathered during the task. Reverify only affected records and preserve unaffected compliant files byte-for-byte. Update `Orientation.md` when its system shape, links, reading order, coverage, freshness summary, or format needs correction. A non-structural code change requires no architectural refresh.

If a relevant claim cannot be checked cheaply, set the affected record to `needs-review`, explain the exact gap, and leave comprehensive revalidation for the refresh-understanding workflow. Path intersection is evidence, not proof: inspect new or renamed entry points, lifecycles, data ownership, and major configuration when they could introduce uncovered understanding. When an existing orientation layer is present and current work establishes a warranted module, critical flow, lifecycle, data model, or deployment record, create it and update `Orientation.md`; do not bootstrap an absent orientation layer incidentally.

Remove a record only when deletion, absorption, or replacement is established. Otherwise retain it as `needs-review`. Rewrite current understanding rather than appending a change diary.

## Manual edits

Treat the whole document as semantically mergeable. Before writing under the project lock, re-read each target and preserve compatible human wording, examples, annotations, and corrections. Never silently discard a manual addition.

Implemented evidence corrects factual claims about current behavior; report the correction rather than hiding it. Preserve rationale that implementation cannot disprove. Stop and ask when a manual statement appears intentional but conflicts semantically with current evidence.

## Verification

Before completing a write:

- verify every internal memory link and repository-relative source path
- verify named symbols or tests where practical
- check that Mermaid fences are balanced and diagrams have textual interpretation
- ensure metadata describes the source state actually inspected
- identify uncovered or uncertain areas explicitly
- follow ordinary project-memory locking and history
