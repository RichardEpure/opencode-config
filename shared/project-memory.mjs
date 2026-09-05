import { readFile, realpath, stat } from "node:fs/promises"
import { homedir } from "node:os"
import path from "node:path"

const REFERENCE_DESCRIPTION =
  "Opt-in external project memory. Use only when the current project has matching Project.md metadata."

function comparable(value) {
  const normalized = path.normalize(value)
  return process.platform === "win32" ? normalized.toLowerCase() : normalized
}

function samePath(left, right) {
  return comparable(left) === comparable(right)
}

function xml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;")
}

export function projectMemoryRootFile() {
  const base = process.env.XDG_CONFIG_HOME || path.join(homedir(), ".config")
  return path.resolve(base, "agent-harness", "project-memory-root")
}

export async function configuredProjectMemoryRoot() {
  let configured

  try {
    configured = await readFile(projectMemoryRootFile(), "utf8")
  } catch (error) {
    return undefined
  }

  if (!configured || configured !== configured.trim() || !path.isAbsolute(configured)) {
    return undefined
  }

  try {
    const canonical = await realpath(configured)
    const metadata = await stat(canonical)
    if (!metadata.isDirectory() || !samePath(configured, canonical)) {
      return undefined
    }
    return canonical.replaceAll(path.sep, "/")
  } catch {
    return undefined
  }
}

export function projectMemoryReferencePrompt(root) {
  return [
    "Project references provide additional directories that can be accessed when relevant.",
    "<available_references>",
    "  <reference>",
    "    <name>project-memory</name>",
    `    <path>${xml(root)}</path>`,
    `    <description>${xml(REFERENCE_DESCRIPTION)}</description>`,
    "  </reference>",
    "</available_references>",
  ].join("\n")
}
