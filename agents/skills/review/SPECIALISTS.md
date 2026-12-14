# Specialist assignments

Select specialists from the risks in this review. These are examples, not a roster. Add a domain-specific assignment when the system calls for it. Skip an area with no concrete question. Use multiple independent specialists where different failure mechanisms or high consequences justify overlap.

Name the behaviour, supported conditions, boundary to trace and observable outcome. Use the [discovery return format](DISCOVERY.md#return-from-each-discovery-assignment).

| Signal | Example assignment |
| --- | --- |
| Shared business rule or changing abstraction | Compare how the import, editor and API enforce the same rule. Find a supported input or routine change for which their decisions diverge. |
| Async work, retries or concurrent writers | Trace overlapping order submission, cancellation and retry through callers, transaction boundaries and recovery. Establish which final states each participant can observe. |
| Schema or storage changes | Trace old records through upgrade, read, edit and write-back. Check whether an interrupted upgrade can resume without losing fields. |
| Public or internal contract | Follow omitted, empty and explicitly supplied values from existing producers to each supported consumer. Check version skew and defaults. |
| Permissions or personal data | Compare documented access and retention rules with what supported roles can see in responses, exports, logs and local state. |
| Failure recovery | Follow a partial dependency failure through timeouts, retries, user feedback and cleanup. Check whether a retry repeats an effect or loses pending work. |
| Performance or resource use | Establish realistic input sizes and invocation frequency. Compare work, latency or memory on the affected path with its previous behaviour or budget. |
| UI, accessibility or interaction | Follow keyboard focus, pending edits and feedback through loading, failure, dismissal and retry. Verify the actual renderer when it settles the question. |
| Test changes or fragile guarantees | Identify the regression the test claims to catch. Trace the assertions and fixtures to see whether the same test can pass with that regression present. |
| Setup, configuration or deployment | Compare fresh installation, upgrade and rerun across supported platforms. Trace shared configuration to the other processes that read it. |

Prefer an assignment that can return a decisive negative result. For example, a documented maximum of five items and a single call on a cold path may settle a concern about quadratic work.
