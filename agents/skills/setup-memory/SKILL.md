---
name: setup-memory
description: Explicitly initialize opt-in external project memory, optionally at a custom absolute root for this machine. Use only when the user asks to run setup-memory, initialize project memory, or set up external memory.
---

# Setup Memory

Initialize project memory under one dedicated memory root per machine and select its best-effort history provider. This is the only normal entry point for opting a project into the external-memory workflow. Do not run based merely on an unconfigured repository or another skill wanting to write documentation.

Run setup only as the primary agent. A subagent should return identity findings and a proposed setup without writing memory.

Read [the shared memory format](../project-memory/MEMORY-FORMAT.md), [concurrency contract](../project-memory/CONCURRENCY.md), and [history contract](../project-memory/HISTORY.md) before writing.

## 1. Resolve the machine memory root

Use the root advertised by the host adapter directly, without reading host configuration to rediscover or validate it. If the user supplies a custom absolute root, follow [HOST-ROOT.md](HOST-ROOT.md) and complete the host reconfiguration before continuing; this explicit replacement workflow is the only branch that may inspect or update host configuration.

Confine setup to the selected root and descendants. Inspect only immediate entry names, `Index.md`, and immediate `Project.md` metadata needed to establish that it is a dedicated memory root.

## 2. Establish project identity

For a Git project, determine:

- absolute worktree root and repository directory name
- Git common directory, resolving worktree indirection
- every configured remote, normalized without credentials or trailing `.git`
- one designated identity remote, normally `origin`; ask when `origin` is absent or clearly not the project's identity
- remote owner when one can be derived safely

For a non-Git directory, do not guess the project root. Present the plausible root and ask the user to confirm or provide it. Record no Git fields that cannot be established.

Generate an immutable UUID for `memory-id`. Paths in metadata use absolute forward-slash form. Repository moves, clone paths, and remote changes update matching evidence; they never change `memory-id`.

## 3. Prevent duplicate memory

Inspect likely directories and immediate `Project.md` metadata under the memory root. Use path, Git common directory, and the designated normalized identity remote as matching evidence. Keep secondary remotes as informational metadata only.

- If the same Git common directory is already registered, reuse that project memory.
- If the matching registration has `setup-complete: false`, resume its setup after revalidating identity and existing files; never create a replacement registration.
- If an independent clone matches a registered remote, ask whether it should share that memory or remain separate unless the user's intent is already explicit.
- If metadata suggests an existing registration was moved or renamed, stop before creating a duplicate and present `repair-memory` as the applicable operation.
- Never merge projects based only on a folder name.

Use `<repository-name>` when available. If that directory belongs to another identity, use `<remote-owner>--<repository-name>`. If no reliable owner exists, ask for a short disambiguating prefix.

## 4. Inspect existing documentation

Read relevant repository instructions and sample enough existing documentation to identify possible prior AI memory, including `CONTEXT.md`, context maps, ADRs, agent setup files, research, plans, and local issue records.

Do not infer authorship with confidence. Present migration candidates, explain how each would map into the external structure, and ask which, if any, the user wants imported.

Migration transfers canonical ownership of selected AI memory into the external record. It is non-destructive only in that setup leaves repository files untouched:

- Rewrite selected durable content as a self-contained external record that remains complete if the repository source is deleted immediately afterward.
- Do not store a migration banner, original file path, link to the original, or statement that the repository copy remains authoritative.
- Preserve underlying evidence and citations when useful, but not provenance about the repository file that happened to contain them.
- Rewrite internal links to external-memory targets or include the required context directly. The migrated record must not depend on the source file.
- Resolve contradictions before completing migration; otherwise leave the candidate unmigrated and ask the user.
- Do not import secrets, generated output, routine logs, or content cheaply rediscovered from the repository.

## 5. Configure issue tracking

If a GitHub remote exists, ask the user to choose one mode:

- `local`: external memory is the issue tracker.
- `local-first-github`: issues begin locally and may later be published.
- `github-primary`: GitHub is canonical, with local drafts allowed.

Without a GitHub remote, default to `local` unless the user supplies a GitHub repository explicitly. Store the mode and `owner/repository` in `Project.md`. Defer label mapping until synchronization first needs labels.

## 6. Preview

Select the history provider from the local root according to the history contract. Use ordinary local filesystem operations inside a OneDrive-backed root, but do not install or import Graph modules, inspect authentication, bind a drive, query Graph, or inspect synchronization status during setup.

Before writing, show:

- resolved project identity and destination directory
- selected machine memory root and any host-adapter change
- tracker mode
- files to create
- selected migration actions
- unresolved ambiguities
- selected best-effort history provider

Proceed only after the user confirms the preview. Provider availability does not block local setup.

## 7. Create and activate

The initial records are:

- `Project.md` with valid versioned metadata and a useful durable overview
- `State.md` with the current phase, immediate objective, blockers, and next action
- root `Index.md` when absent, or one reconciled human-readable row when activation succeeds

Create all other files and directories lazily. Use standard relative Markdown links.

1. Establish the candidate project directory and its `.history/locks/` directory, atomically acquire its project lock, and re-read the candidate and root metadata. Recompute or re-preview any conflict before continuing.
2. Initialize coordination in phase `applying`. Write imported records and `State.md`, then write `Project.md` last with `setup-complete: false`. Leave an existing root index without an active row for this project.
3. Verify every migrated record has no reference to or dependency on its repository source and would survive that source's deletion without missing rationale or broken links.
4. Re-read all setup targets for concurrent changes. Build the exact activating `Project.md` bytes in process, atomically replace the local canonical file, and verify it byte-for-byte. A local failure leaves coordination `applying` and setup incomplete.
5. Increment generation once. For Git, attempt repository initialization and `memory: initialize` according to the history contract while retaining the lock. Report a failure as a warning without undoing activation.
6. Atomically set coordination to `idle`, release the project lock, then re-read root `Index.md` and its fingerprint. Stop on a competing root edit; otherwise reconcile an Active row and report the project as active.

`setup-complete: true` means local memory initialization and activation completed. History authentication, synchronization, repository initialization, and commits are best-effort and do not control this marker.

Re-read existing targets immediately before writing. Never overwrite a conflicting project directory, synchronization conflict copy, or ambiguous canonical file. Finish by reporting the active memory path, imported records, repository files now safe for the user to delete, tracker mode, host restart requirement, and important unresolved questions. Keep the deletion list in the response, not in memory.
