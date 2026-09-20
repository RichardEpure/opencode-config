import assert from "node:assert/strict"
import { execFile } from "node:child_process"
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"
import { promisify } from "node:util"
import { fileURLToPath } from "node:url"

import { LockExistsError, acquire, forceRelease, release, status } from "./memory-lock.mjs"

const execFileAsync = promisify(execFile)
const helperPath = fileURLToPath(new URL("./memory-lock.mjs", import.meta.url))

async function fixture(t) {
  const directory = await mkdtemp(path.join(tmpdir(), "opencode-memory-lock-"))
  const project = path.join(directory, "project")
  await mkdir(project)
  t.after(() => rm(directory, { recursive: true, force: true }))
  return project
}

test("acquires, reports, and releases one project lock", async (t) => {
  const project = await fixture(t)
  const acquired = await acquire(project, "reconcile state", ["State.md", "Work/example.md", "State.md"])

  assert.equal(acquired.lock.operation, "reconcile state")
  assert.deepEqual(acquired.lock.affectedPaths, ["State.md", "Work/example.md"])
  assert.equal((await status(project)).lock.token, acquired.lock.token)

  await assert.rejects(acquire(project, "other write"), (error) => {
    assert.ok(error instanceof LockExistsError)
    assert.equal(error.lock.token, acquired.lock.token)
    return true
  })
  await assert.rejects(release(project, "wrong-token"), /ownership token/)

  const released = await release(project, acquired.lock.token)
  assert.equal(released.lock.token, acquired.lock.token)
  assert.equal((await status(project)).locked, false)
})

test("force-release reports the removed stale lock", async (t) => {
  const project = await fixture(t)
  const acquired = await acquire(project, "repair", ["Project.md"])

  const removed = await forceRelease(project)

  assert.equal(removed.lock.token, acquired.lock.token)
  assert.equal((await status(project)).locked, false)
})

test("malformed locks block acquisition and remain recoverable", async (t) => {
  const project = await fixture(t)
  await mkdir(path.join(project, ".history"))

  for (const raw of ["not-json", "null", "false", "0", '""', '"lock"', "[]", "{}", '{"token":"owner"}']) {
    await writeFile(path.join(project, ".history", "lock"), raw)
    const malformed = { malformed: true, raw }

    const result = await status(project)
    assert.equal(result.locked, true, raw)
    assert.deepEqual(result.lock, malformed)
    await assert.rejects(acquire(project, "other write"), (error) => {
      assert.ok(error instanceof LockExistsError)
      assert.deepEqual(error.lock, malformed)
      return true
    })
    await assert.rejects(release(project, "owner"), /malformed/)
    assert.deepEqual((await forceRelease(project)).lock, malformed)
    assert.equal((await status(project)).locked, false)
  }

  const acquired = await acquire(project, "recovered")
  await release(project, acquired.lock.token)
})

test("rejects affected paths outside the project memory", async (t) => {
  const project = await fixture(t)

  await assert.rejects(acquire(project, "invalid", ["../other.md"]), /remain inside/)
  assert.equal((await status(project)).locked, false)
})

test("runs through a deployed skill-directory link", async (t) => {
  const project = await fixture(t)
  const linkedDirectory = path.join(path.dirname(project), "linked-scripts")
  await symlink(path.dirname(helperPath), linkedDirectory, process.platform === "win32" ? "junction" : "dir")

  const { stdout } = await execFileAsync(process.execPath, [path.join(linkedDirectory, "memory-lock.mjs"), "status", project])

  assert.equal(JSON.parse(stdout).locked, false)
})

test("CLI force-release requires explicit confirmation", async (t) => {
  const project = await fixture(t)
  await acquire(project, "stale", ["State.md"])

  await assert.rejects(
    execFileAsync(process.execPath, [helperPath, "force-release", project]),
    (error) => {
      assert.match(error.stderr, /requires explicit --yes/)
      return true
    },
  )
  assert.equal((await status(project)).locked, true)
  await execFileAsync(process.execPath, [helperPath, "force-release", project, "--yes"])
  assert.equal((await status(project)).locked, false)
})

test("refuses a lock-file symlink", async (t) => {
  const project = await fixture(t)
  const external = path.join(path.dirname(project), "external.txt")
  await mkdir(path.join(project, ".history"))
  await writeFile(external, "outside-memory")
  try {
    await symlink(external, path.join(project, ".history", "lock"), "file")
  } catch (error) {
    if (process.platform === "win32" && error?.code === "EPERM") {
      t.skip("File symlinks require Windows developer mode or elevated privileges.")
      return
    }
    throw error
  }

  await assert.rejects(status(project), /regular file/)
})

test("refuses a linked history directory", async (t) => {
  const project = await fixture(t)
  const externalHistory = path.join(path.dirname(project), "external-history")
  await mkdir(externalHistory)
  await symlink(externalHistory, path.join(project, ".history"), process.platform === "win32" ? "junction" : "dir")

  await assert.rejects(status(project), /must not be a filesystem link/)
  await assert.rejects(acquire(project, "escaped acquire"), /must not be a filesystem link/)
})
