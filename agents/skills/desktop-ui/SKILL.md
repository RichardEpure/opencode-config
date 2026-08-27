---
name: desktop-ui
description: Verify and automate Dioxus Desktop, Electron, Tauri, and Wry application UIs. Use when frontend work targets a desktop webview, native-like app, or packaged desktop renderer.
---

# Desktop UI Automation

Use the deepest semantic interface available. Prefer DOM and accessibility snapshots over coordinates, and use screenshots for visual assessment.

## Workflow

1. Identify the application root nearest the changed files. Classify each application separately in a monorepo.
2. Discover the project's existing development command and E2E harness from manifests, scripts, and documentation. Prefer them over an invented launch path after checking whether they install tools, require privileges, or modify system state.
3. Detect the runtime from direct declarations in the selected application, not from lockfiles or transitive dependencies:

   | Runtime | Decisive signatures |
   | --- | --- |
   | Tauri | A normal Cargo dependency whose package is `tauri`, normally with `tauri.conf.json`, `Tauri.toml`, or `tauri-build` |
   | Dioxus Desktop | A normal `dioxus-desktop` dependency, or `dioxus` with its `desktop` feature enabled |
   | Electron | The nearest `package.json` directly declares `electron` and has a runnable main entry or Electron launch script |
   | Wry | A normal Cargo dependency whose package is `wry`, after excluding Tauri and Dioxus Desktop |

   Resolve renamed and workspace Cargo dependencies when necessary. A declared but inactive feature proves capability, not the launch target. If independent signatures remain plausible, inspect the launch command or ask one short question.
4. Choose the route:

   | Target | Route |
   | --- | --- |
   | Existing project E2E harness | Reuse it |
   | Dioxus Desktop or Wry on Windows | WebView2 CDP |
   | Tauri on Windows, quick renderer feedback | WebView2 CDP |
   | Tauri integration behavior or non-Windows | Configured WebdriverIO Tauri harness; otherwise a declared renderer fallback or blocker |
   | Electron renderer feedback | Electron CDP |
   | Electron main process, lifecycle, or host APIs | Playwright Electron API |
   | Dioxus/Wry on macOS or Linux | Browser-renderer fallback when valid; otherwise use an available OS accessibility driver |

5. Read only the matching branch in [framework routes](references/framework-routes.md). Load the `playwright-cli` skill before using a CDP or browser-renderer route.
6. Launch a fresh application instance with process-scoped automation settings and an owned temporary profile when the runtime supports one. Ask before using the application's normal profile or persisted user data. Do not modify global environment variables, shell profiles, or registry settings.
7. Wait with a bounded timeout for the expected automation target. Select it by title or URL rather than assuming the first target belongs to the application.
8. Exercise the affected flow through semantic snapshots and element refs. Inspect console errors and relevant failed requests, then capture and read screenshots for visual feedback.
9. Test native menus, system dialogs, tray icons, title bars, and window lifecycle separately when they are in scope; renderer automation does not cover them.
10. Detach the automation client, gracefully stop only processes started by this workflow, and remove only temporary data owned by this run.

## Safety

- Keep debugging endpoints on loopback and enable them only for development or testing.
- Preserve existing WebView2 browser arguments when adding a debugging port.
- Track exact process IDs. Never terminate processes by image name or use broad kill commands.
- Do not allow a reused harness to install global tools, change system drivers, elevate privileges, or alter OS settings without user approval.
- Do not add Tauri test plugins, change Electron fuses, or alter application startup code merely to enable automation unless the task explicitly requires that setup.
- Treat a browser fallback as renderer coverage only; report untested IPC, custom protocol, and native-shell behavior.

## Completion

Complete only after attaching to the intended target, confirming the expected flow outcomes, assessing the screenshots, and accounting for relevant console or request failures. Report the detected runtime, chosen route, launch command, results, native areas not covered, and whether all owned processes and temporary data were cleaned up. If attachment or verification is blocked, report the precise blocker and do not claim the UI was verified.
