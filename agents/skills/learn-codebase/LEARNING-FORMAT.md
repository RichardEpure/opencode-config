# Temporary Learning Workspace

Course state is independent of both the repository and project memory. It is unversioned and disposable.

## Workspace resolution

Run `node scripts/learning-workspace.mjs resolve <workspace-root>` from this skill's directory. The helper resolves the canonical absolute root of the current Git worktree, not its shared Git common directory. For a non-Git project, it uses the canonical absolute workspace root supplied by the caller. It normalizes separators to `/`, lowercases the complete Windows path identity, and calculates its full SHA-256 digest.

Use Node's `os.tmpdir()` as `<os-temp>` and create:

```text
<os-temp>/agent-harness/learn-codebase/<root-sha256>/
```

The helper creates and validates real directories beneath the resolved OS temp directory, rejects filesystem links and identity-marker mismatches, and applies owner-only permissions where the platform supports them. It returns the canonical project root, full workspace key, and workspace path as JSON. Store the root and key in `Course.md`; refuse to resume if either differs from the helper result. Different Git worktrees intentionally receive different courses.

## Layout

Create only files the course needs:

```text
<workspace>/
  .learn-codebase-workspace.json
  Course.md
  Map.md
  Topics/
    <topic-id>.md
  Disagreements/
    <disagreement-id>.md
```

Use lowercase kebab-case IDs and relative Markdown links. Create `Topics/` and `Disagreements/` lazily. Keep transcripts, copied source, browsing notes, and polished lesson documents out of the workspace.

## Course

`Course.md` owns course-level state:

```yaml
---
learning-version: 1
status: active
goal: Modify the codebase safely by hand
project-root: D:/path/to/project
workspace-key: a1b2c3d4e5f678901234567890123456789012345678901234567890123456
started-at: 2026-08-30T12:00:00Z
updated-at: 2026-08-30T12:00:00Z
baseline:
  revision: 0000000000000000000000000000000000000000
  source-state: clean
  changes: []
active-topic: build-and-test-loop
---
```

Valid statuses are `active`, `mastered`, and `complete-with-deferrals`. Valid source states are `clean`, `dirty`, and `non-git`; omit `revision` for non-Git projects. `changes` records each relevant repository-relative path and one or more states: `staged`, `unstaged`, `renamed`, `deleted`, or `untracked`. The body contains only the scope, concise route, and any course-wide constraint that is not represented in the map.

A dirty baseline also includes `working-tree-fingerprint: sha256:<hex>`. Compute it from a canonical, NUL-delimited sequence containing the full revision and, for every relevant change in sorted path order, its path, states, staged blob ID, index mode and object type when present, and working-tree content digest, file type, executable bit, or deletion marker. Include both old and new paths for a rename and hash untracked file contents. This detects content, mode, and type changes when the revision and dirty path set stay the same. Never place source content itself in metadata.

Before presenting an incomplete lesson, persist its topic ID and source baseline. Interruption never implies mastery.

## Coverage map

`Map.md` is the exhaustive accounting layer, not a generated file tree. Give every concept a stable ID and record:

- purpose and dependencies
- kind: `concept` or `critical-flow`
- status: `planned`, `active`, `mastered`, `deferred`, or `recheck`
- exact first-party paths or path globs covered by it, with one sentence explaining each group's common responsibility
- relevant excluded generated, vendored, or dependency-owned paths
- disagreement and topic-record links when present

Every behaviorally relevant first-party file must be covered directly or by an explicit group. Identify critical flows during the initial survey from executable triggers, externally visible outcomes, and non-trivial cross-module collaboration. Represent each as `critical-flow`; it becomes `mastered` only after its trigger-to-outcome path and modification hazards have been taught and passed. Order nodes by conceptual and dependency relationships, not directory proximity. A deferred hard prerequisite defers its dependent branch.

## Topic records

Create `Topics/<topic-id>.md` after mastery:

```yaml
---
topic-id: build-and-test-loop
status: mastered
mastered-at: 2026-08-30T12:00:00Z
baseline:
  revision: 0000000000000000000000000000000000000000
  source-state: clean
source-anchors:
  - path: package.json
    symbols:
      - scripts.test
depends-on: []
recheck-when:
  - the test command or runner changes
---
```

The body contains these compact sections when useful:

- **Verified model:** the responsibility, mechanism, and relationships demonstrated by the user.
- **Change guidance:** modification hazards, obligations, and verification seams.
- **Mastery evidence:** a concise semantic summary of what the teach-back established, not a quotation or transcript.
- **Corrections:** misconceptions that were corrected and whose recurrence matters.

Topic baselines follow the complete `Course.md` baseline rules. A topic mastered against dirty evidence records its own `changes` and `working-tree-fingerprint`; it does not inherit a later course baseline.

Persist stable path and symbol anchors. Lessons resolve and display current line references at presentation time; durable records do not copy snippets or line numbers that will drift.

## Disagreements

Create `Disagreements/<disagreement-id>.md` only after the user understands the implemented model and explicitly confirms the objection:

```yaml
---
status: open
created-at: 2026-08-30T12:00:00Z
topics:
  - example-topic
source-anchors:
  - path: src/example.ts
    symbols:
      - Example
confidence: medium
promoted-to: []
---
```

Valid statuses are `open`, `deferred`, `promoted`, and `resolved`. The body records implemented behavior, rationale status (`documented`, `inferred`, or `unknown`), the user's objection, preferred direction, confidence basis, and downstream lesson impact.

Promotion requires explicit destination instructions from the user. An unpromoted disagreement remains only in this temporary workspace. If project memory is explicitly selected, activate it and route only the requested self-contained work item or issue through its normal workflow. Otherwise follow the requested destination. With no destination instructions, create nothing outside this workspace. Record a durable target identifier in `promoted-to`, but no promoted artifact may link back to or depend on this temporary file.

## Source drift

At resume, compare the repository with `Course.md` and affected topic baselines. Reverify only nodes intersecting changed evidence or semantic invalidation conditions. Keep unaffected records byte-for-byte. Set invalidated nodes to `recheck`; never preserve mastery that now teaches a false model.

## Storage lifetime

Re-read affected files immediately before each update, then write and verify them directly. Do not create or use locks; concurrent teaching sessions are outside this workflow's scope. The identity marker is validation metadata, not a lock.

The workspace is outside the repository, has no version history, and may be deleted by the operating system. Resume it while present. Never copy it into the repository or project memory. Reset removes only the resolved matching workspace and requires an explicit user request.

Verify YAML metadata, internal links, repository-relative anchors, map accounting, and course status after every update. Report a partial write precisely and re-read all affected files before attempting recovery.
