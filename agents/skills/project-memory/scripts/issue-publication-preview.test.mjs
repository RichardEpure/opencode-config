import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { access, readFile, utimes, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

import {
  browserCommands,
  cleanupGeneratedPreview,
  cleanupStalePreviews,
  openPreview,
  previewWorkspace,
  renderMarkdown,
  renderPreviewHtml,
  verifyPreview,
} from "./issue-publication-preview.mjs";

const execFileAsync = promisify(execFile);
const helperPath = fileURLToPath(
  new URL("./issue-publication-preview.mjs", import.meta.url),
);

test("renders common issue Markdown without executing raw HTML", () => {
  const html = renderMarkdown(`# Heading

- [x] Complete
- Plain **bold** and [safe](https://example.com)

> Note

\`inline\`

\`\`\`js
<script>alert("no")</script>
\`\`\`

[unsafe](javascript:alert(1))
<img src=x onerror=alert(1)>`);

  assert.match(html, /<h1>Heading<\/h1>/);
  assert.match(html, /type="checkbox" disabled checked/);
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /href="https:\/\/example\.com\/"/);
  assert.match(html, /<blockquote>/);
  assert.match(html, /&lt;script&gt;alert\(&quot;no&quot;\)&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>|<img|href="javascript:/);
});

test("renders one self-contained page for a complete batch", () => {
  const { html, previewId } = renderPreviewHtml({
    repository: "owner/repo",
    visibility: "private",
    mutations: [],
    issues: [
      {
        key: "first",
        summary: "Adds the first outcome.",
        title: "First <issue>",
        body: "## Outcome\n\nExact body & details.",
        labels: ["feature"],
        attachments: [],
        parentage: "remote:#10",
        dependencies: ["remote:#9"],
        fields: { Milestone: "Next" },
      },
      {
        key: "second",
        summary: "Adds the second outcome.",
        title: "Second",
        body: "Body two",
        labels: [],
        attachments: [],
        parentage: null,
        dependencies: [],
        fields: {},
      },
    ],
  });

  assert.equal(previewId.length, 32);
  assert.match(html, /2 issues/);
  assert.match(html, /First &lt;issue&gt;/);
  assert.match(html, /Exact outbound body/);
  assert.match(html, /Source Markdown/);
  assert.match(html, /Content-Security-Policy/);
  assert.doesNotMatch(html, /<script/);
});

test("rejects unknown batch keys in related mutations", () => {
  const manifest = completeManifest("Mutation", "Body");
  manifest.mutations.push({
    kind: "relationship",
    references: ["batch:missing"],
    fields: { relationship: "parent" },
  });
  assert.throws(() => renderPreviewHtml(manifest), /unknown batch key missing/);
});

test("consumes its temporary manifest and cleans up its generated preview", async () => {
  const manifestPath = await newManifestPath();
  await writeFile(
    manifestPath,
    JSON.stringify(completeManifest("Test", "Body")),
    "utf8",
  );

  const result = await openPreview(manifestPath, { launch: false });
  await assert.rejects(access(manifestPath));
  assert.match(await readFile(result.previewPath, "utf8"), /<h1>Test<\/h1>/);

  await cleanupGeneratedPreview(result.previewPath);
  await assert.rejects(access(result.previewPath));
});

test("command line entry point returns a cleanable preview without printing issue bodies", async () => {
  const manifestPath = await newManifestPath();
  const secretBodyMarker = `body-${randomUUID()}`;
  await writeFile(
    manifestPath,
    JSON.stringify(completeManifest("CLI test", secretBodyMarker)),
    "utf8",
  );

  const { stdout } = await execFileAsync(process.execPath, [
    helperPath,
    "open",
    manifestPath,
    "--no-launch",
  ]);
  assert.doesNotMatch(stdout, new RegExp(secretBodyMarker));
  const result = JSON.parse(stdout);
  assert.match(
    await readFile(result.previewPath, "utf8"),
    new RegExp(secretBodyMarker),
  );
  await cleanupGeneratedPreview(result.previewPath);
});

test("verification binds approval to canonical outbound content", async () => {
  const approved = {
    repository: "owner/repo",
    visibility: "private",
    mutations: [],
    issues: [
      {
        key: "bound",
        summary: "A bound proposal.",
        title: "Bound",
        body: "Exact",
        labels: ["feature"],
        attachments: [],
        parentage: null,
        dependencies: [],
        fields: {},
      },
    ],
  };
  const firstPath = await newManifestPath();
  await writeFile(firstPath, JSON.stringify(approved), {
    encoding: "utf8",
    mode: 0o600,
  });
  const opened = await openPreview(firstPath, { launch: false });

  const reorderedPath = await newManifestPath();
  await writeFile(
    reorderedPath,
    JSON.stringify({
      issues: approved.issues,
      mutations: approved.mutations,
      visibility: approved.visibility,
      repository: approved.repository,
    }),
    { encoding: "utf8", mode: 0o600 },
  );
  assert.deepEqual(await verifyPreview(reorderedPath, opened.previewId), {
    previewId: opened.previewId,
  });

  const changedPath = await newManifestPath();
  await writeFile(
    changedPath,
    JSON.stringify({
      ...approved,
      issues: [{ ...approved.issues[0], body: "Changed" }],
    }),
    { encoding: "utf8", mode: 0o600 },
  );
  await assert.rejects(
    verifyPreview(changedPath, opened.previewId),
    /does not match approved preview/,
  );
  await assert.rejects(access(changedPath));
  await cleanupGeneratedPreview(opened.previewPath);
});

test("removes stale helper-owned manifests", async () => {
  const manifestPath = await newManifestPath();
  await writeFile(
    manifestPath,
    JSON.stringify(completeManifest("Stale", "Body")),
    { encoding: "utf8", mode: 0o600 },
  );
  const old = new Date(Date.now() - 48 * 60 * 60 * 1000);
  await utimes(manifestPath, old, old);

  const result = await cleanupStalePreviews(24 * 60 * 60 * 1000);
  assert.ok(result.removed.includes(manifestPath));
  await assert.rejects(access(manifestPath));
});

test("cleanup refuses unrelated files", async () => {
  await assert.rejects(
    cleanupGeneratedPreview(path.join(tmpdir(), "unrelated.html")),
    /Refusing to delete/,
  );
});

test("selects cross-platform default-browser commands", () => {
  assert.equal(
    browserCommands("win32", "file:///preview")[0].command,
    "rundll32.exe",
  );
  assert.equal(
    browserCommands("win32", "file:///preview")[1].env
      .ISSUE_PUBLICATION_PREVIEW_URL,
    "file:///preview",
  );
  assert.equal(browserCommands("darwin", "file:///preview")[0].command, "open");
  assert.deepEqual(
    browserCommands("linux", "file:///preview").map(({ command }) => command),
    ["xdg-open", "gio", "sensible-browser", "wslview"],
  );
});

async function newManifestPath() {
  return path.join(
    await previewWorkspace(),
    `issue-publication-preview-${randomUUID()}.json`,
  );
}

function completeManifest(title, body) {
  return {
    repository: "owner/repo",
    visibility: "private",
    mutations: [],
    issues: [
      {
        key: "issue",
        summary: "A concise summary.",
        title,
        body,
        labels: [],
        attachments: [],
        parentage: null,
        dependencies: [],
        fields: {},
      },
    ],
  };
}
