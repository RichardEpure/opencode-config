---
name: setup-memory
description: Explicitly initialize opt-in external project memory, optionally at a custom absolute root for this machine. Use only when the user asks to run setup-memory, initialize project memory, or set up external memory.
---

# Setup Memory

Initialize one project under the host-advertised root. This is the only normal opt-in path. Run as the primary agent; subagents may return identity or import findings but do not write memory.

Read the project-memory [artifact routing](../project-memory/ARTIFACT-ROUTING.md), [memory format](../project-memory/MEMORY-FORMAT.md), [concurrency](../project-memory/CONCURRENCY.md), and [history](../project-memory/HISTORY.md) before applying setup.

## 1. Resolve the root

Use the advertised root without reading host configuration. If the user supplies a replacement root, follow [HOST-ROOT.md](HOST-ROOT.md), persist it only after approval, require every active agent harness to restart, and stop before project initialization.

## 2. Establish identity

For Git, collect the absolute worktree root, repository directory name, resolved Git common directory, normalized identity remote when available, and remote owner when safely derivable. For a non-Git directory, ask the user to confirm the project root. Generate an immutable non-nil UUID.

Check `<repository-name>` first. If it belongs to another identity, check or propose `<remote-owner>--<repository-name>`. Use path, common directory, or identity remote to detect an existing registration. Follow ordinary `project-memory` normalization for an existing opted-in match rather than reinitializing it. An independent clone with the same normalized identity remote shares the existing memory: add its path and resolved common directory to that registration. Resolve ambiguous identity or relocation through `repair-memory`; never merge from a folder name alone or reactivate an explicitly inactive registration implicitly.

When an active registration already covers the current path and Git common directory, report it and stop after any separately requested orientation refresh. When it matches by identity remote but needs the current clone registered, use this branch instead of continuing setup:

1. Preview only the registration mutation: the current repository path and resolved Git common directory to be added. Do not reselect history or tracker settings, import records, initialize files, or survey orientation records. A previously requested post-registration orientation refresh may be noted without previewing its content.
2. After approval, acquire the existing project's lock for `Project.md`, re-read its identity, and stop if the remote or metadata changed incompatibly.
3. Add the normalized path and common directory without removing prior registrations, verify `Project.md`, attempt routine history under the lock, then release it.
4. Re-read `Index.md` and add its Active row only if missing. Run a separately requested `refresh-understanding` operation after releasing the registration lock, then report the shared memory path and stop; do not run the remaining initialization sections.

## 3. Route existing material

Inspect repository instructions and existing documentation conventions. Maintained product, API, architecture, and contribution documentation stays in the repository and may be linked from external memory.

Identify prior AI-continuity files such as `CONTEXT.md`, private ADR collections, research, plans, or local issue records. Present import candidates and ask which to import. Imported content becomes self-contained external memory, preserves useful evidence, omits secrets and cheap repository facts, and leaves source files untouched. Report selected source files that are safe for the user to delete; never delete them during setup.

When no repository documentation convention exists, create no repository docs.

Codebase orientation is lazy and follows the project-memory [codebase-understanding contract](../project-memory/CODEBASE-UNDERSTANDING.md). Do not survey or generate it during ordinary setup. When the user explicitly requests setup and orientation together, note the orientation refresh as a separate post-activation operation without surveying its content during setup.

## 4. Choose optional features

Ask neutrally among available history providers:

- Git is available when installed.
- OneDrive is available only when the memory root resolves under Personal OneDrive.

Ask whether issue tracking should be enabled. If disabled, omit `tracker` and do not create `Issues/`. If enabled, choose `local`, `local-first-github`, or `github-primary`, set `next-local-id: 1`, and require a confirmed repository for GitHub modes. Defer label mapping until first needed.

## 5. Preview

Show project identity, destination, root, selected history provider, optional tracker mode, initial files, imports, whether a separately requested post-activation orientation refresh will follow, and unresolved ambiguities. Proceed only after explicit confirmation.

## 6. Create and activate

1. Create the candidate project directory and acquire its simple lock for all initial paths.
2. Re-read the destination and root `Index.md`; stop on a collision or incompatible concurrent change.
3. Write selected imported records and a short `State.md` router.
4. Write `Project.md` last using the current format with `status: active`, then verify every initial record and link.
5. For Git history, initialize the immediate project-memory repository, exclude `/.history/`, and attempt `memory: initialize` while retaining the lock. Warn and continue if it fails. OneDrive requires no action.
6. Release the lock. Re-read `Index.md`, then add or reconcile one Active row without overwriting a competing change.

After successful activation and lock release, run a separately requested orientation operation through `refresh-understanding`. It uses its own stable read and project lock; it is never part of the atomic setup write.

If setup fails before any memory write, release the lock. If it fails after a partial write, leave the lock and report affected paths for explicit recovery. A partially initialized directory alone does not establish opt-in.

Finish with the active path, imported records, optional tracker, history provider, any orientation outcome, source deletion candidates, and unresolved questions.
