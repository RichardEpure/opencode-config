# Framework Routes

Read the section matching the detected application runtime.

## Windows WebView2: Dioxus, Wry, and Tauri

Dioxus Desktop and raw Wry use WebView2 on Windows. Tauri also uses WebView2 and can use this route for quick renderer inspection. Use WebdriverIO instead for durable Tauri integration tests or Tauri host APIs.

1. Confirm the application is a Windows build. A Linux build running under WSL uses WebKitGTK and cannot expose Chromium CDP this way.
2. Allocate an unused loopback port immediately before launch. Use `9222` only when it is free; prefer a per-run port when parallel work is possible.
3. Start a fresh application instance from a disposable shell or child-process launcher with these child-only values:

   ```text
   WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=<existing arguments> --remote-debugging-port=<port>
   WEBVIEW2_USER_DATA_FOLDER=<owned temporary directory>
   ```

   `WEBVIEW2_USER_DATA_FOLDER` is optional. Omit it only with user approval when the flow intentionally needs the application's existing session. Never point it at or delete the application's normal data directory.
4. Preserve any existing `WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS`. Reuse or replace an existing remote-debugging-port argument instead of supplying duplicates.
5. Launch the project's discovered command in that environment. For Dioxus, prefer its documented script or `dx serve --platform desktop` over directly running a Cargo-built executable because the Dioxus CLI may prepare required assets.
6. When an API-managed PowerShell call must return while the application keeps running, launch across a process boundary that does not retain the API call's output handles. Write an owned temporary `.cmd` that changes to the application directory, sets the child-only environment, runs the discovered command, and redirects both streams to an owned log. Create it with `Win32_Process.Create` rather than `Start-Process` output redirection, whose descendants can retain the redirected handles:

   ```batch
   @echo off
   cd /d <application-directory>
   set "WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=<arguments> --remote-debugging-port=<port>"
   set "WEBVIEW2_USER_DATA_FOLDER=<owned-temporary-directory>"
   <discovered-command> > <owned-log> 2>&1
   ```

   ```powershell
   Invoke-CimMethod -ClassName Win32_Process -MethodName Create `
       -Arguments @{ CommandLine = 'cmd.exe /d /c "<owned-launcher>.cmd"' }
   ```

   The launcher file is required for this route: pass only its path through `CommandLine`. Do not inline its commands into the `Win32_Process.Create` argument because nested `cmd.exe` parsing can silently alter environment assignments while still launching the application. Record the returned wrapper PID and discover its descendants for cleanup. Treat the log as startup diagnostics; the expected CDP target remains the readiness condition.
7. Poll `http://127.0.0.1:<port>/json/version` and `/json/list` until the launched process exposes the expected target or a bounded timeout expires. Once the application log reports launch, allow only a short grace period before diagnosing an absent endpoint. Inspect the owned WebView2 process command line for the configured `--remote-debugging-port` and a `--user-data-dir` under the owned temporary directory. If either is missing, stop the owned process tree and correct the launcher instead of waiting through the full timeout; continue polling only when both settings reached WebView2.
8. Load `playwright-cli`, attach a named session, list targets, and select the application target by URL or title:

   ```powershell
   playwright-cli -s=desktop-ui attach --cdp=http://127.0.0.1:<port>
   playwright-cli -s=desktop-ui tab-list
   ```

9. Use snapshots, refs, console output, requests, and screenshots exactly as for a browser page.
10. Detach before stopping the application:

   ```powershell
   playwright-cli -s=desktop-ui detach
   ```

WebView2 reads these settings before creating its environment, so they cannot retrofit CDP into an already running app. An elevated WebView2 host may ignore environment-provided browser flags; do not elevate the app for testing. Application singleton behavior can also redirect a new launch to an older instance that lacks CDP.

CDP controls the web document, not the native window frame, system dialogs, tray icon, or native menus. `connectOverCDP` also has lower fidelity than Playwright's native browser protocol, so retain framework-level integration tests where they add value.

Official references: [Playwright WebView2](https://playwright.dev/docs/webview2) and [WebView2 browser flags](https://learn.microsoft.com/en-us/microsoft-edge/webview2/concepts/webview-features-flags).

## Electron

Prefer an existing Electron Playwright harness. Choose between two routes based on the required surface.

### Renderer feedback through CDP

For snapshots, screenshots, DOM interaction, console output, and network inspection, launch the actual Electron executable with Chromium's remote debugging switch before the application path:

```text
electron --remote-debugging-port=<port> <application-path> <application-arguments>
```

Wrapper scripts do not always forward Chromium switches. Inspect the final command rather than blindly appending arguments to `npm run dev`. Poll the endpoint, load `playwright-cli`, attach a named session, and detach during cleanup as described in the WebView2 route.

Electron has no generic external switch that guarantees isolation of an application's `userData` and `sessionData` paths. Use an existing application-supported test profile when available. Otherwise ask before running against the normal profile; changing those paths requires an application or harness change early in Electron startup.

`--inspect` and `--inspect-brk` expose the Node main-process debugger, not renderer CDP. CDP attachment cannot evaluate in the Electron main process or reliably manage application lifecycle.

### Host integration through Playwright Electron

Use Playwright's experimental `_electron.launch()` API when the task requires main-process evaluation, `BrowserWindow` discovery, Electron APIs, application lifecycle, or deterministic shutdown:

```javascript
const { _electron: electron } = require("playwright");

const app = await electron.launch({ args: ["."], cwd, env: testProfileEnv });
const window = await app.firstWindow();
// Interact with `window` using the normal Playwright Page API.
await app.close();
```

`testProfileEnv` represents environment variables already supported by the application for isolated test data; it is not a Playwright feature. Reuse the project's harness rather than leaving an ad hoc script in the repository. The Electron Node CLI inspection fuse must be enabled. Playwright does not drive native Electron dialogs; mock them through `electronApplication.evaluate()` or use a separate OS automation driver.

Official reference: [Playwright Electron](https://playwright.dev/docs/api/class-electron).

## Tauri WebdriverIO

Tauri recommends WebdriverIO with `@wdio/tauri-service`. Reuse it when the project already has a `wdio.conf.*` using the Tauri service, after inspecting the selected provider and setup side effects.

The embedded provider supports Windows, Linux, and macOS and can expose Tauri command execution, IPC mocking, and frontend/backend logs. It requires test-side Tauri plugins and capabilities. Adding those changes application dependencies and initialization, so do not install or register them as an incidental part of frontend verification.

Before running an existing harness, inspect options such as `autoInstallTauriDriver` and `autoDownloadEdgeDriver`. `autoInstallTauriDriver: true` can run a global Cargo installation; require user approval if the driver is absent. Do not silently install system packages, alter global `PATH`, or perform privileged driver setup.

Use WebView2 CDP on Windows when only fast renderer feedback is needed and no Tauri harness exists. On macOS or Linux without a configured provider, use the service's browser mode when a normal browser plus mocked Tauri commands is sufficient; otherwise report packaged-app automation as blocked. Browser mode does not validate the packaged desktop binary.

Direct `tauri-driver` supports Windows and Linux, not macOS. On Windows it requires a compatible Edge driver; on Linux it requires WebKitWebDriver and a display. Prefer project-local configuration over changes to global `PATH`.

Official references: [Tauri WebDriver](https://v2.tauri.app/develop/tests/webdriver/) and [WebdriverIO Tauri configuration](https://webdriver.io/docs/desktop-testing/tauri/configuration/).

## Dioxus and Wry Outside Windows

Dioxus Desktop and Wry use WKWebView on macOS and WebKitGTK on Linux. Playwright cannot attach to these embedded engines through Chromium CDP.

For renderer-focused work, prefer the application's web target or frontend development server when it represents the same UI. Exercise it with `playwright-cli`, and explicitly report that desktop IPC, custom protocols, window behavior, and native integrations were not covered.

When the packaged shell itself must be tested, use an already available platform automation surface:

- macOS: Accessibility APIs or Appium Mac2.
- Linux: AT-SPI or an established WebDriver/Appium harness.

Coordinate-only visual automation is a last resort because scaling, themes, animation, window placement, and occlusion make it fragile. Do not install a new OS driver or grant accessibility permissions without user approval.
