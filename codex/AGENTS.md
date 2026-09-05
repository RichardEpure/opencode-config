# External Project Memory

Activate external memory only when the agent harness advertises an absolute
`project-memory` reference. Use that root directly and never inspect host
configuration to rediscover it. Only the configured root is validated; project
matching belongs to the rules below.

`learn-codebase` teaching is the exception: its course state lives in an
independent OS-temporary workspace, so do not activate project memory unless
the user explicitly directs a promoted work item or issue there.

For other substantive work, check `<repository-name>/Project.md` and, only for
a basename collision, `<remote-owner>--<repository-name>/Project.md`. Version 2
metadata activates when it has every required field from the memory format,
status is `active`, and a registered project path, resolved Git common
directory, or normalized identity remote matches without clear contradiction.
Version 1 requires explicit `repair-memory`; never upgrade it on access. For
non-Git projects, require a matching registered path.

When a candidate matches, load the `project-memory` skill before substantive
work. It owns external-memory reading, artifact routing, locking,
reconciliation, optional issue tracking, and history. Continue reading relevant
repository instructions and maintained documentation.

When no candidate matches, continue normal project work silently. Run
`setup-memory` or `repair-memory` only after an explicit user request. Modify
GitHub through the memory issue workflow only when the user explicitly requests
publication or synchronization and `Project.md` configures a tracker.

Keep all memory access under the advertised root. Do not follow filesystem
links outside it. Subagents return findings and proposed memory updates;
primary agents own canonical writes. Read-only sessions report precise pending
reconciliation instead of writing.
