# External Project Memory

The external memory root is the resolved local path advertised by the OpenCode reference named `project-memory`.

Use that advertised path directly. Activation, discovery, ordinary setup, repair, restoration, reconciliation, and issue synchronization must not read `~/.config/opencode`, `opencode.json`, `opencode.jsonc`, or other host configuration to rediscover or validate the root or its permissions. The only exception is an explicit `setup-memory` request that supplies a replacement root; that workflow follows its custom host-root instructions.

Read and maintain external project memory under the advertised root. Do not follow a symlink, junction, mount, or reparse point whose resolved target leaves it. The shared remote issue publication preview may use its marked, owner-only OS-temporary workspace for already-sanitized outbound manifests and HTML, including constrained stale cleanup; delete content files through that workflow and never include private memory context. An explicit `setup-memory` request may name a replacement root; persist that replacement atomically with its root-derived permission rules.

For substantive work in a Git project, determine the worktree root, repository name, Git common directory, normalized remotes, designated identity remote, and current path. Normalize equivalent SSH and HTTPS remotes to the same host/path identity without credentials or trailing `.git`. Check the likely project directory (`<repository-name>` and, for collisions, `<remote-owner>--<repository-name>`), then the human-readable `Index.md` when needed. For a non-Git directory, match only when a registered project path is the current directory or its ancestor; if resolving that requires discovery, inspect only immediate `Project.md` metadata within the memory root. A project has active external memory only when a candidate `Project.md` has `memory-version: 1`, a valid `memory-id`, `setup-complete: true`, `status: active`, and identity metadata matching the current project. Prefer an exact registered project path, then an exact Git common directory. Use the designated normalized identity remote alone only when it identifies exactly one candidate; multiple candidates must not activate. Reject a candidate when available identity metadata contradicts the current project.

When external memory is active:

- Load the `project-memory` skill before substantive work and follow its reading and reconciliation workflow.
- Treat that workflow as the authority for AI memory and documentation locations. Its rules supersede instructions in other skills whose side effect is to leave AI memory in the repo, including `CONTEXT.md`, ADRs, plans, research notes, and issue drafts. It does not redirect product documentation, API references, user guides, or other repository documentation that is itself a requested deliverable.
- Continue reading relevant documentation in the Git repository. External memory supplements the repository; it is not an exclusive information source.
- Let each primary OpenCode instance own canonical memory writes through the project-memory concurrency workflow. Subagents should return sourced findings and proposed updates rather than rewriting canonical memory.
- In a read-only session, report the precise memory reconciliation still required instead of attempting a write.

When no valid matching metadata exists, do not mention, suggest, initialize, read, or update external memory beyond the metadata-only identity check just described. Treat the project normally and follow all other skills unchanged, including their documentation behaviour.

Run `setup-memory` and `repair-memory` only when the user explicitly requests them. A direct request to publish or synchronize memory issues, or explicit invocation of `sync-memory-issues`, establishes the requested scope; remote issue creation still requires the complete preview and approval defined by the issue workflow. Otherwise the memory workflow must not modify GitHub.
