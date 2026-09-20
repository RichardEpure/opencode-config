# External Project Memory

Activate external memory only when the agent harness advertises an absolute
`project-memory` reference. Use that root directly and never inspect host
configuration to rediscover it. Only the configured root is validated; project
matching belongs to the rules below.

For substantive work, including resuming after compaction, check
`<repository-name>/Project.md` and, only for a basename collision,
`<remote-owner>--<repository-name>/Project.md`. Match a registered project path,
resolved Git common directory, or normalized identity remote without clear
contradiction. For non-Git projects, require a matching registered path.

When a candidate matches and establishes existing opt-in, load `project-memory`
before substantive work, even when its format is incomplete or outdated. Leave
explicitly inactive registrations inactive. The skill owns best-effort
normalization against the current contract, retrieval, milestone saves,
locking, and reconciliation. Continue reading relevant repository instructions
and maintained documentation.

When no registration exists, continue normal project work silently. Report an
existing candidate whose identity or opt-in cannot be established. Initialize
memory only after an explicit `setup-memory` request; routine normalization
needs no separate repair request. Use `repair-memory` for explicitly requested
recovery or relocation. Modify GitHub through the memory issue workflow only
when the user explicitly requests publication or synchronization and
`Project.md` configures a tracker.

Keep all memory access under the advertised root. Do not follow filesystem
links outside it. Subagents return findings and proposed memory updates;
primary agents own canonical writes. Read-only sessions report precise pending
reconciliation instead of writing.
