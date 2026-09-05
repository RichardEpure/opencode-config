import assert from "node:assert/strict"
import { execFile as execFileCallback } from "node:child_process"
import {
  access,
  mkdir,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { promisify } from "node:util"
import { resolveLearningWorkspace } from "../agents/skills/learn-codebase/scripts/learning-workspace.mjs"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const skillDirectory = path.join(root, "agents", "skills", "learn-codebase")
const execFile = promisify(execFileCallback)

async function read(relativePath) {
  return readFile(path.join(root, relativePath), "utf8")
}

test("learn-codebase is manually invoked", async () => {
  const skill = await read("agents/skills/learn-codebase/SKILL.md")
  const metadata = await read("agents/skills/learn-codebase/agents/openai.yaml")

  assert.match(skill, /^name: learn-codebase$/m)
  assert.match(skill, /^disable-model-invocation: true$/m)
  assert.match(skill, /^argument-hint: "\[area or one-off\]"$/m)
  assert.match(metadata, /^  allow_implicit_invocation: false$/m)
})

test("resumable courses use a writable temporary workspace", async () => {
  const skill = await read("agents/skills/learn-codebase/SKILL.md")
  const format = await read("agents/skills/learn-codebase/LEARNING-FORMAT.md")

  assert.match(skill, /resumable course requires write access to that temporary directory, not project memory/i)
  assert.match(skill, /Classify an explicit `one-off` argument before invoking the workspace resolver/i)
  assert.match(skill, /one-off enters the branch below without creating or resolving course state/i)
  assert.match(skill, /ask the user to switch to a writable implementation mode/i)
  assert.match(skill, /never start or advance recorded progress from a read-only session/i)
  assert.match(skill, /perform no course-workspace read, write, map, resume, or completion operation/i)
  assert.match(skill, /stop without claiming recorded mastery or automatically starting another lesson/i)
  assert.match(skill, /In a one-off, the topic is still gated or pass feedback has been given without recording mastery or a frontier/i)
  assert.match(format, /Use Node's `os\.tmpdir\(\)` as `<os-temp>`/i)
  assert.match(format, /<os-temp>\/agent-harness\/learn-codebase\/<root-sha256>\//i)
  assert.match(format, /calculates its full SHA-256 digest/i)
  assert.match(format, /Different Git worktrees intentionally receive different courses/i)
  assert.match(format, /Resume it while present/i)
  assert.match(format, /may be deleted by the operating system/i)
  assert.doesNotMatch(skill, /persistent course requires writable external memory/i)
})

test("the workspace resolver is deterministic and separates project roots", async (t) => {
  const temporaryRoot = await mkdtemp(path.join(tmpdir(), "learn-codebase-test-"))
  const firstProject = path.join(temporaryRoot, "projects", "first")
  const secondProject = path.join(temporaryRoot, "projects", "second")
  await mkdir(firstProject, { recursive: true })
  await mkdir(secondProject, { recursive: true })
  t.after(() => rm(temporaryRoot, { recursive: true, force: true }))

  const first = await resolveLearningWorkspace(firstProject, { temporaryRoot })
  const repeated = await resolveLearningWorkspace(firstProject, { temporaryRoot })
  const second = await resolveLearningWorkspace(secondProject, { temporaryRoot })

  assert.deepEqual(repeated, first)
  assert.match(first.workspaceKey, /^[a-f0-9]{64}$/)
  assert.equal(first.workspace, path.join(temporaryRoot, "agent-harness", "learn-codebase", first.workspaceKey))
  assert.notEqual(second.workspaceKey, first.workspaceKey)

  const marker = JSON.parse(
    await readFile(path.join(first.workspace, ".learn-codebase-workspace.json"), "utf8"),
  )
  assert.equal(marker.projectRoot, first.projectRoot)
  assert.equal(marker.workspaceKey, first.workspaceKey)
})

test("the workspace resolver refuses a linked workspace", async (t) => {
  const temporaryRoot = await mkdtemp(path.join(tmpdir(), "learn-codebase-link-test-"))
  const project = path.join(temporaryRoot, "project")
  const redirect = path.join(temporaryRoot, "redirect")
  await mkdir(project)
  await mkdir(redirect)
  t.after(() => rm(temporaryRoot, { recursive: true, force: true }))

  const initial = await resolveLearningWorkspace(project, { temporaryRoot })
  await rm(initial.workspace, { recursive: true })

  try {
    await symlink(
      redirect,
      initial.workspace,
      process.platform === "win32" ? "junction" : "dir",
    )
  } catch (error) {
    if (process.platform === "win32" && ["EPERM", "EACCES"].includes(error.code)) {
      t.skip("Directory links require Windows developer mode or elevated privileges.")
      return
    }
    throw error
  }

  await assert.rejects(
    resolveLearningWorkspace(project, { temporaryRoot }),
    /not a real directory/,
  )
})

test("the workspace resolver separates linked Git worktrees", async (t) => {
  const temporaryRoot = await mkdtemp(path.join(tmpdir(), "learn-codebase-worktree-test-"))
  const repository = path.join(temporaryRoot, "repository")
  const worktree = path.join(temporaryRoot, "worktree")
  await execFile("git", ["init", repository], { windowsHide: true })
  await writeFile(path.join(repository, "README.md"), "test\n")
  await execFile("git", ["-C", repository, "add", "README.md"], { windowsHide: true })
  await execFile(
    "git",
    [
      "-C",
      repository,
      "-c",
      "user.name=Learn Codebase Test",
      "-c",
      "user.email=learn-codebase@example.invalid",
      "commit",
      "-m",
      "initial",
    ],
    { windowsHide: true },
  )
  await execFile(
    "git",
    ["-C", repository, "worktree", "add", "-b", "learning-test", worktree],
    { windowsHide: true },
  )
  t.after(() => rm(temporaryRoot, { recursive: true, force: true }))

  const repositoryState = await resolveLearningWorkspace(repository, { temporaryRoot })
  const worktreeState = await resolveLearningWorkspace(worktree, { temporaryRoot })

  assert.notEqual(repositoryState.projectRoot, worktreeState.projectRoot)
  assert.notEqual(repositoryState.workspaceKey, worktreeState.workspaceKey)
})

test("the workspace resolver does not treat broken Git metadata as non-Git", async (t) => {
  const temporaryRoot = await mkdtemp(path.join(tmpdir(), "learn-codebase-git-error-test-"))
  const project = path.join(temporaryRoot, "project")
  await mkdir(path.join(project, ".git"), { recursive: true })
  t.after(() => rm(temporaryRoot, { recursive: true, force: true }))

  await assert.rejects(
    resolveLearningWorkspace(project, { temporaryRoot }),
    /Unable to resolve Git worktree root/,
  )
})

test("lessons investigate deeply without editing first-party repository files", async () => {
  const skill = await read("agents/skills/learn-codebase/SKILL.md")

  assert.match(skill, /Treat the repository as read-only/i)
  assert.match(skill, /run local builds, tests, and programs/i)
  assert.match(skill, /Normal ignored build artifacts are acceptable/i)
  assert.match(skill, /Ask before a command can alter persistent data/i)
  assert.match(skill, /Never intentionally edit first-party source, tests, configuration, documentation, or version-control state/i)
  assert.match(skill, /never send repository code or private project details to an external service/i)
})

test("lessons are source-grounded and gated by demonstrated understanding", async () => {
  const skill = await read("agents/skills/learn-codebase/SKILL.md")

  assert.match(skill, /smallest useful inline code excerpt, with current file path and line reference/i)
  assert.match(skill, /Verify non-obvious language and library behavior against the installed version and primary online sources/i)
  assert.match(skill, /asked to explain it back in their own words/i)
  assert.match(skill, /Never pass a known false belief/i)
  assert.match(skill, /No known misconception may survive progression/i)
  assert.match(skill, /next related lesson in the same message/i)
  assert.match(skill, /If unmastered nodes remain, select and persist the next active topic/i)
  assert.match(skill, /Otherwise clear the active topic, persist `mastered` or `complete-with-deferrals`/i)
  assert.match(skill, /sparse contextual retrieval for any mastered concept/i)
  assert.match(skill, /separate language or library lesson only when the user explicitly asks/i)
  assert.doesNotMatch(skill, /Orientation\.md/)
})

test("the temporary learning format keeps compact course state and disagreements", async () => {
  const format = await read("agents/skills/learn-codebase/LEARNING-FORMAT.md")

  for (const entry of ["Course.md", "Map.md", "Topics/", "Disagreements/"]) {
    assert.match(format, new RegExp(entry.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")))
  }

  assert.match(format, /Every behaviorally relevant first-party file must be covered directly or by an explicit group/i)
  assert.match(format, /kind: `concept` or `critical-flow`/i)
  assert.match(format, /working-tree-fingerprint: sha256:<hex>/i)
  assert.match(format, /This detects content, mode, and type changes when the revision and dirty path set stay the same/i)
  assert.match(format, /Topic baselines follow the complete `Course\.md` baseline rules/i)
  assert.match(format, /topic mastered against dirty evidence records its own `changes` and `working-tree-fingerprint`/i)
  assert.match(format, /Lessons resolve and display current line references at presentation time/i)
  assert.match(format, /durable records do not copy snippets or line numbers/i)
  assert.match(format, /only after the user understands the implemented model and explicitly confirms the objection/i)
  assert.match(format, /Promotion requires explicit destination instructions from the user/i)
  assert.match(format, /An unpromoted disagreement remains only in this temporary workspace/i)
  assert.match(format, /With no destination instructions, create nothing outside this workspace/i)
  assert.match(format, /no promoted artifact may link back to or depend on this temporary file/i)
  assert.match(format, /valid statuses are `open`, `deferred`, `promoted`, and `resolved`/i)
})

test("course activation is independent of project memory and concurrency", async () => {
  const skill = await read("agents/skills/learn-codebase/SKILL.md")
  const learningFormat = await read("agents/skills/learn-codebase/LEARNING-FORMAT.md")
  const instructions = await read("opencode/AGENTS.md")

  assert.match(skill, /Without destination instructions, create nothing outside the temporary workspace/i)
  assert.match(skill, /If the user explicitly selects project memory, activate it/i)
  assert.match(instructions, /`learn-codebase` teaching is the exception/i)
  assert.match(instructions, /do not activate project memory unless\s+the user explicitly directs a promoted work item or issue there/i)
  assert.match(learningFormat, /independent of both the repository and project memory/i)
  assert.match(learningFormat, /Do not create or use locks/i)
  assert.match(learningFormat, /concurrent teaching sessions are outside this workflow's scope/i)
  assert.match(learningFormat, /Never copy it into the repository or project memory/i)
})

test("all local learn-codebase Markdown links resolve", async () => {
  const files = [
    path.join(skillDirectory, "SKILL.md"),
    path.join(skillDirectory, "LEARNING-FORMAT.md"),
  ]

  for (const file of files) {
    const contents = (await readFile(file, "utf8")).replace(/```[\s\S]*?```/g, "")
    const links = contents.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)

    for (const [, target] of links) {
      if (/^(?:https?:|#)/.test(target)) continue
      const pathname = target.split("#", 1)[0]
      if (!pathname) continue
      await access(path.resolve(path.dirname(file), pathname))
    }
  }
})
