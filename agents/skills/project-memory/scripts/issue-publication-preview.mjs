#!/usr/bin/env node

import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import {
  chmod,
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  rmdir,
  unlink,
  writeFile,
} from "node:fs/promises";
import { EOL, tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const MANIFEST_PREFIX = "issue-publication-preview-";
const PREVIEW_DIRECTORY_PREFIX = "issue-publication-preview-";
const PREVIEW_FILENAME = "preview.html";
const TEMP_PARENT = path.join(tmpdir(), "agent-harness");
const TEMP_ROOT = path.join(TEMP_PARENT, "issue-previews");
const TEMP_ROOT_MARKER = ".issue-publication-preview-root";
const TEMP_ROOT_MARKER_CONTENT = "issue publication previews v1\n";
const DEFAULT_STALE_AGE_MS = 24 * 60 * 60 * 1000;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeHref(value) {
  try {
    const url = new URL(value);
    return ["http:", "https:", "mailto:"].includes(url.protocol)
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function renderPlainInline(value) {
  return escapeHtml(value)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/~~([^~]+)~~/g, "<del>$1</del>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
    .replace(/(^|[^_])_([^_]+)_/g, "$1<em>$2</em>");
}

function renderInline(value) {
  const source = String(value);
  const tokenPattern = /(`+)([^`]*?)\1|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let output = "";
  let cursor = 0;

  for (const match of source.matchAll(tokenPattern)) {
    output += renderPlainInline(source.slice(cursor, match.index));
    if (match[1]) {
      output += `<code>${escapeHtml(match[2])}</code>`;
    } else {
      const href = safeHref(match[4]);
      const label = renderPlainInline(match[3]);
      output += href
        ? `<a href="${escapeHtml(href)}" target="_blank" rel="noreferrer">${label}</a>`
        : `${label} <span class="unsafe-link">(${escapeHtml(match[4])})</span>`;
    }
    cursor = match.index + match[0].length;
  }

  return output + renderPlainInline(source.slice(cursor));
}

function isFence(line) {
  return /^\s*```/.test(line);
}

function isTableDivider(line) {
  const cells = line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|");
  return (
    cells.length > 0 && cells.every((cell) => /^\s*:?-{3,}:?\s*$/.test(cell))
  );
}

function tableCells(line) {
  return line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());
}

function startsBlock(lines, index) {
  const line = lines[index] ?? "";
  return (
    line.trim() === "" ||
    isFence(line) ||
    /^\s{0,3}#{1,6}\s+/.test(line) ||
    /^\s{0,3}(?:[-*_]\s*){3,}$/.test(line) ||
    /^\s*>/.test(line) ||
    /^\s*(?:[-+*]|\d+[.)])\s+/.test(line) ||
    (index + 1 < lines.length &&
      line.includes("|") &&
      isTableDivider(lines[index + 1]))
  );
}

export function renderMarkdown(markdown) {
  const lines = String(markdown)
    .replaceAll("\r\n", "\n")
    .replaceAll("\r", "\n")
    .split("\n");
  const output = [];

  for (let index = 0; index < lines.length; ) {
    const line = lines[index];

    if (line.trim() === "") {
      index += 1;
      continue;
    }

    const fence = line.match(/^\s*```([^`]*)$/);
    if (fence) {
      const code = [];
      index += 1;
      while (index < lines.length && !/^\s*```\s*$/.test(lines[index])) {
        code.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      const language = fence[1].trim();
      output.push(
        `<pre${language ? ` data-language="${escapeHtml(language)}"` : ""}><code>${escapeHtml(code.join("\n"))}</code></pre>`,
      );
      continue;
    }

    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+)$/);
    if (heading) {
      const level = heading[1].length;
      output.push(
        `<h${level}>${renderInline(heading[2].replace(/\s+#+\s*$/, ""))}</h${level}>`,
      );
      index += 1;
      continue;
    }

    if (/^\s{0,3}(?:[-*_]\s*){3,}$/.test(line)) {
      output.push("<hr>");
      index += 1;
      continue;
    }

    if (
      index + 1 < lines.length &&
      line.includes("|") &&
      isTableDivider(lines[index + 1])
    ) {
      const headers = tableCells(line);
      index += 2;
      const rows = [];
      while (
        index < lines.length &&
        lines[index].includes("|") &&
        lines[index].trim() !== ""
      ) {
        rows.push(tableCells(lines[index]));
        index += 1;
      }
      const head = headers
        .map((cell) => `<th>${renderInline(cell)}</th>`)
        .join("");
      const body = rows
        .map(
          (row) =>
            `<tr>${headers.map((_, cellIndex) => `<td>${renderInline(row[cellIndex] ?? "")}</td>`).join("")}</tr>`,
        )
        .join("");
      output.push(
        `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`,
      );
      continue;
    }

    if (/^\s*>/.test(line)) {
      const quote = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s*>\s?/, ""));
        index += 1;
      }
      output.push(
        `<blockquote>${renderMarkdown(quote.join("\n"))}</blockquote>`,
      );
      continue;
    }

    const listItem = line.match(/^\s*(?:([-+*])|(\d+)[.)])\s+(.+)$/);
    if (listItem) {
      const ordered = Boolean(listItem[2]);
      const tag = ordered ? "ol" : "ul";
      const items = [];
      while (index < lines.length) {
        const item = lines[index].match(/^\s*(?:([-+*])|(\d+)[.)])\s+(.+)$/);
        if (!item || Boolean(item[2]) !== ordered) break;
        const task = item[3].match(/^\[([ xX])\]\s+(.+)$/);
        items.push(
          task
            ? `<li class="task"><input type="checkbox" disabled${task[1].toLowerCase() === "x" ? " checked" : ""}> <span>${renderInline(task[2])}</span></li>`
            : `<li>${renderInline(item[3])}</li>`,
        );
        index += 1;
      }
      output.push(`<${tag}>${items.join("")}</${tag}>`);
      continue;
    }

    const paragraph = [line.trim()];
    index += 1;
    while (index < lines.length && !startsBlock(lines, index)) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    output.push(`<p>${renderInline(paragraph.join(" "))}</p>`);
  }

  return output.join("\n");
}

function renderMetadata(label, value) {
  if (value === undefined || value === null || value === "") return "";
  const rendered = Array.isArray(value)
    ? value.length
      ? value
          .map((item) =>
            escapeHtml(typeof item === "object" ? JSON.stringify(item) : item),
          )
          .join(", ")
      : "None"
    : typeof value === "object"
      ? `<pre class="metadata-object">${escapeHtml(JSON.stringify(value, null, 2))}</pre>`
      : escapeHtml(value);
  return `<dt>${escapeHtml(label)}</dt><dd>${rendered}</dd>`;
}

function validateManifest(manifest) {
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) {
    throw new Error("Preview manifest must be a JSON object.");
  }
  if (!Array.isArray(manifest.issues) || manifest.issues.length === 0) {
    throw new Error("Preview manifest must contain at least one issue.");
  }
  if (
    typeof manifest.repository !== "string" ||
    manifest.repository.trim() === ""
  ) {
    throw new Error("Preview manifest requires a target repository.");
  }
  if (
    typeof manifest.visibility !== "string" ||
    manifest.visibility.trim() === ""
  ) {
    throw new Error("Preview manifest requires repository visibility.");
  }
  if (!Array.isArray(manifest.mutations)) {
    throw new Error(
      "Preview manifest requires a complete mutations array, which may be empty.",
    );
  }
  if (
    manifest.mutations.some(
      (mutation) =>
        !mutation ||
        typeof mutation !== "object" ||
        Array.isArray(mutation) ||
        typeof mutation.kind !== "string" ||
        mutation.kind.trim() === "" ||
        !Array.isArray(mutation.references) ||
        !mutation.fields ||
        typeof mutation.fields !== "object" ||
        Array.isArray(mutation.fields),
    )
  ) {
    throw new Error(
      "Every related mutation requires a non-empty kind, references array, and fields object.",
    );
  }
  const keys = new Set();
  for (const [index, issue] of manifest.issues.entries()) {
    if (!issue || typeof issue !== "object" || Array.isArray(issue)) {
      throw new Error(`Issue ${index + 1} must be an object.`);
    }
    for (const field of ["key", "summary", "title", "body"]) {
      if (typeof issue[field] !== "string") {
        throw new Error(`Issue ${index + 1} requires a string ${field}.`);
      }
    }
    if (issue.key.trim() === "" || keys.has(issue.key)) {
      throw new Error(`Issue ${index + 1} requires a unique non-empty key.`);
    }
    if (issue.summary.trim() === "" || issue.title.trim() === "") {
      throw new Error(
        `Issue ${index + 1} requires a non-empty summary and title.`,
      );
    }
    keys.add(issue.key);
    for (const field of ["labels", "attachments", "dependencies"]) {
      if (!Array.isArray(issue[field])) {
        throw new Error(`Issue ${index + 1} requires an array ${field}.`);
      }
    }
    if (!("parentage" in issue)) {
      throw new Error(
        `Issue ${index + 1} requires parentage, which may be null.`,
      );
    }
    if (
      !issue.fields ||
      typeof issue.fields !== "object" ||
      Array.isArray(issue.fields)
    ) {
      throw new Error(
        `Issue ${index + 1} requires a fields object, which may be empty.`,
      );
    }
    if (
      issue.labels.some(
        (label) => typeof label !== "string" || label.trim() === "",
      )
    ) {
      throw new Error(`Issue ${index + 1} labels must be non-empty strings.`);
    }
    if (
      issue.dependencies.some(
        (dependency) =>
          typeof dependency !== "string" || dependency.trim() === "",
      )
    ) {
      throw new Error(
        `Issue ${index + 1} dependencies must use batch:<key> or remote:<identity>.`,
      );
    }
    if (
      issue.parentage !== null &&
      (typeof issue.parentage !== "string" || issue.parentage.trim() === "")
    ) {
      throw new Error(
        `Issue ${index + 1} parentage must be null, batch:<key>, or remote:<identity>.`,
      );
    }
    for (const attachment of issue.attachments) {
      if (
        !attachment ||
        typeof attachment !== "object" ||
        Array.isArray(attachment) ||
        typeof attachment.name !== "string" ||
        attachment.name.trim() === ""
      ) {
        throw new Error(
          `Issue ${index + 1} attachments require objects with non-empty names.`,
        );
      }
      if (attachment.kind === "file") {
        if (
          !Number.isInteger(attachment.size) ||
          attachment.size < 0 ||
          !/^[0-9a-f]{64}$/.test(attachment.sha256 ?? "")
        ) {
          throw new Error(
            `Issue ${index + 1} file attachments require size and a full lowercase SHA-256 digest.`,
          );
        }
      } else if (attachment.kind === "remote") {
        if (
          !safeHref(attachment.url) ||
          typeof attachment.contentIdentity !== "string" ||
          attachment.contentIdentity.trim() === ""
        ) {
          throw new Error(
            `Issue ${index + 1} remote attachments require a safe URL and stable content identity.`,
          );
        }
      } else {
        throw new Error(
          `Issue ${index + 1} attachments require kind file or remote.`,
        );
      }
    }
  }
  const validateReference = (reference, field) => {
    const match = reference.match(/^(batch|remote):(.+)$/);
    if (!match)
      throw new Error(`${field} must use batch:<key> or remote:<identity>.`);
    if (match[1] === "batch" && !keys.has(match[2])) {
      throw new Error(`${field} refers to unknown batch key ${match[2]}.`);
    }
  };
  for (const issue of manifest.issues) {
    if (issue.parentage !== null)
      validateReference(issue.parentage, `${issue.key} parentage`);
    for (const dependency of issue.dependencies)
      validateReference(dependency, `${issue.key} dependency`);
  }
  for (const mutation of manifest.mutations) {
    for (const reference of mutation.references) {
      if (typeof reference !== "string")
        throw new Error(
          `${mutation.kind} mutation references must be strings.`,
        );
      validateReference(reference, `${mutation.kind} mutation reference`);
    }
  }
  return manifest;
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, canonicalize(value[key])]),
    );
  }
  return value;
}

function previewIdFor(manifest) {
  return createHash("sha256")
    .update(JSON.stringify(canonicalize(manifest)))
    .digest("hex")
    .slice(0, 32);
}

export function renderPreviewHtml(manifest) {
  validateManifest(manifest);
  const previewId = previewIdFor(manifest);
  const issueCards = manifest.issues
    .map((issue, index) => {
      const extraFields =
        issue.fields && typeof issue.fields === "object"
          ? Object.entries(issue.fields)
              .map(([label, value]) => renderMetadata(label, value))
              .join("")
          : "";
      return `
      <article class="issue">
        <div class="eyebrow">Issue ${index + 1} of ${manifest.issues.length}</div>
        <h1>${escapeHtml(issue.title)}</h1>
        ${issue.summary ? `<p class="summary">${escapeHtml(issue.summary)}</p>` : ""}
        <dl>
          ${renderMetadata("Preview key", issue.key)}
          ${renderMetadata("Labels", issue.labels)}
          ${renderMetadata("Attachments", issue.attachments)}
          ${renderMetadata("Parent", issue.parentage)}
          ${renderMetadata("Dependencies", issue.dependencies)}
          ${extraFields}
        </dl>
        <section class="body">
          <div class="body-label">Exact outbound body</div>
          ${renderMarkdown(issue.body)}
        </section>
        <details>
          <summary>Source Markdown</summary>
          <pre class="source"><code>${escapeHtml(issue.body)}</code></pre>
        </details>
      </article>`;
    })
    .join("\n");

  return {
    previewId,
    html: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
  <title>Issue publication preview</title>
  <style>
    :root { color-scheme: light dark; font-family: ui-sans-serif, system-ui, sans-serif; line-height: 1.55; }
    body { margin: 0; background: #f3f4f6; color: #172033; }
    main { width: min(920px, calc(100% - 32px)); margin: 32px auto 64px; }
    .batch { margin-bottom: 20px; color: #475569; }
    .batch strong { color: #172033; }
    .issue { margin: 0 0 28px; padding: clamp(20px, 4vw, 44px); background: #fff; border: 1px solid #d8dee9; border-radius: 12px; box-shadow: 0 10px 30px rgb(15 23 42 / 8%); }
    .eyebrow, .body-label { color: #52627a; font-size: .75rem; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
    h1 { margin: .25rem 0 .5rem; line-height: 1.2; }
    h2, h3, h4, h5, h6 { margin-top: 1.6em; line-height: 1.3; }
    .summary { margin-top: 0; color: #52627a; }
    dl { display: grid; grid-template-columns: max-content 1fr; gap: 4px 16px; padding: 14px 0; border-block: 1px solid #e2e8f0; }
    dt { font-weight: 700; } dd { margin: 0; min-width: 0; }
    .body { margin-top: 24px; }
    pre { overflow: auto; padding: 14px; background: #111827; color: #e5e7eb; border-radius: 7px; }
    code { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
    :not(pre) > code { padding: .12em .35em; background: #e8edf4; color: #172033; border-radius: 4px; }
    blockquote { margin-left: 0; padding-left: 16px; border-left: 4px solid #94a3b8; color: #475569; }
    .task { list-style: none; margin-left: -1.4em; } .task input { margin-right: 6px; }
    .table-wrap { overflow-x: auto; } table { width: 100%; border-collapse: collapse; } th, td { padding: 8px 10px; border: 1px solid #cbd5e1; text-align: left; }
    a { color: #0759c7; } .unsafe-link { color: #9f1239; }
    details { margin-top: 26px; } summary { cursor: pointer; color: #52627a; }
    .source { white-space: pre-wrap; } .metadata-object { margin: 4px 0; }
    @media (prefers-color-scheme: dark) {
      body { background: #10141c; color: #e5e7eb; } .issue { background: #171d28; border-color: #303949; box-shadow: none; }
      .batch, .summary, .eyebrow, .body-label, blockquote, summary { color: #aab7ca; } .batch strong { color: #e5e7eb; }
      dl { border-color: #303949; } :not(pre) > code { background: #293244; color: #e5e7eb; } a { color: #7db5ff; }
    }
  </style>
</head>
<body>
  <main>
    <div class="batch"><strong>Publication preview</strong> · ${manifest.issues.length} issue${manifest.issues.length === 1 ? "" : "s"} · ${escapeHtml(manifest.repository ?? "Remote tracker")} ${manifest.visibility ? `(${escapeHtml(manifest.visibility)})` : ""} · Preview ${previewId.slice(0, 12)}</div>
    ${issueCards}
  </main>
</body>
</html>`,
  };
}

async function validateManifestPath(manifestPath) {
  const { realRoot } = await ensureTempRoot();
  const resolved = path.resolve(manifestPath);
  const name = path.basename(resolved);
  if (
    !name.startsWith(MANIFEST_PREFIX) ||
    path.extname(name).toLowerCase() !== ".json"
  ) {
    throw new Error(
      `Manifest must be an ${MANIFEST_PREFIX}*.json file in the helper-owned OS temporary workspace.`,
    );
  }
  const stats = await lstat(resolved);
  if (!stats.isFile() || stats.isSymbolicLink()) {
    throw new Error("Manifest must be a regular file, not a link.");
  }
  const realParent = await realpath(path.dirname(resolved));
  if (realParent !== realRoot) {
    throw new Error(
      "Manifest must be directly inside the helper-owned temporary workspace.",
    );
  }
  await chmod(resolved, 0o600).catch((error) => {
    if (process.platform !== "win32") throw error;
  });
  return resolved;
}

export async function previewWorkspace() {
  return (await ensureTempRoot()).root;
}

async function ensureTempRoot() {
  const realTemp = await realpath(tmpdir());
  try {
    await mkdir(TEMP_PARENT, { recursive: false, mode: 0o700 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  const parentStats = await lstat(TEMP_PARENT);
  if (!parentStats.isDirectory() || parentStats.isSymbolicLink()) {
    throw new Error(
      "Agent harness temporary workspace is not a regular directory.",
    );
  }
  if (
    typeof process.getuid === "function" &&
    parentStats.uid !== process.getuid()
  ) {
    throw new Error(
      "Agent harness temporary workspace is not owned by the current user.",
    );
  }
  const realParent = await realpath(TEMP_PARENT);
  if (path.dirname(realParent) !== realTemp) {
    throw new Error(
      "Agent harness temporary workspace escaped the OS temporary directory.",
    );
  }
  try {
    await mkdir(TEMP_ROOT, { recursive: false, mode: 0o700 });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
  }
  const stats = await lstat(TEMP_ROOT);
  if (!stats.isDirectory() || stats.isSymbolicLink()) {
    throw new Error("Issue preview workspace is not a regular directory.");
  }
  if (typeof process.getuid === "function" && stats.uid !== process.getuid()) {
    throw new Error(
      "Issue preview workspace is not owned by the current user.",
    );
  }
  const realRoot = await realpath(TEMP_ROOT);
  if (path.dirname(realRoot) !== realParent) {
    throw new Error(
      "Issue preview workspace escaped the agent harness temporary directory.",
    );
  }
  await chmod(TEMP_ROOT, 0o700).catch((error) => {
    if (process.platform !== "win32") throw error;
  });

  const markerPath = path.join(TEMP_ROOT, TEMP_ROOT_MARKER);
  try {
    await writeFile(markerPath, TEMP_ROOT_MARKER_CONTENT, {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    const markerStats = await lstat(markerPath);
    if (
      !markerStats.isFile() ||
      markerStats.isSymbolicLink() ||
      (await readFile(markerPath, "utf8")) !== TEMP_ROOT_MARKER_CONTENT
    ) {
      throw new Error("Issue preview workspace marker is invalid.");
    }
    if (
      typeof process.getuid === "function" &&
      markerStats.uid !== process.getuid()
    ) {
      throw new Error(
        "Issue preview workspace marker is not owned by the current user.",
      );
    }
  }
  return { root: TEMP_ROOT, realRoot };
}

export function browserCommands(platform, url) {
  const powershell = {
    command: "powershell.exe",
    args: [
      "-NoLogo",
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "Start-Process -FilePath $env:ISSUE_PUBLICATION_PREVIEW_URL",
    ],
    env: { ISSUE_PUBLICATION_PREVIEW_URL: url },
  };
  if (platform === "win32") {
    return [
      { command: "rundll32.exe", args: ["url.dll,FileProtocolHandler", url] },
      powershell,
    ];
  }
  if (platform === "darwin") {
    return [{ command: "open", args: [url] }];
  }
  return [
    { command: "xdg-open", args: [url] },
    { command: "gio", args: ["open", url] },
    { command: "sensible-browser", args: [url] },
    { command: "wslview", args: [url] },
  ];
}

function runCommand(command, args, additionalEnvironment = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      env: { ...process.env, ...additionalEnvironment },
      stdio: "ignore",
      windowsHide: true,
    });
    let settled = false;
    const finish = (callback) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      callback();
    };
    const timeout = setTimeout(() => {
      child.kill();
      finish(() =>
        reject(
          new Error(`${command} did not return after opening the preview.`),
        ),
      );
    }, 15_000);
    child.once("error", (error) => finish(() => reject(error)));
    child.once("close", (code) =>
      finish(() =>
        code === 0
          ? resolve()
          : reject(new Error(`${command} exited with code ${code}.`)),
      ),
    );
  });
}

async function launchDefaultBrowser(filePath) {
  const url = pathToFileURL(filePath).href;
  const failures = [];
  for (const candidate of browserCommands(process.platform, url)) {
    try {
      await runCommand(candidate.command, candidate.args, candidate.env);
      return;
    } catch (error) {
      failures.push(error.message);
    }
  }
  throw new Error(`Could not open the default browser: ${failures.join(" ")}`);
}

export async function cleanupGeneratedPreview(previewPath) {
  const { root, realRoot } = await ensureTempRoot();
  const resolved = path.resolve(previewPath);
  const previewDirectory = path.dirname(resolved);
  const directoryName = path.basename(previewDirectory);
  if (
    path.dirname(previewDirectory) !== path.resolve(root) ||
    !directoryName.startsWith(PREVIEW_DIRECTORY_PREFIX) ||
    path.basename(resolved) !== PREVIEW_FILENAME
  ) {
    throw new Error(
      "Refusing to delete a path that is not a generated issue preview.",
    );
  }
  let directoryStats;
  try {
    directoryStats = await lstat(previewDirectory);
  } catch (error) {
    if (error.code === "ENOENT") return;
    throw error;
  }
  if (!directoryStats.isDirectory() || directoryStats.isSymbolicLink()) {
    throw new Error(
      "Refusing to clean a preview directory that is not a regular directory.",
    );
  }
  const realPreviewDirectory = await realpath(previewDirectory);
  if (path.dirname(realPreviewDirectory) !== realRoot) {
    throw new Error(
      "Refusing to clean a preview outside the helper-owned temporary workspace.",
    );
  }
  await unlink(resolved).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
  await rmdir(previewDirectory).catch((error) => {
    if (error.code !== "ENOENT") throw error;
  });
}

export async function cleanupStalePreviews(maxAgeMs = DEFAULT_STALE_AGE_MS) {
  if (!Number.isFinite(maxAgeMs) || maxAgeMs < 0) {
    throw new Error("Stale preview age must be a non-negative number.");
  }
  const { root } = await ensureTempRoot();
  const cutoff = Date.now() - maxAgeMs;
  const entries = await readdir(root, { withFileTypes: true });
  const removed = [];
  for (const entry of entries) {
    if (!entry.name.startsWith(MANIFEST_PREFIX)) continue;
    const candidate = path.join(root, entry.name);
    const stats = await lstat(candidate).catch(() => null);
    if (!stats || stats.isSymbolicLink() || stats.mtimeMs > cutoff) continue;
    if (entry.isFile() && path.extname(entry.name).toLowerCase() === ".json") {
      await unlink(candidate);
      removed.push(candidate);
      continue;
    }
    if (entry.isDirectory()) {
      const previewPath = path.join(candidate, PREVIEW_FILENAME);
      try {
        await cleanupGeneratedPreview(previewPath);
        removed.push(previewPath);
      } catch (error) {
        if (!["ENOENT", "ENOTEMPTY", "EEXIST"].includes(error.code))
          throw error;
      }
    }
  }
  return { removed };
}

async function consumeManifest(manifestPath) {
  const safeManifestPath = await validateManifestPath(manifestPath);
  try {
    return validateManifest(
      JSON.parse(await readFile(safeManifestPath, "utf8")),
    );
  } finally {
    await unlink(safeManifestPath).catch((error) => {
      if (error.code !== "ENOENT") throw error;
    });
  }
}

export async function verifyPreview(manifestPath, expectedPreviewId) {
  if (!/^[0-9a-f]{32}$/.test(expectedPreviewId ?? "")) {
    throw new Error(
      "Expected preview ID must contain 32 lowercase hexadecimal characters.",
    );
  }
  const manifest = await consumeManifest(manifestPath);
  const actualPreviewId = previewIdFor(manifest);
  if (actualPreviewId !== expectedPreviewId) {
    throw new Error(
      `Outbound proposal does not match approved preview ${expectedPreviewId}.`,
    );
  }
  return { previewId: actualPreviewId };
}

export async function openPreview(manifestPath, { launch = true } = {}) {
  await cleanupStalePreviews();
  const manifest = await consumeManifest(manifestPath);

  const { root, realRoot } = await ensureTempRoot();
  const previewDirectory = path.join(
    root,
    `${PREVIEW_DIRECTORY_PREFIX}${randomUUID()}`,
  );
  await mkdir(previewDirectory, { recursive: false, mode: 0o700 });
  const previewDirectoryStats = await lstat(previewDirectory);
  if (
    !previewDirectoryStats.isDirectory() ||
    previewDirectoryStats.isSymbolicLink()
  ) {
    throw new Error("Generated preview directory is not a regular directory.");
  }
  const realPreviewDirectory = await realpath(previewDirectory);
  if (path.dirname(realPreviewDirectory) !== realRoot) {
    throw new Error(
      "Generated preview directory escaped the helper-owned temporary workspace.",
    );
  }
  await chmod(previewDirectory, 0o700).catch((error) => {
    if (process.platform !== "win32") throw error;
  });
  const previewPath = path.join(previewDirectory, PREVIEW_FILENAME);
  const rendered = renderPreviewHtml(manifest);
  try {
    await writeFile(previewPath, rendered.html, {
      encoding: "utf8",
      mode: 0o600,
      flag: "wx",
    });
    await chmod(previewPath, 0o600).catch((error) => {
      if (process.platform !== "win32") throw error;
    });
    if (launch) await launchDefaultBrowser(previewPath);
  } catch (error) {
    await cleanupGeneratedPreview(previewPath).catch(() => {});
    throw error;
  }

  return { previewPath, previewId: rendered.previewId };
}

async function main() {
  const [command, target, argument, ...flags] = process.argv.slice(2);
  if (command === "open" && target) {
    const result = await openPreview(target, {
      launch: ![argument, ...flags].includes("--no-launch"),
    });
    process.stdout.write(`${JSON.stringify(result)}${EOL}`);
    return;
  }
  if (command === "verify" && target && argument) {
    const result = await verifyPreview(target, argument);
    process.stdout.write(`${JSON.stringify(result)}${EOL}`);
    return;
  }
  if (command === "cleanup" && target) {
    await cleanupGeneratedPreview(target);
    return;
  }
  if (command === "cleanup-stale") {
    const maxAgeHours = target === undefined ? 24 : Number(target);
    const result = await cleanupStalePreviews(maxAgeHours * 60 * 60 * 1000);
    process.stdout.write(`${JSON.stringify(result)}${EOL}`);
    return;
  }
  if (command === "workspace") {
    process.stdout.write(
      `${JSON.stringify({ workspace: await previewWorkspace() })}${EOL}`,
    );
    return;
  }
  throw new Error(
    "Usage: issue-publication-preview.mjs workspace | open <temporary-manifest.json> [--no-launch] | verify <temporary-manifest.json> <preview-id> | cleanup <preview.html> | cleanup-stale [hours]",
  );
}

if (
  process.argv[1] &&
  (await realpath(process.argv[1]).catch(() => null)) ===
    (await realpath(new URL(import.meta.url)))
) {
  main().catch((error) => {
    process.stderr.write(`${error.message}${EOL}`);
    process.exitCode = 1;
  });
}
