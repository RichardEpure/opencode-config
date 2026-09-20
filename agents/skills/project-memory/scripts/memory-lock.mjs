#!/usr/bin/env node

import { randomUUID } from "node:crypto"
import { constants } from "node:fs"
import { lstat, mkdir, open, realpath, stat, unlink } from "node:fs/promises"
import path from "node:path"
import process from "node:process"
import { fileURLToPath } from "node:url"

export class LockExistsError extends Error {
  constructor(lock) {
    super("Project memory is already locked.")
    this.name = "LockExistsError"
    this.lock = lock
  }
}

function comparable(value) {
  const normalized = path.normalize(value)
  return process.platform === "win32" ? normalized.toLowerCase() : normalized
}

function isInside(parent, candidate) {
  const relative = path.relative(comparable(parent), comparable(candidate))
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative))
}

async function paths(projectDirectory, createHistory = false) {
  if (!path.isAbsolute(projectDirectory)) throw new Error("Project-memory directory must be absolute.")
  const project = await realpath(projectDirectory)
  const metadata = await stat(project)
  if (!metadata.isDirectory()) throw new Error("Project-memory path is not a directory.")

  const history = path.join(project, ".history")
  if (createHistory) await mkdir(history, { recursive: true })
  try {
    const canonicalHistory = await realpath(history)
    if (!isInside(project, canonicalHistory) || comparable(canonicalHistory) !== comparable(history)) {
      throw new Error("Project-memory history directory must not be a filesystem link.")
    }
  } catch (error) {
    if (!createHistory && error?.code === "ENOENT") return { project, history, lock: path.join(history, "lock") }
    throw error
  }
  return { project, history, lock: path.join(history, "lock") }
}

function affectedPath(value) {
  if (typeof value !== "string" || value.length === 0 || path.isAbsolute(value)) {
    throw new Error("Affected paths must be non-empty project-relative paths.")
  }
  const normalized = path.normalize(value)
  if (normalized === ".." || normalized.startsWith(`..${path.sep}`)) {
    throw new Error("Affected paths must remain inside the project-memory directory.")
  }
  return normalized.replaceAll(path.sep, "/")
}

async function readLockFile(lockPath) {
  let handle
  let raw
  try {
    const metadata = await lstat(lockPath)
    if (metadata.isSymbolicLink() || !metadata.isFile()) {
      throw new Error("Project-memory lock must be a regular file.")
    }
    handle = await open(lockPath, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
    const openedMetadata = await handle.stat()
    if (!openedMetadata.isFile()) throw new Error("Project-memory lock must be a regular file.")
    raw = await handle.readFile("utf8")
  } catch (error) {
    if (error?.code === "ENOENT") return undefined
    if (error?.code === "ELOOP") throw new Error("Project-memory lock must be a regular file.")
    throw error
  } finally {
    await handle?.close().catch(() => {})
  }

  try {
    const lock = JSON.parse(raw)
    if (
      lock &&
      typeof lock.token === "string" && lock.token.length > 0 &&
      typeof lock.operation === "string" && lock.operation.trim().length > 0 &&
      Array.isArray(lock.affectedPaths) && lock.affectedPaths.every((value) => typeof value === "string") &&
      typeof lock.createdAt === "string" && Number.isFinite(Date.parse(lock.createdAt))
    ) return lock
  } catch {}
  return { malformed: true, raw }
}

export async function status(projectDirectory) {
  const target = await paths(projectDirectory)
  const lock = await readLockFile(target.lock)
  return lock ? { locked: true, path: target.lock, lock } : { locked: false, path: target.lock }
}

export async function acquire(projectDirectory, operation, affectedPaths = []) {
  if (typeof operation !== "string" || operation.trim().length === 0) {
    throw new Error("Lock operation must be a non-empty string.")
  }
  const target = await paths(projectDirectory, true)
  const lock = {
    version: 1,
    token: randomUUID(),
    operation: operation.trim(),
    affectedPaths: [...new Set(affectedPaths.map(affectedPath))],
    createdAt: new Date().toISOString(),
  }

  let handle
  let created = false
  let createdMetadata
  let closeWarning
  try {
    handle = await open(target.lock, "wx", 0o600)
    created = true
    createdMetadata = await handle.stat()
    await handle.writeFile(`${JSON.stringify(lock, null, 2)}\n`, "utf8")
    await handle.sync()
  } catch (error) {
    if (error?.code === "EEXIST") throw new LockExistsError(await readLockFile(target.lock))
    if (created) {
      await handle?.close().catch(() => {})
      handle = undefined
      const current = await readLockFile(target.lock).catch(() => undefined)
      const currentMetadata = await stat(target.lock).catch(() => undefined)
      const sameFile =
        createdMetadata &&
        currentMetadata &&
        createdMetadata.dev === currentMetadata.dev &&
        createdMetadata.ino === currentMetadata.ino
      if (current?.token === lock.token || sameFile) await unlink(target.lock).catch(() => {})
    }
    throw error
  } finally {
    if (handle) {
      try {
        await handle.close()
      } catch (error) {
        closeWarning = error instanceof Error ? error.message : String(error)
      }
    }
  }

  return { path: target.lock, lock, ...(closeWarning ? { warning: `Lock handle close failed: ${closeWarning}` } : {}) }
}

export async function release(projectDirectory, token) {
  const target = await paths(projectDirectory)
  const lock = await readLockFile(target.lock)
  if (!lock) throw new Error("Project memory is not locked.")
  if (lock.malformed || typeof lock.token !== "string") throw new Error("Project-memory lock is malformed.")
  if (lock.token !== token) throw new Error("Lock ownership token does not match.")
  const confirmed = await readLockFile(target.lock)
  if (!confirmed || confirmed.malformed || confirmed.token !== token) {
    throw new Error("Lock changed before release.")
  }
  await unlink(target.lock)
  return { path: target.lock, lock }
}

export async function forceRelease(projectDirectory) {
  const target = await paths(projectDirectory)
  const lock = await readLockFile(target.lock)
  if (!lock) throw new Error("Project memory is not locked.")
  await unlink(target.lock)
  return { path: target.lock, lock }
}

function usage() {
  return [
    "Usage:",
    "  memory-lock.mjs acquire <project-directory> <operation> [affected-path ...]",
    "  memory-lock.mjs status <project-directory>",
    "  memory-lock.mjs release <project-directory> <token>",
    "  memory-lock.mjs force-release <project-directory> --yes",
  ].join("\n")
}

async function main(argv) {
  const [command, projectDirectory, ...args] = argv
  if (!command || !projectDirectory) throw new Error(usage())

  if (command === "acquire") {
    const [operation, ...affectedPaths] = args
    return acquire(projectDirectory, operation, affectedPaths)
  }
  if (command === "status") {
    if (args.length !== 0) throw new Error(usage())
    return status(projectDirectory)
  }
  if (command === "release") {
    if (args.length !== 1) throw new Error(usage())
    return release(projectDirectory, args[0])
  }
  if (command === "force-release") {
    if (args.length !== 1 || args[0] !== "--yes") throw new Error("force-release requires explicit --yes.")
    return forceRelease(projectDirectory)
  }
  throw new Error(usage())
}

async function runningAsMain() {
  if (!process.argv[1]) return false
  try {
    return comparable(await realpath(process.argv[1])) === comparable(await realpath(fileURLToPath(import.meta.url)))
  } catch {
    return false
  }
}

if (await runningAsMain()) {
  main(process.argv.slice(2)).then(
    (result) => {
      process.stdout.write(`${JSON.stringify(result)}\n`)
    },
    (error) => {
      if (error instanceof LockExistsError) {
        process.stderr.write(`${JSON.stringify({ error: error.message, lock: error.lock })}\n`)
        process.exitCode = 2
        return
      }
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`)
      process.exitCode = 1
    },
  )
}
