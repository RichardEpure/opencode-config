#!/usr/bin/env node

import { createHash } from "node:crypto"
import { execFile as execFileCallback } from "node:child_process"
import {
  chmod,
  lstat,
  mkdir,
  readFile,
  readdir,
  realpath,
  writeFile,
} from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import { promisify } from "node:util"

const execFile = promisify(execFileCallback)
const markerName = ".learn-codebase-workspace.json"
const temporaryNamespace = "agent-harness"

function samePath(left, right) {
  const normalize = (value) =>
    process.platform === "win32" ? value.toLowerCase() : value
  return normalize(left) === normalize(right)
}

function projectIdentity(projectRoot) {
  const normalized = projectRoot.replaceAll("\\", "/")
  return process.platform === "win32" ? normalized.toLowerCase() : normalized
}

async function canonicalProjectRoot(workspaceRoot) {
  const requestedRoot = path.resolve(workspaceRoot)
  let projectRoot = requestedRoot

  try {
    const { stdout } = await execFile(
      "git",
      ["-C", requestedRoot, "rev-parse", "--show-toplevel"],
      { encoding: "utf8", windowsHide: true },
    )
    projectRoot = stdout.trim()
  } catch (error) {
    if (await hasGitMarker(requestedRoot)) {
      const detail = String(error.stderr ?? error.message).trim()
      throw new Error(`Unable to resolve Git worktree root: ${detail}`)
    }
    // A confirmed non-Git workspace uses the caller-supplied root.
  }

  const canonicalRoot = await realpath(projectRoot)
  const stat = await lstat(canonicalRoot)
  if (!stat.isDirectory()) throw new Error("Workspace root is not a directory")
  return canonicalRoot
}

async function hasGitMarker(start) {
  let current = start

  while (true) {
    try {
      await lstat(path.join(current, ".git"))
      return true
    } catch (error) {
      if (error.code !== "ENOENT") throw error
    }

    const parent = path.dirname(current)
    if (parent === current) return false
    current = parent
  }
}

async function ensureOwnedDirectory(directory, expectedParent) {
  try {
    await mkdir(directory, { mode: 0o700 })
  } catch (error) {
    if (error.code !== "EEXIST") throw error
  }

  const stat = await lstat(directory)
  if (!stat.isDirectory() || stat.isSymbolicLink()) {
    throw new Error(`Temporary workspace component is not a real directory: ${directory}`)
  }
  if (typeof process.getuid === "function" && stat.uid !== process.getuid()) {
    throw new Error(`Temporary workspace component has a different owner: ${directory}`)
  }

  const resolved = await realpath(directory)
  if (!samePath(path.dirname(resolved), expectedParent)) {
    throw new Error(`Temporary workspace component escapes its parent: ${directory}`)
  }
  if (process.platform !== "win32") await chmod(resolved, 0o700)
  return resolved
}

async function ensureMarker(workspace, projectRoot, workspaceKey) {
  const marker = path.join(workspace, markerName)
  const expected = { version: 1, projectRoot, workspaceKey }

  try {
    const stat = await lstat(marker)
    if (!stat.isFile() || stat.isSymbolicLink()) {
      throw new Error("Temporary learning workspace marker is not a real file")
    }
    if (typeof process.getuid === "function" && stat.uid !== process.getuid()) {
      throw new Error("Temporary learning workspace marker has a different owner")
    }
    const current = JSON.parse(await readFile(marker, "utf8"))
    if (
      current.version !== expected.version ||
      !samePath(current.projectRoot, expected.projectRoot) ||
      current.workspaceKey !== expected.workspaceKey
    ) {
      throw new Error("Temporary learning workspace identity does not match")
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error
    const entries = await readdir(workspace)
    if (entries.length !== 0) {
      throw new Error("Unmarked temporary learning workspace is not empty")
    }
    await writeFile(marker, `${JSON.stringify(expected, null, 2)}\n`, {
      flag: "wx",
      mode: 0o600,
    })
  }

  if (process.platform !== "win32") await chmod(marker, 0o600)
}

export async function resolveLearningWorkspace(
  workspaceRoot,
  { temporaryRoot = tmpdir() } = {},
) {
  const projectRoot = await canonicalProjectRoot(workspaceRoot)
  const workspaceKey = createHash("sha256")
    .update(projectIdentity(projectRoot))
    .digest("hex")
  const realTemporaryRoot = await realpath(temporaryRoot)

  const namespaceRoot = await ensureOwnedDirectory(
    path.join(realTemporaryRoot, temporaryNamespace),
    realTemporaryRoot,
  )
  const learningRoot = await ensureOwnedDirectory(
    path.join(namespaceRoot, "learn-codebase"),
    namespaceRoot,
  )
  const workspace = await ensureOwnedDirectory(
    path.join(learningRoot, workspaceKey),
    learningRoot,
  )

  await ensureMarker(workspace, projectRoot, workspaceKey)
  return { projectRoot, workspaceKey, workspace }
}

async function main() {
  const [command, workspaceRoot] = process.argv.slice(2)
  if (command !== "resolve" || !workspaceRoot) {
    throw new Error("Usage: learning-workspace.mjs resolve <workspace-root>")
  }
  console.log(JSON.stringify(await resolveLearningWorkspace(workspaceRoot)))
}

if (
  process.argv[1] &&
  (await realpath(process.argv[1]).catch(() => null)) ===
    (await realpath(new URL(import.meta.url)))
) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
